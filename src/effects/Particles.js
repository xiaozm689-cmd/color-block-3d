import * as THREE from 'three';
import { COLORS } from '../config/levels.js';
export class Particles{
 constructor(scene){this.scene=scene;this.items=[];}
 burst(position,colorName){
  const geo=new THREE.BoxGeometry(.18,.18,.18),mat=new THREE.MeshStandardMaterial({color:COLORS[colorName]});
  for(let i=0;i<18;i++){const mesh=new THREE.Mesh(geo,mat);mesh.position.copy(position);mesh.position.y+=.4;this.scene.add(mesh);this.items.push({mesh,velocity:new THREE.Vector3((Math.random()-.5)*5,Math.random()*4+1,(Math.random()-.5)*5),life:.65});}
 }
 update(dt){for(let i=this.items.length-1;i>=0;i--){const p=this.items[i];p.life-=dt;p.velocity.y-=13*dt;p.mesh.position.addScaledVector(p.velocity,dt);p.mesh.rotation.x+=5*dt;p.mesh.rotation.y+=5*dt;p.mesh.scale.setScalar(Math.max(0,p.life/.65));if(p.life<=0){this.scene.remove(p.mesh);p.mesh.geometry.dispose();this.items.splice(i,1);}}}
 dispose(){for(const p of this.items)this.scene.remove(p.mesh);this.items=[];}
}