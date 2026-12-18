import * as THREE from 'three';
import { TRACK_WIDTH } from '../config/racers.js';

/**
 * Builds a closed-loop 3D circuit from a track configuration object,
 * supporting clean disposal and themed 3D scenery across all 5 tracks.
 */
export class TrackBuilder {
  constructor(trackCfg) {
    this.cfg = trackCfg;
    this.roadWidth = TRACK_WIDTH;
    this.halfWidth = TRACK_WIDTH * 0.5;
    this.samples = [];
    this.totalLength = 0;
    this.boostPads = [];
    this.itemGroupSs = [];
    this.group = new THREE.Group();
    this._disposables = [];
  }

  _track(obj) {
    if (obj) this._disposables.push(obj);
    return obj;
  }

  build(scene) {
    const controlPoints = this.cfg.controlPoints.map(
      ([x, y, z]) => new THREE.Vector3(x, y, z)
    );
    this.curve = new THREE.CatmullRomCurve3(controlPoints, true, 'centripetal', 0.45);
    const segments = this.cfg.segments || 540;
    this.totalLength = this.curve.getLength();

    const upVec = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i <= segments; i++) {
      const u = i / segments;
      const pos = this.curve.getPointAt(u);
      const tan = this.curve.getTangentAt(u).normalize();
      const flatTan = new THREE.Vector3(tan.x, 0, tan.z).normalize();
      const right = new THREE.Vector3().crossVectors(flatTan, upVec).normalize();
      this.samples.push({
        s: u * this.totalLength,
        u,
        pos,
        tan,
        flatTan,
        right,
        up: upVec
      });
    }

    for (let i = 0; i < segments; i++) {
      const prev = this.samples[(i - 2 + segments) % segments];
      const next = this.samples[(i + 2) % segments];
      this.samples[i].curvature = prev.flatTan.x * next.flatTan.z - prev.flatTan.z * next.flatTan.x;
    }
    this.samples[segments].curvature = this.samples[0].curvature;

    this._buildEnvironment(scene);
    this._buildRoadSurface(segments);
    this._buildCurbsAndRails(segments);
    this._buildStartFinishGantry();
    this._buildMidGantries();
    this._buildBoostPads();
    this._buildScenery();

    this.itemGroupSs = this.cfg.itemGroupFracs.map((f) => this.totalLength * f);

