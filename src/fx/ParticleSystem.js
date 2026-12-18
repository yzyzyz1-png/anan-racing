import * as THREE from 'three';

function makeCircleSpriteTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.85)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Pooled 3D particle emitter for drift smoke, blue/orange sparks, and nitro flames.
 */
export class ParticleSystem {
  constructor(scene, maxCount = 460) {
    this.maxCount = maxCount;
    this.cursor = 0;
    this.particles = [];

    const positions = new Float32Array(maxCount * 3);
    const colors = new Float32Array(maxCount * 3);

    for (let i = 0; i < maxCount; i++) {
      this.particles.push({
        active: false,
        life: 0,
        maxLife: 1,
        vx: 0,
        vy: 0,
        vz: 0,
        r: 1,
        g: 1,
        b: 1,
        drag: 0.94,
        gravity: 0
      });
      positions[i * 3 + 1] = -999;
    }

    this.geo = new THREE.BufferGeometry();
    this.posAttr = new THREE.BufferAttribute(positions, 3);
    this.colAttr = new THREE.BufferAttribute(colors, 3);
    this.posAttr.setUsage(THREE.DynamicDrawUsage);
    this.colAttr.setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('position', this.posAttr);
    this.geo.setAttribute('color', this.colAttr);

    this.mat = new THREE.PointsMaterial({
      size: 0.95,
      map: makeCircleSpriteTexture(),
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    this.points = new THREE.Points(this.geo, this.mat);
    this.points.frustumCulled = false;
    scene.add(this.points);
  }

  emit(pos, vel, colorHex, maxLife = 0.45, gravity = 0, drag = 0.93) {
    const idx = this.cursor;
    this.cursor = (this.cursor + 1) % this.maxCount;
    const p = this.particles[idx];
    p.active = true;
    p.life = maxLife;
    p.maxLife = maxLife;
    p.vx = vel.x;
    p.vy = vel.y;
    p.vz = vel.z;
    p.drag = drag;
    p.gravity = gravity;

    const c = new THREE.Color(colorHex);
    p.r = c.r;
    p.g = c.g;
    p.b = c.b;

    this.posAttr.setXYZ(idx, pos.x, pos.y, pos.z);
    this.colAttr.setXYZ(idx, p.r, p.g, p.b);
  }

  emitDriftSmoke(pos, driftDir) {
    this.emit(
      {
        x: pos.x + (Math.random() - 0.5) * 0.35,
        y: pos.y + 0.08,
        z: pos.z + (Math.random() - 0.5) * 0.35
      },
      {
        x: (Math.random() - 0.5) * 2.2 - driftDir * 1.4,
        y: 1.0 + Math.random() * 1.4,
        z: (Math.random() - 0.5) * 2.2
      },
      0xdbeafe,
      0.42,
      -0.6,
      0.92
    );
  }

  emitSparks(pos, tierColor) {
    for (let i = 0; i < 2; i++) {
      this.emit(
        pos,
        {
          x: (Math.random() - 0.5) * 8.0,
          y: 2.0 + Math.random() * 4.5,
          z: (Math.random() - 0.5) * 8.0
        },
        tierColor,
        0.26,
        -12.0,
        0.95
      );
    }
  }

  emitFlame(pos, backwardDir, colorHex = 0x38bdf8) {
    this.emit(
      {
        x: pos.x + (Math.random() - 0.5) * 0.16,
        y: pos.y + (Math.random() - 0.5) * 0.12,
        z: pos.z + (Math.random() - 0.5) * 0.16
      },
      {
        x: backwardDir.x * (7 + Math.random() * 4) + (Math.random() - 0.5) * 1.2,
        y: 0.4 + Math.random() * 0.8,
        z: backwardDir.z * (7 + Math.random() * 4) + (Math.random() - 0.5) * 1.2
      },
      colorHex,
      0.22,
      0,
      0.9
    );
  }

  emitBurst(pos, colorHex, count = 16) {
    for (let i = 0; i < count; i++) {
      this.emit(
        pos,
        {
          x: (Math.random() - 0.5) * 11,
          y: 2 + Math.random() * 7,
          z: (Math.random() - 0.5) * 11
        },
        colorHex,
        0.48,
        -9,
        0.94
      );
    }
  }

  update(dt) {
    for (let i = 0; i < this.maxCount; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        this.posAttr.setY(i, -999);
        continue;
      }
      p.vy += p.gravity * dt;
      const damp = Math.pow(p.drag, dt * 60);
      p.vx *= damp;
      p.vy *= damp;
      p.vz *= damp;

      const x = this.posAttr.getX(i) + p.vx * dt;
      const y = Math.max(0.05, this.posAttr.getY(i) + p.vy * dt);
      const z = this.posAttr.getZ(i) + p.vz * dt;
      this.posAttr.setXYZ(i, x, y, z);

      const fade = p.life / p.maxLife;
      this.colAttr.setXYZ(i, p.r * fade, p.g * fade, p.b * fade);
    }
    this.posAttr.needsUpdate = true;
    this.colAttr.needsUpdate = true;
  }
}
