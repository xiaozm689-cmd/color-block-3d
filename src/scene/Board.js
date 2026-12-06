import * as THREE from 'three';
import { COLORS, CELL_SIZE } from '../config/levels.js';

export function gridToWorld(level, gx, gy, w = 1, h = 1) {
  const offsetX = -(level.cols * CELL_SIZE) / 2;
  const offsetZ = -(level.rows * CELL_SIZE) / 2;
  return new THREE.Vector3(
    offsetX + (gx + w / 2) * CELL_SIZE,
    0,
    offsetZ + (gy + h / 2) * CELL_SIZE
  );
}

export function createTextSprite(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 10;
  ctx.font = 'bold 72px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeText(String(text), 64, 64);
  ctx.fillText(String(text), 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  const material = new THREE.SpriteMaterial({ map: texture, depthTest: false });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(0.85, 0.85, 1);
  return sprite;
}

export function createBoard(levelData) {
  const group = new THREE.Group();
  const gates = [];
  const boardWidth = levelData.cols * CELL_SIZE;
  const boardHeight = levelData.rows * CELL_SIZE;

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(boardWidth + 0.8, 0.5, boardHeight + 0.8),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 })
  );
  base.position.y = -0.3;
  base.receiveShadow = true;
  group.add(base);

  for (let y = 0; y < levelData.rows; y++) {
    for (let x = 0; x < levelData.cols; x++) {
      const blocked = levelData.blocked.some(cell => cell.x === x && cell.y === y);
      const pos = gridToWorld(levelData, x, y);
      if (blocked) {
        const wall = new THREE.Mesh(
          new THREE.BoxGeometry(CELL_SIZE, 0.75, CELL_SIZE),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 })
        );
        wall.position.set(pos.x, 0.25, pos.z);
        group.add(wall);
      } else {
        const tile = new THREE.Mesh(
          new THREE.BoxGeometry(CELL_SIZE * 0.94, 0.08, CELL_SIZE * 0.94),
          new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.8 })
        );
        tile.position.set(pos.x, -0.02, pos.z);
        tile.receiveShadow = true;
        group.add(tile);
      }
    }
  }

  const wallThickness = 0.35;
  const wallHeight = 0.75;
  const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x1e293b });
  const borders = [
    { w: boardWidth + wallThickness * 2, d: wallThickness, x: 0, z: -boardHeight / 2 - wallThickness / 2 },
    { w: boardWidth + wallThickness * 2, d: wallThickness, x: 0, z: boardHeight / 2 + wallThickness / 2 },
    { w: wallThickness, d: boardHeight, x: -boardWidth / 2 - wallThickness / 2, z: 0 },
    { w: wallThickness, d: boardHeight, x: boardWidth / 2 + wallThickness / 2, z: 0 }
  ];
  borders.forEach(border => {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(border.w, wallHeight, border.d),
      wallMaterial
    );
    mesh.position.set(border.x, 0.25, border.z);
    group.add(mesh);
  });

  levelData.gates.forEach(gate => {
    const gateGroup = new THREE.Group();
    const color = COLORS[gate.color];
    const material = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.35
    });
    let mesh;
    let pos;
    if (gate.side === 'top' || gate.side === 'bottom') {
      pos = gridToWorld(levelData, gate.pos, gate.side === 'top' ? -0.45 : levelData.rows - 0.55, gate.len, 1);
      mesh = new THREE.Mesh(
        new THREE.BoxGeometry(gate.len * CELL_SIZE * 0.95, 0.82, 0.42),
        material
      );
    } else {
      pos = gridToWorld(levelData, gate.side === 'left' ? -0.45 : levelData.cols - 0.55, gate.pos, 1, gate.len);
      mesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.82, gate.len * CELL_SIZE * 0.95),
        material
      );
    }
    mesh.position.set(pos.x, 0.3, pos.z);
    gateGroup.add(mesh);
    const sprite = createTextSprite(gate.count);
    sprite.position.set(pos.x, 0.95, pos.z);
    gateGroup.add(sprite);
    group.add(gateGroup);
    gates.push({ gate, mesh, sprite, group: gateGroup });
  });

  return { group, gates };
}

export function createBlockMesh(block) {
  const group = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({
    color: COLORS[block.color],
    roughness: 0.3,
    metalness: 0.05
  });
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(block.w * CELL_SIZE - 0.08, 0.65, block.h * CELL_SIZE - 0.08),
    material
  );
  body.position.y = 0.325;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const studGeometry = new THREE.CylinderGeometry(0.22, 0.22, 0.14, 16);
  for (let sx = 0; sx < block.w; sx++) {
    for (let sz = 0; sz < block.h; sz++) {
      const stud = new THREE.Mesh(studGeometry, material);
      stud.position.set(
        (sx - (block.w - 1) / 2) * CELL_SIZE,
        0.7,
        (sz - (block.h - 1) / 2) * CELL_SIZE
      );
      stud.castShadow = true;
      group.add(stud);
    }
  }
  return group;
}