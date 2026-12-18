import { WebSocketServer } from 'ws';

const RACER_IDS = ['achou', 'momo', 'anan'];

function makeRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

/**
 * Attaches an in-process WebSocket multiplayer room server on `/ws`
 * to a Node httpServer (works with both `vite dev` and `vite preview`).
 */
export function attachRoomServer(httpServer) {
  if (!httpServer) return null;
  if (httpServer.__ananWssAttached) return httpServer.__ananRoomApi;
  httpServer.__ananWssAttached = true;

  const wss = new WebSocketServer({ noServer: true });
  const clients = new Map(); // ws -> { id, name, racerId, roomCode }
  const rooms = new Map();   // code -> { code, hostId, trackId, status, members: [] }
  let nextClientSeq = 1;

  function send(ws, msg) {
    if (ws && ws.readyState === 1) {
      ws.send(JSON.stringify(msg));
    }
  }

  function serializeRoom(room) {
    return {
      code: room.code,
      hostId: room.hostId,
      trackId: room.trackId,
      status: room.status,
      members: room.members.map((m) => ({
        id: m.id,
        name: m.name,
        racerId: m.racerId,
        isHost: m.id === room.hostId
      }))
    };
  }

  function getPublicRoomList() {
    const list = [];
    for (const room of rooms.values()) {
      if (room.status === 'waiting' && room.members.length < 3) {
        list.push({
          code: room.code,
          trackId: room.trackId,
          count: room.members.length,
          hostName: room.members.find((m) => m.id === room.hostId)?.name || '房主'
        });
      }
    }
    return list;
  }

  function broadcastLobbyList() {
    const payload = { type: 'room_list', rooms: getPublicRoomList() };
    for (const [ws, info] of clients.entries()) {
      if (!info.roomCode) {
        send(ws, payload);
      }
    }
  }

  function broadcastRoom(room, payload, exceptId = null) {
    for (const m of room.members) {
      if (exceptId && m.id === exceptId) continue;
      send(m.ws, payload);
    }
  }

  function leaveCurrentRoom(client) {
    if (!client.roomCode) return;
    const room = rooms.get(client.roomCode);
    client.roomCode = null;
    if (!room) return;

    room.members = room.members.filter((m) => m.id !== client.id);
    if (room.members.length === 0) {
      rooms.delete(room.code);
      broadcastLobbyList();
      return;
    }

    if (room.hostId === client.id) {
      room.hostId = room.members[0].id;
    }

    broadcastRoom(room, { type: 'room_update', room: serializeRoom(room) });
    if (room.status === 'racing') {
      broadcastRoom(room, { type: 'member_left', clientId: client.id });
    }
    broadcastLobbyList();
  }

  wss.on('connection', (ws) => {
    ws.isAlive = true;
    ws.on('pong', () => {
      ws.isAlive = true;
    });

    const client = {
      id: `p${nextClientSeq++}`,
      name: '毛孩車手',
      racerId: 'anan',
      roomCode: null,
      ws
    };
    clients.set(ws, client);
    send(ws, { type: 'welcome', clientId: client.id, rooms: getPublicRoomList() });

    ws.on('message', (raw) => {
      let msg;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return;
      }

      if (msg.type === 'hello') {
        if (typeof msg.name === 'string' && msg.name.trim()) {
          client.name = msg.name.trim().slice(0, 12);
        }
        if (RACER_IDS.includes(msg.racerId)) {
          client.racerId = msg.racerId;
        }
        send(ws, { type: 'room_list', rooms: getPublicRoomList() });
        return;
      }

      if (msg.type === 'create_room') {
        leaveCurrentRoom(client);
        if (typeof msg.name === 'string' && msg.name.trim()) {
          client.name = msg.name.trim().slice(0, 12);
        }
        if (RACER_IDS.includes(msg.racerId)) {
          client.racerId = msg.racerId;
        }
        let code = makeRoomCode();
        while (rooms.has(code)) code = makeRoomCode();
        const room = {
          code,
          hostId: client.id,
          trackId: msg.trackId || 'sunset-coast',
          status: 'waiting',
          members: [client]
        };
        rooms.set(code, room);
        client.roomCode = code;
        send(ws, { type: 'room_update', room: serializeRoom(room) });
        broadcastLobbyList();
        return;
      }

      if (msg.type === 'join_room') {
        const code = String(msg.code || '').trim().toUpperCase();
        const room = rooms.get(code);
        if (!room) {
          send(ws, { type: 'room_error', message: `找不到房間 ${code}` });
          return;
        }
        if (room.status !== 'waiting') {
          send(ws, { type: 'room_error', message: '該房間已經開賽了' });
          return;
        }
        if (room.members.length >= 3) {
          send(ws, { type: 'room_error', message: '房間已滿（最多 3 人）' });
          return;
        }
        leaveCurrentRoom(client);
        if (typeof msg.name === 'string' && msg.name.trim()) {
          client.name = msg.name.trim().slice(0, 12);
        }
        if (RACER_IDS.includes(msg.racerId)) {
          client.racerId = msg.racerId;
        }
        room.members.push(client);
        client.roomCode = code;
        broadcastRoom(room, { type: 'room_update', room: serializeRoom(room) });
        broadcastLobbyList();
        return;
      }

      if (msg.type === 'leave_room') {
        leaveCurrentRoom(client);
        send(ws, { type: 'room_left', rooms: getPublicRoomList() });
        return;
      }

      const room = client.roomCode ? rooms.get(client.roomCode) : null;
      if (!room) return;

      if (msg.type === 'update_member') {
        if (typeof msg.name === 'string' && msg.name.trim()) {
          client.name = msg.name.trim().slice(0, 12);
        }
        if (RACER_IDS.includes(msg.racerId)) {
          client.racerId = msg.racerId;
        }
        if (client.id === room.hostId && typeof msg.trackId === 'string') {
          room.trackId = msg.trackId;
        }
        broadcastRoom(room, { type: 'room_update', room: serializeRoom(room) });
        broadcastLobbyList();
        return;
      }

      if (msg.type === 'start_race' && client.id === room.hostId) {
        room.status = 'racing';
        const usedRacers = new Set(room.members.map((m) => m.racerId));
        const spareRacers = RACER_IDS.filter((id) => !usedRacers.has(id));
        const slots = [];

        room.members.forEach((m, idx) => {
          slots.push({
            slot: idx,
            isAI: false,
            clientId: m.id,
            name: m.name,
            racerId: m.racerId
          });
        });

        while (slots.length < 3) {
          const fallbackId = spareRacers.shift() || RACER_IDS[slots.length % RACER_IDS.length];
          slots.push({
            slot: slots.length,
            isAI: true,
            clientId: null,
            name: 'AI',
            racerId: fallbackId
          });
        }

        broadcastRoom(room, {
          type: 'race_start',
          hostId: room.hostId,
          trackId: room.trackId,
          slots
        });
        broadcastLobbyList();
        return;
      }

      if (msg.type === 'return_lobby' && client.id === room.hostId) {
        room.status = 'waiting';
        broadcastRoom(room, { type: 'room_update', room: serializeRoom(room) });
        broadcastLobbyList();
        return;
      }

      // In-race relay packets
      if (msg.type === 'state' || msg.type === 'yarn_spawn' || msg.type === 'box_taken' || msg.type === 'bump' || msg.type === 'finish') {
        broadcastRoom(room, { ...msg, fromId: client.id }, client.id);
      }
    });

    ws.on('close', () => {
      leaveCurrentRoom(client);
      clients.delete(ws);
    });
  });

  httpServer.on('upgrade', (req, socket, head) => {
    const urlPath = (req.url || '').split('?')[0];
    if (urlPath !== '/ws') return;
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, req);
    });
  });

  // Keep idle WebSocket connections alive across cloud reverse proxies (Render, Zeabur, Railway)
  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (ws.isAlive === false) {
        ws.terminate();
        continue;
      }
      ws.isAlive = false;
      ws.ping();
    }
  }, 25000);
  heartbeat.unref?.();
  httpServer.on('close', () => clearInterval(heartbeat));

  const api = {
    getStats: () => ({ clients: clients.size, rooms: rooms.size })
  };
  httpServer.__ananRoomApi = api;
  return api;
}
