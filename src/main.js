import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import './style.css';
import { RACERS, TOTAL_LAPS } from './config/racers.js';
import { TRACKS, getTrackConfig } from './config/tracks.js';
import { TrackBuilder } from './track/TrackBuilder.js';
import { RacerVisual } from './entities/RacerVisual.js';
import { ParticleSystem } from './fx/ParticleSystem.js';
import { TrackObjects } from './entities/TrackObjects.js';
import { createRacerState, RaceSimulator } from './game/RacerController.js';
import { SoundEngine } from './audio/SoundEngine.js';
import { Minimap } from './ui/Minimap.js';
import { GameUI } from './ui/HUD.js';
import { RacerPreview3D } from './ui/RacerPreview3D.js';
import { MultiplayerClient } from './net/MultiplayerClient.js';

// Runtime error telemetry for automated verification
window.__ANAN_ERRORS__ = [];
window.addEventListener('error', (e) => {
  window.__ANAN_ERRORS__.push(`error: ${e.message}`);
});
window.addEventListener('unhandledrejection', (e) => {
  window.__ANAN_ERRORS__.push(`rejection: ${String(e.reason)}`);
});
const origConsoleError = console.error.bind(console);
console.error = (...args) => {
  window.__ANAN_ERRORS__.push(`console.error: ${args.join(' ')}`);
  origConsoleError(...args);
};

const isMobileLike =
  window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobileLike ? 1.5 : 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
const pmremGen = new THREE.PMREMGenerator(renderer);
scene.environment = pmremGen.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.65;
pmremGen.dispose();

const camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.4, 2800);

const textureLoader = new THREE.TextureLoader();
const particles = new ParticleSystem(scene);
const audio = new SoundEngine();
const preview3D = new RacerPreview3D();

const ensureAudioUnlock = () => {
  if (audio.needsUnlock()) {
    audio.unlock();
  }
};
document.addEventListener('pointerdown', ensureAudioUnlock, { passive: true });
document.addEventListener('touchend', ensureAudioUnlock, { passive: true });
document.addEventListener('click', ensureAudioUnlock, { passive: true });
document.addEventListener('keydown', ensureAudioUnlock, { passive: true });

let currentTrackCfg = TRACKS[0];
let track = new TrackBuilder(currentTrackCfg).build(scene);
let trackObjects = new TrackObjects(scene, track, textureLoader);
const minimap = new Minimap(document.getElementById('minimap-canvas'), track);

let ui = null;
let phase = 'select'; // 'select' | 'countdown' | 'race' | 'podium'
let countdownTimer = 0;
let countdownStartMs = 0;
let lastCountInt = 4;
let raceTime = 0;
let racers = [];
let visuals = [];
let selectedId = 'anan';

let isMultiplayerRace = false;
let isRoomHost = true;
let cameraShake = 0;
let collisionCount = 0;
let netSyncAccum = 0;

const mp = new MultiplayerClient({
  onConnectionChange: (ok) => ui?.setMpConnected(ok),
  onWelcome: (msg) => ui?.renderPublicRooms(msg.rooms),
  onRoomList: (rooms) => ui?.renderPublicRooms(rooms),
  onRoomUpdate: (room) => {
    ui?.renderRoomState(room, mp.clientId);
    if (room?.trackId && phase === 'select') {
      loadTrack(room.trackId);
    }
  },
  onRoomLeft: (rooms) => {
    ui?.renderRoomState(null);
    ui?.renderPublicRooms(rooms);
  },
  onRoomError: (errMsg) => ui?.showMpError(errMsg),
  onRaceStart: (payload) => {
    startMultiplayerRace(payload);
  },
  onRemoteState: (msg) => {
    if (phase !== 'race' && phase !== 'countdown') return;
    for (const pkt of msg.items || []) {
      const target = racers.find((r) => r.slot === pkt.slot);
      if (!target || target.isPlayer) continue;
      target.netTargetS = pkt.s;
      target.netTargetLat = pkt.lat;
      target.netTargetLap = pkt.lap;
      target.netSpeed = pkt.spd;
      target.steerVisual = pkt.sv;
      target.drifting = pkt.dr;
      target.driftDir = pkt.dd;
      target.driftCharge = pkt.dc;
      target.boosting = pkt.bs;
      target.ultTimer = pkt.ut;
      target.shieldTimer = pkt.st;
      target.spinTimer = pkt.sp;
      if (pkt.fin && !target.finished) {
        target.finished = true;
        target.finishTime = pkt.ft;
      }
    }
  },
  onRemoteYarn: (msg) => {
    if (phase === 'race') {
      trackObjects.spawnYarnTrap(msg.s, msg.lateral, msg.ownerId);
    }
  },
  onRemoteBoxTaken: (msg) => {
    trackObjects.markBoxTaken(msg.boxIdx);
  },
  onRemoteBump: (msg) => {
    const localPlayer = racers.find((r) => r.isPlayer);
    if (!localPlayer || localPlayer.slot !== msg.targetSlot) return;
    localPlayer.latVel += msg.pushLat;
    localPlayer.speed = Math.max(15, localPlayer.speed + msg.pushS);
    cameraShake = Math.max(cameraShake, msg.heavy ? 0.65 : 0.35);
    audio.playCarBump(msg.heavy);
  },
  onRemoteFinish: (msg) => {
    const target = racers.find((r) => r.slot === msg.slot);
    if (target && !target.finished) {
      target.finished = true;
      target.finishTime = msg.finishTime;
    }
  },
  onMemberLeft: (msg) => {
    const dropped = racers.find((r) => r.clientId === msg.clientId);
    if (dropped) {
      dropped.isRemote = false;
      dropped.isAI = true;
      ui?.showToast(`${dropped.displayName} 已離線，由 AI 接手`, '#fbbf24');
    }
  }
});

