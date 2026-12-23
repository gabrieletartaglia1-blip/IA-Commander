/** Ondata 30, inneschi su sé stesse: sospendere, complottare, abilità in pila, monete e altre singole carte. */
import { bag, cantBeCountered, counterItem, enterBattlefield, findPerm, isCreature, isLand, log, nm, refreshAttachments, st11 } from '../game.ts';
import { cap, group, nv, player, setObj, word } from './w30-trigself-lib.ts';
import { addTgt } from './w29-spells-read.ts';
import { ids, num, pls } from './w29-spells-run.ts';
import type { Step } from './w29-spells-run.ts';
import { trule30, sentence } from './w29-spells.ts';
import { again, as, defineFx, fx } from './w30-trigself-read.ts';
import { cardsOf, permsOf } from './w30-trigself-fx.ts';
import { addLasting29 } from './w29-triggers-lib.ts';
import { log28 } from './turn-log.ts';
import { addPlusCounters } from './counters.ts';

// ————— Sospendere e complottare —————

/** Una carta in esilio con N segnalini tempo: a ogni mantenimento del proprietario ne perde uno, all'ultimo si lancia. */
defineFx('sospendi', (r, s) => { const n = num(r, s.n); if (n > 0) for (const o of cardsOf(r, s.v)) if (r.state.players[o.owner].exile.includes(o) && !isLand(o)) { (r.state.suspended ??= []).push({ player: o.owner, obj: o.id, time: n }); log(r.state, `${o.card.name} è sospesa con ${n} segnalini tempo.`, o.owner); } });
trule30(/^Exile (it|~|that card) with (\w+) time counters on it(?: and it gains suspend)?$/, (st, m) => {
  const n = word(m[2]);
  const v = m[1] === 'that card' ? st.card?.v : st.obj?.v === 'me' || m[1] === '~' ? 'me' : undefined;
  if (typeof n !== 'number' || !v) return false;
  st.steps.push({ op: 'move', v, to: 'exile' }, fx('sospendi', { v, n }));
  return true;
});
trule30(/^Put (\w+) time counters on that card$/, (st, m) => { const n = word(m[1]); if (typeof n !== 'number' || !st.card?.one || st.way?.verb !== 'exiled') return false; st.steps.push(fx('sospendi', { v: st.card.v, n })); return true; });
trule30(/^If it doesn't have suspend, it gains suspend$/, (st) => st.steps.some((x) => (x.op as string) === 'fx:sospendi'));
defineFx('complotta', (r, s) => { for (const o of cardsOf(r, s.v)) if (r.state.players[o.owner].exile.includes(o)) { (r.state.plotted ??= []).push({ player: o.owner, obj: o.id, turn: r.state.turn }); log(r.state, `${o.card.name} è complottata.`, o.owner); } });
trule30(/^(?:It|That card) becomes plotted$/, (st) => { if (st.way?.verb !== 'exiled') return false; st.steps.push(fx('complotta', { v: st.way.v })); return true; });

// ————— Magie e abilità in pila —————

trule30(/^Counter (?:up to one )?target (activated or triggered ability|activated ability|triggered ability|(?:instant spell, sorcery spell|spell), activated ability, or triggered ability)$/, (st, m) => {
  if (st.nested || /^(?:activated|triggered) ability$/.test(m[1])) return false;
  const v = addTgt(st, { sp: { sp: /instant/.test(m[1]) ? 'instant or sorcery' : /^spell/.test(m[1]) ? '' : 'instant creature land', ab: true } }, 'spell', false);
  setObj(st, { v, one: true, kind: 'spell' });
  st.steps.push(fx('fonte', { v }), { op: 'ctrspell', v });
  st.way = { v: 'ctd', verb: 'countered' };
  return true;
});
defineFx('fonte', (r, s) => { const it = r.state.stack.find((x) => x.id === r.c.n[`st:${s.v}`]); r.c.o.fonte = it && it.kind !== 'spell' ? [it.source.id] : []; });
trule30(/^If an ability of (?:an artifact, creature, or planeswalker|a permanent) is countered this way, that permanent loses all abilities for as long as ~ remains on the battlefield$/, (st) => { if (!st.steps.some((x) => (x.op as string) === 'fx:fonte')) return false; st.steps.push(fx('muta')); return true; });
defineFx('muta', (r) => { if (!findPerm(r.state, r.source.id) || !ids(r, 'ctd').length) return; for (const x of permsOf(r, 'fonte')) addLasting29(r.state, { id: x.obj.id, d: { k: 'src', p: r.player, t: r.state.turn, src: r.source.id }, blank: true }); refreshAttachments(r.state); });
as(/^counter all abilities your opponents control\.$/, '§silenzio');
defineFx('silenzio', (r) => { for (const it of [...r.state.stack]) if (it.kind !== 'spell' && !it.choice && it.controller !== r.player) counterItem(r.state, it); });
as(/^counter that spell unless its controller discards a card\.$/, '§smasher');
defineFx('smasher', (r) => {
  const it = r.state.stack.find((x) => x.id === r.item?.tgtItem21);
  if (!it) return;
  r.c.n['st:lei'] = it.id; r.c.p.lui = [it.controller];
  const neg: Step[] = [{ op: 'ctrspell', v: 'lei' }];
  if (cantBeCountered(r.state, it)) return;
  r.c.q.unshift({ op: 'may', by: 'lui', can: [{ k: 'card', z: 'hand', g: { sp: '' }, n: 1 }], t: [{ op: 'zpick', v: 'sc', z: 'hand', by: 'lui', pv: 'lui', g: { sp: '' }, min: 1, max: 1, worst: true }, { op: 'disc', v: 'sc' }], e: neg, txt: 'scarti una carta per salvare la magia?' } as unknown as Step);
});

// ————— Saltare il combattimento —————

defineFx('saltaC', (r, s) => { const m = (st11(r.state).noCombat30 ??= {}) as Record<number, number>; for (const p of pls(r, s.pv)) { m[p] = (m[p] ?? 0) + 1; log(r.state, `${r.state.players[p].name} salterà la prossima fase di combattimento.`, p); } });
trule30(/^(That player|Target opponent|Target player) skips their next combat phase$/, (st, m) => { const pv = player(st, m[1], true); if (!pv) return false; st.steps.push(fx('saltaC', { pv })); return true; });

// ————— La carta esiliata si gira —————

trule30(/^[Tt]urn the exiled card face up$/, (st) => { const v = nv(st); st.steps.push(fx('exw', { v })); setObj(st, { v, one: true, kind: 'card' }); st.way = { v, verb: 'revealed' }; return true; });
again(/^(.+ cards?) that have mana value (\d+)(.*)$/, (m) => `${m[1]} with mana value ${m[2]}${m[3]}`);
trule30(/^(?:Then )?[Pp]ut (?:all|the) (?:revealed cards|exiled cards|cards exiled this way|cards revealed this way) (?:not cast|that weren't cast|not put onto the battlefield|that weren't put onto the battlefield)(?: this way)? on the bottom of (?:your|their) library in a random order$/, (st) => {
  if (!st.shown || !st.way) return false;
  const v = nv(st);
  st.steps.push({ op: 'filt', v, from: st.shown, not: st.way.v }, { op: 'move', v, to: 'bottom', rand: true });
  return true;
});

// ————— Carte —————

/** Un'azione facoltativa di ogni giocatore, in ordine di turno; `fatto` conta chi ha accettato. */
const ognuno = (w: 'all' | 'opp', txt: string, can: object[], t: Step[], fine: Step[]): Step[] => [{ op: 'let', v: 'fatto', n: 0 }, { op: 'pset', out: 'chi', w }, { op: 'forp', pv: 'chi', as: 'pc', body: [{ op: 'if', c: { k: 'cmp', a: { k: 'var', v: 'fatto' }, op: '=', b: 0 }, t: [{ op: 'may', by: 'pc', can, t: [...t, { op: 'let', v: 'fatto', n: 1 }], txt } as unknown as Step] }] }, { op: 'if', c: { k: 'cmp', a: { k: 'var', v: 'fatto' }, op: '>', b: 0 }, t: fine }];
as(/^any player may sacrifice a land of their choice\. If a player does, put ~ on top of its owner's library\.$/, '§wurm');
defineFx('wurm', (r) => { r.c.q.unshift(...ognuno('all', `sacrifichi una terra per rimettere ${r.source.card.name} in cima al grimorio?`, [{ k: 'sac', g: { sp: 'land' }, n: 1 }], [{ op: 'pick', v: 'terra', by: 'pc', g: { sp: 'land', pv: 'pc' }, min: 1, max: 1, harm: true }, { op: 'sac', v: 'terra' }], [{ op: 'move', v: 'me', to: 'top' }])); });
as(/^any opponent may have it deal (\d+) damage to them\. If a player does, sacrifice ~\.$/, '§diavolo $1');
defineFx('diavolo', (r, s) => { r.c.q.unshift({ op: 'punish', n: Number(s.a), who: 'opp' }, { op: 'if', c: { k: 'cmp', a: { k: 'var', v: 'done' }, op: '=', b: 1 }, t: [{ op: 'sac', v: 'me' }] }); });
as(/^any player may exile a card from their graveyard\. If a player does, ~ assigns no combat damage this turn\.$/, '§ratti');
defineFx('ratti', (r) => { r.c.q.unshift(...ognuno('all', 'esili una carta dal tuo cimitero per annullarne il danno?', [{ k: 'card', z: 'gy', g: { sp: '' }, n: 1 }], [{ op: 'zpick', v: 'c1', z: 'gy', by: 'pc', pv: 'pc', g: { sp: '' }, min: 1, max: 1, worst: true }, { op: 'move', v: 'c1', to: 'exile' }], [{ op: 'effp', pv: 'you', e: [{ kind: 'c9', id: 'noCd20' } as never] }])); });
as(/^each player flips a coin\. Each player whose coin comes up tails sacrifices a creature of their choice\.$/, '§assassino');
defineFx('assassino', (r) => { r.c.q.unshift({ op: 'pset', out: 'tutti', w: 'all' }, fx('monete', { pv: 'tutti' }), { op: 'forp', pv: 'croce', as: 'pc', body: [{ op: 'pick', v: 'via', by: 'pc', g: { sp: 'creature', pv: 'pc' }, min: 1, max: 1, harm: true }, { op: 'sac', v: 'via' }] }); });
as(/^flip a coin for each opponent you have\. For each flip you win, draw a card\. For each flip you lose, ~ deals 3 damage to that player\.$/, '§vortice');
defineFx('vortice', (r) => { r.c.q.unshift({ op: 'pset', out: 'opps', w: 'opp' }, fx('monete', { pv: 'opps' }), fx('pesca', { n: { k: 'psize', pv: 'testa' } }), { op: 'dmg', pv: 'croce', n: 3 }); });
as(/^flip a coin for each creature that isn't a Demon, Devil, or Imp\. Destroy each creature whose coin comes up tails\.$/, "Flip a coin for each creature that isn't a Demon, Devil, or Imp. §distruggiCroce");
defineFx('distruggiCroce', (r) => { r.c.q.unshift({ op: 'kill', v: 'croce' }); });
as(/^each opponent mills X cards\. Put all creature cards milled this way onto the battlefield face down under your control\. They're 2\/2 Cyberman artifact creatures\.$/, 'Each opponent mills X cards. §cyber');
as(/^put the top two cards of that player's library onto the battlefield face down under your control\. They're 2\/2 Cyberman artifact creatures\.$/, '§cybernave');
defineFx('cybernave', (r) => { r.c.q.unshift({ op: 'top', v: 'cime', pv: 'ev', n: 2 }, fx('cyberGo', { v: 'cime' })); });
defineFx('cyber', (r) => { const ev = log28(r.state).ev; const mill = new Set(ev.filter((e) => e.e === 'mill').map((e) => e.o)); r.c.o.cime = r.state.players.flatMap((q) => (q.id === r.player ? [] : q.graveyard.slice(-r.c.x || q.graveyard.length))).filter((o) => /\bCreature\b/.test(o.card.typeLine) && (mill.size === 0 || mill.has(o.id))).map((o) => o.id); if (r.c.x > 0) r.c.q.unshift(fx('cyberGo', { v: 'cime' })); });
defineFx('cyberGo', (r, s) => { for (const o of cardsOf(r, s.v)) { const q = r.state.players[o.owner]; for (const z of [q.library, q.graveyard]) if (z.includes(o)) z.splice(z.indexOf(o), 1); o.faceDown = true; o.token = { power: 2, toughness: 2, colors: [], keywords: [] }; bag(o).cyber30 = true; enterBattlefield(r.state, o, r.player); log(r.state, 'Una carta entra a faccia in giù come Cyberman 2/2.', r.player); } });
as(/^each player returns to the battlefield all cards they own exiled with it\.$/, '§parallasse');
defineFx('parallasse', (r) => { r.c.q.unshift(fx('exw', { v: 'sue' }), { op: 'move', v: 'sue', to: 'bf' }); });
as(/^return it to the battlefield tapped under its owner's control at the beginning of their next upkeep\.$/, '§titanofito');
defineFx('titanofito', (r) => { r.c.p.suo = [r.source.owner]; r.c.q.unshift(fx('later', { w: 'myUpkeep', pv: 'suo', e: [{ kind: 'c9', id: 'pg29', s: JSON.stringify([{ op: 'move', v: 'me', to: 'bf', tap: true }]), m: 1 }] })); });
as(/^exile up to two target cards from a single graveyard\. If at least one creature card was exiled this way, each opponent loses 2 life and you gain 2 life\.$/, '§zombi>cards. If a creature card was exiled this way, each opponent loses 2 life and you gain 2 life.');
defineFx('zombi', (r) => { r.c.q.unshift({ op: 'ppick', out: 'cimitero', w: 'all', harm: true }, { op: 'zpick', v: 'zombi', z: 'gy', pv: 'cimitero', g: { sp: '' }, min: 0, max: 2 }, { op: 'move', v: 'zombi', to: 'exile' }); });
as(/^you may remove any number of \+1\/\+1 counters from among creatures you control\. If you do, put twice that many \+1\/\+1 counters on ~\.$/, '§raduna 2');
as(/^move any number of \+1\/\+1 counters from other permanents you control onto ~\.$/, '§raduna 1');
defineFx('raduna', (r, s) => { r.c.q.unshift(fx('conCtr', { v: 'con', g: { sp: '', who: 'you', ex: 'me' }, k: '+1/+1' }), { op: 'pick', v: 'da', g: { sp: '', of: 'con' }, min: 0, max: 99, txt: 'da quali togli i segnalini +1/+1?' }, fx('raduna2', { n: Number(s.a) })); });
defineFx('raduna2', (r, s) => { const me = findPerm(r.state, r.source.id); if (!me) return; let n = 0; for (const x of permsOf(r, 'da')) if ((x.counters ?? 0) > 0) { n += x.counters!; x.counters = 0; } if (n) { addPlusCounters(r.state, me, n * s.n); log(r.state, `${nm(r.state, me.obj)} riceve ${n * s.n} segnalini +1/+1.`, r.player); } refreshAttachments(r.state); });
as(/^you may reveal X black cards in your hand\. If you do, target creature gets -X\/-X until end of turn\.$/, 'You may reveal any number of black cards in your hand. If you do, target creature gets -X/-X until end of turn, where X is THATMANY.');
as(/^you may reveal a Dinosaur card from your hand\. If you do or if you control another Dinosaur, you gain 3 life\.$/, '§corazzato');
defineFx('corazzato', (r) => { const ha = r.state.players[r.player].hand.some((o) => /\bDinosaur\b/.test(o.card.typeLine)); const altro = r.state.battlefield.some((x) => x.controller === r.player && x.obj.id !== r.source.id && isCreature(x.obj) && /\bDinosaur\b/.test(x.obj.card.typeLine)); const g: Step = { op: 'effp', pv: 'you', e: [{ kind: 'gainLife', n: 3 } as never] }; if (altro) r.c.q.unshift(g); else if (ha) r.c.q.unshift({ op: 'may', t: [g], txt: 'riveli una carta Dinosauro?' }); });
as(/^it deals X damage divided as you choose among up to X target creatures, where X is its power\. Each of those creatures deals damage equal to its power to ~\.$/, "~ deals X damage divided as you choose among any number of target creatures, where X is ~'s power. Each of those creatures deals damage equal to its power to ~.");
as(/^exile the top seven cards of your library face down\.$/, 'Exile the top seven cards of your library.');
as(/^you may cast Dinosaur spells .+$/, () => undefined);
as(/^exile cards from the top of your library until you exile X permanent cards, where X is the number of times ~ has mutated\. Put those permanent cards onto the battlefield\.$/, '§starrix');
defineFx('starrix', (r) => { r.c.q.unshift({ op: 'until', v: 'trovate', rest: 'altre', pv: 'you', g: { sp: 'permanent' }, n: { k: 'var', f: 'mutate' } }, { op: 'move', v: 'altre', to: 'exile' }, { op: 'move', v: 'trovate', to: 'bf', ctl: 'you' }); });
as(/^exile cards from the top of your library until you exile a nonland permanent card\. Put that card onto the battlefield or into your hand\.$/, '§illuna');
defineFx('illuna', (r) => { r.c.q.unshift({ op: 'until', v: 'una', rest: 'altre', pv: 'you', g: { sp: 'nonland permanent' }, n: 1 }, { op: 'move', v: 'altre', to: 'exile' }, { op: 'opt', v: 'dove', options: ['sul campo di battaglia', 'in mano'], ai: 0, txt: 'dove la metti?' }, { op: 'if', c: { k: 'cmp', a: { k: 'var', v: 'dove' }, op: '=', b: 0 }, t: [{ op: 'move', v: 'una', to: 'bf', ctl: 'you' }], e: [{ op: 'move', v: 'una', to: 'hand' }] }); });
as(/^reveal cards from the top of your library until you reveal X permanent cards, where X is the number of colors among permanents you control\. Put any number of those permanent cards onto the battlefield, then put the rest of the revealed cards on the bottom of your library in a random order\.$/, '§aurora');
defineFx('aurora', (r) => { r.c.q.unshift({ op: 'sel', v: 'mie', g: { sp: '', who: 'you' } }, { op: 'until', v: 'trovate', rest: 'altre', pv: 'you', g: { sp: 'permanent' }, n: { k: 'colors', v: 'mie' } }, { op: 'zpick', v: 'messe', z: 'lib', pv: 'you', g: { sp: '', of: 'trovate' }, min: 0, max: 99 }, { op: 'join', v: 'tutte', from: ['trovate', 'altre'] }, { op: 'filt', v: 'resto', from: 'tutte', not: 'messe' }, { op: 'move', v: 'messe', to: 'bf', ctl: 'you' }, { op: 'move', v: 'resto', to: 'bottom', rand: true }); });
as(/^that player reveals cards from the top of their library until they reveal four land cards, then puts those cards into their graveyard\.$/, '§mirko ev');
as(/^target player reveals cards from the top of their library until they reveal a land card, then puts those cards into their graveyard\.$/, 'Choose target player. §mirko');
defineFx('mirko', (r, s) => { r.c.q.unshift({ op: 'until', v: 'terre', rest: 'altre', pv: s.a ?? s.p, g: { sp: 'land' }, n: s.a ? 4 : 1 }, { op: 'join', v: 'tutte', from: ['terre', 'altre'] }, { op: 'move', v: 'tutte', to: 'gy' }); });
as(/^target opponent exiles a nontoken creature they control, then they exile a nonland card from their graveyard\.$/, () => undefined);
as(/^you draw a card and you lose 1 life\.$/, 'You draw a card. You lose 1 life.');
as(/^put a number of \+1\/\+1 counters equal to its power on each creature you control named ~\.$/, () => undefined);
as(/^exile the top card of your library\. If you've .+$/, (m) => cap(m[0]));
as(/^each player reveals the top card of their library\. If .+$/, () => undefined);
as(/^exile target creature that player controls\. .+$/, () => undefined);
as(/^each opponent exiles cards from the top of their library until they exile a nonland card\.$/, '§krang');
defineFx('krang', (r) => { r.c.q.unshift({ op: 'pset', out: 'opps', w: 'opp' }, { op: 'forp', pv: 'opps', as: 'pc', body: [{ op: 'until', v: 'una', rest: 'altre', pv: 'pc', g: { sp: 'nonland' }, n: 1 }, { op: 'join', v: 'tutte', from: ['una', 'altre'] }, { op: 'move', v: 'tutte', to: 'exile' }] }); });
as(/^create a (\d+)\/(\d+) (.+?) token\. If (.+?), instead create (?:two|three) .+$/, () => undefined);
as(/^destroy each creature that doesn't .+$/, () => undefined);
as(/^exile the top five cards of your library\. You may cast an artifact spell from among them this turn\. If you do, it has affinity for artifacts\.$/, () => undefined);
as(/^search your library for up to X basic land cards, where X is the number of Shrines you control\. Put those cards onto the battlefield tapped, then shuffle\.$/, '§terreX');
defineFx('terreX', (r) => { const n = r.state.battlefield.filter((x) => x.controller === r.player && /\bShrine\b/.test(x.obj.card.typeLine)).length; r.c.q.unshift({ op: 'zpick', v: 'base', z: 'lib', pv: 'you', g: { sp: 'basic land' }, min: 0, max: n }, { op: 'move', v: 'base', to: 'bf', ctl: 'you', tap: true }, { op: 'shuf', pv: 'you' }); });
as(/^search your library for up to five land cards that have different names, exile them, then shuffle\.$/, '§viaggio');
defineFx('viaggio', (r) => { r.c.q.unshift({ op: 'zpick', v: 'terre', z: 'lib', pv: 'you', g: { sp: 'land' }, min: 0, max: 5, dif: true }, { op: 'move', v: 'terre', to: 'exile' }, { op: 'shuf', pv: 'you' }); });
as(/^you sacrifice .+$/, () => undefined);
as(/^each player discards a card\. Then you draw a card for each card type among cards discarded this way\.$/, 'Each player discards a card. Then draw X cards, where X is the number of card types among cards discarded this way.');
as(/^look at the top card of each opponent's library and exile those cards face down\.$/, "Exile the top card of each opponent's library.");
as(/^exile the top card of your library face down\.$/, 'Exile the top card of your library.');
as(/^exile the top two cards of your library face down\.$/, 'Exile the top two cards of your library.');
as(/^exile a card from the top of your library face down for each opponent you have\.$/, 'Exile the top X cards of your library, where X is the number of opponents you have.');
as(/^that player exiles a card from their hand face down\.$/, 'That player exiles a card from their hand.');
as(/^look at the top four cards of your library, exile one face down, then put the rest on the bottom of your library in any order\.$/, 'Look at the top four cards of your library. Exile one of them face down. Put the rest on the bottom of your library in any order.');


void sentence; void group;
