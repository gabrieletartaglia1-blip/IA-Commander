/** Ondata 30, spellrest: carte con bersagli, potenziamenti e "instead" che le letture generali non tengono insieme. */
import { addTemp, bag, castSpec16, cmcOf, colorsOf, creaturesOf, findPerm, hasKw, hasSubtype, isCreature, isLand, isType, log, opponents, permValue0, power, refreshAttachments, st11, toughness } from '../game.ts';
import type { CardObject, Permanent } from '../types.ts';
import { anyObj, ids } from './w29-spells-run.ts';
import { altrui, anyT, askCards, askPerms, askType, campo, cardVal, caso, inOrdine, moneta, quota, suo, turno, turnoPrima, typesIn, uno } from './w30-spellrest-ops.ts';
import { dado, dmg, giro, kill, resto, sac } from './w30-spellrest-b.ts';
import { forza30, kicks30 } from './w30-spellrest-cost.ts';
import { GY, P, PL, PM, RW, all, among, as, bounceSelf, cmp, def, ef, emb, embP, exself, filt, fore, forp, iff, join, later, let_, may, mv, next, no, opp, pick, run, say, scudo, sel, shuf, some, to, top, tuck, zp, zs } from './w30-spellrest-lib.ts';

const x = 'x';
type R = Parameters<Parameters<typeof run>[0]>[0];
const conta = (v: string, f: (r: R) => number) => run((r) => { r.c.n[v] = f(r); });
const SM = 'there are two or more instant and/or sorcery cards in your graveyard';
const kicks = conta('k', (r) => kicks30(r.source));

// ————— Costi con una scelta —————
P('March of Reckless Joy', top('t', x), mv('t', 'exile'), { op: 'play', v: 't', until: 'next' }, run((r) => { ((st11(r.state).due30 ??= []) as object[]).push({ p: r.player, ids: ids(r, 't'), n: 2 }); }));
P('Devouring Greed', 'Choose target player', kicks, let_('k', { k: 'var', v: 'k', mul: 2, plus: 2 }), ef('You lose X life', { pv: '$p', x: 'var:k' }), ef('You gain X life', { x: 'var:k' }));
P('Devouring Rage', 'Choose target creature', kicks, let_('k', { k: 'var', v: 'k', mul: 3, plus: 3 }), to('$o', 'gets +X/+0 until end of turn', { x: 'var:k' }));
P('Vicious Betrayal', 'Choose target creature', kicks, let_('k', { k: 'var', v: 'k', mul: 2 }), to('$o', 'gets +X/+X until end of turn', { x: 'var:k' }));
P('Corpse Cobble', conta('k', (r) => forza30(r.source)), ef('Create an X/X blue and black Zombie creature token with menace', { x: 'var:k' }));
P('Burn at the Stake', kicks, let_('k', { k: 'var', v: 'k', mul: 3 }), anyT('b', 1, { min: 1 }), dmg('var:k', { v: 'b', pv: 'b' }));
P('Aether Tide', kicks, pick('c', 'creature', 'var:k', { harm: true, tg: true }), mv('c', 'hand'));
P('Scorched Earth', kicks, pick('c', 'land', 'var:k', { harm: true, tg: true }), kill('c'));
P('Infernal Harvest', kicks, pick('b', 'creature', [0, 'var:k'], { harm: true, tg: true }), { op: 'dividi30', v: 'b', n: 'var:k' }, run((r) => { for (const [t, k] of quota(r, 'b')) if (k > 0) { r.c.o[`d${t.id}`] = [t.id]; next(r, { op: 'dmg', v: `d${t.id}`, n: k }); } }));
P('Increasing Confusion', 'Choose target player', let_('k', x), iff('~ was cast from a graveyard', [let_('k', { k: 'x', mul: 2 })]), ef([{ kind: 'mill', n: -9999 }], { pv: '$p', x: 'var:k' }));
P('Disrupting Shoal', 'Choose target spell', run((r) => { const v = Object.keys(r.c.o).find((k) => /^v\d/.test(k))!; const o = r.state.stack.find((i) => i.id === r.c.n[`st:${v}`]); if (o && cmcOf(o.source) + (o.x ?? 0) * (o.source.card.manaCost.match(/\{X\}/g)?.length ?? 0) === r.c.x) next(r, { op: 'ctrspell', v }); }));
const scolo = (n: (r: R) => number) => [anyT('b', 1, { min: 1 }), run((r) => { const y = findPerm(r.state, ids(r, 'b')[0] ?? -1); const p = r.c.p.b?.[0]; r.c.n.lim = Math.max(0, p !== undefined ? r.state.players[p].life : y ? (isType(y.obj, 'Planeswalker') && !isCreature(y.obj) ? y.loyalty ?? 0 : toughness(y)) : 0); }), dmg(x, { v: 'b', pv: 'b' }), run((r) => { r.c.n.k = Math.min(r.c.n.dealt ?? 0, r.c.n.lim, n(r)); }), ef('You gain X life', { x: 'var:k' })];
P('Drain Life', ...scolo(() => 9999));
P('Soul Burn', ...scolo((r) => String(r.source.x11?.sc23 ?? '').split('').filter((c) => c === 'B').length - 1));

