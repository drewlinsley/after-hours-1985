import { VIEW_H, VIEW_W } from '../game/constants';
import { EGO_ENCOUNTERS, getEgoLabel, PROLOGUE_BRAGS } from '../game/egoChoices';
import type { GameEngine } from '../game/engine';
import { SHOPS } from '../game/shop';
import { CUTSCENES, PLAYABLE_HEROES } from '../game/story';
import type { CutscenePanel, PlayableId } from '../game/types';
import { drawFighter } from './characterArt';
import { hexWithAlpha } from './lighting';
import { drawPixelText, drawWrappedPixelText } from './pixelFont';

export function drawTitleScreen(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  const t = engine.tick;

  // Dramatic Akira x 1985 Midnight Manhattan sky
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#040510');
  g.addColorStop(0.55, '#120d28');
  g.addColorStop(0.75, '#2b1033');
  g.addColorStop(1, '#080912');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Glowing 1985 NYC Twin Towers + Empire State skyline silhouette
  ctx.fillStyle = '#0a0d1c';
  const bldgs = [
    [10, 120, 48], [66, 95, 42], [116, 140, 52], [250, 110, 46],
    [390, 105, 42], [442, 130, 56], [510, 90, 40], [560, 125, 68],
  ];
  for (const [bx, bh, bw] of bldgs) {
    ctx.fillRect(bx, 240 - bh, bw, bh);
    ctx.fillStyle = 'rgba(255, 198, 92, 0.25)';
    for (let y = 246 - bh; y < 230; y += 11) {
      for (let x = bx + 6; x < bx + bw - 8; x += 10) {
        if ((x + y) % 3 !== 0) ctx.fillRect(x, y, 4, 5);
      }
    }
    ctx.fillStyle = '#0a0d1c';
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

  // Wet rain-slicked Crosby St. asphalt reflection band
  ctx.fillStyle = '#0d101f';
  ctx.fillRect(0, 240, VIEW_W, 120);

  // Speeding Checker Cab & Akira Red Taillight Ribbons streaking continuously across the wet street!
  const cabX = ((t * 7) % 940) - 180;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  // Crimson Akira light trail!
  const trailGrad = ctx.createLinearGradient(cabX - 240, 272, cabX, 272);
  trailGrad.addColorStop(0, 'rgba(255, 20, 70, 0)');
  trailGrad.addColorStop(0.6, 'rgba(255, 28, 80, 0.55)');
  trailGrad.addColorStop(1, 'rgba(255, 110, 120, 0.95)');
  ctx.fillStyle = trailGrad;
  ctx.fillRect(cabX - 240, 268, 240, 6);
  ctx.fillRect(cabX - 180, 278, 180, 4);

  // Headlight volumetric beam
  const headGrad = ctx.createLinearGradient(cabX + 42, 272, cabX + 210, 272);
  headGrad.addColorStop(0, 'rgba(255, 248, 200, 0.55)');
  headGrad.addColorStop(1, 'rgba(255, 224, 140, 0)');
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.moveTo(cabX + 42, 268);
  ctx.lineTo(cabX + 210, 244);
  ctx.lineTo(cabX + 210, 296);
  ctx.lineTo(cabX + 42, 278);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Cab silhouette
  ctx.fillStyle = '#f5be18';
  ctx.fillRect(cabX, 262, 44, 16);
  ctx.fillRect(cabX + 8, 254, 24, 9);
  ctx.fillStyle = '#11121a';
  ctx.fillRect(cabX + 5, 276, 8, 8);
  ctx.fillRect(cabX + 31, 276, 8, 8);

  // Tumbling $20 bill flying behind the cab!
  const billX = cabX - 92 + Math.sin(t * 0.14) * 14;
  const billY = 236 + Math.cos(t * 0.12) * 16;
  ctx.save();
  ctx.translate(billX, billY);
  ctx.rotate(Math.sin(t * 0.2) * 0.7);
  ctx.fillStyle = '#46ff8a';
  ctx.fillRect(-9, -5, 18, 10);
  drawPixelText(ctx, '$20', 0, -3, 1, '#0c3b1e', 'center', null);
  ctx.restore();

  // Driving rain streaks
  ctx.strokeStyle = 'rgba(155, 218, 255, 0.24)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 48; i++) {
    const rx = ((i * 73 - t * 3.2) % VIEW_W + VIEW_W) % VIEW_W;
    const ry = (i * 41 + t * 11) % VIEW_H;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 4, ry + 16);
    ctx.stroke();
  }

  // GIANT NEON-NOIR "AFTER HOURS" ARCADE LOGO + Anamorphic Glow!
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(VIEW_W / 2, 84, 10, VIEW_W / 2, 84, 210);
  glow.addColorStop(0, 'rgba(255, 46, 136, 0.44)');
  glow.addColorStop(0.55, 'rgba(44, 242, 255, 0.18)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(60, 12, 520, 140);
  // Horizontal anamorphic neon bar
  ctx.fillStyle = 'rgba(44, 242, 255, 0.35)';
  ctx.fillRect(68, 118, 504, 2);
  ctx.restore();

  drawPixelText(ctx, 'MARTIN SCORSESE\'S 1985 CULT NIGHTMARE', VIEW_W / 2, 34, 1, '#ffae34', 'center', '#1c0916');
  drawPixelText(ctx, 'AFTER HOURS', VIEW_W / 2, 54, 6, '#ff2e88', 'center', '#3b0622');
  drawPixelText(ctx, 'AFTER HOURS', VIEW_W / 2 - 2, 52, 6, '#fff6fa', 'center', null);
  drawPixelText(ctx, 'SOHO BRAWL · $0.97 IN POCKET · SUBWAY FARE $1.50', VIEW_W / 2, 126, 1, '#2cf2ff', 'center', '#05060f');

  // Menu Panel
  ctx.fillStyle = 'rgba(8, 10, 24, 0.84)';
  ctx.fillRect(160, 152, 320, 96);
  ctx.strokeStyle = '#2cf2ff';
  ctx.lineWidth = 2;
  ctx.strokeRect(160, 152, 320, 96);

  const items = [
    'START NIGHT  (1P PAUL CAMPAIGN)',
    'SELECT FIGHTER  (PAUL / KIKI / HORST / PEPE)',
    'WEB ONLINE CO-OP  (2-4 PLAYERS)',
  ];
  items.forEach((label, idx) => {
    const y = 168 + idx * 24;
    const sel = engine.titleCursor === idx;
    if (sel) {
      ctx.fillStyle = 'rgba(255, 46, 136, 0.25)';
      ctx.fillRect(168, y - 5, 304, 18);
      drawPixelText(ctx, '>', 176, y, 1, '#ffae34', 'left', '#05060f');
    }
    drawPixelText(ctx, label, 190, y, 1, sel ? '#ffffff' : '#8f9bc2', 'left', '#05060f');
  });

  // Blinking arcade attract prompt
  if (Math.floor(t / 24) % 2 === 0) {
    drawPixelText(
      ctx,
      `CREDITS: ${engine.credits}   ·   PRESS ENTER / Z / J TO START`,
      VIEW_W / 2,
      308,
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
    334,
    1,
    '#9aa6cc',
    'center',
    '#05060f'
  );
}

export function drawCharSelectScreen(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  ctx.fillStyle = '#070815';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  drawPixelText(ctx, 'CHOOSE YOUR SOHO SURVIVOR', VIEW_W / 2, 22, 2, '#2cf2ff', 'center', '#090a18');
  drawPixelText(ctx, 'LEFT / RIGHT TO SELECT · ENTER / J TO START NIGHT', VIEW_W / 2, 46, 1, '#ffae34', 'center', '#05060f');

  const order: PlayableId[] = ['paul', 'kiki', 'horst', 'pepe'];
  order.forEach((id, idx) => {
    const hero = PLAYABLE_HEROES[id];
    const selected = engine.charSelectCursor === id;
    const cx = 34 + idx * 148;
    const cy = 68;
    const cw = 134;
    const ch = 228;

    ctx.fillStyle = selected ? 'rgba(255, 46, 136, 0.16)' : 'rgba(16, 20, 38, 0.85)';
    ctx.fillRect(cx, cy, cw, ch);
    ctx.strokeStyle = selected ? hero.accent : '#2c3358';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.strokeRect(cx, cy, cw, ch);

    // Live animated sculpted fighter preview!
    const previewFighter = engine.createPlayerFighter(idx, id, 0, 0);
    previewFighter.animTime = engine.tick / 60;
    previewFighter.state = selected ? 'walk' : 'idle';
    drawFighter(ctx, previewFighter, cx + cw / 2, cy + 116, hero.accent);

    drawPixelText(ctx, hero.name, cx + cw / 2, cy + 132, 1, selected ? '#ffffff' : '#b4bfdf', 'center', '#05060f');
    drawPixelText(ctx, hero.specialName, cx + cw / 2, cy + 146, 1, hero.accent, 'center', '#05060f');

    // Stat bars
    drawMiniStat(ctx, 'HP ', hero.maxHp / 160, cx + 10, cy + 168, '#46ff8a');
    drawMiniStat(ctx, 'ATK', hero.atk / 18, cx + 10, cy + 182, '#ffae34');
    drawMiniStat(ctx, 'SPD', hero.speed / 4.0, cx + 10, cy + 196, '#2cf2ff');
    drawMiniStat(ctx, 'GRT', hero.grit / 7, cx + 10, cy + 210, '#ff2e88');
  });

  const cur = PLAYABLE_HEROES[engine.charSelectCursor];
  drawPixelText(ctx, cur.tagline, VIEW_W / 2, 318, 1, '#ffffff', 'center', '#05060f');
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
  // 1985 Metropolitan Life North Building Office — Glowing Green Phosphor CRT Word Processor!
  ctx.fillStyle = '#060c0a';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Subtle green CRT phosphor ambient glow
  const glow = ctx.createRadialGradient(320, 160, 20, 320, 160, 310);
  glow.addColorStop(0, 'rgba(40, 255, 130, 0.14)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Monitor bezel frame
  ctx.fillStyle = '#161c1a';
  ctx.fillRect(36, 18, 568, 324);
  ctx.fillStyle = '#04120c';
  ctx.fillRect(52, 34, 536, 292);
  ctx.strokeStyle = '#30ff88';
  ctx.lineWidth = 2;
  ctx.strokeRect(52, 34, 536, 292);

  drawPixelText(ctx, 'METROPOLITAN LIFE · 25 MADISON AVE · 9:00 PM', 70, 48, 1, '#46ff8a', 'left', null);
  drawPixelText(ctx, 'WORD-PROCESSOR EGO TERMINAL v1.985', 570, 48, 1, '#269e5a', 'right', null);
  ctx.fillStyle = '#1b5e38';
  ctx.fillRect(66, 62, 508, 2);

  drawWrappedPixelText(
    ctx,
    'LLOYD LEANS OVER YOUR CUBICLE: "BIG PLANS TONIGHT, PAUL? SHOW ME HOW GREAT YOU REALLY ARE ON THAT KEYBOARD!"',
    70,
    72,
    498,
    1,
    '#b8ffd6',
    11
  );

  if (!engine.prologuePicked) {
    drawPixelText(ctx, 'PICK YOUR 9:00 PM EGO FLEX (HIGHER RISK = HUGE SCORE MULTIPLIER!):', 70, 108, 1, '#ffae34', 'left', null);

    PROLOGUE_BRAGS.forEach((opt, idx) => {
      const y = 132 + idx * 54;
      const sel = engine.prologueChoiceIndex === idx;
      const tierCol = opt.tier === 'unhinged' ? '#ff2e88' : opt.tier === 'spicy' ? '#ffae34' : '#46ff8a';
      ctx.fillStyle = sel ? 'rgba(70, 255, 138, 0.16)' : 'rgba(10, 30, 20, 0.75)';
      ctx.fillRect(68, y, 504, 44);
      ctx.strokeStyle = sel ? tierCol : '#1e4a32';
      ctx.lineWidth = sel ? 2 : 1;
      ctx.strokeRect(68, y, 504, 44);

      drawPixelText(ctx, (sel ? '> ' : '  ') + opt.label, 78, y + 10, 1, sel ? '#ffffff' : '#9ed4b4', 'left', null);
      drawPixelText(
        ctx,
        `+${opt.points} PTS   ·   EGO +${opt.egoBoost.toFixed(1)}X   ·   SOHO CHAOS +${opt.crazyBoost}`,
        90,
        y + 26,
        1,
        tierCol,
        'left',
        null
      );
    });

    drawPixelText(ctx, 'UP/DOWN TO CHOOSE · PRESS ENTER / J TO LOCK IN & TYPE!', 320, 304, 1, '#46ff8a', 'center', null);
  } else {
    const opt = PROLOGUE_BRAGS[engine.prologueChoiceIndex];
    const shown = opt.typingText.slice(0, engine.prologueTypedChars);
    const cursor = Math.floor(engine.tick / 10) % 2 === 0 ? '_' : '';

    drawPixelText(ctx, 'MASH ATTACK / JUMP / ANY BUTTON TO TYPE FASTER FOR BONUS POINTS!!', 70, 114, 1, '#ff2e88', 'left', null);

    ctx.fillStyle = '#020c08';
    ctx.fillRect(68, 136, 504, 118);
    ctx.strokeStyle = '#46ff8a';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(68, 136, 504, 118);

    drawWrappedPixelText(ctx, '> ' + shown + cursor, 80, 150, 480, 1, '#46ff8a', 14);

    drawPixelText(
      ctx,
      `SCORE: ${engine.score}   ·   EGO MULTIPLIER: ${engine.egoMultiplier.toFixed(1)}X (${getEgoLabel(engine.egoMultiplier)})`,
      320,
      274,
      1,
      '#ffae34',
      'center',
      null
    );
    drawPixelText(ctx, 'HEADING DOWNTOWN TO MOONDANCE DINER...', 320, 298, 1, '#2cf2ff', 'center', null);
  }
}

export function drawCutsceneScreen(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  const cs = engine.cutsceneId ? CUTSCENES[engine.cutsceneId] : null;
  if (!cs) return;
  const panel = cs.panels[engine.cutscenePanelIndex];
  if (!panel) return;

  ctx.fillStyle = '#05060e';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Full-width dramatic cinematic frame (600x214) with animated noir illustration!
  ctx.save();
  ctx.beginPath();
  ctx.rect(20, 16, 600, 214);
  ctx.clip();
  drawCutsceneIllustration(ctx, panel, engine.tick);
  ctx.restore();

  // Crisp Akira-style neon border around frame
  ctx.strokeStyle = panel.accentColor;
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 16, 600, 214);

  // Location & Clock Tag
  ctx.fillStyle = 'rgba(6, 8, 18, 0.88)';
  ctx.fillRect(26, 22, 310, 18);
  drawPixelText(ctx, `${panel.clock}  ·  ${panel.location}`, 34, 27, 1, panel.accentColor, 'left', null);

  // Dialogue Box
  ctx.fillStyle = '#0a0d1c';
  ctx.fillRect(20, 238, 600, 108);
  ctx.strokeStyle = '#333b66';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 238, 600, 108);

  drawPixelText(ctx, panel.speaker, 36, 250, 1, panel.accentColor, 'left', '#04050a');
  const shown = panel.text.slice(0, engine.cutsceneCharReveal);
  drawWrappedPixelText(ctx, shown, 36, 268, 566, 1, '#f2f6ff', 12);

  const done = engine.cutsceneCharReveal >= panel.text.length;
  if (done && Math.floor(engine.tick / 18) % 2 === 0) {
    drawPixelText(ctx, 'PRESS ENTER / J TO CONTINUE >', 606, 330, 1, '#46ff8a', 'right', null);
  }
}

