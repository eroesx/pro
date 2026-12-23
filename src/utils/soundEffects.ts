import type { NotificationMode } from '../types';

function playTone(
  frequency: number,
  durationMs: number,
  type: OscillatorType = 'sine',
  delayMs = 0,
  volume = 0.08
) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = frequency;

    const startTime = ctx.currentTime + delayMs / 1000;
    const endTime = startTime + durationMs / 1000;

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, endTime);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(endTime + 0.02);
  } catch {
    // Audio playback may be blocked prior to user gesture
  }
}

export function shouldPlayAudio(mode: NotificationMode): boolean {
  return mode === 'sound_and_visual' || mode === 'browser_push';
}

export function playCorrectSound(mode: NotificationMode) {
  if (!shouldPlayAudio(mode)) return;
  playTone(523.25, 110, 'triangle', 0, 0.07);
  playTone(659.25, 150, 'triangle', 85, 0.08);
}

export function playWrongSound(mode: NotificationMode) {
  if (!shouldPlayAudio(mode)) return;
  playTone(260, 140, 'sine', 0, 0.06);
  playTone(215, 190, 'sine', 110, 0.06);
}

export function playSuccessFanfare(mode: NotificationMode) {
  if (!shouldPlayAudio(mode)) return;
  playTone(523.25, 120, 'triangle', 0, 0.07);
  playTone(659.25, 120, 'triangle', 100, 0.07);
  playTone(783.99, 140, 'triangle', 200, 0.08);
  playTone(1046.5, 240, 'triangle', 310, 0.09);
}

export function playBreakBell(mode: NotificationMode) {
  if (!shouldPlayAudio(mode)) return;
  playTone(587.33, 240, 'sine', 0, 0.07);
  playTone(880, 320, 'sine', 180, 0.07);
}
