import * as THREE from 'three';
export function createScene(container){
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0xdbeafe);
  const camera=new THREE.PerspectiveCamera(42,container.clientWidth/container.clientHeight,0.1,100);
  camera.position.set(0,12.5,7.5);camera.lookAt(0,0,0.4);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.setSize(container.clientWidth,container.clientHeight);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xffffff,0x64748b,1.25));
  const light=new THREE.DirectionalLight(0xffffff,1.15);
  light.position.set(6,14,8);light.castShadow=true;
  light.shadow.mapSize.set(1024,1024);
  light.shadow.camera.left=-10;light.shadow.camera.right=10;light.shadow.camera.top=10;light.shadow.camera.bottom=-10;
  scene.add(light);
  return {scene,camera,renderer};
}