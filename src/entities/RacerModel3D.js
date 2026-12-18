import * as THREE from 'three';

const texCache = new Map();

function cachedCanvasTex(key, w, h, drawFn) {
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  texCache.set(key, tex);
  return tex;
}

function getSupraHoodTex() {
  return cachedCanvasTex('supra-hood', 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#ff6a00';
    ctx.fillRect(0, 0, w, h);

    // Subtle metallic highlight down center
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, 'rgba(0,0,0,0.08)');
    grad.addColorStop(0.5, 'rgba(255,220,160,0.16)');
    grad.addColorStop(1, 'rgba(0,0,0,0.08)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // 4 angled dark hood heat-extractor vents (matching Supra MK4 photo)
    const drawVent = (cx, cy, rot) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.roundRect(-42, -22, 84, 44, 7);
      ctx.fill();
      ctx.strokeStyle = '#9a3412';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#3f3f46';
      for (let i = -30; i <= 30; i += 15) {
        ctx.fillRect(i - 2, -16, 4, 32);
      }
      ctx.restore();
    };
    drawVent(150, 210, -0.2);
    drawVent(362, 210, 0.2);
    drawVent(165, 305, -0.14);
    drawVent(347, 305, 0.14);

    // Subtle dark front crest emblem near nose (bottom of UV = -Z nose)
    ctx.fillStyle = '#27272a';
    ctx.beginPath();
    ctx.ellipse(256, 445, 22, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 2;
    ctx.stroke();
  });
}

function getSupraSideTex(mirror = false) {
  return cachedCanvasTex(`supra-side-${mirror ? 'R' : 'L'}`, 512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#ff6a00';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    if (mirror) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }

    // Lime/chartreuse Fast & Furious tribal flame graphic sweeping back
    ctx.fillStyle = '#a3e635';
    ctx.beginPath();
    ctx.moveTo(90, 120);
    ctx.lineTo(255, 110);
    ctx.lineTo(440, 48);
    ctx.lineTo(478, 86);
    ctx.lineTo(395, 118);
    ctx.lineTo(492, 128);
    ctx.lineTo(420, 178);
    ctx.lineTo(260, 150);
    ctx.lineTo(130, 162);
    ctx.closePath();
    ctx.fill();

    // Inner bright yellow-green accent
    ctx.fillStyle = '#bef264';
    ctx.beginPath();
    ctx.moveTo(150, 130);
    ctx.lineTo(315, 118);
    ctx.lineTo(445, 76);
    ctx.lineTo(340, 140);
    ctx.closePath();
    ctx.fill();

    // Silver/white metallic cyber graphic overlay
    ctx.fillStyle = '#e5e7eb';
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(118, 124);
    ctx.lineTo(275, 114);
    ctx.lineTo(340, 142);
    ctx.lineTo(250, 160);
    ctx.lineTo(145, 150);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle dark sponsor stripes along rocker
    ctx.fillStyle = '#18181b';
    ctx.fillRect(105, 206, 75, 10);
    ctx.fillRect(195, 206, 110, 8);
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('NOS', 44, 186);

    ctx.restore();
  });
}

function getSupraBumperTex() {
  return cachedCanvasTex('supra-bumper', 512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#ff6a00';
    ctx.fillRect(0, 0, w, h);

    // Center intercooler grille
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.roundRect(146, 112, 220, 114, 16);
    ctx.fill();

    ctx.strokeStyle = '#374151';
    ctx.lineWidth = 3;
    for (let y = 128; y <= 216; y += 14) {
      ctx.beginPath();
      ctx.moveTo(154, y);
      ctx.lineTo(358, y);
      ctx.stroke();
    }

    // "12" stenciled on lower orange chin/grille area (matching reference photo)
    ctx.fillStyle = '#111827';
    ctx.font = '900 italic 46px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('12', 256, 186);

    // Side bumper air intakes
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.roundRect(28, 122, 92, 86, 12);
    ctx.roundRect(392, 122, 92, 86, 12);
    ctx.fill();
  });
}

function getM4HoodTex() {
  return cachedCanvasTex('m4-hood', 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#edf0f4';
    ctx.fillRect(0, 0, w, h);

    // Wide black center stripe
    ctx.fillStyle = '#111318';
    ctx.fillRect(216, 0, 80, h);

    // Parallel thin black pinstripe outlines flanking the wide center stripe (matching M4 photo)
    ctx.fillRect(190, 0, 10, h);
    ctx.fillRect(312, 0, 10, h);

    // Crossbar connecting pinstripes near windshield edge
    ctx.fillRect(190, 32, 132, 12);
  });
}

function getM4PlateTex() {
  return cachedCanvasTex('m4-plate', 256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(4, 4, 28, h - 8);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('D', 11, 46);
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 32px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('M•DI 4015', 146, 34);
  });
}

