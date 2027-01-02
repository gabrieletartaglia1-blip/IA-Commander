import { useMemo, useState } from 'react';
import type { ArtChoices, Card, CardIndex } from '@iac/cards';
import { normalizeName, tokenImageUrl } from '@iac/cards';
import { ArtOptions, ArtPicker } from './ArtPicker.tsx';
import { TOKEN_EN } from './Play.tsx';

interface Props {
  index: CardIndex;
  art: ArtChoices;
  onChoose: (kind: keyof ArtChoices, key: string, value: string | undefined) => void;
  onBack: () => void;
}

const LIMIT = 120;
const COLOR_IT: Record<string, string> = { W: 'bianca', U: 'blu', B: 'nera', R: 'rossa', G: 'verde' };
/** Nomi italiani che le pedine hanno in partita, per cercarle anche così. */
const TOKEN_IT = Object.fromEntries(Object.entries(TOKEN_EN).map(([it, en]) => [en, it]));

const KEYWORD_IT: Record<string, string> = {
  flying: 'volare', reach: 'raggiungere', trample: 'travolgere', deathtouch: 'tocco letale', lifelink: 'legame vitale', vigilance: 'cautela', haste: 'rapidità',
  'first strike': 'attacco improvviso', 'double strike': 'doppio attacco', menace: 'minacciare', defender: 'difensore', indestructible: 'indistruttibile',
  hexproof: 'anti-malocchio', shroud: 'velo', shadow: 'ombra', fear: 'paura', intimidate: 'intimidire', infect: 'infettare', prowess: 'prodezza', changeling: 'cangiante', banding: 'banding',
};

/** Nome e descrizione di una pedina dalla sua chiave ("Wurm|3/3||lifelink" → Wurm, "3/3 incolore, legame vitale"). */
function describeToken(key: string): { name: string; detail: string } {
  const [name, pt, colors, kws] = key.split('|');
  return { name, detail: [pt === '/' ? '' : pt, [...colors].map((c) => COLOR_IT[c]).join(' e ') || 'incolore'].filter(Boolean).join(' ') + (kws ? `, ${kws.split(',').map((k) => KEYWORD_IT[k] ?? k).join(', ')}` : '') };
}

