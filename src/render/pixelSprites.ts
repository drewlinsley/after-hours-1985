/**
 * High-Detail 16-Bit SNES / Streets of Rage 2 / Neo-Geo Pixel-Matrix Sprite Atlas
 * for AFTER HOURS: THE VIDEO GAME.
 *
 * 44×58 detailed 4-tone shaded pixel-art fighters (rendered crisp at ~54×71px),
 * 48×48 SNES anime talking/blinking character bust portraits, crisp vehicles, and props.
 */

import type { FaceExpression } from './animator';

export type SpritePose =
  | 'idle0'
  | 'idle1'
  | 'walk0'
  | 'walk1'
  | 'walk2'
  | 'walk3'
  | 'walk4'
  | 'walk5'
  | 'run0'
  | 'run1'
  | 'run2'
  | 'run3'
  | 'attack1'
  | 'attack2'
  | 'attack3'
  | 'attack4'
  | 'runAttack'
  | 'jump'
  | 'jumpKick'
  | 'grabHold'
  | 'throw'
  | 'special'
  | 'hadouken'
  | 'shoryuken'
  | 'tatsumaki'
  | 'windup'
  | 'hurt'
  | 'knockdown'
  | 'ko'
  | 'victory';

export type HairStyle =
  | 'parted'
  | 'bob'
  | 'slick'
  | 'beanie'
  | 'mohawk'
  | 'beehive'
  | 'curly'
  | 'cap'
  | 'bald'
  | 'bandana';

export interface PixelPalette {
  skin: string;
  skinShade: string;
  hair: string;
  hairHi: string;
  shirt: string;
  jacket: string;
  jacketShade: string;
  jacketTrim: string;
  pants: string;
  pantsShade: string;
  shoes: string;
  tieColor: string;
  rimTint: string;
}

export interface FighterSpriteSpec {
  cacheKey: string;
  pose: SpritePose;
  hairStyle: HairStyle;
  expression: FaceExpression;
  palette: PixelPalette;
  mohawkCut: boolean;
  glasses: boolean;
  hasCoat: boolean;
  hasClippers: boolean;
  plastered: boolean;
  sparkPhase: number;
  flashWhite: boolean;
  windupGlow: boolean;
}

export type PortraitId =
  | 'paul'
  | 'marcy'
  | 'kiki'
  | 'horst'
  | 'pepe'
  | 'neil'
  | 'julie'
  | 'gail'
  | 'mohawk_queen'
  | 'kafka_doorman'
  | 'june'
  | 'lloyd'
  | 'cabbie'
  | 'tom';

export type MouthState = 'closed' | 'half' | 'open' | 'shock' | 'smug';

// High-detail 16-bit SNES sprite dimensions (Streets of Rage 2 / Final Fight scale!)
export const SPRITE_W = 44;
export const SPRITE_H = 58;

const spriteCache = new Map<string, HTMLCanvasElement>();
const portraitCache = new Map<string, HTMLCanvasElement>();
const propCache = new Map<string, HTMLCanvasElement>();
const vehicleCache = new Map<string, HTMLCanvasElement>();

function canCreateCanvas(): boolean {
  return typeof document !== 'undefined' && typeof document.createElement === 'function';
}

function makeCanvas(w: number, h: number): HTMLCanvasElement | null {
  if (!canCreateCanvas()) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export function tintHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) + (255 - parseInt(clean.slice(0, 2), 16)) * amount));
  const g = Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) + (255 - parseInt(clean.slice(2, 4), 16)) * amount));
  const b = Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) + (255 - parseInt(clean.slice(4, 6), 16)) * amount));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

class PixelGrid {
  readonly w: number;
  readonly h: number;
  readonly cells: string[];

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.cells = new Array<string>(w * h).fill('.');
  }

  set(x: number, y: number, ch: string): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= this.w || iy < 0 || iy >= this.h) return;
    this.cells[iy * this.w + ix] = ch;
  }

  rect(x: number, y: number, w: number, h: number, ch: string): void {
    const x0 = Math.round(x);
    const y0 = Math.round(y);
    for (let yy = y0; yy < y0 + h; yy++) {
      for (let xx = x0; xx < x0 + w; xx++) {
        this.set(xx, yy, ch);
      }
    }
  }

  /** Sculpted shaded capsule for anatomical 16-bit SNES limbs & sleeves */
  limbSegment(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    radius: number,
    litCh: string,
    shadeCh: string,
    hiCh?: string
  ): void {
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.6));
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const cx = x0 + (x1 - x0) * f;
      const cy = y0 + (y1 - y0) * f;
      const r = Math.round(radius);
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (dx * dx + dy * dy <= radius * radius + 0.35) {
            const ch =
              dx < -radius * 0.2
                ? shadeCh
                : hiCh && dx > radius * 0.45 && dy <= 0
                ? hiCh
                : litCh;
            this.set(cx + dx, cy + dy, ch);
          }
        }
      }
    }
  }

  stamp(ox: number, oy: number, rows: string[]): void {
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        if (ch !== '.' && ch !== ' ') {
          this.set(ox + c, oy + r, ch);
        }
      }
    }
  }

  applyOutline(outlineChar = 'O'): void {
    const copy = this.cells.slice();
    const dirs = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (copy[y * this.w + x] !== '.') continue;
        for (const [dx, dy] of dirs) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < this.w && ny >= 0 && ny < this.h) {
            const nc = copy[ny * this.w + nx];
            if (nc !== '.' && nc !== outlineChar) {
              this.cells[y * this.w + x] = outlineChar;
              break;
            }
          }
        }
      }
    }
  }

  toCanvas(colors: Record<string, string>): HTMLCanvasElement | null {
    const c = makeCanvas(this.w, this.h);
    if (!c) return null;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const ch = this.cells[y * this.w + x];
        if (ch === '.') continue;
        const col = colors[ch];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    return c;
  }
}

interface PoseSkeleton {
  // Coordinates in 44x58 high-detail SNES sprite space (center X = 22, floor Y = 55)
  headX: number;
  headY: number;
  torsoX: number;
  torsoY: number;
  torsoLean: number;
  tieShift: number;
  bHip: [number, number];
  bKnee: [number, number];
  bFoot: [number, number];
  fHip: [number, number];
  fKnee: [number, number];
  fFoot: [number, number];
  bSh: [number, number];
  bEl: [number, number];
  bHd: [number, number];
  fSh: [number, number];
  fEl: [number, number];
  fHd: [number, number];
  horizontal?: boolean;
}