const simulator = new RaceSimulator(
  track,
  trackObjects,
  particles,
  audio,
  (msg, color) => ui?.showToast(msg, color),
  (playerCar, otherCar, heavy, signS, signLat) => {
    collisionCount += 1;
    cameraShake = Math.max(cameraShake, heavy ? 0.72 : 0.38);
    if (isMultiplayerRace && otherCar.isRemote) {
      const pushS = heavy ? -14 : -4;
      const pushLat = -signLat * (heavy ? 15 : 10);
      mp.sendBump(otherCar.slot, pushS, pushLat, heavy);
    }
  }
);
simulator.onYarnSpawn = (s, lateral, ownerId) => {
  if (isMultiplayerRace) {
    mp.sendYarn(s, lateral, ownerId);
  }
};

function loadTrack(trackId) {
  if (track && currentTrackCfg.id === trackId) return;
  currentTrackCfg = getTrackConfig(trackId);
  trackObjects.dispose();
  track.dispose(scene);

  track = new TrackBuilder(currentTrackCfg).build(scene);
  trackObjects = new TrackObjects(scene, track, textureLoader);
  minimap.setTrack(track);
  simulator.setTrack(track, trackObjects);
}

// Input state (keyboard + multi-touch pointerId tracking)
const keys = new Set();
const touchState = { left: false, right: false, drift: false, boost: false, brake: false };
let pendingSkill = false;
let pendingItem = false;

window.addEventListener('keydown', (e) => {
  keys.add(e.code);
  if (e.code === 'KeyE') pendingSkill = true;
  if (e.code === 'KeyF') pendingItem = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
    e.preventDefault();
  }
});
window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
});

const steerPad = document.getElementById('steer-pad');
const btnLeft = document.getElementById('btn-touch-left');
const btnRight = document.getElementById('btn-touch-right');
const activeSteerPointers = new Map();

function syncSteerVisuals() {
  let hasLeft = false;
  let hasRight = false;
  for (const dir of activeSteerPointers.values()) {
    if (dir === 'left') hasLeft = true;
    if (dir === 'right') hasRight = true;
  }
  touchState.left = hasLeft;
  touchState.right = hasRight;
  btnLeft.classList.toggle('pressed', hasLeft);
  btnRight.classList.toggle('pressed', hasRight);
}

function classifySteerX(clientX) {
  const rect = steerPad.getBoundingClientRect();
  return clientX < rect.left + rect.width * 0.5 ? 'left' : 'right';
}

steerPad.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  audio.unlock();
  try {
    steerPad.setPointerCapture?.(e.pointerId);
  } catch {}
  activeSteerPointers.set(e.pointerId, classifySteerX(e.clientX));
  syncSteerVisuals();
});
steerPad.addEventListener('pointermove', (e) => {
  if (!activeSteerPointers.has(e.pointerId)) return;
  activeSteerPointers.set(e.pointerId, classifySteerX(e.clientX));
  syncSteerVisuals();
});
const releaseSteer = (e) => {
  if (activeSteerPointers.delete(e.pointerId)) {
    syncSteerVisuals();
  }
};
steerPad.addEventListener('pointerup', releaseSteer);
steerPad.addEventListener('pointercancel', releaseSteer);

