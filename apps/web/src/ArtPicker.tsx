import { useEffect } from 'react';
import type { Card, CardIndex } from '@iac/cards';
import { printingImage } from '@iac/cards';

interface Props {
  card: Card;
  index: CardIndex;
  /** Stampa scelta ora, se c'è. */
  current?: string;
  onPick: (printingId: string | undefined) => void;
  onClose: () => void;
}

const LANG_IT: Record<string, string> = {
  it: 'italiano', ja: 'giapponese', de: 'tedesco', fr: 'francese', es: 'spagnolo', pt: 'portoghese', ru: 'russo', ko: 'coreano', zhs: 'cinese', zht: 'cinese trad.', ph: 'phyrexiano',
};

/** Finestra per scegliere con quale illustrazione (stampa) giocare una carta. */
export function ArtPicker({ card, index, current, onPick, onClose }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const printings = card.printings ?? [];
  const pick = (id: string | undefined) => {
    onPick(id);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal art-picker" role="dialog" aria-label={`Illustrazioni di ${card.name}`} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{card.name}</h3>
          <span className="muted">
            {printings.length === 1 ? '1 illustrazione' : `${printings.length} illustrazioni`}
          </span>
          <button className="link" title="Chiudi" onClick={onClose}>✕</button>
        </div>
        {!index.hasPrintings && (
          <p className="notice">Le carte salvate non hanno ancora l'elenco delle stampe: premi "Aggiorna carte" per poter scegliere l'illustrazione.</p>
        )}
        <ul className="art-grid">
          <li className={`art-tile ${current ? '' : 'selected'}`} onClick={() => pick(undefined)}>
            {card.image ? <img src={card.image} alt="" loading="lazy" /> : <div className="art-missing">{card.name}</div>}
            <div className="art-label">
              <strong>Predefinita</strong>
              <span className="muted">scelta automatica</span>
            </div>
          </li>
          {printings.map((p) => {
            const img = printingImage(p);
            return (
              <li key={p.id} className={`art-tile ${current === p.id ? 'selected' : ''}`} onClick={() => pick(p.id)} title={`${index.setName(p.set)} #${p.num}`}>
                {img ? <img src={img} alt="" loading="lazy" /> : <div className="art-missing">Immagine non disponibile</div>}
                <div className="art-label">
                  <strong>{index.setName(p.set)}</strong>
                  <span className="muted">
                    {p.set.toUpperCase()}{p.num && ` #${p.num}`}
                    {p.lang && ` · ${LANG_IT[p.lang] ?? p.lang}`}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
