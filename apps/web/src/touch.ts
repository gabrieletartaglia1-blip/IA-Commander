import { useEffect } from 'react';
import { desktop } from './data.ts';

/**
 * L'app con le dita. Su un telefono non c'è il puntatore che passa sopra le carte:
 * - un tocco agisce e basta (gioca, attacca, sceglie), senza aprire l'anteprima;
 * - tenendo premuta una carta si apre l'anteprima, che resta finché si tocca di nuovo;
 * - sui nomi delle carte nel registro (data-peek) basta un tocco.
 *
 * Le schermate continuano a usare onMouseEnter/onMouseLeave: qui si fermano gli eventi del mouse
 * che il telefono inventa dopo ogni tocco e si mandano quelli giusti quando si tiene premuto.
 */
const HOLD_MS = 380;
const SLOP = 10;
/** Classi su <html>: dispositivo a dita, e anteprima aperta. */
const TOUCH = 'touch';
const PEEK = 'peek';
/** L'anteprima si è chiusa. Serve se la carta nel frattempo è sparita dal tavolo: lei non sentirebbe più niente. */
const PEEK_END = 'iac:peek-end';

/** Il puntatore principale è un dito (telefono o tablet, non un PC con lo schermo tattile). */
export const isTouch = (): boolean => window.matchMedia('(hover: none) and (pointer: coarse)').matches;

export function installTouch(): void {
  if (!isTouch()) return;
  const html = document.documentElement;
  html.classList.add(TOUCH);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let start: { x: number; y: number } | undefined;
  let peeked: Element | undefined;
  /** Il clic che arriva alla fine di questo tocco non deve fare niente. */
  let swallow = false;

  const send = (type: 'mouseover' | 'mouseout', el: Element, x = 0, y = 0) =>
    el.dispatchEvent(new MouseEvent(type, { bubbles: true, relatedTarget: document.body, clientX: x, clientY: y }));
  const close = () => {
    if (!peeked) return;
    if (peeked.isConnected) send('mouseout', peeked);
    peeked = undefined;
    html.classList.remove(PEEK);
    window.dispatchEvent(new Event(PEEK_END));
  };
  const show = (el: Element, x: number, y: number) => {
    peeked = el;
    html.classList.add(PEEK);
    send('mouseover', el, x, y);
    el.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: x, clientY: y }));
  };
  /** Apre l'anteprima del tocco in corso; non c'è più quando il tocco finisce o diventa uno scorrimento. */
  let open: (() => void) | undefined;
  const cancel = () => {
    clearTimeout(timer);
    open = undefined;
  };

  window.addEventListener('pointerdown', (e) => {
    cancel();
    swallow = false;
    const el = e.target as Element;
    if (peeked) {
      // Con l'anteprima aperta il primo tocco la chiude; "Tieni mana" invece si può premere.
      swallow = !el.closest('.keep-mana');
      close();
      if (swallow) {
        e.stopImmediatePropagation();
        return;
      }
    }
    if (!e.isPrimary || el.closest('input, textarea, select')) return;
    start = { x: e.clientX, y: e.clientY };
    open = () => {
      cancel();
      swallow = true;
      show(el, start!.x, start!.y);
    };
    timer = setTimeout(open, HOLD_MS);
  }, true);
  window.addEventListener('pointermove', (e) => {
    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > SLOP) cancel();
  }, true);
  for (const t of ['pointerup', 'pointercancel', 'scroll']) window.addEventListener(t, cancel, true);

  window.addEventListener('click', (e) => {
    if (!e.isTrusted) return;
    if (!swallow) {
      // I nomi nel registro non hanno altro da fare: basta un tocco per vedere la carta.
      const name = (e.target as Element).closest('[data-peek]');
      if (name) show(name, e.clientX, e.clientY);
      return;
    }
    swallow = false;
    e.stopImmediatePropagation();
    e.preventDefault();
  }, true);
  // Eventi del mouse inventati dal telefono (quelli veri, mandati da qui sopra, non sono "trusted").
  for (const t of ['mouseover', 'mouseout', 'mousemove']) {
    window.addEventListener(t, (e) => { if (e.isTrusted) e.stopImmediatePropagation(); }, true);
  }
  window.addEventListener('contextmenu', (e) => {
    if ((e.target as Element).closest('input, textarea')) return;
    e.preventDefault();
    // È Android a dire che il dito è rimasto giù: su un telefono lento arriva prima del nostro conto.
    open?.();
  }, true);
}

/** Altezza minima, in pixel della pagina, perché al tavolo ci stiano le quattro plance e la mano. */
const TABLE_HEIGHT = 560;

/** Al tavolo il telefono sta in orizzontale e la pagina si rimpicciolisce quanto serve per farci stare tutto. */
export function useTouchTable(onPeekEnd: () => void): void {
  useEffect(() => {
    window.addEventListener(PEEK_END, onPeekEnd);
    return () => window.removeEventListener(PEEK_END, onPeekEnd);
  });
  useEffect(() => {
    if (!isTouch()) return;
    const meta = document.querySelector<HTMLMetaElement>('meta[name=viewport]');
    const before = meta?.content;
    desktop?.setTable?.(true);
    const long = Math.max(screen.width, screen.height);
    const short = Math.min(screen.width, screen.height);
    if (meta && short < TABLE_HEIGHT) meta.content = `width=${Math.round((TABLE_HEIGHT * long) / short)}`;
    return () => {
      desktop?.setTable?.(false);
      if (meta && before) meta.content = before;
    };
  }, []);
}
