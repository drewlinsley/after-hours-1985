/**
 * Authentic 8-Bit / 16-Bit Pixel-Matrix Sprite Atlas for AFTER HOURS (1985).
 * River City Ransom × Double Dragon × Ninja Gaiden pixel-art sprites,
 * 32×32 animated talking/blinking character bust portraits, pixel vehicles, and pixel props.
 * Zero vector circles/ovals or stick-figure limbs — pure crisp pixel matrices with 1px ink outlines!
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

const SPRITE_W = 26;
const SPRITE_H = 34;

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

/** Darken a #rrggbb hex color by factor (0..1) for crisp 3-tone 8-bit shading */
export function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

/** Lighten a #rrggbb hex color toward white for pixel hair highlights */
export function tintHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) + (255 - parseInt(clean.slice(0, 2), 16)) * amount));
  const g = Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) + (255 - parseInt(clean.slice(2, 4), 16)) * amount));
  const b = Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) + (255 - parseInt(clean.slice(4, 6), 16)) * amount));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

/**
 * Pixel-buffer builder for crisp 1px pixel art with automatic 1px #090a14 ink outline pass!
 * Using a mutable char grid lets us author clean anatomical pixel sprites (heads, torsos,
 * limbs, hair, coats, clippers, faces) with guaranteed 8-bit pixel crispness and zero circles.
 */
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

  get(x: number, y: number): string {
    if (x < 0 || x >= this.w || y < 0 || y >= this.h) return '.';
    return this.cells[y * this.w + x];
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

  /** Stamp an ASCII pixel art block (rows of single chars, '.' = skip) */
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

  /** Draw a thick pixel line (Bresenham) for crisp jointed pixel arms/legs */
  pixelLine(x0: number, y0: number, x1: number, y1: number, ch: string, thick = 2, shadeCh?: string): void {
    let ix0 = Math.round(x0);
    let iy0 = Math.round(y0);
    const ix1 = Math.round(x1);
    const iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0);
    const dy = Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1;
    const sy = iy0 < iy1 ? 1 : -1;
    let err = dx - dy;

    while (true) {
      if (thick === 1) {
        this.set(ix0, iy0, ch);
      } else if (thick === 2) {
        this.set(ix0, iy0, shadeCh ?? ch);
        this.set(ix0 + 1, iy0, ch);
        this.set(ix0, iy0 + 1, shadeCh ?? ch);
        this.set(ix0 + 1, iy0 + 1, ch);
      } else {
        this.set(ix0 - 1, iy0, shadeCh ?? ch);
        this.set(ix0, iy0, ch);
        this.set(ix0 + 1, iy0, ch);
        this.set(ix0 - 1, iy0 + 1, shadeCh ?? ch);
        this.set(ix0, iy0 + 1, ch);
        this.set(ix0 + 1, iy0 + 1, ch);
      }
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = err * 2;
      if (e2 > -dy) {
        err -= dy;
        ix0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        iy0 += sy;
      }
    }
  }

  /** Add classic NES/SNES 1px dark outline 'O' on empty pixels orthogonally bordering solid pixels */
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
            if (nc !== '.' && nc !== outlineChar && nc !== 'Z') {
              this.cells[y * this.w + x] = outlineChar;
              break;
            }
          }
        }
      }
    }
  }

  /** Render grid to an offscreen canvas using the color map */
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
  // Coordinates in 26x34 sprite space (center X = 13, floor Y = 33)
  headX: number;
  headY: number;
  torsoX: number;
  torsoY: number;
  torsoLean: number; // pixel shift of top of torso
  tieShift: number;
  // Legs: hip -> knee -> foot
  bHip: [number, number];
  bKnee: [number, number];
  bFoot: [number, number];
  fHip: [number, number];
  fKnee: [number, number];
  fFoot: [number, number];
  // Arms: shoulder -> elbow -> hand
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
    headX: 9, headY: 4, torsoX: 9, torsoY: 13, torsoLean: 0, tieShift: 0,
    bHip: [10, 22], bKnee: [10, 27], bFoot: [9, 31],
    fHip: [14, 22], fKnee: [15, 27], fFoot: [15, 31],
    bSh: [15, 14], bEl: [17, 17], bHd: [19, 15],
    fSh: [10, 14], fEl: [9, 18], fHd: [13, 17],
  },
  idle1: {
    headX: 9, headY: 5, torsoX: 9, torsoY: 14, torsoLean: 0, tieShift: 1,
    bHip: [10, 23], bKnee: [9, 27], bFoot: [9, 31],
    fHip: [14, 23], fKnee: [15, 27], fFoot: [15, 31],
    bSh: [15, 15], bEl: [18, 18], bHd: [20, 16],
    fSh: [10, 15], fEl: [9, 19], fHd: [13, 18],
  },
  // Genuine 6-frame forward-stride walk cycle (knees clearly bending forward!)
  walk0: {
    headX: 10, headY: 4, torsoX: 10, torsoY: 13, torsoLean: 1, tieShift: -1,
    bHip: [11, 22], bKnee: [9, 27], bFoot: [6, 31],
    fHip: [14, 22], fKnee: [17, 26], fFoot: [18, 31],
    bSh: [15, 14], bEl: [17, 18], bHd: [19, 19],
    fSh: [10, 14], fEl: [8, 18], fHd: [7, 20],
  },
  walk1: {
    headX: 10, headY: 5, torsoX: 10, torsoY: 14, torsoLean: 1, tieShift: -1,
    bHip: [11, 23], bKnee: [10, 27], bFoot: [8, 31],
    fHip: [14, 23], fKnee: [16, 27], fFoot: [16, 31],
    bSh: [15, 15], bEl: [16, 19], bHd: [17, 20],
    fSh: [10, 15], fEl: [9, 19], fHd: [9, 21],
  },
  walk2: {
    headX: 10, headY: 4, torsoX: 10, torsoY: 13, torsoLean: 1, tieShift: 0,
    bHip: [11, 22], bKnee: [14, 26], bFoot: [12, 30],
    fHip: [13, 22], fKnee: [13, 27], fFoot: [12, 31],
    bSh: [14, 14], bEl: [13, 18], bHd: [12, 20],
    fSh: [11, 14], fEl: [12, 18], fHd: [15, 19],
  },
  walk3: {
    headX: 10, headY: 4, torsoX: 10, torsoY: 13, torsoLean: 1, tieShift: -1,
    bHip: [13, 22], bKnee: [17, 26], bFoot: [18, 31],
    fHip: [11, 22], fKnee: [9, 27], fFoot: [6, 31],
    bSh: [14, 14], bEl: [11, 18], bHd: [9, 20],
    fSh: [11, 14], fEl: [14, 18], fHd: [18, 17],
  },
  walk4: {
    headX: 10, headY: 5, torsoX: 10, torsoY: 14, torsoLean: 1, tieShift: -1,
    bHip: [13, 23], bKnee: [15, 27], bFoot: [16, 31],
    fHip: [11, 23], fKnee: [10, 27], fFoot: [8, 31],
    bSh: [14, 15], bEl: [12, 19], bHd: [11, 21],
    fSh: [11, 15], fEl: [13, 19], fHd: [16, 19],
  },
  walk5: {
    headX: 10, headY: 4, torsoX: 10, torsoY: 13, torsoLean: 1, tieShift: 0,
    bHip: [12, 22], bKnee: [12, 27], bFoot: [12, 31],
    fHip: [12, 22], fKnee: [15, 26], fFoot: [14, 30],
    bSh: [14, 14], bEl: [15, 18], bHd: [16, 19],
    fSh: [10, 14], fEl: [10, 18], fHd: [11, 20],
  },
  run0: {
    headX: 12, headY: 5, torsoX: 10, torsoY: 14, torsoLean: 2, tieShift: -2,
    bHip: [10, 22], bKnee: [7, 26], bFoot: [3, 29],
    fHip: [14, 22], fKnee: [18, 25], fFoot: [19, 30],
    bSh: [15, 14], bEl: [19, 16], bHd: [21, 14],
    fSh: [10, 14], fEl: [7, 17], fHd: [5, 19],
  },
  run1: {
    headX: 12, headY: 4, torsoX: 10, torsoY: 13, torsoLean: 2, tieShift: -2,
    bHip: [11, 22], bKnee: [12, 26], bFoot: [10, 31],
    fHip: [13, 22], fKnee: [16, 26], fFoot: [15, 31],
    bSh: [15, 14], bEl: [16, 18], bHd: [17, 18],
    fSh: [10, 14], fEl: [10, 18], fHd: [12, 19],
  },
  run2: {
    headX: 12, headY: 5, torsoX: 10, torsoY: 14, torsoLean: 2, tieShift: -2,
    bHip: [13, 22], bKnee: [18, 25], bFoot: [19, 30],
    fHip: [10, 22], fKnee: [7, 26], fFoot: [3, 29],
    bSh: [14, 14], bEl: [10, 18], bHd: [7, 19],
    fSh: [11, 14], fEl: [15, 17], fHd: [20, 15],
  },
  run3: {
    headX: 12, headY: 4, torsoX: 10, torsoY: 13, torsoLean: 2, tieShift: -2,
    bHip: [12, 22], bKnee: [15, 26], bFoot: [13, 30],
    fHip: [11, 22], fKnee: [11, 27], fFoot: [10, 31],
    bSh: [14, 14], bEl: [13, 18], bHd: [12, 19],
    fSh: [10, 14], fEl: [12, 18], fHd: [15, 18],
  },
  attack1: {
    // Snappy extending jab!
    headX: 11, headY: 4, torsoX: 10, torsoY: 13, torsoLean: 1, tieShift: -1,
    bHip: [10, 22], bKnee: [8, 27], bFoot: [6, 31],
    fHip: [14, 22], fKnee: [16, 27], fFoot: [17, 31],
    bSh: [14, 14], bEl: [10, 17], bHd: [9, 16],
    fSh: [13, 14], fEl: [18, 14], fHd: [23, 14],
  },
  attack2: {
    // Heavy right cross lunge!
    headX: 12, headY: 5, torsoX: 11, torsoY: 14, torsoLean: 2, tieShift: -2,
    bHip: [10, 22], bKnee: [7, 27], bFoot: [5, 31],
    fHip: [15, 22], fKnee: [18, 26], fFoot: [19, 31],
    bSh: [13, 15], bEl: [18, 15], bHd: [24, 15],
    fSh: [10, 15], fEl: [7, 18], fHd: [7, 16],
  },
  attack3: {
    // High Double Dragon snap kick!
    headX: 8, headY: 5, torsoX: 8, torsoY: 14, torsoLean: -1, tieShift: 1,
    bHip: [10, 22], bKnee: [9, 27], bFoot: [8, 31],
    fHip: [13, 22], fKnee: [18, 20], fFoot: [23, 17],
    bSh: [12, 15], bEl: [15, 17], bHd: [17, 15],
    fSh: [8, 15], fEl: [5, 18], fHd: [4, 16],
  },
  attack4: {
    // Rising Shoryuken Uppercut!
    headX: 11, headY: 3, torsoX: 10, torsoY: 12, torsoLean: 1, tieShift: -1,
    bHip: [10, 21], bKnee: [9, 26], bFoot: [7, 31],
    fHip: [14, 21], fKnee: [17, 25], fFoot: [16, 30],
    bSh: [13, 13], bEl: [10, 17], bHd: [8, 18],
    fSh: [13, 13], fEl: [18, 10], fHd: [20, 4],
  },
  runAttack: {
    // Flying shoulder/elbow dash slam!
    headX: 13, headY: 5, torsoX: 11, torsoY: 14, torsoLean: 3, tieShift: -3,
    bHip: [9, 22], bKnee: [6, 26], bFoot: [3, 29],
    fHip: [14, 22], fKnee: [19, 24], fFoot: [17, 29],
    bSh: [14, 14], bEl: [10, 17], bHd: [6, 17],
    fSh: [14, 14], fEl: [20, 14], fHd: [23, 12],
  },
  jump: {
    headX: 10, headY: 3, torsoX: 10, torsoY: 12, torsoLean: 1, tieShift: -1,
    bHip: [10, 20], bKnee: [13, 24], bFoot: [10, 28],
    fHip: [13, 20], fKnee: [17, 23], fFoot: [15, 27],
    bSh: [14, 13], bEl: [17, 11], bHd: [19, 9],
    fSh: [9, 13], fEl: [7, 16], fHd: [6, 14],
  },
  jumpKick: {
    // Classic flying arcade jump kick!
    headX: 7, headY: 4, torsoX: 7, torsoY: 13, torsoLean: -2, tieShift: 1,
    bHip: [9, 21], bKnee: [11, 25], bFoot: [8, 28],
    fHip: [12, 21], fKnee: [18, 22], fFoot: [23, 22],
    bSh: [12, 14], bEl: [15, 16], bHd: [18, 14],
    fSh: [7, 14], fEl: [4, 16], fHd: [3, 13],
  },
  grabHold: {
    headX: 11, headY: 4, torsoX: 10, torsoY: 13, torsoLean: 1, tieShift: 0,
    bHip: [10, 22], bKnee: [9, 27], bFoot: [8, 31],
    fHip: [14, 22], fKnee: [16, 27], fFoot: [16, 31],
    bSh: [14, 14], bEl: [18, 15], bHd: [22, 14],
    fSh: [12, 15], fEl: [17, 17], fHd: [22, 16],
  },
  throw: {
    headX: 11, headY: 5, torsoX: 10, torsoY: 14, torsoLean: 2, tieShift: -2,
    bHip: [10, 22], bKnee: [8, 27], bFoot: [6, 31],
    fHip: [14, 22], fKnee: [17, 27], fFoot: [18, 31],
    bSh: [14, 14], bEl: [18, 12], bHd: [22, 9],
    fSh: [12, 14], fEl: [16, 11], fHd: [21, 8],
  },
  special: {
    // Spinning Panic Cyclone arms wide!
    headX: 9, headY: 4, torsoX: 9, torsoY: 13, torsoLean: 0, tieShift: 2,
    bHip: [10, 22], bKnee: [7, 27], bFoot: [5, 31],
    fHip: [14, 22], fKnee: [17, 27], fFoot: [19, 31],
    bSh: [15, 14], bEl: [19, 14], bHd: [23, 13],
    fSh: [9, 14], fEl: [5, 14], fHd: [2, 13],
  },
  windup: {
    // Coiled-back danger telegraph!
    headX: 8, headY: 5, torsoX: 8, torsoY: 14, torsoLean: -1, tieShift: 1,
    bHip: [10, 22], bKnee: [8, 27], bFoot: [6, 31],
    fHip: [14, 22], fKnee: [17, 27], fFoot: [18, 31],
    bSh: [13, 15], bEl: [17, 16], bHd: [20, 15],
    fSh: [9, 15], fEl: [5, 16], fHd: [3, 13],
  },
  hurt: {
    headX: 7, headY: 5, torsoX: 8, torsoY: 14, torsoLean: -2, tieShift: 2,
    bHip: [10, 22], bKnee: [9, 27], bFoot: [8, 31],
    fHip: [14, 22], fKnee: [16, 27], fFoot: [16, 31],
    bSh: [13, 15], bEl: [16, 12], bHd: [19, 10],
    fSh: [8, 15], fEl: [5, 13], fHd: [4, 10],
  },
  knockdown: {
    headX: 4, headY: 12, torsoX: 8, torsoY: 17, torsoLean: -3, tieShift: 2,
    bHip: [13, 21], bKnee: [17, 18], bFoot: [21, 15],
    fHip: [14, 23], fKnee: [19, 22], fFoot: [23, 19],
    bSh: [10, 17], bEl: [8, 13], bHd: [6, 10],
    fSh: [11, 20], fEl: [14, 16], fHd: [17, 13],
  },
  ko: {
    headX: 2, headY: 22, torsoX: 8, torsoY: 24, torsoLean: 0, tieShift: 0,
    bHip: [14, 26], bKnee: [18, 27], bFoot: [22, 28],
    fHip: [14, 28], fKnee: [18, 29], fFoot: [23, 30],
    bSh: [10, 24], bEl: [8, 22], bHd: [6, 21],
    fSh: [10, 27], fEl: [12, 30], fHd: [15, 31],
    horizontal: true,
  },
  victory: {
    headX: 9, headY: 4, torsoX: 9, torsoY: 13, torsoLean: 0, tieShift: 0,
    bHip: [10, 22], bKnee: [9, 27], bFoot: [8, 31],
    fHip: [14, 22], fKnee: [15, 27], fFoot: [16, 31],
    bSh: [15, 14], bEl: [18, 10], bHd: [19, 5],
    fSh: [9, 14], fEl: [6, 10], fHd: [5, 5],
  },
};