const POSE_TABLE: Record<SpritePose, PoseSkeleton> = {
  idle0: {
    headX: 17, headY: 8, torsoX: 16, torsoY: 22, torsoLean: 1, tieShift: 0,
    bHip: [18, 37], bKnee: [17, 45], bFoot: [16, 53],
    fHip: [24, 37], fKnee: [25, 45], fFoot: [26, 53],
    bSh: [25, 24], bEl: [29, 29], bHd: [33, 26],
    fSh: [17, 24], fEl: [15, 31], fHd: [22, 29],
  },
  idle1: {
    headX: 17, headY: 9, torsoX: 16, torsoY: 23, torsoLean: 1, tieShift: 1,
    bHip: [18, 38], bKnee: [17, 46], bFoot: [16, 53],
    fHip: [24, 38], fKnee: [25, 46], fFoot: [26, 53],
    bSh: [25, 25], bEl: [30, 30], bHd: [34, 27],
    fSh: [17, 25], fEl: [15, 32], fHd: [22, 30],
  },
  // Smooth 6-frame Streets of Rage 2 forward-stride walk!
  walk0: {
    headX: 18, headY: 8, torsoX: 17, torsoY: 22, torsoLean: 2, tieShift: -2,
    bHip: [19, 37], bKnee: [15, 45], bFoot: [10, 53],
    fHip: [24, 37], fKnee: [29, 44], fFoot: [31, 53],
    bSh: [26, 24], bEl: [30, 30], bHd: [33, 31],
    fSh: [18, 24], fEl: [14, 30], fHd: [12, 34],
  },
  walk1: {
    headX: 18, headY: 9, torsoX: 17, torsoY: 23, torsoLean: 2, tieShift: -1,
    bHip: [19, 38], bKnee: [17, 46], bFoot: [14, 53],
    fHip: [24, 38], fKnee: [27, 45], fFoot: [27, 53],
    bSh: [26, 25], bEl: [28, 31], bHd: [29, 33],
    fSh: [18, 25], fEl: [16, 31], fHd: [16, 35],
  },
  walk2: {
    headX: 18, headY: 8, torsoX: 17, torsoY: 22, torsoLean: 2, tieShift: 0,
    bHip: [19, 37], bKnee: [24, 44], bFoot: [20, 51],
    fHip: [22, 37], fKnee: [22, 45], fFoot: [21, 53],
    bSh: [24, 24], bEl: [22, 30], bHd: [20, 33],
    fSh: [19, 24], fEl: [21, 30], fHd: [25, 31],
  },
  walk3: {
    headX: 18, headY: 8, torsoX: 17, torsoY: 22, torsoLean: 2, tieShift: -2,
    bHip: [23, 37], bKnee: [29, 44], bFoot: [31, 53],
    fHip: [19, 37], fKnee: [15, 45], fFoot: [10, 53],
    bSh: [24, 24], bEl: [19, 30], bHd: [16, 33],
    fSh: [19, 24], fEl: [24, 30], fHd: [30, 29],
  },
  walk4: {
    headX: 18, headY: 9, torsoX: 17, torsoY: 23, torsoLean: 2, tieShift: -1,
    bHip: [23, 38], bKnee: [26, 45], bFoot: [27, 53],
    fHip: [19, 38], fKnee: [17, 46], fFoot: [14, 53],
    bSh: [24, 25], bEl: [21, 31], bHd: [19, 34],
    fSh: [19, 25], fEl: [22, 31], fHd: [27, 31],
  },
  walk5: {
    headX: 18, headY: 8, torsoX: 17, torsoY: 22, torsoLean: 2, tieShift: 0,
    bHip: [21, 37], bKnee: [21, 45], bFoot: [21, 53],
    fHip: [21, 37], fKnee: [26, 44], fFoot: [23, 51],
    bSh: [24, 24], bEl: [26, 30], bHd: [28, 32],
    fSh: [18, 24], fEl: [18, 30], fHd: [19, 33],
  },
  run0: {
    headX: 21, headY: 9, torsoX: 17, torsoY: 23, torsoLean: 4, tieShift: -4,
    bHip: [18, 37], bKnee: [12, 44], bFoot: [6, 49],
    fHip: [24, 37], fKnee: [31, 42], fFoot: [33, 52],
    bSh: [26, 24], bEl: [32, 28], bHd: [36, 24],
    fSh: [17, 24], fEl: [12, 29], fHd: [8, 32],
  },
  run1: {
    headX: 21, headY: 8, torsoX: 17, torsoY: 22, torsoLean: 4, tieShift: -4,
    bHip: [19, 37], bKnee: [20, 44], bFoot: [17, 53],
    fHip: [23, 37], fKnee: [28, 44], fFoot: [26, 53],
    bSh: [26, 24], bEl: [28, 30], bHd: [30, 30],
    fSh: [17, 24], fEl: [17, 30], fHd: [21, 32],
  },
  run2: {
    headX: 21, headY: 9, torsoX: 17, torsoY: 23, torsoLean: 4, tieShift: -4,
    bHip: [23, 37], bKnee: [31, 42], bFoot: [33, 52],
    fHip: [18, 37], fKnee: [12, 44], fFoot: [6, 49],
    bSh: [24, 24], bEl: [17, 30], bHd: [12, 32],
    fSh: [19, 24], fEl: [26, 29], fHd: [34, 26],
  },
  run3: {
    headX: 21, headY: 8, torsoX: 17, torsoY: 22, torsoLean: 4, tieShift: -4,
    bHip: [21, 37], bKnee: [26, 44], bFoot: [23, 51],
    fHip: [19, 37], fKnee: [19, 45], fFoot: [17, 53],
    bSh: [24, 24], bEl: [22, 30], bHd: [21, 32],
    fSh: [17, 24], fEl: [21, 30], fHd: [26, 30],
  },
  attack1: {
    headX: 19, headY: 8, torsoX: 17, torsoY: 22, torsoLean: 2, tieShift: -2,
    bHip: [17, 37], bKnee: [14, 45], bFoot: [11, 53],
    fHip: [24, 37], fKnee: [28, 45], fFoot: [29, 53],
    bSh: [24, 24], bEl: [17, 29], bHd: [15, 27],
    fSh: [22, 24], fEl: [31, 24], fHd: [40, 24],
  },
  attack2: {
    headX: 21, headY: 9, torsoX: 18, torsoY: 23, torsoLean: 3, tieShift: -3,
    bHip: [17, 37], bKnee: [12, 45], bFoot: [9, 53],
    fHip: [25, 37], fKnee: [31, 44], fFoot: [33, 53],
    bSh: [23, 25], bEl: [32, 25], bHd: [41, 25],
    fSh: [17, 25], fEl: [12, 30], fHd: [12, 27],
  },
  attack3: {
    headX: 14, headY: 9, torsoX: 14, torsoY: 23, torsoLean: -2, tieShift: 2,
    bHip: [17, 37], bKnee: [15, 45], bFoot: [14, 53],
    fHip: [22, 37], fKnee: [31, 34], fFoot: [40, 29],
    bSh: [21, 25], bEl: [26, 29], bHd: [30, 26],
    fSh: [14, 25], fEl: [9, 30], fHd: [7, 27],
  },
  attack4: {
    headX: 19, headY: 6, torsoX: 17, torsoY: 20, torsoLean: 2, tieShift: -2,
    bHip: [17, 35], bKnee: [15, 44], bFoot: [12, 53],
    fHip: [24, 35], fKnee: [29, 42], fFoot: [28, 51],
    bSh: [22, 22], bEl: [17, 29], bHd: [14, 31],
    fSh: [22, 22], fEl: [31, 17], fHd: [34, 7],
  },
  hadouken: {
    // Classic Ryu/Ken dual-palm energy blast forward!
    headX: 20, headY: 9, torsoX: 17, torsoY: 23, torsoLean: 3, tieShift: -3,
    bHip: [16, 37], bKnee: [12, 45], bFoot: [9, 53],
    fHip: [25, 37], fKnee: [30, 44], fFoot: [31, 53],
    bSh: [24, 24], bEl: [32, 25], bHd: [40, 25],
    fSh: [21, 26], fEl: [31, 27], fHd: [40, 27],
  },
  shoryuken: {
    // Blazing rising Dragon Uppercut!
    headX: 19, headY: 5, torsoX: 17, torsoY: 19, torsoLean: 1, tieShift: -2,
    bHip: [17, 34], bKnee: [15, 43], bFoot: [13, 52],
    fHip: [24, 34], fKnee: [31, 38], fFoot: [27, 46],
    bSh: [21, 22], bEl: [15, 28], bHd: [13, 30],
    fSh: [23, 20], fEl: [29, 13], fHd: [30, 4],
  },
  tatsumaki: {
    // Spinning Hurricane Kick!
    headX: 15, headY: 7, torsoX: 15, torsoY: 21, torsoLean: -1, tieShift: 3,
    bHip: [18, 35], bKnee: [16, 42], bFoot: [13, 47],
    fHip: [22, 35], fKnee: [31, 35], fFoot: [40, 35],
    bSh: [23, 23], bEl: [28, 25], bHd: [33, 23],
    fSh: [14, 23], fEl: [9, 25], fHd: [5, 23],
  },
  runAttack: {
    headX: 22, headY: 9, torsoX: 18, torsoY: 23, torsoLean: 5, tieShift: -5,
    bHip: [16, 37], bKnee: [10, 44], bFoot: [5, 49],
    fHip: [24, 37], fKnee: [32, 41], fFoot: [29, 49],
    bSh: [24, 24], bEl: [17, 29], bHd: [10, 29],
    fSh: [24, 24], fEl: [34, 24], fHd: [40, 21],
  },
  jump: {
    headX: 17, headY: 6, torsoX: 17, torsoY: 20, torsoLean: 2, tieShift: -2,
    bHip: [17, 34], bKnee: [22, 41], bFoot: [17, 48],
    fHip: [22, 34], fKnee: [29, 39], fFoot: [26, 46],
    bSh: [24, 22], bEl: [29, 19], bHd: [33, 15],
    fSh: [16, 22], fEl: [12, 27], fHd: [10, 24],
  },
  jumpKick: {
    headX: 12, headY: 7, torsoX: 12, torsoY: 21, torsoLean: -3, tieShift: 2,
    bHip: [15, 35], bKnee: [19, 42], bFoot: [14, 47],
    fHip: [21, 35], fKnee: [31, 37], fFoot: [40, 37],
    bSh: [20, 23], bEl: [26, 27], bHd: [31, 24],
    fSh: [12, 23], fEl: [7, 27], fHd: [5, 22],
  },
  grabHold: {
    headX: 19, headY: 8, torsoX: 17, torsoY: 22, torsoLean: 2, tieShift: 0,
    bHip: [17, 37], bKnee: [15, 45], bFoot: [14, 53],
    fHip: [24, 37], fKnee: [28, 45], fFoot: [28, 53],
    bSh: [24, 24], bEl: [31, 25], bHd: [38, 24],
    fSh: [21, 25], fEl: [29, 29], fHd: [38, 27],
  },
  throw: {
    headX: 19, headY: 9, torsoX: 17, torsoY: 23, torsoLean: 3, tieShift: -3,
    bHip: [17, 37], bKnee: [14, 45], bFoot: [10, 53],
    fHip: [24, 37], fKnee: [29, 45], fFoot: [31, 53],
    bSh: [24, 24], bEl: [31, 20], bHd: [38, 15],
    fSh: [21, 24], fEl: [28, 19], fHd: [36, 14],
  },
  special: {
    headX: 16, headY: 8, torsoX: 16, torsoY: 22, torsoLean: 0, tieShift: 3,
    bHip: [17, 37], bKnee: [12, 45], bFoot: [9, 53],
    fHip: [24, 37], fKnee: [29, 45], fFoot: [33, 53],
    bSh: [26, 24], bEl: [33, 24], bHd: [40, 22],
    fSh: [16, 24], fEl: [9, 24], fHd: [4, 22],
  },
  windup: {
    headX: 14, headY: 9, torsoX: 14, torsoY: 23, torsoLean: -2, tieShift: 2,
    bHip: [17, 37], bKnee: [14, 45], bFoot: [10, 53],
    fHip: [24, 37], fKnee: [29, 45], fFoot: [31, 53],
    bSh: [22, 25], bEl: [29, 27], bHd: [34, 25],
    fSh: [15, 25], fEl: [9, 27], fHd: [5, 22],
  },
  hurt: {
    headX: 12, headY: 9, torsoX: 14, torsoY: 23, torsoLean: -3, tieShift: 3,
    bHip: [17, 37], bKnee: [15, 45], bFoot: [14, 53],
    fHip: [24, 37], fKnee: [28, 45], fFoot: [28, 53],
    bSh: [22, 25], bEl: [28, 20], bHd: [33, 17],
    fSh: [14, 25], fEl: [9, 22], fHd: [7, 17],
  },
  knockdown: {
    headX: 6, headY: 20, torsoX: 14, torsoY: 29, torsoLean: -5, tieShift: 3,
    bHip: [22, 36], bKnee: [29, 31], bFoot: [36, 26],
    fHip: [24, 39], fKnee: [32, 37], fFoot: [39, 32],
    bSh: [17, 29], bEl: [14, 22], bHd: [10, 17],
    fSh: [19, 34], fEl: [24, 27], fHd: [29, 22],
  },
  ko: {
    headX: 4, headY: 38, torsoX: 15, torsoY: 41, torsoLean: 0, tieShift: 0,
    bHip: [24, 44], bKnee: [31, 46], bFoot: [38, 48],
    fHip: [24, 48], fKnee: [31, 49], fFoot: [39, 51],
    bSh: [17, 41], bEl: [14, 38], bHd: [10, 36],
    fSh: [17, 46], fEl: [21, 51], fHd: [26, 53],
    horizontal: true,
  },
  victory: {
    headX: 16, headY: 8, torsoX: 16, torsoY: 22, torsoLean: 0, tieShift: 0,
    bHip: [17, 37], bKnee: [15, 45], bFoot: [14, 53],
    fHip: [24, 37], fKnee: [26, 45], fFoot: [28, 53],
    bSh: [26, 24], bEl: [31, 17], bHd: [33, 9],
    fSh: [16, 24], fEl: [10, 17], fHd: [9, 9],
  },
};

