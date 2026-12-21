export class SoundFX {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private getReadyContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0
  ): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freqStart), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noiseBurst(duration: number, filterFreq: number, volume: number): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.1;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  public click(): void {
    this.tone(520, 740, 0.07, 'triangle', 0.08);
  }

  public jump(): void {
    this.tone(240, 620, 0.16, 'sine', 0.14);
    this.tone(360, 760, 0.12, 'triangle', 0.05);
  }

  public land(): void {
    this.tone(160, 68, 0.09, 'sine', 0.1);
  }

  public dash(): void {
    this.noiseBurst(0.18, 950, 0.16);
    this.tone(320, 140, 0.16, 'sawtooth', 0.07);
  }

  public bounce(): void {
    this.tone(220, 880, 0.24, 'sine', 0.18);
    this.tone(330, 660, 0.18, 'triangle', 0.08, 0.04);
  }

  public hit(): void {
    this.noiseBurst(0.16, 420, 0.22);
    this.tone(210, 72, 0.22, 'sawtooth', 0.16);
    this.tone(420, 160, 0.12, 'square', 0.06, 0.02);
  }

  public fall(): void {
    this.tone(460, 110, 0.42, 'sine', 0.12);
    this.noiseBurst(0.28, 320, 0.08);
  }

  public checkpoint(): void {
    this.tone(523.25, 523.25, 0.16, 'triangle', 0.13, 0);
    this.tone(659.25, 659.25, 0.16, 'triangle', 0.13, 0.08);
    this.tone(783.99, 783.99, 0.26, 'triangle', 0.14, 0.16);
  }

  public countdownTick(isGo: boolean): void {
    if (isGo) {
      this.tone(523.25, 783.99, 0.18, 'triangle', 0.16, 0);
      this.tone(1046.5, 1046.5, 0.34, 'sine', 0.14, 0.04);
    } else {
      this.tone(440, 440, 0.14, 'triangle', 0.13);
    }
  }

  public victory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.1, 0.2, 0.32, 0.46, 0.56];
    notes.forEach((n, idx) => {
      this.tone(n, n * 1.01, idx === notes.length - 1 ? 0.55 : 0.16, 'triangle', 0.16, times[idx]);
    });
  }

  public coin(): void {
    this.tone(784, 1174, 0.11, 'sine', 0.14, 0);
    this.tone(1174, 1568, 0.16, 'triangle', 0.1, 0.06);
  }

  public boost(): void {
    this.tone(280, 920, 0.22, 'sawtooth', 0.09, 0);
    this.noiseBurst(0.16, 1400, 0.08);
  }

  public fail(): void {
    this.tone(330, 190, 0.28, 'sawtooth', 0.12, 0);
    this.tone(220, 110, 0.36, 'triangle', 0.14, 0.2);
  }

  public mirrorCrack(): void {
    this.noiseBurst(0.22, 2200, 0.12);
    this.tone(880, 260, 0.25, 'triangle', 0.11, 0);
  }

  public rescue(): void {
    this.tone(440, 660, 0.12, 'sine', 0.12, 0);
    this.tone(660, 880, 0.16, 'triangle', 0.12, 0.08);
  }

  public doubleJump(): void {
    this.tone(340, 740, 0.16, 'triangle', 0.14, 0);
    this.tone(580, 1080, 0.14, 'sine', 0.11, 0.04);
  }

  public footstep(surface: 'tile' | 'ice' | 'metal' | 'basalt'): void {
    if (this.muted) return;
    if (surface === 'ice') {
      this.noiseBurst(0.045, 2900, 0.04);
      this.tone(1100, 820, 0.04, 'sine', 0.025, 0);
    } else if (surface === 'metal') {
      this.tone(260, 180, 0.06, 'square', 0.022, 0);
      this.noiseBurst(0.05, 1600, 0.035);
    } else if (surface === 'basalt') {
      this.noiseBurst(0.06, 520, 0.045);
      this.tone(140, 88, 0.06, 'triangle', 0.03, 0);
    } else {
      this.noiseBurst(0.04, 880, 0.032);
      this.tone(185, 125, 0.045, 'triangle', 0.024, 0);
    }
  }

  public knockback(): void {
    this.tone(220, 68, 0.24, 'sawtooth', 0.16, 0);
    this.tone(640, 190, 0.16, 'sine', 0.1, 0.02);
    this.noiseBurst(0.18, 420, 0.12);
  }

  public boing(): void {
    this.tone(190, 460, 0.14, 'sine', 0.11, 0);
    this.tone(460, 290, 0.12, 'sine', 0.09, 0.08);
    this.tone(290, 520, 0.14, 'sine', 0.08, 0.15);
  }

  private musicTimer: number | null = null;
  private musicMuted = false;
  private musicDesired = false;
  private musicStep = 0;
  private currentStageTheme = 'hammers_hell';

  public setMusicMuted(muted: boolean): void {
    this.musicMuted = muted;
    if (muted) {
      this.clearMusicTimer();
    } else if (this.musicDesired) {
      this.startStageMusic(this.currentStageTheme);
    }
  }

  private clearMusicTimer(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public stopMusic(): void {
    this.musicDesired = false;
    this.clearMusicTimer();
  }

  public startStageMusic(stageId: string): void {
    this.currentStageTheme = stageId;
    this.musicDesired = true;
    this.clearMusicTimer();
    if (this.muted || this.musicMuted) return;

    const themes: Record<string, { tempo: number; notes: number[]; wave: OscillatorType }> = {
      hammers_hell: { tempo: 240, notes: [261.6, 329.6, 392.0, 523.3, 392.0, 329.6, 293.7, 349.2], wave: 'triangle' },
      falling_path: { tempo: 270, notes: [293.7, 349.2, 440.0, 523.3, 440.0, 349.2, 329.6, 261.6], wave: 'sine' },
      crazy_vortex: { tempo: 205, notes: [329.6, 392.0, 493.9, 659.3, 493.9, 392.0, 349.2, 440.0], wave: 'triangle' },
      ice_race: { tempo: 260, notes: [523.3, 659.3, 784.0, 659.3, 587.3, 440.0, 523.3, 392.0], wave: 'sine' },
      volcano_fire: { tempo: 225, notes: [196.0, 233.1, 293.7, 233.1, 207.7, 261.6, 311.1, 261.6], wave: 'sawtooth' },
      heroes_tower: { tempo: 250, notes: [261.6, 329.6, 392.0, 493.9, 523.3, 493.9, 392.0, 329.6], wave: 'triangle' },
      mirror_team: { tempo: 245, notes: [349.2, 440.0, 523.3, 659.3, 523.3, 440.0, 392.0, 329.6], wave: 'sine' },
      chain_team: { tempo: 220, notes: [220.0, 261.6, 329.6, 293.7, 220.0, 246.9, 293.7, 196.0], wave: 'triangle' },
    };
    const theme = themes[stageId] ?? themes.hammers_hell;

    this.musicTimer = window.setInterval(() => {
      if (this.muted || this.musicMuted || !this.ctx || this.ctx.state !== 'running') return;
      const n = theme.notes[this.musicStep % theme.notes.length];
      this.musicStep++;
      // Soft ambient pulse (never overwhelms gameplay SFX!)
      this.tone(n, n * 1.004, (theme.tempo / 1000) * 0.78, theme.wave, 0.022, 0);
      if (this.musicStep % 4 === 1) {
        this.tone(n * 0.5, n * 0.5, 0.22, 'sine', 0.026, 0);
      }
    }, theme.tempo);
  }
}
