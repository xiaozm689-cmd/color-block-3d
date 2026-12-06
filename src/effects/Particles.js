import * as THREE from 'three';

export class Particles {
  constructor(scene) {
    this.scene = scene;
    this.items = [];
  }

  spawn(position, colorHex) {
    const geometry = new THREE.BoxGeometry(0.22, 0.22, 0.22);
    const material = new THREE.MeshStandardMaterial({ color: colorHex });
    for (let i = 0; i < 18; i++) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.copy(position);
      mesh.position.y += 0.4;
      const velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 6,
        Math.random() * 5 + 2,
        (Math.random() - 0.5) * 6
      );
      this.scene.add(mesh);
      this.items.push({ mesh, velocity, life: 0.6 });
    }
  }

  update(dt) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const particle = this.items[i];
      particle.life -= dt;
      particle.velocity.y -= 15 * dt;
      particle.mesh.position.addScaledVector(particle.velocity, dt);
      particle.mesh.rotation.x += 6 * dt;
      particle.mesh.rotation.y += 6 * dt;
      particle.mesh.scale.setScalar(Math.max(0, particle.life / 0.6));
      if (particle.life <= 0) {
        this.scene.remove(particle.mesh);
        this.items.splice(i, 1);
      }
    }
  }

  dispose() {
    this.items.forEach(({ mesh }) => this.scene.remove(mesh));
    this.items = [];
  }
}