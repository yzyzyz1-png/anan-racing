import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildRacer3DModel } from '../entities/RacerModel3D.js';

/**
 * Shared offscreen WebGL studio renderer for live 3D car & driver previews
 * on both the Character Select cards and the Podium results screen.
 */
export class RacerPreview3D {
  constructor() {
    this.width = 440;
    this.height = 240;

    this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(this.width, this.height, false);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.85;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xfef3c7, 0x1e293b, 1.15);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffffff, 2.0);
    key.position.set(4.5, 6.5, -5.0);
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0x7dd3fc, 0.95);
    rim.position.set(-4.5, 3.0, 4.5);
    this.scene.add(rim);

    // Subtle studio floor shadow disc
    const discGeo = new THREE.CircleGeometry(2.45, 32);
    discGeo.rotateX(-Math.PI / 2);
    const discMat = new THREE.MeshBasicMaterial({
      color: 0x050814,
      transparent: true,
      opacity: 0.48
    });
    this.shadowDisc = new THREE.Mesh(discGeo, discMat);
    this.shadowDisc.position.y = 0.01;
    this.scene.add(this.shadowDisc);

    this.camera = new THREE.PerspectiveCamera(34, this.width / this.height, 0.2, 40);
    this.camera.position.set(2.85, 1.75, -3.75);
    this.camera.lookAt(0, 0.72, -0.05);

    this.models = {};
    for (const id of ['achou', 'momo', 'anan']) {
      const m = buildRacer3DModel(id);
      m.root.visible = false;
      this.scene.add(m.root);
      this.models[id] = m;
    }

    this._lastTime = null;
  }

  _renderModelToCanvas(id, targetCanvas, yaw, steer = 0, spinDt = 0, elapsed = 0) {
    const model = this.models[id];
    if (!model || !targetCanvas) return;

    for (const key of Object.keys(this.models)) {
      this.models[key].root.visible = key === id;
    }

    model.root.rotation.y = yaw;
    for (const fp of model.frontPivots) {
      fp.rotation.y = steer;
    }
    if (spinDt > 0) {
      for (const w of model.wheels) {
        w.rotation.x -= spinDt * 1.4;
      }
    }
    if (model.driverHead) {
      model.driverHead.rotation.y = Math.sin(elapsed * 1.4) * 0.14;
    }
    if (model.driverEars) {
      for (let i = 0; i < model.driverEars.length; i++) {
        model.driverEars[i].rotation.x = Math.sin(elapsed * 3.2 + i) * 0.08;
      }
    }

    this.renderer.render(this.scene, this.camera);

    const ctx = targetCanvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
      ctx.drawImage(this.renderer.domElement, 0, 0, targetCanvas.width, targetCanvas.height);
    }
  }

  renderSelectCards(elapsed, selectedId) {
    const dt = this._lastTime === null ? 0.016 : Math.min(0.05, Math.max(0, elapsed - this._lastTime));
    this._lastTime = elapsed;

    const canvases = document.querySelectorAll('#racer-cards canvas.racer-3d-canvas');
    canvases.forEach((canvas, idx) => {
      const id = canvas.dataset.previewId;
      const isSelected = id === selectedId;
      // Selected car showcases a lively front-45° turntable sweep; others subtly breathe
      const yaw = isSelected
        ? 0.18 + Math.sin(elapsed * 0.95) * 0.42
        : 0.08 + Math.sin(elapsed * 0.55 + idx * 1.4) * 0.16;
      const steer = isSelected ? Math.sin(elapsed * 1.1) * 0.25 : 0.2;
      this._renderModelToCanvas(id, canvas, yaw, steer, isSelected ? dt : 0, elapsed);
    });
  }

  renderPodiumCanvases(container) {
    if (!container) return;
    const canvases = container.querySelectorAll('canvas.podium-3d-canvas');
    canvases.forEach((canvas, idx) => {
      const id = canvas.dataset.previewId;
      const yaw = idx === 1 ? 0.18 : idx === 0 ? 0.34 : -0.05;
      this._renderModelToCanvas(id, canvas, yaw, 0.22, 0, 0.5);
    });
  }
}
