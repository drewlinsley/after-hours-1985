import { VIEW_H, VIEW_W } from '../game/constants';
import { getEgoLabel } from '../game/egoChoices';
import type { GameEngine } from '../game/engine';
import { PLAYABLE_HEROES } from '../game/story';
import type { Fighter } from '../game/types';
import { drawPixelText, measurePixelText } from './pixelFont';

export function drawArcadeHUD(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
  const players = engine.fighters
    .filter((f) => f.team === 'player')
    .sort((a, b) => a.slot - b.slot);

  // Top translucent dark noir HUD strip
  ctx.fillStyle = 'rgba(6, 8, 18, 0.78)';
  ctx.fillRect(0, 0, VIEW_W, 44);
  ctx.fillStyle = 'rgba(44, 242, 255, 0.35)';
  ctx.fillRect(0, 44, VIEW_W, 1);

  // Center Clock, Score, Wallet ($0.97 vs $1.50!), & Ego Multiplier Badge
  drawPixelText(ctx, engine.getClockText(), VIEW_W / 2, 5, 1, '#ffae34', 'center', '#05060f');
  drawPixelText(
    ctx,
    String(engine.score).padStart(7, '0'),
    VIEW_W / 2,
    16,
    1,
    '#ffffff',
    'center',
    '#05060f'
  );
  const walletStr = `$${(engine.walletCents / 100).toFixed(2)}`;
  const walletCol = engine.walletCents >= 150 ? '#46ff8a' : '#ff5e84';
  drawPixelText(
    ctx,
    `${walletStr}  ·  ${engine.egoMultiplier.toFixed(1)}X ${getEgoLabel(engine.egoMultiplier).split(' ')[0]}`,
    VIEW_W / 2,
    29,
    1,
    walletCol,
    'center',
    '#05060f'
  );

  // Draw up to 4 player HUD clusters (P1/P2 left, P3/P4 right or P1 left, P2 right)
  const positions =
    players.length <= 2
      ? [
          { x: 8, alignRight: false },
          { x: VIEW_W - 188, alignRight: false },
        ]
      : [
          { x: 6, alignRight: false },
          { x: 118, alignRight: false },
          { x: VIEW_W - 224, alignRight: false },
          { x: VIEW_W - 112, alignRight: false },
        ];

  const compact = players.length > 2;
  players.forEach((p, idx) => {
    const pos = positions[idx];
    if (!pos) return;
    drawPlayerHudPanel(ctx, p, pos.x, 4, compact);
  });

  // If 1P solo, show classic Konami "2P PRESS JOIN / ONLINE CO-OP" invite on top-right!
  if (players.length === 1 && engine.mode === 'PLAYING') {
    const blink = Math.floor(engine.tick / 28) % 2 === 0;
    drawPixelText(
      ctx,
      blink ? '2P: NUMPAD 0 OR ONLINE CO-OP' : `STAGE ${engine.stageIndex + 1} · ${engine.currentStage.landmark}`,
      VIEW_W - 10,
      16,
      1,
      blink ? '#2cf2ff' : '#96a4cc',
      'right',
      '#05060f'
    );
    drawPixelText(ctx, `CREDITS: ${engine.credits}`, VIEW_W - 10, 29, 1, '#ffae34', 'right', '#05060f');
  }

  // Boss Health Bar(s) at bottom of screen!
  const bosses = engine.fighters.filter((f) => f.team === 'enemy' && f.isBoss && f.state !== 'ko');
  const softee = engine.hazards.find((h) => h.kind === 'mister_softee' && h.hp > 0);
  if (bosses.length > 0 || softee) {
    let totalHp = bosses.reduce((a, b) => a + b.hp, 0) + (softee ? softee.hp : 0);
    let totalMax = bosses.reduce((a, b) => a + b.maxHp, 0) + (softee ? softee.maxHp : 0);
    const bossTitle = softee
      ? 'GAIL & THE MISTER SOFTEE TRUCK'
      : bosses.map((b) => b.name).join(' & ');

    const bx = 110;
    const by = VIEW_H - 26;
    const bw = 420;
    ctx.fillStyle = 'rgba(8, 8, 18, 0.85)';
    ctx.fillRect(bx - 6, by - 14, bw + 12, 28);
    ctx.strokeStyle = '#ff2e88';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx - 6, by - 14, bw + 12, 28);

    drawPixelText(ctx, bossTitle, VIEW_W / 2, by - 10, 1, '#ffe58f', 'center', '#05060f');
    ctx.fillStyle = '#24101e';
    ctx.fillRect(bx, by + 2, bw, 8);
    const ratio = Math.max(0, Math.min(1, totalHp / Math.max(1, totalMax)));
    const barGrad = ctx.createLinearGradient(bx, by, bx + bw, by);
    barGrad.addColorStop(0, '#ff2e88');
    barGrad.addColorStop(1, '#ffae34');
    ctx.fillStyle = barGrad;
    ctx.fillRect(bx, by + 2, Math.round(bw * ratio), 8);
  }

  // Classic Konami Flashing "GO! ->" Arrow when wave unlocks!
  if (engine.mode === 'PLAYING' && !engine.locked && engine.goPromptTimer > 0 && Math.floor(engine.tick / 10) % 2 === 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(8, 10, 24, 0.78)';
    ctx.fillRect(VIEW_W - 114, 72, 98, 32);
    ctx.strokeStyle = '#ffae34';
    ctx.lineWidth = 2;
    ctx.strokeRect(VIEW_W - 114, 72, 98, 32);
    drawPixelText(ctx, 'GO! →', VIEW_W - 65, 81, 2, '#ffae34', 'center', '#3b091a');
    ctx.restore();
  }

  // Snappy Arcade Combo Hit Counter!
  if (engine.mode === 'PLAYING' && engine.comboHits >= 2 && engine.comboDecayTimer > 0) {
    const comboCol = engine.comboHits >= 8 ? '#ff2e88' : engine.comboHits >= 4 ? '#ffae34' : '#2cf2ff';
    const popScale = engine.comboDecayTimer > 105 ? 3 : 2;
    drawPixelText(ctx, `${engine.comboHits} HITS!`, 18, 60, popScale, comboCol, 'left', '#05060f');
    if (engine.comboHits >= 5) {
      drawPixelText(
        ctx,
        engine.comboHits >= 10 ? 'KAFKA UNSTOPPABLE!!' : 'SOHO FURY!',
        18,
        62 + popScale * 8,
        1,
        '#ffffff',
        'left',
        '#05060f'
      );
    }
  }

  // Stage Clear Banner!
  if (engine.mode === 'STAGE_CLEAR') {
    ctx.fillStyle = 'rgba(6, 8, 20, 0.84)';
    ctx.fillRect(100, 118, 440, 108);
    ctx.strokeStyle = '#46ff8a';
    ctx.lineWidth = 3;
    ctx.strokeRect(100, 118, 440, 108);
    drawPixelText(ctx, 'STAGE CLEAR!', VIEW_W / 2, 134, 3, '#46ff8a', 'center', '#05060f');
    drawPixelText(ctx, engine.currentStage.title, VIEW_W / 2, 168, 1, '#ffae34', 'center', '#05060f');
    drawPixelText(ctx, '+2500 CLEAR BONUS · PRESS ENTER / J', VIEW_W / 2, 194, 1, '#2cf2ff', 'center', '#05060f');
  }

  // Paused Overlay
  if (engine.paused) {
    ctx.fillStyle = 'rgba(4, 6, 14, 0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawPixelText(ctx, 'PAUSED', VIEW_W / 2, 152, 4, '#2cf2ff', 'center', '#05060f');
    drawPixelText(ctx, 'PRESS ESC OR P TO RESUME', VIEW_W / 2, 200, 1, '#ffffff', 'center', '#05060f');
  }
}

