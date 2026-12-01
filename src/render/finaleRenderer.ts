import { VIEW_H, VIEW_W } from '../game/constants';
import { getEgoLabel } from '../game/egoChoices';
import type { GameEngine } from '../game/engine';
import { OFFICE_AUDIT_TYPE_STRING } from '../game/finale';
import { drawFighter } from './characterArt';
import { drawPixelText, drawWrappedPixelText } from './pixelFont';

export function drawFinaleStage(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  const f = engine.finale;
  if (!f) return;
  const players = engine.fighters.filter((p) => p.team === 'player');

  if (f.phase === 'basement_freeze') {
    drawBasementFreeze(ctx, engine, players);
  } else if (f.phase === 'van_escape') {
    drawVanEscape(ctx, engine, players);
  } else {
    drawOffice9AM(ctx, engine, players);
  }
}

/**
 * STAGE 7A — JUNE'S BASEMENT (RED-LIGHT / GREEN-LIGHT PAPIER-MACHE HIDE)
 * Clean 16-bit SNES brick cellar environment (no cluttered painting behind sprites!)
 * with cellar hatch mob silhouettes, turntable, plaster decoys, and clear FREEZE / BREATHE feedback!
 */
function drawBasementFreeze(
  ctx: CanvasRenderingContext2D,
  engine: GameEngine,
  players: GameEngine['fighters']
): void {
  const f = engine.finale!;
  const t = engine.tick;

  // 1. Dark Brick Cellar Wall & Wooden Ceiling Rafters
  ctx.fillStyle = '#110b17';
  ctx.fillRect(0, 44, VIEW_W, VIEW_H - 44);

  // Wooden ceiling joists
  ctx.fillStyle = '#241614';
  ctx.fillRect(0, 44, VIEW_W, 18);
  ctx.fillStyle = '#38221e';
  for (let rx = 20; rx < VIEW_W; rx += 92) {
    ctx.fillRect(rx, 44, 18, 18);
  }

  // Crisp 16-bit brick courses on basement wall (y = 62..224)
  ctx.fillStyle = '#1a1122';
  ctx.fillRect(0, 62, VIEW_W, 162);
  ctx.fillStyle = '#271933';
  for (let by = 68; by < 220; by += 14) {
    const off = (Math.floor(by / 14) % 2) * 18;
    for (let bx = off; bx < VIEW_W; bx += 36) {
      ctx.fillRect(bx, by, 32, 10);
    }
  }

  // Hanging warm cellar lightbulb on left
  ctx.fillStyle = '#0a080f';
  ctx.fillRect(88, 62, 2, 28);
  ctx.fillStyle = '#ffe58f';
  ctx.fillRect(85, 90, 8, 8);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const bulbGlow = ctx.createRadialGradient(89, 94, 3, 89, 120, 110);
  bulbGlow.addColorStop(0, 'rgba(255, 210, 120, 0.32)');
  bulbGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = bulbGlow;
  ctx.fillRect(0, 60, 220, 180);
  ctx.restore();

  // Vintage Vinyl Record Player on crate ("Is That All There Is?") + floating pixel music notes!
  ctx.fillStyle = '#3a221b';
  ctx.fillRect(32, 184, 62, 42);
  ctx.strokeStyle = '#1a0e0c';
  ctx.strokeRect(32, 184, 62, 42);
  ctx.fillStyle = '#191422';
  ctx.fillRect(38, 172, 50, 12);
  ctx.fillStyle = '#ffae34';
  ctx.fillRect(58, 174, 10, 4);
  const noteY = 154 - (t % 38);
  drawPixelText(ctx, '♪', 48 + Math.sin(t * 0.1) * 5, noteY, 1, '#ffae34', 'center', '#09050c');
  drawPixelText(ctx, '♫', 72 - Math.sin(t * 0.1) * 5, noteY + 12, 1, '#ff77b7', 'center', '#09050c');

  // Art workshop shelf with white plaster buckets on right
  ctx.fillStyle = '#33201b';
  ctx.fillRect(516, 154, 102, 8);
  ctx.fillStyle = '#dce4f2';
  ctx.fillRect(528, 134, 22, 20);
  ctx.fillRect(566, 138, 20, 16);
  ctx.fillStyle = '#9aa8c4';
  ctx.fillRect(528, 134, 22, 4);
  ctx.fillRect(566, 138, 20, 4);

  // Grounded stone basement floor (y = 224..360)
  const floorGrad = ctx.createLinearGradient(0, 224, 0, VIEW_H);
  floorGrad.addColorStop(0, '#1e1929');
  floorGrad.addColorStop(1, '#0e0b14');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, 224, VIEW_W, VIEW_H - 224);
  ctx.fillStyle = '#362c4a';
  ctx.fillRect(0, 224, VIEW_W, 3);

  // June watching calmly beside the turntable
  const juneActor = engine.createEnemyFighter('punk', 0, 0);
  (juneActor as { archetype: string }).archetype = 'june';
  juneActor.animTime = t / 60;
  juneActor.facing = 1;
  drawFighter(ctx, juneActor, 114, 240, '#ffae34');

  // Two decoy white papier-mache statues on the cellar floor
  for (const sx of [184, 480]) {
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.beginPath();
    ctx.ellipse(sx, 280, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    const stat = engine.createEnemyFighter('punk', 0, 0);
    (stat as { archetype: string }).archetype = 'art_freak';
    stat.plasterCoat = 1.0;
    stat.facing = sx > 320 ? -1 : 1;
    drawFighter(ctx, stat, sx, 278, '#ffae34');
    drawPixelText(ctx, 'STATUE', sx, 204, 1, '#7a87ab', 'center', '#05060f');
  }

  // Playable Plaster-Encased Player Statue(s)!
  const inDanger = players.some((p) => Math.abs(p.x - f.flashlightX) < f.flashlightWidth * 0.54);
  for (const p of players) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 2, 20, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    drawFighter(ctx, p, p.x, p.y, inDanger ? '#ff2e88' : '#2cf2ff');
    drawPixelText(ctx, 'YOU (STATUE)', p.x, p.y - 76, 1, inDanger ? '#ff2e88' : '#2cf2ff', 'center', '#05060f');
  }

  // Open Cellar Hatch & Sweeping Volumetric Mob Flashlight Beam!
  ctx.fillStyle = '#08050d';
  ctx.fillRect(f.flashlightX - 42, 46, 84, 18);
  ctx.strokeStyle = f.caughtTimer > 0 ? '#ff2e88' : '#ffe55c';
  ctx.lineWidth = 2;
  ctx.strokeRect(f.flashlightX - 42, 46, 84, 18);
  drawPixelText(ctx, 'MOB SEARCH', f.flashlightX, 51, 1, f.caughtTimer > 0 ? '#ff2e88' : '#ffe55c', 'center', null);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const beamGrad = ctx.createLinearGradient(f.flashlightX, 62, f.flashlightX, 344);
  beamGrad.addColorStop(0, f.caughtTimer > 0 ? 'rgba(255, 36, 76, 0.88)' : 'rgba(255, 248, 195, 0.78)');
  beamGrad.addColorStop(0.65, f.caughtTimer > 0 ? 'rgba(255, 36, 76, 0.25)' : 'rgba(255, 224, 130, 0.22)');
  beamGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(f.flashlightX - 18, 62);
  ctx.lineTo(f.flashlightX + 18, 62);
  ctx.lineTo(f.flashlightX + f.flashlightWidth * 0.66, 344);
  ctx.lineTo(f.flashlightX - f.flashlightWidth * 0.66, 344);
  ctx.closePath();
  ctx.fill();

  const pool = ctx.createRadialGradient(f.flashlightX, 286, 6, f.flashlightX, 286, f.flashlightWidth * 0.62);
  pool.addColorStop(0, f.caughtTimer > 0 ? 'rgba(255, 46, 92, 0.48)' : 'rgba(255, 244, 185, 0.42)');
  pool.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = pool;
  ctx.beginPath();
  ctx.ellipse(f.flashlightX, 286, f.flashlightWidth * 0.62, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Clear Red-Light / Green-Light Instruction Banner!
  ctx.fillStyle = 'rgba(8, 9, 20, 0.92)';
  ctx.fillRect(58, 74, 524, 36);
  ctx.strokeStyle = inDanger ? '#ff2e88' : '#46ff8a';
  ctx.lineWidth = 2;
  ctx.strokeRect(58, 74, 524, 36);
  drawPixelText(
    ctx,
    'FINALE 7A: HIDING IN JUNE\'S BASEMENT AS A PLASTER STATUE!',
    VIEW_W / 2,
    80,
    1,
    '#ffae34',
    'center',
    null
  );
  drawPixelText(
    ctx,
    inDanger ? '!! IN BEAM — FREEZE! DO NOT PRESS ANYTHING !!' : 'SAFE! MASH [J] ATTACK TO BREATHE & WAIT OUT THE MOB!',
    VIEW_W / 2,
    95,
    1,
    inDanger ? '#ff2e88' : '#46ff8a',
    'center',
    '#05060f'
  );

  // Dual Progress Gauges: Air / Breath + Mob Leaving %
  ctx.fillStyle = '#14172a';
  ctx.fillRect(42, 334, 180, 14);
  ctx.strokeStyle = '#2cf2ff';
  ctx.strokeRect(42, 334, 180, 14);
  ctx.fillStyle = f.airMeter < 30 ? '#ff2e88' : '#2cf2ff';
  ctx.fillRect(42, 334, Math.round(180 * (f.airMeter / 100)), 14);
  drawPixelText(ctx, `BREATH: ${Math.round(f.airMeter)}%`, 132, 337, 1, '#ffffff', 'center', '#060812');

  ctx.fillStyle = '#14172a';
  ctx.fillRect(240, 334, 358, 14);
  ctx.strokeStyle = '#46ff8a';
  ctx.strokeRect(240, 334, 358, 14);
  ctx.fillStyle = '#46ff8a';
  ctx.fillRect(240, 334, Math.round(358 * (f.escapeProgress / 100)), 14);
  drawPixelText(ctx, `MOB LEAVING: ${Math.round(f.escapeProgress)}%`, 419, 337, 1, '#ffffff', 'center', '#060812');
}