function drawSNESHeadOnGrid(
  g: PixelGrid,
  hx: number,
  hy: number,
  hairStyle: HairStyle,
  expr: FaceExpression,
  mohawkCut: boolean,
  glasses: boolean,
  plastered: boolean
): void {
  // Neck with shadow
  g.rect(hx + 3, hy + 12, 5, 3, 'd');
  g.rect(hx + 5, hy + 12, 3, 3, 's');

  // High-detail 12×13 SNES anime/Streets-of-Rage face with 3-tone shading & sculpted jaw!
  const faceRows = [
    '..dddddddd..',
    '.ddssssssSS.',
    'dddsssssssSS',
    'ddssssssssSS',
    'ddssssssssSS',
    'ddssssssssSS',
    'ddsssssssss.',
    'ddsssssssss.',
    '.ddsssssss..',
    '.dddssssss..',
    '..dddssss...',
    '...dddss....',
  ];
  g.stamp(hx, hy, faceRows);
  // Subtle ear
  g.rect(hx, hy + 5, 2, 3, 'd');
  g.set(hx + 1, hy + 6, 's');

  // Detailed 16-bit SNES Hair / Hat Styles with specular highlights!
  if (mohawkCut && !plastered) {
    // Paul's Club Berlin half-shaved mohawk strip!
    g.rect(hx + 1, hy - 1, 9, 3, 'd');
    g.stamp(hx + 3, hy - 5, [
      '..H..',
      '.hHh.',
      '.hhh.',
      'hhHhh',
      '.hhh.',
    ]);
  } else {
    switch (hairStyle) {
      case 'parted':
        g.stamp(hx - 1, hy - 3, [
          '...hhHHhhh...',
          '..hhhHHHhhh..',
          '.hhhhHHhhhhh.',
          '.hhhh...hhhh.',
          '.hhh......hh.',
          '.hh..........',
          '.hh..........',
        ]);
        break;
      case 'bob':
        g.stamp(hx - 2, hy - 3, [
          '...hhhHHhhh...',
          '..hhhhHHHhhh..',
          '.hhhhhHHhhhhh.',
          '.hhh......hhh.',
          '.hhh.......hh.',
          '.hhh.......h..',
          '.hhh..........',
          '.hhh..........',
          '.hhh..........',
          '..hh..........',
        ]);
        break;
      case 'slick':
        g.stamp(hx - 1, hy - 3, [
          '..hhhhHHHhh..',
          '.hhhHHHhhhhh.',
          '.hhh....hhhh.',
          '.hh..........',
          '.h...........',
        ]);
        break;
      case 'mohawk':
        g.stamp(hx - 1, hy - 8, [
          '.....H.......',
          '....hHh......',
          '...hhHhh.....',
          '..hhhHhhh....',
          '.hhh.h.hhh...',
          '..hhhHhhh....',
          '...hhhhh.....',
          '...hhhh......',
        ]);
        break;
      case 'beehive':
        g.stamp(hx - 2, hy - 8, [
          '...hhHHHhh....',
          '..hhhHHHHhh...',
          '.hhhhhHHhhhh..',
          '.hhhhhhhhhhh..',
          '.ttttttttttt..',
          '.hhh.....hhh..',
          '.hh.......hh..',
          '.h............',
        ]);
        break;
      case 'curly':
        g.stamp(hx - 3, hy - 4, [
          '...hhHHhh.....',
          '..hhHHHHhh....',
          '.hhhHhhHhhh...',
          '.hhh....hhhh..',
          '.hhh.....hhh..',
          '.hhh......hh..',
          '.hhh..........',
          '..hh..........',
        ]);
        break;
      case 'beanie':
        g.stamp(hx - 1, hy - 4, [
          '...tttttt....',
          '..ttTTTTtt...',
          '.tttttttttt..',
          '.tttttttttt..',
          '.bbbbbbbbbb..',
        ]);
        break;
      case 'cap':
        g.stamp(hx - 1, hy - 3, [
          '...kkkkkk....',
          '..kkkkkkkk...',
          '.kkkkkkkkkk..',
          '.kkkkkbbbbbbb',
        ]);
        break;
      case 'bandana':
        g.stamp(hx - 3, hy - 2, [
          '...hhhhhhhhh.',
          '..ttttttttttt',
          '.tttttttttttt',
          'tt...........',
          't............',
        ]);
        break;
      case 'bald':
        g.rect(hx + 3, hy, 4, 1, 'S');
        g.rect(hx + 4, hy + 1, 2, 1, 'w');
        break;
    }
  }

  // Expressive SNES Anime Eyes, Eyebrows, Nose Shadow & Mouth!
  // Eyebrow
  if (expr === 'fierce') {
    g.rect(hx + 5, hy + 3, 5, 1, 'k');
    g.set(hx + 9, hy + 4, 'k');
  } else if (expr === 'panic' || expr === 'scream') {
    g.rect(hx + 6, hy + 2, 4, 1, 'k');
  } else {
    g.rect(hx + 6, hy + 3, 4, 1, 'k');
  }

  // Eyes / Sunglasses
  if (glasses && !plastered) {
    g.rect(hx + 5, hy + 4, 7, 3, 'k');
    g.rect(hx + 6, hy + 5, 2, 1, 'G');
    g.rect(hx + 9, hy + 5, 2, 1, 'G');
  } else if (expr === 'ko') {
    g.set(hx + 6, hy + 4, 'k');
    g.set(hx + 9, hy + 4, 'k');
    g.set(hx + 7, hy + 5, 'k');
    g.set(hx + 8, hy + 5, 'k');
    g.set(hx + 6, hy + 6, 'k');
    g.set(hx + 9, hy + 6, 'k');
  } else if (expr === 'panic' || expr === 'scream' || plastered) {
    g.rect(hx + 6, hy + 4, 4, 3, 'w');
    g.rect(hx + 8, hy + 5, 2, 2, 'k');
    g.set(hx + 8, hy + 5, 'w'); // crisp anime specular glint
  } else {
    g.rect(hx + 6, hy + 4, 4, 2, 'w');
    g.rect(hx + 8, hy + 4, 2, 2, 'k');
    g.set(hx + 8, hy + 4, 'w');
  }

  // Subtle nose bridge shadow
  g.set(hx + 9, hy + 7, 'd');

  // Mouth
  if (expr === 'scream' || expr === 'hurt') {
    g.rect(hx + 6, hy + 8, 4, 3, 'k');
    g.rect(hx + 7, hy + 8, 2, 1, 'w');
  } else if (expr === 'fierce') {
    g.rect(hx + 6, hy + 9, 4, 1, 'w');
    g.set(hx + 5, hy + 9, 'k');
  } else if (expr === 'smug') {
    g.rect(hx + 6, hy + 9, 4, 1, 'k');
    g.set(hx + 10, hy + 8, 'k');
  } else {
    g.rect(hx + 7, hy + 9, 3, 1, 'k');
  }
}

