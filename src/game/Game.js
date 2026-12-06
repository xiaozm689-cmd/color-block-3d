import * as THREE from 'three';
import { LEVELS, COLORS, CELL_SIZE } from '../config/levels.js';
import { createScene } from '../scene/Scene.js';
import { createBoard, createBlockMesh, createTextSprite, gridToWorld } from '../scene/Board.js';
import { moveBlockToward } from './Collision.js';
import { Particles } from '../effects/Particles.js';
import { HUD } from '../ui/HUD.js';

export class Game {
  constructor(container) {
    this.container = container;
    const setup = createScene(container);
    this.scene = setup.scene;
    this.camera = setup.camera;
    this.renderer = setup.renderer;

    this.hud = new HUD();
    this.particles = new Particles(this.scene);
    this.currentLevel = 0;
    this.levelData = null;
    this.activeBlocks = [];
    this.gateMeshes = [];
    this.selectedBlock = null;
    this.dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.5);
    this.dragOffset = new THREE.Vector3();
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    this.lastTime = performance.now();
    this.timeLeft = 0;
    this.timerInterval = null;
    this.isGameOver = false;

    this.onDown = this.onPointerDown.bind(this);
    this.onMove = this.onPointerMove.bind(this);
    this.onUp = this.onPointerUp.bind(this);
    this.onResize = this.onWindowResize.bind(this);

