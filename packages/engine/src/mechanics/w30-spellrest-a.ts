/** Ondata 30, spellrest: carte singole, prima parte (le più giocate). Vedi w30-spellrest-lib.ts. */
import { cmcOf, colorsOf, creaturesOf, hasSubtype, isCreature, isType, log, permValue0, power, st11 } from '../game.ts';
import { anyObj, ids, pls } from './w29-spells-run.ts';
import type { CardObject } from '../types.ts';
import { anyT, campo, turno, askPerms, askType, suo, typesIn, uno } from './w30-spellrest-ops.ts';
import { P, PL, PM, all, among, as, bounceSelf, cmp, ef, emb, exself, filt, fore, forp, iff, join, later, let_, may, mv, next, no, opp, pick, run, say, sel, shuf, some, to, top, tuck, zp, zs } from './w30-spellrest-lib.ts';

const x = 'x';
const NOMI: Record<string, string> = { Artifact: 'artefatto', Creature: 'creatura', Enchantment: 'incantesimo', Planeswalker: 'planeswalker', Land: 'terra' };
P('Crackle with Power', anyT('b', x), { op: 'dmg', v: 'b', pv: 'b', n: { k: 'x', mul: 5 } });
P("Ezuri's Predation", sel('a', "creature you don't control"), fore('a', ef('Create a 4/4 green Phyrexian Beast creature token', { out: 'b' }), join('bs', 'bs', 'b'), { op: 'fight', a: 'b', b: 'it' }));
P('Wheel of Misfortune', all(), forp('tutti', { op: 'numopt', v: 'k', by: 'pc', max: 20, txt: 'scegli in segreto un numero (0 o più).', ai: 'min' }, run((r) => {
  const p = pls(r, 'pc')[0], q = r.state.players[p];
  // L'IA sceglie in base alla mano e ai punti vita.
  const n = q.isHuman ? r.c.n.k : q.hand.length <= 3 ? Math.min(8, Math.floor(q.life / 6)) + ((r.state.nextId + p) % 3) : 0;
  (r.c.p[`num:${n}`] ??= []).push(p);
  r.c.o.nums = [...(r.c.o.nums ?? []), n];
})), run((r) => {
  const ns = r.c.o.nums ?? [], hi = Math.max(...ns), lo = Math.min(...ns);
  for (const n of [...new Set(ns)].sort((a, b) => a - b)) log(r.state, `${r.c.p[`num:${n}`].map((p) => r.state.players[p].name).join(', ')}: ${n}.`, r.player);
  r.c.n.hi = hi;
  r.c.p.alti = r.c.p[`num:${hi}`];
  r.c.p.ruota = pls(r, 'tutti').filter((p) => !r.c.p[`num:${lo}`].includes(p));
}), { op: 'dmg', pv: 'alti', n: 'var:hi' }, ef('Discard your hand', { pv: 'ruota' }), ef('Draw seven cards', { pv: 'ruota' }));
P('Full Throttle', ef([{ kind: 'c9', id: 'extraCombat11' }, { kind: 'c9', id: 'extraCombat11' }] as never), emb('At the beginning of each combat, untap all creatures that attacked this turn.'));
P('Scapeshift', pick('t', 'land you control', [0, 999], { txt: 'quali terre sacrifichi?' }), let_('k', 'size:t'), { op: 'sac', v: 't' }, zp('l', 'lib', 'land card', [0, 'var:k']), mv('l', 'bf', { tap: true }), shuf());
P('Peer into the Abyss', 'Choose target player', let_('c', 0), run((r) => { const p = pls(r, 'p0')[0]; if (p === undefined) return; r.c.n.c = Math.ceil(r.state.players[p].library.length / 2); r.c.n.l = Math.ceil(Math.max(0, r.state.players[p].life) / 2); }), ef('Draw X cards', { pv: '$p', x: 'var:c' }), ef('You lose X life', { pv: '$p', x: 'var:l' }));
P('Ad Nauseam', run(function nausea(r) {
  if (!r.state.players[r.player].library.length) return;
  next(r, { op: 'top', v: 'n', pv: 'you', n: 1, show: true }, { op: 'move', v: 'n', to: 'hand' }, { op: 'fn30', f: 'ancora:nausea2' });
}), run(function nausea2(r) {
  // Chiamata anche una volta alla fine della riga: senza una carta appena rivelata non fa nulla.
  const o = ids(r, 'n').map((id) => anyObj(r, id))[0], q = r.state.players[r.player];
  r.c.o.n = [];
  if (!o) return;
  if (cmcOf(o) > 0) next(r, { op: 'effp', pv: 'you', e: [{ kind: 'loseLife', n: cmcOf(o) }] });
  const v = q.life - cmcOf(o);
  if (v > 0 && q.library.length) r.c.q.splice(cmcOf(o) > 0 ? 1 : 0, 0, { op: 'may', txt: `ripeti? (${v} punti vita)`, no: v < 15 || q.hand.length > 12, t: [{ op: 'fn30', f: 'ancora:nausea' }] } as never);
}));
P('Genesis Wave', top('t', x, { show: true }), { op: 'zpick', v: 'c', z: 'lib', pv: 'you', g: ['permanent card with mana value X or less', { of: 't' }], min: 0, max: 999 }, mv('c', 'bf'), filt('r', 't', { not: 'c' }), mv('r', 'gy'));
P('Waterlogged Teachings', zp('l', 'lib', { sp: 'instant§card with flash' }, [0, 1]), run((r) => { const o = ids(r, 'l'); if (o.length) log(r.state, `Rivela la carta trovata.`, r.player); }), mv('l', 'hand'), shuf());
P('Dark Deal', all(), forp('tutti', let_('m', 'hand:pc'), run((r) => { const p = pls(r, 'pc')[0]; r.c.n[`m${p}`] = r.c.n.m; }), ef('Discard your hand', { pv: 'pc' })), forp('tutti', run((r) => { r.c.n.m = Math.max(0, (r.c.n[`m${pls(r, 'pc')[0]}`] ?? 0) - 1); }), ef('Draw X cards', { pv: 'pc', x: 'var:m' })));
P('Planar Genesis', top('t', 4), among('l', 't', 'land card', [0, 1]), mv('l', 'bf', { tap: true }), iff(no(some('l')), [among('h', 't', 'card', 1), mv('h', 'hand')]), filt('r', 't', { not: 'l' }), filt('r', 'r', { not: 'h' }), mv('r', 'bottom', { rand: true }));
P("Patriarch's Bidding", all(), forp('tutti', askType('pc', 'tipi', 'grave')), forp('tutti', run((r) => { const p = pls(r, 'pc')[0]; r.c.o.tor = r.state.players[p].graveyard.filter((o) => isType(o, 'Creature') && typesIn(r, 'tipi').some((t) => hasSubtype(o, t))).map((o) => o.id); }), join('ts', 'ts', 'tor')), mv('ts', 'bf', { ctl: '' }));
P('Traverse the Outlands', let_('k', 'the greatest power among creatures you control'), zp('l', 'lib', 'basic land card', [0, 'var:k']), mv('l', 'bf', { tap: true }), shuf());
P('Open the Way', { op: 'until', v: 'l', rest: 'r', pv: 'you', g: 'land card', n: x }, mv('l', 'bf', { tap: true }), mv('r', 'bottom', { rand: true }));
P('Call Forth the Tempest', run((r) => { const l = ((st11(r.state).log28 as { t: number; ev: { e: string; p: number; o?: number; c?: { cmc: number } }[] } | undefined)); r.c.n.k = l?.t === r.state.turn ? l.ev.filter((e) => e.e === 'cast' && e.p === r.player && e.o !== r.source.id).reduce((a, e) => a + (e.c?.cmc ?? 0), 0) : 0; }), sel('c', "creature you don't control"), { op: 'dmg', v: 'c', n: 'var:k' });
P('Seize the Spotlight', opp(), forp('avv', { op: 'opt', v: 'f', by: 'pc', options: ['fama', 'fortuna'], ai: 1, txt: 'fama (perdi il controllo di una creatura fino a fine turno) o fortuna (chi ha lanciato la magia pesca e crea un Tesoro)?' }, iff(cmp('var:f', '=', 0), [{ op: 'pjoin', out: 'fama', from: ['fama', 'pc'] }], [{ op: 'pjoin', out: 'fort', from: ['fort', 'pc'] }])),
  forp('fama', pick('c', ['creature', { pv: 'pc' }], 1, { harm: true }), join('cs', 'cs', 'c')), { op: 'ctl', v: 'cs', eot: true }, to('cs', 'Untap #'), to('cs', 'gains haste until end of turn'), forp('fort', ef('Draw a card'), ef('Create a Treasure token')));
