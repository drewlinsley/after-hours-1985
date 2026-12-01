import { VIEW_H, VIEW_W } from '../game/constants';
import { EGO_ENCOUNTERS, getEgoLabel, PROLOGUE_BRAGS } from '../game/egoChoices';
import type { GameEngine } from '../game/engine';
import { SHOPS } from '../game/shop';
import { CUTSCENES, PLAYABLE_HEROES } from '../game/story';
import type { CutscenePanel, PlayableId } from '../game/types';
import { drawFighter } from './characterArt';
import { hexWithAlpha } from './lighting';
import { drawPixelText, drawWrappedPixelText } from './pixelFont';
import {
  drawPixelPortrait,
  getPropSprite,
  getVehicleSprite,
  type PortraitId,
} from './pixelSprites';

function speakerToPortrait(speaker: string): { id: PortraitId; mood: 'normal' | 'shock' | 'smug' } {
  const s = speaker.toUpperCase();
  if (s.includes('MARCY')) return { id: 'marcy', mood: 'normal' };
  if (s.includes('KIKI')) return { id: 'kiki', mood: 'normal' };
  if (s.includes('HORST')) return { id: 'horst', mood: 'smug' };
  if (s.includes('NEIL')) return { id: 'neil', mood: 'smug' };
  if (s.includes('PEPE')) return { id: 'pepe', mood: 'smug' };
  if (s.includes('JULIE')) return { id: 'julie', mood: 'smug' };
  if (s.includes('GAIL')) return { id: 'gail', mood: 'shock' };
  if (s.includes('MOHAWK')) return { id: 'mohawk_queen', mood: 'smug' };
  if (s.includes('KAFKA') || s.includes('DOORMAN')) return { id: 'kafka_doorman', mood: 'normal' };
  if (s.includes('JUNE')) return { id: 'june', mood: 'normal' };
  if (s.includes('LLOYD')) return { id: 'lloyd', mood: 'smug' };
  if (s.includes('CABBIE')) return { id: 'cabbie', mood: 'smug' };
  if (s.includes('TOM') || s.includes('CLERK')) return { id: 'tom', mood: 'normal' };
  if (s.includes('PAUL')) {
    return {
      id: 'paul',
      mood: s.includes('PANIC') || s.includes('STATUE') ? 'shock' : 'normal',
    };
  }
  return { id: 'paul', mood: 'shock' };
}

/** Crisp 8-bit checkerboard dither band helper */
function drawDitherBand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  step = 4
): void {
  ctx.fillStyle = color;
  for (let yy = y; yy < y + h; yy += step) {
    const rowOff = (Math.floor((yy - y) / step) % 2) * step;
    for (let xx = x + rowOff; xx < x + w; xx += step * 2) {
      ctx.fillRect(xx, yy, step, step);
    }
  }
}

