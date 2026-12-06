import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { PALETTE, cloneLevel, LEVELS } from './config/levels.js';
import '../styles/main.css';

const CELL=1, COLS=6, ROWS=8;
const worldX=x=>x-COLS/2+0.5;
const worldZ=z=>z-ROWS/2+0.5;
const shapeCell=(x,z)=>{
  if(x<0||x>=COLS||z<0||z>=ROWS)return false;
  if(z<=1)return x>=1&&x<=5;
  if(z<=3)return true;
  if(z<=5)return x>=1&&x<=4;
  return x>=1&&x<=5;
};
let scene,camera,renderer,controls,raycaster,dragPlane;
let blocks=[],gates=[],selected=null,dragPointer=null,exitCandidate=null;
let levelIndex=0,levelData,seconds=75,timerId=null,paused=false,coins=100;
const pointerIds=new Set();
const gameRoot=document.querySelector('#game');
const $=id=>document.getElementById(id);
const clock=new THREE.Clock();

function init(){
  scene=new THREE.Scene();
  scene.background=new THREE.Color(0xcfe0ff);
  scene.fog=new THREE.Fog(0xcfe0ff,18,35);
  camera=new THREE.PerspectiveCamera(48,innerWidth/innerHeight,.1,100);
  camera.position.set(0,14,13);
  camera.lookAt(0,0,0);
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.setSize(innerWidth,innerHeight);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  gameRoot.appendChild(renderer.domElement);
  controls=new OrbitControls(camera,renderer.domElement);
  controls.target.set(0,0,0);
  controls.enableDamping=true;
  controls.dampingFactor=.075;
  controls.minDistance=9;
  controls.maxDistance=27;
  controls.minPolarAngle=.12;
  controls.maxPolarAngle=1.38;
  controls.enablePan=true;
  controls.update();
  raycaster=new THREE.Raycaster();
  dragPlane=new THREE.Plane(new THREE.Vector3(0,1,0),-.35);
  scene.add(new THREE.HemisphereLight(0xeaf7ff,0x35415f,2.0));
  const key=new THREE.DirectionalLight(0xffffff,3.0);
  key.position.set(-5,13,7); key.castShadow=true;
  key.shadow.mapSize.set(2048,2048);
  key.shadow.camera.left=-10; key.shadow.camera.right=10;
  key.shadow.camera.top=12; key.shadow.camera.bottom=-12;
  key.shadow.bias=-.0002;
  scene.add(key);
  const fill=new THREE.DirectionalLight(0x9dcaff,.8);
  fill.position.set(7,8,-8); scene.add(fill);
  window.addEventListener('resize',onResize);
  renderer.domElement.addEventListener('pointerdown',onPointerDown);
  renderer.domElement.addEventListener('pointermove',onPointerMove);
  window.addEventListener('pointerup',onPointerUp);
  window.addEventListener('pointercancel',onPointerUp);
  $('pause').addEventListener('click',togglePause);
  $('restart').addEventListener('click',()=>loadLevel(levelIndex));
  $('overlay-action').addEventListener('click',overlayAction);
  document.querySelectorAll('.tool').forEach(b=>b.addEventListener('click',()=>useTool(b.dataset.tool)));
  loadLevel(0);
  animate();
}
function onResize(){
  camera.aspect=innerWidth/innerHeight;
  camera.fov=innerWidth<600?49:43;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
}
function clearGroup(group){
  while(group.children.length){
    const o=group.children.pop();
    o.traverse?.(n=>{if(n.geometry)n.geometry.dispose();if(n.material){if(Array.isArray(n.material))n.material.forEach(m=>m.dispose());else n.material.dispose();}});
  }
}
function makeMat(color,roughness=.55,metalness=0){
  return new THREE.MeshStandardMaterial({color,roughness,metalness});
}
function buildBoard(){
  const board=new THREE.Group(); scene.add(board);
  const base=new THREE.Mesh(new THREE.BoxGeometry(6.55,.45,8.55),makeMat(0x25314d,.8));
  base.position.set(0,-.42,0);base.receiveShadow=true;board.add(base);
  const tileMat=makeMat(0x425579,.82);
  for(let z=0;z<ROWS;z++)for(let x=0;x<COLS;x++)if(shapeCell(x,z)){
    const tile=new THREE.Mesh(new THREE.BoxGeometry(.96,.16,.96),tileMat);
    tile.position.set(worldX(x),-.12,worldZ(z));tile.receiveShadow=true;tile.castShadow=true;board.add(tile);
    const inset=new THREE.Mesh(new THREE.BoxGeometry(.86,.018,.86),makeMat(0x566b91,.9));
    inset.position.set(worldX(x),-.025,worldZ(z));board.add(inset);
  }
  const railMat=makeMat(0x1e2c49,.65);
  const edge=(x,z,w,d)=>{
    const m=new THREE.Mesh(new THREE.BoxGeometry(w,.58,d),railMat);
    m.position.set(x,.12,z);m.castShadow=true;m.receiveShadow=true;board.add(m);
  };
  // Thick, rounded-looking frame rails around the three board chambers.
  edge(0,-4.08,5.25,.48); edge(0,4.08,5.25,.48);
  edge(-3.08,-.5,.48,4.55); edge(3.08,-.5,.48,4.55);
  edge(0,1.98,3.55,.42); edge(0,-2.0,6.35,.34);
  return board;
}
function gateTexture(text,color){
  const c=document.createElement('canvas');c.width=256;c.height=128;
  const g=c.getContext('2d');
  const grad=g.createLinearGradient(0,0,0,128);
  grad.addColorStop(0,'#a8f4ff');grad.addColorStop(1,'#29aeea');
  g.fillStyle=grad;g.fillRect(0,0,256,128);
  g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=7;g.strokeRect(5,5,246,118);
  g.fillStyle='#153f73';g.font='bold 76px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(String(text),128,66);
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({map:tex,transparent:true,side:THREE.DoubleSide});
}
function makeGateMesh(g){
  const group=new THREE.Group();
  const panelMat=new THREE.MeshStandardMaterial({color:0x42d8fa,transparent:true,opacity:.8,roughness:.25,metalness:.1,emissive:0x0b6d9c,emissiveIntensity:.3});
  let x=0,z=0,w=1.8,d=.18;
  if(g.side==='top'){x=worldX(g.x+g.span/2-.5);z=-4.0;w=g.span*.95;}
  if(g.side==='bottom'){x=worldX(g.x+g.span/2-.5);z=4.0;w=g.span*.95;}
  if(g.side==='left'){x=-3.0;z=worldZ(g.z+g.span/2-.5);w=.18;d=g.span*.95;}
  if(g.side==='right'){x=3.0;z=worldZ(g.z+g.span/2-.5);w=.18;d=g.span*.95;}
  if(g.side==='middle'){x=worldX(g.x);z=g.id==='middle-a'?.25:1.05;w=.88;d=.18;}
  const panel=new THREE.Mesh(new THREE.BoxGeometry(w,.14,d),panelMat);
  panel.position.set(x,.28,z);panel.castShadow=true;group.add(panel);
  const label=new THREE.Mesh(new THREE.PlaneGeometry(Math.max(.5,w*.8),.34),gateTexture(g.count));
  label.rotation.x=-Math.PI/2;label.position.set(x,.37,z);group.add(label);
  scene.add(group);g.mesh=group;
}
function makeBlock(data){
  const group=new THREE.Group();
  const color=PALETTE[data.color]??0x35d7f4;
  const bodyMat=makeMat(color,.38,.02);
  const body=new THREE.Mesh(new THREE.BoxGeometry(data.w*.9,.48,data.h*.94),bodyMat);
  body.position.y=.32;body.castShadow=true;body.receiveShadow=true;group.add(body);
  const side=new THREE.Mesh(new THREE.BoxGeometry(data.w*.92,.12,data.h*.96),makeMat(new THREE.Color(color).multiplyScalar(.68),.55));
  side.position.y=.12;group.add(side);
  const studMat=makeMat(new THREE.Color(color).multiplyScalar(1.13),.32);
  for(let ix=0;ix<2;ix++)for(let iz=0;iz<4;iz++){
    const stud=new THREE.Mesh(new THREE.CylinderGeometry(.115,.12,.105,16),studMat);
    stud.position.set((ix-.5)*data.w*.48,.615,(iz-1.5)*data.h*.215);
    stud.castShadow=true;group.add(stud);
  }
  group.position.set(worldX(data.x+(data.w-1)/2),0,worldZ(data.z+(data.h-1)/2));
  group.userData.block=data;
  group.traverse(o=>{if(o.isMesh)o.userData.block=data;});
  scene.add(group);
  data.mesh=group;
  return data;
}
function loadLevel(index){
  levelIndex=index%LEVELS.length;
  levelData=cloneLevel(levelIndex);
  seconds=levelData.seconds;paused=false;selected=null;exitCandidate=null;dragPointer=null;
  blocks.forEach(b=>scene.remove(b.mesh));gates.forEach(g=>scene.remove(g.mesh));
  if(window.boardGroup)scene.remove(window.boardGroup);
  window.boardGroup=buildBoard();
  blocks=levelData.blocks.map(b=>makeBlock(b));
  gates=levelData.gates;
  gates.forEach(makeGateMesh);
  $('level').textContent=String(levelIndex+1);
  $('coins').textContent=String(coins);
  hideOverlay();updateHUD();startTimer();
}
function startTimer(){
  clearInterval(timerId);
  timerId=setInterval(()=>{
    if(paused)return;
    seconds=Math.max(0,seconds-1);updateHUD();
    if(seconds===0){clearInterval(timerId);showOverlay('时间到，太遗憾了！','再试一次，找到可以通往出口的积木。','重新开始',()=>loadLevel(levelIndex));}
  },1000);
}
function updateHUD(){
  const m=Math.floor(seconds/60),s=seconds%60;
  $('time').textContent=`${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
}
function showOverlay(title,body,button,action){
  $('overlay-title').textContent=title;$('overlay-text').textContent=body;
  $('overlay-action').textContent=button;$('overlay').classList.remove('hidden');
  overlayAction.current=action;
}
function hideOverlay(){$('overlay').classList.add('hidden');overlayAction.current=null;}
function overlayAction(){const fn=overlayAction.current;if(fn)fn();else{paused=false;hideOverlay();}}
overlayAction.current=null;
function togglePause(){
  if($('overlay').classList.contains('hidden')){
    paused=true;showOverlay('暂停','相机可以旋转，双指可以缩放和平移。','继续游戏',()=>{paused=false;hideOverlay();});
  }else{paused=false;hideOverlay();}
}
function cellKey(x,z){return x+','+z;}
function occupiedByOther(x,z,ignore){
  return blocks.some(b=>b!==ignore&&x>=b.x&&x<b.x+b.w&&z>=b.z&&z<b.z+b.h);
}
function canPlace(b,x,z){
  for(let dz=0;dz<b.h;dz++)for(let dx=0;dx<b.w;dx++){
    const cx=x+dx,cz=z+dz;
    if(!shapeCell(cx,cz)||occupiedByOther(cx,cz,b))return false;
  }
  return true;
}
function gateFor(b,x,z){
  const centerX=x+(b.w-1)/2,centerZ=z+(b.h-1)/2;
  const candidates=[];
  if(z<0)candidates.push(gates.find(g=>g.side==='top'&&centerX>=g.x-.15&&centerX<=g.x+g.span-.85));
  if(z+b.h>ROWS)candidates.push(gates.find(g=>g.side==='bottom'&&centerX>=g.x-.15&&centerX<=g.x+g.span-.85));
  if(x<0)candidates.push(gates.find(g=>g.side==='left'&&centerZ>=g.z-.15&&centerZ<=g.z+g.span-.85));
  if(x+b.w>COLS)candidates.push(gates.find(g=>g.side==='right'&&centerZ>=g.z-.15&&centerZ<=g.z+g.span-.85));
  if(z>=4&&z<6&&centerX>=1.8&&centerX<=3.2)candidates.push(gates.find(g=>g.side==='middle'&&g.count>0&&Math.round(centerX)===g.x));
  return candidates.find(g=>g&&g.count>0&&(g.color==='cyan'||g.color===b.color));
}
function updateBlockPosition(b,x,z){
  b.x=x;b.z=z;
  b.mesh.position.set(worldX(x+(b.w-1)/2),0,worldZ(z+(b.h-1)/2));
}
function pointerToBoard(e){
  const rect=renderer.domElement.getBoundingClientRect();
  const p=new THREE.Vector2(((e.clientX-rect.left)/rect.width)*2-1,-((e.clientY-rect.top)/rect.height)*2+1);
  raycaster.setFromCamera(p,camera);
  const hit=new THREE.Vector3();
  if(raycaster.ray.intersectPlane(dragPlane,hit))return hit;
  return null;
}
function onPointerDown(e){
  pointerIds.add(e.pointerId);
  if(pointerIds.size>1){
    if(selected){selected.mesh.position.y=0;selected=null;dragPointer=null;exitCandidate=null;}
    controls.enabled=true;return;
  }
  if(paused||!$('overlay').classList.contains('hidden'))return;
  const rect=renderer.domElement.getBoundingClientRect();
  const p=new THREE.Vector2(((e.clientX-rect.left)/rect.width)*2-1,-((e.clientY-rect.top)/rect.height)*2+1);
  raycaster.setFromCamera(p,camera);
  const hits=raycaster.intersectObjects(blocks.map(b=>b.mesh),true);
  if(!hits.length)return;
  selected=hits[0].object.userData.block;
  if(!selected)return;
  dragPointer=e.pointerId;exitCandidate=null;controls.enabled=false;
  selected.mesh.position.y=.16;
  const point=pointerToBoard(e);
  if(point){selected.dragOffsetX=selected.mesh.position.x-point.x;selected.dragOffsetZ=selected.mesh.position.z-point.z;}
  renderer.domElement.setPointerCapture?.(e.pointerId);
}
function onPointerMove(e){
  if(!selected||e.pointerId!==dragPointer||paused)return;
  const point=pointerToBoard(e);if(!point)return;
  const b=selected;
  const x=Math.round(point.x+b.dragOffsetX-worldX(0)-(b.w-1)/2);
  const z=Math.round(point.z+b.dragOffsetZ-worldZ(0)-(b.h-1)/2);
  const gate=gateFor(b,x,z);
  if(gate){exitCandidate=gate;b.mesh.position.set(worldX(x+(b.w-1)/2),.2,worldZ(z+(b.h-1)/2));return;}
  exitCandidate=null;
  if(canPlace(b,x,z))updateBlockPosition(b,x,z);
}
function onPointerUp(e){
  pointerIds.delete(e.pointerId);
  if(selected&&e.pointerId===dragPointer){
    const b=selected;selected=null;dragPointer=null;b.mesh.position.y=0;
    if(exitCandidate){removeBlock(b,exitCandidate);exitCandidate=null;}
  }
  if(pointerIds.size===0)controls.enabled=true;
}
function removeBlock(b,gate){
  scene.remove(b.mesh);blocks=blocks.filter(x=>x!==b);
  gate.count=Math.max(0,gate.count-1);
  scene.remove(gate.mesh);makeGateMesh(gate);
  coins+=5;$('coins').textContent=String(coins);
  if(blocks.length===0){
    clearInterval(timerId);
    showOverlay('恭喜通过！','所有积木都已找到出口。','下一关',()=>loadLevel(levelIndex+1));
  }
}
function useTool(name){
  if(paused)return;
  if(name==='freeze'){seconds+=10;updateHUD();$('overlay-text').textContent='时间奖励 +10 秒';return;}
  if(name==='hint'){
    const b=blocks.find(b=>gates.some(g=>g.count>0&&(g.color==='cyan'||g.color===b.color)));
    if(b){b.mesh.scale.setScalar(1.12);setTimeout(()=>b.mesh.scale.setScalar(1),650);}
    return;
  }
  if(name==='clear'){
    const b=blocks.find(b=>gates.some(g=>g.count>0&&(g.color==='cyan'||g.color===b.color)));
    const g=b&&gates.find(g=>g.count>0&&(g.color==='cyan'||g.color===b.color));
    if(b&&g)removeBlock(b,g);
    return;
  }
  if(name==='shuffle'){loadLevel(levelIndex);}
}
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.04);
  controls.update();
  renderer.render(scene,camera);
}
init();
