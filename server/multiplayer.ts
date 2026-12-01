import type { IncomingMessage } from 'node:http';
import type { Duplex } from 'node:stream';
import { WebSocketServer, WebSocket } from 'ws';

export interface UpgradeCapableServer {
  on(event: 'upgrade', listener: (req: IncomingMessage, socket: Duplex, head: Buffer) => void): unknown;
  off(event: 'upgrade', listener: (req: IncomingMessage, socket: Duplex, head: Buffer) => void): unknown;
}
import type {
  ClientToServerMessage,
  LobbyPlayerInfo,
  PlayableId,
  ServerToClientMessage,
} from '../src/net/protocol';

const PLAYABLE_ORDER: PlayableId[] = ['paul', 'kiki', 'horst', 'pepe'];
const MAX_ROOM_PLAYERS = 4;

interface ConnectedClient {
  ws: WebSocket;
  id: string;
  name: string;
  roomCode: string | null;
  slot: number;
  charId: PlayableId;
  ready: boolean;
}

interface Room {
  code: string;
  hostId: string;
  started: boolean;
  clients: Map<string, ConnectedClient>;
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateRoomCode(existing: Map<string, Room>): string {
  for (let tries = 0; tries < 64; tries++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
    }
    if (!existing.has(code)) return code;
  }
  return `S${Math.floor(100 + Math.random() * 899)}`;
}

function sendMsg(ws: WebSocket, msg: ServerToClientMessage): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

export interface MultiplayerServerHandle {
  wss: WebSocketServer;
  rooms: Map<string, Room>;
  close: () => Promise<void>;
}

