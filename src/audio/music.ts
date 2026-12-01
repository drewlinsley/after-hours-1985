import type { AudioEffectsBus } from './effects';
import type { StudioInstruments } from './instruments';
import type { RetroSynth } from './synth';

export type DrumHit = 'kick' | 'snare' | 'brush' | 'hat' | 'openhat' | 'crash' | 'clap';
export type MusicIntensity = 'ambient' | 'explore' | 'combat' | 'boss';

export interface StudioTrackDef {
  name: string;
  bpm: number;
  stepsPerBeat: number;
  length: number;
  padChords?: Record<number, { notes: number[]; durSteps: number; vol?: number; instrument?: 'pad' | 'rhodes' | 'strings' }>;
  bass?: Array<number | null>;
  bassInstrument?: 'fm' | 'upright';
  lead?: Array<number | null>;
  leadDurs?: Record<number, number>;
  leadInstrument?: 'brass' | 'strings' | 'musicbox' | 'rhodes';
  ostinato?: Array<number | null>;
  ostinatoInstrument?: 'marimba' | 'pizz' | 'musicbox';
  punkRiff?: Array<number | null>;
  drums?: Array<DrumHit | DrumHit[] | null>;
}

// 7 Rich Polyphonic Movie-Rooted 1985 Studio Arrangements!
export const STUDIO_TRACKS: Record<string, StudioTrackDef> = {
  // 1. Neo-Tokyo (Akira) x 1985 Midnight Manhattan Synthwave Overture
  title: {
    name: 'title',
    bpm: 108,
    stepsPerBeat: 4,
    length: 64,
    padChords: {
      0: { notes: [52, 55, 59, 62, 66], durSteps: 16, vol: 0.2, instrument: 'pad' }, // Em9
      16: { notes: [48, 52, 55, 59, 64], durSteps: 16, vol: 0.2, instrument: 'pad' }, // Cmaj7
      32: { notes: [45, 52, 55, 60, 64], durSteps: 16, vol: 0.2, instrument: 'pad' }, // Am9
      48: { notes: [47, 51, 54, 57, 63], durSteps: 16, vol: 0.2, instrument: 'pad' }, // B7
    },
    bassInstrument: 'fm',
    bass: [
      40, null, 40, null, 40, null, 43, null, 40, null, 40, null, 47, null, 43, null,
      36, null, 36, null, 36, null, 40, null, 36, null, 36, null, 43, null, 40, null,
      33, null, 33, null, 33, null, 36, null, 33, null, 33, null, 40, null, 36, null,
      35, null, 35, null, 39, null, 42, null, 35, null, 39, null, 42, null, 47, null,
    ],
    leadInstrument: 'brass',
    lead: [
      64, null, null, null, null, null, 67, null, 71, null, null, null, 74, null, 71, null,
      72, null, null, null, null, null, 71, null, 67, null, null, null, 64, null, null, null,
      69, null, null, null, null, null, 72, null, 71, null, null, null, 67, null, 64, null,
      66, null, null, null, 63, null, null, null, 59, null, null, null, null, null, null, null,
    ],
    leadDurs: { 0: 5, 8: 4, 16: 5, 24: 4, 28: 4, 32: 5, 40: 4, 48: 4, 52: 4, 56: 6 },
    ostinatoInstrument: 'marimba',
    ostinato: [
      null, null, 64, null, null, null, 71, null, null, null, 64, null, null, null, 67, null,
      null, null, 60, null, null, null, 67, null, null, null, 60, null, null, null, 64, null,
      null, null, 57, null, null, null, 64, null, null, null, 57, null, null, null, 60, null,
      null, null, 59, null, null, null, 66, null, null, null, 63, null, null, null, 66, null,
    ],
    drums: [
      'kick', null, 'hat', null, 'snare', null, 'hat', null, 'kick', null, 'hat', 'kick', 'snare', null, 'openhat', null,
      'kick', null, 'hat', null, 'snare', null, 'hat', null, 'kick', null, 'hat', 'kick', 'snare', null, 'hat', null,
      'kick', null, 'hat', null, 'snare', null, 'hat', null, 'kick', null, 'hat', 'kick', 'snare', null, 'openhat', null,
      'kick', null, 'hat', null, 'snare', null, 'hat', null, 'kick', 'kick', 'hat', null, ['snare', 'clap'], null, 'crash', null,
    ],
  },

  // 2. Authentic Public-Domain Mozart Symphony No. 45 in D Major, K. 95 (I. Allegro)
  // Lush 4-Voice Chamber String Ensemble + Warm Cello Continuo in Concert Hall!
  mozart: {
    name: 'mozart',
    bpm: 132,
    stepsPerBeat: 4,
    length: 64,
    padChords: {
      0: { notes: [62, 66, 69], durSteps: 8, vol: 0.22, instrument: 'strings' }, // D major
      8: { notes: [61, 64, 69], durSteps: 8, vol: 0.2, instrument: 'strings' }, // A7
      16: { notes: [62, 67, 71], durSteps: 8, vol: 0.22, instrument: 'strings' }, // G major
      24: { notes: [62, 66, 69], durSteps: 4, vol: 0.2, instrument: 'strings' },
      28: { notes: [61, 64, 69], durSteps: 4, vol: 0.2, instrument: 'strings' },
      32: { notes: [62, 66, 69], durSteps: 8, vol: 0.22, instrument: 'strings' },
      40: { notes: [62, 66, 69], durSteps: 8, vol: 0.24, instrument: 'strings' },
      48: { notes: [62, 67, 71], durSteps: 4, vol: 0.22, instrument: 'strings' },
      52: { notes: [61, 64, 69], durSteps: 4, vol: 0.22, instrument: 'strings' },
      56: { notes: [62, 66, 69, 74], durSteps: 8, vol: 0.26, instrument: 'strings' },
    },
    bassInstrument: 'upright',
    bass: [
      50, null, null, null, 50, null, null, null, 45, null, null, null, 45, null, null, null,
      43, null, null, null, 43, null, null, null, 50, null, 45, null, 50, null, 45, null,
      50, null, 54, null, 57, null, 52, null, 50, null, 54, null, 57, null, 50, null,
      43, null, 47, null, 45, null, 45, null, 50, null, 45, null, 50, null, null, null,
    ],
    leadInstrument: 'strings',
    lead: [
      74, null, 78, null, 81, null, 86, null, 85, 86, 88, 86, 85, 83, 81, null,
      79, null, 81, null, 83, null, 81, 79, 78, 76, 74, null, 73, null, 74, null,
      74, 78, 81, 86, 85, 81, 79, 76, 78, 81, 86, 88, 90, null, 86, null,
      83, 81, 79, 78, 76, 74, 73, 76, 74, null, 86, null, 74, null, null, null,
    ],
    leadDurs: { 0: 2, 2: 2, 4: 2, 6: 2, 16: 2, 18: 2, 20: 2, 44: 2, 46: 2, 56: 2, 58: 2, 60: 4 },
  },

  // 3. Howard Shore "Midnight / 3 AM" x Streets of Rage 2 Funk-Noir Street Brawl (Stages 1, 2, 4)
  noir_streets: {
    name: 'noir_streets',
    bpm: 122,
    stepsPerBeat: 4,
    length: 64,
    padChords: {
      0: { notes: [52, 55, 59, 64], durSteps: 16, vol: 0.16, instrument: 'pad' }, // Em
      16: { notes: [53, 57, 60, 64], durSteps: 16, vol: 0.16, instrument: 'pad' }, // Fmaj7 (Phrygian NYC tension!)
      32: { notes: [57, 60, 64, 67], durSteps: 16, vol: 0.16, instrument: 'pad' }, // Am7
      48: { notes: [59, 63, 66, 69], durSteps: 16, vol: 0.17, instrument: 'pad' }, // B7
    },
    bassInstrument: 'fm',
    bass: [
      40, null, 40, 43, 40, null, 47, null, 40, null, 40, 41, 40, null, 38, null,
      41, null, 41, 45, 41, null, 48, null, 41, null, 40, null, 38, null, 40, null,
      45, null, 45, 48, 45, null, 52, null, 45, null, 43, null, 41, null, 40, null,
      47, null, 47, 51, 47, null, 45, null, 42, null, 45, null, 47, null, 35, null,
    ],
    ostinatoInstrument: 'marimba',
    ostinato: [
      64, null, 71, null, 64, null, 72, null, 64, null, 71, null, 67, null, 64, null,
      65, null, 72, null, 65, null, 71, null, 65, null, 69, null, 64, null, 65, null,
      69, null, 76, null, 69, null, 74, null, 69, null, 72, null, 67, null, 69, null,
      66, null, 71, null, 66, null, 75, null, 66, null, 71, null, 63, null, 66, null,
    ],
    leadInstrument: 'brass',
    lead: [
      null, null, null, null, 64, null, null, 65, 64, null, null, null, 59, null, null, null,
      null, null, null, null, 65, null, null, 69, 67, null, null, null, 64, null, null, null,
      null, null, null, null, 72, null, null, 71, 69, null, null, null, 67, null, 64, null,
      66, null, null, null, 63, null, null, null, 59, null, 63, null, 66, null, null, null,
    ],
    leadDurs: { 4: 3, 8: 4, 12: 4, 20: 3, 24: 4, 28: 4, 36: 3, 40: 4, 48: 4, 52: 4, 60: 4 },
    drums: [
      'kick', null, 'hat', null, ['snare', 'clap'], null, 'hat', 'kick', 'kick', null, 'hat', null, 'snare', null, 'openhat', null,
      'kick', null, 'hat', 'kick', ['snare', 'clap'], null, 'hat', null, 'kick', null, 'hat', 'kick', 'snare', null, 'hat', null,
      'kick', null, 'hat', null, ['snare', 'clap'], null, 'hat', 'kick', 'kick', null, 'hat', null, 'snare', null, 'openhat', null,
      'kick', null, 'hat', 'kick', ['snare', 'clap'], null, 'hat', null, 'kick', 'kick', 'snare', null, ['snare', 'clap'], null, 'crash', null,
    ],
  },

  // 4. Terminal Bar 1960s Smoky Jukebox Lounge Noir (Stage 3)
  terminal_bar: {
    name: 'terminal_bar',
    bpm: 108,
    stepsPerBeat: 4,
    length: 64,
    padChords: {
      0: { notes: [60, 64, 67, 71], durSteps: 16, vol: 0.24, instrument: 'rhodes' }, // Cmaj7
      16: { notes: [57, 60, 64, 67], durSteps: 16, vol: 0.24, instrument: 'rhodes' }, // Am7
      32: { notes: [53, 57, 60, 64], durSteps: 16, vol: 0.24, instrument: 'rhodes' }, // Fmaj7
      48: { notes: [55, 59, 62, 65], durSteps: 16, vol: 0.24, instrument: 'rhodes' }, // G7
    },
    bassInstrument: 'upright',
    bass: [
      48, null, null, null, 52, null, null, null, 55, null, null, null, 57, null, 55, null,
      45, null, null, null, 48, null, null, null, 52, null, null, null, 55, null, 52, null,
      41, null, null, null, 45, null, null, null, 48, null, null, null, 50, null, 48, null,
      43, null, null, null, 47, null, null, null, 50, null, null, null, 53, null, 50, null,
    ],
    leadInstrument: 'brass',
    lead: [
      72, null, null, 76, 79, null, null, null, 76, null, 72, null, 71, null, null, null,
      69, null, null, 72, 76, null, null, null, 72, null, 69, null, 67, null, null, null,
      65, null, null, 69, 72, null, null, null, 71, null, 69, null, 67, null, null, null,
      67, null, null, 71, 74, null, null, null, 71, null, 67, null, null, null, null, null,
    ],
    leadDurs: { 0: 3, 4: 4, 12: 4, 16: 3, 20: 4, 28: 4, 32: 3, 36: 4, 44: 4, 48: 3, 52: 4, 56: 3 },
    drums: [
      'kick', null, 'hat', null, 'brush', null, 'hat', null, 'kick', null, 'hat', 'kick', 'brush', null, 'openhat', null,
      'kick', null, 'hat', null, 'brush', null, 'hat', null, 'kick', null, 'hat', null, 'brush', null, 'hat', null,
      'kick', null, 'hat', null, 'brush', null, 'hat', null, 'kick', null, 'hat', 'kick', 'brush', null, 'openhat', null,
      'kick', null, 'hat', null, 'brush', null, 'hat', null, 'kick', null, 'brush', null, 'snare', null, 'crash', null,
    ],
  },

  // 5. Club Berlin Mohawk Night — 180 BPM Bad Brains / CBGB Marshall Stack Hardcore Punk! (Stage 5)
  club_berlin: {
    name: 'club_berlin',
    bpm: 180,
    stepsPerBeat: 4,
    length: 64,
    punkRiff: [
      40, null, 40, null, 40, null, 43, null, 45, null, 45, null, 47, null, 43, null,
      40, null, 40, null, 40, null, 41, null, 43, null, 45, null, 47, null, 43, null,
      40, null, 40, null, 45, null, 45, null, 43, null, 43, null, 47, null, 47, null,
      48, null, 48, null, 47, null, 45, null, 43, null, 41, null, 40, null, null, null,
    ],
    bassInstrument: 'fm',
    bass: [
      40, 40, 40, 40, 40, 40, 43, 43, 45, 45, 45, 45, 47, 47, 43, 43,
      40, 40, 40, 40, 40, 40, 41, 41, 43, 43, 45, 45, 47, 47, 43, 43,
      40, 40, 40, 40, 45, 45, 45, 45, 43, 43, 43, 43, 47, 47, 47, 47,
      48, 48, 48, 48, 47, 47, 45, 45, 43, 43, 41, 41, 40, 40, 40, null,
    ],
    drums: [
      ['kick', 'crash'], null, 'snare', null, 'kick', 'kick', 'snare', null, 'kick', null, 'snare', null, 'kick', 'kick', 'snare', null,
      'kick', 'openhat', 'snare', null, 'kick', 'kick', 'snare', null, 'kick', null, 'snare', null, 'kick', 'snare', 'snare', 'crash',
      ['kick', 'crash'], null, 'snare', null, 'kick', 'kick', 'snare', null, 'kick', null, 'snare', null, 'kick', 'kick', 'snare', null,
      'kick', 'openhat', 'snare', null, 'kick', 'snare', 'kick', 'snare', 'snare', 'snare', 'snare', 'snare', ['kick', 'crash'], null, null, null,
    ],
  },

  // 6. Haunted Minor-Key Mister Softee Chime + Heavy 1985 Industrial Boss Synth! (Stage 6 & Bosses)
  softee_boss: {
    name: 'softee_boss',
    bpm: 138,
    stepsPerBeat: 4,
    length: 64,
    padChords: {
      0: { notes: [45, 52, 57, 60], durSteps: 16, vol: 0.22, instrument: 'pad' }, // Am
      16: { notes: [44, 51, 56, 60], durSteps: 16, vol: 0.22, instrument: 'pad' }, // Abaug (creepy horror twist!)
      32: { notes: [41, 48, 53, 57], durSteps: 16, vol: 0.22, instrument: 'pad' }, // F
      48: { notes: [40, 47, 52, 56], durSteps: 16, vol: 0.24, instrument: 'pad' }, // E7
    },
    bassInstrument: 'fm',
    bass: [
      45, null, 45, 45, 48, null, 45, null, 45, null, 45, 48, 52, null, 48, null,
      44, null, 44, 44, 48, null, 44, null, 44, null, 44, 47, 51, null, 47, null,
      41, null, 41, 41, 45, null, 41, null, 41, null, 41, 45, 48, null, 45, null,
      40, null, 40, 40, 44, null, 47, null, 40, null, 44, null, 47, null, 52, null,
    ],
    // Twisted ominous minor-key Mister Softee celesta music-box chime!
    ostinatoInstrument: 'musicbox',
    ostinato: [
      76, null, 72, null, 69, null, 72, null, 75, null, 72, null, 69, null, null, null,
      75, null, 72, null, 68, null, 72, null, 76, null, 75, null, 72, null, null, null,
      77, null, 76, null, 72, null, 69, null, 77, null, 76, null, 72, null, null, null,
      76, null, 75, null, 71, null, 68, null, 64, null, null, null, 76, null, null, null,
    ],
    leadInstrument: 'brass',
    lead: [
      57, null, null, null, null, null, null, null, 60, null, null, null, 57, null, null, null,
      56, null, null, null, null, null, null, null, 60, null, null, null, 59, null, null, null,
      53, null, null, null, null, null, null, null, 57, null, null, null, 53, null, null, null,
      52, null, null, null, 56, null, null, null, 59, null, null, null, 64, null, null, null,
    ],
    leadDurs: { 0: 6, 8: 4, 12: 4, 16: 6, 24: 4, 28: 4, 32: 6, 40: 4, 44: 4, 48: 4, 52: 4, 56: 4, 60: 4 },
    drums: [
      ['kick', 'crash'], null, 'hat', 'kick', ['snare', 'clap'], null, 'hat', null, 'kick', null, 'hat', 'kick', ['snare', 'clap'], null, 'openhat', null,
      'kick', 'kick', 'hat', null, ['snare', 'clap'], null, 'hat', 'kick', 'kick', null, 'hat', 'kick', ['snare', 'clap'], null, 'hat', null,
      ['kick', 'crash'], null, 'hat', 'kick', ['snare', 'clap'], null, 'hat', null, 'kick', null, 'hat', 'kick', ['snare', 'clap'], null, 'openhat', null,
      'kick', 'kick', 'hat', null, ['snare', 'clap'], null, 'snare', 'kick', 'kick', 'snare', 'snare', 'clap', ['snare', 'crash'], null, 'snare', null,
    ],
  },

  // 7. June's Smoky 3/4 Cabaret Basement Waltz ("Is That All There Is?" mood — Stage 7A)
  junes_basement: {
    name: 'junes_basement',
    bpm: 92,
    stepsPerBeat: 3,
    length: 36, // 4 full bars of 3/4 waltz (9 steps per bar!)
    padChords: {
      0: { notes: [57, 60, 64, 67, 71], durSteps: 9, vol: 0.24, instrument: 'rhodes' }, // Am9
      9: { notes: [56, 59, 62, 64, 68], durSteps: 9, vol: 0.24, instrument: 'rhodes' }, // E7/G#
      18: { notes: [53, 57, 60, 64, 69], durSteps: 9, vol: 0.24, instrument: 'rhodes' }, // Dm9 / Fmaj7
      27: { notes: [52, 56, 59, 62, 65], durSteps: 9, vol: 0.24, instrument: 'rhodes' }, // E7b9
    },
    bassInstrument: 'upright',
    bass: [
      45, null, null, null, null, null, 48, null, null,
      44, null, null, null, null, null, 47, null, null,
      41, null, null, null, null, null, 45, null, null,
      40, null, null, null, null, null, 47, null, null,
    ],
    leadInstrument: 'brass',
    lead: [
      69, null, null, 72, null, null, 76, null, 75,
      71, null, null, null, null, null, 68, null, null,
      65, null, null, 69, null, null, 72, null, 71,
      68, null, null, null, null, null, 64, null, null,
    ],
    leadDurs: { 0: 3, 3: 3, 6: 2, 9: 6, 15: 3, 18: 3, 21: 3, 24: 2, 27: 6, 33: 3 },
    drums: [
      'kick', null, null, 'brush', null, null, 'brush', null, null,
      'kick', null, null, 'brush', null, null, 'brush', null, null,
      'kick', null, null, 'brush', null, null, 'brush', null, null,
      'kick', null, null, 'brush', null, null, 'openhat', null, null,
    ],
  },

  // 8. Talking Heads x Brian Eno "Once in a Lifetime" (1980) Hypnotic Afrobeat-Synth Anthem!
  // Plays during Stage 4 (Mercer St. Wanted Posters), Stage 7B (George Segal Van Escape),
  // and anytime via the cabinet "♪ ONCE IN A LIFETIME" jukebox toggle!
  once_in_a_lifetime: {
    name: 'once_in_a_lifetime',
    bpm: 118,
    stepsPerBeat: 4,
    length: 64,
    padChords: {
      // Bars 1-2: Hypnotic Brian Eno shimmering D / G-over-D drone ("And you may find yourself...")
      0: { notes: [50, 57, 62, 66, 69], durSteps: 16, vol: 0.21, instrument: 'pad' }, // D major9
      16: { notes: [50, 55, 59, 62, 67], durSteps: 16, vol: 0.2, instrument: 'rhodes' }, // G/D
      // Bars 3-4: Ecstatic major chorus lift ("Letting the days go by / Same as it ever was!")
      32: { notes: [50, 54, 57, 62, 66], durSteps: 8, vol: 0.24, instrument: 'pad' }, // D major
      40: { notes: [55, 59, 62, 67, 71], durSteps: 8, vol: 0.24, instrument: 'rhodes' }, // G major
      48: { notes: [57, 61, 64, 69, 73], durSteps: 8, vol: 0.24, instrument: 'pad' }, // A major
      56: { notes: [55, 59, 62, 67, 71], durSteps: 8, vol: 0.24, instrument: 'rhodes' }, // G major
    },
    bassInstrument: 'fm',
    // Iconic hypnotic polyrhythmic afrobeat FM bassline (syncopated D2-A2-C3-D3 bounce!)
    bass: [
      38, null, null, 45, null, 38, 48, null, 50, null, 45, null, 38, null, 48, null,
      38, null, null, 43, null, 38, 47, null, 50, null, 43, null, 38, 45, 48, null,
      38, null, 50, null, 45, null, 38, null, 43, null, 55, null, 50, null, 43, null,
      45, null, 57, null, 52, null, 45, null, 43, null, 55, null, 50, 48, 45, null,
    ],
    // Shimmering syncopated woody marimba cross-rhythm (pure Remain in Light polyrhythm!)
    ostinatoInstrument: 'marimba',
    ostinato: [
      62, null, 66, null, null, 69, null, 66, 62, null, null, 69, 67, null, 64, null,
      62, null, 67, null, null, 71, null, 67, 62, null, null, 71, 69, null, 67, null,
      62, 66, null, 69, null, 74, 69, null, 67, 71, null, 74, null, 71, 67, null,
      69, 73, null, 76, null, 73, 69, null, 67, 71, null, 74, 71, null, 69, null,
    ],
    // Soaring existential chorus synth-brass anthem!
    leadInstrument: 'brass',
    lead: [
      null, null, null, null, 74, null, 74, null, 76, null, 74, null, null, null, null, null,
      null, null, null, null, 71, null, 74, null, 76, null, 74, null, 71, null, null, null,
      78, null, 78, null, 81, null, 78, null, 79, null, 79, null, 83, null, 79, null,
      81, null, 79, null, 78, null, 76, null, 74, null, 71, null, 74, null, null, null,
    ],
    leadDurs: { 4: 2, 8: 2, 20: 2, 24: 2, 32: 2, 36: 3, 40: 2, 44: 3, 48: 2, 52: 2, 56: 3, 60: 4 },
    // Crisp 1980 afrobeat motorik groove (4-on-the-floor pulse + syncopated claps & open hats!)
    drums: [
      'kick', 'hat', 'hat', 'hat', ['snare', 'clap'], 'hat', 'openhat', 'hat',
      'kick', 'hat', 'hat', 'kick', 'snare', 'hat', 'hat', 'hat',
      'kick', 'hat', 'openhat', 'hat', ['snare', 'clap'], 'hat', 'hat', 'hat',
      'kick', 'hat', 'hat', 'kick', 'snare', 'hat', 'openhat', 'hat',
      ['kick', 'crash'], 'hat', 'hat', 'hat', ['snare', 'clap'], 'hat', 'openhat', 'hat',
      'kick', 'hat', 'kick', 'hat', ['snare', 'clap'], 'hat', 'hat', 'hat',
      'kick', 'hat', 'openhat', 'hat', ['snare', 'clap'], 'hat', 'hat', 'hat',
      'kick', 'hat', 'kick', 'hat', ['snare', 'clap'], 'hat', 'openhat', 'hat',
    ],
  },
};