// ————— Potenziamenti e "instead" —————
P('Chocobo Kick', 'Choose target creature you control', join('mia', '$o'), 'Choose target creature an opponent controls', let_('k', 'pw:mia'), iff('~ was kicked', [let_('k', { k: 'pw', v: 'mia', mul: 2 })]), dmg('var:k', { src: 'mia', v: '$o' }));
P('Hunting Wilds', zp('l', 'lib', 'Forest card', [0, 2]), mv('l', 'bf', { tap: true }), shuf(), iff('~ was kicked', [to('l', 'Untap #'), { op: 'become', v: 'l', p: 3, t: 3, ty: 'Creature', col: 'G', kw: ['haste'], add: true, tag: 'hw' }]));
P('Reclaim the Wastes', let_('k', 1), iff('~ was kicked', [let_('k', 2)]), zp('l', 'lib', 'basic land card', [0, 'var:k']), { op: 'mostra', v: 'l' }, mv('l', 'hand'), shuf());
P('The Five Doctors', zp('l', 'gyl', 'Doctor card', [0, 5]), { op: 'mostra', v: 'l' }, iff('~ was kicked', [mv('l', 'bf')], [mv('l', 'hand')]), shuf());
P('Far Wanderings', let_('k', 1), iff('there are seven or more cards in your graveyard', [let_('k', 3)]), zp('l', 'lib', 'basic land card', [0, 'var:k']), mv('l', 'bf', { tap: true }), shuf());
P('Edge of Autumn', run((r) => { r.c.n.k = r.state.battlefield.filter((y) => y.controller === r.player && isLand(y.obj)).length; }), iff(cmp('var:k', '<=', 4), [zp('l', 'lib', 'basic land card', [0, 1]), mv('l', 'bf', { tap: true }), shuf()]));
P('Caravan Vigil', zp('l', 'lib', 'basic land card', [0, 1]), { op: 'mostra', v: 'l' }, let_('d', 1), iff('a creature died this turn', [{ op: 'opt', v: 'd', options: ['Sul campo', 'In mano'], ai: 0, txt: 'dove metti la terra?' }]), iff(cmp('var:d', '=', 0), [mv('l', 'bf')], [mv('l', 'hand')]), shuf());
P('Traverse the Ulvenwald', iff('there are four or more card types among cards in your graveyard', [zp('l', 'lib', 'creature or land card', [0, 1])], [zp('l', 'lib', 'basic land card', [0, 1])]), { op: 'mostra', v: 'l' }, mv('l', 'hand'), shuf());
P("Olórin's Searing Light", opp(), forp('avv', run((r) => { const p = uno(r, 'pc')!; const cs = creaturesOf(r.state, p); const m = Math.max(...cs.map(power)); askPerms(r, p, 's', cs.filter((y) => power(y) === m), 1, 1, (y) => 1000 - permValue0(y), 'quale creatura esili?'); }), let_('m', 'pw:s'), run((r) => { r.c.n[`m${uno(r, 'pc')}`] = ids(r, 's').length ? r.c.n.m : 0; }), mv('s', 'exile')), iff(SM, [forp('avv', conta('k', (r) => r.c.n[`m${uno(r, 'pc')}`] ?? 0), dmg('var:k', { pv: 'pc' }))]));
P('Join the Dead', 'Choose target creature', conta('k', (r) => (r.state.players[r.player].graveyard.filter((o) => !isType(o, 'Instant') && !isType(o, 'Sorcery')).length >= 4 ? 10 : 5)), to('$o', 'gets -X/-X until end of turn', { x: 'var:k' }));
P('Savage Punch', 'Choose target creature you control', join('mia', '$o'), "Choose target creature you don't control", iff('you control a creature with power 4 or greater', [to('mia', 'gets +2/+2 until end of turn')]), { op: 'fight', a: 'mia', b: '$o' });
P('Outmuscle', 'Choose target creature you control', join('mia', '$o'), "Choose target creature you don't control", iff('at least three green mana was spent to cast ~', [to('mia', 'gains indestructible until end of turn')]), { op: 'ctr', v: 'mia', n: 1 }, { op: 'fight', a: 'mia', b: '$o' });
P('Dark Dabbling', 'Choose target creature', to('$o', 'Regenerate #'), iff(SM, [sel('c', ['creature you control', { ex: '$o' }]), to('c', 'Regenerate #')]), ef('Draw a card'));
P('Anchor to Reality', run((r) => { r.c.n.s = Number(st11(r.state).lastSacMv ?? 0); }), zp('l', 'lib', { sp: 'Equipment§Vehicle' }, [0, 1]), mv('l', 'bf'), shuf(), iff({ k: 'and', a: some('l'), b: cmp('mv:l', '<', 'var:s') }, [ef('Scry 2')]));
P('Icy Blast', pick('c', 'creature', x, { harm: true, tg: true }), to('c', 'Tap #'), iff('you control a creature with power 4 or greater', [to('c', "doesn't untap during its controller's next untap step")]));
P('Send to Sleep', pick('c', 'creature', [0, 2], { harm: true, tg: true }), to('c', 'Tap #'), iff(SM, [to('c', "doesn't untap during its controller's next untap step")]));
P('Necromantic Summons', { op: 'zpick', v: 'c', z: 'gy', pv: '*', g: 'creature card', min: 1, max: 1 }, iff(SM, [mv('c', 'bf', { ctr: 2 })], [mv('c', 'bf')]));
P('Bring the Ending', 'Choose target spell', { op: 'pof', v: '$o', out: 'pp' }, iff(cmp('poison:pp', '>=', 3), [{ op: 'ctrspell', v: '$o' }], [{ op: 'unless', pv: 'pp', mana: '{2}', t: [], e: [{ op: 'ctrspell', v: '$o' }] }]));
P('Concussive Bolt', 'Choose target player or planeswalker', dmg(4, { v: '$o', pv: '$o' }), iff('you control three or more artifacts', [run((r) => { const v = Object.keys(r.c.p).find((k) => /^v\d/.test(k)) ?? ''; const y = r.c.lk[ids(r, v)[0] ?? -1]; const p = r.c.p[v]?.[0] ?? y?.ctl; r.c.o.cc = p === undefined ? [] : creaturesOf(r.state, p).map((z) => z.obj.id); }), to('cc', "can't block this turn")]));
P('Agonizing Demise', 'Choose target nonblack creature', { op: 'pof', v: '$o', out: 'pp' }, let_('k', 'pw:$o'), kill('$o', 'way', { nr: true }), iff('~ was kicked', [dmg('var:k', { pv: 'pp' })]));
P('Gather the Pack', top('t', 5, { show: true }), let_('k', 1), iff(SM, [let_('k', 2)]), among('h', 't', 'creature card', [0, 'var:k']), filt('r', 't', { not: 'h' }), mv('h', 'hand'), mv('r', 'gy'));
P('Strength of Night', sel('c', 'creature you control'), to('c', 'gets +1/+1 until end of turn'), iff('~ was kicked', [sel('z', 'Zombie creature you control'), to('z', 'gets +2/+2 until end of turn')]));
P('Tribute to Urborg', 'Choose target creature', let_('k', 2), iff('~ was kicked', [conta('k', (r) => 2 + r.state.players[r.player].graveyard.filter((o) => isType(o, 'Instant') || isType(o, 'Sorcery')).length)]), to('$o', 'gets -X/-X until end of turn', { x: 'var:k' }));
P('Pick the Brain', 'Choose target opponent', zs('h', 'hand', 'card', '$p'), { op: 'mostra', v: 'h' }, { op: 'zpick', v: 'k', z: 'hand', pv: '$p', by: 'you', g: 'nonland card', min: 1, max: 1 }, mv('k', 'exile'), iff('there are four or more card types among cards in your graveyard', [iff(some('k'), [{ op: 'zpick', v: 'e', z: 'gyhl', pv: '$p', by: 'you', g: ['card', { same: ['name', 'k'] }], min: 0, max: 999 }, mv('e', 'exile')]), shuf('$p')]));
P('Invasive Surgery', 'Choose target sorcery spell', { op: 'pof', v: '$o', out: 'pp' }, join('m', '$o'), { op: 'ctrspell', v: '$o' }, iff('there are four or more card types among cards in your graveyard', [{ op: 'zpick', v: 'e', z: 'gyhl', pv: 'pp', by: 'you', g: ['card', { same: ['name', 'm'] }], min: 0, max: 999 }, mv('e', 'exile'), shuf('pp')]));
PL("Sheoldred's Restoration", /^Return/, zp('c', 'gy', 'creature card', 1), let_('k', 'mv:c'), mv('c', 'bf'), iff('~ was kicked', [ef('You gain X life', { x: 'var:k' })], [ef('You lose X life', { x: 'var:k' })]));
P("Crater's Claws", let_('k', x), iff('you control a creature with power 4 or greater', [let_('k', { k: 'x', plus: 2 })]), 'Choose any target', dmg('var:k', { v: '$o', pv: '$o' }));
PL('Banefire', /^Banefire deals/, 'Choose any target', iff(cmp(x, '>=', 5), [dmg(x, { v: '$o', pv: '$o', np: true })], [dmg(x, { v: '$o', pv: '$o' })]));
PL('Demonfire', /^Demonfire deals/, 'Choose any target', { op: 'die', v: '$o' }, iff('you have no cards in hand', [dmg(x, { v: '$o', pv: '$o', np: true })], [dmg(x, { v: '$o', pv: '$o' })]));
P('Torch the Tower', 'Choose target creature or planeswalker', { op: 'die', v: '$o' }, iff('~ was bargained', [dmg(3, { v: '$o' }), ef('Scry 1')], [dmg(2, { v: '$o' })]));
PL('Starfall Invocation', /^Destroy/, sel('c', 'creature'), kill('c'), iff('the gift was promised', [{ op: 'zpick', v: 'k', z: 'gy', pv: 'you', g: ['creature card', { of: 'way' }], min: 1, max: 1 }, mv('k', 'bf')]));
P('Shed Weakness', 'Choose target creature', to('$o', 'gets +2/+2 until end of turn'), may('togli un segnalino -1/-1?', [run((r) => { const y = findPerm(r.state, ids(r, Object.keys(r.c.o).find((k) => /^v\d/.test(k))!)[0] ?? -1); if (y && (y.counters ?? 0) < 0) { y.counters = (y.counters ?? 0) + 1; refreshAttachments(r.state); } })]));
P('Finale of Glory', ef('Create X 2/2 white Soldier creature tokens with vigilance'), iff(cmp(x, '>=', 10), [ef('Create X 4/4 white Angel creature tokens with flying and vigilance')]));
P('Berserk', 'Choose target creature', let_('k', 'pw:$o'), to('$o', 'gains trample until end of turn'), to('$o', 'gets +X/+0 until end of turn', { x: 'var:k' }), later('end', [run((r) => { const v = Object.keys(r.c.o).find((k) => /^v\d/.test(k))!; if (turno(r).some((e) => e.e === 'attack' && e.o === ids(r, v)[0])) next(r, { op: 'kill', v }); })]));
P('Haste Magic', 'Choose target creature', to('$o', 'gets +3/+1 until end of turn'), to('$o', 'gains haste until end of turn'), top('t', 1), mv('t', 'exile'), { op: 'play', v: 't', until: 'next' });
/** Mana che si può spendere solo per certe magie (`sp`). */
const vincolato = (sp: string, ...t: object[]) => [ef([{ kind: 'c9', id: 'poolSnap29' }] as never), ...t, ef([{ kind: 'c9', id: 'poolRule29', s: JSON.stringify({ rule: JSON.stringify({ a: [{ k: 'cast', sp }] }) }) }] as never)];
P('Geosurge', ...vincolato('artifact or creature', { op: 'mana', n: 7, c: 'R' }));
P('Desolation of Smaug', ...vincolato('Dragon', { op: 'combo', n: 4, c: ['W', 'U', 'B', 'R', 'G'] }));
const unColore = (v: string, n: unknown) => [{ op: 'opt', v, options: ['bianco', 'blu', 'nero', 'rosso', 'verde'], ai: 0, txt: 'di che colore il mana?' }, run((r) => { r.c.n.mc = 0; next(r, { op: 'mana', n: typeof n === 'number' ? n : r.c.n[String(n)], c: r.c.s[v] }); })];
P('Metamorphosis', conta('k', (r) => 1 + Number(st11(r.state).lastSacMv ?? 0)), ...vincolato('creature', ...unColore('c1', 'k')));
PM('Open the Omenpaths', 1, ...vincolato('creature or enchantment', ...unColore('c1', 2), ...unColore('c2', 2)));

