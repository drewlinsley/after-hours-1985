import {
  ATTACK_DATA,
  BTN_ATTACK,
  BTN_DASH,
  BTN_DOWN,
  BTN_JUMP,
  BTN_LEFT,
  BTN_RIGHT,
  BTN_SPECIAL,
  BTN_UP,
  COMBO_WINDOW_FRAMES,
  DOUBLE_TAP_WINDOW,
  getComboHeatDamageMult,
  getComboHeatLevel,
  getComboHeatSpeedMult,
  GRAVITY,
  HITSTOP_HEAVY,
  HITSTOP_LIGHT,
  INVULN_GETUP_FRAMES,
  JUMP_VEL,
  VIEW_H,
  VIEW_W,
  WALK_MAX_Y,
  WALK_MIN_Y,
  Z_HIT_TOLERANCE,
} from './constants';
import type {
  DamageNumber,
  Fighter,
  InputState,
  LightTrailPoint,
  NetGameEvent,
  Particle,
  Prop,
  SpeechBubble,
  VehicleHazard,
} from './types';

export interface CombatContext {
  fighters: Fighter[];
  props: Prop[];
  hazards: VehicleHazard[];
  particles: Particle[];
  lightTrails: LightTrailPoint[];
  bubbles: SpeechBubble[];
  damageNumbers: DamageNumber[];
  events: NetGameEvent[];
  lockMinX: number;
  lockMaxX: number;
  egoMultiplier: number;
  walletCents: number;
  score: number;
  hitStop: number;
  screenShake: number;
  comboHits: number;
  comboDecayTimer: number;
  nextId: () => string;
  pickKoBark: (archetype: string) => string;
}

export function addScore(ctx: CombatContext, basePoints: number): void {
  ctx.score += Math.round(basePoints * ctx.egoMultiplier);
}

export function spawnSpeechBubble(
  ctx: CombatContext,
  x: number,
  y: number,
  text: string,
  color = '#ffffff',
  duration = 82
): void {
  ctx.bubbles.push({
    id: ctx.nextId(),
    x,
    y,
    text,
    timer: duration,
    maxTimer: duration,
    color,
  });
  ctx.events.push({ type: 'bubble', x, y, text, color, duration });
}

export function spawnHitSparks(
  ctx: CombatContext,
  x: number,
  y: number,
  z: number,
  heavy: boolean,
  color = '#ffae34'
): void {
  const count = heavy ? 14 : 7;
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const spd = (heavy ? 3.8 : 2.3) + Math.random() * 2.8;
    ctx.particles.push({
      x,
      y,
      z: z + 34,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd * 0.35,
      vz: Math.sin(angle) * spd * 0.9 + 1.5,
      size: heavy ? 3 + Math.random() * 2.5 : 2 + Math.random() * 1.5,
      color: i % 2 === 0 ? '#ffffff' : color,
      alpha: 1,
      life: heavy ? 18 : 12,
      maxLife: heavy ? 18 : 12,
      kind: 'spark',
    });
  }
  if (heavy) {
    ctx.particles.push({
      x,
      y,
      z: z + 34,
      vx: 0,
      vy: 0,
      vz: 0,
      size: 6,
      color,
      alpha: 0.95,
      life: 14,
      maxLife: 14,
      kind: 'ring',
    });
  }
}

export function spawnPlasterShatter(ctx: CombatContext, x: number, y: number, z: number, count = 16): void {
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 1.6 + Math.random() * 4.5;
    ctx.particles.push({
      x,
      y,
      z: z + 20,
      vx: Math.cos(ang) * spd,
      vy: (Math.random() - 0.5) * 1.6,
      vz: 2.2 + Math.random() * 4.6,
      size: 2.5 + Math.random() * 3.5,
      color: i % 3 === 0 ? '#dbe5f5' : '#f7f9ff',
      alpha: 1,
      life: 28 + Math.floor(Math.random() * 18),
      maxLife: 46,
      kind: 'plaster',
    });
  }
}

export function isAttackState(state: Fighter['state']): state is keyof typeof ATTACK_DATA {
  return state in ATTACK_DATA;
}

export function isBusyState(state: Fighter['state']): boolean {
  return (
    isAttackState(state) ||
    state === 'hurt' ||
    state === 'knockdown' ||
    state === 'getup' ||
    state === 'ko' ||
    state === 'grabbed' ||
    state === 'throw' ||
    state === 'pickup' ||
    state === 'throwItem' ||
    state === 'windup'
  );
}

export function findPickupProp(ctx: CombatContext, f: Fighter): Prop | null {
  let best: Prop | null = null;
  let bestDist = 38;
  for (const p of ctx.props) {
    if (!p.pickupable || p.thrown || p.z > 14) continue;
    const dx = Math.abs(p.x - f.x);
    const dy = Math.abs(p.y - f.y);
    if (dx < 34 && dy < 22) {
      const dist = dx + dy;
      if (dist < bestDist) {
        bestDist = dist;
        best = p;
      }
    }
  }
  return best;
}

export function applyConsumable(ctx: CombatContext, f: Fighter, p: Prop): void {
  if (p.kind === 'coffee') {
    f.hp = Math.min(f.maxHp, f.hp + 38);
    f.speedBuffTimer = 300;
    spawnSpeechBubble(ctx, f.x, f.y - 68, 'HOT COFFEE!', '#ffae34', 65);
    ctx.events.push({ type: 'sfx', sfx: 'heal' });
  } else if (p.kind === 'bagel_food') {
    f.hp = Math.min(f.maxHp, f.hp + 55);
    spawnSpeechBubble(ctx, f.x, f.y - 68, 'REAL BAGEL!', '#ffe58f', 65);
    ctx.events.push({ type: 'sfx', sfx: 'heal' });
  } else if (p.kind === 'diner_pie') {
    f.hp = Math.min(f.maxHp, f.hp + 72);
    spawnSpeechBubble(ctx, f.x, f.y - 68, 'MOONDANCE PIE!', '#ff85b3', 65);
    ctx.events.push({ type: 'sfx', sfx: 'heal' });
  } else if (p.kind === 'coin_nickel') {
    ctx.walletCents += 5;
    addScore(ctx, 100);
    ctx.events.push({ type: 'sfx', sfx: 'coin' });
  } else if (p.kind === 'coin_quarter') {
    ctx.walletCents += 25;
    addScore(ctx, 250);
    ctx.events.push({ type: 'sfx', sfx: 'coin' });
  } else if (p.kind === 'dollar_bill') {
    ctx.walletCents += 100;
    addScore(ctx, 600);
    spawnSpeechBubble(ctx, f.x, f.y - 68, '+$1.00!', '#46ff8a', 55);
    ctx.events.push({ type: 'sfx', sfx: 'register' });
  }
}

