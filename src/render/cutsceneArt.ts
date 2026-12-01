import { VIEW_H, VIEW_W } from '../game/constants';
import { getEgoLabel, PROLOGUE_BRAGS } from '../game/egoChoices';
import type { GameEngine } from '../game/engine';
import { SHOPS } from '../game/shop';
import { PLAYABLE_HEROES } from '../game/story';
import type { CutscenePanel, PlayableId } from '../game/types';
import { drawFighter } from './characterArt';
import { drawCinematicArtwork, type CutsceneArtKey } from './cutsceneImages';
import { hexWithAlpha } from './lighting';
import { drawPixelText, drawWrappedPixelText } from './pixelFont';
import {
  drawPixelPortrait,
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

  // Frame the gorgeous lower 1985 SoHo street / Twin Towers / Checker Cab / Paul part of the key art cleanly!
  const drewArt = drawCinematicArtwork(ctx, 'og_thumbnail', 0, 0, VIEW_W, VIEW_H, t, {
    zoom: 1.32,
    panSpeed: 0.007,
    verticalBias: 0.96,
  });

  if (drewArt) {
    // Rich noir vignette so the title logo, mission box & menu stay razor-sharp!
    const vig = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    vig.addColorStop(0, 'rgba(5, 6, 16, 0.86)');
    vig.addColorStop(0.32, 'rgba(7, 8, 22, 0.55)');
    vig.addColorStop(0.75, 'rgba(6, 7, 18, 0.62)');
    vig.addColorStop(1, 'rgba(4, 5, 14, 0.92)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  } else {
    // Fallback midnight Manhattan skyline
    ctx.fillStyle = '#040510';
    ctx.fillRect(0, 0, VIEW_W, 86);
    drawDitherBand(ctx, 0, 74, VIEW_W, 14, '#120d28', 4);
    ctx.fillStyle = '#120d28';
    ctx.fillRect(0, 88, VIEW_W, 82);
    drawDitherBand(ctx, 0, 158, VIEW_W, 14, '#291033', 4);
    ctx.fillStyle = '#291033';
    ctx.fillRect(0, 172, VIEW_W, 70);
    ctx.fillStyle = '#0d101f';
    ctx.fillRect(0, 240, VIEW_W, 120);
  }

  // Speeding Checker Cab + Akira Red Taillight Ribbons + Animated Paul chasing his $20!
  const cabX = ((t * 6) % 980) - 180;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const trailGrad = ctx.createLinearGradient(cabX - 240, 286, cabX, 286);
  trailGrad.addColorStop(0, 'rgba(255, 20, 70, 0)');
  trailGrad.addColorStop(0.6, 'rgba(255, 28, 80, 0.65)');
  trailGrad.addColorStop(1, 'rgba(255, 130, 140, 0.95)');
  ctx.fillStyle = trailGrad;
  ctx.fillRect(cabX - 240, 282, 240, 6);
  ctx.fillRect(cabX - 180, 292, 180, 4);
  ctx.restore();

  const cabSprite = getVehicleSprite('checker_cab', Math.floor(t / 4) % 2);
  if (cabSprite) {
    const prev = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(cabSprite, Math.round(cabX), 252, cabSprite.width * 2, cabSprite.height * 2);
    ctx.imageSmoothingEnabled = prev;
  }

  const runner = engine.createPlayerFighter(0, 'paul', 0, 0);
  runner.state = 'run';
  runner.animTime = t / 60;
  runner.facing = 1;
  drawFighter(ctx, runner, cabX - 108, 308, '#2cf2ff');

  // Tumbling $20 bill flying between Paul and the cab!
  const billX = cabX - 48 + Math.sin(t * 0.14) * 14;
  const billY = 254 + Math.cos(t * 0.12) * 14;
  ctx.save();
  ctx.translate(Math.round(billX), Math.round(billY));
  ctx.rotate(Math.sin(t * 0.2) * 0.55);
  ctx.fillStyle = '#090a14';
  ctx.fillRect(-11, -7, 22, 14);
  ctx.fillStyle = '#46ff8a';
  ctx.fillRect(-10, -6, 20, 12);
  drawPixelText(ctx, '$20', 0, -3, 1, '#0c3b1e', 'center', null);
  ctx.restore();

  // Driving rain streaks
  ctx.fillStyle = 'rgba(170, 225, 255, 0.28)';
  for (let i = 0; i < 42; i++) {
    const rx = Math.round(((i * 73 - t * 3.2) % VIEW_W + VIEW_W) % VIEW_W);
    const ry = Math.round((i * 41 + t * 11) % VIEW_H);
    ctx.fillRect(rx, ry, 2, 10);
  }

  // GIANT NEON-NOIR "AFTER HOURS: THE VIDEO GAME" LOGO + Anamorphic Glow!
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(VIEW_W / 2, 62, 10, VIEW_W / 2, 62, 230);
  glow.addColorStop(0, 'rgba(255, 46, 136, 0.48)');
  glow.addColorStop(0.55, 'rgba(44, 242, 255, 0.2)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(40, 4, 560, 118);
  ctx.fillStyle = 'rgba(44, 242, 255, 0.42)';
  ctx.fillRect(68, 98, 504, 2);
  ctx.restore();

  drawPixelText(ctx, 'AFTER HOURS', VIEW_W / 2, 22, 6, '#ff2e88', 'center', '#3b0622');
  drawPixelText(ctx, 'AFTER HOURS', VIEW_W / 2 - 2, 20, 6, '#fff6fa', 'center', null);
  drawPixelText(ctx, 'THE VIDEO GAME', VIEW_W / 2, 74, 2, '#2cf2ff', 'center', '#05060f');

  // Crystal-clear Premise & Objective Box!
  ctx.fillStyle = 'rgba(6, 9, 22, 0.9)';
  ctx.fillRect(54, 106, 532, 34);
  ctx.strokeStyle = '#ffae34';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(54, 106, 532, 34);
  drawPixelText(
    ctx,
    'YOUR LAST $20 BLEW OUT THE CAB! YOU HAVE $0.97 — SUBWAY FARE IS $1.50!',
    VIEW_W / 2,
    112,
    1,
    '#ffe58f',
    'center',
    '#05060f'
  );
  drawPixelText(
    ctx,
    'GOAL: FIGHT THROUGH 6 SOHO BLOCKS, SCRAPE UP FARE & SURVIVE UNTIL 9:00 AM!',
    VIEW_W / 2,
    125,
    1,
    '#46ff8a',
    'center',
    '#05060f'
  );

  // Menu Panel (4 rows: Start, Difficulty Mode Selector, Fighter Select, Online Co-op!)
  const diff = engine.difficultyConfig;
  ctx.fillStyle = 'rgba(8, 10, 24, 0.92)';
  ctx.fillRect(122, 146, 396, 118);
  ctx.strokeStyle = engine.difficulty === 'fever_dream' ? '#ff2e88' : '#2cf2ff';
  ctx.lineWidth = 2;
  ctx.strokeRect(122, 146, 396, 118);

  const items = [
    { label: 'START NIGHT  (1P PAUL CAMPAIGN)', color: null },
    { label: `DIFFICULTY: < ${diff.label} >`, color: diff.color },
    { label: 'SELECT FIGHTER  (PAUL / KIKI / HORST / PEPE)', color: null },
    { label: 'WEB ONLINE CO-OP  (2-4 PLAYERS)', color: null },
  ];
  items.forEach((item, idx) => {
    const y = 158 + idx * 22;
    const sel = engine.titleCursor === idx;
    if (sel) {
      ctx.fillStyle = idx === 1 ? hexWithAlpha(diff.color, 0.24) : 'rgba(255, 46, 136, 0.3)';
      ctx.fillRect(130, y - 4, 380, 17);
      drawPixelText(ctx, '>', 138, y, 1, '#ffae34', 'left', '#05060f');
    }
    drawPixelText(
      ctx,
      item.label,
      152,
      y,
      1,
      item.color ? item.color : sel ? '#ffffff' : '#96a4cc',
      'left',
      '#05060f'
    );
  });

  // Live Difficulty Explanation Strip inside bottom of menu card!
  ctx.fillStyle = 'rgba(4, 6, 16, 0.85)';
  ctx.fillRect(130, 244, 380, 15);
  drawPixelText(ctx, diff.tagline, VIEW_W / 2, 248, 1, diff.color, 'center', null);

  if (Math.floor(t / 24) % 2 === 0) {
    drawPixelText(
      ctx,
      `CREDITS: ${engine.credits}   ·   PRESS ENTER / Z / J TO START`,
      VIEW_W / 2,
      320,
      1,
      '#46ff8a',
      'center',
      '#05060f'
    );
  }
  drawPixelText(
    ctx,
    `HIGH SCORE: ${String(engine.highScore).padStart(7, '0')}   ·   WASD + J/K/L (POWER MOVES: DIR + L)`,
    VIEW_W / 2,
    340,
    1,
    '#b6c4ea',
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
  glow.addColorStop(0, 'rgba(40, 255, 130, 0.16)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.fillStyle = '#161c1a';
  ctx.fillRect(24, 12, 592, 336);
  ctx.fillStyle = '#04120c';
  ctx.fillRect(38, 24, 564, 312);
  ctx.strokeStyle = '#30ff88';
  ctx.lineWidth = 2;
  ctx.strokeRect(38, 24, 564, 312);

  drawPixelText(ctx, 'METROPOLITAN LIFE · 25 MADISON AVE · 9:00 PM', 52, 36, 1, '#46ff8a', 'left', null);
  drawPixelText(ctx, 'EGO TERMINAL v1.985', 588, 36, 1, '#269e5a', 'right', null);
  ctx.fillStyle = '#1b5e38';
  ctx.fillRect(50, 49, 540, 2);

  // Animated talking SNES portrait of Lloyd!
  ctx.strokeStyle = '#46ff8a';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(50, 56, 52, 52);
  drawPixelPortrait(ctx, 'lloyd', 51, 57, 50, engine.tick, !engine.prologuePicked, 'smug');

  drawWrappedPixelText(
    ctx,
    'LLOYD: "HOW WILD ARE YOU GOING TONIGHT, PAUL? PICK YOUR RISK LEVEL — WILDER BRAGS BOOST YOUR SCORE MULTIPLIER ALL NIGHT BUT ENRAGE SOHO MOBS!"',
    112,
    58,
    476,
    1,
    '#b8ffd6',
    11
  );

  if (!engine.prologuePicked) {
    drawPixelText(ctx, 'THE STAKES: HIGHER RISK = HUGE SCORE MULTIPLIER, BUT TOUGHER ENEMIES!', 52, 114, 1, '#ffae34', 'left', null);

    const stakesLines = [
      'STAKES: NORMAL ENEMIES · SAFE START · 1.0X SCORE',
      'STAKES: ENEMIES +8% TOUGHER · 1.5X SCORE ALL NIGHT!',
      'STAKES: ENRAGED SOHO MOBS (+16%) · 2.0X SCORE ALL NIGHT!!',
    ];

    PROLOGUE_BRAGS.forEach((opt, idx) => {
      const y = 132 + idx * 58;
      const sel = engine.prologueChoiceIndex === idx;
      const tierCol = opt.tier === 'unhinged' ? '#ff2e88' : opt.tier === 'spicy' ? '#ffae34' : '#46ff8a';
      ctx.fillStyle = sel ? 'rgba(70, 255, 138, 0.16)' : 'rgba(10, 30, 20, 0.75)';
      ctx.fillRect(50, y, 540, 50);
      ctx.strokeStyle = sel ? tierCol : '#1e4a32';
      ctx.lineWidth = sel ? 2 : 1;
      ctx.strokeRect(50, y, 540, 50);

      drawPixelText(ctx, (sel ? '> ' : '  ') + opt.label, 60, y + 8, 1, sel ? '#ffffff' : '#9ed4b4', 'left', null);
      drawPixelText(ctx, stakesLines[idx], 72, y + 23, 1, tierCol, 'left', null);
      drawPixelText(
        ctx,
        `BONUS: +${opt.points} PTS  ·  EGO +${opt.egoBoost.toFixed(1)}X`,
        72,
        y + 36,
        1,
        '#9ee6be',
        'left',
        null
      );
    });

    drawPixelText(ctx, 'NO RUSH · UP/DOWN TO PICK · ENTER / J / TAP TO LOCK IN!', 320, 314, 1, '#46ff8a', 'center', null);
  } else {
    const opt = PROLOGUE_BRAGS[engine.prologueChoiceIndex];
    const shown = opt.typingText.slice(0, engine.prologueTypedChars);
    const cursor = Math.floor(engine.tick / 10) % 2 === 0 ? '_' : '';
    const doneTyping = engine.prologueTypedChars >= opt.typingText.length;

    drawPixelText(
      ctx,
      doneTyping ? 'BRAG LOGGED! PRESS ENTER / J / TAP TO HEAD DOWNTOWN!' : 'MASH ATTACK / JUMP / ANY KEY TO TYPE FASTER FOR BONUS PTS!!',
      52,
      118,
      1,
      doneTyping ? '#46ff8a' : '#ff2e88',
      'left',
      null
    );

    ctx.fillStyle = '#020c08';
    ctx.fillRect(50, 136, 540, 124);
    ctx.strokeStyle = '#46ff8a';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(50, 136, 540, 124);

    drawWrappedPixelText(ctx, '> ' + shown + cursor, 64, 150, 512, 1, '#46ff8a', 14);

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
      304,
      1,
      '#2cf2ff',
      'center',
      null
    );
  }
}

export function drawCutsceneScreen(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  const cs = engine.getCutsceneDef(engine.cutsceneId);
  if (!cs) return;
  const panel = cs.panels[engine.cutscenePanelIndex];
  if (!panel) return;

  ctx.fillStyle = '#05060e';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Full-width SNES / 1988 Akira Anime Cinema Frame (600×214) with live animated overlays!
  ctx.save();
  ctx.beginPath();
  ctx.rect(20, 14, 600, 214);
  ctx.clip();
  drawCutsceneIllustration(ctx, panel, engine.tick);
  ctx.restore();

  // Crisp Neon Cinema Frame
  ctx.strokeStyle = panel.accentColor;
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 14, 600, 214);

  // Location, Clock & Scene Progress Tag
  ctx.fillStyle = 'rgba(6, 8, 18, 0.9)';
  ctx.fillRect(26, 20, 386, 18);
  drawPixelText(ctx, `${panel.clock}  ·  ${panel.location}`, 34, 25, 1, panel.accentColor, 'left', null);

  if (engine.feverDream) {
    ctx.fillStyle = 'rgba(42, 6, 30, 0.92)';
    ctx.fillRect(420, 20, 122, 18);
    ctx.strokeStyle = '#ff2e88';
    ctx.lineWidth = 1;
    ctx.strokeRect(420, 20, 122, 18);
    drawPixelText(ctx, `FEVER RIFF #${engine.feverDream.seed}`, 481, 25, 1, '#ff77c4', 'center', null);
  }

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

  // Dialogue Box with High-Detail 48×48 (96×96) Blinking & Lip-Synced SNES Portrait!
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

function mapIllustrationToArt(ill: CutscenePanel['illustration']): CutsceneArtKey {
  switch (ill) {
    case 'office_wordproc':
      return 'sunrise_office';
    case 'moondance_diner':
      return 'terminal_bar';
    case 'cab_twenty':
      return 'cab_twenty';
    case 'kiki_loft':
      return 'kiki_loft';
    case 'subway_fare':
    case 'burglars_alley':
      return 'subway_fare';
    case 'marcy_overdose':
      return 'marcy_overdose';
    case 'terminal_bar':
      return 'terminal_bar';
    case 'wanted_posters':
    case 'window_murder':
      return 'window_murder';
    case 'kafka_door':
    case 'club_berlin_mohawk':
      return 'club_berlin';
    case 'gail_mob':
      return 'gail_mob';
    case 'june_basement':
      return 'june_basement';
    case 'sunrise_gates':
    default:
      return 'sunrise_office';
  }
}

function drawCutsceneIllustration(
  ctx: CanvasRenderingContext2D,
  panel: CutscenePanel,
  tick: number
): void {
  const x0 = 20;
  const y0 = 14;
  const w = 600;
  const h = 214;

  // 1. Render our genuine 16-bit SNES / 1988 Akira Anime artwork with cinematic Ken Burns pan!
  const artKey = mapIllustrationToArt(panel.illustration);
  const drew = drawCinematicArtwork(ctx, artKey, x0, y0, w, h, tick, {
    zoom: panel.illustration === 'cab_twenty' ? 1.1 : 1.07,
    panSpeed: panel.illustration === 'cab_twenty' ? 0.032 : 0.014,
    verticalBias: panel.illustration === 'window_murder' ? 0.25 : 0.42,
  });

  if (!drew) {
    ctx.fillStyle = '#0b0e1e';
    ctx.fillRect(x0, y0, w, h);
    drawPixelText(ctx, panel.location, 320, 110, 2, panel.accentColor, 'center', '#05060f');
  }

  // 2. Scene-Specific Live Animated Cinema Effects layered cleanly on top of the SNES anime art!
  switch (panel.illustration) {
    case 'office_wordproc': {
      // Shift to late-night 9:00 PM green phosphor office mood + pulsing CRT glow!
      ctx.fillStyle = 'rgba(4, 28, 18, 0.56)';
      ctx.fillRect(x0, y0, w, h);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(70, 255, 138, ${0.12 + Math.sin(tick * 0.08) * 0.05})`;
      ctx.fillRect(x0, y0, w, h);
      ctx.restore();
      break;
    }

    case 'cab_twenty': {
      // High-speed Akira neon streaks + driving rain over the SNES cab anime scene!
      const speedX = (tick * 16) % 640;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 8; i++) {
        const lx = x0 + (((i * 92 - speedX) % w) + w) % w;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 46, 136, 0.45)' : 'rgba(44, 242, 255, 0.4)';
        ctx.fillRect(lx, y0 + 28 + (i % 4) * 44, 58, 2);
      }
      ctx.restore();
      drawCutsceneRain(ctx, x0, y0, w, h, tick);
      break;
    }

    case 'subway_fare': {
      // Flickering fluorescent pulse + animated Midnight Fare Flip badge!
      if (tick % 85 < 4) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.fillRect(x0, y0, w, h);
      }
      const flipped = Math.floor(tick / 65) % 2 === 1;
      ctx.fillStyle = 'rgba(6, 16, 12, 0.88)';
      ctx.fillRect(424, 46, 184, 52);
      ctx.strokeStyle = flipped ? '#ff2e88' : '#46ff8a';
      ctx.lineWidth = 2;
      ctx.strokeRect(424, 46, 184, 52);
      drawPixelText(ctx, flipped ? '12:00 AM MIDNIGHT!' : '11:59 PM', 516, 54, 1, flipped ? '#ff2e88' : '#46ff8a', 'center', null);
      drawPixelText(ctx, flipped ? 'FARE: $1.50!' : 'FARE: $0.90', 516, 70, 1, '#ffe55c', 'center', null);
      drawPixelText(ctx, 'YOUR POCKET: $0.97', 516, 84, 1, '#ff77a8', 'center', null);
      break;
    }

    case 'marcy_overdose': {
      // Dramatic nocturnal storm lightning flash through the bedroom blinds!
      if (tick % 115 < 4 || (tick % 115 >= 7 && tick % 115 < 9)) {
        ctx.fillStyle = 'rgba(180, 220, 255, 0.38)';
        ctx.fillRect(x0, y0, w, h);
      }
      break;
    }

    case 'window_murder': {
      // Animated gunshot muzzle flash & blood-red alley shock pulse + driving rain!
      const cycle = tick % 90;
      if (cycle >= 44 && cycle <= 50) {
        ctx.fillStyle = 'rgba(255, 42, 56, 0.34)';
        ctx.fillRect(x0, y0, w, h);
        drawPixelText(ctx, 'BLAM!!', 320, 58, 3, '#ffffff', 'center', '#5e050b');
      }
      drawCutsceneRain(ctx, x0, y0, w, h, tick);
      break;
    }

    case 'wanted_posters': {
      // Animated xeroxed WANTED flyers stamping over the rainy SoHo alley art!
      ctx.fillStyle = 'rgba(8, 6, 18, 0.45)';
      ctx.fillRect(x0, y0, w, h);
      for (let i = 0; i < 3; i++) {
        const px = 86 + i * 168;
        const py = 46 + (i % 2) * 14;
        ctx.fillStyle = '#090a14';
        ctx.fillRect(px - 2, py - 2, 112, 148);
        ctx.fillStyle = '#f5ecd2';
        ctx.fillRect(px, py, 108, 144);
        ctx.fillStyle = '#d62848';
        ctx.fillRect(px + 8, py + 8, 92, 16);
        drawPixelText(ctx, 'WANTED!!', px + 54, py + 12, 1, '#ffffff', 'center', null);
        drawPixelPortrait(ctx, 'paul', px + 22, py + 32, 64, tick + i * 21, false, 'shock');
        ctx.strokeStyle = '#181420';
        ctx.strokeRect(px + 22, py + 32, 64, 64);
        drawPixelText(ctx, 'SOHO BURGLAR', px + 54, py + 106, 1, '#181420', 'center', null);
        drawPixelText(ctx, 'ARMED & NUTS!', px + 54, py + 122, 1, '#d62848', 'center', null);
      }
      break;
    }

    case 'club_berlin_mohawk':
    case 'kafka_door': {
      // Sweeping additive Club Berlin strobe & spotlight cone!
      const spotX = 320 + Math.sin(tick * 0.06) * 140;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const cone = ctx.createLinearGradient(320, y0, spotX, y0 + h);
      cone.addColorStop(0, 'rgba(255, 240, 255, 0.35)');
      cone.addColorStop(1, 'rgba(255, 31, 155, 0.04)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(310, y0);
      ctx.lineTo(330, y0);
      ctx.lineTo(spotX + 95, y0 + h);
      ctx.lineTo(spotX - 95, y0 + h);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'gail_mob':
    case 'moondance_diner':
    case 'kiki_loft': {
      drawCutsceneRain(ctx, x0, y0, w, h, tick);
      break;
    }

    case 'june_basement': {
      // Warm swaying overhead cellar bulb shimmer + floating music notes ("Is That All There Is?")
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const sway = Math.sin(tick * 0.04) * 12;
      const bulb = ctx.createRadialGradient(320 + sway, 46, 4, 320 + sway, 120, 175);
      bulb.addColorStop(0, 'rgba(255, 210, 120, 0.28)');
      bulb.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bulb;
      ctx.fillRect(x0, y0, w, h);
      ctx.restore();
      const ny = 152 - (tick % 44);
      drawPixelText(ctx, '♪', 530 + Math.sin(tick * 0.1) * 6, ny, 2, '#ffae34', 'center', '#09050c');
      drawPixelText(ctx, '♫', 558 - Math.sin(tick * 0.1) * 6, ny + 18, 2, '#ff2e88', 'center', '#09050c');
      break;
    }

    case 'sunrise_gates': {
      // Golden morning lens flare pulse!
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const sun = ctx.createRadialGradient(320, 68, 8, 320, 100, 220);
      sun.addColorStop(0, `rgba(255, 232, 165, ${0.24 + Math.sin(tick * 0.05) * 0.06})`);
      sun.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sun;
      ctx.fillRect(x0, y0, w, h);
      ctx.restore();
      break;
    }
  }
}

function drawCutsceneRain(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  w: number,
  h: number,
  tick: number
): void {
  ctx.fillStyle = 'rgba(175, 225, 255, 0.28)';
  for (let i = 0; i < 28; i++) {
    const rx = x0 + (((i * 47 - tick * 3) % w) + w) % w;
    const ry = y0 + ((i * 29 + tick * 8) % h);
    ctx.fillRect(rx, ry, 2, 10);
  }
}

export function drawEgoChoiceScreen(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  const enc = engine.getEgoEncounterDef(engine.egoEncounterId);
  if (!enc) return;

  // Map each encounter to its full-bleed 16-bit SNES/Akira anime illustration!
  const artKey: CutsceneArtKey =
    enc.portrait === 'marcy'
      ? 'cab_twenty'
      : enc.portrait === 'kiki'
      ? 'kiki_loft'
      : enc.portrait === 'julie'
      ? 'terminal_bar'
      : enc.portrait === 'punk_girl'
      ? 'club_berlin'
      : enc.portrait === 'gail'
      ? 'gail_mob'
      : enc.portrait === 'june'
      ? 'june_basement'
      : 'cab_twenty';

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

  // 1. FULL-BLEED UNTIL DAWN CINEMA FRAME (Anime/SNES Illustration + Letterbox Bars!)
  ctx.fillStyle = '#05040b';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  const drewArt = drawCinematicArtwork(ctx, artKey, 0, 26, VIEW_W, 250, engine.tick);
  if (!drewArt) {
    const bg = ctx.createLinearGradient(0, 26, 0, 276);
    bg.addColorStop(0, '#140c24');
    bg.addColorStop(1, '#290d24');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 26, VIEW_W, 250);
  }

  // Dramatic noir vignette over the cinema frame so floating Until Dawn prompts pop cleanly!
  const vig = ctx.createRadialGradient(VIEW_W / 2, 152, 70, VIEW_W / 2, 152, 340);
  vig.addColorStop(0, 'rgba(6, 4, 14, 0.14)');
  vig.addColorStop(1, 'rgba(4, 3, 10, 0.72)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 26, VIEW_W, 250);

  // Top Cinema Letterbox Bar
  ctx.fillStyle = '#06050e';
  ctx.fillRect(0, 0, VIEW_W, 26);
  ctx.fillStyle = '#ff2e88';
  ctx.fillRect(0, 25, VIEW_W, 1);
  drawPixelText(ctx, `INTERACTIVE SCENE · ${enc.location}`, 14, 9, 1, '#ffae34', 'left', null);
  drawPixelText(
    ctx,
    `WALLET $${(engine.walletCents / 100).toFixed(2)}  ·  ${engine.egoMultiplier.toFixed(1)}X ${getEgoLabel(engine.egoMultiplier).split(' ')[0]}`,
    VIEW_W - 14,
    9,
    1,
    '#2cf2ff',
    'right',
    null
  );

  const isCoop = engine.fighters.filter((f) => f.team === 'player').length > 1;

  if (engine.egoResolvedOption === null) {
    // 2. FLOATING UNTIL DAWN DECISION CARDS (2x2 Cinema Corners — Character Face Stays Visible in Center!)
    const cardBoxes = [
      { x: 18, y: 38, w: 286, h: 62, tag: '[1] STAY COOL', badge: 'SAFE · +15 HP', col: '#46ff8a' },
      { x: 336, y: 38, w: 286, h: 62, tag: '[2] FLIRT', badge: '+$0.35 · +PANIC', col: '#ffae34' },
      { x: 18, y: 198, w: 286, h: 66, tag: '[3] PROVOKE', badge: '+$0.75 · WILD MOB', col: '#ff2e88' },
      {
        x: 336,
        y: 198,
        w: 286,
        h: 66,
        tag: '[PANIC] KISS HER!!',
        badge: 'BEDROOM LEVEL!',
        col: Math.floor(engine.tick / 12) % 2 === 0 ? '#ff2a55' : '#d938ff',
      },
    ];

    // Subtle Until Dawn Butterfly / Diamond Fate Pulse at center-top
    const beat = Math.sin(engine.tick * 0.14) * 2;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 46, 136, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(320, 140 - beat);
    ctx.lineTo(332 + beat, 152);
    ctx.lineTo(320, 164 + beat);
    ctx.lineTo(308 - beat, 152);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    enc.options.forEach((opt, idx) => {
      const box = cardBoxes[idx];
      if (!box) return;
      const sel = engine.egoCursor === idx;
      const isSeduce = opt.tier === 'seduce';

      ctx.fillStyle = sel
        ? hexWithAlpha(box.col, 0.34)
        : isSeduce
        ? 'rgba(38, 6, 22, 0.86)'
        : 'rgba(8, 9, 20, 0.84)';
      ctx.fillRect(box.x, box.y, box.w, box.h);
      ctx.strokeStyle = sel ? '#ffffff' : box.col;
      ctx.lineWidth = sel ? 2.5 : 1.5;
      ctx.strokeRect(box.x, box.y, box.w, box.h);

      // Crisp action header + short consequence tag
      drawPixelText(ctx, (sel ? '> ' : '') + box.tag, box.x + 8, box.y + 6, 1, sel ? '#ffffff' : box.col, 'left', '#05040b');
      drawPixelText(ctx, box.badge, box.x + box.w - 8, box.y + 6, 1, box.col, 'right', '#05040b');

      // Strip redundant prefix ("POLITE:", "TALK DIRTY:", etc.) so the line reads like pure dialogue!
      const cleanLabel = opt.label.replace(/^(POLITE|TALK DIRTY|UNHINGED DARE|UNHINGED|SAFE|SPICY):\s*/i, '');
      drawWrappedPixelText(
        ctx,
        cleanLabel,
        box.x + 8,
        box.y + 20,
        box.w - 16,
        1,
        sel ? '#ffffff' : '#d2dcf5',
        10
      );
    });

    // Bottom Cinema Subtitle Bar (Her spoken prompt + crisp interactive control hint)
    ctx.fillStyle = '#070612';
    ctx.fillRect(0, 276, VIEW_W, 84);
    ctx.fillStyle = '#ff2e88';
    ctx.fillRect(0, 276, VIEW_W, 2);

    drawPixelPortrait(ctx, portraitId, 14, 286, 54, engine.tick, true, 'normal');
    ctx.strokeStyle = '#ff2e88';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(14, 286, 54, 54);

    drawPixelText(ctx, enc.character, 80, 284, 1, '#ffae34', 'left', null);
    drawWrappedPixelText(ctx, enc.prompt, 80, 297, 546, 1, '#f4f7ff', 10);

    if (isCoop) {
      const secs = Math.ceil(engine.egoTimer / 60);
      drawPixelText(
        ctx,
        `CO-OP VOTE (${secs}S) · ARROWS + ATK / TAP A CARD · [PANIC] = KISS -> BEDROOM`,
        320,
        345,
        1,
        '#2cf2ff',
        'center',
        null
      );
    } else {
      drawPixelText(
        ctx,
        'ARROWS + [ATK] OR TAP A CARD TO DECIDE · PRESS [PANIC/L] TO KISS -> BEDROOM!',
        320,
        345,
        1,
        '#46ff8a',
        'center',
        null
      );
    }
  } else {
    // 3. DRAMATIC CONSEQUENCE BEAT OVER FULL-BLEED CINEMA ART!
    const chosen = enc.options[engine.egoResolvedOption];
    const isSeduce = chosen.tier === 'seduce';
    const tierCol = isSeduce
      ? '#ff2a55'
      : chosen.tier === 'unhinged'
      ? '#ff2e88'
      : chosen.tier === 'spicy'
      ? '#ffae34'
      : '#46ff8a';

    if (isSeduce) {
      // Pulsing crimson horror border when you chose to go to her bedroom!
      const pulse = 0.22 + Math.sin(engine.tick * 0.22) * 0.1;
      ctx.fillStyle = `rgba(180, 10, 46, ${pulse.toFixed(3)})`;
      ctx.fillRect(0, 26, VIEW_W, 250);
      drawPixelText(
        ctx,
        'GOING UP TO HER BEDROOM...',
        VIEW_W / 2,
        136,
        2,
        '#ff2a55',
        'center',
        '#05040b'
      );
    }

    // Bottom Cinema Subtitle Box showing Paul's action & her reaction
    ctx.fillStyle = isSeduce ? '#1b0510' : '#080716';
    ctx.fillRect(0, 246, VIEW_W, 114);
    ctx.fillStyle = tierCol;
    ctx.fillRect(0, 246, VIEW_W, 2);

    drawPixelPortrait(ctx, portraitId, 14, 258, 64, engine.tick, true, isSeduce ? 'shock' : 'smug');
    ctx.strokeStyle = tierCol;
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 258, 64, 64);

    drawWrappedPixelText(ctx, chosen.quote, 90, 256, 536, 1, '#2cf2ff', 10);
    drawPixelText(ctx, `${chosen.responseSpeaker}:`, 90, 286, 1, tierCol, 'left', null);
    drawWrappedPixelText(ctx, chosen.responseText, 90, 298, 536, 1, '#ffffff', 10);

    if (Math.floor(engine.tick / 14) % 2 === 0) {
      drawPixelText(
        ctx,
        isSeduce ? 'PRESS [ATK] / ENTER / TAP TO ENTER HER BEDROOM!! >' : 'PRESS [ATK] / ENTER / TAP TO HEAD OUT >',
        320,
        344,
        1,
        isSeduce ? '#ff3355' : '#ffe58f',
        'center',
        '#05040b'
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
  if (isWin) {
    const drew = drawCinematicArtwork(ctx, 'sunrise_office', 0, 0, VIEW_W, VIEW_H, engine.tick, { zoom: 1.04 });
    if (drew) {
      ctx.fillStyle = 'rgba(10, 8, 18, 0.62)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    } else {
      const bg = ctx.createLinearGradient(0, 0, 0, VIEW_H);
      bg.addColorStop(0, '#2a3560');
      bg.addColorStop(0.5, '#c46c44');
      bg.addColorStop(1, '#181422');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  } else {
    const bg = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    bg.addColorStop(0, '#14050c');
    bg.addColorStop(1, '#05060e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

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

    ctx.fillStyle = 'rgba(8, 12, 22, 0.9)';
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
      `MODE: ${engine.difficultyConfig.shortLabel}${engine.feverDream ? ` #${engine.feverDream.seed}` : ''}  ·  WALLET: $${(engine.walletCents / 100).toFixed(2)}`,
      VIEW_W / 2,
      128,
      1,
      engine.difficultyConfig.color,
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
