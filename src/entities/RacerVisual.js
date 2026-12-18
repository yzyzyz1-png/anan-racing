import * as THREE from 'three';
import { buildRacer3DModel } from './RacerModel3D.js';

function createSoftShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 28, 128, 128, 124);
  grad.addColorStop(0, 'rgba(8, 10, 18, 0.78)');
  grad.addColorStop(0.55, 'rgba(10, 12, 22, 0.44)');
  grad.addColorStop(1, 'rgba(10, 12, 22, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createNameplateTexture(name, color) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 72;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
  ctx.beginPath();
  ctx.roundRect(12, 8, 232, 56, 18);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = color;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px "Microsoft JhengHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, 128, 37);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let sharedShadowTex = null;

/**
 * Full 3D vehicle + pet driver visual rig with spinning/steering wheels,
 * dynamic roll/pitch/drift yaw, brake lights, 3D sonic rings, and shield bubble.
 */
export class RacerVisual {
  constructor(racerCfg, isPlayer, scene, _textureLoader, displayName = null) {
    this.cfg = racerCfg;
    this.isPlayer = isPlayer;
    this.root = new THREE.Group();
    this.tiltPivot = new THREE.Group();
    this.root.add(this.tiltPivot);

    if (!sharedShadowTex) {
      sharedShadowTex = createSoftShadowTexture();
    }

    // Ground shadow matched to 3D car footprint (~2.3m wide x ~4.6m long)
    this.shadowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(3.1, 5.2),
      new THREE.MeshBasicMaterial({
        map: sharedShadowTex,
        transparent: true,
        depthWrite: false
      })
    );
    this.shadowMesh.rotation.x = -Math.PI / 2;
    this.shadowMesh.position.y = 0.04;
    this.root.add(this.shadowMesh);

    // Full 3D car + 3D pet driver model
    this.model = buildRacer3DModel(racerCfg.id);
    this.tiltPivot.add(this.model.root);

    // 3D golden sonic speed rings trailing behind Achou during ultimate
    this.sonicRings = [];
    for (let i = 0; i < 3; i++) {
      const rMat = new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const rMesh = new THREE.Mesh(new THREE.TorusGeometry(1.55 + i * 0.16, 0.075, 8, 28), rMat);
      rMesh.position.set(0, 0.85, 1.3 + i * 0.85);
      rMesh.visible = false;
      this.tiltPivot.add(rMesh);
      this.sonicRings.push(rMesh);
    }

    // Shield bubble mesh
    this.shieldMesh = new THREE.Mesh(
      new THREE.SphereGeometry(2.65, 24, 18),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.25,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    this.shieldMesh.position.y = 1.05;
    this.shieldMesh.visible = false;
    this.root.add(this.shieldMesh);

    this.shieldRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.72, 0.07, 10, 36),
      new THREE.MeshBasicMaterial({
        color: 0xa5f3fc,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending
      })
    );
    this.shieldRing.position.y = 1.05;
    this.shieldRing.visible = false;
    this.root.add(this.shieldRing);

    // Ultimate aura ring on asphalt
    this.ultRing = new THREE.Mesh(
      new THREE.RingGeometry(1.95, 2.55, 32),
      new THREE.MeshBasicMaterial({
        color: racerCfg.id === 'momo' ? 0x22d3ee : 0xfbbf24,
        transparent: true,
        opacity: 0.8,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    this.ultRing.rotation.x = -Math.PI / 2;
    this.ultRing.position.y = 0.09;
    this.ultRing.visible = false;
    this.root.add(this.ultRing);

    // Nitro / Anan twin turbo jet cones behind tailpipes
    this.jetCones = [];
    for (const side of [-0.72, 0.72]) {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.30, 1.8, 10),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      cone.rotation.x = Math.PI / 2;
      cone.position.set(side, 0.32, 2.38);
      cone.visible = false;
      this.tiltPivot.add(cone);
      this.jetCones.push(cone);
    }

    // Overhead nameplate for rivals (AI or remote human players)
    if (!isPlayer) {
      const label = displayName || racerCfg.name;
      const npTex = createNameplateTexture(label, racerCfg.color);
      this.nameSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: npTex, transparent: true, depthWrite: false })
      );
      this.nameSprite.scale.set(2.8, 0.72, 1);
      this.nameSprite.position.set(0, 2.95, 0);
      this.root.add(this.nameSprite);
    }

    this._basisMat = new THREE.Matrix4();
    this._lastTime = null;
    scene.add(this.root);
  }

  getExhaustWorldPositions(outList) {
    outList.length = 0;
    this.tiltPivot.updateWorldMatrix(true, false);
    for (const off of this.cfg.exhaustOffsets) {
      const v = new THREE.Vector3(off.x, off.y, off.z);
      this.tiltPivot.localToWorld(v);
      outList.push(v);
    }
    return outList;
  }

  getWheelWorldPositions(outList) {
    outList.length = 0;
    this.tiltPivot.updateWorldMatrix(true, false);
    for (const off of this.cfg.wheelOffsets) {
      const v = new THREE.Vector3(off.x, off.y, off.z);
      this.tiltPivot.localToWorld(v);
      outList.push(v);
    }
    return outList;
  }

  update(state, track, _camera, time) {
    const dt = this._lastTime === null ? 0.016 : Math.min(0.05, Math.max(0, time - this._lastTime));
    this._lastTime = time;

    const sample = track.sampleAtS(state.s);
    this.root.position.copy(sample.pos).addScaledVector(sample.right, state.lateral);

    // Orient root along track heading (+X = right, +Y = up, -Z = forward)
    this._basisMat.makeBasis(sample.right, sample.up, sample.flatTan.clone().negate());
    this.root.quaternion.setFromRotationMatrix(this._basisMat);

    // Dynamic lean, drift yaw, spinout, acceleration squat pitch, and micro-vibration
    const targetRoll = -state.steerVisual * 0.11 - (state.drifting ? state.driftDir * 0.10 : 0);
    const targetYaw = (state.drifting ? -state.driftDir * 0.28 : -state.steerVisual * 0.07) + state.spinAngle;
    const boostIntensity = state.boosting || state.ultTimer > 0 ? 1.0 : Math.max(0, (state.speed - 70) / 60);
    const targetPitch = boostIntensity * 0.035;
    const vibY = Math.sin(time * 52) * 0.02 * boostIntensity;
    const vibX = Math.cos(time * 47) * 0.014 * boostIntensity;

    this.tiltPivot.rotation.z += (targetRoll - this.tiltPivot.rotation.z) * 0.22;
    this.tiltPivot.rotation.y += (targetYaw - this.tiltPivot.rotation.y) * 0.22;
    this.tiltPivot.rotation.x += (targetPitch - this.tiltPivot.rotation.x) * 0.18;
    this.tiltPivot.position.set(vibX, vibY, 0);

    this.shadowMesh.position.x = -this.tiltPivot.rotation.z * 1.4;

    // Spin wheels & steer front wheels
    for (const w of this.model.wheels) {
      w.rotation.x -= state.speed * dt * 0.85;
    }
    for (const fp of this.model.frontPivots) {
      fp.rotation.y = -state.steerVisual * 0.42;
    }

    // Driver head look-into-turn & lively ear wind-flutter
    if (this.model.driverHead) {
      this.model.driverHead.rotation.y = -state.steerVisual * 0.35;
      this.model.driverHead.rotation.z = -state.steerVisual * 0.08;
      this.model.driverHead.position.y =
        (this.cfg.id === 'momo' ? 0.64 : this.cfg.id === 'anan' ? 0.62 : 0.61) +
        Math.sin(time * 18) * Math.min(0.018, state.speed * 0.0002);
    }
    if (this.model.driverEars) {
      const speedRatio = Math.min(1, state.speed / 95);
      for (let i = 0; i < this.model.driverEars.length; i++) {
        const ear = this.model.driverEars[i];
        ear.rotation.x = speedRatio * 0.25 + Math.sin(time * 22 + i) * 0.08 * speedRatio;
      }
    }

    // Brake light brightness when drifting or slowing down
    const braking = state.drifting || state.speed < 25;
    const brakeHex = braking ? 0xff6b6b : 0xdc2626;
    for (const bl of this.model.brakeLights) {
      bl.color.setHex(brakeHex);
    }

    // Shield bubble animation
    const hasShield = state.shieldTimer > 0;
    this.shieldMesh.visible = hasShield;
    this.shieldRing.visible = hasShield;
    if (hasShield) {
      const pulse = 1 + Math.sin(time * 8) * 0.04;
      this.shieldMesh.scale.setScalar(pulse);
      this.shieldRing.rotation.y = time * 3.5;
      this.shieldRing.rotation.x = Math.sin(time * 2.1) * 0.4;
    }

    // Ultimate visual FX
    const ultOn = state.ultTimer > 0;
    this.ultRing.visible = ultOn;
    if (ultOn) {
      this.ultRing.rotation.z = time * 6;
      const s = 1 + Math.sin(time * 12) * 0.12;
      this.ultRing.scale.set(s, s, 1);
    }

    const showRings = ultOn && this.cfg.id === 'achou';
    for (let i = 0; i < this.sonicRings.length; i++) {
      const ring = this.sonicRings[i];
      ring.visible = showRings;
      if (showRings) {
        const wave = ((time * 3.5 + i * 0.33) % 1);
        ring.position.z = 0.8 + wave * 2.4;
        ring.scale.setScalar(0.95 + wave * 0.4);
        ring.material.opacity = (1 - wave) * 0.72;
      }
    }

    const showJets = (ultOn && this.cfg.id === 'anan') || state.boosting;
    for (let i = 0; i < this.jetCones.length; i++) {
      const cone = this.jetCones[i];
      cone.visible = showJets;
      if (showJets) {
        const stretch = (ultOn ? 1.45 : 1.0) + Math.sin(time * 40 + i) * 0.25;
        cone.scale.set(1, stretch, 1);
        cone.material.color.setHex(ultOn && this.cfg.id === 'anan' ? 0xfbbf24 : 0x38bdf8);
      }
    }
  }
}
