import * as THREE from 'three';
import { ITEMS } from '../config/racers.js';

function createItemBoxTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#7c3aed');
  grad.addColorStop(0.5, '#2563eb');
  grad.addColorStop(1, '#db2777');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 18;
  ctx.strokeRect(12, 12, 232, 232);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 165px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 128, 138);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTrapRingTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.strokeStyle = 'rgba(251, 113, 133, 0.9)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(251, 113, 133, 0.25)';
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class TrackObjects {
  constructor(scene, track, textureLoader) {
    this.scene = scene;
    this.track = track;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.boxes = [];
    this.traps = [];

    this.yarnTex = textureLoader.load(ITEMS.yarn.icon);
    this.yarnTex.colorSpace = THREE.SRGBColorSpace;
    this.ringTex = createTrapRingTexture();
    this.boxTex = createItemBoxTexture();
    this.boxGeo = new THREE.BoxGeometry(2.1, 2.1, 2.1);
    this.boxMat = new THREE.MeshStandardMaterial({
      map: this.boxTex,
      emissive: 0x6d28d9,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.92,
      roughness: 0.2,
      metalness: 0.35
    });

    this._initItemBoxes();
  }

  _initItemBoxes() {
    const lanes = [-5.4, 0, 5.4];
    let idx = 0;
    for (const s of this.track.itemGroupSs) {
      for (const lat of lanes) {
        const mesh = new THREE.Mesh(this.boxGeo, this.boxMat);
        const p = this.track.getWorldPos(s, lat, 1.55);
        mesh.position.copy(p);
        this.group.add(mesh);
        this.boxes.push({
          idx: idx++,
          s,
          lateral: lat,
          mesh,
          baseY: p.y,
          respawnTimer: 0
        });
      }
    }
  }

  markBoxTaken(idx) {
    const b = this.boxes[idx];
    if (b && b.respawnTimer <= 0) {
      b.respawnTimer = 5.0;
      b.mesh.visible = false;
    }
  }

  dispose() {
    this.resetTraps();
    this.scene.remove(this.group);
    this.boxGeo.dispose();
    this.boxMat.dispose();
    this.boxTex.dispose();
    this.ringTex.dispose();
  }

  spawnYarnTrap(s, lateral, ownerId) {
    const trapGroup = new THREE.Group();
    const p = this.track.getWorldPos(s, lateral, 0);
    trapGroup.position.copy(p);

    const ring = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 3.2),
      new THREE.MeshBasicMaterial({ map: this.ringTex, transparent: true, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    trapGroup.add(ring);

    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: this.yarnTex, transparent: true })
    );
    sprite.scale.set(2.3, 2.3, 1);
    sprite.position.y = 1.05;
    trapGroup.add(sprite);

    this.group.add(trapGroup);
    this.traps.push({
      s: this.track.wrapS(s),
      lateral,
      ownerId,
      safeTimer: 0.9,
      life: 26,
      group: trapGroup,
      sprite
    });
  }

  resetTraps() {
    for (const t of this.traps) {
      this.group.remove(t.group);
    }
    this.traps.length = 0;
    for (const b of this.boxes) {
      b.respawnTimer = 0;
      b.mesh.visible = true;
    }
  }

  _wrappedDistS(a, b) {
    const L = this.track.totalLength;
    let d = Math.abs(a - b);
    if (d > L * 0.5) d = L - d;
    return d;
  }

  update(dt, time, racers, particles, audio, onEvent, onBoxTaken = null) {
    for (const b of this.boxes) {
      if (b.respawnTimer > 0) {
        b.respawnTimer -= dt;
        if (b.respawnTimer <= 0) {
          b.mesh.visible = true;
        }
        continue;
      }
      b.mesh.rotation.y = time * 1.9 + b.lateral;
      b.mesh.rotation.x = Math.sin(time * 2.2 + b.s) * 0.25;
      b.mesh.position.y = b.baseY + Math.sin(time * 3.4 + b.lateral) * 0.25;

      for (const r of racers) {
        if (r.finished || r.isRemote) continue;
        if (this._wrappedDistS(r.s, b.s) < 3.4 && Math.abs(r.lateral - b.lateral) < 2.25) {
          b.respawnTimer = 5.0;
          b.mesh.visible = false;
          particles.emitBurst(b.mesh.position, 0xfde047, 14);
          onBoxTaken?.(b.idx);
          if (!r.item) {
            const pool = ['nitro', 'shield', 'yarn'];
            r.item = pool[Math.floor(Math.random() * pool.length)];
            if (r.isPlayer) {
              audio.playPickup();
              onEvent(`抽到道具：${ITEMS[r.item].name}`, ITEMS[r.item].color);
            }
          } else if (r.isPlayer) {
            audio.playPickup();
          }
          break;
        }
      }
    }

    for (let i = this.traps.length - 1; i >= 0; i--) {
      const t = this.traps[i];
      t.life -= dt;
      if (t.safeTimer > 0) t.safeTimer -= dt;
      t.sprite.position.y = 1.05 + Math.sin(time * 5 + i) * 0.14;
      t.sprite.material.rotation = Math.sin(time * 3 + i) * 0.15;

      if (t.life <= 0) {
        this.group.remove(t.group);
        this.traps.splice(i, 1);
        continue;
      }

      let hit = false;
      for (const r of racers) {
        if (r.finished) continue;
        if (t.safeTimer > 0 && r.id === t.ownerId) continue;
        if (this._wrappedDistS(r.s, t.s) < 3.0 && Math.abs(r.lateral - t.lateral) < 2.15) {
          hit = true;
          const isProtected =
            r.shieldTimer > 0 ||
            (r.ultTimer > 0 && (r.cfg.id === 'anan' || r.cfg.id === 'achou'));
          if (isProtected) {
            if (r.shieldTimer > 0 && r.ultTimer <= 0) {
              r.shieldTimer = 0;
              if (r.isPlayer) {
                audio.playShieldBreak();
                onEvent('護盾抵擋了毛線球干擾！', '#67e8f9');
              }
            } else if (r.isPlayer) {
              audio.playBash();
              onEvent('高速衝破毛線球陷阱！', '#fbbf24');
            }
            particles.emitBurst(t.group.position, 0x67e8f9, 18);
          } else {
            r.spinTimer = 1.15;
            r.speed *= 0.42;
            r.drifting = false;
            r.driftCharge = 0;
            particles.emitBurst(t.group.position, 0xfb7185, 22);
            if (r.isPlayer) {
              audio.playHit();
              onEvent('踩到干擾毛線球！打滑減速！', '#fb7185');
            }
          }
          break;
        }
      }

      if (hit) {
        this.group.remove(t.group);
        this.traps.splice(i, 1);
      }
    }

    for (const r of racers) {
      if (r.finished) continue;
      if (r.padCooldown > 0) r.padCooldown -= dt;
      if (r.padCooldown <= 0) {
        for (const pad of this.track.boostPads) {
          if (this._wrappedDistS(r.s, pad.s) < pad.halfLen && Math.abs(r.lateral - pad.lateral) < pad.halfWidth + 0.9) {
            r.padBoostTimer = 1.15;
            r.padCooldown = 1.3;
            r.speed = Math.max(r.speed, r.cfg.physics.maxSpeed * 1.24);
            r.skillCharge = Math.min(100, r.skillCharge + 10);
            if (r.isPlayer) {
              audio.playBoostPad();
              onEvent('加速帶推進！', '#22d3ee');
            }
            break;
          }
        }
      }
    }
  }
}
