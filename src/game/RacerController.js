import * as THREE from 'three';
import { PLAYABLE_HALF_WIDTH, TOTAL_LAPS } from '../config/racers.js';

const CAR_LEN = 4.6;
const CAR_WIDTH = 3.1;

export function createRacerState(cfg, isPlayer, startS, startLateral, options = {}) {
  return {
    id: cfg.id,
    slot: options.slot ?? 0,
    displayName: options.displayName || cfg.name,
    isRemote: Boolean(options.isRemote),
    isAI: Boolean(options.isAI),
    cfg,
    isPlayer,
    s: startS,
    lateral: startLateral,
    latVel: 0,
    speed: 0,
    lap: -1,
    finished: false,
    finishTime: 0,
    totalProgress: startS - 1e6,
    rank: 1,

    nitro: 45,
    boosting: false,
    padBoostTimer: 0,
    padCooldown: 0,
    miniTurboTimer: 0,

    skillCharge: 35,
    ultTimer: 0,

    item: null,
    shieldTimer: 0,

    drifting: false,
    driftDir: 0,
    driftCharge: 0,
    steerVisual: 0,

    spinTimer: 0,
    spinAngle: 0,
    bumpCooldown: 0,

    // Remote interpolation targets
    netTargetS: startS,
    netTargetLat: startLateral,
    netTargetLap: -1,
    netSpeed: 0,

    aiTargetLane: startLateral,
    aiLaneTimer: 1.5,
    aiItemTimer: 2.0
  };
}

/**
 * Updates player, AI, and remote racer states, physical car-to-car collisions,
 * drift boost, skills, rubber-banding, and lap/rank logic.
 */
export class RaceSimulator {
  constructor(track, objects, particles, audio, onEvent, onBump = null) {
    this.track = track;
    this.objects = objects;
    this.particles = particles;
    this.audio = audio;
    this.onEvent = onEvent;
    this.onBump = onBump;
    this._exhaustPts = [];
    this._wheelPts = [];
  }

  setTrack(track, objects) {
    this.track = track;
    this.objects = objects;
  }

  updateRacers(dt, raceTime, racers, visuals, input, options = {}) {
    const L = this.track.totalLength;
    const isHostOrSolo = options.simulateAI !== false;
    const player = racers.find((r) => r.isPlayer);

    for (let i = 0; i < racers.length; i++) {
      const r = racers[i];
      const vis = visuals[i];
      if (r.bumpCooldown > 0) r.bumpCooldown = Math.max(0, r.bumpCooldown - dt);

      if (r.finished) {
        if (!r.isRemote) {
          r.speed = Math.max(32, r.speed * (1 - dt * 0.8));
          r.drifting = false;
          r.boosting = false;
          this._advanceS(r, dt);
        }
        r.totalProgress = TOTAL_LAPS * L + 10000 - r.finishTime;
        continue;
      }

      if (r.isPlayer) {
        this._stepPlayer(r, dt, input);
        this._advanceS(r, dt);
      } else if (r.isRemote || (!isHostOrSolo && r.isAI)) {
        this._stepRemote(r, dt);
      } else {
        this._stepAI(r, dt, player);
        this._advanceS(r, dt);
      }

      r.totalProgress = r.lap * L + r.s;
      this._emitParticles(r, vis);
    }

    this._resolveCollisions(racers, L);

    const sorted = [...racers].sort((a, b) => b.totalProgress - a.totalProgress);
    sorted.forEach((r, idx) => {
      r.rank = idx + 1;
    });

    for (const r of racers) {
      if (!r.finished && r.lap >= TOTAL_LAPS) {
        r.finished = true;
        r.finishTime = raceTime;
      }
    }
  }

  _stepRemote(r, dt) {
    const L = this.track.totalLength;
    // Smoothly interpolate longitudinal s across lap wrap-around
    let ds = r.netTargetS - r.s;
    if (ds > L * 0.5) ds -= L;
    if (ds < -L * 0.5) ds += L;

    if (Math.abs(ds) > 45) {
      r.s = r.netTargetS;
    } else {
      r.s = this.track.wrapS(r.s + ds * Math.min(1, dt * 12) + r.netSpeed * dt * 0.35);
    }
    r.lateral += (r.netTargetLat - r.lateral) * Math.min(1, dt * 14);
    r.lap = r.netTargetLap;
    r.speed = r.netSpeed;
    if (r.spinTimer > 0) {
      r.spinAngle += dt * 16;
    } else {
      r.spinAngle *= 0.8;
    }
  }