export function triggerThrowProp(ctx: CombatContext, f: Fighter): boolean {
  if (!f.heldPropId) return false;
  const prop = ctx.props.find((p) => p.id === f.heldPropId);
  f.heldPropId = null;
  if (!prop) return false;

  prop.x = f.x + f.facing * 20;
  prop.y = f.y;
  prop.z = f.z + 32;
  prop.vx = f.facing * (prop.kind === 'scream_sculpture' ? 6.8 : 9.4);
  prop.vy = 0;
  prop.vz = prop.kind === 'scream_sculpture' ? 2.4 : 1.4;
  prop.thrown = true;
  prop.ownerTeam = f.team;
  prop.hitIds.clear();
  prop.lifeTimer = 110;

  f.state = 'throwItem';
  f.stateTimer = 15;
  f.vx = 0;
  f.vy = 0;
  ctx.events.push({ type: 'sfx', sfx: 'throw' });
  return true;
}

/**
 * True Street Fighter / Mortal Kombat directional command-motion matcher!
 * Handles beat-'em-up facing cleanly (since walking left/right flips facing):
 *   - 'L' / 'R' = absolute left / right
 *   - 'D' / 'U' = down / up
 */
function matchRawMotion(
  history: Array<{ x: -1 | 0 | 1; y: -1 | 0 | 1 }>,
  sequence: Array<'L' | 'R' | 'D' | 'U'>,
  windowFrames = 22
): boolean {
  const slice = history.slice(-windowFrames);
  let seqIdx = 0;
  for (const sample of slice) {
    const want = sequence[seqIdx];
    const hit =
      (want === 'L' && sample.x === -1) ||
      (want === 'R' && sample.x === 1) ||
      (want === 'D' && sample.y === 1) ||
      (want === 'U' && sample.y === -1);
    if (hit) {
      seqIdx++;
      if (seqIdx >= sequence.length) return true;
    }
  }
  return false;
}

function recordDirHistory(f: Fighter, moveX: number, moveY: number): Array<{ x: -1 | 0 | 1; y: -1 | 0 | 1 }> {
  if (!f.dirHistory) f.dirHistory = [];
  const x = (moveX > 0 ? 1 : moveX < 0 ? -1 : 0) as -1 | 0 | 1;
  const y = (moveY > 0 ? 1 : moveY < 0 ? -1 : 0) as -1 | 0 | 1;
  f.dirHistory.push({ x, y });
  if (f.dirHistory.length > 28) {
    f.dirHistory.shift();
  }
  return f.dirHistory;
}

export function applyPlayerInput(ctx: CombatContext, f: Fighter, input: InputState): void {
  if (f.state === 'ko' || f.state === 'hurt' || f.state === 'knockdown' || f.state === 'getup' || f.state === 'grabbed') {
    return;
  }

  const { mask, pressed } = input;
  const moveX = (mask & BTN_RIGHT ? 1 : 0) - (mask & BTN_LEFT ? 1 : 0);
  const moveY = (mask & BTN_DOWN ? 1 : 0) - (mask & BTN_UP ? 1 : 0);
  const history = recordDirHistory(f, moveX, moveY);

  // Grabbed-enemy handling (Double Dragon / TMNT knees + directional bowling throw!)
  if (f.state === 'grabHold') {
    const target = ctx.fighters.find((e) => e.id === f.grabTargetId && e.state === 'grabbed');
    if (!target) {
      f.state = 'idle';
      f.grabTargetId = null;
      return;
    }
    if (pressed & BTN_ATTACK) {
      // Hold direction + attack => bowling throw!
      if (moveX !== 0 || f.grabKneesLeft <= 0) {
        const throwDir: 1 | -1 = moveX !== 0 ? (moveX > 0 ? 1 : -1) : f.facing;
        f.facing = throwDir;
        f.state = 'throw';
        f.stateTimer = 18;
        f.grabTargetId = null;

        target.state = 'knockdown';
        target.stateTimer = 46;
        target.facing = (throwDir * -1) as 1 | -1;
        target.vx = throwDir * 9.8;
        target.vz = 6.2;
        target.vy = 0;
        target.hitIds.clear();
        applyDamage(ctx, f, target, Math.round(f.atk * 1.4), throwDir * 9.8, 6.2, true, HITSTOP_HEAVY, 'throw');
        spawnSpeechBubble(ctx, target.x, target.y - 68, 'WHOA!!', '#2cf2ff', 58);
      } else {
        // Snappy knee strike while holding
        f.grabKneesLeft--;
        applyDamage(ctx, f, target, Math.round(f.atk * 0.75), 0, 0, false, HITSTOP_LIGHT, 'hit_light');
        target.state = 'grabbed';
        target.stateTimer = 42;
        f.grabTimer = 42;
      }
    } else if (pressed & BTN_JUMP) {
      // Release grab & jump out
      target.state = 'idle';
      f.grabTargetId = null;
      f.state = 'jump';
      f.vz = JUMP_VEL;
      f.stateTimer = 0;
    }
    return;
  }

  // Allow combo input buffering, instant direction pivoting mid-combo, AND Street Fighter special cancels!
  if (isAttackState(f.state)) {
    if (moveX !== 0 && (f.state === 'attack1' || f.state === 'attack2' || f.state === 'attack3')) {
      f.bufferedTurnDir = moveX > 0 ? 1 : -1;
      if (f.stateTimer <= 5) {
        f.facing = f.bufferedTurnDir;
      }
    }
    if (pressed & BTN_ATTACK && (f.state === 'attack1' || f.state === 'attack2' || f.state === 'attack3')) {
      // Allow special-canceling mid-combo into Shoryuken, Hurricane, or Hadouken!
      if (tryCommandPowerMove(ctx, f, history, 'attack')) return;
      f.attackBuffered = true;
      if (moveX !== 0) {
        f.bufferedTurnDir = moveX > 0 ? 1 : -1;
      }
    }
    if (pressed & BTN_JUMP && (f.state === 'attack1' || f.state === 'attack2' || f.state === 'attack3')) {
      if (tryCommandPowerMove(ctx, f, history, 'jump')) return;
    }
    if (pressed & BTN_SPECIAL && f.state !== 'special' && f.state !== 'hadouken' && f.state !== 'shoryuken' && f.state !== 'tatsumaki') {
      tryPanicSpecial(ctx, f);
    }
    return;
  }

  if (isBusyState(f.state)) return;

  // Detect double-tap left/right for run/dash
  if (f.lastTapTimer > 0) f.lastTapTimer--;
  if (pressed & BTN_LEFT) {
    if (f.lastTapDir === -1 && f.lastTapTimer > 0 && f.z === 0) {
      f.state = 'run';
      f.facing = -1;
    }
    f.lastTapDir = -1;
    f.lastTapTimer = DOUBLE_TAP_WINDOW;
  } else if (pressed & BTN_RIGHT) {
    if (f.lastTapDir === 1 && f.lastTapTimer > 0 && f.z === 0) {
      f.state = 'run';
      f.facing = 1;
    }
    f.lastTapDir = 1;
    f.lastTapTimer = DOUBLE_TAP_WINDOW;
  }

  // Airborne Jump Kick
  if (f.z > 0) {
    if (pressed & BTN_ATTACK && f.state === 'jump') {
      f.state = 'jumpKick';
      f.stateTimer = ATTACK_DATA.jumpKick.duration;
      f.hitIds.clear();
      f.vx = f.facing * Math.max(Math.abs(f.vx), 4.6);
      ctx.events.push({ type: 'sfx', sfx: 'whoosh' });
    }
    return;
  }

  // Panic Blast (Special button OR classic Attack + Jump together!)
  if ((pressed & BTN_SPECIAL) || ((pressed & BTN_ATTACK) && (pressed & BTN_JUMP))) {
    if (tryPanicSpecial(ctx, f)) return;
  }

  // Jump (OR Quarter-Circle Back ↓ ← + Jump/Kick = MIDNIGHT HURRICANE KICK!)
  if (pressed & BTN_JUMP) {
    if (!f.heldPropId && tryCommandPowerMove(ctx, f, history, 'jump')) {
      return;
    }
    const wasRunning = f.state === 'run' || (mask & BTN_DASH) !== 0;
    f.state = 'jump';
    f.stateTimer = 0;
    f.vz = JUMP_VEL;
    f.vx = moveX * (wasRunning ? f.speed * 1.55 : f.speed);
    f.vy = moveY * f.speed * 0.5;
    ctx.events.push({ type: 'sfx', sfx: 'jump' });
    return;
  }

  // Attack / Pickup / Throw / Authentic Street Fighter Command Motions!
  if (pressed & BTN_ATTACK) {
    // Check authentic Street Fighter / MK motions BEFORE flipping facing on single-frame moveX!
    if (!f.heldPropId && tryCommandPowerMove(ctx, f, history, 'attack')) {
      return;
    }
    if (moveX !== 0) {
      f.facing = moveX > 0 ? 1 : -1;
    }
    if (f.heldPropId) {
      triggerThrowProp(ctx, f);
      return;
    }

    const nearProp = findPickupProp(ctx, f);
    if (nearProp) {
      if (nearProp.consumable) {
        applyConsumable(ctx, f, nearProp);
        nearProp.hp = 0;
        return;
      } else {
        f.heldPropId = nearProp.id;
        nearProp.pickupable = false;
        f.state = 'pickup';
        f.stateTimer = 10;
        f.vx = 0;
        f.vy = 0;
        ctx.events.push({ type: 'sfx', sfx: 'pickup' });
        return;
      }
    }

    // Running shoulder tackle / knee!
    if (f.state === 'run' || (mask & BTN_DASH && moveX !== 0)) {
      f.state = 'runAttack';
      f.stateTimer = ATTACK_DATA.runAttack.duration;
      f.hitIds.clear();
      f.vx = f.facing * (f.speed * 1.9);
      f.vy = 0;
      f.speedTrailTimer = 16;
      ctx.events.push({ type: 'sfx', sfx: 'whoosh' });
      return;
    }

    // 4-hit snappy combo chain!
    startComboAttack(ctx, f, f.comboWindow > 0 ? Math.min(4, f.comboStep + 1) : 1);
    return;
  }

  // Ground locomotion (boosted when HEATED UP on big combos!)
  const dashHeld = (mask & BTN_DASH) !== 0;
  const isRunning = (f.state === 'run' || dashHeld) && moveX !== 0;
  const heatLvl = getComboHeatLevel(ctx.comboHits);
  const buffMult = (f.speedBuffTimer > 0 ? 1.24 : 1.0) * getComboHeatSpeedMult(heatLvl);
  const spd = f.speed * buffMult * (isRunning ? 1.62 : 1.0);

  if (moveX !== 0 || moveY !== 0) {
    if (moveX !== 0) f.facing = moveX > 0 ? 1 : -1;
    f.vx = moveX * spd;
    f.vy = moveY * f.speed * buffMult * 0.64;
    f.state = isRunning ? 'run' : 'walk';
    if (isRunning || heatLvl >= 2) {
      f.speedTrailTimer = Math.max(f.speedTrailTimer, 6);
    }
  } else {
    f.vx = 0;
    f.vy = 0;
    f.state = 'idle';
  }
}