export function drawTitleScreen(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  const t = engine.tick;

  // Dramatic 8-bit Pixel-Dithered 1985 Midnight Manhattan sky
  ctx.fillStyle = '#040510';
  ctx.fillRect(0, 0, VIEW_W, 86);
  drawDitherBand(ctx, 0, 74, VIEW_W, 14, '#120d28', 4);
  ctx.fillStyle = '#120d28';
  ctx.fillRect(0, 88, VIEW_W, 82);
  drawDitherBand(ctx, 0, 158, VIEW_W, 14, '#291033', 4);
  ctx.fillStyle = '#291033';
  ctx.fillRect(0, 172, VIEW_W, 70);

  // Glowing 1985 NYC Twin Towers + Empire State skyline silhouette
  const bldgs = [
    [10, 120, 48], [66, 95, 42], [116, 140, 52], [250, 110, 46],
    [390, 105, 42], [442, 130, 56], [510, 90, 40], [560, 125, 68],
  ];
  for (const [bx, bh, bw] of bldgs) {
    ctx.fillStyle = '#0a0d1c';
    ctx.fillRect(bx, 240 - bh, bw, bh);
    ctx.fillStyle = 'rgba(255, 198, 92, 0.28)';
    for (let y = 246 - bh; y < 230; y += 10) {
      for (let x = bx + 6; x < bx + bw - 8; x += 8) {
        if ((x + y) % 3 !== 0) ctx.fillRect(x, y, 4, 4);
      }
    }
  }
  // Twin Towers
  ctx.fillStyle = '#0f142a';
  ctx.fillRect(180, 62, 28, 178);
  ctx.fillRect(214, 68, 28, 172);
  ctx.fillRect(193, 36, 2, 26);
  if (Math.floor(t / 22) % 2 === 0) {
    ctx.fillStyle = '#ff284b';
    ctx.fillRect(192, 34, 4, 4);
  }
  // Empire State
  ctx.fillStyle = '#111730';
  ctx.fillRect(322, 74, 38, 166);
  ctx.fillRect(330, 54, 22, 20);
  ctx.fillRect(336, 40, 10, 14);
  ctx.fillRect(340, 22, 2, 18);
  ctx.fillStyle = '#ff2e88';
  ctx.fillRect(336, 42, 10, 3);

  // Wet rain-slicked Crosby St. Belgian-block street
  ctx.fillStyle = '#0d101f';
  ctx.fillRect(0, 240, VIEW_W, 120);
  ctx.fillStyle = '#171c33';
  ctx.fillRect(0, 240, VIEW_W, 4);
  drawDitherBand(ctx, 0, 244, VIEW_W, 10, '#141930', 4);

  // Speeding Pixel Checker Cab + Akira Red Taillight Ribbons + Animated Pixel Paul chasing his $20!
  const cabX = ((t * 6) % 980) - 180;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const trailGrad = ctx.createLinearGradient(cabX - 240, 280, cabX, 280);
  trailGrad.addColorStop(0, 'rgba(255, 20, 70, 0)');
  trailGrad.addColorStop(0.6, 'rgba(255, 28, 80, 0.55)');
  trailGrad.addColorStop(1, 'rgba(255, 110, 120, 0.95)');
  ctx.fillStyle = trailGrad;
  ctx.fillRect(cabX - 240, 274, 240, 6);
  ctx.fillRect(cabX - 180, 284, 180, 4);
  ctx.restore();

  const cabSprite = getVehicleSprite('checker_cab', Math.floor(t / 4) % 2);
  if (cabSprite) {
    const prev = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(cabSprite, Math.round(cabX), 246, cabSprite.width * 2, cabSprite.height * 2);
    ctx.imageSmoothingEnabled = prev;
  }

  // Animated Pixel Paul sprinting frantically behind the cab!
  const runner = engine.createPlayerFighter(0, 'paul', 0, 0);
  runner.state = 'run';
  runner.animTime = t / 60;
  runner.facing = 1;
  drawFighter(ctx, runner, cabX - 108, 304, '#2cf2ff');

  // Tumbling $20 bill flying between Paul and the cab!
  const billX = cabX - 50 + Math.sin(t * 0.14) * 14;
  const billY = 248 + Math.cos(t * 0.12) * 14;
  ctx.save();
  ctx.translate(Math.round(billX), Math.round(billY));
  ctx.rotate(Math.sin(t * 0.2) * 0.55);
  ctx.fillStyle = '#090a14';
  ctx.fillRect(-11, -7, 22, 14);
  ctx.fillStyle = '#46ff8a';
  ctx.fillRect(-10, -6, 20, 12);
  drawPixelText(ctx, '$20', 0, -3, 1, '#0c3b1e', 'center', null);
  ctx.restore();

  // Crisp pixel rain streaks
  ctx.fillStyle = 'rgba(155, 218, 255, 0.26)';
  for (let i = 0; i < 42; i++) {
    const rx = Math.round(((i * 73 - t * 3.2) % VIEW_W + VIEW_W) % VIEW_W);
    const ry = Math.round((i * 41 + t * 11) % VIEW_H);
    ctx.fillRect(rx, ry, 2, 10);
  }

  // GIANT NEON-NOIR "AFTER HOURS" ARCADE LOGO + Anamorphic Glow!
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(VIEW_W / 2, 70, 10, VIEW_W / 2, 70, 210);
  glow.addColorStop(0, 'rgba(255, 46, 136, 0.44)');
  glow.addColorStop(0.55, 'rgba(44, 242, 255, 0.18)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(60, 8, 520, 124);
  ctx.fillStyle = 'rgba(44, 242, 255, 0.35)';
  ctx.fillRect(68, 96, 504, 2);
  ctx.restore();

  drawPixelText(ctx, 'MARTIN SCORSESE\'S 1985 CULT NIGHTMARE', VIEW_W / 2, 18, 1, '#ffae34', 'center', '#1c0916');
  drawPixelText(ctx, 'AFTER HOURS', VIEW_W / 2, 34, 6, '#ff2e88', 'center', '#3b0622');
  drawPixelText(ctx, 'AFTER HOURS', VIEW_W / 2 - 2, 32, 6, '#fff6fa', 'center', null);

  // Crystal-clear Premise & Objective Strip so player knows the exact goal from frame 1!
  ctx.fillStyle = 'rgba(6, 9, 22, 0.88)';
  ctx.fillRect(58, 102, 524, 34);
  ctx.strokeStyle = '#ffae34';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(58, 102, 524, 34);
  drawPixelText(
    ctx,
    'YOUR LAST $20 BLEW OUT THE CAB! YOU HAVE $0.97 — SUBWAY FARE IS $1.50!',
    VIEW_W / 2,
    108,
    1,
    '#ffe58f',
    'center',
    '#05060f'
  );
  drawPixelText(
    ctx,
    'GOAL: FIGHT THROUGH 6 SOHO BLOCKS, SCRAPE UP FARE & SURVIVE UNTIL 9:00 AM!',
    VIEW_W / 2,
    121,
    1,
    '#46ff8a',
    'center',
    '#05060f'
  );

  // Menu Panel
  ctx.fillStyle = 'rgba(8, 10, 24, 0.88)';
  ctx.fillRect(154, 146, 332, 92);
  ctx.strokeStyle = '#2cf2ff';
  ctx.lineWidth = 2;
  ctx.strokeRect(154, 146, 332, 92);

  const items = [
    'START NIGHT  (1P PAUL CAMPAIGN)',
    'SELECT FIGHTER  (PAUL / KIKI / HORST / PEPE)',
    'WEB ONLINE CO-OP  (2-4 PLAYERS)',
  ];
  items.forEach((label, idx) => {
    const y = 160 + idx * 24;
    const sel = engine.titleCursor === idx;
    if (sel) {
      ctx.fillStyle = 'rgba(255, 46, 136, 0.28)';
      ctx.fillRect(162, y - 5, 316, 18);
      drawPixelText(ctx, '>', 170, y, 1, '#ffae34', 'left', '#05060f');
    }
    drawPixelText(ctx, label, 184, y, 1, sel ? '#ffffff' : '#8f9bc2', 'left', '#05060f');
  });

  // Blinking arcade attract prompt
  if (Math.floor(t / 24) % 2 === 0) {
    drawPixelText(
      ctx,
      `CREDITS: ${engine.credits}   ·   PRESS ENTER / Z / J TO START`,
      VIEW_W / 2,
      318,
      1,
      '#46ff8a',
      'center',
      '#05060f'
    );
  }
  drawPixelText(
    ctx,
    `HIGH SCORE: ${String(engine.highScore).padStart(7, '0')}   ·   WASD + J/K/L OR ARROWS + Z/X/C`,
    VIEW_W / 2,
    338,
    1,
    '#9aa6cc',
    'center',
    '#05060f'
  );
}

export function drawCharSelectScreen(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  ctx.fillStyle = '#070815';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  drawPixelText(ctx, 'CHOOSE YOUR SOHO SURVIVOR', VIEW_W / 2, 18, 2, '#2cf2ff', 'center', '#090a18');
  drawPixelText(
    ctx,
    'GOAL: FIGHT EAST THROUGH 6 BLOCKS & ESCAPE SOHO BY 9:00 AM!',
    VIEW_W / 2,
    42,
    1,
    '#46ff8a',
    'center',
    '#05060f'
  );

  const order: PlayableId[] = ['paul', 'kiki', 'horst', 'pepe'];
  order.forEach((id, idx) => {
    const hero = PLAYABLE_HEROES[id];
    const selected = engine.charSelectCursor === id;
    const cx = 34 + idx * 148;
    const cy = 62;
    const cw = 134;
    const ch = 232;

    ctx.fillStyle = selected ? 'rgba(255, 46, 136, 0.16)' : 'rgba(16, 20, 38, 0.85)';
    ctx.fillRect(cx, cy, cw, ch);
    ctx.strokeStyle = selected ? hero.accent : '#2c3358';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.strokeRect(cx, cy, cw, ch);

    // Live animated 8-bit pixel fighter preview!
    const previewFighter = engine.createPlayerFighter(idx, id, 0, 0);
    previewFighter.animTime = engine.tick / 60;
    previewFighter.state = selected ? 'walk' : 'idle';
    drawFighter(ctx, previewFighter, cx + cw / 2, cy + 114, hero.accent);

    drawPixelText(ctx, hero.name, cx + cw / 2, cy + 130, 1, selected ? '#ffffff' : '#b4bfdf', 'center', '#05060f');
    drawPixelText(ctx, hero.specialName, cx + cw / 2, cy + 144, 1, hero.accent, 'center', '#05060f');

    drawMiniStat(ctx, 'HP ', hero.maxHp / 160, cx + 10, cy + 166, '#46ff8a');
    drawMiniStat(ctx, 'ATK', hero.atk / 18, cx + 10, cy + 180, '#ffae34');
    drawMiniStat(ctx, 'SPD', hero.speed / 4.0, cx + 10, cy + 194, '#2cf2ff');
    drawMiniStat(ctx, 'GRT', hero.grit / 7, cx + 10, cy + 208, '#ff2e88');
  });

  const cur = PLAYABLE_HEROES[engine.charSelectCursor];
  drawPixelText(ctx, cur.tagline, VIEW_W / 2, 312, 1, '#ffffff', 'center', '#05060f');
  drawPixelText(ctx, 'LEFT/RIGHT TO PICK · ENTER / J TO START', VIEW_W / 2, 332, 1, '#ffae34', 'center', '#05060f');
}

function drawMiniStat(
  ctx: CanvasRenderingContext2D,
  label: string,
  ratio: number,
  x: number,
  y: number,
  color: string
): void {
  drawPixelText(ctx, label, x, y, 1, '#98a4c8', 'left', null);
  ctx.fillStyle = '#15192e';
  ctx.fillRect(x + 26, y + 1, 86, 6);
  ctx.fillStyle = color;
  ctx.fillRect(x + 26, y + 1, Math.round(86 * Math.min(1, ratio)), 6);
}

export function drawPrologueTypingScreen(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  ctx.fillStyle = '#060c0a';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  const glow = ctx.createRadialGradient(320, 160, 20, 320, 160, 310);
  glow.addColorStop(0, 'rgba(40, 255, 130, 0.14)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Monitor bezel frame
  ctx.fillStyle = '#161c1a';
  ctx.fillRect(28, 14, 584, 332);
  ctx.fillStyle = '#04120c';
  ctx.fillRect(42, 28, 556, 304);
  ctx.strokeStyle = '#30ff88';
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 28, 556, 304);

  drawPixelText(ctx, 'METROPOLITAN LIFE · 25 MADISON AVE · 9:00 PM', 58, 40, 1, '#46ff8a', 'left', null);
  drawPixelText(ctx, 'EGO TERMINAL v1.985', 584, 40, 1, '#269e5a', 'right', null);
  ctx.fillStyle = '#1b5e38';
  ctx.fillRect(56, 54, 528, 2);

  // Animated talking pixel portrait of Lloyd!
  ctx.strokeStyle = '#46ff8a';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(56, 62, 50, 50);
  drawPixelPortrait(ctx, 'lloyd', 57, 63, 48, engine.tick, !engine.prologuePicked, 'smug');

  drawWrappedPixelText(
    ctx,
    'LLOYD: "BIG PLANS TONIGHT, PAUL? FLEX ON THAT WORD PROCESSOR — BIGGER BRAG = BIGGER SCORE MULTIPLIER ALL NIGHT!"',
    116,
    66,
    466,
    1,
    '#b8ffd6',
    11
  );

  if (!engine.prologuePicked) {
    drawPixelText(ctx, 'NO RUSH! PICK YOUR 9:00 PM EGO FLEX (UP/DOWN + ENTER / TAP):', 58, 120, 1, '#ffae34', 'left', null);

    PROLOGUE_BRAGS.forEach((opt, idx) => {
      const y = 138 + idx * 54;
      const sel = engine.prologueChoiceIndex === idx;
      const tierCol = opt.tier === 'unhinged' ? '#ff2e88' : opt.tier === 'spicy' ? '#ffae34' : '#46ff8a';
      ctx.fillStyle = sel ? 'rgba(70, 255, 138, 0.16)' : 'rgba(10, 30, 20, 0.75)';
      ctx.fillRect(56, y, 528, 46);
      ctx.strokeStyle = sel ? tierCol : '#1e4a32';
      ctx.lineWidth = sel ? 2 : 1;
      ctx.strokeRect(56, y, 528, 46);

      drawPixelText(ctx, (sel ? '> ' : '  ') + opt.label, 66, y + 10, 1, sel ? '#ffffff' : '#9ed4b4', 'left', null);
      drawPixelText(
        ctx,
        `+${opt.points} PTS   ·   EGO +${opt.egoBoost.toFixed(1)}X   ·   SOHO CHAOS +${opt.crazyBoost}`,
        78,
        y + 27,
        1,
        tierCol,
        'left',
        null
      );
    });

    drawPixelText(ctx, 'UP/DOWN TO CHOOSE · ENTER / J / TAP TO LOCK IN & TYPE!', 320, 310, 1, '#46ff8a', 'center', null);
  } else {
    const opt = PROLOGUE_BRAGS[engine.prologueChoiceIndex];
    const shown = opt.typingText.slice(0, engine.prologueTypedChars);
    const cursor = Math.floor(engine.tick / 10) % 2 === 0 ? '_' : '';
    const doneTyping = engine.prologueTypedChars >= opt.typingText.length;

    drawPixelText(
      ctx,
      doneTyping ? 'BRAG LOGGED! PRESS ENTER / J / TAP TO HEAD DOWNTOWN!' : 'MASH ATTACK / JUMP / ANY KEY TO TYPE FASTER FOR BONUS PTS!!',
      58,
      122,
      1,
      doneTyping ? '#46ff8a' : '#ff2e88',
      'left',
      null
    );

    ctx.fillStyle = '#020c08';
    ctx.fillRect(56, 140, 528, 120);
    ctx.strokeStyle = '#46ff8a';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(56, 140, 528, 120);

    drawWrappedPixelText(ctx, '> ' + shown + cursor, 68, 154, 504, 1, '#46ff8a', 14);

    drawPixelText(
      ctx,
      `SCORE: ${engine.score}   ·   EGO MULTIPLIER: ${engine.egoMultiplier.toFixed(1)}X (${getEgoLabel(engine.egoMultiplier)})`,
      320,
      278,
      1,
      '#ffae34',
      'center',
      null
    );
    drawPixelText(
      ctx,
      doneTyping ? 'PRESS ENTER / J TO HIT MOONDANCE DINER >' : 'NEXT STOP: MOONDANCE DINER...',
      320,
      302,
      1,
      '#2cf2ff',
      'center',
      null
    );
  }
}

export function drawCutsceneScreen(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  const cs = engine.cutsceneId ? CUTSCENES[engine.cutsceneId] : null;
  if (!cs) return;
  const panel = cs.panels[engine.cutscenePanelIndex];
  if (!panel) return;

  ctx.fillStyle = '#05060e';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Full-width Ninja Gaiden / River City Ransom animated 8-bit cinema viewport (600×214)!
  ctx.save();
  ctx.beginPath();
  ctx.rect(20, 14, 600, 214);
  ctx.clip();
  drawCutsceneIllustration(ctx, engine, panel, engine.tick);
  ctx.restore();

  // Crisp Neon Cinema Frame
  ctx.strokeStyle = panel.accentColor;
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 14, 600, 214);

  // Location, Clock & Scene Progress Tag
  ctx.fillStyle = 'rgba(6, 8, 18, 0.9)';
  ctx.fillRect(26, 20, 360, 18);
  drawPixelText(ctx, `${panel.clock}  ·  ${panel.location}`, 34, 25, 1, panel.accentColor, 'left', null);

  ctx.fillStyle = 'rgba(6, 8, 18, 0.9)';
  ctx.fillRect(548, 20, 66, 18);
  drawPixelText(
    ctx,
    `${engine.cutscenePanelIndex + 1}/${cs.panels.length}`,
    581,
    25,
    1,
    '#9aa8d4',
    'center',
    null
  );

  // Dialogue Box with Animated 32×32 (3× = 96×96) Blinking & Lip-Synced Pixel Portrait!
  ctx.fillStyle = '#0a0d1c';
  ctx.fillRect(20, 236, 600, 112);
  ctx.strokeStyle = '#333b66';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 236, 600, 112);

  const talking = engine.cutsceneCharReveal < panel.text.length;
  const port = speakerToPortrait(panel.speaker);
  const p1 = engine.fighters.find((f) => f.team === 'player');
  const isPaul = port.id === 'paul';

  ctx.fillStyle = '#060814';
  ctx.fillRect(28, 244, 96, 96);
  drawPixelPortrait(
    ctx,
    port.id,
    28,
    244,
    96,
    engine.tick,
    talking,
    port.mood,
    isPaul && Boolean(p1?.mohawkCut),
    isPaul && (panel.illustration === 'june_basement' || (p1?.plasterCoat ?? 0) >= 0.85)
  );
  ctx.strokeStyle = panel.accentColor;
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 244, 96, 96);

  drawPixelText(ctx, panel.speaker, 136, 246, 1, panel.accentColor, 'left', '#04050a');
  const shown = panel.text.slice(0, engine.cutsceneCharReveal);
  drawWrappedPixelText(ctx, shown, 136, 262, 470, 1, '#f2f6ff', 12);

  const done = !talking;
  if (done && Math.floor(engine.tick / 18) % 2 === 0) {
    drawPixelText(ctx, 'PRESS ENTER / J / TAP TO CONTINUE >', 606, 334, 1, '#46ff8a', 'right', null);
  } else if (!done) {
    drawPixelText(ctx, 'PRESS ENTER TO SKIP TYPE', 606, 334, 1, '#6876a3', 'right', null);
  }
}

