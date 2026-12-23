/** Ondata 30, inneschi su sé stesse: macinare e scartare "this way", e altre singole carte. */
import { cmcOf, findPerm, isType, log, nm } from '../game.ts';
import { cap, count, group, number, nv, perms, player, setObj, word } from './w30-trigself-lib.ts';
import { NUMFX, ids, objOf, pls } from './w29-spells-run.ts';
import type { Num, Step } from './w29-spells-run.ts';
import { trule30, sentence } from './w29-spells.ts';
import { again, as, defineFx, fx } from './w30-trigself-read.ts';
import { cardsOf, permsOf, roll } from './w30-trigself-fx.ts';
import { defineCleared30 } from './w30-reg-trigself.ts';
import { log28 } from './turn-log.ts';
import { exiledBy29 } from './w29-triggers-lib.ts';

const X = -9999;
const eff = (o: object, x?: Num, pv = 'you'): Step => ({ op: 'effp', pv, e: [o as never], ...(x !== undefined && { x }) });
const pesca = (n: Num, pv = 'you') => eff({ kind: 'draw', n: X }, n, pv);

// ————— Ogni giocatore macina o scarta, e poi si guarda che cosa —————

trule30(/^(Each player|Each opponent|That player|They|Target player|Target opponent) mills? (\w+) cards?(?:, where X is (.+))?$/, (st, m) => {
  const pv = m[1] === 'They' ? st.ply : player(st, m[1], true);
  const n = m[3] ? (m[2] === 'X' ? number(st, m[3]) : undefined) : word(m[2]);
  if (!pv || n === undefined) return false;
  const v = nv(st);
  st.steps.push({ op: 'top', v, pv, n }, eff({ kind: 'mill', n: X }, n, pv));
  if (!/^Each/.test(m[1])) st.ply = pv;
  setObj(st, { v, one: false, kind: 'card' });
  st.way = { v, verb: 'milled' }; st.rest = v;
  return true;
});
trule30(/^Mill X cards, where X is (.+)$/, (st, m) => { const n = number(st, m[1]); if (n === undefined) return false; const v = nv(st); st.steps.push({ op: 'top', v, pv: 'you', n }, eff({ kind: 'mill', n: X }, n)); setObj(st, { v, one: false, kind: 'card' }); st.way = { v, verb: 'milled' }; st.rest = v; return true; });
trule30(/^(Each player|Each opponent) discards (a|two) cards?$/, (st, m) => {
  const pv = player(st, m[1], true);
  if (!pv) return false;
  const v = nv(st), one = nv(st), n = m[2] === 'a' ? 1 : 2;
  st.steps.push({ op: 'join', v, from: [] }, { op: 'forp', pv, as: 'pc', body: [{ op: 'zpick', v: one, z: 'hand', by: 'pc', pv: 'pc', g: { sp: '' }, min: n, max: n, worst: true, txt: 'quale carta scarti?' }, { op: 'join', v, from: [v, one] }] }, { op: 'disc', v });
  setObj(st, { v, one: false, kind: 'card' });
  st.way = { v, verb: 'discarded' };
  return true;
});
trule30(/^(Each player|Each opponent|That player) sacrifices (that many|X) (.+?)(?: of their choice)?(?:, where X is (.+))?$/, (st, m) => {
  const pv = player(st, m[1], true), n = m[4] ? number(st, m[4]) : m[2] === 'X' ? undefined : number(st, 'THATMANY');
  const g = group({ ...st, t30: undefined }, m[3]);
  if (!pv || n === undefined || !g) return false;
  const v = nv(st);
  st.steps.push({ op: 'let', v: 'quante', n }, { op: 'forp', pv, as: 'pc', body: [{ op: 'pick', v, by: 'pc', g: { ...g, pv: 'pc' }, min: { k: 'var', v: 'quante' }, max: { k: 'var', v: 'quante' }, harm: true, txt: 'cosa sacrifichi?' }, { op: 'sac', v }] });
  return true;
});

