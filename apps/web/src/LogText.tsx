import { memo, useContext } from 'react';
import { HoverCtx } from './Play.tsx';
import type { LogCards } from './log-cards.ts';

/** Una riga del registro: passando sopra il nome di una carta (o toccandolo, sul telefono) se ne apre l'anteprima. */
export const LogText = memo(function LogText({ text, cards }: { text: string; cards: LogCards }) {
  const onHover = useContext(HoverCtx);
  return (
    <>
      {cards.split(text).map((p, i) => (p.card
        ? <span key={i} className="log-card" data-peek onMouseEnter={() => onHover(p.card)} onMouseLeave={() => onHover(undefined)}>{p.text}</span>
        : p.text))}
    </>
  );
});