function getBmwRoundelTex() {
  return cachedCanvasTex('bmw-roundel', 128, 128, (ctx) => {
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(64, 64, 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Inner blue & white quarters
    const r = 38;
    const drawQuarter = (startAngle, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(64, 64);
      ctx.arc(64, 64, r, startAngle, startAngle + Math.PI / 2);
      ctx.closePath();
      ctx.fill();
    };
    drawQuarter(-Math.PI, '#0284c7');
    drawQuarter(-Math.PI / 2, '#f8fafc');
    drawQuarter(0, '#0284c7');
    drawQuarter(Math.PI / 2, '#f8fafc');
  });
}

function getAchouStripeTex() {
  return cachedCanvasTex('achou-stripes', 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#1c1f26';
    ctx.fillRect(0, 0, w, h);

    // Twin bold crimson stripes with thin center gap & outer pinstripes (matching achou_select & achou_rear)
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(194, 0, 52, h);
    ctx.fillRect(266, 0, 52, h);
    ctx.fillRect(172, 0, 10, h);
    ctx.fillRect(330, 0, 10, h);
  });
}

function getAchouSideTex(mirror = false) {
  return cachedCanvasTex(`achou-side-${mirror ? 'R' : 'L'}`, 512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#1c1f26';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    if (mirror) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }

    // Crimson racing swoosh along doors & rear quarter
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(65, 118);
    ctx.lineTo(395, 150);
    ctx.lineTo(445, 134);
    ctx.lineTo(468, 152);
    ctx.lineTo(385, 178);
    ctx.lineTo(75, 140);
    ctx.closePath();
    ctx.fill();

    // Lower crimson pin stripe
    ctx.fillRect(92, 186, 290, 9);

    ctx.restore();
  });
}

function getTortieFurTex() {
  return cachedCanvasTex('achou-tortie', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#261a14';
    ctx.fillRect(0, 0, w, h);

    // Warm tortoiseshell ginger/amber brindle blotches
    const blobs = [
      [48, 52, 26, '#c26b2d'],
      [118, 42, 30, '#854d27'],
      [188, 64, 24, '#d97706'],
      [75, 128, 34, '#b45309'],
      [164, 140, 28, '#92400e'],
      [216, 170, 26, '#d97706'],
      [42, 198, 28, '#9a3412'],
      [130, 206, 32, '#c26b2d']
    ];
    for (const [x, y, r, col] of blobs) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.72, (x % 5) * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine dark tiger streaks
    ctx.strokeStyle = '#140c08';
    ctx.lineWidth = 5;
    for (let y = 18; y < h; y += 30) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(85, y + 10, 170, y - 10, w, y + 4);
      ctx.stroke();
    }
  });
}

/**
 * Build a 3D wheel with rubber tire, alloy barrel, multi-spoke face, and brake caliper.
 */
function makeWheel(radius, width, style, sideSign) {
  const pivot = new THREE.Group();
  const spinGroup = new THREE.Group();
  pivot.add(spinGroup);

  const tireMat = new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.85, metalness: 0.08 });
  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, width, 24),
    tireMat
  );
  tire.rotation.z = Math.PI / 2;
  spinGroup.add(tire);

  const rimRadius = radius * 0.72;
  const barrelColor = style === 'te37-bronze' ? 0x7c5836 : style === 'm4-multi' ? 0x262930 : 0xd4d8df;
  const rimMat = new THREE.MeshStandardMaterial({
    color: barrelColor,
    metalness: 0.82,
    roughness: style === 'te37-bronze' ? 0.35 : 0.22
  });

  const rimBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(rimRadius, rimRadius, width + 0.014, 20),
    rimMat
  );
  rimBarrel.rotation.z = Math.PI / 2;
  spinGroup.add(rimBarrel);

  // Dark inner backing behind spokes
  const innerDark = new THREE.Mesh(
    new THREE.CylinderGeometry(rimRadius * 0.86, rimRadius * 0.86, width + 0.018, 16),
    new THREE.MeshStandardMaterial({ color: 0x0b0d12, roughness: 0.7 })
  );
  innerDark.rotation.z = Math.PI / 2;
  spinGroup.add(innerDark);

  // Visible brake caliper (non-spinning, mounted on pivot)
  const caliperColor = style === 'm4-multi' ? 0x0284c7 : 0xdc2626;
  const caliper = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, rimRadius * 0.62, rimRadius * 0.42),
    new THREE.MeshStandardMaterial({ color: caliperColor, metalness: 0.45, roughness: 0.3 })
  );
  caliper.position.set(sideSign * (width * 0.28), 0.04, rimRadius * 0.35);
  pivot.add(caliper);

  // Spoke design
  const spokeCount = style === 'supra-5spoke' ? 5 : style === 'te37-bronze' ? 6 : 10;
  const spokeColor = style === 'm4-multi' ? 0xcbd5e1 : barrelColor;
  const spokeMat = new THREE.MeshStandardMaterial({
    color: spokeColor,
    metalness: 0.88,
    roughness: style === 'te37-bronze' ? 0.32 : 0.18
  });

  const faceX = sideSign * (width * 0.47);
  for (let i = 0; i < spokeCount; i++) {
    const a = (i / spokeCount) * Math.PI * 2;
    const spokeW = style === 'm4-multi' ? 0.032 : 0.068;
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(0.045, rimRadius * 0.9, spokeW),
      spokeMat
    );
    spoke.position.set(faceX, Math.cos(a) * rimRadius * 0.45, Math.sin(a) * rimRadius * 0.45);
    spoke.rotation.x = a;
    spinGroup.add(spoke);
  }

  // Center hub cap
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(rimRadius * 0.24, rimRadius * 0.24, width + 0.04, 14),
    style === 'm4-multi'
      ? new THREE.MeshBasicMaterial({ map: getBmwRoundelTex() })
      : spokeMat
  );
  hub.rotation.z = Math.PI / 2;
  spinGroup.add(hub);

  return { pivot, spinGroup };
}

