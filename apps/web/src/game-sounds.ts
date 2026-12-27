/** Quali suoni fare: si confronta com'era la partita prima con com'è adesso. Nessun audio qui, solo la scelta. */
import type { CardObject, GameState, PlayerId } from '@iac/engine';
import { isCreature, isLand, isType } from '@iac/engine';

export type GameSound =
  | 'victory' | 'defeat' | 'turn' | 'attack' | 'block'
  | 'hitSmall' | 'hitMid' | 'hitBig' | 'gain' | 'death'
  | 'castCreature' | 'castArtifact' | 'castEnchantment' | 'castSpell' | 'castWalker' | 'trigger'
  | 'land' | 'token' | 'draw';

/** Dal più importante: se succedono troppe cose insieme si sentono solo le prime. */
const ORDER: GameSound[] = [
  'victory', 'defeat', 'turn', 'hitBig', 'attack', 'castWalker', 'castCreature', 'castSpell', 'castArtifact', 'castEnchantment',
  'death', 'hitMid', 'block', 'hitSmall', 'gain', 'land', 'token', 'draw', 'trigger',
];
/** Quanti suoni al massimo per ogni cambiamento della partita. */
export const MAX_AT_ONCE = 3;

export interface SoundSnapshot {
  active: PlayerId;
  life: number[];
  hand: number;
  stack: Set<number>;
  field: Map<number, { land: boolean }>;
  attacks: number;
  blocks: number;
  lost: boolean;
  over: boolean;
  mulligan: boolean;
}

export function soundSnapshot(s: GameState, me: PlayerId): SoundSnapshot {
  return {
    active: s.active,
    life: s.players.map((p) => p.life),
    hand: s.players[me].hand.length,
    stack: new Set(s.stack.map((x) => x.id)),
    field: new Map(s.battlefield.map((x) => [x.obj.id, { land: isLand(x.obj) }])),
    attacks: s.attacks.length,
    blocks: s.blocks.length,
    lost: s.players[me].lost,
    over: s.step === 'gameOver',
    mulligan: s.step === 'mulligan',
  };
}

function castSound(o: CardObject): GameSound {
  if (isType(o, 'Planeswalker')) return 'castWalker';
  if (isCreature(o)) return 'castCreature';
  if (isType(o, 'Artifact')) return 'castArtifact';
  if (isType(o, 'Enchantment')) return 'castEnchantment';
  return 'castSpell';
}

/** I suoni per passare da `was` alla partita di adesso, dal più importante, senza doppioni. */
export function soundsBetween(was: SoundSnapshot, s: GameState, me: PlayerId): GameSound[] {
  const now = soundSnapshot(s, me);
  if (now.over && !was.over) return s.winner === me ? ['victory'] : was.lost ? [] : ['defeat'];
  if (now.lost && !was.lost) return ['defeat'];
  const out = new Set<GameSound>();
  if (now.mulligan) return [];
  if (now.active !== was.active && now.active === me) out.add('turn');
  for (const it of s.stack) if (!was.stack.has(it.id)) out.add(it.kind === 'spell' ? castSound(it.source) : 'trigger');
  for (const x of s.battlefield) {
    if (was.field.has(x.obj.id)) continue;
    if (x.obj.token || x.obj.isToken) out.add('token');
    else if (isLand(x.obj)) out.add('land');
  }
  // Una pedina che sparisce non finisce in nessuna zona; le altre carte contano solo se vanno al cimitero.
  const graves = new Set(s.players.flatMap((p) => p.graveyard.map((o) => o.id)));
  for (const [id, x] of was.field) if (!now.field.has(id) && !x.land && graves.has(id)) out.add('death');
  if (now.attacks > 0 && !was.attacks) out.add('attack');
  if (now.blocks > 0 && !was.blocks) out.add('block');
  const change = now.life.map((l, i) => l - (was.life[i] ?? l));
  const hit = -Math.min(0, ...change);
  if (hit > 0) out.add(hit >= 10 ? 'hitBig' : hit >= 4 ? 'hitMid' : 'hitSmall');
  if (Math.max(0, ...change) > 0) out.add('gain');
  if (now.hand > was.hand) out.add('draw');
  return ORDER.filter((x) => out.has(x)).slice(0, MAX_AT_ONCE);
}