export function renderTrackStep(
  track: StudioTrackDef,
  idx: number,
  inst: StudioInstruments,
  time: number,
  stepDur: number,
  intensity: MusicIntensity = 'combat'
): void {
  const step = idx % track.length;
  const isAmbient = intensity === 'ambient';
  const isExplore = intensity === 'explore';
  const isAction = intensity === 'combat' || intensity === 'boss';

  // 1. Lush Polyphonic Pads / Rhodes / Chamber Strings (always present as atmospheric bed!)
  const chord = track.padChords?.[step];
  if (chord) {
    const dur = chord.durSteps * stepDur;
    const volScale = isAmbient ? 0.85 : 1.0;
    if (chord.instrument === 'rhodes') {
      inst.playRhodes(chord.notes, time, dur, (chord.vol ?? 0.22) * volScale);
    } else if (chord.instrument === 'strings') {
      inst.playChamberStrings(chord.notes, time, dur, (chord.vol ?? 0.22) * volScale);
    } else {
      inst.playWarmPad(chord.notes, time, dur, (chord.vol ?? 0.18) * volScale);
    }
  }

  // 2. Bassline (enters softly on Mozart/June ambient, full on Explore/Combat/Boss!)
  const bassMidi = track.bass?.[step];
  if (bassMidi !== null && bassMidi !== undefined) {
    const playBass = !isAmbient || track.name === 'mozart' || track.name === 'junes_basement';
    if (playBass) {
      const dur = stepDur * 1.45;
      const bScale = isAmbient ? 0.65 : isExplore ? 0.88 : 1.0;
      if (track.bassInstrument === 'upright') {
        inst.playUprightBass(bassMidi, time, dur, 0.32 * bScale);
      } else {
        inst.playFMBass(bassMidi, time, dur, 0.3 * bScale);
      }
    }
  }

  // 3. Double-Tracked Marshall Stack Punk Power Chords (Club Berlin combat/boss surge!)
  const punkRoot = track.punkRiff?.[step];
  if (punkRoot !== null && punkRoot !== undefined && (isAction || (isExplore && step % 8 === 0))) {
    inst.playPunkPowerChord(punkRoot, time, stepDur * 1.7, isAction ? 0.28 : 0.16);
  }

  // 4. Expressive Lead Melody (Mozart/June always keep melody; noir/title/boss brass swells in during combat/boss!)
  const leadMidi = track.lead?.[step];
  if (leadMidi !== null && leadMidi !== undefined) {
    const keepMelody = isAction || track.name === 'mozart' || track.name === 'junes_basement';
    if (keepMelody) {
      const dur = (track.leadDurs?.[step] ?? 1.6) * stepDur;
      const lScale = isAmbient ? 0.72 : 1.0;
      if (track.leadInstrument === 'strings') {
        inst.playChamberStrings([leadMidi], time, dur, 0.24 * lScale);
      } else if (track.leadInstrument === 'musicbox') {
        inst.playMusicBox(leadMidi, time, dur, 0.2 * lScale);
      } else if (track.leadInstrument === 'rhodes') {
        inst.playRhodes([leadMidi], time, dur, 0.22 * lScale);
      } else {
        inst.playNoirBrass(leadMidi, time, dur, 0.22 * lScale);
      }
    }
  }

  // 5. Howard Shore Marimba / Pizzicato / Haunted Music-Box Ostinato
  const ostMidi = track.ostinato?.[step];
  if (ostMidi !== null && ostMidi !== undefined) {
    const oScale = isAmbient ? 0.68 : 1.0;
    if (track.ostinatoInstrument === 'musicbox') {
      inst.playMusicBox(ostMidi, time, stepDur * 2.2, 0.18 * oScale);
    } else {
      inst.playMarimba(ostMidi, time, 0.18 * oScale, track.ostinatoInstrument !== 'pizz');
    }
  }

  // 6. 1985 Studio LinnDrum / TR-808 / Brushed Jazz Drums
  // Ambient = quiet (except soft jazz brush on June's waltz); Explore = light pulse; Combat/Boss = FULL PUNCH!
  const drumCell = track.drums?.[step];
  if (drumCell) {
    const hits = Array.isArray(drumCell) ? drumCell : [drumCell];
    for (const hit of hits) {
      if (isAmbient) {
        if (hit === 'brush' && track.name === 'junes_basement') {
          inst.playStudioDrum(hit, time, 0.22);
        }
      } else if (isExplore) {
        if (hit === 'hat' || hit === 'brush' || hit === 'kick') {
          inst.playStudioDrum(hit, time, hit === 'kick' ? 0.26 : 0.28);
        }
      } else {
        inst.playStudioDrum(hit, time, intensity === 'boss' ? 0.44 : 0.39);
      }
    }
  }
}

