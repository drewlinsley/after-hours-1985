import { VIEW_H, VIEW_W } from '../game/constants';
import { getEgoLabel } from '../game/egoChoices';
import type { GameEngine } from '../game/engine';
import { OFFICE_AUDIT_TYPE_STRING } from '../game/finale';
import { drawFighter } from './characterArt';
import { drawCinematicArtwork } from './cutsceneImages';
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
 * STAGE 7A — JUNE'S BASEMENT (PAPIER-MACHE HIDE)
 * Uses our rich SNES anime basement artwork + interactive cellar floor,
 * animated Gail & Mob flashlight beam from the open cellar stairwell, and crystal-clear freeze/breathe HUD!
 */
function drawBasementFreeze(
  ctx: CanvasRenderingContext2D,
  engine: GameEngine,
  players: GameEngine['fighters']
): void {
  const f = engine.finale!;

  // 1. Rich SNES Anime Basement Art Backdrop (brick arches, hanging bulb, statues, turntable!)
  const drew = drawCinematicArtwork(ctx, 'june_basement', 0, 44, VIEW_W, VIEW_H - 44, engine.tick, {
    zoom: 1.03,
    panSpeed: 0.005,
    verticalBias: 0.35,
  });
  if (!drew) {
    ctx.fillStyle = '#140c1a';
    ctx.fillRect(0, 44, VIEW_W, VIEW_H - 44);
  }

  // Darken backdrop & carve grounded cellar stone floor plane so sprites read with 100% clarity!
  ctx.fillStyle = 'rgba(8, 5, 14, 0.54)';
  ctx.fillRect(0, 44, VIEW_W, VIEW_H - 44);

  const floorGrad = ctx.createLinearGradient(0, 224, 0, VIEW_H);
  floorGrad.addColorStop(0, 'rgba(20, 15, 28, 0.72)');
  floorGrad.addColorStop(1, 'rgba(10, 8, 16, 0.96)');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, 224, VIEW_W, VIEW_H - 224);
  ctx.fillStyle = 'rgba(255, 185, 95, 0.16)';
  ctx.fillRect(0, 224, VIEW_W, 2);

  // Open Cellar Stairwell Hatch overhead where Gail & the mob sweep their flashlights!
  ctx.fillStyle = '#07050c';
  ctx.fillRect(f.flashlightX - 38, 44, 76, 18);
  ctx.strokeStyle = f.caughtTimer > 0 ? '#ff2e88' : '#ffae34';
  ctx.lineWidth = 2;
  ctx.strokeRect(f.flashlightX - 38, 44, 76, 18);
  drawPixelText(ctx, 'MOB BEAM', f.flashlightX, 49, 1, f.caughtTimer > 0 ? '#ff2e88' : '#ffe58f', 'center', null);

  // Other plaster art sculptures standing on the cellar floor (camouflage!)
  for (const sx of [150, 448, 550]) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.ellipse(sx, 278, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    const stat = engine.createEnemyFighter('punk', 0, 0);
    (stat as { archetype: string }).archetype = 'art_freak';
    stat.plasterCoat = 1.0;
    stat.facing = sx > 320 ? -1 : 1;
    drawFighter(ctx, stat, sx, 276, '#ffae34');
  }

  // Plastered George Segal Player Statue(s)!
  for (const p of players) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 2, 20, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    drawFighter(ctx, p, p.x, p.y, '#ffe58f');
    // Clear "YOU (STATUE)" tag so the player never loses track of themselves!
    drawPixelText(ctx, 'YOU', p.x, p.y - 78, 1, '#2cf2ff', 'center', '#05060f');
  }

  // Sweeping Volumetric Mob Flashlight Beam cutting through the cellar!
  const inDanger = players.some((p) => Math.abs(p.x - f.flashlightX) < f.flashlightWidth * 0.54);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const beamGrad = ctx.createLinearGradient(f.flashlightX, 58, f.flashlightX, 348);
  beamGrad.addColorStop(0, f.caughtTimer > 0 ? 'rgba(255, 36, 76, 0.88)' : 'rgba(255, 248, 195, 0.82)');
  beamGrad.addColorStop(0.65, f.caughtTimer > 0 ? 'rgba(255, 36, 76, 0.28)' : 'rgba(255, 224, 130, 0.26)');
  beamGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(f.flashlightX - 18, 58);
  ctx.lineTo(f.flashlightX + 18, 58);
  ctx.lineTo(f.flashlightX + f.flashlightWidth * 0.68, 348);
  ctx.lineTo(f.flashlightX - f.flashlightWidth * 0.68, 348);
  ctx.closePath();
  ctx.fill();

  // Floor spotlight pool
  const pool = ctx.createRadialGradient(f.flashlightX, 286, 6, f.flashlightX, 286, f.flashlightWidth * 0.65);
  pool.addColorStop(0, f.caughtTimer > 0 ? 'rgba(255, 46, 92, 0.5)' : 'rgba(255, 244, 185, 0.45)');
  pool.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = pool;
  ctx.beginPath();
  ctx.ellipse(f.flashlightX, 286, f.flashlightWidth * 0.65, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Crisp Mission & Action Callout Banner!
  ctx.fillStyle = 'rgba(8, 9, 20, 0.86)';
  ctx.fillRect(48, 68, 544, 38);
  ctx.strokeStyle = inDanger ? '#ff2e88' : '#46ff8a';
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 68, 544, 38);
  drawPixelText(
    ctx,
    'FINALE 7A: HIDING IN JUNE\'S CELLAR AS A PLASTER STATUE!',
    VIEW_W / 2,
    74,
    1,
    '#ffae34',
    'center',
    null
  );
  drawPixelText(
    ctx,
    inDanger ? '!! STOP MOVING — FREEZE DEAD STILL !!' : 'BEAM PASSED! MASH ATTACK / MOVE TO BREATHE!',
    VIEW_W / 2,
    89,
    1,
    inDanger ? '#ff2e88' : '#46ff8a',
    'center',
    '#05060f'
  );

  // Escape progress bar
  ctx.fillStyle = '#14172a';
  ctx.fillRect(140, 334, 360, 14);
  ctx.strokeStyle = '#46ff8a';
  ctx.strokeRect(140, 334, 360, 14);
  ctx.fillStyle = '#46ff8a';
  ctx.fillRect(140, 334, Math.round(360 * (f.escapeProgress / 100)), 14);
  drawPixelText(ctx, `SURVIVE UNTIL MOB LEAVES: ${Math.round(f.escapeProgress)}%`, VIEW_W / 2, 337, 1, '#070a12', 'center', null);
}