function attachFourWheels(root, style, radius = 0.36, width = 0.32) {
  const wheels = [];
  const frontPivots = [];
  const coords = [
    { x: -1.03, z: -1.35, front: true, side: -1 },
    { x: 1.03, z: -1.35, front: true, side: 1 },
    { x: -1.05, z: 1.32, front: false, side: -1 },
    { x: 1.05, z: 1.32, front: false, side: 1 }
  ];
  for (const c of coords) {
    const { pivot, spinGroup } = makeWheel(radius, width, style, c.side);
    pivot.position.set(c.x, radius, c.z);
    root.add(pivot);
    wheels.push(spinGroup);
    if (c.front) frontPivots.push(pivot);
  }
  return { wheels, frontPivots };
}

function buildCockpit(root, { seatColor, seatAccentColor, dashTrimColor, addRollHoops = false, frameColor = 0x111827 }) {
  const interiorMat = new THREE.MeshStandardMaterial({ color: 0x141720, roughness: 0.85, metalness: 0.1 });
  const tub = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.22, 1.48), interiorMat);
  tub.position.set(0, 0.42, 0.18);
  root.add(tub);

  // Dashboard
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.26, 0.38), interiorMat);
  dash.position.set(0, 0.72, -0.44);
  root.add(dash);

  // Steering wheel on left driver side (x = -0.36)
  const wheelGroup = new THREE.Group();
  wheelGroup.position.set(-0.36, 0.84, -0.26);
  wheelGroup.rotation.x = 0.42;
  const swRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.16, 0.025, 8, 20),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
  );
  wheelGroup.add(swRing);
  const swCenter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 0.03, 12),
    new THREE.MeshStandardMaterial({ color: dashTrimColor, metalness: 0.5, roughness: 0.3 })
  );
  swCenter.rotation.x = Math.PI / 2;
  wheelGroup.add(swCenter);
  root.add(wheelGroup);

  // Twin racing bucket seats (x = ±0.36)
  const seatMat = new THREE.MeshStandardMaterial({ color: seatColor, roughness: 0.65, metalness: 0.08 });
  const accentMat = new THREE.MeshStandardMaterial({ color: seatAccentColor, roughness: 0.5 });
  for (const sx of [-0.36, 0.36]) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.48), seatMat);
    base.position.set(sx, 0.52, 0.24);
    root.add(base);

    const back = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.66, 0.12), seatMat);
    back.position.set(sx, 0.84, 0.48);
    back.rotation.x = 0.18;
    root.add(back);

    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.11), accentMat);
    headrest.position.set(sx, 1.22, 0.54);
    headrest.rotation.x = 0.14;
    root.add(headrest);
  }

  // Windshield frame & tinted glass
  const frameMat = new THREE.MeshStandardMaterial({ color: frameColor, metalness: 0.4, roughness: 0.3 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e293b,
    transparent: true,
    opacity: 0.45,
    roughness: 0.1,
    metalness: 0.2,
    clearcoat: 1.0
  });
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.56, 0.04), glassMat);
  glass.position.set(0, 1.05, -0.58);
  glass.rotation.x = 0.72;
  root.add(glass);

  for (const px of [-0.79, 0.79]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.58, 0.06), frameMat);
    pillar.position.set(px, 1.05, -0.58);
    pillar.rotation.x = 0.72;
    root.add(pillar);
  }
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.055, 0.07), frameMat);
  topBar.position.set(0, 1.27, -0.39);
  root.add(topBar);

  if (addRollHoops) {
    const hoopMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.6, roughness: 0.35 });
    for (const hx of [-0.36, 0.36]) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.032, 8, 16, Math.PI), hoopMat);
      hoop.position.set(hx, 1.24, 0.64);
      root.add(hoop);
    }
  }
}

function addEyes(headGroup, eyeY, eyeZ, eyeXOffset, irisColor, verticalPupil = false) {
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
  const irisMat = new THREE.MeshStandardMaterial({ color: irisColor, roughness: 0.25 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x09090b });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  for (const s of [-1, 1]) {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), whiteMat);
    sclera.position.set(s * eyeXOffset, eyeY, eyeZ);
    sclera.scale.set(1.0, 1.0, 0.65);
    headGroup.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), irisMat);
    iris.position.set(s * eyeXOffset, eyeY, eyeZ - 0.025);
    iris.scale.set(1.0, 1.0, 0.6);
    headGroup.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), pupilMat);
    pupil.position.set(s * eyeXOffset, eyeY, eyeZ - 0.042);
    pupil.scale.set(verticalPupil ? 0.45 : 1.0, 1.0, 0.5);
    headGroup.add(pupil);

    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 6), shineMat);
    shine.position.set(s * eyeXOffset + 0.015, eyeY + 0.018, eyeZ - 0.052);
    headGroup.add(shine);
  }
}

/**
 * Build 3D Anan (Dachshund in pinstripe vest & red bow tie).
 */