export class MusicPlayer {
  private synth: RetroSynth;
  private currentTrack = '';
  private pendingTrack: string | null = null;
  private intensity: MusicIntensity = 'ambient';
  private paused = false;
  private stepIndex = 0;
  private nextStepTime = 0;
  private timerId: number | null = null;
  private fadeTimerId: number | null = null;
  private customAudioEl: HTMLAudioElement | null = null;
  private customTrackCache = new Map<string, boolean>();

  constructor(synth: RetroSynth) {
    this.synth = synth;
  }

  public getIntensity(): MusicIntensity {
    return this.intensity;
  }

  public setIntensity(next: MusicIntensity, paused = false): void {
    if (this.intensity === next && this.paused === paused) return;
    this.intensity = next;
    this.paused = paused;
    this.applyMixMood();
  }

  private applyMixMood(): void {
    if (this.paused) {
      this.synth.setMusicMixState(0.24, 720);
      return;
    }
    switch (this.intensity) {
      case 'ambient':
        this.synth.setMusicMixState(0.54, 2100);
        break;
      case 'explore':
        this.synth.setMusicMixState(0.76, 5600);
        break;
      case 'combat':
        this.synth.setMusicMixState(0.96, 11500);
        break;
      case 'boss':
        this.synth.setMusicMixState(1.06, 13500);
        break;
    }
  }