P('Demonic Counsel', iff('there are four or more card types among cards in your graveyard', [zp('l', 'lib', 'card', 1)], [zp('l', 'lib', 'Demon card', [0, 1])]), mv('l', 'hand'), shuf());
P("Angel's Grace", emb("You can't lose the game and your opponents can't win the game."), emb('Damage that would reduce your life total to less than 1 reduces it to 1 instead.'));
P('Mutational Advantage', run((r) => { r.c.o.c = r.state.battlefield.filter((y) => y.controller === r.player && ((y.counters ?? 0) !== 0 || Object.values(y.named ?? {}).some((n) => n > 0) || !!y.loyalty || !!y.lore || !!y.oil || !!y.fade || !!y.age || !!y.time || !!y.stun || !!y.defense || !!y.obj.charge || !!(y.obj.level && !isType(y.obj, 'Class')))).map((y) => y.obj.id); }), to('c', 'gains hexproof and indestructible until end of turn', {}), to('c', 'Prevent all damage that would be dealt to # this turn'), ef('Proliferate'));
P('Improvisation Capstone', { op: 'exuntil', v: 'e', pv: 'you', n: 4 }, { op: 'cast', v: 'e', max: 999 });
P('Intuition', zp('t', 'lib', 'card', [0, 3], { txt: 'cerca tre carte.' }), 'Choose target opponent', { op: 'mostra', v: 't' }, among('h', 't', 'card', 1, { by: '$p', worst: true, txt: 'quale carta va in mano a chi ha lanciato la magia?' }), filt('r', 't', { not: 'h' }), mv('h', 'hand'), mv('r', 'gy'), shuf());
PL('Fractured Sanity', /^Each opponent mills/, opp(), ef([{ kind: 'mill', n: 14 }], { pv: 'avv' }));
P('Everybody Lives!', sel('c', 'creature'), to('c', 'gains hexproof and indestructible until end of turn'), all(), { op: 'phex', pv: 'tutti', eot: true }, run((r) => { st11(r.state).noLoss30 = r.state.turn; }), emb("You can't lose the game and your opponents can't win the game.", 'eot', { pv: 'tutti' }));
P('Overpowering Attack', run((r) => { const a = new Set(turno(r).filter((e) => e.e === 'attack').map((e) => e.o)); r.c.o.a = campo(r, (y) => y.controller === r.player && isCreature(y.obj) && a.has(y.obj.id)); }), to('a', 'Untap #'), run((r) => { if (r.state.active === r.player && /^main/.test(r.state.step)) next(r, ef([{ kind: 'c9', id: 'extraCombat11' }] as never)); }));
P('Single Combat', all(), forp('tutti', pick('k', ['creature or planeswalker', { pv: 'pc' }], 1, { by: 'pc', txt: 'quale tieni?' }), sel('v', ['creature or planeswalker', { pv: 'pc', ex: 'k' }]), { op: 'sac', v: 'v' }), emb("Players can't cast creature or planeswalker spells.", 'next'));
P('Swarmyard Massacre', ef('Create two 1/1 green Squirrel creature tokens'), let_('k', 'gs:Insect or Rat or Spider or Squirrel creature you control'), run((r) => { r.c.o.c = r.state.battlefield.filter((y) => isCreature(y.obj) && !['Insect', 'Rat', 'Spider', 'Squirrel'].some((t) => hasSubtype(y.obj, t))).map((y) => y.obj.id); }), to('c', 'gets -X/-X until end of turn', { x: 'var:k' }));
P('Kindred Summons', askType('you', 'tipi', 'mine'), run((r) => { const t = typesIn(r, 'tipi')[0]; const k = creaturesOf(r.state, r.player).filter((y) => hasSubtype(y.obj, t)).length; const f: number[] = [], re: number[] = []; for (const o of r.state.players[r.player].library) { if (f.length >= k) break; if (isType(o, 'Creature') && hasSubtype(o, t)) f.push(o.id); else re.push(o.id); } r.c.o.f = f; r.c.o.r = re; r.c.s.shown = '1'; }), { op: 'mostra', v: 'f' }, mv('f', 'bf'), shuf());
P('Pact of the Serpent', askType('you', 'tipi', 'any'), 'Choose target player', run((r) => { const p = pls(r, 'p0')[0]; const t = typesIn(r, 'tipi')[0]; r.c.n.k = p === undefined ? 0 : creaturesOf(r.state, p).filter((y) => hasSubtype(y.obj, t)).length; }), ef('Draw X cards', { pv: '$p', x: 'var:k' }), ef('You lose X life', { pv: '$p', x: 'var:k' }));
P('Slaughter the Strong', all(), forp('tutti', { op: 'forti', v: 'k', by: 'pc', tot: 4 }, sel('v', ['creature', { pv: 'pc', ex: 'k' }]), { op: 'sac', v: 'v' }));
P('Destined Confrontation', all(), forp('tutti', { op: 'forti', v: 'k', by: 'pc', tot: 4 }, sel('v', ['creature', { pv: 'pc', ex: 'k' }]), { op: 'sac', v: 'v' }));
P('Turntimber Symbiosis', top('t', 7), among('c', 't', 'creature card', [0, 1]), iff(cmp({ k: 'mv', v: 'c' }, '<=', 3), [mv('c', 'bf', { ctr: 3 })], [mv('c', 'bf')]), filt('r', 't', { not: 'c' }), mv('r', 'bottom', { rand: true }));
P("Lim-Dûl's Vault", top('t', 5), { op: 'mostra', v: 't', priv: true }, run(function vault(r) {
  const q = r.state.players[r.player];
  if (q.library.length <= 5 || q.life <= 1) { next(r, shuf(), { op: 'cima', v: 't' }); return; }
  const t = ids(r, 't').map((id) => q.library.find((o) => o.id === id)).filter((o): o is CardObject => !!o);
  const buona = t.some((o) => o.card.cmc >= 4) || (r.c.n.giri ?? 0) >= 3;
  r.c.n.giri = (r.c.n.giri ?? 0) + 1;
  next(r, { op: 'opt', v: 'av', options: [`Tieni queste cinque (${t.map((o) => o.card.name).join(', ')})`, 'Paga 1 punto vita e guardane altre cinque'], ai: buona ? 0 : 1, txt: 'cosa fai?' },
    { op: 'if', c: { k: 'cmp', a: { k: 'var', v: 'av' }, op: '=', b: 1 }, t: [{ op: 'effp', pv: 'you', e: [{ kind: 'loseLife', n: 1 }] }, { op: 'move', v: 't', to: 'bottom' }, { op: 'top', v: 't', pv: 'you', n: 5 }, { op: 'fn30', f: 'ancora:vault' }], e: [shuf(), { op: 'cima', v: 't' }] });
}));
P('Ringsight', ef('The Ring tempts you'), run((r) => { const cs = new Set(creaturesOf(r.state, r.player).filter((y) => isType(y.obj, 'Legendary')).flatMap((y) => colorsOf(y.obj))); r.c.o.ok = r.state.players[r.player].library.filter((o) => colorsOf(o).some((c) => cs.has(c))).map((o) => o.id); }), { op: 'zpick', v: 'l', z: 'lib', pv: 'you', g: { sp: '', of: 'ok' }, min: 0, max: 1 }, { op: 'mostra', v: 'l' }, mv('l', 'hand'), shuf());
P("Aminatou's Augury", top('t', 8), mv('t', 'exile'), among('l', 't', 'land card', [0, 1]), mv('l', 'bf'), { op: 'pertipo', v: 'c', from: 't', tipi: ['Artifact', 'Creature', 'Enchantment', 'Instant', 'Sorcery', 'Planeswalker', 'Battle', 'Kindred'] }, { op: 'cast', v: 'c', max: 999 });
P('Expropriate', { op: 'vote', opts: ['tempo', 'denaro'] }, ef('Take an extra turn after this one', { times: 'var:voti:tempo' }), run((r) => {
  const ps = r.c.p['voti:denaro'] ?? [];
  next(r, ...ps.flatMap((p) => { r.c.p[`v${p}`] = [p]; return [{ op: 'pick', v: 'x', g: { sp: '', of: `di${p}` }, min: 1, max: 1, harm: true, txt: 'di quale permanente prendi il controllo?' }, { op: 'ctl', v: 'x' }]; }));
  for (const p of ps) r.c.o[`di${p}`] = r.state.battlefield.filter((y) => y.obj.owner === p).map((y) => y.obj.id);
}), exself);
P('Villainous Wealth', 'Choose target opponent', top('t', x, { pv: '$p' }), mv('t', 'exile'), { op: 'cast', v: 't', max: 999, g: 'nonland card with mana value X or less' });
P('Mnemonic Betrayal', opp(), zs('g', 'gy', 'card', 'avv'), mv('g', 'exile'), filt('g', 'g', { g: 'nonland card' }), { op: 'play', v: 'g', until: 'turn', any: true }, later('end', [{ op: 'inEsilio', v: 'g' }, mv('g', 'gy')]), exself);
P("Lifestream's Blessing", run((r) => { r.c.n.k = Math.max(0, ...creaturesOf(r.state, r.player).map(power)); }), ef('Draw X cards', { x: 'var:k' }), iff('~ was cast from exile', [ef('You gain X life', { x: { k: 'var', v: 'k', mul: 2 } })]));
P("Yawgmoth's Will", emb('You may play lands and cast spells from your graveyard.\nIf a card would be put into your graveyard from anywhere, exile that card instead.'));
P("Gaea's Will", emb('You may play lands and cast spells from your graveyard.\nIf a card would be put into your graveyard from anywhere, exile that card instead.'));
P('Final Parting', zp('t', 'lib', 'card', 2), among('h', 't', 'card', 1, { txt: 'quale va in mano? (l\'altra va nel cimitero)' }), filt('r', 't', { not: 'h' }), mv('h', 'hand'), mv('r', 'gy'), shuf());
PL('Bloodsoaked Insight', /^Target opponent/, 'Choose target opponent', top('t', 3, { pv: '$p' }), mv('t', 'exile'), { op: 'play', v: 't', until: 'next', any: true });
P('Tragic Arrogance', all(), forp('tutti', ...['Artifact', 'Creature', 'Enchantment', 'Planeswalker'].flatMap((t) => [run((r) => { const p = uno(r, 'pc')!; askPerms(r, r.player, 'k', r.state.battlefield.filter((y) => y.controller === p && isType(y.obj, t)), 1, 1, (y) => suo(r.player)(y) + 1000, `quale ${NOMI[t]} tiene ${r.state.players[p].name}?`); }), join('ks', 'ks', 'k')])), { op: 'sel', v: 'v', g: ['nonland permanent', { ex: 'ks' }] }, { op: 'sac', v: 'v' });
P('Price of Progress', all(), forp('tutti', { op: 'dmg', pv: 'pc', n: { k: 'gsize', g: { sp: 'nonbasic land', pv: 'pc' }, mul: 2 } }));
P("Lich-Knights' Conquest", run((r) => { const n = r.state.players[r.player].graveyard.filter((o) => isType(o, 'Creature')).length; const xs = r.state.battlefield.filter((y) => y.controller === r.player && (isType(y.obj, 'Artifact') || isType(y.obj, 'Enchantment') || !!y.obj.token || !!y.obj.isToken)); const l = [...xs].sort((a, b) => permValue0(a) - permValue0(b)).slice(0, n).filter((y) => permValue0(y) < 4); askPerms(r, r.player, 's', xs, 0, xs.length, (y) => (l.includes(y) ? 1 : -1), 'cosa sacrifichi?'); }), let_('k', 'size:s'), { op: 'sac', v: 's' }, zp('c', 'gy', 'creature card', 'var:k'), mv('c', 'bf'));