export function getFighterSprite(spec: FighterSpriteSpec): HTMLCanvasElement | null {
  const cached = spriteCache.get(spec.cacheKey);
  if (cached) return cached;

  const sk = POSE_TABLE[spec.pose] || POSE_TABLE.idle0;
  const g = new PixelGrid(SPRITE_W, SPRITE_H);

  // 1. Back Arm (shaded)
  g.limbSegment(sk.bSh[0], sk.bSh[1], sk.bEl[0], sk.bEl[1], 2.2, 'J', 'J');
  g.limbSegment(sk.bEl[0], sk.bEl[1], sk.bHd[0], sk.bHd[1], 2.0, 'J', 'J');
  g.rect(sk.bHd[0] - 2, sk.bHd[1] - 2, 4, 4, 'd');
  g.rect(sk.bHd[0] - 1, sk.bHd[1] - 1, 2, 2, 's');

  // 2. Back Leg + Detailed Sneaker with White Sole!
  g.limbSegment(sk.bHip[0], sk.bHip[1], sk.bKnee[0], sk.bKnee[1], 2.7, 'P', 'P');
  g.limbSegment(sk.bKnee[0], sk.bKnee[1], sk.bFoot[0], sk.bFoot[1], 2.4, 'P', 'P');
  g.rect(sk.bFoot[0] - 2, sk.bFoot[1] - 1, 7, 3, 'f');
  g.rect(sk.bFoot[0] - 2, sk.bFoot[1] + 2, 7, 1, 'F'); // sneaker sole

  // 3. Optional Trench Coat Tail (Horst, Kafka Doorman, Gunman)
  if (spec.hasCoat && !sk.horizontal) {
    for (let cy = 0; cy < 12; cy++) {
      g.rect(sk.torsoX - 2 - Math.floor(cy / 4), sk.torsoY + 13 + cy, 10, 1, cy % 3 === 0 ? 'J' : 'j');
    }
  }

  // 4. Front Leg + Detailed Sneaker!
  g.limbSegment(sk.fHip[0], sk.fHip[1], sk.fKnee[0], sk.fKnee[1], 2.8, 'p', 'P', 'p');
  g.limbSegment(sk.fKnee[0], sk.fKnee[1], sk.fFoot[0], sk.fFoot[1], 2.5, 'p', 'P');
  g.rect(sk.fFoot[0] - 2, sk.fFoot[1] - 1, 7, 3, 'f');
  g.rect(sk.fFoot[0] + 2, sk.fFoot[1] - 1, 2, 1, 'F');
  g.rect(sk.fFoot[0] - 2, sk.fFoot[1] + 2, 7, 1, 'w'); // crisp white shoe sole!

  // 5. Sculpted 16-Bit SNES Torso (4-tone jacket, popped shirt collar, red tie with highlight, belt + buckle, neon rim!)
  if (sk.horizontal) {
    g.rect(sk.torsoX, sk.torsoY, 13, 8, 'j');
    g.rect(sk.torsoX + 2, sk.torsoY + 2, 8, 3, 'c');
    g.rect(sk.torsoX + 10, sk.torsoY, 3, 8, 'k');
  } else {
    for (let row = 0; row < 16; row++) {
      const shift = Math.round(((15 - row) / 15) * sk.torsoLean);
      const tx = sk.torsoX + shift;
      const ty = sk.torsoY + row;
      const w = row < 5 ? 13 : row < 11 ? 11 : 10;
      g.rect(tx, ty, 4, 1, 'J');
      g.rect(tx + 4, ty, w - 4, 1, 'j');
      // Shirt V-insert + popped white collar
      if (row <= 10) {
        const vw = Math.max(2, 5 - Math.floor(row / 3));
        g.rect(tx + 6, ty, vw, 1, 'c');
      }
      // Jacket lapel trim + Akira neon rim highlight on leading edge!
      if (row >= 1 && row <= 13) {
        g.set(tx + w - 1, ty, 't');
        if (row <= 11) g.set(tx + w, ty, 'R');
      }
    }
    // Leather belt + metallic buckle
    g.rect(sk.torsoX, sk.torsoY + 13, 10, 3, 'k');
    g.rect(sk.torsoX + 5, sk.torsoY + 13, 3, 2, 'b');

    // Paul's iconic loosened swinging red tie!
    if (spec.palette.tieColor) {
      const tieX = sk.torsoX + 8 + Math.round(sk.torsoLean * 0.7);
      for (let ty = 0; ty < 11; ty++) {
        const sway = Math.round((ty / 10) * sk.tieShift);
        g.rect(tieX + sway, sk.torsoY + 2 + ty, ty > 7 ? 2 : 2, 1, 'r');
      }
    }
  }

  // 6. High-Detail SNES Head + Hair + Expression!
  drawSNESHeadOnGrid(
    g,
    sk.headX,
    sk.headY,
    spec.hairStyle,
    spec.expression,
    spec.mohawkCut,
    spec.glasses,
    spec.plastered
  );

  // 7. Front Arm + Shaded Fist (with shirt cuff!)
  g.limbSegment(sk.fSh[0], sk.fSh[1], sk.fEl[0], sk.fEl[1], 2.4, 'j', 'J');
  g.limbSegment(sk.fEl[0], sk.fEl[1], sk.fHd[0], sk.fHd[1], 2.1, 'j', 'J');
  g.rect(sk.fHd[0] - 2, sk.fHd[1] - 2, 5, 4, 's');
  g.rect(sk.fHd[0] - 2, sk.fHd[1] + 1, 4, 1, 'd');
  g.set(sk.fHd[0] + 1, sk.fHd[1] - 2, 'S'); // knuckle highlight!

  // Buzzing Electric Hair Clippers for Mohawk Night punks
  if (spec.hasClippers && !spec.plastered) {
    const cx = sk.fHd[0] + 2;
    const cy = sk.fHd[1] - 2;
    g.rect(cx, cy, 6, 4, 'k');
    g.rect(cx + 1, cy + 1, 3, 2, 't');
    g.rect(cx + 6, cy, 3, 4, 'w');
    if (spec.sparkPhase === 1) {
      g.rect(cx + 8, cy - 2, 2, 2, 'G');
      g.rect(cx + 8, cy + 4, 2, 2, 'G');
    }
  }

  // Crisp 1px 16-bit dark outline
  g.applyOutline('O');

  const pal = spec.palette;
  const colorMap: Record<string, string> = spec.flashWhite
    ? {
        O: '#ffae34', s: '#ffffff', S: '#ffffff', d: '#ffe8cc', h: '#ffffff', H: '#ffffff',
        w: '#ffffff', k: '#ffffff', c: '#ffffff', j: '#ffffff', J: '#ffe8cc', t: '#ffffff',
        T: '#ffffff', r: '#ffffff', b: '#ffffff', p: '#ffffff', P: '#ffe8cc', f: '#ffffff',
        F: '#ffffff', G: '#ffffff', R: '#ffffff',
      }
    : {
        O: '#090a14',
        s: pal.skin,
        S: tintHex(pal.skin, 0.25),
        d: pal.skinShade,
        h: pal.hair,
        H: pal.hairHi,
        w: '#ffffff',
        k: '#0e101c',
        c: pal.shirt,
        j: pal.jacket,
        J: pal.jacketShade,
        t: spec.windupGlow ? '#ff4d24' : pal.jacketTrim,
        T: shadeHex(pal.jacketTrim, 0.72),
        r: pal.tieColor || pal.jacketTrim,
        b: '#ffcf56',
        p: pal.pants,
        P: pal.pantsShade,
        f: pal.shoes,
        F: tintHex(pal.shoes, 0.35),
        G: '#2cf2ff',
        R: pal.rimTint,
      };

  const canvas = g.toCanvas(colorMap);
  if (canvas) {
    if (spriteCache.size > 1600) spriteCache.clear();
    spriteCache.set(spec.cacheKey, canvas);
  }
  return canvas;
}

