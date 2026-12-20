/**
 * Base comune per i test del motore.
 *
 * Ogni test prepara un tavolo con `table()`, ci mette le carte che servono e controlla cosa succede:
 *
 *   cardTest('Sol Ring', 'aggiunge due mana incolori', (t) => {
 *     const ring = t.field('Sol Ring');
 *     ...
 *   });
 *
 * Le carte si indicano col nome (carte vere della raccolta di prova, vedi test-cards.ts) oppure si
 * costruiscono con `card()` / `creature()` / `spell()` quando serve solo una frase del testo.
 */
import { expect, it } from 'vitest';
import type { Card } from '@iac/cards';
import { createGame, findPerm, perform, scriptFor, type Action, type CardObject, type GameState, type Permanent, type TargetRef } from '../src/index.ts';
import { testIndex } from './test-cards.ts';

/** Una carta vera della raccolta di prova. */
export function real(name: string): Card {
  const cd = testIndex.get(name);
  if (!cd) throw new Error(`Carta di prova mancante: ${name}`);
  return cd;
}

/** Una carta finta: si scrive solo quello che serve al test. */
export const card = (p: Partial<Card> & { name: string; typeLine: string; oracleText: string }): Card => ({
  id: p.name, manaCost: '', cmc: 0, colors: [], colorIdentity: [], keywords: [], layout: 'normal', legality: 'legal', firstReleased: '2020-01-01', ...p,
});

/** Una creatura finta (di base un Orso 2/2 senza abilità). */
export const creature = (name = 'Orso', power = 2, toughness = 2, oracleText = '', extra: Partial<Card> = {}): Card =>
  card({ name, typeLine: 'Creature — Bear', oracleText, power: String(power), toughness: String(toughness), cmc: 2, ...extra });

/** Una stregoneria (o un istantaneo) finta con il testo dato. */
export const spell = (oracleText: string, name = 'Magia', instant = false, extra: Partial<Card> = {}): Card =>
  card({ name, typeLine: instant ? 'Instant' : 'Sorcery', oracleText, ...extra });

/** Una terra senza abilità. */
export const LAND = card({ name: 'Terra', typeLine: 'Land', oracleText: '' });

export type CardLike = Card | string;
const toCard = (c: CardLike) => (typeof c === 'string' ? real(c) : c);

export interface TableOptions {
  /** Il giocatore 0 è umano (sceglie lui invece dell'IA). Di base no. */
  human?: boolean;
  /** Chi è di turno e ha la priorità. Di base 0. */
  active?: number;
  /** Seme della partita. */
  seed?: number;
  /** Il comandante di tutti. */
  commander?: string;
  /** Carte nel grimorio di ciascuno (tutte Foreste). */
  library?: number;
  /** Lascia il campo vuoto e le mani vuote (di base sì). */
  clear?: boolean;
}

/** Il tavolo di un test: una partita a 4 nella prima fase principale, campo, mani e cimiteri vuoti. */
export class Table {
  readonly g: GameState;

  constructor(o: TableOptions = {}) {
    const forest = real('Forest');
    const commander = real(o.commander ?? 'Tatyova, Benthic Druid');
    const decks = [0, 1, 2, 3].map((i) => ({
      name: `G${i}`,
      isHuman: !!o.human && i === 0,
      commanders: [commander],
      cards: Array.from({ length: o.library ?? 40 }, () => forest),
    }));
    const g = createGame(decks, o.seed ?? 42);
    g.active = o.active ?? 0;
    g.waitingFor = g.active;
    g.step = 'main1';
    if (o.clear !== false) {
      g.battlefield = [];
      for (const p of g.players) { p.hand = []; p.graveyard = []; }
    }
    this.g = g;
  }

  /** Un nuovo oggetto carta (non ancora in nessuna zona). */
  obj(c: CardLike, owner = 0): CardObject {
    return { id: this.g.nextId++, card: toCard(c), owner, isCommander: false };
  }

  /** Mette una carta sul campo. */
  field(c: CardLike, owner = 0, o: { tapped?: boolean; counters?: number; enteredTurn?: number; controller?: number } = {}): CardObject {
    const obj = this.obj(c, owner);
    const perm: Permanent = { obj, controller: o.controller ?? owner, tapped: !!o.tapped, enteredTurn: o.enteredTurn ?? 0, damage: 0, deathtouched: false };
    if (o.counters) perm.counters = o.counters;
    this.g.battlefield.push(perm);
    return obj;
  }

  /** Mette più copie di una carta sul campo. */
  fieldN(c: CardLike, n: number, owner = 0): CardObject[] {
    return Array.from({ length: n }, () => this.field(c, owner));
  }

  /** Mette N terre (o altre carte) uguali sul campo. */
  lands(c: CardLike, n: number, owner = 0): CardObject[] {
    return this.fieldN(c, n, owner);
  }

  /** Mette una carta in mano. */
  hand(c: CardLike, owner = 0): CardObject {
    const obj = this.obj(c, owner);
    this.g.players[owner].hand.push(obj);
    return obj;
  }

  /** Mette una carta nel cimitero. */
  grave(c: CardLike, owner = 0): CardObject {
    const obj = this.obj(c, owner);
    this.g.players[owner].graveyard.push(obj);
    return obj;
  }

  /** Mette una carta in cima al grimorio. */
  top(c: CardLike, owner = 0): CardObject {
    const obj = this.obj(c, owner);
    this.g.players[owner].library.unshift(obj);
    return obj;
  }