    this.renderer.domElement.addEventListener('pointerdown', this.onDown);
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.onUp);
    window.addEventListener('resize', this.onResize);

    this.hud.onRestart = () => this.initLevel(this.currentLevel);
    this.hud.onNext = () => this.nextAction();
  }

  start() {
    this.initLevel(0);
    this.animate();
  }

  initLevel(index) {
    this.currentLevel = index % LEVELS.length;
    this.levelData = JSON.parse(JSON.stringify(LEVELS[this.currentLevel]));
    this.isGameOver = false;
    this.hud.showLevel(this.currentLevel + 1);

    if (this.boardGroup) this.scene.remove(this.boardGroup);
    if (this.blocksGroup) this.scene.remove(this.blocksGroup);
    this.boardGroup = new THREE.Group();
    this.blocksGroup = new THREE.Group();
    this.scene.add(this.boardGroup);
    this.scene.add(this.blocksGroup);

    this.activeBlocks = [];
    this.gateMeshes = [];

    const board = createBoard(this.levelData);
    this.boardGroup.add(board.group);
    this.gateMeshes = board.gates;

    this.levelData.blocks.forEach((data, index) => {
      const group = createBlockMesh(data);
      const worldPosition = gridToWorld(this.levelData, data.x, data.y, data.w, data.h);
      group.position.copy(worldPosition);
      this.blocksGroup.add(group);
      const block = { ...data, id: index, mesh: group };
      group.children[0].userData.block = block;
      this.activeBlocks.push(block);
    });

    clearInterval(this.timerInterval);
    this.timeLeft = this.levelData.time;
    this.hud.updateTimer(this.timeLeft);
    this.timerInterval = setInterval(() => {
      if (this.isGameOver) return;
      this.timeLeft--;
      this.hud.updateTimer(this.timeLeft);
      if (this.timeLeft <= 0) this.endGame(false);
    }, 1000);
  }

  nextAction() {
    const won = this.hud.button.dataset.win === '1';
    this.initLevel(won ? this.currentLevel + 1 : this.currentLevel);
  }

  updateMouse(event) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  onPointerDown(event) {
    if (this.isGameOver) return;
    this.updateMouse(event);
    this.raycaster.setFromCamera(this.mouse, this.camera);
    const meshes = this.activeBlocks.map(block => block.mesh.children[0]);
    const hits = this.raycaster.intersectObjects(meshes);
    if (hits.length > 0) {
      this.selectedBlock = hits[0].object.userData.block;
      this.selectedBlock.mesh.position.y = 0.15;
      const hitPoint = new THREE.Vector3();
      this.raycaster.ray.intersectPlane(this.dragPlane, hitPoint);
      this.dragOffset.subVectors(this.selectedBlock.mesh.position, hitPoint);
    }
  }

  onPointerMove(event) {
    if (!this.selectedBlock || this.isGameOver) return;
    this.updateMouse(event);
    this.raycaster.setFromCamera(this.mouse, this.camera);
    const hitPoint = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(this.dragPlane, hitPoint)) return;
    const targetWorld = hitPoint.add(this.dragOffset);
    const offsetX = -(this.levelData.cols * CELL_SIZE) / 2;
    const offsetZ = -(this.levelData.rows * CELL_SIZE) / 2;
    const targetGX = Math.round((targetWorld.x - offsetX) / CELL_SIZE - this.selectedBlock.w / 2);
    const targetGY = Math.round((targetWorld.z - offsetZ) / CELL_SIZE - this.selectedBlock.h / 2);

    moveBlockToward(this.levelData, this.selectedBlock, targetGX, targetGY, this.activeBlocks);
    const snapPosition = gridToWorld(
      this.levelData,
      this.selectedBlock.x,
      this.selectedBlock.y,
      this.selectedBlock.w,
      this.selectedBlock.h
    );
    this.selectedBlock.mesh.position.x = snapPosition.x;
    this.selectedBlock.mesh.position.z = snapPosition.z;
    this.checkGateExit(this.selectedBlock);
  }

  onPointerUp() {
    if (this.selectedBlock) {
      this.selectedBlock.mesh.position.y = 0;
      this.selectedBlock = null;
    }
  }

  checkGateExit(block) {
    for (const gateMesh of this.gateMeshes) {
      const gate = gateMesh.gate;
      if (gate.count <= 0) continue;
      const colorMatch = gate.color === block.color || gate.color === 'cyan';
      if (!colorMatch) continue;
      let aligned = false;
      if (gate.side === 'top' && block.y === 0) {
        aligned = block.x >= gate.pos && block.x + block.w <= gate.pos + gate.len;
      } else if (gate.side === 'bottom' && block.y + block.h === this.levelData.rows) {
        aligned = block.x >= gate.pos && block.x + block.w <= gate.pos + gate.len;
      } else if (gate.side === 'left' && block.x === 0) {
        aligned = block.y >= gate.pos && block.y + block.h <= gate.pos + gate.len;
      } else if (gate.side === 'right' && block.x + block.w === this.levelData.cols) {
        aligned = block.y >= gate.pos && block.y + block.h <= gate.pos + gate.len;
      }
      if (aligned) {
        this.eliminateBlock(block, gateMesh);
        return true;
      }
    }
    return false;
  }

  eliminateBlock(block, gateMesh) {
    this.particles.spawn(block.mesh.position, COLORS[block.color]);
    this.blocksGroup.remove(block.mesh);
    this.activeBlocks = this.activeBlocks.filter(item => item !== block);
    this.selectedBlock = null;
    gateMesh.gate.count--;
    gateMesh.group.remove(gateMesh.sprite);
    if (gateMesh.gate.count > 0) {
      gateMesh.sprite = createTextSprite(String(gateMesh.gate.count));
      gateMesh.sprite.position.set(gateMesh.mesh.position.x, 0.95, gateMesh.mesh.position.z);
      gateMesh.group.add(gateMesh.sprite);
    } else {
      gateMesh.mesh.material.color.setHex(0x475569);
      gateMesh.mesh.material.emissiveIntensity = 0;
    }
    if (this.activeBlocks.length === 0) this.endGame(true);
  }

  endGame(win) {
    this.isGameOver = true;
    clearInterval(this.timerInterval);
    this.hud.showEnd(win, this.timeLeft);
  }

  onWindowResize() {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    const now = performance.now();
    const dt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    this.particles.update(dt);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    clearInterval(this.timerInterval);
    this.renderer.domElement.removeEventListener('pointerdown', this.onDown);
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    window.removeEventListener('pointercancel', this.onUp);
    window.removeEventListener('resize', this.onResize);
    this.particles.dispose();
    this.renderer.dispose();
  }
}