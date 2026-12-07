import type { ReminderSound } from '../types/daymate';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function playReminderTone(sound: ReminderSound) {
  if (sound === 'none') return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const playNote = (freq: number, startOffset: number, duration: number, type: OscillatorType, peakGain = 0.14) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now + startOffset);
    gain.gain.setValueAtTime(0.001, now + startOffset);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + startOffset + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + startOffset);
    osc.stop(now + startOffset + duration + 0.02);
  };

  if (sound === 'chime') {
    playNote(523.25, 0, 0.45, 'sine', 0.14);
    playNote(659.25, 0.14, 0.5, 'sine', 0.14);
    playNote(783.99, 0.28, 0.7, 'sine', 0.12);
  } else if (sound === 'bell') {
    playNote(880, 0, 0.8, 'triangle', 0.16);
    playNote(1318.5, 0.02, 0.6, 'sine', 0.08);
  } else if (sound === 'soft') {
    playNote(392.0, 0, 0.55, 'sine', 0.1);
    playNote(493.88, 0.22, 0.65, 'sine', 0.1);
  }
}
