/** Ondata 32, gruppo d: gli agganci che il motore chiama e che `w32-d*.ts` riempiono (qui nessuna dipendenza). */
import type { CardObject, GameState, Permanent, PlayerId, StackItem, TargetRef } from '../types.ts';

export const D32: {
  /** Toglie i cambiamenti di testo e di nome (prima di `apply29`) e li rimette (dopo). */
  before?: (state: GameState) => void;
  refresh?: (state: GameState) => void;
  /** Una carta torna quella vera (entra sul campo, si lancia). */
  unwrap?: (state: GameState, o: CardObject) => void;
  /** "Nontoken creatures you control enter as a copy of enchanted creature." */
  copyIn?: (state: GameState, o: CardObject, p: PlayerId) => boolean;
  /** Le abilità power-up non si possono attivare in questo turno. */
  noPower?: (state: GameState) => boolean;
  /** Una magia o abilità comincia a risolversi, con i suoi bersagli. */
  item?: (state: GameState, item: StackItem, targets: TargetRef[] | undefined) => void;
  /** Una creatura sta per essere girata a faccia in su: prima si sceglie che cosa copia (`true` = si aspetta); poi lo diventa. */
  upAsk?: (state: GameState, p: PlayerId, x: Permanent, free: boolean) => boolean;
  up?: (state: GameState, x: Permanent) => void;
  /** Un dado appena tirato: il risultato che vale davvero. */
  die?: (state: GameState, p: PlayerId, v: number, sides: number) => number;
  /** Attrazioni: aprirne una; tirare per visitarle. */
  open?: (state: GameState, p: PlayerId) => boolean;
  visit?: (state: GameState, p: PlayerId, n: number) => void;
  /** Scelta malvagia: quante volte in più la affronta. */
  vill?: (state: GameState, p: PlayerId) => number;
  /** Casualty X di un permanente: crea la copia; `true` = fatto. */
  casual?: (state: GameState, p: PlayerId, obj: CardObject, x: number) => boolean;
  /** Un giocatore sta per perdere: i suoi permanenti sono ancora sul campo. */
  lost?: (state: GameState, p: PlayerId) => void;
  /** Serum Powder: esilia la mano e ne pesca altrettante. */
  powder?: (state: GameState, p: PlayerId, id: number) => boolean;
  /** Le terre in mano che si possono scartare per un'abilità di una magia in pila, e l'attivazione. */
  storm?: (state: GameState, p: PlayerId, o: CardObject) => boolean;
  stormGo?: (state: GameState, p: PlayerId, o: CardObject) => void;
  /** Le due carte hanno un nome in comune? (Spy Kit) */
  nameAll?: (a: CardObject, name: string) => boolean;
} = {};
/** Questo oggetto ha quel nome (anche con Spy Kit). */
export const named32 = (o: CardObject, name: string): boolean => o.card.name === name || (!!o.x11?.spy32 && !!D32.nameAll?.(o, name));
export const share32 = (a: Permanent | { obj: CardObject }, b: Permanent | { obj: CardObject }): boolean => named32(a.obj, b.obj.card.name) || named32(b.obj, a.obj.card.name);