const actionPointers = new Map();

function recomputeActionStates() {
  touchState.drift = false;
  touchState.boost = false;
  touchState.brake = false;
  document.querySelectorAll('[data-touch]').forEach((el) => el.classList.remove('pressed'));
  for (const entry of actionPointers.values()) {
    if (entry.action in touchState) {
      touchState[entry.action] = true;
    }
    entry.el.classList.add('pressed');
  }
}

document.querySelectorAll('[data-touch]').forEach((btn) => {
  const act = btn.dataset.touch;
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    audio.unlock();
    try {
      btn.setPointerCapture?.(e.pointerId);
    } catch {}
    actionPointers.set(e.pointerId, { action: act, el: btn });
    if (act === 'skill') pendingSkill = true;
    if (act === 'item') pendingItem = true;
    recomputeActionStates();
  });
  const endAction = (e) => {
    if (actionPointers.delete(e.pointerId)) {
      recomputeActionStates();
    }
  };
  btn.addEventListener('pointerup', endAction);
  btn.addEventListener('pointercancel', endAction);
});

window.addEventListener('blur', () => {
  keys.clear();
  activeSteerPointers.clear();
  actionPointers.clear();
  syncSteerVisuals();
  recomputeActionStates();
});

function clearRacers() {
  for (const v of visuals) {
    scene.remove(v.root);
  }
  visuals = [];
  racers = [];
  trackObjects.resetTraps();
}

const camPos = new THREE.Vector3();
const camLook = new THREE.Vector3();
let smoothFov = 64;

function beginCountdown(playerId) {
  selectedId = playerId;
  camPos.set(0, 0, 0);
  camLook.set(0, 0, 0);
  cameraShake = 0;
  collisionCount = 0;
  netSyncAccum = 0;

  audio.unlock();
  audio.startBgm(currentTrackCfg.id);

  raceTime = 0;
  countdownTimer = 3.2;
  countdownStartMs = performance.now();
  lastCountInt = 4;
  phase = 'countdown';
  ui.showScreen('race');
  ui.setCountdown('3', true);
}

function startSoloRace(playerId, trackId = currentTrackCfg.id) {
  isMultiplayerRace = false;
  isRoomHost = true;
  loadTrack(trackId);
  clearRacers();

  const ordered = [
    RACERS.find((r) => r.id === playerId),
    ...RACERS.filter((r) => r.id !== playerId)
  ];

  const L = track.totalLength;
  const gridSlots = [
    { s: L - 22, lateral: 0, isPlayer: true },
    { s: L - 15, lateral: -4.4, isPlayer: false },
    { s: L - 10, lateral: 4.4, isPlayer: false }
  ];

  ordered.forEach((cfg, i) => {
    const slot = gridSlots[i];
    const st = createRacerState(cfg, slot.isPlayer, slot.s, slot.lateral, {
      slot: i,
      displayName: cfg.name,
      isAI: !slot.isPlayer
    });
    st.totalProgress = -22 + i * 6;
    const vis = new RacerVisual(cfg, slot.isPlayer, scene, textureLoader, cfg.name);
    racers.push(st);
    visuals.push(vis);
  });

  beginCountdown(playerId);
}

function startMultiplayerRace(payload) {
  isMultiplayerRace = true;
  isRoomHost = payload.hostId === mp.clientId;
  loadTrack(payload.trackId);
  ui.selectTrackProgrammatic(payload.trackId);
  clearRacers();

  const L = track.totalLength;
  const gridOffsets = [
    { s: L - 22, lateral: 0 },
    { s: L - 15, lateral: -4.4 },
    { s: L - 10, lateral: 4.4 }
  ];

  let localRacerId = selectedId;
  payload.slots.forEach((slotInfo, i) => {
    const cfg = RACERS.find((r) => r.id === slotInfo.racerId) || RACERS[0];
    const isMe = !slotInfo.isAI && slotInfo.clientId === mp.clientId;
    if (isMe) localRacerId = cfg.id;

    const pos = gridOffsets[i];
    const st = createRacerState(cfg, isMe, pos.s, pos.lateral, {
      slot: slotInfo.slot,
      displayName: slotInfo.isAI ? `${cfg.name} (AI)` : slotInfo.name,
      isRemote: !slotInfo.isAI && !isMe,
      isAI: slotInfo.isAI
    });
    st.clientId = slotInfo.clientId;
    st.totalProgress = -22 + i * 6;

    const vis = new RacerVisual(
      cfg,
      isMe,
      scene,
      textureLoader,
      slotInfo.isAI ? `${cfg.name} (AI)` : `${slotInfo.name}`
    );
    racers.push(st);
    visuals.push(vis);
  });

  beginCountdown(localRacerId);
}

