/**
 * Ondata 31, area activated: fusione (meld). Le due carte vanno in esilio e tornano come un permanente solo; quando lascia
 * il campo le due carte vanno nella stessa zona. Le carte fuse stanno qui, perché il motore non ha l'elenco di tutte le carte.
 */
import type { Card } from '@iac/cards';
import { enterBattlefield, findPerm, log, pushStack, refreshAttachments, removePermanent, st11 } from '../game.ts';
import { scriptFor } from '../abilities.ts';
import type { CardObject, GameState, Permanent } from '../types.ts';
import { attack29 } from './w29-triggers-lib.ts';
import { LISTEN30 } from './turn-log.ts';
import { A, type Ctx, L, P, isType } from './w31-activated-lib.ts';
import { defineCond, defineSentence29 } from './w31-reg-activated.ts';

/** L'altra carta della coppia → la carta fusa. */
const FUSE: Record<string, Card> = {
  "Bruna, the Fading Light": {"id": "b23587e0-9fb7-492e-8bb4-f218e8e4ce6c", "name": "Brisela, Voice of Nightmares", "manaCost": "", "cmc": 11, "colors": [], "colorIdentity": ["W"], "keywords": ["Flying", "Lifelink", "Vigilance", "First strike"], "layout": "meld", "legality": "legal", "firstReleased": "2016-07-22", "typeLine": "Legendary Creature — Eldrazi Angel", "oracleText": "Flying, first strike, vigilance, lifelink\nYour opponents can't cast spells with mana value 3 or less.", "power": "9", "toughness": "10", "image": "https://cards.scryfall.io/normal/front/7/e/7e926e19-553c-470a-afde-358541af5caa.jpg?1783908189"} as unknown as Card,
  "Hanweir Garrison": {"id": "f4905c40-003e-4992-b8d7-3f07ba09c686", "name": "Hanweir, the Writhing Township", "manaCost": "", "cmc": 3, "colors": [], "colorIdentity": ["R"], "keywords": ["Haste", "Trample"], "layout": "meld", "legality": "legal", "firstReleased": "2016-07-22", "typeLine": "Legendary Creature — Eldrazi Ooze", "oracleText": "Trample, haste\nWhenever Hanweir attacks, create two 3/2 colorless Eldrazi Horror creature tokens that are tapped and attacking.", "power": "7", "toughness": "4", "image": "https://cards.scryfall.io/normal/front/d/d/ddad5b2a-0575-4b44-9fbc-107ee4d10f24.jpg?1783908124"} as unknown as Card,
  "Argoth, Sanctum of Nature": {"id": "43230d70-4d60-4ceb-bb45-fbc043280652", "name": "Titania, Gaea Incarnate", "manaCost": "", "cmc": 3, "colors": ["G"], "colorIdentity": ["G"], "keywords": ["Reach", "Vigilance", "Haste", "Trample"], "layout": "meld", "legality": "legal", "firstReleased": "2022-11-18", "typeLine": "Legendary Creature — Elemental Avatar", "oracleText": "Reach, vigilance, trample, haste\nTitania's power and toughness are each equal to the number of lands you control.\nWhen Titania enters, return all land cards from your graveyard to the battlefield tapped.\n{3}{G}: Put four +1/+1 counters on target land you control. It becomes a 0/0 Elemental creature with haste. It's still a land.", "power": "*", "toughness": "*", "image": "https://cards.scryfall.io/normal/front/4/1/414b9230-9d25-4bdf-8b1e-b4fa2035b6a4.jpg?1795142732"} as unknown as Card,
  "The Mightstone and Weakstone": {"id": "759406d7-44ae-4260-9ef5-3bb2c92f751a", "name": "Urza, Planeswalker", "manaCost": "", "cmc": 8, "colors": ["W", "U"], "colorIdentity": ["W", "U"], "keywords": [], "layout": "meld", "legality": "legal", "firstReleased": "2022-11-18", "typeLine": "Legendary Planeswalker — Urza", "oracleText": "You may activate the loyalty abilities of Urza twice each turn rather than only once.\n+2: Artifact, instant, and sorcery spells you cast this turn cost {2} less to cast. You gain 2 life.\n+1: Draw two cards, then discard a card.\n0: Create two 1/1 colorless Soldier artifact creature tokens.\n−3: Exile target nonland permanent.\n−10: Artifacts and planeswalkers you control gain indestructible until end of turn. Destroy all nonland permanents.", "loyalty": "7", "image": "https://cards.scryfall.io/normal/front/4/0/40a01679-3224-427e-bd1d-b797b0ab68b7.jpg?1783920022"} as unknown as Card,
  "Phyrexian Dragon Engine": {"id": "3989308a-4c0f-493a-b38f-cb4f5019dfe7", "name": "Mishra, Lost to Phyrexia", "manaCost": "", "cmc": 7, "colors": ["B", "R"], "colorIdentity": ["B", "R"], "keywords": [], "layout": "meld", "legality": "legal", "firstReleased": "2022-11-18", "typeLine": "Legendary Artifact Creature — Phyrexian Artificer", "oracleText": "Whenever Mishra enters or attacks, choose three —\n• Target opponent discards two cards.\n• Mishra deals 3 damage to any target.\n• Destroy target artifact or planeswalker.\n• Creatures you control gain menace and trample until end of turn.\n• Creatures you don't control get -1/-1 until end of turn.\n• Create two tapped Powerstone tokens.", "power": "9", "toughness": "9", "image": "https://cards.scryfall.io/normal/front/0/2/0220c1e9-07bc-44f0-b39e-ca345ec4ea28.jpg?1783920054"} as unknown as Card,
  "Fang, Fearless l'Cie": {"id": "14b839ef-80b1-4e7d-b2fd-38e973899cde", "name": "Ragnarok, Divine Deliverance", "manaCost": "", "cmc": 7, "colors": ["B", "G"], "colorIdentity": ["B", "G"], "keywords": ["Reach", "Vigilance", "Haste", "Trample", "Menace"], "layout": "meld", "legality": "legal", "firstReleased": "2025-06-13", "typeLine": "Legendary Creature — Beast Avatar", "oracleText": "Reach, vigilance, menace, trample, haste\nWhen Ragnarok dies, destroy target permanent and return target nonlegendary permanent card from your graveyard to the battlefield.", "power": "7", "toughness": "6", "image": "https://cards.scryfall.io/normal/front/0/1/01c5bafe-c995-4cef-90fb-7ccb95858511.jpg?1783906622"} as unknown as Card,
  "Midnight Scavengers": {"id": "6923cf6b-7d3e-4d95-abaf-1df1a04ac7c1", "name": "Chittering Host", "manaCost": "", "cmc": 7, "colors": [], "colorIdentity": ["B"], "keywords": ["Haste", "Menace"], "layout": "meld", "legality": "legal", "firstReleased": "2016-07-22", "typeLine": "Creature — Eldrazi Horror", "oracleText": "Haste\nMenace (This creature can't be blocked except by two or more creatures.)\nWhen this creature enters, other creatures you control get +1/+0 and gain menace until end of turn.", "power": "5", "toughness": "6", "image": "https://cards.scryfall.io/normal/front/6/0/607d82bd-13b1-499a-9005-0381e716013a.jpg?1783908142"} as unknown as Card,
};
const mateOf = (state: GameState, me: Permanent | undefined, name: string): Permanent | undefined => (me && !me.obj.token && !me.obj.isToken && me.obj.owner === me.controller ? state.battlefield.find((x) => x !== me && x.controller === me.controller && x.obj.owner === me.controller && !x.obj.token && !x.obj.isToken && !x.obj.faceDown && (x.obj.card.faces?.[0]?.name ?? x.obj.card.name) === name) : undefined);
/** Fonde ~ con la carta `name` (se tutt'e due sono tue): ritorna il permanente fuso. */
export function meld31(c: Ctx, name: string, atk = false): Permanent | undefined {
  const me = c.self, mate = mateOf(c.s, me, name);
  const card = FUSE[name];
  if (!me || !mate || !card) return undefined;
  const def = c.def(me.obj.id);
  const a = me.obj, b = mate.obj;
  removePermanent(c.s, me, 'exile'); removePermanent(c.s, mate, 'exile');
  const ex = c.pl().exile;
  // Se una delle due non finisce in esilio (un comandante) la fusione non riesce.
  if (!ex.includes(a) || !ex.includes(b)) return undefined;
  ex.splice(ex.indexOf(a), 1); ex.splice(ex.indexOf(b), 1);
  a.orig10 = a.card; a.card = card;
  ((st11(c.s).meld31 ??= {}) as Record<number, { o: CardObject; card: Card; a: CardObject }>)[a.id] = { o: b, card, a };
  const x = enterBattlefield(c.s, a, c.me);
  if (atk && def !== undefined) { x.tapped = true; attack29(c.s, c.me, c.src, x, def); }
  refreshAttachments(c.s);
  c.log(`${a.orig10?.name ?? ''} e ${b.card.name} si fondono in ${card.name}.`);
  return x;
}
LISTEN30.push((state, ev) => {
  if (ev.e !== 'leave' || ev.o === undefined) return;
  const zone = ev.f === 'exile' ? 'exile' : ev.f === 'hand' ? 'hand' : 'graveyard';
  const all = st11(state).meld31 as Record<number, { o: CardObject; card: Card; a: CardObject }> | undefined;
  const m = all?.[ev.o];
  if (!m) return;
  delete all![ev.o];
  const o = m.a;
  state.players[m.o.owner][zone].push(m.o);
  log(state, `${m.o.card.name} segue ${o.card.name} (${zone === 'graveyard' ? 'nel cimitero' : zone === 'exile' ? 'in esilio' : 'in mano'}).`, m.o.owner);
  if (zone === 'graveyard') for (const t of scriptFor(m.card).triggers) if (t.event === 'dies') pushStack(state, { id: state.nextId++, kind: 'trigger', source: { ...o, card: m.card }, controller: ev.p, effects: t.effects, text: t.text });
});
defineCond<{ n: string }>({ id: 'meld31', read: (c) => { const m = /^you both own and control ~ and an? (?:creature|artifact|land) named (.+)$/.exec(c); return m && FUSE[m[1]] ? { n: m[1] } : undefined; }, open: ({ state, perm, r }) => { return !!mateOf(state, findPerm(state, perm?.obj.id ?? -1), r.n); } });
const fondi = (name: string, atk = false) => P((c) => { meld31(c, name, atk); });
L('Gisela, the Broken Blade|At the beginning of your end step', `At the beginning of your end step, if you both own and control ~ and a creature named Bruna, the Fading Light, ${fondi('Bruna, the Fading Light')}`);
A('Hanweir Battlements|{3}{R}{R}', (c) => { meld31(c, 'Hanweir Garrison'); });
L('Titania, Voice of Gaea|At the beginning', `At the beginning of your upkeep, ${P((c) => { if (c.gy('land').length >= 4) meld31(c, 'Argoth, Sanctum of Nature'); })}`);
A('Urza, Lord Protector|{7}', (c) => { meld31(c, 'The Mightstone and Weakstone'); });
L('Mishra, Claimed by Gix|Whenever you attack', `Whenever you attack, ${P((c) => { const n = c.attackers(c.me).length; for (const p of c.opps) c.lose(n, p); c.gain(n); const e = mateOf(c.s, c.self, 'Phyrexian Dragon Engine'); if (c.self && e && c.attacks(c.self) && c.attacks(e)) meld31(c, 'Phyrexian Dragon Engine', true); })}`);
L("Vanille, Cheerful l'Cie|At the beginning", `At the beginning of your first main phase, ${P((c) => { if (mateOf(c.s, c.self, "Fang, Fearless l'Cie")) c.pay('p', '{3}{B}{G}', { txt: 'fondi Vanille e Fang?' }); else c.stop(); }, (c) => { if (c.paid('p')) meld31(c, "Fang, Fearless l'Cie"); })}`);
L('Graf Rats|At the beginning', `At the beginning of combat on your turn, ${P((c) => { meld31(c, 'Midnight Scavengers'); })}`);
export { FUSE as fuse31 };
void defineSentence29; void isType;
