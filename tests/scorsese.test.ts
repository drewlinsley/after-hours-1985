import { describe, expect, it } from 'vitest';
import { GameEngine } from '../src/game/engine';
import { getScorseseCameoX, getScorsesePhase, SCORSESE_RANTS } from '../src/game/scorseseCameo';

describe('Martin Scorsese Cameo (SoHo & Club Berlin VIP Table)', () => {
  it('cycles through snort -> epiphany -> sermon phases and exposes Catholic/nihilist rants', () => {
    expect(getScorsesePhase(10).phase).toBe('snort');
    expect(getScorsesePhase(60).phase).toBe('epiphany');
    expect(getScorsesePhase(140).phase).toBe('sermon');
    expect(SCORSESE_RANTS.length).toBeGreaterThanOrEqual(8);
    expect(SCORSESE_RANTS.some((r) => /CHRIST|CATHOLIC|VATICAN|CONFESSION/i.test(r))).toBe(true);
    expect(SCORSESE_RANTS.some((r) => /NOTHING/i.test(r))).toBe(true);
  });

  it('triggers interactive Director Manic Blessing when Paul approaches Marty VIP table in Stage 1 and Stage 5', () => {
    for (const [stageIdx, theme] of [
      [0, 'crosby_soho'],
      [4, 'club_berlin'],
    ] as const) {
      const engine = new GameEngine();
      engine.startNewCampaign([{ slot: 0, charId: 'paul' }], stageIdx, true);
      engine.beginStage(stageIdx, false);
      const cameoX = getScorseseCameoX(theme);
      expect(cameoX).not.toBeNull();

      const paul = engine.fighters[0];
      paul.x = cameoX!;
      paul.y = 220;
      paul.panic = 10;
      const scoreBefore = engine.score;

      engine.step(new Map([[0, { mask: 0, pressed: 0 }]]));

      expect(paul.panic).toBe(45);
      expect(engine.score).toBeGreaterThan(scoreBefore);
      expect(engine.scorseseCooldown).toBeGreaterThan(0);
      expect(engine.bubbles.some((b) => b.text.startsWith('MARTY:'))).toBe(true);
    }
  });
});
