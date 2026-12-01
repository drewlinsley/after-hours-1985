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

function drawBasementFreeze(
  ctx: CanvasRenderingContext2D,
  engine: GameEngine,
  players: GameEngine['fighters']
): void {
  const f = engine.finale!;
  // Smoky dark Club Berlin cellar
  ctx.fillStyle = '#0d0912';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Brick basement wall & cellar hatch overhead
  ctx.fillStyle = '#1b1222';
  ctx.fillRect(0, 44, VIEW_W, 180);
  ctx.fillStyle = '#2d1c36';
  for (let y = 56; y < 214; y += 20) {
    for (let x = (y % 40 === 0 ? 0 : 20); x < VIEW_W; x += 48) {
      ctx.fillRect(x, y, 42, 14);
    }
  }
  // Basement concrete floor
  ctx.fillStyle = '#14111c';
  ctx.fillRect(0, 224, VIEW_W, VIEW_H - 224);

  // Spinning cabaret turntable ("Is That All There Is?" mood!)
  ctx.fillStyle = '#24182a';
  ctx.fillRect(36, 178, 52, 46);
  ctx.fillStyle = '#07060a';
  ctx.fillRect(42, 172, 40, 8);
  ctx.fillStyle = '#ffae34';
  ctx.fillRect(58, 174, 8, 4);

  // June's live pixel sprite watching by the turntable!
  const juneActor = engine.createEnemyFighter('punk', 0, 0);
  (juneActor as { archetype: string }).archetype = 'june';
  juneActor.animTime = engine.tick / 60;
  juneActor.facing = 1;
  drawFighter(ctx, juneActor, 112, 232, '#ffae34');

  // Other papier-mache art sculptures standing around the cellar
  for (const sx of [165, 420, 525]) {
    const stat = engine.createEnemyFighter('punk', 0, 0);
    (stat as { archetype: string }).archetype = 'art_freak';
    stat.plasterCoat = 1.0;
    stat.facing = sx > 300 ? -1 : 1;
    drawFighter(ctx, stat, sx, 272, '#ffffff');
  }

  // Draw plastered George Segal players!
  for (const p of players) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 2, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    drawFighter(ctx, p, p.x, p.y, '#ffae34');
  }

  // Gail's Sweeping Volumetric Flashlight Cone carving through pitch darkness!
  ctx.save();
  ctx.fillStyle = 'rgba(4, 3, 10, 0.72)';
  ctx.fillRect(0, 44, VIEW_W, VIEW_H - 44);

  ctx.globalCompositeOperation = 'lighter';
  const beamGrad = ctx.createLinearGradient(f.flashlightX, 46, f.flashlightX, 345);
  beamGrad.addColorStop(0, f.caughtTimer > 0 ? 'rgba(255, 40, 80, 0.85)' : 'rgba(255, 246, 190, 0.78)');
  beamGrad.addColorStop(0.75, f.caughtTimer > 0 ? 'rgba(255, 40, 80, 0.25)' : 'rgba(255, 228, 145, 0.24)');
  beamGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(f.flashlightX - 14, 46);
  ctx.lineTo(f.flashlightX + 14, 46);
  ctx.lineTo(f.flashlightX + f.flashlightWidth * 0.65, 348);
  ctx.lineTo(f.flashlightX - f.flashlightWidth * 0.65, 348);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Phase 7A HUD instructions & gauges
  const inDanger = players.some((p) => Math.abs(p.x - f.flashlightX) < f.flashlightWidth * 0.52);
  drawPixelText(
    ctx,
    'STAGE 7A: JUNE\'S BASEMENT — PAPIER-MACHE HIDE!',
    VIEW_W / 2,
    52,
    1,
    '#ffae34',
    'center',
    '#05060f'
  );
  drawPixelText(
    ctx,
    inDanger ? '!! FREEZE DEAD STILL !!' : 'OUT OF BEAM: MASH ATTACK / MOVE TO BREATHE & SURVIVE!',
    VIEW_W / 2,
    68,
    2,
    inDanger ? '#ff2e88' : '#46ff8a',
    'center',
    '#05060f'
  );

  // Escape progress bar
  ctx.fillStyle = '#14172a';
  ctx.fillRect(150, 336, 340, 12);
  ctx.fillStyle = '#46ff8a';
  ctx.fillRect(150, 336, Math.round(340 * (f.escapeProgress / 100)), 12);
  drawPixelText(ctx, `MOB LEAVING: ${Math.round(f.escapeProgress)}%`, VIEW_W / 2, 338, 1, '#070a12', 'center', null);
}

