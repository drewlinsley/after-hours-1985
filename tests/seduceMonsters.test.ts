import { describe, expect, it } from 'vitest';
import { BTN_ATTACK, BTN_DOWN } from '../src/game/constants';
import { EGO_ENCOUNTERS } from '../src/game/egoChoices';
import { GameEngine } from '../src/game/engine';

describe('CYOA Seduction -> Character-Trait Super-Monster Encounters', () => {
  it('gives all 6 female After Hours encounters a 4th KISS/seduce choice tied to a unique trait super-monster', () => {
    const ids = ['ego_marcy', 'ego_kiki', 'ego_julie', 'ego_punk', 'ego_gail', 'ego_june'];
    const seenMonsters = new Set<string>();
    for (const id of ids) {
      const enc = EGO_ENCOUNTERS[id];
      expect(enc.options.length).toBe(4);
      const seduce = enc.options[3];
      expect(seduce.tier).toBe('seduce');
      expect(seduce.monsterArchetype).toMatch(/^monster_/);
      seenMonsters.add(seduce.monsterArchetype!);
    }
    expect(seenMonsters.size).toBe(6);
  });

  it('launches a Super-Monster ambush on KISS choice and snaps Paul back to the same spot if his head is bitten off', () => {
    const engine = new GameEngine();
    engine.startNewCampaign([{ slot: 0, charId: 'paul' }], 0, true);
    engine.beginStage(0, false);
    engine.startEgoEncounter('ego_marcy');
    expect(engine.mode).toBe('EGO_CHOICE');

    // Move cursor from 1 -> 2 -> 3 (4th option: KISS MARCY!!)
    engine.step(new Map([[0, { mask: BTN_DOWN, pressed: BTN_DOWN }]]));
    engine.step(new Map([[0, { mask: BTN_DOWN, pressed: BTN_DOWN }]]));
    expect(engine.egoCursor).toBe(3);

    // Confirm KISS choice -> horror reveal
    engine.step(new Map([[0, { mask: BTN_ATTACK, pressed: BTN_ATTACK }]]));
    expect(engine.egoResolvedOption).toBe(3);

    // Confirm past horror reveal -> SCAR-WRAITH MARCY bedroom horror level starts!
    engine.step(new Map([[0, { mask: BTN_ATTACK, pressed: BTN_ATTACK }]]));
    expect(engine.mode).toBe('PLAYING');
    expect(engine.monsterAmbush?.archetype).toBe('monster_marcy');
    expect(engine.monsterAmbush?.transformTimer).toBeGreaterThan(0);
    expect(engine.locked).toBe(true);

    // Advance past the romantic bedroom transformation intro
    for (let i = 0; i < 80; i++) {
      engine.step(new Map([[0, { mask: 0, pressed: 0 }]]));
    }
    expect(engine.monsterAmbush?.transformTimer).toBe(0);

    const paul = engine.fighters.find((f) => f.team === 'player')!;
    const livesBefore = paul.lives;
    const walletBefore = engine.walletCents;

    // Simulate Paul getting his head bitten off (KO during bedroom monster fight!)
    paul.hp = 0;
    paul.state = 'ko';
    paul.stateTimer = 40;
    engine.step(new Map([[0, { mask: 0, pressed: 0 }]]));

    // Nightmare snapback: left back out on the same street, monster cleared, zero lives burned, -$0.25 panic tax!
    expect(engine.mode).toBe('PLAYING');
    expect(engine.monsterAmbush).toBeNull();
    expect(engine.locked).toBe(false);
    expect(paul.state).toBe('idle');
    expect(paul.hp).toBeGreaterThan(0);
    expect(paul.lives).toBe(livesBefore);
    expect(engine.walletCents).toBe(walletBefore - 25);
    expect(engine.bubbles.some((b) => b.text.includes('BIT YOUR HEAD OFF'))).toBe(true);
  });

  it('exits back out onto the SoHo street (+$1.50 & full HP) after defeating the bedroom Super-Monster', () => {
    const engine = new GameEngine();
    engine.startNewCampaign([{ slot: 0, charId: 'paul' }], 2, true);
    engine.beginStage(2, false);
    engine.startMonsterAmbush('ego_julie', 'monster_julie', 'BEEHIVE HYDRA JULIE', 'NOBODY EVER LEAVES ME!!');
    engine.monsterAmbush!.transformTimer = 0;

    const walletBefore = engine.walletCents;
    const monster = engine.fighters.find((f) => f.team === 'enemy')!;
    monster.hp = 0;
    monster.state = 'ko';

    engine.step(new Map([[0, { mask: 0, pressed: 0 }]]));

    expect(engine.monsterAmbush).toBeNull();
    expect(engine.mode).toBe('PLAYING');
    expect(engine.locked).toBe(false);
    expect(engine.walletCents).toBe(walletBefore + 150);
    expect(engine.egoAuditLog.some((l) => l.includes('ESCAPED TO STREET'))).toBe(true);
  });
});
