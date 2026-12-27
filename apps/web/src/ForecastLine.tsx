import { useMemo } from 'react';
import { findPerm, forecastCombat, type CombatForecast, type CombatPlan, type GameState, type PlayerId } from '@iac/engine';

/** La previsione per la dichiarazione che si sta preparando; si rifà solo se cambiano il piano o il tavolo. */
export function useForecast(s: GameState, me: PlayerId, plan: CombatPlan | undefined): CombatForecast | undefined {
  const key = plan && JSON.stringify([
    plan, s.turn, s.step, s.nextId, s.log.length, s.log.at(-1)?.text, s.stack.length, s.attacks,
    s.players.map((p) => [p.life, p.poison, p.prevent, p.lost]),
    s.battlefield.map((x) => [x.obj.id, x.tapped, x.damage, x.counters, x.regen, x.bonus?.power, x.bonus?.toughness]),
  ]);
  return useMemo(() => plan && forecastCombat(s, me, plan), [s, me, key]);
}

/** Come va a finire il combattimento, in una o due righe. */
export function ForecastLine({ s, me, f, mode, chosen }: { s: GameState; me: PlayerId; f: CombatForecast | undefined; mode: 'attack' | 'block'; /** Ci sono già attaccanti o bloccanti scelti. */ chosen: boolean }) {
  if (!f) return chosen ? <span className="forecast muted">Con queste scelte non riesco a fare una previsione: forse manca qualcosa (per esempio il secondo bloccante contro minaccia).</span> : null;
  const name = (id: number) => { const p = findPerm(s, id)!; return p.obj.faceDown && p.controller !== me ? 'una creatura a faccia in giù' : p.obj.card.name; };
  /** "Orso ×2, Elfo". */
  const list = (ids: number[]) => { const n = new Map<string, number>(); for (const id of ids) n.set(name(id), (n.get(name(id)) ?? 0) + 1); return [...n].map(([k, c]) => (c > 1 ? `${k} ×${c}` : k)).join(', '); };
  const mine = f.dies.filter((id) => findPerm(s, id)?.controller === me);
  const theirs = f.dies.filter((id) => findPerm(s, id)?.controller !== me);
  const row = (id: PlayerId) => {
    const p = f.players.find((x) => x.player === id);
    const who = id === me ? '' : `${s.players[id].name}: `;
    if (!p) return id === me ? 'Non subisci danni' : '';
    const diff = p.life.to - p.life.from;
    return [
      p.damage ? `${id === me ? 'Subisci' : `${who}subisce`} ${p.damage} ${p.damage === 1 ? 'danno' : 'danni'}` : id === me ? 'Non subisci danni' : `${who}nessun danno`,
      diff ? ` (vita ${p.life.from} → ${p.life.to})` : '',
      p.poison.to !== p.poison.from ? ` · ☠ veleno ${p.poison.from} → ${p.poison.to}` : '',
      p.commander ? ` · ⚔ danni da comandante ${p.commander.to}/21` : '',
    ].join('');
  };
  const targets = s.players.filter((p) => p.id !== me && f.players.some((x) => x.player === p.id));
  const out = (id: PlayerId) => f.players.some((x) => x.player === id && x.out);
  return (
    <span className="forecast" title="Prevista con le regole della partita, supponendo che nessuno lanci magie o usi abilità">
      <span className="forecast-head">{mode === 'block' ? (chosen ? 'Con questi blocchi' : 'Se non blocchi') : 'Se nessuno blocca'}, senza contare le risposte:</span>
      {mode === 'block' ? (
        <span>{out(me) && <b className="lethal">LETALE</b>} {row(me)}.</span>
      ) : targets.length ? (
        targets.map((p) => <span key={p.id}>{row(p.id)}{out(p.id) && <> <b className="lethal good">ELIMINATO</b></>}</span>)
      ) : (
        <span>nessun danno ai giocatori.</span>
      )}
      {mode === 'attack' && f.players.some((x) => x.player === me) && <span className={out(me) ? 'warn' : ''}>Tu: vita {f.players.find((x) => x.player === me)!.life.from} → {f.players.find((x) => x.player === me)!.life.to}</span>}
      {theirs.length > 0 && <span>💀 {mode === 'block' ? 'Muoiono degli attaccanti' : 'Muoiono degli avversari'}: {list(theirs)}</span>}
      {mine.length > 0 && <span className="warn">💀 Perdi: {list(mine)}</span>}
    </span>
  );
}
