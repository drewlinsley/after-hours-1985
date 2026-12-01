import { AudioEffectsBus } from './effects';
import { midiToFreq, StudioInstruments } from './instruments';

export { midiToFreq };

// Studio-Grade Web Audio Host + Layered Hollywood Arcade Foley Engine (ZERO square-wave beeps!)
export class RetroSynth {
  public ctx: AudioContext | null = null;
  public bus: AudioEffectsBus | null = null;
  public instruments: StudioInstruments | null = null;

  private rainNode: AudioBufferSourceNode | null = null;
  private rainGain: GainNode | null = null;
  private sirenTimerId: number | null = null;
  private rainLevel = 0;

  public musicEnabled = true;
  public sfxEnabled = true;
  public masterVolume = 0.85;
  private musicIntensityScale = 0.72;

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.bus = new AudioEffectsBus(this.ctx);
      this.instruments = new StudioInstruments(this.bus);
      this.applyGains();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setMusicMixState(intensityGain: number, filterHz: number): void {
    this.musicIntensityScale = Math.max(0, Math.min(1.2, intensityGain));
    if (!this.ctx || !this.bus) return;
    const now = this.ctx.currentTime;
    const baseMusic = this.musicEnabled ? 0.36 * this.musicIntensityScale : 0;
    this.bus.musicIn.gain.setTargetAtTime(baseMusic, now, 0.24);
    this.bus.musicMoodFilter.frequency.setTargetAtTime(filterHz, now, 0.22);
  }

  private applyGains(): void {
    if (!this.ctx || !this.bus) return;
    const now = this.ctx.currentTime;
    this.bus.musicIn.gain.setTargetAtTime(this.musicEnabled ? 0.36 * this.musicIntensityScale : 0, now, 0.08);
    this.bus.sfxIn.gain.setTargetAtTime(this.sfxEnabled ? 1.05 : 0, now, 0.04);
    this.bus.masterGain.gain.setTargetAtTime(this.masterVolume, now, 0.03);
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    this.applyGains();
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
    this.applyGains();
  }

  public setMasterVolume(vol: number): void {
    this.masterVolume = Math.max(0, Math.min(1, vol));
    this.applyGains();
  }

  public setRainAmbience(intensity: number): void {
    this.rainLevel = Math.max(0, Math.min(1, intensity));
    if (!this.ctx || !this.bus) return;

    if (!this.rainNode) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.bus.pinkNoise;
      src.loop = true;

      // Warm soft rain filter (zero harsh white-noise hiss!)
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1850;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 280;

      const g = this.ctx.createGain();
      g.gain.value = 0;

      src.connect(hp);
      hp.connect(lp);
      lp.connect(g);
      g.connect(this.bus.sfxIn);
      src.start();

      this.rainNode = src;
      this.rainGain = g;

      // Atmospheric distant echoing 1985 Manhattan siren swells every ~16s on rainy streets!
      if (this.sirenTimerId === null) {
        this.sirenTimerId = window.setInterval(() => {
          if (this.sfxEnabled && this.rainLevel > 0.45 && this.ctx && this.ctx.state === 'running') {
            this.playDistantNycSiren();
          }
        }, 16500);
      }
    }

    if (this.rainGain) {
      const target = this.sfxEnabled ? this.rainLevel * 0.14 : 0;
      this.rainGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
    }
  }

  private playDistantNycSiren(): void {
    if (!this.ctx || !this.bus) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.linearRampToValueAtTime(790, t + 1.4);
    osc.frequency.linearRampToValueAtTime(480, t + 3.2);

    const flt = this.ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.value = 1050;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(0.032, t + 0.9);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 3.4);

    osc.connect(flt);
    flt.connect(env);
    env.connect(this.bus.reverbSend);
    osc.start(t);
    osc.stop(t + 3.5);
  }

  public playSfx(name: string): void {
    if (!this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx || !this.bus || !this.instruments) return;
    // Automatic studio sidechain ducking so major impacts, horns, gunshots & story cues cut cleanly through the music!
    if (name === 'gunshot' || name === 'special_blast' || name === 'boss_alarm' || name === 'stage_clear') {
      this.bus.duckMusic(0.26, 0.25, 0.65);
    } else if (
      name === 'hit_heavy' ||
      name === 'ko' ||
      name === 'cab_horn' ||
      name === 'softee_bell' ||
      name === 'plaster_shatter' ||
      name === 'smash' ||
      name === 'wave_ambush' ||
      name === 'ego_unhinged'
    ) {
      this.bus.duckMusic(0.48, 0.12, 0.36);
    } else if (name === 'hit_med' || name === 'clippers' || name === 'register' || name === 'ego_spicy') {
      this.bus.duckMusic(0.72, 0.06, 0.22);
    }
    playFoleyOnBus(this.bus, this.instruments, name, this.ctx.currentTime);
  }
}

