import Peer, { type DataConnection } from 'peerjs';
import type {
  ClientToServerMessage,
  LobbyPlayerInfo,
  NetGameEvent,
  NetSnapshot,
  PlayableId,
  ServerToClientMessage,
} from './protocol';

const PLAYABLE_ORDER: PlayableId[] = ['paul', 'kiki', 'horst', 'pepe'];
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PEER_PREFIX = 'afterhours1985-';
const MAX_PLAYERS = 4;

export function generateP2PRoomCode(): string {
  let out = '';
  for (let i = 0; i < 4; i++) {
    out += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return out;
}

export function roomCodeToPeerId(code: string): string {
  return `${PEER_PREFIX}${code.trim().toUpperCase()}`;
}

export interface P2PLink {
  id: string;
  send: (msg: ServerToClientMessage) => void;
  close?: () => void;
}

interface GuestMember {
  link: P2PLink;
  info: LobbyPlayerInfo;
}

/**
 * Pure, testable 4-player P2P Room Host coordinator (mirrors server/multiplayer.ts over WebRTC DataChannels).
 */
export class P2PRoomCoordinator {
  public readonly code: string;
  public readonly hostInfo: LobbyPlayerInfo;
  public started = false;
  private guests = new Map<string, GuestMember>();
  private onHostEvent: (msg: ServerToClientMessage) => void;

  constructor(
    code: string,
    hostName: string,
    hostChar: PlayableId,
    onHostEvent: (msg: ServerToClientMessage) => void
  ) {
    this.code = code.toUpperCase();
    this.hostInfo = {
      id: 'host_0',
      name: (hostName || 'PAUL').slice(0, 14).toUpperCase(),
      slot: 0,
      charId: hostChar,
      ready: true,
      isHost: true,
    };
    this.onHostEvent = onHostEvent;
  }

  public getPlayers(): LobbyPlayerInfo[] {
    return [this.hostInfo, ...Array.from(this.guests.values()).map((g) => g.info)].sort(
      (a, b) => a.slot - b.slot
    );
  }

  public setHostChar(charId: PlayableId): void {
    this.hostInfo.charId = charId;
    this.broadcastRoomState();
  }

  public toggleHostReady(): void {
    this.hostInfo.ready = !this.hostInfo.ready;
    this.broadcastRoomState();
  }

  public startGame(stageIndex = 0): void {
    this.started = true;
    this.broadcastRoomState();
    const startMsg: ServerToClientMessage = { t: 'game_started', stageIndex };
    this.onHostEvent(startMsg);
    for (const g of this.guests.values()) {
      g.link.send(startMsg);
    }
  }

  public broadcastSnapshot(data: NetSnapshot): void {
    const msg: ServerToClientMessage = { t: 'snapshot', data };
    for (const g of this.guests.values()) {
      g.link.send(msg);
    }
  }

  public broadcastEvents(events: NetGameEvent[]): void {
    if (events.length === 0) return;
    const msg: ServerToClientMessage = { t: 'event_batch', events };
    for (const g of this.guests.values()) {
      g.link.send(msg);
    }
  }

  public handleGuestMessage(link: P2PLink, msg: ClientToServerMessage): void {
    switch (msg.t) {
      case 'ping': {
        link.send({ t: 'pong', ts: msg.ts });
        break;
      }
      case 'join_room': {
        if (this.guests.has(link.id)) {
          this.broadcastRoomState();
          return;
        }
        if (1 + this.guests.size >= MAX_PLAYERS) {
          link.send({ t: 'error', message: `Room "${this.code}" is full (4/4)` });
          return;
        }
        const slot = this.findFreeSlot();
        if (slot < 0) {
          link.send({ t: 'error', message: 'No open slots' });
          return;
        }
        const charId = this.findFreeChar(msg.charId);
        const info: LobbyPlayerInfo = {
          id: link.id,
          name: (msg.name || `P${slot + 1}`).slice(0, 14).toUpperCase(),
          slot,
          charId,
          ready: false,
          isHost: false,
        };
        this.guests.set(link.id, { link, info });
        link.send({
          t: 'joined',
          code: this.code,
          playerId: link.id,
          slot,
          isHost: false,
        });
        this.broadcastRoomState();
        if (this.started) {
          link.send({ t: 'game_started', stageIndex: 0 });
        }
        break;
      }
      case 'select_char': {
        const g = this.guests.get(link.id);
        if (!g) return;
        g.info.charId = msg.charId;
        this.broadcastRoomState();
        break;
      }
      case 'toggle_ready': {
        const g = this.guests.get(link.id);
        if (!g) return;
        g.info.ready = typeof msg.ready === 'boolean' ? msg.ready : !g.info.ready;
        this.broadcastRoomState();
        break;
      }
      case 'input': {
        const g = this.guests.get(link.id);
        if (!g) return;
        this.onHostEvent({
          t: 'remote_input',
          slot: g.info.slot,
          seq: msg.seq,
          mask: msg.mask,
          pressed: msg.pressed,
        });
        break;
      }
      case 'ego_vote': {
        const g = this.guests.get(link.id);
        if (!g) return;
        this.onHostEvent({
          t: 'ego_vote',
          slot: g.info.slot,
          optionIndex: msg.optionIndex,
        });
        break;
      }
      case 'leave_room': {
        this.removeGuest(link.id);
        break;
      }
    }
  }

  public removeGuest(peerId: string): void {
    if (this.guests.delete(peerId)) {
      this.broadcastRoomState();
    }
  }

  public broadcastRoomState(): void {
    const stateMsg: ServerToClientMessage = {
      t: 'room_state',
      code: this.code,
      hostId: this.hostInfo.id,
      started: this.started,
      players: this.getPlayers(),
    };
    this.onHostEvent(stateMsg);
    for (const g of this.guests.values()) {
      g.link.send(stateMsg);
    }
  }

  private findFreeSlot(): number {
    const used = new Set(this.getPlayers().map((p) => p.slot));
    for (let i = 1; i < MAX_PLAYERS; i++) {
      if (!used.has(i)) return i;
    }
    return -1;
  }

  private findFreeChar(preferred?: PlayableId): PlayableId {
    const taken = new Set(this.getPlayers().map((p) => p.charId));
    if (preferred && !taken.has(preferred)) return preferred;
    for (const ch of PLAYABLE_ORDER) {
      if (!taken.has(ch)) return ch;
    }
    return preferred ?? 'kiki';
  }
}

const PEER_CONFIG = {
  debug: 0,
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
    ],
  },
};

