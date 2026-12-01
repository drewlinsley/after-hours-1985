import { describe, expect, it } from 'vitest';
import { BTN_ATTACK, BTN_RIGHT } from '../src/game/constants';
import { GameEngine } from '../src/game/engine';

describe('Playable Stage 7 Finale — The George Segal Escape & 9:00 AM', () => {
  it('completes all 3 interactive phases: June Basement -> Neil & Pepe Van -> 9:00 AM Word Processor -> ENDING', () => {
    const engine = new GameEngine();
    engine.startNewCampaign([{ slot: 0, charId: 'paul' }], 5, true);
    engine.startFinaleStage(false);

    expect(engine.mode).toBe('FINALE');
    expect(engine.finale?.phase).toBe('basement_freeze');
    expect(engine.fighters[0].plasterCoat).toBe(1);

    // Phase 7A: Wiggle safely whenever Gail's flashlight beam is away from Paul
    const paul = engine.fighters[0];
    for (let i = 0; i < 400 && engine.finale?.phase === 'basement_freeze'; i++) {
      const f = engine.finale!;
      const inBeam = Math.abs(paul.x - f.flashlightX) < f.flashlightWidth * 0.6;
      const inp = inBeam ? { mask: 0, pressed: 0 } : { mask: BTN_ATTACK, pressed: i % 4 === 0 ? BTN_ATTACK : 0 };
      engine.step(new Map([[0, inp]]));
    }

    expect(engine.finale?.phase).toBe('van_escape');

    // Phase 7B: Move right to the rattling rear van doors and slam them open until plaster shatters!
    for (let i = 0; i < 400 && engine.finale?.phase === 'van_escape'; i++) {
      const atDoor = paul.x >= 455;
      const inp = atDoor
        ? { mask: BTN_RIGHT | BTN_ATTACK, pressed: i % 5 === 0 ? BTN_ATTACK : 0 }
        : { mask: BTN_RIGHT, pressed: 0 };
      engine.step(new Map([[0, inp]]));
    }

    expect(engine.finale?.phase).toBe('office_9am');
    expect(paul.plasterCoat).toBeLessThan(0.5); // Plaster shattered!

    // Phase 7C: Walk through MetLife iron gates to the self-booting green CRT terminal and mash keys!
    for (let i = 0; i < 550 && engine.mode === 'FINALE'; i++) {
      const seated = engine.finale?.seated;
      const inp = seated
        ? { mask: BTN_ATTACK, pressed: i % 3 === 0 ? BTN_ATTACK : 0 }
        : { mask: BTN_RIGHT, pressed: paul.x >= 475 ? BTN_ATTACK : 0 };
      engine.step(new Map([[0, inp]]));
    }

    expect(engine.mode).toBe('ENDING');
    expect(engine.score).toBeGreaterThan(5000);
  });

  it('catches the player when moving inside Gail flashlight beam in Phase 7A', () => {
    const engine = new GameEngine();
    engine.startNewCampaign([{ slot: 0, charId: 'paul' }], 5, true);
    engine.startFinaleStage(false);
    const paul = engine.fighters[0];
    const f = engine.finale!;

    // Align flashlight directly over Paul and move!
    f.flashlightX = paul.x;
    const armorBefore = f.plasterArmor;
    engine.step(new Map([[0, { mask: BTN_RIGHT, pressed: BTN_ATTACK }]]));

    expect(f.caughtTimer).toBeGreaterThan(0);
    expect(f.plasterArmor).toBe(armorBefore - 1);
    expect(paul.flashTimer).toBeGreaterThan(0);

    // Ensure flashTimer decays cleanly back to 0 during finale (preventing permanent white-flash Paul bug!)
    for (let i = 0; i < 30; i++) {
      engine.step(new Map([[0, { mask: 0, pressed: 0 }]]));
    }
    expect(paul.flashTimer).toBe(0);
  });
});
