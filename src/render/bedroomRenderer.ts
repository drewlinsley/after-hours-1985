import { VIEW_H, VIEW_W, WALK_MIN_Y } from '../game/constants';
import type { GameEngine } from '../game/engine';
import type { SceneLightAnchor } from './backgrounds';
import { drawPixelText } from './pixelFont';

/**
 * PLAYABLE 16-BIT SNES BEDROOM HORROR ARENAS
 * Rendered when Paul chooses the Until Dawn "KISS & GO TO HER BEDROOM" branch!
 * Each After Hours woman has her own film-accurate 1985 bedroom interior where she
 * seduces Paul beside the bed, then mutates into her Character-Trait Super-Monster.
 */
export function drawBedroomArena(
  ctx: CanvasRenderingContext2D,
  engine: GameEngine
): SceneLightAnchor[] {
  const ambush = engine.monsterAmbush;
  const lights: SceneLightAnchor[] = [];
  if (!ambush) return lights;

  const arch = ambush.archetype;
  const t = engine.tick;
  const transforming = ambush.transformTimer > 0;
  const strikeFlash = ambush.transformTimer > 10 && ambush.transformTimer < 28;

  // Per-character 1985 bedroom color palette
  const theme =
    arch === 'monster_marcy'
      ? { wall: '#261420', wallAcc: '#3a1b2d', floor: '#2b191b', bed: '#8f1d38', lamp: '#ffae34', title: '28 HOWARD ST · MARCY\'S BEDROOM' }
      : arch === 'monster_kiki'
      ? { wall: '#1b1d2b', wallAcc: '#2b2f45', floor: '#262430', bed: '#1e1928', lamp: '#2cf2ff', title: '28 HOWARD ST · KIKI\'S PLASTER LOFT' }
      : arch === 'monster_julie'
      ? { wall: '#38152d', wallAcc: '#521f42', floor: '#2e1624', bed: '#ff4d94', lamp: '#ff77b7', title: 'SPRING ST · JULIE\'S 1960S BEDROOM' }
      : arch === 'monster_punk'
      ? { wall: '#170c24', wallAcc: '#2a1242', floor: '#1c1229', bed: '#ff1f9b', lamp: '#46ff8a', title: 'CLUB BERLIN · BACKSTAGE VIP ROOM' }
      : arch === 'monster_gail'
      ? { wall: '#102536', wallAcc: '#1b3e57', floor: '#142636', bed: '#2cf2ff', lamp: '#ffe55c', title: 'SOHO · GAIL\'S FREEZER BACKROOM' }
      : { wall: '#1f1622', wallAcc: '#302133', floor: '#1a141f', bed: '#7a4526', lamp: '#ffae34', title: 'CLUB BERLIN CELLAR · JUNE\'S ALCOVE' };

  // 1. Interior Bedroom Back Wall (y = 44..WALK_MIN_Y - 12)
  ctx.fillStyle = strikeFlash ? '#4a081e' : theme.wall;
  ctx.fillRect(0, 44, VIEW_W, WALK_MIN_Y - 56);

  // Wallpaper stripes / paneling
  ctx.fillStyle = theme.wallAcc;
  for (let wx = 0; wx < VIEW_W; wx += 28) {
    ctx.fillRect(wx, 48, 10, WALK_MIN_Y - 64);
  }
  // Baseboard trim
  ctx.fillStyle = '#0e0a14';
  ctx.fillRect(0, WALK_MIN_Y - 18, VIEW_W, 6);

  // 2. Exit Door back out to the 1985 SoHo Street (left wall, x = 22..84)
  ctx.fillStyle = '#0a070f';
  ctx.fillRect(20, 96, 68, 98);
  ctx.fillStyle = '#3b241e';
  ctx.fillRect(24, 100, 60, 92);
  ctx.fillStyle = '#57352b';
  ctx.fillRect(30, 106, 48, 34);
  ctx.fillRect(30, 146, 48, 38);
  // Brass doorknob & glowing EXIT TO STREET sign above door!
  ctx.fillStyle = '#ffcf48';
  ctx.fillRect(72, 148, 5, 5);
  ctx.fillStyle = '#0b0814';
  ctx.fillRect(22, 78, 64, 14);
  ctx.strokeStyle = '#ff2e88';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(22, 78, 64, 14);
  drawPixelText(ctx, 'TO STREET', 54, 82, 1, '#ff77a8', 'center', null);

  // 3. Rainy 1985 SoHo Bedroom Window (right side, x = 496..608) with neon street glow outside!
  ctx.fillStyle = '#090b16';
  ctx.fillRect(496, 76, 112, 86);
  const winSky = ctx.createLinearGradient(496, 78, 496, 160);
  winSky.addColorStop(0, '#0c1026');
  winSky.addColorStop(1, '#3b1536');
  ctx.fillStyle = winSky;
  ctx.fillRect(500, 80, 104, 78);
  // Distant neon NYC building silhouettes + falling rain outside window
  ctx.fillStyle = '#181c36';
  ctx.fillRect(512, 106, 22, 52);
  ctx.fillRect(544, 94, 28, 64);
  ctx.fillRect(578, 114, 20, 44);
  ctx.fillStyle = 'rgba(180, 225, 255, 0.35)';
  for (let r = 0; r < 10; r++) {
    const rx = 504 + ((r * 13 + t * 2) % 98);
    const ry = 82 + ((r * 19 + t * 4) % 72);
    ctx.fillRect(rx, ry, 2, 7);
  }
  // Window frame mullions & sill
  ctx.fillStyle = '#1d1624';
  ctx.fillRect(550, 80, 4, 78);
  ctx.fillRect(500, 118, 104, 4);
  ctx.fillRect(492, 160, 120, 6);

  // 4. Centerpiece 1985 Unmade Double Bed (x = 216..424, right behind the fight plane!)
  // Headboard
  ctx.fillStyle = '#140c16';
  ctx.fillRect(222, 118, 196, 46);
  ctx.fillStyle = '#3d2220';
  ctx.fillRect(226, 122, 188, 38);
  ctx.fillStyle = '#59332e';
  ctx.fillRect(232, 126, 176, 8);
  // Two rumpled pillows
  ctx.fillStyle = '#f2edf7';
  ctx.fillRect(238, 138, 68, 20);
  ctx.fillRect(334, 138, 68, 20);
  ctx.fillStyle = '#c8c0d9';
  ctx.fillRect(242, 152, 60, 4);
  ctx.fillRect(338, 152, 60, 4);
  // Rumpled bedsheets & comforter
  ctx.fillStyle = '#0c0812';
  ctx.fillRect(212, 154, 216, 42);
  ctx.fillStyle = theme.bed;
  ctx.fillRect(216, 156, 208, 36);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(216, 156, 208, 6);
  ctx.fillRect(232, 170, 90, 4);
  ctx.fillRect(336, 178, 72, 4);

  // Bedside Nightstand + Glowing Lamp (x = 152..204)
  ctx.fillStyle = '#140c16';
  ctx.fillRect(154, 148, 48, 46);
  ctx.fillStyle = '#38221e';
  ctx.fillRect(158, 152, 40, 38);
  ctx.fillStyle = '#ffcf48';
  ctx.fillRect(175, 166, 6, 3);
  // Vintage nightstand lamp
  ctx.fillStyle = '#5c4b6e';
  ctx.fillRect(174, 136, 8, 14);
  ctx.fillStyle = theme.lamp;
  ctx.fillRect(164, 120, 28, 16);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(168, 124, 20, 5);

  lights.push({
    x: 178,
    y: 128,
    radius: 145,
    color: theme.lamp,
    intensity: transforming ? 0.95 : 0.72,
    anamorphic: true,
  });

  // 5. Character-Specific Film Props inside the Bedroom!
  if (arch === 'monster_marcy') {
    // Seconal pill bottle & burning Tropic of Cancer paperback on nightstand + scorched wall marks!
    ctx.fillStyle = '#ff6a24';
    ctx.fillRect(186, 142, 8, 10);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(186, 140, 8, 3);
    ctx.fillStyle = '#2cf2ff';
    ctx.fillRect(162, 144, 12, 6);
    // Scorched fire cracks on wall behind bed
    ctx.fillStyle = '#ff4d1a';
    ctx.fillRect(282, 84, 34, 3);
    ctx.fillRect(298, 92, 42, 3);
  } else if (arch === 'monster_kiki') {
    // Giant screaming white plaster statue & plaster bagel shelf!
    ctx.fillStyle = '#dce4f2';
    ctx.fillRect(444, 118, 28, 74);
    ctx.fillStyle = '#14121f';
    ctx.fillRect(454, 130, 8, 10); // Screaming statue mouth!
    ctx.fillStyle = '#eef3ff';
    ctx.fillRect(116, 112, 14, 14);
    ctx.fillStyle = '#1b1d2b';
    ctx.fillRect(120, 116, 6, 6);
  } else if (arch === 'monster_julie') {
    // Walls plastered with Xeroxed WANTED sketches of Paul + 60s turntable!
    for (const wx of [106, 260, 356, 444]) {
      ctx.fillStyle = '#f5ecd2';
      ctx.fillRect(wx, 82, 22, 28);
      ctx.fillStyle = '#ff1744';
      ctx.fillRect(wx + 2, 84, 18, 4);
      ctx.fillStyle = '#181420';
      ctx.fillRect(wx + 5, 92, 12, 12);
    }
    drawPixelText(ctx, '♪', 450, 136 - (t % 20), 1, '#ff77b7', 'center', '#090412');
  } else if (arch === 'monster_punk') {
    // Glowing bulb backstage vanity mirror + Mohawk Night poster!
    ctx.fillStyle = '#0e0a16';
    ctx.fillRect(436, 98, 48, 60);
    ctx.fillStyle = '#40567d';
    ctx.fillRect(442, 104, 36, 48);
    ctx.fillStyle = t % 12 < 6 ? '#ff1f9b' : '#46ff8a';
    for (let by = 100; by <= 152; by += 12) {
      ctx.fillRect(437, by, 4, 4);
      ctx.fillRect(479, by, 4, 4);
    }
  } else if (arch === 'monster_gail') {
    // Humming Mister Softee chest freezer + frosty ice stalactites!
    ctx.fillStyle = '#e8f4ff';
    ctx.fillRect(436, 140, 52, 52);
    ctx.fillStyle = '#2cf2ff';
    ctx.fillRect(438, 142, 48, 8);
    drawPixelText(ctx, 'SOFTEE', 462, 162, 1, '#ff2e63', 'center', null);
  } else {
    // June's spinning Peggy Lee vinyl turntable + plaster buckets!
    ctx.fillStyle = '#3a221b';
    ctx.fillRect(438, 152, 48, 40);
    ctx.fillStyle = '#191422';
    ctx.fillRect(442, 142, 40, 10);
    drawPixelText(ctx, '♫', 462, 130 - (t % 24), 1, '#ffae34', 'center', '#090412');
  }

  // 6. Bedroom Hardwood Floor & Plush Rug (y = WALK_MIN_Y - 12 .. VIEW_H)
  ctx.fillStyle = theme.floor;
  ctx.fillRect(0, WALK_MIN_Y - 12, VIEW_W, VIEW_H - WALK_MIN_Y + 12);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let fy = WALK_MIN_Y; fy < VIEW_H; fy += 18) {
    ctx.fillRect(0, fy, VIEW_W, 2);
  }
  // Center bedroom rug
  ctx.fillStyle = 'rgba(140, 24, 68, 0.34)';
  ctx.fillRect(140, 232, 360, 86);
  ctx.strokeStyle = 'rgba(255, 174, 52, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(144, 236, 352, 78);

  // Subtle top bedroom room plaque
  drawPixelText(ctx, theme.title, 320, 66, 1, '#ffae34', 'center', '#070510');

  // 7. Romantic Hearts -> Crimson Lightning Transformation Effect during transformTimer!
  if (transforming) {
    if (ambush.transformTimer > 32) {
      // Seduction hearts floating above bed before the horrific twist!
      for (let h = 0; h < 5; h++) {
        const hx = 280 + h * 26 + Math.sin(t * 0.2 + h) * 6;
        const hy = 156 - ((t * 2 + h * 15) % 44);
        drawPixelText(ctx, '<3', hx, hy, 1, '#ff4d94', 'center', '#090412');
      }
    } else {
      // Jagged crimson horror lightning bolt splitting the bedroom ceiling!
      ctx.save();
      ctx.strokeStyle = '#ff1744';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(410, 44);
      ctx.lineTo(392, 108);
      ctx.lineTo(426, 146);
      ctx.lineTo(404, 224);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  }

  return lights;
}
