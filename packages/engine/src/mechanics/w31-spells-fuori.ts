/**
 * Ondata 31, spells: cose che in queste partite non esistono (adesivi, Attrazioni, carte da fuori partita, scelte del draft).
 *
 * Nessuno ha un mazzo di Attrazioni né fogli di adesivi: aprirne una o metterne uno non fa nulla, e quello che li conta vale zero.
 * I segnalini biglietto si ottengono lo stesso. Il resto della carta funziona come scritto.
 */
import { bag, fireTriggers, log, rng, saveRng } from '../game.ts';
import type { Effect } from '../abilities.ts';
import { D32 } from './w32-d-hook.ts';
import type { GameState, PlayerId } from '../types.ts';
import { note } from './turn-log.ts';
import { groupOn31 } from './registry.ts';
import { c9, defineCard, defineEffect, defineHead, defineSentence29 } from './w31-reg-spellrest.ts';

/** Annota un dado lanciato: gli inneschi "Whenever you roll …" lo vedono. */
export function tira31(state: GameState, player: PlayerId, n: number, facce: number): void {
  fireTriggers(state, 'roll22', state.battlefield.filter((x) => x.controller === player));
  note(state, { e: 'roll', p: player, n, f: String(facce) });
}
defineEffect({ id: 'nulla31', resolve: ({ state, player, e, item }) => { if (/Attrazioni/.test(String(e.s)) && D32.open?.(state, player)) { if (/open two Attractions/i.test(item?.text ?? '')) D32.open(state, player); return true; } log(state, String(e.s), player); return true; } });
defineEffect({
  id: 'tk31',
  resolve: ({ state, player, e }) => {
    const q = state.players[player];
    const n = Number(bag(q).tk31 ?? 0) + (e.n ?? 1);
    bag(q).tk31 = n;
    log(state, `${q.name} ottiene ${e.n ?? 1} {TK} (ne ha ${n}).`, player);
    return true;
  },
});
/** "Roll to visit your Attractions": si lancia un d6 anche senza Attrazioni. */
defineEffect({
  id: 'visita31',
  resolve: ({ state, player }) => {
    const g = rng(state);
    let n = 1 + g.int(6);
    saveRng(state, g);
    n = D32.die?.(state, player, n, 6) ?? n;
    log(state, `${state.players[player].name} lancia un d6 per visitare le Attrazioni: ${n}.`, player);
    tira31(state, player, n, 6);
    note(state, { e: 'visita31', p: player, n });
    D32.visit?.(state, player, n);
    return true;
  },
});
const ATT = [c9('nulla31', { s: 'Nessun mazzo di Attrazioni: non succede nulla.' })];
const ADE = [c9('nulla31', { s: 'Nessun foglio di adesivi: non succede nulla.' })];
const FUORI = [c9('nulla31', { s: 'Fuori dalla partita non c\'è nessuna carta.' })];
const tk = (s: string): Effect => c9('tk31', { n: s.match(/\{TK\}/g)!.length });
defineSentence29((s0) => {
  if (!groupOn31('spellrest')) return undefined;
  const s = s0.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  if (/^open (?:an|two) Attractions?$/i.test(s)) return structuredClone(ATT);
  if (/^roll to visit your Attractions$/i.test(s)) return [c9('visita31')];
  if (/^(?:you may )?put (?:an?|up to two) (?:name |art |ability |power and toughness )?stickers? on (?:~|it|an? [a-z ]+)$/i.test(s) || /^distribute up to two art stickers among one or two nonland permanents you own$/i.test(s)) return structuredClone(ADE);
  if ((m = /^(?:you )?get ((?:\{TK\})+)(, then you may put a (?:power and toughness )?sticker on a (?:nonland permanent|creature|creature card) (?:you own|in your graveyard))?$/i.exec(s))) return [tk(m[1]), ...(m[2] ? structuredClone(ADE) : [])];
  if (/^(?:you may )?(?:put a card you own from outside the game into your hand|reveal a card you own named ~ from outside the game and put it into your hand|play a card you own from outside the game this turn|cast any number of Eldrazi spells from among cards you own outside the game without paying their mana costs|reveal exactly two cards you own with different names from outside the game\. An opponent chooses one of them\. You put that card into your hand|shuffle up to four cards you own from outside the game into your library)$/i.test(s)) return structuredClone(FUORI);
  return undefined;
});
defineHead((h) => {
  const m = /^Whenever you roll an? (\d+)$/.exec(h);
  if (m) return { e: 'roll', who: 'you', min: Number(m[1]), max: Number(m[1]) };
  if (/^When you roll a natural 20$/.test(h)) return { e: 'roll', who: 'you', min: 20, max: 20, f: '20' };
  if (/^Whenever you roll a 6 visiting$/.test(h)) return { e: 'visita31', who: 'you', min: 6 };
  return undefined;
});

