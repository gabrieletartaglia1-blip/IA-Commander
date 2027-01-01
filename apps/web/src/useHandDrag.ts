import { useEffect, useLayoutEffect, useRef } from 'react';
import { moveItem, nearestSpot, spotWhile, type Spot } from './hand-order.ts';

/** Pixel di movimento prima che un clic diventi un trascinamento. */
const SLOP = 8;
/** Distanza dal bordo della mano che la fa scorrere. */
const EDGE = 36;
const SETTLE_MS = 200;
const EASE = 'cubic-bezier(.2, .8, .2, 1)';

interface Drag {
  id: number;
  start: Spot;
  at: Spot;
  /** La copia in rilievo che segue il puntatore; c'è solo dopo i primi pixel. */
  ghost?: HTMLElement;
  /** Dov'era la carta (sullo schermo) quando l'ho presa. */
  box?: DOMRect;
  /** La mano com'era quando ho misurato i posti: se cambia (una pescata), si rimisura. */
  ids: number[];
  spots: Spot[];
  from: number;
  to: number;
  stop: () => void;
}

const cardId = (slot: HTMLElement) => Number(slot.querySelector<HTMLElement>('[data-hand-id]')!.dataset.handId);
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Trascinare una carta della mano: la carta si solleva e segue il puntatore, le altre le fanno posto subito.
 * Durante il trascinamento si spostano solo gli elementi della pagina, senza ridisegnare il tavolo;
 * la mano vera cambia al rilascio, con `onMove`. Gli elementi sono quelli con `data-hand-id` dentro `.hand-slot`.
 */