// ————— Fendere: il testo tra parentesi quadre vale solo senza il costo di fendere —————
const FENDI = { k: 'code', s: 'k29:r30:{"k":"altpaid"}' };
P('Wash Away', 'Choose target spell', run((r) => { const v = Object.keys(r.c.o).find((k) => /^v\d/.test(k))!; const it = r.state.stack.find((i) => i.id === r.c.n[`st:${v}`]); if (it && ((r.source.x11?.c30 as { alt?: boolean } | undefined)?.alt || it.source.x11?.from21 !== 'hand' || it.controller !== it.source.owner)) next(r, { op: 'ctrspell', v }); }));
P('Path of Peril', iff(FENDI, [sel('c', 'creature')], [sel('c', 'creature with mana value 2 or less')]), kill('c'));
P('Winged Portent', iff(FENDI, [sel('c', 'creature you control')], [run((r) => { r.c.o.c = campo(r, (y) => y.controller === r.player && isCreature(y.obj) && hasKw(y.obj, 'flying')); })]), ef('Draw X cards', { x: 'size:c' }));
P('Inspired Idea', ef('Draw three cards'), iff(no(FENDI), [run((r) => { const text = 'Your maximum hand size is reduced by three.'; (r.state.emblems ??= []).push({ player: r.player, obj: { id: r.state.nextId++, card: { id: `emblem:${text}`, name: 'Emblema (Inspired Idea)', manaCost: '', cmc: 0, colors: [], colorIdentity: [], keywords: [], layout: 'emblem', legality: 'legal', firstReleased: '', typeLine: 'Emblem', oracleText: text }, owner: r.player, isCommander: false } }); })]));

