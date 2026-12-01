import { computeFighterPose, type FaceExpression } from './animator';
import type { Fighter, Prop, VehicleHazard } from '../game/types';
import {
  getFighterSprite,
  getPropSprite,
  getVehicleSprite,
  shadeHex,
  tintHex,
  type HairStyle,
  type SpritePose,
} from './pixelSprites';

interface CharacterLook {
  skin: string;
  skinShade: string;
  hair: string;
  hairStyle: HairStyle;
  shirt: string;
  jacket: string;
  jacketTrim: string;
  pants: string;
  shoes: string;
  tieColor?: string;
  scale: number;
  bulk: number;
  hasCoat?: boolean;
  hasClippers?: boolean;
  glasses?: boolean;
}

export const CHARACTER_LOOKS: Record<string, CharacterLook> = {
  paul: {
    skin: '#f6c8a8',
    skinShade: '#d99e7c',
    hair: '#4a2b1c',
    hairStyle: 'parted',
    shirt: '#eef3ff',
    jacket: '#252b44',
    jacketTrim: '#3d466b',
    pants: '#444b5e',
    shoes: '#1a1a24',
    tieColor: '#e6224d',
    scale: 1.0,
    bulk: 1.0,
  },
  kiki: {
    skin: '#f4c6a8',
    skinShade: '#d59c7e',
    hair: '#14141f',
    hairStyle: 'bob',
    shirt: '#f2f2f8',
    jacket: '#1b1724',
    jacketTrim: '#2cf2ff',
    pants: '#283044',
    shoes: '#15121d',
    scale: 0.96,
    bulk: 0.92,
  },
  horst: {
    skin: '#f0c4a4',
    skinShade: '#cf9877',
    hair: '#221b18',
    hairStyle: 'slick',
    shirt: '#14151e',
    jacket: '#1e1922',
    jacketTrim: '#ffae34',
    pants: '#191a24',
    shoes: '#111018',
    scale: 1.04,
    bulk: 1.05,
    hasCoat: true,
    glasses: true,
  },
  pepe: {
    skin: '#e7b088',
    skinShade: '#c2855f',
    hair: '#2a1d17',
    hairStyle: 'beanie',
    shirt: '#a82c2c',
    jacket: '#3d2a20',
    jacketTrim: '#46ff8a',
    pants: '#2e3e5e',
    shoes: '#241812',
    scale: 1.02,
    bulk: 1.15,
  },
  punk: {
    skin: '#f0c3a6',
    skinShade: '#cb9478',
    hair: '#ff2e88',
    hairStyle: 'mohawk',
    shirt: '#2a1d32',
    jacket: '#181822',
    jacketTrim: '#d8e0ff',
    pants: '#1d2233',
    shoes: '#141219',
    scale: 0.98,
    bulk: 0.98,
  },
  clipper_punk: {
    skin: '#f2c5aa',
    skinShade: '#ce9577',
    hair: '#46ff8a',
    hairStyle: 'mohawk',
    shirt: '#32142e',
    jacket: '#1d1226',
    jacketTrim: '#ff2e88',
    pants: '#1e192b',
    shoes: '#12101a',
    scale: 0.98,
    bulk: 0.96,
    hasClippers: true,
  },
  cabbie_thug: {
    skin: '#eab692',
    skinShade: '#c48c6a',
    hair: '#2f221b',
    hairStyle: 'cap',
    shirt: '#f2c230',
    jacket: '#332f28',
    jacketTrim: '#ffcf40',
    pants: '#292e3a',
    shoes: '#1a1718',
    scale: 1.0,
    bulk: 1.08,
  },
  bouncer: {
    skin: '#d99f78',
    skinShade: '#b37955',
    hair: '#1a1820',
    hairStyle: 'bald',
    shirt: '#171722',
    jacket: '#212233',
    jacketTrim: '#5c6488',
    pants: '#151622',
    shoes: '#0d0d14',
    scale: 1.14,
    bulk: 1.32,
    glasses: true,
  },
  burglar: {
    skin: '#eab38c',
    skinShade: '#c28862',
    hair: '#261b15',
    hairStyle: 'bandana',
    shirt: '#2b3b4e',
    jacket: '#2a2224',
    jacketTrim: '#ffae34',
    pants: '#242936',
    shoes: '#16141a',
    scale: 0.98,
    bulk: 1.02,
  },
  vigilante: {
    skin: '#f0bfa0',
    skinShade: '#c99374',
    hair: '#422c20',
    hairStyle: 'parted',
    shirt: '#8d2a2a',
    jacket: '#3b2b23',
    jacketTrim: '#ff6e40',
    pants: '#2a303f',
    shoes: '#1a1514',
    scale: 1.01,
    bulk: 1.06,
  },
  bar_regular: {
    skin: '#edc0a0',
    skinShade: '#c49272',
    hair: '#3e2d24',
    hairStyle: 'slick',
    shirt: '#c9a679',
    jacket: '#42282a',
    jacketTrim: '#ffae34',
    pants: '#2d2a35',
    shoes: '#191416',
    scale: 1.0,
    bulk: 1.1,
  },
  art_freak: {
    skin: '#f6d1bc',
    skinShade: '#d5a892',
    hair: '#2cf2ff',
    hairStyle: 'bob',
    shirt: '#181822',
    jacket: '#3d1547',
    jacketTrim: '#ff2e88',
    pants: '#1a1529',
    shoes: '#120e1c',
    scale: 0.97,
    bulk: 0.92,
    glasses: true,
  },
  boss_cabbie: {
    skin: '#e8ad86',
    skinShade: '#bd805a',
    hair: '#1f1916',
    hairStyle: 'cap',
    shirt: '#ffcf33',
    jacket: '#2b241d',
    jacketTrim: '#ffcf33',
    pants: '#232630',
    shoes: '#121012',
    scale: 1.12,
    bulk: 1.24,
  },
  boss_neil: {
    skin: '#e3a57d',
    skinShade: '#b77b54',
    hair: '#211612',
    hairStyle: 'bandana',
    shirt: '#d6a438',
    jacket: '#2c3d59',
    jacketTrim: '#ffae34',
    pants: '#272b38',
    shoes: '#1a1512',
    scale: 1.06,
    bulk: 1.12,
  },
  boss_pepe: {
    skin: '#e6ae88',
    skinShade: '#bd825d',
    hair: '#261a14',
    hairStyle: 'beanie',
    shirt: '#b82e2e',
    jacket: '#3a271f',
    jacketTrim: '#46ff8a',
    pants: '#2b3c5c',
    shoes: '#1e1510',
    scale: 1.1,
    bulk: 1.22,
  },
  boss_julie: {
    skin: '#f7ccb0',
    skinShade: '#d6a082',
    hair: '#f4d36c',
    hairStyle: 'beehive',
    shirt: '#ff96bd',
    jacket: '#d63e7a',
    jacketTrim: '#ffffff',
    pants: '#ff96bd',
    shoes: '#4a122e',
    scale: 1.04,
    bulk: 0.98,
  },
  boss_kafka_doorman: {
    skin: '#d8a07a',
    skinShade: '#ad7653',
    hair: '#14141c',
    hairStyle: 'bald',
    shirt: '#12121a',
    jacket: '#1b1c2e',
    jacketTrim: '#2cf2ff',
    pants: '#12131f',
    shoes: '#090910',
    scale: 1.24,
    bulk: 1.38,
    hasCoat: true,
    glasses: true,
  },
  boss_alley_gunman: {
    skin: '#e8b89a',
    skinShade: '#c08d6f',
    hair: '#291e1a',
    hairStyle: 'slick',
    shirt: '#99222e',
    jacket: '#1c1824',
    jacketTrim: '#ff3b3b',
    pants: '#191926',
    shoes: '#100e14',
    scale: 1.06,
    bulk: 1.06,
    hasCoat: true,
  },
  boss_mohawk_queen: {
    skin: '#f7c8ae',
    skinShade: '#d59a7d',
    hair: '#ff1f9b',
    hairStyle: 'mohawk',
    shirt: '#1d0d26',
    jacket: '#290e38',
    jacketTrim: '#00f0ff',
    pants: '#1c1028',
    shoes: '#100918',
    scale: 1.08,
    bulk: 1.02,
    hasClippers: true,
  },
  boss_gail: {
    skin: '#f5c6a8',
    skinShade: '#d29b7c',
    hair: '#c94a24',
    hairStyle: 'curly',
    shirt: '#eef8ff',
    jacket: '#3098d8',
    jacketTrim: '#ffffff',
    pants: '#1d4f82',
    shoes: '#16243a',
    scale: 1.08,
    bulk: 1.08,
  },
  marcy: {
    skin: '#f7ceb4',
    skinShade: '#d8a384',
    hair: '#c79652',
    hairStyle: 'curly',
    shirt: '#1c1824',
    jacket: '#2b1e36',
    jacketTrim: '#ff70a6',
    pants: '#1a1826',
    shoes: '#110f18',
    scale: 0.98,
    bulk: 0.9,
  },
  june: {
    skin: '#ecd0be',
    skinShade: '#c4a08b',
    hair: '#3a2c38',
    hairStyle: 'bob',
    shirt: '#d6dce8',
    jacket: '#4d3a4f',
    jacketTrim: '#ffae34',
    pants: '#282330',
    shoes: '#18141e',
    scale: 1.0,
    bulk: 0.96,
  },
};

