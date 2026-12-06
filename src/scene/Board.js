import * as THREE from 'three';
import { COLORS } from '../config/levels.js';
const CELL=1.1;
export const cellSize=CELL;
export function gridToWorld(level,x,y,w=1,h=1){
 const ox=-(level.cols*CELL)/2,oz=-(level.rows*CELL)/2;
 return new THREE.Vector3(ox+(x+w/2)*CELL,0,oz+(y+h/2)*CELL);
}
export function createBoard(level){
 const group=new THREE.Group(),bw=level.cols*CELL,bh=level.rows*CELL;
 const base=new THREE.Mesh(new THREE.BoxGeometry(bw+.8,.5,bh+.8),new THREE.MeshStandardMaterial({color:0x334155,roughness:.75}));
 base.position.y=-.3;base.receiveShadow=true;group.add(base);
 for(let y=0;y<level.rows;y++)for(let x=0;x<level.cols;x++){
  const p=gridToWorld(level,x,y);
  const blocked=level.blocked.some(c=>c.x===x&&c.y===y);
  const tile=new THREE.Mesh(new THREE.BoxGeometry(CELL*.94,blocked?.72:.08,CELL*.94),new THREE.MeshStandardMaterial({color:blocked?0x1e293b:0x64748b,roughness:.8}));
  tile.position.set(p.x,blocked?.32:-.02,p.z);tile.receiveShadow=true;group.add(tile);
 }
 const t=.35,h=.75,mat=new THREE.MeshStandardMaterial({color:0x1e293b});
 const borders=[{w:bw+t*2,d:t,x:0,z:-bh/2-t/2},{w:bw+t*2,d:t,x:0,z:bh/2+t/2},{w:t,d:bh,x:-bw/2-t/2,z:0},{w:t,d:bh,x:bw/2+t/2,z:0}];
 for(const b of borders){const m=new THREE.Mesh(new THREE.BoxGeometry(b.w,h,b.d),mat);m.position.set(b.x,.25,b.z);group.add(m);}
 const gates=[];
 for(const gate of level.gates){
  const g=new THREE.Group(),color=COLORS[gate.color],material=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.22});
  const p=gate.side==='top'?gridToWorld(level,gate.pos,-.45,gate.len,1):gate.side==='bottom'?gridToWorld(level,gate.pos,level.rows-.55,gate.len,1):gate.side==='left'?gridToWorld(level,-.45,gate.pos,1,gate.len):gridToWorld(level,level.cols-.55,gate.pos,1,gate.len);
  const mesh=new THREE.Mesh(gate.side==='top'||gate.side==='bottom'?new THREE.BoxGeometry(gate.len*CELL*.95,.82,.42):new THREE.BoxGeometry(.42,.82,gate.len*CELL*.95),material);
  mesh.position.set(p.x,.3,p.z);g.add(mesh);
  const label=makeLabel(gate.count);label.position.set(p.x,.95,p.z);g.add(label);group.add(g);
  gates.push({data:gate,mesh,label,group:g});
 }
 return {group,gates};
}
function makeLabel(value){
 const c=document.createElement('canvas');c.width=128;c.height=128;const ctx=c.getContext('2d');
 ctx.font='bold 72px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=10;ctx.strokeStyle='#0f172a';ctx.fillStyle='#fff';ctx.strokeText(String(value),64,64);ctx.fillText(String(value),64,64);
 const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));sprite.scale.set(.85,.85,1);return sprite;
}
export function createBlockMesh(block){
 const group=new THREE.Group(),mat=new THREE.MeshStandardMaterial({color:COLORS[block.color],roughness:.32,metalness:.02});
 const body=new THREE.Mesh(new THREE.BoxGeometry(block.w*CELL-.08,.65,block.h*CELL-.08),mat);
 body.position.y=.325;body.castShadow=true;body.receiveShadow=true;group.add(body);
 const studGeo=new THREE.CylinderGeometry(.22,.22,.14,16);
 for(let x=0;x<block.w;x++)for(let y=0;y<block.h;y++){const stud=new THREE.Mesh(studGeo,mat);stud.position.set((x-(block.w-1)/2)*CELL,.7,(y-(block.h-1)/2)*CELL);stud.castShadow=true;group.add(stud);}
 return group;
}