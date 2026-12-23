import { useEffect, useState } from 'react';

/** Suoni brevi generati al volo (nessun file audio): un accordo per le magie, un "blip" per le abilità. */
let ctx: AudioContext | undefined;

function audio(): AudioContext | undefined {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return undefined;
  }
}

function tone(a: AudioContext, freq: number, start: number, dur: number, gain: number, type: OscillatorType) {
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, start);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(gain, start + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g).connect(a.destination);
  o.start(start);
  o.stop(start + dur + 0.02);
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
