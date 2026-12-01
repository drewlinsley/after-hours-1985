import { describe, expect, it } from 'vitest';
import { WALK_MAX_Y, WALK_MIN_Y } from '../src/game/constants';
import { EGO_ENCOUNTERS } from '../src/game/egoChoices';
import { SHOPS } from '../src/game/shop';
import { STAGES } from '../src/game/stages';
import { CUTSCENES } from '../src/game/story';

describe('After Hours 6-Stage Data Integrity', () => {
  it('defines all 6 authentic stages with valid intros, landmarks, and bosses', () => {
    expect(STAGES).toHaveLength(6);

    for (let i = 0; i < STAGES.length; i++) {
      const st = STAGES[i];
      expect(st.index).toBe(i);
      expect(CUTSCENES[st.introCutsceneId]).toBeDefined();
      if (st.egoEncounterId) {
        expect(EGO_ENCOUNTERS[st.egoEncounterId]).toBeDefined();
      }
      if (st.shopId) {
        expect(SHOPS[st.shopId]).toBeDefined();
        expect(st.shopTriggerX).not.toBeNull();
      }

      // Every stage must end with a boss wave
      expect(st.waves.length).toBeGreaterThanOrEqual(3);
      expect(st.waves[st.waves.length - 1].isBossWave).toBe(true);

      // Wave triggers strictly increase and coordinates stay inside walkable depth band
      let prevTrigger = -1;
      for (const w of st.waves) {
        expect(w.triggerX).toBeGreaterThan(prevTrigger);
        prevTrigger = w.triggerX;
        expect(w.lockMaxX).toBeGreaterThan(w.lockMinX);
        expect(w.lockMaxX).toBeLessThanOrEqual(st.length);
        for (const e of w.enemies) {
          expect(e.y).toBeGreaterThanOrEqual(WALK_MIN_Y);
          expect(e.y).toBeLessThanOrEqual(WALK_MAX_Y);
        }
      }

      for (const p of st.props) {
        expect(p.y).toBeGreaterThanOrEqual(WALK_MIN_Y);
        expect(p.y).toBeLessThanOrEqual(WALK_MAX_Y);
      }
    }
  });
});
