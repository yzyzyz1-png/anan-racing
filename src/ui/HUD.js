import { ITEMS, RACERS, TOTAL_LAPS } from '../config/racers.js';
import { TRACKS, getTrackConfig } from '../config/tracks.js';

export function formatRaceTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const ms = Math.floor((sec * 100) % 100);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(ms).padStart(2, '0')}`;
}

export class GameUI {
  constructor(callbacks) {
    this.callbacks = callbacks;
    this.selectedRacerId = 'anan';
    this.selectedTrackId = TRACKS[0].id;
    this.mode = 'solo'; // 'solo' | 'multi'

    this.selectScreen = document.getElementById('select-screen');
    this.hudScreen = document.getElementById('hud-screen');
    this.podiumScreen = document.getElementById('podium-screen');

    this.modeSoloBtn = document.getElementById('mode-solo-btn');
    this.modeMultiBtn = document.getElementById('mode-multi-btn');
    this.mpPanel = document.getElementById('multiplayer-panel');
    this.mpLobbyControls = document.getElementById('mp-lobby-controls');
    this.mpNameInput = document.getElementById('mp-name-input');
    this.mpCreateBtn = document.getElementById('mp-create-btn');
    this.mpCodeInput = document.getElementById('mp-code-input');
    this.mpJoinBtn = document.getElementById('mp-join-btn');
    this.mpConnBadge = document.getElementById('mp-conn-badge');
    this.mpPublicRoomsEl = document.getElementById('mp-public-rooms');
    this.mpRoomBox = document.getElementById('mp-room-box');
    this.mpRoomCodeEl = document.getElementById('mp-room-code');
    this.mpCopyBtn = document.getElementById('mp-copy-btn');
    this.mpLeaveBtn = document.getElementById('mp-leave-btn');
    this.mpMembersListEl = document.getElementById('mp-members-list');
    this.mpErrorEl = document.getElementById('mp-error-msg');

    this.trackSelectorEl = document.getElementById('track-selector');
    this.selectTrackDescEl = document.getElementById('select-track-desc');
    this.hudTrackNameEl = document.getElementById('hud-track-name');
    this.podiumTrackSubEl = document.getElementById('podium-track-sub');

    this.cardsContainer = document.getElementById('racer-cards');
    this.startBtn = document.getElementById('start-race-btn');

    this.rankEl = document.getElementById('hud-rank');
    this.lapEl = document.getElementById('hud-lap');
    this.timeEl = document.getElementById('hud-time');
    this.speedEl = document.getElementById('hud-speed');
    this.nitroFillEl = document.getElementById('nitro-fill');
    this.skillFillEl = document.getElementById('skill-fill');
    this.skillLabelEl = document.getElementById('skill-label');
    this.skillBtnEl = document.getElementById('skill-badge');
    this.itemSlotEl = document.getElementById('item-slot');
    this.itemIconEl = document.getElementById('item-icon');
    this.itemNameEl = document.getElementById('item-name');
    this.countdownEl = document.getElementById('countdown-banner');
    this.toastEl = document.getElementById('event-toast');
    this.speedLinesEl = document.getElementById('speed-lines');

    this.touchToggleBtn = document.getElementById('touch-toggle-btn');
    this.fullscreenBtn = document.getElementById('fullscreen-btn');
    this.muteBtn = document.getElementById('mute-btn');
    this.selectMuteBtn = document.getElementById('select-mute-btn');
    this.selectBgmTitleEl = document.getElementById('select-bgm-title');
    this.hudBgmTitleEl = document.getElementById('hud-bgm-title');
    this.restartBtn = document.getElementById('restart-btn');
    this.backSelectBtn = document.getElementById('back-select-btn');

    this.podiumListEl = document.getElementById('podium-list');
    this.playAgainBtn = document.getElementById('play-again-btn');
    this.changeRacerBtn = document.getElementById('change-racer-btn');

    this.touchControlsEl = document.getElementById('touch-controls');
    this.touchItemBtn = document.getElementById('btn-touch-item');
    this.touchItemIcon = document.getElementById('touch-item-icon');
    this.touchItemText = document.getElementById('touch-item-text');
    this.touchSkillBtn = document.getElementById('btn-touch-skill');

    this.touchActive = false;
    this._toastTimer = 0;
    this._renderTrackSelector();
    this._renderSelectCards();
    this._bindEvents();
    this._detectTouch();
  }

  _detectTouch() {
    const isTouch =
      window.matchMedia('(pointer: coarse)').matches ||
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0;
    this.setTouchEnabled(isTouch);

    if (!document.fullscreenEnabled) {
      this.fullscreenBtn.classList.add('hidden');
    }
  }

  setTouchEnabled(enabled) {
    this.touchActive = Boolean(enabled);
    document.body.classList.toggle('touch-active', this.touchActive);
    this.touchToggleBtn.classList.toggle('active-btn', this.touchActive);
  }

  setMode(mode) {
    this.mode = mode;
    this.modeSoloBtn.classList.toggle('selected', mode === 'solo');
    this.modeMultiBtn.classList.toggle('selected', mode === 'multi');
    this.mpPanel.classList.toggle('hidden', mode !== 'multi');
    if (mode === 'solo') {
      this.startBtn.disabled = false;
      this.startBtn.textContent = '開始大獎賽！';
      this.callbacks.onEnterSolo?.();
    } else {
      this.callbacks.onEnterMulti?.(this.getPlayerName(), this.selectedRacerId);
      this.renderRoomState(null);
    }
  }

  getPlayerName() {
    return (this.mpNameInput.value || '毛孩車手').trim().slice(0, 10) || '毛孩車手';
  }

  setMpConnected(ok) {
    this.mpConnBadge.textContent = ok ? '● 已連線' : '● 重連中…';
    this.mpConnBadge.classList.toggle('offline', !ok);
  }

  showMpError(msg) {
    if (!msg) {
      this.mpErrorEl.classList.add('hidden');
      return;
    }
    this.mpErrorEl.textContent = msg;
    this.mpErrorEl.classList.remove('hidden');
    window.setTimeout(() => this.mpErrorEl.classList.add('hidden'), 3200);
  }

  renderPublicRooms(rooms) {
    this.mpPublicRoomsEl.innerHTML = '';
    if (!rooms || rooms.length === 0) {
      const hint = document.createElement('span');
      hint.style.fontSize = '11px';
      hint.style.color = '#94a3b8';
      hint.textContent = '目前尚無公開房間，可點「建立房間」開房並把房號分享給朋友！';
      this.mpPublicRoomsEl.appendChild(hint);
      return;
    }
    for (const r of rooms) {
      const tr = getTrackConfig(r.trackId);
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'mp-room-chip';
      chip.textContent = `加入 ${r.code}（${r.hostName} • ${tr.name} • ${r.count}/3人）`;
      chip.addEventListener('click', () => {
        this.callbacks.onJoinRoom?.(r.code, this.getPlayerName(), this.selectedRacerId);
      });
      this.mpPublicRoomsEl.appendChild(chip);
    }
  }

  renderRoomState(room, myClientId = null) {
    if (this.mode !== 'multi') return;
    if (!room) {
      this.mpLobbyControls.classList.remove('hidden');
      this.mpPublicRoomsEl.classList.remove('hidden');
      this.mpRoomBox.classList.add('hidden');
      this.startBtn.disabled = true;
      this.startBtn.textContent = '請先建立或加入房間';
      return;
    }

    this.mpLobbyControls.classList.add('hidden');
    this.mpPublicRoomsEl.classList.add('hidden');
    this.mpRoomBox.classList.remove('hidden');
    this.mpRoomCodeEl.textContent = room.code;

    // Sync track selection for non-host members
    if (room.trackId && room.trackId !== this.selectedTrackId) {
      this.selectTrackProgrammatic(room.trackId);
    }

    this.mpMembersListEl.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      const m = room.members[i];
      const slot = document.createElement('div');
      slot.className = 'mp-member-slot';
      if (m) {
        const racer = RACERS.find((x) => x.id === m.racerId) || RACERS[0];
        slot.innerHTML = `
          <span>${m.isHost ? '👑 ' : ''}${m.name}${m.id === myClientId ? ' (你)' : ''}</span>
          <span style="color:${racer.accent};font-weight:800">${racer.name}</span>
        `;
      } else {
        slot.innerHTML = `<span style="color:#64748b">空位 ${i + 1}</span><span style="color:#94a3b8">AI 自動補位</span>`;
      }
      this.mpMembersListEl.appendChild(slot);
    }

    const isHost = myClientId && room.hostId === myClientId;
    this.startBtn.disabled = !isHost;
    this.startBtn.textContent = isHost ? `全員出發！（${room.members.length} 真人）` : '等待房主按下開始…';
  }

  selectTrackProgrammatic(trackId) {
    this.selectedTrackId = trackId;
    this.trackSelectorEl.querySelectorAll('.track-pill').forEach((el) => {
      el.classList.toggle('selected', el.dataset.trackId === trackId);
    });
    this._syncTrackLabels(getTrackConfig(trackId));
  }

  _renderTrackSelector() {
    const approxMap = {
      'sunset-coast': '1,593m',
      'candy-sprint': '764m',
      'neon-alley': '904m',
      'aurora-glacier': '2,241m',
      'volcano-canyon': '2,509m'
    };
    this.trackSelectorEl.innerHTML = '';
    for (const tr of TRACKS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `track-pill ${tr.id === this.selectedTrackId ? 'selected' : ''}`;
      btn.dataset.trackId = tr.id;
      btn.innerHTML = `
        <div class="track-pill-top">
          <span class="track-badge ${tr.category}">${tr.categoryLabel}</span>
          <span class="track-len">${approxMap[tr.id] || ''}</span>
        </div>
        <div class="track-pill-name">${tr.name}</div>
      `;
      btn.addEventListener('click', () => {
        this.selectTrackProgrammatic(tr.id);
        this.callbacks.onSelectTrack?.(tr.id);
      });
      this.trackSelectorEl.appendChild(btn);
    }
    this._syncTrackLabels(getTrackConfig(this.selectedTrackId));
  }

  _syncTrackLabels(tr) {
    this.selectTrackDescEl.textContent = `${tr.name}（${tr.categoryLabel}）• ${tr.desc}`;
    this.hudTrackNameEl.textContent = `${tr.name} (${tr.categoryLabel})`;
    this.podiumTrackSubEl.textContent = `${tr.name}（${tr.categoryLabel} • ${TOTAL_LAPS} 圈完賽成績）`;
  }

  _renderSelectCards() {
    this.cardsContainer.innerHTML = '';
    for (const r of RACERS) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `racer-card ${r.id === this.selectedRacerId ? 'selected' : ''}`;
      card.dataset.racerId = r.id;
      card.style.setProperty('--racer-color', r.color);
      card.style.setProperty('--racer-accent', r.accent);

      card.innerHTML = `
        <div class="card-top">
          <div>
            <div class="racer-name">${r.name}</div>
            <div class="racer-sub">${r.subtitle}</div>
          </div>
          <span class="car-tag">${r.carName}</span>
        </div>
        <div class="card-art">
          <canvas class="racer-3d-canvas" data-preview-id="${r.id}" width="440" height="240" aria-label="${r.name}"></canvas>
        </div>
        <div class="stat-list">
          ${this._statBar('極速', r.stats.topSpeed)}
          ${this._statBar('加速', r.stats.accel)}
          ${this._statBar('操控', r.stats.handling)}
          ${this._statBar('甩尾', r.stats.drift)}
        </div>
        <div class="skill-box">
          <div class="skill-title">大絕招：${r.skill.name}</div>
          <div class="skill-desc">${r.skill.desc}</div>
        </div>
      `;

      card.addEventListener('click', () => {
        this.selectedRacerId = r.id;
        this.cardsContainer.querySelectorAll('.racer-card').forEach((c) => {
          c.classList.toggle('selected', c.dataset.racerId === r.id);
        });
        this.callbacks.onSelectRacer?.(r.id);
      });

      this.cardsContainer.appendChild(card);
    }
  }

  _statBar(label, val) {
    return `
      <div class="stat-row">
        <span class="stat-label">${label}</span>
        <div class="stat-track">
          <div class="stat-fill" style="width:${val}%"></div>
        </div>
        <span class="stat-num">${val}</span>
      </div>
    `;
  }

  _bindEvents() {
    this.modeSoloBtn.addEventListener('click', () => this.setMode('solo'));
    this.modeMultiBtn.addEventListener('click', () => this.setMode('multi'));

    this.mpCreateBtn.addEventListener('click', () => {
      this.callbacks.onCreateRoom?.(this.getPlayerName(), this.selectedRacerId, this.selectedTrackId);
    });
    this.mpJoinBtn.addEventListener('click', () => {
      this.callbacks.onJoinRoom?.(this.mpCodeInput.value, this.getPlayerName(), this.selectedRacerId);
    });
    this.mpLeaveBtn.addEventListener('click', () => {
      this.callbacks.onLeaveRoom?.();
    });
    this.mpCopyBtn.addEventListener('click', () => {
      const code = this.mpRoomCodeEl.textContent;
      const url = `${window.location.origin}/?room=${code}`;
      navigator.clipboard?.writeText(url).then(() => {
        this.mpCopyBtn.textContent = '已複製！';
        window.setTimeout(() => { this.mpCopyBtn.textContent = '複製邀請連結'; }, 1600);
      }).catch(() => {});
    });
    this.mpNameInput.addEventListener('change', () => {
      this.callbacks.onUpdateMember?.(this.getPlayerName(), this.selectedRacerId, this.selectedTrackId);
    });

    this.startBtn.addEventListener('click', () => {
      this.callbacks.onStartRace(this.selectedRacerId, this.selectedTrackId);
    });
    this.touchToggleBtn.addEventListener('click', () => {
      this.setTouchEnabled(!this.touchActive);
    });
    this.fullscreenBtn.addEventListener('click', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    });
    this.muteBtn.addEventListener('click', () => {
      this.syncMuteState(this.callbacks.onToggleMute());
    });
    this.selectMuteBtn.addEventListener('click', () => {
      this.syncMuteState(this.callbacks.onToggleMute());
    });
    this.restartBtn.addEventListener('click', () => this.callbacks.onRestart());
    this.backSelectBtn.addEventListener('click', () => this.callbacks.onBackToSelect());
    this.playAgainBtn.addEventListener('click', () => this.callbacks.onRestart());
    this.changeRacerBtn.addEventListener('click', () => this.callbacks.onBackToSelect());
  }

  syncMuteState(muted) {
    this.muteBtn.textContent = muted ? '🔇 靜音' : '🔊 音效';
    this.muteBtn.classList.toggle('muted', muted);
    this.selectMuteBtn.classList.toggle('muted', muted);
    const icon = this.selectMuteBtn.firstChild;
    if (icon && icon.nodeType === Node.TEXT_NODE) {
      icon.textContent = muted ? '🔇 ' : '🔊 ';
    }
  }

  setBgmLabel(title, fast = false) {
    const label = fast ? `${title} (⚡加速)` : title;
    if (this.selectBgmTitleEl) this.selectBgmTitleEl.textContent = label;
    if (this.hudBgmTitleEl) this.hudBgmTitleEl.textContent = `🎵 ${label}`;
  }

  showScreen(mode) {
    this.selectScreen.classList.toggle('hidden', mode !== 'select');
    this.hudScreen.classList.toggle('hidden', mode !== 'race');
    this.podiumScreen.classList.toggle('hidden', mode !== 'podium');
    if (mode !== 'race') {
      this.speedLinesEl.style.opacity = '0';
    }
  }

  setCountdown(text, visible) {
    this.countdownEl.textContent = text;
    this.countdownEl.classList.toggle('hidden', !visible);
  }

  showToast(text, color = '#38bdf8') {
    this.toastEl.textContent = text;
    this.toastEl.style.borderColor = color;
    this.toastEl.style.color = color;
    this.toastEl.classList.remove('hidden');
    this._toastTimer = 2.0;
  }

  updateHUD(player, raceTime, dt) {
    if (this._toastTimer > 0) {
      this._toastTimer -= dt;
      if (this._toastTimer <= 0) {
        this.toastEl.classList.add('hidden');
      }
    }

    const suffixes = { 1: '1st', 2: '2nd', 3: '3rd' };
    this.rankEl.textContent = suffixes[player.rank] || `${player.rank}th`;
    this.rankEl.dataset.rank = String(player.rank);

    const displayLap = Math.min(TOTAL_LAPS, Math.max(1, player.lap + 1));
    this.lapEl.textContent = `LAP ${displayLap} / ${TOTAL_LAPS}`;
    this.timeEl.textContent = formatRaceTime(raceTime);

    const kmh = Math.max(0, Math.round(player.speed * 2.0));
    this.speedEl.textContent = String(kmh).padStart(3, '0');

    this.nitroFillEl.style.width = `${Math.round(player.nitro)}%`;

    if (player.ultTimer > 0) {
      const pct = Math.round((player.ultTimer / player.cfg.skill.duration) * 100);
      this.skillFillEl.style.width = `${pct}%`;
      this.skillLabelEl.textContent = `${player.cfg.skill.name} 發動中！`;
      this.skillBtnEl.classList.add('active-ult');
      this.skillBtnEl.classList.remove('ready');
      this.touchSkillBtn.classList.remove('ready');
    } else {
      const pct = Math.round(player.skillCharge);
      this.skillFillEl.style.width = `${pct}%`;
      const isReady = pct >= 100;
      this.skillLabelEl.textContent = isReady
        ? `[E] ${player.cfg.skill.name} READY!`
        : `[E] ${player.cfg.skill.name} (${pct}%)`;
      this.skillBtnEl.classList.toggle('ready', isReady);
      this.skillBtnEl.classList.remove('active-ult');
      this.touchSkillBtn.classList.toggle('ready', isReady);
    }

    if (player.item) {
      const itemCfg = ITEMS[player.item];
      this.itemIconEl.src = itemCfg.icon;
      this.itemIconEl.classList.remove('hidden');
      this.itemNameEl.textContent = `[F] ${itemCfg.name}`;
      this.itemSlotEl.classList.add('has-item');

      this.touchItemIcon.src = itemCfg.icon;
      this.touchItemIcon.classList.remove('hidden');
      this.touchItemText.classList.add('hidden');
      this.touchItemBtn.classList.add('has-item');
    } else {
      this.itemIconEl.classList.add('hidden');
      this.itemNameEl.textContent = '無道具';
      this.itemSlotEl.classList.remove('has-item');

      this.touchItemIcon.classList.add('hidden');
      this.touchItemText.classList.remove('hidden');
      this.touchItemBtn.classList.remove('has-item');
    }

    const fast = player.boosting || player.ultTimer > 0 || player.padBoostTimer > 0 || player.miniTurboTimer > 0;
    this.speedLinesEl.style.opacity = fast ? '0.68' : '0';
  }

  showPodium(results) {
    this.showScreen('podium');
    this.podiumListEl.innerHTML = '';

    const displayOrder = [results[1], results[0], results[2]].filter(Boolean);
    const medals = { 1: '🏆 1st', 2: '🥈 2nd', 3: '🥉 3rd' };

    for (const entry of displayOrder) {
      const col = document.createElement('div');
      col.className = `podium-col rank-${entry.rank} ${entry.isPlayer ? 'is-player' : ''}`;
      col.style.setProperty('--racer-color', entry.cfg.color);
      const roleTag = entry.isPlayer ? ' (你)' : entry.isAI ? ' (AI)' : '';
      const titleName = entry.displayName && !entry.isAI ? `${entry.displayName} • ${entry.cfg.name}` : entry.cfg.name;
      col.innerHTML = `
        <div class="podium-art">
          <canvas class="podium-3d-canvas" data-preview-id="${entry.cfg.id}" width="320" height="200" aria-label="${entry.cfg.name}"></canvas>
        </div>
        <div class="podium-pedestal">
          <div class="podium-medal">${medals[entry.rank]}</div>
          <div class="podium-name">${titleName}${roleTag}</div>
          <div class="podium-time">${formatRaceTime(entry.finishTime)}</div>
        </div>
      `;
      this.podiumListEl.appendChild(col);
    }
    this.callbacks.onRenderPodium?.(this.podiumListEl);
  }
}