/** Helper to stamp a live animated pixel fighter inside a cutscene frame */
function drawCutsceneActor(
  ctx: CanvasRenderingContext2D,
  engine: GameEngine,
  archetype: string,
  state: 'idle' | 'walk' | 'run' | 'attack1' | 'attack2' | 'hurt' | 'windup' | 'victory',
  x: number,
  y: number,
  facing: 1 | -1,
  rimTint: string,
  scale = 1.25,
  extras?: { mohawkCut?: boolean; plasterCoat?: number; comboStep?: number }
): void {
  const actor = engine.createEnemyFighter('punk', 0, 0);
  (actor as { archetype: string }).archetype = archetype;
  actor.state = state;
  actor.animTime = engine.tick / 60;
  actor.facing = facing;
  actor.mohawkCut = Boolean(extras?.mohawkCut);
  actor.plasterCoat = extras?.plasterCoat ?? 0;
  actor.comboStep = extras?.comboStep ?? 1;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(scale, scale);
  drawFighter(ctx, actor, 0, 0, rimTint);
  ctx.restore();
}

function drawCutsceneIllustration(
  ctx: CanvasRenderingContext2D,
  engine: GameEngine,
  panel: CutscenePanel,
  tick: number
): void {
  const x0 = 20;
  const y0 = 14;
  const w = 600;
  const h = 214;
  const pan = Math.round(Math.sin(tick * 0.02) * 8);

  // Dithered dramatic 8-bit noir backdrop
  ctx.fillStyle = '#070816';
  ctx.fillRect(x0, y0, w, h);
  drawDitherBand(ctx, x0, y0 + 110, w, 24, hexWithAlpha(panel.accentColor, 0.22), 4);
  ctx.fillStyle = hexWithAlpha(panel.accentColor, 0.16);
  ctx.fillRect(x0, y0 + 134, w, 80);

  switch (panel.illustration) {
    case 'office_wordproc': {
      // 1985 Metropolitan Life Office — Rows of glowing green CRT desks + Paul & Lloyd!
      ctx.fillStyle = '#071410';
      ctx.fillRect(x0, y0, w, h);
      // Office ceiling fluorescent strips
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = '#b4ffd4';
        ctx.fillRect(60 + i * 145, 24, 90, 4);
      }
      // Endless cubicles in background
      for (let i = 0; i < 5; i++) {
        const dx = 44 + i * 116 + pan;
        ctx.fillStyle = '#182420';
        ctx.fillRect(dx, 128, 86, 98);
        ctx.fillStyle = '#0b2e1c';
        ctx.fillRect(dx + 14, 92, 54, 36);
        ctx.strokeStyle = '#328258';
        ctx.strokeRect(dx + 14, 92, 54, 36);
        // Animated scrolling green code lines on CRT!
        ctx.fillStyle = '#46ff8a';
        const scrollLine = Math.floor(tick / 10 + i) % 4;
        for (let l = 0; l < 4; l++) {
          ctx.fillRect(dx + 20, 99 + l * 6, l === scrollLine ? 38 : 24, 2);
        }
      }
      // Foreground Paul at desk & Lloyd leaning over!
      drawCutsceneActor(ctx, engine, 'paul', 'idle', 280, 214, 1, '#46ff8a', 1.35);
      drawCutsceneActor(ctx, engine, 'vigilante', 'idle', 380, 214, -1, '#46ff8a', 1.3);
      drawPixelText(ctx, '09:00 PM', 540, 48, 2, '#46ff8a', 'center', '#05140c');
      break;
    }

    case 'moondance_diner': {
      // 80 Sixth Ave Moondance Diner — Rain outside window, Neon Sign, Red Booth, Paul & Marcy + Tropic of Cancer!
      ctx.fillStyle = '#120c20';
      ctx.fillRect(x0, y0, w, 130);
      // Diner window frame looking out at rainy 6th Ave!
      ctx.fillStyle = '#090d1f';
      ctx.fillRect(60, 34, 520, 96);
      ctx.fillStyle = 'rgba(130, 210, 255, 0.28)';
      for (let i = 0; i < 24; i++) {
        const rx = 68 + ((i * 29 - tick * 2) % 504 + 504) % 504;
        const ry = 38 + ((i * 19 + tick * 5) % 86);
        ctx.fillRect(rx, ry, 2, 8);
      }
      // Glowing MOONDANCE DINER neon sign outside!
      const neonPulse = tick % 50 < 45;
      ctx.fillStyle = '#170812';
      ctx.fillRect(186 + pan, 42, 268, 36);
      ctx.strokeStyle = neonPulse ? '#ff2e88' : '#7a1c46';
      ctx.lineWidth = 2;
      ctx.strokeRect(186 + pan, 42, 268, 36);
      drawPixelText(ctx, 'MOONDANCE DINER', 320 + pan, 52, 2, '#ffae34', 'center', '#2e0d12');
      // Chrome diner wainscoting & red vinyl booths
      ctx.fillStyle = '#5c6b8a';
      ctx.fillRect(x0, 130, w, 98);
      ctx.fillStyle = '#8d9fc2';
      for (let y = 134; y < 224; y += 6) ctx.fillRect(x0, y, w, 2);
      ctx.fillStyle = '#b81d3a';
      ctx.fillRect(92, 134, 118, 92);
      ctx.fillRect(430, 134, 118, 92);
      // Pixel Paul & Marcy seated across the diner table!
      drawCutsceneActor(ctx, engine, 'paul', 'idle', 216, 224, 1, '#ffae34', 1.38);
      drawCutsceneActor(ctx, engine, 'marcy', 'idle', 424, 224, -1, '#ff2e88', 1.38);
      // Diner table + Tropic of Cancer + Plaster Bagel + Steaming Coffee Cups!
      ctx.fillStyle = '#eef2fa';
      ctx.fillRect(246, 174, 148, 12);
      ctx.fillStyle = '#252b3d';
      ctx.fillRect(256, 186, 128, 42);
      const book = getPropSprite('tropic_book');
      const coffee = getPropSprite('coffee');
      const bagel = getPropSprite('plaster_bagel');
      const prev = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      if (book) ctx.drawImage(book, 304, 158, book.width * 3, book.height * 3);
      if (coffee) {
        ctx.drawImage(coffee, 266, 154, coffee.width * 2, coffee.height * 2);
        ctx.drawImage(coffee, 358, 154, coffee.width * 2, coffee.height * 2);
      }
      if (bagel) ctx.drawImage(bagel, 338, 160, bagel.width * 2, bagel.height * 2);
      ctx.imageSmoothingEnabled = prev;
      // Rising pixel coffee steam!
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      for (const sx of [274, 366]) {
        const sy = 148 - (Math.floor(tick / 6) % 10);
        ctx.fillRect(sx + (Math.floor(tick / 8) % 2) * 2, sy, 2, 4);
        ctx.fillRect(sx - 2, sy - 6, 2, 4);
      }
      break;
    }

    case 'cab_twenty': {
      // Iconic 70 MPH Checker Cab Ride — Paul's hair whipping straight back as his last $20 rips out the window!!
      const speedX = (tick * 14) % 640;
      // Streaking neon NYC lights at 70 MPH!
      for (let i = 0; i < 16; i++) {
        const lx = ((i * 58 - speedX) % 640 + 640) % 640;
        ctx.fillStyle = i % 3 === 0 ? '#ff2e88' : i % 3 === 1 ? '#2cf2ff' : '#ffae34';
        ctx.fillRect(lx, 36 + (i % 5) * 26, 68, 4);
      }
      // Roof pillar & open cab window backdrop (vibrating at 70 MPH!)
      const vib = Math.floor(tick / 2) % 2 === 0 ? 0 : 2;
      ctx.fillStyle = '#090a14';
      ctx.fillRect(40, 44 + vib, 326, 86);
      ctx.fillStyle = '#0d1022';
      ctx.fillRect(62, 56 + vib, 278, 74);
      // Cabbie driving ahead + Panicked Pixel Paul sitting INSIDE the cab reaching out the window!
      drawCutsceneActor(ctx, engine, 'boss_cabbie', 'idle', 292, 168 + vib, 1, '#ffcf33', 1.3);
      drawCutsceneActor(ctx, engine, 'paul', 'hurt', 166, 168 + vib, 1, '#2cf2ff', 1.38);
      // Checker Cab yellow roof frame & lower door panel drawn IN FRONT of them so they sit inside!
      ctx.fillStyle = '#f5be18';
      ctx.fillRect(44, 52 + vib, 18, 84);
      ctx.fillRect(340, 52 + vib, 22, 84);
      ctx.fillRect(44, 44 + vib, 318, 14);
      ctx.fillStyle = '#090a14';
      ctx.fillRect(40, 128 + vib, 326, 100);
      ctx.fillStyle = '#f5be18';
      ctx.fillRect(44, 132 + vib, 318, 96);
      // Checker stripe!
      for (let c = 48; c < 352; c += 16) {
        ctx.fillStyle = '#11121a';
        ctx.fillRect(c, 152 + vib, 8, 8);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(c + 8, 152 + vib, 8, 8);
      }
      // Horizontal wind lines whipping Paul's hair!
      ctx.fillStyle = '#ffffff';
      for (let wLine = 0; wLine < 4; wLine++) {
        const wx = 110 + ((tick * 11 + wLine * 35) % 120);
        ctx.fillRect(wx, 72 + wLine * 10, 26, 2);
      }
      // Tumbling flying $20 bill whipping away into the neon SoHo night!
      const bx = 468 + Math.sin(tick * 0.16) * 44;
      const by = 92 + Math.cos(tick * 0.2) * 24;
      ctx.save();
      ctx.translate(Math.round(bx), Math.round(by));
      ctx.rotate(Math.sin(tick * 0.26) * 0.55);
      ctx.fillStyle = '#090a14';
      ctx.fillRect(-38, -22, 76, 44);
      ctx.fillStyle = '#46ff8a';
      ctx.fillRect(-34, -18, 68, 36);
      ctx.strokeStyle = '#0f4a24';
      ctx.lineWidth = 2;
      ctx.strokeRect(-30, -14, 60, 28);
      drawPixelText(ctx, '$20', 0, -7, 2, '#0a3318', 'center', null);
      ctx.restore();
      drawPixelText(ctx, 'NOOO!! MY $20!!', 488, 166, 2, '#ff2e88', 'center', '#05060f');
      break;
    }

    case 'kiki_loft': {
      // 28 Howard St Loft — Brick arches, Kiki's Munch Scream sculpture, Horst & Kiki, plaster bagels!
      ctx.fillStyle = '#1b101e';
      ctx.fillRect(x0, y0, w, h);
      // Pixel brick courses
      ctx.fillStyle = '#2d1a2e';
      for (let by = 30; by < 166; by += 14) {
        for (let bx = 24 + ((by / 14) % 2) * 18; bx < 612; bx += 36) {
          ctx.fillRect(bx, by, 32, 10);
        }
      }
      // Warm loft window casting amber glow
      ctx.fillStyle = '#ffae34';
      ctx.fillRect(256 + pan, 40, 128, 92);
      ctx.fillStyle = '#140c18';
      ctx.fillRect(318 + pan, 40, 4, 92);
      ctx.fillRect(256 + pan, 84, 128, 4);
      // Wooden loft floor
      ctx.fillStyle = '#2b1b18';
      ctx.fillRect(x0, 166, w, 62);
      // Munch Scream sculpture resting squarely on wooden pedestal!
      ctx.fillStyle = '#3d2a24';
      ctx.fillRect(298, 146, 44, 54);
      const scream = getPropSprite('scream_sculpture');
      if (scream) {
        const prev = ctx.imageSmoothingEnabled;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(scream, 300, 100, scream.width * 4, scream.height * 4);
        ctx.imageSmoothingEnabled = prev;
      }
      // Live pixel Kiki, Horst, and bewildered Paul!
      drawCutsceneActor(ctx, engine, 'paul', 'idle', 164, 214, 1, '#ffae34', 1.35);
      drawCutsceneActor(ctx, engine, 'kiki', 'idle', 420, 214, -1, '#2cf2ff', 1.35);
      drawCutsceneActor(ctx, engine, 'horst', 'idle', 504, 214, -1, '#ffae34', 1.38);
      drawPixelText(ctx, '"SURRENDER, DOROTHY!"', 460, 56, 1, '#ffae34', 'center', '#09050c');
      break;
    }

    case 'subway_fare': {
      // Spring St. Subway (6 Train) — Clock ticks 11:59 -> 12:00 & Fare Sign Flips $0.90 -> $1.50!
      ctx.fillStyle = '#143025';
      ctx.fillRect(x0, y0, w, h);
      // Subway ceramic tile grid
      ctx.fillStyle = '#224739';
      for (let ty = 26; ty < 180; ty += 16) {
        for (let tx = 24; tx < 616; tx += 28) {
          ctx.fillRect(tx, ty, 24, 12);
        }
      }
      // Green mosaic stripe
      ctx.fillStyle = '#15693f';
      ctx.fillRect(x0, 48, w, 24);
      drawPixelText(ctx, 'SPRING ST. STATION  (6 TRAIN)', 320, 56, 1, '#eafff0', 'center', '#05140c');

      const flipped = (Math.floor(tick / 70) % 2) === 1;
      // Token Booth + Animated Fare Flip-Sign!
      ctx.fillStyle = '#0c1a15';
      ctx.fillRect(190, 82, 260, 114);
      ctx.strokeStyle = flipped ? '#ff2e88' : '#46ff8a';
      ctx.lineWidth = 3;
      ctx.strokeRect(190, 82, 260, 114);
      drawPixelText(ctx, flipped ? '12:00 AM MIDNIGHT!' : '11:59 PM', 320, 94, 1, flipped ? '#ff2e88' : '#46ff8a', 'center', null);
      drawPixelText(ctx, flipped ? 'NEW FARE: $1.50!!' : 'OLD FARE: $0.90', 320, 118, 2, flipped ? '#ffe55c' : '#96f2b8', 'center', '#050a08');
      drawPixelText(ctx, 'YOUR POCKET: $0.97', 320, 158, 2, '#ff2e88', 'center', '#050a08');

      // Pixel Paul dumping coins in horror + Burglars lurking on right!
      drawCutsceneActor(ctx, engine, 'paul', 'hurt', 112, 218, 1, '#46ff8a', 1.35);
      drawCutsceneActor(ctx, engine, 'boss_neil', 'idle', 506, 218, -1, '#ffae34', 1.3);
      drawCutsceneActor(ctx, engine, 'boss_pepe', 'idle', 562, 218, -1, '#46ff8a', 1.3);
      // Shimmering coin pile
      const q = getPropSprite('coin_quarter');
      if (q) {
        const prev = ctx.imageSmoothingEnabled;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(q, 146, 186 + (Math.floor(tick / 8) % 2), q.width * 2, q.height * 2);
        ctx.drawImage(q, 160, 192, q.width * 2, q.height * 2);
        ctx.imageSmoothingEnabled = prev;
      }
      break;
    }

    case 'marcy_overdose': {
      // Unfiltered Noir Bedroom — Flickering lightning through Venetian blinds + SECONAL bottle + Paul in doorway!
      const lightning = tick % 110 < 5;
      ctx.fillStyle = lightning ? '#1c2440' : '#080510';
      ctx.fillRect(x0, y0, w, h);
      // Venetian blind slats
      ctx.fillStyle = lightning ? 'rgba(175, 220, 255, 0.45)' : 'rgba(70, 130, 210, 0.2)';
      for (let s = 0; s < 8; s++) {
        ctx.fillRect(140, 32 + s * 22, 420, 10);
      }
      // Bed frame + silent figure
      ctx.fillStyle = '#181226';
      ctx.fillRect(170, 140, 260, 78);
      ctx.fillStyle = '#2d2444';
      ctx.fillRect(190, 126, 190, 20);
      ctx.fillRect(210, 118, 120, 12);
      // Pixel Paul frozen in doorway silhouette on left
      drawCutsceneActor(ctx, engine, 'paul', 'hurt', 102, 216, 1, '#5ca8ff', 1.35);
      // Nightstand + Tipped Orange SECONAL bottle + spilled red capsules!
      ctx.fillStyle = '#261824';
      ctx.fillRect(458, 134, 112, 86);
      ctx.fillStyle = '#090a14';
      ctx.fillRect(482, 114, 38, 20);
      ctx.fillStyle = '#ff7b29';
      ctx.fillRect(484, 116, 34, 16);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(480, 118, 6, 12);
      ctx.fillStyle = '#ff2a4b';
      for (const [px, py] of [[468, 128], [526, 130], [540, 124], [552, 132]]) {
        ctx.fillRect(px, py, 8, 4);
      }
      drawPixelText(ctx, 'SECONAL', 504, 98, 1, '#ff2e88', 'center', '#05060f');
      break;
    }

    case 'terminal_bar': {
      // 308 Spring St Terminal Bar — Tom yanking sparking jammed cash register, Wurlitzer jukebox, Paul & Julie!
      ctx.fillStyle = '#241118';
      ctx.fillRect(x0, y0, w, h);
      // Mahogany bar back & glowing neon beer signs
      ctx.fillStyle = '#3d1c22';
      ctx.fillRect(x0, 128, w, 100);
      ctx.fillStyle = '#0e060a';
      ctx.fillRect(184, 34, 232, 34);
      ctx.strokeStyle = '#ff3864';
      ctx.lineWidth = 2;
      ctx.strokeRect(184, 34, 232, 34);
      drawPixelText(ctx, 'TERMINAL BAR · 308 SPRING', 300, 47, 1, '#ffae34', 'center', '#1c050a');

      // Glowing Wurlitzer Jukebox on left
      ctx.fillStyle = '#1b0d16';
      ctx.fillRect(54, 102, 62, 106);
      ctx.strokeStyle = tick % 18 < 9 ? '#ff2e88' : '#2cf2ff';
      ctx.lineWidth = 3;
      ctx.strokeRect(60, 108, 50, 44);
      ctx.fillStyle = '#ffe58f';
      ctx.fillRect(68, 120, 34, 22);

      // Bar counter + Jammed Sparking 1985 Cash Register!
      ctx.fillStyle = '#5c2a24';
      ctx.fillRect(160, 162, 260, 66);
      ctx.fillStyle = '#2d3545';
      ctx.fillRect(262, 126, 56, 36);
      ctx.fillStyle = '#0e141a';
      ctx.fillRect(270, 132, 40, 12);
      drawPixelText(ctx, 'JAM!', 290, 134, 1, '#ff2e88', 'center', null);
      // Animated register sparks!
      if (tick % 14 < 6) {
        ctx.fillStyle = '#ffe55c';
        ctx.fillRect(254 + (tick % 7) * 4, 114, 6, 4);
        ctx.fillStyle = '#2cf2ff';
        ctx.fillRect(318, 118 + (tick % 5) * 3, 6, 4);
      }
      // Paul pleading, Tom slamming register, Julie sketching on a coaster!
      drawCutsceneActor(ctx, engine, 'paul', 'hurt', 214, 214, 1, '#ffae34', 1.32);
      drawCutsceneActor(ctx, engine, 'bar_regular', 'attack1', 354, 214, -1, '#ff3864', 1.32);
      drawCutsceneActor(ctx, engine, 'boss_julie', 'idle', 496, 214, -1, '#ff2e88', 1.35);
      break;
    }

    case 'wanted_posters': {
      // Rainy brick wall plastered with Julie's Coaster Wanted Posters + Pixel Paul Portrait!
      ctx.fillStyle = '#1b1120';
      ctx.fillRect(x0, y0, w, h);
      ctx.fillStyle = '#2b1b30';
      for (let by = 24; by < 224; by += 16) {
        for (let bx = 20 + ((by / 16) % 2) * 18; bx < 620; bx += 38) {
          ctx.fillRect(bx, by, 34, 12);
        }
      }
      for (let i = 0; i < 4; i++) {
        const px = 48 + i * 140 + Math.round(pan * 0.6);
        const py = 46 + (i % 2) * 14;
        ctx.fillStyle = '#090a14';
        ctx.fillRect(px - 2, py - 2, 112, 154);
        ctx.fillStyle = '#f5ecd2';
        ctx.fillRect(px, py, 108, 150);
        ctx.fillStyle = '#d62848';
        ctx.fillRect(px + 8, py + 8, 92, 18);
        drawPixelText(ctx, 'WANTED!!', px + 54, py + 13, 1, '#ffffff', 'center', null);
        // Real 8-bit pixel portrait of panicked Paul on the flyer!
        drawPixelPortrait(ctx, 'paul', px + 22, py + 34, 64, tick + i * 17, false, 'shock');
        ctx.strokeStyle = '#181420';
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 22, py + 34, 64, 64);
        drawPixelText(ctx, 'SOHO BURGLAR', px + 54, py + 108, 1, '#181420', 'center', null);
        drawPixelText(ctx, 'ARMED & NUTS!', px + 54, py + 124, 1, '#d62848', 'center', null);
      }
      break;
    }

    case 'window_murder': {
      // Animated 2nd-floor Apartment Window Murder + Muzzle Flash + Rising Gunsmoke + Paul horrified below!
      ctx.fillStyle = '#090712';
      ctx.fillRect(x0, y0, w, h);
      // Dark SoHo brick tenement facade
      ctx.fillStyle = '#1d1220';
      ctx.fillRect(140, 20, 360, 206);
      ctx.fillStyle = '#2d1c30';
      for (let by = 24; by < 220; by += 14) {
        for (let bx = 148 + ((by / 14) % 2) * 16; bx < 490; bx += 34) {
          ctx.fillRect(bx, by, 30, 10);
        }
      }
      // Animated gunshot cycle: aim -> BLAM flash -> victim falls & smoke rises!
      const cycle = tick % 90;
      const flash = cycle >= 44 && cycle <= 52;
      const fallen = cycle > 52;
      ctx.fillStyle = flash ? '#ff2438' : '#ffbf47';
      ctx.fillRect(236, 40, 168, 122);
      // Window crossbars
      ctx.fillStyle = '#140c18';
      ctx.fillRect(318, 40, 4, 122);
      ctx.fillRect(236, 98, 168, 4);

      // Shooter silhouette aiming revolver!
      ctx.fillStyle = '#07040a';
      ctx.fillRect(256, 78, 28, 84);
      ctx.fillRect(260, 56, 20, 22);
      ctx.fillRect(284, 88, 38, 8); // extended gun arm
      // Victim silhouette standing then collapsing backward!
      if (!fallen) {
        ctx.fillRect(352, 78, 26, 84);
        ctx.fillRect(356, 56, 18, 22);
      } else {
        ctx.fillRect(358, 124, 42, 34);
        // Rising pixel gunsmoke!
        ctx.fillStyle = 'rgba(220,230,255,0.55)';
        ctx.fillRect(322, 82 - (cycle - 52), 6, 8);
      }
      if (flash) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(316, 78, 26, 26);
        drawPixelText(ctx, 'BLAM!!', 320, 46, 2, '#ffffff', 'center', '#5e050b');
      }
      // Pixel Paul horrified on the rainy sidewalk below!
      drawCutsceneActor(ctx, engine, 'paul', 'hurt', 100, 222, 1, flash ? '#ff2438' : '#ffbf47', 1.3);
      break;
    }

    case 'kafka_door': {
      // Club Berlin Iron Doorway — Giant Kafka Doorman towering over Paul!
      ctx.fillStyle = '#0d0718';
      ctx.fillRect(x0, y0, w, h);
      // Massive illuminated steel door frame
      ctx.fillStyle = '#1b1d33';
      ctx.fillRect(220, 28, 200, 196);
      ctx.strokeStyle = '#2cf2ff';
      ctx.lineWidth = 3;
      ctx.strokeRect(220, 28, 200, 196);
      drawPixelText(ctx, 'CLUB BERLIN · BEFORE THE LAW', 320, 42, 1, '#2cf2ff', 'center', '#05060f');
      // Velvet rope
      ctx.fillStyle = '#ff2e88';
      ctx.fillRect(160, 186, 320, 4);
      // Towering Kafka Doorman vs tiny panicked Paul!
      drawCutsceneActor(ctx, engine, 'paul', 'walk', 216, 218, 1, '#2cf2ff', 1.3);
      drawCutsceneActor(ctx, engine, 'boss_kafka_doorman', 'idle', 382, 222, -1, '#ff2e88', 1.65);
      break;
    }

    case 'club_berlin_mohawk': {
      // Sweeping Scorsese Spotlight + Catwalk Cameo + Buzzing Electric Clippers lunging at Paul!
      ctx.fillStyle = '#10061c';
      ctx.fillRect(x0, y0, w, h);
      const spotX = 320 + Math.sin(tick * 0.055) * 165;
      const cone = ctx.createLinearGradient(320, 16, spotX, 228);
      cone.addColorStop(0, 'rgba(255, 248, 195, 0.72)');
      cone.addColorStop(1, 'rgba(255, 46, 155, 0.06)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(312, 18);
      ctx.lineTo(328, 18);
      ctx.lineTo(spotX + 110, 228);
      ctx.lineTo(spotX - 110, 228);
      ctx.closePath();
      ctx.fill();
      drawPixelText(ctx, 'CLUB BERLIN · MOHAWK NIGHT!', 320, 38, 2, '#ff1f9b', 'center', '#120518');
      drawPixelText(ctx, 'BZZZZZZZZT!!', 320 + (tick % 4 < 2 ? -3 : 3), 72, 2, '#ffe55c', 'center', '#120518');

      // Pixel Mohawk Queen & Clipper Punk lunging at panicked Paul!
      drawCutsceneActor(ctx, engine, 'paul', 'run', 196, 218, -1, '#00f0ff', 1.35, { mohawkCut: true });
      drawCutsceneActor(ctx, engine, 'boss_mohawk_queen', 'attack2', 356, 218, -1, '#ff1f9b', 1.4, { comboStep: 2 });
      drawCutsceneActor(ctx, engine, 'clipper_punk', 'run', 452, 218, -1, '#46ff8a', 1.35);
      break;
    }

    case 'gail_mob': {
      // Pixel Mister Softee Truck barreling in + Blazing Headlights + Gail & Vigilante Mob!
      ctx.fillStyle = '#090918';
      ctx.fillRect(x0, y0, w, h);
      const truckX = 290 + Math.round(Math.sin(tick * 0.08) * 14);
      // Volumetric headlights
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const hg = ctx.createLinearGradient(truckX, 166, 40, 166);
      hg.addColorStop(0, 'rgba(255, 250, 210, 0.8)');
      hg.addColorStop(1, 'rgba(44, 242, 255, 0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.moveTo(truckX, 152);
      ctx.lineTo(40, 108);
      ctx.lineTo(40, 212);
      ctx.lineTo(truckX, 184);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      const softee = getVehicleSprite('mister_softee', Math.floor(tick / 4) % 2, true);
      if (softee) {
        ctx.save();
        ctx.translate(truckX + 148, 92);
        ctx.scale(-1, 1);
        const prev = ctx.imageSmoothingEnabled;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(softee, 0, 0, softee.width * 2, softee.height * 2);
        ctx.imageSmoothingEnabled = prev;
        ctx.restore();
      }
      drawCutsceneActor(ctx, engine, 'paul', 'run', 112, 216, -1, '#ffe55c', 1.3, { mohawkCut: true });
      drawCutsceneActor(ctx, engine, 'boss_gail', 'attack2', 248, 216, -1, '#2cf2ff', 1.35, { comboStep: 2 });
      drawCutsceneActor(ctx, engine, 'vigilante', 'run', 536, 216, -1, '#ff6e40', 1.3);
      drawPixelText(ctx, 'MISTER SOFTEE MOB!', 320, 32, 2, '#2cf2ff', 'center', '#091830');
      break;
    }

    case 'june_basement': {
      // Smoky Cellar + Spinning Vinyl Turntable + June coating Paul into a George Segal Plaster Statue!
      ctx.fillStyle = '#140c16';
      ctx.fillRect(x0, y0, w, h);
      const bulb = ctx.createRadialGradient(320, 56, 4, 320, 140, 185);
      bulb.addColorStop(0, 'rgba(255, 198, 102, 0.5)');
      bulb.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bulb;
      ctx.fillRect(x0, y0, w, h);
      // Spinning vinyl record player + floating pixel music notes!
      ctx.fillStyle = '#2d1c30';
      ctx.fillRect(62, 162, 88, 56);
      ctx.fillStyle = '#09080f';
      ctx.fillRect(74, 152, 64, 12);
      ctx.fillStyle = '#ffae34';
      ctx.fillRect(102, 154, 8, 6);
      const noteY = 122 - (tick % 36);
      drawPixelText(ctx, '♪', 94 + Math.sin(tick * 0.1) * 8, noteY, 2, '#ffae34', 'center', null);
      drawPixelText(ctx, '♫', 124 - Math.sin(tick * 0.1) * 8, noteY + 14, 2, '#ff2e88', 'center', null);

      // Plaster-encased Pixel Paul statue & June sculpting him!
      drawCutsceneActor(ctx, engine, 'paul', 'idle', 316, 218, 1, '#ffffff', 1.48, { plasterCoat: 1 });
      drawCutsceneActor(ctx, engine, 'june', 'attack1', 414, 218, -1, '#ffae34', 1.35, { comboStep: 1 });
      drawPixelText(ctx, '"IS THAT ALL THERE IS...?"', 320, 36, 2, '#ffae34', 'center', '#08050a');
      break;
    }

    case 'sunrise_gates':
    default: {
      // 9:00 AM Golden Dawn breaking over Metropolitan Life (25 Madison Ave) Iron Gates!
      ctx.fillStyle = '#334678';
      ctx.fillRect(x0, y0, w, 70);
      drawDitherBand(ctx, x0, 62, w, 16, '#c76c44', 4);
      ctx.fillStyle = '#c76c44';
      ctx.fillRect(x0, 78, w, 66);
      drawDitherBand(ctx, x0, 134, w, 16, '#ffcf70', 4);
      ctx.fillStyle = '#ffcf70';
      ctx.fillRect(x0, 150, w, 78);
      // Swinging iron gates
      const swing = Math.round(((Math.sin(tick * 0.04) + 1) / 2) * 38);
      ctx.fillStyle = '#181c29';
      for (let gx = 0; gx < 5; gx++) {
        ctx.fillRect(190 + gx * 16 - swing, 64, 6, 160);
        ctx.fillRect(380 + gx * 16 + swing, 64, 6, 160);
      }
      drawCutsceneActor(ctx, engine, 'paul', 'walk', 320, 218, 1, '#ffe58f', 1.4, { plasterCoat: 0.45 });
      drawPixelText(ctx, '25 MADISON AVE · 9:00 AM', 320, 34, 2, '#ffffff', 'center', '#1b1420');
      break;
    }
  }
}