function drawPixelHeadOnGrid(
  g: PixelGrid,
  hx: number,
  hy: number,
  hairStyle: HairStyle,
  expr: FaceExpression,
  mohawkCut: boolean,
  glasses: boolean,
  plastered: boolean
): void {
  // 8x8 sculpted pixel-art head with jaw taper & 3-tone cheek shade!
  const faceTemplate = [
    '.dddddd.',
    'ddssssss',
    'ddssssss',
    'ddssssss',
    'ddssssss',
    'ddssssss',
    '.dsssss.',
    '..dsss..',
  ];
  g.stamp(hx, hy, faceTemplate);

  // Subtle pixel skin highlight on forehead/nose bridge (keep rim tint strictly on jacket edge!)
  g.set(hx + 6, hy + 1, 's');

  // Hair / Hat Pixel Templates (every single movie character immediately recognizable!)
  if (mohawkCut && !plastered) {
    // Paul's hilariously shaved Club Berlin half-mohawk!
    g.stamp(hx, hy - 3, [
      '...h....',
      '..hHh...',
      '..hhh...',
      '.ddhhh..',
    ]);
  } else {
    switch (hairStyle) {
      case 'parted':
        g.stamp(hx - 1, hy - 2, [
          '..hHHhh..',
          '.hhhHHhh.',
          '.hhh..hh.',
          '.hh......',
          '.h.......',
        ]);
        break;
      case 'bob':
        g.stamp(hx - 1, hy - 2, [
          '..hHHhh..',
          '.hhhhHhh.',
          '.hh...hh.',
          '.hh....h.',
          '.hh......',
          '.hh......',
          '.hh......',
        ]);
        break;
      case 'slick':
        g.stamp(hx - 1, hy - 2, [
          '.hhhhHHh.',
          '.hhHHhhh.',
          '.hh......',
        ]);
        break;
      case 'mohawk':
        g.stamp(hx - 1, hy - 5, [
          '....H....',
          '...hHh...',
          '..hhHhh..',
          '.hh.h.hh.',
          '..hhHhh..',
          '..hhhh...',
        ]);
        break;
      case 'beehive':
        g.stamp(hx - 1, hy - 5, [
          '..hHHhh..',
          '.hhHHHhh.',
          '.hhhhhhh.',
          '.ttttttt.',
          '.hh...hh.',
          '.h.......',
        ]);
        break;
      case 'curly':
        g.stamp(hx - 2, hy - 3, [
          '..hhHhh...',
          '.hhHHHhh..',
          '.hh...hhh.',
          '.hh....hh.',
          '.hh.......',
          '.h........',
        ]);
        break;
      case 'beanie':
        g.stamp(hx - 1, hy - 3, [
          '..ttttt..',
          '.tTTTTTt.',
          '.ttttttt.',
          '.bbbbbbb.',
        ]);
        break;
      case 'cap':
        g.stamp(hx - 1, hy - 2, [
          '..kkkkk..',
          '.kkkkkkk.',
          '.kkkkbbbb',
        ]);
        break;
      case 'bandana':
        g.stamp(hx - 2, hy - 1, [
          '..tttttttt',
          '.ttttttttt',
          'tt........',
          't.........',
        ]);
        break;
      case 'bald':
        // Gleaming scalp highlight!
        g.set(hx + 2, hy, 'w');
        g.set(hx + 3, hy, 'w');
        break;
    }
  }

  // Expressive Pixel Eyes & Mouth (River City Ransom charm!)
  if (glasses && !plastered) {
    g.rect(hx + 3, hy + 2, 5, 2, 'k');
    g.set(hx + 4, hy + 2, 'G'); // cyan lens glint
    g.set(hx + 6, hy + 2, 'G');
  } else if (expr === 'ko') {
    g.set(hx + 4, hy + 2, 'k');
    g.set(hx + 6, hy + 2, 'k');
    g.set(hx + 5, hy + 3, 'k');
    g.set(hx + 4, hy + 4, 'k');
    g.set(hx + 6, hy + 4, 'k');
  } else if (expr === 'panic' || expr === 'scream' || plastered) {
    // Classic wide-eyed Griffin Dunne panic stare!
    g.rect(hx + 4, hy + 2, 3, 3, 'w');
    g.set(hx + 5, hy + 3, 'k');
  } else {
    g.rect(hx + 4, hy + 2, 3, 2, 'w');
    g.set(hx + 6, hy + 3, 'k');
    if (expr === 'fierce') {
      g.rect(hx + 3, hy + 1, 4, 1, 'k'); // furrowed brow
    }
  }

  // Pixel Mouth
  if (expr === 'scream' || expr === 'hurt') {
    g.rect(hx + 4, hy + 5, 3, 2, 'k');
  } else if (expr === 'fierce') {
    g.rect(hx + 4, hy + 5, 3, 1, 'w');
  } else if (expr === 'smug') {
    g.rect(hx + 4, hy + 5, 3, 1, 'k');
    g.set(hx + 7, hy + 4, 'k');
  } else {
    g.rect(hx + 5, hy + 5, 2, 1, 'k');
  }
}