function resolveSpritePose(f: Fighter): SpritePose {
  const t = f.animTime;
  switch (f.state) {
    case 'walk': {
      const idx = Math.floor(t * 10) % 6;
      return `walk${idx}` as SpritePose;
    }
    case 'run': {
      const idx = Math.floor(t * 14) % 4;
      return `run${idx}` as SpritePose;
    }
    case 'attack1':
      return 'attack1';
    case 'attack2':
      return 'attack2';
    case 'attack3':
      return 'attack3';
    case 'attack4':
      return 'attack4';
    case 'runAttack':
      return 'runAttack';
    case 'jump':
      return 'jump';
    case 'jumpKick':
      return 'jumpKick';
    case 'grabHold':
    case 'pickup':
      return 'grabHold';
    case 'throw':
    case 'throwItem':
      return 'throw';
    case 'special':
      return 'special';
    case 'hadouken':
      return 'hadouken';
    case 'shoryuken':
      return 'shoryuken';
    case 'tatsumaki':
      return 'tatsumaki';
    case 'windup':
      return 'windup';
    case 'hurt':
    case 'grabbed':
      return 'hurt';
    case 'knockdown':
      return 'knockdown';
    case 'ko':
      return 'ko';
    case 'victory':
      return 'victory';
    case 'idle':
    default:
      return Math.floor(t * 3.5) % 2 === 0 ? 'idle0' : 'idle1';
  }
}