export class PeerJsTransport {
  private peer: Peer | null = null;
  private hostCoord: P2PRoomCoordinator | null = null;
  private guestConn: DataConnection | null = null;
  private pingInterval: number | null = null;
  private onMessage: (msg: ServerToClientMessage) => void;
  private onStatus: (status: string, connected: boolean) => void;

  constructor(
    onMessage: (msg: ServerToClientMessage) => void,
    onStatus: (status: string, connected: boolean) => void
  ) {
    this.onMessage = onMessage;
    this.onStatus = onStatus;
  }

  public hostRoom(name: string, charId: PlayableId, attempt = 0): void {
    this.destroy();
    const code = generateP2PRoomCode();
    const peerId = roomCodeToPeerId(code);
    this.onStatus('P2P HOSTING...', false);

    const peer = new Peer(peerId, PEER_CONFIG);
    this.peer = peer;

    peer.on('open', () => {
      this.onStatus('P2P ONLINE READY', true);
      const coord = new P2PRoomCoordinator(code, name, charId, this.onMessage);
      this.hostCoord = coord;

      this.onMessage({
        t: 'joined',
        code,
        playerId: coord.hostInfo.id,
        slot: 0,
        isHost: true,
      });
      coord.broadcastRoomState();
    });

    peer.on('connection', (conn) => {
      const link: P2PLink = {
        id: conn.peer,
        send: (msg) => {
          if (conn.open) conn.send(msg);
        },
        close: () => conn.close(),
      };
      conn.on('data', (raw) => {
        const msg = raw as ClientToServerMessage;
        this.hostCoord?.handleGuestMessage(link, msg);
      });
      conn.on('close', () => {
        this.hostCoord?.removeGuest(conn.peer);
      });
      conn.on('error', () => {
        this.hostCoord?.removeGuest(conn.peer);
      });
    });

    peer.on('error', (err) => {
      const errType = (err as { type?: string }).type || '';
      if (errType === 'unavailable-id' && attempt < 4) {
        this.hostRoom(name, charId, attempt + 1);
        return;
      }
      this.onMessage({ t: 'error', message: `P2P host error: ${err.message || errType}` });
    });
  }

