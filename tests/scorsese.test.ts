import { describe, expect, it } from 'vitest';
import { GameEngine } from '../src/game/engine';
import { getNycCameo, getNycCameoLine } from '../src/game/nycCameos';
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

  it('exposes animated 1980s NYC & Taxi Driver cameos on Stages 2, 3, 4 & 6 with interactive proximity bonus', () => {
    const travis = getNycCameo('terminal_bar');
    expect(travis?.kind).toBe('travis_bickle');
    expect(getNycCameoLine(travis!, 0)).toContain('TALKIN');
    expect(getNycCameo('spring_subway')?.kind).toBe('breakdance');
    expect(getNycCameo('murder_alley')?.kind).toBe('warhol_basquiat');
    expect(getNycCameo('softee_riot')?.kind).toBe('cbgb_band');

    // Verify interactive proximity bonus with Travis Bickle in Stage 3 (Terminal Bar)
    const engine = new GameEngine();
    engine.startNewCampaign([{ slot: 0, charId: 'paul' }], 2, true);
    engine.beginStage(2, false);
    const paul = engine.fighters[0];
    paul.x = travis!.worldX;
    paul.y = 220;
    paul.panic = 15;
    engine.step(new Map([[0, { mask: 0, pressed: 0 }]]));
    expect(paul.panic).toBe(50);
    expect(engine.bubbles.some((b) => b.text.startsWith('TRAVIS:'))).toBe(true);
  });
});
