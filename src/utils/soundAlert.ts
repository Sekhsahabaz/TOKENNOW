// Web Audio API Sound Synthesizer for Clinic/Chamber Notifications
// 100% offline-ready, zero latency, customizable volume and frequencies

class SoundAlertEngine {
  private ctx: AudioContext | null = null;

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public play(track: string = 'chime', volume: number = 80): void {
    try {
      const ctx = this.getContext();
      if (!ctx) return;

      const gainFactor = Math.max(0.01, Math.min(1, volume / 100)) * 0.4;
      const now = ctx.currentTime;

      switch (track) {
        case 'bell':
          this.playClinicBell(ctx, now, gainFactor);
          break;
        case 'soft':
          this.playSoftChime(ctx, now, gainFactor);
          break;
        case 'beep':
          this.playModernBeep(ctx, now, gainFactor);
          break;
        case 'urgent':
          this.playUrgentAlert(ctx, now, gainFactor);
          break;
        case 'chime':
        default:
          this.playMelodicChime(ctx, now, gainFactor);
          break;
      }
    } catch (err) {
      console.warn('[SoundAlertEngine] Play sound error:', err);
    }
  }

  // Melodic 3-tone chime (G5 -> B5 -> D6)
  private playMelodicChime(ctx: AudioContext, start: number, gainFactor: number): void {
    const notes = [783.99, 987.77, 1174.66]; // G5, B5, D6
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start + idx * 0.12);

      gain.gain.setValueAtTime(0, start + idx * 0.12);
      gain.gain.linearRampToValueAtTime(gainFactor, start + idx * 0.12 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + idx * 0.12 + 0.45);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start + idx * 0.12);
      osc.stop(start + idx * 0.12 + 0.5);
    });
  }

  // Clinic Reception Bell
  private playClinicBell(ctx: AudioContext, start: number, gainFactor: number): void {
    const fundamental = 1200;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(fundamental, start);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(fundamental * 1.5, start);

    gain.gain.setValueAtTime(gainFactor * 1.2, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.9);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(start);
    osc2.start(start);
    osc1.stop(start + 0.95);
    osc2.stop(start + 0.95);
  }

  // Soft gentle harmonic chime
  private playSoftChime(ctx: AudioContext, start: number, gainFactor: number): void {
    const notes = [523.25, 659.25]; // C5, E5
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start + idx * 0.15);

      gain.gain.setValueAtTime(0, start + idx * 0.15);
      gain.gain.linearRampToValueAtTime(gainFactor * 0.8, start + idx * 0.15 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + idx * 0.15 + 0.6);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start + idx * 0.15);
      osc.stop(start + idx * 0.15 + 0.65);
    });
  }

  // Modern digital alert
  private playModernBeep(ctx: AudioContext, start: number, gainFactor: number): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, start); // A5
    osc.frequency.exponentialRampToValueAtTime(1760, start + 0.18); // A6

    gain.gain.setValueAtTime(gainFactor, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    osc.stop(start + 0.25);
  }

  // Urgent attention chime
  private playUrgentAlert(ctx: AudioContext, start: number, gainFactor: number): void {
    const freqs = [880, 1046.5, 880, 1046.5];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start + idx * 0.1);

      gain.gain.setValueAtTime(gainFactor, start + idx * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + idx * 0.1 + 0.09);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start + idx * 0.1);
      osc.stop(start + idx * 0.1 + 0.1);
    });
  }
}

export const soundAlert = new SoundAlertEngine();