export function startComboAttack(ctx: CombatContext, f: Fighter, step: number): void {
  if (f.bufferedTurnDir) {
    f.facing = f.bufferedTurnDir;
    f.bufferedTurnDir = 0;
  }
  const clamped = Math.max(1, Math.min(4, step));
  const stateName = `attack${clamped}` as 'attack1' | 'attack2' | 'attack3' | 'attack4';
  f.comboStep = clamped;
  f.comboWindow = COMBO_WINDOW_FRAMES;
  f.attackBuffered = false;
  f.state = stateName;
  f.stateTimer = ATTACK_DATA[stateName].duration;
  f.hitIds.clear();
  f.vx = f.facing * (clamped === 4 ? 2.4 : 0.9);
  f.vy = 0;
  if (getComboHeatLevel(ctx.comboHits) >= 2) {
    f.speedTrailTimer = Math.max(f.speedTrailTimer, 10);
  }
  ctx.events.push({ type: 'sfx', sfx: clamped === 4 ? 'whoosh_heavy' : 'whoosh' });
}

/**
 * Evaluate true Street Fighter / Mortal Kombat command motions!
 * Works reliably in 2.5D beat-'em-ups regardless of facing flips:
 *   1. YUPPIE SHORYUKEN (Rising Dragon Uppercut):  R->D->R + J  OR  L->D->L + J  OR  D->U + J
 *   2. MIDNIGHT HURRICANE (Spinning Tatsumaki):    D->L + K     OR  D->R + K
 *   3. KAFKA HADOUKEN (Blazing Energy Fireball):   D->R + J     OR  D->L + J
 */
export function tryCommandPowerMove(
  ctx: CombatContext,
  f: Fighter,
  history: Array<{ x: -1 | 0 | 1; y: -1 | 0 | 1 }>,
  button: 'attack' | 'jump'
): boolean {
  if (button === 'jump') {
    // Quarter-Circle + Jump/Kick = MIDNIGHT HURRICANE KICK!
    if (matchRawMotion(history, ['D', 'L'], 20)) {
      f.facing = -1;
      f.dirHistory = [];
      return triggerTatsumaki(ctx, f);
    }
    if (matchRawMotion(history, ['D', 'R'], 20)) {
      f.facing = 1;
      f.dirHistory = [];
      return triggerTatsumaki(ctx, f);
    }
    return false;
  }

  // 1. Dragon Punch (R->D->R or L->D->L + ATK) OR MK Rising Uppercut (D->U + ATK) = YUPPIE SHORYUKEN!
  if (matchRawMotion(history, ['R', 'D', 'R'], 24)) {
    f.facing = 1;
    f.dirHistory = [];
    return triggerShoryuken(ctx, f);
  }
  if (matchRawMotion(history, ['L', 'D', 'L'], 24)) {
    f.facing = -1;
    f.dirHistory = [];
    return triggerShoryuken(ctx, f);
  }
  if (matchRawMotion(history, ['D', 'U'], 18)) {
    f.dirHistory = [];
    return triggerShoryuken(ctx, f);
  }

  // 2. Quarter-Circle + Attack (D->R or D->L + ATK) = KAFKA HADOUKEN FIREBALL!
  if (matchRawMotion(history, ['D', 'R'], 18)) {
    f.facing = 1;
    f.dirHistory = [];
    return triggerHadouken(ctx, f);
  }
  if (matchRawMotion(history, ['D', 'L'], 18)) {
    f.facing = -1;
    f.dirHistory = [];
    return triggerHadouken(ctx, f);
  }

  return false;
}