function backToSelect() {
  phase = 'select';
  isMultiplayerRace = false;
  clearRacers();
  if (mp.room && mp.isHost()) {
    mp.returnLobby();
  }
  audio.setBgmTheme('menu', { fast: false });
  audio.updateVehicle(0, 111, false, false, false);
  ui.showScreen('select');
  if (ui.mode === 'multi') {
    ui.renderRoomState(mp.room, mp.clientId);
  }
}

ui = new GameUI({
  onEnterSolo: () => {
    if (mp.room) mp.leaveRoom();
  },
  onEnterMulti: (name, racerId) => {
    mp.connect(name, racerId);
    if (mp.room) {
      ui.renderRoomState(mp.room, mp.clientId);
    } else {
      ui.renderPublicRooms(mp.publicRooms);
    }
  },
  onCreateRoom: (name, racerId, trackId) => mp.createRoom(name, racerId, trackId),
  onJoinRoom: (code, name, racerId) => mp.joinRoom(code, name, racerId),
  onLeaveRoom: () => mp.leaveRoom(),
  onUpdateMember: (name, racerId, trackId) => mp.updateMember(name, racerId, trackId),
  onSelectRacer: (racerId) => {
    audio.playUiClick();
    if (ui.mode === 'multi') {
      mp.updateMember(ui.getPlayerName(), racerId, ui.selectedTrackId);
    }
  },
  onSelectTrack: (trackId) => {
    audio.playUiClick();
    loadTrack(trackId);
    if (ui.mode === 'multi' && mp.isHost()) {
      mp.updateMember(ui.getPlayerName(), ui.selectedRacerId, trackId);
    }
  },
  onStartRace: (racerId, trackId) => {
    if (ui.mode === 'multi' && mp.room) {
      if (mp.isHost()) {
        mp.startRace();
      }
    } else {
      startSoloRace(racerId, trackId);
    }
  },
  onToggleMute: () => audio.toggleMute(),
  onRenderPodium: (el) => preview3D.renderPodiumCanvases(el),
  onRestart: () => {
    if (isMultiplayerRace && mp.room) {
      if (mp.isHost()) mp.startRace();
    } else {
      startSoloRace(selectedId, currentTrackCfg.id);
    }
  },
  onBackToSelect: () => backToSelect()
});

audio.onThemeChange = (theme, fast) => {
  ui.setBgmLabel(theme.title, fast);
};
audio.setBgmTheme('menu', { fast: false });