/**
 * 48×48 SNES / Snatcher-Style Anime Character Bust Portraits!
 * Real expressive shaded anime eyes, hair bangs, blinking, and lip-sync mouth frames!
 */
interface PortraitLook {
  skin: string;
  skinShade: string;
  hair: string;
  hairHi: string;
  hairStyle: HairStyle;
  shirt: string;
  jacket: string;
  jacketTrim: string;
  tie?: string;
  glasses?: boolean;
  bgTint: string;
  lipstick?: string;
}

const PORTRAIT_LOOKS: Record<PortraitId, PortraitLook> = {
  paul: {
    skin: '#f6c8a8', skinShade: '#d59a78', hair: '#4a2b1c', hairHi: '#855338',
    hairStyle: 'parted', shirt: '#eef3ff', jacket: '#252b44', jacketTrim: '#3d466b',
    tie: '#e6224d', bgTint: '#121833',
  },
  marcy: {
    skin: '#f7ceb4', skinShade: '#d8a384', hair: '#c79652', hairHi: '#f5d48c',
    hairStyle: 'curly', shirt: '#1c1824', jacket: '#2b1e36', jacketTrim: '#ff70a6',
    bgTint: '#2b1026', lipstick: '#e83b68',
  },
  kiki: {
    skin: '#f4c6a8', skinShade: '#d2987a', hair: '#151521', hairHi: '#42466e',
    hairStyle: 'bob', shirt: '#f2f2f8', jacket: '#1b1724', jacketTrim: '#2cf2ff',
    bgTint: '#0d222e', lipstick: '#ff2e88',
  },
  horst: {
    skin: '#f0c4a4', skinShade: '#cf9877', hair: '#221b18', hairHi: '#52443e',
    hairStyle: 'slick', shirt: '#14151e', jacket: '#1e1922', jacketTrim: '#ffae34',
    glasses: true, bgTint: '#261a10',
  },
  pepe: {
    skin: '#e7b088', skinShade: '#c2855f', hair: '#2a1d17', hairHi: '#4d372c',
    hairStyle: 'beanie', shirt: '#a82c2c', jacket: '#3d2a20', jacketTrim: '#46ff8a',
    bgTint: '#12261b',
  },
  neil: {
    skin: '#e3a57d', skinShade: '#b77b54', hair: '#211612', hairHi: '#473128',
    hairStyle: 'bandana', shirt: '#d6a438', jacket: '#2c3d59', jacketTrim: '#ffae34',
    bgTint: '#1b2236',
  },
  julie: {
    skin: '#f7ccb0', skinShade: '#d6a082', hair: '#f4d36c', hairHi: '#fff4bd',
    hairStyle: 'beehive', shirt: '#ff96bd', jacket: '#d63e7a', jacketTrim: '#ffffff',
    bgTint: '#301024', lipstick: '#ff2e88',
  },
  gail: {
    skin: '#f5c6a8', skinShade: '#d29b7c', hair: '#c94a24', hairHi: '#f28055',
    hairStyle: 'curly', shirt: '#eef8ff', jacket: '#3098d8', jacketTrim: '#ffffff',
    bgTint: '#102842', lipstick: '#d62848',
  },
  mohawk_queen: {
    skin: '#f7c8ae', skinShade: '#d59a7d', hair: '#ff1f9b', hairHi: '#ff94d0',
    hairStyle: 'mohawk', shirt: '#1d0d26', jacket: '#290e38', jacketTrim: '#00f0ff',
    bgTint: '#240b30', lipstick: '#ff1f9b',
  },
  kafka_doorman: {
    skin: '#d8a07a', skinShade: '#ad7653', hair: '#14141c', hairHi: '#34364a',
    hairStyle: 'bald', shirt: '#12121a', jacket: '#1b1c2e', jacketTrim: '#2cf2ff',
    glasses: true, bgTint: '#0e1628',
  },
  june: {
    skin: '#ecd0be', skinShade: '#c4a08b', hair: '#3a2c38', hairHi: '#755c73',
    hairStyle: 'bob', shirt: '#d6dce8', jacket: '#4d3a4f', jacketTrim: '#ffae34',
    bgTint: '#241422', lipstick: '#c93858',
  },
  lloyd: {
    skin: '#f0c4a4', skinShade: '#c99374', hair: '#6b5542', hairHi: '#a3876f',
    hairStyle: 'parted', shirt: '#d8f0e0', jacket: '#3a4252', jacketTrim: '#46ff8a',
    glasses: true, tie: '#2f6e52', bgTint: '#0d2419',
  },
  cabbie: {
    skin: '#e8ad86', skinShade: '#bd805a', hair: '#1f1916', hairHi: '#453b35',
    hairStyle: 'cap', shirt: '#ffcf33', jacket: '#2b241d', jacketTrim: '#ffcf33',
    bgTint: '#29200e',
  },
  tom: {
    skin: '#edc0a0', skinShade: '#c49272', hair: '#4a3a30', hairHi: '#786254',
    hairStyle: 'slick', shirt: '#eef2f8', jacket: '#42282a', jacketTrim: '#ffae34',
    bgTint: '#261316',
  },
};