export function getFighterSprite(spec: FighterSpriteSpec): HTMLCanvasElement | null {
  const cached = spriteCache.get(spec.cacheKey);
  if (cached) return cached;

  const sk = POSE_TABLE[spec.pose] || POSE_TABLE.idle0;
  const g = new PixelGrid(SPRITE_W, SPRITE_H);

  // 1. Back Arm
  g.pixelLine(sk.bSh[0], sk.bSh[1], sk.bEl[0], sk.bEl[1], 'J', 2, 'J');
  g.pixelLine(sk.bEl[0], sk.bEl[1], sk.bHd[0], sk.bHd[1], 'J', 2, 'J');
  g.rect(sk.bHd[0] - 1, sk.bHd[1] - 1, 3, 3, 'd');

  // 2. Back Leg + Shoe
  g.pixelLine(sk.bHip[0], sk.bHip[1], sk.bKnee[0], sk.bKnee[1], 'P', 2, 'P');
  g.pixelLine(sk.bKnee[0], sk.bKnee[1], sk.bFoot[0], sk.bFoot[1], 'P', 2, 'P');
  g.rect(sk.bFoot[0] - 1, sk.bFoot[1], 4, 2, 'f');
  g.set(sk.bFoot[0] + 2, sk.bFoot[1], 'F');

  // 3. Optional Trench Coat Tail (Horst, Kafka Doorman, Gunman)
  if (spec.hasCoat && !sk.horizontal) {
    for (let cy = 0; cy < 7; cy++) {
      g.rect(sk.torsoX - 1 - Math.floor(cy / 3), sk.torsoY + 8 + cy, 6, 1, cy % 2 === 0 ? 'J' : 'j');
    }
  }

  // 4. Front Leg + Shoe
  g.pixelLine(sk.fHip[0], sk.fHip[1], sk.fKnee[0], sk.fKnee[1], 'p', 2, 'P');
  g.pixelLine(sk.fKnee[0], sk.fKnee[1], sk.fFoot[0], sk.fFoot[1], 'p', 2, 'P');
  g.rect(sk.fFoot[0] - 1, sk.fFoot[1], 4, 2, 'f');
  g.set(sk.fFoot[0] + 2, sk.fFoot[1], 'F');

  // 5. Sculpted Pixel Torso (jacket, 3-tone shade, popped collar shirt V, belt + buckle, tie, rim-light!)
  if (sk.horizontal) {
    // KO'd flat torso
    g.rect(sk.torsoX, sk.torsoY, 8, 5, 'j');
    g.rect(sk.torsoX + 1, sk.torsoY + 1, 5, 2, 'c');
    g.rect(sk.torsoX + 6, sk.torsoY, 2, 5, 'k');
  } else {
    for (let row = 0; row < 10; row++) {
      const shift = Math.round(((9 - row) / 9) * sk.torsoLean);
      const tx = sk.torsoX + shift;
      const ty = sk.torsoY + row;
      const w = row < 3 ? 8 : row < 7 ? 7 : 6;
      // Shaded back half + lit front half
      g.rect(tx, ty, 3, 1, 'J');
      g.rect(tx + 3, ty, w - 3, 1, 'j');
      // Shirt V-insert down chest
      if (row >= 0 && row <= 6) {
        const vw = Math.max(1, 3 - Math.floor(row / 3));
        g.rect(tx + 4, ty, vw, 1, 'c');
      }
      // Jacket trim + Akira rim highlight along front edge
      if (row >= 1 && row <= 7) {
        g.set(tx + w - 1, ty, 't');
        if (row % 2 === 1) g.set(tx + w, ty, 'R');
      }
    }
    // Belt + gold buckle
    g.rect(sk.torsoX, sk.torsoY + 8, 6, 2, 'k');
    g.rect(sk.torsoX + 3, sk.torsoY + 8, 2, 1, 'b');

    // Paul's iconic loosened swinging red tie!
    if (spec.palette.tieColor) {
      const tieX = sk.torsoX + 5 + Math.round(sk.torsoLean * 0.7);
      for (let ty = 0; ty < 6; ty++) {
        const sway = Math.round((ty / 5) * sk.tieShift);
        g.set(tieX + sway, sk.torsoY + 1 + ty, 'r');
      }
    }
  }

  // 6. Sculpted Pixel Head + Hair + Face Expression!
  drawPixelHeadOnGrid(
    g,
    sk.headX,
    sk.headY,
    spec.hairStyle,
    spec.expression,
    spec.mohawkCut,
    spec.glasses,
    spec.plastered
  );

  // 7. Front Arm + Fist
  g.pixelLine(sk.fSh[0], sk.fSh[1], sk.fEl[0], sk.fEl[1], 'j', 2, 'J');
  g.pixelLine(sk.fEl[0], sk.fEl[1], sk.fHd[0], sk.fHd[1], 'j', 2, 'J');
  g.rect(sk.fHd[0] - 1, sk.fHd[1] - 1, 3, 3, 's');
  g.set(sk.fHd[0] - 1, sk.fHd[1] + 1, 'd');

  // Optional Buzzing Electric Hair Clippers for Mohawk Night punks!
  if (spec.hasClippers && !spec.plastered) {
    const cx = sk.fHd[0] + 1;
    const cy = sk.fHd[1] - 1;
    g.rect(cx, cy, 4, 3, 'k');
    g.rect(cx + 1, cy + 1, 2, 1, 't');
    g.rect(cx + 4, cy, 2, 3, 'w');
    if (spec.sparkPhase === 1) {
      g.set(cx + 5, cy - 1, 'G');
      g.set(cx + 5, cy + 3, 'G');
    }
  }

  // Apply crisp 1px #090a14 NES/SNES outline!
  g.applyOutline('O');

  const pal = spec.palette;
  const colorMap: Record<string, string> = spec.flashWhite
    ? {
        O: '#ffae34',
        s: '#ffffff',
        d: '#ffe8cc',
        h: '#ffffff',
        H: '#ffffff',
        w: '#ffffff',
        k: '#ffffff',
        c: '#ffffff',
        j: '#ffffff',
        J: '#ffe8cc',
        t: '#ffffff',
        T: '#ffffff',
        r: '#ffffff',
        b: '#ffffff',
        p: '#ffffff',
        P: '#ffe8cc',
        f: '#ffffff',
        F: '#ffffff',
        G: '#ffffff',
        R: '#ffffff',
      }
    : {
        O: '#090a14',
        s: pal.skin,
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
        F: tintHex(pal.shoes, 0.3),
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
 * 32×32 Animated Ninja Gaiden / River City Ransom Character Bust Portraits!
 * Supports blinking eyes and real lip-sync mouth frames!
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
    skin: '#f6c8a8', skinShade: '#d59a78', hair: '#4a2b1c', hairHi: '#784a32',
    hairStyle: 'parted', shirt: '#eef3ff', jacket: '#252b44', jacketTrim: '#3d466b',
    tie: '#e6224d', bgTint: '#121833',
  },
  marcy: {
    skin: '#f7ceb4', skinShade: '#d8a384', hair: '#c79652', hairHi: '#f0cb84',
    hairStyle: 'curly', shirt: '#1c1824', jacket: '#2b1e36', jacketTrim: '#ff70a6',
    bgTint: '#2b1026', lipstick: '#e83b68',
  },
  kiki: {
    skin: '#f4c6a8', skinShade: '#d2987a', hair: '#151521', hairHi: '#3a3c5c',
    hairStyle: 'bob', shirt: '#f2f2f8', jacket: '#1b1724', jacketTrim: '#2cf2ff',
    bgTint: '#0d222e', lipstick: '#ff2e88',
  },
  horst: {
    skin: '#f0c4a4', skinShade: '#cf9877', hair: '#221b18', hairHi: '#4a3d38',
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
    skin: '#f7ccb0', skinShade: '#d6a082', hair: '#f4d36c', hairHi: '#fff0ad',
    hairStyle: 'beehive', shirt: '#ff96bd', jacket: '#d63e7a', jacketTrim: '#ffffff',
    bgTint: '#301024', lipstick: '#ff2e88',
  },
  gail: {
    skin: '#f5c6a8', skinShade: '#d29b7c', hair: '#c94a24', hairHi: '#f0764a',
    hairStyle: 'curly', shirt: '#eef8ff', jacket: '#3098d8', jacketTrim: '#ffffff',
    bgTint: '#102842', lipstick: '#d62848',
  },
  mohawk_queen: {
    skin: '#f7c8ae', skinShade: '#d59a7d', hair: '#ff1f9b', hairHi: '#ff85c8',
    hairStyle: 'mohawk', shirt: '#1d0d26', jacket: '#290e38', jacketTrim: '#00f0ff',
    bgTint: '#240b30', lipstick: '#ff1f9b',
  },
  kafka_doorman: {
    skin: '#d8a07a', skinShade: '#ad7653', hair: '#14141c', hairHi: '#34364a',
    hairStyle: 'bald', shirt: '#12121a', jacket: '#1b1c2e', jacketTrim: '#2cf2ff',
    glasses: true, bgTint: '#0e1628',
  },
  june: {
    skin: '#ecd0be', skinShade: '#c4a08b', hair: '#3a2c38', hairHi: '#6b5369',
    hairStyle: 'bob', shirt: '#d6dce8', jacket: '#4d3a4f', jacketTrim: '#ffae34',
    bgTint: '#241422', lipstick: '#c93858',
  },
  lloyd: {
    skin: '#f0c4a4', skinShade: '#c99374', hair: '#6b5542', hairHi: '#967c66',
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
  const g = new PixelGrid(32, 32);

  // Subtle 8-bit dithered portrait background
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      g.set(x, y, (x + y) % 4 === 0 ? 'B' : 'A');
    }
  }

  // Shoulders & Jacket (y = 22..31)
  g.rect(4, 24, 24, 8, 'j');
  g.rect(4, 24, 6, 8, 'J');
  g.rect(22, 24, 6, 8, 'J');
  g.rect(6, 23, 20, 2, 'j');
  // Shirt V + Collar
  g.rect(11, 23, 10, 9, 'c');
  g.rect(12, 22, 8, 2, 'd'); // neck
  g.rect(13, 21, 6, 2, 's');
  // Jacket lapels
  g.rect(9, 24, 2, 8, 't');
  g.rect(21, 24, 2, 8, 't');
  // Tie if present
  if (look.tie) {
    g.rect(15, 24, 2, 8, 'r');
    g.rect(14, 24, 4, 2, 'r');
  }

  // Back hair layer for curly/bob/beehive
  if (look.hairStyle === 'curly' && !mohawkCut) {
    g.rect(6, 7, 20, 17, 'h');
    g.rect(5, 10, 22, 12, 'h');
    g.rect(7, 6, 18, 3, 'H');
  } else if (look.hairStyle === 'bob' && !mohawkCut) {
    g.rect(7, 7, 18, 16, 'h');
    g.rect(6, 10, 20, 12, 'h');
  } else if (look.hairStyle === 'beehive' && !mohawkCut) {
    g.rect(8, 2, 16, 12, 'h');
    g.rect(10, 1, 12, 3, 'H');
    g.rect(7, 8, 18, 2, 't'); // pink ribbon
    g.rect(7, 10, 18, 12, 'h');
  }

  // Sculpted 14x15 Pixel Face (x=9..22, y=8..22)
  g.rect(9, 9, 14, 12, 's');
  g.rect(10, 8, 12, 14, 's');
  g.rect(11, 21, 10, 2, 's');
  // 3-tone cheek / chin shading
  g.rect(9, 10, 2, 10, 'd');
  g.rect(10, 19, 3, 2, 'd');
  g.rect(11, 21, 10, 1, 'd');
  // Ears
  g.rect(8, 13, 1, 4, 'd');
  g.rect(23, 13, 1, 4, 's');

  // Front Hair / Hat Layer
  if (mohawkCut && !plastered) {
    g.rect(14, 3, 4, 6, 'h');
    g.rect(15, 2, 2, 3, 'H');
    g.rect(9, 8, 5, 2, 'd'); // shaved scalp sides!
    g.rect(18, 8, 5, 2, 'd');
  } else {
    switch (look.hairStyle) {
      case 'parted':
        g.rect(8, 5, 16, 5, 'h');
        g.rect(10, 4, 12, 2, 'h');
        g.rect(11, 5, 7, 2, 'H');
        g.rect(8, 9, 2, 5, 'h');
        g.rect(22, 9, 2, 4, 'h');
        break;
      case 'slick':
        g.rect(8, 5, 16, 4, 'h');
        g.rect(10, 4, 12, 2, 'H');
        g.rect(8, 9, 2, 4, 'h');
        g.rect(22, 9, 2, 4, 'h');
        break;
      case 'bob':
        g.rect(8, 5, 16, 4, 'h');
        g.rect(10, 6, 12, 2, 'H');
        g.rect(8, 9, 2, 11, 'h');
        g.rect(22, 9, 2, 11, 'h');
        break;
      case 'curly':
        g.rect(8, 5, 16, 4, 'h');
        g.rect(10, 6, 4, 2, 'H');
        g.rect(18, 6, 4, 2, 'H');
        break;
      case 'mohawk':
        g.rect(13, 1, 6, 8, 'h');
        g.rect(14, 0, 4, 4, 'H');
        g.rect(11, 4, 2, 4, 'h');
        g.rect(19, 4, 2, 4, 'h');
        break;
      case 'beanie':
        g.rect(8, 4, 16, 5, 'r');
        g.rect(10, 3, 12, 2, 'r');
        g.rect(8, 8, 16, 2, 'b'); // gold cuff
        break;
      case 'cap':
        g.rect(8, 4, 16, 4, 'k');
        g.rect(7, 8, 18, 2, 'b'); // cabbie visor
        break;
      case 'bandana':
        g.rect(8, 7, 16, 3, 'r');
        g.rect(10, 5, 12, 2, 'h');
        break;
      case 'bald':
        g.rect(11, 7, 10, 2, 's');
        g.rect(13, 8, 4, 1, 'w'); // dome gleam
        break;
      case 'beehive':
        g.rect(9, 7, 14, 2, 't');
        break;
    }
  }

  // Eyebrows
  g.rect(11, 11, 4, 1, 'k');
  g.rect(17, 11, 4, 1, 'k');

  // Animated Eyes (with blink & glasses!)
  if (look.glasses && !plastered) {
    g.rect(10, 12, 6, 4, 'k');
    g.rect(16, 12, 6, 4, 'k');
    g.rect(15, 13, 2, 1, 'k');
    g.rect(11, 13, 2, 1, 'G');
    g.rect(17, 13, 2, 1, 'G');
  } else if (blink) {
    g.rect(11, 14, 4, 1, 'k');
    g.rect(17, 14, 4, 1, 'k');
  } else if (mouth === 'shock' || plastered) {
    // Huge panicked Paul Hackett eyes!
    g.rect(11, 12, 4, 4, 'w');
    g.rect(17, 12, 4, 4, 'w');
    g.rect(12, 13, 2, 2, 'k');
    g.rect(18, 13, 2, 2, 'k');
  } else {
    g.rect(11, 13, 4, 3, 'w');
    g.rect(17, 13, 4, 3, 'w');
    g.rect(13, 14, 2, 2, 'k');
    g.rect(19, 14, 2, 2, 'k');
  }

  // Pixel Nose Shadow
  g.rect(15, 16, 2, 1, 'd');

  // Animated Lip-Synced Mouth!
  const lip = look.lipstick ? 'L' : 'k';
  if (mouth === 'open') {
    g.rect(13, 18, 6, 3, 'k');
    g.rect(14, 18, 4, 1, 'w'); // teeth
    g.rect(14, 20, 4, 1, lip);
  } else if (mouth === 'half') {
    g.rect(13, 18, 6, 2, 'k');
    g.rect(14, 19, 4, 1, lip);
  } else if (mouth === 'shock') {
    g.rect(14, 18, 4, 3, 'k');
  } else if (mouth === 'smug') {
    g.rect(13, 19, 5, 1, lip);
    g.set(18, 18, lip);
  } else {
    g.rect(13, 19, 6, 1, lip);
  }

  const colors: Record<string, string> = plastered
    ? {
        A: '#161b2e',
        B: '#1f2640',
        s: '#edf2fa',
        d: '#c6d2e6',
        h: '#dce4f2',
        H: '#ffffff',
        w: '#ffffff',
        k: '#090a14',
        c: '#f7f9ff',
        j: '#e2eaf7',
        J: '#bcc8de',
        t: '#ffffff',
        r: '#d0d9eb',
        b: '#d0d9eb',
        G: '#2cf2ff',
        L: '#c6d2e6',
      }
    : {
        A: look.bgTint,
        B: tintHex(look.bgTint, 0.08),
        s: look.skin,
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

/**
 * Draw a crisp 32×32 animated pixel bust portrait at (x, y) with integer pixel scaling!
 */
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

/**
 * Crisp 8-bit Pixel-Art Vehicles (Checker Cab & Mister Softee Truck)!
 */
export function getVehicleSprite(kind: 'checker_cab' | 'mister_softee', wheelFrame: number, windowOpen = false): HTMLCanvasElement | null {
  const key = `${kind}|${wheelFrame % 2}|${windowOpen ? 1 : 0}`;
  const cached = vehicleCache.get(key);
  if (cached) return cached;

  if (kind === 'checker_cab') {
    const g = new PixelGrid(60, 28);
    // Roof TAXI light
    g.rect(25, 1, 10, 3, 'L');
    // Cabin roof
    g.rect(14, 4, 30, 8, 'Y');
    g.rect(16, 4, 26, 2, 'y');
    // Windows
    g.rect(16, 6, 11, 5, 'W');
    g.rect(29, 6, 12, 5, 'W');
    g.rect(17, 7, 4, 1, 'G');
    g.rect(30, 7, 4, 1, 'G');
    // Body
    g.rect(3, 12, 54, 11, 'Y');
    g.rect(3, 12, 54, 2, 'y');
    g.rect(3, 21, 54, 2, 'D');
    // Iconic Black & White Checker Strip!
    for (let x = 5; x < 54; x += 4) {
      g.rect(x, 16, 2, 2, 'k');
      g.rect(x + 2, 16, 2, 2, 'w');
    }
    // Headlight & Akira Red Taillight
    g.rect(55, 14, 3, 4, 'L');
    g.rect(2, 14, 3, 5, 'R');
    // Bumpers
    g.rect(1, 20, 4, 2, 'S');
    g.rect(55, 20, 4, 2, 'S');
    // Pixel Wheels
    for (const wx of [13, 45]) {
      g.rect(wx - 4, 19, 8, 8, 'k');
      g.rect(wx - 2, 21, 4, 4, 'S');
      g.set(wx + (wheelFrame % 2 === 0 ? -1 : 1), 22, 'k');
    }
    g.applyOutline('O');
    const c = g.toCanvas({
      O: '#090a14',
      Y: '#f5be18',
      y: '#ffe066',
      D: '#c79010',
      W: '#1c2b48',
      G: '#6ee7ff',
      k: '#11121a',
      w: '#ffffff',
      L: '#fff7c2',
      R: '#ff1e4d',
      S: '#aebbd6',
    });
    if (c) vehicleCache.set(key, c);
    return c;
  }

  // MISTER SOFTEE ICE CREAM TRUCK (74×48 pixels -> 148×96 at 2×)!
  const g = new PixelGrid(74, 48);
  // Roof giant swirling soft-serve ice cream cone!
  g.rect(29, 1, 6, 3, 'w');
  g.rect(27, 4, 10, 4, 'w');
  g.rect(28, 8, 8, 4, 'C'); // waffle cone
  // Flashing roof beacon
  g.rect(50, 8, 4, 4, wheelFrame % 2 === 0 ? 'P' : 'G');
  // Upper cream-white body
  g.rect(3, 12, 68, 17, 'w');
  g.rect(3, 12, 68, 2, 'S');
  // Red stripe trim
  g.rect(3, 28, 68, 2, 'R');
  // Lower royal-blue Mister Softee body
  g.rect(3, 30, 68, 12, 'B');
  g.rect(3, 39, 68, 3, 'b');
  // Side logo badge
  g.rect(14, 33, 34, 5, 'w');
  g.rect(16, 34, 30, 1, 'B');
  g.rect(16, 36, 24, 1, 'R');
  // Windshield
  g.rect(56, 15, 13, 11, 'W');
  g.rect(58, 16, 5, 2, 'G');
  // Service window (glows bright emerald when OPEN for bagel throws!)
  g.rect(15, 15, 28, 11, windowOpen ? 'E' : 'W');
  if (windowOpen) {
    g.rect(17, 17, 24, 7, 'k');
    // Angry pixel Gail peering out the open window!
    g.rect(26, 17, 6, 4, 'H');
    g.rect(27, 19, 4, 4, 'F');
    g.set(29, 20, 'k');
  }
  // Headlights & Taillights
  g.rect(69, 32, 3, 5, 'L');
  g.rect(2, 32, 3, 6, 'R');
  // Wheels
  for (const wx of [16, 57]) {
    g.rect(wx - 4, 38, 9, 9, 'k');
    g.rect(wx - 2, 40, 5, 5, 'S');
    g.set(wx + (wheelFrame % 2 === 0 ? -1 : 1), 42, 'k');
  }
  g.applyOutline('O');
  const c = g.toCanvas({
    O: '#090a14',
    w: '#f4f8ff',
    S: '#cfdcf0',
    C: '#e8a854',
    R: '#e62e4d',
    B: '#1e6ec8',
    b: '#124685',
    W: '#1b3556',
    E: '#46ff8a',
    G: '#2cf2ff',
    P: '#ff2e88',
    H: '#c94a24',
    F: '#f5c6a8',
    L: '#fff9d6',
    k: '#11121a',
  });
  if (c) vehicleCache.set(key, c);
  return c;
}

/**
 * Crisp 8-Bit Pixel-Art Props & Pickups!
 */
export function getPropSprite(kind: string, animFrame = 0): HTMLCanvasElement | null {
  const key = `${kind}|${kind === 'flame_barrel' ? animFrame % 2 : 0}`;
  const cached = propCache.get(key);
  if (cached) return cached;

  const patterns: Record<string, { rows: string[]; colors: Record<string, string> }> = {
    plaster_bagel: {
      rows: [
        '..OOOOO..',
        '.OwwwwwO.',
        'OwwSSSwwO',
        'OwS.O.SwO',
        'OwwSSSwwO',
        '.OwwwwwO.',
        '..OOOOO..',
      ],
      colors: { O: '#090a14', w: '#f5f9ff', S: '#cbd8eb' },
    },
    bagel_food: {
      rows: [
        '..OOOOO..',
        '.ObbBbbO.',
        'ObBwwwBbO',
        'Obw.O.wbO',
        'ObBwwwBbO',
        '.ObbBbbO.',
        '..OOOOO..',
      ],
      colors: { O: '#090a14', b: '#d89a4a', B: '#f2c178', w: '#ffffff' },
    },
    scream_sculpture: {
      rows: [
        '...OOOO...',
        '..OwwwwO..',
        '.OwOwwOwO.',
        '.OwwSSwwO.',
        'OwwO..OwwO',
        'OwSO..OSwO',
        'OwwO..OwwO',
        '.OwwOOwwO.',
        '.OwSSSSwO.',
        '..OwwwwO..',
        '..OwSSwO..',
        '...OOOO...',
      ],
      colors: { O: '#090a14', w: '#f2f6ff', S: '#c5d2e8' },
    },
    tropic_book: {
      rows: [
        '.OOOOOOOO.',
        'OrrrrrrrrO',
        'OrYYYYYYrO',
        'OrrrrrrrrO',
        'OwwwwwwwwO',
        '.OOOOOOOO.',
      ],
      colors: { O: '#090a14', r: '#e83b56', Y: '#ffe58f', w: '#ffffff' },
    },
    clippers: {
      rows: [
        'OOOOOO..',
        'OppppwOO',
        'OppppwwO',
        'OppppwOO',
        'OOOOOO..',
      ],
      colors: { O: '#090a14', p: '#ff2e88', w: '#d8e4ff' },
    },
    coaster_shuriken: {
      rows: [
        '..OOOO..',
        '.OppppO.',
        'OpwwwwpO',
        'OpwOOwpO',
        'OpwwwwpO',
        '.OppppO.',
        '..OOOO..',
      ],
      colors: { O: '#090a14', p: '#ff2e88', w: '#fff5d6' },
    },
    ice_bomb: {
      rows: [
        '..OOOO..',
        '.OccccO.',
        'OccwwccO',
        '.OccccO.',
        '..ObbO..',
        '..ObbO..',
        '...OO...',
      ],
      colors: { O: '#090a14', c: '#2cf2ff', w: '#ffffff', b: '#f2b866' },
    },
    coffee: {
      rows: [
        'OOOOOOOO',
        'OwwwwwwO',
        '.ObbbbO.',
        '.OwwwwO.',
        '.ObwwbO.',
        '.ObbbbO.',
        '.ObbbbO.',
        '..OOOO..',
      ],
      colors: { O: '#090a14', b: '#2d8cff', w: '#ffffff' },
    },
    diner_pie: {
      rows: [
        '....OO....',
        '...OppO...',
        '..OppppO..',
        '.OppppppO.',
        'OYYYYYYYYO',
        'OOOOOOOOOO',
      ],
      colors: { O: '#090a14', p: '#ff5c8a', Y: '#ffe29a' },
    },
    coin_nickel: {
      rows: [
        '.OOOO.',
        'OswssO',
        'OssssO',
        '.OOOO.',
      ],
      colors: { O: '#090a14', s: '#cfdbe8', w: '#ffffff' },
    },
    coin_quarter: {
      rows: [
        '..OOOO..',
        '.OYwYYO.',
        'OYYYYYYO',
        'OYyYYyYO',
        '.OYYYYO.',
        '..OOOO..',
      ],
      colors: { O: '#090a14', Y: '#ffdd57', y: '#d9a420', w: '#ffffff' },
    },
    dollar_bill: {
      rows: [
        'OOOOOOOOOO',
        'OggggggggO',
        'OgGggggGgO',
        'OggGggGggO',
        'OggggggggO',
        'OOOOOOOOOO',
      ],
      colors: { O: '#090a14', g: '#46ff8a', G: '#145a32' },
    },
    bar_stool: {
      rows: [
        'OOOOOOOOOO',
        'OrrrrrrrrO',
        'OOOOOOOOOO',
        '.Os....sO.',
        '.Os....sO.',
        '.OssssssO.',
        '.Os....sO.',
        '.Os....sO.',
        '.Os....sO.',
        '.OO....OO.',
      ],
      colors: { O: '#090a14', r: '#d62848', s: '#aab6cf' },
    },
    trash_can: {
      rows: [
        'OOOOOOOOOOOO',
        'OssssssssssO',
        'OOOOOOOOOOOO',
        '.OsSssSssSO.',
        '.OsSssSssSO.',
        '.OsSssSssSO.',
        '.OsSssSssSO.',
        '.OsSssSssSO.',
        '.OsSssSssSO.',
        '.OsSssSssSO.',
        '.OsSssSssSO.',
        '.OOOOOOOOOO.',
      ],
      colors: { O: '#090a14', s: '#5a657d', S: '#8898b8' },
    },
    phone_booth: {
      rows: [
        'OOOOOOOOOOOO',
        'OccccccccccO',
        'OcbcbcbcbcbO',
        'ObbbbbbbbbbO',
        'ObGGGGGGGGbO',
        'ObGGGGGGGGbO',
        'ObGGkkkkGGbO',
        'ObGGkkkkGGbO',
        'ObGGkkkkGGbO',
        'ObGGGGGGGGbO',
        'ObGGGGGGGGbO',
        'ObbbbbbbbbbO',
        'ObbbbbbbbbbO',
        'ObbbbbbbbbbO',
        'ObbbbbbbbbbO',
        'OOOOOOOOOOOO',
      ],
      colors: { O: '#090a14', c: '#2cf2ff', b: '#223861', G: '#3c7a99', k: '#0e111a' },
    },
    amp_stack: {
      rows: [
        'OOOOOOOOOOOOOO',
        'OppppppppppppO',
        'OddddddddddddO',
        'OddddSSSSddddO',
        'OddSSddddSSddO',
        'OddSddOOddSddO',
        'OddSddOOddSddO',
        'OddSSddddSSddO',
        'OddddSSSSddddO',
        'OddddddddddddO',
        'OddddddddddddO',
        'OOOOOOOOOOOOOO',
      ],
      colors: { O: '#090a14', p: '#ff2e88', d: '#241e2e', S: '#685c85' },
    },
    flame_barrel: {
      rows:
        animFrame % 2 === 0
          ? [
              '...O....O...',
              '..OfO..OfO..',
              '.OfYOffOfYO.',
              '.OfYYYYYYfO.',
              'OOOOOOOOOOOO',
              'ObbbbbbbbbbO',
              'ObBBBBBBBBbO',
              'ObbbbbbbbbbO',
              'ObBBBBBBBBbO',
              'ObbbbbbbbbbO',
              'ObbbbbbbbbbO',
              'OOOOOOOOOOOO',
            ]
          : [
              '....O..O....',
              '...OfOOfO...',
              '..OfYYYYfO..',
              '.OfYYffYYfO.',
              'OOOOOOOOOOOO',
              'ObbbbbbbbbbO',
              'ObBBBBBBBBbO',
              'ObbbbbbbbbbO',
              'ObBBBBBBBBbO',
              'ObbbbbbbbbbO',
              'ObbbbbbbbbbO',
              'OOOOOOOOOOOO',
            ],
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
