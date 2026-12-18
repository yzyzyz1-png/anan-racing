import * as THREE from 'three';

function createSoftShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 22, 128, 128, 122);
  grad.addColorStop(0, 'rgba(8, 10, 18, 0.72)');
  grad.addColorStop(0.55, 'rgba(10, 12, 22, 0.42)');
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
  ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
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
 * 2.5D high-res rear-view vehicle billboard with dynamic lean, vibration,
 * ground shadow, shield bubble, and character-specific ultimate aura.
 */
export class RacerVisual {
  constructor(racerCfg, isPlayer, scene, textureLoader, displayName = null) {
    this.cfg = racerCfg;
    this.isPlayer = isPlayer;
    this.root = new THREE.Group();
    this.tiltPivot = new THREE.Group();
    this.root.add(this.tiltPivot);

    if (!sharedShadowTex) {
      sharedShadowTex = createSoftShadowTexture();
    }

    const baseWidth = 3.6;
    const baseHeight = baseWidth / racerCfg.aspect;
    this.spriteWidth = baseWidth;
    this.spriteHeight = baseHeight;

    // Ground shadow
    this.shadowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(baseWidth * 1.15, 4.4),
      new THREE.MeshBasicMaterial({
        map: sharedShadowTex,
        transparent: true,
        depthWrite: false
      })
    );
    this.shadowMesh.rotation.x = -Math.PI / 2;
    this.shadowMesh.position.y = 0.05;
    this.root.add(this.shadowMesh);

    // Main car + driver billboard
    const rearTex = textureLoader.load(racerCfg.rearImg);
    rearTex.colorSpace = THREE.SRGBColorSpace;
    rearTex.anisotropy = 8;

    this.spriteMat = new THREE.MeshBasicMaterial({
      map: rearTex,
      transparent: true,
      alphaTest: 0.04,
      side: THREE.DoubleSide
    });
    this.spriteMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(baseWidth, baseHeight),
      this.spriteMat
    );
    this.spriteMesh.position.y = baseHeight * 0.5 + 0.05;
    this.tiltPivot.add(this.spriteMesh);

    // Afterimage ghost planes (for Achou's golden sonic dash)
    this.ghosts = [];
    for (let i = 0; i < 2; i++) {
      const gMat = new THREE.MeshBasicMaterial({
        map: rearTex,
        color: 0xfbbf24,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const gMesh = new THREE.Mesh(new THREE.PlaneGeometry(baseWidth, baseHeight), gMat);
      gMesh.position.set(0, baseHeight * 0.5 + 0.05, 0.7 + i * 0.8);
      gMesh.visible = false;
      this.tiltPivot.add(gMesh);
      this.ghosts.push(gMesh);
    }

    // Shield bubble mesh
    this.shieldMesh = new THREE.Mesh(
      new THREE.SphereGeometry(2.35, 24, 18),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.28,
        wireframe: false,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    this.shieldMesh.position.y = baseHeight * 0.48;
    this.shieldMesh.visible = false;
    this.root.add(this.shieldMesh);

    this.shieldRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.42, 0.07, 10, 36),
      new THREE.MeshBasicMaterial({
        color: 0xa5f3fc,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending
      })
    );
    this.shieldRing.position.y = baseHeight * 0.48;
    this.shieldRing.visible = false;
    this.root.add(this.shieldRing);

    // Ultimate aura ring around car base
    this.ultRing = new THREE.Mesh(
      new THREE.RingGeometry(1.75, 2.35, 32),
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
    this.ultRing.position.y = 0.11;
    this.ultRing.visible = false;
    this.root.add(this.ultRing);

    // Anan twin turbo cones
    this.jetCones = [];
    for (const side of [-0.72, 0.72]) {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 1.8, 10),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      cone.rotation.x = Math.PI / 2;
      cone.position.set(side, 0.36, 1.25);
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
      this.nameSprite.position.set(0, baseHeight + 0.9, 0);
      this.root.add(this.nameSprite);
    }

    this._basisMat = new THREE.Matrix4();
    this._tempWorld = new THREE.Vector3();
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

  update(state, track, camera, time) {
    const sample = track.sampleAtS(state.s);
    this.root.position.copy(sample.pos).addScaledVector(sample.right, state.lateral);

    // Orient root along track heading (+X = right, +Y = up, +Z = -flatTan)
    this._basisMat.makeBasis(sample.right, sample.up, sample.flatTan.clone().negate());
    this.root.quaternion.setFromRotationMatrix(this._basisMat);

    // Dynamic lean, drift yaw, spinout, and speed micro-vibration
    const targetRoll = -state.steerVisual * 0.14 - (state.drifting ? state.driftDir * 0.12 : 0);
    const targetYaw = (state.drifting ? -state.driftDir * 0.24 : -state.steerVisual * 0.08) + state.spinAngle;
    const boostIntensity = state.boosting || state.ultTimer > 0 ? 1.0 : Math.max(0, (state.speed - 95) / 80);
    const vibY = Math.sin(time * 52) * 0.025 * boostIntensity;
    const vibX = Math.cos(time * 47) * 0.018 * boostIntensity;

    this.tiltPivot.rotation.z += (targetRoll - this.tiltPivot.rotation.z) * 0.22;
    this.tiltPivot.rotation.y += (targetYaw - this.tiltPivot.rotation.y) * 0.22;
    this.tiltPivot.position.set(vibX, vibY, 0);

    // Slight shadow shift matching lean
    this.shadowMesh.position.x = -this.tiltPivot.rotation.z * 1.4;

    // Gentle camera-facing correction for AI cars on sharp curves so 2.5D sprite stays readable
    if (!this.isPlayer && camera) {
      const toCam = this._tempWorld.subVectors(camera.position, this.root.position);
      const localZ = toCam.dot(sample.flatTan.clone().negate());
      const localX = toCam.dot(sample.right);
      const camYaw = Math.atan2(localX, Math.max(4, Math.abs(localZ))) * 0.55;
      this.spriteMesh.rotation.y = THREE.MathUtils.clamp(camYaw, -0.55, 0.55);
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

    const showGhosts = ultOn && this.cfg.id === 'achou';
    for (let i = 0; i < this.ghosts.length; i++) {
      this.ghosts[i].visible = showGhosts;
      if (showGhosts) {
        this.ghosts[i].material.opacity = 0.42 - i * 0.15 + Math.sin(time * 24 + i) * 0.08;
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