  _resolveCollisions(racers, L) {
    for (let i = 0; i < racers.length; i++) {
      for (let j = i + 1; j < racers.length; j++) {
        const a = racers[i];
        const b = racers[j];
        if (a.finished || b.finished) continue;

        let ds = a.s - b.s;
        if (ds > L * 0.5) ds -= L;
        if (ds < -L * 0.5) ds += L;
        const dlat = a.lateral - b.lateral;

        const overlapS = CAR_LEN - Math.abs(ds);
        const overlapLat = CAR_WIDTH - Math.abs(dlat);
        if (overlapS <= 0 || overlapLat <= 0) continue;

        const involvedPlayer = a.isPlayer || b.isPlayer;
        const achouSmashA = a.ultTimer > 0 && a.cfg.id === 'achou';
        const achouSmashB = b.ultTimer > 0 && b.cfg.id === 'achou';
        const ananArmorA = a.ultTimer > 0 && a.cfg.id === 'anan';
        const ananArmorB = b.ultTimer > 0 && b.cfg.id === 'anan';

        const signS = ds >= 0 ? 1 : -1;
        const signLat = dlat >= 0 ? 1 : -1;

        if (overlapS < overlapLat) {
          // Front/rear bumper collision: prevent cars passing through each other
          const front = ds >= 0 ? a : b;
          const rear = ds >= 0 ? b : a;
          const sep = overlapS * 0.55;
          if (!front.isRemote) front.s = this.track.wrapS(front.s + sep);
          if (!rear.isRemote) rear.s = this.track.wrapS(rear.s - sep);

          const relV = rear.speed - front.speed;
          if (relV > 0) {
            if (rear.ultTimer > 0 && rear.cfg.id === 'achou' && front.shieldTimer <= 0 && front.ultTimer <= 0) {
              // Achou sonic dash blasts front car aside
              if (!front.isRemote) {
                front.speed *= 0.68;
                front.latVel += (dlat >= 0 ? 15 : -15);
              }
            } else {
              if (!front.isRemote && !(front.ultTimer > 0 && front.cfg.id === 'anan')) {
                front.speed = Math.min(front.cfg.physics.maxSpeed * 1.22, front.speed + relV * 0.45 + 6);
              }
              if (!rear.isRemote && !(rear.ultTimer > 0 && rear.cfg.id === 'anan')) {
                rear.speed = Math.max(12, front.speed * 0.86 - 4);
              }
            }
          }
        } else {
          // Side-to-side body slam / push
          const sep = overlapLat * 0.56 * signLat;
          if (!a.isRemote) {
            a.lateral = THREE.MathUtils.clamp(a.lateral + sep, -PLAYABLE_HALF_WIDTH, PLAYABLE_HALF_WIDTH);
          }
          if (!b.isRemote) {
            b.lateral = THREE.MathUtils.clamp(b.lateral - sep, -PLAYABLE_HALF_WIDTH, PLAYABLE_HALF_WIDTH);
          }

          const bounce = 11.5;
          if (achouSmashA && b.shieldTimer <= 0 && !ananArmorB) {
            if (!b.isRemote) {
              b.speed *= 0.72;
              b.latVel -= signLat * 16;
            }
          } else if (achouSmashB && a.shieldTimer <= 0 && !ananArmorA) {
            if (!a.isRemote) {
              a.speed *= 0.72;
              a.latVel += signLat * 16;
            }
          } else {
            if (!a.isRemote && !ananArmorA) {
              a.latVel += signLat * bounce;
              a.speed *= 0.95;
            }
            if (!b.isRemote && !ananArmorB) {
              b.latVel -= signLat * bounce;
              b.speed *= 0.95;
            }
          }
        }

        // FX + Audio + network bump notice (throttled via bumpCooldown)
        if (a.bumpCooldown <= 0 && b.bumpCooldown <= 0) {
          a.bumpCooldown = 0.25;
          b.bumpCooldown = 0.25;
          const midS = this.track.wrapS(b.s + ds * 0.5);
          const midLat = (a.lateral + b.lateral) * 0.5;
          const hitPos = this.track.getWorldPos(midS, midLat, 0.9);
          this.particles.emitBurst(hitPos, 0xfef08a, 14);

          const heavy = Math.abs(a.speed - b.speed) > 25 || achouSmashA || achouSmashB;
          if (involvedPlayer) {
            this.audio.playCarBump(heavy);
            const playerCar = a.isPlayer ? a : b;
            const otherCar = a.isPlayer ? b : a;
            this.onBump?.(playerCar, otherCar, heavy, signS, signLat);
          }
        }
      }
    }
  }

