/**
 * 2D corner minimap rendering the closed-loop spline, start line, traps, and 3 racers.
 */
export class Minimap {
  constructor(canvas, track) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.setTrack(track);
  }

  setTrack(track) {
    this.track = track;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const s of track.samples) {
      if (s.pos.x < minX) minX = s.pos.x;
      if (s.pos.x > maxX) maxX = s.pos.x;
      if (s.pos.z < minZ) minZ = s.pos.z;
      if (s.pos.z > maxZ) maxZ = s.pos.z;
    }
    const pad = 16;
    const w = this.canvas.width - pad * 2;
    const h = this.canvas.height - pad * 2;
    const spanX = Math.max(1, maxX - minX);
    const spanZ = Math.max(1, maxZ - minZ);
    this.scale = Math.min(w / spanX, h / spanZ);
    this.offsetX = pad + (w - spanX * this.scale) * 0.5 - minX * this.scale;
    this.offsetY = pad + (h - spanZ * this.scale) * 0.5 - minZ * this.scale;
  }

  _project(vec3) {
    return [
      vec3.x * this.scale + this.offsetX,
      vec3.z * this.scale + this.offsetY
    ];
  }

  render(racers, traps) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    this.track.samples.forEach((s, idx) => {
      const [px, py] = this._project(s.pos);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.lineWidth = 11;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.restore();

    const startSample = this.track.sampleAtS(0);
    const pA = startSample.pos.clone().addScaledVector(startSample.right, -12);
    const pB = startSample.pos.clone().addScaledVector(startSample.right, 12);
    const [ax, ay] = this._project(pA);
    const [bx, by] = this._project(pB);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();

    for (const t of traps) {
      const wp = this.track.getWorldPos(t.s, t.lateral, 0);
      const [tx, ty] = this._project(wp);
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.arc(tx, ty, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    const ordered = [...racers].sort((a, b) => (a.isPlayer ? 1 : -1));
    for (const r of ordered) {
      const wp = this.track.getWorldPos(r.s, r.lateral, 0);
      const [rx, ry] = this._project(wp);

      ctx.beginPath();
      ctx.arc(rx, ry, r.isPlayer ? 6.5 : 4.8, 0, Math.PI * 2);
      ctx.fillStyle = r.cfg.color;
      ctx.fill();
      ctx.lineWidth = r.isPlayer ? 2.5 : 1.5;
      ctx.strokeStyle = r.isPlayer ? '#ffffff' : '#0f172a';
      ctx.stroke();
    }
  }
}
