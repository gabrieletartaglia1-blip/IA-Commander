/** Trasformarsi: "As ~ transforms into ~, …" (non è un innesco: succede mentre si trasforma) e il retro di Sephiroth. */
import { parseEffects } from '../abilities.ts';
import type { Effect } from '../abilities.ts';
import { askOpt10, creaturesOf, findPerm, log, permValue0, sacrifice } from '../game.ts';
import { drawCards } from './draw.ts';
import { c9, defineEffect, defineLine, defineWhole } from './w29-reg-triggers.ts';

/** Il campo `xfAs` del copione: lo esegue `transformPerm` in game.ts. Solo effetti senza bersaglio (non passa dalla pila). */
defineLine((script, line) => {
  const m = /^(?:[A-Z][\w' ]+ — )?As ~ transforms into ~, (you get an emblem with .+)$/s.exec(line);
  if (!m) return false;
  const effects = parseEffects(m[1].charAt(0).toUpperCase() + m[1].slice(1));
  if (!effects?.length || effects.some((e: Effect) => e.kind !== 'emblem')) return false;
  (script.x11 ??= {}).xfAs = JSON.stringify(effects);
  return true;
});

/** "You may sacrifice any number of other creatures. If you do, draw that many cards". */
defineWhole((s) => (/^You may sacrifice any number of other creatures\. If you do, draw that many cards\.?$/i.test(s) ? [c9('sacOthersDraw')] : undefined));
defineEffect({
  id: 'sacOthersDraw',
  resolve: ({ state, player, source }) => {
    const xs = creaturesOf(state, player).filter((x) => x.obj.id !== source.id).sort((a, b) => permValue0(a) - permValue0(b));
    if (!xs.length) return true;
    // L'IA sacrifica solo pedine, al massimo tre.
    const ai = xs.flatMap((x, i) => (x.obj.token || x.obj.isToken ? [i] : [])).slice(0, 3);
    askOpt10(state, player, source, { why: 'sacOthersDraw', options: xs.map((x) => x.obj.card.name), min: 0, max: xs.length, ai, ids: xs.map((x) => x.obj.id) }, 'quali altre creature sacrifichi? (peschi altrettante carte)');
    return true;
  },
  pick: ({ state, player, ids, picks }) => {
    let n = 0;
    for (const i of picks) {
      const x = findPerm(state, ids[i]);
      if (x && x.controller === player) { sacrifice(state, x); n++; }
    }
    if (n) {
      log(state, `${state.players[player].name} sacrifica ${n} creature e pesca ${n} carte.`, player);
      drawCards(state, player, n);
    }
    return true;
  },
});
