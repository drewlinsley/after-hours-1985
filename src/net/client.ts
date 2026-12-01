import { PeerJsTransport } from './p2p';
import type {
  ClientToServerMessage,
  LobbyPlayerInfo,
  NetGameEvent,
  NetSnapshot,
  PlayableId,
  ServerToClientMessage,
} from './protocol';

export interface MultiplayerCallbacks {
  onStatusChange: (status: string, connected: boolean) => void;
  onRoomState: (code: string, players: LobbyPlayerInfo[], isHost: boolean, started: boolean) => void;
  onGameStarted: (stageIndex: number) => void;
  onRemoteInput: (slot: number, mask: number, pressed: number) => void;
  onEgoVote: (slot: number, optionIndex: number) => void;
  onSnapshot: (snap: NetSnapshot) => void;
  onEvents: (events: NetGameEvent[]) => void;
  onError: (msg: string) => void;
  onPing: (ms: number) => void;
}

function isLocalRelayHost(): boolean {
  if (typeof window === 'undefined') return true;
  const h = window.location.hostname;
  return (
    h === 'localhost' ||
    h === '127.0.0.1' ||
    h.startsWith('192.168.') ||
    h.startsWith('10.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(h)
  );
}

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private p2p: PeerJsTransport;
  private transport: 'ws' | 'p2p' = 'ws';
  private cb: MultiplayerCallbacks;

  public connected = false;
  public roomCode: string | null = null;
  public playerId: string | null = null;
  public mySlot = 0;
  public isHost = false;
  public players: LobbyPlayerInfo[] = [];
  public inOnlineGame = false;
  private seq = 1;
  private pingInterval: number | null = null;

  constructor(cb: MultiplayerCallbacks) {
    this.cb = cb;
    this.p2p = new PeerJsTransport(
      (msg) => this.handleMessage(msg),
      (status, conn) => {
        this.connected = conn;
        this.cb.onStatusChange(status, conn);
      }
    );
  }

  public getTransportMode(): 'ws' | 'p2p' {
    return this.transport;
  }

  public connect(): void {
    if (typeof window === 'undefined') return;

    // On static cloud hosts like Vercel (*.vercel.app), use Serverless WebRTC P2P directly with zero WS 404s!
    if (!isLocalRelayHost()) {
      this.transport = 'p2p';
      this.connected = true;
      this.cb.onStatusChange('P2P ONLINE READY', true);
      return;
    }

    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws`;
    this.cb.onStatusChange('CONNECTING...', false);

    try {
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.addEventListener('open', () => {
        this.transport = 'ws';
        this.connected = true;
        this.cb.onStatusChange('ONLINE READY', true);
        if (this.pingInterval !== null) window.clearInterval(this.pingInterval);
        this.pingInterval = window.setInterval(() => {
          this.sendWs({ t: 'ping', ts: Date.now() });
        }, 3000);
      });

      ws.addEventListener('message', (ev) => {
        try {
          const msg = JSON.parse(String(ev.data)) as ServerToClientMessage;
          this.handleMessage(msg);
        } catch {
          // ignore malformed packet
        }
      });

      ws.addEventListener('close', () => {
        if (this.pingInterval !== null) {
          window.clearInterval(this.pingInterval);
          this.pingInterval = null;
        }
        // Automatically fall back to WebRTC P2P when local /ws server is absent (e.g. vite preview)!
        this.transport = 'p2p';
        this.connected = true;
        this.cb.onStatusChange('P2P ONLINE READY', true);
      });

      ws.addEventListener('error', () => {
        this.transport = 'p2p';
        this.connected = true;
        this.cb.onStatusChange('P2P ONLINE READY', true);
      });
    } catch {
      this.transport = 'p2p';
      this.connected = true;
      this.cb.onStatusChange('P2P ONLINE READY', true);
    }
  }

  private sendWs(msg: ClientToServerMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  private handleMessage(msg: ServerToClientMessage): void {
    switch (msg.t) {
      case 'pong': {
        this.cb.onPing(Math.max(1, Date.now() - msg.ts));
        break;
      }
      case 'error': {
        this.cb.onError(msg.message);
        break;
      }
      case 'joined': {
        this.roomCode = msg.code;
        this.playerId = msg.playerId;
        this.mySlot = msg.slot;
        this.isHost = msg.isHost;
        break;
      }
      case 'room_state': {
        this.roomCode = msg.code;
        this.players = msg.players;
        this.isHost = msg.hostId === this.playerId;
        const me = msg.players.find((p) => p.id === this.playerId);
        if (me) this.mySlot = me.slot;
        this.cb.onRoomState(msg.code, msg.players, this.isHost, msg.started);
        break;
      }
      case 'game_started': {
        this.inOnlineGame = true;
        this.cb.onGameStarted(msg.stageIndex);
        break;
      }
      case 'remote_input': {
        this.cb.onRemoteInput(msg.slot, msg.mask, msg.pressed);
        break;
      }
      case 'ego_vote': {
        this.cb.onEgoVote(msg.slot, msg.optionIndex);
        break;
      }
      case 'snapshot': {
        this.cb.onSnapshot(msg.data);
        break;
      }
      case 'event_batch': {
        this.cb.onEvents(msg.events);
        break;
      }
    }
  }

  public hostRoom(name: string, charId: PlayableId = 'paul'): void {
    if (this.transport === 'p2p' || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
      this.transport = 'p2p';
      this.p2p.hostRoom(name, charId);
      return;
    }
    this.sendWs({ t: 'create_room', name, charId });
  }

  public joinRoom(code: string, name: string, charId: PlayableId = 'kiki'): void {
    if (this.transport === 'p2p' || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
      this.transport = 'p2p';
      this.p2p.joinRoom(code, name, charId);
      return;
    }
    this.sendWs({ t: 'join_room', code: code.trim().toUpperCase(), name, charId });
  }

  public leaveRoom(): void {
    if (this.transport === 'p2p') {
      this.p2p.destroy();
    } else {
      this.sendWs({ t: 'leave_room' });
    }
    this.roomCode = null;
    this.isHost = false;
    this.inOnlineGame = false;
    this.players = [];
  }

  public selectCharacter(charId: PlayableId): void {
    if (this.transport === 'p2p') this.p2p.selectCharacter(charId);
    else this.sendWs({ t: 'select_char', charId });
  }

  public toggleReady(): void {
    if (this.transport === 'p2p') this.p2p.toggleReady();
    else this.sendWs({ t: 'toggle_ready' });
  }

  public startGame(stageIndex = 0): void {
    if (!this.isHost) return;
    if (this.transport === 'p2p') this.p2p.startGame(stageIndex);
    else this.sendWs({ t: 'start_game', stageIndex });
  }

  public sendInput(mask: number, pressed: number): void {
    if (!this.inOnlineGame || this.isHost) return;
    const seq = this.seq++;
    if (this.transport === 'p2p') this.p2p.sendInput(seq, mask, pressed);
    else this.sendWs({ t: 'input', seq, mask, pressed });
  }

  public sendSnapshot(data: NetSnapshot): void {
    if (!this.inOnlineGame || !this.isHost) return;
    if (this.transport === 'p2p') this.p2p.sendSnapshot(data);
    else this.sendWs({ t: 'snapshot', data });
  }

  public sendEvents(events: NetGameEvent[]): void {
    if (!this.inOnlineGame || !this.isHost || events.length === 0) return;
    if (this.transport === 'p2p') this.p2p.sendEvents(events);
    else this.sendWs({ t: 'event_batch', events });
  }
}
