export const VIEW_W = 640;
export const VIEW_H = 360;

export const FIXED_DT = 1 / 60;

// Walkable 2.5D depth band on 640x360 canvas
export const WALK_MIN_Y = 206;
export const WALK_MAX_Y = 338;

// Z-plane combat & movement physics
export const Z_HIT_TOLERANCE = 22;
export const GRAVITY = 0.62;
export const JUMP_VEL = 10.6;

// Snappy arcade combat feel
export const HITSTOP_LIGHT = 3;
export const HITSTOP_HEAVY = 6;
export const HITSTOP_SPECIAL = 7;

export const COMBO_WINDOW_FRAMES = 22;
export const DOUBLE_TAP_WINDOW = 15;
export const INVULN_GETUP_FRAMES = 44;
export const INVULN_RESPAWN_FRAMES = 105;

export const START_WALLET_CENTS = 97; // Iconic $0.97 vs $1.50 subway fare!
export const SUBWAY_FARE_CENTS = 150;
export const START_LIVES = 3;
export const START_CREDITS = 3;

// Input bitmask flags (shared between local keyboard, Gamepad API, and WebSocket clients)
export const BTN_LEFT = 1 << 0;
export const BTN_RIGHT = 1 << 1;
export const BTN_UP = 1 << 2;
export const BTN_DOWN = 1 << 3;
export const BTN_ATTACK = 1 << 4;
export const BTN_JUMP = 1 << 5;
export const BTN_SPECIAL = 1 << 6;
export const BTN_DASH = 1 << 7;
export const BTN_START = 1 << 8;
export const BTN_COIN = 1 << 9;

export interface AttackFrameData {
  duration: number;
  activeStart: number;
  activeEnd: number;
  reach: number;
  yTol: number;
  damageMult: number;
  knockbackX: number;
  knockupZ: number;
  knockdown: boolean;
  hitstop: number;
  panicGain: number;
  sfx: string;
}

export function getComboHeatLevel(comboHits: number): 0 | 1 | 2 | 3 {
  if (comboHits >= 14) return 3;
  if (comboHits >= 8) return 2;
  if (comboHits >= 4) return 1;
  return 0;
}

export function getComboHeatDamageMult(level: 0 | 1 | 2 | 3): number {
  return level === 3 ? 1.68 : level === 2 ? 1.42 : level === 1 ? 1.2 : 1.0;
}

export function getComboHeatSpeedMult(level: 0 | 1 | 2 | 3): number {
  return level === 3 ? 1.24 : level === 2 ? 1.15 : level === 1 ? 1.08 : 1.0;
}

export function getComboHeatLabel(level: 0 | 1 | 2 | 3): string {
  if (level === 3) return 'SOHO INFERNO!! +68% DMG';
  if (level === 2) return 'RED HOT!! +42% DMG';
  if (level === 1) return 'HEATING UP! +20% DMG';
  return '';
}

export const ATTACK_DATA: Record<
  | 'attack1'
  | 'attack2'
  | 'attack3'
  | 'attack4'
  | 'runAttack'
  | 'jumpKick'
  | 'special'
  | 'hadouken'
  | 'shoryuken'
  | 'tatsumaki',
  AttackFrameData
> = {
  attack1: {
    duration: 13,
    activeStart: 3,
    activeEnd: 7,
    reach: 44,
    yTol: 20,
    damageMult: 0.85,
    knockbackX: 2.8,
    knockupZ: 0,
    knockdown: false,
    hitstop: HITSTOP_LIGHT,
    panicGain: 7,
    sfx: 'hit_light',
  },
  attack2: {
    duration: 15,
    activeStart: 4,
    activeEnd: 8,
    reach: 48,
    yTol: 20,
    damageMult: 1.0,
    knockbackX: 3.4,
    knockupZ: 0,
    knockdown: false,
    hitstop: HITSTOP_LIGHT,
    panicGain: 8,
    sfx: 'hit_light',
  },
  attack3: {
    duration: 17,
    activeStart: 5,
    activeEnd: 10,
    reach: 52,
    yTol: 22,
    damageMult: 1.25,
    knockbackX: 4.5,
    knockupZ: 2.2,
    knockdown: false,
    hitstop: 4,
    panicGain: 10,
    sfx: 'hit_med',
  },
  attack4: {
    duration: 24,
    activeStart: 6,
    activeEnd: 13,
    reach: 58,
    yTol: 24,
    damageMult: 1.85,
    knockbackX: 9.2,
    knockupZ: 7.4,
    knockdown: true,
    hitstop: HITSTOP_HEAVY,
    panicGain: 15,
    sfx: 'hit_heavy',
  },
  runAttack: {
    duration: 21,
    activeStart: 3,
    activeEnd: 14,
    reach: 56,
    yTol: 24,
    damageMult: 1.55,
    knockbackX: 8.4,
    knockupZ: 6.2,
    knockdown: true,
    hitstop: 5,
    panicGain: 12,
    sfx: 'hit_heavy',
  },
  jumpKick: {
    duration: 22,
    activeStart: 2,
    activeEnd: 18,
    reach: 50,
    yTol: 22,
    damageMult: 1.35,
    knockbackX: 7.0,
    knockupZ: 4.8,
    knockdown: true,
    hitstop: 4,
    panicGain: 10,
    sfx: 'hit_med',
  },
  special: {
    duration: 28,
    activeStart: 4,
    activeEnd: 19,
    reach: 92,
    yTol: 48,
    damageMult: 2.35,
    knockbackX: 11.2,
    knockupZ: 8.5,
    knockdown: true,
    hitstop: HITSTOP_SPECIAL,
    panicGain: 0,
    sfx: 'special_blast',
  },
  hadouken: {
    duration: 22,
    activeStart: 6,
    activeEnd: 10,
    reach: 44,
    yTol: 26,
    damageMult: 1.5,
    knockbackX: 6.5,
    knockupZ: 4.5,
    knockdown: true,
    hitstop: HITSTOP_HEAVY,
    panicGain: 6,
    sfx: 'special_blast',
  },
  shoryuken: {
    duration: 28,
    activeStart: 2,
    activeEnd: 17,
    reach: 58,
    yTol: 32,
    damageMult: 2.35,
    knockbackX: 6.2,
    knockupZ: 10.2,
    knockdown: true,
    hitstop: HITSTOP_SPECIAL,
    panicGain: 10,
    sfx: 'hit_heavy',
  },
  tatsumaki: {
    duration: 30,
    activeStart: 3,
    activeEnd: 24,
    reach: 66,
    yTol: 34,
    damageMult: 1.75,
    knockbackX: 8.8,
    knockupZ: 5.8,
    knockdown: true,
    hitstop: HITSTOP_HEAVY,
    panicGain: 8,
    sfx: 'hit_heavy',
  },
};
