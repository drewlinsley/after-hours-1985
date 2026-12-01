import { BTN_ATTACK, BTN_DOWN, BTN_JUMP, BTN_LEFT, BTN_RIGHT, BTN_UP, GRAVITY } from './constants';
import type { Fighter, InputState, NetGameEvent, Particle, SpeechBubble } from './types';

export type FinalePhase = 'basement_freeze' | 'van_escape' | 'office_9am';

export interface VanObstacle {
  x: number;
  y: number;
  vx: number;
  kind: 'tv' | 'scream' | 'paint';
}

export interface FinaleState {
  phase: FinalePhase;
  timer: number;
  // Phase 7A: June's Basement Flashlight Freeze
  airMeter: number; // 0..100
  escapeProgress: number; // 0..100
  flashlightX: number; // 40..600
  flashlightDir: number;
  flashlightWidth: number;
  caughtTimer: number;
  plasterArmor: number; // 3..0
  basementClearedTimer: number;
  // Phase 7B: Neil & Pepe's George Segal Van Escape
  doorHp: number;
  doorMaxHp: number;
  potholeTimer: number;
  shattered: boolean;
  shatterTimer: number;
  vanObstacles: VanObstacle[];
  vanBanterIndex: number;
  // Phase 7C: 9:00 AM MetLife Iron Gates -> Word Processor
  gateOpen: number; // 0..1
  officeProgress: number; // 0..1
  seated: boolean;
  typedChars: number;
  typingDoneTimer: number;
  cameraZoom: number;
}

const VAN_BANTER = [
  'PAUL: "HOW DID I GET HERE?! SAME AS IT EVER WAS!!"',
  'NEIL: "ART SURE IS UGLY, MAN!"',
  'PEPE: "THE UGLIER THE ART, THE MORE IT\'S WORTH!"',
  'NEIL: "I THINK IT\'S GEORGE SEGAL!"',
  'PEPE: "THE GUY FROM WHO\'S AFRAID OF VIRGINIA WOOLF?!"',
  'PAUL: "THIS IS NOT MY BEAUTIFUL LOFT!!"',
  'NEIL: "NO MAN, THE SCULPTOR!!"',
];

export const OFFICE_AUDIT_TYPE_STRING =
  '09:00 AM · ACCOUNT #00097 · SUBWAY FARE: $1.50 · STATUS: SURVIVED SOHO · STILL GOT IT...';

export function createFinaleState(): FinaleState {
  return {
    phase: 'basement_freeze',
    timer: 0,
    airMeter: 100,
    escapeProgress: 0,
    flashlightX: 540,
    flashlightDir: -1,
    flashlightWidth: 112,
    caughtTimer: 0,
    plasterArmor: 3,
    basementClearedTimer: 0,
    doorHp: 100,
    doorMaxHp: 100,
    potholeTimer: 90,
    shattered: false,
    shatterTimer: 0,
    vanObstacles: [],
    vanBanterIndex: 0,
    gateOpen: 0,
    officeProgress: 0,
    seated: false,
    typedChars: 0,
    typingDoneTimer: 0,
    cameraZoom: 1,
  };
}

export interface FinaleStepResult {
  completed: boolean;
  bonusScore: number;
}

