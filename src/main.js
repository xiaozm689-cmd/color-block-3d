import * as THREE from 'three';
import { COLORS, LEVELS, cloneLevel } from './config/levels.js';
import '../styles/main.css';

let scene, camera, renderer, raycaster, dragPlane;
let boardGroup, blocksGroup, particles=[];
let currentLevel=0, levelData, activeBlocks=[], gateMeshes=[];
let selectedBlock=null, dragOffset=new THREE.Vector3();
let timeLeft=0, timerInterval=null, isGameOver=false, isPaused=false;
const CELL_SIZE=1.1;
const $=id=>document.getElementById(id);

function gridToWorld(gx,gy,w=1,h=1) {
  const ox=-(levelData.cols*CELL_SIZE)/2;
  const oz=-(levelData.rows*CELL_SIZE)/2;
  return new THREE.Vector3(ox+(gx+w/2)*CELL_SIZE,0,oz+(gy+h/2)*CELL_SIZE);
}
function initThree() {
  const container=$('game');
  scene=new THREE.Scene();
  scene.background=new THREE.Color(0x9ec5ff);
  camera=new THREE.PerspectiveCamera(42,container.clientWidth/container.clientHeight,0.1,100);
  camera.position.set(0,12.5,7.5); camera.lookAt(0,0,0.4);
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
  renderer.setSize(container.clientWidth,container.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);
  scene.add(new THREE.AmbientLight(0xffffff,0.75));
  const light=new THREE.DirectionalLight(0xffffff,0.85);
  light.position.set(6,14,8); light.castShadow=true;
  light.shadow.mapSize.set(1024,1024); scene.add(light);
  raycaster=new THREE.Raycaster();
  dragPlane=new THREE.Plane(new THREE.Vector3(0,1,0),-0.7);
  const dom=renderer.domElement;
  dom.addEventListener('pointerdown',onPointerDown);
  window.addEventListener('pointermove',onPointerMove);
  window.addEventListener('pointerup',onPointerUp);
  window.addEventListener('pointercancel',onPointerUp);
  window.addEventListener('resize',onResize);
  $('restart').addEventListener('click',()=>initLevel(currentLevel));
  $('pause').addEventListener('click',togglePause);
  $('overlay-action').addEventListener('click',nextAction);
  initLevel(0); animate();
}
function createTextSprite(value) {
  const c=document.createElement('canvas'); c.width=128; c.height=128;
  const ctx=c.getContext('2d');
  ctx.font='bold 72px sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.lineWidth=10; ctx.strokeStyle='#0f172a'; ctx.fillStyle='#fff';
  ctx.strokeText(String(value),64,64); ctx.fillText(String(value),64,64);
  const texture=new THREE.CanvasTexture(c);
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,depthTest:false}));
  sprite.scale.set(0.85,0.85,1); return sprite;
}
function initLevel(index) {
  currentLevel=index%LEVELS.length; levelData=cloneLevel(currentLevel);
  isGameOver=false; isPaused=false;
  $('overlay').classList.add('hidden');
  $('level').textContent=String(currentLevel+1);
  if(boardGroup) scene.remove(boardGroup);
  if(blocksGroup) scene.remove(blocksGroup);
  boardGroup=new THREE.Group(); blocksGroup=new THREE.Group();
  scene.add(boardGroup,blocksGroup); activeBlocks=[]; gateMeshes=[];
  const bw=levelData.cols*CELL_SIZE, bh=levelData.rows*CELL_SIZE;
  const base=new THREE.Mesh(new THREE.BoxGeometry(bw+0.8,0.5,bh+0.8),
    new THREE.MeshStandardMaterial({color:0x334155,roughness:0.7}));
  base.position.y=-0.3; base.receiveShadow=true; boardGroup.add(base);
  for(let y=0;y<levelData.rows;y++) for(let x=0;x<levelData.cols;x++) {
    const blocked=levelData.blocked.some(v=>v.x===x&&v.y===y);
    const p=gridToWorld(x,y);
    const tile=new THREE.Mesh(new THREE.BoxGeometry(CELL_SIZE*0.94,blocked?0.75:0.08,CELL_SIZE*0.94),
      new THREE.MeshStandardMaterial({color:blocked?0x1e293b:0x64748b,roughness:0.8}));
    tile.position.set(p.x,blocked?0.25:-0.02,p.z); tile.receiveShadow=true; boardGroup.add(tile);
  }
  const thick=0.35, height=0.75, wallMat=new THREE.MeshStandardMaterial({color:0x1e293b});
  const borders=[
    {w:bw+thick*2,d:thick,x:0,z:-bh/2-thick/2},
    {w:bw+thick*2,d:thick,x:0,z:bh/2+thick/2},
    {w:thick,d:bh,x:-bw/2-thick/2,z:0},
    {w:thick,d:bh,x:bw/2+thick/2,z:0}
  ];
  borders.forEach(b=>{
    const m=new THREE.Mesh(new THREE.BoxGeometry(b.w,height,b.d),wallMat);
    m.position.set(b.x,0.25,b.z); m.castShadow=true; boardGroup.add(m);
  });
  levelData.gates.forEach(gate=>{
    const group=new THREE.Group(), color=COLORS[gate.color];
    const mat=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:0.25});
    let mesh,pos;
    if(gate.side==='top'||gate.side==='bottom') {
      pos=gridToWorld(gate.pos,gate.side==='top'?-0.45:levelData.rows-0.55,gate.len,1);
      mesh=new THREE.Mesh(new THREE.BoxGeometry(gate.len*CELL_SIZE*0.95,0.82,0.42),mat);
    } else {
      pos=gridToWorld(gate.side==='left'?-0.45:levelData.cols-0.55,gate.pos,1,gate.len);
      mesh=new THREE.Mesh(new THREE.BoxGeometry(0.42,0.82,gate.len*CELL_SIZE*0.95),mat);
    }
    mesh.position.set(pos.x,0.3,pos.z); group.add(mesh);
    const sprite=createTextSprite(gate.count); sprite.position.set(pos.x,0.95,pos.z); group.add(sprite);
    boardGroup.add(group); gateMeshes.push({gate,mesh,sprite,group});
  });
  levelData.blocks.forEach((b,id)=>{
    const group=new THREE.Group();
    const mat=new THREE.MeshStandardMaterial({color:COLORS[b.color],roughness:0.3,metalness:0.05});
    const body=new THREE.Mesh(new THREE.BoxGeometry(b.w*CELL_SIZE-0.08,0.65,b.h*CELL_SIZE-0.08),mat);
    body.position.y=0.325; body.castShadow=true; body.receiveShadow=true; group.add(body);
    const studGeo=new THREE.CylinderGeometry(0.22,0.22,0.14,16);
    for(let sx=0;sx<b.w;sx++) for(let sz=0;sz<b.h;sz++) {
      const stud=new THREE.Mesh(studGeo,mat);
      stud.position.set((sx-(b.w-1)/2)*CELL_SIZE,0.7,(sz-(b.h-1)/2)*CELL_SIZE);
      stud.castShadow=true; group.add(stud);
    }
    group.position.copy(gridToWorld(b.x,b.y,b.w,b.h)); blocksGroup.add(group);
    const obj={...b,id,mesh:group}; body.userData.block=obj; activeBlocks.push(obj);
  });
  clearInterval(timerInterval); timeLeft=levelData.time; updateTimerUI();
  timerInterval=setInterval(()=>{
    if(isGameOver||isPaused)return;
    timeLeft--; updateTimerUI(); if(timeLeft<=0)endGame(false);
  },1000);
}
function updateTimerUI() {
  const m=String(Math.floor(timeLeft/60)).padStart(2,'0');
  const s=String(timeLeft%60).padStart(2,'0');
  $('time').textContent=m+':'+s;
}
function isCellOccupied(x,y,ignore) {
  if(x<0||y<0||x>=levelData.cols||y>=levelData.rows)return true;
  if(levelData.blocked.some(v=>v.x===x&&v.y===y))return true;
  return activeBlocks.some(b=>b!==ignore&&x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h);
}
function canPlaceAt(block,nx,ny) {
  for(let dx=0;dx<block.w;dx++)for(let dy=0;dy<block.h;dy++)
    if(isCellOccupied(nx+dx,ny+dy,block))return false;
  return true;
}
function checkGateExit(block) {
  for(const gm of gateMeshes) {
    const g=gm.gate; if(g.count<=0)continue;
    if(g.color!==block.color&&g.color!=='cyan')continue;
    let aligned=false;
    if(g.side==='top'&&block.y===0) aligned=block.x>=g.pos&&block.x+block.w<=g.pos+g.len;
    if(g.side==='bottom'&&block.y+block.h===levelData.rows) aligned=block.x>=g.pos&&block.x+block.w<=g.pos+g.len;
    if(g.side==='left'&&block.x===0) aligned=block.y>=g.pos&&block.y+block.h<=g.pos+g.len;
    if(g.side==='right'&&block.x+block.w===levelData.cols) aligned=block.y>=g.pos&&block.y+block.h<=g.pos+g.len;
    if(aligned){eliminateBlock(block,gm);return true;}
  }
  return false;
}
function spawnParticles(position,color) {
  const geo=new THREE.BoxGeometry(0.22,0.22,0.22), mat=new THREE.MeshStandardMaterial({color});
  for(let i=0;i<18;i++) {
    const mesh=new THREE.Mesh(geo,mat); mesh.position.copy(position); mesh.position.y+=0.4; scene.add(mesh);
    particles.push({mesh,velocity:new THREE.Vector3((Math.random()-0.5)*6,Math.random()*5+2,(Math.random()-0.5)*6),life:0.6});
  }
}
function eliminateBlock(block,gm) {
  spawnParticles(block.mesh.position,COLORS[block.color]);
  blocksGroup.remove(block.mesh); activeBlocks=activeBlocks.filter(b=>b!==block); selectedBlock=null;
  gm.gate.count--; gm.group.remove(gm.sprite);
  gm.sprite=null;
  if(gm.gate.count>0) {
    gm.sprite=createTextSprite(gm.gate.count);
    gm.sprite.position.set(gm.mesh.position.x,0.95,gm.mesh.position.z); gm.group.add(gm.sprite);
  } else {gm.mesh.material.color.setHex(0x475569);gm.mesh.material.emissiveIntensity=0;}
  if(activeBlocks.length===0)endGame(true);
}
function endGame(win) {
  isGameOver=true; clearInterval(timerInterval);
  $('overlay-title').textContent=win?'恭喜过关！':'时间到！';
  $('overlay-text').textContent=win?'剩余时间 '+timeLeft+' 秒':'未能在规定时间内清空积木';
  $('overlay-action').textContent=win?'下一关':'再试一次';
  $('overlay-action').dataset.win=win?'1':'0';
  $('overlay').classList.remove('hidden');
}
function nextAction(){if($('overlay-action').dataset.win==='pause'){togglePause();return;}initLevel($('overlay-action').dataset.win==='1'?currentLevel+1:currentLevel);}
function togglePause() {
  if(isGameOver)return;
  isPaused=!isPaused;
  $('overlay-title').textContent='暂停';
  $('overlay-text').textContent='游戏已暂停';
  $('overlay-action').textContent='继续游戏';
  $('overlay-action').dataset.win='pause';
  $('overlay').classList.toggle('hidden',!isPaused);
}
function updatePointer(e) {
  const r=renderer.domElement.getBoundingClientRect();
  const mouse=new THREE.Vector2(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);
  raycaster.setFromCamera(mouse,camera);
}
function onPointerDown(e) {
  if(isGameOver||isPaused)return;
  updatePointer(e);
  const meshes=activeBlocks.map(b=>b.mesh.children[0]);
  const hits=raycaster.intersectObjects(meshes,false);
  if(!hits.length)return;
  selectedBlock=hits[0].object.userData.block;
  selectedBlock.mesh.position.y=0.15;
  const point=new THREE.Vector3();
  if(raycaster.ray.intersectPlane(dragPlane,point))dragOffset.subVectors(selectedBlock.mesh.position,point);
  renderer.domElement.setPointerCapture?.(e.pointerId);
}
function onPointerMove(e) {
  if(!selectedBlock||isGameOver||isPaused)return;
  updatePointer(e);
  const point=new THREE.Vector3();
  if(!raycaster.ray.intersectPlane(dragPlane,point))return;
  const target=point.add(dragOffset);
  const ox=-(levelData.cols*CELL_SIZE)/2, oz=-(levelData.rows*CELL_SIZE)/2;
  const gx=Math.max(0,Math.min(levelData.cols-selectedBlock.w,Math.round((target.x-ox)/CELL_SIZE-selectedBlock.w/2)));
  const gy=Math.max(0,Math.min(levelData.rows-selectedBlock.h,Math.round((target.z-oz)/CELL_SIZE-selectedBlock.h/2)));
  while(selectedBlock.x!==gx) {
    const nx=selectedBlock.x+Math.sign(gx-selectedBlock.x);
    if(canPlaceAt(selectedBlock,nx,selectedBlock.y))selectedBlock.x=nx;else break;
  }
  while(selectedBlock.y!==gy) {
    const ny=selectedBlock.y+Math.sign(gy-selectedBlock.y);
    if(canPlaceAt(selectedBlock,selectedBlock.x,ny))selectedBlock.y=ny;else break;
  }
  selectedBlock.mesh.position.copy(gridToWorld(selectedBlock.x,selectedBlock.y,selectedBlock.w,selectedBlock.h));
  checkGateExit(selectedBlock);
}
function onPointerUp() {
  if(selectedBlock){selectedBlock.mesh.position.y=0;selectedBlock=null;}
}
function onResize() {
  if(!renderer||!camera)return;
  const c=$('game'); camera.aspect=c.clientWidth/c.clientHeight; camera.updateProjectionMatrix();
  renderer.setSize(c.clientWidth,c.clientHeight);
}
let lastTime=performance.now();
function animate() {
  requestAnimationFrame(animate);
  const now=performance.now(),dt=Math.min((now-lastTime)/1000,0.05);lastTime=now;
  for(let i=particles.length-1;i>=0;i--) {
    const p=particles[i];p.life-=dt;p.velocity.y-=15*dt;p.mesh.position.addScaledVector(p.velocity,dt);
    p.mesh.rotation.x+=6*dt;p.mesh.rotation.y+=6*dt;p.mesh.scale.setScalar(Math.max(0,p.life/0.6));
    if(p.life<=0){scene.remove(p.mesh);particles.splice(i,1);}
  }
  renderer.render(scene,camera);
}
initThree();