export function getPortraitSprite(
  id: PortraitId,
  blink: boolean,
  mouth: MouthState,
  mohawkCut = false,
  plastered = false
): HTMLCanvasElement | null {
  const key = `${id}|${blink ? 1 : 0}|${mouth}|${mohawkCut ? 1 : 0}|${plastered ? 1 : 0}`;
  const cached = portraitCache.get(key);
  if (cached) return cached;

  const look = PORTRAIT_LOOKS[id] || PORTRAIT_LOOKS.paul;
  const g = new PixelGrid(48, 48);

  // Diagonal dramatic SNES neon-noir portrait backdrop
  for (let y = 0; y < 48; y++) {
    for (let x = 0; x < 48; x++) {
      g.set(x, y, (x + y) % 6 < 2 ? 'B' : 'A');
    }
  }

  // Shoulders & Sculpted Jacket (y = 35..47)
  g.rect(6, 37, 36, 11, 'j');
  g.rect(6, 37, 10, 11, 'J');
  g.rect(32, 37, 10, 11, 'J');
  g.rect(9, 35, 30, 3, 'j');
  // Shirt collar & neck with anime cel shadow
  g.rect(17, 35, 14, 13, 'c');
  g.rect(19, 32, 10, 4, 'd');
  g.rect(21, 31, 6, 3, 's');
  // Crisp lapels
  g.rect(14, 36, 3, 12, 't');
  g.rect(31, 36, 3, 12, 't');
  if (look.tie) {
    g.rect(22, 36, 4, 12, 'r');
    g.rect(21, 36, 6, 3, 'r');
    g.rect(23, 39, 1, 8, 'L');
  }

  // Back hair silhouettes
  if (look.hairStyle === 'curly' && !mohawkCut) {
    g.rect(9, 10, 30, 26, 'h');
    g.rect(7, 15, 34, 19, 'h');
    g.rect(11, 8, 26, 5, 'H');
  } else if (look.hairStyle === 'bob' && !mohawkCut) {
    g.rect(10, 10, 28, 25, 'h');
    g.rect(8, 15, 32, 18, 'h');
  } else if (look.hairStyle === 'beehive' && !mohawkCut) {
    g.rect(12, 3, 24, 18, 'h');
    g.rect(15, 2, 18, 4, 'H');
    g.rect(11, 13, 26, 3, 't');
    g.rect(11, 16, 26, 18, 'h');
  }

  // Sculpted SNES Anime Face (x=14..33, y=12..33)
  g.rect(14, 14, 20, 16, 's');
  g.rect(15, 12, 18, 20, 's');
  g.rect(17, 31, 14, 3, 's');
  g.rect(19, 33, 10, 1, 'd');
  // 3-tone cheek, temple & jawline shadows + bright nose/cheekbone highlight!
  g.rect(14, 15, 3, 14, 'd');
  g.rect(15, 28, 4, 3, 'd');
  g.rect(28, 17, 3, 7, 'S');
  // Ears
  g.rect(12, 20, 2, 6, 'd');
  g.rect(34, 20, 2, 6, 's');

  // Front Hair / Hat Layer with SNES hair highlights
  if (mohawkCut && !plastered) {
    g.rect(21, 4, 6, 9, 'h');
    g.rect(22, 3, 4, 4, 'H');
    g.rect(14, 12, 7, 3, 'd');
    g.rect(27, 12, 7, 3, 'd');
  } else {
    switch (look.hairStyle) {
      case 'parted':
        g.rect(12, 8, 24, 7, 'h');
        g.rect(15, 6, 18, 3, 'h');
        g.rect(16, 8, 11, 2, 'H');
        g.rect(12, 14, 3, 7, 'h');
        g.rect(33, 14, 3, 6, 'h');
        break;
      case 'slick':
        g.rect(12, 8, 24, 6, 'h');
        g.rect(15, 6, 18, 3, 'H');
        g.rect(12, 13, 3, 6, 'h');
        g.rect(33, 13, 3, 6, 'h');
        break;
      case 'bob':
        g.rect(12, 8, 24, 6, 'h');
        g.rect(15, 9, 18, 2, 'H');
        g.rect(12, 14, 3, 17, 'h');
        g.rect(33, 14, 3, 17, 'h');
        break;
      case 'curly':
        g.rect(12, 8, 24, 6, 'h');
        g.rect(15, 9, 6, 2, 'H');
        g.rect(27, 9, 6, 2, 'H');
        break;
      case 'mohawk':
        g.rect(20, 1, 8, 12, 'h');
        g.rect(22, 0, 4, 6, 'H');
        g.rect(17, 6, 3, 6, 'h');
        g.rect(28, 6, 3, 6, 'h');
        break;
      case 'beanie':
        g.rect(12, 6, 24, 7, 'r');
        g.rect(15, 4, 18, 3, 'r');
        g.rect(12, 12, 24, 3, 'b');
        break;
      case 'cap':
        g.rect(12, 6, 24, 6, 'k');
        g.rect(10, 12, 28, 3, 'b');
        break;
      case 'bandana':
        g.rect(12, 11, 24, 4, 'r');
        g.rect(15, 8, 18, 3, 'h');
        break;
      case 'bald':
        g.rect(16, 10, 16, 3, 's');
        g.rect(20, 11, 6, 2, 'w');
        break;
      case 'beehive':
        g.rect(13, 11, 22, 3, 't');
        break;
    }
  }

  // Expressive Eyebrows
  g.rect(16, 17, 6, 1, 'k');
  g.rect(26, 17, 6, 1, 'k');

  // Detailed Anime/SNES Eyes (with glint & blink!)
  if (look.glasses && !plastered) {
    g.rect(15, 19, 9, 5, 'k');
    g.rect(24, 19, 9, 5, 'k');
    g.rect(22, 20, 4, 2, 'k');
    g.rect(17, 20, 3, 2, 'G');
    g.rect(26, 20, 3, 2, 'G');
  } else if (blink) {
    g.rect(16, 21, 6, 2, 'k');
    g.rect(26, 21, 6, 2, 'k');
  } else if (mouth === 'shock' || plastered) {
    g.rect(16, 19, 6, 5, 'w');
    g.rect(26, 19, 6, 5, 'w');
    g.rect(18, 20, 3, 3, 'k');
    g.rect(28, 20, 3, 3, 'k');
    g.set(18, 20, 'w');
    g.set(28, 20, 'w');
  } else {
    g.rect(16, 19, 6, 4, 'w');
    g.rect(26, 19, 6, 4, 'w');
    g.rect(16, 19, 6, 1, 'k'); // upper lash
    g.rect(26, 19, 6, 1, 'k');
    g.rect(18, 20, 3, 3, 'k');
    g.rect(28, 20, 3, 3, 'k');
    g.set(18, 20, 'w'); // anime eye catchlight!
    g.set(28, 20, 'w');
  }

  // Sculpted Nose
  g.rect(23, 23, 2, 3, 'd');
  g.set(24, 24, 'S');

  // Lip-Synced Mouth
  const lip = look.lipstick ? 'L' : 'k';
  if (mouth === 'open') {
    g.rect(20, 28, 8, 4, 'k');
    g.rect(21, 28, 6, 1, 'w');
    g.rect(21, 31, 6, 1, lip);
  } else if (mouth === 'half') {
    g.rect(20, 28, 8, 3, 'k');
    g.rect(21, 30, 6, 1, lip);
  } else if (mouth === 'shock') {
    g.rect(21, 28, 6, 4, 'k');
  } else if (mouth === 'smug') {
    g.rect(20, 29, 7, 1, lip);
    g.rect(27, 28, 2, 1, lip);
  } else {
    g.rect(20, 29, 8, 2, lip);
  }

  const colors: Record<string, string> = plastered
    ? {
        A: '#161b2e', B: '#1f2640', s: '#edf2fa', S: '#ffffff', d: '#c6d2e6',
        h: '#dce4f2', H: '#ffffff', w: '#ffffff', k: '#090a14', c: '#f7f9ff',
        j: '#e2eaf7', J: '#bcc8de', t: '#ffffff', r: '#d0d9eb', b: '#d0d9eb',
        G: '#2cf2ff', L: '#c6d2e6',
      }
    : {
        A: look.bgTint,
        B: tintHex(look.bgTint, 0.1),
        s: look.skin,
        S: tintHex(look.skin, 0.25),
        d: look.skinShade,
        h: look.hair,
        H: look.hairHi,
        w: '#ffffff',
        k: '#090a14',
        c: look.shirt,
        j: look.jacket,
        J: shadeHex(look.jacket, 0.65),
        t: look.jacketTrim,
        r: look.tie || '#d93232',
        b: '#ffcf56',
        G: '#2cf2ff',
        L: look.lipstick || '#9c3c4c',
      };

  const canvas = g.toCanvas(colors);
  if (canvas) {
    if (portraitCache.size > 400) portraitCache.clear();
    portraitCache.set(key, canvas);
  }
  return canvas;
}