  public play(trackName: string): void {
    if (!STUDIO_TRACKS[trackName]) return;
    if (
      (this.currentTrack === trackName || this.pendingTrack === trackName) &&
      (this.timerId !== null || this.customAudioEl !== null)
    ) {
      return;
    }

    this.synth.unlock();
    const ctx = this.synth.ctx;
    const bus = this.synth.bus;
    if (!ctx || !bus || !this.synth.instruments) return;

    if (this.fadeTimerId !== null) {
      window.clearTimeout(this.fadeTimerId);
      this.fadeTimerId = null;
    }

    const fadeGain = bus.musicFadeGain.gain;
    const now = ctx.currentTime;

    if (!this.currentTrack) {
      // Initial smooth fade-in (0.85s) so music swells in cinematically instead of blasting!
      this.currentTrack = trackName;
      this.stepIndex = 0;
      this.applyMixMood();
      fadeGain.cancelScheduledValues(now);
      fadeGain.setValueAtTime(0.0001, now);
      fadeGain.linearRampToValueAtTime(1.0, now + 0.85);
      this.startScheduler(trackName);
      return;
    }

    // Smooth cinematic crossfade: fade current track out over 360ms, swap cleanly, fade new track in over 550ms!
    this.pendingTrack = trackName;
    fadeGain.cancelScheduledValues(now);
    fadeGain.setValueAtTime(Math.max(0.001, fadeGain.value), now);
    fadeGain.linearRampToValueAtTime(0.0001, now + 0.36);

    this.fadeTimerId = window.setTimeout(() => {
      this.fadeTimerId = null;
      if (!this.pendingTrack || !this.synth.ctx || !this.synth.bus) return;
      const next = this.pendingTrack;
      this.pendingTrack = null;
      this.currentTrack = next;
      this.stepIndex = 0;
      this.stopCustomAudio();
      this.applyMixMood();

      const tNow = this.synth.ctx.currentTime;
      const fg = this.synth.bus.musicFadeGain.gain;
      fg.cancelScheduledValues(tNow);
      fg.setValueAtTime(0.0001, tNow);
      fg.linearRampToValueAtTime(1.0, tNow + 0.55);
      this.startScheduler(next);
    }, 370);
  }