// ————— Parole diverse —————

again(/^(.+ don't untap during) their controllers' next untap steps$/, (m) => `${m[1]} their controller's next untap step`);
again(/^(Create|Put) twice that many (.+)$/, (m) => `${m[1]} X ${m[2]}, where X is twice THATMANY`);
again(/^Put \+1\/\+1 counters on that creature equal to its power$/, () => "Put X +1/+1 counters on that creature, where X is that creature's power");
again(/^(Return .+ to the battlefield) and attach ~ to it$/, () => undefined);
trule30(/^(Return .+ to the battlefield) and attach ~ to it$/, (st, m) => { if (!sentence(st, m[1]) || !st.obj?.one || st.obj.kind !== 'perm') return false; st.steps.push(fx('attach', { a: 'me', b: st.obj.v })); return true; });
trule30(/^If you have fewer than (\w+) cards in hand, draw cards equal to the difference$/, (st, m) => { const n = word(m[1]); if (typeof n !== 'number') return false; st.steps.push(fx('finoA', { a: String(n) })); return true; });
defineFx('finoA', (r, s) => { r.c.q.unshift(pesca(Math.max(0, Number(s.a) - r.state.players[r.player].hand.length))); });
trule30(/^You may attach one of them to (an? .+)$/, (st, m) => { if (!st.way || st.way.verb !== 'put') return false; const a = nv(st), w = st.way.v; const b = perms(st, `up to one ${m[1].replace(/^an? /, '')}`, false); if (!b) return false; st.steps.push({ op: 'pick', v: a, g: { sp: 'Equipment', of: w }, min: 0, max: 1 }, fx('attach', { a, b: b.v })); return true; });
NUMFX.piu = (r, n) => ids(r, n.v).length + Number(n.c);

// ————— Carte —————

as(/^choose target creature you control, then roll a d20\..+$/s, 'Choose target creature you control. §delina');
defineFx('delina', (r, s) => { const v = roll(r, 20); log(r.state, `${r.state.players[r.player].name} tira un d20: ${v}.`, r.player); r.c.q.unshift({ op: 'copy', v: s.v, n: 1, fl: ['nl'], out: 'sosia' }, fx('atk', { v: 'sosia' }), fx('fineComb', { v: 'sosia' }), ...(v >= 15 ? [{ op: 'may', t: [fx('delina', { v: s.v })], txt: 'tiri ancora il dado?' } as Step] : [])); });
defineFx('fineComb', (r, s) => { r.c.q.unshift(fx('later', { w: 'eoc', e: [{ kind: 'c9', id: 'pg29', s: JSON.stringify([{ op: 'move', v: s.v, to: 'exile' }]), m: 1 }] })); });
as(/^you may exile up to three other target creatures from the battlefield and\/or creature cards from graveyards\.$/, '§angelo');
defineFx('angelo', (r) => { r.c.q.unshift({ op: 'pick', v: 'cr', g: { sp: 'creature', ex: 'me' }, min: 0, max: 3, harm: true, tg: true, txt: 'quali creature esili (fino a tre in tutto)?' }, { op: 'zpick', v: 'ct', z: 'gy', pv: '*', g: { sp: 'creature' }, min: 0, max: { k: 'var', f: 'restano', v: 'cr' }, txt: 'quali carte creatura dai cimiteri?' }, { op: 'join', v: 'via', from: ['cr', 'ct'] }, { op: 'move', v: 'via', to: 'exile' }); });
NUMFX.restano = (r, n) => Math.max(0, 3 - ids(r, n.v).length);
as(/^you may discard your hand and draw cards equal to the damage dealt to target opponent this turn\.$/, 'Choose target opponent. §poggio');
defineFx('poggio', (r, s) => { const p = pls(r, s.p)[0]; const n = log28(r.state).ev.filter((e) => e.e === 'dmg' && e.to === undefined && e.q === p).reduce((t, e) => t + (e.n ?? 0), 0); r.c.q.unshift({ op: 'may', no: n <= r.state.players[r.player].hand.length, t: [fx('discHand'), pesca(n)], txt: `scarti la mano e peschi ${n} carte?` }); });
as(/^you may draw a card for each other creature you control that shares a creature type with it\. If you do, discard a card\.$/, '§littjara');
defineFx('littjara', (r) => { r.c.q.unshift({ op: 'sel', v: 'simili', g: { sp: 'creature', who: 'you', ex: 'me', same: ['ctype', 'me'] } }, { op: 'may', t: [pesca({ k: 'size', v: 'simili' }), eff({ kind: 'discard', n: 1 })], txt: 'peschi per ogni creatura che condivide un tipo, poi scarti una carta?' }); });
as(/^exile target creature card from your graveyard\. Create a tapped and attacking token that's a copy of that card, except it's a 3\/3 black Wraith with menace\. (.+)$/, "Exile target creature card from your graveyard. Create a tapped and attacking token that's a copy of that card, except it's a 3/3 black Wraith and it has menace. $1");
as(/^you may gain 1 life for each creature card in your graveyard\. If you do, exile ~ from your graveyard\.$/, '§pescatore');
defineFx('pescatore', (r) => { r.c.q.unshift({ op: 'may', t: [{ op: 'zsel', v: 'cc', z: 'gy', pv: 'you', g: { sp: 'creature' } }, eff({ kind: 'gainLife', n: X }, { k: 'size', v: 'cc' }), { op: 'move', v: 'me', to: 'exile' }], txt: 'guadagni 1 punto vita per ogni carta creatura nel tuo cimitero (e la esili)?' }); });
as(/^target opponent exiles the top card of their library, a card at random from their graveyard, and a card at random from their hand\. You may cast a spell from among cards exiled this way without paying its mana cost\.$/, 'Choose target opponent. §granchione');
defineFx('granchione', (r, s) => { r.c.p.chi = pls(r, s.p); r.c.q.unshift({ op: 'top', v: 'a1', pv: 'chi', n: 1 }, { op: 'zpick', v: 'a2', z: 'gy', pv: 'chi', g: { sp: '' }, min: 1, max: 1, rand: true }, { op: 'zpick', v: 'a3', z: 'hand', pv: 'chi', g: { sp: '' }, min: 1, max: 1, rand: true }, { op: 'join', v: 'tre', from: ['a1', 'a2', 'a3'] }, { op: 'move', v: 'tre', to: 'exile' }, { op: 'cast', v: 'tre', max: 1 }); });
as(/^look at the top X cards of your library, where X is its power\. You may put a permanent card with mana value X or less from among them onto the battlefield\. (.+)$/, "Look at the top X cards of your library, where X is ~'s power. You may put a permanent card with mana value less than or equal to ~'s power from among them onto the battlefield. $1");
as(/^look at the top X cards of your library, where X is ~'s power\. You may exile an instant or sorcery card with mana value X or less from among them\. Put the rest on the bottom of your library in a random order\. You may cast the exiled card without paying its mana cost\.$/, "Look at the top X cards of your library, where X is ~'s power. You may exile an instant or sorcery card with mana value less than or equal to ~'s power from among them. Put the rest on the bottom of your library in a random order. You may cast the exiled card without paying its mana cost.");
as(/^you may pay an amount of \{E\}\s+equal to target nonland permanent's mana value\. When you do, destroy that permanent\.$/, 'Choose target nonland permanent an opponent controls. §behemoth');
defineFx('behemoth', (r, s) => { const x = permsOf(r, s.v)[0]; if (!x) return; const n = cmcOf(x.obj); r.c.q.unshift({ op: 'may', can: [{ k: 'energy', n }], t: [fx('payE', { n }), { op: 'kill', v: s.v }], txt: `paghi ${n} energia per distruggere ${nm(r.state, x.obj)}?` } as unknown as Step); });
as(/^that player gains control of ~\. If they do, you draw that many cards, create that many tapped Treasure tokens, then lose that much life\.$/, '§kain');
defineFx('kain', (r) => { r.c.q.unshift(fx('steal', { v: 'me', pv: 'ev' }), pesca({ k: 'var', v: 'amt' }), { op: 'effp', pv: 'you', e: [{ kind: 'c9', id: 'tapTreasure18', n: 1 } as never], times: { k: 'var', v: 'amt' } }, eff({ kind: 'loseLife', n: X }, { k: 'var', v: 'amt' })); });
defineCleared30('Kain, Traitorous Dragoon', 'Loki, the Deceiver', 'Fear of Abduction');
as(/^you may choose a color\. If you do, Allies you control gain protection from the chosen color until end of turn\.$/, '§kabira');
defineFx('kabira', (r) => { r.c.q.unshift({ op: 'opt', v: 'colore', options: ['bianco', 'blu', 'nero', 'rosso', 'verde'], ai: -1, txt: 'protezione da quale colore?' }, fx('kabira2')); });
defineFx('kabira2', (r) => { const c = ({ W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' } as Record<string, string>)[r.c.s.colore]; r.c.q.unshift({ op: 'sel', v: 'alleati', g: { sp: 'Ally', who: 'you' } }, fx('pump', { v: 'alleati', kw: [`g19:Protection from ${c}`] })); });
as(/^reveal any number of Dragon cards from your hand\. When you do, ~ deals X plus 2 damage to any other target, where X is the number of cards revealed this way\.$/, '§tarkir. When you do, ~ deals X damage to any other target, where X is TARKIR.');
defineFx('tarkir', (r) => { r.c.n.tarkir = 2; r.c.q.unshift({ op: 'zpick', v: 'draghi', z: 'hand', pv: 'you', g: { sp: 'Dragon' }, min: 0, max: 99, txt: 'quali carte Drago riveli?' }, { op: 'let', v: 'tarkir', n: { k: 'size', v: 'draghi', plus: 2 } }); });
as(/^you may exile a card from your hand with a number of time counters on it equal to its mana value\. If it doesn't have suspend, it gains suspend\.$/, '§undici');
defineFx('undici', (r) => { r.c.q.unshift({ op: 'zpick', v: 'una', z: 'hand', pv: 'you', g: { sp: 'nonland' }, min: 0, max: 1, txt: 'quale carta esili in sospensione?' }, { op: 'move', v: 'una', to: 'exile' }, fx('sospendi', { v: 'una', n: { k: 'mv', v: 'una' } })); });
as(/^target opponent reveals cards from the top of their library until they reveal a historic permanent card\. You put that card onto the battlefield under your control and lose life equal to that permanent's mana value\. .+$/, 'Choose target opponent. §jhoira');
defineFx('jhoira', (r, s) => { r.c.p.chi = pls(r, s.p); const l = r.state.players[r.c.p.chi[0] ?? 0]?.library ?? []; const i = l.findIndex((o) => !isType(o, 'Instant') && !isType(o, 'Sorcery') && (isType(o, 'Artifact') || isType(o, 'Legendary') || /\bSaga\b/.test(o.card.typeLine))); r.c.o.una = i < 0 ? [] : [l[i].id]; r.c.o.altre = (i < 0 ? l : l.slice(0, i)).map((o) => o.id); r.c.q.unshift({ op: 'let', v: 'vm', n: { k: 'mv', v: 'una' } }, { op: 'move', v: 'una', to: 'bf', ctl: 'you' }, eff({ kind: 'loseLife', n: X }, { k: 'var', v: 'vm' }), { op: 'move', v: 'altre', to: 'bottom', rand: true }); });
as(/^for each card you've discarded this turn, create a token that's a copy of ~, except the token isn't legendary\. The tokens enter tapped and attacking\. Exile the tokens at the beginning of the next end step\.$/, '§laser');
defineFx('laser', (r) => { const n = log28(r.state).ev.filter((e) => e.e === 'discard' && e.p === r.player).length; if (n) r.c.q.unshift({ op: 'copy', v: 'me', n, fl: ['nl'], out: 'copie' }, fx('atk', { v: 'copie' }), { op: 'end', v: 'copie', act: 'exile' }); });
as(/^each opponent faces a villainous choice — That opponent discards all the cards in their hand, then draws that many cards minus one, or ~ deals damage to that player equal to the number of cards in their hand\.$/, '§sycorax');
defineFx('sycorax', (r) => { r.c.q.unshift({ op: 'pset', out: 'opps', w: 'opp' }, { op: 'forp', pv: 'opps', as: 'pc', body: [{ op: 'let', v: 'mano', n: { k: 'hand', pv: 'pc' } }, { op: 'opt', v: 'vill', by: 'pc', options: ['scarta la mano e pesca altrettante carte meno una', 'subisci danni pari alle carte in mano'], ai: 0, txt: 'scelta malvagia:' }, { op: 'if', c: { k: 'cmp', a: { k: 'var', v: 'vill' }, op: '=', b: 0 }, t: [fx('discHand', { pv: 'pc' }), pesca({ k: 'var', v: 'mano', plus: -1 }, 'pc')], e: [{ op: 'dmg', pv: 'pc', n: { k: 'var', v: 'mano' } }] }] }); });
as(/^you may sacrifice it\. If you do, that player discards a card for each poison counter they have\.$/, '§spettro');
defineFx('spettro', (r) => { const n = r.state.players[pls(r, 'ev')[0] ?? 0]?.poison ?? 0; r.c.q.unshift({ op: 'may', no: n < 2, t: [fx('sacv', { v: 'me' }), eff({ kind: 'discard', n: X }, n, 'ev')], txt: `la sacrifichi per far scartare ${n} carte?` }); });
as(/^you may exile it and put three time counters on it\. If you do, exile up to one target creature and put three time counters on it\. Each card exiled this way that doesn't have suspend gains suspend\.$/, '§portiere');
defineFx('portiere', (r) => { r.c.q.unshift({ op: 'may', t: [{ op: 'pick', v: 'altra', g: { sp: 'creature' }, min: 0, max: 1, harm: true, tg: true }, { op: 'move', v: 'altra', to: 'exile' }, { op: 'move', v: 'me', to: 'exile' }, fx('sospendi', { v: 'me', n: 3 }), fx('sospendi', { v: 'altra', n: 3 })], txt: 'la esili con tre segnalini tempo?' }); });
as(/^return target creature card with mana value less than or equal to ~'s power from your graveyard to the battlefield\. If a Hero enters this way, it enters with an additional \+1\/\+1 counter on it\.$/, "Return target creature card with mana value less than or equal to ~'s power from your graveyard to the battlefield. §eroe");
defineFx('eroe', (r, s) => { r.c.q.unshift({ op: 'if', c: { k: 'some', v: s.v, g: { sp: 'Hero' } }, t: [{ op: 'ctr', v: s.v, n: 1 }] }); });
as(/^any number of target opponents each discard a card\. For each of those opponents who didn't discard a card with mana value 4 or greater, draw a card\.$/, '§predone');
defineFx('predone', (r) => { r.c.q.unshift({ op: 'ppick', out: 'chi', w: 'opp', harm: true, min: 0, max: 9 }, { op: 'let', v: 'n0', n: 0 }, { op: 'forp', pv: 'chi', as: 'pc', body: [{ op: 'zpick', v: 'sc', z: 'hand', by: 'pc', pv: 'pc', g: { sp: '' }, min: 1, max: 1, worst: true, txt: 'quale carta scarti?' }, { op: 'disc', v: 'sc' }, { op: 'if', c: { k: 'some', v: 'sc', g: { sp: '', q: [['mv', '>=', 4]] } }, t: [], e: [{ op: 'let', v: 'n0', n: { k: 'var', v: 'n0', plus: 1 } }] }] }, pesca({ k: 'var', v: 'n0' })); });
as(/^target opponent chooses a permanent they control at random and sacrifices it\. If a nonland permanent is sacrificed this way, repeat this process\.$/, 'Choose target opponent. §discordia');
defineFx('discordia', (r, s) => { r.c.p.chi = pls(r, s.p ?? 'chi'); r.c.q.unshift({ op: 'sel', v: 'suoi', g: { sp: '', pv: 'chi' } }, fx('rand', { v: 'uno', from: 'suoi' }), { op: 'let', v: 'ancora', n: 0 }, { op: 'if', c: { k: 'some', v: 'uno', g: { sp: 'nonland permanent' } }, t: [{ op: 'let', v: 'ancora', n: 1 }] }, { op: 'sac', v: 'uno' }, { op: 'if', c: { k: 'cmp', a: { k: 'var', v: 'ancora' }, op: '=', b: 1 }, t: [fx('discordia', { p: 'chi' })] }); });
as(/^target player shuffles any number of target cards from their graveyard into their library\.$/, 'Choose target player. §sciamano');
defineFx('sciamano', (r, s) => { r.c.p.chi = pls(r, s.p); r.c.q.unshift({ op: 'zpick', v: 'via', z: 'gy', pv: 'chi', g: { sp: '' }, min: 0, max: 99 }, { op: 'move', v: 'via', to: 'bottom' }, { op: 'shuf', pv: 'chi' }); });
as(/^target opponent looks at the top three cards of your library and separates them into a face-down pile and a face-up pile\. Put one pile into your hand and the other into your graveyard\.$/, 'Look at the top three cards of your library. An opponent separates those cards into two piles. Put one pile into your hand and the other into your graveyard.');
as(/^you may search your library for a basic land card, reveal it, then shuffle and put that card on top\. If you control a Dragon, put that card onto the battlefield tapped instead\.$/, '§sentinella');
defineFx('sentinella', (r) => { const d = r.state.battlefield.some((x) => x.controller === r.player && /\bDragon\b/.test(x.obj.card.typeLine)); r.c.q.unshift({ op: 'may', t: [{ op: 'zpick', v: 'una', z: 'lib', pv: 'you', g: { sp: 'basic land' }, min: 0, max: 1 }, { op: 'shuf', pv: 'you' }, d ? { op: 'move', v: 'una', to: 'bf', ctl: 'you', tap: true } : { op: 'move', v: 'una', to: 'top' }], txt: 'cerchi una terra base?' }); });
as(/^choose a suspended card you own and remove that many time counters from it\.$/, '§amy');
defineFx('amy', (r) => { r.c.o.sosp = (r.state.suspended ?? []).filter((x) => x.player === r.player && x.time > 0).map((x) => x.obj); r.c.q.unshift({ op: 'zpick', v: 'una', z: 'exile', pv: 'you', g: { sp: '', of: 'sosp' }, min: 1, max: 1, txt: 'da quale carta sospesa togli i segnalini?' }, fx('amy2')); });
defineFx('amy2', (r) => { const s = (r.state.suspended ?? []).find((x) => x.obj === ids(r, 'una')[0]), n = r.c.n.amt ?? 0; if (!s || n <= 0) return; s.time -= n; log(r.state, `${objOf(r, s.obj)?.card.name}: restano ${Math.max(0, s.time)} segnalini tempo.`, r.player); if (s.time <= 0) { r.state.suspended = r.state.suspended!.filter((x) => x !== s); r.c.q.unshift({ op: 'cast', v: 'una', max: 1 }); } });
as(/^up to one target player mills cards equal to ~'s power\.$/, "Choose target player. That player mills X cards, where X is ~'s power.");
as(/^you may put a \+1\/\+1 counter on .+ instead\.$/, () => undefined);
as(/^put each card exiled with it into its owner's hand\.$/, 'Return the exiled cards to their owners\' hands.');
void cap; void count; void perms; void findPerm; void cardsOf; void exiledBy29;