function drawVanEscape(
  ctx: CanvasRenderingContext2D,
  engine: GameEngine,
  players: GameEngine['fighters']
): void {
  const f = engine.finale!;
  const shakeY = f.potholeTimer <= 26 ? Math.sin(engine.tick * 1.4) * 5 : Math.sin(engine.tick * 0.35) * 1.2;

  ctx.save();
  ctx.translate(0, shakeY);

  // Blazing Akira Orange-Crimson Manhattan Sunrise streaking past the back of Neil & Pepe's van!
  const dawn = ctx.createLinearGradient(0, 44, 0, 220);
  dawn.addColorStop(0, '#2a1640');
  dawn.addColorStop(0.45, '#b83c3c');
  dawn.addColorStop(0.85, '#ff9d3b');
  dawn.addColorStop(1, '#ffe58f');
  ctx.fillStyle = dawn;
  ctx.fillRect(0, 44, VIEW_W, 180);

  // Streaking dawn skyscrapers outside the rear doors
  const scroll = (engine.tick * 9) % 320;
  ctx.fillStyle = 'rgba(26, 14, 34, 0.72)';
  for (let i = -1; i < 6; i++) {
    const bx = i * 110 - (scroll % 110);
    ctx.fillRect(bx, 86 + (i % 3) * 18, 72, 134);
  }

  // Interior walls & corrugated floor of Neil & Pepe's cargo van
  ctx.fillStyle = '#252638';
  ctx.fillRect(0, 44, 88, VIEW_H - 44); // Front cab divider wall
  ctx.fillStyle = '#181a28';
  ctx.fillRect(88, 212, 444, VIEW_H - 212);
  // Floor ribs
  ctx.fillStyle = '#262b42';
  for (let y = 224; y < VIEW_H; y += 16) {
    ctx.fillRect(88, y, 444, 4);
  }

  // Rattling Rear Cargo Doors on the right! (Bash them open!)
  const doorOffset = f.shattered ? 75 : 0;
  ctx.fillStyle = '#38415e';
  ctx.fillRect(528 + doorOffset, 72, 112, 268);
  ctx.strokeStyle = f.potholeTimer <= 26 ? '#ffae34' : '#ff2e88';
  ctx.lineWidth = 3;
  ctx.strokeRect(528 + doorOffset, 72, 34, 268);
  if (!f.shattered) {
    drawPixelText(ctx, 'SLAM', 545, 176, 1, '#ffae34', 'center', '#05060f');
    drawPixelText(ctx, 'DOOR!', 545, 190, 1, '#ff2e88', 'center', '#05060f');
  }

  // Sliding stolen loot obstacles (TVs & paint buckets)
  for (const obs of f.vanObstacles) {
    ctx.fillStyle = '#090a12';
    ctx.fillRect(obs.x - 16, obs.y - 26, 32, 26);
    ctx.fillStyle = obs.kind === 'tv' ? '#4a5572' : '#ffae34';
    ctx.fillRect(obs.x - 14, obs.y - 24, 28, 22);
    if (obs.kind === 'tv') {
      ctx.fillStyle = '#2cf2ff';
      ctx.fillRect(obs.x - 11, obs.y - 21, 18, 14);
    }
  }

  // Hopping George Segal Plaster Statues!
  for (const p of players) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 2, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    drawFighter(ctx, p, p.x, p.y, '#ffae34');
  }

  // Shattering plaster particles!
  for (const pt of engine.particles) {
    ctx.save();
    ctx.globalAlpha = pt.alpha;
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x, pt.y - pt.z, pt.size, pt.size);
    ctx.restore();
  }

  ctx.restore();

  // Phase 7B HUD
  drawPixelText(
    ctx,
    'STAGE 7B: NEIL & PEPE\'S VAN — SLAM THE REAR DOORS OPEN!',
    VIEW_W / 2,
    52,
    1,
    '#ffe58f',
    'center',
    '#05060f'
  );
  if (f.potholeTimer <= 26 && !f.shattered) {
    drawPixelText(ctx, 'POTHOLE JOLT!! SLAM DOOR FOR 2X DAMAGE!!', VIEW_W / 2, 68, 2, '#ff2e88', 'center', '#05060f');
  }
  ctx.fillStyle = '#181426';
  ctx.fillRect(150, 336, 340, 12);
  ctx.fillStyle = '#ff2e88';
  ctx.fillRect(150, 336, Math.round(340 * (f.doorHp / f.doorMaxHp)), 12);
  drawPixelText(ctx, `REAR DOOR LATCH: ${Math.round(f.doorHp)}%`, VIEW_W / 2, 338, 1, '#ffffff', 'center', '#05060f');
}

