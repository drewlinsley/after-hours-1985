import { ATTACK_DATA, WALK_MAX_Y, WALK_MIN_Y } from './constants';
import {
  applyDamage,
  isAttackState,
  isBusyState,
  spawnHitSparks,
  spawnSpeechBubble,
  type CombatContext,
} from './combat';
import type { Fighter, PropKind, VehicleHazard } from './types';

export function stepEnemyAI(ctx: CombatContext, crazyAggro: number): void {
  const players = ctx.fighters.filter((f) => f.team === 'player' && f.state !== 'ko');
  if (players.length === 0) return;

  const enemies = ctx.fighters.filter((f) => f.team === 'enemy' && f.state !== 'ko');

  // Slot coordinator: at most 2 standard enemies actively crowd each player (classic Konami/SoR fairness!)
  const maxAttackers = Math.min(4, players.length * 2 + (crazyAggro >= 4 ? 1 : 0));
  const sortedByDist = [...enemies].sort((a, b) => {
    const da = nearestPlayerDist(a, players);
    const db = nearestPlayerDist(b, players);
    return da - db;
  });

  let activeSlots = 0;
  for (const e of sortedByDist) {
    if (e.isBoss || activeSlots < maxAttackers) {
      e.aiRole = 'attacker';
      if (!e.isBoss) activeSlots++;
    } else {
      e.aiRole = 'flanker';
    }
  }

  const aggroSpeedMult = 1 + Math.min(0.28, crazyAggro * 0.045);

  for (const e of enemies) {
    if (e.aiActionCooldown > 0) e.aiActionCooldown--;
    if (isBusyState(e.state)) {
      // Windup telegraph -> release actual strike!
      if (e.state === 'windup' && e.stateTimer <= 1) {
        releaseEnemyStrike(ctx, e, players);
      }
      continue;
    }

    const target = nearestPlayer(e, players);
    const dx = target.x - e.x;
    const dy = target.y - e.y;
    const distX = Math.abs(dx);
    const distY = Math.abs(dy);
    e.facing = dx >= 0 ? 1 : -1;

    // Boss special patterns
    if (e.isBoss) {
      stepBossAI(ctx, e, target, dx, dy, aggroSpeedMult);
      continue;
    }

    // Standard flanking vs attacking behavior
    if (e.aiRole === 'flanker') {
      const orbitDist = 135;
      const desiredX = target.x + (e.x < target.x ? -orbitDist : orbitDist);
      const desiredY = Math.max(WALK_MIN_Y + 8, Math.min(WALK_MAX_Y - 8, target.y + (Math.sin(e.animTime * 2 + e.aiTimer) * 44)));
      moveTowards(e, desiredX, desiredY, e.speed * 0.72 * aggroSpeedMult);
      continue;
    }

    // Clipper punk dash telegraph!
    if (e.archetype === 'clipper_punk' && distX < 155 && distX > 65 && distY < 24 && e.aiActionCooldown <= 0) {
      e.state = 'windup';
      e.stateTimer = 18;
      e.vx = 0;
      e.vy = 0;
      e.aiActionCooldown = 110;
      spawnSpeechBubble(ctx, e.x, e.y - 72, 'MOHAWK TIME!!', '#ff2e88', 55);
      ctx.events.push({ type: 'sfx', sfx: 'clippers' });
      continue;
    }

    // Burglar throws props from mid-range
    if (e.archetype === 'burglar' && distX > 85 && distX < 210 && distY < 26 && e.aiActionCooldown <= 0) {
      throwEnemyProjectile(ctx, e, 'plaster_bagel', 6.4, 14);
      e.aiActionCooldown = 130;
      continue;
    }

    // Move into strike slot
    const attackRange = e.archetype === 'bouncer' ? 50 : 42;
    const desiredX = target.x - Math.sign(dx || 1) * (attackRange - 6);
    if (distX > attackRange || distY > 15) {
      moveTowards(e, desiredX, target.y, e.speed * aggroSpeedMult);
    } else if (e.aiActionCooldown <= 0) {
      e.state = 'windup';
      e.stateTimer = e.archetype === 'bouncer' ? 20 : 13;
      e.vx = 0;
      e.vy = 0;
      e.aiActionCooldown = Math.max(36, 68 - crazyAggro * 4);
    } else {
      e.vx = 0;
      e.vy = 0;
      e.state = 'idle';
    }
  }
}

