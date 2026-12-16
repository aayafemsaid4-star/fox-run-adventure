/**
 * Self-contained Web Audio API synthesizer for Fox Run Adventure.
 * Requires zero external audio files so the game works 100% offline.
 */
class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private muted = false;
  private musicPlaying = false;
  private musicTimerId: number | null = null;
  private stepIndex = 0;
  private coinStreak = 0;
  private lastCoinTime = 0;

  // Cheerful forest adventure pentatonic melody (MIDI note numbers)
  private readonly melodyNotes: (number | null)[] = [
    72, null, 76, 79, 84, null, 79, 76,
    74, null, 79, 81, 79, null, 76, null,
    72, null, 76, 79, 86, null, 84, 81,
    79, 76, 74, 72, 74, null, null, null,
  ];

  private readonly bassNotes: (number | null)[] = [
    48, null, null, null, 55, null, null, null,
    50, null, null, null, 55, null, null, null,
    48, null, null, null, 57, null, null, null,
    55, null, 53, null, 48, null, null, null,
  ];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.gain.value = 0.16;
      this.sfxGain.gain.value = 0.45;
      this.masterGain.gain.value = this.muted ? 0 : 1;

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.02);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private midiToFreq(midi: number): number {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    destination: GainNode | null,
    slideToFreq?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !destination || this.muted) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, slideToFreq),
        now + duration
      );
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public startMusic(): void {
    if (this.musicPlaying) return;
    this.ensureContext();
    this.musicPlaying = true;
    this.stepIndex = 0;

    const stepMs = 155; // ~193 eighth-notes/min upbeat forest tempo
    const tick = () => {
      if (!this.musicPlaying) return;

      if (!this.muted && this.ctx && this.ctx.state === 'running') {
        const idx = this.stepIndex % this.melodyNotes.length;
        const melody = this.melodyNotes[idx];
        const bass = this.bassNotes[idx];

        if (melody !== null) {
          this.playTone(
            this.midiToFreq(melody),
            0.14,
            'triangle',
            0.28,
            this.musicGain
          );
        }
        if (bass !== null) {
          this.playTone(
            this.midiToFreq(bass),
            0.22,
            'sine',
            0.32,
            this.musicGain
          );
        }
      }

      this.stepIndex++;
      this.musicTimerId = window.setTimeout(tick, stepMs);
    };

    tick();
  }

  public stopMusic(): void {
    this.musicPlaying = false;
    if (this.musicTimerId !== null) {
      clearTimeout(this.musicTimerId);
      this.musicTimerId = null;
    }
  }

  public playButton(): void {
    this.playTone(540, 0.06, 'triangle', 0.25, this.sfxGain, 760);
  }

  public playJump(): void {
    this.playTone(280, 0.16, 'sine', 0.36, this.sfxGain, 620);
    this.playTone(420, 0.11, 'triangle', 0.18, this.sfxGain, 780);
  }

  public playSlide(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;

    // Soft filtered noise brush for sliding through leaves
    const bufferSize = Math.floor(ctx.sampleRate * 0.16);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(420, ctx.currentTime + 0.16);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.24, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    noise.start();
  }

  public playCoin(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastCoinTime < 420) {
      this.coinStreak = Math.min(6, this.coinStreak + 1);
    } else {
      this.coinStreak = 0;
    }
    this.lastCoinTime = nowMs;

    const pitchBoost = Math.pow(1.059463, this.coinStreak); // semitone steps up
    const baseFreq = 987.77 * pitchBoost; // B5
    const highFreq = 1318.51 * pitchBoost; // E6

    this.playTone(baseFreq, 0.08, 'sine', 0.32, this.sfxGain);
    window.setTimeout(() => {
      this.playTone(highFreq, 0.16, 'sine', 0.28, this.sfxGain);
    }, 48);
  }

  public playHit(): void {
    this.playTone(210, 0.24, 'sawtooth', 0.34, this.sfxGain, 68);
    this.playTone(150, 0.28, 'triangle', 0.38, this.sfxGain, 52);
  }
}

export const audioManager = new AudioManager();
