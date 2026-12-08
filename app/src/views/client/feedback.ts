/**
 * Retroalimentación sensorial al guardar o agregar al carrito.
 * Sonido sintetizado con Web Audio (sin archivos ni red): "ka" mecánico de
 * caja registradora seguido de una campana aguda "ching".
 */

type AudioCtor = typeof AudioContext;
let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor: AudioCtor | undefined = window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext;
  if (!Ctor) return null;
  ctx = ctx ?? new Ctor();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function click(ac: AudioContext, at: number): void {
  const len = Math.floor(ac.sampleRate * 0.035);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const band = ac.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 3200;
  band.Q.value = 0.9;
  const gain = ac.createGain();
  gain.gain.value = 0.5;
  src.connect(band).connect(gain).connect(ac.destination);
  src.start(at);
}

function bell(ac: AudioContext, at: number, freq: number, peak: number, decay: number): void {
  const osc = ac.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, at);
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + decay);
  osc.connect(gain).connect(ac.destination);
  osc.start(at);
  osc.stop(at + decay + 0.05);
}

/** "Ka-ching" en tono alto. No hace nada si el usuario silenció la app o no hay audio. */
export function playCashRegister(muted: boolean): void {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + 0.01;
  click(ac, t);
  click(ac, t + 0.05);
  bell(ac, t + 0.09, 2637, 0.22, 0.7);
  bell(ac, t + 0.09, 3951, 0.12, 0.55);
  bell(ac, t + 0.11, 5274, 0.06, 0.4);
  bell(ac, t + 0.2, 3136, 0.1, 0.6);
}

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}