function isSuperMonster(arch: string): boolean {
  return arch.startsWith('monster_');
}

function stepBossAI(
  ctx: CombatContext,
  boss: Fighter,
  target: Fighter,
  dx: number,
  dy: number,
  aggroMult: number
): void {
  const distX = Math.abs(dx);
  const distY = Math.abs(dy);
  const hpRatio = boss.hp / boss.maxHp;
  boss.aiPhase = hpRatio < 0.5 ? 2 : 1;

  // CYOA Secret Super-Monster Boss AI (Trait Projectiles + Telegraphed Lethal HEAD-BITE!)
  if (isSuperMonster(boss.archetype)) {
    if (boss.aiActionCooldown <= 0) {
      if (distX > 115 && boss.archetype !== 'monster_punk') {
        if (boss.archetype === 'monster_marcy') {
          for (const sy of [-0.9, 0.9]) throwEnemyProjectile(ctx, boss, 'hadouken_orb', 7.4, 18, sy);
          spawnSpeechBubble(ctx, boss.x, boss.y - 96, 'TOUCH THE BURNS, PAUL!!', '#ff6a24', 72);
        } else if (boss.archetype === 'monster_kiki') {
          throwEnemyProjectile(ctx, boss, 'plaster_bagel', 7.4, 20, -0.7);
          throwEnemyProjectile(ctx, boss, 'scream_sculpture', 6.8, 22, 0.7);
          spawnSpeechBubble(ctx, boss.x, boss.y - 96, 'CASTING YOUR SKULL!!', '#eef3ff', 72);
        } else if (boss.archetype === 'monster_julie') {
          for (const sy of [-1.4, 0, 1.4]) throwEnemyProjectile(ctx, boss, 'coaster_shuriken', 8.0, 16, sy);
          spawnSpeechBubble(ctx, boss.x, boss.y - 96, 'NOBODY EVER LEAVES ME!!', '#ff2e88', 72);
        } else if (boss.archetype === 'monster_gail') {
          for (const sy of [-1.0, 1.0]) throwEnemyProjectile(ctx, boss, 'ice_bomb', 7.6, 20, sy);
          spawnSpeechBubble(ctx, boss.x, boss.y - 96, 'BRAIN-FREEZE JUSTICE!!', '#2cf2ff', 72);
        } else if (boss.archetype === 'monster_june') {
          for (const sy of [-1.2, 0, 1.2]) throwEnemyProjectile(ctx, boss, 'coaster_shuriken', 7.2, 18, sy);
          spawnSpeechBubble(ctx, boss.x, boss.y - 96, 'STAY INSIDE MY ART!!', '#ffae34', 72);
        }
        boss.aiActionCooldown = boss.aiPhase === 2 ? 64 : 88;
        return;
      }

      if (distX < 145 && distY < 30) {
        // Telegraphed Lethal HEAD-BITE LUNGE!! (Jump [K] or move off-lane to dodge!)
        boss.state = 'windup';
        boss.stateTimer = boss.aiPhase === 2 ? 20 : 25;
        boss.vx = 0;
        boss.vy = 0;
        boss.aiActionCooldown = boss.aiPhase === 2 ? 68 : 92;
        spawnSpeechBubble(ctx, boss.x, boss.y - 102, '!! JAW WIDE OPEN — JUMP [K] !!', '#ff1744', 52);
        ctx.events.push({ type: 'sfx', sfx: 'ego_unhinged' });
        return;
      }
    }

    // Relentless pursuit between attacks
    const strikeRange = 64;
    const desiredX = target.x - Math.sign(dx || 1) * (strikeRange - 10);
    if (distX > strikeRange || distY > 18) {
      moveTowards(boss, desiredX, target.y, boss.speed * (boss.aiPhase === 2 ? 1.22 : 1.05) * aggroMult);
    } else if (boss.aiActionCooldown <= 0) {
      boss.state = 'windup';
      boss.stateTimer = boss.aiPhase === 2 ? 15 : 19;
      boss.vx = 0;
      boss.vy = 0;
      boss.aiActionCooldown = boss.aiPhase === 2 ? 46 : 64;
    } else {
      boss.vx = 0;
      boss.vy = 0;
      boss.state = 'idle';
    }
    return;
  }

  // Boss-specific signature moves
  if (boss.archetype === 'boss_julie' && distX > 80 && boss.aiActionCooldown <= 0) {
    // 3-way razor coaster portraits!
    for (const spreadY of [-1.2, 0, 1.2]) {
      throwEnemyProjectile(ctx, boss, 'coaster_shuriken', 7.2, 13, spreadY);
    }
    spawnSpeechBubble(ctx, boss.x, boss.y - 78, "HE'S THE BURGLAR!!", '#ff2e88', 65);
    boss.aiActionCooldown = boss.aiPhase === 2 ? 78 : 108;
    return;
  }

  if (boss.archetype === 'boss_alley_gunman' && distX > 95 && distY < 26 && boss.aiActionCooldown <= 0) {
    // Telegraphed gunshot line!
    ctx.hazards.push({
      id: ctx.nextId(),
      kind: 'gunshot_line',
      x: boss.x,
      y: boss.y,
      vx: boss.facing * 18,
      width: 480,
      height: 12,
      telegraphTimer: 36,
      active: false,
      facing: boss.facing,
      damage: 22,
      hp: 1,
      maxHp: 1,
      windowOpen: false,
      phaseTimer: 16,
      passCount: 0,
      hitIds: new Set(),
    });
    boss.state = 'windup';
    boss.stateTimer = 36;
    boss.vx = 0;
    boss.vy = 0;
    boss.aiActionCooldown = 135;
    spawnSpeechBubble(ctx, boss.x, boss.y - 78, 'WRONG WINDOW, PAL!', '#ff4444', 65);
    return;
  }

  if ((boss.archetype === 'boss_neil' || boss.archetype === 'boss_pepe') && distX > 110 && boss.aiActionCooldown <= 0) {
    throwEnemyProjectile(ctx, boss, boss.archetype === 'boss_neil' ? 'scream_sculpture' : 'plaster_bagel', 6.8, 17);
    spawnSpeechBubble(
      ctx,
      boss.x,
      boss.y - 78,
      boss.archetype === 'boss_neil' ? 'UGLIER THE ART, HIGHER THE PRICE!' : 'IS THAT GEORGE SEGAL?!',
      '#ffe58f',
      74
    );
    boss.aiActionCooldown = 115;
    return;
  }

  if (boss.archetype === 'boss_gail' && distX > 90 && boss.aiActionCooldown <= 0) {
    throwEnemyProjectile(ctx, boss, 'ice_bomb', 7.4, 16);
    spawnSpeechBubble(ctx, boss.x, boss.y - 78, 'LYNCH MOB!! GET HIM!!', '#2cf2ff', 65);
    boss.aiActionCooldown = boss.aiPhase === 2 ? 72 : 102;
    return;
  }

  if (boss.archetype === 'boss_mohawk_queen' && distX > 65 && distX < 185 && distY < 24 && boss.aiActionCooldown <= 0) {
    boss.state = 'windup';
    boss.stateTimer = 16;
    boss.vx = 0;
    boss.vy = 0;
    boss.aiActionCooldown = 84;
    spawnSpeechBubble(ctx, boss.x, boss.y - 78, 'FREE MOHAWK NIGHT!!', '#ff2e88', 62);
    ctx.events.push({ type: 'sfx', sfx: 'clippers' });
    return;
  }

  // Approach & strike
  const strikeRange = boss.archetype === 'boss_kafka_doorman' ? 58 : 48;
  const desiredX = target.x - Math.sign(dx || 1) * (strikeRange - 8);
  if (distX > strikeRange || distY > 16) {
    moveTowards(boss, desiredX, target.y, boss.speed * (boss.aiPhase === 2 ? 1.16 : 1.0) * aggroMult);
  } else if (boss.aiActionCooldown <= 0) {
    boss.state = 'windup';
    boss.stateTimer = boss.aiPhase === 2 ? 13 : 17;
    boss.vx = 0;
    boss.vy = 0;
    boss.aiActionCooldown = boss.aiPhase === 2 ? 42 : 58;
  } else {
    boss.vx = 0;
    boss.vy = 0;
    boss.state = 'idle';
  }
}