// Support ?room=XXXX direct invite URL
const inviteRoom = new URLSearchParams(window.location.search).get('room');
if (inviteRoom) {
  ui.setMode('multi');
  ui.mpCodeInput.value = inviteRoom.toUpperCase();
  window.setTimeout(() => {
    mp.joinRoom(inviteRoom, ui.getPlayerName(), ui.selectedRacerId);
  }, 350);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

function updateCamera(dt, elapsed) {
  const aspect = camera.aspect || 1;
  const portraitBoost = aspect < 1 ? Math.min(20, (1 - aspect) * 34) : 0;

  const player = racers.find((r) => r.isPlayer);
  if (phase === 'select' || !player) {
    const cruiseS = (elapsed * 32) % track.totalLength;
    const sample = track.sampleAtS(cruiseS);
    const ahead = track.sampleAtS(cruiseS + 55);
    camera.position.copy(sample.pos).addScaledVector(sample.right, 6).add(new THREE.Vector3(0, 11, 0));
    camera.lookAt(ahead.pos.x, ahead.pos.y + 3, ahead.pos.z);
    const targetSelectFov = 64 + portraitBoost;
    if (Math.abs(camera.fov - targetSelectFov) > 0.1) {
      camera.fov = targetSelectFov;
      camera.updateProjectionMatrix();
    }
    return;
  }

  const sample = track.sampleAtS(player.s);
  const backDist = aspect < 1 ? -11.4 : -9.8;
  const heightAdd = aspect < 1 ? 4.9 : 4.35;

  const targetPos = sample.pos
    .clone()
    .addScaledVector(sample.right, player.lateral * 0.85)
    .addScaledVector(sample.flatTan, backDist);
  targetPos.y += heightAdd;

  const targetLook = sample.pos
    .clone()
    .addScaledVector(sample.right, player.lateral * 0.9)
    .addScaledVector(sample.flatTan, 16);
  targetLook.y += 1.65;

  if (camPos.lengthSq() === 0) {
    camPos.copy(targetPos);
    camLook.copy(targetLook);
  } else {
    const k = Math.min(1, dt * 10);
    camPos.lerp(targetPos, k);
    camLook.lerp(targetLook, k);
  }

  if (cameraShake > 0) {
    cameraShake = Math.max(0, cameraShake - dt * 2.6);
    camera.position.set(
      camPos.x + (Math.random() - 0.5) * cameraShake * 0.9,
      camPos.y + (Math.random() - 0.5) * cameraShake * 0.6,
      camPos.z + (Math.random() - 0.5) * cameraShake * 0.9
    );
  } else {
    camera.position.copy(camPos);
  }
  camera.lookAt(camLook);

  const fast = player.boosting || player.ultTimer > 0 || player.padBoostTimer > 0 || player.miniTurboTimer > 0;
  const targetFov = (fast ? 74 : 64 + Math.min(5, (player.speed / 115) * 5)) + portraitBoost;
  smoothFov += (targetFov - smoothFov) * Math.min(1, dt * 7);
  if (Math.abs(camera.fov - smoothFov) > 0.05) {
    camera.fov = smoothFov;
    camera.updateProjectionMatrix();
  }
}

function buildInputState() {
  const isTouchEnabled = ui.touchActive;
  const brake = keys.has('KeyS') || keys.has('ArrowDown') || touchState.brake;
  const throttle = keys.has('KeyW') || keys.has('ArrowUp') || (isTouchEnabled && !brake);
  const left = keys.has('KeyA') || keys.has('ArrowLeft') || touchState.left;
  const right = keys.has('KeyD') || keys.has('ArrowRight') || touchState.right;
  const steer = (right ? 1 : 0) - (left ? 1 : 0);
  const drift = keys.has('Space') || touchState.drift;
  const boost = keys.has('ShiftLeft') || keys.has('ShiftRight') || touchState.boost;

  const consumeSkill = pendingSkill;
  const consumeItem = pendingItem;
  pendingSkill = false;
  pendingItem = false;

  return { throttle, brake, steer, drift, boost, consumeSkill, consumeItem };
}

function serializeSyncPackets() {
  const packets = [];
  for (const r of racers) {
    if (r.isPlayer || (isRoomHost && r.isAI)) {
      packets.push({
        slot: r.slot,
        s: Number(r.s.toFixed(2)),
        lat: Number(r.lateral.toFixed(2)),
        lap: r.lap,
        spd: Number(r.speed.toFixed(1)),
        sv: Number(r.steerVisual.toFixed(2)),
        dr: r.drifting,
        dd: r.driftDir,
        dc: Number(r.driftCharge.toFixed(2)),
        bs: r.boosting,
        ut: Number(r.ultTimer.toFixed(2)),
        st: Number(r.shieldTimer.toFixed(2)),
        sp: Number(r.spinTimer.toFixed(2)),
        fin: r.finished,
        ft: Number(r.finishTime.toFixed(2))
      });
    }
  }
  return packets;
}

function finalizePodium() {
  const L = track.totalLength;
  const player = racers.find((r) => r.isPlayer) || racers[0];
  if (isMultiplayerRace) {
    mp.sendFinish(player.slot, player.finishTime);
  }
  const finalList = racers.map((r) => {
    if (r.finished) return r;
    const remaining = Math.max(10, TOTAL_LAPS * L - r.totalProgress);
    const estAvgSpeed = Math.max(68, r.cfg.physics.maxSpeed * 0.88);
    return {
      ...r,
      finishTime: raceTime + remaining / estAvgSpeed
    };
  });
  finalList.sort((a, b) => a.rank - b.rank);
  finalList.forEach((r, idx) => {
    r.rank = idx + 1;
  });
  audio.updateVehicle(0, 111, false, false, false);
  audio.stopBgm();
  audio.playFinish(player.rank === 1);
  window.setTimeout(() => {
    if (phase === 'podium') {
      audio.setBgmTheme('podium', { fast: false });
    }
  }, 900);
  ui.showPodium(finalList);
}

let prevTime = performance.now();
let fpsCounter = 60;

window.__ANAN_STATE__ = () => {
  const p = racers.find((r) => r.isPlayer);
  return {
    phase,
    fps: Math.round(fpsCounter),
    touchActive: ui?.touchActive ?? false,
    audio: audio.getStatus(),
    collisionCount,
    multiplayer: {
      connected: mp.connected,
      clientId: mp.clientId,
      inRoom: Boolean(mp.room),
      roomCode: mp.room?.code || null,
      isHost: mp.isHost(),
      membersCount: mp.room?.members?.length || 0,
      isMultiplayerRace
    },
    raceTime: Number(raceTime.toFixed(2)),
    track: {
      id: currentTrackCfg.id,
      name: currentTrackCfg.name,
      category: currentTrackCfg.category,
      length: Math.round(track.totalLength)
    },
    player: p
      ? {
          id: p.id,
          slot: p.slot,
          speed: Number(p.speed.toFixed(1)),
          s: Number(p.s.toFixed(1)),
          lateral: Number(p.lateral.toFixed(2)),
          lap: p.lap,
          rank: p.rank,
          drifting: p.drifting,
          driftCharge: Number(p.driftCharge.toFixed(2)),
          nitro: Number(p.nitro.toFixed(1)),
          skillCharge: Number(p.skillCharge.toFixed(1)),
          item: p.item
        }
      : null,
    racers: racers.map((r) => ({
      slot: r.slot,
      name: r.displayName,
      isPlayer: r.isPlayer,
      isRemote: r.isRemote,
      s: Number(r.s.toFixed(1)),
      lateral: Number(r.lateral.toFixed(2)),
      speed: Number(r.speed.toFixed(1))
    })),
    errors: window.__ANAN_ERRORS__
  };
};

function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.05, (now - prevTime) / 1000);
  prevTime = now;
  const elapsed = now / 1000;
  if (dt > 0) {
    fpsCounter = fpsCounter * 0.9 + (1 / dt) * 0.1;
  }

  track.update(dt);

  const player = racers.find((r) => r.isPlayer);

  if (phase === 'select') {
    preview3D.renderSelectCards(elapsed, ui.selectedRacerId);
  } else if (phase === 'countdown' && player) {
    countdownTimer = Math.max(0, 3.2 - (now - countdownStartMs) / 1000);
    const countInt = Math.ceil(countdownTimer);
    if (countInt !== lastCountInt && countInt >= 1 && countInt <= 3) {
      lastCountInt = countInt;
      ui.setCountdown(String(countInt), true);
      audio.playCountdown(false);
    }
    if (countdownTimer <= 0.45) {
      phase = 'race';
      ui.setCountdown('GO!', true);
      audio.playCountdown(true);
      window.setTimeout(() => {
        if (phase === 'race') ui.setCountdown('', false);
      }, 650);
    }
    racers.forEach((r, idx) => visuals[idx].update(r, track, camera, elapsed));
    ui.updateHUD(player, 0, dt);
    minimap.render(racers, trackObjects.traps);
  } else if (phase === 'race' && player) {
    raceTime += dt;
    const input = buildInputState();
    simulator.updateRacers(dt, raceTime, racers, visuals, input, {
      simulateAI: !isMultiplayerRace || isRoomHost
    });
    trackObjects.update(
      dt,
      elapsed,
      racers,
      particles,
      audio,
      (msg, color) => ui.showToast(msg, color),
      (boxIdx) => {
        if (isMultiplayerRace) mp.sendBoxTaken(boxIdx);
      }
    );
    particles.update(dt);
    racers.forEach((r, idx) => visuals[idx].update(r, track, camera, elapsed));

    if (isMultiplayerRace) {
      netSyncAccum += dt;
      if (netSyncAccum >= 0.05) {
        netSyncAccum = 0;
        mp.sendState(serializeSyncPackets());
      }
    }

    audio.updateVehicle(
      player.speed,
      player.cfg.physics.maxSpeed,
      player.drifting,
      player.boosting || player.ultTimer > 0,
      true
    );
    ui.updateHUD(player, raceTime, dt);
    minimap.render(racers, trackObjects.traps);

    if (player.finished) {
      phase = 'podium';
      finalizePodium();
    }
  } else if (phase === 'podium') {
    particles.update(dt);
    racers.forEach((r, idx) => {
      r.s = track.wrapS(r.s + 30 * dt);
      visuals[idx].update(r, track, camera, elapsed);
    });
  }

  updateCamera(dt, elapsed);
  renderer.render(scene, camera);
}

requestAnimationFrame(tick);