/**
 * STAGE 7B — NEIL & PEPE'S STOLEN ART VAN (BREAK OUT AT DAWN!)
 * Clean cargo van interior: Neil & Pepe shouting in the cab window, sunrise Manhattan skyline
 * streaking past outside, sliding stolen TVs to jump over, and rattling rear doors to smash open!
 */
function drawVanEscape(
  ctx: CanvasRenderingContext2D,
  engine: GameEngine,
  players: GameEngine['fighters']
): void {
  const f = engine.finale!;
  const shakeY = f.potholeTimer <= 26 ? Math.sin(engine.tick * 1.4) * 5 : Math.sin(engine.tick * 0.35) * 1.2;

  ctx.save();
  ctx.translate(0, shakeY);

  // Blazing Akira Orange-Crimson 7:30 AM Manhattan Sunrise outside the open van cargo window!
  const dawn = ctx.createLinearGradient(0, 44, 0, 224);
  dawn.addColorStop(0, '#2a1640');
  dawn.addColorStop(0.45, '#c43b4b');
  dawn.addColorStop(0.8, '#ff9d3b');
  dawn.addColorStop(1, '#ffe89c');
  ctx.fillStyle = dawn;
  ctx.fillRect(0, 44, VIEW_W, 180);

  // Speeding dawn NYC skyscrapers + Twin Towers silhouette outside!
  const scroll = (engine.tick * 10) % 330;
  ctx.fillStyle = 'rgba(26, 14, 34, 0.78)';
  for (let i = -1; i < 7; i++) {
    const bx = i * 110 - (scroll % 110);
    ctx.fillRect(bx, 84 + (i % 3) * 18, 70, 140);
    ctx.fillStyle = 'rgba(255, 225, 145, 0.25)';
    for (let wy = 98 + (i % 3) * 18; wy < 200; wy += 14) {
      ctx.fillRect(bx + 12, wy, 10, 6);
      ctx.fillRect(bx + 36, wy, 10, 6);
    }
    ctx.fillStyle = 'rgba(26, 14, 34, 0.78)';
  }

  // Van roof beam
  ctx.fillStyle = '#1b1e2e';
  ctx.fillRect(0, 44, VIEW_W, 30);
  ctx.fillStyle = '#2d334c';
  ctx.fillRect(0, 72, VIEW_W, 4);

  // Front Cab Bulkhead on the left showing Neil & Pepe driving!
  ctx.fillStyle = '#24293d';
  ctx.fillRect(0, 74, 118, VIEW_H - 74);
  ctx.strokeStyle = '#3e4869';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 74, 118, VIEW_H - 74);
  ctx.fillStyle = '#0d1424';
  ctx.fillRect(14, 96, 88, 62);
  ctx.strokeStyle = '#ffae34';
  ctx.strokeRect(14, 96, 88, 62);
  const neilDriver = engine.createEnemyFighter('boss_neil', 0, 0);
  const pepeDriver = engine.createEnemyFighter('boss_pepe', 0, 0);
  ctx.save();
  ctx.beginPath();
  ctx.rect(14, 96, 88, 62);
  ctx.clip();
  drawFighter(ctx, neilDriver, 42, 178, '#ffae34');
  drawFighter(ctx, pepeDriver, 80, 178, '#46ff8a');
  ctx.restore();
  drawPixelText(ctx, 'NEIL & PEPE', 58, 164, 1, '#ffae34', 'center', '#05060f');
  drawPixelText(ctx, '"GEORGE SEGAL!"', 58, 178, 1, '#ffe58f', 'center', '#05060f');

  // Corrugated steel cargo floor
  ctx.fillStyle = '#181c2b';
  ctx.fillRect(118, 212, 412, VIEW_H - 212);
  ctx.fillStyle = '#293048';
  for (let y = 222; y < VIEW_H; y += 16) {
    ctx.fillRect(118, y, 412, 4);
  }
  ctx.fillStyle = '#3b4466';
  ctx.fillRect(118, 212, 412, 3);

  // Rattling Rear Cargo Doors on the right — visibly cracking as you smash them open!
  const doorOffset = f.shattered ? 96 : 0;
  ctx.fillStyle = '#2d354d';
  ctx.fillRect(526 + doorOffset, 74, 114, 276);
  ctx.fillStyle = '#404c6e';
  ctx.fillRect(530 + doorOffset, 82, 46, 260);
  ctx.strokeStyle = f.potholeTimer <= 26 ? '#ffe55c' : '#ff2e88';
  ctx.lineWidth = 3;
  ctx.strokeRect(526 + doorOffset, 74, 52, 276);
  // Padlock latch bar on left edge of rear door + diagonal crack lines
  ctx.fillStyle = '#ffae34';
  ctx.fillRect(528 + doorOffset, 188, 10, 46);
  ctx.fillStyle = '#ffe58f';
  ctx.fillRect(530 + doorOffset, 192, 4, 38);
  if (f.doorHp < 70 && !f.shattered) {
    ctx.strokeStyle = '#090a14';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(538, 152);
    ctx.lineTo(548, 162);
    ctx.lineTo(542, 174);
    ctx.lineTo(558, 184);
    ctx.stroke();
  }
  if (!f.shattered) {
    const blink = Math.floor(engine.tick / 12) % 2 === 0;
    drawPixelText(ctx, 'SMASH [J] ->', 518, 198, 1, blink ? '#ffe55c' : '#ff2e88', 'right', '#05060f');
    drawPixelText(ctx, 'VAN', 558, 196, 1, '#ffffff', 'center', '#05060f');
    drawPixelText(ctx, 'DOOR', 558, 210, 1, '#ffae34', 'center', '#05060f');
  }

  // Sliding stolen CRT TVs & paint buckets (Jump [K] over them!)
  for (const obs of f.vanObstacles) {
    ctx.fillStyle = '#090a14';
    ctx.fillRect(Math.round(obs.x - 18), Math.round(obs.y - 28), 36, 28);
    ctx.fillStyle = obs.kind === 'tv' ? '#4a5572' : '#ffae34';
    ctx.fillRect(Math.round(obs.x - 16), Math.round(obs.y - 26), 32, 24);
    if (obs.kind === 'tv') {
      ctx.fillStyle = '#2cf2ff';
      ctx.fillRect(Math.round(obs.x - 13), Math.round(obs.y - 23), 20, 15);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(obs.x - 11), Math.round(obs.y - 21), 6, 3);
    }
  }

  // Hopping George Segal Plaster Player(s)!
  for (const p of players) {
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 2, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    drawFighter(ctx, p, p.x, p.y, '#ffae34');
  }

  for (const pt of engine.particles) {
    ctx.save();
    ctx.globalAlpha = pt.alpha;
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x, pt.y - pt.z, pt.size, pt.size);
    ctx.restore();
  }

  ctx.restore();

  // Clear Stage 7B Instructions
  ctx.fillStyle = 'rgba(8, 9, 20, 0.88)';
  ctx.fillRect(42, 48, 556, 26);
  drawPixelText(
    ctx,
    f.potholeTimer <= 26 && !f.shattered
      ? 'POTHOLE JOLT!! PRESS [J] ON RIGHT DOOR FOR 2X DAMAGE!!'
      : 'FINALE 7B: WALK RIGHT, JUMP [K] OVER LOOT & SMASH DOOR WITH [J]!',
    VIEW_W / 2,
    57,
    1,
    f.potholeTimer <= 26 ? '#ff2e88' : '#ffe58f',
    'center',
    '#05060f'
  );

  ctx.fillStyle = '#181426';
  ctx.fillRect(140, 334, 360, 14);
  ctx.strokeStyle = '#ff2e88';
  ctx.strokeRect(140, 334, 360, 14);
  ctx.fillStyle = '#ff2e88';
  ctx.fillRect(140, 334, Math.round(360 * (f.doorHp / f.doorMaxHp)), 14);
  drawPixelText(ctx, `REAR VAN DOOR LATCH: ${Math.round(f.doorHp)}%`, VIEW_W / 2, 337, 1, '#ffffff', 'center', '#05060f');
}

