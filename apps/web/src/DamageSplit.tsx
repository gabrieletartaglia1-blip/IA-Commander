import { useState } from 'react';
import { createPortal } from 'react-dom';
import { next, SpaceHint } from './space.tsx';

export interface DamageTarget {
  key: number;
  name: string;
  image?: string;
  /** Sotto il nome: forza e costituzione, danno già preso, punti vita. */
  info: string;
  /** Una creatura indistruttibile non muore di danno, ma il danno letale conta lo stesso per travolgere. */
  safe?: boolean;
}

interface Props {
  text: string;
  source: { name: string; image?: string };
  targets: DamageTarget[];
  /** Danno da assegnare in tutto, danno letale per ciascuno, chi prende solo l'eccesso (travolgere). */
  div: { tot: number; need: number[]; over?: number };
  start: number[];
  onDone: (n: number[]) => void;
}

/** La finestra in cui si divide il danno da combattimento: quanto a ciascuna creatura, scritto o con i tasti. */
export function DamageSplit({ text, source, targets, div, start, onDone }: Props) {
  const [n, setN] = useState(start);
  const [hidden, setHidden] = useState(false);
  const { tot, need, over } = div;
  const sum = n.reduce((a, k) => a + k, 0);
  const set = (i: number, v: number) => setN(n.map((k, j) => (j === i ? Math.max(0, Math.min(tot, Math.floor(v) || 0)) : k)));
  const early = over !== undefined && n[over] > 0 && n.some((k, i) => i !== over && k < need[i]);
  const problem = sum < tot ? `Ne restano ${tot - sum} da assegnare.` : sum > tot ? `Ne hai assegnati ${sum - tot} di troppo.` : early ? 'Con travolgere, prima ogni bloccante deve ricevere danno letale.' : '';
  if (hidden) {
    return (
      <>
        <span><b>{text}</b></span>
        <button className="primary" onClick={() => setHidden(false)}>Dividi il danno</button>
      </>
    );
  }
  return (
    <>
      <span><b>{text}</b></span>
      {createPortal(
        <div className="modal-backdrop split-backdrop">
          <div className="reveal-box split-box" role="dialog" aria-modal="true" aria-label="Dividi il danno">
            <div className="split-head">
              {source.image && <img src={source.image} alt="" draggable={false} />}
              <div>
                <h3>{text}</h3>
                <p className="muted">Scegli quanto danno riceve ognuno.{over !== undefined && ' Ha travolgere: quello che avanza dopo il danno letale può passare oltre.'}</p>
              </div>
            </div>
            <div className="split-list">
              {targets.map((t, i) => {
                const dies = i !== over && need[i] > 0 && n[i] >= need[i];
                return (
                  <div key={t.key} className={`split-card ${dies ? 'dies' : ''}`}>
                    <div className="reveal-card">{t.image ? <img src={t.image} alt="" draggable={false} /> : <span>{t.name}</span>}</div>
                    <b>{t.name}</b>
                    <span className="muted small">{t.info}</span>
                    <div className="split-count">
                      <button aria-label={`Un danno in meno a ${t.name}`} disabled={n[i] <= 0} onClick={() => set(i, n[i] - 1)}>−</button>
                      <input type="number" aria-label={`Danni a ${t.name}`} min={0} max={tot} value={n[i]} onChange={(e) => set(i, Number(e.target.value))} />
                      <button aria-label={`Un danno in più a ${t.name}`} disabled={n[i] >= tot} onClick={() => set(i, n[i] + 1)}>+</button>
                    </div>
                    <div className="split-quick">
                      {i !== over && <button className="link" disabled={need[i] > tot} onClick={() => set(i, need[i])}>Letale ({need[i]})</button>}
                      <button className="link" disabled={sum >= tot} onClick={() => set(i, n[i] + tot - sum)}>+ il resto</button>
                    </div>
                    <span className="small split-end">{dies ? (t.safe ? 'Letale, ma è indistruttibile' : '💀 Danno letale') : ' '}</span>
                  </div>
                );
              })}
            </div>
            <div className="split-foot">
              <span className={problem ? 'warn' : 'ok'} role="status">{sum}/{tot} danni assegnati. {problem}</span>
              <button onClick={() => setHidden(true)}>Guarda il tavolo</button>
              <button className="primary" disabled={!!problem} {...next(`danni:${text}`, 600)} onClick={() => onDone(n)}>Conferma <SpaceHint /></button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
