/**
 * Di che cosa vive un comandante (un tipo di creatura, i segnalini, il cimitero…) e quanto una carta gli serve.
 * Si guarda solo il testo stampato: è veloce anche su tutto il pool, senza analizzare le carte.
 */
import type { Card } from '@iac/cards';
import { frontTypeLine } from '@iac/cards';

export interface Theme {
  name: string;
  /** Il testo del comandante parla di questo. */
  wants: RegExp;
  /** La carta premia chi fa questo (vale di più). */
  pays: RegExp;
  /** La carta lo fa. */
  does: (text: string, type: string, c: Card) => boolean;
  /** Creature da mettere nel mazzo, se il tema ne vuole un numero diverso dal solito. */
  creatures?: number;
}

const has = (re: RegExp) => (text: string) => re.test(text);
const pow = (c: Card) => Number(c.power ?? c.faces?.[0]?.power ?? 0) || 0;

/** I temi che non dipendono da un tipo di creatura. I testi sono in minuscolo e senza le spiegazioni tra parentesi. */
export const THEMES: Theme[] = [
  { name: '+1/+1', wants: /\+1\/\+1 counter|counters? on (?:it|them|a creature)/, pays: /(?:with|if|whenever|each|twice|additional)[^.]*\+1\/\+1 counter|proliferate/, does: has(/\+1\/\+1 counter/) },
  { name: 'pedine', wants: /create[^.]*creature tokens?|(?:creature )?tokens you control|populate/, pays: /tokens? you control|creatures you control (?:get|have|gain)|whenever (?:a|another|one or more)[^.]*creatures?[^.]* enters?|twice that many|populate/, does: has(/creates? [^.]*creature tokens?/) },
  { name: 'sacrificio', wants: /sacrifice (?:a|an|another|one|two|any)|whenever (?:a|another|one or more)[^.]*(?:creatures?|permanents?)[^.]* dies?|creatures? (?:you control )?(?:die|dies)/, pays: /whenever (?:~|this creature|a|another|one or more)[^.]* (?:die|dies)|whenever you sacrifice/, does: has(/sacrifice (?:a|an|another) |when (?:this creature|~) dies|creates? [^.]*creature tokens?/) },
  { name: 'cimitero', wants: /(?:from|in|into) (?:your|a|their|each|its owner's) graveyards?|\bmills?\b/, pays: /(?:from|in) your graveyard|from a graveyard|escape|flashback/, does: has(/\bmills?\b|into your graveyard|surveil|(?:from|in) (?:your|a) graveyard/) },
  { name: 'artefatti', wants: /artifact|treasure|\bclue|\bfood\b/, pays: /artifacts? you control|artifact (?:spell|enters|creature)|for each artifact|affinity for artifacts/, does: (t, y) => /\bArtifact\b/.test(y) || /(?:treasure|clue|food|thopter|construct|servo)[^.]* tokens?/.test(t), creatures: 22 },
  { name: 'incantesimi', wants: /enchantment|constellation/, pays: /constellation|enchantments? you control|enchantment (?:spell|enters)|for each enchantment/, does: (_t, y) => /\bEnchantment\b/.test(y), creatures: 20 },
  { name: 'equipaggiamenti', wants: /equip|\bauras?\b|enchanted creature|attached/, pays: /equipment (?:you control|spell)|equip abilit|\bauras? (?:you control|spell)|attached to it|equipped creature|enchanted creature/, does: (t, y) => /\b(?:Equipment|Aura)\b/.test(y) && /(?:equipped|enchanted) creature (?:gets|has|gains)/.test(t), creatures: 20 },
  { name: 'istantanei e stregonerie', wants: /instant or sorcery|instant and sorcery|noncreature spell|magecraft|prowess|copy (?:target|that|it)[^.]*spell/, pays: /instant (?:or|and|and\/or) sorcery|noncreature spell|magecraft|prowess/, does: (_t, y, c) => /\b(?:Instant|Sorcery)\b/.test(y) && c.cmc <= 4, creatures: 16 },
  { name: 'punti vita', wants: /whenever [^.]*gains? life|gained|life total|lifelink/, pays: /whenever you gain life|if you gained life|life you gained/, does: has(/you gain (?:\d+|x|that much) life|lifelink|gain 1 life/) },
  { name: 'terre', wants: /landfall|lands? (?:you control )?enters?|play (?:an|two|any number of) additional lands?|lands? (?:cards? )?from your graveyard|for each land|number of lands/, pays: /landfall|whenever a land|number of lands you control|for each land you control/, does: has(/additional land|search your library for [^.]*(?:basic land|land card|forest|plains|island|swamp|mountain)/) },
  { name: 'pescare', wants: /whenever you draw|second card each turn|for each card (?:in your hand|you'?ve? drawn)|cards in your hand/, pays: /whenever you draw|cards in your hand|no maximum hand size/, does: has(/draws? (?:two|three|four|x|that many|cards|a card)/) },
  { name: 'scartare', wants: /discards?|madness/, pays: /whenever [^.]*discards?|madness|hellbent/, does: has(/discards?/) },
  { name: 'attacco', wants: /whenever (?:you attack|a creature|another|one or more|[^.~]*creatures? you control)[^.]*(?:attacks?|combat damage)|whenever you attack|attacking creatures?|additional combat/, pays: /whenever [^.]*(?:creatures? you control attacks?|creatures? you control deals? combat damage|you attack)|attacking creatures|additional combat|double strike/, does: (t, y, c) => /\bCreature\b/.test(y) && c.cmc <= 4 && /haste|menace|can't be blocked|double strike|whenever (?:~|this creature) (?:attacks|deals combat damage)/.test(t), creatures: 30 },
  { name: 'volare', wants: /creatures?[^.]* with flying|flying creatures?/, pays: /creatures?[^.]* with flying/, does: (t, y) => /\bCreature\b/.test(y) && /\bflying\b/.test(t), creatures: 30 },
  { name: 'colossi', wants: /power (?:4|5|6) or greater|greatest power|mana value (?:5|6|7) or greater|total power/, pays: /power (?:4|5) or greater|greatest power/, does: (_t, y, c) => /\bCreature\b/.test(y) && pow(c) >= 4 && pow(c) >= c.cmc - 1, creatures: 30 },
  { name: 'entrare', wants: /exile (?:up to one )?(?:another )?target [^.]*(?:return|then return)|enters? the battlefield causes|abilities? triggers? an additional time|return (?:another )?target [^.]* you control to (?:its|their) owner/, pays: /return (?:it|that card|them) to the battlefield under|triggers an additional time/, does: (t, y) => /\bCreature\b/.test(y) && /when (?:~|this creature) enters/.test(t), creatures: 30 },
  { name: 'danno a tutti', wants: /each opponent loses|(?:damage to|loses?)[^.]*each (?:opponent|player)|noncombat damage|whenever an opponent loses/, pays: /whenever an opponent (?:loses|is dealt)|noncombat damage/, does: has(/each opponent loses|damage to each (?:opponent|player)/) },
  { name: 'leggendarie', wants: /legendary (?:creatures?|permanents?|spells?)|historic/, pays: /legendary (?:creatures?|permanents?|spells?)|historic/, does: (_t, y) => /\bLegendary\b/.test(y) },
  { name: 'planeswalker', wants: /planeswalkers? you control|loyalty|planeswalker spell/, pays: /planeswalkers? you control|loyalty abilit|proliferate/, does: (_t, y) => /\bPlaneswalker\b/.test(y), creatures: 18 },
  { name: 'veleno', wants: /poison|toxic|infect/, pays: /poison|proliferate|corrupted/, does: has(/toxic|infect|poison/), creatures: 30 },
  { name: 'energia', wants: /\{e\}/, pays: /\{e\}/, does: has(/\{e\}/) },
  { name: 'veicoli', wants: /vehicles?|\bcrews?\b/, pays: /vehicles?|\bcrews?\b/, does: (_t, y) => /\bVehicle\b/.test(y) },
];

/** Il testo di tutte le facce, in minuscolo, senza spiegazioni e con il proprio nome sostituito da "~". */
export function plainText(c: Card): string {
  const raw = [c.oracleText, ...(c.faces ?? []).map((f) => f.oracleText)].filter(Boolean).join('\n');
  const short = c.name.split(/,| \/\/ /)[0];
  return raw.split(c.name).join('~').split(short).join('~').replace(/\([^)]*\)/g, '').toLowerCase();
}

export const subtypesOf = (c: Card): string[] => (frontTypeLine(c).split(/ [—-] /)[1] ?? '').trim().split(/\s+/).filter(Boolean);

/** "Elf" → anche "Elves"; "Zombie" → "Zombies". */
const plural = (t: string) => (t === 'Elf' ? 'elves' : t === 'Dwarf' ? 'dwarves' : t === 'Wolf' ? 'wolves' : t === 'Werewolf' ? 'werewolves' : t === 'Mouse' ? 'mice' : /(?:s|x|ch|sh)$/.test(t) ? `${t.toLowerCase()}(?:es)?` : /[^aeiou]y$/.test(t) ? `${t.toLowerCase().slice(0, -1)}ies` : `${t.toLowerCase()}s`);
const tribeRe = (t: string) => new RegExp(`\\b(?:${t.toLowerCase()}|${plural(t)})\\b`);

export interface DeckPlan {
  themes: Theme[];
  /** Tipi di creatura che il comandante vuole. */
  tribes: string[];
  /** Quanto serve una carta: 0 = niente di particolare. */
  synergy: (c: Card) => number;
  creatures: number;
}

/**
 * Il piano di un comandante. `types`: tutti i tipi di creatura che esistono nel pool.
 * `crowd`: quante creature di un tipo ci sono nei suoi colori; serve ai comandanti che non chiedono niente di preciso.
 */
export function planFor(commander: Card, types: ReadonlySet<string>, crowd: (type: string) => number = () => 0): DeckPlan {
  // Le pedine che crea ("create a 1/1 green Elf Warrior creature token") contano come tema di quel tipo solo se il testo ne parla altrove.
  const text = plainText(commander);
  const rest = text.replace(/creates? [^.]*? tokens?/g, '');
  const words = new Set(rest.match(/[a-z'-]+/g) ?? []);
  const tribes = [...types].filter((t) => (words.has(t.toLowerCase()) || tribeRe(t).test(rest)) && !NOT_TRIBES.has(t));
  const themes = THEMES.filter((t) => t.wants.test(text));
  if (!themes.length && !tribes.length) {
    // Non chiede niente di preciso: si gioca con i suoi simili, se sono abbastanza (Avacyn con gli Angeli).
    const kin = subtypesOf(commander).filter((t) => !NOT_TRIBES.has(t) && crowd(t) >= 20).sort((a, b) => crowd(a) - crowd(b))[0];
    if (kin) tribes.push(kin);
  }
  const res = tribes.map(tribeRe);
  // Con tanti temi insieme, ognuno pesa un po' meno: il mazzo resta concentrato sulle carte che ne toccano più di uno.
  const w = themes.length > 3 ? 0.7 : 1;
  return {
    themes, tribes,
    creatures: tribes.length ? 32 : themes.length ? Math.round(themes.reduce((s, t) => s + (t.creatures ?? 26), 0) / themes.length) : 28,
    synergy: (c) => {
      const t = plainText(c);
      const y = frontTypeLine(c);
      let v = 0;
      for (const th of themes) v += w * ((th.pays.test(t) ? 1.2 : 0) + (th.does(t, y, c) ? 1 : 0));
      if (tribes.length) {
        const sub = subtypesOf(c);
        if (tribes.some((x) => sub.includes(x)) || /\bchangeling\b/.test(t)) v += 1.6;
        if (res.some((re) => re.test(t))) v += 1.4;
        else if (/choose a creature type|chosen type/.test(t)) v += 1.2;
      }
      return v;
    },
  };
}
/** Parole che nel testo di una carta quasi mai indicano il tipo di creatura. */
const NOT_TRIBES = new Set(['Time', 'Lord', 'Doctor', 'Wall', 'Hero', 'Villain', 'Mount', 'Role', 'Army', 'Survivor', 'Citizen', 'Employee', 'Guest', 'Performer', 'Clue', 'Processor', 'Spawn', 'Scion', 'Germ', 'Egg', 'Phyrexian',
  'Equipment', 'Aura', 'Saga', 'Vehicle', 'Forest', 'Island', 'Swamp', 'Mountain', 'Plains', 'Treasure', 'Food', 'Shrine', 'Cave', 'Gate', 'Background', 'Cartouche', 'Adventure', 'Omen', 'Blood', 'Class']);
