import { describe, expect, it } from 'vitest';
import { BTN_ATTACK, BTN_DOWN, BTN_RIGHT, BTN_START, START_WALLET_CENTS } from '../src/game/constants';
import { GameEngine } from '../src/game/engine';
import type { InputState } from '../src/game/types';

function press(engine: GameEngine, btn: number, framesAfter = 2): void {
  engine.step(new Map([[0, { mask: btn, pressed: btn }]]));
  for (let i = 0; i < framesAfter; i++) {
    engine.step(new Map([[0, { mask: 0, pressed: 0 }]]));
  }
}

describe('After Hours Campaign, Ego Multiplier, Shop & Co-op Progression', () => {
  it('starts at $0.97 wallet and runs Word-Processor Ego Prologue -> Cutscene -> Ego Choice -> Playing', () => {
    const engine = new GameEngine();
    expect(engine.mode).toBe('TITLE');

    // Start 1P Paul campaign
    press(engine, BTN_START);
    expect(engine.mode).toBe('PROLOGUE_TYPING');
    expect(engine.walletCents).toBe(START_WALLET_CENTS);

    // Choose option 3 (UNHINGED FILTHY EGO!) -> move down once from default index 1 -> index 2
    press(engine, BTN_DOWN);
    expect(engine.prologueChoiceIndex).toBe(2);
    press(engine, BTN_ATTACK);
    expect(engine.prologuePicked).toBe(true);
    expect(engine.egoMultiplier).toBe(2.0);
    expect(engine.crazyAggro).toBe(2);
    expect(engine.score).toBeGreaterThanOrEqual(3500);

    // Mash typing until prologue advances into Stage 1 Intro Cutscene
    for (let i = 0; i < 180 && engine.mode === 'PROLOGUE_TYPING'; i++) {
      press(engine, BTN_ATTACK, 0);
    }
    expect(engine.mode).toBe('CUTSCENE');

    // Advance through all intro cutscene panels -> Marcy Ego Choice
    for (let i = 0; i < 30 && engine.mode === 'CUTSCENE'; i++) {
      press(engine, BTN_ATTACK, 1);
    }
    expect(engine.mode).toBe('EGO_CHOICE');
    expect(engine.egoEncounterId).toBe('ego_marcy');

    // Choose Unhinged Dare with Marcy -> cranks Ego Multiplier to 3.0x!
    press(engine, BTN_DOWN);
    press(engine, BTN_ATTACK);
    expect(engine.egoMultiplier).toBe(3.0);
    expect(engine.crazyAggro).toBe(4);

    // Dismiss reaction banner -> active Stage 1 gameplay!
    press(engine, BTN_ATTACK);
    expect(engine.mode).toBe('PLAYING');
    expect(engine.stageIndex).toBe(0);
  });

  it('supports River City Ransom Diner Shop upgrades and the $1.50 Subway Token gag', () => {
    const engine = new GameEngine();
    engine.startNewCampaign([{ slot: 0, charId: 'paul' }], 0, true);
    engine.mode = 'PLAYING';
    const paul = engine.fighters[0];
    paul.hp = 60;
    const baseAtk = paul.atk;

    engine.walletCents = 250; // $2.50
    engine.openShop('moondance_diner');
    expect(engine.mode).toBe('SHOP');

    // Buy item 1: Real Cream Cheese Bagel ($0.75 -> +65 HP & permanent +3 ATK)
    const bought = engine.buyShopItem(1);
    expect(bought).toBe(true);
    expect(engine.walletCents).toBe(175);
    expect(paul.hp).toBe(125);
    expect(paul.atk).toBe(baseAtk + 3);

    // Try item 3: Subway Token Gag ($1.50 -> refuses & grants full Panic meter!)
    paul.panic = 10;
    const gag = engine.buyShopItem(3);
    expect(gag).toBe(true);
    expect(paul.panic).toBe(100);
    expect(engine.shopMessage).toContain('FARE JUST JUMPED');
  });

  it('locks camera on wave trigger and unlocks with GO! arrow once enemies are cleared', () => {
    const engine = new GameEngine();
    engine.startNewCampaign([{ slot: 0, charId: 'paul' }], 0, true);
    engine.mode = 'PLAYING';
    const paul = engine.fighters[0];

    // Walk Paul right past Stage 1 Wave 1 trigger (x = 360)
    paul.x = 370;
    engine.step(new Map([[0, { mask: BTN_RIGHT, pressed: 0 }]]));

    expect(engine.locked).toBe(true);
    const enemies = engine.fighters.filter((f) => f.team === 'enemy');
    expect(enemies.length).toBeGreaterThanOrEqual(3);

    // Defeat all enemies in wave
    for (const e of enemies) {
      e.hp = 0;
      e.state = 'ko';
      e.koFadeTimer = 0;
    }
    engine.step(new Map([[0, { mask: 0, pressed: 0 }]]));

    expect(engine.locked).toBe(false);
    expect(engine.goPromptTimer).toBeGreaterThan(0);
    expect(engine.activeWaveIndex).toBe(1);
  });

  it('supports drop-in 2P-4P co-op and exports/applies synchronized network snapshots', () => {
    const host = new GameEngine();
    host.startNewCampaign([{ slot: 0, charId: 'paul' }], 0, true);
    host.mode = 'PLAYING';

    const p2 = host.dropInPlayer(1, 'kiki', 'KIKI');
    expect(p2).not.toBeNull();
    expect(host.fighters.filter((f) => f.team === 'player')).toHaveLength(2);

    const snap = host.exportSnapshot();
    const guest = new GameEngine();
    guest.applyRemoteSnapshot(snap);

    expect(guest.mode).toBe('PLAYING');
    expect(guest.fighters.filter((f) => f.team === 'player')).toHaveLength(2);
    expect(guest.walletCents).toBe(host.walletCents);
  });

  it('applies movie-faithful progressive deterioration to Paul across stages', () => {
    const engine = new GameEngine();
    engine.startNewCampaign([{ slot: 0, charId: 'paul' }], 0, true);
    const paul = engine.fighters[0];
    expect(paul.wearStage).toBe(0);

    engine.beginStage(2, false);
    expect(paul.wearStage).toBe(2);

    engine.beginStage(5, false);
    expect(paul.wearStage).toBe(3);
    expect(paul.mohawkCut).toBe(true);
  });

  it('never rushes 1P solo players during Ego Choices and defines explicit stage objectives', () => {
    const engine = new GameEngine();
    engine.startNewCampaign([{ slot: 0, charId: 'paul' }], 0, true);
    expect(engine.currentStage.objective.length).toBeGreaterThan(15);

    engine.startEgoEncounter('ego_marcy');
    expect(engine.mode).toBe('EGO_CHOICE');

    // Idle for 30+ seconds (1800 ticks) in 1P solo mode — must NOT auto-expire!
    for (let i = 0; i < 1800; i++) {
      engine.step(new Map([[0, { mask: 0, pressed: 0 }]]));
    }
    expect(engine.mode).toBe('EGO_CHOICE');
    expect(engine.egoResolvedOption).toBeNull();
  });
});