export function drawFighter(
  ctx: CanvasRenderingContext2D,
  f: Fighter,
  screenX: number,
  screenY: number,
  rimTint: string,
  isReflection = false,
  heatLevel = 0
): void {
  if (f.team === 'enemy' && f.state === 'ko' && f.koFadeTimer < 30 && Math.floor(f.koFadeTimer / 3) % 2 === 0) {
    return;
  }
  if (f.team === 'player' && f.invulnTimer > 0 && Math.floor(f.invulnTimer / 3) % 2 === 0 && !isReflection) {
    ctx.globalAlpha = 0.55;
  }

  const px = Math.round(screenX);
  const py = Math.round(screenY - f.z);

  if (f.archetype.startsWith('monster_')) {
    drawSuperMonster(ctx, f, px, py, f.flashTimer > 0, f.state === 'windup' && Math.floor(f.stateTimer / 3) % 2 === 0, isReflection);
    return;
  }

  const look = CHARACTER_LOOKS[f.archetype] || CHARACTER_LOOKS.punk;
  const pose = computeFighterPose(f);
  const spritePose = resolveSpritePose(f);
  const plastered = f.plasterCoat >= 0.85;
  const flashWhite = f.flashTimer > 0;
  const windupGlow = f.state === 'windup' && Math.floor(f.stateTimer / 3) % 2 === 0;
  const sparkPhase = Math.floor(f.animTime * 18) % 2;

  const baseJacket = f.archetype === 'paul' && f.wearStage >= 1 ? look.shirt : look.jacket;
  const palette = plastered
    ? {
        skin: '#edf2fa',
        skinShade: '#c6d2e6',
        hair: '#dce4f2',
        hairHi: '#ffffff',
        shirt: '#f7f9ff',
        jacket: '#e2eaf7',
        jacketShade: '#bcc8de',
        jacketTrim: '#ffffff',
        pants: '#d5dfef',
        pantsShade: '#b4c2d9',
        shoes: '#c0cce0',
        tieColor: look.tieColor ? '#d0d9eb' : '',
        rimTint: '#ffffff',
      }
    : {
        skin: look.skin,
        skinShade: look.skinShade,
        hair: look.hair,
        hairHi: tintHex(look.hair, 0.32),
        shirt: look.shirt,
        jacket: baseJacket,
        jacketShade: shadeHex(baseJacket, 0.65),
        jacketTrim: look.jacketTrim,
        pants: look.pants,
        pantsShade: shadeHex(look.pants, 0.65),
        shoes: look.shoes,
        tieColor: look.tieColor || '',
        rimTint: isReflection ? baseJacket : rimTint,
      };

  const expr: FaceExpression = pose.expression;
  const cacheKey = `${f.archetype}|${spritePose}|${expr}|${f.wearStage >= 1 ? 1 : 0}|${f.mohawkCut ? 1 : 0}|${plastered ? 1 : 0}|${flashWhite ? 1 : 0}|${windupGlow ? 1 : 0}|${look.hasClippers ? sparkPhase : 0}|${isReflection ? 'r' : rimTint}`;

  const sprite = getFighterSprite({
    cacheKey,
    pose: spritePose,
    hairStyle: look.hairStyle,
    expression: expr,
    palette,
    mohawkCut: f.mohawkCut,
    glasses: Boolean(look.glasses),
    hasCoat: Boolean(look.hasCoat),
    hasClippers: Boolean(look.hasClippers),
    plastered,
    sparkPhase,
    flashWhite,
    windupGlow,
  });

  const sx = f.facing * look.scale * (0.94 + look.bulk * 0.08) * pose.squashX;
  const sy = look.scale * pose.squashY;
  ctx.save();
  ctx.translate(px, py);
  ctx.scale(sx, sy);

  const prevSmooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;

  // Blazing Combo HEAT-UP Aura behind heated-up players (Level 1 Amber / Level 2 Magenta / Level 3 Cyan-Gold Inferno!)
  if (heatLevel > 0 && f.team === 'player' && !isReflection) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const auraCol = heatLevel === 3 ? '#2cf2ff' : heatLevel === 2 ? '#ff2e88' : '#ffae34';
    const pulse = 0.88 + Math.sin(f.animTime * 22) * 0.14;
    const g = ctx.createRadialGradient(0, -34, 4, 0, -34, (24 + heatLevel * 7) * pulse);
    g.addColorStop(0, auraCol);
    g.addColorStop(0.55, heatLevel === 3 ? 'rgba(255, 229, 92, 0.35)' : 'rgba(255, 46, 136, 0.25)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-38, -76, 76, 82);
    // Rising neon flame wisps
    ctx.fillStyle = heatLevel === 3 ? '#ffe55c' : auraCol;
    for (let i = 0; i < heatLevel * 2 + 1; i++) {
      const fx = Math.sin(f.animTime * 14 + i * 2.1) * 14;
      const fy = -8 - ((f.animTime * 75 + i * 19) % 58);
      ctx.fillRect(Math.round(fx - 1), Math.round(fy), 3, 6);
    }
    ctx.restore();
  }

  if (sprite) {
    // High-detail 44×58 SNES pixel art drawn at crisp 54×71px anchored at feet!
    ctx.drawImage(sprite, -27, -69, 54, 71);
  }

  // Progressive white plaster smudges on Stage 7C Paul
  if (f.plasterCoat > 0.1 && f.plasterCoat < 0.85) {
    ctx.fillStyle = 'rgba(240, 246, 255, 0.78)';
    ctx.fillRect(-6, -38, 4, 4);
    ctx.fillRect(2, -26, 4, 4);
    ctx.fillRect(-2, -14, 4, 2);
  }

  // Crisp 8-bit Pixel Slash / Impact Smear Arc on Attacks!
  if (pose.smearArc && pose.smearArc.active && !isReflection) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const arcCol = pose.smearArc.color;
    const steps = 9;
    for (let i = 0; i <= steps; i++) {
      const frac = i / steps;
      const a = pose.smearArc.startAngle + (pose.smearArc.endAngle - pose.smearArc.startAngle) * frac;
      const ax = Math.round((pose.smearArc.x + Math.cos(a) * pose.smearArc.radius) / 2) * 2;
      const ay = Math.round((pose.smearArc.y + Math.sin(a) * pose.smearArc.radius) / 2) * 2;
      ctx.fillStyle = arcCol;
      ctx.fillRect(ax - 3, ay - 3, 6, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ax - 1, ay - 1, 2, 2);
    }
    ctx.restore();
  }

  // Pixel Windup Danger Glint above enemy head!
  if (windupGlow && !isReflection) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = '#ff6b24';
    ctx.fillRect(-2, -70, 8, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-6, -67, 16, 2);
    ctx.fillRect(1, -74, 2, 16);
    ctx.restore();
  }

  ctx.imageSmoothingEnabled = prevSmooth;
  ctx.restore();
  ctx.globalAlpha = 1;
}

