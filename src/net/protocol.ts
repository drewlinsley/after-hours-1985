export type PlayableId = 'paul' | 'kiki' | 'horst' | 'pepe';

export interface LobbyPlayerInfo {
  id: string;
  name: string;
  slot: number;
  charId: PlayableId;
  ready: boolean;
  isHost: boolean;
}

export interface NetGameEvent {
  type:
    | 'sfx'
    | 'music'
    | 'shake'
    | 'bubble'
    | 'flash'
    | 'window_murder';
  sfx?: string;
  music?: string;
  intensity?: number;
  x?: number;
  y?: number;
  text?: string;
  color?: string;
  duration?: number;
}

export interface NetSnapshot {
  tick: number;
  mode: string;
  stageIndex: number;
  cameraX: number;
  lockMinX: number;
  lockMaxX: number;
  locked: boolean;
  goPromptTimer: number;
  score: number;
  walletCents: number;
  credits: number;
  egoMultiplier: number;
  egoLabel: string;
  crazyAggro: number;
  clockText: string;
  hitStop: number;
  screenShake: number;
  windowMurderFlash: number;
  spotlightX: number;
  bossId: string | null;
  fighters: Array<{
    id: string;
    team: 'player' | 'enemy';
    slot: number;
    archetype: string;
    name: string;
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    facing: 1 | -1;
    hp: number;
    maxHp: number;
    panic: number;
    lives: number;
    state: string;
    stateTimer: number;
    animTime: number;
    invulnTimer: number;
    flashTimer: number;
    wearStage: number;
    mohawkCut: boolean;
    plasterCoat: number;
    heldPropKind: string | null;
    isBoss: boolean;
  }>;
  props: Array<{
    id: string;
    kind: string;
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    hp: number;
    thrown: boolean;
    rot: number;
  }>;
  hazards: Array<{
    id: string;
    kind: string;
    x: number;
    y: number;
    vx: number;
    width: number;
    height: number;
    telegraphTimer: number;
    active: boolean;
    facing: 1 | -1;
    hp: number;
    maxHp: number;
    windowOpen: boolean;
  }>;
  bubbles: Array<{
    id: string;
    x: number;
    y: number;
    text: string;
    timer: number;
    color: string;
  }>;
  cutscene?: {
    id: string;
    panelIndex: number;
    charReveal: number;
  };
  egoChoice?: {
    encounterId: string;
    selectedIndex: number;
    timer: number;
    votes: Record<number, number>;
    resolvedOption: number | null;
    resultTimer: number;
    typingChars: number;
    typingTarget: string;
  };
  shop?: {
    shopId: string;
    cursor: number;
    message: string;
    messageTimer: number;
  };
  finale?: {
    phase: 'basement_freeze' | 'van_escape' | 'office_9am';
    timer: number;
    airMeter: number;
    flashlightX: number;
    flashlightDir: number;
    flashlightWidth: number;
    caughtTimer: number;
    plasterArmor: number;
    doorHp: number;
    doorMaxHp: number;
    potholeTimer: number;
    shattered: boolean;
    gateOpen: number;
    officeProgress: number;
    seated: boolean;
    typedChars: number;
    cameraZoom: number;
    vanObstacles: Array<{ x: number; y: number; vx: number; kind: string }>;
  };
}

export type ClientToServerMessage =
  | { t: 'ping'; ts: number }
  | { t: 'create_room'; name: string; charId: PlayableId }
  | { t: 'join_room'; code: string; name: string; charId: PlayableId }
  | { t: 'leave_room' }
  | { t: 'select_char'; charId: PlayableId }
  | { t: 'toggle_ready'; ready?: boolean }
  | { t: 'start_game'; stageIndex?: number }
  | { t: 'input'; seq: number; mask: number; pressed: number }
  | { t: 'ego_vote'; optionIndex: number }
  | { t: 'snapshot'; data: NetSnapshot }
  | { t: 'event_batch'; events: NetGameEvent[] };

export type ServerToClientMessage =
  | { t: 'pong'; ts: number }
  | { t: 'error'; message: string }
  | { t: 'joined'; code: string; playerId: string; slot: number; isHost: boolean }
  | { t: 'room_state'; code: string; hostId: string; started: boolean; players: LobbyPlayerInfo[] }
  | { t: 'game_started'; stageIndex: number }
  | { t: 'remote_input'; slot: number; seq: number; mask: number; pressed: number }
  | { t: 'ego_vote'; slot: number; optionIndex: number }
  | { t: 'snapshot'; data: NetSnapshot }
  | { t: 'event_batch'; events: NetGameEvent[] };