    scene.add(this.group);
    return this;
  }

  dispose(scene) {
    scene.remove(this.group);
    for (const d of this._disposables) {
      d.dispose?.();
    }
    this._disposables.length = 0;
  }

  wrapS(s) {
    const L = this.totalLength;
    return ((s % L) + L) % L;
  }

  sampleAtS(s) {
    const wrapped = this.wrapS(s);
    const segments = this.samples.length - 1;
    const exactIdx = (wrapped / this.totalLength) * segments;
    const i0 = Math.floor(exactIdx) % segments;
    const i1 = (i0 + 1) % segments;
    const t = exactIdx - Math.floor(exactIdx);

    const a = this.samples[i0];
    const b = this.samples[i1];

    const pos = new THREE.Vector3().lerpVectors(a.pos, b.pos, t);
    const tan = new THREE.Vector3().lerpVectors(a.tan, b.tan, t).normalize();
    const flatTan = new THREE.Vector3().lerpVectors(a.flatTan, b.flatTan, t).normalize();
    const right = new THREE.Vector3().lerpVectors(a.right, b.right, t).normalize();
    const curvature = a.curvature + (b.curvature - a.curvature) * t;

    return { s: wrapped, pos, tan, flatTan, right, up: a.up, curvature };
  }

  getWorldPos(s, lateral = 0, heightOffset = 0, target = new THREE.Vector3()) {
    const sample = this.sampleAtS(s);
    target.copy(sample.pos).addScaledVector(sample.right, lateral);
    target.y += heightOffset;
    return target;
  }

  _buildEnvironment(scene) {
    const th = this.cfg.theme;
    scene.fog = new THREE.FogExp2(th.fogColor, th.fogDensity);

    const hemi = new THREE.HemisphereLight(th.hemiSky, th.hemiGround, 1.18);
    this.group.add(hemi);

    const sunLight = new THREE.DirectionalLight(th.sunColor, 1.85);
    sunLight.position.set(th.sunPos[0] * 0.6, th.sunPos[1] + 40, th.sunPos[2] * 0.6);
    this.group.add(sunLight);

    const fillLight = new THREE.DirectionalLight(0x7dd3fc, 0.55);
    fillLight.position.set(-240, 120, 220);
    this.group.add(fillLight);

    const skyGeo = this._track(new THREE.SphereGeometry(1650, 32, 24));
    const skyMat = this._track(
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          topColor: { value: new THREE.Color(th.skyTop) },
          midColor: { value: new THREE.Color(th.skyMid) },
          horizonColor: { value: new THREE.Color(th.skyHorizon) },
          bottomColor: { value: new THREE.Color(th.skyBottom) }
        },
        vertexShader: `
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform vec3 topColor;
          uniform vec3 midColor;
          uniform vec3 horizonColor;
          uniform vec3 bottomColor;
          varying vec3 vWorldPos;
          void main() {
            float h = normalize(vWorldPos).y;
            vec3 col = horizonColor;
            if (h > 0.0) {
              float t1 = smoothstep(0.0, 0.24, h);
              float t2 = smoothstep(0.20, 0.72, h);
              col = mix(horizonColor, midColor, t1);
              col = mix(col, topColor, t2);
            } else {
              col = mix(horizonColor, bottomColor, smoothstep(0.0, -0.2, h));
            }
            gl_FragColor = vec4(col, 1.0);
          }
        `
      })
    );
    this.group.add(new THREE.Mesh(skyGeo, skyMat));

    const sunDisc = new THREE.Mesh(
      this._track(new THREE.CircleGeometry(105, 48)),
      this._track(new THREE.MeshBasicMaterial({ color: th.sunDiscColor, fog: false }))
    );
    sunDisc.position.set(...th.sunPos);
    sunDisc.lookAt(th.landCenter[0], 10, th.landCenter[1]);
    this.group.add(sunDisc);

    // Outer ocean / lava / ice sea plane
    const oceanGeo = this._track(new THREE.PlaneGeometry(3800, 3800, 1, 1));
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMat = this._track(
      new THREE.MeshStandardMaterial({
        color: th.waterColor,
        roughness: th.scenery === 'volcano' ? 0.45 : 0.22,
        metalness: th.scenery === 'volcano' ? 0.2 : 0.72,
        emissive: th.waterEmissive,
        emissiveIntensity: th.scenery === 'volcano' ? 0.95 : 0.38
      })
    );
    const ocean = new THREE.Mesh(oceanGeo, oceanMat);
    ocean.position.y = -3.8;
    this.group.add(ocean);

    // Island / canyon ground under track
    const landGeo = this._track(new THREE.CircleGeometry(th.landRadius, 64));
    landGeo.rotateX(-Math.PI / 2);
    const landMat = this._track(
      new THREE.MeshStandardMaterial({
        color: th.landColor,
        roughness: 0.92,
        metalness: 0.05
      })
    );
    const land = new THREE.Mesh(landGeo, landMat);
    land.position.set(th.landCenter[0], -1.6, th.landCenter[1]);
    this.group.add(land);

    const beachGeo = this._track(new THREE.RingGeometry(th.landRadius - 22, th.landRadius + 24, 64));
    beachGeo.rotateX(-Math.PI / 2);
    const beachMat = this._track(
      new THREE.MeshStandardMaterial({ color: th.beachColor, roughness: 0.95 })
    );
    const beach = new THREE.Mesh(beachGeo, beachMat);
    beach.position.set(th.landCenter[0], -1.75, th.landCenter[1]);
    this.group.add(beach);
  }

  _createAsphaltTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    ctx.fillStyle = this.cfg.theme.scenery === 'glacier' ? '#2c3648' : '#252932';
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 6000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const v = 30 + Math.floor(Math.random() * 26);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
      ctx.fillRect(x, y, 2, 2);
    }

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(16, 0, 10, 512);
    ctx.fillRect(486, 0, 10, 512);

    ctx.fillStyle = this.cfg.theme.scenery === 'cyber' ? '#22d3ee' : '#fbbf24';
    for (let y = 16; y < 512; y += 128) {
      ctx.fillRect(252, y, 8, 68);
    }

    const tex = this._track(new THREE.CanvasTexture(c));
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  _buildRoadSurface(segments) {
    const positions = [];
    const uvs = [];
    const indices = [];

    const repeatCount = Math.round(this.totalLength / 18);
    for (let i = 0; i <= segments; i++) {
      const s = this.samples[i];
      const leftPos = s.pos.clone().addScaledVector(s.right, -this.halfWidth);
      const rightPos = s.pos.clone().addScaledVector(s.right, this.halfWidth);
      positions.push(leftPos.x, leftPos.y, leftPos.z, rightPos.x, rightPos.y, rightPos.z);

      const v = (i / segments) * repeatCount;
      uvs.push(0, v, 1, v);

      if (i < segments) {
        const a = i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }

    const geo = this._track(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mat = this._track(
      new THREE.MeshStandardMaterial({
        map: this._createAsphaltTexture(),
        roughness: 0.78,
        metalness: 0.1
      })
    );
    this.group.add(new THREE.Mesh(geo, mat));

    // Embankment skirt
    const skirtPos = [];
    const skirtIdx = [];
    for (let i = 0; i <= segments; i++) {
      const s = this.samples[i];
      const lTop = s.pos.clone().addScaledVector(s.right, -(this.halfWidth + 1.8));
      const rTop = s.pos.clone().addScaledVector(s.right, this.halfWidth + 1.8);
      skirtPos.push(
        lTop.x, lTop.y - 0.15, lTop.z,
        lTop.x, -3.5, lTop.z,
        rTop.x, rTop.y - 0.15, rTop.z,
        rTop.x, -3.5, rTop.z
      );
      if (i < segments) {
        const o = i * 4;
        skirtIdx.push(o, o + 1, o + 4, o + 1, o + 5, o + 4);
        skirtIdx.push(o + 2, o + 6, o + 3, o + 3, o + 6, o + 7);
      }
    }
    const skirtGeo = this._track(new THREE.BufferGeometry());
    skirtGeo.setAttribute('position', new THREE.Float32BufferAttribute(skirtPos, 3));
    skirtGeo.setIndex(skirtIdx);
    skirtGeo.computeVertexNormals();
    const skirtMat = this._track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.88 }));
    this.group.add(new THREE.Mesh(skirtGeo, skirtMat));
  }

  _buildCurbsAndRails(segments) {
    const th = this.cfg.theme;
    const curbTexCanvas = document.createElement('canvas');
    curbTexCanvas.width = 64;
    curbTexCanvas.height = 128;
    const cctx = curbTexCanvas.getContext('2d');
    cctx.fillStyle = th.curbA;
    cctx.fillRect(0, 0, 64, 64);
    cctx.fillStyle = th.curbB;
    cctx.fillRect(0, 64, 64, 64);
    const curbTex = this._track(new THREE.CanvasTexture(curbTexCanvas));
    curbTex.wrapS = THREE.RepeatWrapping;
    curbTex.wrapT = THREE.RepeatWrapping;
    curbTex.colorSpace = THREE.SRGBColorSpace;

    const repeatCount = Math.round(this.totalLength / 6);
    const buildRibbon = (offsetIn, offsetOut, yOffset, mat) => {
      const pos = [];
      const uvs = [];
      const idx = [];
      for (let i = 0; i <= segments; i++) {
        const s = this.samples[i];
        const p0 = s.pos.clone().addScaledVector(s.right, offsetIn);
        const p1 = s.pos.clone().addScaledVector(s.right, offsetOut);
        pos.push(p0.x, p0.y + yOffset, p0.z, p1.x, p1.y + yOffset, p1.z);
        const v = (i / segments) * repeatCount;
        uvs.push(0, v, 1, v);
        if (i < segments) {
          const a = i * 2;
          idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
      }
      const g = this._track(new THREE.BufferGeometry());
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      this.group.add(new THREE.Mesh(g, mat));
    };

    const curbMat = this._track(new THREE.MeshStandardMaterial({ map: curbTex, roughness: 0.7 }));
    buildRibbon(-(this.halfWidth + 1.35), -this.halfWidth, 0.04, curbMat);
    buildRibbon(this.halfWidth, this.halfWidth + 1.35, 0.04, curbMat);

    const buildRailBeam = (lat, colorHex) => {
      const pos = [];
      const idx = [];
      for (let i = 0; i <= segments; i++) {
        const s = this.samples[i];
        const p = s.pos.clone().addScaledVector(s.right, lat);
        pos.push(p.x, p.y + 0.55, p.z, p.x, p.y + 1.05, p.z);
        if (i < segments) {
          const a = i * 2;
          idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
      }
      const g = this._track(new THREE.BufferGeometry());
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      const mat = this._track(
        new THREE.MeshStandardMaterial({
          color: colorHex,
          emissive: colorHex,
          emissiveIntensity: 0.65,
          side: THREE.DoubleSide
        })
      );
      this.group.add(new THREE.Mesh(g, mat));
    };
    buildRailBeam(-(this.halfWidth + 1.55), th.railLeft);
    buildRailBeam(this.halfWidth + 1.55, th.railRight);

    const postGeo = this._track(new THREE.BoxGeometry(0.35, 1.35, 0.35));
    const postMat = this._track(new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6, roughness: 0.4 }));
    const postCount = Math.floor(segments / 6);
    const inst = new THREE.InstancedMesh(postGeo, postMat, postCount * 2);
    const dummy = new THREE.Object3D();
    let ptr = 0;
    for (let i = 0; i < postCount; i++) {
      const s = this.samples[i * 6];
      for (const side of [-1, 1]) {
        const p = s.pos.clone().addScaledVector(s.right, side * (this.halfWidth + 1.65));
        dummy.position.set(p.x, p.y + 0.6, p.z);
        dummy.updateMatrix();
        inst.setMatrixAt(ptr++, dummy.matrix);
      }
    }
    inst.instanceMatrix.needsUpdate = true;
    this.group.add(inst);
  }

  _buildStartFinishGantry() {
    const startSample = this.sampleAtS(0);
    const th = this.cfg.theme;

    const chkCanvas = document.createElement('canvas');
    chkCanvas.width = 512;
    chkCanvas.height = 128;
    const ctx = chkCanvas.getContext('2d');
    const sq = 32;
    for (let y = 0; y < 128; y += sq) {
      for (let x = 0; x < 512; x += sq) {
        ctx.fillStyle = ((x / sq + y / sq) % 2 === 0) ? '#ffffff' : '#111827';
        ctx.fillRect(x, y, sq, sq);
      }
    }
    const chkTex = this._track(new THREE.CanvasTexture(chkCanvas));
    chkTex.colorSpace = THREE.SRGBColorSpace;
    const lineMesh = new THREE.Mesh(
      this._track(new THREE.PlaneGeometry(this.roadWidth, 4.5)),
      this._track(new THREE.MeshBasicMaterial({ map: chkTex }))
    );
    lineMesh.rotation.x = -Math.PI / 2;
    lineMesh.position.copy(startSample.pos);
    lineMesh.position.y += 0.06;
    lineMesh.rotation.z = Math.atan2(startSample.flatTan.x, startSample.flatTan.z);
    this.group.add(lineMesh);

    const archGroup = new THREE.Group();
    archGroup.position.copy(startSample.pos);
    const basis = new THREE.Matrix4().makeBasis(
      startSample.right,
      startSample.up,
      startSample.flatTan.clone().negate()
    );
    archGroup.quaternion.setFromRotationMatrix(basis);

    const pillarGeo = this._track(new THREE.BoxGeometry(1.4, 11.5, 1.4));
    const pillarMat = this._track(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 }));
    const neonGeo = this._track(new THREE.BoxGeometry(0.35, 10.5, 1.55));
    const neonMatL = this._track(new THREE.MeshBasicMaterial({ color: th.railLeft }));
    const neonMatR = this._track(new THREE.MeshBasicMaterial({ color: th.railRight }));

    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(pillarGeo, pillarMat);
      pillar.position.set(side * (this.halfWidth + 1.3), 5.75, 0);
      archGroup.add(pillar);

      const neon = new THREE.Mesh(neonGeo, side < 0 ? neonMatL : neonMatR);
      neon.position.set(side * (this.halfWidth + 0.65), 5.5, 0);
      archGroup.add(neon);
    }

    const bannerCanvas = document.createElement('canvas');
    bannerCanvas.width = 1024;
    bannerCanvas.height = 256;
    const bctx = bannerCanvas.getContext('2d');
    const grad = bctx.createLinearGradient(0, 0, 1024, 0);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.5, '#1e1b4b');
    grad.addColorStop(1, '#0f172a');
    bctx.fillStyle = grad;
    bctx.fillRect(0, 0, 1024, 256);

    bctx.strokeStyle = '#fbbf24';
    bctx.lineWidth = 10;
    bctx.strokeRect(8, 8, 1008, 240);

    bctx.fillStyle = '#ffffff';
    bctx.font = 'bold 54px "Segoe UI", sans-serif';
    bctx.textAlign = 'center';
    bctx.fillText('ANAN RACING  ★  GRAND PRIX', 512, 120);
    bctx.fillStyle = '#38bdf8';
    bctx.font = 'bold 38px "Microsoft JhengHei", sans-serif';
    bctx.fillText(`${this.cfg.name}  •  ${Math.round(this.totalLength)}m`, 512, 194);

    const bannerTex = this._track(new THREE.CanvasTexture(bannerCanvas));
    bannerTex.colorSpace = THREE.SRGBColorSpace;
    const bannerMat = this._track(new THREE.MeshBasicMaterial({ map: bannerTex }));
    const banner = new THREE.Mesh(
      this._track(new THREE.BoxGeometry(this.roadWidth + 4.2, 4.2, 1.2)),
      [pillarMat, pillarMat, pillarMat, pillarMat, bannerMat, bannerMat]
    );
    banner.position.set(0, 10.2, 0);
    archGroup.add(banner);
    this.group.add(archGroup);
  }

  _buildMidGantries() {
    const postGeo = this._track(new THREE.CylinderGeometry(0.32, 0.36, 9.5, 10));
    const postMat = this._track(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5 }));
    const coneGeo = this._track(new THREE.ConeGeometry(0.55, 1.35, 3));
    const barGeo = this._track(new THREE.BoxGeometry(this.roadWidth + 2.6, 0.35, 0.35));
    const flagColors = [0xef4444, 0xfbbf24, 0x22d3ee, 0x4ade80, 0xf472b6];
    const flagMats = flagColors.map((c) => this._track(new THREE.MeshBasicMaterial({ color: c })));

    for (const f of this.cfg.midGantries) {
      const sample = this.sampleAtS(this.totalLength * f.frac);
      const g = new THREE.Group();
      g.position.copy(sample.pos);
      const basis = new THREE.Matrix4().makeBasis(
        sample.right,
        sample.up,
        sample.flatTan.clone().negate()
      );
      g.quaternion.setFromRotationMatrix(basis);

      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(postGeo, postMat);
        post.position.set(side * (this.halfWidth + 1.2), 4.75, 0);
        g.add(post);
      }

      const span = this.roadWidth + 1.6;
      const count = 14;
      for (let i = 0; i < count; i++) {
        const fx = -span / 2 + (i + 0.5) * (span / count);
        const pennant = new THREE.Mesh(coneGeo, flagMats[i % flagMats.length]);
        pennant.rotation.x = Math.PI;
        pennant.position.set(fx, 8.75, 0);
        g.add(pennant);
      }

      const barMat = this._track(new THREE.MeshBasicMaterial({ color: f.color }));
      const bar = new THREE.Mesh(barGeo, barMat);
      bar.position.set(0, 9.45, 0);
      g.add(bar);
      this.group.add(g);
    }
  }

  _buildBoostPads() {
    const padCanvas = document.createElement('canvas');
    padCanvas.width = 256;
    padCanvas.height = 512;
    const ctx = padCanvas.getContext('2d');
    ctx.fillStyle = '#082f49';
    ctx.fillRect(0, 0, 256, 512);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 240, 496);

    for (let y = 380; y >= 60; y -= 120) {
      ctx.fillStyle = y === 140 ? '#fde047' : '#22d3ee';
      ctx.beginPath();
      ctx.moveTo(128, y - 55);
      ctx.lineTo(222, y + 35);
      ctx.lineTo(180, y + 35);
      ctx.lineTo(128, y - 14);
      ctx.lineTo(76, y + 35);
      ctx.lineTo(34, y + 35);
      ctx.closePath();
      ctx.fill();
    }

    const padTex = this._track(new THREE.CanvasTexture(padCanvas));
    padTex.wrapS = THREE.ClampToEdgeWrapping;
    padTex.wrapT = THREE.RepeatWrapping;
    padTex.colorSpace = THREE.SRGBColorSpace;
    this.boostPadTexture = padTex;

    const padGeo = this._track(new THREE.PlaneGeometry(4.8, 11.5));
    const padMat = this._track(new THREE.MeshBasicMaterial({ map: padTex, transparent: true, opacity: 0.96 }));

    for (const sp of this.cfg.boostPadSpecs) {
      const s = this.totalLength * sp.frac;
      const sample = this.sampleAtS(s);
      const pad = new THREE.Mesh(padGeo, padMat);
      pad.position.copy(sample.pos).addScaledVector(sample.right, sp.lateral);
      pad.position.y += 0.08;
      const basis = new THREE.Matrix4().makeBasis(
        sample.right,
        sample.tan.clone().negate(),
        sample.up
      );
      pad.quaternion.setFromRotationMatrix(basis);
      this.group.add(pad);

      this.boostPads.push({
        s,
        lateral: sp.lateral,
        halfLen: 6.2,
        halfWidth: 2.6
      });
    }
  }

  _isNearTrack(x, z, minClearance = 22) {
    for (let i = 0; i < this.samples.length; i += 4) {
      const sp = this.samples[i].pos;
      const dx = sp.x - x;
      const dz = sp.z - z;
      if (dx * dx + dz * dz < minClearance * minClearance) return true;
    }
    return false;
  }

  _buildScenery() {
    const mode = this.cfg.theme.scenery;
    const poleGeo = this._track(new THREE.CylinderGeometry(0.14, 0.18, 6.4, 6));
    const poleMat = this._track(new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.6 }));
    const lampGeo = this._track(new THREE.SphereGeometry(0.36, 8, 8));
    const lampColor =
      mode === 'cyber' ? 0xf0abfc : mode === 'glacier' ? 0xa5f3fc : mode === 'volcano' ? 0xfb923c : 0xfef08a;
    const bulbMat = this._track(new THREE.MeshBasicMaterial({ color: lampColor }));

    const poleCount = Math.round(this.totalLength / 52);
    for (let i = 0; i < poleCount; i++) {
      const sample = this.sampleAtS((i / poleCount) * this.totalLength);
      const side = i % 2 === 0 ? -1 : 1;
      const p = sample.pos.clone().addScaledVector(sample.right, side * (this.halfWidth + 2.4));
      const g = new THREE.Group();
      g.position.copy(p);
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.y = 3.2;
      g.add(pole);
      const lamp = new THREE.Mesh(lampGeo, bulbMat);
      lamp.position.set(-side * 0.9, 6.4, 0);
      g.add(lamp);
      this.group.add(g);
    }

    if (mode === 'coastal' || mode === 'park') {
      this._buildPalmsAndTowers(mode);
    } else if (mode === 'cyber') {
      this._buildCyberCity();
    } else if (mode === 'glacier') {
      this._buildGlacierPeaks();
    } else if (mode === 'volcano') {
      this._buildVolcanoCanyon();
    }
  }

  _buildPalmsAndTowers(mode) {
    const trunkGeo = this._track(new THREE.CylinderGeometry(0.28, 0.55, 8.5, 7));
    const trunkMat = this._track(new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.9 }));
    const frondGeo = this._track(new THREE.ConeGeometry(1.1, 4.5, 4));
    const leafMat = this._track(new THREE.MeshStandardMaterial({ color: mode === 'park' ? 0x16a34a : 0x15803d, roughness: 0.75 }));

    const count = Math.round(this.totalLength / 32);
    for (let i = 0; i < count; i++) {
      const sample = this.sampleAtS((i / count) * this.totalLength);
      const side = i % 2 === 0 ? 1 : -1;
      const offset = side * (this.halfWidth + 8.5 + (i % 3) * 3.5);
      const p = sample.pos.clone().addScaledVector(sample.right, offset);
      if (!this._isNearTrack(p.x, p.z, this.halfWidth + 5.5)) {
        const g = new THREE.Group();
        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.y = 4.25;
        g.add(trunk);
        for (let k = 0; k < 6; k++) {
          const frond = new THREE.Mesh(frondGeo, leafMat);
          frond.position.y = 8.4;
          frond.rotation.z = 1.05;
          frond.rotation.y = (k / 6) * Math.PI * 2;
          g.add(frond);
        }
        g.position.set(p.x, -1.6, p.z);
        g.scale.setScalar(0.85 + (i % 4) * 0.16);
        this.group.add(g);
      }
    }

    if (mode === 'park') {
      // Bright festival balloon arches / coastal pillars
      const colors = [0xf472b6, 0x38bdf8, 0xfacc15, 0x4ade80];
      const sphereGeo = this._track(new THREE.SphereGeometry(2.6, 14, 12));
      for (let i = 0; i < 14; i++) {
        const sample = this.sampleAtS((i / 14) * this.totalLength);
        const side = i % 2 === 0 ? -1 : 1;
        const p = sample.pos.clone().addScaledVector(sample.right, side * (this.halfWidth + 14));
        if (!this._isNearTrack(p.x, p.z, this.halfWidth + 8)) {
          const mat = this._track(new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.35 }));
          const b = new THREE.Mesh(sphereGeo, mat);
          b.position.set(p.x, 8.5 + (i % 3) * 2.2, p.z);
          this.group.add(b);
        }
      }
    } else {
      // Coastal city towers
      const bldgMat = this._track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.35 }));
      const winPalette = [0xfde047, 0x38bdf8, 0xfb7185];
      const citySpots = [
        [-85, -190, 26, 62, 24],
        [-115, -120, 32, 85, 28],
        [-95, -35, 22, 50, 22],
        [-105, 65, 30, 74, 26],
        [-80, 155, 24, 56, 22],
        [115, -60, 28, 72, 28],
        [155, 115, 25, 64, 25],
        [445, -90, 30, 68, 26],
        [430, 45, 28, 78, 28]
      ];
      citySpots.forEach(([x, z, w, h, d], idx) => {
        const box = new THREE.Mesh(this._track(new THREE.BoxGeometry(w, h, d)), bldgMat);
        box.position.set(x, h / 2 - 2.0, z);
        this.group.add(box);
        const stripe = new THREE.Mesh(
          this._track(new THREE.BoxGeometry(w + 0.6, 1.4, d + 0.6)),
          this._track(new THREE.MeshBasicMaterial({ color: winPalette[idx % winPalette.length] }))
        );
        stripe.position.set(x, h - 4.2, z);
        this.group.add(stripe);
      });
    }
  }

  _buildCyberCity() {
    const bldgMat = this._track(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.6 }));
    const neonColors = [0x22d3ee, 0xe879f9, 0xf43f5e, 0xa855f7];
    const neonMats = neonColors.map((c) => this._track(new THREE.MeshBasicMaterial({ color: c })));

    const total = 26;
    for (let i = 0; i < total; i++) {
      const sample = this.sampleAtS((i / total) * this.totalLength);
      const side = i % 2 === 0 ? -1 : 1;
      const p = sample.pos.clone().addScaledVector(sample.right, side * (this.halfWidth + 24 + (i % 3) * 8));
      if (this._isNearTrack(p.x, p.z, this.halfWidth + 14)) continue;
      const w = 14 + (i % 3) * 5;
      const h = 38 + (i % 5) * 16;
      const box = new THREE.Mesh(this._track(new THREE.BoxGeometry(w, h, w)), bldgMat);
      box.position.set(p.x, h / 2 - 2.0, p.z);
      this.group.add(box);

      const band = new THREE.Mesh(
        this._track(new THREE.BoxGeometry(w + 0.7, 1.6, w + 0.7)),
        neonMats[i % neonMats.length]
      );
      band.position.set(p.x, h - 5, p.z);
      this.group.add(band);
    }
  }

  _buildGlacierPeaks() {
    const iceMat = this._track(
      new THREE.MeshStandardMaterial({
        color: 0xbae6fd,
        emissive: 0x0e7490,
        emissiveIntensity: 0.35,
        roughness: 0.25,
        metalness: 0.3
      })
    );
    const snowMat = this._track(
      new THREE.MeshStandardMaterial({ color: 0xf0f9ff, roughness: 0.7 })
    );

    const count = 42;
    for (let i = 0; i < count; i++) {
      const sample = this.sampleAtS((i / count) * this.totalLength);
      const side = i % 2 === 0 ? -1 : 1;
      const dist = this.halfWidth + 24 + (i % 4) * 14;
      const p = sample.pos.clone().addScaledVector(sample.right, side * dist);
      if (this._isNearTrack(p.x, p.z, this.halfWidth + 15)) continue;
      const radius = 12 + (i % 4) * 6;
      const height = 28 + (i % 5) * 16;
      const cone = new THREE.Mesh(
        this._track(new THREE.ConeGeometry(radius, height, 6)),
        i % 3 === 0 ? snowMat : iceMat
      );
      cone.position.set(p.x, height * 0.42 - 2.5, p.z);
      cone.rotation.y = i * 0.7;
      this.group.add(cone);
    }
  }

  _buildVolcanoCanyon() {
    const rockMat = this._track(
      new THREE.MeshStandardMaterial({ color: 0x1f1212, roughness: 0.92, metalness: 0.08 })
    );
    const glowMat = this._track(new THREE.MeshBasicMaterial({ color: 0xf97316 }));

    const count = 46;
    for (let i = 0; i < count; i++) {
      const sample = this.sampleAtS((i / count) * this.totalLength);
      const side = i % 2 === 0 ? -1 : 1;
      const dist = this.halfWidth + 24 + (i % 4) * 14;
      const p = sample.pos.clone().addScaledVector(sample.right, side * dist);
      if (this._isNearTrack(p.x, p.z, this.halfWidth + 15)) continue;
      const rTop = 5 + (i % 3) * 3;
      const rBot = 14 + (i % 4) * 5;
      const h = 30 + (i % 5) * 14;
      const spire = new THREE.Mesh(
        this._track(new THREE.CylinderGeometry(rTop, rBot, h, 7)),
        rockMat
      );
      spire.position.set(p.x, h * 0.45 - 2.5, p.z);
      this.group.add(spire);

      if (i % 4 === 0) {
        const crater = new THREE.Mesh(
          this._track(new THREE.CylinderGeometry(rTop * 0.7, rTop * 0.7, 1.2, 7)),
          glowMat
        );
        crater.position.set(p.x, h * 0.9 - 2.2, p.z);
        this.group.add(crater);
      }
    }
  }

  update(dt) {
    if (this.boostPadTexture) {
      this.boostPadTexture.offset.y -= dt * 2.2;
    }
  }
}