export function triggerHadouken(ctx: CombatContext, f: Fighter): boolean {
  const cost = 22;
  if (f.panic >= cost) {
    f.panic -= cost;
  } else if (f.hp > 14) {
    f.hp = Math.max(1, f.hp - 6);
  } else {
    return false;
  }
  const heatMult = getComboHeatDamageMult(getComboHeatLevel(ctx.comboHits));
  f.state = 'hadouken';
  f.stateTimer = ATTACK_DATA.hadouken.duration;
  f.hitIds.clear();
  f.vx = -f.facing * 1.2;
  f.vy = 0;
  f.speedTrailTimer = 14;
  ctx.screenShake = Math.max(ctx.screenShake, 5);
  ctx.events.push({ type: 'sfx', sfx: 'special_blast' });

  // Launch blazing neon Kafka Fireball across the entire lane!
  ctx.props.push({
    id: ctx.nextId(),
    kind: 'hadouken_orb',
    x: f.x + f.facing * 26,
    y: f.y,
    z: f.z + 30,
    vx: f.facing * 10.6,
    vy: 0,
    vz: 0,
    hp: 1,
    breakable: false,
    pickupable: false,
    consumable: false,
    thrown: true,
    ownerTeam: f.team,
    piercing: true,
    damage: Math.round(f.atk * 1.95 * heatMult),
    rot: 0,
    hitIds: new Set([f.id]),
    lifeTimer: 72,
  });

  spawnSpeechBubble(
    ctx,
    f.x,
    f.y - 74,
    f.archetype === 'paul' ? 'KAFKA HADOUKEN!!' : 'NEON BLAST!!',
    '#2cf2ff',
    64
  );
  return true;
}

export function triggerShoryuken(ctx: CombatContext, f: Fighter): boolean {
  const cost = 28;
  if (f.panic >= cost) {
    f.panic -= cost;
  } else if (f.hp > 16) {
    f.hp = Math.max(1, f.hp - 7);
  } else {
    return false;
  }
  f.state = 'shoryuken';
  f.stateTimer = ATTACK_DATA.shoryuken.duration;
  f.invulnTimer = Math.max(f.invulnTimer, 22);
  f.hitIds.clear();
  f.vx = f.facing * 4.4;
  f.vy = 0;
  f.vz = 9.8;
  f.speedTrailTimer = 24;
  ctx.screenShake = Math.max(ctx.screenShake, 6);
  ctx.events.push({ type: 'sfx', sfx: 'whoosh_heavy' });
  ctx.events.push({ type: 'sfx', sfx: 'special_blast' });

  // Blazing flame pillar sparks for Yuppie Shoryuken!
  for (let i = 0; i < 14; i++) {
    ctx.particles.push({
      x: f.x + f.facing * 12 + (Math.random() - 0.5) * 14,
      y: f.y,
      z: 18 + i * 5,
      vx: f.facing * (1.2 + Math.random() * 2),
      vy: (Math.random() - 0.5) * 1.2,
      vz: 4 + Math.random() * 4,
      size: 4 + Math.random() * 2,
      color: i % 2 === 0 ? '#ffe55c' : '#ff2e63',
      alpha: 1,
      life: 20,
      maxLife: 20,
      kind: 'spark',
    });
  }

  spawnSpeechBubble(
    ctx,
    f.x,
    f.y - 78,
    f.archetype === 'paul' ? 'YUPPIE SHORYUKEN!!' : 'RISING DRAGON!!',
    '#ffae34',
    68
  );
  return true;
}

export function triggerTatsumaki(ctx: CombatContext, f: Fighter): boolean {
  const cost = 25;
  if (f.panic >= cost) {
    f.panic -= cost;
  } else if (f.hp > 15) {
    f.hp = Math.max(1, f.hp - 6);
  } else {
    return false;
  }
  f.state = 'tatsumaki';
  f.stateTimer = ATTACK_DATA.tatsumaki.duration;
  f.invulnTimer = Math.max(f.invulnTimer, 18);
  f.hitIds.clear();
  f.vx = f.facing * 6.8;
  f.vy = 0;
  f.vz = 3.2;
  f.speedTrailTimer = 26;
  ctx.screenShake = Math.max(ctx.screenShake, 5);
  ctx.events.push({ type: 'sfx', sfx: 'whoosh_heavy' });
  ctx.particles.push({
    x: f.x,
    y: f.y,
    z: 26,
    vx: 0,
    vy: 0,
    vz: 0,
    size: 14,
    color: '#ff2e88',
    alpha: 0.95,
    life: 20,
    maxLife: 20,
    kind: 'ring',
  });

  spawnSpeechBubble(ctx, f.x, f.y - 76, 'MIDNIGHT HURRICANE!!', '#ff2e88', 66);
  return true;
}

export function tryPanicSpecial(ctx: CombatContext, f: Fighter): boolean {
  const freeSpecial = f.panic >= f.maxPanic;
  if (!freeSpecial && f.hp <= 12) return false;

  if (freeSpecial) {
    f.panic = 0;
  } else {
    f.hp = Math.max(1, f.hp - 10);
  }

  f.state = 'special';
  f.stateTimer = ATTACK_DATA.special.duration;
  f.invulnTimer = Math.max(f.invulnTimer, 34);
  f.hitIds.clear();
  f.vx = 0;
  f.vy = 0;
  f.speedTrailTimer = 24;
  ctx.screenShake = Math.max(ctx.screenShake, 7);
  ctx.events.push({ type: 'sfx', sfx: 'special_blast' });
  ctx.events.push({ type: 'shake', intensity: 7 });

  const specialBarks: Record<string, string> = {
    paul: 'I JUST WANT TO GO HOME!!',
    kiki: 'PLASTER STORM!!',
    horst: 'SOHO SPIN KICK!!',
    pepe: 'MODERN ART SMASH!!',
  };
  spawnSpeechBubble(ctx, f.x, f.y - 76, specialBarks[f.archetype] || 'PANIC ATTACK!!', '#2cf2ff', 70);

  // Expanding Akira shockwave ring
  ctx.particles.push({
    x: f.x,
    y: f.y,
    z: 30,
    vx: 0,
    vy: 0,
    vz: 0,
    size: 12,
    color: '#2cf2ff',
    alpha: 1,
    life: 22,
    maxLife: 22,
    kind: 'ring',
  });
  return true;
}

