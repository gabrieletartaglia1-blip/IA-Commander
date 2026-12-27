import { useState } from 'react';

/** Quanto durano le pause dell'IA rispetto a quelle normali. */
export const AI_SPEEDS = { lenta: 2, normale: 1, veloce: 0.45, velocissima: 0.12 } as const;
export type AiSpeed = keyof typeof AI_SPEEDS;
const NAMES: Record<AiSpeed, string> = { lenta: 'Lenta', normale: 'Normale', veloce: 'Veloce', velocissima: 'Velocissima' };
const KEY = 'iac.aiSpeed';

/** La velocità dell'IA scelta dal giocatore: resta anche nelle prossime partite. */
export function useAiSpeed(): [AiSpeed, (v: AiSpeed) => void] {
  const [speed, set] = useState<AiSpeed>(() => {
    const v = localStorage.getItem(KEY);
    return v && Object.hasOwn(AI_SPEEDS, v) ? (v as AiSpeed) : 'normale';
  });
  return [speed, (v) => { localStorage.setItem(KEY, v); set(v); }];
}

export function SpeedSelect({ speed, onChange }: { speed: AiSpeed; onChange: (v: AiSpeed) => void }) {
  return (
    // Dopo la scelta il cursore lascia l'elenco, così la barra spaziatrice torna a mandare avanti la partita.
    <select className="speed" title="Velocità dell'IA" aria-label="Velocità dell'IA" value={speed} onChange={(e) => { onChange(e.target.value as AiSpeed); e.target.blur(); }}>
      {(Object.keys(AI_SPEEDS) as AiSpeed[]).map((k) => <option key={k} value={k}>IA: {NAMES[k]}</option>)}
    </select>
  );
}
