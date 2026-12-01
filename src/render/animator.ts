import { ATTACK_DATA } from '../game/constants';
import type { Fighter } from '../game/types';

export type FaceExpression = 'neutral' | 'panic' | 'fierce' | 'hurt' | 'ko' | 'smug' | 'scream';

export interface ArticulatedPose {
  hipY: number;
  torsoLean: number; // radians
  headTilt: number;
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
  const base: ArticulatedPose = {
    hipY: 0,
    torsoLean: 0.04,
    headTilt: 0,
    frontShoulder: 0.35,
    frontElbow: -1.15,
    backShoulder: -0.25,
    backElbow: -1.25,
    frontHip: 0.14,
    frontKnee: 0.18,
    backHip: -0.18,
    backKnee: 0.22,
    tieAngle: Math.sin(t * 4) * 0.12,
    coatSweep: Math.sin(t * 3.2) * 0.08,
    squashX: 1,
    squashY: 1,
    bodyRotation: 0,
    expression: f.archetype === 'paul' ? 'panic' : 'neutral',
    smearArc: null,
  };

  switch (f.state) {
    case 'idle': {
      const breath = Math.sin(t * 5.2);
      base.hipY = breath * 1.4;
      base.frontShoulder = 0.42 + breath * 0.07;
      base.backShoulder = -0.32 - breath * 0.06;
      base.frontElbow = -1.35 + breath * 0.05;
      base.backElbow = -1.45;
      base.tieAngle = Math.sin(t * 3.8) * 0.14;
      base.expression = f.archetype === 'paul' && f.hp < f.maxHp * 0.45 ? 'scream' : f.archetype === 'paul' ? 'panic' : 'neutral';
      return base;
    }

    case 'walk': {
      const ph = t * 11.5;
      const stride = Math.sin(ph);
      const lift = Math.abs(Math.cos(ph));
      base.hipY = -lift * 3.2;
      base.torsoLean = 0.14 + Math.sin(ph * 2) * 0.03;
      base.frontHip = stride * 0.62;
      base.frontKnee = Math.max(0.08, -Math.cos(ph) * 0.68 + 0.25);
      base.backHip = -stride * 0.62;
      base.backKnee = Math.max(0.08, Math.cos(ph) * 0.68 + 0.25);
      base.frontShoulder = -stride * 0.58 + 0.15;
      base.frontElbow = -1.1;
      base.backShoulder = stride * 0.58 - 0.1;
      base.backElbow = -1.15;
      base.tieAngle = -0.35 + Math.sin(ph) * 0.22;
      base.coatSweep = -0.32 - lift * 0.14;
      return base;
    }

    case 'run': {
      const ph = t * 17.5;
      const stride = Math.sin(ph);
      const lift = Math.abs(Math.cos(ph));
      base.hipY = -lift * 5.5 + 2;
      base.torsoLean = 0.34;
      base.headTilt = -0.18;
      base.frontHip = stride * 0.95;
      base.frontKnee = Math.max(0.12, -Math.cos(ph) * 1.05 + 0.35);
      base.backHip = -stride * 0.95;
      base.backKnee = Math.max(0.12, Math.cos(ph) * 1.05 + 0.35);
      base.frontShoulder = -stride * 0.95;
      base.frontElbow = -1.45;
      base.backShoulder = stride * 0.95;
      base.backElbow = -1.45;
      base.tieAngle = -0.85 + Math.sin(ph) * 0.25;
      base.coatSweep = -0.75;
      base.expression = 'fierce';
      return base;
    }

    case 'attack1': {
      const dur = ATTACK_DATA.attack1.duration;
      const p = 1 - f.stateTimer / dur;
      const thrust = p < 0.25 ? -0.4 * (p / 0.25) : p < 0.6 ? easeOutCubic((p - 0.25) / 0.35) : 1 - (p - 0.6) / 0.4;
      base.torsoLean = 0.18 + thrust * 0.2;
      base.frontShoulder = -0.15 - thrust * 1.35;
      base.frontElbow = -1.4 + thrust * 1.32;
      base.backShoulder = 0.55;
      base.backElbow = -1.6;
      base.frontHip = 0.36;
      base.backHip = -0.42;
      base.tieAngle = -0.5 * thrust;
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
      const dur = ATTACK_DATA.attack2.duration;
      const p = 1 - f.stateTimer / dur;
      const thrust = p < 0.25 ? -0.35 * (p / 0.25) : p < 0.62 ? easeOutCubic((p - 0.25) / 0.37) : 1 - (p - 0.62) / 0.38;
      base.torsoLean = 0.26 + thrust * 0.22;
      base.backShoulder = -0.2 - thrust * 1.45;
      base.backElbow = -1.35 + thrust * 1.3;
      base.frontShoulder = 0.65;
      base.frontElbow = -1.5;
      base.frontHip = 0.48;
      base.backHip = -0.5;
      base.tieAngle = -0.75 * thrust;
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
      // Snappy spinning low/mid kick or tie-whip!
      const dur = ATTACK_DATA.attack3.duration;
      const p = 1 - f.stateTimer / dur;
      const kick = p < 0.25 ? 0 : p < 0.65 ? easeOutCubic((p - 0.25) / 0.4) : 1 - (p - 0.65) / 0.35;
      base.torsoLean = -0.25 * kick;
      base.frontHip = -1.45 * kick;
      base.frontKnee = 0.12;
      base.backHip = 0.25;
      base.backKnee = 0.3;
      base.frontShoulder = 0.7;
      base.backShoulder = -0.8;
      base.tieAngle = 0.9 * kick;
      base.expression = 'fierce';
      if (p >= 0.25 && p <= 0.68) {
        base.smearArc = {
          active: true,
          x: 22,
          y: -26,
          radius: 28,
          startAngle: -0.35,
          endAngle: 0.95,
          color: '#ff2e88',
        };
      }
      return base;
    }

    case 'attack4': {
      // Heavy Akira-style Rising Uppercut / Haymaker Finisher!
      const dur = ATTACK_DATA.attack4.duration;
      const p = 1 - f.stateTimer / dur;
      const swing = p < 0.26 ? -0.55 * (p / 0.26) : p < 0.62 ? easeOutCubic((p - 0.26) / 0.36) : 1 - (p - 0.62) / 0.38;
      base.hipY = p < 0.26 ? 5 : -8 * Math.max(0, swing);
      base.torsoLean = -0.22 * swing + 0.15;
      base.frontShoulder = -2.45 * swing + 0.5;
      base.frontElbow = -0.3;
      base.backShoulder = 0.9;
      base.frontHip = 0.55;
      base.backHip = -0.55;
      base.tieAngle = -1.1 * swing;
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
      base.torsoLean = 0.55;
      base.hipY = -4;
      base.frontShoulder = -1.35;
      base.frontElbow = -0.9;
      base.backShoulder = 1.1;
      base.frontHip = -0.8;
      base.frontKnee = 1.25;
      base.backHip = 0.7;
      base.tieAngle = -1.25;
      base.coatSweep = -1.1;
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
      base.torsoLean = rising ? 0.12 : 0.24;
      base.frontHip = rising ? -0.85 : -0.45;
      base.frontKnee = 1.2;
      base.backHip = rising ? 0.4 : 0.15;
      base.backKnee = 0.95;
      base.frontShoulder = rising ? -1.4 : -0.7;
      base.backShoulder = rising ? -1.1 : 0.4;
      base.tieAngle = rising ? 0.55 : -0.9;
      base.expression = f.archetype === 'paul' ? 'panic' : 'fierce';
      return base;
    }

    case 'jumpKick': {
      base.torsoLean = -0.35;
      base.frontHip = -1.55;
      base.frontKnee = 0.05;
      base.backHip = -0.45;
      base.backKnee = 1.45;
      base.frontShoulder = 0.85;
      base.backShoulder = -1.15;
      base.tieAngle = -1.2;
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
      base.torsoLean = Math.sin(spin) * 0.25;
      base.frontShoulder = -1.5 + Math.cos(spin) * 0.5;
      base.frontElbow = -0.15;
      base.backShoulder = 1.5 - Math.cos(spin) * 0.5;
      base.backElbow = -0.15;
      base.frontHip = Math.sin(spin) * 0.7;
      base.backHip = -Math.sin(spin) * 0.7;
      base.tieAngle = Math.sin(spin * 1.4) * 1.4;
      base.coatSweep = -1.2;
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

    case 'grabHold': {
      base.torsoLean = 0.2;
      base.frontShoulder = -1.15;
      base.frontElbow = -0.45;
      base.backShoulder = -1.05;
      base.backElbow = -0.5;
      base.expression = 'fierce';
      return base;
    }

    case 'throw':
    case 'throwItem': {
      base.torsoLean = 0.38;
      base.frontShoulder = -1.55;
      base.frontElbow = -0.15;
      base.backShoulder = 0.85;
      base.tieAngle = -0.8;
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
      base.torsoLean = 0.75;
      base.frontHip = -0.8;
      base.frontKnee = 1.3;
      base.frontShoulder = 0.4;
      base.frontElbow = -0.2;
      return base;
    }

    case 'windup': {
      // Clear orange/red telegraph crouch before enemy strike!
      base.hipY = 4;
      base.torsoLean = -0.25;
      base.frontShoulder = 0.95;
      base.frontElbow = -1.3;
      base.squashX = 1.1;
      base.squashY = 0.9;
      base.expression = 'fierce';
      return base;
    }

    case 'hurt':
    case 'grabbed': {
      base.torsoLean = -0.32;
      base.headTilt = -0.35;
      base.frontShoulder = -0.7;
      base.backShoulder = 0.5;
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
      base.frontShoulder = -1.2;
      base.backShoulder = 0.9;
      base.frontHip = -0.35;
      base.backHip = 0.25;
      base.expression = f.state === 'ko' ? 'ko' : 'hurt';
      return base;
    }

    case 'getup': {
      const p = easeInOut(1 - f.stateTimer / 16);
      base.hipY = 12 * (1 - p);
      base.torsoLean = 0.5 * (1 - p);
      base.frontHip = -0.7 * (1 - p);
      base.frontKnee = 1.2 * (1 - p);
      base.expression = 'fierce';
      return base;
    }

    case 'victory': {
      const bounce = Math.abs(Math.sin(t * 7));
      base.hipY = -bounce * 6;
      base.frontShoulder = -2.4;
      base.frontElbow = -0.2;
      base.backShoulder = -2.2;
      base.backElbow = -0.2;
      base.expression = 'smug';
      return base;
    }
  }
}
