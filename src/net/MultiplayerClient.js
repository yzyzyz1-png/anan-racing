/**
 * WebSocket client for ANAN RACING multiplayer rooms & 20 Hz race sync.
 */
export class MultiplayerClient {
  constructor(handlers = {}) {
    this.handlers = handlers;
    this.ws = null;
    this.connected = false;
    this.clientId = null;
    this.room = null;
    this.publicRooms = [];
    this._reconnectTimer = null;
    this._pendingHello = null;
  }

  connect(name = '毛孩車手', racerId = 'anan') {
    this._pendingHello = { name, racerId };
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws`;
    const ws = new WebSocket(url);
    this.ws = ws;

    ws.addEventListener('open', () => {
      this.connected = true;
      this.handlers.onConnectionChange?.(true);
      if (this._pendingHello) {
        this.send({ type: 'hello', ...this._pendingHello });
      }
    });

    ws.addEventListener('message', (ev) => {
      let msg;
      try {
        msg = JSON.parse(ev.data);
      } catch {
        return;
      }
      this._dispatch(msg);
    });

    ws.addEventListener('close', () => {
      this.connected = false;
      this.ws = null;
      this.handlers.onConnectionChange?.(false);
      if (this._reconnectTimer === null) {
        this._reconnectTimer = window.setTimeout(() => {
          this._reconnectTimer = null;
          if (this._pendingHello) {
            this.connect(this._pendingHello.name, this._pendingHello.racerId);
          }
        }, 1800);
      }
    });
  }

  _dispatch(msg) {
    switch (msg.type) {
      case 'welcome':
        this.clientId = msg.clientId;
        this.publicRooms = msg.rooms || [];
        this.handlers.onWelcome?.(msg);
        break;
      case 'room_list':
        this.publicRooms = msg.rooms || [];
        this.handlers.onRoomList?.(this.publicRooms);
        break;
      case 'room_update':
        this.room = msg.room;
        this.handlers.onRoomUpdate?.(this.room);
        break;
      case 'room_left':
        this.room = null;
        this.publicRooms = msg.rooms || [];
        this.handlers.onRoomLeft?.(this.publicRooms);
        break;
      case 'room_error':
        this.handlers.onRoomError?.(msg.message);
        break;
      case 'race_start':
        this.handlers.onRaceStart?.(msg);
        break;
      case 'state':
        this.handlers.onRemoteState?.(msg);
        break;
      case 'yarn_spawn':
        this.handlers.onRemoteYarn?.(msg);
        break;
      case 'box_taken':
        this.handlers.onRemoteBoxTaken?.(msg);
        break;
      case 'bump':
        this.handlers.onRemoteBump?.(msg);
        break;
      case 'finish':
        this.handlers.onRemoteFinish?.(msg);
        break;
      case 'member_left':
        this.handlers.onMemberLeft?.(msg);
        break;
      default:
        break;
    }
  }

  send(payload) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  isHost() {
    return Boolean(this.room && this.clientId && this.room.hostId === this.clientId);
  }

  createRoom(name, racerId, trackId) {
    this.connect(name, racerId);
    this.send({ type: 'create_room', name, racerId, trackId });
  }

  joinRoom(code, name, racerId) {
    this.connect(name, racerId);
    this.send({ type: 'join_room', code, name, racerId });
  }

  leaveRoom() {
    this.send({ type: 'leave_room' });
    this.room = null;
  }

  updateMember(name, racerId, trackId) {
    this._pendingHello = { name, racerId };
    if (this.room) {
      this.send({ type: 'update_member', name, racerId, trackId });
    } else {
      this.send({ type: 'hello', name, racerId });
    }
  }

  startRace() {
    this.send({ type: 'start_race' });
  }

  returnLobby() {
    this.send({ type: 'return_lobby' });
  }

  sendState(packets) {
    this.send({ type: 'state', items: packets });
  }

  sendYarn(s, lateral, ownerId) {
    this.send({ type: 'yarn_spawn', s, lateral, ownerId });
  }

  sendBoxTaken(boxIdx) {
    this.send({ type: 'box_taken', boxIdx });
  }

  sendBump(targetSlot, pushS, pushLat, heavy) {
    this.send({ type: 'bump', targetSlot, pushS, pushLat, heavy });
  }

  sendFinish(slot, finishTime) {
    this.send({ type: 'finish', slot, finishTime });
  }
}
