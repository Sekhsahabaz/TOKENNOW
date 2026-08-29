/**
 * Sound Effects Engine for TokenNow
 * Real Web Audio API synthesizer for realistic OPD clinic chimes
 * and Text-to-Speech token announcements.
 */

class SoundEngine {
  private audioCtx: AudioContext | null = null;
  private soundEnabled: boolean = true;
  private speechEnabled: boolean = true;

  constructor() {
    // AudioContext will be initialized on first user interaction
  }

  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioCtx) {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioContextClass) {
        this.audioCtx = new AudioContextClass();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
    return this.audioCtx;
  }

  public setSoundEnabled(enabled: boolean) {
    this.soundEnabled = enabled;
  }

  public isSoundEnabled(): boolean {
    return this.soundEnabled;
  }

  public setSpeechEnabled(enabled: boolean) {
    this.speechEnabled = enabled;
  }

  public isSpeechEnabled(): boolean {
    return this.speechEnabled;
  }

  /**
   * Plays a crisp, authentic dual-tone hospital chime (C5 -> E5 -> G5 chime)
   */
  public playHospitalChime(): void {
    if (!this.soundEnabled) return;
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const notes = [
        { freq: 523.25, time: 0, duration: 0.8 },      // C5
        { freq: 659.25, time: 0.18, duration: 0.9 },   // E5
        { freq: 783.99, time: 0.36, duration: 1.2 },   // G5
        { freq: 1046.5, time: 0.54, duration: 1.5 },   // C6
      ];

      notes.forEach((note) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(note.freq, now + note.time);

        // Soft bell envelope with realistic decay
        gain.gain.setValueAtTime(0, now + note.time);
        gain.gain.linearRampToValueAtTime(0.22, now + note.time + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + note.time + note.duration);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + note.time);
        osc.stop(now + note.time + note.duration);
      });
    } catch {
      // Audio context might be restricted before user gesture
    }
  }

  /**
   * Plays an urgent double-beep alert for emergency bump or critical status
   */
  public playEmergencyAlert(): void {
    if (!this.soundEnabled) return;
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const beeps = [0, 0.2, 0.4];

      beeps.forEach((startTime) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(880, now + startTime); // A5

        gain.gain.setValueAtTime(0, now + startTime);
        gain.gain.linearRampToValueAtTime(0.25, now + startTime + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + startTime + 0.15);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + startTime);
        osc.stop(now + startTime + 0.15);
      });
    } catch {
      // Ignore
    }
  }

  /**
   * Speaks the token announcement using the Web Speech API
   * e.g. "Token A-027, please proceed to Dr. Ahmed's consultation room."
   */
  public speakTokenAnnouncement(tokenNumber: string, doctorName?: string, isEmergency?: boolean): void {
    if (!this.speechEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }

    try {
      window.speechSynthesis.cancel(); // Cancel any ongoing speech

      let text = `Token ${tokenNumber.split('').join(' ')}, please proceed to the consultation room.`;
      if (doctorName) {
        text = `Attention please. Token ${tokenNumber.split('').join(' ')}, Dr. ${doctorName.replace(/^Dr\.?\s*/i, '')} is ready to see you.`;
      }
      if (isEmergency) {
        text = `Emergency token alert. Token ${tokenNumber.split('').join(' ')}, please proceed immediately.`;
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.92;
      utterance.pitch = 1.05;
      utterance.volume = 1;

      // Select an English voice if available
      const voices = window.speechSynthesis.getVoices();
      const preferredVoice = voices.find(v => (v.lang.includes('en-IN') || v.lang.includes('en-GB') || v.lang.includes('en-US')) && !v.name.includes('Bad'));
      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }

      // Small delay after the chime so speech sounds natural
      setTimeout(() => {
        window.speechSynthesis.speak(utterance);
      }, 700);
    } catch {
      // Speech synthesis might be unavailable in some browser modes
    }
  }

  /**
   * Combined chime + speech announcement
   */
  public announceToken(tokenNumber: string, doctorName?: string, isEmergency?: boolean): void {
    if (isEmergency) {
      this.playEmergencyAlert();
    } else {
      this.playHospitalChime();
    }
    this.speakTokenAnnouncement(tokenNumber, doctorName, isEmergency);
  }
}

export const soundEffects = new SoundEngine();