export function stepFinale(
  st: FinaleState,
  players: Fighter[],
  inputs: Map<number, InputState>,
  events: NetGameEvent[],
  particles: Particle[],
  bubbles: SpeechBubble[],
  nextId: () => string
): FinaleStepResult {
  st.timer++;
  let bonusScore = 0;

  // Always tick player animations, hit-flash decay, and brief attack states during Finale!
  for (const p of players) {
    p.animTime += 1 / 60;
    if (p.flashTimer > 0) p.flashTimer--;
    if (p.stateTimer > 0) {
      p.stateTimer--;
      if (p.stateTimer === 0 && (p.state === 'attack1' || p.state === 'attack2')) {
        p.state = 'idle';
      }
    }
  }

  if (st.phase === 'basement_freeze') {
    // Keep all players coated in George Segal white papier-mache!
    for (const p of players) {
      p.plasterCoat = 1;
      p.hp = Math.max(p.hp, 20);
      p.z = 0;
    }

    if (st.basementClearedTimer > 0) {
      st.basementClearedTimer--;
      if (st.basementClearedTimer === 1) {
        // Transition to Phase 7B: Neil & Pepe's Van!
        st.phase = 'van_escape';
        st.timer = 0;
        st.doorHp = st.doorMaxHp;
        st.vanObstacles = [
          { x: 180, y: 245, vx: 2.2, kind: 'tv' },
          { x: 260, y: 300, vx: -1.8, kind: 'paint' },
        ];
        players.forEach((p, idx) => {
          p.x = 220 + idx * 42;
          p.y = 260 + (idx % 2) * 32;
          p.z = 0;
          p.vx = 0;
          p.vy = 0;
          p.vz = 0;
          p.facing = 1;
        });
        events.push({ type: 'music', music: 'once_in_a_lifetime' });
        bubbles.push({
          id: nextId(),
          x: 240,
          y: 120,
          text: 'NEIL: "WHOA! GEORGE SEGAL! LOAD IT IN THE VAN!"',
          timer: 130,
          maxTimer: 130,
          color: '#ffe58f',
        });
      }
      return { completed: false, bonusScore };
    }

    // Sweep Gail's volumetric flashlight cone across June's cellar
    const sweepSpeed = 2.6 + Math.sin(st.timer * 0.03) * 0.7;
    st.flashlightX += st.flashlightDir * sweepSpeed;
    if (st.flashlightX < 85) {
      st.flashlightX = 85;
      st.flashlightDir = 1;
    } else if (st.flashlightX > 555) {
      st.flashlightX = 555;
      st.flashlightDir = -1;
    }

    // Claustrophobic air ticks gently down while frozen
    st.airMeter = Math.max(15, st.airMeter - 0.14);
    if (st.caughtTimer > 0) st.caughtTimer--;

    for (const p of players) {
      const inp = inputs.get(p.slot) || { mask: 0, pressed: 0 };
      const moving = (inp.mask & (BTN_LEFT | BTN_RIGHT | BTN_UP | BTN_DOWN)) !== 0;
      const wiggling = (inp.pressed & (BTN_ATTACK | BTN_JUMP)) !== 0;
      const inBeam = Math.abs(p.x - st.flashlightX) < st.flashlightWidth * 0.52;

      if (moving || wiggling) {
        if (inBeam) {
          // Caught moving in Gail's flashlight!!
          if (st.caughtTimer <= 0) {
            st.caughtTimer = 46;
            st.plasterArmor = Math.max(0, st.plasterArmor - 1);
            st.escapeProgress = Math.max(0, st.escapeProgress - 10);
            p.flashTimer = 14;
            events.push({ type: 'sfx', sfx: 'hit_heavy' });
            events.push({ type: 'shake', intensity: 6 });
            bubbles.push({
              id: nextId(),
              x: p.x,
              y: p.y - 78,
              text: 'GAIL: "WAIT A SECOND—DID THAT STATUE MOVE?!"',
              timer: 75,
              maxTimer: 75,
              color: '#ff2e88',
            });
          }
        } else {
          // Safe wiggle out of the beam -> breathe & inch toward escape!
          const dx = (inp.mask & BTN_RIGHT ? 1 : 0) - (inp.mask & BTN_LEFT ? 1 : 0);
          p.x = Math.max(95, Math.min(545, p.x + dx * 1.8));
          p.facing = dx !== 0 ? (dx > 0 ? 1 : -1) : p.facing;
          st.airMeter = Math.min(100, st.airMeter + (wiggling ? 8 : 0.45));
          st.escapeProgress = Math.min(100, st.escapeProgress + (wiggling ? 5.5 : 0.38));
          bonusScore += wiggling ? 75 : 5;
          if (wiggling) {
            events.push({ type: 'sfx', sfx: 'pickup' });
          }
        }
      }
    }

    // Passive progress so players who master freezing never stall
    st.escapeProgress = Math.min(100, st.escapeProgress + 0.08);

    if (st.escapeProgress >= 100) {
      st.basementClearedTimer = 105;
      bonusScore += 2000;
      events.push({ type: 'sfx', sfx: 'go_chime' });
      bubbles.push({
        id: nextId(),
        x: 320,
        y: 135,
        text: 'GAIL: "NOBODY HERE! MOVE OUT!" · JUNE: "STAY FOREVER..."',
        timer: 100,
        maxTimer: 100,
        color: '#2cf2ff',
      });
    }
    return { completed: false, bonusScore };
  }

  if (st.phase === 'van_escape') {
    // Neil & Pepe George Segal banter!
    if (st.timer % 120 === 20 && !st.shattered) {
      const line = VAN_BANTER[st.vanBanterIndex % VAN_BANTER.length];
      st.vanBanterIndex++;
      bubbles.push({
        id: nextId(),
        x: 185,
        y: 120,
        text: line,
        timer: 105,
        maxTimer: 105,
        color: '#ffe58f',
      });
    }

    if (st.shattered) {
      st.shatterTimer--;
      if (st.shatterTimer <= 0) {
        // Transition to Phase 7C: 9:00 AM Metropolitan Life Iron Gates & Word Processor!
        st.phase = 'office_9am';
        st.timer = 0;
        st.gateOpen = 0;
        st.officeProgress = 0;
        st.seated = false;
        st.typedChars = 0;
        st.cameraZoom = 1;
        bubbles.length = 0;
        players.forEach((p, idx) => {
          p.plasterCoat = 0.22; // Subtle dusty plaster smudges on normal rumpled suit!
          p.flashTimer = 0;
          p.invulnTimer = 0;
          p.wearStage = 3;
          p.x = 76 + idx * 36;
          p.y = 278 + (idx % 2) * 18;
          p.z = 0;
          p.vx = 0;
          p.vy = 0;
          p.vz = 0;
          p.facing = 1;
          p.state = 'idle';
          p.stateTimer = 0;
        });
        events.push({ type: 'music', music: 'mozart' });
      }
      return { completed: false, bonusScore };
    }

    // Periodic Manhattan potholes -> double door-bash damage!
    st.potholeTimer--;
    const potholeActive = st.potholeTimer <= 26;
    if (st.potholeTimer <= 0) {
      st.potholeTimer = 115;
      events.push({ type: 'shake', intensity: 6 });
      events.push({ type: 'sfx', sfx: 'thud' });
      for (const p of players) {
        if (p.z === 0) p.vz = 5.5;
      }
    }

    // Sliding stolen art & TVs in the back of the van
    for (const obs of st.vanObstacles) {
      obs.x += obs.vx + (potholeActive ? Math.sign(obs.vx) * 1.4 : 0);
      if (obs.x < 105 || obs.x > 460) {
        obs.vx *= -1;
      }
    }

    // Control hopping George Segal plaster statues!
    for (const p of players) {
      p.plasterCoat = 1;
      const inp = inputs.get(p.slot) || { mask: 0, pressed: 0 };
      const dx = (inp.mask & BTN_RIGHT ? 1 : 0) - (inp.mask & BTN_LEFT ? 1 : 0);
      const dy = (inp.mask & BTN_DOWN ? 1 : 0) - (inp.mask & BTN_UP ? 1 : 0);
      p.x = Math.max(96, Math.min(510, p.x + dx * 3.1));
      p.y = Math.max(222, Math.min(326, p.y + dy * 2.1));
      if (dx !== 0) p.facing = dx > 0 ? 1 : -1;

      if ((inp.pressed & BTN_JUMP) && p.z === 0) {
        p.vz = 8.4;
        events.push({ type: 'sfx', sfx: 'jump' });
      }

      if (p.z > 0 || p.vz !== 0) {
        p.z += p.vz;
        p.vz -= GRAVITY;
        if (p.z <= 0) {
          p.z = 0;
          p.vz = 0;
        }
      }

      // Obstacle bump
      for (const obs of st.vanObstacles) {
        if (p.z < 14 && Math.abs(obs.x - p.x) < 24 && Math.abs(obs.y - p.y) < 18 && p.flashTimer <= 0) {
          p.flashTimer = 18;
          p.x = Math.max(96, p.x - 24);
          events.push({ type: 'sfx', sfx: 'hit_light' });
        }
      }

      // Body-slam the rattling rear van doors (x >= 435)!
      if ((inp.pressed & BTN_ATTACK) && p.x >= 435) {
        const dmg = potholeActive ? 22 : 13;
        st.doorHp = Math.max(0, st.doorHp - dmg);
        bonusScore += potholeActive ? 350 : 150;
        p.state = 'attack2';
        p.stateTimer = 10;
        p.vx = -4;
        events.push({ type: 'sfx', sfx: 'hit_heavy' });
        events.push({ type: 'shake', intensity: potholeActive ? 8 : 4 });
        for (let i = 0; i < 8; i++) {
          particles.push({
            x: 522,
            y: p.y,
            z: 36,
            vx: -2 - Math.random() * 4,
            vy: (Math.random() - 0.5) * 2,
            vz: 2 + Math.random() * 4,
            size: 3,
            color: '#ffe58f',
            alpha: 1,
            life: 20,
            maxLife: 20,
            kind: 'spark',
          });
        }
      }
    }

    if (st.doorHp <= 0) {
      // EPIC PLASTER SHATTER RIGHT OUTSIDE THE METLIFE IRON GATES!!
      st.shattered = true;
      st.shatterTimer = 95;
      bonusScore += 3000;
      events.push({ type: 'sfx', sfx: 'plaster_shatter' });
      events.push({ type: 'shake', intensity: 12 });
      events.push({ type: 'flash', color: '#fff8e1', intensity: 0.9 });
      for (let i = 0; i < 95; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 2 + Math.random() * 8;
        particles.push({
          x: 490,
          y: 270,
          z: 35,
          vx: Math.cos(ang) * spd,
          vy: (Math.random() - 0.5) * 3,
          vz: 2 + Math.random() * 7,
          size: 3 + Math.random() * 5,
          color: i % 3 === 0 ? '#dbe5f5' : '#ffffff',
          alpha: 1,
          life: 48 + Math.floor(Math.random() * 35),
          maxLife: 83,
          kind: 'plaster',
        });
      }
      bubbles.push({
        id: nextId(),
        x: 340,
        y: 135,
        text: 'CRASH!! RIGHT IN FRONT OF 25 MADISON AVE!!',
        timer: 90,
        maxTimer: 90,
        color: '#ffae34',
      });
    }
    return { completed: false, bonusScore };
  }

  // Phase 7C: 9:00 AM — METROPOLITAN LIFE IRON GATES -> WORD PROCESSOR TERMINAL!
  st.gateOpen = Math.min(1, st.gateOpen + 0.018);

  if (!st.seated) {
    let leadX = 76;
    for (const p of players) {
      const inp = inputs.get(p.slot) || { mask: 0, pressed: 0 };
      const dx = (inp.mask & BTN_RIGHT ? 1 : 0) - (inp.mask & BTN_LEFT ? 1 : 0);
      const dy = (inp.mask & BTN_DOWN ? 1 : 0) - (inp.mask & BTN_UP ? 1 : 0);
      p.x = Math.max(40, Math.min(525, p.x + dx * 2.5));
      p.y = Math.max(245, Math.min(315, p.y + dy * 1.6));
      p.state = dx !== 0 || dy !== 0 ? 'walk' : 'idle';
      if (dx !== 0) p.facing = dx > 0 ? 1 : -1;
      p.animTime += 1 / 60;

      // Trail dusty white plaster puffs with every exhausted step!
      if ((dx !== 0 || dy !== 0) && st.timer % 6 === 0) {
        particles.push({
          x: p.x,
          y: p.y,
          z: 6,
          vx: -p.facing * 0.6,
          vy: 0,
          vz: 0.6,
          size: 4 + Math.random() * 3,
          color: '#eef4ff',
          alpha: 0.7,
          life: 24,
          maxLife: 24,
          kind: 'dust',
        });
      }

      if (p.x > leadX) leadX = p.x;

      // Sit at the self-booting green CRT terminal on the right!
      if (p.x >= 475 && ((inp.pressed & (BTN_ATTACK | BTN_JUMP)) !== 0 || p.x >= 515)) {
        st.seated = true;
        st.typingDoneTimer = 250; // ~4.2 seconds of glorious Mozart word-processing!
        events.push({ type: 'sfx', sfx: 'register' });
        bubbles.push({
          id: nextId(),
          x: 470,
          y: 165,
          text: 'MASH BUTTONS TO TYPE YOUR 9:00 AM REPORT!!',
          timer: 100,
          maxTimer: 100,
          color: '#46ff8a',
        });
      }
    }
    st.officeProgress = Math.max(0, Math.min(1, (leadX - 76) / 420));
  } else {
    // Seated at the glowing green CRT word processor — mash keys/buttons as Scorsese's camera pulls back!
    st.typingDoneTimer--;
    st.cameraZoom = Math.max(0.66, st.cameraZoom - 0.0014);

    for (const p of players) {
      const inp = inputs.get(p.slot) || { mask: 0, pressed: 0 };
      if (inp.pressed !== 0) {
        st.typedChars = Math.min(OFFICE_AUDIT_TYPE_STRING.length, st.typedChars + 3);
        bonusScore += 120;
        events.push({ type: 'sfx', sfx: 'typewriter' });
      }
    }
    if (st.timer % 5 === 0) {
      st.typedChars = Math.min(OFFICE_AUDIT_TYPE_STRING.length, st.typedChars + 1);
    }

    if (st.typingDoneTimer <= 0) {
      return { completed: true, bonusScore: bonusScore + 5000 };
    }
  }

  return { completed: false, bonusScore };
}
