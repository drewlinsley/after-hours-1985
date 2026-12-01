import { ATTACK_DATA } from '../game/constants';
import type { Fighter } from '../game/types';

export type FaceExpression = 'neutral' | 'panic' | 'fierce' | 'hurt' | 'ko' | 'smug' | 'scream';

export interface ArticulatedPose {
  hipY: number;
  torsoLean: number; // radians (+ leans forward toward facing direction)
  headTilt: number;
  // Limb sign convention (in drawLimb: jx = x + sin(ang1)*len1, jy = y + cos(ang1)*len1):
  //   ang1 > 0 => upper limb points FORWARD (+X); ang1 < 0 => points BACKWARD (-X)
  //   For LEGS: human knee bends BACKWARD => knee <= 0
  //   For ARMS: human elbow bends FORWARD/UPWARD => elbow >= 0
  frontShoulder: number;
  frontElbow: number;
  backShoulder: number;
  backElbow: number;
  frontHip: number;
  frontKnee: number;
  backHip: number;
  backKnee: number;
  tieAngle: number;
  coatSweep: number;
  squashX: number;
  squashY: number;
  bodyRotation: number;
  expression: FaceExpression;
  smearArc: {
    active: boolean;
    x: number;
    y: number;
    radius: number;
    startAngle: number;
    endAngle: number;
    color: string;
  } | null;
}

function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 3);
}

