/** Ondata 30, inneschi su sé stesse: altre frasi e singole carte riscritte in frasi che il lettore capisce (`as`) o con un passo su misura (`§nome`). */
import { castFreeAsAbility, castSpec16, cmcOf, enterBattlefield, findPerm, hasKw, hasSubtype, isCreature, isLand, isType, log, nm, opponents, permValue0, power, refreshAttachments, toughness, w9st, alivePlayers, transformPerm } from '../game.ts';
import type { Card } from '@iac/cards';
import type { Permanent, StackItem } from '../types.ts';
import { cap, count, group, nv, number, perms, player, setObj, verb, usesX, word } from './w30-trigself-lib.ts';
import { ask, cardOk, ids, num, objOf, pls, bestCards } from './w29-spells-run.ts';
import type { Num, Step } from './w29-spells-run.ts';
import { inner, late30, trule30, sentence } from './w29-spells.ts';
import { again, as, body, counters, defineFx, fx } from './w30-trigself-read.ts';
import { cardsOf, permsOf, roll } from './w30-trigself-fx.ts';
import { allCtr29, putCtr29, takeCtr29 } from './w29-triggers-text.ts';
import { attack29 } from './w29-triggers-lib.ts';
import { cardTokens } from './tokens.ts';
import { addPlusCounters } from './counters.ts';
import { drawCards } from './draw.ts';
import { defineRewrite } from './w30-reg-trigself.ts';
import { ownCard } from './become-copy.ts';

const bind = (o: string, id: number): Step => ({ op: 'bind', o, id }) as never;

// ————— Teste —————