/** Menù per cambiare l'immagine delle carte e delle pedine in tutte le partite. */
export function Images({ index, art, onChoose, onBack }: Props) {
  const [tab, setTab] = useState<keyof ArtChoices>('cards');
  const [query, setQuery] = useState('');
  const [onlyChanged, setOnlyChanged] = useState(false);
  const [card, setCard] = useState<Card>();
  const [token, setToken] = useState<string>();

  const cards = useMemo(() => {
    if (onlyChanged) {
      const q = normalizeName(query);
      return Object.keys(art.cards).map((n) => index.get(n)).filter((c): c is Card => !!c && normalizeName(c.name).includes(q)).sort((a, b) => a.name.localeCompare(b.name));
    }
    // Solo per nome: qui si cerca una carta precisa, non un testo.
    const words = normalizeName(query).split(' ').filter(Boolean);
    return index.search({ text: query, limit: LIMIT }, (c) => words.every((w) => normalizeName(c.name).includes(w)));
  }, [index, query, onlyChanged, art.cards]);

  const tokens = useMemo(() => {
    const words = normalizeName(query).split(' ').filter(Boolean);
    return Object.keys(index.db.tokens ?? {}).filter((k) => {
      if (onlyChanged && !index.chosenToken(k)) return false;
      const { name, detail } = describeToken(k);
      const text = `${normalizeName(name)} ${normalizeName(TOKEN_IT[name] ?? '')} ${detail}`;
      return words.every((w) => text.includes(w));
    });
  }, [index, query, onlyChanged, art.tokens]);

  const choose = (kind: keyof ArtChoices, key: string, value: string | undefined) => {
    onChoose(kind, key, value);
    // Toglie anche la scelta salvata quando la chiave della pedina non aveva le parole chiave.
    const base = key.split('|').slice(0, 3).join('|');
    if (kind === 'tokens' && !value && base !== key && !art.tokens[key] && index.chosenToken(key)) onChoose(kind, base, undefined);
  };
  const changed = Object.keys(art[tab]).length;
  const tile = (key: string, name: string, detail: string, image: string | undefined, chosen: boolean, onOpen: () => void) => (
    <li key={key} className="art-tile" title={`Cambia l'immagine di ${name}`} onClick={onOpen}>
      {image ? <img src={image} alt={name} loading="lazy" /> : <div className="art-missing">{name}</div>}
      <div className="art-label">
        <strong>{name}</strong>
        <span className="muted">{detail}</span>
        {chosen && (
          <button
            className="link art-reset"
            title="Torna all'immagine predefinita"
            onClick={(e) => {
              e.stopPropagation();
              choose(tab, key, undefined);
            }}
          >
            ↺ Predefinita
          </button>
        )}
      </div>
    </li>
  );

  const shown = tab === 'cards' ? cards.length : tokens.length;
  return (
    <section className="images">
      <div className="toolbar">
        <button onClick={onBack}>← Mazzi</button>
        <h2>Immagini</h2>
        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={tab === 'cards'} className={tab === 'cards' ? 'primary' : ''} onClick={() => setTab('cards')}>Carte</button>
          <button role="tab" aria-selected={tab === 'tokens'} className={tab === 'tokens' ? 'primary' : ''} onClick={() => setTab('tokens')}>Pedine</button>
        </div>
        <input className="deck-search" type="search" placeholder={tab === 'cards' ? '🔍 Cerca una carta' : '🔍 Cerca una pedina'} value={query} onChange={(e) => setQuery(e.target.value)} />
        <label className="images-changed">
          <input type="checkbox" checked={onlyChanged} onChange={(e) => setOnlyChanged(e.target.checked)} /> Solo cambiate ({changed})
        </label>
      </div>
      <p className="muted">Clicca un'immagine per sceglierne un'altra. Vale in tutti i mazzi e in tutte le partite, anche per gli avversari.</p>
      {tab === 'tokens' && !index.hasTokenPrints && (
        <p className="notice">Le carte salvate non hanno ancora tutte le immagini delle pedine: premi "Aggiorna carte" per poterle scegliere.</p>
      )}
      {shown === 0 && <p className="muted">{onlyChanged && !changed ? 'Non hai ancora cambiato nessuna immagine.' : 'Nessun risultato.'}</p>}
      <ul className="art-grid">
        {tab === 'cards'
          ? cards.map((c) => tile(c.name, c.name, c.typeLine, index.image(c), !!art.cards[c.name], () => setCard(c)))
          : tokens.slice(0, LIMIT).map((k) => {
              const { name, detail } = describeToken(k);
              return tile(k, name, detail, index.tokenArt(k), !!index.chosenToken(k), () => setToken(k));
            })}
      </ul>
      {shown >= LIMIT && <p className="muted">Mostro le prime {LIMIT}: scrivi il nome per trovare le altre.</p>}
      {card && <ArtPicker card={card} index={index} current={art.cards[card.name]} onPick={(id) => onChoose('cards', card.name, id)} onClose={() => setCard(undefined)} />}
      {token && (
        <ArtOptions
          title={`${describeToken(token).name} ${describeToken(token).detail}`}
          options={(index.db.tokenPrints?.[token] ?? []).map((p) => ({ value: p.img, image: tokenImageUrl(p.img), label: index.setName(p.set), detail: `${p.set.toUpperCase()}${p.num && ` #${p.num}`}` }))}
          defaultImage={index.db.tokens?.[token] && tokenImageUrl(index.db.tokens[token])}
          current={index.chosenToken(token)}
          onPick={(v) => choose('tokens', token, v)}
          onClose={() => setToken(undefined)}
        />
      )}
    </section>
  );
}