export const ALL_SFX_NAMES = [
  'hit_light',
  'hit_med',
  'hit_heavy',
  'special_blast',
  'whoosh',
  'whoosh_heavy',
  'jump',
  'land',
  'footstep',
  'footstep_wet',
  'grab',
  'throw',
  'thud',
  'plaster_shatter',
  'smash',
  'coin',
  'register',
  'heal',
  'pickup',
  'go_chime',
  'wave_ambush',
  'combo_tier',
  'ego_spicy',
  'ego_unhinged',
  'heartbeat',
  'stage_clear',
  'boss_alarm',
  'cab_horn',
  'softee_bell',
  'clippers',
  'gunshot',
  'turnstile',
  'steam',
  'typewriter',
  'ko',
] as const;

export function playFoleyOnBus(
  bus: AudioEffectsBus,
  inst: StudioInstruments,
  name: string,
  t: number
): void {
  const ctx = bus.ctx;

  const filteredNoise = (
    start: number,
    dur: number,
    vol: number,
    freq: number,
    type: BiquadFilterType,
    usePink = true,
    reverbAmt = 0,
    gatedAmt = 0,
    endFreq?: number
  ) => {
    const src = ctx.createBufferSource();
    src.buffer = usePink ? bus.pinkNoise : bus.whiteNoise;
    const flt = ctx.createBiquadFilter();
    flt.type = type;
    flt.frequency.setValueAtTime(freq, start);
    if (endFreq) flt.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, start);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(bus.sfxIn);
    if (reverbAmt > 0) {
      const rs = ctx.createGain();
      rs.gain.value = reverbAmt;
      g.connect(rs);
      rs.connect(bus.reverbSend);
    }
    if (gatedAmt > 0) {
      const gs = ctx.createGain();
      gs.gain.value = gatedAmt;
      g.connect(gs);
      gs.connect(bus.gatedReverbSend);
    }
    src.start(start);
    src.stop(start + dur + 0.03);
  };

  const bodyThump = (
    start: number,
    f0: number,
    f1: number,
    dur: number,
    vol: number,
    wave: OscillatorType = 'sine',
    gatedAmt = 0
  ) => {
    const osc = ctx.createOscillator();
    osc.type = wave;
    osc.frequency.setValueAtTime(f0, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(24, f1), start + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, start);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g);
    g.connect(bus.sfxIn);
    if (gatedAmt > 0) {
      const gs = ctx.createGain();
      gs.gain.value = gatedAmt;
      g.connect(gs);
      gs.connect(bus.gatedReverbSend);
    }
    osc.start(start);
    osc.stop(start + dur + 0.03);
  };

  switch (name) {
    case 'hit_light':
      // Chunky arcade leather slap + warm chest thump (ZERO square beep!)
      bodyThump(t, 145, 52, 0.075, 0.55, 'sine');
      filteredNoise(t, 0.055, 0.45, 1150, 'bandpass', true, 0.08);
      break;

    case 'hit_med':
      bodyThump(t, 155, 42, 0.11, 0.68, 'triangle', 0.18);
      filteredNoise(t, 0.085, 0.58, 1450, 'bandpass', true, 0.12, 0.25);
      break;

    case 'hit_heavy':
      // Huge Streets of Rage / Hollywood knockout crunch!
      bodyThump(t, 130, 30, 0.19, 0.85, 'sine', 0.42);
      bodyThump(t, 260, 72, 0.1, 0.4, 'triangle');
      filteredNoise(t, 0.14, 0.72, 1650, 'bandpass', true, 0.18, 0.55, 420);
      break;

    case 'special_blast':
      // Huge Akira bass shockwave + soaring resonant power sweep!
      bodyThump(t, 190, 32, 0.42, 0.85, 'sine', 0.5);
      filteredNoise(t, 0.36, 0.56, 2600, 'bandpass', true, 0.55, 0.3, 380);
      inst.playWarmPad([52, 59, 64], t, 0.35, 0.32, bus.sfxIn);
      break;

    case 'whoosh':
      filteredNoise(t, 0.09, 0.34, 1600, 'bandpass', true, 0.08, 0, 380);
      break;

    case 'whoosh_heavy':
      filteredNoise(t, 0.15, 0.46, 1250, 'bandpass', true, 0.14, 0, 260);
      break;

    case 'jump':
      // Natural athletic foot-push & cloth air swoosh (NO cartoon beep!)
      bodyThump(t, 105, 185, 0.075, 0.28, 'sine');
      filteredNoise(t, 0.1, 0.24, 950, 'bandpass', true, 0.05, 0, 1900);
      break;

    case 'land':
      // Grounded sneaker touchdown thump!
      bodyThump(t, 96, 40, 0.07, 0.34, 'sine');
      filteredNoise(t, 0.045, 0.22, 620, 'lowpass', true);
      break;

    case 'footstep':
      // Crisp subtle shoe tap on indoor/subway tile
      bodyThump(t, 115, 55, 0.032, 0.14, 'sine');
      filteredNoise(t, 0.025, 0.1, 1300, 'bandpass', true);
      break;

    case 'footstep_wet':
      // Rain-slicked SoHo cobblestone splash step!
      bodyThump(t, 108, 52, 0.035, 0.14, 'sine');
      filteredNoise(t, 0.055, 0.16, 2200, 'bandpass', true, 0.1, 0, 1100);
      break;

    case 'wave_ambush':
      // Tense Howard Shore pizzicato + sub-bass ambush sting when enemies lock the alley!
      bodyThump(t, 82, 34, 0.38, 0.65, 'sine', 0.28);
      inst.playMarimba(52, t, 0.3, false, bus.sfxIn);
      inst.playMarimba(53, t + 0.09, 0.32, false, bus.sfxIn);
      break;

    case 'combo_tier':
      // Snappy rising warm harmonic flare on high combos!
      inst.playRhodes([67, 74, 79], t, 0.2, 0.28, bus.sfxIn);
      break;

    case 'ego_spicy':
      // Smooth sultry jazz-noir Rhodes chord sting!
      inst.playRhodes([60, 64, 67, 70, 74], t, 0.45, 0.32, bus.sfxIn);
      break;

    case 'ego_unhinged':
      // Dramatic wild 1985 noir brass stab + sub boom!
      bodyThump(t, 115, 38, 0.34, 0.62, 'sine', 0.32);
      inst.playNoirBrass(64, t, 0.35, 0.34, bus.sfxIn);
      inst.playNoirBrass(70, t + 0.06, 0.4, 0.34, bus.sfxIn);
      break;

    case 'heartbeat':
      // Subtle low-HP tension double heartbeat!
      bodyThump(t, 68, 34, 0.12, 0.45, 'sine');
      bodyThump(t + 0.16, 62, 30, 0.14, 0.35, 'sine');
      break;

    case 'grab':
      bodyThump(t, 120, 68, 0.06, 0.34, 'sine');
      filteredNoise(t, 0.05, 0.28, 700, 'bandpass', true);
      break;

    case 'throw':
      filteredNoise(t, 0.17, 0.36, 1500, 'bandpass', true, 0.15, 0, 320);
      bodyThump(t, 175, 70, 0.11, 0.28, 'sine');
      break;

    case 'thud':
      bodyThump(t, 92, 30, 0.15, 0.68, 'sine', 0.22);
      filteredNoise(t, 0.08, 0.28, 320, 'lowpass', true);
      break;

    case 'plaster_shatter':
      // Multi-shard ceramic/plaster explosion + dust scatter!
      bodyThump(t, 140, 48, 0.12, 0.45, 'sine');
      for (const [off, f] of [[0, 2800], [0.025, 3600], [0.055, 2100], [0.09, 3200], [0.13, 1800]] as const) {
        filteredNoise(t + off, 0.085, 0.42, f, 'bandpass', false, 0.35);
      }
      break;

    case 'smash':
      bodyThump(t, 125, 38, 0.16, 0.6, 'triangle', 0.3);
      filteredNoise(t, 0.19, 0.56, 1100, 'bandpass', true, 0.25, 0.35, 320);
      break;

    case 'coin': {
      // Real metallic quarter clink (inharmonic silver partials + shimmer!)
      for (const [f, d, v] of [[2489, 0.16, 0.22], [3729, 0.12, 0.16], [5274, 0.08, 0.09]] as const) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        const g = ctx.createGain();
        g.gain.setValueAtTime(v, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        osc.connect(g);
        g.connect(bus.sfxIn);
        g.connect(bus.reverbSend);
        osc.start(t);
        osc.stop(t + d + 0.02);
      }
      break;
    }

    case 'register': {
      // Mechanical Terminal Bar cash register drawer clack + brass bell!
      filteredNoise(t, 0.05, 0.28, 1900, 'bandpass', true);
      for (const [f, v] of [[2093, 0.24], [4186, 0.14], [6279, 0.06]] as const) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t + 0.035);
        const g = ctx.createGain();
        g.gain.setValueAtTime(v, t + 0.035);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
        osc.connect(g);
        g.connect(bus.sfxIn);
        g.connect(bus.reverbSend);
        osc.start(t + 0.035);
        osc.stop(t + 0.48);
      }
      break;
    }

    case 'heal':
      // Lush warm Rhodes healing shimmer!
      inst.playRhodes([60, 64, 67, 71], t, 0.4, 0.32, bus.sfxIn);
      break;

    case 'pickup':
      // Soft woody marimba tap (gentle, pleasant, zero beep!)
      inst.playMarimba(67, t, 0.24, true, bus.sfxIn);
      break;

    case 'go_chime':
      // Warm FM brass/Rhodes lift!
      inst.playRhodes([64, 69, 76], t, 0.26, 0.28, bus.sfxIn);
      break;

    case 'stage_clear':
      inst.playRhodes([60, 64, 67], t, 0.25, 0.3, bus.sfxIn);
      inst.playRhodes([62, 66, 69], t + 0.16, 0.25, 0.3, bus.sfxIn);
      inst.playWarmPad([64, 68, 71, 76], t + 0.32, 0.65, 0.34, bus.sfxIn);
      break;

    case 'boss_alarm':
      // Brooding low noir brass sting + ominous sub drop!
      bodyThump(t, 95, 36, 0.55, 0.68, 'sine', 0.35);
      inst.playNoirBrass(45, t, 0.42, 0.36, bus.sfxIn);
      inst.playNoirBrass(44, t + 0.22, 0.52, 0.36, bus.sfxIn);
      break;

    case 'cab_horn': {
      // Authentic warm NYC Checker Cab dual-tone horn echoing down SoHo!
      const playHonk = (start: number, dur: number) => {
        const flt = ctx.createBiquadFilter();
        flt.type = 'lowpass';
        flt.frequency.value = 1180;
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, start);
        env.gain.linearRampToValueAtTime(0.24, start + 0.025);
        env.gain.setValueAtTime(0.22, start + dur - 0.03);
        env.gain.exponentialRampToValueAtTime(0.0001, start + dur + 0.05);
        flt.connect(env);
        env.connect(bus.sfxIn);
        const rs = ctx.createGain();
        rs.gain.value = 0.45;
        env.connect(rs);
        rs.connect(bus.reverbSend);
        for (const f of [349.23, 440.0]) {
          const osc = ctx.createOscillator();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(f, start);
          osc.connect(flt);
          osc.start(start);
          osc.stop(start + dur + 0.07);
        }
      };
      playHonk(t, 0.2);
      playHonk(t + 0.26, 0.32);
      break;
    }

    case 'softee_bell':
      // Haunting celesta Mister Softee warning chime!
      [76, 72, 69, 72, 75].forEach((m, i) => {
        inst.playMusicBox(m, t + i * 0.11, 0.22, 0.32, bus.sfxIn);
      });
      break;

    case 'clippers': {
      // Gritty real 60Hz electric hair clipper motor + metallic blade chatter!
      const motor = ctx.createOscillator();
      motor.type = 'sawtooth';
      motor.frequency.setValueAtTime(118, t);
      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.value = 620;
      flt.Q.value = 1.6;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.32, t + 0.02);
      env.gain.setValueAtTime(0.28, t + 0.28);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
      motor.connect(flt);
      flt.connect(env);
      env.connect(bus.sfxIn);
      motor.start(t);
      motor.stop(t + 0.38);
      filteredNoise(t, 0.32, 0.16, 2600, 'bandpass', false);
      break;
    }

    case 'gunshot':
      // Stage 4 Window Murder stark revolver blast + 2-second reverberant brick-alley echo!
      bodyThump(t, 180, 28, 0.24, 0.92, 'sine', 0.6);
      filteredNoise(t, 0.18, 0.92, 1900, 'lowpass', false, 0.95, 0.7, 360);
      filteredNoise(t + 0.04, 0.35, 0.45, 720, 'bandpass', true, 0.9);
      break;

    case 'turnstile':
      // Heavy metallic Spring St. Subway turnstile clunk-reject!
      bodyThump(t, 210, 95, 0.08, 0.42, 'triangle');
      bodyThump(t + 0.08, 145, 65, 0.1, 0.38, 'triangle');
      filteredNoise(t, 0.06, 0.32, 1600, 'bandpass', true);
      break;

    case 'steam':
      filteredNoise(t, 0.36, 0.38, 2200, 'bandpass', true, 0.28, 0, 900);
      break;

    case 'typewriter':
      // Subtle, realistic 1985 IBM Selectric mechanical key-click (ZERO 820Hz beep!!)
      filteredNoise(t, 0.016, 0.18, 2400 + Math.random() * 500, 'bandpass', true);
      bodyThump(t, 190, 90, 0.018, 0.1, 'sine');
      break;

    case 'ko':
      bodyThump(t, 140, 28, 0.36, 0.78, 'sine', 0.48);
      filteredNoise(t, 0.24, 0.42, 850, 'lowpass', true, 0.35, 0.3);
      break;
  }
}