export function drawEgoChoiceScreen(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  const enc = engine.egoEncounterId ? EGO_ENCOUNTERS[engine.egoEncounterId] : null;
  if (!enc) return;

  ctx.fillStyle = '#080714';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Neon radial backdrop
  const glow = ctx.createRadialGradient(104, 154, 10, 104, 154, 210);
  glow.addColorStop(0, 'rgba(255, 46, 136, 0.34)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Header Banner
  ctx.fillStyle = '#150d26';
  ctx.fillRect(16, 12, 608, 36);
  ctx.strokeStyle = '#ff2e88';
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 12, 608, 36);
  drawPixelText(ctx, `YUPPIE EGO MOMENT · ${enc.location}`, 28, 20, 1, '#ffae34', 'left', '#05060f');
  drawPixelText(
    ctx,
    `EGO: ${engine.egoMultiplier.toFixed(1)}X (${getEgoLabel(engine.egoMultiplier)})`,
    610,
    20,
    1,
    '#2cf2ff',
    'right',
    '#05060f'
  );
  drawPixelText(ctx, 'TALK DIRTIER = BIGGER SCORE MULTIPLIER & CRAZIER SOHO!', 28, 34, 1, '#ff77b7', 'left', null);

  // Left Portrait Card with Large Animated 32×32 (4× = 128×128) Blinking & Talking Pixel Bust!
  ctx.fillStyle = '#101326';
  ctx.fillRect(16, 56, 166, 266);
  ctx.strokeStyle = '#2cf2ff';
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 56, 166, 266);

  const portraitId: PortraitId =
    enc.portrait === 'marcy'
      ? 'marcy'
      : enc.portrait === 'june'
      ? 'june'
      : enc.portrait === 'kiki'
      ? 'kiki'
      : enc.portrait === 'julie'
      ? 'julie'
      : enc.portrait === 'gail'
      ? 'gail'
      : 'mohawk_queen';

  const talking = engine.egoResolvedOption !== null;
  drawPixelPortrait(
    ctx,
    portraitId,
    35,
    74,
    128,
    engine.tick,
    talking,
    talking ? 'smug' : 'normal'
  );
  ctx.strokeStyle = '#ff2e88';
  ctx.lineWidth = 2;
  ctx.strokeRect(35, 74, 128, 128);

  drawPixelText(ctx, enc.character, 99, 218, 1, '#ffe58f', 'center', '#05060f');
  drawPixelText(ctx, 'RISK vs REWARD', 99, 240, 1, '#2cf2ff', 'center', null);
  drawPixelText(ctx, 'SAFE = +0.1X', 99, 260, 1, '#46ff8a', 'center', null);
  drawPixelText(ctx, 'SPICY = +0.5X', 99, 276, 1, '#ffae34', 'center', null);
  drawPixelText(ctx, 'UNHINGED = +1.0X', 99, 292, 1, '#ff2e88', 'center', null);

  // Right Prompt & Choices
  ctx.fillStyle = '#0e1122';
  ctx.fillRect(194, 56, 430, 62);
  ctx.strokeStyle = '#333b66';
  ctx.strokeRect(194, 56, 430, 62);
  drawWrappedPixelText(ctx, enc.prompt, 206, 66, 408, 1, '#eef3ff', 11);

  const isCoop = engine.fighters.filter((f) => f.team === 'player').length > 1;

  if (engine.egoResolvedOption === null) {
    enc.options.forEach((opt, idx) => {
      const y = 128 + idx * 65;
      const sel = engine.egoCursor === idx;
      const tierCol = opt.tier === 'unhinged' ? '#ff2e88' : opt.tier === 'spicy' ? '#ffae34' : '#46ff8a';

      ctx.fillStyle = sel ? hexWithAlpha(tierCol, 0.24) : 'rgba(15, 18, 36, 0.9)';
      ctx.fillRect(194, y, 430, 58);
      ctx.strokeStyle = sel ? tierCol : '#2c3358';
      ctx.lineWidth = sel ? 2.5 : 1;
      ctx.strokeRect(194, y, 430, 58);

      drawWrappedPixelText(ctx, (sel ? '> ' : '  ') + opt.label, 204, y + 8, 408, 1, sel ? '#ffffff' : '#b2bce0', 10);
      drawPixelText(
        ctx,
        `+${opt.points} PTS  ·  EGO +${opt.egoBoost.toFixed(1)}X  ·  CRAZY +${opt.crazyBoost}`,
        214,
        y + 42,
        1,
        tierCol,
        'left',
        null
      );
    });

    // Generous Co-op Timer OR Unlimited Solo "TAKE YOUR TIME" Banner!
    if (isCoop) {
      const ratio = Math.max(0, Math.min(1, engine.egoTimer / 1500));
      const secs = Math.ceil(engine.egoTimer / 60);
      ctx.fillStyle = '#181c30';
      ctx.fillRect(16, 332, 608, 16);
      ctx.fillStyle = ratio < 0.2 ? '#ff2e88' : '#2cf2ff';
      ctx.fillRect(16, 332, Math.round(608 * ratio), 16);
      drawPixelText(ctx, `CO-OP CHOICE TIMER: ${secs}S  ·  UP/DOWN + ENTER/TAP`, VIEW_W / 2, 336, 1, '#060812', 'center', null);
    } else {
      ctx.fillStyle = '#10241c';
      ctx.fillRect(16, 332, 608, 16);
      ctx.strokeStyle = '#46ff8a';
      ctx.lineWidth = 1;
      ctx.strokeRect(16, 332, 608, 16);
      drawPixelText(
        ctx,
        'TAKE YOUR TIME · UP/DOWN TO PICK · PRESS ENTER / J / TAP TO SAY IT!',
        VIEW_W / 2,
        336,
        1,
        '#46ff8a',
        'center',
        '#04100a'
      );
    }
  } else {
    const chosen = enc.options[engine.egoResolvedOption];
    const tierCol = chosen.tier === 'unhinged' ? '#ff2e88' : chosen.tier === 'spicy' ? '#ffae34' : '#46ff8a';
    ctx.fillStyle = '#140f24';
    ctx.fillRect(194, 130, 430, 192);
    ctx.strokeStyle = tierCol;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(194, 130, 430, 192);

    drawWrappedPixelText(ctx, chosen.quote, 208, 144, 402, 1, '#2cf2ff', 11);
    drawPixelText(ctx, `${chosen.responseSpeaker}:`, 208, 198, 1, tierCol, 'left', null);
    drawWrappedPixelText(ctx, chosen.responseText, 208, 214, 402, 1, '#ffffff', 11);

    drawPixelText(
      ctx,
      `+${Math.round(chosen.points * engine.egoMultiplier)} PTS!  NEW MULTIPLIER: ${engine.egoMultiplier.toFixed(1)}X!`,
      409,
      276,
      1,
      '#46ff8a',
      'center',
      '#05060f'
    );

    if (Math.floor(engine.tick / 16) % 2 === 0) {
      drawPixelText(
        ctx,
        'PRESS ENTER / J / TAP TO CONTINUE >',
        409,
        302,
        1,
        '#ffe58f',
        'center',
        '#05060f'
      );
    }
  }
}