// ————— Combattimento —————
P('World at War', ef([{ kind: 'c9', id: 'extraCombat11' }] as never), emb('At the beginning of each combat, untap all creatures that attacked this turn.'));
P('Mandate of Peace', ef("Your opponents can't cast spells this turn"), { op: 'finecombat30' });
P('Merciful Mandate', sel('c', 'creature you control'), to('c', 'Untap #'), iff({ k: 'code', s: 'k29:r30:{"k":"combat"}' }, [may('termini la fase di combattimento?', [{ op: 'finecombat30' }])]));
const saltaCombat = (t: string, prossimo: boolean) => [t, run((r) => { const p = r.c.p.p0?.[0]; if (p === undefined) return; if (prossimo) ((st11(r.state).noCombatN30 ??= {}) as Record<number, boolean>)[p] = true; else ((st11(r.state).noCombat30 ??= {}) as Record<number, number>)[p] = r.state.turn; log(r.state, `${r.state.players[p].name} salterà ${prossimo ? 'le fasi di combattimento del prossimo turno' : 'la prossima fase di combattimento di questo turno'}.`, r.player); })];
P('Empty City Ruse', ...saltaCombat('Choose target opponent', true));
P('False Peace', ...saltaCombat('Choose target player', true));
P('Moment of Silence', ...saltaCombat('Choose target player', false));
PL('Festival', /^Creatures/, emb("Creatures can't attack."));