/**
 * STAGE 7C — 9:00 AM METROPOLITAN LIFE OFFICE (25 MADISON AVE)
 * Clean, cohesive 16-bit SNES golden sunrise corporate floor (NO duplicate painted Paul,
 * NO broken black bars!) with swinging Art Deco gates, sunlit cubicle rows, and glowing hero desk!
 */
function drawOffice9AM(
  ctx: CanvasRenderingContext2D,
  engine: GameEngine,
  players: GameEngine['fighters']
): void {
  const f = engine.finale!;

  ctx.save();
  if (f.seated) {
    const cx = 480;
    const cy = 220;
    ctx.translate(cx, cy);
    ctx.scale(f.cameraZoom, f.cameraZoom);
    ctx.translate(-cx, -cy);
  }

  // 1. Golden 9:00 AM Sunrise Sky streaming through towering Art Deco office windows!
  const sky = ctx.createLinearGradient(0, 44, 0, 224);
  sky.addColorStop(0, '#364d80');
  sky.addColorStop(0.45, '#e89654');
  sky.addColorStop(1, '#ffe6a8');
  ctx.fillStyle = sky;
  ctx.fillRect(-160, -80, VIEW_W + 320, 304);

  // Art Deco interior office back wall with tall golden-lit windows!
  ctx.fillStyle = '#202636';
  ctx.fillRect(136, 44, VIEW_W + 120, 180);
  for (let wx = 166; wx < VIEW_W + 80; wx += 92) {
    // Tall sunlit window pane
    const winGrad = ctx.createLinearGradient(wx, 54, wx, 152);
    winGrad.addColorStop(0, '#ffd485');
    winGrad.addColorStop(1, '#fff2c7');
    ctx.fillStyle = winGrad;
    ctx.fillRect(wx, 54, 58, 96);
    // Crisp mullions
    ctx.fillStyle = '#202636';
    ctx.fillRect(wx + 28, 54, 3, 96);
    ctx.fillRect(wx, 100, 58, 3);
  }

  // Left side: 25 Madison Ave Art Deco Limestone Arch & Smoothly Swinging Wrought-Iron Gates!
  ctx.fillStyle = '#cfc5b0';
  ctx.fillRect(-20, 44, 156, 180);
  ctx.fillStyle = '#a89d88';
  ctx.fillRect(-20, 68, 156, 4);
  ctx.fillStyle = '#1b2030';
  ctx.fillRect(14, 92, 108, 132);
  drawPixelText(ctx, '25 MADISON AVE', 68, 77, 1, '#1b2030', 'center', null);
  // Open archway sky light
  ctx.fillStyle = '#ffe29c';
  ctx.fillRect(20, 98, 96, 126);
  // Two ornate gate leaves sliding cleanly apart!
  const openShift = Math.round(f.gateOpen * 42);
  ctx.fillStyle = '#141724';
  const leftGateW = Math.max(6, 48 - openShift);
  const rightGateW = Math.max(6, 48 - openShift);
  ctx.fillRect(20, 98, leftGateW, 126);
  ctx.fillRect(116 - rightGateW, 98, rightGateW, 126);
  ctx.fillStyle = '#38415e';
  for (let gx = 24; gx < 20 + leftGateW; gx += 8) ctx.fillRect(gx, 102, 2, 118);
  for (let gx = 116 - rightGateW + 4; gx < 116; gx += 8) ctx.fillRect(gx, 102, 2, 118);

  // Checkered 1985 Corporate Office Floor (y = 224..440)
  ctx.fillStyle = '#232938';
  ctx.fillRect(-160, 224, VIEW_W + 320, 240);
  ctx.fillStyle = '#2c3447';
  for (let row = 0; row < 6; row++) {
    for (let col = -4; col < 24; col++) {
      if ((row + col) % 2 === 0) {
        ctx.fillRect(col * 36, 224 + row * 28, 36, 28);
      }
    }
  }
  ctx.fillStyle = '#404b66';
  ctx.fillRect(-160, 224, VIEW_W + 320, 3);

  // Endless background rows of identical 1985 IBM Green-CRT Word-Processor Desks!
  for (let row = 0; row < 2; row++) {
    const dy = 148 + row * 38;
    for (let col = 0; col < 5; col++) {
      const dx = 162 + col * 96;
      ctx.fillStyle = '#3a4257';
      ctx.fillRect(dx, dy + 16, 68, 20);
      ctx.fillStyle = '#191e29';
      ctx.fillRect(dx + 16, dy, 34, 18);
      ctx.fillStyle = '#092414';
      ctx.fillRect(dx + 19, dy + 3, 28, 12);
      ctx.fillStyle = '#46ff8a';
      ctx.fillRect(dx + 22, dy + 6, 18, 2);
      ctx.fillRect(dx + 22, dy + 10, 12, 2);
    }
  }

  // Diagonal Volumetric 9:00 AM Golden Sunbeams slanting across the corporate floor!
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let b = 0; b < 4; b++) {
    const bx = 136 + b * 116;
    const beam = ctx.createLinearGradient(bx, 54, bx + 90, 336);
    beam.addColorStop(0, 'rgba(255, 236, 175, 0.28)');
    beam.addColorStop(0.7, 'rgba(255, 212, 130, 0.08)');
    beam.addColorStop(1, 'rgba(255, 212, 130, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(bx, 54);
    ctx.lineTo(bx + 54, 54);
    ctx.lineTo(bx + 150, 336);
    ctx.lineTo(bx + 76, 336);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Paul's Self-Booting Hero Green-CRT Word Processor Desk & Empty Swivel Chair at x = 515!
  // Swivel chair
  ctx.fillStyle = '#181c28';
  ctx.fillRect(466, 266, 20, 26);
  ctx.fillStyle = '#343d57';
  ctx.fillRect(468, 268, 16, 18);
  // Hero desk
  ctx.fillStyle = '#090a14';
  ctx.fillRect(488, 250, 96, 56);
  ctx.fillStyle = '#4d5873';
  ctx.fillRect(492, 254, 88, 48);
  ctx.fillStyle = '#697799';
  ctx.fillRect(492, 254, 88, 6);
  // Glowing green CRT monitor
  ctx.fillStyle = '#1b212e';
  ctx.fillRect(508, 206, 56, 46);
  ctx.fillStyle = '#062414';
  ctx.fillRect(513, 211, 46, 34);
  const pulse = Math.floor(engine.tick / 12) % 2 === 0;
  drawPixelText(ctx, 'READY>', 517, 218, 1, '#46ff8a', 'left', null);
  if (pulse) drawPixelText(ctx, '09:00', 517, 230, 1, '#46ff8a', 'left', null);

  if (!f.seated) {
    const bob = Math.sin(engine.tick * 0.16) * 4;
    drawPixelText(ctx, 'YOUR DESK!', 536, 174 + bob, 1, '#46ff8a', 'center', '#05060f');
    drawPixelText(ctx, 'v', 536, 188 + bob, 2, '#ffe58f', 'center', '#05060f');
  }

  // Subtle dusty plaster particles falling off Paul as he walks
  for (const pt of engine.particles) {
    ctx.save();
    ctx.globalAlpha = pt.alpha;
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x, pt.y - pt.z, pt.size, pt.size);
    ctx.restore();
  }

  // Playable Dusty Paul (in his normal rumpled suit — NEVER solid white!) walking straight to his desk!
  for (const p of players) {
    ctx.fillStyle = 'rgba(0,0,0,0.44)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 2, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    drawFighter(ctx, p, p.x, p.y, '#ffe58f');
  }

  ctx.restore();

  if (!f.seated) {
    ctx.fillStyle = 'rgba(8, 10, 20, 0.88)';
    ctx.fillRect(142, 48, 484, 24);
    drawPixelText(
      ctx,
      'FINALE 7C: 9:00 AM — WALK RIGHT TO YOUR DESK ->',
      384,
      56,
      1,
      '#ffe58f',
      'center',
      '#05060f'
    );
  } else {
    ctx.fillStyle = 'rgba(4, 18, 10, 0.92)';
    ctx.fillRect(72, 58, 496, 122);
    ctx.strokeStyle = '#46ff8a';
    ctx.lineWidth = 2;
    ctx.strokeRect(72, 58, 496, 122);
    drawPixelText(ctx, '9:00 AM WORD PROCESSOR — MASH ANY KEY TO TYPE!', 320, 70, 1, '#ffae34', 'center', null);
    const typed = OFFICE_AUDIT_TYPE_STRING.slice(0, f.typedChars);
    drawWrappedPixelText(ctx, '> ' + typed + (engine.tick % 12 < 6 ? '_' : ''), 88, 92, 464, 1, '#46ff8a', 13);
    drawPixelText(
      ctx,
      `EGO RANK: ${getEgoLabel(engine.egoMultiplier)} (${engine.egoMultiplier.toFixed(1)}X)`,
      320,
      160,
      1,
      '#2cf2ff',
      'center',
      null
    );
  }
}