export function applyDamage(
  ctx: CombatContext,
  attacker: Fighter | null,
  defender: Fighter,
  rawDamage: number,
  knockbackX: number,
  knockupZ: number,
  knockdown: boolean,
  hitstop: number,
  sfx: string,
  extraClipperShave = false
): boolean {
  if (defender.state === 'ko' || defender.invulnTimer > 0) return false;

  const damage = Math.max(2, Math.round(rawDamage - defender.grit * 0.4));
  defender.hp = Math.max(0, defender.hp - damage);
  defender.flashTimer = 8;

  // Release any grab if defender was holding someone
  if (defender.grabTargetId) {
    const held = ctx.fighters.find((x) => x.id === defender.grabTargetId);
    if (held && held.state === 'grabbed') held.state = 'idle';
    defender.grabTargetId = null;
  }

  // Electric hair clippers can shave a Mohawk strip onto Paul!!
  if (extraClipperShave && defender.archetype === 'paul' && !defender.mohawkCut) {
    defender.mohawkCut = true;
    spawnSpeechBubble(ctx, defender.x, defender.y - 78, 'MY HAIR!! NOT A MOHAWK!!', '#ff2e88', 95);
    ctx.events.push({ type: 'sfx', sfx: 'clippers' });
  }

  // Gain panic meter when taking or dealing hits
  if (defender.team === 'player') {
    defender.panic = Math.min(defender.maxPanic, defender.panic + 14);
  }
  if (attacker && attacker.team === 'player' && defender.team === 'enemy') {
    attacker.panic = Math.min(attacker.maxPanic, attacker.panic + 8);
    const prevHeat = getComboHeatLevel(ctx.comboHits);
    ctx.comboHits++;
    ctx.comboDecayTimer = 128;
    const newHeat = getComboHeatLevel(ctx.comboHits);
    if (newHeat > prevHeat) {
      ctx.events.push({ type: 'sfx', sfx: 'combo_tier' });
      const heatBarks = ['', 'HEATING UP!! +20% DMG', 'RED HOT!! +42% DMG!!', 'SOHO INFERNO!! MAX POWER!!'];
      const heatCols = ['#ffffff', '#ffae34', '#ff2e88', '#2cf2ff'];
      spawnSpeechBubble(ctx, attacker.x, attacker.y - 82, heatBarks[newHeat], heatCols[newHeat], 80);
      ctx.particles.push({
        x: attacker.x,
        y: attacker.y,
        z: 30,
        vx: 0,
        vy: 0,
        vz: 0,
        size: 10,
        color: heatCols[newHeat],
        alpha: 1,
        life: 18,
        maxLife: 18,
        kind: 'ring',
      });
    }
    const comboBonus = ctx.comboHits >= 4 ? ctx.comboHits * 25 : 0;
    addScore(ctx, (knockdown ? 200 : 80) + comboBonus);
  }

  const heavy = knockdown || damage >= 18;
  spawnHitSparks(ctx, defender.x, defender.y, defender.z, heavy, defender.team === 'enemy' ? '#ffae34' : '#ff2e88');
  ctx.damageNumbers.push({
    x: defender.x + (Math.random() - 0.5) * 14,
    y: defender.y - defender.z - 58,
    text: `-${damage}`,
    color: heavy ? '#ffae34' : '#ffffff',
    timer: 32,
    vy: -1.1,
  });

  ctx.hitStop = Math.max(ctx.hitStop, hitstop);
  ctx.screenShake = Math.max(ctx.screenShake, heavy ? 6 : 2.5);
  ctx.events.push({ type: 'sfx', sfx });

  if (defender.hp <= 0) {
    defender.state = 'ko';
    defender.stateTimer = 70;
    defender.koFadeTimer = 90;
    defender.vx = knockbackX * 1.1;
    defender.vz = Math.max(6.2, knockupZ);
    defender.vy = 0;
    ctx.events.push({ type: 'sfx', sfx: 'ko' });
    if (defender.team === 'enemy') {
      addScore(ctx, defender.isBoss ? 2500 : 450);
      spawnSpeechBubble(ctx, defender.x, defender.y - 72, ctx.pickKoBark(defender.archetype), '#ffe58f', 88);
      // Drop loose change / occasional coffee or plaster bagel!
      spawnEnemyDrop(ctx, defender);
    }
    return true;
  }

  if (knockdown || defender.z > 6) {
    defender.state = 'knockdown';
    defender.stateTimer = 42;
    defender.vx = knockbackX;
    defender.vz = Math.max(5.0, knockupZ);
    defender.vy = 0;
  } else {
    defender.state = 'hurt';
    defender.stateTimer = defender.isBoss ? 12 : 17;
    defender.vx = knockbackX * 0.45;
    defender.vy = 0;
  }

  return true;
}

function spawnEnemyDrop(ctx: CombatContext, enemy: Fighter): void {
  const roll = Math.random();
  let kind: Prop['kind'] | null = null;
  if (enemy.isBoss) {
    kind = 'dollar_bill';
  } else if (roll < 0.42) {
    kind = 'coin_quarter';
  } else if (roll < 0.62) {
    kind = 'coin_nickel';
  } else if (roll < 0.72) {
    kind = 'coffee';
  } else if (roll < 0.78) {
    kind = 'plaster_bagel';
  }
  if (!kind) return;

  const isFoodOrMoney =
    kind === 'coin_quarter' || kind === 'coin_nickel' || kind === 'dollar_bill' || kind === 'coffee';

  ctx.props.push({
    id: ctx.nextId(),
    kind,
    x: enemy.x,
    y: enemy.y,
    z: 18,
    vx: (Math.random() - 0.5) * 2.2,
    vy: 0,
    vz: 4.5,
    hp: 1,
    breakable: false,
    pickupable: true,
    consumable: isFoodOrMoney,
    thrown: false,
    ownerTeam: null,
    piercing: false,
    damage: kind === 'plaster_bagel' ? 22 : 0,
    rot: 0,
    hitIds: new Set(),
    lifeTimer: 900,
  });
}