// ————— "When you cast ~, any player may pay …": chi vuole paga quando la magia si risolve —————
const chiunqueVita = (n: (r: R, p: number) => number, poi: object[]) => [giro('g'), let_('done', 0), forp('g', iff(cmp('var:done', '=', 0), [run((r) => { const p = uno(r, 'pc')!; const k = n(r, p); r.c.n.costo = k; if (p === r.player && !r.state.players[p].isHuman) return; if (r.state.players[p].life >= k && k > 0) next(r, { op: 'may', by: 'pc', no: r.state.players[p].life <= k * 1.5, txt: `paghi ${k} punti vita per neutralizzare ${r.source.card.name}?`, t: [{ op: 'effp', pv: 'pc', e: [{ kind: 'loseLife', n: k }] }, { op: 'let', v: 'done', n: 1 }] }); })])), iff(cmp('var:done', '=', 0), poi)];
PL('Temporal Extortion', /./, ...chiunqueVita((r, p) => Math.ceil(r.state.players[p].life / 2), [ef('Take an extra turn after this one')]));
PL('Dash Hopes', /./, 'Choose target spell', join('m', '$o'), run((r) => { const v = Object.keys(r.c.o).find((k) => /^v\d/.test(k))!; r.c.n['st:m'] = r.c.n[`st:${v}`]; }), ...chiunqueVita(() => 5, [{ op: 'ctrspell', v: 'm' }]));

