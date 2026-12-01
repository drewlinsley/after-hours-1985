import { VIEW_H, VIEW_W, WALK_MIN_Y } from '../game/constants';
import { getScorseseCameoX, getScorsesePhase, SCORSESE_RANTS } from '../game/scorseseCameo';
import type { StageDef } from '../game/types';
import { STAGE_PALETTES } from './palette';
import { drawPixelText, drawWrappedPixelText } from './pixelFont';

export interface SceneLightAnchor {
  x: number; // screen X
  y: number; // screen Y
  radius: number;
  color: string;
  intensity: number;
  cone?: {
    spreadX: number;
    height: number;
  };
  anamorphic?: boolean;
}

export function drawStageBackground(
  ctx: CanvasRenderingContext2D,
  stage: StageDef,
  cameraX: number,
  tick: number,
  windowMurderFlash: number,
  spotlightX: number,
  shopVisited: boolean
): SceneLightAnchor[] {
  const pal = STAGE_PALETTES[stage.theme];
  const lights: SceneLightAnchor[] = [];

  // 1. Classic 8-Bit Stepped & Checkerboard-Dithered Nocturnal NYC Sky!
  ctx.fillStyle = pal.skyTop;
  ctx.fillRect(0, 0, VIEW_W, Math.round(WALK_MIN_Y * 0.44));
  drawPixelDither(ctx, 0, Math.round(WALK_MIN_Y * 0.38), VIEW_W, 14, pal.skyMid, 4);
  ctx.fillStyle = pal.skyMid;
  ctx.fillRect(0, Math.round(WALK_MIN_Y * 0.44) + 6, VIEW_W, Math.round(WALK_MIN_Y * 0.36));
  drawPixelDither(ctx, 0, Math.round(WALK_MIN_Y * 0.74), VIEW_W, 14, pal.skyHorizon, 4);
  ctx.fillStyle = pal.skyHorizon;
  ctx.fillRect(0, Math.round(WALK_MIN_Y * 0.8), VIEW_W, WALK_MIN_Y - Math.round(WALK_MIN_Y * 0.8));

  // 2. Far 1985 Lower Manhattan Skyline (Twin Towers, Empire State, Chrysler, Water Towers!)
  if (stage.theme !== 'spring_subway' && stage.theme !== 'club_berlin') {
    draw1985ManhattanSkyline(ctx, cameraX * 0.14, tick, pal.neonPrimary, pal.neonSecondary);
  }

  // 3. Stage-Specific Authentic 1985 NYC Architecture Layer
  if (stage.theme === 'spring_subway') {
    drawSpringStreetSubway(ctx, cameraX, tick, lights, stage.shopTriggerX, shopVisited);
  } else if (stage.theme === 'club_berlin') {
    drawClubBerlinInterior(ctx, cameraX, tick, spotlightX, lights, stage.shopTriggerX, shopVisited);
  } else if (stage.theme === 'terminal_bar') {
    drawTerminalBarBlock(ctx, cameraX, tick, lights, stage.shopTriggerX, shopVisited);
  } else {
    drawSoHoCastIronStreet(
      ctx,
      stage,
      cameraX,
      tick,
      windowMurderFlash,
      lights,
      stage.shopTriggerX,
      shopVisited
    );
  }

  // 4. Wet Rain-Slicked Asphalt & Belgian-Block Cobblestones (Playable 2.5D Street Plane)
  const streetGrad = ctx.createLinearGradient(0, WALK_MIN_Y - 10, 0, VIEW_H);
  streetGrad.addColorStop(0, pal.streetTop);
  streetGrad.addColorStop(1, pal.streetBottom);
  ctx.fillStyle = streetGrad;
  ctx.fillRect(0, WALK_MIN_Y - 12, VIEW_W, VIEW_H - WALK_MIN_Y + 12);

  // Sidewalk curb & glowing wet seam
  ctx.fillStyle = pal.curbColor;
  ctx.fillRect(0, WALK_MIN_Y - 14, VIEW_W, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(0, WALK_MIN_Y - 14, VIEW_W, 1);

  if (stage.theme === 'club_berlin') {
    // Checkered underground punk dancefloor!
    const tile = 32;
    const offX = -(cameraX % (tile * 2));
    for (let row = 0; row < 5; row++) {
      const y = WALK_MIN_Y + row * 28;
      for (let col = -1; col < 24; col++) {
        if ((row + col) % 2 === 0) {
          ctx.fillStyle = 'rgba(255, 46, 155, 0.08)';
          ctx.fillRect(offX + col * tile, y, tile, 28);
        }
      }
    }
  } else if (stage.theme === 'spring_subway') {
    // Yellow NYC MTA platform safety line!
    ctx.fillStyle = '#e6b822';
    ctx.fillRect(0, VIEW_H - 18, VIEW_W, 5);
    ctx.fillStyle = '#090a10';
    ctx.fillRect(0, VIEW_H - 13, VIEW_W, 13);
  } else {
    // SoHo Belgian-block cobblestone rows & dashed Manhattan yellow road divider
    const offCobble = -(cameraX % 48);
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    for (let y = WALK_MIN_Y + 6; y < VIEW_H; y += 16) {
      for (let x = offCobble - 48; x < VIEW_W + 48; x += 48) {
        ctx.fillRect(x + ((y / 16) % 2) * 24, y, 20, 6);
      }
    }
    // Center street lane yellow dashes
    const dashOff = -(cameraX % 90);
    ctx.fillStyle = 'rgba(255, 196, 46, 0.32)';
    for (let x = dashOff - 90; x < VIEW_W + 90; x += 90) {
      ctx.fillRect(x, 286, 46, 3);
    }
  }

  return lights;
}

function draw1985ManhattanSkyline(
  ctx: CanvasRenderingContext2D,
  parallaxX: number,
  tick: number,
  neonA: string,
  neonB: string
): void {
  const ox = -(parallaxX % 640);
  const beaconBlink = Math.floor(tick / 26) % 2 === 0;

  for (let rep = 0; rep < 2; rep++) {
    const base = ox + rep * 640;

    // Distant silhouette towers
    const towers = [
      { x: 24, w: 36, h: 112 },
      { x: 68, w: 28, h: 88 },
      { x: 112, w: 46, h: 128 },
      { x: 258, w: 34, h: 102 },
      { x: 300, w: 44, h: 138 },
      { x: 430, w: 38, h: 98 },
      { x: 478, w: 48, h: 118 },
      { x: 540, w: 32, h: 90 },
      { x: 582, w: 42, h: 114 },
    ];
    for (const tw of towers) {
      ctx.fillStyle = '#0c1022';
      ctx.fillRect(base + tw.x, WALK_MIN_Y - tw.h, tw.w, tw.h);
      // Warm glowing late-night office windows
      ctx.fillStyle = 'rgba(255, 204, 112, 0.36)';
      for (let wy = WALK_MIN_Y - tw.h + 8; wy < WALK_MIN_Y - 26; wy += 10) {
        for (let wx = tw.x + 5; wx < tw.x + tw.w - 7; wx += 8) {
          if ((wx * 7 + wy * 3) % 5 !== 0) {
            ctx.fillRect(base + wx, wy, 3, 4);
          }
        }
      }
    }

    // Iconic 1985 World Trade Center Twin Towers!!
    const wtcX = base + 174;
    ctx.fillStyle = '#11162e';
    ctx.fillRect(wtcX, 34, 30, WALK_MIN_Y - 34);
    ctx.fillRect(wtcX + 36, 40, 30, WALK_MIN_Y - 40);
    // North Tower spire antenna
    ctx.fillStyle = '#263052';
    ctx.fillRect(wtcX + 14, 10, 2, 24);
    if (beaconBlink) {
      ctx.fillStyle = '#ff2a4b';
      ctx.fillRect(wtcX + 13, 8, 4, 4);
      ctx.fillRect(wtcX + 50, 36, 3, 3);
    }
    // Fine vertical pinstripe windows on Twin Towers
    ctx.fillStyle = 'rgba(130, 210, 255, 0.25)';
    for (let y = 46; y < WALK_MIN_Y - 40; y += 7) {
      ctx.fillRect(wtcX + 4, y, 22, 1.5);
      ctx.fillRect(wtcX + 40, y, 22, 1.5);
    }

    // Empire State Building silhouette (uptown beacon)
    const esbX = base + 362;
    ctx.fillStyle = '#131833';
    ctx.fillRect(esbX, 58, 36, WALK_MIN_Y - 58);
    ctx.fillRect(esbX + 6, 38, 24, 20);
    ctx.fillRect(esbX + 12, 24, 12, 14);
    ctx.fillRect(esbX + 17, 6, 2, 18);
    // Illuminated neon spire crown
    ctx.fillStyle = neonA;
    ctx.fillRect(esbX + 12, 26, 12, 3);
    ctx.fillStyle = neonB;
    ctx.fillRect(esbX + 7, 40, 22, 2);
  }
}

function drawSoHoCastIronStreet(
  ctx: CanvasRenderingContext2D,
  stage: StageDef,
  cameraX: number,
  tick: number,
  windowMurderFlash: number,
  lights: SceneLightAnchor[],
  shopTriggerX: number | null,
  shopVisited: boolean
): void {
  const pal = STAGE_PALETTES[stage.theme];
  const blockW = 220;
  const firstBlock = Math.floor(cameraX / blockW) - 1;
  const lastBlock = firstBlock + 5;

  for (let b = firstBlock; b <= lastBlock; b++) {
    const worldX = b * blockW;
    const sx = Math.round(worldX - cameraX);

    // Special Landmark: MOONDANCE DINER (80 Sixth Ave) at shop trigger on Stage 1!
    if (stage.theme === 'crosby_soho' && shopTriggerX && Math.abs(worldX + 110 - shopTriggerX) < 120) {
      drawMoondanceDiner(ctx, sx + 10, tick, lights, !shopVisited);
      continue;
    }

    // Special Cameo Landmark: MARTIN SCORSESE'S SOHO VIP TABLE right outside Moondance Diner on Stage 1!
    const scorseseX = getScorseseCameoX(stage.theme);
    if (scorseseX !== null && Math.abs(worldX + 110 - scorseseX) < 110) {
      drawScorseseCameoBooth(ctx, Math.round(scorseseX - cameraX), tick, lights, false);
      continue;
    }

    // Classic 19th-Century SoHo Cast-Iron Loft Facade (28 Howard / Crosby / Mercer St)
    const isBrick = Math.abs(b) % 2 === 1;
    ctx.fillStyle = isBrick ? '#1e1422' : '#1b2033';
    ctx.fillRect(sx, 24, blockW - 4, WALK_MIN_Y - 38);
    // Crisp 8-bit pixel brick courses / cast-iron masonry blocks!
    ctx.fillStyle = isBrick ? '#2b1b30' : '#242b44';
    for (let by = 30; by < WALK_MIN_Y - 46; by += 10) {
      const rowOff = (Math.floor(by / 10) % 2) * 12;
      for (let bx = 4 + rowOff; bx < blockW - 14; bx += 24) {
        ctx.fillRect(sx + bx, by, 18, 6);
      }
    }

    // Roof cornice + stepped pixel NYC wooden rooftop water tower!
    ctx.fillStyle = '#0e111f';
    ctx.fillRect(sx - 2, 20, blockW, 7);
    ctx.fillStyle = '#252c45';
    ctx.fillRect(sx, 22, blockW - 4, 2);
    if (Math.abs(b) % 3 === 0) {
      ctx.fillStyle = '#181424';
      ctx.fillRect(sx + 148, 4, 24, 14);
      ctx.fillStyle = '#2e243d';
      ctx.fillRect(sx + 150, 6, 20, 2);
      ctx.fillRect(sx + 150, 12, 20, 2);
      // Stepped pixel conical roof
      ctx.fillStyle = '#14101e';
      ctx.fillRect(sx + 146, 2, 28, 2);
      ctx.fillRect(sx + 150, 0, 20, 2);
      ctx.fillRect(sx + 154, -2, 12, 2);
      ctx.fillRect(sx + 158, -4, 4, 2);
      // Wooden stilts
      ctx.fillStyle = '#181424';
      ctx.fillRect(sx + 151, 18, 3, 6);
      ctx.fillRect(sx + 166, 18, 3, 6);
    }

    // Corinthian cast-iron vertical columns
    ctx.fillStyle = isBrick ? '#2b1d30' : '#2a324d';
    for (let cx = 6; cx < blockW - 10; cx += 48) {
      ctx.fillRect(sx + cx, 28, 7, WALK_MIN_Y - 42);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(sx + cx, 28, 1.5, WALK_MIN_Y - 42);
      ctx.fillStyle = isBrick ? '#2b1d30' : '#2a324d';
    }

    // Tall arched SoHo loft windows
    for (let row = 0; row < 2; row++) {
      const wy = 42 + row * 56;
      for (let col = 0; col < 4; col++) {
        const wx = sx + 18 + col * 48;
        const lit = (Math.abs(b * 7 + col * 3 + row * 5)) % 4 === 0;
        const isMurderWindow =
          stage.theme === 'murder_alley' && row === 0 && col === 2 && Math.abs(worldX - 1000) < 280;

        ctx.fillStyle = '#090b14';
        ctx.fillRect(wx - 2, wy - 2, 30, 42);

        if (isMurderWindow) {
          // Stage 4: Glowing 2nd-floor Window Murder apartment!!
          const flashHot = windowMurderFlash > 0.1;
          ctx.fillStyle = flashHot ? '#ff2a2a' : '#ffcf6e';
          ctx.fillRect(wx, wy, 26, 38);
          // Silhouettes of shooter & victim!
          ctx.fillStyle = '#09040a';
          ctx.fillRect(wx + 4, wy + 12, 7, 26);
          ctx.fillRect(wx + 11, wy + 16, 6, 3); // gun arm!
          ctx.fillRect(wx + 18, wy + (flashHot ? 20 : 14), 6, flashHot ? 18 : 24);
          lights.push({
            x: wx + 13,
            y: wy + 19,
            radius: flashHot ? 160 : 72,
            color: flashHot ? '#ff2020' : '#ffae34',
            intensity: flashHot ? 1.0 : 0.45,
            anamorphic: flashHot,
          });
        } else {
          ctx.fillStyle = lit ? '#ffbe55' : '#11162a';
          ctx.fillRect(wx, wy, 26, 38);
          if (lit) {
            ctx.fillStyle = 'rgba(255, 240, 190, 0.4)';
            ctx.fillRect(wx + 2, wy + 2, 22, 16);
          }
        }
        // Window mullions
        ctx.fillStyle = '#14182a';
        ctx.fillRect(wx + 12, wy, 2, 38);
        ctx.fillRect(wx, wy + 18, 26, 2);
      }
    }

    // Zigzagging wrought-iron NYC fire escapes!
    ctx.strokeStyle = '#0b0c16';
    ctx.lineWidth = 2;
    ctx.strokeRect(sx + 58, 76, 86, 8);
    ctx.strokeRect(sx + 58, 132, 86, 8);
    ctx.beginPath();
    ctx.moveTo(sx + 134, 84);
    ctx.lineTo(sx + 74, 132);
    ctx.moveTo(sx + 140, 84);
    ctx.lineTo(sx + 80, 132);
    ctx.stroke();

    // Street-level storefronts & glowing 1985 Neon Signs!
    ctx.fillStyle = '#0f1220';
    ctx.fillRect(sx + 14, 150, 190, 44);
    const signTexts =
      stage.theme === 'softee_riot'
        ? ['WANTED: BURGLAR', 'SOHO WATCH', 'CLUB BERLIN']
        : stage.theme === 'murder_alley'
        ? ['WANTED: BURGLAR', 'MERCER LOFTS', '24HR DELI']
        : ['28 HOWARD ST', 'SOHO ART', 'BAGELS & LOFT'];
    const signLabel = signTexts[Math.abs(b) % signTexts.length];
    const signColor = Math.abs(b) % 2 === 0 ? pal.neonPrimary : pal.neonSecondary;
    const flicker = (tick + b * 17) % 140 < 4 ? 0.35 : 1.0;

    ctx.save();
    ctx.globalAlpha = flicker;
    ctx.fillStyle = '#070812';
    ctx.fillRect(sx + 26, 152, 136, 16);
    ctx.strokeStyle = signColor;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(sx + 26, 152, 136, 16);
    drawPixelText(ctx, signLabel, sx + 94, 156, 1, signColor, 'center', '#05060f');
    ctx.restore();

    lights.push({
      x: sx + 94,
      y: 160,
      radius: 95,
      color: signColor,
      intensity: 0.55 * flicker,
      anamorphic: true,
    });

    // Plastered "WANTED: SOHO BURGLAR" flyers on Stages 4 & 6!
    if (stage.theme === 'murder_alley' || stage.theme === 'softee_riot') {
      ctx.fillStyle = '#f5ecd2';
      ctx.fillRect(sx + 174, 158, 16, 22);
      ctx.fillStyle = '#ff284b';
      ctx.fillRect(sx + 176, 160, 12, 3);
      ctx.fillStyle = '#181420';
      ctx.fillRect(sx + 178, 165, 8, 8);
    }

    // Authentic NYC Green Streetlamp + Green Street Sign (placed cleanly inside block bounds so never clipped!)
    const lampX = sx + 178;
    ctx.fillStyle = '#1a2030';
    ctx.fillRect(lampX - 2, 72, 4, WALK_MIN_Y - 82);
    ctx.fillRect(lampX - 18, 72, 20, 3);
    // Authentic NYC Green Street Sign with crisp white border!
    ctx.fillStyle = '#156e3f';
    ctx.fillRect(lampX - 33, 106, 66, 12);
    ctx.strokeStyle = '#d8f5e5';
    ctx.lineWidth = 1;
    ctx.strokeRect(lampX - 32, 107, 64, 10);
    const streetNames = ['HOWARD ST', 'CROSBY ST', 'SPRING ST', 'MERCER ST'];
    drawPixelText(ctx, streetNames[Math.abs(b) % streetNames.length], lampX, 109, 1, '#ffffff', 'center', null);

    // Glowing Sodium-Vapor Lamp Bulb
    ctx.fillStyle = '#fff3c4';
    ctx.fillRect(lampX - 20, 75, 10, 5);
    lights.push({
      x: lampX - 15,
      y: 78,
      radius: 110,
      color: pal.lampColor,
      intensity: 0.72,
      cone: { spreadX: 95, height: 185 },
      anamorphic: true,
    });

    // Iconic Striped Orange & White ConEd Steam Chimney venting steam right out of SoHo asphalt!
    if (Math.abs(b) % 2 === 0) {
      const stackX = sx + 150;
      const stackY = WALK_MIN_Y - 12;
      for (let s = 0; s < 4; s++) {
        ctx.fillStyle = s % 2 === 0 ? '#ff6a24' : '#f0f4ff';
        ctx.fillRect(stackX, stackY - 32 + s * 8, 10, 8);
      }
      // Rising crisp pixel steam puffs tinted by neon
      for (let i = 0; i < 4; i++) {
        const phase = ((tick * 0.6 + i * 25 + b * 11) % 100) / 100;
        const size = Math.round((8 + phase * 18) / 2) * 2;
        const px = Math.round(stackX + 5 + Math.sin(phase * 6) * 8 - size / 2);
        const py = Math.round(stackY - 36 - phase * 68 - size / 2);
        ctx.fillStyle = `rgba(185, 210, 255, ${(1 - phase) * 0.22})`;
        ctx.fillRect(px + 2, py, size - 4, size);
        ctx.fillRect(px, py + 2, size, size - 4);
      }
    }
  }
}

function drawMoondanceDiner(
  ctx: CanvasRenderingContext2D,
  sx: number,
  tick: number,
  lights: SceneLightAnchor[],
  shopOpen: boolean
): void {
  // Authentic 1985 Chrome Art Deco Moondance Diner (80 Sixth Ave)!
  ctx.fillStyle = '#0c1020';
  ctx.fillRect(sx, 78, 198, WALK_MIN_Y - 92);
  // Ribbed stainless steel siding
  ctx.fillStyle = '#7585a6';
  ctx.fillRect(sx + 4, 96, 190, 96);
  ctx.fillStyle = '#b4c5e6';
  for (let y = 100; y < 188; y += 6) {
    ctx.fillRect(sx + 6, y, 186, 2);
  }
  // Glowing warm diner windows with red vinyl stools!
  ctx.fillStyle = '#ffcb6b';
  ctx.fillRect(sx + 14, 114, 118, 42);
  ctx.fillStyle = '#d62848';
  for (let x = 22; x < 120; x += 22) {
    ctx.fillRect(sx + x, 146, 12, 8);
  }
  // Glowing entrance doorway
  ctx.fillStyle = shopOpen ? '#2cf2ff' : '#28324a';
  ctx.fillRect(sx + 144, 116, 38, 76);
  ctx.fillStyle = '#121a2e';
  ctx.fillRect(sx + 148, 120, 30, 68);
  if (shopOpen) {
    const pulse = Math.floor(tick / 16) % 2 === 0;
    drawPixelText(ctx, 'ENTER', sx + 163, 134, 1, pulse ? '#46ff8a' : '#ffffff', 'center', '#05060f');
    drawPixelText(ctx, 'SHOP', sx + 163, 146, 1, '#ffae34', 'center', '#05060f');
  }
  // Iconic Rooftop MOONDANCE DINER Neon Sign + Crescent Moon!
  ctx.fillStyle = '#090a14';
  ctx.fillRect(sx + 18, 56, 162, 26);
  ctx.strokeStyle = '#ff2e88';
  ctx.lineWidth = 2;
  ctx.strokeRect(sx + 18, 56, 162, 26);
  drawPixelText(ctx, 'MOONDANCE DINER', sx + 99, 65, 1, '#ffae34', 'center', '#3b0920');

  lights.push({
    x: sx + 99,
    y: 70,
    radius: 135,
    color: '#ffae34',
    intensity: 0.8,
    anamorphic: true,
  });
  lights.push({
    x: sx + 163,
    y: 150,
    radius: 90,
    color: '#2cf2ff',
    intensity: 0.65,
  });
}

function drawSpringStreetSubway(
  ctx: CanvasRenderingContext2D,
  cameraX: number,
  tick: number,
  lights: SceneLightAnchor[],
  shopTriggerX: number | null,
  shopVisited: boolean
): void {
  // Authentic NYC Spring St. Subway (6 Train) white ceramic tiles & green terra-cotta mosaic band!
  ctx.fillStyle = '#1c2824';
  ctx.fillRect(0, 0, VIEW_W, WALK_MIN_Y - 12);

  // Tile grid
  const offTile = -(cameraX % 24);
  ctx.fillStyle = '#2b3d37';
  for (let y = 32; y < WALK_MIN_Y - 16; y += 16) {
    for (let x = offTile - 24; x < VIEW_W + 24; x += 24) {
      ctx.fillRect(x, y, 22, 14);
    }
  }

  // Green & White Mosaic Band + SPRING ST signs!
  ctx.fillStyle = '#155939';
  ctx.fillRect(0, 62, VIEW_W, 24);
  ctx.fillStyle = '#6cffab';
  ctx.fillRect(0, 62, VIEW_W, 2);
  ctx.fillRect(0, 84, VIEW_W, 2);

  const colSpacing = 180;
  const firstCol = Math.floor(cameraX / colSpacing) - 1;
  for (let c = firstCol; c <= firstCol + 5; c++) {
    const sx = Math.round(c * colSpacing - cameraX);
    // Mosaic SPRING ST nameplate
    ctx.fillStyle = '#0e291c';
    ctx.fillRect(sx + 32, 65, 108, 18);
    drawPixelText(ctx, 'SPRING ST (6)', sx + 86, 70, 1, '#eafff0', 'center', '#05140d');

    // Iconic $1.50 MIDNIGHT TOKEN BOOTH!
    if (Math.abs(c) % 2 === 1) {
      ctx.fillStyle = '#121d1a';
      ctx.fillRect(sx + 22, 106, 128, 86);
      ctx.fillStyle = '#2d473d';
      ctx.fillRect(sx + 28, 112, 116, 40);
      // Iron grille bars
      ctx.fillStyle = '#0b1210';
      for (let gx = 36; gx < 140; gx += 12) ctx.fillRect(sx + gx, 112, 3, 40);
      drawPixelText(ctx, 'FARE: $1.50', sx + 86, 160, 1, '#ffe55c', 'center', '#050a08');
      drawPixelText(ctx, 'AT MIDNIGHT!', sx + 86, 174, 1, '#ff4d6a', 'center', '#050a08');
    }

    // Shop Newsstand doorway
    if (shopTriggerX && Math.abs(c * colSpacing + 86 - shopTriggerX) < 95 && !shopVisited) {
      ctx.fillStyle = '#2cf2ff';
      ctx.fillRect(sx + 56, 110, 60, 82);
      ctx.fillStyle = '#0b191a';
      ctx.fillRect(sx + 60, 114, 52, 74);
      drawPixelText(ctx, 'NEWS', sx + 86, 130, 1, '#ffe55c', 'center', '#05060f');
      drawPixelText(ctx, 'SHOP', sx + 86, 144, 1, '#46ff8a', 'center', '#05060f');
    }

    // Riveted Forest-Green MTA Steel I-Beam
    ctx.fillStyle = '#133827';
    ctx.fillRect(sx, 0, 18, WALK_MIN_Y - 12);
    ctx.fillStyle = '#286348';
    ctx.fillRect(sx + 3, 0, 4, WALK_MIN_Y - 12);

    // Flickering Sickly-Green Fluorescent Tube!
    const flicker = (tick + c * 31) % 95 < 5 ? 0.25 : 1.0;
    ctx.fillStyle = `rgba(180, 255, 215, ${flicker})`;
    ctx.fillRect(sx + 54, 18, 64, 5);
    lights.push({
      x: sx + 86,
      y: 22,
      radius: 120,
      color: '#56ff9b',
      intensity: 0.72 * flicker,
      cone: { spreadX: 110, height: 195 },
      anamorphic: true,
    });
  }
}

function drawTerminalBarBlock(
  ctx: CanvasRenderingContext2D,
  cameraX: number,
  tick: number,
  lights: SceneLightAnchor[],
  shopTriggerX: number | null,
  shopVisited: boolean
): void {
  // Terminal Bar (Emerald Pub — 308 Spring St) wood paneling, glowing Wurlitzer jukebox, neon beer signs!
  const bayW = 210;
  const first = Math.floor(cameraX / bayW) - 1;
  for (let b = first; b <= first + 4; b++) {
    const sx = Math.round(b * bayW - cameraX);
    ctx.fillStyle = '#241118';
    ctx.fillRect(sx, 20, bayW - 2, WALK_MIN_Y - 34);
    // Warm mahogany wainscoting
    ctx.fillStyle = '#3d1c22';
    ctx.fillRect(sx + 4, 122, bayW - 10, 72);
    ctx.fillStyle = '#57282e';
    ctx.fillRect(sx + 4, 120, bayW - 10, 4);

    // Glowing TERMINAL BAR / SCHAEFER neon window sign
    const signColor = Math.abs(b) % 2 === 0 ? '#ff3864' : '#ffae34';
    ctx.fillStyle = '#0d060a';
    ctx.fillRect(sx + 26, 48, 152, 48);
    ctx.strokeStyle = signColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(sx + 30, 52, 144, 40);
    drawPixelText(
      ctx,
      Math.abs(b) % 2 === 0 ? 'TERMINAL BAR' : '308 SPRING ST',
      sx + 102,
      68,
      1,
      signColor,
      'center',
      '#1a050b'
    );

    lights.push({
      x: sx + 102,
      y: 72,
      radius: 125,
      color: signColor,
      intensity: 0.75,
      anamorphic: true,
    });

    // Wurlitzer 1960s Jukebox (Julie's obsession!)
    if (Math.abs(b) % 2 === 1) {
      const jx = sx + 74;
      ctx.fillStyle = '#1c0f16';
      ctx.fillRect(jx, 126, 48, 66);
      const pulse = tick % 20 < 10 ? '#ff2e88' : '#2cf2ff';
      ctx.strokeStyle = pulse;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(jx + 24, 150, 20, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffe58f';
      ctx.fillRect(jx + 10, 152, 28, 18);
    }

    // Shop Counter Door
    if (shopTriggerX && Math.abs(b * bayW + 102 - shopTriggerX) < 105 && !shopVisited) {
      ctx.fillStyle = '#ffae34';
      ctx.fillRect(sx + 132, 118, 54, 76);
      ctx.fillStyle = '#16090e';
      ctx.fillRect(sx + 136, 122, 46, 68);
      drawPixelText(ctx, 'TOM\'S', sx + 159, 138, 1, '#ffae34', 'center', '#05060f');
      drawPixelText(ctx, 'BAR', sx + 159, 152, 1, '#46ff8a', 'center', '#05060f');
    }
  }
}

function drawClubBerlinInterior(
  ctx: CanvasRenderingContext2D,
  cameraX: number,
  tick: number,
  spotlightX: number,
  lights: SceneLightAnchor[],
  shopTriggerX: number | null,
  shopVisited: boolean
): void {
  // Underground concrete arches + Club Berlin neon + Elevated Spotlight Catwalk with Martin Scorsese's cameo!!
  ctx.fillStyle = '#0e0717';
  ctx.fillRect(0, 0, VIEW_W, WALK_MIN_Y - 12);

  const bayW = 190;
  const first = Math.floor(cameraX / bayW) - 1;
  for (let b = first; b <= first + 4; b++) {
    const sx = Math.round(b * bayW - cameraX);
    ctx.fillStyle = '#190e29';
    ctx.fillRect(sx + 8, 28, bayW - 16, WALK_MIN_Y - 40);
    // Graffiti & punk posters
    ctx.fillStyle = '#ff1f9b';
    ctx.fillRect(sx + 26, 98, 56, 26);
    drawPixelText(ctx, 'MOHAWK', sx + 54, 107, 1, '#090412', 'center', null);

    ctx.fillStyle = '#00f0ff';
    ctx.fillRect(sx + 104, 108, 62, 22);
    drawPixelText(ctx, 'BERLIN', sx + 135, 115, 1, '#090412', 'center', null);

    // Coat Check Shop doorway
    if (shopTriggerX && Math.abs(b * bayW + 95 - shopTriggerX) < 95 && !shopVisited) {
      ctx.fillStyle = '#ff1f9b';
      ctx.fillRect(sx + 66, 118, 60, 74);
      ctx.fillStyle = '#0b0512';
      ctx.fillRect(sx + 70, 122, 52, 66);
      drawPixelText(ctx, 'COAT', sx + 96, 138, 1, '#2cf2ff', 'center', '#05060f');
      drawPixelText(ctx, 'SHOP', sx + 96, 152, 1, '#ffae34', 'center', '#05060f');
    }

    // Strobe ceiling rig
    const strobe = (tick + b * 13) % 24 < 6;
    const strobeCol = Math.abs(b) % 2 === 0 ? '#ff1f9b' : '#00f0ff';
    ctx.fillStyle = strobe ? '#ffffff' : strobeCol;
    ctx.fillRect(sx + 78, 12, 30, 6);
    lights.push({
      x: sx + 93,
      y: 16,
      radius: strobe ? 145 : 90,
      color: strobeCol,
      intensity: strobe ? 0.9 : 0.45,
      anamorphic: strobe,
    });
  }

  // Elevated Spotlight Catwalk with Martin Scorsese's Cameo Silhouette!
  ctx.fillStyle = '#080410';
  ctx.fillRect(0, 32, VIEW_W, 8);
  // Pulsing 8-bit pixel mosh-pit silhouettes bouncing to 185 BPM hardcore punk!
  for (let i = 0; i < 18; i++) {
    const px = Math.round(((i * 42 - cameraX * 0.5) % (VIEW_W + 60) + VIEW_W + 60) % (VIEW_W + 60) - 30);
    const bounce = Math.round(Math.abs(Math.sin(tick * 0.24 + i * 1.3)) * 8);
    ctx.fillStyle = '#0c0516';
    ctx.fillRect(px - 6, 162 - bounce, 12, 12);
    ctx.fillRect(px - 8, 174 - bounce, 16, 26);
    // Spiked punk mohawks in crowd
    if (i % 2 === 0) {
      ctx.fillStyle = i % 4 === 0 ? '#ff1f9b' : '#00f0ff';
      ctx.fillRect(px - 2, 152 - bounce, 4, 10);
      ctx.fillRect(px - 4, 156 - bounce, 8, 4);
    }
  }
  // Sweeping neon club laser beams!
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const laserAng = Math.sin(tick * 0.04) * 150;
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.32)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(90, 34);
  ctx.lineTo(260 + laserAng, 210);
  ctx.moveTo(550, 34);
  ctx.lineTo(380 - laserAng, 210);
  ctx.stroke();
  ctx.restore();

  // Canonical 1985 Club Berlin Cameo: MARTIN SCORSESE'S VIP SPOTLIGHT BOOTH (worldX = 430)!
  const scorseseWorldX = getScorseseCameoX('club_berlin');
  if (scorseseWorldX !== null) {
    const scorseseSX = Math.round(scorseseWorldX - cameraX);
    if (scorseseSX > -130 && scorseseSX < VIEW_W + 130) {
      drawScorseseCameoBooth(ctx, scorseseSX, tick, lights, true);
    }
  }

  // Add sweeping volumetric spotlight cone!
  lights.push({
    x: spotlightX,
    y: 44,
    radius: 175,
    color: '#fff4c2',
    intensity: 0.92,
    cone: { spreadX: 120, height: 270 },
    anamorphic: true,
  });
}

/**
 * 16-BIT SNES MARTIN SCORSESE CAMEO BOOTH
 * Iconic 1985 After Hours director cameo: thick horn-rimmed glasses, bushy eyebrows,
 * trimmed beard, leather jacket & gold cross, leaning furiously over a mirrored glass VIP table
 * with crisp white lines, snorting powder bursts, and screaming rapid-fire Catholic/nihilist rants!
 */
function drawScorseseCameoBooth(
  ctx: CanvasRenderingContext2D,
  cx: number,
  tick: number,
  lights: SceneLightAnchor[],
  isClubBerlin: boolean
): void {
  if (cx < -140 || cx > VIEW_W + 140) return;

  const { phase, cycleT, rantIndex } = getScorsesePhase(tick);
  const boothW = 148;
  const bx = Math.round(cx - boothW / 2);
  const floorY = WALK_MIN_Y - 12; // y = 194

  // 1. Deep Velvet VIP Alcove Backdrop (y = 94..194)
  ctx.fillStyle = '#090510';
  ctx.fillRect(bx - 4, 94, boothW + 8, floorY - 92);
  ctx.fillStyle = '#260717';
  ctx.fillRect(bx, 96, boothW, floorY - 96);
  // Rich crimson velvet curtain folds
  for (let fx = 6; fx < boothW - 8; fx += 16) {
    ctx.fillStyle = '#3f0c23';
    ctx.fillRect(bx + fx, 98, 8, floorY - 98);
    ctx.fillStyle = '#5c1434';
    ctx.fillRect(bx + fx + 2, 98, 2, floorY - 98);
  }
  // Neon alcove border glow
  ctx.strokeStyle = phase === 'epiphany' ? '#2cf2ff' : '#ff2e88';
  ctx.lineWidth = 2;
  ctx.strokeRect(bx, 96, boothW, floorY - 96);

  // Glowing Crimson Neon Crucifix mounted on velvet wall behind Marty!
  const crossX = cx + 44;
  const crossY = 104;
  const crossPulse = phase === 'epiphany' || (tick % 24 < 12);
  ctx.fillStyle = crossPulse ? '#ff2a55' : '#b81d42';
  ctx.fillRect(crossX - 2, crossY, 5, 30);
  ctx.fillRect(crossX - 10, crossY + 8, 21, 5);
  ctx.fillStyle = '#ffd1dc';
  ctx.fillRect(crossX - 1, crossY + 1, 2, 27);
  ctx.fillRect(crossX - 8, crossY + 9, 17, 2);

  // Club Berlin spotlight rig clamped on left side of booth
  if (isClubBerlin) {
    ctx.fillStyle = '#1b2033';
    ctx.fillRect(bx + 8, 108, 18, 12);
    ctx.fillStyle = '#fff5b8';
    ctx.fillRect(bx + 24, 110, 5, 8);
    ctx.fillStyle = '#0d101c';
    ctx.fillRect(bx + 14, 120, 4, 36);
  }

  // 2. 16-Bit Animated Martin Scorsese Figure (behind the mirrored table!)
  const mx = cx - 4;
  const isSnort = phase === 'snort';
  const isEpiphany = phase === 'epiphany';
  const poundOffset = phase === 'sermon' && Math.floor(cycleT / 10) % 2 === 0 ? 2 : 0;
  const snortBob = isSnort ? Math.round(Math.sin(cycleT * 0.7) * 2) : 0;
  const headX = mx + (isSnort ? -6 : 0);
  const headY = (isSnort ? 137 + snortBob : isEpiphany ? 114 : 118 + poundOffset);

  // Torso (black 1985 leather jacket + open white shirt + tiny gold crucifix!)
  ctx.fillStyle = '#07080f';
  ctx.fillRect(mx - 17, headY + 16, 34, 32);
  ctx.fillStyle = '#1d2130'; // Leather jacket
  ctx.fillRect(mx - 15, headY + 17, 30, 30);
  ctx.fillStyle = '#363e59'; // Leather lapel sheen
  ctx.fillRect(mx - 12, headY + 18, 5, 16);
  ctx.fillRect(mx + 7, headY + 18, 5, 16);
  ctx.fillStyle = '#e8ecf7'; // White open-collar shirt V
  ctx.fillRect(mx - 5, headY + 17, 10, 14);
  ctx.fillStyle = '#ffcf48'; // Gold cross pendant on chest
  ctx.fillRect(mx - 1, headY + 22, 2, 7);
  ctx.fillRect(mx - 3, headY + 24, 6, 2);

  // Manic animated arms!
  if (isSnort) {
    // Both elbows planted on the table, right hand gripping rolled bill near nose!
    ctx.fillStyle = '#1d2130';
    ctx.fillRect(mx - 22, 148, 10, 12);
    ctx.fillRect(mx + 8, 148, 10, 12);
    ctx.fillStyle = '#f2be96';
    ctx.fillRect(headX + 6, headY + 11, 5, 5);
    ctx.fillStyle = '#46ff8a'; // Rolled $20 bill!
    ctx.fillRect(headX + 4, headY + 13, 3, 6);
  } else if (isEpiphany) {
    // Preacher arms thrown skyward!
    const wave = Math.round(Math.sin(tick * 0.5) * 2);
    ctx.fillStyle = '#1d2130';
    ctx.fillRect(mx - 26, headY + 4 + wave, 11, 16);
    ctx.fillRect(mx + 15, headY + 4 - wave, 11, 16);
    ctx.fillStyle = '#f2be96'; // Hands raised
    ctx.fillRect(mx - 26, headY - 2 + wave, 7, 7);
    ctx.fillRect(mx + 19, headY - 2 - wave, 7, 7);
  } else {
    // Sermon: left fist pounding the glass table, right hand gesturing wildly at the neon cross!
    const gesture = Math.round(Math.sin(tick * 0.45) * 3);
    ctx.fillStyle = '#1d2130';
    ctx.fillRect(mx - 22, 146 + poundOffset, 9, 12);
    ctx.fillStyle = '#f2be96';
    ctx.fillRect(mx - 23, 154 + poundOffset, 8, 6); // Fist slamming glass table!
    ctx.fillStyle = '#1d2130';
    ctx.fillRect(mx + 13, headY + 10 + gesture, 12, 10);
    ctx.fillStyle = '#f2be96';
    ctx.fillRect(mx + 23, headY + 6 + gesture, 7, 7); // Pointing finger!
  }

  // Head with crisp dark outline, slicked hair, iconic bushy eyebrows, thick horn-rimmed glasses & beard!
  ctx.fillStyle = '#07080f';
  ctx.fillRect(headX - 10, headY - 2, 20, 20);
  // Face skin
  ctx.fillStyle = '#f2be96';
  ctx.fillRect(headX - 8, headY + 2, 16, 14);
  ctx.fillStyle = '#d99a72';
  ctx.fillRect(headX + 4, headY + 3, 4, 12);
  // Slicked-back 1985 dark hair
  ctx.fillStyle = '#1a141d';
  ctx.fillRect(headX - 9, headY - 1, 18, 6);
  ctx.fillRect(headX - 10, headY + 2, 3, 7);
  ctx.fillRect(headX + 7, headY + 2, 3, 7);
  ctx.fillStyle = '#3b2e42';
  ctx.fillRect(headX - 6, headY, 10, 2);
  // Iconic HUGE bushy Scorsese eyebrows (raised high when screaming!)
  const browY = isEpiphany ? headY + 4 : headY + 5;
  ctx.fillStyle = '#120d14';
  ctx.fillRect(headX - 7, browY, 6, 2);
  ctx.fillRect(headX + 1, browY, 6, 2);
  // Iconic Thick Black Horn-Rimmed Glasses with blazing cyan/white epiphany flash!
  ctx.fillStyle = '#08080e';
  ctx.fillRect(headX - 8, headY + 7, 7, 5);
  ctx.fillRect(headX + 1, headY + 7, 7, 5);
  ctx.fillRect(headX - 1, headY + 8, 2, 2); // Bridge
  ctx.fillStyle = isEpiphany ? '#ffffff' : '#7ef8ff';
  ctx.fillRect(headX - 6, headY + 8, 4, 3);
  ctx.fillRect(headX + 3, headY + 8, 4, 3);
  if (!isEpiphany) {
    ctx.fillStyle = '#111524';
    ctx.fillRect(headX - 4, headY + 9, 2, 2);
    ctx.fillRect(headX + 4, headY + 9, 2, 2);
  }
  // Trimmed dark beard + manic screaming mouth + subtle white powder smudge on mustache after snort!
  ctx.fillStyle = '#211924';
  ctx.fillRect(headX - 7, headY + 13, 14, 5);
  if (!isSnort && (tick % 10 < 7 || isEpiphany)) {
    // Open screaming mouth!
    ctx.fillStyle = '#8c1028';
    ctx.fillRect(headX - 4, headY + 14, 8, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(headX - 3, headY + 14, 6, 1);
  }
  if (!isSnort) {
    // Tiny white powder dust right under his nose!
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(headX - 2, headY + 12, 4, 1);
  }

  // 3. Mirrored Glass VIP Table (foreground of booth, y = 158..194)
  const tableW = 104;
  const tx = Math.round(cx - tableW / 2);
  const tableShake = poundOffset > 0 ? 1 : 0;
  const ty = 158 + tableShake;
  // Brass table base & velvet rope stanchions
  ctx.fillStyle = '#2d2138';
  ctx.fillRect(tx + 12, ty + 14, 6, floorY - (ty + 14));
  ctx.fillRect(tx + tableW - 18, ty + 14, 6, floorY - (ty + 14));
  ctx.fillStyle = '#b88928';
  ctx.fillRect(bx + 2, 162, 5, floorY - 162);
  ctx.fillRect(bx + boothW - 7, 162, 5, floorY - 162);
  // Table outer dark rim & mirrored glass top
  ctx.fillStyle = '#090c18';
  ctx.fillRect(tx - 2, ty - 2, tableW + 4, 18);
  ctx.fillStyle = '#1f2b45';
  ctx.fillRect(tx, ty + 10, tableW, 5);
  ctx.fillStyle = '#79c2eb'; // Glass mirror surface
  ctx.fillRect(tx, ty, tableW, 11);
  ctx.fillStyle = '#c4ecff'; // Diagonal mirror sheen
  ctx.fillRect(tx + 8, ty + 1, 18, 9);
  ctx.fillRect(tx + 66, ty + 1, 14, 9);

  // Crisp White Powder Lines on the Mirror (visibly snorted away during 'snort' phase & racked fresh after!)
  const snortProgress = isSnort ? cycleT / 45 : 0;
  ctx.fillStyle = '#ffffff';
  const rail1W = Math.max(0, Math.round(18 * (1 - snortProgress)));
  if (rail1W > 1) ctx.fillRect(tx + 24, ty + 3, rail1W, 2);
  ctx.fillRect(tx + 22, ty + 7, 20, 2);
  ctx.fillRect(tx + 48, ty + 4, 16, 2);
  ctx.fillRect(tx + 50, ty + 8, 12, 2);
  // Espresso cup & rolled bill resting on right end of glass table
  if (!isSnort) {
    ctx.fillStyle = '#46ff8a';
    ctx.fillRect(tx + 72, ty + 5, 9, 3);
  }
  ctx.fillStyle = '#f5f0e1';
  ctx.fillRect(tx + 86, ty - 3, 8, 8);
  ctx.fillStyle = '#4a2618';
  ctx.fillRect(tx + 88, ty - 2, 4, 2);

  // Crisp gold/pink VIP plaque mounted cleanly on front of table
  ctx.fillStyle = '#0a0612';
  ctx.fillRect(cx - 46, ty + 16, 92, 13);
  ctx.strokeStyle = '#ffae34';
  ctx.lineWidth = 1;
  ctx.strokeRect(cx - 46, ty + 16, 92, 13);
  drawPixelText(
    ctx,
    isClubBerlin ? 'MARTY VIP 35MM' : 'SCORSESE VIP',
    cx,
    ty + 19,
    1,
    '#ffae34',
    'center',
    null
  );

  // Animated Flying White Powder Cloud Particles bursting off the mirror!
  if (isSnort || (isEpiphany && cycleT < 62)) {
    for (let i = 0; i < 9; i++) {
      const pPhase = ((tick * 1.4 + i * 11) % 24) / 24;
      const px = Math.round(cx - 14 + Math.sin(i * 2.1 + tick * 0.2) * (10 + pPhase * 22));
      const py = Math.round(ty - pPhase * 28);
      ctx.fillStyle = `rgba(255, 255, 255, ${(1 - pPhase) * 0.92})`;
      const sz = pPhase < 0.5 ? 3 : 2;
      ctx.fillRect(px, py, sz, sz);
    }
  }

  // Dramatic red crucifix + mirrored table glow into the Akira lighting pass!
  lights.push({
    x: crossX,
    y: crossY + 12,
    radius: 105,
    color: '#ff2854',
    intensity: crossPulse ? 0.78 : 0.45,
    anamorphic: true,
  });
  lights.push({
    x: cx,
    y: ty + 4,
    radius: isEpiphany ? 130 : 88,
    color: isEpiphany ? '#2cf2ff' : '#ffae34',
    intensity: isEpiphany ? 0.85 : 0.52,
  });

  // 4. Unmistakable Screaming Comic Speech Bubble cleanly BELOW the GOAL HUD bar (y = 58..92)!
  if (cx > 24 && cx < VIEW_W - 24) {
    const bubbleW = 256;
    const bubbleH = 34;
    const bubbleX = Math.max(10, Math.min(VIEW_W - bubbleW - 10, Math.round(cx - bubbleW / 2)));
    const bubbleY = 58;
    const borderCol = isSnort ? '#ffffff' : isEpiphany ? '#2cf2ff' : '#ff2e88';

    ctx.fillStyle = 'rgba(8, 5, 16, 0.94)';
    ctx.fillRect(bubbleX, bubbleY, bubbleW, bubbleH);
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 2;
    ctx.strokeRect(bubbleX, bubbleY, bubbleW, bubbleH);

    // Comic pointer tail straight down toward Marty
    const tailX = Math.max(bubbleX + 12, Math.min(bubbleX + bubbleW - 12, cx));
    ctx.fillStyle = 'rgba(8, 5, 16, 0.94)';
    ctx.beginPath();
    ctx.moveTo(tailX - 6, bubbleY + bubbleH - 1);
    ctx.lineTo(tailX + 6, bubbleY + bubbleH - 1);
    ctx.lineTo(tailX, bubbleY + bubbleH + 7);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.beginPath();
    ctx.moveTo(tailX - 6, bubbleY + bubbleH);
    ctx.lineTo(tailX, bubbleY + bubbleH + 7);
    ctx.lineTo(tailX + 6, bubbleY + bubbleH);
    ctx.stroke();

    const header = isSnort ? 'MARTY SCORSESE: *SNIIIIFF!!*' : 'MARTY SCORSESE (SCREAMING):';
    drawPixelText(ctx, header, bubbleX + 8, bubbleY + 4, 1, isSnort ? '#2cf2ff' : '#ffae34', 'left', null);
    const line = isSnort
      ? 'OH GOD... ROLL CAMERA... HERE IT COMES!!'
      : SCORSESE_RANTS[rantIndex];
    drawWrappedPixelText(ctx, line, bubbleX + 8, bubbleY + 14, bubbleW - 16, 1, '#ffffff', 9);
  }
}

function drawPixelDither(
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
    const off = (Math.floor((yy - y) / step) % 2) * step;
    for (let xx = x + off; xx < x + w; xx += step * 2) {
      ctx.fillRect(xx, yy, step, step);
    }
  }
}