function drawPlayerHudPanel(
  ctx: CanvasRenderingContext2D,
  p: Fighter,
  x: number,
  y: number,
  compact: boolean
): void {
  const hero = PLAYABLE_HEROES[p.archetype as keyof typeof PLAYABLE_HEROES] || PLAYABLE_HEROES.paul;
  const barW = compact ? 70 : 126;

  // Expressive mini portrait box
  ctx.fillStyle = p.flashTimer > 0 ? '#ff2e88' : '#14192e';
  ctx.fillRect(x, y, 28, 34);
  ctx.strokeStyle = hero.accent;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, 28, 34);

  // Stylized pixel portrait face inside box
  ctx.fillStyle = '#f4c5a5';
  ctx.fillRect(x + 7, y + 9, 14, 15);
  ctx.fillStyle = p.archetype === 'paul' ? '#4a2b1c' : p.archetype === 'kiki' ? '#14141f' : '#261a14';
  if (p.mohawkCut) {
    ctx.fillRect(x + 12, y + 3, 4, 8);
  } else {
    ctx.fillRect(x + 6, y + 5, 16, 6);
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + 10, y + 14, 3, 3);
  ctx.fillRect(x + 16, y + 14, 3, 3);
  ctx.fillStyle = '#090a12';
  ctx.fillRect(x + 11, y + 15, 2, 2);
  ctx.fillRect(x + 17, y + 15, 2, 2);
  if (p.archetype === 'paul') {
    ctx.fillStyle = '#e6224d';
    ctx.fillRect(x + 13, y + 25, 3, 7);
  }

  const rx = x + 33;
  drawPixelText(ctx, `${p.name.split(' ')[0]} ×${p.lives}`, rx, y + 1, 1, hero.accent, 'left', '#05060f');

  // HP Bar
  ctx.fillStyle = '#241220';
  ctx.fillRect(rx, y + 12, barW, 8);
  const hpRatio = Math.max(0, Math.min(1, p.hp / Math.max(1, p.maxHp)));
  ctx.fillStyle = hpRatio > 0.35 ? '#46ff8a' : '#ff2e63';
  ctx.fillRect(rx, y + 12, Math.round(barW * hpRatio), 8);

  // Panic Special Bar
  ctx.fillStyle = '#10182b';
  ctx.fillRect(rx, y + 23, barW, 5);
  const panRatio = Math.max(0, Math.min(1, p.panic / 100));
  ctx.fillStyle = panRatio >= 1 ? '#ffffff' : '#2cf2ff';
  ctx.fillRect(rx, y + 23, Math.round(barW * panRatio), 5);
  if (panRatio >= 1 && !compact) {
    drawPixelText(ctx, 'PANIC READY!', rx, y + 30, 1, '#2cf2ff', 'left', '#05060f');
  }
}

export function drawWorldOverlays(
  ctx: CanvasRenderingContext2D,
  engine: GameEngine,
  cameraX: number
): void {
  // Floating Damage Numbers
  for (const d of engine.damageNumbers) {
    drawPixelText(ctx, d.text, d.x - cameraX, d.y, 1, d.color, 'center', '#05060f');
  }

  // Iconic River City Ransom Comic Speech Bubbles!
  for (const b of engine.bubbles) {
    const sx = Math.max(80, Math.min(VIEW_W - 80, b.x - cameraX));
    const sy = Math.max(54, b.y);
    const tw = measurePixelText(b.text, 1);
    const bw = tw + 14;
    const bh = 16;

    ctx.save();
    ctx.globalAlpha = Math.min(1, b.timer / 18);
    ctx.fillStyle = '#090b18';
    ctx.fillRect(sx - bw / 2, sy - bh, bw, bh);
    ctx.strokeStyle = b.color;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(sx - bw / 2, sy - bh, bw, bh);
    // Comic tail pointer
    ctx.fillStyle = b.color;
    ctx.fillRect(sx - 2, sy, 4, 4);

    drawPixelText(ctx, b.text, sx, sy - bh + 5, 1, b.color, 'center', null);
    ctx.restore();
  }
}