function buildDriverAnan(root) {
  const driverGroup = new THREE.Group();
  driverGroup.position.set(-0.36, 0.86, 0.16);
  root.add(driverGroup);

  const brownMat = new THREE.MeshStandardMaterial({ color: 0x9a4a1c, roughness: 0.72 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 });
  const noseMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.2, metalness: 0.2 });

  // Torso in pinstripe vest
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.42, 14), vestMat);
  torso.position.set(0, 0.18, 0.04);
  driverGroup.add(torso);

  // White collar + 3D red bow tie
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.18, 0.08, 14), shirtMat);
  collar.position.set(0, 0.40, 0.02);
  driverGroup.add(collar);

  const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), redMat);
  bowKnot.position.set(0, 0.38, -0.17);
  driverGroup.add(bowKnot);
  for (const s of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.09, 8), redMat);
    wing.rotation.z = s * Math.PI * 0.5;
    wing.position.set(s * 0.055, 0.38, -0.17);
    driverGroup.add(wing);
  }

  // Paws reaching toward steering wheel
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.34, 10), brownMat);
    arm.rotation.x = Math.PI * 0.38;
    arm.position.set(s * 0.15, 0.22, -0.16);
    driverGroup.add(arm);
  }

  // Head group
  const head = new THREE.Group();
  head.position.set(0, 0.62, 0);
  driverGroup.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 14), brownMat);
  skull.scale.set(0.96, 1.0, 1.05);
  head.add(skull);

  // Cream/white dachshund snout & cheeks
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), creamMat);
  snout.scale.set(0.85, 0.72, 1.45);
  snout.position.set(0, -0.06, -0.24);
  head.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), noseMat);
  nose.scale.set(1.1, 0.8, 0.9);
  nose.position.set(0, -0.02, -0.43);
  head.add(nose);

  addEyes(head, 0.06, -0.23, 0.11, 0x451a03, false);

  // Long floppy Dachshund ears
  const driverEars = [];
  for (const s of [-1, 1]) {
    const earPivot = new THREE.Group();
    earPivot.position.set(s * 0.24, 0.12, -0.02);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), new THREE.MeshStandardMaterial({ color: 0x6b2d0e, roughness: 0.75 }));
    ear.scale.set(0.38, 1.65, 0.82);
    ear.position.set(s * 0.03, -0.16, 0.02);
    ear.rotation.z = s * 0.18;
    earPivot.add(ear);
    head.add(earPivot);
    driverEars.push(earPivot);
  }

  return { driverHead: head, driverEars };
}

/**
 * Build 3D MOMO (Black & White Border Collie with pink tongue).
 */
function buildDriverMomo(root) {
  const driverGroup = new THREE.Group();
  driverGroup.position.set(-0.36, 0.88, 0.16);
  root.add(driverGroup);

  const blackMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.76 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.74 });
  const tongueMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.35 });
  const noseMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.2, metalness: 0.15 });

  // Torso + fluffy white chest ruff
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 0.42, 14), blackMat);
  torso.position.set(0, 0.18, 0.04);
  driverGroup.add(torso);

  const ruff = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), whiteMat);
  ruff.scale.set(1.05, 0.95, 0.92);
  ruff.position.set(0, 0.30, -0.06);
  driverGroup.add(ruff);

  // White front paws gripping steering wheel
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.34, 10), whiteMat);
    arm.rotation.x = Math.PI * 0.38;
    arm.position.set(s * 0.16, 0.22, -0.16);
    driverGroup.add(arm);
  }

  // Head
  const head = new THREE.Group();
  head.position.set(0, 0.64, 0);
  driverGroup.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 14), blackMat);
  head.add(skull);

  // White forehead blaze strip + crown stripe (visible from both front & chase-cam)
  const blaze = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.26, 0.14), whiteMat);
  blaze.position.set(0, 0.12, -0.20);
  blaze.rotation.x = -0.35;
  head.add(blaze);

  const crownBlaze = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.11, 0.40), whiteMat);
  crownBlaze.position.set(0, 0.23, 0.01);
  head.add(crownBlaze);

  // White smiling muzzle
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), whiteMat);
  muzzle.scale.set(1.05, 0.82, 1.2);
  muzzle.position.set(0, -0.07, -0.22);
  head.add(muzzle);

  // Happy open mouth & pink tongue sticking out
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: 0x3b0712 }));
  mouth.scale.set(1.1, 0.6, 0.8);
  mouth.position.set(0, -0.13, -0.29);
  head.add(mouth);

  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), tongueMat);
  tongue.scale.set(0.95, 0.45, 1.35);
  tongue.position.set(0, -0.155, -0.34);
  tongue.rotation.x = 0.35;
  head.add(tongue);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), noseMat);
  nose.position.set(0, -0.02, -0.38);
  head.add(nose);

  addEyes(head, 0.055, -0.24, 0.115, 0x5c2d0c, false);

  // Semi-flopped Border Collie ears
  const driverEars = [];
  for (const s of [-1, 1]) {
    const earPivot = new THREE.Group();
    earPivot.position.set(s * 0.21, 0.22, -0.01);
    const earBase = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 8), blackMat);
    earBase.rotation.z = -s * 0.48;
    earBase.rotation.x = -0.35;
    earBase.position.set(s * 0.06, 0.06, -0.02);
    earPivot.add(earBase);
    head.add(earPivot);
    driverEars.push(earPivot);
  }

  return { driverHead: head, driverEars };
}