function releaseEnemyStrike(ctx: CombatContext, e: Fighter, players: Fighter[]): void {
  if (e.archetype === 'boss_alley_gunman') {
    e.state = 'idle';
    return;
  }

  // Super-Monster Lethal HEAD-BITE CHOMP LUNGE!
  if (isSuperMonster(e.archetype)) {
    e.state = 'runAttack';
    e.stateTimer = ATTACK_DATA.runAttack.duration + 4;
    e.hitIds.clear();
    e.vx = e.facing * (e.aiPhase === 2 ? 9.8 : 8.4);
    e.vy = 0;
    e.speedTrailTimer = 18;
    ctx.events.push({ type: 'sfx', sfx: 'whoosh_heavy' });

    // Immediate chomp check if a grounded player failed to jump [K] or dodge!
    for (const p of players) {
      if (p.state === 'ko' || p.invulnTimer > 0 || p.z >= 18) continue;
      const inFront = (p.x - e.x) * e.facing >= -16 && Math.abs(p.x - e.x) <= 84;
      if (inFront && Math.abs(p.y - e.y) <= 28) {
        const chompDmg = Math.round(e.atk * 2.05);
        applyDamage(ctx, e, p, chompDmg, e.facing * 7.5, 6.2, true, 8, 'hit_heavy');
        e.hitIds.add(p.id);
        spawnHitSparks(ctx, p.x, p.y, 44, true);
        spawnSpeechBubble(ctx, p.x, p.y - 84, 'CHOMP!! MY HEAD!!', '#ff1744', 65);
        ctx.screenShake = Math.max(ctx.screenShake, 12);
      }
    }
    return;
  }

  const isDasher =
    e.archetype === 'clipper_punk' ||
    e.archetype === 'boss_mohawk_queen' ||
    e.archetype === 'boss_cabbie';

  if (isDasher && Math.abs(nearestPlayer(e, players).x - e.x) > 54) {
    e.state = 'runAttack';
    e.stateTimer = ATTACK_DATA.runAttack.duration;
    e.hitIds.clear();
    e.vx = e.facing * (e.isBoss ? 7.6 : 5.8);
    e.vy = 0;
    e.speedTrailTimer = 14;
    ctx.events.push({ type: 'sfx', sfx: 'whoosh' });
    return;
  }

  const heavy = e.isBoss || e.archetype === 'bouncer';
  const move = heavy ? 'attack4' : 'attack2';
  e.state = move;
  e.stateTimer = ATTACK_DATA[move].duration;
  e.hitIds.clear();
  e.vx = e.facing * 1.4;
  e.vy = 0;
  ctx.events.push({ type: 'sfx', sfx: heavy ? 'whoosh_heavy' : 'whoosh' });
}