export function drawPixelPortrait(
  ctx: CanvasRenderingContext2D,
  id: PortraitId,
  x: number,
  y: number,
  size: number,
  tick: number,
  talking: boolean,
  mood: 'normal' | 'shock' | 'smug' = 'normal',
  mohawkCut = false,
  plastered = false
): void {
  const blink = tick % 175 > 168;
  let mouth: MouthState = mood === 'shock' ? 'shock' : mood === 'smug' ? 'smug' : 'closed';
  if (talking) {
    const phase = Math.floor(tick / 5) % 4;
    mouth = phase === 0 ? 'open' : phase === 2 ? 'half' : 'closed';
  }
  const spr = getPortraitSprite(id, blink, mouth, mohawkCut, plastered);
  if (!spr) return;
  const prev = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(spr, Math.round(x), Math.round(y), Math.round(size), Math.round(size));
  ctx.imageSmoothingEnabled = prev;
}

export function getVehicleSprite(kind: 'checker_cab' | 'mister_softee', wheelFrame: number, windowOpen = false): HTMLCanvasElement | null {
  const key = `${kind}|${wheelFrame % 2}|${windowOpen ? 1 : 0}`;
  const cached = vehicleCache.get(key);
  if (cached) return cached;

  if (kind === 'checker_cab') {
    const g = new PixelGrid(60, 28);
    g.rect(25, 1, 10, 3, 'L');
    g.rect(14, 4, 30, 8, 'Y');
    g.rect(16, 4, 26, 2, 'y');
    g.rect(16, 6, 11, 5, 'W');
    g.rect(29, 6, 12, 5, 'W');
    g.rect(17, 7, 4, 1, 'G');
    g.rect(30, 7, 4, 1, 'G');
    g.rect(3, 12, 54, 11, 'Y');
    g.rect(3, 12, 54, 2, 'y');
    g.rect(3, 21, 54, 2, 'D');
    for (let x = 5; x < 54; x += 4) {
      g.rect(x, 16, 2, 2, 'k');
      g.rect(x + 2, 16, 2, 2, 'w');
    }
    g.rect(55, 14, 3, 4, 'L');
    g.rect(2, 14, 3, 5, 'R');
    g.rect(1, 20, 4, 2, 'S');
    g.rect(55, 20, 4, 2, 'S');
    for (const wx of [13, 45]) {
      g.rect(wx - 4, 19, 8, 8, 'k');
      g.rect(wx - 2, 21, 4, 4, 'S');
      g.set(wx + (wheelFrame % 2 === 0 ? -1 : 1), 22, 'k');
    }
    g.applyOutline('O');
    const c = g.toCanvas({
      O: '#090a14', Y: '#f5be18', y: '#ffe066', D: '#c79010', W: '#1c2b48',
      G: '#6ee7ff', k: '#11121a', w: '#ffffff', L: '#fff7c2', R: '#ff1e4d', S: '#aebbd6',
    });
    if (c) vehicleCache.set(key, c);
    return c;
  }

  const g = new PixelGrid(74, 48);
  g.rect(29, 1, 6, 3, 'w');
  g.rect(27, 4, 10, 4, 'w');
  g.rect(28, 8, 8, 4, 'C');
  g.rect(50, 8, 4, 4, wheelFrame % 2 === 0 ? 'P' : 'G');
  g.rect(3, 12, 68, 17, 'w');
  g.rect(3, 12, 68, 2, 'S');
  g.rect(3, 28, 68, 2, 'R');
  g.rect(3, 30, 68, 12, 'B');
  g.rect(3, 39, 68, 3, 'b');
  g.rect(14, 33, 34, 5, 'w');
  g.rect(16, 34, 30, 1, 'B');
  g.rect(16, 36, 24, 1, 'R');
  g.rect(56, 15, 13, 11, 'W');
  g.rect(58, 16, 5, 2, 'G');
  g.rect(15, 15, 28, 11, windowOpen ? 'E' : 'W');
  if (windowOpen) {
    g.rect(17, 17, 24, 7, 'k');
    g.rect(26, 17, 6, 4, 'H');
    g.rect(27, 19, 4, 4, 'F');
    g.set(29, 20, 'k');
  }
  g.rect(69, 32, 3, 5, 'L');
  g.rect(2, 32, 3, 6, 'R');
  for (const wx of [16, 57]) {
    g.rect(wx - 4, 38, 9, 9, 'k');
    g.rect(wx - 2, 40, 5, 5, 'S');
    g.set(wx + (wheelFrame % 2 === 0 ? -1 : 1), 42, 'k');
  }
  g.applyOutline('O');
  const c = g.toCanvas({
    O: '#090a14', w: '#f4f8ff', S: '#cfdcf0', C: '#e8a854', R: '#e62e4d',
    B: '#1e6ec8', b: '#124685', W: '#1b3556', E: '#46ff8a', G: '#2cf2ff',
    P: '#ff2e88', H: '#c94a24', F: '#f5c6a8', L: '#fff9d6', k: '#11121a',
  });
  if (c) vehicleCache.set(key, c);
  return c;
}