  /** Il permanente di una carta sul campo (errore se non c'è). */
  perm(o: CardObject | number): Permanent {
    const id = typeof o === 'number' ? o : o.id;
    const p = findPerm(this.g, id);
    if (!p) throw new Error(`Non è sul campo: ${typeof o === 'number' ? o : o.card.name}`);
    return p;
  }

  /** Vero se la carta è sul campo. */
  onField(o: CardObject | number): boolean {
    return !!findPerm(this.g, typeof o === 'number' ? o : o.id);
  }

  /** Esegue un'azione del giocatore (di base chi ha la priorità). */
  act(a: Action, player = this.g.waitingFor) {
    perform(this.g, player, a);
  }

  /** Risolve la pila finché c'è qualcosa e nessuno deve scegliere. */
  resolve(max = 50) {
    const g = this.g;
    for (let i = 0; i < max && g.stack.length && !g.stack.at(-1)!.choice; i++)
      perform(g, g.waitingFor, g.stack.at(-1)!.controller === g.waitingFor ? { type: 'resolve' } : { type: 'pass' });
  }

  /** Risolve solo l'oggetto in cima alla pila (chi ha la priorità lo risolve). */
  resolveTop(extra: Omit<Extract<Action, { type: 'resolve' }>, 'type'> = {}) {
    perform(this.g, this.g.waitingFor, { type: 'resolve', ...extra });
  }

  /** Va al combattimento e dichiara gli attaccanti: [attaccante, giocatore difensore]. */
  attack(attacks: [CardObject, number][], player = this.g.active) {
    perform(this.g, player, { type: 'goToCombat' });
    perform(this.g, player, { type: 'declareAttackers', attacks: attacks.map(([a, d]) => ({ attacker: a.id, defender: d })) });
  }

  /** Il difensore dichiara i blocchi: [bloccante, attaccante]. */
  block(defender: number, blocks: [CardObject, CardObject][] = []) {
    perform(this.g, defender, { type: 'declareBlockers', blocks: blocks.map(([b, a]) => ({ blocker: b.id, attacker: a.id })) });
  }

  /** Lancia una carta dalla mano (la mette in mano se serve) e risolve la pila. */
  cast(c: CardObject | CardLike, o: Omit<Extract<Action, { type: 'cast' }>, 'type' | 'card'> & { by?: number; noResolve?: boolean } = {}): CardObject {
    const { by, noResolve, ...rest } = o;
    const obj = typeof c === 'object' && 'card' in c ? c : this.hand(c, by ?? 0);
    perform(this.g, by ?? obj.owner, { type: 'cast', card: obj.id, ...rest });
    if (!noResolve) this.resolve();
    return obj;
  }

  /** Lancia una stregoneria finta con il testo dato (controlla che il motore la legga tutta) e la risolve. */
  castText(text: string, targets: TargetRef[] = [], o: { by?: number; instant?: boolean; noResolve?: boolean } = {}): CardObject {
    const cd = spell(text, `Magia ${this.g.nextId}`, o.instant);
    expect(scriptFor(cd).unsupported).toEqual([]);
    return this.cast(cd, { targets, by: o.by, noResolve: o.noResolve });
  }

  /** Attiva un'abilità (non di mana) di un permanente e risolve la pila. */
  activate(o: CardObject, ability = 0, extra: Omit<Extract<Action, { type: 'activate' }>, 'type' | 'perm' | 'ability'> & { noResolve?: boolean } = {}) {
    const { noResolve, ...rest } = extra;
    perform(this.g, this.perm(o).controller, { type: 'activate', perm: o.id, ability, ...rest });
    if (!noResolve) this.resolve();
  }

  /** La scelta in cima alla pila (se c'è). */
  choice() {
    return this.g.stack.at(-1)?.choice;
  }

  /** Risponde a una scelta "opt" indicando l'id dell'oggetto scelto, poi risolve. */
  pickId(why: string, id: number, player = 0) {
    const ch = this.choice();
    expect(ch?.kind === 'opt' && ch.why).toBe(why);
    const ids = ch?.kind === 'opt' ? ch.ids ?? [] : [];
    expect(ids).toContain(id);
    perform(this.g, player, { type: 'resolve', pick: [ids.indexOf(id)] });
    this.resolve();
  }

  /** Risponde alla scelta in cima con gli indici dati, poi risolve. */
  pick(indexes: number[], player = 0) {
    perform(this.g, player, { type: 'resolve', pick: indexes });
    this.resolve();
  }

  // Letture veloci

  life(p = 0) { return this.g.players[p].life; }
  handNames(p = 0) { return this.g.players[p].hand.map((o) => o.card.name); }
  graveNames(p = 0) { return this.g.players[p].graveyard.map((o) => o.card.name); }
  exileNames(p = 0) { return this.g.players[p].exile.map((o) => o.card.name); }
  fieldNames(p?: number) { return this.g.battlefield.filter((x) => p === undefined || x.controller === p).map((x) => x.obj.card.name); }
  tokens(p = 0) { return this.g.battlefield.filter((x) => x.controller === p && x.obj.token); }
}

/** Un tavolo nuovo. */
export const table = (o?: TableOptions) => new Table(o);

/** Un test intitolato alla carta che prova: "Nome carta: cosa deve fare". */
export function cardTest(name: string, what: string, fn: (t: Table) => void, o?: TableOptions) {
  it(`${name}: ${what}`, () => fn(table(o)));
}
