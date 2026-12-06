import type { Card, Color } from '@iac/cards';
import type { Effect, Keyword } from './abilities.ts';

export type PlayerId = number;

/** Una copia fisica di una carta durante la partita. */
export interface CardObject {
  id: number;
  card: Card;
  owner: PlayerId;
  isCommander: boolean;
  /** Immagine da mostrare (l'illustrazione scelta nel mazzo, se c'è). */
  image?: string;
  /** Pedina creata da un effetto. */
  token?: { power: number; toughness: number; colors: Color[]; keywords: Keyword[] };
}

export interface Permanent {
  obj: CardObject;
  controller: PlayerId;
  tapped: boolean;
  /** Turno in cui è entrato: le creature non attaccano né usano {T} nel turno in cui entrano (salvo rapidità). */
  enteredTurn: number;
  damage: number;
  /** Ha subito danno da una fonte con tocco letale. */
  deathtouched: boolean;
  /** Segnalini +1/+1. */
  counters?: number;
}

/** Un oggetto in pila: una magia o un'abilità innescata. */
export interface StackItem {
  id: number;
  kind: 'spell' | 'trigger';
  source: CardObject;
  controller: PlayerId;
  effects: Effect[];
  /** Bersagli scelti (magie: al lancio; abilità: alla risoluzione). */
  targets?: TargetRef[];
  /** Testo dell'abilità, da mostrare. */
  text: string;
  /** L'abilità si innesca ma il motore non sa ancora cosa fa: si risolve senza effetto. */
  unsupported?: boolean;
}

export interface PlayerState {
  id: PlayerId;
  name: string;
  isHuman: boolean;
  life: number;
  library: CardObject[];
  hand: CardObject[];
  graveyard: CardObject[];
  exile: CardObject[];
  commandZone: CardObject[];
  /** Quante volte ha lanciato ciascun comandante (per la tassa). */
  commanderCasts: Record<number, number>;
  /** Danno da comandante subito, per id dell'oggetto comandante. */
  commanderDamage: Record<number, number>;
  landsPlayed: number;
  lost: boolean;
  lostReason?: string;
  /** Ha provato a pescare da un grimorio vuoto. */
  drewFromEmpty: boolean;
  colorIdentity: Color[];
}

export type Step = 'upkeep' | 'main1' | 'attack' | 'block' | 'main2' | 'end' | 'discard' | 'gameOver';

export interface Attack {
  attacker: number; // id dell'oggetto
  defender: PlayerId;
}

export interface Block {
  blocker: number;
  attacker: number;
}

export type TargetRef = { kind: 'player'; id: PlayerId } | { kind: 'perm'; id: number };

export type Action =
  | { type: 'playLand'; card: number }
  | { type: 'cast'; card: number; targets?: TargetRef[] }
  | { type: 'goToCombat' }
  | { type: 'declareAttackers'; attacks: Attack[] }
  | { type: 'declareBlockers'; blocks: Block[] }
  | { type: 'endTurn' }
  | { type: 'discard'; cards: number[] }
  /** Risolve l'oggetto in cima alla pila (lo fa chi lo controlla); i bersagli servono per le abilità innescate. */
  | { type: 'resolve'; targets?: TargetRef[] };

export interface LogEntry {
  turn: number;
  player?: PlayerId;
  text: string;
}

export interface GameState {
  players: PlayerState[];
  battlefield: Permanent[];
  turn: number;
  active: PlayerId;
  step: Step;
  /** Chi deve decidere adesso. */
  waitingFor: PlayerId;
  attacks: Attack[];
  /** Difensori che devono ancora dichiarare i bloccanti, in ordine. */
  pendingBlockers: PlayerId[];
  blocks: Block[];
  /** La pila: l'ultimo elemento è in cima. */
  stack: StackItem[];
  nextId: number;
  rngState: number;
  log: LogEntry[];
  winner?: PlayerId;
}
