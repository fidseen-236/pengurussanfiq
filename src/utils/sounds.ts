// Lightweight UI sound effects using Web Audio API
const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
let ctx: AudioContext | null = null;

const getCtx = () => {
  if (!ctx) ctx = new AudioCtx();
  return ctx;
};

const playTone = (freq: number, duration: number, type: OscillatorType = 'sine', vol = 0.08) => {
  try {
    const c = getCtx();
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime);
    gain.gain.setValueAtTime(vol, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + duration);
  } catch {}
};

export const sounds = {
  tap: () => playTone(800, 0.08, 'sine', 0.05),
  success: () => {
    playTone(523, 0.12, 'sine', 0.06);
    setTimeout(() => playTone(659, 0.12, 'sine', 0.06), 100);
    setTimeout(() => playTone(784, 0.15, 'sine', 0.06), 200);
  },
  error: () => {
    playTone(300, 0.15, 'square', 0.04);
    setTimeout(() => playTone(250, 0.2, 'square', 0.04), 120);
  },
  pop: () => playTone(1200, 0.06, 'sine', 0.04),
  slide: () => playTone(600, 0.1, 'triangle', 0.03),
  notification: () => {
    playTone(880, 0.1, 'sine', 0.05);
    setTimeout(() => playTone(1100, 0.15, 'sine', 0.05), 120);
  },
  toggle: () => playTone(1000, 0.05, 'sine', 0.04),
};