function throwEnemyProjectile(
  ctx: CombatContext,
  e: Fighter,
  kind: PropKind,
  speed: number,
  damage: number,
  vy = 0
): void {
  e.state = 'throwItem';
  e.stateTimer = 18;
  e.vx = 0;
  e.vy = 0;
  ctx.props.push({
    id: ctx.nextId(),
    kind,
    x: e.x + e.facing * 20,
    y: e.y,
    z: 34,
    vx: e.facing * speed,
    vy,
    vz: kind === 'coaster_shuriken' ? 0.2 : 1.6,
    hp: 1,
    breakable: false,
    pickupable: false,
    consumable: false,
    thrown: true,
    ownerTeam: 'enemy',
    piercing: false,
    damage,
    rot: 0,
    hitIds: new Set(),
    lifeTimer: 110,
  });
  ctx.events.push({ type: 'sfx', sfx: 'throw' });
}

export function stepHazards(ctx: CombatContext): void {
  const players = ctx.fighters.filter((f) => f.team === 'player' && f.state !== 'ko');

  for (const h of ctx.hazards) {
    if (h.kind === 'checker_cab' || h.kind === 'mister_softee') {
      stepVehicleHazard(ctx, h, players);
    } else if (h.kind === 'gunshot_line') {
      if (h.telegraphTimer > 0) {
        h.telegraphTimer--;
        if (h.telegraphTimer === 0) {
          h.active = true;
          ctx.screenShake = Math.max(ctx.screenShake, 7);
          ctx.events.push({ type: 'sfx', sfx: 'gunshot' });
          ctx.events.push({ type: 'flash', color: '#ff2222', intensity: 0.65 });
          // Evaluate line damage
          for (const p of players) {
            const ahead = h.facing === 1 ? p.x >= h.x : p.x <= h.x;
            if (ahead && Math.abs(p.y - h.y) < 18 && p.z < 26) {
              applyDamage(ctx, null, p, h.damage, h.facing * 7.5, 5.2, true, 5, 'hit_heavy');
            }
          }
        }
      } else {
        h.phaseTimer--;
        if (h.phaseTimer <= 0) h.hp = 0;
      }
    } else if (h.kind === 'subway_steam') {
      h.phaseTimer++;
      const cycle = h.phaseTimer % 180;
      h.telegraphTimer = cycle >= 100 && cycle < 130 ? 130 - cycle : 0;
      h.active = cycle >= 130 && cycle < 170;
      if (h.active) {
        if (h.phaseTimer % 3 === 0) {
          ctx.particles.push({
            x: h.x + (Math.random() - 0.5) * 24,
            y: h.y,
            z: 6,
            vx: (Math.random() - 0.5) * 0.6,
            vy: 0,
            vz: 3.4 + Math.random() * 1.4,
            size: 10 + Math.random() * 8,
            color: '#99ffcb',
            alpha: 0.55,
            life: 24,
            maxLife: 24,
            kind: 'smoke',
          });
        }
        for (const p of players) {
          if (Math.abs(p.x - h.x) < 26 && Math.abs(p.y - h.y) < 18 && p.z < 40) {
            applyDamage(ctx, null, p, 10, (p.x >= h.x ? 1 : -1) * 4.5, 6.0, true, 3, 'steam');
          }
        }
      }
    }
  }

  ctx.hazards = ctx.hazards.filter((h) => h.hp > 0);
}

