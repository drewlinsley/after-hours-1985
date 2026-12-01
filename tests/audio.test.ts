import { describe, expect, it } from 'vitest';
import { STUDIO_TRACKS } from '../src/audio/music';
import { ALL_SFX_NAMES, midiToFreq } from '../src/audio/synth';
import { STAGES } from '../src/game/stages';
import { CUTSCENES } from '../src/game/story';

describe('Studio Audio Engine & Movie Soundtrack Integrity', () => {
  it('defines all 7 studio arrangements with valid BPM, lengths, chords/riffs, and covers all stage/cutscene tracks', () => {
    const names = Object.keys(STUDIO_TRACKS);
    expect(names).toEqual(
      expect.arrayContaining([
        'title',
        'mozart',
        'noir_streets',
        'terminal_bar',
        'club_berlin',
        'softee_boss',
        'junes_basement',
        'once_in_a_lifetime',
      ])
    );

    for (const track of Object.values(STUDIO_TRACKS)) {
      expect(track.bpm).toBeGreaterThanOrEqual(80);
      expect(track.bpm).toBeLessThanOrEqual(200);
      expect(track.length).toBeGreaterThanOrEqual(36);
      if (track.bass) expect(track.bass.length).toBe(track.length);
      if (track.lead) expect(track.lead.length).toBe(track.length);
      if (track.drums) expect(track.drums.length).toBe(track.length);
      if (track.punkRiff) expect(track.punkRiff.length).toBe(track.length);
    }

    // Verify every stage and cutscene references an existing studio track
    for (const st of STAGES) {
      expect(STUDIO_TRACKS[st.musicTrack]).toBeDefined();
      expect(STUDIO_TRACKS[st.bossMusicTrack]).toBeDefined();
    }
    for (const cs of Object.values(CUTSCENES)) {
      expect(STUDIO_TRACKS[cs.musicTrack]).toBeDefined();
    }
  });

  it('registers all 35 Hollywood foley & responsive event SFX cues and maps MIDI pitch accurately', () => {
    expect(ALL_SFX_NAMES.length).toBe(35);
    expect(ALL_SFX_NAMES).toEqual(
      expect.arrayContaining(['footstep_wet', 'land', 'wave_ambush', 'combo_tier', 'ego_unhinged', 'heartbeat'])
    );
    expect(midiToFreq(69)).toBeCloseTo(440, 5);
    expect(midiToFreq(60)).toBeCloseTo(261.6256, 3);
  });
});