export function stepCombatAndPhysics(ctx: CombatContext): void {
  // 1. Update fighters
  for (const f of ctx.fighters) {
    f.animTime += 1 / 60;
    if (f.invulnTimer > 0) f.invulnTimer--;
    if (f.flashTimer > 0) f.flashTimer--;
    if (f.comboWindow > 0) f.comboWindow--;
    if (f.speedBuffTimer > 0) f.speedBuffTimer--;
    if (f.speedTrailTimer > 0) {
      f.speedTrailTimer--;
      if (f.speedTrailTimer % 2 === 0) {
        ctx.lightTrails.push({
          x: f.x,
          y: f.y,
          z: f.z + 32,
          color: f.state === 'special' ? '#2cf2ff' : f.team === 'player' ? '#ff2e88' : '#ffae34',
          width: f.state === 'special' ? 14 : 8,
          alpha: 0.78,
          life: 16,
          maxLife: 16,
        });
      }
    }

    // Grab timeout
    if (f.state === 'grabHold') {
      f.grabTimer--;
      const target = ctx.fighters.find((e) => e.id === f.grabTargetId && e.state === 'grabbed');
      if (!target || f.grabTimer <= 0) {
        if (target) target.state = 'idle';
        f.grabTargetId = null;
        f.state = 'idle';
      } else {
        target.x = f.x + f.facing * 24;
        target.y = f.y;
        target.facing = (f.facing * -1) as 1 | -1;
      }
    }

    // Auto-grab check for walking players into close standing standard enemies
    if (
      f.team === 'player' &&
      (f.state === 'walk' || f.state === 'run') &&
      !f.heldPropId &&
      f.z === 0
    ) {
      for (const e of ctx.fighters) {
        if (
          e.team === 'enemy' &&
          !e.isBoss &&
          (e.state === 'idle' || e.state === 'walk' || e.state === 'hurt') &&
          e.z === 0 &&
          Math.abs(e.x - f.x) < 22 &&
          Math.abs(e.y - f.y) < 12 &&
          Math.sign(e.x - f.x) === f.facing
        ) {
          f.state = 'grabHold';
          f.grabTargetId = e.id;
          f.grabKneesLeft = 2;
          f.grabTimer = 70;
          f.vx = 0;
          f.vy = 0;
          e.state = 'grabbed';
          e.vx = 0;
          e.vy = 0;
          ctx.events.push({ type: 'sfx', sfx: 'grab' });
          break;
        }
      }
    }

    // Active attack hitbox evaluation
    if (isAttackState(f.state)) {
      const data = ATTACK_DATA[f.state];
      const elapsed = data.duration - f.stateTimer;
      if (elapsed >= data.activeStart && elapsed <= data.activeEnd) {
        evaluateMeleeHitbox(ctx, f, data);
      }
    }

    // Bowling-ball collision when an enemy is thrown!
    if (f.team === 'enemy' && f.state === 'knockdown' && Math.abs(f.vx) > 5.5) {
      for (const other of ctx.fighters) {
        if (
          other.id === f.id ||
          other.team !== 'enemy' ||
          other.state === 'ko' ||
          other.state === 'knockdown' ||
          f.hitIds.has(other.id)
        ) {
          continue;
        }
        if (Math.abs(other.x - f.x) < 30 && Math.abs(other.y - f.y) < 20) {
          f.hitIds.add(other.id);
          applyDamage(ctx, null, other, 16, Math.sign(f.vx) * 6.4, 5.2, true, 4, 'hit_heavy');
          addScore(ctx, 300);
          spawnSpeechBubble(ctx, other.x, other.y - 68, 'STRIKE!!', '#ffe58f', 52);
        }
      }
    }

    // Integrate 2.5D motion
    f.x += f.vx;
    f.y += f.vy;

    // Air / gravity physics
    if (f.z > 0 || f.vz !== 0) {
      f.z += f.vz;
      f.vz -= GRAVITY;
      if (f.z <= 0) {
        f.z = 0;
        if (f.state === 'knockdown' && Math.abs(f.vz) > 3.2) {
          // Ground bounce on knockdown!
          f.vz = Math.abs(f.vz) * 0.36;
          f.vx *= 0.55;
          ctx.events.push({ type: 'sfx', sfx: 'thud' });
        } else {
          f.vz = 0;
          if (f.state === 'jump' || f.state === 'jumpKick') {
            f.state = 'idle';
            f.vx = 0;
            f.vy = 0;
            if (f.team === 'player') {
              ctx.events.push({ type: 'sfx', sfx: 'land' });
            }
          }
        }
      }
    }

    // Friction on ground during hurt/knockdown/attack
    if (f.z === 0 && (f.state === 'hurt' || f.state === 'knockdown' || f.state === 'ko' || isAttackState(f.state))) {
      f.vx *= 0.82;
      if (Math.abs(f.vx) < 0.15) f.vx = 0;
    }

    // Clamp to walkable lane & camera lock boundaries
    f.y = Math.max(WALK_MIN_Y, Math.min(WALK_MAX_Y, f.y));
    if (f.team === 'player') {
      f.x = Math.max(ctx.lockMinX + 20, Math.min(ctx.lockMaxX - 20, f.x));
    } else if (f.state !== 'ko') {
      f.x = Math.max(ctx.lockMinX - 60, Math.min(ctx.lockMaxX + 60, f.x));
    }

    // Auto-collect nearby coins for snappy River City Ransom flow!
    if (f.team === 'player' && f.state !== 'ko') {
      for (const p of ctx.props) {
        if (
          p.hp > 0 &&
          p.pickupable &&
          (p.kind === 'coin_nickel' || p.kind === 'coin_quarter' || p.kind === 'dollar_bill') &&
          Math.abs(p.x - f.x) < 28 &&
          Math.abs(p.y - f.y) < 18 &&
          p.z < 12
        ) {
          applyConsumable(ctx, f, p);
          p.hp = 0;
        }
      }
    }

    // Keep held prop positioned in fighter's hands
    if (f.heldPropId) {
      const held = ctx.props.find((p) => p.id === f.heldPropId);
      if (held) {
        held.x = f.x + f.facing * 12;
        held.y = f.y;
        held.z = f.z + (held.kind === 'scream_sculpture' ? 46 : 30);
      } else {
        f.heldPropId = null;
      }
    }

    // Advance state timers
    if (f.stateTimer > 0) {
      f.stateTimer--;
      if (f.stateTimer === 0) {
        if (isAttackState(f.state) && f.attackBuffered && f.comboStep < 4) {
          startComboAttack(ctx, f, f.comboStep + 1);
        } else if (f.state === 'knockdown') {
          f.state = 'getup';
          f.stateTimer = 16;
          f.invulnTimer = INVULN_GETUP_FRAMES;
          f.vx = 0;
        } else if (f.state !== 'ko' && f.state !== 'grabHold' && f.state !== 'grabbed') {
          f.state = 'idle';
          f.vx = 0;
          f.vy = 0;
          f.attackBuffered = false;
        }
      }
    }

    if (f.state === 'ko' && f.team === 'enemy' && f.koFadeTimer > 0) {
      f.koFadeTimer--;
    }
  }

  // 2. Update Props (thrown items, bouncing drops, breakables)
  for (const p of ctx.props) {
    if (p.hp <= 0) continue;
    p.lifeTimer--;
    if (p.lifeTimer <= 0 && !p.breakable) {
      p.hp = 0;
      continue;
    }

    if (p.thrown) {
      const isHadouken = p.kind === 'hadouken_orb';
      p.x += p.vx;
      p.y += p.vy;
      if (!isHadouken) {
        p.z += p.vz;
        p.vz -= GRAVITY * 0.45;
        p.rot += p.vx * 0.09;
      } else {
        // Blazing Akira energy trail behind the Hadouken orb!
        ctx.lightTrails.push({
          x: p.x,
          y: p.y,
          z: p.z,
          color: '#2cf2ff',
          width: 14,
          alpha: 0.9,
          life: 12,
          maxLife: 12,
        });
      }

      // Hit enemies (AND selfishly blast co-op partners on Hadouken orbs!!)
      for (const f of ctx.fighters) {
        const isFriendlyFire = isHadouken && p.ownerTeam === 'player' && f.team === 'player' && !p.hitIds.has(f.id);
        if (f.state === 'ko' || p.hitIds.has(f.id)) continue;
        if (f.team === p.ownerTeam && !isFriendlyFire) continue;

        if (Math.abs(f.x - p.x) < 30 && Math.abs(f.y - p.y) < Z_HIT_TOLERANCE + (isHadouken ? 8 : 0) && Math.abs(f.z + 28 - p.z) < 44) {
          p.hitIds.add(f.id);
          const isClipper = p.kind === 'clippers';
          const isPlaster = p.kind === 'plaster_bagel' || p.kind === 'scream_sculpture';
          const dmg = isFriendlyFire ? Math.max(4, Math.round((p.damage || 22) * 0.35)) : (p.damage || 22);
          applyDamage(
            ctx,
            null,
            f,
            dmg,
            Math.sign(p.vx) * (isFriendlyFire ? 5.2 : 7.2),
            isFriendlyFire ? 4.0 : 5.6,
            true,
            5,
            isHadouken ? 'special_blast' : isPlaster ? 'plaster_shatter' : 'hit_heavy',
            isClipper
          );
          if (isFriendlyFire) {
            spawnSpeechBubble(ctx, f.x, f.y - 76, 'HEY!! WATCH THE FIREBALL!!', '#ff2e88', 75);
          }
          if (isPlaster) {
            spawnPlasterShatter(ctx, p.x, p.y, p.z, 18);
          }
          if (!p.piercing) {
            p.hp = 0;
            break;
          }
        }
      }

      // Thrown items can smash Mister Softee's open service window!!
      for (const h of ctx.hazards) {
        if (h.kind === 'mister_softee' && h.active && h.windowOpen && p.ownerTeam === 'player') {
          if (Math.abs(h.x - p.x) < h.width * 0.55 && Math.abs(h.y - p.y) < 34) {
            h.hp = Math.max(0, h.hp - (p.damage + 18));
            spawnPlasterShatter(ctx, p.x, p.y, p.z, 24);
            ctx.screenShake = 8;
            ctx.hitStop = 6;
            ctx.events.push({ type: 'sfx', sfx: 'plaster_shatter' });
            spawnSpeechBubble(ctx, h.x, h.y - 86, 'MY ICE CREAM TRUCK!!', '#ff2e88', 75);
            addScore(ctx, 600);
            p.hp = 0;
          }
        }
      }

      if (p.z <= 0) {
        p.z = 0;
        if (p.kind === 'plaster_bagel' || p.kind === 'coaster_shuriken' || p.kind === 'ice_bomb') {
          spawnPlasterShatter(ctx, p.x, p.y, 4, 12);
          ctx.events.push({ type: 'sfx', sfx: 'plaster_shatter' });
          p.hp = 0;
        } else {
          p.thrown = false;
          p.pickupable = true;
          p.vx = 0;
          p.vz = 0;
        }
      }
    } else if (p.z > 0 || p.vz !== 0) {
      p.x += p.vx;
      p.z += p.vz;
      p.vz -= GRAVITY;
      if (p.z <= 0) {
        p.z = 0;
        p.vz = 0;
        p.vx = 0;
      }
    }
  }

  // 3. Remove faded enemies & dead props
  ctx.fighters = ctx.fighters.filter((f) => !(f.team === 'enemy' && f.state === 'ko' && f.koFadeTimer <= 0));
  ctx.props = ctx.props.filter((p) => p.hp > 0);

  // 4. Update particles, light trails, bubbles, damage numbers
  for (const pt of ctx.particles) {
    pt.x += pt.vx;
    pt.y += pt.vy;
    pt.z += pt.vz;
    if (pt.kind === 'plaster' || pt.kind === 'spark') {
      pt.vz -= GRAVITY * 0.4;
      if (pt.z < 0) {
        pt.z = 0;
        pt.vz *= -0.35;
        pt.vx *= 0.6;
      }
    } else if (pt.kind === 'ring') {
      pt.size += 5.2;
    }
    pt.life--;
    pt.alpha = Math.max(0, pt.life / pt.maxLife);
  }
  ctx.particles = ctx.particles.filter((pt) => pt.life > 0);

  for (const tr of ctx.lightTrails) {
    tr.life--;
    tr.alpha = Math.max(0, (tr.life / tr.maxLife) * 0.8);
  }
  ctx.lightTrails = ctx.lightTrails.filter((tr) => tr.life > 0);

  // Bouncing Anxiety / Stress Bubbles mechanic!!
  // When players are hurt (<= 60% HP), speech bubbles refuse to disappear and bounce around the screen as neurotic stress!
  // Healing back above 72% HP pops ALL bouncing stress bubbles into emerald relief sparkles!
  const livingPlayers = ctx.fighters.filter((f) => f.team === 'player' && f.state !== 'ko');
  const minHpRatio =
    livingPlayers.length > 0
      ? Math.min(...livingPlayers.map((p) => p.hp / Math.max(1, p.maxHp)))
      : 1;
  const stressed = minHpRatio <= 0.6;
  const healthyRelief = minHpRatio > 0.72;
  let bouncingCount = ctx.bubbles.filter((b) => b.stressBouncing).length;
  let poppedStress = false;

  for (const b of ctx.bubbles) {
    if (b.stressBouncing) {
      if (healthyRelief) {
        b.timer = 0;
        poppedStress = true;
        spawnHitSparks(ctx, ctx.lockMinX + b.x, Math.max(WALK_MIN_Y, Math.min(WALK_MAX_Y, b.y)), 18, false, '#46ff8a');
      } else {
        b.x += b.vx ?? 1.8;
        b.y += b.vy ?? 1.3;
        if (b.x < 78) {
          b.x = 78;
          b.vx = Math.abs(b.vx ?? 1.8);
        } else if (b.x > VIEW_W - 78) {
          b.x = VIEW_W - 78;
          b.vx = -Math.abs(b.vx ?? 1.8);
        }
        if (b.y < 74) {
          b.y = 74;
          b.vy = Math.abs(b.vy ?? 1.3);
        } else if (b.y > VIEW_H - 22) {
          b.y = VIEW_H - 22;
          b.vy = -Math.abs(b.vy ?? 1.3);
        }
      }
      continue;
    }

    b.timer--;
    if (b.timer <= 1 && stressed && bouncingCount < 5) {
      b.stressBouncing = true;
      b.timer = 9999;
      b.x = Math.max(84, Math.min(VIEW_W - 84, b.x - ctx.lockMinX));
      b.y = Math.max(80, Math.min(VIEW_H - 40, b.y));
      b.vx = (bouncingCount % 2 === 0 ? 1 : -1) * (1.5 + (bouncingCount % 3) * 0.45);
      b.vy = (bouncingCount % 3 === 0 ? -1 : 1) * (1.1 + (bouncingCount % 2) * 0.4);
      bouncingCount++;
    }
  }
  ctx.bubbles = ctx.bubbles.filter((b) => b.timer > 0);
  if (poppedStress && livingPlayers[0]) {
    ctx.events.push({ type: 'sfx', sfx: 'heal' });
    spawnSpeechBubble(ctx, livingPlayers[0].x, livingPlayers[0].y - 76, 'PHEW! DEEP BREATH!', '#46ff8a', 60);
  }

  for (const d of ctx.damageNumbers) {
    d.y += d.vy;
    d.timer--;
  }
  ctx.damageNumbers = ctx.damageNumbers.filter((d) => d.timer > 0);
}

