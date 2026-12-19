/**
 * Parole e numeri del testo delle carte, condivisi da abilities.ts e dai moduli di `mechanics/`.
 * Non importa nulla del motore, così chiunque può usarlo senza cicli.
 */

/** Il valore che sta per "X" finché non si sa quanto vale. */
export const X_N = -9999;

/** "a", "two", "X"… come numero. */
export const NUM: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fifteen: 15, twenty: 20, x: X_N };
export const num = (s: string) => NUM[s.toLowerCase()] ?? Number(s);
/** Un numero scritto in parole o in cifre (un gruppo di cattura). */
export const NUM_RE = '(a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fifteen|twenty|X|\\d+)';
/** Come NUM_RE, fino a sette. */
export const NUMW = '(a|an|one|two|three|four|five|six|seven|X|\\d+)';