export function drawProp(ctx: CanvasRenderingContext2D, p: Prop, screenX: number, screenY: number): void {
  const x = Math.round(screenX);
  const y = Math.round(screenY - p.z);

  // Blazing Street Fighter KAFKA HADOUKEN Energy Fireball!
  if (p.kind === 'hadouken_orb') {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalCompositeOperation = 'lighter';
    const dir = p.vx >= 0 ? 1 : -1;
    // Comet tail
    const tail = ctx.createLinearGradient(0, 0, -dir * 44, 0);
    tail.addColorStop(0, 'rgba(44, 242, 255, 0.9)');
    tail.addColorStop(0.5, 'rgba(255, 46, 136, 0.5)');
    tail.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = tail;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(-dir * 46, 0);
    ctx.lineTo(0, 14);
    ctx.closePath();
    ctx.fill();
    // Glowing plasma sphere
    const orb = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
    orb.addColorStop(0, '#ffffff');
    orb.addColorStop(0.38, '#2cf2ff');
    orb.addColorStop(0.75, 'rgba(255, 46, 136, 0.65)');
    orb.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = orb;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const animFrame = Math.floor(Date.now() / 130) % 2;
  const sprite = getPropSprite(p.kind, animFrame);

  ctx.save();
  ctx.translate(x, y);
  if (p.thrown) ctx.rotate(p.rot);

  const prevSmooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;

  if (sprite) {
    const scale =
      p.kind === 'phone_booth'
        ? 4
        : p.kind === 'amp_stack' || p.kind === 'flame_barrel' || p.kind === 'trash_can' || p.kind === 'bar_stool'
        ? 3
        : p.kind === 'scream_sculpture'
        ? 3
        : 2;
    const w = sprite.width * scale;
    const h = sprite.height * scale;
    ctx.drawImage(sprite, Math.round(-w / 2), -h, w, h);
  }

  ctx.imageSmoothingEnabled = prevSmooth;
  ctx.restore();
}

export function drawVehicleHazard(
  ctx: CanvasRenderingContext2D,
  h: VehicleHazard,
  screenX: number,
  screenY: number,
  tick: number
): void {
  if (h.kind === 'gunshot_line') {
    if (h.telegraphTimer > 0) {
      ctx.save();
      ctx.fillStyle = h.telegraphTimer % 6 < 3 ? '#ff2442' : '#ffffff';
      for (let dx = 0; dx < 520; dx += 14) {
        ctx.fillRect(Math.round(screenX + h.facing * dx), Math.round(screenY - 35), 8, 2);
      }
      ctx.restore();
    } else if (h.active) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = '#ffae34';
      ctx.fillRect(Math.round(Math.min(screenX, screenX + h.facing * 520)), Math.round(screenY - 37), 520, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(Math.min(screenX, screenX + h.facing * 520)), Math.round(screenY - 35), 520, 2);
      ctx.restore();
    }
    return;
  }

  if (h.kind === 'subway_steam') {
    ctx.fillStyle = '#1b2824';
    ctx.fillRect(Math.round(screenX - 22), Math.round(screenY - 6), 44, 12);
    ctx.fillStyle = h.telegraphTimer > 0 && tick % 6 < 3 ? '#ffae34' : '#3d594f';
    for (let i = -18; i <= 14; i += 8) {
      ctx.fillRect(Math.round(screenX + i), Math.round(screenY - 4), 4, 8);
    }
    return;
  }

  if (h.telegraphTimer > 0) {
    ctx.save();
    const blink = Math.floor(h.telegraphTimer / 5) % 2 === 0;
    ctx.fillStyle = blink ? 'rgba(255, 46, 136, 0.28)' : 'rgba(255, 174, 52, 0.14)';
    ctx.fillRect(0, Math.round(screenY - 18), 640, 32);
    ctx.fillStyle = blink ? '#ff2e88' : '#ffae34';
    for (let dx = 4; dx < 628; dx += 20) {
      ctx.fillRect(dx, Math.round(screenY - 18), 12, 2);
      ctx.fillRect(dx, Math.round(screenY + 12), 12, 2);
    }
    ctx.restore();
    return;
  }

  if (!h.active) return;

  const wheelFrame = Math.floor(tick / 4) % 2;
  const sprite =
    h.kind === 'checker_cab'
      ? getVehicleSprite('checker_cab', wheelFrame)
      : h.kind === 'mister_softee'
      ? getVehicleSprite('mister_softee', wheelFrame, h.windowOpen)
      : null;

  ctx.save();
  ctx.translate(Math.round(screenX), Math.round(screenY));
  ctx.scale(h.facing, 1);
  const prevSmooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;

  if (sprite) {
    const w = sprite.width * 2;
    const hPx = sprite.height * 2;
    ctx.drawImage(sprite, Math.round(-w / 2), -hPx + 4, w, hPx);
  }

  ctx.imageSmoothingEnabled = prevSmooth;
  ctx.restore();
}

