import { useSyncExternalStore } from 'react';

const SOUND_KEY = 'jiocontrol_sound_enabled';
const HAPTICS_KEY = 'jiocontrol_haptics_enabled';

class FeedbackManager {
  private audioCtx: AudioContext | null = null;
  private soundEnabled: boolean;
  private hapticsEnabled: boolean;
  private listeners = new Set<() => void>();
  private snapshot: { soundEnabled: boolean; hapticsEnabled: boolean };

  constructor() {
    this.soundEnabled = this.readBool(SOUND_KEY, true);
    this.hapticsEnabled = this.readBool(HAPTICS_KEY, true);
    this.snapshot = {
      soundEnabled: this.soundEnabled,
      hapticsEnabled: this.hapticsEnabled,
    };
  }

  private readBool(key: string, fallback: boolean): boolean {
    try {
      const val = localStorage.getItem(key);
      if (val === null) return fallback;
      return val === 'true';
    } catch {
      return fallback;
    }
  }

  private emit() {
    this.snapshot = {
      soundEnabled: this.soundEnabled,
      hapticsEnabled: this.hapticsEnabled,
    };
    this.listeners.forEach((l) => l());
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = () => this.snapshot;

  setSoundEnabled(enabled: boolean) {
    this.soundEnabled = enabled;
    try {
      localStorage.setItem(SOUND_KEY, String(enabled));
    } catch {
      // ignore
    }
    this.emit();
  }

  setHapticsEnabled(enabled: boolean) {
    this.hapticsEnabled = enabled;
    try {
      localStorage.setItem(HAPTICS_KEY, String(enabled));
    } catch {
      // ignore
    }
    this.emit();
  }

  private playClickSound() {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!this.audioCtx) {
        this.audioCtx = new AudioCtx();
      }
      if (this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume();
      }
      const now = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.018);

      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.018);

      osc.connect(gain);
      gain.connect(this.audioCtx.destination);

      osc.start(now);
      osc.stop(now + 0.02);
    } catch {
      // Ignore Web Audio errors
    }
  }

  trigger() {
    if (this.soundEnabled) {
      this.playClickSound();
    }
    if (this.hapticsEnabled && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(25);
      } catch {
        // Ignore vibrate errors
      }
    }
  }
}

export const feedback = new FeedbackManager();

export function useFeedbackSettings() {
  const snap = useSyncExternalStore(feedback.subscribe, feedback.getSnapshot);
  return {
    soundEnabled: snap.soundEnabled,
    hapticsEnabled: snap.hapticsEnabled,
    setSoundEnabled: (v: boolean) => feedback.setSoundEnabled(v),
    setHapticsEnabled: (v: boolean) => feedback.setHapticsEnabled(v),
    trigger: () => feedback.trigger(),
  };
}