/**
 * Build 3D Achou (Tortoiseshell cat with white right cheek & red bell bandana).
 */
function buildDriverAchou(root) {
  const driverGroup = new THREE.Group();
  driverGroup.position.set(-0.36, 0.88, 0.16);
  root.add(driverGroup);

  const tortieMat = new THREE.MeshStandardMaterial({ map: getTortieFurTex(), roughness: 0.72 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.68 });
  const bandanaMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.42 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.88, roughness: 0.18 });
  const noseMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.25 });

  // Torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.40, 14), tortieMat);
  torso.position.set(0, 0.18, 0.04);
  driverGroup.add(torso);

  // Red Japanese bandana collar + front gold bell + rear tied bow knot (visible in chase-cam!)
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.048, 10, 20), bandanaMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.set(0, 0.37, 0.01);
  driverGroup.add(scarf);

  const bib = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.18, 6), bandanaMat);
  bib.rotation.x = Math.PI;
  bib.position.set(0, 0.29, -0.17);
  driverGroup.add(bib);

  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), goldMat);
  bell.position.set(0, 0.33, -0.22);
  driverGroup.add(bell);

  for (const s of [-1, 1]) {
    const tieTail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.045, 0.12), bandanaMat);
    tieTail.position.set(s * 0.06, 0.36, 0.22);
    tieTail.rotation.y = s * 0.42;
    tieTail.rotation.x = -0.3;
    driverGroup.add(tieTail);

    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.044, 0.32, 10), tortieMat);
    arm.rotation.x = Math.PI * 0.38;
    arm.position.set(s * 0.15, 0.21, -0.15);
    driverGroup.add(arm);
  }

  // Round grumpy-cool cat head
  const head = new THREE.Group();
  head.position.set(0, 0.61, 0);
  driverGroup.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 14), tortieMat);
  skull.scale.set(1.08, 0.94, 0.98);
  head.add(skull);

  // Iconic asymmetric white right cheek / muzzle patch
  const whiteCheek = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), whiteMat);
  whiteCheek.scale.set(1.15, 0.78, 0.85);
  whiteCheek.position.set(0.085, -0.075, -0.22);
  head.add(whiteCheek);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), noseMat);
  nose.position.set(0, -0.03, -0.28);
  head.add(nose);

  addEyes(head, 0.045, -0.24, 0.11, 0xd9f99d, true);

  // Pointed tortoiseshell cat ears
  const driverEars = [];
  const innerEarMat = new THREE.MeshStandardMaterial({ color: 0xfda4af, roughness: 0.7 });
  for (const s of [-1, 1]) {
    const earPivot = new THREE.Group();
    earPivot.position.set(s * 0.18, 0.22, -0.02);
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 6), tortieMat);
    outer.rotation.z = -s * 0.28;
    outer.position.y = 0.06;
    earPivot.add(outer);

    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 6), innerEarMat);
    inner.rotation.z = -s * 0.28;
    inner.position.set(0, 0.06, -0.035);
    earPivot.add(inner);

    head.add(earPivot);
    driverEars.push(earPivot);
  }

  return { driverHead: head, driverEars };
}

/**
 * Car 1 (Anan): Orange Toyota Supra MK4
 */
