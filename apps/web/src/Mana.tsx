import type { Card, Color } from '@iac/cards';

/** Mostra un costo di mana come "{2}{G}{U}" con simboli colorati. */
export function ManaCost({ cost }: { cost: string }) {
  const parts = cost.match(/\{[^}]+\}|\s\/\/\s/g) ?? [];
  return (
    <span className="mana">
      {parts.map((p, i) =>
        p.trim() === '//' ? <span key={i} className="sep">/</span> : <span key={i} className={`pip pip-${pipClass(p)}`}>{p.slice(1, -1)}</span>,
      )}
    </span>
  );
}

function pipClass(p: string): string {
  const s = p.slice(1, -1);
  const colors = s.split('/').filter((x) => 'WUBRG'.includes(x));
  if (colors.length === 1) return colors[0];
  if (colors.length > 1) return 'multi';
  return 'C';
}

export function Identity({ colors }: { colors: Color[] }) {
  if (!colors.length) return <span className="pip pip-C">◇</span>;
  return (
    <span className="mana">
      {colors.map((c) => (
        <span key={c} className={`pip pip-${c}`}>{c}</span>
      ))}
    </span>
  );
}

/** Anteprima di una carta: immagine se disponibile, altrimenti il testo. */
export function CardPreview({ card, image = card?.image, withText }: { card?: Card; image?: string; /** Sotto l'immagine anche il testo della carta. */ withText?: boolean }) {
  if (!card) return <div className="preview empty">Passa sopra una carta per vederla</div>;
  if (image && withText) {
    const faces = card.faces ?? [card];
    return (
      <div className="preview-wrap">
        <img className="preview" src={image} alt={card.name} loading="lazy" />
        <div className="preview-text">
          {faces.map((f, i) => (
            <div key={i} className="face">
              {faces.length > 1 && <div className="title"><strong>{f.name}</strong></div>}
              <div className="type">{f.typeLine}</div>
              {f.oracleText && <p className="oracle">{f.oracleText}</p>}
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (image) return <img className="preview" src={image} alt={card.name} loading="lazy" />;
  const faces = card.faces ?? [card];
  return (
    <div className="preview text">
      {faces.map((f, i) => (
        <div key={i} className="face">
          <div className="title">
            <strong>{f.name}</strong> <ManaCost cost={f.manaCost} />
          </div>
          <div className="type">{f.typeLine}</div>
          <p className="oracle">{f.oracleText}</p>
          {f.power !== undefined && <div className="pt">{f.power}/{f.toughness}</div>}
          {f.loyalty !== undefined && <div className="pt">Fedeltà {f.loyalty}</div>}
        </div>
      ))}
    </div>
  );
}
