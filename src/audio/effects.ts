// Studio Mastering Bus: Algorithmic Stereo Hall Reverb, 1985 Gated Reverb,
// Stereo Ping-Pong Delay, Smooth Music Fades, Sidechain SFX Ducking,
// Dynamic Mood Low-Pass Filter, Warm Analog EQ, Tape Saturation & Master Compressor.

export class AudioEffectsBus {
  public readonly ctx: BaseAudioContext;
  public readonly musicIn: GainNode;
  public readonly musicFadeGain: GainNode;
  public readonly musicDuckGain: GainNode;
  public readonly musicMoodFilter: BiquadFilterNode;
  public readonly musicReverbSend: GainNode;
  public readonly musicDelaySend: GainNode;

  public readonly sfxIn: GainNode;
  public readonly reverbSend: GainNode;
  public readonly gatedReverbSend: GainNode;
  public readonly delaySend: GainNode;
  public readonly masterGain: GainNode;

  public readonly whiteNoise: AudioBuffer;
  public readonly pinkNoise: AudioBuffer;
  public readonly tubeDriveCurve: Float32Array<ArrayBuffer>;
  public readonly tapeCurve: Float32Array<ArrayBuffer>;

  constructor(ctx: BaseAudioContext) {
    this.ctx = ctx;

    // Music stage chain: instruments -> musicIn -> musicMoodFilter -> musicFadeGain -> musicDuckGain -> mixSum
    // (Music reverb/delay branch off AFTER fade+duck so reverb tails fade and duck cleanly with the track!)
    this.musicIn = ctx.createGain();
    this.musicIn.gain.value = 0.38;

    this.musicMoodFilter = ctx.createBiquadFilter();
    this.musicMoodFilter.type = 'lowpass';
    this.musicMoodFilter.frequency.value = 11000;
    this.musicMoodFilter.Q.value = 0.7;

    this.musicFadeGain = ctx.createGain();
    this.musicFadeGain.gain.value = 1.0;

    this.musicDuckGain = ctx.createGain();
    this.musicDuckGain.gain.value = 1.0;

    this.musicReverbSend = ctx.createGain();
    this.musicReverbSend.gain.value = 0.34;

    this.musicDelaySend = ctx.createGain();
    this.musicDelaySend.gain.value = 0.18;

    // SFX sits crisply front-and-center above the music bed!
    this.sfxIn = ctx.createGain();
    this.sfxIn.gain.value = 1.05;

    this.reverbSend = ctx.createGain();
    this.reverbSend.gain.value = 0.36;

    this.gatedReverbSend = ctx.createGain();
    this.gatedReverbSend.gain.value = 0.36;

    this.delaySend = ctx.createGain();
    this.delaySend.gain.value = 0.22;

    this.whiteNoise = createWhiteNoiseBuffer(ctx, 2.5);
    this.pinkNoise = createPinkNoiseBuffer(ctx, 2.5);
    this.tubeDriveCurve = createAsymmetricTubeCurve(512);
    this.tapeCurve = createTapeCurve(256);

    const mixSum = ctx.createGain();
    mixSum.gain.value = 0.94;

    const lowWarmth = ctx.createBiquadFilter();
    lowWarmth.type = 'lowshelf';
    lowWarmth.frequency.value = 105;
    lowWarmth.gain.value = 2.4;

    const highSmooth = ctx.createBiquadFilter();
    highSmooth.type = 'highshelf';
    highSmooth.frequency.value = 5800;
    highSmooth.gain.value = -3.6;

    const tape = ctx.createWaveShaper();
    tape.curve = this.tapeCurve;
    tape.oversample = '2x';

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -13;
    comp.knee.value = 18;
    comp.ratio.value = 4.0;
    comp.attack.value = 0.004;
    comp.release.value = 0.14;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = 0.85;

    // Connect Music Bus through Mood Filter -> Fade -> Sidechain Ducking
    this.musicIn.connect(this.musicMoodFilter);
    this.musicMoodFilter.connect(this.musicFadeGain);
    this.musicFadeGain.connect(this.musicDuckGain);
    this.musicDuckGain.connect(mixSum);

    // Connect SFX straight to mixSum (always punchy and unobstructed!)
    this.sfxIn.connect(mixSum);

    // 1. Algorithmic Stereo Dark-Hall / Wet-Alley Convolution Reverb
    const hallConvolver = ctx.createConvolver();
    hallConvolver.buffer = createHallImpulse(ctx, 2.0, 2.9);
    const hallDamp = ctx.createBiquadFilter();
    hallDamp.type = 'lowpass';
    hallDamp.frequency.value = 3200;
    const hallHP = ctx.createBiquadFilter();
    hallHP.type = 'highpass';
    hallHP.frequency.value = 170;

    // Route both SFX reverb send and post-duck Music reverb send into shared hall convolver!
    this.reverbSend.connect(hallConvolver);
    this.musicDuckGain.connect(this.musicReverbSend);
    this.musicReverbSend.connect(hallConvolver);
    hallConvolver.connect(hallHP);
    hallHP.connect(hallDamp);
    hallDamp.connect(mixSum);

    // 2. Classic 1985 Gated Reverb (punchy snares, claps & heavy knockouts)
    const gatedConvolver = ctx.createConvolver();
    gatedConvolver.buffer = createGatedImpulse(ctx, 0.32);
    const gatedFilter = ctx.createBiquadFilter();
    gatedFilter.type = 'bandpass';
    gatedFilter.frequency.value = 1450;
    gatedFilter.Q.value = 0.65;
    this.gatedReverbSend.connect(gatedConvolver);
    gatedConvolver.connect(gatedFilter);
    gatedFilter.connect(mixSum);

    // 3. Stereo Ping-Pong Filtered Delay
    const delayL = ctx.createDelay(1.0);
    const delayR = ctx.createDelay(1.0);
    delayL.delayTime.value = 0.24;
    delayR.delayTime.value = 0.36;

    const fbL = ctx.createGain();
    const fbR = ctx.createGain();
    fbL.gain.value = 0.24;
    fbR.gain.value = 0.22;

    const delayFilt = ctx.createBiquadFilter();
    delayFilt.type = 'lowpass';
    delayFilt.frequency.value = 2200;

    const merger = ctx.createChannelMerger(2);
    this.delaySend.connect(delayFilt);
    this.musicDuckGain.connect(this.musicDelaySend);
    this.musicDelaySend.connect(delayFilt);
    delayFilt.connect(delayL);
    delayL.connect(delayR);
    delayR.connect(fbR);
    fbR.connect(delayL);
    delayL.connect(fbL);
    delayL.connect(merger, 0, 0);
    delayR.connect(merger, 0, 1);
    merger.connect(mixSum);

    // Final Mastering Chain
    mixSum.connect(lowWarmth);
    lowWarmth.connect(highSmooth);
    highSmooth.connect(tape);
    tape.connect(comp);
    comp.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);
  }

  /**
   * Sidechain-ducks the music smoothly under major impacts, gunshots, horns & story beats!
   */
  public duckMusic(duckTo: number, holdSec: number, releaseSec: number): void {
    const now = this.ctx.currentTime;
    const g = this.musicDuckGain.gain;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(Math.max(0.12, Math.min(1, duckTo)), now + 0.02);
    g.setValueAtTime(Math.max(0.12, Math.min(1, duckTo)), now + 0.02 + holdSec);
    g.exponentialRampToValueAtTime(1.0, now + 0.02 + holdSec + releaseSec);
  }
}

