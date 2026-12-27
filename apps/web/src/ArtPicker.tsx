import { useEffect } from 'react';
import type { Card, CardIndex } from '@iac/cards';
import { printingImage } from '@iac/cards';

const LANG_IT: Record<string, string> = {
  it: 'italiano', ja: 'giapponese', de: 'tedesco', fr: 'francese', es: 'spagnolo', pt: 'portoghese', ru: 'russo', ko: 'coreano', zhs: 'cinese', zht: 'cinese trad.', ph: 'phyrexiano',
};

/** Un'illustrazione tra cui scegliere. */
export interface ArtOption {
  value: string;
  image?: string;
  label: string;
  detail: string;
}

interface PickerProps {
  title: string;
  options: ArtOption[];
  /** Immagine usata senza una scelta. */
  defaultImage?: string;
  /** Scelta attuale, se c'è. */
  current?: string;
  /** Avviso sopra le illustrazioni. */
  notice?: string;
  onPick: (value: string | undefined) => void;
  onClose: () => void;
}

/** Finestra per scegliere un'illustrazione tra più stampe. */
export function ArtOptions({ title, options, defaultImage, current, notice, onPick, onClose }: PickerProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const pick = (value: string | undefined) => {
    onPick(value);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal art-picker" role="dialog" aria-label={`Illustrazioni di ${title}`} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{title}</h3>
          <span className="muted">{options.length === 1 ? '1 illustrazione' : `${options.length} illustrazioni`}</span>
          <button className="link" title="Chiudi" onClick={onClose}>✕</button>
        </div>
        {notice && <p className="notice">{notice}</p>}
        <ul className="art-grid">
          <li className={`art-tile ${current ? '' : 'selected'}`} onClick={() => pick(undefined)}>
            {defaultImage ? <img src={defaultImage} alt="" loading="lazy" /> : <div className="art-missing">{title}</div>}
            <div className="art-label">
              <strong>Predefinita</strong>
              <span className="muted">scelta automatica</span>
            </div>
          </li>
          {options.map((o) => (
            <li key={o.value} className={`art-tile ${current === o.value ? 'selected' : ''}`} onClick={() => pick(o.value)} title={`${o.label} ${o.detail}`}>
              {o.image ? <img src={o.image} alt="" loading="lazy" /> : <div className="art-missing">Immagine non disponibile</div>}
              <div className="art-label">
                <strong>{o.label}</strong>
                <span className="muted">{o.detail}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

interface Props {
  card: Card;
  index: CardIndex;
  /** Immagine usata senza una scelta (se manca, quella predefinita della carta). */
  defaultImage?: string;
  /** Stampa scelta ora, se c'è. */
  current?: string;
  onPick: (printingId: string | undefined) => void;
  onClose: () => void;
}

/** Finestra per scegliere con quale illustrazione (stampa) giocare una carta. */
export function ArtPicker({ card, index, defaultImage = card.image, current, onPick, onClose }: Props) {
  const options = (card.printings ?? []).map((p) => ({
    value: p.id,
    image: printingImage(p),
    label: index.setName(p.set),
    detail: `${p.set.toUpperCase()}${p.num && ` #${p.num}`}${p.lang ? ` · ${LANG_IT[p.lang] ?? p.lang}` : ''}`,
  }));
  return (
    <ArtOptions
      title={card.name}
      options={options}
      defaultImage={defaultImage}
      current={current}
      notice={index.hasPrintings ? undefined : 'Le carte salvate non hanno ancora l\'elenco delle stampe: premi "Aggiorna carte" per poter scegliere l\'illustrazione.'}
      onPick={onPick}
      onClose={onClose}
    />
  );
}
