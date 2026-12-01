import { describe, expect, it } from 'vitest';
import {
  BTN_ATTACK,
  BTN_DOWN,
  BTN_JUMP,
  BTN_LEFT,
  BTN_RIGHT,
  BTN_SPECIAL,
  BTN_UP,
  getComboHeatDamageMult,
  getComboHeatLevel,
} from '../src/game/constants';
import { GameEngine } from '../src/game/engine';
import { InputManager } from '../src/game/input';
import type { InputState } from '../src/game/types';
import { computeFighterPose } from '../src/render/animator';

function stepFrames(engine: GameEngine, frames: number, p0: InputState = { mask: 0, pressed: 0 }): void {
  for (let i = 0; i < frames; i++) {
    const map = new Map<number, InputState>();
    map.set(0, i === 0 ? p0 : { mask: p0.mask, pressed: 0 });
    engine.step(map);
  }
}

describe('2.5D Beat-Em-Up Combat Engine', () => {
  it('enforces Z-plane depth tolerance: misses out-of-lane enemies and hits in-lane enemies', () => {
    const engine = new GameEngine();
    engine.startNewCampaign([{ slot: 0, charId: 'paul' }], 0, true);
    engine.mode = 'PLAYING';
    const paul = engine.fighters[0];
    paul.x = 200;
    paul.y = 260;
    paul.facing = 1;

    // Out-of-lane enemy (55px away in Y > 20px tolerance)
    const farEnemy = engine.createEnemyFighter('punk', 235, 315);
    // In-lane enemy (same Y lane, within 44px reach)
    const nearEnemy = engine.createEnemyFighter('punk', 235, 262);
    engine.fighters.push(farEnemy, nearEnemy);

    const farHpBefore = farEnemy.hp;
    const nearHpBefore = nearEnemy.hp;

    stepFrames(engine, 8, { mask: BTN_ATTACK, pressed: BTN_ATTACK });

    expect(farEnemy.hp).toBe(farHpBefore);
    expect(nearEnemy.hp).toBeLessThan(nearHpBefore);
  });

  it('chains a snappy 4-hit combo with input buffering and knocks down on finisher', () => {
    const engine = new GameEngine();
    engine.startNewCampaign([{ slot: 0, charId: 'paul' }], 0, true);
    engine.mode = 'PLAYING';
    const paul = engine.fighters[0];
    paul.x = 200;
    paul.y = 260;

    const tough = engine.createEnemyFighter('bouncer', 236, 260);
    tough.hp = 500;
    tough.maxHp = 500;
    engine.fighters.push(tough);

    // Chain 4 attacks cleanly
    for (let hit = 1; hit <= 4; hit++) {
      stepFrames(engine, 1, { mask: BTN_ATTACK, pressed: BTN_ATTACK });
      // Wait for attack + hitstop frames to progress
      for (let f = 0; f < 18; f++) {
        engine.step(new Map([[0, { mask: 0, pressed: 0 }]]));
        if (paul.state === 'idle') break;
      }
      // Keep tough close for next combo hit
      if (hit < 4) {
        tough.x = paul.x + 34;
        tough.state = 'hurt';
        tough.stateTimer = 10;
      }
    }

    expect(tough.hp).toBeLessThan(500);
    expect(tough.state === 'knockdown' || tough.z > 0).toBe(true);
  });

  it('triggers Panic Special with i-frames and crowd-clear knockback', () => {
    const engine = new GameEngine();
    engine.startNewCampaign([{ slot: 0, charId: 'paul' }], 0, true);
    engine.mode = 'PLAYING';
    const paul = engine.fighters[0];
    paul.x = 250;
    paul.y = 260;
    paul.panic = 100; // Free Panic Special!

    const leftThug = engine.createEnemyFighter('punk', 195, 258);
    const rightThug = engine.createEnemyFighter('punk', 305, 264);
    engine.fighters.push(leftThug, rightThug);

    const hpBefore = paul.hp;
    stepFrames(engine, 10, { mask: BTN_SPECIAL, pressed: BTN_SPECIAL });

    expect(paul.hp).toBe(hpBefore); // Free because Panic was 100%
    expect(paul.invulnTimer).toBeGreaterThan(0);
    expect(leftThug.hp).toBeLessThan(leftThug.maxHp);
    expect(rightThug.hp).toBeLessThan(rightThug.maxHp);
  });

  it('supports picking up and throwing Plaster Bagels at enemies', () => {
    const engine = new GameEngine();
    engine.startNewCampaign([{ slot: 0, charId: 'paul' }], 0, true);
    engine.mode = 'PLAYING';
    const paul = engine.fighters[0];
    paul.x = 290;
    paul.y = 270;
    paul.facing = 1;

    // Stage 1 has a plaster_bagel right at (290, 270)!
    const target = engine.createEnemyFighter('punk', 385, 270);
    engine.fighters.push(target);
    const hpBefore = target.hp;

    // Press Attack to pick up bagel
    stepFrames(engine, 14, { mask: BTN_ATTACK, pressed: BTN_ATTACK });
    expect(paul.heldPropId).not.toBeNull();

    // Press Attack again to throw bagel across the lane
    stepFrames(engine, 22, { mask: BTN_ATTACK, pressed: BTN_ATTACK });
    expect(paul.heldPropId).toBeNull();
    expect(target.hp).toBeLessThan(hpBefore);
  });

  it('supports auto-grabbing close enemies and bowling-throwing them into other thugs', () => {
    const engine = new GameEngine();
    engine.startNewCampaign([{ slot: 0, charId: 'paul' }], 0, true);
    engine.mode = 'PLAYING';
    const paul = engine.fighters[0];
    paul.x = 200;
    paul.y = 260;
    paul.facing = 1;

    const heldEnemy = engine.createEnemyFighter('punk', 216, 260);
    const bowlingPin = engine.createEnemyFighter('punk', 278, 260);
    engine.fighters.push(heldEnemy, bowlingPin);

    // Walk right into heldEnemy to auto-grab
    stepFrames(engine, 4, { mask: BTN_RIGHT, pressed: BTN_RIGHT });
    expect(paul.state).toBe('grabHold');
    expect(heldEnemy.state).toBe('grabbed');

    // Hold Right + press Attack to bowling-throw heldEnemy right into bowlingPin!
    stepFrames(engine, 20, { mask: BTN_RIGHT | BTN_ATTACK, pressed: BTN_ATTACK });
    expect(bowlingPin.hp).toBeLessThan(bowlingPin.maxHp);
  });

  it('supports aerial Jump Kick attack', () => {
    const engine = new GameEngine();
    engine.startNewCampaign([{ slot: 0, charId: 'paul' }], 0, true);
    engine.mode = 'PLAYING';
    const paul = engine.fighters[0];

    stepFrames(engine, 4, { mask: BTN_JUMP, pressed: BTN_JUMP });
    expect(paul.z).toBeGreaterThan(0);

    stepFrames(engine, 3, { mask: BTN_ATTACK, pressed: BTN_ATTACK });
    expect(paul.state).toBe('jumpKick');
  });

  it('animates anatomically forward walking stride (knees bend backward, lift on forward swing, elbows forward)', () => {
    const engine = new GameEngine();
    engine.startNewCampaign([{ slot: 0, charId: 'paul' }], 0, true);
    const paul = engine.fighters[0];
    paul.state = 'walk';

    // Forward swing peak (ph = 0 -> cos(ph) = +1): front knee bends BACKWARD (negative & lifted!)
    paul.animTime = 0;
    const swingPose = computeFighterPose(paul);
    expect(swingPose.frontKnee).toBeLessThan(-0.5);
    expect(swingPose.backKnee).toBeLessThan(0);
    expect(swingPose.frontElbow).toBeGreaterThan(0);

    // Backward stance push (ph = PI -> cos(ph) = -1): front leg is straighter on ground than during forward swing!
    paul.animTime = Math.PI / 11.2;
    const stancePose = computeFighterPose(paul);
    expect(stancePose.frontKnee).toBeLessThan(0);
    expect(Math.abs(stancePose.frontKnee)).toBeLessThan(Math.abs(swingPose.frontKnee));
  });

  it('merges mobile virtual thumbstick and action buttons with clean edge detection', () => {
    const input = new InputManager();
    input.setVirtualStickMask(BTN_RIGHT);
    input.setVirtualButton(BTN_ATTACK, true);

    const frame1 = input.sample(0);
    expect(frame1.mask & BTN_RIGHT).toBeTruthy();
    expect(frame1.pressed & BTN_ATTACK).toBeTruthy();

    // Holding attack next frame should keep mask held without re-firing pressed edge
    const frame2 = input.sample(0);
    expect(frame2.mask & BTN_ATTACK).toBeTruthy();
    expect(frame2.pressed & BTN_ATTACK).toBe(0);

    input.clearVirtual();
    const frame3 = input.sample(0);
    expect(frame3.mask).toBe(0);
  });

  it('allows instant direction pivoting mid-combo when holding opposite direction', () => {
    const engine = new GameEngine();
    engine.startNewCampaign([{ slot: 0, charId: 'paul' }], 0, true);
    engine.mode = 'PLAYING';
    const paul = engine.fighters[0];
    paul.facing = 1;

    // Start jab facing right
    stepFrames(engine, 4, { mask: BTN_ATTACK, pressed: BTN_ATTACK });
    expect(paul.state).toBe('attack1');
    expect(paul.facing).toBe(1);

    // Hold LEFT and buffer 2nd hit -> must pivot to facing -1!
    stepFrames(engine, 14, { mask: BTN_LEFT | BTN_ATTACK, pressed: BTN_ATTACK });
    expect(paul.facing).toBe(-1);
  });

  it('heats up player power on bigger combos and unleashes SF power moves with selfish co-op friendly fire', () => {
    expect(getComboHeatLevel(2)).toBe(0);
    expect(getComboHeatLevel(5)).toBe(1);
    expect(getComboHeatLevel(10)).toBe(2);
    expect(getComboHeatLevel(15)).toBe(3);
    expect(getComboHeatDamageMult(3)).toBeGreaterThan(1.5);

    const engine = new GameEngine();
    engine.startNewCampaign(
      [
        { slot: 0, charId: 'paul' },
        { slot: 1, charId: 'kiki' },
      ],
      0,
      true
    );
    engine.mode = 'PLAYING';
    const paul = engine.fighters[0];
    const kiki = engine.fighters[1];
    paul.x = 180;
    paul.y = 260;
    paul.panic = 100;
    paul.invulnTimer = 0;
    kiki.x = 225;
    kiki.y = 260;
    kiki.invulnTimer = 0;
    const kikiStartHp = kiki.hp;

    // 1. Quarter-Circle Forward (DOWN -> RIGHT + ATTACK) -> Kafka Hadouken Fireball + selfishly blasts co-op partner Kiki!
    stepFrames(engine, 3, { mask: BTN_DOWN, pressed: BTN_DOWN });
    stepFrames(engine, 3, { mask: BTN_RIGHT, pressed: BTN_RIGHT });
    stepFrames(engine, 8, { mask: BTN_RIGHT | BTN_ATTACK, pressed: BTN_ATTACK });
    expect(engine.props.some((p) => p.kind === 'hadouken_orb')).toBe(true);
    expect(kiki.hp).toBeLessThan(kikiStartHp);

    // 2. Classic Dragon Punch (RIGHT -> DOWN -> RIGHT + ATTACK) -> Yuppie Shoryuken Uppercut!
    paul.state = 'idle';
    paul.stateTimer = 0;
    paul.z = 0;
    paul.vz = 0;
    paul.facing = 1;
    paul.panic = 100;
    stepFrames(engine, 2, { mask: BTN_RIGHT, pressed: BTN_RIGHT });
    stepFrames(engine, 2, { mask: BTN_DOWN, pressed: BTN_DOWN });
    stepFrames(engine, 2, { mask: BTN_RIGHT, pressed: BTN_RIGHT });
    stepFrames(engine, 2, { mask: BTN_RIGHT | BTN_ATTACK, pressed: BTN_ATTACK });
    expect(paul.state).toBe('shoryuken');

    // 3. Quarter-Circle Back (DOWN -> LEFT + JUMP) -> Midnight Hurricane Kick!
    paul.state = 'idle';
    paul.stateTimer = 0;
    paul.z = 0;
    paul.vz = 0;
    paul.facing = 1;
    paul.panic = 100;
    stepFrames(engine, 2, { mask: BTN_DOWN, pressed: BTN_DOWN });
    stepFrames(engine, 2, { mask: BTN_LEFT, pressed: BTN_LEFT });
    stepFrames(engine, 2, { mask: BTN_LEFT | BTN_JUMP, pressed: BTN_JUMP });
    expect(paul.state).toBe('tatsumaki');
  });

  it('turns speech bubbles into bouncing stress bubbles at low HP and pops them when healed healthy', () => {
    const engine = new GameEngine();
    engine.startNewCampaign([{ slot: 0, charId: 'paul' }], 0, true);
    engine.mode = 'PLAYING';
    const paul = engine.fighters[0];
    paul.hp = Math.round(paul.maxHp * 0.45); // low HP -> stressed!

    engine.bubbles.push({
      id: 'b_stress_test',
      x: 200,
      y: 200,
      text: 'WHERE IS MY $20?!',
      timer: 2,
      maxTimer: 60,
      color: '#ffae34',
    });

    // Step 15 frames -> bubble should detach into a bouncing stress bubble instead of disappearing!
    stepFrames(engine, 15);
    const bouncing = engine.bubbles.find((b) => b.id === 'b_stress_test');
    expect(bouncing).toBeDefined();
    expect(bouncing?.stressBouncing).toBe(true);

    // Now heal Paul above 72% HP -> bouncing stress bubble must POP immediately!
    paul.hp = paul.maxHp;
    stepFrames(engine, 2);
    expect(engine.bubbles.some((b) => b.stressBouncing)).toBe(false);
  });
});
