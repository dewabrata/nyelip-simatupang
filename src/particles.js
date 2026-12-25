import * as THREE from 'three';

// Lightweight 3D particle system inspired by G3 in game.js (exhaust smoke, crash sparks, pothole splashes)
export class ParticleSystem {
  constructor(scene, maxCount = 90) {
    this.max = maxCount;
    this.items = [];
    this.group = new THREE.Group();
    scene.add(this.group);

    this.geo = new THREE.SphereGeometry(0.14, 6, 5);
  }

  emit(x, y, z, { vx = 0, vy = 0.8, vz = 0, size = 0.7, life = 0.7, color = '#94a3b8', gravity = 0 } = {}) {
    if (this.items.length >= this.max) {
      const oldest = this.items.shift();
      this.group.remove(oldest.mesh);
      oldest.mesh.material.dispose();
    }
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75 });
    const mesh = new THREE.Mesh(this.geo, mat);
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(size);
    this.group.add(mesh);
    this.items.push({ mesh, vx, vy, vz, size, life, age: 0, gravity });
  }

  emitSparks(x, y, z, count = 10) {
    for (let i = 0; i < count; i++) {
      this.emit(x, y, z, {
        vx: (Math.random() - 0.5) * 6,
        vy: 1.5 + Math.random() * 3.2,
        vz: (Math.random() - 0.5) * 6,
        size: 0.45 + Math.random() * 0.35,
        life: 0.45 + Math.random() * 0.25,
        color: i % 2 === 0 ? '#ffb000' : '#ff4d2e',
        gravity: 9.5
      });
    }
  }

  emitSplash(x, y, z, count = 8) {
    for (let i = 0; i < count; i++) {
      this.emit(x, y, z, {
        vx: (Math.random() - 0.5) * 4,
        vy: 1.4 + Math.random() * 2.4,
        vz: (Math.random() - 0.5) * 4,
        size: 0.5 + Math.random() * 0.4,
        life: 0.55,
        color: '#cbd5e1',
        gravity: 8.0
      });
    }
  }

  emitExhaust(x, y, z) {
    this.emit(x, y, z, {
      vx: (Math.random() - 0.5) * 0.4,
      vy: 0.55 + Math.random() * 0.35,
      vz: (Math.random() - 0.5) * 0.4,
      size: 0.55,
      life: 0.6,
      color: '#cbd5e1',
      gravity: -0.4
    });
  }

  update(dt) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.age += dt;
      if (it.age >= it.life) {
        this.group.remove(it.mesh);
        it.mesh.material.dispose();
        this.items.splice(i, 1);
        continue;
      }
      it.vy -= it.gravity * dt;
      it.mesh.position.x += it.vx * dt;
      it.mesh.position.y += it.vy * dt;
      it.mesh.position.z += it.vz * dt;
      const frac = 1 - it.age / it.life;
      it.mesh.material.opacity = frac * 0.72;
      it.mesh.scale.setScalar(it.size * (1 + (1 - frac) * 0.9));
    }
  }
}
