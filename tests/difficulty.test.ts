import { describe, expect, it } from 'vitest';
import { BTN_RIGHT } from '../src/game/constants';
import { DIFFICULTIES, DIFFICULTY_ORDER } from '../src/game/difficulty';
import { GameEngine } from '../src/game/engine';
import { generateFeverDreamRun } from '../src/game/feverDream';
import { STAGES } from '../src/game/stages';

describe('Difficulty Modes & Fever Dream Story Randomizer', () => {
  it('cycles all 4 difficulty modes on the Title Screen and scales enemy stats & starting lives', () => {
    const engine = new GameEngine();
    expect(engine.difficulty).toBe('normal');

    // Pressing RIGHT on title cycles Normal -> Hard -> Fever Dream -> Easy
    engine.step(new Map([[0, { mask: BTN_RIGHT, pressed: BTN_RIGHT }]]));
    expect(engine.difficulty).toBe('hard');
    engine.step(new Map([[0, { mask: BTN_RIGHT, pressed: BTN_RIGHT }]]));
    expect(engine.difficulty).toBe('fever_dream');
    engine.step(new Map([[0, { mask: BTN_RIGHT, pressed: BTN_RIGHT }]]));
    expect(engine.difficulty).toBe('easy');

    // Easy mode starts with 5 lives, $1.25 wallet, and softer enemies
    engine.startNewCampaign([{ slot: 0, charId: 'paul' }], 0, true);
    expect(engine.fighters[0].lives).toBe(DIFFICULTIES.easy.startLives);
    expect(engine.walletCents).toBe(125);
    const easyPunk = engine.createEnemyFighter('punk', 300, 260);

    // Hard mode starts with 2 lives and tougher enemies
    engine.setDifficulty('hard');
    engine.startNewCampaign([{ slot: 0, charId: 'paul' }], 0, true);
    expect(engine.fighters[0].lives).toBe(DIFFICULTIES.hard.startLives);
    const hardPunk = engine.createEnemyFighter('punk', 300, 260);
    expect(hardPunk.hp).toBeGreaterThan(easyPunk.hp);
    expect(hardPunk.atk).toBeGreaterThan(easyPunk.atk);
    expect(DIFFICULTY_ORDER).toHaveLength(4);
  });

  it('generates unique randomized Fever Dream stories, cutscenes, Ego choices & remixed waves per seed', () => {
    const runA = generateFeverDreamRun(STAGES, 1985);
    const runB = generateFeverDreamRun(STAGES, 7777);

    expect(runA.stages).toHaveLength(STAGES.length);
    expect(runB.stages).toHaveLength(STAGES.length);
    expect(runA.seed).toBe(1985);
    expect(runB.seed).toBe(7777);

    // Each stage has a freshly generated Fever Dream cutscene and Ego Choice encounter!
    for (const st of runA.stages) {
      expect(runA.cutscenes[st.introCutsceneId]).toBeDefined();
      expect(runA.cutscenes[st.introCutsceneId].panels.length).toBeGreaterThanOrEqual(2);
      expect(runA.egoEncounters[st.egoEncounterId]).toBeDefined();
      expect(runA.egoEncounters[st.egoEncounterId].options).toHaveLength(3);
    }

    // Two different seeds produce distinct Fever Dream plots/remixes!
    const textA = runA.cutscenes.fever_intro_1.panels.map((p) => p.text).join('|');
    const textB = runB.cutscenes.fever_intro_1.panels.map((p) => p.text).join('|');
    expect(textA).not.toBe(textB);

    // Starting a campaign in Fever Dream mode activates the randomized story + hard scaling!
    const engine = new GameEngine();
    engine.setDifficulty('fever_dream');
    engine.startNewCampaign([{ slot: 0, charId: 'paul' }], 0, true, 4242);
    expect(engine.feverDream?.seed).toBe(4242);
    expect(engine.mode).toBe('CUTSCENE');
    const cs = engine.getCutsceneDef(engine.cutsceneId);
    expect(cs?.id).toBe('fever_intro_1');
    expect(engine.currentStage.subtitle).toContain('#4242');
  });
});
