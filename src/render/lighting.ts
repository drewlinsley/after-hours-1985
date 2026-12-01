import { VIEW_H, VIEW_W, WALK_MIN_Y } from '../game/constants';
import type { Fighter, LightTrailPoint, StageDef, VehicleHazard } from '../game/types';
import type { SceneLightAnchor } from './backgrounds';
import { drawFighter } from './characterArt';
import { STAGE_PALETTES } from './palette';

export class AkiraLightingPipeline {
  private lightCanvas: HTMLCanvasElement;
  private lightCtx: CanvasRenderingContext2D;
  private rainSeeds: Array<{ x: number; y: number; speed: number; len: number; layer: number }> = [];

  constructor() {
    this.lightCanvas = document.createElement('canvas');
    this.lightCanvas.width = VIEW_W;
    this.lightCanvas.height = VIEW_H;
    const ctx = this.lightCanvas.getContext('2d');
    if (!ctx) throw new Error('Unable to initialize Akira lightmap canvas');
    this.lightCtx = ctx;

    // Pre-generate deterministic multi-depth rain drops
    for (let i = 0; i < 120; i++) {
      const layer = i < 55 ? 0 : i < 100 ? 1 : 2;
      this.rainSeeds.push({
        x: (i * 97) % VIEW_W,
        y: (i * 53) % VIEW_H,
        speed: layer === 0 ? 7 : layer === 1 ? 11 : 16,
        len: layer === 0 ? 10 : layer === 1 ? 17 : 26,
        layer,
      });
    }
  }