  _advanceS(r, dt) {
    const L = this.track.totalLength;
    const prevS = r.s;
    let nextS = prevS + r.speed * dt;
    while (nextS >= L) {
      nextS -= L;
      r.lap += 1;
      if (r.isPlayer && r.lap > 0 && r.lap < TOTAL_LAPS) {
        const isFinal = r.lap === TOTAL_LAPS - 1;
        this.audio.playLap(isFinal);
        if (isFinal) {
          this.audio.setBgmTheme(this.track.cfg.id, { fast: true });
          this.onEvent('FINAL LAP！最後一圈衝刺！', '#fde047');
        } else {
          this.onEvent(`第 ${r.lap + 1} / ${TOTAL_LAPS} 圈`, '#38bdf8');
        }
      }
    }
    while (nextS < 0) {
      nextS += L;
      r.lap -= 1;
    }
    r.s = nextS;
  }

  _stepPlayer(r, dt, input) {
    const p = r.cfg.physics;
    const sample = this.track.sampleAtS(r.s);

    if (r.padBoostTimer > 0) r.padBoostTimer = Math.max(0, r.padBoostTimer - dt);
    if (r.miniTurboTimer > 0) r.miniTurboTimer = Math.max(0, r.miniTurboTimer - dt);
    if (r.shieldTimer > 0) r.shieldTimer = Math.max(0, r.shieldTimer - dt);
    if (r.ultTimer > 0) r.ultTimer = Math.max(0, r.ultTimer - dt);

    if (r.spinTimer > 0) {
      r.spinTimer = Math.max(0, r.spinTimer - dt);
      r.spinAngle += dt * 16;
      r.speed *= Math.pow(0.88, dt * 60);
      r.steerVisual *= 0.85;
      return;
    } else {
      r.spinAngle *= 0.8;
    }

    if (r.ultTimer <= 0) {
      r.skillCharge = Math.min(100, r.skillCharge + dt * 5.2);
    }

    if (input.consumeSkill && r.skillCharge >= 100 && r.ultTimer <= 0) {
      r.skillCharge = 0;
      r.ultTimer = r.cfg.skill.duration;
      this.audio.playUltimate(r.cfg.id);
      this.onEvent(`${r.cfg.name} 發動「${r.cfg.skill.name}」！`, r.cfg.accent);
    }

    if (input.consumeItem && r.item) {
      this._activateItem(r);
    }

    const wasBoosting = r.boosting;
    const wantsBoost = input.boost && r.nitro > 1.5;
    r.boosting = wantsBoost;
    if (wantsBoost && !wasBoosting) {
      this.audio.playNitroStart();
    }
    if (wantsBoost) {
      r.nitro = Math.max(0, r.nitro - dt * 28);
    } else {
      r.nitro = Math.min(100, r.nitro + dt * 3.8);
    }

    let speedMult = 1.0;
    let accelMult = 1.0;
    if (r.boosting) {
      speedMult = Math.max(speedMult, 1.26);
      accelMult *= 1.45;
    }
    if (r.padBoostTimer > 0) {
      speedMult = Math.max(speedMult, 1.28);
      accelMult *= 1.4;
    }
    if (r.miniTurboTimer > 0) {
      speedMult = Math.max(speedMult, 1.20 * p.driftBoostBonus / 1.12);
      accelMult *= 1.55;
    }
    if (r.ultTimer > 0) {
      speedMult = Math.max(speedMult, r.cfg.skill.speedMult);
      accelMult *= 1.65;
    }

    const effectiveMax = p.maxSpeed * speedMult;
    const throttle = input.throttle;
    const brake = input.brake;
    const steer = input.steer;

    if (throttle) {
      r.speed += p.accelRate * accelMult * dt;
    } else if (brake) {
      r.speed -= p.accelRate * 1.45 * dt;
    } else {
      r.speed *= Math.pow(0.985, dt * 60);
    }

    // Drift threshold scaled for 0.7x speed
    const canDrift = input.drift && r.speed > 36;
    if (canDrift && !r.drifting && Math.abs(steer) > 0.1) {
      r.drifting = true;
      r.driftDir = steer > 0 ? 1 : -1;
      r.driftCharge = 0;
    } else if (!canDrift && r.drifting) {
      if (r.driftCharge >= 0.9) {
        r.miniTurboTimer = 1.35;
        r.speed = Math.max(r.speed, p.maxSpeed * 1.18);
        this.audio.playBoostPad();
        this.onEvent('超級甩尾噴射！', '#fb923c');
      } else if (r.driftCharge >= 0.4) {
        r.miniTurboTimer = 0.85;
        r.speed = Math.max(r.speed, p.maxSpeed * 1.10);
        this.audio.playBoostPad();
      }
      r.drifting = false;
      r.driftDir = 0;
      r.driftCharge = 0;
    }

    if (r.drifting) {
      const turnRate = r.driftDir * (1.05 + 0.55 * (steer * r.driftDir)) * p.turnSpeed * 1.25;
      r.latVel += (turnRate * 9.0 - r.latVel) * Math.min(1, dt * 8.5);
      r.driftCharge = Math.min(1.0, r.driftCharge + dt * (0.58 + Math.abs(steer) * 0.25));
      r.nitro = Math.min(100, r.nitro + dt * 15);
      r.skillCharge = Math.min(100, r.skillCharge + dt * 11);
      const grip = (r.ultTimer > 0 && r.cfg.id === 'momo') ? 1.02 : p.driftGrip;
      r.speed = Math.min(r.speed, effectiveMax * (0.86 + 0.14 * grip));
    } else {
      const speedFactor = THREE.MathUtils.clamp(r.speed / 50, 0.25, 1.15);
      const handlingBonus = (r.ultTimer > 0 && r.cfg.id === 'momo') ? 1.35 : 1.0;
      const targetLatVel = steer * p.turnSpeed * handlingBonus * 10.2 * speedFactor;
      r.latVel += (targetLatVel - r.latVel) * Math.min(1, dt * 11);
    }

    const centForce = sample.curvature * (r.speed * 0.34) * (r.ultTimer > 0 && r.cfg.id === 'momo' ? 0.15 : 1.0);
    r.latVel -= centForce * dt * 12;

    r.speed = THREE.MathUtils.clamp(r.speed, -22, effectiveMax);
    r.lateral += r.latVel * dt;

    if (r.lateral > PLAYABLE_HALF_WIDTH) {
      r.lateral = PLAYABLE_HALF_WIDTH;
      r.latVel = Math.min(0, -r.latVel * 0.35);
      r.speed *= 0.96;
    } else if (r.lateral < -PLAYABLE_HALF_WIDTH) {
      r.lateral = -PLAYABLE_HALF_WIDTH;
      r.latVel = Math.max(0, -r.latVel * 0.35);
      r.speed *= 0.96;
    }

    r.steerVisual += (steer - r.steerVisual) * Math.min(1, dt * 12);
  }