export function attachMultiplayerWebSocketServer(
  httpServer: UpgradeCapableServer,
  wsPath = '/ws'
): MultiplayerServerHandle {
  const wss = new WebSocketServer({ noServer: true });
  const rooms = new Map<string, Room>();
  const clients = new Map<WebSocket, ConnectedClient>();
  let nextClientSeq = 1;

  const broadcastRoomState = (room: Room) => {
    const players: LobbyPlayerInfo[] = Array.from(room.clients.values())
      .sort((a, b) => a.slot - b.slot)
      .map((c) => ({
        id: c.id,
        name: c.name,
        slot: c.slot,
        charId: c.charId,
        ready: c.ready,
        isHost: c.id === room.hostId,
      }));

    const msg: ServerToClientMessage = {
      t: 'room_state',
      code: room.code,
      hostId: room.hostId,
      started: room.started,
      players,
    };

    for (const c of room.clients.values()) {
      sendMsg(c.ws, msg);
    }
  };

  const findFreeSlot = (room: Room): number => {
    const taken = new Set(Array.from(room.clients.values()).map((c) => c.slot));
    for (let i = 0; i < MAX_ROOM_PLAYERS; i++) {
      if (!taken.has(i)) return i;
    }
    return -1;
  };

  const findFreeChar = (room: Room, preferred?: PlayableId): PlayableId => {
    const taken = new Set(Array.from(room.clients.values()).map((c) => c.charId));
    if (preferred && !taken.has(preferred)) return preferred;
    for (const ch of PLAYABLE_ORDER) {
      if (!taken.has(ch)) return ch;
    }
    return preferred ?? 'paul';
  };

  const leaveCurrentRoom = (client: ConnectedClient) => {
    if (!client.roomCode) return;
    const room = rooms.get(client.roomCode);
    client.roomCode = null;
    if (!room) return;
    room.clients.delete(client.id);
    if (room.clients.size === 0) {
      rooms.delete(room.code);
      return;
    }
    if (room.hostId === client.id) {
      const nextHost = Array.from(room.clients.values()).sort((a, b) => a.slot - b.slot)[0];
      if (nextHost) {
        room.hostId = nextHost.id;
      }
    }
    broadcastRoomState(room);
  };

  const handleMessage = (client: ConnectedClient, raw: string) => {
    let msg: ClientToServerMessage;
    try {
      msg = JSON.parse(raw) as ClientToServerMessage;
    } catch {
      sendMsg(client.ws, { t: 'error', message: 'Invalid JSON packet' });
      return;
    }

    switch (msg.t) {
      case 'ping': {
        sendMsg(client.ws, { t: 'pong', ts: msg.ts });
        break;
      }
      case 'create_room': {
        leaveCurrentRoom(client);
        const code = generateRoomCode(rooms);
        client.name = (msg.name || 'PAUL').slice(0, 14).toUpperCase();
        client.slot = 0;
        client.charId = msg.charId || 'paul';
        client.ready = true;
        client.roomCode = code;

        const room: Room = {
          code,
          hostId: client.id,
          started: false,
          clients: new Map([[client.id, client]]),
        };
        rooms.set(code, room);
        sendMsg(client.ws, {
          t: 'joined',
          code,
          playerId: client.id,
          slot: client.slot,
          isHost: true,
        });
        broadcastRoomState(room);
        break;
      }
      case 'join_room': {
        const code = (msg.code || '').trim().toUpperCase();
        const room = rooms.get(code);
        if (!room) {
          sendMsg(client.ws, { t: 'error', message: `Room "${code}" not found` });
          return;
        }
        if (room.clients.size >= MAX_ROOM_PLAYERS) {
          sendMsg(client.ws, { t: 'error', message: `Room "${code}" is full (4/4)` });
          return;
        }
        leaveCurrentRoom(client);
        const slot = findFreeSlot(room);
        if (slot < 0) {
          sendMsg(client.ws, { t: 'error', message: 'No open slots' });
          return;
        }
        client.name = (msg.name || `P${slot + 1}`).slice(0, 14).toUpperCase();
        client.slot = slot;
        client.charId = findFreeChar(room, msg.charId);
        client.ready = false;
        client.roomCode = code;
        room.clients.set(client.id, client);

        sendMsg(client.ws, {
          t: 'joined',
          code,
          playerId: client.id,
          slot: client.slot,
          isHost: false,
        });
        broadcastRoomState(room);
        break;
      }
      case 'leave_room': {
        leaveCurrentRoom(client);
        break;
      }
      case 'select_char': {
        if (!client.roomCode) return;
        const room = rooms.get(client.roomCode);
        if (!room) return;
        client.charId = msg.charId;
        broadcastRoomState(room);
        break;
      }
      case 'toggle_ready': {
        if (!client.roomCode) return;
        const room = rooms.get(client.roomCode);
        if (!room) return;
        client.ready = typeof msg.ready === 'boolean' ? msg.ready : !client.ready;
        broadcastRoomState(room);
        break;
      }
      case 'start_game': {
        if (!client.roomCode) return;
        const room = rooms.get(client.roomCode);
        if (!room || room.hostId !== client.id) return;
        room.started = true;
        broadcastRoomState(room);
        const startMsg: ServerToClientMessage = {
          t: 'game_started',
          stageIndex: msg.stageIndex ?? 0,
        };
        for (const c of room.clients.values()) {
          sendMsg(c.ws, startMsg);
        }
        break;
      }
      case 'input': {
        if (!client.roomCode) return;
        const room = rooms.get(client.roomCode);
        if (!room) return;
        const host = room.clients.get(room.hostId);
        if (host && host.id !== client.id) {
          sendMsg(host.ws, {
            t: 'remote_input',
            slot: client.slot,
            seq: msg.seq,
            mask: msg.mask,
            pressed: msg.pressed,
          });
        }
        break;
      }
      case 'ego_vote': {
        if (!client.roomCode) return;
        const room = rooms.get(client.roomCode);
        if (!room) return;
        const host = room.clients.get(room.hostId);
        if (host) {
          sendMsg(host.ws, {
            t: 'ego_vote',
            slot: client.slot,
            optionIndex: msg.optionIndex,
          });
        }
        break;
      }
      case 'snapshot': {
        if (!client.roomCode) return;
        const room = rooms.get(client.roomCode);
        if (!room || room.hostId !== client.id) return;
        const relay: ServerToClientMessage = {
          t: 'snapshot',
          data: msg.data,
        };
        const encoded = JSON.stringify(relay);
        for (const c of room.clients.values()) {
          if (c.id !== client.id && c.ws.readyState === WebSocket.OPEN) {
            c.ws.send(encoded);
          }
        }
        break;
      }
      case 'event_batch': {
        if (!client.roomCode) return;
        const room = rooms.get(client.roomCode);
        if (!room || room.hostId !== client.id) return;
        const relay: ServerToClientMessage = {
          t: 'event_batch',
          events: msg.events,
        };
        const encoded = JSON.stringify(relay);
        for (const c of room.clients.values()) {
          if (c.id !== client.id && c.ws.readyState === WebSocket.OPEN) {
            c.ws.send(encoded);
          }
        }
        break;
      }
    }
  };

  wss.on('connection', (ws: WebSocket) => {
    const client: ConnectedClient = {
      ws,
      id: `p_${nextClientSeq++}`,
      name: 'PLAYER',
      roomCode: null,
      slot: 0,
      charId: 'paul',
      ready: false,
    };
    clients.set(ws, client);

    ws.on('message', (data) => {
      handleMessage(client, data.toString());
    });

    ws.on('close', () => {
      leaveCurrentRoom(client);
      clients.delete(ws);
    });

    ws.on('error', () => {
      leaveCurrentRoom(client);
      clients.delete(ws);
    });
  });

  const onUpgrade = (req: IncomingMessage, socket: Duplex, head: Buffer) => {
    const rawUrl = req.url || '/';
    const pathname = rawUrl.split('?')[0];
    if (pathname !== wsPath) return;

    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, req);
    });
  };

  httpServer.on('upgrade', onUpgrade);

  return {
    wss,
    rooms,
    close: async () => {
      httpServer.off('upgrade', onUpgrade);
      for (const ws of wss.clients) {
        ws.terminate();
      }
      await new Promise<void>((resolve) => wss.close(() => resolve()));
    },
  };
}
