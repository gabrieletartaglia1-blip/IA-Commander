/**
 * Che lavoro fa una carta in un mazzo, per confrontarne due: serve ai consigli di sostituzione.
 * Si guarda solo il testo stampato (veloce anche su tutto il pool), quindi qualche carta può sfuggire.
 */
import type { Card, Color } from '@iac/cards';
import { frontTypeLine } from '@iac/cards';
import { plainText } from './deck-themes.ts';

/** I lavori, con come si dicono: "accelera il mana". I testi sono in minuscolo, senza spiegazioni e con "~" al posto del nome. */
const JOBS = {
  ramp: ['accelera il mana', /\badds? (?:\{|an additional|one mana|two mana|three mana|that much|x mana|an amount)|search your library for [^.]*\b(?:land|forest|plains|island|swamp|mountain)s?\b[^.]*battlefield|creates? [^.]*treasure token|play (?:an|two|three) additional lands?/],
  discount: ['fa costare meno le tue magie', /spells? (?:you cast )?(?:of the chosen type )?(?:you cast )?costs? \{\w\}(?:\{\w\})* less/],
  draw: ['fa pescare carte', /(?:^|[\s,.])(?:you (?:may )?draw|draw|draws) (?:a card|cards|that many|x|an additional|two|three|four|five|six|seven)\b|exile the top [^.]*\.[^.]*you may (?:play|cast)|look at the top [^.]*\.[^.]*into your hand|(?:play|cast) [^.]*from the top of your library/m],
  tutor: ['cerca una carta nel mazzo', /search your library for (?![^.]*\b(?:land|forest|plains|island|swamp|mountain)s?\b)/],
  counter: ['neutralizza le magie', /counter target/],
  removal: ['toglie un permanente avversario', /\b(?:destroy|exile) (?:up to \w+ )?(?:other |another )?target (?![^.]*\b(?:cards?|you control)\b)[^.]*(?:creature|permanent|artifact|enchantment|planeswalker)|damage to (?:any (?:other )?target|(?:up to \w+ )?target (?:\w+ )?(?:creature|planeswalker))|return (?:up to \w+ )?target (?![^.]*\b(?:cards?|you control)\b)[^.]*owner's hand|target creature gets -|fights? (?:up to one )?(?:another )?target|owner of target [^.]*shuffles it|(?:target|each) (?:player|opponent) sacrifices/],
  wipe: ['ripulisce il tavolo', /\b(?:destroy|exile) (?:all|each) (?!cards?\b|other cards?\b)[^.]*(?:creature|permanent|artifact|enchantment|planeswalker)|\b(?:all|each) (?:other )?(?:non\w+ )?creatures?[^.]* gets? -|damage to each (?:other )?(?:creature|nonflying)|return (?:all|each) [^.]*(?:permanent|creature)[^.]*owner|^overload /m],
  protect: ['protegge le tue carte', /(?:creatures?|permanents?|commanders?|equipped creature|enchanted creature|target [^.]*you control|you) [^.]*\b(?:gains?|have|has)\b[^.]*\b(?:hexproof|shroud|indestructible|protection from|ward)\b|phases? out|exile [^.]*you control[^.]*(?:then )?return [^.]*battlefield/],
  equip: ['potenzia una creatura', /(?:equipped|enchanted) creature (?:gets|has|gains|deals)/],
  pump: ['rinforza le tue creature', /creatures? (?:you control |of the chosen type )[^.]*(?:gets? \+|gains? (?:trample|double strike|flying|haste|menace)|have (?:trample|double strike|flying|haste|menace))|creatures you control of the chosen type get/],
  tokens: ['crea pedine creatura', /creates? [^.]*creature tokens?/],
  counters: ['mette segnalini +1/+1', /\+1\/\+1 counter|proliferate/],
  recursion: ['riusa le carte nel cimitero', /return [^.]*from (?:your|a) graveyard|(?:cast|play) [^.]*from (?:your|a) graveyard|put [^.]*from a graveyard onto the battlefield/],
  fillGrave: ['riempie il cimitero', /(?:^|[\s,.])(?:you )?mills? |surveil|put [^.]*library[^.]*into your graveyard/m],
  discard: ['fa scartare gli avversari o ne approfitta', /(?:opponent|player)s? discards?/],
  drain: ['toglie punti vita agli avversari', /(?:each|target|that) (?:opponent|player) loses [^.]*life|damage to (?:each (?:opponent|player)|that player|target (?:player|opponent))/],
  life: ['fa guadagnare punti vita', /you gain (?:\d+|x|that much|life)|lifelink/],
  sacrifice: ['approfitta delle creature che muoiono', /sacrifice (?:a|an|another) (?:\w+ )?(?:creature|permanent|artifact)[^.]*:|whenever [^.]*creatures?[^.]* dies/],
  steal: ['prende carte degli avversari', /gain control of target/],
  copy: ['copia carte', /\bcopy (?:of|target|that)\b|becomes? a copy/],
  tax: ['rallenta gli avversari', /(?:spells? your opponents cast|noncreature spells) cost|opponents can't|can't attack you|unless (?:their|its) controller pays/],
  untap: ['STAPpa le tue carte', /untap (?:all|each|up to|another|target) [^.]*(?:you control|permanent|creature|land|artifact)/],
  turns: ['dà turni o combattimenti in più', /extra turn|additional combat/],
  cheat: ['mette in campo creature senza pagarle', /put [^.]*creature cards?[^.]*(?:hand|library|among them)[^.]*onto the battlefield/],
  tribe: ['aiuta un tipo di creatura', /creatures?[^.]*chosen type|chosen type[^.]*creature|choose a creature type|\bkindred\b|changeling|every creature type/],
} satisfies Record<string, [string, RegExp]>;

export type Job = keyof typeof JOBS;
export const jobText = (j: Job): string => JOBS[j][0];

const MEMO = new WeakMap<Card, ReadonlySet<Job>>();
export function jobsOf(c: Card): ReadonlySet<Job> {
  let hit = MEMO.get(c);
  if (!hit) {
    // "Whenever you draw a card" è una condizione, non una pescata.
    // Le pedine date agli avversari in cambio ("its controller creates") non sono le tue.
    const text = plainText(c).replace(/\b(?:its controller|their controllers?|that player|(?:target|each) opponent)\b[^.]*\bcreates?\b[^.]*/g, '').replace(/\b(?:whenever|when|if|each time)\b[^,.]*\bdraws?\b[^,.]*,/g, '');
    MEMO.set(c, (hit = new Set((Object.keys(JOBS) as Job[]).filter((j) => JOBS[j][1].test(text)))));
  }
  return hit;
}

const KINDS = [
  ['Land', 'una terra'], ['Creature', 'una creatura'], ['Planeswalker', 'un planeswalker'], ['Battle', 'una battaglia'], ['Instant', 'un istantaneo'], ['Sorcery', 'una stregoneria'],
  ['Equipment', 'un equipaggiamento'], ['Aura', 'un\'aura'], ['Artifact', 'un artefatto'], ['Enchantment', 'un incantesimo'],
] as const;
/** Il tipo di una carta come lo direbbe un giocatore: "un artefatto". Un artefatto creatura è una creatura. */
export function kindOf(c: Card): string {
  const t = frontTypeLine(c);
  return KINDS.find(([k]) => new RegExp(`\\b${k}\\b`).test(t))?.[1] ?? 'una carta';
}

const WORDS = { W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' } as const;
/** Aiuta solo magie o creature di colori che il mazzo non ha (Ruby Medallion in un mazzo senza rosso). */
export function wrongColors(c: Card, identity: ReadonlySet<Color>): boolean {
  const named = [...plainText(c).matchAll(/\b(white|blue|black|red|green) (?:spells?|creatures?|permanents?)(?: spells?)? you (?:cast|control)/g)].map((m) => m[1]);
  return named.length > 0 && !(Object.keys(WORDS) as Color[]).some((x) => identity.has(x) && named.includes(WORDS[x]));
}