  _stepAI(r, dt, player) {
    const p = r.cfg.physics;
    const sampleAhead = this.track.sampleAtS(r.s + 22);

    if (r.padBoostTimer > 0) r.padBoostTimer = Math.max(0, r.padBoostTimer - dt);
    if (r.miniTurboTimer > 0) r.miniTurboTimer = Math.max(0, r.miniTurboTimer - dt);
    if (r.shieldTimer > 0) r.shieldTimer = Math.max(0, r.shieldTimer - dt);
    if (r.ultTimer > 0) r.ultTimer = Math.max(0, r.ultTimer - dt);

    if (r.spinTimer > 0) {
      r.spinTimer = Math.max(0, r.spinTimer - dt);
      r.spinAngle += dt * 15;
      r.speed *= Math.pow(0.89, dt * 60);
      return;
    } else {
      r.spinAngle *= 0.8;
    }

    let rubber = 1.0;
    if (player && !player.finished) {
      const gap = player.totalProgress - r.totalProgress;
      if (gap > 65) rubber = 1.13;
      else if (gap > 28) rubber = 1.06;
      else if (gap < -70) rubber = 0.88;
      else if (gap < -30) rubber = 0.94;
    }

    r.aiLaneTimer -= dt;
    if (r.aiLaneTimer <= 0) {
      r.aiLaneTimer = 0.8 + Math.random() * 1.1;
      r.aiTargetLane = (Math.random() - 0.5) * 11.5;

      for (const pad of this.track.boostPads) {
        let ds = pad.s - r.s;
        if (ds < 0) ds += this.track.totalLength;
        if (ds > 8 && ds < 55) {
          r.aiTargetLane = pad.lateral;
          break;
        }
      }
      for (const t of this.objects.traps) {
        let ds = t.s - r.s;
        if (ds < 0) ds += this.track.totalLength;
        if (ds > 4 && ds < 34 && Math.abs(t.lateral - r.aiTargetLane) < 2.6) {
          r.aiTargetLane = t.lateral > 0 ? -5.0 : 5.0;
        }
      }
    }

    r.skillCharge = Math.min(100, r.skillCharge + dt * 4.5);
    if (r.skillCharge >= 100 && r.ultTimer <= 0 && Math.random() < dt * 0.6) {
      r.skillCharge = 0;
      r.ultTimer = r.cfg.skill.duration;
    }
    if (r.item) {
      r.aiItemTimer -= dt;
      if (r.aiItemTimer <= 0) {
        this._activateItem(r);
        r.aiItemTimer = 2.0 + Math.random() * 2.5;
      }
    }

    r.boosting = r.nitro > 60 && Math.abs(sampleAhead.curvature) < 0.08;
    if (r.boosting) {
      r.nitro = Math.max(0, r.nitro - dt * 26);
    } else {
      r.nitro = Math.min(100, r.nitro + dt * 5.5);
    }

    let mult = 0.94 * rubber;
    if (r.boosting) mult = Math.max(mult, 1.18);
    if (r.padBoostTimer > 0) mult = Math.max(mult, 1.24);
    if (r.ultTimer > 0) mult = Math.max(mult, r.cfg.skill.speedMult * 0.94);

    const targetSpeed = p.maxSpeed * mult;
    if (r.speed < targetSpeed) {
      r.speed += p.accelRate * 1.1 * dt;
    } else {
      r.speed += (targetSpeed - r.speed) * Math.min(1, dt * 3);
    }

    const laneErr = r.aiTargetLane - r.lateral;
    const desiredSteer = THREE.MathUtils.clamp(laneErr * 0.25, -1, 1);
    r.latVel += (desiredSteer * p.turnSpeed * 8.6 - r.latVel) * Math.min(1, dt * 7);
    r.lateral = THREE.MathUtils.clamp(r.lateral + r.latVel * dt, -PLAYABLE_HALF_WIDTH, PLAYABLE_HALF_WIDTH);
    r.steerVisual += (desiredSteer - r.steerVisual) * Math.min(1, dt * 8);

    const sharpCurve = Math.abs(sampleAhead.curvature) > 0.075 && r.speed > 65;
    r.drifting = sharpCurve;
    r.driftDir = sharpCurve ? (sampleAhead.curvature > 0 ? -1 : 1) : 0;
    r.driftCharge = sharpCurve ? 0.5 : 0;
  }

