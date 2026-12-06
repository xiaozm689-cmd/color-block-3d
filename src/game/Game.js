import * as THREE from 'three';
import { LEVELS } from '../config/levels.js';
import { createScene } from '../scene/Scene.js';
import { createBoard,createBlockMesh,gridToWorld } from '../scene/Board.js';
import { canPlaceAt,moveToward } from './Collision.js';
import { Particles } from '../effects/Particles.js';
import { HUD } from '../ui/HUD.js';

export class Game{
 constructor(container){
  this.container=container;const setup=createScene(container);Object.assign(this,setup);
  this.hud=new HUD();this.particles=new Particles(this.scene);this.levelIndex=0;this.blocks=[];this.gates=[];this.selected=null;this.dragOffset=new THREE.Vector3();this.plane=new THREE.Plane(new THREE.Vector3(0,1,0),-.5);this.raycaster=new THREE.Raycaster();this.pointer=new THREE.Vector2();this.running=false;this.last=0;this.timeLeft=0;
  this.onDown=this.onPointerDown.bind(this);this.onMove=this.onPointerMove.bind(this);this.onUp=this.onPointerUp.bind(this);this.onResize=this.resize.bind(this);
  this.renderer.domElement.addEventListener('pointerdown',this.onDown);window.addEventListener('pointermove',this.onMove);window.addEventListener('pointerup',this.onUp);window.addEventListener('pointercancel',this.onUp);window.addEventListener('resize',this.onResize);
  this.hud.onRestart=()=>this.loadLevel(this.levelIndex);this.hud.onContinue=()=>this.loadLevel(this.won?this.levelIndex+1:this.levelIndex);
 }
 start(){this.loadLevel(0);this.running=true;this.last=performance.now();this.animate();}
 loadLevel(index){
  this.levelIndex=index%LEVELS.length;this.level=structuredClone(LEVELS[this.levelIndex]);this.hud.showLevel(this.levelIndex+1);this.gameOver=false;this.won=false;this.timeLeft=this.level.time;this.hud.setTime(this.timeLeft);
  if(this.boardGroup)this.scene.remove(this.boardGroup);if(this.blocksGroup)this.scene.remove(this.blocksGroup);
  this.boardGroup=new THREE.Group();this.blocksGroup=new THREE.Group();this.scene.add(this.boardGroup,this.blocksGroup);
  const board=createBoard(this.level);this.boardGroup.add(board.group);this.gates=board.gates;
  this.blocks=this.level.blocks.map((data,id)=>{const block={...data,id};block.mesh=createBlockMesh(block);block.mesh.position.copy(gridToWorld(this.level,block.x,block.y,block.w,block.h));block.mesh.userData.block=block;this.blocksGroup.add(block.mesh);return block;});
  this.accumulator=0;
 }
 animate(){
  if(!this.running)return;requestAnimationFrame(()=>this.animate());const now=performance.now(),dt=Math.min((now-this.last)/1000,.05);this.last=now;
  if(!this.gameOver){this.accumulator+=dt;if(this.accumulator>=1){const seconds=Math.floor(this.accumulator);this.accumulator-=seconds;this.timeLeft=Math.max(0,this.timeLeft-seconds);this.hud.setTime(this.timeLeft);if(this.timeLeft<=0)this.endGame(false);}}
  this.particles.update(dt);this.renderer.render(this.scene,this.camera);
 }
 pointerToPlane(e){const rect=this.renderer.domElement.getBoundingClientRect();this.pointer.x=((e.clientX-rect.left)/rect.width)*2-1;this.pointer.y=-((e.clientY-rect.top)/rect.height)*2+1;this.raycaster.setFromCamera(this.pointer,this.camera);const point=new THREE.Vector3();return this.raycaster.ray.intersectPlane(this.plane,point)?point:null;}
 onPointerDown(e){
  if(this.gameOver)return;const point=this.pointerToPlane(e);if(!point)return;
  this.raycaster.setFromCamera(this.pointer,this.camera);
  const meshes=this.blocks.map(b=>b.mesh.children[0]);const hits=this.raycaster.intersectObjects(meshes,false);if(!hits.length)return;
  this.selected=hits[0].object.parent.userData.block||hits[0].object.userData.block;
  if(!this.selected){this.selected=this.blocks.find(b=>b.mesh===hits[0].object.parent);}
  if(!this.selected)return;
  this.dragOffset.subVectors(this.selected.mesh.position,point);this.selected.mesh.position.y=.15;
  this.renderer.domElement.setPointerCapture?.(e.pointerId);
 }
 onPointerMove(e){
  if(!this.selected||this.gameOver)return;const point=this.pointerToPlane(e);if(!point)return;
  const target=point.add(this.dragOffset),ox=-(this.level.cols*1.1)/2,oz=-(this.level.rows*1.1)/2;
  const gx=Math.round((target.x-ox)/1.1-this.selected.w/2),gy=Math.round((target.z-oz)/1.1-this.selected.h/2);
  moveToward(this.level,this.blocks,this.selected,gx,gy);
  this.selected.mesh.position.copy(gridToWorld(this.level,this.selected.x,this.selected.y,this.selected.w,this.selected.h));this.selected.mesh.position.y=.15;
  this.checkExit(this.selected);
 }
 onPointerUp(){if(this.selected){this.selected.mesh.position.y=0;this.selected=null;}}
 checkExit(block){
  for(const gate of this.gates){
   const g=gate.data;if(g.count<=0||!(g.color===block.color||g.color==='cyan'))continue;
   let aligned=false;
   if(g.side==='top'&&block.y===0)aligned=block.x>=g.pos&&block.x+block.w<=g.pos+g.len;
   if(g.side==='bottom'&&block.y+block.h===this.level.rows)aligned=block.x>=g.pos&&block.x+block.w<=g.pos+g.len;
   if(g.side==='left'&&block.x===0)aligned=block.y>=g.pos&&block.y+block.h<=g.pos+g.len;
   if(g.side==='right'&&block.x+block.w===this.level.cols)aligned=block.y>=g.pos&&block.y+block.h<=g.pos+g.len;
   if(aligned){this.eliminate(block,gate);return;}
  }
 }
 eliminate(block,gate){
  this.particles.burst(block.mesh.position,block.color);this.blocksGroup.remove(block.mesh);this.blocks=this.blocks.filter(b=>b!==block);this.selected=null;
  gate.data.count--;gate.group.remove(gate.label);
  if(gate.data.count>0){
    gate.label=this.makeCountSprite(gate.data.count);gate.label.position.set(gate.mesh.position.x,.95,gate.mesh.position.z);gate.group.add(gate.label);
  }else{gate.mesh.material.color.setHex(0x475569);gate.mesh.material.emissiveIntensity=0;}
  if(this.blocks.length===0)this.endGame(true);
 }
 makeCountSprite(value){
  const c=document.createElement('canvas');c.width=128;c.height=128;const ctx=c.getContext('2d');ctx.font='bold 72px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=10;ctx.strokeStyle='#0f172a';ctx.fillStyle='#fff';ctx.strokeText(String(value),64,64);ctx.fillText(String(value),64,64);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));s.scale.set(.85,.85,1);return s;
 }
 endGame(win){if(this.gameOver)return;this.gameOver=true;this.won=win;this.hud.showEnd(win,this.timeLeft);}
 resize(){const w=this.container.clientWidth,h=this.container.clientHeight;if(!w||!h)return;this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.renderer.setSize(w,h);}
 dispose(){this.running=false;this.renderer.domElement.removeEventListener('pointerdown',this.onDown);window.removeEventListener('pointermove',this.onMove);window.removeEventListener('pointerup',this.onUp);window.removeEventListener('pointercancel',this.onUp);window.removeEventListener('resize',this.onResize);this.particles.dispose();this.renderer.dispose();}
}