/**
 * STAGE 7B — NEIL & PEPE'S STOLEN ART VAN
 * Crystal-clear cargo van interior looking out the rattling rear doors onto the blazing
 * Manhattan sunrise bridge/skyline while Neil & Pepe shout from the front cab window!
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

  // 1. Blazing Akira Orange-Crimson 6:00 AM Manhattan Sunrise visible through rear doors & side windows!
  const dawn = ctx.createLinearGradient(0, 44, 0, 224);
  dawn.addColorStop(0, '#2a1640');
  dawn.addColorStop(0.45, '#c43b4b');
  dawn.addColorStop(0.8, '#ff9d3b');
  dawn.addColorStop(1, '#ffe89c');
  ctx.fillStyle = dawn;
  ctx.fillRect(0, 44, VIEW_W, 180);

  // Speeding dawn NYC skyscrapers & bridge arches outside the van!
  const scroll = (engine.tick * 10) % 330;
  ctx.fillStyle = 'rgba(26, 14, 34, 0.78)';
  for (let i = -1; i < 7; i++) {
    const bx = i * 110 - (scroll % 110);
    ctx.fillRect(bx, 82 + (i % 3) * 18, 72, 142);
    ctx.fillStyle = 'rgba(255, 225, 145, 0.25)';
    for (let wy = 98 + (i % 3) * 18; wy < 200; wy += 14) {
      ctx.fillRect(bx + 12, wy, 10, 6);
      ctx.fillRect(bx + 36, wy, 10, 6);
    }
    ctx.fillStyle = 'rgba(26, 14, 34, 0.78)';
  }

  // 2. Crisp Van Roof, Front Cab Bulkhead (with Neil & Pepe visible through the cab window!), and Ribbed Cargo Floor!
  // Roof beam
  ctx.fillStyle = '#1b1e2e';
  ctx.fillRect(0, 44, VIEW_W, 30);
  ctx.fillStyle = '#2d334c';
  ctx.fillRect(0, 72, VIEW_W, 4);

  // Front Cab Divider Wall on the left with open glass slot showing Neil & Pepe driving!
  ctx.fillStyle = '#24293d';
  ctx.fillRect(0, 74, 118, VIEW_H - 74);
  ctx.strokeStyle = '#3e4869';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 74, 118, VIEW_H - 74);
  // Cab window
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

  // Corrugated steel van floor
  ctx.fillStyle = '#181c2b';
  ctx.fillRect(118, 212, 412, VIEW_H - 212);
  ctx.fillStyle = '#293048';
  for (let y = 222; y < VIEW_H; y += 16) {
    ctx.fillRect(118, y, 412, 4);
  }
  ctx.fillStyle = '#3b4466';
  ctx.fillRect(118, 212, 412, 3);

  // 3. Rattling Double Rear Cargo Doors on the right (TARGET TO BODY-SLAM OPEN!)
  const doorOffset = f.shattered ? 96 : 0;
  ctx.fillStyle = '#2d354d';
  ctx.fillRect(526 + doorOffset, 74, 114, 276);
  ctx.fillStyle = '#404c6e';
  ctx.fillRect(530 + doorOffset, 82, 46, 260);
  ctx.strokeStyle = f.potholeTimer <= 26 ? '#ffe55c' : '#ff2e88';
  ctx.lineWidth = 3;
  ctx.strokeRect(526 + doorOffset, 74, 52, 276);
  // Gleaming lock bar + hit cracks
  ctx.fillStyle = '#ffae34';
  ctx.fillRect(532 + doorOffset, 186, 12, 54);
  if (!f.shattered) {
    const blink = Math.floor(engine.tick / 12) % 2 === 0;
    drawPixelText(ctx, 'HIT ->', 500, 198, 1, blink ? '#ffe55c' : '#ff2e88', 'right', '#05060f');
    drawPixelText(ctx, 'DOOR', 552, 200, 1, '#ffffff', 'center', '#05060f');
    drawPixelText(ctx, 'LATCH!', 552, 214, 1, '#ffae34', 'center', '#05060f');
  }

  // Sliding stolen 1985 CRT TVs & brass buckets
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

  // Clear Stage 7B Mission HUD
  ctx.fillStyle = 'rgba(8, 9, 20, 0.85)';
  ctx.fillRect(58, 48, 524, 30);
  drawPixelText(
    ctx,
    f.potholeTimer <= 26 && !f.shattered
      ? 'POTHOLE JOLT!! SLAM RIGHT DOOR FOR 2X DAMAGE!!'
      : 'FINALE 7B: HOP RIGHT & ATTACK THE REAR VAN DOOR TO ESCAPE!',
    VIEW_W / 2,
    58,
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
 * STAGE 7C — 25 MADISON AVE 9:00 AM SUNRISE OFFICE
 * Uses our breathtaking SNES sunrise_office.jpg backdrop, swinging wrought-iron gates,
 * clear glowing target desk, and Scorsese's sweeping pullback zoom!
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

  // 1. Gorgeous 16-bit SNES 9:00 AM Golden Sunrise MetLife Office Backdrop!
  const drew = drawCinematicArtwork(ctx, 'sunrise_office', -80, 36, VIEW_W + 160, VIEW_H - 36, engine.tick, {
    zoom: 1.03,
    panSpeed: 0.004,
    verticalBias: 0.45,
  });
  if (!drew) {
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    sky.addColorStop(0, '#40568a');
    sky.addColorStop(0.5, '#f2a25c');
    sky.addColorStop(1, '#262b38');
    ctx.fillStyle = sky;
    ctx.fillRect(-160, -120, VIEW_W + 320, VIEW_H + 240);
  }

  // Subtle floor grounding tint so characters & desk pop cleanly
  const floorTint = ctx.createLinearGradient(0, 224, 0, VIEW_H);
  floorTint.addColorStop(0, 'rgba(20, 24, 36, 0.25)');
  floorTint.addColorStop(1, 'rgba(14, 18, 28, 0.72)');
  ctx.fillStyle = floorTint;
  ctx.fillRect(-80, 224, VIEW_W + 160, VIEW_H - 224);

  // Monumental Swinging Wrought-Iron MetLife Gates on left!
  const openShift = Math.round(f.gateOpen * 48);
  ctx.fillStyle = '#121520';
  for (let gx = 12; gx < 68; gx += 12) {
    ctx.fillRect(gx - openShift, 78, 5, 196);
    ctx.fillRect(142 - gx + openShift, 78, 5, 196);
  }

  // Highlighted Hero 1985 Green CRT Word-Processor Desk at x = 515!
  ctx.fillStyle = '#090a14';
  ctx.fillRect(482, 248, 100, 58);
  ctx.fillStyle = '#454e66';
  ctx.fillRect(486, 252, 92, 50);
  ctx.fillStyle = '#1b212c';
  ctx.fillRect(508, 206, 56, 46);
  ctx.fillStyle = '#072414';
  ctx.fillRect(513, 211, 46, 34);
  const pulse = Math.floor(engine.tick / 12) % 2 === 0;
  drawPixelText(ctx, 'READY>', 517, 218, 1, '#46ff8a', 'left', null);
  if (pulse) drawPixelText(ctx, '09:00', 517, 230, 1, '#46ff8a', 'left', null);

  if (!f.seated) {
    const bob = Math.sin(engine.tick * 0.16) * 4;
    drawPixelText(ctx, 'YOUR DESK!', 536, 174 + bob, 1, '#46ff8a', 'center', '#05060f');
    drawPixelText(ctx, 'v', 536, 188 + bob, 2, '#ffe58f', 'center', '#05060f');
  }

  // Dusty plaster puffs + Exhausted Paul walking to his terminal!
  for (const pt of engine.particles) {
    ctx.save();
    ctx.globalAlpha = pt.alpha;
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x, pt.y - pt.z, pt.size, pt.size);
    ctx.restore();
  }

  for (const p of players) {
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 2, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    drawFighter(ctx, p, p.x, p.y, '#ffe58f');
  }

  ctx.restore();

  if (!f.seated) {
    ctx.fillStyle = 'rgba(8, 10, 20, 0.85)';
    ctx.fillRect(54, 48, 532, 26);
    drawPixelText(
      ctx,
      'FINALE 7C: 9:00 AM — WALK RIGHT TO YOUR WORD PROCESSOR DESK ->',
      VIEW_W / 2,
      57,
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
    drawPixelText(ctx, '9:00 AM WORD PROCESSOR — MASH BUTTONS TO TYPE!', 320, 70, 1, '#ffae34', 'center', null);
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