function drawCutsceneIllustration(
  ctx: CanvasRenderingContext2D,
  panel: CutscenePanel,
  tick: number
): void {
  const x0 = 20;
  const y0 = 16;
  const w = 600;
  const h = 214;
  const pan = Math.sin(tick * 0.015) * 8;

  // Dramatic noir backdrop gradient
  const bg = ctx.createLinearGradient(x0, y0, x0, y0 + h);
  bg.addColorStop(0, '#070816');
  bg.addColorStop(0.65, hexWithAlpha(panel.accentColor, 0.24));
  bg.addColorStop(1, '#0c0d1b');
  ctx.fillStyle = bg;
  ctx.fillRect(x0, y0, w, h);

  switch (panel.illustration) {
    case 'office_wordproc': {
      // Rows of humming green CRT office desks
      for (let i = 0; i < 6; i++) {
        const dx = 55 + i * 94 + pan;
        ctx.fillStyle = '#182220';
        ctx.fillRect(dx, 130, 68, 80);
        ctx.fillStyle = '#082918';
        ctx.fillRect(dx + 10, 96, 48, 34);
        ctx.fillStyle = '#46ff8a';
        ctx.fillRect(dx + 16, 104, 32, 3);
        ctx.fillRect(dx + 16, 112, 22, 3);
      }
      // Paul silhouette staring at screen
      ctx.fillStyle = '#0c101a';
      ctx.beginPath();
      ctx.arc(320, 118, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(286, 140, 68, 90);
      break;
    }

    case 'moondance_diner': {
      // Chrome diner counter & red booth + Marcy holding Tropic of Cancer!
      ctx.fillStyle = '#382230';
      ctx.fillRect(x0, 150, w, 80);
      ctx.fillStyle = '#d62848';
      ctx.fillRect(70, 110, 120, 90);
      ctx.fillRect(430, 110, 120, 90);
      // Glowing MOONDANCE neon outside window
      ctx.strokeStyle = '#ffae34';
      ctx.lineWidth = 3;
      ctx.strokeRect(200 + pan, 36, 220, 44);
      drawPixelText(ctx, 'MOONDANCE DINER', 310 + pan, 52, 2, '#ffae34', 'center', '#2e0d12');
      // Tropic of Cancer book + coffee cups on table
      ctx.fillStyle = '#e83b56';
      ctx.fillRect(290, 160, 42, 24);
      ctx.fillStyle = '#ffe58f';
      ctx.fillRect(298, 166, 26, 6);
      break;
    }

    case 'cab_twenty': {
      // Iconic flying $20 bill whipping past the Checker Cab window in neon rain!!
      const speedX = (tick * 12) % 640;
      for (let i = 0; i < 14; i++) {
        const lx = ((i * 64 - speedX) % 640 + 640) % 640;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,46,136,0.5)' : 'rgba(44,242,255,0.45)';
        ctx.fillRect(lx, 54 + (i % 4) * 32, 46, 4);
      }
      // Checker Cab door frame
      ctx.fillStyle = '#f5be18';
      ctx.fillRect(20, 142, 340, 88);
      for (let c = 24; c < 350; c += 16) {
        ctx.fillStyle = '#11121a';
        ctx.fillRect(c, 160, 8, 8);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(c + 8, 160, 8, 8);
      }
      // Flying $20 bill!
      const bx = 420 + Math.sin(tick * 0.15) * 44;
      const by = 92 + Math.cos(tick * 0.18) * 28;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(Math.sin(tick * 0.25) * 0.5);
      ctx.fillStyle = '#46ff8a';
      ctx.fillRect(-34, -18, 68, 36);
      ctx.strokeStyle = '#0f4a24';
      ctx.lineWidth = 2;
      ctx.strokeRect(-30, -14, 60, 28);
      drawPixelText(ctx, '$20', 0, -7, 2, '#0a3318', 'center', null);
      ctx.restore();
      drawPixelText(ctx, 'NOOO!! MY LAST TWENTY!!', 210, 62, 2, '#ff2e88', 'center', '#05060f');
      break;
    }

    case 'marcy_overdose': {
      // Unfiltered dark noir bedroom scene — Seconal bottle glowing starkly on nightstand beside bed silhouette
      ctx.fillStyle = '#080510';
      ctx.fillRect(x0, y0, w, h);
      // Cold blue moonlight slanting through Venetian blinds!
      ctx.fillStyle = 'rgba(70, 130, 210, 0.22)';
      for (let s = 0; s < 8; s++) {
        ctx.fillRect(80, 34 + s * 22, 480, 10);
      }
      // Bed silhouette
      ctx.fillStyle = '#191426';
      ctx.fillRect(100, 138, 320, 74);
      ctx.fillStyle = '#29223c';
      ctx.beginPath();
      ctx.ellipse(250, 140, 110, 22, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      // Stark crimson-lit Seconal pill bottle tipped on nightstand!
      ctx.fillStyle = '#261824';
      ctx.fillRect(452, 134, 96, 84);
      ctx.fillStyle = '#ff7b29';
      ctx.fillRect(480, 116, 30, 16);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(476, 118, 6, 12);
      // Spilled red capsules
      ctx.fillStyle = '#ff2a4b';
      for (const [px, py] of [[466, 128], [518, 129], [528, 125]]) {
        ctx.fillRect(px, py, 7, 4);
      }
      drawPixelText(ctx, 'SECONAL', 495, 102, 1, '#ff2e88', 'center', '#05060f');
      break;
    }

    case 'window_murder': {
      // Dramatic Apartment Window Murder Silhouette + Pulsing Blood-Red Muzzle Flash!!
      ctx.fillStyle = '#090712';
      ctx.fillRect(x0, y0, w, h);
      // Brick wall + fire escape
      ctx.fillStyle = '#1c121e';
      ctx.fillRect(160, 24, 320, 200);
      const flash = Math.floor(tick / 28) % 3 === 0;
      ctx.fillStyle = flash ? '#ff2438' : '#ffbf47';
      ctx.fillRect(240, 48, 160, 130);
      // Shooter & falling victim in crisp stark silhouette!
      ctx.fillStyle = '#07040a';
      ctx.fillRect(262, 84, 30, 94);
      ctx.beginPath();
      ctx.arc(277, 74, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(290, 96, 36, 10); // Extended arm + revolver!
      // Falling victim
      ctx.save();
      ctx.translate(362, 145);
      ctx.rotate(flash ? 0.55 : 0.12);
      ctx.fillRect(-14, -54, 28, 76);
      ctx.beginPath();
      ctx.arc(0, -64, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (flash) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(328, 100, 16, 0, Math.PI * 2);
        ctx.fill();
        drawPixelText(ctx, 'BLAM!!', 330, 56, 2, '#ffffff', 'center', '#5e050b');
      }
      break;
    }

    case 'subway_fare': {
      // Spring St. Subway Tile Wall + Giant $1.50 Sign vs $0.97 coins!
      ctx.fillStyle = '#143326';
      ctx.fillRect(x0, y0, w, h);
      ctx.fillStyle = '#0c1f17';
      ctx.fillRect(120, 38, 396, 152);
      ctx.strokeStyle = '#46ff8a';
      ctx.lineWidth = 3;
      ctx.strokeRect(120, 38, 396, 152);
      drawPixelText(ctx, 'SPRING ST. STATION (6)', 318, 54, 2, '#46ff8a', 'center', '#04120a');
      drawPixelText(ctx, 'NEW MIDNIGHT FARE: $1.50', 318, 92, 2, '#ffe55c', 'center', '#04120a');
      drawPixelText(ctx, 'YOUR POCKET: $0.97', 318, 138, 2, '#ff2e88', 'center', '#04120a');
      break;
    }

    case 'wanted_posters': {
      // Rainy brick wall plastered with Julie's Coaster Wanted Posters!
      for (let i = 0; i < 4; i++) {
        const px = 62 + i * 136 + pan * 0.5;
        ctx.fillStyle = '#f5ecd2';
        ctx.fillRect(px, 44 + (i % 2) * 14, 104, 140);
        ctx.fillStyle = '#d62848';
        ctx.fillRect(px + 8, 52 + (i % 2) * 14, 88, 16);
        drawPixelText(ctx, 'WANTED!', px + 52, 56 + (i % 2) * 14, 1, '#ffffff', 'center', null);
        // Sketch of Paul's panicked face
        ctx.strokeStyle = '#181420';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px + 52, 106 + (i % 2) * 14, 22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#181420';
        ctx.fillRect(px + 42, 98 + (i % 2) * 14, 6, 6);
        ctx.fillRect(px + 56, 98 + (i % 2) * 14, 6, 6);
        ctx.beginPath();
        ctx.ellipse(px + 52, 118 + (i % 2) * 14, 6, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        drawPixelText(ctx, 'SOHO BURGLAR', px + 52, 152 + (i % 2) * 14, 1, '#181420', 'center', null);
      }
      break;
    }

    case 'club_berlin_mohawk': {
      // Sweeping Scorsese Spotlight + Buzzing Clippers!
      const spotX = 320 + Math.sin(tick * 0.05) * 180;
      const cone = ctx.createLinearGradient(320, 16, spotX, 230);
      cone.addColorStop(0, 'rgba(255, 248, 195, 0.75)');
      cone.addColorStop(1, 'rgba(255, 46, 155, 0.08)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(312, 18);
      ctx.lineTo(328, 18);
      ctx.lineTo(spotX + 110, 230);
      ctx.lineTo(spotX - 110, 230);
      ctx.closePath();
      ctx.fill();
      drawPixelText(ctx, 'CLUB BERLIN', 320, 62, 4, '#ff1f9b', 'center', '#120518');
      drawPixelText(ctx, 'MOHAWK NIGHT · 185 BPM HARDCORE', 320, 118, 2, '#00f0ff', 'center', '#090412');
      drawPixelText(ctx, 'BZZZZZZZZT!!', 320 + Math.sin(tick * 0.7) * 5, 164, 2, '#ffe55c', 'center', '#120518');
      break;
    }

    case 'gail_mob': {
      // Piercing Mister Softee Headlights + Angry Lynch Mob Silhouettes!
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const hx of [210, 430]) {
        const hg = ctx.createRadialGradient(hx, 134, 8, hx, 134, 120);
        hg.addColorStop(0, 'rgba(255, 250, 210, 0.95)');
        hg.addColorStop(0.5, 'rgba(44, 242, 255, 0.35)');
        hg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(hx, 134, 120, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      drawPixelText(ctx, 'MISTER SOFTEE', 320, 56, 3, '#2cf2ff', 'center', '#091830');
      // Mob silhouettes with raised bats/pitchforks
      ctx.fillStyle = '#07060f';
      for (let i = 0; i < 9; i++) {
        const mx = 70 + i * 62;
        ctx.beginPath();
        ctx.arc(mx, 168 + (i % 2) * 8, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(mx - 12, 180, 24, 54);
        ctx.fillRect(mx + 10, 128 + Math.sin(tick * 0.18 + i) * 6, 4, 62);
      }
      break;
    }

    case 'june_basement': {
      // Smoky cabaret basement + George Segal White Papier-Mache Statue!
      ctx.fillStyle = '#140c16';
      ctx.fillRect(x0, y0, w, h);
      // Warm cellar bulb cone
      const bulb = ctx.createRadialGradient(320, 56, 4, 320, 140, 180);
      bulb.addColorStop(0, 'rgba(255, 198, 102, 0.52)');
      bulb.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bulb;
      ctx.fillRect(x0, y0, w, h);
      // Sculpted plaster Paul statue
      ctx.fillStyle = '#eef4ff';
      ctx.beginPath();
      ctx.arc(320, 96, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(294, 118, 52, 92);
      // Only Paul's frantic blinking eyes peek through the plaster!!
      ctx.fillStyle = '#080912';
      ctx.fillRect(308, 92, 8, 7);
      ctx.fillRect(324, 92, 8, 7);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(310, 94, 4, 4);
      ctx.fillRect(326, 94, 4, 4);
      drawPixelText(ctx, '"IS THAT ALL THERE IS...?"', 320, 38, 1, '#ffae34', 'center', '#08050a');
      break;
    }

    default: {
      // Kiki's Loft / Terminal Bar / Kafka Door stylized noir art
      drawPixelText(ctx, panel.location, 320, 96, 2, panel.accentColor, 'center', '#05060f');
      drawPixelText(ctx, panel.clock, 320, 132, 3, '#ffffff', 'center', '#05060f');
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
  const glow = ctx.createRadialGradient(130, 140, 10, 130, 140, 210);
  glow.addColorStop(0, 'rgba(255, 46, 136, 0.34)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Header Banner
  ctx.fillStyle = '#150d26';
  ctx.fillRect(16, 14, 608, 34);
  ctx.strokeStyle = '#ff2e88';
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 14, 608, 34);
  drawPixelText(ctx, `YUPPIE EGO MOMENT · ${enc.location}`, 28, 22, 1, '#ffae34', 'left', '#05060f');
  drawPixelText(
    ctx,
    `EGO: ${engine.egoMultiplier.toFixed(1)}X (${getEgoLabel(engine.egoMultiplier)})`,
    610,
    22,
    1,
    '#2cf2ff',
    'right',
    '#05060f'
  );
  drawPixelText(ctx, `TALK DIRTIER = BIGGER SCORE MULTIPLIER & CRAZIER SOHO!`, 28, 35, 1, '#ff77b7', 'left', null);

  // Left Portrait Card
  ctx.fillStyle = '#101326';
  ctx.fillRect(16, 58, 166, 206);
  ctx.strokeStyle = '#2cf2ff';
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 58, 166, 206);

  const previewArch =
    enc.portrait === 'marcy'
      ? 'marcy'
      : enc.portrait === 'june'
      ? 'june'
      : enc.portrait === 'kiki'
      ? 'kiki'
      : enc.portrait === 'julie'
      ? 'boss_julie'
      : enc.portrait === 'gail'
      ? 'boss_gail'
      : 'boss_mohawk_queen';
  const dummy = engine.createEnemyFighter('punk', 0, 0);
  (dummy as { archetype: string }).archetype = previewArch;
  dummy.animTime = engine.tick / 60;
  dummy.facing = 1;
  ctx.save();
  ctx.translate(99, 206);
  ctx.scale(1.42, 1.42);
  drawFighter(ctx, dummy, 0, 0, '#ff2e88');
  ctx.restore();
  drawPixelText(ctx, enc.character, 99, 238, 1, '#ffe58f', 'center', '#05060f');

  // Right Prompt & Choices
  ctx.fillStyle = '#0e1122';
  ctx.fillRect(194, 58, 430, 62);
  ctx.strokeStyle = '#333b66';
  ctx.strokeRect(194, 58, 430, 62);
  drawWrappedPixelText(ctx, enc.prompt, 206, 68, 408, 1, '#eef3ff', 11);

  if (engine.egoResolvedOption === null) {
    enc.options.forEach((opt, idx) => {
      const y = 130 + idx * 66;
      const sel = engine.egoCursor === idx;
      const tierCol = opt.tier === 'unhinged' ? '#ff2e88' : opt.tier === 'spicy' ? '#ffae34' : '#46ff8a';

      ctx.fillStyle = sel ? hexWithAlpha(tierCol, 0.22) : 'rgba(15, 18, 36, 0.9)';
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

    // Countdown bar
    const ratio = Math.max(0, engine.egoTimer / 420);
    ctx.fillStyle = '#181c30';
    ctx.fillRect(16, 336, 608, 10);
    ctx.fillStyle = ratio < 0.25 ? '#ff2e88' : '#2cf2ff';
    ctx.fillRect(16, 336, Math.round(608 * ratio), 10);
  } else {
    const chosen = enc.options[engine.egoResolvedOption];
    const tierCol = chosen.tier === 'unhinged' ? '#ff2e88' : chosen.tier === 'spicy' ? '#ffae34' : '#46ff8a';
    ctx.fillStyle = '#140f24';
    ctx.fillRect(194, 134, 430, 178);
    ctx.strokeStyle = tierCol;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(194, 134, 430, 178);

    drawWrappedPixelText(ctx, chosen.quote, 208, 148, 402, 1, '#2cf2ff', 11);
    drawPixelText(ctx, `${chosen.responseSpeaker}:`, 208, 198, 1, tierCol, 'left', null);
    drawWrappedPixelText(ctx, chosen.responseText, 208, 212, 402, 1, '#ffffff', 11);

    drawPixelText(
      ctx,
      `+${Math.round(chosen.points * engine.egoMultiplier)} PTS!  NEW MULTIPLIER: ${engine.egoMultiplier.toFixed(1)}X!`,
      409,
      284,
      1,
      '#46ff8a',
      'center',
      '#05060f'
    );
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

  // Exit row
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

    // Night Ego Audit Card!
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
