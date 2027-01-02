import { useEffect } from 'react';
import type { CardIndex } from '@iac/cards';
import { TOKEN_EN } from './Play.tsx';

const COLOR_IT: Record<string, string> = { W: 'bianca', U: 'blu', B: 'nera', R: 'rossa', G: 'verde' };
/** Nomi italiani che le pedine hanno in partita, per cercarle anche così. */
export const TOKEN_IT = Object.fromEntries(Object.entries(TOKEN_EN).map(([it, en]) => [en, it]));

const KEYWORD_IT: Record<string, string> = {
  flying: 'volare', reach: 'raggiungere', trample: 'travolgere', deathtouch: 'tocco letale', lifelink: 'legame vitale', vigilance: 'cautela', haste: 'rapidità',
  'first strike': 'attacco improvviso', 'double strike': 'doppio attacco', menace: 'minacciare', defender: 'difensore', indestructible: 'indistruttibile',
  hexproof: 'anti-malocchio', shroud: 'velo', shadow: 'ombra', fear: 'paura', intimidate: 'intimidire', infect: 'infettare', prowess: 'prodezza', changeling: 'cangiante', banding: 'banding',
};

/** Nome e descrizione di una pedina dalla sua chiave ("Wurm|3/3||lifelink" → Wurm, "3/3 incolore, legame vitale"). */
export function describeToken(key: string): { name: string; detail: string } {
  const [name, pt, colors, kws] = key.split('|');
  return { name, detail: [pt === '/' ? '' : pt, [...colors].map((c) => COLOR_IT[c]).join(' e ') || 'incolore'].filter(Boolean).join(' ') + (kws ? `, ${kws.split(',').map((k) => KEYWORD_IT[k] ?? k).join(', ')}` : '') };
}

/** Le pedine che un gruppo di carte può creare, ciascuna con i nomi delle carte che la creano. */
export function tokensMadeBy(names: readonly string[], index: CardIndex): { key: string; by: string[] }[] {
  const made = new Map<string, string[]>();
  for (const n of new Set(names)) {
    for (const k of index.get(n)?.tokens ?? []) made.set(k, [...(made.get(k) ?? []), n]);
  }
  return [...made].map(([key, by]) => ({ key, by })).sort((a, b) => a.key.localeCompare(b.key));
}

/** I nomi delle pedine, per i messaggi brevi: "Wurm 3/3 incolore, tocco letale; Treasure incolore". */
export const tokenNames = (keys: readonly string[]) => keys.map((k) => { const t = describeToken(k); return `${t.name} ${t.detail}`; }).join('; ');

/** Le immagini delle pedine, con nome e caratteristiche; `by` dice quali carte le creano. */
export function TokenGrid({ tokens, index }: { tokens: { key: string; by?: string[] }[]; index: CardIndex }) {
  return (
    <ul className="token-grid">
      {tokens.map(({ key, by }) => {
        const { name, detail } = describeToken(key);
        const image = index.tokenArt(key);
        return (
          <li key={key} className="art-label">
            {image ? <img src={image} alt={`${name} ${detail}`} loading="lazy" /> : <div className="art-missing">{name}</div>}
            <strong title={name}>{name}{TOKEN_IT[name] && ` (${TOKEN_IT[name]})`}</strong>
            <span className="muted">{detail}</span>
            {by && <span className="small">Da: {by.join(', ')}</span>}
          </li>
        );
      })}
    </ul>
  );
}

/** Finestra con le pedine create da una carta. */
export function TokenDialog({ card, tokens, index, onClose }: { card: string; tokens: string[]; index: CardIndex; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal token-dialog" role="dialog" aria-label={`Pedine create da ${card}`} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{card}</h3>
          <span className="muted">{tokens.length === 1 ? 'crea questa pedina' : `crea ${tokens.length} pedine`}</span>
          <button className="link" title="Chiudi" onClick={onClose}>✕</button>
        </div>
        <TokenGrid tokens={tokens.map((key) => ({ key }))} index={index} />
      </div>
    </div>
  );
}