/** Righe che non possono fare nulla ('' = tolta) o che si riducono a una parte. `$N` è il nome della carta. */
const ME = '(?:this [A-Za-z]+|it|[A-Z][\\w,\' -]*)';
const RIGHE: [RegExp, string][] = [
  [/^Whenever you (?:open an Attraction|claim the prize of an Attraction|visit an Attraction|put an? (?:name |art |ability )?sticker on|place a sticker)\b.*$/, ''],
  [/^At the beginning of your end step, if you control three or more Attractions, .*$/, ''],
  [/^As long as (?:you've visited an Attraction this turn|you control three or more Attractions), .*$/, ''],
  [new RegExp(`^(When ${ME} enters, you may put an? name sticker on it)(?:\\. (?:Add \\{R\\} for|Put a \\+1/\\+1 counter on it for|When you do,|You gain X life, where X is the number of unique vowels)|, then look at the top X cards).*$`), '$1.'],
  [/^Whenever you roll to visit your Attractions, if you roll a 6, /, 'Whenever you roll a 6 visiting, '],
  [/^Enchanted creature gets \+2\/\+0 for each name sticker on this Aura .*$/, ''],
  [/^Creature spells you cast have sticker kicker \{1\}\.$/, ''],
  [/^(?:Enchanted|Equipped) creature gets \+\d\/\+\d for each name sticker on this Aura .*$/, ''],
  [/^(Equipped creature gets \+1\/\+1) and has all abilities of ability stickers on this Equipment\.$/, '$1.'],
  [/^(When this Equipment enters, )you may put an ability sticker with ticket cost X or less on it without paying that sticker's ticket cost\.$/, '$1you may put an ability sticker on it.'],
  [/^.* has all abilities of ability stickers on other permanents you own and cards in your graveyard\.$/, ''],
  [/^At the beginning of each combat, you may have .* base power become equal to the total power of all stickers .*$/, ''],
  [/^.*'s power is equal to the number of permanents you control with an art sticker plus .*$/, ''],
  [/^(Whenever this creature attacks, )create a 1\/1 green Squirrel creature token that's tapped and attacking for each Attraction you've visited this turn\.$/, ''],
  [/^(Whenever this Vehicle attacks, )choose a letter\. .*$/, ''],
  [/^(?:\{[^}]+\})+(?:, \{T\})?: (?:Another target creature with an? \w+ sticker on it|Put a \+1\/\+1 counter on another target creature with a name sticker on it|Target creature you don't control blocks target creature you control with a power and toughness sticker|Return target creature card with a sticker on it).*$/, ''],
  [/^(\{3\}\{U\}: )This creature gets \+1\/\+0 until end of turn for each name sticker on it\. It can't/, "$1This creature can't"],
  [/^(\{2\}\{G\}\{W\}, \{T\}: You get \{TK\}\.) You may put a sticker on a nonland permanent you own\.$/, '$1'],
  [/^(\{W\}, \{T\}: You may put a sticker on a creature) you own that entered this turn\.$/, '$1 you own.'],
  [/^(At the beginning of your end step, if you control an Employee, a Performer, or a Robot, )you may get \{TK\} or create a Treasure token\. If you control all three, .*$/, '$1create a Treasure token.'],
  [/^Once during each of your turns, you may play a permanent card you own from outside the game or from your graveyard\.$/, 'Once during each of your turns, you may play a land or cast a permanent spell from your graveyard.'],
  [/^(?:Reveal|Draft) this card (?:as you draft it|face up)\..*$|^As you draft a card, .*$|^Before you shuffle your deck to start the game, .*$/, ''],
  [/^.*\b(?:as you drafted|you exiled with|you removed from the draft|removed a creature card with flying from the draft) ?(?:cards|with cards)?\b.*$/, ''],
  [/^\{X\}, \{T\}: Exile target instant or sorcery card with mana value X from your graveyard and choose an Attraction you control .*$/, ''],
  [/^(Destroy target creature) and up to X other target creatures, where X is the number of Attractions you've visited this turn\.$/, '$1.'],
  // Una domanda che non cambierebbe nulla non si fa.
  [/^When [^,]* enters, you may put (?:an?|up to two) [a-z ]*stickers? on [^.]*\.$/, ''],
  [/, then you may put an? [a-z ]*sticker on [^.]*\./, '.'],
];
defineCard((card, read) => {
  if (!groupOn31('spellrest') || card.id.includes(':fuori31')) return undefined;
  const t0 = card.faces?.[0]?.oracleText ?? card.oracleText;
  if (!/sticker|Attraction|\{TK\}|outside the game|\bdraft/.test(t0) || /^\{TK\}|^Visit —/m.test(t0)) return undefined;
  const t = t0.replace(/ ?\([^)]*\)/g, '').split('\n').map((l) => RIGHE.reduce((x, [re, to]) => x.replace(re, to), l)).filter(Boolean).join('\n');
  return read({ ...card, id: `${card.id}:fuori31`, oracleText: t, ...(card.faces?.length && { faces: [{ ...card.faces[0], oracleText: t }, ...card.faces.slice(1)] }) });
});