defineRewrite((l) => {
  let m: RegExpExecArray | null;
  if ((m = /^(?:[A-Z][^—"\n]{1,40} — )?Whenever ~ attacks, blocks, or becomes the target of (a spell[^,]*), (.+)$/s.exec(l))) return [[`Whenever ~ attacks, ${m[2]}`, `Whenever ~ blocks, ${m[2]}`, `Whenever ~ becomes the target of ${m[1]}, ${m[2]}`]];
  if ((m = /^(?:[A-Z][^—"\n]{1,40} — )?When(?:ever)? ~ (enters|attacks|blocks|dies|becomes monstrous) or (becomes the target of [^,]+|becomes monstrous|deals combat damage to a player|leaves the battlefield), (.+)$/s.exec(l))) return [[`${m[1] === 'attacks' || m[1] === 'blocks' ? 'Whenever' : 'When'} ~ ${m[1]}, ${m[3]}`, `${/target|damage/.test(m[2]) ? 'Whenever' : 'When'} ~ ${m[2]}, ${m[3]}`]];
  return undefined;
});

// ————— Frasi generali —————

trule30(/^(.*\bthat (?:many|much)\b.*?),? and (.*\bthat (?:many|much)\b.*)$/, (st, m) => { const w = st.way && { ...st.way }; if (!sentence(st, m[1])) return false; st.way = w; return sentence(st, cap(m[2])); });
trule30(/^Add X (\{[WUBRGC]\}), where X is (.+)$/, (st, m) => { const n = number(st, m[2]); if (n === undefined) return false; st.steps.push({ op: 'mana', n, c: m[1][1] }); return true; });
/** "Target opponent may have you draw three cards." */
trule30(/^(Target opponent|That player|Defending player|They) may have (you .+|~ .+)$/, (st, m) => {
  const pv = player(st, m[1], true);
  if (!pv) return false;
  st.ply = pv;
  const t = inner(st, cap(m[2]));
  if (!t) return false;
  const s: Step = { op: 'may', by: pv, t, txt: `lo permetti? (${m[2].slice(0, 80)})` };
  st.steps.push(s); st.open = { op: 'may', at: s }; st.ply = pv;
  return true;
});
again(/^If (?:the player|that opponent) (doesn't|does), (.+)$/, (m) => `If that player ${m[1]}, ${m[2]}`);
// "from your library and/or graveyard".
again(/^(You may s|S)earch your library and\/or graveyard for (.+)$/, (m) => `${m[1]}earch your library and graveyard for ${m[2]}`);
trule30(/^If you search(?:ed)? your library this way, shuffle$/, (st) => { st.steps.push({ op: 'shuf', pv: 'you' }); return true; });
// "Put X counters on each of up to two target creatures, where X is …".
trule30(/^Put (\w+) ([+-]1\/[+-]1|[a-z]+) counters? on each of (.+?)(?:, where X is (.+))?$/, (st, m) => {
  const n = m[4] ? number(st, m[4]) : word(m[1]);
  if (n === undefined || /^(?:those|them)/.test(m[3])) return false;
  const r = perms(st, m[3], /^-|stun/.test(m[2]));
  return !!r && r.kind === 'perm' && counters(st, r.v, m[2], n);
});
// "Put up to X land cards from your hand onto the battlefield tapped".
trule30(/^(You may put|Put) (an?|up to \w+|any number of) (.+? cards?(?: with .+?)?) from your hand onto the battlefield( tapped)?( and attacking(?: that player| that opponent)?)?(?:, where X is (.+))?$/, (st, m) => {
  let c = count(m[2]);
  if (m[6]) { const n = /X/.test(m[2]) ? number(st, m[6]) : undefined; if (n === undefined) return false; c = { min: 0, max: n }; }
  const g = c && group(st, m[3].replace(/^an? /, '').replace(/, or /, ' or ').replace(/, /g, ' or ').replace(/^((?:[A-Z][a-z]+ or )+[A-Z][a-z]+) creature card/, '$1 card'), true);
  if (!c || !g) return false;
  const v = nv(st);
  st.steps.push({ op: 'zpick', v, z: 'hand', pv: 'you', g, min: 0, max: c.max }, { op: 'move', v, to: 'bf', ctl: 'you', ...(m[4] && { tap: true }) }, ...(m[5] ? [fx('atk', { v, ...(st.ply === 'ev' && { pv: 'ev' }) })] : []));
  setObj(st, { v, one: c.max === 1, kind: 'perm' });
  st.way = { v, verb: 'put' };
  return true;
});
trule30(/^You may put (an? .+? card(?: with .+?)?) from it onto the battlefield under your control( tapped and attacking.*)?$/, (st, m) => {
  if (!st.rest?.startsWith('hand:') || !sentence(st, `You may choose ${m[1]} from it`)) return false;
  const v = st.card!.v;
  st.steps.push({ op: 'move', v, to: 'bf', ctl: 'you' }, ...(m[2] ? [fx('atk', { v, ...(st.ply && { pv: st.ply }) })] : []));
  setObj(st, { v, one: true, kind: 'perm' });
  return true;
});
trule30(/^(You may put|Put) (any number of|up to \w+) (.+?) with total mana value (.+?) or less from among them (onto the battlefield|into your hand)( tapped)?$/, (st, m) => {
  const c = count(m[2]), tot = number(st, m[4]);
  const g = c && group(st, m[3], true);
  if (!c || !g || tot === undefined || !st.rest || st.rest.startsWith('hand:')) return false;
  const v = nv(st), rest = nv(st), src = st.rest;
  st.steps.push({ op: 'zpick', v, z: 'any', pv: '*', g: { ...g, of: src }, min: 0, max: c.max, tot }, { op: 'filt', v: rest, from: src, not: v }, { op: 'move', v, to: m[5][0] === 'o' ? 'bf' : 'hand', ...(m[5][0] === 'o' && { ctl: 'you' }), ...(m[6] && { tap: true }) });
  st.rest = rest;
  st.way = { v, verb: 'put' };
  setObj(st, { v, one: false, kind: m[5][0] === 'o' ? 'perm' : 'card' });
  return true;
});
trule30(/^(Destroy|Exile|Return) any number of target (.+?) with total (mana value|power) (\w+) or less( to their owners' hands)?$/, (st, m) => {
  const n = number(st, m[4]);
  const g = n === undefined ? undefined : group(st, m[2]);
  if (!g || (m[1] === 'Return') !== !!m[5]) return false;
  const v = nv(st);
  st.steps.push({ op: 'pick', v, g: { ...g, q: [[m[3] === 'power' ? 'pw' : 'mv', '<=', n!]] }, min: 0, max: 999, harm: true, tg: true }, fx('trim', { v, n, k: m[3] === 'power' ? 'pw' : 'mv' }));
  setObj(st, { v, one: false, kind: 'perm' });
  return sentence(st, m[5] ? "Return them to their owners' hands" : `${m[1]} them`);
});
/** Il totale scelto non può superare il limite: si tolgono gli ultimi scelti. */
defineFx('trim', (r, s) => { let left = num(r, s.n); r.c.o[s.v] = permsOf(r, s.v).filter((x) => { const k = s.k === 'pw' ? power(x) : cmcOf(x.obj); if (k > left) return false; left -= k; return true; }).map((x) => x.obj.id); });
again(/\beach (other )?(creature|permanent) you control that's an? (.+)$/, (m, s) => s.slice(0, m.index) + `each ${m[1] ?? ''}${m[3].split(/ or (?:an? )?/).map((w) => (/^token$/.test(w) ? `${m[2]} token` : w)).join(' or ')} you control`);
trule30(/^~ deals damage to each (player|opponent) equal to (.+ (?:that player|they) .+)$/, (st, m) => {
  const pv = player(st, `each ${m[1]}`, true), ply = st.ply, k = st.steps.length;
  st.ply = 'pc';
  const n = pv && number(st, m[2]);
  st.ply = ply;
  if (!pv || n === undefined) return false;
  const pre = st.steps.splice(k);
  st.steps.push({ op: 'forp', pv, as: 'pc', body: [...pre, { op: 'dmg', pv: 'pc', n: n as Num }] });
  return true;
});
again(/^(Create a token that's a copy of .+?) tapped and attacking that (?:player|opponent)(, except .+)?$/, (m) => `Create a tapped and attacking ${m[1].slice(9)}${m[2] ?? ''}`);
again(/^(.*)\bup to one hundred (target .+)$/i, (m) => `${m[1]}${m[1] ? 'any' : 'Any'} number of ${m[2]}`);
trule30(/^For as long as (?:that card remains|it remains|those cards remain) exiled, (?:its owner|their owners) may (play|cast) (?:it|them)$/, (st, m) => { if (st.way?.verb !== 'exiled') return false; st.steps.push(fx('playOwn', { v: st.way.v, cast: m[1] === 'cast' })); return true; });
defineFx('playOwn', (r, s) => { for (const o of cardsOf(r, s.v)) if (!s.cast || !isLand(o)) (r.state.impulse10 ??= []).push({ player: o.owner, obj: o.id, turn: r.state.turn, src23: r.source.id }); });
// Pagare punti vita invece del mana.
const plays = (xs: Step[], f: (s: Record<string, any>) => void): boolean => { let ok = false; for (const x of xs as Record<string, any>[]) { if (x.op === 'fx:play') { f(x); ok = true; } for (const k of ['t', 'e', 'body']) if (Array.isArray(x[k]) && plays(x[k], f)) ok = true; } return ok; };
trule30(/^If you cast (?:a spell|it|that card) this way, pay life equal to its mana value rather than pay(?:ing)? its mana cost$/, (st) => plays(st.steps, (x) => { x.life = true; }));
trule30(/^You may cast (?:that card|it) by paying life equal to (?:the spell's|its) mana value rather than paying its mana cost$/, (st) => { if (st.way?.verb !== 'exiled' || !st.card) return false; st.steps.push(fx('play', { v: st.card.v, until: 'turn', cast: true, life: true })); return true; });
// Lanciare adesso pagando.
trule30(/^You may cast (?:(it|that card)|(target (.+? card(?: with .+?)?) from (your graveyard|that player's graveyard|a graveyard|an opponent's graveyard))|an? (.+?) spell(?: with (mana value .+?))? from your (hand|graveyard)( without paying its mana cost)?)(,? and mana of any type can be spent to cast that spell)?$/, (st, m, s) => {
  if (m[1]) { if (!st.card?.one || st.way?.verb === 'exiled' && /exiled/.test(s)) return false; st.steps.push(fx('castPay', { v: st.card.v, any: !!m[9] })); st.way = { v: 'cast', verb: 'cast' }; return true; }
  if (m[2]) {
    const g = group(st, m[3], true);
    if (!g) return false;
    const pv = /^your/.test(m[4]) ? 'you' : /^that/.test(m[4]) ? st.ply : /^an opp/.test(m[4]) ? undefined : '*';
    if (!pv) return false;
    const v = nv(st);
    st.steps.push({ op: 'zpick', v, z: 'gy', pv, g, min: 0, max: 1 }, fx('castPay', { v, any: !!m[9], ex: true }));
    st.way = { v: 'cast', verb: 'cast' };
    return true;
  }
  const g = group(st, `${m[5]} card${m[6] ? ` with ${m[6]}` : ''}`, true);
  if (!g) return false;
  const v = nv(st);
  st.steps.push({ op: 'zpick', v, z: m[7] === 'hand' ? 'hand' : 'gy', pv: 'you', g, min: 0, max: 1 }, m[8] ? { op: 'cast', v, max: 1 } : fx('castPay', { v, any: false, ex: true }));
  st.way = { v: 'cast', verb: 'cast' };
  return true;
});
// "exile it instead": già compreso nel lancio pagando.
trule30(/^If (?:that spell|a spell cast this way|an instant or sorcery spell cast this way) would be put into (?:a|your) graveyard, exile it instead$/, (st) => st.steps.some((x) => (x.op as string) === 'fx:castPay' && (x as { ex?: boolean }).ex));
// Rimuovere segnalini da un bersaglio.
trule30(/^Remove (up to (\w+)|any number of|all|an?|one|two|three) (?:([+-]1\/[+-]1|[a-z]+) )?counters? from (.+)$/, (st, m) => {
  if (/^(?:~|it|among)\b/.test(m[4]) && m[4] !== '~') return false;
  const n = m[2] ? word(m[2]) : /^(?:any|all)/.test(m[1]) ? undefined : word(m[1]);
  if (m[2] && n === undefined) return false;
  const r = perms(st, m[4], true);
  if (!r || r.kind !== 'perm') return false;
  st.steps.push(fx('unctr', { v: r.v, ...(m[3] && { k: m[3] }), ...(n !== undefined && { n }) }));
  st.way = { v: r.v, verb: 'removed' };
  return true;
});
// "Create a X creature token and suspect it / attach ~ to it".
trule30(/^(Create an? .+? token(?: with .+)?|Cloak the top card of your library|Manifest the top card of your library|Amass .+?)(?:,? (?:and|then)) (suspect it|attach ~ to (?:it|the amassed Army)|goad it)$/, (st, m) => {
  const e = /^(?:Cloak|Manifest)/.test(m[1]);
  if (e) st.steps.push({ op: 'effp', pv: 'you', e: [], out: 'nato' }, fx('manifesta', { cloak: /^Cloak/.test(m[1]) }));
  else if (/^Amass/.test(m[1])) { if (!sentence(st, m[1])) return false; st.steps.push(fx('armata')); } else { if (!sentence(st, m[1])) return false; st.steps.push({ op: 'join', v: 'nato', from: [st.obj!.v] }); }
  setObj(st, { v: 'nato', one: true, kind: 'perm', tok: true });
  if (/^attach/.test(m[2])) { st.steps.push(fx('attach', { a: 'me', b: 'nato' })); return true; }
  return sentence(st, cap(m[2]));
});
defineFx('armata', (r) => { const x = r.state.battlefield.find((y) => y.controller === r.player && hasSubtype(y.obj, 'Army')); r.c.o.nato = x ? [x.obj.id] : []; });
/** Manifesta (o copre: in più egida {2}) la carta in cima. */
defineFx('manifesta', (r, s) => {
  const o = r.state.players[r.player].library.shift();
  r.c.o.nato = [];
  if (!o) return;
  o.faceDown = true;
  o.token = { power: 2, toughness: 2, colors: [], keywords: [] };
  (o.x11 ??= {}).manifest18 = true;
  const x = enterBattlefield(r.state, o, r.player);
  if (s.cloak) x.permKw = [...(x.permKw ?? []), 'g19:Ward {2}' as never];
  r.c.o.nato = [o.id];
  log(r.state, `${r.state.players[r.player].name} ${s.cloak ? 'copre' : 'manifesta'} la carta in cima al grimorio.`, r.player);
});
again(/^(?:Then )?[Mm]anifest dread, then attach ~ to (?:it|that creature)$/, () => undefined);
// Chi controlla un oggetto fa qualcosa: "the exiled card's owner …".
trule30(/^The exiled card's owner (.+)$/, (st, m) => { const v = nv(st), p = nv(st, 'p'); st.steps.push(fx('exw', { v }), { op: 'pof', v, out: p, own: true }); st.ply = p; if (/^may cast that card without paying its mana cost$/.test(m[1])) { st.steps.push(fx('castOwn', { v })); return true; } return sentence(st, `That player ${m[1]}`); });
defineFx('castOwn', (r, s) => { for (const o of cardsOf(r, s.v)) { const q = r.state.players[o.owner], i = q.exile.indexOf(o); if (i < 0 || isLand(o)) continue; q.exile.splice(i, 1); if (!castFreeAsAbility(r.state, o.owner, o, r.source.card.name)) q.exile.push(o); } });

// ————— Monete e dadi per ogni giocatore o creatura —————

trule30(/^Roll X six-sided dice$/, (st) => { if (word('X') === undefined) return false; st.steps.push(fx('dadiX')); return true; });
defineFx('dadiX', (r) => { let odd = 0; const n = r.c.x; for (let i = 0; i < n; i++) if (roll(r, 6) % 2) odd++; r.c.n.dispari = odd; r.c.n.pari = n - odd; log(r.state, `${n} dadi: ${odd} dispari, ${n - odd} pari.`, r.player); });
trule30(/^For each (odd|even) result, (.+)$/, (st, m) => { if (!st.steps.some((x) => (x.op as string) === 'fx:dadiX')) return false; const b = inner(st, m[2]); if (!b) return false; st.steps.push({ op: 'rep', n: { k: 'var', v: m[1] === 'odd' ? 'dispari' : 'pari' }, body: b }); return true; });
trule30(/^Flip a coin for each (.+)$/, (st, m) => {
  if (m[1] === 'opponent you have') { st.steps.push({ op: 'pset', out: 'opps', w: 'opp' }, fx('monete', { pv: 'opps' })); return true; }
  const g = group(st, m[1].replace(/^creature that isn't a Demon, Devil, or Imp$/, 'non-Demon non-Devil non-Imp creature'));
  if (!g) return false;
  const v = nv(st);
  st.steps.push({ op: 'sel', v, g }, fx('monete', { v }));
  return true;
});
defineFx('monete', (r, s) => { const h: number[] = [], t: number[] = []; for (const i of s.pv ? pls(r, s.pv) : ids(r, s.v)) (roll(r, 2) === 1 ? h : t).push(i); if (s.pv) { r.c.p.testa = h; r.c.p.croce = t; r.c.n.heads = h.length; r.c.n.tails = t.length; } else { r.c.o.testa = h; r.c.o.croce = t; } log(r.state, `Monete: ${h.length} testa, ${t.length} croce.`, r.player); });

// ————— Carte —————

as(/^you may put a land card from your hand onto the battlefield tapped\. If you do, draw a card and repeat this process\.$/, '§colosso');
defineFx('colosso', (r) => { r.c.q.unshift({ op: 'zpick', v: 'terra', z: 'hand', pv: 'you', g: { sp: 'land' }, min: 0, max: 1, txt: 'quale terra metti sul campo?' }, { op: 'if', c: { k: 'some', v: 'terra' }, t: [{ op: 'move', v: 'terra', to: 'bf', ctl: 'you', tap: true }, fx('pesca', { n: 1 }), fx('colosso')] }); });
defineFx('pesca', (r, s) => { drawCards(r.state, r.player, num(r, s.n)); });
as(/^create a tapped colorless land token named Everywhere that is every basic land type\.$/, '§ovunque');
defineFx('ovunque', (r) => { for (const x of cardTokens(r.state, r.player, { id: 'tok30-Everywhere', name: 'Everywhere', manaCost: '', cmc: 0, typeLine: 'Land — Plains Island Swamp Mountain Forest', oracleText: '', colors: [], colorIdentity: [], keywords: [], layout: 'normal', legality: 'legal', firstReleased: '' } as unknown as Card)) x.tapped = true; });
as(/^roll a d20\. When you do, (.+)$/, (m) => `Roll a d20. When you do, ${m[1]}`);
as(/^exile the top X cards of your library, where X is the number of creatures you control with power 4 or greater\. You may play those cards until your next end step\. At the beginning of your next end step, ~ deals 2 damage to each opponent for each of those cards that are still exiled\.$/, 'Exile the top X cards of your library, where X is the number of creatures you control with power 4 or greater. You may play those cards until your next end step. At the beginning of your next end step, §drago.');
defineFx('drago', (r, s) => { const n = ids(r, s.v).filter((id) => r.state.players.some((q) => q.exile.some((o) => o.id === id))).length; if (n) r.c.q.unshift({ op: 'pset', out: 'opps', w: 'opp' }, { op: 'dmg', pv: 'opps', n: 2 * n }); });
as(/^mill four cards, then you may return a non-Avatar creature card or a planeswalker card from your graveyard to your hand\.$/, 'Mill four cards. §balemurk');
defineFx('balemurk', (r) => { r.c.q.unshift({ op: 'zpick', v: 'presa', z: 'gy', pv: 'you', g: { sp: 'non-Avatar creature§planeswalker' }, min: 0, max: 1 }, { op: 'move', v: 'presa', to: 'hand' }); });
as(/^starting with you, each player may choose an artifact or enchantment you don't control\. Destroy each permanent chosen this way\.$/, '§druido');
defineFx('druido', (r) => { r.c.q.unshift({ op: 'pset', out: 'tutti', w: 'all' }, { op: 'join', v: 'scelti', from: [] }, { op: 'forp', pv: 'tutti', as: 'pc', body: [{ op: 'pick', v: 'uno', by: 'pc', g: { sp: 'artifact or enchantment', who: 'opp' }, min: 0, max: 1, harm: true }, { op: 'join', v: 'scelti', from: ['scelti', 'uno'] }] }, { op: 'kill', v: 'scelti' }); });
as(/^for each creature you control with power greater than that creature's base power, put a number of \+1\/\+1 counters on that creature equal to the difference\.$/, '§okinec');
defineFx('okinec', (r) => { for (const x of r.state.battlefield.filter((y) => y.controller === r.player && isCreature(y.obj))) { const d = power(x) - (x.obj.token?.power ?? (Number(x.obj.card.power) || 0)); if (d > 0) addPlusCounters(r.state, x, d); } refreshAttachments(r.state); });
as(/^for each creature token you control that entered this turn, create a tapped and attacking token that's a copy of that token\. At the beginning of the next end step, sacrifice those tokens\.$/, '§nuove>many. For each of those tokens, create a tapped and attacking token that\'s a copy of that token. Sacrifice those tokens at the beginning of the next end step.');
defineFx('nuove', (r) => { r.c.o.nuove = r.state.battlefield.filter((x) => x.controller === r.player && isCreature(x.obj) && !!x.obj.token && x.enteredTurn === r.state.turn).map((x) => x.obj.id); });
as(/^you may cast your commander from the command zone without paying its mana cost\.$/, '§comandante');
defineFx('comandante', (r) => { const cs = r.state.players[r.player].commandZone.filter((o) => o.isCommander).map((o) => o.id); r.c.o.cmd = cs; r.c.q.unshift({ op: 'may', t: [fx('cmdGo')], txt: 'lanci il comandante senza pagarne il costo?' }); });
defineFx('cmdGo', (r) => { const q = r.state.players[r.player], o = q.commandZone.find((c) => ids(r, 'cmd').includes(c.id)); if (!o) return; q.commandZone.splice(q.commandZone.indexOf(o), 1); if (castFreeAsAbility(r.state, r.player, o, r.source.card.name)) q.commanderCasts[o.id] = (q.commanderCasts[o.id] ?? 0) + 1; else q.commandZone.push(o); });
as(/^you may put a commander you own from the command zone onto the battlefield\. It gains haste\. Return it to the command zone at the beginning of the next end step\.$/, '§corriere>one. §rapida. At the beginning of the next end step, §inZona.');
defineFx('corriere', (r) => { const q = r.state.players[r.player], o = q.commandZone.find((c) => c.isCommander); r.c.o.corriere = []; if (!o) return; r.c.o.cmd = [o.id]; r.c.q.unshift({ op: 'may', t: [fx('cmdBf')], txt: `metti ${o.card.name} sul campo?` }); });
defineFx('cmdBf', (r) => { const q = r.state.players[r.player], o = q.commandZone.find((c) => ids(r, 'cmd').includes(c.id)); if (!o) return; q.commandZone.splice(q.commandZone.indexOf(o), 1); enterBattlefield(r.state, o, r.player); r.c.o.corriere = [o.id]; });
defineFx('rapida', (r, s) => { for (const x of permsOf(r, s.v)) x.permKw = [...(x.permKw ?? []), 'haste']; refreshAttachments(r.state); });
defineFx('inZona', (r, s) => { r.c.q.unshift({ op: 'move', v: s.v, to: 'exile' }, fx('inZona2', { v: s.v })); });
defineFx('inZona2', (r, s) => { for (const o of cardsOf(r, s.v)) { const q = r.state.players[o.owner]; if (q.exile.includes(o)) { q.exile.splice(q.exile.indexOf(o), 1); q.commandZone.push(o); } } });
as(/^reveal the top ten cards of your library\. For each card type, you may put a card of that type from among the revealed cards into your hand\. Put the rest on the bottom of your library in a random order\.$/, 'Reveal the top ten cards of your library. §atraxa. Put the rest on the bottom of your library in a random order.');
defineFx('atraxa', (r, s) => { const ts = ['Artifact', 'Battle', 'Creature', 'Enchantment', 'Instant', 'Land', 'Planeswalker', 'Sorcery']; r.c.q.unshift(...ts.flatMap((t): Step[] => [{ op: 'zpick', v: 'tipo', z: 'any', pv: '*', g: { sp: t.toLowerCase(), of: s.v }, min: 0, max: 1, txt: `quale carta ${t} prendi?` }, { op: 'filt', v: s.v, from: s.v, not: 'tipo' }, { op: 'move', v: 'tipo', to: 'hand' }])); });
as(/^exchange control of ~ and up to one target creature an opponent controls\. If you don't or can't make an exchange, sacrifice ~\. This ability still resolves if its target becomes illegal\.$/, 'Choose up to one target creature an opponent controls. §drake');
defineFx('drake', (r, s) => { const a = findPerm(r.state, r.source.id), b = permsOf(r, s.v)[0]; if (a && b && a.controller === r.player && b.controller !== r.player) { const p = b.controller; r.c.p.altro = [p]; r.c.o.lui = [a.obj.id]; r.c.q.unshift(fx('steal', { v: s.v, pv: 'you' }), fx('steal', { v: 'lui', pv: 'altro' })); } else if (a) r.c.q.unshift(fx('sacv', { v: 'me' })); });
as(/^each player sacrifices all other creatures they control\. Then each player returns all creature cards from their graveyard that weren't put there this way to the battlefield\.$/, '§portatore');
defineFx('portatore', (r) => { r.c.q.unshift({ op: 'zsel', v: 'vecchie', z: 'gy', pv: '*', g: { sp: 'creature' } }, { op: 'sel', v: 'vive', g: { sp: 'creature', ex: 'me' } }, { op: 'sac', v: 'vive' }, { op: 'move', v: 'vecchie', to: 'bf' }); });
as(/^you may search your library for exactly two cards not named ~ that have different names\. If you do, reveal those cards\. An opponent chooses one of them\. Put the chosen card into your hand and the other into your graveyard, then shuffle\.$/, '§runa');
defineFx('runa', (r) => { r.c.q.unshift({ op: 'may', t: [{ op: 'zpick', v: 'due', z: 'lib', pv: 'you', g: { sp: '' }, min: 2, max: 2, dif: true }, { op: 'ppick', out: 'avv', w: 'opp', harm: true }, { op: 'zpick', v: 'data', z: 'any', pv: '*', by: 'avv', g: { sp: '', of: 'due' }, min: 1, max: 1, worst: true }, { op: 'filt', v: 'altra', from: 'due', not: 'data' }, { op: 'move', v: 'data', to: 'hand' }, { op: 'move', v: 'altra', to: 'gy' }, { op: 'shuf', pv: 'you' }], txt: 'cerchi due carte?' }); });
as(/^that player gets two rad counters if they don't have any rad counters\. Otherwise, proliferate\.$/, 'If that player doesn\'t have any rad counters, that player gets two rad counters. Otherwise, proliferate.');
as(/^they get that many rad counters\.$/, 'That player gets X rad counters, where X is THATMANY.');
as(/^you get \{E\}\{E\}, then you may pay eight \{E\}\. If you pay, untap all creatures you control, and after this phase, there is an additional combat phase\.$/, 'You get {E}{E}. You may pay eight {E}. If you do, untap all creatures you control. If you do, §altroCombattimento');
defineFx('altroCombattimento', (r) => { extra(r.state); });
import { addExtraCombat11 as extra } from '../game.ts';
as(/^exile the top X cards of their library, where X is the amount of damage dealt\. You may cast any number of spells with mana value X or less from among them without paying their mana costs\.$/, "Exile the top X cards of that player's library, where X is THATMANY. You may cast any number of spells with mana value less than or equal to THATDMG from among them without paying their mana costs.");
as(/^choose up to one target creature spell or planeswalker spell\. (Its owner puts it .+)$/, 'Choose target creature or planeswalker spell. $1');
as(/^put a hexproof counter on target creature\. Then move any number of counters from among creatures you control onto that creature\.$/, 'Put a hexproof counter on target creature. §sposta');
defineFx('sposta', (r, s) => { r.c.q.unshift({ op: 'pick', v: 'da', g: { sp: 'creature', who: 'you', ex: s.v }, min: 0, max: 99, txt: 'da quali creature sposti i segnalini?' }, fx('sposta2', { da: 'da', a: s.v })); });
defineFx('sposta2', (r, s) => { const b = permsOf(r, s.a)[0]; if (!b) return; for (const x of permsOf(r, s.da)) for (const [k, n] of allCtr29(x)) if (!/stun|-1/.test(k) && x !== b) { takeCtr29(x, k, n); putCtr29(r.state, r.player, b, k, n); } refreshAttachments(r.state); });
as(/^put a flood counter on target land\. That land is an Island in addition to its other types for as long as it has a flood counter on it\.$/, "Put a flood counter on target land. It's an Island in addition to its other types.");
as(/^exile it\. If you do, exile the top card of your library\. Until the end of your next turn, you may play one of those cards\.$/, '§teschio');
defineFx('teschio', (r) => { r.c.q.unshift({ op: 'move', v: 'me', to: 'exile' }, { op: 'top', v: 'cima', pv: 'you', n: 1 }, { op: 'move', v: 'cima', to: 'exile' }, { op: 'join', v: 'due', from: ['me', 'cima'] }, fx('play', { v: 'due', until: 'next', one: true })); });
as(/^you may have an opponent gain control of it\. If you do, it's goaded for as long as they control it\.$/, '§turlough');
defineFx('turlough', (r) => { r.c.q.unshift({ op: 'may', t: [{ op: 'ppick', out: 'avv', w: 'opp', harm: true }, fx('steal', { v: 'me', pv: 'avv' }), fx('provocata')], txt: 'ne dai il controllo a un avversario?' }); });
defineFx('provocata', (r) => { const x = findPerm(r.state, r.source.id); if (x) (x.x11 ??= {}).goad = { by: r.player, turn: 1e9, src23: r.source.id }; });
as(/^an opponent chooses a permanent you control other than ~ and exiles it\.$/, '§granchio');
defineFx('granchio', (r) => { r.c.q.unshift({ op: 'ppick', out: 'avv', w: 'opp', harm: true }, { op: 'pick', v: 'tolto', by: 'avv', g: { sp: '', who: 'you', ex: 'me' }, min: 1, max: 1, harm: true }, { op: 'move', v: 'tolto', to: 'exile' }); });
as(/^each player loses a third of their life, rounded up\.$/, 'Each player loses a third of their life, rounded up.');
as(/^create a 3\/3 blue Illusion Villain creature token for each nontoken Villain you control\. Exile those tokens when ~ leaves the battlefield\.$/, () => undefined);
as(/^each player chooses two nontoken, non-Vehicle creatures they control\. Exile them until ~ leaves the battlefield\.$/, () => undefined);
as(/^each player creates a tapped 2\/2 black Bird creature token with flying\. The tokens are goaded for the rest of the game\.$/, 'Each player creates a tapped 2/2 black Bird creature token with flying. §perSempre');
defineFx('perSempre', (r, s) => { for (const x of permsOf(r, s.v)) (x.x11 ??= {}).goad = { by: r.player, turn: 1e9 }; });
as(/^you skip your next two turns\.$/, 'You skip your next turn. You skip your next turn.');
as(/^it becomes the creature type of your choice\.$/, () => undefined);
as(/^each opponent sacrifices a creature with the greatest power among creatures they control\. You gain life equal to the greatest power among creatures sacrificed this way\.$/, '§arcidemone');
defineFx('arcidemone', (r) => { r.c.q.unshift({ op: 'pset', out: 'opps', w: 'opp' }, { op: 'join', v: 'tot', from: [] }, { op: 'forp', pv: 'opps', as: 'pc', body: [{ op: 'pick', v: 'uno', by: 'pc', g: { sp: 'creature', pv: 'pc', ext: ['pw', 'max'] }, min: 1, max: 1, harm: true }, fx('sacv', { v: 'uno' }), { op: 'join', v: 'tot', from: ['tot', 'sacd'] }] }, { op: 'effp', pv: 'you', e: [{ kind: 'gainLife', n: -9999 } as never], x: { k: 'var', f: 'max', c: 'pw', v: 'tot' } }); });
as(/^for each opponent, choose a creature with the greatest power among creatures that player controls\. Destroy those creatures\.$/, '§felidar');
defineFx('felidar', (r) => { r.c.q.unshift({ op: 'pset', out: 'opps', w: 'opp' }, { op: 'join', v: 'tot', from: [] }, { op: 'forp', pv: 'opps', as: 'pc', body: [{ op: 'pick', v: 'uno', g: { sp: 'creature', pv: 'pc', ext: ['pw', 'max'] }, min: 1, max: 1, harm: true }, { op: 'join', v: 'tot', from: ['tot', 'uno'] }] }, { op: 'kill', v: 'tot' }); });
as(/^for each player, choose a creature with power 2 or less that player controls\. Then destroy all creatures except creatures chosen this way\.$/, '§ponte');
defineFx('ponte', (r) => { r.c.q.unshift({ op: 'pset', out: 'tutti', w: 'all' }, { op: 'join', v: 'salve', from: [] }, { op: 'forp', pv: 'tutti', as: 'pc', body: [{ op: 'pick', v: 'uno', g: { sp: 'creature', pv: 'pc', q: [['pw', '<=', 2]] }, min: 1, max: 1 }, { op: 'join', v: 'salve', from: ['salve', 'uno'] }] }, { op: 'sel', v: 'via', g: { sp: 'creature', ex: 'salve' } }, { op: 'kill', v: 'via' }); });
as(/^for each opponent, choose a nonland permanent that player controls\. Destroy one of them chosen at random\.$/, '§cannone');
defineFx('cannone', (r) => { r.c.q.unshift({ op: 'pset', out: 'opps', w: 'opp' }, { op: 'join', v: 'tot', from: [] }, { op: 'forp', pv: 'opps', as: 'pc', body: [{ op: 'pick', v: 'uno', g: { sp: 'nonland permanent', pv: 'pc' }, min: 1, max: 1, harm: true }, { op: 'join', v: 'tot', from: ['tot', 'uno'] }] }, fx('rand', { v: 'colpito', from: 'tot' }), { op: 'kill', v: 'colpito' }); });
as(/^look at the top two cards of your library, put them back in any order, then .+$/, () => undefined);
as(/^untap all creatures, then those creatures phase out until ~ leaves the battlefield\. .+$/, () => undefined);
as(/^choose a player at random\. That player exiles an instant or sorcery card from their graveyard\. Copy that card\. You may cast the copy without paying its mana cost\.$/, '§diavoli');
defineFx('diavoli', (r) => { const ps = alivePlayers(r.state).map((q) => q.id); r.c.p.caso = [ps[roll(r, ps.length) - 1]]; r.c.q.unshift({ op: 'zpick', v: 'carta', z: 'gy', pv: 'caso', by: 'caso', g: { sp: 'instant or sorcery' }, min: 1, max: 1, worst: true }, { op: 'move', v: 'carta', to: 'exile' }, fx('castCopy', { v: 'carta', max: 1 })); });
/** "Copy it. You may cast the copy without paying its mana cost." */
trule30(/^(?:Copy (it|that card|those cards|the exiled card|them)|(.+?) and copy (it|them))$/, (st, m) => { if (m[2] && !sentence(st, m[2])) return false; const r = st.card ?? st.obj; if (!r || r.kind !== 'card') return false; st.way = { v: r.v, verb: 'copiate' }; return true; });
trule30(/^You may cast (?:the copy|the copies|any number of the copies) without paying (?:its mana cost|their mana costs)$/, (st) => { if (st.way?.verb !== 'copiate') return false; st.steps.push(fx('castCopy', { v: st.way.v })); st.way = { v: 'cpy', verb: 'cast' }; return true; });
late30(/^(.+), then you may cast the copy without paying its mana cost$/, (st, m) => sentence(st, m[1]) && sentence(st, 'You may cast the copy without paying its mana cost'));
as(/^exile up to one target nonland card of each card type from your graveyard\. .+$/, () => undefined);
as(/^when you next cast an instant or sorcery spell this turn, copy that spell\..*$/i, (m) => cap(m[0]));
again(/^Copy the next (instant or sorcery) spell you cast this turn when you cast it$/, (m) => `When you next cast an ${m[1]} spell this turn, copy that spell. You may choose new targets for the copy`);
as(/^mill three cards\. Put a land card from among the milled cards into your hand\. If you can't, create a Treasure token\.$/, "Mill three cards. Put a land card from among them into your hand. If you didn't put a card into your hand this way, create a Treasure token.");
as(/^put a \+1\/\+1 counter on target creature you control\. Then ~ deals X damage to each opponent, where X is the number of modified creatures you control other than ~\.$/, 'Put a +1/+1 counter on target creature you control. Then ~ deals X damage to each opponent, where X is the number of other modified creatures you control.');
as(/^return a land you control$/, () => undefined);
as(/^flip a coin until you lose a flip\. Put a \+1\/\+1 counter on ~ for each flip you won\.$/, '§gatto');
defineFx('gatto', (r) => { let n = 0; while (n < 50 && roll(r, 2) === 1) n++; r.c.n.vinti = n; log(r.state, `Lanci di moneta vinti: ${n}.`, r.player); r.c.q.unshift({ op: 'ctr', v: 'me', n }); });
as(/^put a \+1\/\+1 counter on each creature you control that has a \+1\/\+1 counter on it\.$/, 'Put a +1/+1 counter on each creature with a +1/+1 counter on it you control.');
as(/^return it to the battlefield face down under your control\.$/, '§fenice');
defineFx('fenice', (r) => { const o = objOf(r, r.source.id), q = r.state.players[r.source.owner]; if (!o || !q.graveyard.includes(o)) return; q.graveyard.splice(q.graveyard.indexOf(o), 1); o.faceDown = true; o.token = { power: 2, toughness: 2, colors: [], keywords: [] }; enterBattlefield(r.state, o, r.player); });
as(/^put it into (?:its owner's|your) library third from the top\.$/, '§terza');
defineFx('terza', (r) => { r.c.q.unshift({ op: 'move', v: 'me', to: 'nth', n: 3 }); });
as(/^you may shuffle ~ into your library\.$/, '§rimescola');
defineFx('rimescola', (r) => { r.c.q.unshift({ op: 'may', t: [{ op: 'move', v: 'me', to: 'bottom' }, { op: 'shuf', pv: 'you' }], txt: 'la rimescoli nel grimorio?' }); });
as(/^you may put it onto the battlefield\.$/, '§narco');
defineFx('narco', (r) => { r.c.q.unshift({ op: 'may', t: [{ op: 'move', v: 'me', to: 'bf', ctl: 'you' }], txt: 'la metti sul campo?' }); });
as(/^you may put it on your choice of the top or bottom of its owner's library\.$/, '§sovrana');
defineFx('sovrana', (r) => { r.c.q.unshift({ op: 'opt', v: 'dove', options: ['lasciala nel cimitero', 'in cima', 'in fondo'], ai: 1, txt: 'dove la metti?' }, { op: 'if', c: { k: 'cmp', a: { k: 'var', v: 'dove' }, op: '=', b: 1 }, t: [{ op: 'move', v: 'me', to: 'top' }] }, { op: 'if', c: { k: 'cmp', a: { k: 'var', v: 'dove' }, op: '=', b: 2 }, t: [{ op: 'move', v: 'me', to: 'bottom' }] }); });
as(/^it gets \+X\/\+X until end of turn, where X is the greatest power among other Dragons you control and Dragon cards in your graveyard\.$/, '§skanos');
defineFx('skanos', (r) => { const n = Math.max(0, ...r.state.battlefield.filter((x) => x.controller === r.player && x.obj.id !== r.source.id && hasSubtype(x.obj, 'Dragon')).map(power), ...r.state.players[r.player].graveyard.filter((o) => hasSubtype(o, 'Dragon')).map((o) => Number(o.card.power) || 0)); r.c.q.unshift(fx('pump', { v: 'me', p: n, t: n })); });
as(/^search your library for a black card, a green card, and a blue card\. Put those cards into your graveyard, then shuffle\.$/, '§loto');
defineFx('loto', (r) => { r.c.q.unshift({ op: 'join', v: 'tre', from: [] }, ...['black', 'green', 'blue'].flatMap((c): Step[] => [{ op: 'zpick', v: 'una', z: 'lib', pv: 'you', g: { sp: c, ex: 'tre' }, min: 0, max: 1, txt: `quale carta (${c})?` }, { op: 'join', v: 'tre', from: ['tre', 'una'] }]), { op: 'move', v: 'tre', to: 'gy' }, { op: 'shuf', pv: 'you' }); });
as(/^if your life total is less than 7, your life total becomes 7\.$/, 'If you have 6 or less life, your life total becomes 7.');
as(/^(enchanted permanent's controller) sacrifices it\.$/, () => undefined);
as(/^remove all (\w+) counters from all (creatures|lands)\.$/, '§togli $1 $2');
defineFx('togli', (r, s) => { const [k, w] = String(s.a).split(' '); for (const x of r.state.battlefield) if (w === 'lands' ? isLand(x.obj) : isCreature(x.obj)) for (const [c, n] of allCtr29(x)) if (c === k) takeCtr29(x, c, n); refreshAttachments(r.state); });
as(/^move all \+1\/\+1 counters from all creatures onto it\.$/, '§cannibale');
defineFx('cannibale', (r) => { const me = findPerm(r.state, r.source.id); if (!me) return; let n = 0; for (const x of r.state.battlefield) if (x !== me && isCreature(x.obj) && (x.counters ?? 0) > 0) { n += x.counters!; x.counters = 0; } if (n) addPlusCounters(r.state, me, n); refreshAttachments(r.state); });
as(/^it deals (\d+) damage to a creature an opponent controls chosen at random\.$/, '§brace $1');
defineFx('brace', (r, s) => { r.c.q.unshift({ op: 'sel', v: 'loro', g: { sp: 'creature', who: 'opp' } }, fx('rand', { v: 'colpito', from: 'loro' }), { op: 'dmg', v: 'colpito', n: Number(s.a) }); });
as(/^each player sacrifices all lands they control except for three\.$/, '§bombe');
defineFx('bombe', (r) => { r.c.q.unshift({ op: 'pset', out: 'tutti', w: 'all' }, { op: 'forp', pv: 'tutti', as: 'pc', body: [{ op: 'pick', v: 'tieni', by: 'pc', g: { sp: 'land', pv: 'pc' }, min: 3, max: 3, txt: 'quali tre terre tieni?' }, { op: 'sel', v: 'via', g: { sp: 'land', pv: 'pc', ex: 'tieni' } }, { op: 'sac', v: 'via' }] }); });
as(/^each player who controls the most lands sacrifices two lands of their choice\.$/, '§hellion');
defineFx('hellion', (r) => { const n = (p: number) => r.state.battlefield.filter((x) => x.controller === p && isLand(x.obj)).length; const ps = alivePlayers(r.state).map((q) => q.id), top = Math.max(...ps.map(n)); r.c.p.piu = top ? ps.filter((p) => n(p) === top) : []; r.c.q.unshift({ op: 'forp', pv: 'piu', as: 'pc', body: [{ op: 'pick', v: 'via', by: 'pc', g: { sp: 'land', pv: 'pc' }, min: 2, max: 2, harm: true }, { op: 'sac', v: 'via' }] }); });
as(/^exile all cards from your library face down, then shuffle all cards from your graveyard into your library\.$/, '§invertitore');
defineFx('invertitore', (r) => { r.c.q.unshift({ op: 'zsel', v: 'lib', z: 'lib', pv: 'you', g: { sp: '' } }, { op: 'move', v: 'lib', to: 'exile' }, { op: 'zone2lib', pv: 'you', z: ['gy'] }); });
as(/^shuffle your hand and graveyard into your library, then draw seven cards\.$/, '§intreccio');
defineFx('intreccio', (r) => { r.c.q.unshift({ op: 'zone2lib', pv: 'you', z: ['hand', 'gy'] }, fx('pesca', { n: 7 })); });
as(/^draw two cards\. Then discard two cards unless you discard an instant or sorcery card or a creature card with flying\.$/, '§vapore');
defineFx('vapore', (r) => { r.c.q.unshift(fx('pesca', { n: 2 }), fx('vapore2')); });
defineFx('vapore2', (r) => { const h = r.state.players[r.player].hand.filter((o) => isType(o, 'Instant') || isType(o, 'Sorcery') || (isType(o, 'Creature') && hasKw(o, 'flying'))).map((o) => o.id); r.c.o.buone = h; const t: Step[] = [{ op: 'zpick', v: 'sc', z: 'hand', pv: 'you', g: { sp: '', of: 'buone' }, min: 1, max: 1, worst: true, txt: 'quale carta scarti?' }, { op: 'disc', v: 'sc' }], e: Step[] = [{ op: 'zpick', v: 'sc', z: 'hand', pv: 'you', g: { sp: '' }, min: 2, max: 2, worst: true, txt: 'quali carte scarti?' }, { op: 'disc', v: 'sc' }]; r.c.q.unshift(...(h.length ? [{ op: 'may', t, e, txt: 'scarti una sola carta (istantaneo, stregoneria o creatura con volare)?' } as Step] : e)); });
as(/^each player may search their library for a card and put that card into their hand\. Then each player who searched their library this way shuffles\.$/, '§cercanoTutti card hand all');
as(/^each opponent may search their library for a creature card and put it onto the battlefield\. Then each player who searched their library this way shuffles\.$/, '§cercanoTutti creature bf opp');
as(/^each other player may search their library for a land card and put that card onto the battlefield\. Then each player who searched their library this way shuffles\.$/, '§cercanoTutti land bf opp');
defineFx('cercanoTutti', (r, s) => { const [w, to, who] = String(s.a).split(' '); r.c.q.unshift({ op: 'pset', out: 'cerca', w: who as 'all' }, { op: 'forp', pv: 'cerca', as: 'pc', body: [{ op: 'may', by: 'pc', txt: 'cerchi nel grimorio?', t: [{ op: 'zpick', v: 'una', by: 'pc', pv: 'pc', z: 'lib', g: { sp: w === 'card' ? '' : w }, min: 0, max: 1 }, { op: 'move', v: 'una', to: to as 'hand', ...(to === 'bf' && { ctl: 'pc' }) }, { op: 'shuf', pv: 'pc' }] }] }); });
as(/^each opponent chooses .+$/, () => undefined);
as(/^each opponent creates a 1\/1 red Pirate creature token with .+$/, () => undefined);
as(/^each opponent exiles a card from their hand and may play that card for as long as it remains exiled\. Each spell cast this way costs \{1\} more to cast\. Each land played this way enters tapped\.$/, () => undefined);
as(/^you draw two cards and you lose 2 life$/, 'You draw two cards and you lose 2 life.');
as(/^return ~ to its owner's hand and venture into the dungeon\.$/, "Return ~ to its owner's hand. Venture into the dungeon.");
as(/^exile target creature an opponent controls until an opponent becomes the monarch\.$/, () => undefined);
as(/^destroy up to one other target creature\. Its controller amasses Goblins X, where X is that creature's power\. If you controlled that creature, draw a card\.$/, () => undefined);
as(/^exile up to one card of each card type from defending player's graveyard\. Put a \+1\/\+1 counter on ~ for each card exiled this way\.$/, '§gola');
defineFx('gola', (r) => { r.c.q.unshift({ op: 'join', v: 'gole', from: [] }, ...['Artifact', 'Battle', 'Creature', 'Enchantment', 'Instant', 'Land', 'Planeswalker', 'Sorcery'].flatMap((t): Step[] => [{ op: 'zpick', v: 'una', z: 'gy', pv: 'ev', g: { sp: t.toLowerCase(), ex: 'gole' }, min: 0, max: 1, txt: `quale carta ${t} esili?` }, { op: 'join', v: 'gole', from: ['gole', 'una'] }]), { op: 'move', v: 'gole', to: 'exile' }, { op: 'ctr', v: 'me', n: { k: 'size', v: 'gole' } }); });
as(/^each player chooses a creature type and returns any number of cards of that type from their graveyard to their hand\.$/, '§setaccio');
defineFx('setaccio', (r) => { r.c.q.unshift({ op: 'pset', out: 'tutti', w: 'all' }, { op: 'forp', pv: 'tutti', as: 'pc', body: [fx('setaccio2')] }); });
defineFx('setaccio2', (r) => { const p = pls(r, 'pc')[0]; const n = new Map<string, number>(); for (const o of r.state.players[p].graveyard) if (isType(o, 'Creature') || isType(o, 'Kindred')) for (const t of (o.card.typeLine.split(' // ')[0].split(' — ')[1] ?? '').split(' ').filter(Boolean)) n.set(t, (n.get(t) ?? 0) + 1); const ts = [...n].sort((a, b) => b[1] - a[1]).map(([t]) => t); if (!ts.length) return; r.c.q.unshift({ op: 'opt', v: 'tipoc', by: 'pc', options: ts, ai: 0, txt: 'scegli un tipo di creatura.' }, { op: 'zpick', v: 'riprese', z: 'gy', pv: 'pc', by: 'pc', g: { sp: '', chosen: ['ctype', 'tipoc'] }, min: 0, max: 99 }, { op: 'move', v: 'riprese', to: 'hand' }); });
as(/^choose a creature type\. Shuffle all creature cards of that type from your graveyard into your library\.$/, '§contadino');
defineFx('contadino', (r) => { r.c.p.pc = [r.player]; const n = new Map<string, number>(); for (const o of r.state.players[r.player].graveyard) if (isType(o, 'Creature')) for (const t of (o.card.typeLine.split(' // ')[0].split(' — ')[1] ?? '').split(' ').filter(Boolean)) n.set(t, (n.get(t) ?? 0) + 1); const ts = [...n].sort((a, b) => b[1] - a[1]).map(([t]) => t); if (!ts.length) return; r.c.q.unshift({ op: 'opt', v: 'tipoc', options: ts, ai: 0, txt: 'scegli un tipo di creatura.' }, { op: 'zsel', v: 'via', z: 'gy', pv: 'you', g: { sp: 'creature', chosen: ['ctype', 'tipoc'] } }, { op: 'move', v: 'via', to: 'bottom' }, { op: 'shuf', pv: 'you' }); });
as(/^destroy that creature and ~\.$/, 'Destroy that creature. Destroy ~.');
as(/^destroy both creatures\.$/, 'Destroy that creature. Destroy ~.');
as(/^put ~ on the bottom of its owner's library\. If you do, return the exiled cards to their owners' hands\.$/, '§macchia');
defineFx('macchia', (r) => { r.c.q.unshift({ op: 'move', v: 'me', to: 'bottom' }, fx('exw', { v: 'sue' }), { op: 'move', v: 'sue', to: 'hand' }); });
as(/^exile it, then return the top creature card of your graveyard to the battlefield\.$/, '§grifone');
defineFx('grifone', (r) => { const o = [...r.state.players[r.player].graveyard].reverse().find((c) => c.id !== r.source.id && isType(c, 'Creature')); r.c.o.cima = o ? [o.id] : []; r.c.q.unshift({ op: 'move', v: 'me', to: 'exile' }, { op: 'move', v: 'cima', to: 'bf', ctl: 'you' }); });
as(/^you may put the top creature card of defending player's graveyard onto the battlefield under your control\. If you do, ~ assigns no combat damage this turn\.$/, '§ossa');
defineFx('ossa', (r) => { const p = pls(r, 'ev')[0]; const o = p === undefined ? undefined : [...r.state.players[p].graveyard].reverse().find((c) => isType(c, 'Creature')); r.c.o.cima = o ? [o.id] : []; if (o) r.c.q.unshift({ op: 'may', t: [{ op: 'move', v: 'cima', to: 'bf', ctl: 'you' }, { op: 'effp', pv: 'you', e: [{ kind: 'c9', id: 'noCd20' } as never] }], txt: `prendi ${o.card.name}?` }); });
as(/^each creature you control named .+$/, () => undefined);
as(/^attach all Equipment on the battlefield to it\.$/, 'Attach all Equipment on the battlefield to ~.');
as(/^you may turn target creature with a morph ability face down\.$/, () => undefined);
as(/^choose any number of creatures with different powers\. Those creatures gain double strike until end of turn\.$/, '§sigarda');
defineFx('sigarda', (r) => { r.c.q.unshift({ op: 'pick', v: 'scelte', g: { sp: 'creature' }, min: 0, max: 99, txt: 'scegli creature con forze diverse.' }, fx('sigarda2')); });
defineFx('sigarda2', (r) => { const seen = new Set<number>(); r.c.o.scelte = permsOf(r, 'scelte').filter((x) => !seen.has(power(x)) && !!seen.add(power(x))).map((x) => x.obj.id); r.c.q.unshift(fx('pump', { v: 'scelte', kw: ['double strike'] })); });
as(/^put a time counter on it for each .+$/, () => undefined);
as(/^you get that many additional upkeep steps after this phase\.$/, () => undefined);
as(/^reveal the top card of your library and put it into your hand\. You lose life equal to that card's mana value if ~ isn't saddled\. Otherwise, each opponent loses that much life\.$/, '§bronco');
defineFx('bronco', (r) => { const o = r.state.players[r.player].library[0]; if (!o) return; const n = cmcOf(o), sad = !!findPerm(r.state, r.source.id)?.obj.saddled; log(r.state, `Rivela ${o.card.name}.`, r.player); r.c.o.cima = [o.id]; r.c.q.unshift({ op: 'move', v: 'cima', to: 'hand' }, { op: 'pset', out: 'chi', w: 'opp' }, { op: 'effp', pv: sad ? 'chi' : 'you', e: [{ kind: 'loseLife', n } as never] }); });
as(/^exile a permanent card from your graveyard at random, then create a tapped token that's a copy of that card\. If the exiled card is a land card, repeat this process\.$/, '§sin');
defineFx('sin', (r) => { r.c.q.unshift({ op: 'zpick', v: 'una', z: 'gy', pv: 'you', g: { sp: 'permanent' }, min: 1, max: 1, rand: true }, { op: 'move', v: 'una', to: 'exile' }, { op: 'copy', v: 'una', n: 1, fl: ['tap'] }, { op: 'if', c: { k: 'some', v: 'una', g: { sp: 'land' } }, t: [fx('sin')] }); });
as(/^exile cards from the top of your library until you exile a nonland card, then put that card into your hand\. If the card's mana value is 4 or greater, repeat this process\. ~ deals 1 damage to you for each card put into your hand this way\.$/, '§belzenlok');
defineFx('belzenlok', (r) => { r.c.q.unshift({ op: 'let', v: 'prese', n: 0 }, fx('belz2')); });
defineFx('belz2', (r) => { r.c.q.unshift({ op: 'until', v: 'una', rest: 'via', pv: 'you', g: { sp: 'nonland' }, n: 1 }, { op: 'move', v: 'via', to: 'exile' }, { op: 'if', c: { k: 'some', v: 'una' }, t: [{ op: 'move', v: 'una', to: 'hand' }, { op: 'let', v: 'prese', n: { k: 'var', v: 'prese', plus: 1 } }] }, { op: 'if', c: { k: 'some', v: 'una', g: { sp: '', q: [['mv', '>=', 4]] } }, t: [fx('belz2')], e: [{ op: 'dmg', pv: 'you', n: { k: 'var', v: 'prese' } }] }); });
as(/^look at the top four cards of your library\. You may put any number of (.+)$/, (m) => cap(m[0]));
as(/^choose a card in your hand\. (?:That player|Defending player) guesses .+$/, () => undefined);
as(/^exile the top card of each opponent's library face down\. You may look at and play those cards for as long as they remain exiled\.$/, "Exile the top card of each opponent's library. You may play those cards for as long as they remain exiled.");
as(/^exile the top card of each player's library with a collection counter on it\.$/, () => undefined);
as(/^each creature target opponent controls loses all abilities, becomes a Coward in addition to its other types, and has base power and toughness 1\/1\.$/, 'Choose target opponent. §codardi');
defineFx('codardi', (r, s) => { r.c.q.unshift({ op: 'sel', v: 'loro', g: { sp: 'creature', pv: s.p } }, { op: 'become', v: 'loro', p: 1, t: 1, sub: ['Coward'], add: true, lose: true, tag: 'codardi' }); });
as(/^any number of target noncreature artifacts you control become 3\/3 artifact creatures\. Sacrifice them at the beginning of the next end step\.$/, '§titano>many. Sacrifice them at the beginning of the next end step.');
defineFx('titano', (r) => { r.c.q.unshift({ op: 'pick', v: 'titano', g: { sp: 'noncreature artifact', who: 'you' }, min: 0, max: 99, tg: true, txt: 'quali artefatti diventano creature 3/3 (e si sacrificano a fine turno)?' }, { op: 'become', v: 'titano', p: 3, t: 3, ty: 'Artifact Creature', add: true, tag: 'titano' }); });

void late30; void body; void verb; void usesX; void bind; void cardOk; void ask; void bestCards; void toughness; void permValue0; void nm; void opponents; void castSpec16; void w9st; void transformPerm; void attack29; void ownCard;
export type { Permanent, StackItem };
