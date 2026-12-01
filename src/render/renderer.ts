import { getComboHeatLevel, VIEW_H, VIEW_W } from '../game/constants';
import type { GameEngine } from '../game/engine';
import { drawStageBackground } from './backgrounds';
import { drawBedroomArena } from './bedroomRenderer';
import { drawFighter, drawProp, drawVehicleHazard } from './characterArt';
import {
  drawCharSelectScreen,
  drawCutsceneScreen,
  drawEgoChoiceScreen,
  drawEndingOrGameOverScreen,
  drawPrologueTypingScreen,
  drawShopScreen,
  drawTitleScreen,
} from './cutsceneArt';
import { drawFinaleStage } from './finaleRenderer';
import { drawArcadeHUD, drawWorldOverlays } from './hud';
import { AkiraLightingPipeline } from './lighting';
import { STAGE_PALETTES } from './palette';

export class GameRenderer {
  private ctx: CanvasRenderingContext2D;
  private lighting: AkiraLightingPipeline;
  public bloomEnabled = true;

  constructor(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas context unavailable');
    this.ctx = ctx;
    this.ctx.imageSmoothingEnabled = false;
    this.lighting = new AkiraLightingPipeline();
  }

  public render(engine: GameEngine): void {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    switch (engine.mode) {
      case 'TITLE':
        drawTitleScreen(ctx, engine);
        return;
      case 'CHAR_SELECT':
        drawCharSelectScreen(ctx, engine);
        return;
      case 'PROLOGUE_TYPING':
        drawPrologueTypingScreen(ctx, engine);
        return;
      case 'CUTSCENE':
        drawCutsceneScreen(ctx, engine);
        return;
      case 'EGO_CHOICE':
        drawEgoChoiceScreen(ctx, engine);
        return;
      case 'CONTINUE':
      case 'GAME_OVER':
      case 'ENDING':
        drawEndingOrGameOverScreen(ctx, engine);
        return;
      case 'FINALE': {
        ctx.save();
        if (engine.screenShake > 0.3) {
          ctx.translate(
            Math.round((Math.random() - 0.5) * engine.screenShake * 2),
            Math.round((Math.random() - 0.5) * engine.screenShake * 2)
          );
        }
        drawFinaleStage(ctx, engine);
        drawWorldOverlays(ctx, engine, 0);
        ctx.restore();
        drawArcadeHUD(ctx, engine);
        return;
      }
      case 'PLAYING':
      case 'SHOP':
      case 'STAGE_CLEAR':
        this.renderActiveGameplay(ctx, engine);
        if (engine.mode === 'SHOP') {
          drawShopScreen(ctx, engine);
        }
        return;
    }
  }