  public joinRoom(code: string, name: string, charId: PlayableId): void {
    this.destroy();
    const cleanCode = code.trim().toUpperCase();
    const targetPeerId = roomCodeToPeerId(cleanCode);
    this.onStatus('P2P JOINING...', false);

    const peer = new Peer(PEER_CONFIG);
    this.peer = peer;

    peer.on('open', () => {
      const conn = peer.connect(targetPeerId, { reliable: true, serialization: 'json' });
      this.guestConn = conn;

      conn.on('open', () => {
        this.onStatus('P2P CONNECTED', true);
        const joinPacket: ClientToServerMessage = {
          t: 'join_room',
          code: cleanCode,
          name,
          charId,
        };
        conn.send(joinPacket);

        this.pingInterval = window.setInterval(() => {
          if (conn.open) {
            conn.send({ t: 'ping', ts: Date.now() } satisfies ClientToServerMessage);
          }
        }, 3000);
      });

      conn.on('data', (raw) => {
        this.onMessage(raw as ServerToClientMessage);
      });

      conn.on('close', () => {
        this.onStatus('P2P ONLINE READY', false);
        this.onMessage({ t: 'error', message: 'Host disconnected from P2P room' });
      });

      conn.on('error', () => {
        this.onMessage({ t: 'error', message: `Could not reach room "${cleanCode}"` });
      });
    });

    peer.on('error', (err) => {
      const errType = (err as { type?: string }).type || '';
      if (errType === 'peer-unavailable') {
        this.onMessage({ t: 'error', message: `Room "${cleanCode}" not found or host offline` });
      } else {
        this.onMessage({ t: 'error', message: `P2P error: ${err.message || errType}` });
      }
    });
  }

  public selectCharacter(charId: PlayableId): void {
    if (this.hostCoord) {
      this.hostCoord.setHostChar(charId);
    } else if (this.guestConn?.open) {
      this.guestConn.send({ t: 'select_char', charId } satisfies ClientToServerMessage);
    }
  }

  public toggleReady(): void {
    if (this.hostCoord) {
      this.hostCoord.toggleHostReady();
    } else if (this.guestConn?.open) {
      this.guestConn.send({ t: 'toggle_ready' } satisfies ClientToServerMessage);
    }
  }

  public startGame(stageIndex = 0): void {
    this.hostCoord?.startGame(stageIndex);
  }

  public sendInput(seq: number, mask: number, pressed: number): void {
    if (this.guestConn?.open) {
      this.guestConn.send({ t: 'input', seq, mask, pressed } satisfies ClientToServerMessage);
    }
  }

  public sendSnapshot(data: NetSnapshot): void {
    this.hostCoord?.broadcastSnapshot(data);
  }

  public sendEvents(events: NetGameEvent[]): void {
    this.hostCoord?.broadcastEvents(events);
  }

  public destroy(): void {
    if (this.pingInterval !== null) {
      window.clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
    if (this.guestConn) {
      try {
        if (this.guestConn.open) {
          this.guestConn.send({ t: 'leave_room' } satisfies ClientToServerMessage);
        }
        this.guestConn.close();
      } catch {
        // ignore
      }
      this.guestConn = null;
    }
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // ignore
      }
      this.peer = null;
    }
    this.hostCoord = null;
  }
}
