import { describe, expect, it } from 'vitest';
import { DIFFICULTIES } from '../src/game/difficulty';
import { GameEngine } from '../src/game/engine';
import type { LiveFeverScenario } from '../src/game/feverDreamApi';

describe('On-Demand Fever Dream AI Scenario Engine', () => {
  it('never refers to Fever Dream as an LLM riff in player-facing copy', () => {
    expect(DIFFICULTIES.fever_dream.label.toUpperCase()).not.toContain('LLM');
    expect(DIFFICULTIES.fever_dream.tagline.toUpperCase()).not.toContain('LLM');
  });

  it('triggers onFeverStageNeeded on demand and hot-swaps a live model scenario into the active Fever Dream run', () => {
    const requestedStages: number[] = [];
    const engine = new GameEngine();
    engine.onFeverStageNeeded = (idx) => requestedStages.push(idx);

    engine.setDifficulty('fever_dream');
    engine.startNewCampaign([{ slot: 0, charId: 'paul' }], 0, true, 4242);

    expect(requestedStages).toContain(0);
    expect(engine.feverAiStatus).toBe('generating');

    const mockLive: LiveFeverScenario = {
      stageTitle: 'FEVER 1: NEON CONFESSIONAL',
      location: 'CROSBY ST. MIRROR BOOTH',
      objective: 'OUTRUN THE PLASTER TAX COLLECTORS!',
      cutscenePanels: [
        { speaker: 'PAUL HACKETT', text: 'THE ATM JUST SPAT OUT A SCREAMING BAGEL INSTEAD OF MY $20!' },
        { speaker: 'MARTY', text: 'KEEP ROLLING PAUL! PENANCE IS HALF OFF UNTIL 4 AM!' },
      ],
      egoEncounter: {
        character: 'PHANTOM MARCY',
        prompt: 'She holds a burning Henry Miller novel: "Care to dance in the rain?"',
        options: [
          {
            tier: 'safe',
            label: 'POLITE: "Just looking for the 6 train."',
            quote: 'PAUL: "Just heading home to Madison Ave."',
            responseSpeaker: 'PHANTOM MARCY',
            responseText: '"Nobody leaves Howard St. dry."',
            auditLine: 'KEPT POLITE WITH PHANTOM MARCY.',
          },
          {
            tier: 'spicy',
            label: 'SPICY: "Read me Chapter 4 in the alley."',
            quote: 'PAUL: "Forget the train, recite Miller!"',
            responseSpeaker: 'PHANTOM MARCY',
            responseText: '"Bold words for a word processor!"',
            auditLine: 'FLIRTED WITH PHANTOM MARCY.',
          },
          {
            tier: 'unhinged',
            label: 'WILD: "Burn my $20 and let us haunt SoHo!"',
            quote: 'PAUL: "WHO NEEDS SUBWAY FARE?!"',
            responseSpeaker: 'PHANTOM MARCY',
            responseText: '"SOHO HEARD THAT!!"',
            auditLine: 'DARED PHANTOM MARCY TO HAUNT SOHO.',
          },
          {
            tier: 'seduce',
            label: 'KISS PHANTOM MARCY!!',
            quote: 'PAUL: *Kisses her in the glowing fog...* "WAIT—BLUE FIRE!!"',
            responseSpeaker: 'EMBER WRAITH',
            responseText: '"LET ME CHOMP YOUR HEAD OFF!!"',
            auditLine: 'KISSED PHANTOM MARCY -> EMBER WRAITH!',
            monsterName: 'EMBER WRAITH',
            monsterTaunt: 'BURN WITH ME, PAUL!!',
          },
        ],
      },
      koBarks: ['NEON GUILT!!', 'MY BAGEL!!', 'CUT!! PRINT IT!!'],
      stressBarks: ['WAIT... WAS THAT SCORSESE?!', 'WHERE IS MY $20?!'],
    };

    const applied = engine.applyLiveFeverStage(0, mockLive, 'gemini-2.5-flash');
    expect(applied).toBe(true);
    expect(engine.feverAiStatus).toBe('live');
    expect(engine.feverAiModel).toBe('gemini-2.5-flash');
    expect(engine.currentStage.title).toBe('FEVER 1: NEON CONFESSIONAL');
    expect(engine.currentStage.objective).toBe('OUTRUN THE PLASTER TAX COLLECTORS!');

    const cs = engine.getCutsceneDef(engine.currentStage.introCutsceneId)!;
    expect(cs.panels[0].text).toContain('SCREAMING BAGEL');

    const ego = engine.getEgoEncounterDef(engine.currentStage.egoEncounterId)!;
    expect(ego.character).toBe('PHANTOM MARCY');
    expect(ego.options[3].tier).toBe('seduce');
    expect(ego.options[3].monsterName).toBe('EMBER WRAITH');
    expect(ego.options[3].monsterArchetype).toMatch(/^monster_/);
  });
});