  private startScheduler(trackName: string): void {
    if (!this.synth.ctx) return;
    void this.tryCustomMp3(trackName);
    this.nextStepTime = this.synth.ctx.currentTime + 0.05;
    if (this.timerId === null) {
      this.timerId = window.setInterval(() => this.scheduler(), 28);
    }
  }

  public stop(): void {
    if (this.fadeTimerId !== null) {
      window.clearTimeout(this.fadeTimerId);
      this.fadeTimerId = null;
    }
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    this.stopCustomAudio();
  }

  private async tryCustomMp3(trackName: string): Promise<void> {
    if (typeof window === 'undefined' || typeof fetch === 'undefined') return;
    if (!(window as unknown as { __AFTER_HOURS_CUSTOM_AUDIO__?: boolean }).__AFTER_HOURS_CUSTOM_AUDIO__) {
      return;
    }
    const cached = this.customTrackCache.get(trackName);
    if (cached === false) return;

    const url = `/audio/${trackName}.mp3`;
    try {
      const res = await fetch(url, { method: 'HEAD' });
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('audio')) {
        this.customTrackCache.set(trackName, false);
        return;
      }
      this.customTrackCache.set(trackName, true);
      if (this.currentTrack !== trackName) return;

      const el = new Audio(url);
      el.loop = true;
      el.volume = this.synth.musicEnabled ? 0.5 * this.synth.masterVolume : 0;
      await el.play();
      // Pause procedural scheduler while real MP3 override is playing
      if (this.timerId !== null) {
        window.clearInterval(this.timerId);
        this.timerId = null;
      }
      this.customAudioEl = el;
    } catch {
      this.customTrackCache.set(trackName, false);
    }
  }

  private stopCustomAudio(): void {
    if (this.customAudioEl) {
      this.customAudioEl.pause();
      this.customAudioEl = null;
    }
  }

  private scheduler(): void {
    const ctx = this.synth.ctx;
    const inst = this.synth.instruments;
    if (!ctx || !inst || !this.synth.musicEnabled) return;
    const track = STUDIO_TRACKS[this.currentTrack];
    if (!track) return;

    const stepDur = 60 / track.bpm / track.stepsPerBeat;
    const lookahead = 0.14;

    // Prevent catch-up burst if tab was backgrounded
    if (this.nextStepTime < ctx.currentTime - 0.25) {
      this.nextStepTime = ctx.currentTime + 0.04;
    }

    while (this.nextStepTime < ctx.currentTime + lookahead) {
      renderTrackStep(track, this.stepIndex, inst, this.nextStepTime, stepDur, this.intensity);
      this.nextStepTime += stepDur;
      this.stepIndex = (this.stepIndex + 1) % track.length;
    }
  }
}

export function renderOfflineTrackSample(
  trackName: string,
  bus: AudioEffectsBus,
  inst: StudioInstruments,
  barsToRender = 1
): void {
  const track = STUDIO_TRACKS[trackName];
  if (!track) return;
  const stepDur = 60 / track.bpm / track.stepsPerBeat;
  const steps = Math.min(track.length, barsToRender * 16);
  for (let i = 0; i < steps; i++) {
    renderTrackStep(track, i, inst, 0.02 + i * stepDur, stepDur);
  }
  void bus;
}
