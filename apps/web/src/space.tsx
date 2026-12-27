import { useEffect, useRef } from 'react';

// La barra spaziatrice preme il tasto "vai avanti" del tavolo. I tasti che può premere sono segnati uno per uno con
// `next(...)`: le domande (sì o no, pagare, tenere la mano, scegliere da un elenco) non lo sono mai, e lì lo spazio non fa niente.

/** Quanto deve essere visibile un tasto prima che lo spazio lo prema (ms): due colpi veloci non ne premono due diversi. */
const WAIT = 250;

/** Gli attributi del tasto premuto dallo spazio. `key` cambia quando cambia ciò che il tasto fa; `wait`: attesa più lunga. */
export const next = (key: string | number, wait = WAIT) => ({ 'data-next': String(key), 'data-next-wait': wait });

/** La scritta "Spazio" sul tasto che verrà premuto. */
export const SpaceHint = () => <kbd className="space-hint">Spazio</kbd>;

/** Il tasto da premere adesso: conta la finestra più in alto. */
function nextButton(): HTMLElement | null {
  const top = document.querySelector('.starter') ?? document.querySelector('.modal-backdrop') ?? document.querySelector('.pg-controls');
  return top?.querySelector<HTMLElement>('[data-next]:not(:disabled)') ?? null;
}

/** Chi sta scrivendo (o ha il cursore su una casella o un elenco) usa lo spazio normalmente. */
const typing = (t: EventTarget | null) => t instanceof HTMLElement && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);

/** Attiva la barra spaziatrice finché il tavolo è aperto. */
export function useSpaceNext() {
  const shown = useRef({ key: '', at: 0 });
  const look = () => {
    const key = nextButton()?.dataset.next ?? '';
    if (key !== shown.current.key) shown.current = { key, at: performance.now() };
  };
  useEffect(() => {
    // Guarda la pagina, non i disegni del tavolo: alcune finestre (il sorteggio) cambiano da sole.
    look();
    const watch = new MutationObserver(look);
    watch.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-next', 'disabled'] });
    const mine = (e: KeyboardEvent) => e.key === ' ' && !e.ctrlKey && !e.altKey && !e.metaKey && !typing(e.target) && !document.querySelector('.report-box');
    const down = (e: KeyboardEvent) => {
      if (!mine(e)) return;
      // Il tasto che ha il cursore (l'ultimo cliccato) non deve scattare anche lui: per quello c'è Invio.
      e.preventDefault();
      if (e.repeat) return;
      look();
      const el = nextButton();
      if (el && performance.now() - shown.current.at >= Number(el.dataset.nextWait)) el.click();
    };
    const up = (e: KeyboardEvent) => { if (mine(e)) e.preventDefault(); };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      watch.disconnect();
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);
}