function evaluateMeleeHitbox(
  ctx: CombatContext,
  attacker: Fighter,
  data: (typeof ATTACK_DATA)[keyof typeof ATTACK_DATA]
): void {
  const isRadial = attacker.state === 'special' || attacker.state === 'tatsumaki';
  const isPowerMove =
    attacker.state === 'special' ||
    attacker.state === 'hadouken' ||
    attacker.state === 'shoryuken' ||
    attacker.state === 'tatsumaki';
  const hitCenterX = isRadial ? attacker.x : attacker.x + attacker.facing * (data.reach * 0.55);
  const halfW = isRadial ? data.reach : data.reach * 0.6;
  const heatMult = attacker.team === 'player' ? getComboHeatDamageMult(getComboHeatLevel(ctx.comboHits)) : 1.0;

  // Hit opposing fighters — AND selfishly hurt co-op partners when unleashing Power Moves / Specials!!
  for (const defender of ctx.fighters) {
    if (defender.id === attacker.id) continue;
    const isSelfishFriendlyFire =
      isPowerMove && attacker.team === 'player' && defender.team === 'player';
    if (defender.team === attacker.team && !isSelfishFriendlyFire) continue;
    if (defender.state === 'ko' || attacker.hitIds.has(defender.id)) continue;

    const dx = Math.abs(defender.x - hitCenterX);
    const dy = Math.abs(defender.y - attacker.y);
    const dz = Math.abs(defender.z - attacker.z);

    if (dx <= halfW + 14 && dy <= data.yTol && dz <= 52) {
      attacker.hitIds.add(defender.id);
      const dir = defender.x >= attacker.x ? 1 : -1;
      const isClipper =
        attacker.archetype === 'clipper_punk' || attacker.archetype === 'boss_mohawk_queen';
      const baseDmg = Math.round(attacker.atk * data.damageMult * heatMult);
      const finalDmg = isSelfishFriendlyFire ? Math.max(4, Math.round(baseDmg * 0.42)) : baseDmg;
      applyDamage(
        ctx,
        attacker,
        defender,
        finalDmg,
        dir * (isSelfishFriendlyFire ? data.knockbackX * 0.7 : data.knockbackX),
        isSelfishFriendlyFire ? Math.min(5.5, data.knockupZ) : data.knockupZ,
        data.knockdown,
        data.hitstop,
        data.sfx,
        isClipper
      );
      if (isSelfishFriendlyFire) {
        spawnSpeechBubble(
          ctx,
          attacker.x,
          attacker.y - 84,
          'EVERY MAN FOR HIMSELF!!',
          '#ffae34',
          72
        );
        spawnSpeechBubble(
          ctx,
          defender.x,
          defender.y - 72,
          'HEY!! WATCH IT, PAUL!!',
          '#ff2e88',
          72
        );
      } else if (attacker.team === 'player') {
        attacker.panic = Math.min(attacker.maxPanic, attacker.panic + data.panicGain);
      }
    }
  }

  // Hit breakable street props (trash cans, phone booths, amp stacks, flame barrels!)
  if (attacker.team === 'player') {
    for (const p of ctx.props) {
      if (!p.breakable || p.hp <= 0 || attacker.hitIds.has(p.id)) continue;
      if (Math.abs(p.x - hitCenterX) <= halfW + 16 && Math.abs(p.y - attacker.y) <= data.yTol + 6) {
        attacker.hitIds.add(p.id);
        p.hp -= Math.round(attacker.atk * data.damageMult);
        spawnHitSparks(ctx, p.x, p.y, 18, true, '#2cf2ff');
        ctx.events.push({ type: 'sfx', sfx: 'smash' });
        ctx.screenShake = Math.max(ctx.screenShake, 4);
        if (p.hp <= 0) {
          addScore(ctx, 250);
          spawnPlasterShatter(ctx, p.x, p.y, 12, 14);
          if (p.dropKind) {
            const isConsumable =
              p.dropKind === 'coffee' ||
              p.dropKind === 'bagel_food' ||
              p.dropKind === 'diner_pie' ||
              p.dropKind === 'coin_quarter' ||
              p.dropKind === 'dollar_bill';
            ctx.props.push({
              id: ctx.nextId(),
              kind: p.dropKind,
              x: p.x,
              y: p.y,
              z: 18,
              vx: (Math.random() - 0.5) * 1.5,
              vy: 0,
              vz: 4.8,
              hp: 1,
              breakable: false,
              pickupable: true,
              consumable: isConsumable,
              thrown: false,
              ownerTeam: null,
              piercing: p.dropKind === 'scream_sculpture',
              damage: p.dropKind === 'scream_sculpture' ? 34 : 24,
              rot: 0,
              hitIds: new Set(),
              lifeTimer: 1200,
            });
          }
        }
      }
    }

    // Melee attacks can also damage Mister Softee truck when service window is open!
    for (const h of ctx.hazards) {
      if (h.kind === 'mister_softee' && h.active && h.windowOpen && !attacker.hitIds.has(h.id)) {
        if (Math.abs(h.x - hitCenterX) <= halfW + h.width * 0.4 && Math.abs(h.y - attacker.y) <= 34) {
          attacker.hitIds.add(h.id);
          h.hp = Math.max(0, h.hp - Math.round(attacker.atk * data.damageMult));
          spawnHitSparks(ctx, h.x, h.y, 28, true, '#2cf2ff');
          ctx.screenShake = 6;
          ctx.hitStop = 5;
          ctx.events.push({ type: 'sfx', sfx: 'hit_heavy' });
          addScore(ctx, 350);
        }
      }
    }
  }
}