export function useHandDrag({ hand, onLift, onMove }: { hand: () => { id: number }[]; onLift: () => void; onMove: () => void }) {
  const row = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | undefined>(undefined);
  /** Il clic che segue il rilascio non deve giocare la carta. */
  const moved = useRef(false);
  /** Al prossimo disegno: dov'erano le carte sullo schermo, per farle arrivare al posto nuovo senza salti. */
  const landing = useRef<{ id: number; ghost: HTMLElement; before: Map<number, DOMRect> } | undefined>(undefined);

  const slots = () => [...(row.current?.querySelectorAll<HTMLElement>('.hand-slot') ?? [])].filter((e) => e.querySelector('[data-hand-id]'));

  const measure = (d: Drag) => {
    const all = slots();
    d.ids = all.map(cardId);
    // offsetLeft/Top non risentono delle animazioni in corso.
    d.spots = all.map((e) => ({ x: e.offsetLeft + e.offsetWidth / 2, y: e.offsetTop + e.offsetHeight / 2 }));
    d.from = d.to = d.ids.indexOf(d.id);
  };

  /** Sposta la copia sotto il puntatore e apre il posto per la carta. */
  const follow = (d: Drag) => {
    const dx = d.at.x - d.start.x;
    const dy = d.at.y - d.start.y;
    d.ghost!.style.transform = `translate(${dx}px, ${dy}px)`;
    const r = row.current!.getBoundingClientRect();
    const box = d.box!;
    // Lontano dalla mano la carta torna dov'era.
    const away = d.at.y < r.top - box.height || d.at.y > r.bottom + box.height || d.at.x < r.left - box.width || d.at.x > r.right + box.width;
    const center = { x: box.left + box.width / 2 + dx - r.left + row.current!.scrollLeft, y: box.top + box.height / 2 + dy - r.top + row.current!.scrollTop };
    d.to = away ? d.from : nearestSpot(d.spots, center);
    slots().forEach((e, i) => {
      const a = d.spots[i];
      const b = d.spots[spotWhile(i, d.from, d.to)];
      e.style.transform = a === b ? '' : `translate(${b.x - a.x}px, ${b.y - a.y}px)`;
      e.classList.toggle('lifted', i === d.from);
    });
  };

  /** Una mano che non ci sta tutta scorre da sola quando la carta arriva al bordo. */
  const edgeScroll = (d: Drag) => {
    const el = row.current;
    if (drag.current !== d || !el) return;
    const r = el.getBoundingClientRect();
    const push = d.at.y < r.top - d.box!.height ? 0 : d.at.x < r.left + EDGE ? -1 : d.at.x > r.right - EDGE ? 1 : 0;
    const was = el.scrollLeft;
    if (push) el.scrollLeft += push * 8;
    if (el.scrollLeft !== was) follow(d);
    requestAnimationFrame(() => edgeScroll(d));
  };

  const lift = (d: Drag) => {
    const card = row.current?.querySelector<HTMLElement>(`[data-hand-id="${d.id}"]`);
    if (!card) return false;
    d.box = card.getBoundingClientRect();
    const ghost = document.createElement('div');
    ghost.className = 'hand-ghost';
    ghost.style.cssText = `left:${d.box.left}px;top:${d.box.top}px;width:${d.box.width}px;height:${d.box.height}px`;
    const copy = card.cloneNode(true) as HTMLElement;
    copy.removeAttribute('data-hand-id');
    copy.removeAttribute('title');
    copy.tabIndex = -1;
    ghost.setAttribute('aria-hidden', 'true');
    ghost.append(copy);
    document.body.append(ghost);
    d.ghost = ghost;
    void ghost.offsetWidth; // così il rilievo parte da zero e si vede salire
    ghost.classList.add('up');
    document.documentElement.classList.add('hand-dragging');
    row.current!.classList.add('sorting');
    measure(d);
    onLift();
    requestAnimationFrame(() => edgeScroll(d));
    return true;
  };

  /** Rimette tutto com'era nella pagina; la copia resta, e la porta a posto `land`. */
  const clear = () => {
    row.current?.classList.remove('sorting');
    document.documentElement.classList.remove('hand-dragging');
    row.current?.querySelectorAll<HTMLElement>('.hand-slot').forEach((e) => { e.style.transform = ''; });
  };

  const land = () => {
    const l = landing.current;
    if (!l) return;
    landing.current = undefined;
    clear();
    const ms = calm() ? 0 : SETTLE_MS;
    let target: HTMLElement | undefined;
    for (const e of slots()) {
      const id = cardId(e);
      const old = l.before.get(id);
      // Senza transizione: la posizione di arrivo si legge subito.
      e.style.transition = 'none';
      const now = e.getBoundingClientRect();
      e.classList.toggle('lifted', id === l.id);
      if (id === l.id) target = e;
      else if (old && (Math.abs(old.left - now.left) > 1 || Math.abs(old.top - now.top) > 1)) {
        e.animate([{ transform: `translate(${old.left - now.left}px, ${old.top - now.top}px)` }, { transform: 'none' }], { duration: ms, easing: EASE });
      }
      e.style.transition = '';
    }
    const done = () => {
      l.ghost.remove();
      target?.classList.remove('lifted');
    };
    if (!target) return done();
    const to = target.querySelector('[data-hand-id]')!.getBoundingClientRect();
    l.ghost.classList.remove('up');
    const fly = l.ghost.animate([{ transform: l.ghost.style.transform }, { transform: `translate(${to.left - parseFloat(l.ghost.style.left)}px, ${to.top - parseFloat(l.ghost.style.top)}px)` }], { duration: ms, easing: EASE, fill: 'forwards' });
    fly.onfinish = fly.oncancel = done;
  };

  const finish = (d: Drag, keep: boolean) => {
    d.stop();
    drag.current = undefined;
    if (!d.ghost) return;
    setTimeout(() => (moved.current = false), 0);
    landing.current = { id: d.id, ghost: d.ghost, before: new Map(slots().map((e) => [cardId(e), e.getBoundingClientRect()])) };
    if (keep && d.to !== d.from) {
      moveItem(hand(), d.from, d.to);
      onMove(); // il nuovo disegno chiama `land`
    } else land();
  };

  // Dopo ogni disegno del tavolo: la carta appena lasciata va a posto, e una mano cambiata si rimisura.
  useLayoutEffect(() => {
    if (landing.current) return land();
    const d = drag.current;
    if (!d?.ghost) return;
    const ids = slots().map(cardId);
    if (!ids.includes(d.id)) return finish(d, false);
    if (ids.join() === d.ids.join()) return;
    measure(d);
    follow(d);
  });

  useEffect(() => () => {
    drag.current?.stop();
    drag.current?.ghost?.remove();
    landing.current?.ghost.remove();
    drag.current = landing.current = undefined;
    document.documentElement.classList.remove('hand-dragging');
  }, []);

  const start = (e: React.PointerEvent, id: number) => {
    if (e.button !== 0 || !e.isPrimary || drag.current) return;
    moved.current = false;
    const move = (ev: PointerEvent) => {
      const d = drag.current;
      if (!d || ev.pointerId !== e.pointerId) return;
      d.at = { x: ev.clientX, y: ev.clientY };
      if (!d.ghost) {
        if (Math.hypot(d.at.x - d.start.x, d.at.y - d.start.y) < SLOP) return;
        if (!lift(d)) return finish(d, false);
        moved.current = true;
      }
      follow(d);
    };
    const up = (ev: PointerEvent) => {
      if (ev.pointerId === e.pointerId && drag.current) finish(drag.current, ev.type === 'pointerup');
    };
    const stop = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    const at = { x: e.clientX, y: e.clientY };
    drag.current = { id, start: at, at, ids: [], spots: [], from: -1, to: -1, stop };
  };

  return { row, start, moved: () => moved.current, lifted: () => !!drag.current?.ghost };
}