function stepVehicleHazard(ctx: CombatContext, h: VehicleHazard, players: Fighter[]): void {
  const isSoftee = h.kind === 'mister_softee';

  if (h.telegraphTimer > 0) {
    h.telegraphTimer--;
    if (h.telegraphTimer === 48) {
      ctx.events.push({ type: 'sfx', sfx: isSoftee ? 'softee_bell' : 'cab_horn' });
    }
    if (h.telegraphTimer === 0) {
      h.active = true;
      h.windowOpen = false;
      h.hitIds.clear();
    }
    return;
  }

  // Mister Softee parks with an open service window every 2nd pass so players can smash & throw bagels inside!
  if (isSoftee && h.windowOpen) {
    h.phaseTimer--;
    if (h.phaseTimer <= 0) {
      h.windowOpen = false;
      h.vx = h.facing * 7.8;
    }
    return;
  }

  if (h.active) {
    h.x += h.vx;

    // Signature Akira Red Taillight Ribbon Trails!!
    const tailX = h.x - h.facing * (h.width * 0.48);
    ctx.lightTrails.push({
      x: tailX,
      y: h.y - 4,
      z: 22,
      color: '#ff1e4d',
      width: 7,
      alpha: 0.92,
      life: 26,
      maxLife: 26,
    });
    ctx.lightTrails.push({
      x: tailX,
      y: h.y + 4,
      z: 18,
      color: '#ff4d24',
      width: 5,
      alpha: 0.85,
      life: 22,
      maxLife: 22,
    });

    // Park mid-screen for open-window counterattack phase (Mister Softee boss)
    const midX = (ctx.lockMinX + ctx.lockMaxX) * 0.5;
    if (isSoftee && h.passCount % 2 === 1 && Math.abs(h.x - midX) < 12 && !h.windowOpen) {
      h.windowOpen = true;
      h.vx = 0;
      h.phaseTimer = 175;
      spawnSpeechBubble(ctx, h.x, h.y - 88, 'THROW BAGELS IN THE WINDOW!!', '#46ff8a', 90);
      return;
    }

    // Check vehicle collision against players (and even enemies for chaotic arcade fun!)
    for (const f of ctx.fighters) {
      if (f.state === 'ko' || h.hitIds.has(f.id)) continue;
      if (f.team === 'enemy' && f.isBoss) continue;
      if (Math.abs(f.x - h.x) < h.width * 0.46 && Math.abs(f.y - h.y) < 24 && f.z < 38) {
        h.hitIds.add(f.id);
        applyDamage(ctx, null, f, h.damage, h.facing * 10.5, 7.2, true, 6, 'hit_heavy');
        spawnHitSparks(ctx, f.x, f.y, 20, true, '#ffae34');
      }
    }

    // Exited arena -> schedule next pass!
    const outLeft = h.facing === -1 && h.x < ctx.lockMinX - 180;
    const outRight = h.facing === 1 && h.x > ctx.lockMaxX + 180;
    if (outLeft || outRight) {
      h.active = false;
      h.passCount++;
      h.facing = (h.facing * -1) as 1 | -1;
      const targetPlayer = players[Math.floor(Math.random() * players.length)];
      h.y = targetPlayer
        ? Math.max(WALK_MIN_Y + 20, Math.min(WALK_MAX_Y - 14, targetPlayer.y))
        : 270;
      h.x = h.facing === 1 ? ctx.lockMinX - 140 : ctx.lockMaxX + 140;
      h.vx = h.facing * (isSoftee ? 6.8 : 9.6);
      h.telegraphTimer = isSoftee ? 95 : 135;
    }
  }
}

function moveTowards(f: Fighter, tx: number, ty: number, speed: number): void {
  const dx = tx - f.x;
  const dy = ty - f.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) {
    f.vx = 0;
    f.vy = 0;
    f.state = 'idle';
    return;
  }
  f.vx = (dx / dist) * speed;
  f.vy = (dy / dist) * speed * 0.65;
  f.state = 'walk';
}

function nearestPlayer(e: Fighter, players: Fighter[]): Fighter {
  let best = players[0];
  let bestD = Infinity;
  for (const p of players) {
    const d = Math.hypot(p.x - e.x, (p.y - e.y) * 1.4);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function nearestPlayerDist(e: Fighter, players: Fighter[]): number {
  const p = nearestPlayer(e, players);
  return Math.hypot(p.x - e.x, (p.y - e.y) * 1.4);
}
