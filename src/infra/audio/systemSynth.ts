import type { FeedbackEventType } from '../../core';

export type MotionMode = 'full' | 'soft';

export interface DeviceFeedbackPrefs {
  soundEnabled: boolean;
  motionMode: MotionMode;
}

export const DEVICE_FEEDBACK_KEY = 'statforge:v1:device:feedback';

const DEFAULT_PREFS: DeviceFeedbackPrefs = {
  soundEnabled: true,
  motionMode: 'full',
};

export function readDeviceFeedbackPrefs(): DeviceFeedbackPrefs {
  try {
    if (typeof window === 'undefined') return DEFAULT_PREFS;
    const raw = window.localStorage.getItem(DEVICE_FEEDBACK_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<DeviceFeedbackPrefs>;
    return {
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      motionMode: parsed.motionMode === 'soft' ? 'soft' : 'full',
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function writeDeviceFeedbackPrefs(prefs: DeviceFeedbackPrefs): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(DEVICE_FEEDBACK_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
}

class SystemAudioSynth {
  private ctx: AudioContext | null = null;
  private unlocked = false;

  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.ctx) return this.ctx;
    try {
      const AudioCtor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return null;
      this.ctx = new AudioCtor();
      return this.ctx;
    } catch {
      return null;
    }
  }

  unlock(): void {
    this.unlocked = true;
    const ctx = this.getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      try {
        void ctx.resume().catch(() => {
          // silently ignore headless/autoplay blocks
        });
      } catch {
        // silently ignore
      }
    }
  }

  private playTone(params: {
    ctx: AudioContext;
    freq: number;
    endFreq?: number;
    startOffset: number;
    duration: number;
    gain: number;
    type?: OscillatorType;
  }): void {
    const { ctx, freq, endFreq, startOffset, duration, gain, type = 'sine' } = params;
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(Math.min(0.22, gain), now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(env);
    env.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  play(type: FeedbackEventType, enabled: boolean): void {
    if (!enabled || !this.unlocked) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    const ctx = this.getAudioContext();
    if (!ctx || ctx.state !== 'running') return;

    try {
      switch (type) {
        case 'goal_checked':
          this.playTone({ ctx, freq: 587.33, startOffset: 0, duration: 0.09, gain: 0.12, type: 'sine' });
          this.playTone({ ctx, freq: 880, startOffset: 0.055, duration: 0.14, gain: 0.13, type: 'triangle' });
          break;
        case 'goal_unchecked':
          this.playTone({ ctx, freq: 380, endFreq: 260, startOffset: 0, duration: 0.09, gain: 0.09, type: 'sine' });
          break;
        case 'discipline_day_completed':
        case 'weekly_balance_bonus':
          this.playTone({ ctx, freq: 523.25, startOffset: 0, duration: 0.12, gain: 0.14, type: 'triangle' });
          this.playTone({ ctx, freq: 659.25, startOffset: 0.08, duration: 0.14, gain: 0.14, type: 'sine' });
          this.playTone({ ctx, freq: 1046.5, startOffset: 0.16, duration: 0.24, gain: 0.13, type: 'sine' });
          break;
        case 'attribute_level_up':
          this.playTone({ ctx, freq: 440, startOffset: 0, duration: 0.12, gain: 0.15, type: 'triangle' });
          this.playTone({ ctx, freq: 659.25, startOffset: 0.08, duration: 0.14, gain: 0.15, type: 'triangle' });
          this.playTone({ ctx, freq: 880, startOffset: 0.16, duration: 0.18, gain: 0.16, type: 'sine' });
          this.playTone({ ctx, freq: 1318.5, startOffset: 0.24, duration: 0.3, gain: 0.14, type: 'sine' });
          break;
        case 'tactical_rank_up':
          this.playTone({ ctx, freq: 392, startOffset: 0, duration: 0.14, gain: 0.15, type: 'triangle' });
          this.playTone({ ctx, freq: 587.33, startOffset: 0.09, duration: 0.16, gain: 0.15, type: 'triangle' });
          this.playTone({ ctx, freq: 783.99, startOffset: 0.18, duration: 0.2, gain: 0.16, type: 'sine' });
          this.playTone({ ctx, freq: 1174.66, startOffset: 0.28, duration: 0.36, gain: 0.15, type: 'sine' });
          break;
        case 'pr_achieved':
          this.playTone({ ctx, freq: 523.25, startOffset: 0, duration: 0.11, gain: 0.14, type: 'triangle' });
          this.playTone({ ctx, freq: 783.99, startOffset: 0.075, duration: 0.14, gain: 0.15, type: 'sine' });
          this.playTone({ ctx, freq: 1046.5, startOffset: 0.15, duration: 0.26, gain: 0.14, type: 'sine' });
          break;
        case 'discipline_shield_used':
        case 'discipline_shield_earned':
          this.playTone({ ctx, freq: 660, endFreq: 990, startOffset: 0, duration: 0.24, gain: 0.14, type: 'sine' });
          this.playTone({ ctx, freq: 1320, startOffset: 0.08, duration: 0.26, gain: 0.09, type: 'triangle' });
          break;
        case 'discipline_or_attr_penalty':
          this.playTone({ ctx, freq: 190, endFreq: 105, startOffset: 0, duration: 0.22, gain: 0.16, type: 'triangle' });
          break;
      }
    } catch {
      // never throw or log console.error
    }
  }
}

export const systemAudioSynth = new SystemAudioSynth();