function createWhiteNoiseBuffer(ctx: BaseAudioContext, seconds: number): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    ch[i] = Math.random() * 2 - 1;
  }
  return buf;
}

function createPinkNoiseBuffer(ctx: BaseAudioContext, seconds: number): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const ch = buf.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + w * 0.0555179;
    b1 = 0.99332 * b1 + w * 0.0750759;
    b2 = 0.96900 * b2 + w * 0.1538520;
    b3 = 0.86650 * b3 + w * 0.3104856;
    b4 = 0.55000 * b4 + w * 0.5329522;
    b5 = -0.7616 * b5 - w * 0.0168980;
    ch[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
    b6 = w * 0.115926;
  }
  return buf;
}

function createHallImpulse(ctx: BaseAudioContext, duration: number, decay: number): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * duration);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  const preDelaySamples = Math.floor(ctx.sampleRate * 0.018);

  for (let c = 0; c < 2; c++) {
    const data = buf.getChannelData(c);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      if (i < preDelaySamples) {
        data[i] = 0;
        continue;
      }
      const norm = (i - preDelaySamples) / (len - preDelaySamples);
      const env = Math.pow(1 - norm, decay) * Math.min(1, (i - preDelaySamples) / (ctx.sampleRate * 0.015));
      const raw = (Math.random() * 2 - 1) * env;
      const alpha = 0.35 * (1 - norm * 0.72) + 0.08;
      lp = lp + alpha * (raw - lp);
      data[i] = lp * 1.38;
    }
  }
  return buf;
}

function createGatedImpulse(ctx: BaseAudioContext, duration: number): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * duration);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const data = buf.getChannelData(c);
    for (let i = 0; i < len; i++) {
      const p = i / len;
      const gate = p < 0.82 ? 1.0 - p * 0.25 : Math.max(0, (1 - p) / 0.18);
      data[i] = (Math.random() * 2 - 1) * gate * 0.65;
    }
  }
  return buf;
}

function createTapeCurve(samples: number): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = Math.tanh(x * 1.35) / Math.tanh(1.35);
  }
  return curve;
}

function createAsymmetricTubeCurve(samples: number): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    const driven = x > 0 ? Math.tanh(x * 6.5) : Math.tanh(x * 4.8) * 0.92;
    curve[i] = driven * 0.85;
  }
  return curve;
}