export function getPropSprite(kind: string, animFrame = 0): HTMLCanvasElement | null {
  const key = `${kind}|${kind === 'flame_barrel' ? animFrame % 2 : 0}`;
  const cached = propCache.get(key);
  if (cached) return cached;

  const patterns: Record<string, { rows: string[]; colors: Record<string, string> }> = {
    plaster_bagel: {
      rows: ['..OOOOO..', '.OwwwwwO.', 'OwwSSSwwO', 'OwS.O.SwO', 'OwwSSSwwO', '.OwwwwwO.', '..OOOOO..'],
      colors: { O: '#090a14', w: '#f5f9ff', S: '#cbd8eb' },
    },
    bagel_food: {
      rows: ['..OOOOO..', '.ObbBbbO.', 'ObBwwwBbO', 'Obw.O.wbO', 'ObBwwwBbO', '.ObbBbbO.', '..OOOOO..'],
      colors: { O: '#090a14', b: '#d89a4a', B: '#f2c178', w: '#ffffff' },
    },
    scream_sculpture: {
      rows: [
        '...OOOO...', '..OwwwwO..', '.OwOwwOwO.', '.OwwSSwwO.', 'OwwO..OwwO', 'OwSO..OSwO',
        'OwwO..OwwO', '.OwwOOwwO.', '.OwSSSSwO.', '..OwwwwO..', '..OwSSwO..', '...OOOO...',
      ],
      colors: { O: '#090a14', w: '#f2f6ff', S: '#c5d2e8' },
    },
    tropic_book: {
      rows: ['.OOOOOOOO.', 'OrrrrrrrrO', 'OrYYYYYYrO', 'OrrrrrrrrO', 'OwwwwwwwwO', '.OOOOOOOO.'],
      colors: { O: '#090a14', r: '#e83b56', Y: '#ffe58f', w: '#ffffff' },
    },
    clippers: {
      rows: ['OOOOOO..', 'OppppwOO', 'OppppwwO', 'OppppwOO', 'OOOOOO..'],
      colors: { O: '#090a14', p: '#ff2e88', w: '#d8e4ff' },
    },
    coaster_shuriken: {
      rows: ['..OOOO..', '.OppppO.', 'OpwwwwpO', 'OpwOOwpO', 'OpwwwwpO', '.OppppO.', '..OOOO..'],
      colors: { O: '#090a14', p: '#ff2e88', w: '#fff5d6' },
    },
    ice_bomb: {
      rows: ['..OOOO..', '.OccccO.', 'OccwwccO', '.OccccO.', '..ObbO..', '..ObbO..', '...OO...'],
      colors: { O: '#090a14', c: '#2cf2ff', w: '#ffffff', b: '#f2b866' },
    },
    coffee: {
      rows: ['OOOOOOOO', 'OwwwwwwO', '.ObbbbO.', '.OwwwwO.', '.ObwwbO.', '.ObbbbO.', '.ObbbbO.', '..OOOO..'],
      colors: { O: '#090a14', b: '#2d8cff', w: '#ffffff' },
    },
    diner_pie: {
      rows: ['....OO....', '...OppO...', '..OppppO..', '.OppppppO.', 'OYYYYYYYYO', 'OOOOOOOOOO'],
      colors: { O: '#090a14', p: '#ff5c8a', Y: '#ffe29a' },
    },
    coin_nickel: {
      rows: ['.OOOO.', 'OswssO', 'OssssO', '.OOOO.'],
      colors: { O: '#090a14', s: '#cfdbe8', w: '#ffffff' },
    },
    coin_quarter: {
      rows: ['..OOOO..', '.OYwYYO.', 'OYYYYYYO', 'OYyYYyYO', '.OYYYYO.', '..OOOO..'],
      colors: { O: '#090a14', Y: '#ffdd57', y: '#d9a420', w: '#ffffff' },
    },
    dollar_bill: {
      rows: ['OOOOOOOOOO', 'OggggggggO', 'OgGggggGgO', 'OggGggGggO', 'OggggggggO', 'OOOOOOOOOO'],
      colors: { O: '#090a14', g: '#46ff8a', G: '#145a32' },
    },
    bar_stool: {
      rows: ['OOOOOOOOOO', 'OrrrrrrrrO', 'OOOOOOOOOO', '.Os....sO.', '.Os....sO.', '.OssssssO.', '.Os....sO.', '.Os....sO.', '.Os....sO.', '.OO....OO.'],
      colors: { O: '#090a14', r: '#d62848', s: '#aab6cf' },
    },
    trash_can: {
      rows: ['OOOOOOOOOOOO', 'OssssssssssO', 'OOOOOOOOOOOO', '.OsSssSssSO.', '.OsSssSssSO.', '.OsSssSssSO.', '.OsSssSssSO.', '.OsSssSssSO.', '.OsSssSssSO.', '.OsSssSssSO.', '.OsSssSssSO.', '.OOOOOOOOOO.'],
      colors: { O: '#090a14', s: '#5a657d', S: '#8898b8' },
    },
    phone_booth: {
      rows: ['OOOOOOOOOOOO', 'OccccccccccO', 'OcbcbcbcbcbO', 'ObbbbbbbbbbO', 'ObGGGGGGGGbO', 'ObGGGGGGGGbO', 'ObGGkkkkGGbO', 'ObGGkkkkGGbO', 'ObGGkkkkGGbO', 'ObGGGGGGGGbO', 'ObGGGGGGGGbO', 'ObbbbbbbbbbO', 'ObbbbbbbbbbO', 'ObbbbbbbbbbO', 'ObbbbbbbbbbO', 'OOOOOOOOOOOO'],
      colors: { O: '#090a14', c: '#2cf2ff', b: '#223861', G: '#3c7a99', k: '#0e111a' },
    },
    amp_stack: {
      rows: ['OOOOOOOOOOOOOO', 'OppppppppppppO', 'OddddddddddddO', 'OddddSSSSddddO', 'OddSSddddSSddO', 'OddSddOOddSddO', 'OddSddOOddSddO', 'OddSSddddSSddO', 'OddddSSSSddddO', 'OddddddddddddO', 'OddddddddddddO', 'OOOOOOOOOOOOOO'],
      colors: { O: '#090a14', p: '#ff2e88', d: '#241e2e', S: '#685c85' },
    },
    flame_barrel: {
      rows:
        animFrame % 2 === 0
          ? ['...O....O...', '..OfO..OfO..', '.OfYOffOfYO.', '.OfYYYYYYfO.', 'OOOOOOOOOOOO', 'ObbbbbbbbbbO', 'ObBBBBBBBBbO', 'ObbbbbbbbbbO', 'ObBBBBBBBBbO', 'ObbbbbbbbbbO', 'ObbbbbbbbbbO', 'OOOOOOOOOOOO']
          : ['....O..O....', '...OfOOfO...', '..OfYYYYfO..', '.OfYYffYYfO.', 'OOOOOOOOOOOO', 'ObbbbbbbbbbO', 'ObBBBBBBBBbO', 'ObbbbbbbbbbO', 'ObBBBBBBBBbO', 'ObbbbbbbbbbO', 'ObbbbbbbbbbO', 'OOOOOOOOOOOO'],
      colors: { O: '#090a14', f: '#ff5228', Y: '#ffe55c', b: '#472622', B: '#6e3b33' },
    },
  };

  const def = patterns[kind];
  if (!def) return null;
  const h = def.rows.length;
  const w = def.rows[0].length;
  const g = new PixelGrid(w, h);
  g.stamp(0, 0, def.rows);
  const canvas = g.toCanvas(def.colors);
  if (canvas) propCache.set(key, canvas);
  return canvas;
}
