import { computeFighterPose, type FaceExpression } from './animator';
import type { Fighter, Prop, VehicleHazard } from '../game/types';

interface CharacterLook {
  skin: string;
  skinShade: string;
  hair: string;
  hairStyle: 'parted' | 'bob' | 'slick' | 'beanie' | 'mohawk' | 'beehive' | 'curly' | 'cap' | 'bald' | 'bandana';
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

export function drawFighter(
  ctx: CanvasRenderingContext2D,
  f: Fighter,
  screenX: number,
  screenY: number,
  rimTint: string,
  isReflection = false
): void {
  if (f.team === 'enemy' && f.state === 'ko' && f.koFadeTimer < 30 && Math.floor(f.koFadeTimer / 3) % 2 === 0) {
    return;
  }
  if (f.team === 'player' && f.invulnTimer > 0 && Math.floor(f.invulnTimer / 3) % 2 === 0 && !isReflection) {
    // Classic arcade invuln shimmer
    ctx.globalAlpha = 0.55;
  }

  const look = CHARACTER_LOOKS[f.archetype] || CHARACTER_LOOKS.punk;
  const pose = computeFighterPose(f);
  const plastered = f.plasterCoat >= 0.85;

  const px = Math.round(screenX);
  const py = Math.round(screenY - f.z);

  ctx.save();
  ctx.translate(px, py);
  ctx.scale(f.facing * look.scale * pose.squashX, look.scale * pose.squashY);
  if (pose.bodyRotation !== 0) {
    ctx.translate(0, -24);
    ctx.rotate(pose.bodyRotation);
    ctx.translate(0, 24);
  }

  // Hit-flash silhouette tint or enemy attack windup warning!
  const flashWhite = f.flashTimer > 0;
  const windupGlow = f.state === 'windup' && Math.floor(f.stateTimer / 3) % 2 === 0;

  const palette = plastered
    ? {
        skin: '#edf2fa',
        skinShade: '#c6d2e6',
        hair: '#dce4f2',
        shirt: '#f7f9ff',
        jacket: '#e2eaf7',
        jacketTrim: '#ffffff',
        pants: '#d5dfef',
        shoes: '#c0cce0',
        tieColor: '#d0d9eb',
      }
    : {
        skin: flashWhite ? '#ffffff' : look.skin,
        skinShade: flashWhite ? '#ffe5b4' : look.skinShade,
        hair: flashWhite ? '#ffffff' : look.hair,
        shirt: flashWhite ? '#ffffff' : look.shirt,
        // Progressive movie deterioration on Paul: loses blazer after Stage 1!
        jacket:
          flashWhite
            ? '#ffffff'
            : f.archetype === 'paul' && f.wearStage >= 1
            ? look.shirt
            : look.jacket,
        jacketTrim: flashWhite ? '#ffffff' : windupGlow ? '#ff4d24' : look.jacketTrim,
        pants: flashWhite ? '#ffffff' : look.pants,
        shoes: flashWhite ? '#ffffff' : look.shoes,
        tieColor: flashWhite ? '#ffffff' : look.tieColor,
      };

  const hipX = 0;
  const hipY = -28 + pose.hipY;

  // Back leg
  drawLimb(ctx, hipX - 3, hipY, pose.backHip, 14, pose.backKnee, 14, 6 * look.bulk, palette.pants, palette.shoes, true);

  // Back arm
  const shoulderY = hipY - 20;
  const shoulderX = Math.sin(pose.torsoLean) * 18;
  drawLimb(
    ctx,
    shoulderX - 4,
    shoulderY,
    pose.backShoulder,
    12,
    pose.backElbow,
    12,
    5 * look.bulk,
    palette.jacket,
    palette.skin,
    false
  );

  // Optional flowing trench coat tail (Horst, Kafka Doorman, Gunman)
  if (look.hasCoat) {
    ctx.save();
    ctx.translate(hipX - 2, hipY - 2);
    ctx.rotate(pose.coatSweep * 0.5);
    ctx.fillStyle = '#090a12';
    ctx.beginPath();
    ctx.moveTo(-9 * look.bulk, -2);
    ctx.lineTo(-14 * look.bulk, 22);
    ctx.lineTo(8 * look.bulk, 20);
    ctx.lineTo(7 * look.bulk, -2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = palette.jacket;
    ctx.beginPath();
    ctx.moveTo(-7 * look.bulk, 0);
    ctx.lineTo(-11 * look.bulk, 20);
    ctx.lineTo(6 * look.bulk, 18);
    ctx.lineTo(5 * look.bulk, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Front leg
  drawLimb(ctx, hipX + 3, hipY, pose.frontHip, 14, pose.frontKnee, 14, 6.2 * look.bulk, palette.pants, palette.shoes, true);

  // Torso (sculpted jacket/shirt with shoulder pads, collar, belt buckle, & rim light!)
  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(pose.torsoLean);

  const torsoW = Math.round(17 * look.bulk);
  const torsoH = 24;
  // Dark ink outline (tapered heroic silhouette!)
  ctx.fillStyle = '#080912';
  ctx.beginPath();
  ctx.moveTo(-torsoW / 2 - 2, -torsoH - 1);
  ctx.lineTo(torsoW / 2 + 2, -torsoH - 1);
  ctx.lineTo(torsoW / 2, 3);
  ctx.lineTo(-torsoW / 2, 3);
  ctx.closePath();
  ctx.fill();
  // Main torso fill
  ctx.fillStyle = palette.jacket;
  ctx.beginPath();
  ctx.moveTo(-torsoW / 2 - 1, -torsoH);
  ctx.lineTo(torsoW / 2 + 1, -torsoH);
  ctx.lineTo(torsoW / 2 - 1, 2);
  ctx.lineTo(-torsoW / 2 + 1, 2);
  ctx.closePath();
  ctx.fill();
  // Cel shadow side of torso
  ctx.fillStyle = 'rgba(6, 7, 18, 0.28)';
  ctx.fillRect(-torsoW / 2, -torsoH + 1, Math.round(torsoW * 0.36), torsoH);
  // Center shirt V-insert + crisp popped collar
  ctx.fillStyle = palette.shirt;
  ctx.beginPath();
  ctx.moveTo(-4, -torsoH);
  ctx.lineTo(6, -torsoH);
  ctx.lineTo(2, -5);
  ctx.lineTo(-1, -5);
  ctx.closePath();
  ctx.fill();
  // Leather belt + metallic buckle
  ctx.fillStyle = '#11121c';
  ctx.fillRect(-torsoW / 2 + 1, -2, torsoW - 2, 3.5);
  ctx.fillStyle = '#ffcf56';
  ctx.fillRect(0, -1.5, 4, 2.5);
  // Jacket lapel trim
  ctx.fillStyle = palette.jacketTrim;
  ctx.fillRect(torsoW / 2 - 2, -torsoH + 2, 2, torsoH - 5);
  // Directional Akira rim highlight along front edge
  if (!isReflection && !flashWhite) {
    ctx.fillStyle = rimTint;
    ctx.globalAlpha = 0.65;
    ctx.fillRect(torsoW / 2 - 1, -torsoH + 1, 1.8, torsoH - 3);
    ctx.globalAlpha = 1;
  }

  // Paul's iconic swinging loosened red tie!
  if (palette.tieColor) {
    ctx.save();
    ctx.translate(2, -torsoH + 3);
    ctx.rotate(pose.tieAngle);
    ctx.fillStyle = '#080912';
    ctx.fillRect(-2, 0, 4, 15);
    ctx.fillStyle = palette.tieColor;
    ctx.fillRect(-1, 1, 2.4, 13);
    ctx.restore();
  }

  // Progressive plaster dust smudges on Stage 7C Paul
  if (f.plasterCoat > 0.1 && f.plasterCoat < 0.85) {
    ctx.fillStyle = 'rgba(240, 246, 255, 0.72)';
    ctx.fillRect(-5, -18, 4, 3);
    ctx.fillRect(2, -10, 4, 4);
  }

  // Sculpted Head + Expressive Face + Hair!
  ctx.save();
  ctx.translate(1, -torsoH - 9);
  ctx.rotate(pose.headTilt);
  drawSculptedHead(
    ctx,
    palette.skin,
    palette.skinShade,
    palette.hair,
    look.hairStyle,
    pose.expression,
    f.mohawkCut,
    Boolean(look.glasses),
    plastered,
    rimTint,
    isReflection
  );
  ctx.restore();

  ctx.restore(); // end torso

  // Front arm (plus buzzing Electric Clippers for Mohawk Night punks!)
  const frontHand = drawLimb(
    ctx,
    shoulderX + 4,
    shoulderY,
    pose.frontShoulder,
    12,
    pose.frontElbow,
    12,
    5.4 * look.bulk,
    palette.jacket,
    palette.skin,
    false
  );

  if (look.hasClippers && !plastered) {
    ctx.save();
    ctx.translate(frontHand.x, frontHand.y);
    ctx.fillStyle = '#181924';
    ctx.fillRect(-2, -3, 10, 6);
    ctx.fillStyle = '#d8e4ff';
    ctx.fillRect(8, -4, 4, 8);
    // Buzzing spark!
    if (Math.floor(f.animTime * 24) % 2 === 0) {
      ctx.fillStyle = '#2cf2ff';
      ctx.fillRect(11, -6, 3, 2);
      ctx.fillRect(11, 4, 3, 2);
    }
    ctx.restore();
  }

  // Anime / Third Strike Attack Smear Arc!
  if (pose.smearArc && pose.smearArc.active && !isReflection) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = pose.smearArc.color;
    ctx.lineWidth = 6;
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.arc(pose.smearArc.x, pose.smearArc.y, pose.smearArc.radius, pose.smearArc.startAngle, pose.smearArc.endAngle);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.arc(pose.smearArc.x, pose.smearArc.y, pose.smearArc.radius - 2, pose.smearArc.startAngle, pose.smearArc.endAngle);
    ctx.stroke();
    ctx.restore();
  }

  // Windup orange danger glint above enemy head!
  if (windupGlow && !isReflection) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = '#ff6b24';
    ctx.beginPath();
    ctx.arc(4, -64, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-4, -65, 16, 2);
    ctx.fillRect(3, -72, 2, 16);
    ctx.restore();
  }

  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawLimb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  ang1: number,
  len1: number,
  ang2: number,
  len2: number,
  thickness: number,
  upperColor: string,
  endColor: string,
  isLeg: boolean
): { x: number; y: number } {
  const jx = x + Math.sin(ang1) * len1;
  const jy = y + Math.cos(ang1) * len1;
  const ex = jx + Math.sin(ang1 + ang2) * len2;
  const ey = jy + Math.cos(ang1 + ang2) * len2;

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Dark cel outline
  ctx.strokeStyle = '#070811';
  ctx.lineWidth = thickness + 2.4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(jx, jy);
  ctx.lineTo(ex, ey);
  ctx.stroke();

  // Inner limb fill
  ctx.strokeStyle = upperColor;
  ctx.lineWidth = thickness;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(jx, jy);
  ctx.lineTo(ex, ey);
  ctx.stroke();

  // Shoe or fist
  ctx.fillStyle = '#070811';
  if (isLeg) {
    roundRect(ctx, ex - 4, ey - 3, 11, 6, 2);
    ctx.fill();
    ctx.fillStyle = endColor;
    roundRect(ctx, ex - 3, ey - 2, 9, 4, 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(ex, ey, thickness * 0.65 + 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = endColor;
    ctx.beginPath();
    ctx.arc(ex, ey, thickness * 0.56, 0, Math.PI * 2);
    ctx.fill();
  }

  return { x: ex, y: ey };
}

function drawSculptedHead(
  ctx: CanvasRenderingContext2D,
  skin: string,
  skinShade: string,
  hair: string,
  hairStyle: CharacterLook['hairStyle'],
  expr: FaceExpression,
  mohawkCut: boolean,
  glasses: boolean,
  plastered: boolean,
  rimTint: string,
  isReflection: boolean
): void {
  // Head outline
  ctx.fillStyle = '#080912';
  ctx.beginPath();
  ctx.ellipse(0, 0, 9.5, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Skin base & cel shadow side
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(0, 0, 8.2, 9.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = skinShade;
  ctx.beginPath();
  ctx.arc(-2, 1, 6.5, Math.PI * 0.5, Math.PI * 1.5);
  ctx.fill();

  // Rim highlight on face
  if (!isReflection) {
    ctx.fillStyle = rimTint;
    ctx.globalAlpha = 0.5;
    ctx.fillRect(6, -5, 2, 9);
    ctx.globalAlpha = 1;
  }

  // Hair / Hat
  ctx.fillStyle = hair;
  if (mohawkCut && !plastered) {
    // Paul got clipped at Club Berlin! Hilarious shaved side + jagged center tuft!
    ctx.fillStyle = '#d99e7c';
    ctx.fillRect(-5, -9, 10, 5);
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.moveTo(-2, -9);
    ctx.lineTo(1, -16);
    ctx.lineTo(4, -9);
    ctx.closePath();
    ctx.fill();
  } else if (hairStyle === 'parted') {
    ctx.beginPath();
    ctx.ellipse(-1, -6, 9, 5, -0.1, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-8, -7, 4, 8);
  } else if (hairStyle === 'bob') {
    ctx.beginPath();
    ctx.ellipse(-1, -5, 10, 6, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-9, -5, 5, 13);
    ctx.fillRect(4, -6, 4, 6);
  } else if (hairStyle === 'slick') {
    ctx.beginPath();
    ctx.moveTo(-9, -4);
    ctx.lineTo(-10, -10);
    ctx.lineTo(7, -10);
    ctx.lineTo(8, -5);
    ctx.closePath();
    ctx.fill();
  } else if (hairStyle === 'mohawk') {
    ctx.beginPath();
    ctx.moveTo(-7, -7);
    ctx.lineTo(-4, -19);
    ctx.lineTo(0, -12);
    ctx.lineTo(3, -21);
    ctx.lineTo(6, -12);
    ctx.lineTo(9, -17);
    ctx.lineTo(7, -6);
    ctx.closePath();
    ctx.fill();
  } else if (hairStyle === 'beehive') {
    ctx.beginPath();
    ctx.ellipse(-2, -11, 8.5, 9, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff2e88';
    ctx.fillRect(-8, -6, 13, 2.5);
  } else if (hairStyle === 'curly') {
    for (const [cx, cy] of [[-7, -5], [-4, -9], [1, -10], [6, -7], [-8, 1]]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (hairStyle === 'beanie') {
    ctx.fillStyle = '#c92a2a';
    ctx.beginPath();
    ctx.ellipse(0, -6, 9.5, 6.5, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe58f';
    ctx.fillRect(-9, -6, 18, 2.5);
  } else if (hairStyle === 'cap') {
    ctx.fillStyle = '#1d1f2b';
    ctx.beginPath();
    ctx.ellipse(0, -6, 9.5, 5.5, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffcf33';
    ctx.fillRect(-2, -6, 14, 2.5);
  } else if (hairStyle === 'bandana') {
    ctx.fillStyle = '#ff2e55';
    ctx.fillRect(-9, -8, 18, 4.5);
    ctx.fillRect(-12, -6, 4, 7);
  }

  // Expressive Eyes & Mouth (River City Ransom charm!)
  if (glasses && !plastered) {
    ctx.fillStyle = '#0a0b14';
    ctx.fillRect(0, -3, 9, 4);
    ctx.fillStyle = '#2cf2ff';
    ctx.fillRect(2, -2, 3, 1.5);
  } else if (expr === 'ko') {
    // Classic X-eyes!
    ctx.strokeStyle = '#080912';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(1, -3);
    ctx.lineTo(5, 1);
    ctx.moveTo(5, -3);
    ctx.lineTo(1, 1);
    ctx.stroke();
  } else if (expr === 'panic' || expr === 'scream' || plastered) {
    // Huge wide-eyed Paul Hackett panic eyes!
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(1, -4, 5, 5);
    ctx.fillStyle = '#080912';
    ctx.fillRect(3.5, -2.5, 2, 2);
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(2, -3, 4, 3);
    ctx.fillStyle = '#080912';
    ctx.fillRect(4, -2.5, 2, 2);
    if (expr === 'fierce') {
      ctx.fillRect(1, -4.5, 6, 1.5);
    }
  }

  // Mouth
  ctx.fillStyle = '#180c12';
  if (expr === 'scream' || expr === 'hurt') {
    ctx.beginPath();
    ctx.ellipse(4, 4, 2.8, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (expr === 'smug') {
    ctx.fillRect(2, 4, 5, 1.5);
  } else if (expr === 'fierce') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(2, 3.5, 5, 2);
  } else {
    ctx.fillRect(3, 4, 3.5, 1.2);
  }
}

export function drawProp(ctx: CanvasRenderingContext2D, p: Prop, screenX: number, screenY: number): void {
  const x = Math.round(screenX);
  const y = Math.round(screenY - p.z);

  ctx.save();
  ctx.translate(x, y);
  if (p.thrown) ctx.rotate(p.rot);

  switch (p.kind) {
    case 'plaster_bagel':
    case 'bagel_food': {
      const isPlaster = p.kind === 'plaster_bagel';
      ctx.fillStyle = '#090a12';
      ctx.beginPath();
      ctx.arc(0, -6, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isPlaster ? '#edf3ff' : '#d89a4a';
      ctx.beginPath();
      ctx.arc(0, -6, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, -6, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#090a12';
      ctx.beginPath();
      ctx.arc(0, -6, 2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'scream_sculpture': {
      // Kiki's iconic Munch Scream sculpture!
      ctx.fillStyle = '#090a12';
      ctx.beginPath();
      ctx.ellipse(0, -18, 12, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f2f6ff';
      ctx.beginPath();
      ctx.ellipse(0, -18, 10, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cfd9ea';
      ctx.beginPath();
      ctx.ellipse(-3, -16, 5, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      // Hands on cheeks + screaming oval mouth
      ctx.fillStyle = '#090a12';
      ctx.fillRect(-5, -24, 3, 3);
      ctx.fillRect(2, -24, 3, 3);
      ctx.beginPath();
      ctx.ellipse(0, -14, 3.5, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'tropic_book': {
      ctx.fillStyle = '#090a12';
      ctx.fillRect(-9, -12, 18, 13);
      ctx.fillStyle = '#e83b56';
      ctx.fillRect(-8, -11, 16, 11);
      ctx.fillStyle = '#ffe58f';
      ctx.fillRect(-5, -9, 10, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-8, -2, 16, 2);
      break;
    }

    case 'clippers': {
      ctx.fillStyle = '#090a12';
      ctx.fillRect(-9, -9, 18, 10);
      ctx.fillStyle = '#ff2e88';
      ctx.fillRect(-8, -8, 12, 8);
      ctx.fillStyle = '#d8e4ff';
      ctx.fillRect(4, -9, 5, 10);
      break;
    }

    case 'coaster_shuriken': {
      ctx.fillStyle = '#fff5d6';
      ctx.beginPath();
      ctx.arc(0, -4, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ff2e88';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#181420';
      ctx.fillRect(-3, -6, 6, 4);
      break;
    }

    case 'ice_bomb': {
      ctx.fillStyle = '#2cf2ff';
      ctx.beginPath();
      ctx.arc(0, -10, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f2b866';
      ctx.beginPath();
      ctx.moveTo(-5, -6);
      ctx.lineTo(5, -6);
      ctx.lineTo(0, 4);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'bar_stool': {
      ctx.fillStyle = '#090a12';
      ctx.fillRect(-9, -24, 18, 24);
      ctx.fillStyle = '#d62848';
      roundRect(ctx, -10, -26, 20, 7, 3);
      ctx.fill();
      ctx.fillStyle = '#aab6cf';
      ctx.fillRect(-6, -19, 2.5, 19);
      ctx.fillRect(3.5, -19, 2.5, 19);
      ctx.fillRect(-6, -9, 12, 2);
      break;
    }

    case 'trash_can': {
      ctx.fillStyle = '#090a12';
      roundRect(ctx, -14, -32, 28, 32, 3);
      ctx.fill();
      ctx.fillStyle = '#5a657d';
      ctx.fillRect(-12, -30, 24, 28);
      ctx.fillStyle = '#8290ad';
      for (let i = -9; i <= 9; i += 6) ctx.fillRect(i, -28, 2, 24);
      ctx.fillStyle = '#75829c';
      ctx.fillRect(-14, -34, 28, 5);
      break;
    }

    case 'phone_booth': {
      // Classic 1985 NYNEX street phone booth!
      ctx.fillStyle = '#090a12';
      ctx.fillRect(-16, -64, 32, 64);
      ctx.fillStyle = '#223861';
      ctx.fillRect(-14, -62, 28, 60);
      ctx.fillStyle = 'rgba(44, 242, 255, 0.32)';
      ctx.fillRect(-11, -50, 22, 32);
      ctx.fillStyle = '#2cf2ff';
      ctx.fillRect(-14, -62, 28, 9);
      ctx.fillStyle = '#090a12';
      ctx.fillRect(-4, -40, 8, 12);
      break;
    }

    case 'amp_stack': {
      ctx.fillStyle = '#090a12';
      ctx.fillRect(-18, -42, 36, 42);
      ctx.fillStyle = '#241e2e';
      ctx.fillRect(-16, -40, 32, 38);
      ctx.fillStyle = '#ff2e88';
      ctx.fillRect(-14, -38, 28, 4);
      ctx.strokeStyle = '#60557a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -18, 10, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'flame_barrel': {
      ctx.fillStyle = '#090a12';
      ctx.fillRect(-14, -34, 28, 34);
      ctx.fillStyle = '#472622';
      ctx.fillRect(-12, -32, 24, 30);
      ctx.fillStyle = '#ff5228';
      ctx.beginPath();
      ctx.moveTo(-10, -32);
      ctx.lineTo(-4, -48 - (Date.now() % 100) * 0.06);
      ctx.lineTo(2, -36);
      ctx.lineTo(7, -50);
      ctx.lineTo(10, -32);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffe55c';
      ctx.beginPath();
      ctx.moveTo(-6, -32);
      ctx.lineTo(0, -43);
      ctx.lineTo(6, -32);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'coffee': {
      // Iconic NYC Anthora blue-and-white Greek coffee cup!
      ctx.fillStyle = '#090a12';
      ctx.fillRect(-6, -15, 12, 15);
      ctx.fillStyle = '#2d8cff';
      ctx.fillRect(-5, -14, 10, 13);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-5, -11, 10, 4);
      ctx.fillRect(-6, -16, 12, 3);
      break;
    }

    case 'diner_pie': {
      ctx.fillStyle = '#090a12';
      ctx.beginPath();
      ctx.moveTo(-10, -2);
      ctx.lineTo(10, -2);
      ctx.lineTo(0, -14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ff5c8a';
      ctx.beginPath();
      ctx.moveTo(-8, -3);
      ctx.lineTo(8, -3);
      ctx.lineTo(0, -12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffe29a';
      ctx.fillRect(-9, -4, 18, 3);
      break;
    }

    case 'coin_nickel':
    case 'coin_quarter': {
      const r = p.kind === 'coin_quarter' ? 6 : 4.5;
      ctx.fillStyle = '#090a12';
      ctx.beginPath();
      ctx.arc(0, -r, r + 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.kind === 'coin_quarter' ? '#ffdd57' : '#d0dbe8';
      ctx.beginPath();
      ctx.arc(0, -r, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-2, -r - 2, 2, 2);
      break;
    }

    case 'dollar_bill': {
      ctx.fillStyle = '#090a12';
      ctx.fillRect(-10, -10, 20, 11);
      ctx.fillStyle = '#46ff8a';
      ctx.fillRect(-9, -9, 18, 9);
      ctx.fillStyle = '#145a32';
      ctx.fillRect(-3, -7, 6, 5);
      break;
    }
  }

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
      // Flashing crimson sightline warning!
      ctx.save();
      ctx.strokeStyle = h.telegraphTimer % 6 < 3 ? '#ff2442' : '#ffffff';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(screenX, screenY - 34);
      ctx.lineTo(screenX + h.facing * 520, screenY - 34);
      ctx.stroke();
      ctx.restore();
    } else if (h.active) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = '#ffae34';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(screenX, screenY - 34);
      ctx.lineTo(screenX + h.facing * 520, screenY - 34);
      ctx.stroke();
      ctx.restore();
    }
    return;
  }

  if (h.kind === 'subway_steam') {
    // Iron subway grate on floor
    ctx.fillStyle = '#1b2824';
    ctx.fillRect(screenX - 22, screenY - 6, 44, 12);
    ctx.fillStyle = h.telegraphTimer > 0 && tick % 6 < 3 ? '#ffae34' : '#3d594f';
    for (let i = -18; i <= 14; i += 8) {
      ctx.fillRect(screenX + i, screenY - 4, 4, 8);
    }
    return;
  }

  // Telegraph warning lane banner before Checker Cab / Mister Softee barrels in!
  if (h.telegraphTimer > 0) {
    ctx.save();
    const blink = Math.floor(h.telegraphTimer / 5) % 2 === 0;
    ctx.fillStyle = blink ? 'rgba(255, 46, 136, 0.25)' : 'rgba(255, 174, 52, 0.14)';
    ctx.fillRect(0, screenY - 18, 640, 32);
    ctx.strokeStyle = blink ? '#ff2e88' : '#ffae34';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 8]);
    ctx.strokeRect(4, screenY - 18, 632, 32);
    ctx.restore();
    return;
  }

  if (!h.active) return;

  ctx.save();
  ctx.translate(Math.round(screenX), Math.round(screenY));
  ctx.scale(h.facing, 1);

  if (h.kind === 'checker_cab') {
    // 1985 NYC Yellow Checker Cab!
    ctx.fillStyle = '#090a12';
    roundRect(ctx, -60, -44, 120, 38, 6);
    ctx.fill();
    ctx.fillStyle = '#f5be18';
    roundRect(ctx, -58, -32, 116, 24, 4);
    ctx.fill();
    // Cabin roof
    ctx.fillStyle = '#ffcf33';
    roundRect(ctx, -34, -48, 64, 20, 5);
    ctx.fill();
    // Glowing windows
    ctx.fillStyle = '#1c2b48';
    ctx.fillRect(-28, -44, 24, 12);
    ctx.fillRect(0, -44, 24, 12);
    // Roof TAXI light
    ctx.fillStyle = '#fff5b8';
    ctx.fillRect(-10, -54, 20, 6);
    // Iconic Black & White Checker Stripe!
    for (let cx = -54; cx < 50; cx += 8) {
      ctx.fillStyle = '#11121a';
      ctx.fillRect(cx, -22, 4, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx + 4, -22, 4, 4);
    }
    // Wheels
    drawWheel(ctx, -34, -6, tick);
    drawWheel(ctx, 34, -6, tick);
    // Blazing Headlight & Akira Red Taillight
    ctx.fillStyle = '#fff9d6';
    ctx.fillRect(54, -26, 6, 8);
    ctx.fillStyle = '#ff1e4d';
    ctx.fillRect(-60, -26, 5, 9);
  } else if (h.kind === 'mister_softee') {
    // Iconic 1985 MISTER SOFTEE ICE CREAM TRUCK!
    ctx.fillStyle = '#090a12';
    roundRect(ctx, -74, -68, 148, 62, 6);
    ctx.fill();
    // Cream-white upper body
    ctx.fillStyle = '#f2f7ff';
    roundRect(ctx, -72, -66, 144, 34, 5);
    ctx.fill();
    // Classic Mister Softee royal blue lower body
    ctx.fillStyle = '#1e6ec8';
    roundRect(ctx, -72, -34, 144, 26, 3);
    ctx.fill();
    // Red accent trim + crisp MISTER SOFTEE side stripe badge!
    ctx.fillStyle = '#e62e4d';
    ctx.fillRect(-72, -36, 144, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-44, -26, 76, 10);
    ctx.fillStyle = '#1e6ec8';
    ctx.fillRect(-40, -24, 68, 2);
    ctx.fillRect(-40, -19, 58, 2);
    // Roof flashing ice-cream beacon!
    ctx.fillStyle = tick % 12 < 6 ? '#ff2e88' : '#2cf2ff';
    ctx.beginPath();
    ctx.arc(36, -71, 4.5, 0, Math.PI * 2);
    ctx.fill();
    // Roof giant swirling soft-serve cone!
    ctx.fillStyle = '#f2b866';
    ctx.fillRect(-12, -78, 14, 12);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-5, -84, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-5, -92, 6, 0, Math.PI * 2);
    ctx.fill();
    // Front windshield
    ctx.fillStyle = '#1b3556';
    ctx.fillRect(42, -60, 26, 22);
    // Service window (glows bright emerald when OPEN for plaster bagel counterattacks!)
    ctx.fillStyle = h.windowOpen ? '#46ff8a' : '#253954';
    ctx.fillRect(-38, -58, 56, 20);
    if (h.windowOpen) {
      ctx.fillStyle = '#0d1a26';
      ctx.fillRect(-34, -54, 48, 14);
      // Gail's enraged silhouette waving inside window!
      ctx.fillStyle = '#c94a24';
      ctx.beginPath();
      ctx.arc(-10, -47, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5c6a8';
      ctx.beginPath();
      ctx.arc(-10, -45, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Wheels
    drawWheel(ctx, -44, -6, tick);
    drawWheel(ctx, 44, -6, tick);
    // Headlights & Akira Taillights
    ctx.fillStyle = '#fff9d6';
    ctx.fillRect(68, -26, 6, 10);
    ctx.fillStyle = '#ff1e4d';
    ctx.fillRect(-74, -26, 5, 11);
  }

  ctx.restore();
}

function drawWheel(ctx: CanvasRenderingContext2D, x: number, y: number, tick: number): void {
  ctx.fillStyle = '#090a12';
  ctx.beginPath();
  ctx.arc(x, y, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#252938';
  ctx.beginPath();
  ctx.arc(x, y, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b4c2dc';
  ctx.beginPath();
  ctx.arc(x, y, 4, 0, Math.PI * 2);
  ctx.fill();
  const a = (tick * 0.45) % (Math.PI * 2);
  ctx.fillStyle = '#090a12';
  ctx.fillRect(x + Math.cos(a) * 2 - 1, y + Math.sin(a) * 2 - 1, 2, 2);
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