export function drawShopScreen(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  const shop = engine.activeShopId ? SHOPS[engine.activeShopId] : null;
  if (!shop) return;

  ctx.fillStyle = 'rgba(5, 7, 16, 0.92)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.fillStyle = '#12162b';
  ctx.fillRect(46, 26, 548, 308);
  ctx.strokeStyle = '#ffae34';
  ctx.lineWidth = 3;
  ctx.strokeRect(46, 26, 548, 308);

  drawPixelText(ctx, shop.name, 66, 42, 2, '#ffae34', 'left', '#05060f');
  drawPixelText(
    ctx,
    `WALLET: $${(engine.walletCents / 100).toFixed(2)}`,
    574,
    46,
    2,
    '#46ff8a',
    'right',
    '#05060f'
  );
  drawPixelText(ctx, `${shop.keeper}: ${shop.greeting}`, 66, 68, 1, '#2cf2ff', 'left', null);

  shop.items.forEach((item, idx) => {
    const y = 96 + idx * 38;
    const sel = engine.shopCursor === idx;
    const canAfford = engine.walletCents >= item.priceCents;

    ctx.fillStyle = sel ? 'rgba(255, 174, 52, 0.2)' : 'rgba(10, 12, 24, 0.85)';
    ctx.fillRect(66, y, 508, 32);
    ctx.strokeStyle = sel ? '#ffae34' : '#2a3254';
    ctx.strokeRect(66, y, 508, 32);

    drawPixelText(
      ctx,
      (sel ? '> ' : '  ') + item.name,
      76,
      y + 7,
      1,
      sel ? '#ffffff' : canAfford ? '#d4ddf8' : '#657094',
      'left',
      null
    );
    drawPixelText(ctx, item.description, 88, y + 20, 1, '#98a8d4', 'left', null);
    drawPixelText(
      ctx,
      `$${(item.priceCents / 100).toFixed(2)}`,
      560,
      y + 11,
      1,
      canAfford ? '#46ff8a' : '#ff4d6a',
      'right',
      null
    );
  });

  const exitY = 96 + shop.items.length * 38 + 4;
  const exitSel = engine.shopCursor === shop.items.length;
  ctx.fillStyle = exitSel ? 'rgba(44, 242, 255, 0.22)' : 'rgba(10, 12, 24, 0.85)';
  ctx.fillRect(66, exitY, 508, 28);
  ctx.strokeStyle = exitSel ? '#2cf2ff' : '#2a3254';
  ctx.strokeRect(66, exitY, 508, 28);
  drawPixelText(ctx, (exitSel ? '> ' : '  ') + 'BACK OUT INTO SOHO (OR PRESS JUMP)', 76, exitY + 10, 1, '#2cf2ff', 'left', null);

  if (engine.shopMessageTimer > 0 && engine.shopMessage) {
    drawPixelText(ctx, engine.shopMessage, 320, 304, 1, '#ffe58f', 'center', '#05060f');
  }
}