  private renderActiveGameplay(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    const stage = engine.currentStage;
    const pal = STAGE_PALETTES[stage.theme];
    const camX = Math.round(engine.cameraX);

    ctx.save();
    if (engine.screenShake > 0.3) {
      ctx.translate(
        Math.round((Math.random() - 0.5) * engine.screenShake * 2),
        Math.round((Math.random() - 0.5) * engine.screenShake * 2)
      );
    }

    // Pass 1: Playable Bedroom Horror Interior OR Authentic 1985 NYC / SoHo Street Architecture
    const inBedroom = engine.monsterAmbush !== null;
    const lights = inBedroom
      ? drawBedroomArena(ctx, engine)
      : drawStageBackground(
          ctx,
          stage,
          camX,
          engine.tick,
          engine.windowMurderFlash,
          engine.spotlightX,
          engine.shopVisited
        );

    // Add dynamic glowing anchors for burning barrels, Hadouken fireballs, Power Moves & Heated-Up Players!
    const heatLevel = getComboHeatLevel(engine.comboHits);
    for (const p of engine.props) {
      if (p.kind === 'flame_barrel') {
        lights.push({
          x: p.x - camX,
          y: p.y - 36,
          radius: 120,
          color: '#ff6e24',
          intensity: 0.85 + Math.sin(engine.tick * 0.35 + p.x) * 0.12,
        });
      } else if (p.kind === 'hadouken_orb') {
        lights.push({
          x: p.x - camX,
          y: p.y - p.z,
          radius: 135,
          color: '#2cf2ff',
          intensity: 1.0,
          anamorphic: true,
        });
      }
    }
    for (const f of engine.fighters) {
      if (f.state === 'special' || f.state === 'hadouken' || f.state === 'shoryuken' || f.state === 'tatsumaki') {
        lights.push({
          x: f.x - camX,
          y: f.y - f.z - 36,
          radius: 165,
          color: f.state === 'shoryuken' ? '#ffae34' : f.state === 'tatsumaki' ? '#ff2e88' : '#2cf2ff',
          intensity: 1.0,
          anamorphic: true,
        });
      } else if (f.archetype.startsWith('monster_')) {
        lights.push({
          x: f.x - camX,
          y: f.y - f.z - 52,
          radius: f.state === 'windup' ? 210 : 145,
          color: f.state === 'windup' ? '#ff1744' : '#d938ff',
          intensity: f.state === 'windup' ? 1.0 : 0.72,
          anamorphic: true,
        });
      } else if (f.team === 'player' && heatLevel > 0) {
        lights.push({
          x: f.x - camX,
          y: f.y - f.z - 32,
          radius: 85 + heatLevel * 22,
          color: heatLevel === 3 ? '#2cf2ff' : heatLevel === 2 ? '#ff2e88' : '#ffae34',
          intensity: 0.45 + heatLevel * 0.16,
          anamorphic: heatLevel >= 2,
        });
      }
    }

    // Pass 2: Wet-Asphalt Mirror Reflections of Neon Signs & Fighters (outdoor streets only)
    if (!inBedroom) {
      this.lighting.drawWetReflections(ctx, stage, engine.fighters, lights, camX, engine.tick);
    }

    // Pass 3: Ground Shadows + Y-Depth-Sorted Fighters, Props & Vehicles
    const renderList: Array<{ y: number; draw: () => void }> = [];

    for (const f of engine.fighters) {
      const sx = f.x - camX;
      if (sx < -90 || sx > VIEW_W + 90) continue;
      renderList.push({
        y: f.y,
        draw: () => {
          // Elliptical ground shadow that shrinks slightly as fighter jumps!
          const shadowScale = Math.max(0.45, 1 - f.z / 130);
          ctx.fillStyle = 'rgba(4, 5, 12, 0.55)';
          ctx.beginPath();
          ctx.ellipse(Math.round(sx), Math.round(f.y + 2), 18 * shadowScale, 6 * shadowScale, 0, 0, Math.PI * 2);
          ctx.fill();
          // During the romantic bedroom intro (transformTimer > 32), render her human disguise beside the bed!
          if (inBedroom && f.archetype.startsWith('monster_') && (engine.monsterAmbush?.transformTimer ?? 0) > 32) {
            const humanArch =
              f.archetype === 'monster_kiki'
                ? 'kiki'
                : f.archetype === 'monster_julie'
                ? 'boss_julie'
                : f.archetype === 'monster_punk'
                ? 'boss_mohawk_queen'
                : f.archetype === 'monster_gail'
                ? 'boss_gail'
                : 'boss_julie';
            const disguise = { ...f, archetype: humanArch } as typeof f;
            drawFighter(ctx, disguise, sx, f.y, '#ff77b7', false, 0);
          } else {
            drawFighter(ctx, f, sx, f.y, pal.rimTint, false, f.team === 'player' ? heatLevel : 0);
          }
        },
      });
    }

    for (const p of engine.props) {
      if (inBedroom && !p.thrown) continue;
      const sx = p.x - camX;
      if (sx < -60 || sx > VIEW_W + 60) continue;
      renderList.push({
        y: p.y,
        draw: () => {
          ctx.fillStyle = 'rgba(4, 5, 12, 0.45)';
          ctx.beginPath();
          ctx.ellipse(Math.round(sx), Math.round(p.y + 1), 10, 4, 0, 0, Math.PI * 2);
          ctx.fill();
          drawProp(ctx, p, sx, p.y);
        },
      });
    }

    for (const h of engine.hazards) {
      const sx = h.x - camX;
      renderList.push({
        y: h.y,
        draw: () => {
          drawVehicleHazard(ctx, h, sx, h.y, engine.tick);
        },
      });
    }

    renderList.sort((a, b) => a.y - b.y);
    for (const item of renderList) item.draw();

    // Particles (hit sparks, plaster bagel shards, steam, shockwave rings!)
    for (const pt of engine.particles) {
      const sx = pt.x - camX;
      const sy = pt.y - pt.z;
      ctx.save();
      ctx.globalAlpha = pt.alpha;
      if (pt.kind === 'ring') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(sx, sy, pt.size, pt.size * 0.48, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (pt.kind === 'smoke') {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(sx, sy, pt.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        if (pt.kind === 'spark') ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(sx - pt.size / 2), Math.round(sy - pt.size / 2), pt.size, pt.size);
      }
      ctx.restore();
    }

    // Passes 4 & 5: Akira Dynamic Shadow Map + Volumetric Cones + Red Taillight Ribbons + Anamorphic Bloom!
    this.lighting.compositeDynamicLighting(
      ctx,
      stage,
      lights,
      engine.hazards,
      engine.lightTrails,
      camX,
      engine.tick,
      engine.windowMurderFlash,
      this.bloomEnabled
    );

    // Crimson-Violet Nightmare Wash during a CYOA Seduction Super-Monster Fight!
    if (engine.monsterAmbush) {
      ctx.save();
      const pulse = 0.16 + Math.sin(engine.tick * 0.12) * 0.06;
      ctx.fillStyle = `rgba(110, 6, 38, ${pulse.toFixed(3)})`;
      ctx.fillRect(0, 44, VIEW_W, VIEW_H - 44);
      ctx.restore();
    }

    // Subtle Psychedelic Fever Dream Shimmer Overlay!
    if (engine.feverDream) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const huePulse = 0.065 + Math.sin(engine.tick * 0.045) * 0.035;
      const feverGrad = ctx.createLinearGradient(0, 44, VIEW_W, VIEW_H);
      feverGrad.addColorStop(0, `rgba(255, 46, 155, ${huePulse.toFixed(3)})`);
      feverGrad.addColorStop(0.5, `rgba(140, 40, 255, ${(huePulse * 0.72).toFixed(3)})`);
      feverGrad.addColorStop(1, `rgba(44, 242, 255, ${huePulse.toFixed(3)})`);
      ctx.fillStyle = feverGrad;
      ctx.fillRect(0, 44, VIEW_W, VIEW_H - 44);
      ctx.restore();
    }

    // Pass 6: Multi-Depth Atmospheric Rain & Puddle Ripples (outdoors only!)
    if (!inBedroom) {
      this.lighting.drawAtmosphericRain(ctx, stage.rainIntensity, camX, engine.tick);
    }

    // Screen Flash (gunshots, plaster shatter)
    if (engine.screenFlashAlpha > 0.01) {
      ctx.fillStyle = engine.screenFlashColor;
      ctx.globalAlpha = engine.screenFlashAlpha;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.globalAlpha = 1;
    }

    // Floating Damage Numbers & River City Ransom Speech Bubbles
    drawWorldOverlays(ctx, engine, camX);

    ctx.restore();

    // Top-Level Arcade HUD
    drawArcadeHUD(ctx, engine);
  }
}