/**
 * GIANT 16-BIT SNES CYOA SUPER-MONSTER RENDERER
 * Every woman from After Hours (1985) mutates into a towering, trait-specific horror boss
 * with an unhinging fanged jaw during windup/runAttack HEAD-BITE telegraphs!
 */
function drawSuperMonster(
  ctx: CanvasRenderingContext2D,
  f: Fighter,
  px: number,
  py: number,
  flashWhite: boolean,
  windupGlow: boolean,
  isReflection: boolean
): void {
  const t = f.animTime;
  const hover = Math.round(Math.sin(t * 5.2) * 3);
  const jawOpen = f.state === 'windup' || f.state === 'runAttack' || f.state === 'attack4';
  const lungeLean = f.state === 'runAttack' ? 10 : f.state === 'windup' ? -6 : 0;

  // Theme colors per character's After Hours movie traits!
  const cfg =
    f.archetype === 'monster_marcy'
      ? { body: '#c8bec9', shade: '#6e5e75', accent: '#ff5e1a', glow: '#ff6a24', eye: '#2cf2ff' }
      : f.archetype === 'monster_kiki'
      ? { body: '#ebf0f7', shade: '#a2b0c7', accent: '#1d1826', glow: '#d8e4ff', eye: '#ff2e88' }
      : f.archetype === 'monster_julie'
      ? { body: '#f0e2c6', shade: '#a89278', accent: '#ff2e88', glow: '#ff2e88', eye: '#ff1744' }
      : f.archetype === 'monster_punk'
      ? { body: '#2a2236', shade: '#140f1c', accent: '#ff1f9b', glow: '#ff1f9b', eye: '#46ff8a' }
      : f.archetype === 'monster_gail'
      ? { body: '#9deeff', shade: '#3c96b8', accent: '#ff2e63', glow: '#2cf2ff', eye: '#ffe55c' }
      : { body: '#e5e0d5', shade: '#9c9282', accent: '#ffae34', glow: '#ffae34', eye: '#ffae34' };

  const C = (hex: string) => (flashWhite ? '#ffffff' : windupGlow ? '#ff3355' : hex);

  ctx.save();
  ctx.translate(px, py + hover);
  ctx.scale(f.facing, 1);

  // Pulsing nightmare aura behind towering monster
  if (!isReflection) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const aura = ctx.createRadialGradient(0, -44, 8, 0, -44, 54);
    aura.addColorStop(0, jawOpen ? 'rgba(255, 23, 68, 0.42)' : 'rgba(255, 46, 136, 0.24)');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(-56, -98, 112, 106);
    ctx.restore();
  }

  // 1. Sculpted 16-Bit Castlevania-Style Tapered Monster Silhouette (NO boxy rectangles!)
  // Sweeping jagged tattered mantle / demon tendrils tapering down from broad shoulders to a wispy/clawed hem!
  const sway = Math.round(Math.sin(t * 6.4) * 3);
  ctx.fillStyle = C('#09060f');
  ctx.beginPath();
  ctx.moveTo(-28, -64); // Back shoulder spike
  ctx.lineTo(20 + lungeLean * 0.4, -66); // Front shoulder
  ctx.lineTo(14 + lungeLean * 0.2, -38); // Tapered waist
  ctx.lineTo(24 + sway, -4); // Sweeping jagged skirt/tendril right
  ctx.lineTo(10, -14);
  ctx.lineTo(2 + sway, 0);
  ctx.lineTo(-8, -14);
  ctx.lineTo(-20 - sway, -2); // Sweeping jagged skirt/tendril left
  ctx.lineTo(-15, -36); // Tapered back waist
  ctx.closePath();
  ctx.fill();

  // Inner shaded demon torso & sweeping tattered robe/body
  ctx.fillStyle = C(cfg.shade);
  ctx.beginPath();
  ctx.moveTo(-24, -62);
  ctx.lineTo(17 + lungeLean * 0.4, -63);
  ctx.lineTo(11 + lungeLean * 0.2, -38);
  ctx.lineTo(20 + sway, -7);
  ctx.lineTo(8, -17);
  ctx.lineTo(1 + sway, -4);
  ctx.lineTo(-7, -17);
  ctx.lineTo(-16 - sway, -6);
  ctx.lineTo(-12, -36);
  ctx.closePath();
  ctx.fill();

  // Sculpted upper chest highlight & shoulder blades
  ctx.fillStyle = C(cfg.body);
  ctx.beginPath();
  ctx.moveTo(-19, -61);
  ctx.lineTo(14 + lungeLean * 0.4, -62);
  ctx.lineTo(9 + lungeLean * 0.2, -40);
  ctx.lineTo(-9, -40);
  ctx.closePath();
  ctx.fill();

  // Sweeping jagged back-wings / tendrils behind shoulders!
  ctx.fillStyle = C(cfg.accent);
  for (let w = 0; w < 3; w++) {
    const wy = -62 + w * 11;
    const wlen = 16 + (2 - w) * 7 + Math.round(Math.sin(t * 7 + w) * 3);
    ctx.fillRect(-20 - wlen, wy, wlen, 5);
    ctx.fillStyle = C('#09060f');
    ctx.fillRect(-20 - wlen, wy + 5, wlen - 2, 2);
    ctx.fillStyle = C(cfg.accent);
  }

  // 2. Trait-Specific Anatomical Details per After Hours Woman!
  if (f.archetype === 'monster_marcy') {
    // Glowing burn-scar cracks across tapered chest + flaming rib cage + 3 orbiting red/white Seconal pill orbs!
    ctx.fillStyle = C('#ff5e1a');
    ctx.fillRect(-13, -57, 15, 3);
    ctx.fillRect(-6, -50, 14, 3);
    ctx.fillRect(-9, -43, 12, 3);
    ctx.fillStyle = C('#2cf2ff');
    ctx.fillRect(-10, -56, 8, 2);
    ctx.fillRect(-2, -49, 7, 2);
    for (let o = 0; o < 3; o++) {
      const ang = t * 3.8 + (o * Math.PI * 2) / 3;
      const ox = Math.round(Math.cos(ang) * 40);
      const oy = Math.round(-48 + Math.sin(ang) * 16);
      ctx.fillStyle = C('#09060f');
      ctx.fillRect(ox - 6, oy - 4, 12, 8);
      ctx.fillStyle = C('#ff284b');
      ctx.fillRect(ox - 5, oy - 3, 5, 6);
      ctx.fillStyle = C('#ffffff');
      ctx.fillRect(ox, oy - 3, 5, 6);
    }
  } else if (f.archetype === 'monster_kiki') {
    // Cracked white plaster bust + BDSM black leather criss-cross harness + orbiting plaster bagels!
    ctx.fillStyle = C('#15121d');
    ctx.fillRect(-16, -58, 30, 4);
    ctx.fillRect(-12, -46, 22, 4);
    ctx.fillRect(-3, -62, 6, 24);
    ctx.fillStyle = C('#ffae34');
    ctx.fillRect(-2, -57, 4, 4);
    for (const side of [-1, 1]) {
      const bx = side * (36 + Math.round(Math.sin(t * 5 + side) * 4));
      const by = -54 + Math.round(Math.cos(t * 4 + side) * 6);
      ctx.fillStyle = C('#09060f');
      ctx.fillRect(bx - 7, by - 7, 14, 14);
      ctx.fillStyle = C('#eef3ff');
      ctx.fillRect(bx - 6, by - 6, 12, 12);
      ctx.fillStyle = C('#15121d');
      ctx.fillRect(bx - 2, by - 2, 4, 4);
    }
  } else if (f.archetype === 'monster_julie') {
    // Tattered 60s waitress apron + razor WANTED flyers fluttering around her!
    ctx.fillStyle = C('#ffffff');
    ctx.fillRect(-10, -56, 20, 20);
    ctx.fillStyle = C('#ff2e88');
    ctx.fillRect(-10, -56, 20, 4);
    for (let p = 0; p < 2; p++) {
      const px2 = (p === 0 ? -40 : 28) + Math.round(Math.sin(t * 6 + p * 3) * 5);
      const py2 = -50 + Math.round(Math.cos(t * 5 + p) * 9);
      ctx.fillStyle = C('#09060f');
      ctx.fillRect(px2 - 1, py2 - 1, 14, 18);
      ctx.fillStyle = C('#f5ecd2');
      ctx.fillRect(px2, py2, 12, 16);
      ctx.fillStyle = C('#ff1744');
      ctx.fillRect(px2 + 2, py2 + 2, 8, 3);
      ctx.fillStyle = C('#181420');
      ctx.fillRect(px2 + 3, py2 + 7, 6, 6);
    }
  } else if (f.archetype === 'monster_punk') {
    // Spiked leather cyber-jacket + neon magenta lightning ribs!
    ctx.fillStyle = C('#ff1f9b');
    ctx.fillRect(-14, -58, 26, 4);
    ctx.fillRect(-10, -48, 20, 4);
    ctx.fillStyle = C('#d8e4ff');
    for (let sx = -18; sx <= 14; sx += 8) ctx.fillRect(sx, -66, 3, 5);
  } else if (f.archetype === 'monster_gail') {
    // Dripping cyan soft-serve stalactites + flaming vigilante pitchfork!
    ctx.fillStyle = C('#ffffff');
    ctx.fillRect(-14, -60, 28, 10);
    ctx.fillStyle = C('#2cf2ff');
    for (let dx = -12; dx <= 10; dx += 7) ctx.fillRect(dx, -50, 4, 10 + (Math.abs(dx) % 6));
    ctx.fillStyle = C('#4a2c1c');
    ctx.fillRect(-34, -76, 4, 64);
    ctx.fillStyle = C('#ffae34');
    ctx.fillRect(-40, -84, 16, 4);
    ctx.fillRect(-40, -94, 3, 12);
    ctx.fillRect(-34, -96, 3, 14);
    ctx.fillRect(-27, -94, 3, 12);
  } else {
    // June: hollow papier-mache cocoon ribs + 2 orbiting cursed vinyl records!
    ctx.fillStyle = C('#c4bcb0');
    ctx.fillRect(-14, -56, 28, 4);
    ctx.fillRect(-11, -46, 22, 4);
    for (let v = 0; v < 2; v++) {
      const ang = t * 3.4 + v * Math.PI;
      const vx = Math.round(Math.cos(ang) * 40);
      const vy = Math.round(-44 + Math.sin(ang) * 14);
      ctx.fillStyle = C('#09060f');
      ctx.fillRect(vx - 8, vy - 8, 16, 16);
      ctx.fillStyle = C('#1b1d2b');
      ctx.fillRect(vx - 7, vy - 7, 14, 14);
      ctx.fillStyle = C('#ffae34');
      ctx.fillRect(vx - 2, vy - 2, 4, 4);
    }
  }

  // 3. Connected Articulated Monster Arm & Razor Claws reaching forward from front shoulder!
  const clawReach = jawOpen ? 16 : Math.round(Math.sin(t * 6) * 4);
  // Upper arm bridging shoulder -> elbow -> slashing forearm
  ctx.fillStyle = C('#09060f');
  ctx.beginPath();
  ctx.moveTo(10, -61);
  ctx.lineTo(24 + clawReach * 0.5, -52);
  ctx.lineTo(38 + clawReach, -57);
  ctx.lineTo(38 + clawReach, -45);
  ctx.lineTo(20 + clawReach * 0.5, -42);
  ctx.lineTo(8, -50);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = C(f.archetype === 'monster_punk' ? '#46ff8a' : cfg.body);
  ctx.beginPath();
  ctx.moveTo(11, -59);
  ctx.lineTo(24 + clawReach * 0.5, -50);
  ctx.lineTo(36 + clawReach, -55);
  ctx.lineTo(36 + clawReach, -47);
  ctx.lineTo(21 + clawReach * 0.5, -44);
  ctx.lineTo(10, -52);
  ctx.closePath();
  ctx.fill();
  // Razor hooked claws (or electric buzzsaw teeth!)
  ctx.fillStyle = C(f.archetype === 'monster_punk' ? '#ff2e88' : '#ffffff');
  ctx.fillRect(36 + clawReach, -57, 8, 3);
  ctx.fillRect(38 + clawReach, -52, 9, 3);
  ctx.fillRect(36 + clawReach, -47, 7, 3);

  // 4. Towering Monstrous Head + Signature Hair / Crown + UNHINGING HEAD-BITE JAW!
  const hx = Math.round(lungeLean * 0.8);
  const hy = -90;

  if (f.archetype === 'monster_julie') {
    ctx.fillStyle = C('#f5dc78');
    ctx.fillRect(hx - 18, hy - 26, 36, 26);
    ctx.fillRect(hx - 14, hy - 34, 28, 10);
    ctx.fillStyle = C('#120c1c');
    for (let tent = -2; tent <= 2; tent++) {
      const tw = Math.round(Math.sin(t * 9 + tent * 1.4) * 6);
      ctx.fillRect(hx + tent * 8 + tw, hy - 42, 4, 16);
      ctx.fillStyle = C('#ff2e88');
      ctx.fillRect(hx + tent * 8 + tw, hy - 44, 4, 4);
      ctx.fillStyle = C('#120c1c');
    }
  } else if (f.archetype === 'monster_kiki') {
    for (let s = -1; s <= 1; s++) {
      const sw = Math.round(Math.sin(t * 8 + s * 2) * 4);
      ctx.fillStyle = C('#eef3ff');
      ctx.fillRect(hx + s * 14 - 5 + sw, hy - 22, 10, 14);
      ctx.fillStyle = C('#15121d');
      ctx.fillRect(hx + s * 14 - 2 + sw, hy - 14, 4, 5);
    }
  } else if (f.archetype === 'monster_punk') {
    const sawTick = Math.floor(t * 24) % 2;
    ctx.fillStyle = C('#ff1f9b');
    ctx.fillRect(hx - 6, hy - 34, 14, 32);
    ctx.fillStyle = C('#ffffff');
    for (let sy = hy - 32; sy < hy - 4; sy += 6) {
      ctx.fillRect(hx + 6, sy + sawTick * 2, 5, 3);
    }
  } else if (f.archetype === 'monster_gail') {
    ctx.fillStyle = C('#ffffff');
    ctx.fillRect(hx - 16, hy - 22, 32, 16);
    ctx.fillStyle = C('#ff2e63');
    ctx.fillRect(hx - 16, hy - 12, 32, 4);
    ctx.fillStyle = C('#2cf2ff');
    ctx.fillRect(hx - 8, hy - 30, 16, 10);
  } else if (f.archetype === 'monster_marcy') {
    ctx.fillStyle = C('#e6c278');
    ctx.fillRect(hx - 20, hy - 14, 40, 24);
    ctx.fillStyle = C('#ff5e1a');
    ctx.fillRect(hx - 18, hy - 20 + Math.round(Math.sin(t * 10) * 3), 8, 8);
    ctx.fillRect(hx + 10, hy - 22 + Math.round(Math.cos(t * 10) * 3), 8, 8);
  } else {
    ctx.fillStyle = C('#f0ece1');
    ctx.fillRect(hx - 18, hy - 20, 36, 18);
    ctx.fillStyle = C('#ffae34');
    ctx.fillRect(hx - 14, hy - 16, 28, 3);
  }

  // Skull / Upper Face
  ctx.fillStyle = C('#09060f');
  ctx.fillRect(hx - 16, hy - 2, 32, jawOpen ? 36 : 24);
  ctx.fillStyle = C(cfg.body);
  ctx.fillRect(hx - 14, hy, 28, 16);
  ctx.fillStyle = C('#09060f');
  ctx.fillRect(hx - 10, hy + 4, 8, 6);
  ctx.fillRect(hx + 2, hy + 4, 8, 6);
  ctx.fillStyle = C(cfg.eye);
  ctx.fillRect(hx - 8, hy + 5, 5, 4);
  ctx.fillRect(hx + 4, hy + 5, 5, 4);

  // Giant Unhinging Fanged HEAD-BITE JAW!
  if (jawOpen) {
    ctx.fillStyle = C('#5e0418');
    ctx.fillRect(hx - 13, hy + 14, 26, 18);
    ctx.fillStyle = C('#ff1744');
    ctx.fillRect(hx - 9, hy + 20, 18, 6);
    ctx.fillStyle = '#ffffff';
    for (let fx = hx - 11; fx <= hx + 9; fx += 5) {
      ctx.fillRect(fx, hy + 14, 3, 5);
      ctx.fillRect(fx + 1, hy + 27, 3, 5);
    }
  } else {
    ctx.fillStyle = C('#3a0614');
    ctx.fillRect(hx - 10, hy + 14, 20, 6);
    ctx.fillStyle = '#ffffff';
    for (let fx = hx - 8; fx <= hx + 6; fx += 5) {
      ctx.fillRect(fx, hy + 14, 2, 3);
    }
  }

  ctx.restore();
}