  _activateItem(r) {
    const type = r.item;
    r.item = null;
    if (type === 'nitro') {
      r.nitro = Math.min(100, r.nitro + 65);
      r.miniTurboTimer = 1.4;
      r.speed = Math.max(r.speed, r.cfg.physics.maxSpeed * 1.25);
      if (r.isPlayer) {
        this.audio.playBoostPad();
        this.onEvent('氮氣瓶補充＋渦輪噴射！', '#38bdf8');
      }
    } else if (type === 'shield') {
      r.shieldTimer = 7.0;
      if (r.isPlayer) {
        this.audio.playShieldOn();
        this.onEvent('護盾泡泡展開！（7秒防禦）', '#67e8f9');
      }
    } else if (type === 'yarn') {
      const trapS = this.track.wrapS(r.s - 3.5);
      this.objects.spawnYarnTrap(trapS, r.lateral, r.id);
      if (r.isPlayer) {
        this.audio.playYarnThrow();
        this.onEvent('向後方投出干擾毛線球！', '#fb7185');
        this.onYarnSpawn?.(trapS, r.lateral, r.id);
      }
    }
  }

  _emitParticles(r, vis) {
    const sample = this.track.sampleAtS(r.s);
    const backDir = sample.flatTan.clone().negate();

    if (r.drifting) {
      const wheels = vis.getWheelWorldPositions(this._wheelPts);
      for (const wp of wheels) {
        this.particles.emitDriftSmoke(wp, r.driftDir);
        if (r.driftCharge > 0.25) {
          const sparkColor = r.driftCharge >= 0.9 ? 0xfb923c : 0x38bdf8;
          this.particles.emitSparks(wp, sparkColor);
        }
      }
    }

    if (r.boosting || r.padBoostTimer > 0 || r.miniTurboTimer > 0 || r.ultTimer > 0) {
      const exhausts = vis.getExhaustWorldPositions(this._exhaustPts);
      let flameColor = 0x38bdf8;
      if (r.ultTimer > 0) {
        flameColor = r.cfg.id === 'momo' ? 0x22d3ee : 0xfbbf24;
      } else if (r.miniTurboTimer > 0) {
        flameColor = 0xf97316;
      }
      for (const ep of exhausts) {
        this.particles.emitFlame(ep, backDir, flameColor);
      }
    }
  }
}
