import { useEffect, useRef } from 'react';
import type { GameState, PlayerId } from '@iac/engine';
import { soundsBetween, soundSnapshot, type GameSound, type SoundSnapshot } from './game-sounds.ts';
import { audio, noise, tone } from './sound.ts';

/** Ogni suono è una piccola ricetta: note (oscillatori) e soffi (rumore filtrato). */
const RECIPES: Record<GameSound, (a: AudioContext, t: number) => void> = {
  land: (a, t) => { tone(a, 130, t, 0.22, 0.16, 'sine', 85); noise(a, t, 0.18, 0.06, 500, 180); },
  castCreature: (a, t) => { tone(a, 196, t, 0.2, 0.12, 'triangle', 247); tone(a, 294, t + 0.09, 0.3, 0.12, 'triangle', 330); },
  castArtifact: (a, t) => { tone(a, 1245, t, 0.28, 0.06, 'square', 1180); tone(a, 1865, t + 0.03, 0.4, 0.05, 'sine'); },
  castEnchantment: (a, t) => { [440, 554.4, 659.3, 880].forEach((f, i) => tone(a, f, t + i * 0.07, 0.5, 0.055, 'sine')); },
  castSpell: (a, t) => { noise(a, t, 0.28, 0.12, 700, 4200); tone(a, 587, t + 0.05, 0.25, 0.08, 'triangle', 1175); },
  castWalker: (a, t) => { [261.6, 392, 523.3, 784].forEach((f, i) => tone(a, f, t + i * 0.09, 0.6, 0.09, 'triangle')); },
  trigger: (a, t) => { tone(a, 880, t, 0.12, 0.05, 'sine'); tone(a, 1318.5, t + 0.07, 0.16, 0.04, 'sine'); },
  token: (a, t) => { tone(a, 740, t, 0.08, 0.07, 'triangle'); tone(a, 988, t + 0.06, 0.12, 0.07, 'triangle'); },
  attack: (a, t) => { noise(a, t, 0.32, 0.2, 350, 2600); tone(a, 165, t, 0.3, 0.09, 'sawtooth', 220); },
  block: (a, t) => { tone(a, 330, t, 0.12, 0.09, 'square', 210); tone(a, 1480, t, 0.18, 0.05, 'triangle', 1320); },
  hitSmall: (a, t) => { tone(a, 180, t, 0.13, 0.16, 'sine', 95); },
  hitMid: (a, t) => { tone(a, 150, t, 0.22, 0.22, 'sine', 62); noise(a, t, 0.14, 0.1, 900, 220); },
  hitBig: (a, t) => { tone(a, 120, t, 0.5, 0.3, 'sine', 38); noise(a, t, 0.4, 0.2, 1400, 110); },
  gain: (a, t) => { tone(a, 659.3, t, 0.2, 0.07, 'sine'); tone(a, 830.6, t + 0.08, 0.28, 0.07, 'sine'); },
  death: (a, t) => { tone(a, 311, t, 0.4, 0.08, 'sawtooth', 98); noise(a, t + 0.05, 0.3, 0.06, 1200, 200); },
  draw: (a, t) => { noise(a, t, 0.1, 0.1, 2400, 5200); },
  turn: (a, t) => { tone(a, 523.3, t, 0.5, 0.1, 'sine'); tone(a, 784, t + 0.14, 0.7, 0.1, 'sine'); },
  victory: (a, t) => { [523.3, 659.3, 784, 1046.5].forEach((f, i) => tone(a, f, t + i * 0.14, i === 3 ? 1.1 : 0.32, 0.13, 'triangle')); tone(a, 261.6, t + 0.42, 1.2, 0.09, 'sine'); },
  defeat: (a, t) => { [392, 349.2, 311.1, 233.1].forEach((f, i) => tone(a, f, t + i * 0.22, i === 3 ? 1.2 : 0.4, 0.11, 'triangle')); },
};

/** Fra l'inizio di un suono e il successivo, e quanti possono essere in attesa: così non diventa rumore. */
const GAP = 0.09;
const MAX_WAIT = 0.35;
let nextAt = 0;

export function playGameSounds(list: GameSound[]) {
  if (!list.length) return;
  const a = audio();
  if (!a) return;
  for (const k of list) {
    const t = Math.max(a.currentTime, nextAt);
    if (t - a.currentTime > MAX_WAIT) return;
    RECIPES[k](a, t);
    nextAt = t + GAP;
  }
}

/** I suoni della partita. Con "Avanti veloce" si sente solo com'è finita. */
export function useGameSounds(s: GameState, me: PlayerId, quiet: boolean, fast: boolean) {
  const was = useRef<{ game: GameState; snap: SoundSnapshot } | undefined>(undefined);
  useEffect(() => {
    const before = was.current?.game === s ? was.current.snap : undefined;
    was.current = { game: s, snap: soundSnapshot(s, me) };
    if (quiet || !before) return;
    const list = soundsBetween(before, s, me);
    playGameSounds(fast ? list.filter((x) => x === 'victory' || x === 'defeat') : list);
  });
}
