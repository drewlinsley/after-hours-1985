import type { AudioEffectsBus } from './effects';

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export class StudioInstruments {
  private readonly bus: AudioEffectsBus;
  private readonly ctx: BaseAudioContext;

  constructor(bus: AudioEffectsBus) {
    this.bus = bus;
    this.ctx = bus.ctx;
  }

  /**
   * 1. Warm Analog Juno-106 Polyphonic Synth Pad
   * Dual detuned sawtooth oscillators per voice through a slow-breathing resonant LPF + hall reverb!
   */
  public playWarmPad(notes: number[], time: number, dur: number, vol = 0.18): void {
    const ctx = this.ctx;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 1.6;
    filter.frequency.setValueAtTime(340, time);
    filter.frequency.exponentialRampToValueAtTime(1450, time + Math.min(0.45, dur * 0.45));
    filter.frequency.exponentialRampToValueAtTime(580, time + dur + 0.25);

    const env = ctx.createGain();
    const atk = Math.min(0.18, dur * 0.3);
    const rel = 0.35;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(vol / Math.sqrt(Math.max(1, notes.length)), time + atk);
    env.gain.setValueAtTime(vol / Math.sqrt(Math.max(1, notes.length)), time + Math.max(atk, dur - 0.05));
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur + rel);

    const revSend = ctx.createGain();
    revSend.gain.value = 0.55;

    filter.connect(env);
    env.connect(this.bus.musicIn);
    env.connect(revSend);
    revSend.connect(this.bus.reverbSend);

    for (const midi of notes) {
      const f = midiToFreq(midi);
      for (const detune of [-9, 9]) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, time);
        osc.detune.setValueAtTime(detune, time);
        osc.connect(filter);
        osc.start(time);
        osc.stop(time + dur + rel + 0.05);
      }
    }
  }

  /**
   * 2. True 2-Operator Yamaha DX7 / Sega Genesis YM2612 FM Slap Bass
   * Snappy decaying FM modulation index + clean warm sub-sine octave below!
   */
  public playFMBass(midi: number, time: number, dur: number, vol = 0.34): void {
    const ctx = this.ctx;
    const freq = midiToFreq(midi);

    const carrier = ctx.createOscillator();
    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(freq, time);

    const mod = ctx.createOscillator();
    mod.type = 'sine';
    mod.frequency.setValueAtTime(freq * 2.0, time);

    const modIndex = ctx.createGain();
    modIndex.gain.setValueAtTime(freq * 3.1, time);
    modIndex.gain.exponentialRampToValueAtTime(Math.max(12, freq * 0.42), time + 0.095);

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq * 0.5, time);
    const subGain = ctx.createGain();
    subGain.gain.value = 0.42;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, time);
    filter.frequency.exponentialRampToValueAtTime(420, time + Math.min(0.22, dur));

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(vol, time + 0.006);
    env.gain.exponentialRampToValueAtTime(vol * 0.55, time + Math.min(0.12, dur * 0.6));
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.06);

    mod.connect(modIndex);
    modIndex.connect(carrier.frequency);
    carrier.connect(filter);
    sub.connect(subGain);
    subGain.connect(filter);
    filter.connect(env);
    env.connect(this.bus.musicIn);

    mod.start(time);
    carrier.start(time);
    sub.start(time);
    mod.stop(time + dur + 0.08);
    carrier.stop(time + dur + 0.08);
    sub.stop(time + dur + 0.08);
  }

  /**
   * 3. Warm Acoustic Upright Jazz Bass (Terminal Bar & June's Smoky Cabaret!)
   */
  public playUprightBass(midi: number, time: number, dur: number, vol = 0.36): void {
    const ctx = this.ctx;
    const freq = midiToFreq(midi);

    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(freq, time);

    const stringHarm = ctx.createOscillator();
    stringHarm.type = 'sawtooth';
    stringHarm.frequency.setValueAtTime(freq, time);
    const harmGain = ctx.createGain();
    harmGain.gain.value = 0.28;

    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.Q.value = 1.4;
    flt.frequency.setValueAtTime(780, time);
    flt.frequency.exponentialRampToValueAtTime(190, time + 0.14);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(vol, time + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.12);

    body.connect(flt);
    stringHarm.connect(harmGain);
    harmGain.connect(flt);
    flt.connect(env);
    env.connect(this.bus.musicIn);

    body.start(time);
    stringHarm.start(time);
    body.stop(time + dur + 0.15);
    stringHarm.stop(time + dur + 0.15);
  }

  /**
   * 4. Fender Rhodes / DX7 Electric Piano Chords (warm tine shimmer + reverb + delay!)
   */
  public playRhodes(notes: number[], time: number, dur: number, vol = 0.22): void {
    const ctx = this.ctx;
    const perNote = vol / Math.sqrt(Math.max(1, notes.length));

    const out = ctx.createGain();
    out.gain.value = 1.0;

    // Gentle stereo-feeling tremolo
    const trem = ctx.createOscillator();
    trem.frequency.value = 4.6;
    const tremDepth = ctx.createGain();
    tremDepth.gain.value = 0.12;
    trem.connect(tremDepth);
    tremDepth.connect(out.gain);
    trem.start(time);
    trem.stop(time + dur + 0.45);

    const revSend = ctx.createGain();
    revSend.gain.value = 0.45;
    const delSend = ctx.createGain();
    delSend.gain.value = 0.22;

    out.connect(this.bus.musicIn);
    out.connect(revSend);
    revSend.connect(this.bus.reverbSend);
    out.connect(delSend);
    delSend.connect(this.bus.delaySend);

    for (const midi of notes) {
      const f = midiToFreq(midi);
      // Warm fundamental body
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, time);

      // Subtle 2nd harmonic warmth
      const h2 = ctx.createOscillator();
      h2.type = 'triangle';
      h2.frequency.setValueAtTime(f * 2, time);
      const h2g = ctx.createGain();
      h2g.gain.setValueAtTime(0.14, time);
      h2g.gain.exponentialRampToValueAtTime(0.01, time + Math.min(0.35, dur));

      // Glassy DX7 bell tine transient (decays quickly in 70ms!)
      const tine = ctx.createOscillator();
      tine.type = 'sine';
      tine.frequency.setValueAtTime(f * 7.0, time);
      const tineG = ctx.createGain();
      tineG.gain.setValueAtTime(0.06, time);
      tineG.gain.exponentialRampToValueAtTime(0.0001, time + 0.075);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(perNote, time + 0.012);
      env.gain.exponentialRampToValueAtTime(perNote * 0.45, time + Math.min(0.45, dur * 0.7));
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.35);

      osc.connect(env);
      h2.connect(h2g);
      h2g.connect(env);
      tine.connect(tineG);
      tineG.connect(env);
      env.connect(out);

      osc.start(time);
      h2.start(time);
      tine.start(time);
      osc.stop(time + dur + 0.4);
      h2.stop(time + dur + 0.4);
      tine.stop(time + 0.12);
    }
  }

  /**
   * 5. Lush Chamber String Ensemble (for authentic Mozart Symphony No. 45 K. 95!)
   */
  public playChamberStrings(notes: number[], time: number, dur: number, vol = 0.24): void {
    const ctx = this.ctx;
    const perNote = vol / Math.sqrt(Math.max(1, notes.length));

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 0.9;
    filter.frequency.setValueAtTime(1100, time);
    filter.frequency.exponentialRampToValueAtTime(2450, time + Math.min(0.08, dur * 0.4));
    filter.frequency.exponentialRampToValueAtTime(1650, time + dur + 0.14);

    const env = ctx.createGain();
    const atk = Math.min(0.045, dur * 0.32);
    const rel = 0.18;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(perNote, time + atk);
    env.gain.setValueAtTime(perNote * 0.88, time + Math.max(atk, dur - 0.03));
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur + rel);

    const revSend = ctx.createGain();
    revSend.gain.value = 0.52;

    filter.connect(env);
    env.connect(this.bus.musicIn);
    env.connect(revSend);
    revSend.connect(this.bus.reverbSend);

    // Gentle orchestral vibrato LFO
    const vib = ctx.createOscillator();
    vib.frequency.value = 5.4;
    const vibDepth = ctx.createGain();
    vibDepth.gain.value = 4.5;
    vib.connect(vibDepth);
    vib.start(time);
    vib.stop(time + dur + rel + 0.05);

    for (const midi of notes) {
      const f = midiToFreq(midi);
      for (const det of [-7, 0, 7]) {
        const osc = ctx.createOscillator();
        osc.type = det === 0 ? 'triangle' : 'sawtooth';
        osc.frequency.setValueAtTime(f, time);
        osc.detune.setValueAtTime(det, time);
        vibDepth.connect(osc.detune);
        osc.connect(filter);
        osc.start(time);
        osc.stop(time + dur + rel + 0.04);
      }
    }
  }

  /**
   * 6. Expressive 1985 Noir Brass / Muted Sax Lead (Akira / Vangelis / Michael Ballhaus mood!)
   */
  public playNoirBrass(midi: number, time: number, dur: number, vol = 0.24): void {
    const ctx = this.ctx;
    const f = midiToFreq(midi);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 2.0;
    filter.frequency.setValueAtTime(340, time);
    filter.frequency.exponentialRampToValueAtTime(2250, time + Math.min(0.075, dur * 0.35));
    filter.frequency.exponentialRampToValueAtTime(1050, time + dur + 0.16);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(vol, time + 0.035);
    env.gain.setValueAtTime(vol * 0.86, time + Math.max(0.04, dur - 0.04));
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.22);

    const revSend = ctx.createGain();
    revSend.gain.value = 0.55;
    const delSend = ctx.createGain();
    delSend.gain.value = 0.35;

    filter.connect(env);
    env.connect(this.bus.musicIn);
    env.connect(revSend);
    revSend.connect(this.bus.reverbSend);
    env.connect(delSend);
    delSend.connect(this.bus.delaySend);

    const vib = ctx.createOscillator();
    vib.frequency.value = 5.1;
    const vibGain = ctx.createGain();
    vibGain.gain.setValueAtTime(0, time);
    vibGain.gain.linearRampToValueAtTime(9, time + Math.min(0.22, dur));
    vib.connect(vibGain);
    vib.start(time);
    vib.stop(time + dur + 0.26);

    for (const det of [-6, 6]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, time);
      osc.detune.setValueAtTime(det, time);
      vibGain.connect(osc.detune);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.25);
    }
  }

  /**
   * 7. Howard Shore Woody Pizzicato & Dark Thriller Marimba (zero shrill pings!)
   */
  public playMarimba(midi: number, time: number, vol = 0.24, woody = true): void {
    const ctx = this.ctx;
    const f = midiToFreq(midi);

    const fund = ctx.createOscillator();
    fund.type = 'sine';
    fund.frequency.setValueAtTime(f, time);

    // Classic marimba 4th harmonic wooden mallet click (decays in 28ms!)
    const overtone = ctx.createOscillator();
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(f * (woody ? 4.0 : 3.0), time);
    const overG = ctx.createGain();
    overG.gain.setValueAtTime(vol * 0.32, time);
    overG.gain.exponentialRampToValueAtTime(0.0001, time + 0.032);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(vol, time + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, time + (woody ? 0.19 : 0.13));

    const revSend = ctx.createGain();
    revSend.gain.value = 0.38;

    fund.connect(env);
    overtone.connect(overG);
    overG.connect(env);
    env.connect(this.bus.musicIn);
    env.connect(revSend);
    revSend.connect(this.bus.reverbSend);

    fund.start(time);
    overtone.start(time);
    fund.stop(time + 0.22);
    overtone.stop(time + 0.05);
  }

  /**
   * 8. Double-Tracked Marshall Stack Punk Power Chord (Club Berlin 185 BPM Hardcore!)
   */
  public playPunkPowerChord(rootMidi: number, time: number, dur: number, vol = 0.26): void {
    const ctx = this.ctx;
    const chord = [rootMidi, rootMidi + 7, rootMidi + 12];

    const preMix = ctx.createGain();
    preMix.gain.value = 0.45;

    const drive = ctx.createWaveShaper();
    drive.curve = this.bus.tubeDriveCurve;
    drive.oversample = '2x';

    // Real 4x12 guitar cabinet simulation (cuts flubby sub & harsh digital fizz!)
    const cabHP = ctx.createBiquadFilter();
    cabHP.type = 'highpass';
    cabHP.frequency.value = 115;

    const cabMid = ctx.createBiquadFilter();
    cabMid.type = 'peaking';
    cabMid.frequency.value = 960;
    cabMid.Q.value = 1.1;
    cabMid.gain.value = 4.2;

    const cabLP = ctx.createBiquadFilter();
    cabLP.type = 'lowpass';
    cabLP.frequency.value = 3200;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(vol, time + 0.005);
    env.gain.exponentialRampToValueAtTime(vol * 0.72, time + Math.max(0.03, dur * 0.75));
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.04);

    const revSend = ctx.createGain();
    revSend.gain.value = 0.16;

    preMix.connect(drive);
    drive.connect(cabHP);
    cabHP.connect(cabMid);
    cabMid.connect(cabLP);
    cabLP.connect(env);
    env.connect(this.bus.musicIn);
    env.connect(revSend);
    revSend.connect(this.bus.reverbSend);

    for (const midi of chord) {
      const f = midiToFreq(midi);
      for (const det of [-7, 7]) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, time);
        osc.detune.setValueAtTime(det, time);
        osc.connect(preMix);
        osc.start(time);
        osc.stop(time + dur + 0.06);
      }
    }
  }

  /**
   * 9. Haunted Celesta / Mister Softee Music Box Chime (warm bell + eerie stereo delay!)
   */
  public playMusicBox(midi: number, time: number, dur: number, vol = 0.2): void {
    const ctx = this.ctx;
    const f = midiToFreq(midi);

    const bell = ctx.createOscillator();
    bell.type = 'sine';
    bell.frequency.setValueAtTime(f, time);

    const shimmer = ctx.createOscillator();
    shimmer.type = 'sine';
    shimmer.frequency.setValueAtTime(f * 3.004, time); // slight eerie detune!
    const shimG = ctx.createGain();
    shimG.gain.setValueAtTime(vol * 0.24, time);
    shimG.gain.exponentialRampToValueAtTime(0.0001, time + 0.12);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(vol, time + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.35);

    const revSend = ctx.createGain();
    revSend.gain.value = 0.65;
    const delSend = ctx.createGain();
    delSend.gain.value = 0.45;

    bell.connect(env);
    shimmer.connect(shimG);
    shimG.connect(env);
    env.connect(this.bus.musicIn);
    env.connect(revSend);
    revSend.connect(this.bus.reverbSend);
    env.connect(delSend);
    delSend.connect(this.bus.delaySend);

    bell.start(time);
    shimmer.start(time);
    bell.stop(time + dur + 0.4);
    shimmer.stop(time + 0.16);
  }

  /**
   * 10. Punchy 1985 LinnDrum / Roland TR-808 Studio Drum Kit!
   */
  public playStudioDrum(
    kind: 'kick' | 'snare' | 'brush' | 'hat' | 'openhat' | 'crash' | 'clap',
    time: number,
    vol = 0.45
  ): void {
    const ctx = this.ctx;

    if (kind === 'kick') {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(148, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.058);

      const env = ctx.createGain();
      env.gain.setValueAtTime(vol * 1.15, time);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.22);

      osc.connect(env);
      env.connect(this.bus.musicIn);
      osc.start(time);
      osc.stop(time + 0.25);

      // Tight beater click transient
      const click = ctx.createBufferSource();
      click.buffer = this.bus.pinkNoise;
      const cf = ctx.createBiquadFilter();
      cf.type = 'bandpass';
      cf.frequency.value = 1750;
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(vol * 0.22, time);
      cg.gain.exponentialRampToValueAtTime(0.0001, time + 0.015);
      click.connect(cf);
      cf.connect(cg);
      cg.connect(this.bus.musicIn);
      click.start(time);
      click.stop(time + 0.02);
      return;
    }

    if (kind === 'snare') {
      // Punchy drum shell body
      const body = ctx.createOscillator();
      body.type = 'triangle';
      body.frequency.setValueAtTime(205, time);
      body.frequency.exponentialRampToValueAtTime(118, time + 0.07);
      const bodyG = ctx.createGain();
      bodyG.gain.setValueAtTime(vol * 0.58, time);
      bodyG.gain.exponentialRampToValueAtTime(0.0001, time + 0.11);
      body.connect(bodyG);
      bodyG.connect(this.bus.musicIn);
      body.start(time);
      body.stop(time + 0.13);

      // Snare wire snap + classic 1985 GATED REVERB!
      const noise = ctx.createBufferSource();
      noise.buffer = this.bus.pinkNoise;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 2150;
      bp.Q.value = 0.7;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(vol * 0.72, time);
      ng.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);
      noise.connect(bp);
      bp.connect(ng);
      ng.connect(this.bus.musicIn);

      const gateSend = ctx.createGain();
      gateSend.gain.value = 0.55;
      ng.connect(gateSend);
      gateSend.connect(this.bus.gatedReverbSend);

      noise.start(time);
      noise.stop(time + 0.16);
      return;
    }

    if (kind === 'brush') {
      const noise = ctx.createBufferSource();
      noise.buffer = this.bus.pinkNoise;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 3400;
      bp.Q.value = 0.9;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(vol * 0.34, time + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.15);
      noise.connect(bp);
      bp.connect(g);
      g.connect(this.bus.musicIn);
      g.connect(this.bus.reverbSend);
      noise.start(time);
      noise.stop(time + 0.17);
      return;
    }

    if (kind === 'clap') {
      // Classic 1985 TR-808 triple-burst handclap into gated reverb!
      for (const offset of [0, 0.011, 0.022]) {
        const src = ctx.createBufferSource();
        src.buffer = this.bus.pinkNoise;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1400;
        bp.Q.value = 1.4;
        const g = ctx.createGain();
        g.gain.setValueAtTime(vol * 0.42, time + offset);
        g.gain.exponentialRampToValueAtTime(0.0001, time + offset + (offset === 0.022 ? 0.12 : 0.018));
        src.connect(bp);
        bp.connect(g);
        g.connect(this.bus.musicIn);
        g.connect(this.bus.gatedReverbSend);
        src.start(time + offset);
        src.stop(time + offset + 0.14);
      }
      return;
    }

    // Metallic Hi-Hat / Open Hat / Crash Cymbal (inharmonic bronze shimmer — NOT static noise!)
    const dur = kind === 'crash' ? 0.65 : kind === 'openhat' ? 0.22 : 0.045;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = kind === 'crash' ? 4200 : 6800;

    const env = ctx.createGain();
    env.gain.setValueAtTime(vol * (kind === 'crash' ? 0.28 : 0.18), time);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    hp.connect(env);
    env.connect(this.bus.musicIn);
    if (kind === 'crash') {
      const rs = ctx.createGain();
      rs.gain.value = 0.45;
      env.connect(rs);
      rs.connect(this.bus.reverbSend);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = this.bus.whiteNoise;
    noise.connect(hp);
    noise.start(time);
    noise.stop(time + dur + 0.02);

    // Subtle metallic bronze partials
    for (const freq of [311, 449, 587, 811]) {
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.value = freq;
      const og = ctx.createGain();
      og.gain.value = 0.08;
      osc.connect(og);
      og.connect(hp);
      osc.start(time);
      osc.stop(time + dur + 0.02);
    }
  }
}