export function drawEndingOrGameOverScreen(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  const isWin = engine.mode === 'ENDING';
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  if (isWin) {
    bg.addColorStop(0, '#2a3560');
    bg.addColorStop(0.5, '#c46c44');
    bg.addColorStop(1, '#181422');
  } else {
    bg.addColorStop(0, '#14050c');
    bg.addColorStop(1, '#05060e');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  if (isWin) {
    drawPixelText(ctx, '9:00 AM · SURVIVED THE LONGEST NIGHT!', VIEW_W / 2, 26, 2, '#ffe58f', 'center', '#220f08');
    drawPixelText(
      ctx,
      'BACK AT 25 MADISON AVE · WORD PROCESSOR READY',
      VIEW_W / 2,
      54,
      1,
      '#ffffff',
      'center',
      '#1a0c0a'
    );

    ctx.fillStyle = 'rgba(8, 12, 22, 0.88)';
    ctx.fillRect(58, 76, 524, 212);
    ctx.strokeStyle = '#46ff8a';
    ctx.lineWidth = 2;
    ctx.strokeRect(58, 76, 524, 212);

    drawPixelText(ctx, '--- 9:00 AM NIGHT EGO AUDIT ---', VIEW_W / 2, 90, 1, '#46ff8a', 'center', null);
    drawPixelText(
      ctx,
      `FINAL SCORE: ${engine.score}   ·   RANK: ${getEgoLabel(engine.egoMultiplier)} (${engine.egoMultiplier.toFixed(1)}X)`,
      VIEW_W / 2,
      110,
      1,
      '#ffae34',
      'center',
      null
    );
    drawPixelText(
      ctx,
      `FINAL WALLET: $${(engine.walletCents / 100).toFixed(2)}   ·   LOST $20: YES   ·   PLASTERED: YES`,
      VIEW_W / 2,
      128,
      1,
      '#2cf2ff',
      'center',
      null
    );

    const logs = engine.egoAuditLog.slice(-5);
    logs.forEach((line, idx) => {
      drawPixelText(ctx, `* ${line}`, 80, 156 + idx * 20, 1, '#e8f0ff', 'left', null);
    });
    if (logs.length === 0) {
      drawPixelText(ctx, '* SURVIVED SOHO ON PURE CAFFEINE AND PANIC!', 80, 168, 1, '#e8f0ff', 'left', null);
    }

    drawPixelText(ctx, 'PRESS ENTER / J TO PLAY AGAIN', VIEW_W / 2, 318, 2, '#46ff8a', 'center', '#05060f');
  } else if (engine.mode === 'CONTINUE') {
    const secs = Math.ceil(engine.continueTimer / 60);
    drawPixelText(ctx, 'STRANDED IN SOHO...', VIEW_W / 2, 74, 3, '#ff2e88', 'center', '#05060f');
    drawPixelText(ctx, `CONTINUE?  ${secs}`, VIEW_W / 2, 136, 5, '#ffe58f', 'center', '#2e0818');
    drawPixelText(
      ctx,
      `CREDITS: ${engine.credits}  ·  PRESS ENTER / J TO CONTINUE (5 TO INSERT COIN)`,
      VIEW_W / 2,
      230,
      1,
      '#2cf2ff',
      'center',
      '#05060f'
    );
  } else {
    drawPixelText(ctx, 'GAME OVER', VIEW_W / 2, 92, 5, '#ff2e88', 'center', '#240512');
    drawPixelText(ctx, 'SOHO KEPT YOU FOREVER...', VIEW_W / 2, 162, 2, '#ffae34', 'center', '#05060f');
    drawPixelText(ctx, `FINAL SCORE: ${engine.score}`, VIEW_W / 2, 206, 2, '#ffffff', 'center', '#05060f');
    drawPixelText(ctx, 'PRESS ENTER / J FOR TITLE SCREEN', VIEW_W / 2, 276, 1, '#46ff8a', 'center', '#05060f');
  }
}