function buildAnanSupraMK4() {
  const root = new THREE.Group();
  const brakeLights = [];

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: 0xff6a00,
    metalness: 0.32,
    roughness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1
  });
  const hoodMat = new THREE.MeshPhysicalMaterial({
    map: getSupraHoodTex(),
    metalness: 0.3,
    roughness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1
  });
  const sideLMat = new THREE.MeshPhysicalMaterial({
    map: getSupraSideTex(false),
    metalness: 0.3,
    roughness: 0.22,
    clearcoat: 1.0
  });
  const sideRMat = new THREE.MeshPhysicalMaterial({
    map: getSupraSideTex(true),
    metalness: 0.3,
    roughness: 0.22,
    clearcoat: 1.0
  });
  const bumperMat = new THREE.MeshPhysicalMaterial({
    map: getSupraBumperTex(),
    metalness: 0.28,
    roughness: 0.24,
    clearcoat: 0.9
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.55, metalness: 0.3 });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.88, roughness: 0.18 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.95, roughness: 0.1 });

  // Lower chassis floor
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.26, 4.24), darkMat);
  chassis.position.set(0, 0.31, 0.02);
  root.add(chassis);

  // Sloped long Supra hood (-Z)
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.26, 1.56), hoodMat);
  hood.position.set(0, 0.66, -1.25);
  hood.rotation.x = 0.09;
  root.add(hood);

  // Bomex front bumper fascia (-Z)
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.44, 0.56), bumperMat);
  frontBumper.position.set(0, 0.43, -1.96);
  root.add(frontBumper);

  const frontLip = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.08, 0.46), paintMat);
  frontLip.position.set(0, 0.21, -2.06);
  root.add(frontLip);

  // Rounded Supra dark-housing headlights (-Z)
  const headGlowMat = new THREE.MeshBasicMaterial({ color: 0xfefce8 });
  for (const sx of [-0.74, 0.74]) {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.26), darkMat);
    housing.position.set(sx, 0.63, -1.96);
    housing.rotation.y = sx < 0 ? 0.18 : -0.18;
    root.add(housing);
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.08), headGlowMat);
    lens.position.set(sx, 0.63, -2.07);
    lens.rotation.y = sx < 0 ? 0.18 : -0.18;
    root.add(lens);
  }

  // Sculpted side flanks with Fast & Furious graphics
  const leftFlank = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.52, 3.62), sideLMat);
  leftFlank.position.set(-0.94, 0.62, 0.06);
  root.add(leftFlank);
  const rightFlank = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.52, 3.62), sideRMat);
  rightFlank.position.set(0.94, 0.62, 0.06);
  root.add(rightFlank);

  // Muscular rear haunches
  for (const sx of [-0.94, 0.94]) {
    const haunch = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 1.35), paintMat);
    haunch.position.set(sx, 0.84, 1.36);
    root.add(haunch);

    // Orange wing mirrors
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.16), paintMat);
    mirror.position.set(sx + Math.sign(sx) * 0.12, 0.92, -0.52);
    root.add(mirror);
  }

  // Rear fastback deck & C-pillar targa hoop (+Z)
  const rearDeck = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.48, 1.32), paintMat);
  rearDeck.position.set(0, 0.68, 1.54);
  root.add(rearDeck);

  for (const sx of [-0.76, 0.76]) {
    const cPillar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 0.82), paintMat);
    cPillar.position.set(sx, 1.05, 0.96);
    cPillar.rotation.x = -0.52;
    root.add(cPillar);
  }
  const rearGlass = new THREE.Mesh(
    new THREE.BoxGeometry(1.38, 0.06, 0.76),
    new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.3, clearcoat: 1 })
  );
  rearGlass.position.set(0, 1.04, 1.02);
  rearGlass.rotation.x = -0.45;
  root.add(rearGlass);

  // Iconic Silver Aluminum GT Wing with Black Endplates
  for (const px of [-0.66, 0.66]) {
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 0.24), silverMat);
    pylon.position.set(px, 1.16, 1.92);
    pylon.rotation.x = 0.18;
    root.add(pylon);
  }
  const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.07, 0.38), silverMat);
  wingBlade.position.set(0, 1.44, 1.98);
  wingBlade.rotation.x = 0.1;
  root.add(wingBlade);
  for (const ex of [-1.08, 1.08]) {
    const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, 0.44), darkMat);
    endplate.position.set(ex, 1.40, 1.98);
    root.add(endplate);
  }

  // Rear fascia (+Z): Smoked panel with classic 4-round Supra glowing taillights
  const tailPanel = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.28, 0.1), darkMat);
  tailPanel.position.set(0, 0.72, 2.18);
  root.add(tailPanel);

  for (const tx of [-0.72, -0.52, 0.52, 0.72]) {
    const tlMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.06, 14), tlMat);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(tx, 0.72, 2.22);
    root.add(pod);
    brakeLights.push(tlMat);
  }

  // Rear diffuser & dual JDM angled chrome exhausts
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.2, 0.24), darkMat);
  diffuser.position.set(0, 0.28, 2.12);
  root.add(diffuser);
  for (const ex of [-0.74, 0.74]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.095, 0.24, 14), chromeMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(ex, 0.29, 2.20);
    root.add(pipe);
  }

  const { wheels, frontPivots } = attachFourWheels(root, 'supra-5spoke', 0.36, 0.32);
  buildCockpit(root, {
    seatColor: 0x1d4ed8,
    seatAccentColor: 0x1e3a8a,
    dashTrimColor: 0xfb923c,
    addRollHoops: false,
    frameColor: 0xff6a00
  });
  const { driverHead, driverEars } = buildDriverAnan(root);

  return { root, wheels, frontPivots, driverHead, driverEars, brakeLights };
}

/**
 * Car 2 (MOMO): White BMW M4 G82 Coupe/Cabrio
 */
