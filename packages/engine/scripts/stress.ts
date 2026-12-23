/**
 * Partite intere fra quattro IA con mazzi fatti delle carte appena guadagnate: trova errori e partite che non finiscono.
 *
 *   node packages/engine/scripts/stress.ts cards.json mancanti-main.tsv mancanti-branch.tsv [--games 40] [--from 1]
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CardIndex, type Card } from '@iac/cards';
import { createGame, randomDeck, runAI } from '../src/index.ts';

const [cardsPath, beforePath, afterPath] = process.argv.slice(2);
const num = (name: string, def: number) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? Number(process.argv[i + 1]) : def;
};
const games = num('games', 40);
/** Primo seme: per dividere le partite fra più processi. */
const from = num('from', 1);
// Una pila lunga, per vedere il giro di una ricorsione senza fine.
Error.stackTraceLimit = 80;
/** Le funzioni nella pila, dalla più interna, con le ripetizioni una volta sola. */
const trace = (e: unknown) => {
  const err = e as Error;
  const at = (err.stack ?? '').split('\n').filter((l) => /^\s+at /.test(l)).map((l) => `${/at (\S+) \(/.exec(l)?.[1] ?? '·'}@${/([^/]+:\d+):\d+\)?$/.exec(l)?.[1] ?? '?'}`);
  return `${err.message ?? String(e)}\t${[...new Set(at)].slice(0, 40).join(' < ')}`;
};
/** Tempo massimo per partita: oltre, la partita conta come non finita. */
const LIMIT = 30000;

const names = (p: string) => new Set(readFileSync(resolve(p), 'utf8').split('\n').map((l) => l.split('\t')[1]).filter(Boolean));
const db = JSON.parse(readFileSync(resolve(cardsPath), 'utf8')) as { cards: Card[] };
const before = names(beforePath);
const after = names(afterPath);
const gained = db.cards.filter((c) => before.has(c.name) && !after.has(c.name));
const lost = db.cards.filter((c) => after.has(c.name) && !before.has(c.name));
console.log(`=== GUADAGNATE ${gained.length}, PERSE ${lost.length}${lost.length ? `: ${lost.map((c) => c.name).join(' | ')}` : ''}`);

if (gained.length < 200) {
  console.log('=== PARTITE DI PROVA: saltate, troppo poche carte nuove per farne dei mazzi');
} else {
  const basics = db.cards.filter((c) => /^Basic Land/.test(c.typeLine));
  const seen = new Set<string>();
  let over = 0;
  let bad = 0;
  for (let seed = from; seed < from + games; seed++) {
    // Un ordine di popolarità diverso a ogni partita, così girano tutte le carte.
    // Si cambia il posto in classifica sugli stessi oggetti: con delle copie ogni partita rileggerebbe da capo migliaia di carte.
    gained.forEach((c, i) => { c.edhrecRank = 1 + ((i * 7919 + seed * 104729) % gained.length); });
    const cards = [...gained, ...basics];
    const index = new CardIndex({ ...db, cards } as ConstructorParameters<typeof CardIndex>[0]);
    let t0 = performance.now();
    let g: ReturnType<typeof createGame> | undefined;
    try {
      const decks = [0, 1, 2, 3].map((i) => randomDeck(index, seed * 7 + i, `IA ${i}`));
      for (const d of decks) for (const c of [...d.commanders, ...d.cards]) seen.add(c.name);
      g = createGame(decks, seed);
      // Il tempo massimo vale per la partita, non per la prima lettura delle carte.
      t0 = performance.now();
      while (g.step !== 'gameOver' && performance.now() - t0 < LIMIT) runAI(g, 500);
    } catch (e) {
      bad++;
      console.log(`ERRORE\tseme ${seed}\t${trace(e)}\tturno ${g?.turn} ${g?.step}, pila: ${g?.stack.at(-1)?.source?.card.name ?? '-'}; ultime righe: ${JSON.stringify(g?.log.slice(-3).map((l) => l.text))}\tin campo: ${g?.battlefield.filter((x) => !/^Basic/.test(x.obj.card.typeLine)).map((x) => x.obj.card.name).join(' | ')}`);
      continue;
    }
    if (g.step === 'gameOver') over++;
    else console.log(`NON FINITA\tseme ${seed}\tturno ${g.turn} ${g.step}, pila ${g.stack.length}: ${g.stack.at(-1)?.source?.card.name ?? '-'}; ultime righe: ${JSON.stringify(g.log.slice(-3))}`);
  }
  console.log(`=== PARTITE DI PROVA: finite ${over}/${games}, errori ${bad}, carte nuove nei mazzi ${[...seen].filter((n) => before.has(n)).length}/${gained.length}`);
}