  /**
   * Pass 2: Wet-Asphalt Mirror Reflections of Neon Signs & Fighters on rain-slicked SoHo cobblestones!
   */
  public drawWetReflections(
    ctx: CanvasRenderingContext2D,
    stage: StageDef,
    fighters: Fighter[],
    lights: SceneLightAnchor[],
    cameraX: number,
    tick: number
  ): void {
    const wetness = stage.theme === 'club_berlin' ? 0.34 : Math.max(0.32, stage.rainIntensity * 0.56);

    ctx.save();
    // Clip strictly to the street floor plane
    ctx.beginPath();
    ctx.rect(0, WALK_MIN_Y - 10, VIEW_W, VIEW_H - WALK_MIN_Y + 10);
    ctx.clip();

    // Richer Akira Neo-Tokyo wet-asphalt neon reflections!
    ctx.globalCompositeOperation = 'lighter';
    for (const l of lights) {
      const reflY = WALK_MIN_Y + Math.max(6, (WALK_MIN_Y - l.y) * 0.52);
      const wave = Math.sin(tick * 0.08 + l.x * 0.05) * 4;
      const g = ctx.createRadialGradient(l.x + wave, reflY, 2, l.x, reflY, l.radius * 0.84);
      g.addColorStop(0, hexWithAlpha(l.color, wetness * l.intensity * 0.92));
      g.addColorStop(0.55, hexWithAlpha(l.color, wetness * l.intensity * 0.36));
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(l.x + wave, reflY, l.radius * 0.58, l.radius * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Horizontal wet-puddle shimmer streaks
      ctx.fillStyle = hexWithAlpha(l.color, wetness * l.intensity * 0.5);
      for (let s = 0; s < 5; s++) {
        const sy = reflY - 14 + s * 8;
        const sw = 32 - s * 4 + Math.sin(tick * 0.14 + s * 2 + l.x) * 9;
        ctx.fillRect(l.x - sw * 0.5 + Math.sin(tick * 0.1 + s) * 3, sy, sw, 2);
      }
    }

    // Subtle inverted mirror silhouettes of characters in the wet street!
    ctx.globalCompositeOperation = 'source-over';
    for (const f of fighters) {
      const sx = f.x - cameraX;
      if (sx < -60 || sx > VIEW_W + 60) continue;
      ctx.save();
      ctx.globalAlpha = wetness * 0.42;
      ctx.translate(0, f.y * 2 + 2);
      ctx.scale(1, -0.46);
      drawFighter(ctx, f, sx, f.y, '#ffffff', true);
      ctx.restore();
    }

    ctx.restore();
  }

  /**
   * Passes 4 & 5: Offscreen Dynamic Multiply Shadow Map + Volumetric Headlight/Lamp/Spotlight Cones +
   * Akira Red Taillight Light-Ribbons + Additive Halation Bloom & Anamorphic Flares!
   */
  public compositeDynamicLighting(
    ctx: CanvasRenderingContext2D,
    stage: StageDef,
    lights: SceneLightAnchor[],
    hazards: VehicleHazard[],
    lightTrails: LightTrailPoint[],
    cameraX: number,
    tick: number,
    windowMurderFlash: number,
    bloomEnabled: boolean
  ): void {
    const pal = STAGE_PALETTES[stage.theme];
    const lctx = this.lightCtx;

    // 1. Fill offscreen lightmap with rich midnight cyan-indigo shadow
    lctx.globalCompositeOperation = 'source-over';
    lctx.fillStyle = pal.ambientShadow;
    lctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // 2. Carve warm/neon pools into lightmap
    lctx.globalCompositeOperation = 'lighter';
    for (const l of lights) {
      const g = lctx.createRadialGradient(l.x, l.y, 4, l.x, l.y, l.radius);
      g.addColorStop(0, hexWithAlpha(l.color, 0.85 * l.intensity));
      g.addColorStop(0.5, hexWithAlpha(l.color, 0.35 * l.intensity));
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(l.x, l.y, l.radius, 0, Math.PI * 2);
      lctx.fill();

      if (l.cone) {
        const cg = lctx.createLinearGradient(l.x, l.y, l.x, l.y + l.cone.height);
        cg.addColorStop(0, hexWithAlpha(l.color, 0.72 * l.intensity));
        cg.addColorStop(1, 'rgba(0,0,0,0)');
        lctx.fillStyle = cg;
        lctx.beginPath();
        lctx.moveTo(l.x - 10, l.y);
        lctx.lineTo(l.x + 10, l.y);
        lctx.lineTo(l.x + l.cone.spreadX, l.y + l.cone.height);
        lctx.lineTo(l.x - l.cone.spreadX, l.y + l.cone.height);
        lctx.closePath();
        lctx.fill();
      }
    }

    // Vehicle volumetric headlights carving through darkness!
    for (const h of hazards) {
      if (!h.active || (h.kind !== 'checker_cab' && h.kind !== 'mister_softee')) continue;
      const hx = h.x - cameraX + h.facing * (h.width * 0.48);
      const hy = h.y - 22;
      const beamLen = 230;
      const bg = lctx.createLinearGradient(hx, hy, hx + h.facing * beamLen, hy);
      bg.addColorStop(0, 'rgba(255, 248, 200, 0.95)');
      bg.addColorStop(0.6, 'rgba(255, 224, 140, 0.45)');
      bg.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = bg;
      lctx.beginPath();
      lctx.moveTo(hx, hy - 7);
      lctx.lineTo(hx + h.facing * beamLen, hy - 54);
      lctx.lineTo(hx + h.facing * beamLen, hy + 46);
      lctx.lineTo(hx, hy + 7);
      lctx.closePath();
      lctx.fill();
    }

    // Apply multiply shadow map onto main canvas!
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(this.lightCanvas, 0, 0);
    ctx.restore();

    if (!bloomEnabled) return;

    // 3. Additive Volumetric Cones, Halation Bloom & Horizontal Anamorphic Flares (Akira Cel Magic!)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const l of lights) {
      if (l.cone) {
        const cg = ctx.createLinearGradient(l.x, l.y, l.x, l.y + l.cone.height);
        cg.addColorStop(0, hexWithAlpha(l.color, 0.34 * l.intensity));
        cg.addColorStop(0.7, hexWithAlpha(l.color, 0.11 * l.intensity));
        cg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.moveTo(l.x - 10, l.y);
        ctx.lineTo(l.x + 10, l.y);
        ctx.lineTo(l.x + l.cone.spreadX * 0.92, l.y + l.cone.height);
        ctx.lineTo(l.x - l.cone.spreadX * 0.92, l.y + l.cone.height);
        ctx.closePath();
        ctx.fill();
      }

      // Richer Akira radial halation glow
      const halo = ctx.createRadialGradient(l.x, l.y, 1, l.x, l.y, l.radius * 0.68);
      halo.addColorStop(0, hexWithAlpha(l.color, 0.38 * l.intensity));
      halo.addColorStop(0.55, hexWithAlpha(l.color, 0.12 * l.intensity));
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(l.x, l.y, l.radius * 0.68, 0, Math.PI * 2);
      ctx.fill();

      // Intense Anamorphic horizontal streak (classic 1988 Akira cinematography!)
      if (l.anamorphic) {
        const streakW = l.radius * 1.25;
        const sg = ctx.createLinearGradient(l.x - streakW, l.y, l.x + streakW, l.y);
        sg.addColorStop(0, 'rgba(0,0,0,0)');
        sg.addColorStop(0.5, hexWithAlpha(l.color, 0.48 * l.intensity));
        sg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sg;
        ctx.fillRect(l.x - streakW, l.y - 2, streakW * 2, 4);
      }
    }

    // Additive volumetric headlight beams on active vehicles!
    for (const h of hazards) {
      if (!h.active || (h.kind !== 'checker_cab' && h.kind !== 'mister_softee')) continue;
      const hx = h.x - cameraX + h.facing * (h.width * 0.48);
      const hy = h.y - 22;
      const beamLen = 210;
      const bg = ctx.createLinearGradient(hx, hy, hx + h.facing * beamLen, hy);
      bg.addColorStop(0, 'rgba(255, 248, 200, 0.48)');
      bg.addColorStop(0.55, 'rgba(255, 224, 140, 0.14)');
      bg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(hx, hy - 6);
      ctx.lineTo(hx + h.facing * beamLen, hy - 48);
      ctx.lineTo(hx + h.facing * beamLen, hy + 40);
      ctx.lineTo(hx, hy + 6);
      ctx.closePath();
      ctx.fill();
    }

    // SIGNATURE AKIRA RED TAILLIGHT & NEON DASH RIBBON TRAILS!!
    if (lightTrails.length > 1) {
      for (let i = 0; i < lightTrails.length; i++) {
        const pt = lightTrails[i];
        const sx = pt.x - cameraX;
        const sy = pt.y - pt.z;
        const prev = i > 0 ? lightTrails[i - 1] : null;

        if (prev && prev.color === pt.color && Math.hypot(prev.x - pt.x, prev.y - pt.y) < 38) {
          ctx.strokeStyle = hexWithAlpha(pt.color, pt.alpha * 0.85);
          ctx.lineWidth = pt.width;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(prev.x - cameraX, prev.y - prev.z);
          ctx.lineTo(sx, sy);
          ctx.stroke();

          ctx.strokeStyle = `rgba(255,255,255,${pt.alpha * 0.65})`;
          ctx.lineWidth = Math.max(1.5, pt.width * 0.32);
          ctx.beginPath();
          ctx.moveTo(prev.x - cameraX, prev.y - prev.z);
          ctx.lineTo(sx, sy);
          ctx.stroke();
        } else {
          ctx.fillStyle = hexWithAlpha(pt.color, pt.alpha * 0.7);
          ctx.beginPath();
          ctx.arc(sx, sy, pt.width * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Stage 4 Window Murder blood-red shock flash!
    if (windowMurderFlash > 0.02) {
      ctx.fillStyle = `rgba(255, 20, 36, ${windowMurderFlash * 0.35})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }

    // Subtle atmospheric street haze
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = pal.fogColor;
    ctx.fillRect(0, WALK_MIN_Y - 36, VIEW_W, 42);

    ctx.restore();
  }

  /**
   * Pass 6: Multi-Depth Parallax Driving Rain + Puddle Splash Ripples!
   */
  public drawAtmosphericRain(
    ctx: CanvasRenderingContext2D,
    intensity: number,
    cameraX: number,
    tick: number
  ): void {
    if (intensity <= 0.05) return;
    const activeCount = Math.floor(this.rainSeeds.length * intensity);

    ctx.save();
    for (let i = 0; i < activeCount; i++) {
      const r = this.rainSeeds[i];
      const rx = ((r.x - cameraX * (0.4 + r.layer * 0.35) - tick * (2.2 + r.layer)) % VIEW_W + VIEW_W) % VIEW_W;
      const ry = (r.y + tick * r.speed) % VIEW_H;

      ctx.strokeStyle =
        r.layer === 2
          ? 'rgba(170, 226, 255, 0.38)'
          : r.layer === 1
          ? 'rgba(145, 205, 255, 0.24)'
          : 'rgba(130, 175, 235, 0.14)';
      ctx.lineWidth = r.layer === 2 ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - r.len * 0.22, ry + r.len);
      ctx.stroke();

      // Puddle ripple rings on wet asphalt!
      if (r.layer === 1 && ry > WALK_MIN_Y + 8 && ry < VIEW_H - 10 && i % 5 === 0) {
        const ringPhase = ((tick + i * 7) % 18) / 18;
        ctx.strokeStyle = `rgba(175, 225, 255, ${(1 - ringPhase) * 0.28})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(rx, ry, 2 + ringPhase * 9, 1 + ringPhase * 3.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

export function hexWithAlpha(hex: string, alpha: number): string {
  const clamped = Math.max(0, Math.min(1, alpha));
  if (!hex.startsWith('#') || (hex.length !== 7 && hex.length !== 4)) {
    return `rgba(255,255,255,${clamped.toFixed(3)})`;
  }
  let r = 255;
  let g = 255;
  let b = 255;
  if (hex.length === 7) {
    r = parseInt(hex.slice(1, 3), 16);
    g = parseInt(hex.slice(3, 5), 16);
    b = parseInt(hex.slice(5, 7), 16);
  } else {
    r = parseInt(hex[1] + hex[1], 16);
    g = parseInt(hex[2] + hex[2], 16);
    b = parseInt(hex[3] + hex[3], 16);
  }
  return `rgba(${r},${g},${b},${clamped.toFixed(3)})`;
}