function buildMomoBmwM4() {
  const root = new THREE.Group();
  const brakeLights = [];

  const whiteMat = new THREE.MeshPhysicalMaterial({
    color: 0xedf0f4,
    metalness: 0.18,
    roughness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08
  });
  const stripeMat = new THREE.MeshPhysicalMaterial({
    map: getM4HoodTex(),
    metalness: 0.18,
    roughness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08
  });
  const glossBlackMat = new THREE.MeshPhysicalMaterial({
    color: 0x101218,
    metalness: 0.35,
    roughness: 0.22,
    clearcoat: 0.9
  });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.18 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.96, roughness: 0.08 });

  // Lower chassis + gloss black side skirts & front splitter
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.24, 4.30), glossBlackMat);
  chassis.position.set(0, 0.28, 0.02);
  root.add(chassis);

  const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.07, 0.44), glossBlackMat);
  splitter.position.set(0, 0.21, -2.06);
  root.add(splitter);

  // Hood with exact M4 black stripe + parallel pinstripes (-Z)
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.28, 1.54), stripeMat);
  hood.position.set(0, 0.68, -1.25);
  hood.rotation.x = 0.07;
  root.add(hood);

  // BMW roundel above kidney grilles
  const roundel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, 0.03, 16),
    new THREE.MeshBasicMaterial({ map: getBmwRoundelTex() })
  );
  roundel.rotation.x = Math.PI / 2 - 0.35;
  roundel.position.set(0, 0.72, -2.02);
  root.add(roundel);

  // G82 Front Bumper Fascia (-Z)
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.48, 0.42), whiteMat);
  frontBumper.position.set(0, 0.46, -1.96);
  root.add(frontBumper);

  // Signature tall vertical Twin Kidney Grilles
  for (const gx of [-0.20, 0.20]) {
    const kidneyFrame = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.44, 0.12), glossBlackMat);
    kidneyFrame.position.set(gx, 0.46, -2.14);
    root.add(kidneyFrame);

    // Horizontal M4 grille slats
    for (let sy = 0.31; sy <= 0.61; sy += 0.075) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.025, 0.14), silverMat);
      slat.position.set(gx, sy, -2.15);
      root.add(slat);
    }
  }

  // German front license plate M•DI 4015
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.14, 0.04),
    new THREE.MeshBasicMaterial({ map: getM4PlateTex() })
  );
  plate.position.set(0, 0.42, -2.21);
  root.add(plate);

  // Lower side bumper aero intakes
  for (const ix of [-0.72, 0.72]) {
    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.12), glossBlackMat);
    intake.position.set(ix, 0.36, -2.14);
    root.add(intake);
  }

  // Sharp BMW twin-L LED headlights
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xf0f9ff });
  for (const sx of [-0.76, 0.76]) {
    const hlBack = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.14, 0.24), glossBlackMat);
    hlBack.position.set(sx, 0.65, -2.0);
    hlBack.rotation.y = sx < 0 ? 0.22 : -0.22;
    root.add(hlBack);
    const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.06), ledMat);
    ledStrip.position.set(sx, 0.63, -2.11);
    ledStrip.rotation.y = sx < 0 ? 0.22 : -0.22;
    root.add(ledStrip);
  }

  // Side bodywork, black side vents, horned gloss-black M mirrors
  for (const sx of [-0.94, 0.94]) {
    const flank = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.54, 3.68), whiteMat);
    flank.position.set(sx, 0.64, 0.04);
    root.add(flank);

    const sideVent = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.32), glossBlackMat);
    sideVent.position.set(sx + Math.sign(sx) * 0.11, 0.62, -0.78);
    root.add(sideVent);

    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.16), glossBlackMat);
    mirror.position.set(sx + Math.sign(sx) * 0.13, 0.96, -0.52);
    root.add(mirror);
  }

  // Rear decklid with black M stripe + gloss-black ducktail lip spoiler (+Z)
  const rearDeck = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.54, 1.32), stripeMat);
  rearDeck.position.set(0, 0.72, 1.54);
  root.add(rearDeck);

  const ducktail = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.11, 0.22), glossBlackMat);
  ducktail.position.set(0, 1.02, 2.10);
  ducktail.rotation.x = 0.35;
  root.add(ducktail);

  // Rear BMW L-shaped glowing laser taillights (+Z)
  for (const sx of [-1, 1]) {
    const tlMat = new THREE.MeshBasicMaterial({ color: 0xff1e38 });
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.08), glossBlackMat);
    housing.position.set(sx * 0.66, 0.78, 2.19);
    root.add(housing);

    const barH = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.048, 0.05), tlMat);
    barH.position.set(sx * 0.66, 0.74, 2.22);
    root.add(barH);

    const barV = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.05), tlMat);
    barV.position.set(sx * 0.84, 0.80, 2.22);
    root.add(barV);

    brakeLights.push(tlMat);
  }

  // Rear diffuser + iconic M4 Quad Chrome Exhausts
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.24, 0.26), glossBlackMat);
  diffuser.position.set(0, 0.30, 2.12);
  root.add(diffuser);
  for (const ex of [-0.82, -0.60, 0.60, 0.82]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.24, 12), chromeMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(ex, 0.29, 2.22);
    root.add(pipe);
  }

  const { wheels, frontPivots } = attachFourWheels(root, 'm4-multi', 0.36, 0.32);
  buildCockpit(root, {
    seatColor: 0x0369a1,
    seatAccentColor: 0xd9f99d,
    dashTrimColor: 0x38bdf8,
    addRollHoops: true,
    frameColor: 0x111827
  });
  const { driverHead, driverEars } = buildDriverMomo(root);

  return { root, wheels, frontPivots, driverHead, driverEars, brakeLights };
}

/**
 * Car 3 (Achou): Matte-Black & Red Widebody JDM Roadster
 */