function drawOffice9AM(
  ctx: CanvasRenderingContext2D,
  engine: GameEngine,
  players: GameEngine['fighters']
): void {
  const f = engine.finale!;

  ctx.save();
  // Scorsese's iconic sweeping pullback zoom when Paul sits back down at his terminal!
  if (f.seated) {
    const cx = 480;
    const cy = 220;
    ctx.translate(cx, cy);
    ctx.scale(f.cameraZoom, f.cameraZoom);
    ctx.translate(-cx, -cy);
  }

  // Golden 9:00 AM Sunrise streaming through Metropolitan Life's monumental glass & iron facade!
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#40568a');
  sky.addColorStop(0.45, '#f2a25c');
  sky.addColorStop(0.75, '#ffe5a8');
  sky.addColorStop(1, '#262b38');
  ctx.fillStyle = sky;
  ctx.fillRect(-160, -120, VIEW_W + 320, VIEW_H + 240);

  // Metropolitan Life North Building (25 Madison Ave) Art Deco limestone wall & swinging iron gates!
  ctx.fillStyle = '#d4cbb8';
  ctx.fillRect(0, 44, 150, 196);
  ctx.fillStyle = '#222634';
  drawPixelText(ctx, '25 MADISON AVE', 74, 62, 1, '#222634', 'center', null);
  // Monumental wrought-iron gates swinging automatically open!
  const openShift = Math.round(f.gateOpen * 38);
  ctx.fillStyle = '#141720';
  for (let gx = 16; gx < 68; gx += 10) {
    ctx.fillRect(gx - openShift, 92, 4, 148);
    ctx.fillRect(140 - gx + openShift, 92, 4, 148);
  }

  // Cavernous endless perspective rows of identical 1985 word-processor cubicles!
  ctx.fillStyle = '#232836';
  ctx.fillRect(150, 224, 680, 260);
  ctx.fillStyle = '#171b26';
  ctx.fillRect(150, 44, 680, 180);

  // Volumetric morning sunbeams slanting across the corporate floor!
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let b = 0; b < 4; b++) {
    const beam = ctx.createLinearGradient(110 + b * 140, 44, 210 + b * 140, 340);
    beam.addColorStop(0, 'rgba(255, 232, 165, 0.28)');
    beam.addColorStop(1, 'rgba(255, 232, 165, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(100 + b * 140, 44);
    ctx.lineTo(154 + b * 140, 44);
    ctx.lineTo(250 + b * 140, 340);
    ctx.lineTo(175 + b * 140, 340);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Endless rows of identical corporate desks & green phosphor terminals
  for (let row = 0; row < 3; row++) {
    const dy = 112 + row * 48;
    for (let col = 0; col < 6; col++) {
      const dx = 186 + col * 92;
      ctx.fillStyle = '#383f52';
      ctx.fillRect(dx, dy + 18, 66, 22);
      ctx.fillStyle = '#1b202b';
      ctx.fillRect(dx + 14, dy, 34, 20);
      ctx.fillStyle = '#0c2918';
      ctx.fillRect(dx + 17, dy + 3, 28, 14);
      ctx.fillStyle = '#46ff8a';
      ctx.fillRect(dx + 20, dy + 7, 16, 2);
    }
  }

  // Paul's Self-Booting Hero Green CRT Word Processor Desk at x = 515!
  ctx.fillStyle = '#454e66';
  ctx.fillRect(486, 250, 92, 54);
  ctx.fillStyle = '#1b212c';
  ctx.fillRect(508, 206, 56, 44);
  ctx.fillStyle = '#072414';
  ctx.fillRect(513, 211, 46, 34);
  const pulse = Math.floor(engine.tick / 12) % 2 === 0;
  drawPixelText(ctx, 'READY>', 517, 218, 1, '#46ff8a', 'left', null);
  if (pulse) drawPixelText(ctx, '09:00', 517, 230, 1, '#46ff8a', 'left', null);

  // Dusty plaster puffs + Exhausted Paul walking straight back to his terminal!
  for (const pt of engine.particles) {
    ctx.save();
    ctx.globalAlpha = pt.alpha;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y - pt.z, pt.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const p of players) {
    drawFighter(ctx, p, p.x, p.y, '#ffe58f');
  }

  ctx.restore();

  // Interactive 9:00 AM CRT Word Processor Overlay when seated!
  if (!f.seated) {
    drawPixelText(
      ctx,
      'STAGE 7C: 9:00 AM — WALK THROUGH THE GATES TO YOUR WORD PROCESSOR →',
      VIEW_W / 2,
      54,
      1,
      '#ffe58f',
      'center',
      '#05060f'
    );
  } else {
    ctx.fillStyle = 'rgba(4, 18, 10, 0.9)';
    ctx.fillRect(72, 62, 496, 118);
    ctx.strokeStyle = '#46ff8a';
    ctx.lineWidth = 2;
    ctx.strokeRect(72, 62, 496, 118);
    drawPixelText(ctx, '9:00 AM WORD PROCESSOR — MASH BUTTONS TO TYPE!', 320, 74, 1, '#ffae34', 'center', null);
    const typed = OFFICE_AUDIT_TYPE_STRING.slice(0, f.typedChars);
    drawWrappedPixelText(ctx, '> ' + typed + (engine.tick % 12 < 6 ? '_' : ''), 88, 96, 464, 1, '#46ff8a', 13);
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