function easeInOut(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

export function computeFighterPose(f: Fighter): ArticulatedPose {
  const t = f.animTime;
  // Classic crisp arcade brawler idle stance: forward guard fists, knees slightly bent backward!
  const base: ArticulatedPose = {
    hipY: 0,
    torsoLean: 0.06,
    headTilt: 0,
    frontShoulder: -0.18,
    frontElbow: 1.55,
    backShoulder: 0.24,
    backElbow: 1.45,
    frontHip: 0.24,
    frontKnee: -0.22,
    backHip: -0.22,
    backKnee: -0.18,
    tieAngle: Math.sin(t * 4) * 0.1,
    coatSweep: Math.sin(t * 3.2) * 0.06,
    squashX: 1,
    squashY: 1,
    bodyRotation: 0,
    expression: f.archetype === 'paul' ? 'panic' : 'neutral',
    smearArc: null,
  };

  switch (f.state) {
    case 'idle': {
      const breath = Math.sin(t * 5.2);
      base.hipY = breath * 1.3;
      base.frontShoulder = -0.2 + breath * 0.08;
      base.frontElbow = 1.52 + breath * 0.06;
      base.backShoulder = 0.26 - breath * 0.06;
      base.backElbow = 1.42;
      base.tieAngle = Math.sin(t * 3.8) * 0.12;
      base.expression =
        f.archetype === 'paul' && f.hp < f.maxHp * 0.45
          ? 'scream'
          : f.archetype === 'paul'
          ? 'panic'
          : 'neutral';
      return base;
    }

    case 'walk': {
      // Anatomically true FORWARD stride:
      // As ph advances, when sin(ph) rises (cos(ph) > 0), leg swings FORWARD -> knee lifts/bends BACKWARD (negative).
      // When sin(ph) falls (cos(ph) < 0), foot is planted pushing BACKWARD -> leg straightens to propel forward!
      const ph = t * 11.2;
      const frontSwing = Math.sin(ph);
      const frontLift = Math.max(0, Math.cos(ph)); // high during forward swing!
      const backSwing = -frontSwing;
      const backLift = Math.max(0, -Math.cos(ph));

      base.hipY = -Math.abs(Math.cos(ph)) * 2.6;
      base.torsoLean = 0.12 + Math.sin(ph * 2) * 0.025;

      base.frontHip = frontSwing * 0.56 + frontLift * 0.14;
      base.frontKnee = -(0.08 + frontLift * 0.82);

      base.backHip = backSwing * 0.56 + backLift * 0.14;
      base.backKnee = -(0.08 + backLift * 0.82);

      // Opposite arm counter-swing with elbows naturally bent forward (+)!
      base.frontShoulder = -frontSwing * 0.52;
      base.frontElbow = 0.95 + Math.max(0, -frontSwing) * 0.35;
      base.backShoulder = frontSwing * 0.52;
      base.backElbow = 0.95 + Math.max(0, frontSwing) * 0.35;

      base.tieAngle = 0.28 + Math.sin(ph) * 0.14;
      base.coatSweep = 0.28 + Math.abs(frontSwing) * 0.14;
      return base;
    }

    case 'run': {
      // Energetic forward sprint!
      const ph = t * 17.2;
      const frontSwing = Math.sin(ph);
      const frontLift = Math.max(0, Math.cos(ph));
      const backSwing = -frontSwing;
      const backLift = Math.max(0, -Math.cos(ph));

      base.hipY = -Math.abs(Math.cos(ph)) * 4.8 + 1.5;
      base.torsoLean = 0.28;
      base.headTilt = -0.14;

      base.frontHip = frontSwing * 0.82 + frontLift * 0.22;
      base.frontKnee = -(0.12 + frontLift * 1.18);

      base.backHip = backSwing * 0.82 + backLift * 0.22;
      base.backKnee = -(0.12 + backLift * 1.18);

      base.frontShoulder = -frontSwing * 0.85;
      base.frontElbow = 1.35;
      base.backShoulder = frontSwing * 0.85;
      base.backElbow = 1.35;

      base.tieAngle = 0.72 + Math.sin(ph) * 0.18;
      base.coatSweep = 0.62;
      base.expression = 'fierce';
      return base;
    }

    case 'attack1': {
      // Snappy forward Lead Jab!
      const dur = ATTACK_DATA.attack1.duration;
      const p = 1 - f.stateTimer / dur;
      const thrust =
        p < 0.24
          ? -0.25 * (p / 0.24)
          : p < 0.6
          ? easeOutCubic((p - 0.24) / 0.36)
          : 1 - (p - 0.6) / 0.4;
      base.torsoLean = 0.14 + thrust * 0.18;
      base.frontShoulder = 0.1 + thrust * 1.42; // Extends straight FORWARD (+X)!
      base.frontElbow = 1.45 - thrust * 1.35;
      base.backShoulder = -0.45;
      base.backElbow = 1.55;
      base.frontHip = 0.38;
      base.frontKnee = -0.28;
      base.backHip = -0.42;
      base.backKnee = -0.12;
      base.tieAngle = -0.42 * thrust;
      base.squashX = 1 + thrust * 0.08;
      base.squashY = 1 - thrust * 0.05;
      base.expression = 'fierce';
      if (p >= 0.22 && p <= 0.62) {
        base.smearArc = {
          active: true,
          x: 24,
          y: -38,
          radius: 18,
          startAngle: -0.65,
          endAngle: 0.45,
          color: '#2cf2ff',
        };
      }
      return base;
    }

    case 'attack2': {
      // Heavy Straight Cross!
      const dur = ATTACK_DATA.attack2.duration;
      const p = 1 - f.stateTimer / dur;
      const thrust =
        p < 0.25
          ? -0.28 * (p / 0.25)
          : p < 0.62
          ? easeOutCubic((p - 0.25) / 0.37)
          : 1 - (p - 0.62) / 0.38;
      base.torsoLean = 0.2 + thrust * 0.22;
      base.backShoulder = 0.15 + thrust * 1.45;
      base.backElbow = 1.4 - thrust * 1.32;
      base.frontShoulder = -0.55;
      base.frontElbow = 1.45;
      base.frontHip = 0.46;
      base.frontKnee = -0.32;
      base.backHip = -0.48;
      base.backKnee = -0.1;
      base.tieAngle = -0.6 * thrust;
      base.squashX = 1 + thrust * 0.1;
      base.expression = 'fierce';
      if (p >= 0.25 && p <= 0.65) {
        base.smearArc = {
          active: true,
          x: 28,
          y: -36,
          radius: 22,
          startAngle: -0.8,
          endAngle: 0.55,
          color: '#ffae34',
        };
      }
      return base;
    }

    case 'attack3': {
      // Snappy Forward High Snap Kick (+X)!
      const dur = ATTACK_DATA.attack3.duration;
      const p = 1 - f.stateTimer / dur;
      const kick =
        p < 0.24
          ? 0
          : p < 0.64
          ? easeOutCubic((p - 0.24) / 0.4)
          : 1 - (p - 0.64) / 0.36;
      base.torsoLean = -0.22 * kick;
      base.frontHip = 0.2 + kick * 1.38; // Leg snaps FORWARD & UP!
      base.frontKnee = -0.06;
      base.backHip = -0.24;
      base.backKnee = -0.18;
      base.frontShoulder = -0.65;
      base.frontElbow = 1.25;
      base.backShoulder = 0.72;
      base.backElbow = 1.2;
      base.tieAngle = 0.7 * kick;
      base.expression = 'fierce';
      if (p >= 0.25 && p <= 0.68) {
        base.smearArc = {
          active: true,
          x: 24,
          y: -26,
          radius: 28,
          startAngle: -0.45,
          endAngle: 0.75,
          color: '#ff2e88',
        };
      }
      return base;
    }

    case 'attack4': {
      // Rising Uppercut / Haymaker Finisher sweeping FORWARD & UP!
      const dur = ATTACK_DATA.attack4.duration;
      const p = 1 - f.stateTimer / dur;
      const swing =
        p < 0.26
          ? -0.35 * (p / 0.26)
          : p < 0.62
          ? easeOutCubic((p - 0.26) / 0.36)
          : 1 - (p - 0.62) / 0.38;
      base.hipY = p < 0.26 ? 5 : -7 * Math.max(0, swing);
      base.torsoLean = -0.14 * swing + 0.16;
      base.frontShoulder = 0.35 + swing * 2.15; // Sweeps forward & straight up into the sky!
      base.frontElbow = 0.45;
      base.backShoulder = -0.75;
      base.backElbow = 1.3;
      base.frontHip = 0.52;
      base.frontKnee = -0.3;
      base.backHip = -0.5;
      base.backKnee = -0.1;
      base.tieAngle = -0.95 * swing;
      base.squashX = 0.92 + Math.abs(swing) * 0.14;
      base.squashY = 1.08 - Math.abs(swing) * 0.08;
      base.expression = 'scream';
      if (p >= 0.24 && p <= 0.68) {
        base.smearArc = {
          active: true,
          x: 18,
          y: -44,
          radius: 34,
          startAngle: -1.6,
          endAngle: 0.5,
          color: '#ffae34',
        };
      }
      return base;
    }

    case 'runAttack': {
      // Flying Shoulder / Knee Tackle forward (+X)!
      base.torsoLean = 0.48;
      base.hipY = -4;
      base.frontShoulder = 1.25;
      base.frontElbow = 0.9;
      base.backShoulder = -0.95;
      base.backElbow = 1.1;
      base.frontHip = 0.92;
      base.frontKnee = -1.25;
      base.backHip = -0.68;
      base.backKnee = -0.25;
      base.tieAngle = -1.15;
      base.coatSweep = -1.0;
      base.expression = 'scream';
      base.smearArc = {
        active: true,
        x: 24,
        y: -34,
        radius: 26,
        startAngle: -0.9,
        endAngle: 0.9,
        color: '#2cf2ff',
      };
      return base;
    }

    case 'jump': {
      const rising = f.vz > 0;
      base.torsoLean = rising ? 0.1 : 0.22;
      base.frontHip = rising ? 0.82 : 0.42;
      base.frontKnee = -1.15;
      base.backHip = rising ? -0.35 : -0.15;
      base.backKnee = -0.92;
      base.frontShoulder = rising ? 1.35 : 0.75;
      base.frontElbow = 1.15;
      base.backShoulder = rising ? 1.05 : -0.35;
      base.backElbow = 1.2;
      base.tieAngle = rising ? 0.45 : -0.85;
      base.expression = f.archetype === 'paul' ? 'panic' : 'fierce';
      return base;
    }

    case 'jumpKick': {
      // Classic Double Dragon / TMNT Flying Forward Dropkick!
      base.torsoLean = -0.3;
      base.frontHip = 1.52; // Kick straight forward!
      base.frontKnee = -0.05;
      base.backHip = 0.45;
      base.backKnee = -1.35;
      base.frontShoulder = -0.78;
      base.frontElbow = 1.2;
      base.backShoulder = 1.1;
      base.backElbow = 0.85;
      base.tieAngle = -1.1;
      base.expression = 'fierce';
      base.smearArc = {
        active: true,
        x: 24,
        y: -18,
        radius: 26,
        startAngle: -0.4,
        endAngle: 0.85,
        color: '#ff2e88',
      };
      return base;
    }

    case 'special': {
      const spin = t * 28;
      base.hipY = -6 + Math.sin(spin) * 3;
      base.torsoLean = Math.sin(spin) * 0.22;
      base.frontShoulder = 1.55 + Math.cos(spin) * 0.45;
      base.frontElbow = 0.18;
      base.backShoulder = -1.55 - Math.cos(spin) * 0.45;
      base.backElbow = 0.18;
      base.frontHip = Math.sin(spin) * 0.65;
      base.frontKnee = -0.35;
      base.backHip = -Math.sin(spin) * 0.65;
      base.backKnee = -0.35;
      base.tieAngle = Math.sin(spin * 1.4) * 1.3;
      base.coatSweep = -1.1;
      base.expression = 'scream';
      base.smearArc = {
        active: true,
        x: 0,
        y: -34,
        radius: 46,
        startAngle: spin,
        endAngle: spin + Math.PI * 1.35,
        color: '#2cf2ff',
      };
      return base;
    }

    case 'hadouken': {
      base.torsoLean = 0.28;
      base.frontShoulder = 1.55;
      base.frontElbow = 0.08;
      base.backShoulder = 1.48;
      base.backElbow = 0.12;
      base.expression = 'scream';
      base.smearArc = {
        active: f.stateTimer > 8,
        x: 22,
        y: -36,
        radius: 22,
        startAngle: -1.1,
        endAngle: 1.1,
        color: '#2cf2ff',
      };
      return base;
    }

    case 'shoryuken': {
      base.torsoLean = -0.1;
      base.frontShoulder = 2.85;
      base.frontElbow = 0.08;
      base.backShoulder = -0.5;
      base.frontHip = 0.85;
      base.frontKnee = -1.2;
      base.expression = 'scream';
      base.smearArc = {
        active: true,
        x: 12,
        y: -48,
        radius: 36,
        startAngle: -Math.PI * 0.9,
        endAngle: 0.25,
        color: '#ffae34',
      };
      return base;
    }

    case 'tatsumaki': {
      const spin = t * 34;
      base.hipY = -8;
      base.frontHip = 1.5;
      base.frontKnee = -0.05;
      base.backHip = -0.5;
      base.backKnee = -1.1;
      base.expression = 'fierce';
      base.smearArc = {
        active: true,
        x: 0,
        y: -26,
        radius: 42,
        startAngle: spin,
        endAngle: spin + Math.PI * 1.45,
        color: '#ff2e88',
      };
      return base;
    }

    case 'grabHold': {
      base.torsoLean = 0.2;
      base.frontShoulder = 1.25;
      base.frontElbow = 0.35;
      base.backShoulder = 1.15;
      base.backElbow = 0.4;
      base.expression = 'fierce';
      return base;
    }

    case 'throw':
    case 'throwItem': {
      base.torsoLean = 0.34;
      base.frontShoulder = 1.55;
      base.frontElbow = 0.12;
      base.backShoulder = -0.75;
      base.backElbow = 1.1;
      base.tieAngle = -0.75;
      base.expression = 'fierce';
      base.smearArc = {
        active: true,
        x: 22,
        y: -40,
        radius: 24,
        startAngle: -1.3,
        endAngle: 0.4,
        color: '#ffe58f',
      };
      return base;
    }

    case 'pickup': {
      base.hipY = 10;
      base.torsoLean = 0.65;
      base.frontHip = 0.72;
      base.frontKnee = -1.2;
      base.frontShoulder = 0.35;
      base.frontElbow = 0.2;
      return base;
    }

    case 'windup': {
      // Clear telegraph crouch pulling fist back before striking!
      base.hipY = 4;
      base.torsoLean = -0.22;
      base.frontShoulder = -0.85;
      base.frontElbow = 1.35;
      base.frontHip = 0.34;
      base.frontKnee = -0.45;
      base.squashX = 1.1;
      base.squashY = 0.9;
      base.expression = 'fierce';
      return base;
    }

    case 'hurt':
    case 'grabbed': {
      base.torsoLean = -0.32;
      base.headTilt = -0.35;
      base.frontShoulder = 0.65;
      base.frontElbow = 0.75;
      base.backShoulder = -0.55;
      base.backElbow = 0.9;
      base.squashX = 0.88;
      base.squashY = 1.12;
      base.expression = 'hurt';
      return base;
    }

    case 'knockdown':
    case 'ko': {
      const airT = Math.min(1, f.z / 30);
      base.bodyRotation = -Math.PI * 0.48 * (1 - airT * 0.25);
      base.hipY = 18 * (1 - airT);
      base.frontShoulder = 1.15;
      base.frontElbow = 0.4;
      base.backShoulder = -0.85;
      base.backElbow = 0.5;
      base.frontHip = 0.35;
      base.frontKnee = -0.35;
      base.backHip = -0.25;
      base.backKnee = -0.25;
      base.expression = f.state === 'ko' ? 'ko' : 'hurt';
      return base;
    }

    case 'getup': {
      const p = easeInOut(1 - f.stateTimer / 16);
      base.hipY = 12 * (1 - p);
      base.torsoLean = 0.48 * (1 - p);
      base.frontHip = 0.72 * (1 - p);
      base.frontKnee = -1.15 * (1 - p);
      base.expression = 'fierce';
      return base;
    }

    case 'victory': {
      const bounce = Math.abs(Math.sin(t * 7));
      base.hipY = -bounce * 6;
      base.frontShoulder = 2.55;
      base.frontElbow = 0.22;
      base.backShoulder = 2.35;
      base.backElbow = 0.22;
      base.expression = 'smug';
      return base;
    }
  }
}