function buildAchouRoadster() {
  const root = new THREE.Group();
  const brakeLights = [];

  const matteBlackMat = new THREE.MeshPhysicalMaterial({
    color: 0x1c1f26,
    metalness: 0.28,
    roughness: 0.62,
    clearcoat: 0.12
  });
  const stripeMat = new THREE.MeshPhysicalMaterial({
    map: getAchouStripeTex(),
    metalness: 0.26,
    roughness: 0.56,
    clearcoat: 0.18
  });
  const sideLMat = new THREE.MeshPhysicalMaterial({
    map: getAchouSideTex(false),
    metalness: 0.26,
    roughness: 0.56,
    clearcoat: 0.18
  });
  const sideRMat = new THREE.MeshPhysicalMaterial({
    map: getAchouSideTex(true),
    metalness: 0.26,
    roughness: 0.56,
    clearcoat: 0.18
  });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.32, roughness: 0.35 });
  const carbonMat = new THREE.MeshStandardMaterial({ color: 0x111318, metalness: 0.42, roughness: 0.38 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.92, roughness: 0.15 });

  // Lower chassis + aggressive front splitter with red pinstripe
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.24, 4.18), carbonMat);
  chassis.position.set(0, 0.29, 0.02);
  root.add(chassis);

  const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.06, 0.48), carbonMat);
  splitter.position.set(0, 0.20, -2.02);
  root.add(splitter);
  const splitterRed = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.025, 0.12), redMat);
  splitterRed.position.set(0, 0.21, -2.20);
  root.add(splitterRed);

  // Vented hood with twin crimson racing stripes
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.26, 1.48), stripeMat);
  hood.position.set(0, 0.63, -1.24);
  hood.rotation.x = 0.09;
  root.add(hood);

  // Front bumper + grille + sharp MX-5 style headlights
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.00, 0.40, 0.44), matteBlackMat);
  frontBumper.position.set(0, 0.42, -1.94);
  root.add(frontBumper);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.22, 0.1), carbonMat);
  grille.position.set(0, 0.36, -2.14);
  root.add(grille);

  const headGlowMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  for (const sx of [-0.74, 0.74]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.11, 0.18), headGlowMat);
    hl.position.set(sx, 0.56, -2.02);
    hl.rotation.y = sx < 0 ? 0.25 : -0.25;
    root.add(hl);
  }

  // Widebody sides & fender flares
  const leftFlank = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.48, 3.52), sideLMat);
  leftFlank.position.set(-0.92, 0.58, 0.04);
  root.add(leftFlank);
  const rightFlank = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.48, 3.52), sideRMat);
  rightFlank.position.set(0.92, 0.58, 0.04);
  root.add(rightFlank);

  for (const sx of [-1.03, 1.03]) {
    for (const fz of [-1.35, 1.32]) {
      const flare = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.88), matteBlackMat);
      flare.position.set(sx, 0.62, fz);
      root.add(flare);
    }
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.11, 0.15), matteBlackMat);
    mirror.position.set(sx + Math.sign(sx) * 0.04, 0.90, -0.50);
    root.add(mirror);
  }

  // Rear trunk deck with twin red stripes (+Z)
  const rearDeck = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.46, 1.24), stripeMat);
  rearDeck.position.set(0, 0.64, 1.48);
  root.add(rearDeck);

  // Huge Carbon GT Wing with Red Endplates
  for (const px of [-0.66, 0.66]) {
    const mount = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.56, 0.22), carbonMat);
    mount.position.set(px, 1.12, 1.72);
    mount.rotation.x = 0.2;
    root.add(mount);
  }
  const wing = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.065, 0.36), carbonMat);
  wing.position.set(0, 1.38, 1.82);
  wing.rotation.x = 0.08;
  root.add(wing);
  for (const ex of [-1.14, 1.14]) {
    const ep = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, 0.42), redMat);
    ep.position.set(ex, 1.34, 1.82);
    root.add(ep);
  }

  // Circular red ring taillights (matching achou_rear.png)
  for (const sx of [-1, 1]) {
    const tlMat = new THREE.MeshBasicMaterial({ color: 0xff2424 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.036, 10, 18), tlMat);
    ring.position.set(sx * 0.64, 0.66, 2.13);
    root.add(ring);

    const innerDot = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 12), tlMat);
    innerDot.rotation.x = Math.PI / 2;
    innerDot.position.set(sx * 0.64, 0.66, 2.13);
    root.add(innerDot);

    brakeLights.push(tlMat);
  }

  // Diffuser with red lip + dual chrome exhausts
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.2, 0.22), carbonMat);
  diffuser.position.set(0, 0.28, 2.06);
  root.add(diffuser);
  const diffRed = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.03, 0.06), redMat);
  diffRed.position.set(0, 0.20, 2.15);
  root.add(diffRed);

  for (const ex of [-0.70, 0.70]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.09, 0.22, 14), chromeMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(ex, 0.28, 2.14);
    root.add(pipe);
  }

  const { wheels, frontPivots } = attachFourWheels(root, 'te37-bronze', 0.35, 0.32);
  buildCockpit(root, {
    seatColor: 0x18181b,
    seatAccentColor: 0xdc2626,
    dashTrimColor: 0xdc2626,
    addRollHoops: true,
    frameColor: 0x18181b
  });
  const { driverHead, driverEars } = buildDriverAchou(root);

  return { root, wheels, frontPivots, driverHead, driverEars, brakeLights };
}

/**
 * Factory returning a complete 3D vehicle + 3D pet driver rig for a racer ID.
 */
export function buildRacer3DModel(racerId) {
  if (racerId === 'momo') return buildMomoBmwM4();
  if (racerId === 'anan') return buildAnanSupraMK4();
  return buildAchouRoadster();
}