// ————— Altre —————
P('Waterbending Lesson', ef('Draw three cards'), run((r) => { r.c.p.io = [r.player]; }), { op: 'unless', pv: 'io', mana: '{2}', t: [], e: [ef('Discard a card')] });
P('Everything Comes to Dust', run((r) => { const conv = String(r.source.x11?.conv24 ?? '').split(',').filter(Boolean).map((i) => findPerm(r.state, Number(i))).filter((y): y is Permanent => !!y); r.c.o.e = campo(r, (y) => isType(y.obj, 'Artifact') || isType(y.obj, 'Enchantment') || (isCreature(y.obj) && !conv.some((c) => c === y || subs(c.obj).some((t) => hasSubtype(y.obj, t))))); }), mv('e', 'exile'));
const subs = (o: CardObject) => (o.card.typeLine.split(' // ')[0].split(' — ')[1] ?? '').split(' ').filter(Boolean);
P('See the Truth', top('t', 3), iff('~ was cast from anywhere other than your hand', [mv('t', 'hand')], [among('h', 't', 'card', 1), filt('r', 't', { not: 'h' }), mv('h', 'hand'), { op: 'order', v: 'r' }, mv('r', 'bottom')]));
P('Waltz of Rage', 'Choose target creature you control', sel('c', ['creature', { ex: '$o' }]), dmg({ k: 'pw', v: '@' }, { src: '$o', v: 'c' }), embP('Waltz of Rage', 'Whenever a creature you control dies', 'eot', top('t', 1), mv('t', 'exile'), { op: 'play', v: 't', until: 'next' }));
P('Faerie Fencing', 'Choose target creature', let_('k', x), iff('you control a Faerie', [let_('k', { k: 'x', plus: 3 })]), to('$o', 'gets -X/-X until end of turn', { x: 'var:k' }));
P('This Is How It Ends', 'Choose target creature', { op: 'pof', v: '$o', out: 'pp', own: true }, mv('$o', 'bottom'), shuf('pp'), run((r) => { const p = r.c.p.pp?.[0]; r.c.o.cs = p === undefined ? [] : campo(r, (y) => isCreature(y.obj) && y.obj.owner === p); }), { op: 'opt', v: 'q', by: 'pp', options: ['Perdi 5 punti vita', "Rimescola nel grimorio un'altra tua creatura"], ai: 0, txt: 'scelta malvagia' }, iff(cmp('var:q', '=', 0), [ef('You lose 5 life', { pv: 'pp' })], [run((r) => askPerms(r, r.c.p.pp[0], 'k', ids(r, 'cs').map((i) => findPerm(r.state, i)!), 1, 1, (y) => 1000 - permValue0(y), 'quale creatura rimescoli?')), mv('k', 'bottom'), shuf('pp')]));
P('Widespread Brutality', ef('Amass Zombies 2'), run((r) => { const a = creaturesOf(r.state, r.player).filter((y) => hasSubtype(y.obj, 'Army')).sort((p, q) => power(q) - power(p))[0]; r.c.o.a = a ? [a.obj.id] : []; r.c.o.c = campo(r, (y) => isCreature(y.obj) && !hasSubtype(y.obj, 'Army')); }), dmg({ k: 'pw', v: '@' }, { src: 'a', v: 'c' }));
PM("Kaya's Guile", 2, opp(), zs('g', 'gy', 'card', 'avv'), mv('g', 'exile'));
P('Desperate Measures', 'Choose target creature', to('$o', 'gets +1/-1 until end of turn'), run((r) => { const v = Object.keys(r.c.o).find((k) => /^v\d/.test(k))!; next(r, { op: 'dies', v, e: [{ op: 'if', c: { k: 'some', v, g: { sp: '', who: 'you' }, min: 1 }, t: [{ op: 'effp', pv: 'you', e: [{ kind: 'draw', n: 2 }] }] }] }); }));
P('Cut Propulsion', 'Choose target creature', let_('k', 'pw:$o'), run((r) => { const y = findPerm(r.state, ids(r, Object.keys(r.c.o).find((k) => /^v\d/.test(k))!)[0] ?? -1); if (y && hasKw(y.obj, 'flying')) r.c.n.k *= 2; }), dmg('var:k', { src: '$o', v: '$o' }));
P('Urge to Feed', 'Choose target creature', to('$o', 'gets -3/-3 until end of turn'), run((r) => askPerms(r, r.player, 'v', creaturesOf(r.state, r.player).filter((y) => !y.tapped && hasSubtype(y.obj, 'Vampire')), 0, 99, () => 1, 'quali Vampiri TAPpi per un segnalino +1/+1?')), to('v', 'Tap #'), { op: 'ctr', v: 'v', n: 1 });
P('Analyze the Pollen', iff('~ was kicked', [zp('l', 'lib', 'creature or land card', [0, 1])], [zp('l', 'lib', 'basic land card', [0, 1])]), { op: 'mostra', v: 'l' }, mv('l', 'hand'), shuf());
PM('Rush of Dread', 1, 'Choose target opponent', run((r) => { const p = r.c.p.p0?.[0]; if (p === undefined) return; const xs = creaturesOf(r.state, p); const k = Math.ceil(xs.length / 2); askPerms(r, p, 's', xs, k, k, (y) => 1000 - permValue0(y), 'quali creature sacrifichi?'); }), sac('s'));
PM('Rush of Dread', 2, 'Choose target opponent', conta('k', (r) => Math.ceil(r.state.players[r.c.p.p0?.[0] ?? r.player].hand.length / 2)), ef('Discard X cards', { pv: '$p', x: 'var:k' }));
PM('Rush of Dread', 3, 'Choose target opponent', conta('k', (r) => Math.ceil(Math.max(0, r.state.players[r.c.p.p0?.[0] ?? r.player].life) / 2)), ef('You lose X life', { pv: '$p', x: 'var:k' }));
for (const n of ['Slaughter Pact', 'Intervention Pact', 'Pact of the Titan']) PL(n, /^At the beginning of your next upkeep/, run((r) => { ((st11(r.state).pacts ??= []) as object[]).push({ player: r.player, cost: { 'Slaughter Pact': '{2}{B}', 'Intervention Pact': '{1}{W}{W}', 'Pact of the Titan': '{4}{R}' }[n], name: n }); }));
P('Energybending', emb('Lands you control are every basic land type in addition to their other types.'), ef('Draw a card'));
P('Killing Wave', giro('g'), forp('g', run((r) => { const p = uno(r, 'pc')!; for (const y of creaturesOf(r.state, p).sort((a, b) => permValue0(a) - permValue0(b))) next(r, { op: 'fn30', f: 'ancora:onda', id: y.obj.id }); })));
def('onda', (r, s) => { const y = findPerm(r.state, s.id); const p = r.c.p.pc[0]; if (!y) return; r.c.o.w1 = [y.obj.id]; const q = r.state.players[p]; const sacr = { op: 'sac', v: 'w1' }; if (r.c.x <= 0) return; if (q.life < r.c.x) { next(r, sacr); return; } next(r, { op: 'may', by: 'pc', no: permValue0(y) < r.c.x || q.life < r.c.x * 3, txt: `paghi ${r.c.x} punti vita per tenere ${y.obj.card.name}?`, t: [{ op: 'effp', pv: 'pc', e: [{ kind: 'loseLife', n: r.c.x }] }], e: [sacr] }); });
P('Stick Together', all(), forp('tutti', ...['Cleric', 'Rogue', 'Warrior', 'Wizard'].flatMap((t) => [run((r) => { const p = uno(r, 'pc')!; askPerms(r, p, 'k', creaturesOf(r.state, p).filter((y) => hasSubtype(y.obj, t) && !ids(r, 'ks').includes(y.obj.id)), 0, 1, (y) => permValue0(y) + 1, `quale ${t} tieni?`); }), join('ks', 'ks', 'k')])), sel('v', ['creature', { ex: 'ks' }]), sac('v'));
for (const n of ['Wibbly-wobbly, Timey-wimey', 'All of History, All at Once', 'Killer']) PL(n, /^Time travel/, { op: 'tempo30' });
PM("Mastermind's Acquisition", 2, say("Fuori dalla partita non c'è nessuna carta da prendere."));
PL('Eiganjo Uprising', /^Each opponent/, opp(), let_('k', { k: 'x', plus: -1 }), ef('Create a 2/2 white Samurai creature token with vigilance', { pv: 'avv', times: 'var:k' }));
P('Coward', 'Choose target creature', to('$o', "can't block this turn"), { op: 'become', v: '$o', sub: ['Coward'], add: true, eot: true, tag: 'cow' });
P('Overwrite the Multiverse', sel('c', 'creature'), mv('c', 'exile'), ef([{ kind: 'c9', id: 'empowerJace15', n: -9999 }] as never, { x: 'size:c' }));
P('Reverse the Sands', run((r) => { const ps = r.state.players.filter((q) => !q.lost); const vite = ps.map((q) => q.life).sort((a, b) => b - a); r.c.o.vite = vite; r.c.p.resto = inOrdine(r, ps.map((q) => q.id)); next(r, { op: 'forp', pv: 'resto', as: 'pc', body: [{ op: 'fn30', f: 'ancora:sabbia' }, { op: 'fn30', f: 'ancora:sabbia2' }] }); }));
def('sabbia', (r) => { const l = r.c.o.vite; if (!l.length) return; r.c.n.sv = 0; const p = r.c.p.pc[0]; next(r, { op: 'opt', v: 'sv', options: l.map(String), ai: p === r.player ? 0 : l.length - 1, txt: `quanti punti vita a ${r.state.players[p].name}?` }); });
def('sabbia2', (r) => { const l = [...r.c.o.vite]; const [v] = l.splice(Math.max(0, r.c.n.sv ?? 0), 1); r.c.o.vite = l; if (v !== undefined) next(r, { op: 'setlife', pv: 'pc', n: v }); });
P('Turtles Forever', run((r) => { const m = new Map<string, CardObject>(); for (const o of r.state.players[r.player].library) if (isType(o, 'Legendary') && isType(o, 'Creature') && !m.has(o.card.name)) m.set(o.card.name, o); const l = [...m.values()]; askCards(r, r.player, 't', l.length >= 4 ? l : [], 4, 4, cardVal, 'scegli quattro creature leggendarie.'); }), { op: 'mostra', v: 't' }, { op: 'ppick', out: 'o', w: 'opp', harm: true }, among('h', 't', 'card', 2, { by: 'o', worst: true, txt: 'quali due vanno in mano a chi ha lanciato la magia?' }), mv('h', 'hand'), shuf());
PL('March of Wretched Sorrow', /deals X damage/, 'Choose target creature or planeswalker', dmg(x, { v: '$o' }), ef('You gain X life'));
