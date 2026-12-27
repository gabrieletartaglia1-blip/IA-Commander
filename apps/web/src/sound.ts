import { useEffect, useState } from 'react';

/** Suoni brevi generati al volo (nessun file audio): un accordo per le magie, un "blip" per le abilità. */
let ctx: AudioContext | undefined;

export function audio(): AudioContext | undefined {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return undefined;
  }
}

/** Tutti i suoni passano da qui: il volume scelto e un compressore che evita picchi quando se ne sommano diversi. */
let master: GainNode | undefined;
let volume = readVolume();

function output(a: AudioContext): AudioNode {
  if (!master || master.context !== a) {
    master = a.createGain();
    master.gain.value = volume;
    master.connect(a.createDynamicsCompressor()).connect(a.destination);
  }
  return master;
}

export function tone(a: AudioContext, freq: number, start: number, dur: number, gain: number, type: OscillatorType, to?: number) {
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, start);
  if (to) o.frequency.exponentialRampToValueAtTime(to, start + dur);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(gain, start + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g).connect(output(a));
  o.start(start);
  o.stop(start + dur + 0.02);
}

let hiss: AudioBuffer | undefined;
/** Un soffio (rumore filtrato) che va dalla frequenza `from` a `to`. */
export function noise(a: AudioContext, start: number, dur: number, gain: number, from: number, to: number) {
  if (!hiss || hiss.sampleRate !== a.sampleRate) {
    hiss = a.createBuffer(1, a.sampleRate, a.sampleRate);
    const d = hiss.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const n = a.createBufferSource();
  n.buffer = hiss;
  const f = a.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 0.9;
  f.frequency.setValueAtTime(from, start);
  f.frequency.exponentialRampToValueAtTime(to, start + dur);
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(gain, start + dur * 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  n.connect(f).connect(g).connect(output(a));
  n.start(start);
  n.stop(start + dur + 0.02);
}

export function playSound(kind: 'cast' | 'trigger' | 'click' | 'tick') {
  const a = audio();
  if (!a) return;
  const t = a.currentTime;
  if (kind === 'click') {
    // Click breve e morbido per i bottoni dei menu.
    tone(a, 1200, t, 0.05, 0.05, 'triangle');
    tone(a, 700, t + 0.012, 0.06, 0.03, 'sine');
    return;
  }
  if (kind === 'tick') {
    tone(a, 620, t, 0.05, 0.06, 'triangle');
    return;
  }
  if (kind === 'cast') {
    // Arpeggio ascendente, leggero.
    [523.25, 659.25, 783.99].forEach((f, i) => tone(a, f, t + i * 0.06, 0.35, 0.12, 'triangle'));
  } else {
    tone(a, 880, t, 0.12, 0.08, 'sine');
    tone(a, 1318.5, t + 0.07, 0.16, 0.06, 'sine');
  }
}

const KEY = 'iac.muted';
export function useMuted(): [boolean, (v: boolean) => void] {
  const [muted, setMuted] = useState(() => localStorage.getItem(KEY) === '1');
  useEffect(() => localStorage.setItem(KEY, muted ? '1' : '0'), [muted]);
  return [muted, setMuted];
}

const VOLUME_KEY = 'iac.volume';
function readVolume(): number {
  const v = Number(localStorage.getItem(VOLUME_KEY) ?? 1);
  return v >= 0 && v <= 1 ? v : 1;
}

/** Il volume dei suoni, da 0 a 1. Vale per tutta l'app e resta salvato. */
export function useVolume(): [number, (v: number) => void] {
  const [v, set] = useState(volume);
  return [v, (x) => {
    volume = x;
    if (master) master.gain.value = x;
    localStorage.setItem(VOLUME_KEY, String(x));
    set(x);
  }];
}
