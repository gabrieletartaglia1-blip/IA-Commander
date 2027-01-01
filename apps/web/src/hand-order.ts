/** Conti per riordinare la mano trascinando una carta (senza pagina, così si possono provare). */
export interface Spot { x: number; y: number }

/** Il posto più vicino al punto: funziona anche con la mano su più righe (mulligan). */
export function nearestSpot(spots: Spot[], p: Spot): number {
  let best = 0;
  let min = Infinity;
  spots.forEach((s, i) => {
    const d = Math.hypot(s.x - p.x, s.y - p.y);
    if (d < min) { min = d; best = i; }
  });
  return best;
}

/** Il posto che prende la carta `i` mentre quella partita da `from` è sospesa sopra il posto `to`. */
export function spotWhile(i: number, from: number, to: number): number {
  if (i === from) return to;
  if (i > from && i <= to) return i - 1;
  if (i < from && i >= to) return i + 1;
  return i;
}

/** Sposta sul posto l'elemento `from` in `to`. */
export function moveItem<T>(list: T[], from: number, to: number): void {
  list.splice(to, 0, ...list.splice(from, 1));
}
