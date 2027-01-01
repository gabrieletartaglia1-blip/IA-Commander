import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { CardIndex } from '@iac/cards';
import type { Deck } from '@iac/deck';
import { validateDeck } from '@iac/deck';
import {
  canBlock,
  castableCards,
  commanderTax,
  createGame,
  findPerm,
  isCreature,
  colorsOf,
  isLand,
  isType,
  legalTargets,
  MAX_HAND,
  maxHand20,
  perform,
  playableLands,
  isSorcerySpeed,
  landsAllowed,
  alt10Usable,
  altSteps20,
  impulseCards10,
  shown32,
  additionalSacrifice,
  pitchCards10,
  possibleAttackers,
  power,
  randomDeck,
  planTargets,
  runAI,
  scriptFor,
  setupFromDeck,
  stackTargetsNeeded, mustTarget, menaceAlone,
  activatableAbilities,
  cyclableCards,
  modeCount,
  manaChoices,
  manaCombos,
  mulliganBottom,
  emblemPerms,
  payLifeToEnterUntapped,
  revealCandidates,
  targetedEffects,
  toughness,
  keywords,
  effectNeedsTarget,
  maxX,
  hasKw,
  highest,
  costOf,
  costValue,
  modeLabel,
  mustAttack,
  morphCastable,
  canTurnFaceUp,
  roomDoor,
  faceUpCost18,
  canPayUpkeep,
  creaturesOf,
  sacrificeCandidates,
  stationCandidates,
  unearthable,
  planCast,
  suspendable,
  plottable,
  graveReturnable,
  infoCongiura32,
  faceOptions15,
  parseCost,
  planPayment,
  altCast,
  castView,
  foretellable,
  ninjutsuOptions,
  creatureTypesFor,
  transmutableCards,
  channelableCards,
  casualtyCandidates,
  bargainCandidates,
  escapeOf11,
  addCostOptions11,
  castDiscardNeed13,
  delveNeed13,
  addCostSacArtifact13,
  addCostSacCreature23,
  addCostUsable11,
  maxActX11,
  maxSacX24,
  cyclingOf,
  costSteps17,
  extraCombats11,
  initiative12,
  crewPow21,
  canSeeTop,
  hasAllTargets,
  ante32,
  canale32,
  livello32,
  canKeepMana,
  keepManaLost,
  toggleKeepMana,
  ReplayRecorder,
} from '@iac/engine';
import { ForecastLine, useForecast } from './ForecastLine.tsx';
import { SavedNotice } from './SavedNotice.tsx';
import { useAutosave, type Recording, type SavedGame } from './savegame.ts';
import { next, SpaceHint, useSpaceNext } from './space.tsx';
import { AI_SPEEDS, SpeedSelect, useAiSpeed } from './speed.tsx';
import { ReportButton, setReportGame } from './Report.tsx';
import type { Action, ActivatedAbility, Attack, Block, CardObject, CombatForecast, Choice, Effect, GameState, ManaSymbol, Permanent, PlayerId, PlayerSetup, StackItem, StopStep, TargetRef } from '@iac/engine';
import { CardPreview, ManaCost } from './Mana.tsx';
import { playSound, useMuted } from './sound.ts';
import { useTouchTable } from './touch.ts';
import { dummySetup, type AiLevel } from '@iac/engine';
import { DamageSplit, type DamageTarget } from './DamageSplit.tsx';
import { Recap } from './Recap.tsx';
import { LEVEL_IT } from './Stats.tsx';
import { TableExtras, VolumeSlider } from './TableExtras.tsx';

const RANDOM = 'random';
/** Il mazzo dell'ultima partita iniziata. */
const LAST_DECK_KEY = 'iac.lastDeck';
const AI_NAMES = ['Aurora', 'Brando', 'Cora'];
export const ME: PlayerId = 0;

interface Props {
  decks: Deck[];
  index: CardIndex;
  /** Partita in sospeso da riprendere subito. */
  saved?: SavedGame;
  onExit: () => void;
  /** Parte subito una prova da solo con questo mazzo. */
  practiceDeck?: Deck;
}

/** La difficoltà scelta l'ultima volta. */
const LEVEL_KEY = 'iac.aiLevel';
const loadLevel = (): AiLevel => {
  const v = localStorage.getItem(LEVEL_KEY);
  return v === 'facile' || v === 'difficile' ? v : 'normale';
};
const LEVEL_HELP: Record<AiLevel, string> = {
  facile: "L'IA gioca a istinto, senza provare le mosse, e ogni tanto si distrae.",
  normale: "L'IA prova le mosse migliori prima di scegliere.",
  difficile: "L'IA prova più mosse e guarda avanti fino al suo turno successivo, quindi ci pensa un po' di più. Non guarda le tue carte.",
};

export function Play({ decks, index, saved, onExit, practiceDeck }: Props) {
  const [game, setGame] = useState<GameState | undefined>(saved?.game);
  /** Il tuo mazzo e i comandanti avversari dell'ultima partita: per giocarne subito un'altra. */
  const last = useRef<PlayerSetup[]>(saved?.setups ?? []);
  /** La partita viene da un salvataggio: non si risorteggia chi inizia. */
  const [resumed, setResumed] = useState(!!saved);
  const resume = (g: SavedGame) => {
    last.current = g.setups;
    played.current++;
    setResumed(true);
    setGame(g.game);
  };
  /** Quante partite sono iniziate: ogni partita ha un tavolo nuovo. */
  const played = useRef(0);
  const practice = useRef(false);
  const start = (setups: PlayerSetup[], seed: number, solo = false) => {
    practice.current = solo;
    // Le immagini scelte nel menù Immagini valgono per tutti i giocatori; senza una scelta resta la stampa indicata nel mazzo.
    const g = createGame(setups.map((s) => ({ ...s, art: { ...s.art, ...index.art.cards } })), seed, { practice: solo });
    last.current = setups;
    played.current++;
    setResumed(false);
    setGame(g);
  };
  /** Un'altra partita con il tuo stesso mazzo, contro tre mazzi casuali con comandanti mai visti in quella appena finita. */
  const again = () => {
    const seed = Date.now() >>> 0;
    if (practice.current) return start(last.current, seed, true);
    const [mine, ...before] = last.current;
    const seen = new Set(before.flatMap((x) => x.commanders.map((c) => c.name)));
    const opps = AI_NAMES.map((name, i) => {
      let d = randomDeck(index, seed + (i + 1) * 7919, name);
      for (let k = 1; k < 20 && d.commanders.some((c) => seen.has(c.name)); k++) d = randomDeck(index, seed + (i + 1) * 7919 + k * 104729, name);
      d.commanders.forEach((c) => seen.add(c.name));
      return { ...d, isHuman: false, ...(before[0]?.level && { level: before[0].level }) };
    });
    start([mine, ...opps], seed);
  };
  useEffect(() => {
    if (practiceDeck) start([setupFromDeck(practiceDeck, index, 'Tu', true), dummySetup(index)], Date.now() >>> 0, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (game) return <Table key={played.current} game={game} index={index} setups={last.current} resumed={resumed} onExit={() => setGame(undefined)} onAgain={again} onQuit={onExit} />;
  return <Setup decks={decks} index={index} onStart={start} onResume={resume} onBack={onExit} />;
}

// ————— preparazione —————

function Setup({ decks, index, onStart, onResume, onBack }: { decks: Deck[]; index: CardIndex; onResume: (g: SavedGame) => void; onStart: (setups: PlayerSetup[], seed: number, solo?: boolean) => void; onBack: () => void }) {
  const legal = decks.filter((d) => d.commanders.length > 0);
  const [mine, setMine] = useState<string>(() => {
    const last = localStorage.getItem(LAST_DECK_KEY);
    return last && (last === RANDOM || legal.some((d) => d.id === last)) ? last : legal[0]?.id ?? RANDOM;
  });
  const [opps, setOpps] = useState<string[]>([RANDOM, RANDOM, RANDOM]);
  const [level, setLevel] = useState<AiLevel>(loadLevel);
  const [query, setQuery] = useState('');
  /** Ricerca per nome del mazzo o del comandante; il mazzo già scelto resta sempre nella lista. */
  const shown = (keep: string) => legal.filter((d) => d.id === keep || deckMatches(d, query));
  const searchDecks = (q: string) => {
    setQuery(q);
    // Il tuo mazzo passa al primo trovato, se quello scelto non corrisponde.
    const found = legal.filter((d) => deckMatches(d, q));
    const cur = legal.find((d) => d.id === mine);
    if (found.length && (!cur || !deckMatches(cur, q))) setMine(found[0].id);
  };

  const setupFor = (id: string, i: number, name: string, human: boolean, seed: number): PlayerSetup => {
    const d = decks.find((x) => x.id === id);
    if (d) return setupFromDeck(d, index, name, human);
    const s = randomDeck(index, seed + i * 7919, name);
    return { ...s, isHuman: human };
  };

  const mySetup = useMemo(() => setupFor(mine, 0, 'Tu', true, 1), [mine, decks]);
  const myDeck = decks.find((d) => d.id === mine);
  const v = myDeck ? validateDeck(myDeck, index) : undefined;

  const start = () => {
    const seed = Date.now() >>> 0;
    const setups = [
      mine === RANDOM ? setupFor(RANDOM, 0, 'Tu', true, seed) : mySetup,
      ...opps.map((id, i) => ({ ...setupFor(id, i + 1, AI_NAMES[i], false, seed), level })),
    ];
    onStart(setups, seed);
    localStorage.setItem(LAST_DECK_KEY, mine);
    localStorage.setItem(LEVEL_KEY, level);
  };
  /** Il tuo mazzo contro un avversario che non fa niente. */
  const solo = () => {
    const seed = Date.now() >>> 0;
    onStart([mine === RANDOM ? setupFor(RANDOM, 0, 'Tu', true, seed) : mySetup, dummySetup(index)], seed, true);
    localStorage.setItem(LAST_DECK_KEY, mine);
  };

  return (
    <section className="play-setup">
      <div className="toolbar">
        <button onClick={onBack}>← Mazzi</button>
        <h2>Nuova partita</h2>
      </div>
      <SavedNotice index={index} note="Se inizi una nuova partita, questa va persa." onResume={onResume} />
      <input className="deck-search" type="search" placeholder="🔍 Cerca un mazzo per nome o comandante" value={query} onChange={(e) => searchDecks(e.target.value)} />
      {query.trim() && <span className="muted small"> {((n) => (n === 1 ? '1 mazzo trovato' : `${n} mazzi trovati`))(legal.filter((d) => deckMatches(d, query)).length)}</span>}
      <div className="setup-grid">
        <div className="col">
          <h3>Il tuo mazzo</h3>
          <select value={mine} onChange={(e) => setMine(e.target.value)}>
            {shown(mine).map((d) => <option key={d.id} value={d.id}>{d.name} ({d.commanders.join(' + ')})</option>)}
            <option value={RANDOM}>Mazzo casuale</option>
          </select>
          {mine !== RANDOM && v && !v.legal && <p className="warn">Il mazzo ha {v.issues.length} problemi di regolamento: puoi giocarlo lo stesso.</p>}
        </div>
        <div className="col">
          <h3>Avversari (IA)</h3>
          {opps.map((id, i) => (
            <label key={i} className="row opp-row">
              <span className="opp-name">{AI_NAMES[i]}</span>
              <select value={id} onChange={(e) => setOpps((o) => o.map((x, j) => (j === i ? e.target.value : x)))}>
                <option value={RANDOM}>Mazzo casuale</option>
                {shown(id).map((d) => <option key={d.id} value={d.id}>{d.name} ({d.commanders.join(' + ')})</option>)}
              </select>
            </label>
          ))}
          <p className="muted small">I mazzi casuali usano carte popolari che il motore sa giocare.</p>
          <h3>Difficoltà</h3>
          <div className="row level-pick" role="radiogroup" aria-label="Difficoltà dell'IA">
            {(['facile', 'normale', 'difficile'] as const).map((l) => (
              <label key={l} className={l === level ? 'on' : ''}><input type="radio" name="level" checked={l === level} onChange={() => { setLevel(l); localStorage.setItem(LEVEL_KEY, l); }} /> {LEVEL_IT[l]}</label>
            ))}
          </div>
          <p className="muted small">{LEVEL_HELP[level]}</p>
        </div>
      </div>
      <div className="row" style={{ marginTop: 16 }}>
        <button className="primary" onClick={start}>Inizia la partita</button>
        <button onClick={solo} title="Il tuo mazzo contro un avversario che non fa niente, con qualche aiuto. Non conta nelle statistiche.">Prova da solo</button>
      </div>
    </section>
  );
}

// ————— tavolo —————

type Mode =
  | { kind: 'idle' }
  | {
      kind: 'target';
      obj: CardObject;
      effects: Effect[];
      chosen: TargetRef[];
      resolving?: boolean;
      activation?: { perm: number; index: number; choose?: number[]; x?: number; discard13?: number[]; cost17?: number[][] };
      castMode?: number;
      /** Scelte del lancio: X e kicker. */
      cast?: CastOpts;
      /** Abilità modale in pila: il modo scelto. */
      resolveMode?: number;
    }
  /** Carta in mano con più scelte: lanciarla (in un modo, con X o kicker) o ciclarla. */
  | { kind: 'handMenu'; obj: CardObject; castable: boolean; cyclable: boolean; x: number; kicked: boolean; kicks?: number; buyback?: boolean; morph?: boolean; playLand?: boolean; offspring?: boolean; casualty?: boolean; bargain?: boolean }
  /** Abilità modale in cima alla pila: scegli il modo. */
  | { kind: 'resolveMode' }
  | { kind: 'payLife'; obj: CardObject; n: number }
  | { kind: 'reveal'; obj: CardObject; cards: CardObject[] }
  | { kind: 'menu'; perm: Permanent; mana: ManaSymbol[]; combos?: ManaSymbol[][]; abilities: { index: number; ability: ActivatedAbility }[]; faceUp?: boolean }
  | { kind: 'bottom'; cards: number[] }
  | { kind: 'attack'; attacks: Attack[]; defender: PlayerId; /** Il difensore l'ho scelto io: fino ad allora le creature non hanno ancora chi attaccare. */ picked: boolean; /** Planeswalker del difensore da attaccare. */ pw?: number }
  | { kind: 'block'; blocks: Block[]; selected?: number }
  | { kind: 'discard'; cards: number[] }
  /** Scegli dei tuoi permanenti per pagare un costo: chi equipaggia, chi va in stazione, cosa sacrificare. */
  | { kind: 'pick'; title: string; cands: number[]; chosen: number[]; /** Forza totale richiesta (Equipaggio); senza: se ne sceglie uno. */ power?: number; /** Ondata 17: quanti sceglierne. */ count?: number; done: (ids: number[]) => void; /** Si può non scegliere niente. */ skip?: () => void }
  /** Scegli delle carte da un elenco (cimitero, grimorio, mano). */
  | { kind: 'cardPick'; title: string; cards: CardObject[]; n: number; chosen: number[]; done: (ids: number[]) => void }
  /** Abilità −X di un planeswalker: scegli X. */
  | { kind: 'loyaltyX'; perm: Permanent; index: number; ability: ActivatedAbility; x: number };

interface CastOpts {
  /** Ondata 15: l'altra faccia da lanciare. */
  face15?: number;
  x?: number;
  kicked?: boolean;
  buyback?: boolean;
  sacrifice?: number;
  evoke?: boolean;
  dash?: boolean;
  entwine?: boolean;
  exile?: number[];
  bestow?: boolean;
  warp?: boolean;
  blitz?: boolean;
  offspring?: boolean;
  casualty?: number;
  bargain?: number;
  /** Ondata 10: costo alternativo. */
  alt10?: boolean;
  /** Ondata 20: scelte per le parti del costo alternativo. */
  cost20?: number[][];
  /** Ondata 11: quale costo aggiuntivo. */
  addCost11?: number;
  /** Ondata 12: quante volte il multikicker. */
  kicks11?: number;
  /** Ondata 13: carte scartate per i costi e carte esiliate con Scavare. */
  discard13?: number[];
  delve13?: number[];
  /** Vittima/Patteggiare: chiedere cosa sacrificare. */
  askCasualty?: boolean;
  askBargain?: boolean;
}

const PITCH20: Record<string, string> = { W: 'bianca', U: 'blu', B: 'nera', R: 'rossa', G: 'verde' };
const COST20: Record<string, string> = { sac: 'sacrifica', tap: 'TAPpa', bounce: 'fai tornare in mano', exileGrave: 'esilia dal cimitero', discard: 'scarta', exileYou: 'esilia' };
const ALT14: Record<string, string> = { freerun: 'Corsa libera', prowl: 'Aggirarsi', proto: 'Prototipo', awaken: 'Risveglio', surge15: 'Impeto', mutate15: 'Mutare' };
const UNDERCITY = ['Entrata segreta', 'Forgia', 'Pozzo perduto', 'Trappola!', 'Arena', 'Nascondiglio', 'Archivi', 'Catacombe', 'Trono dei Tre Morti'];
const ADD_COST11: Record<string, string> = { sacCreature: 'sacrificando una creatura', sacArtifact: 'sacrificando un artefatto', discard: 'scartando una carta', sacPerm: 'sacrificando un permanente', life4: 'pagando 4 punti vita', life5: 'pagando 5 punti vita', life3: 'pagando 3 punti vita', mana2: 'pagando {2} in più' };

/** Le scelte del lancio come campi dell'azione 'cast'. */
function castFields(castMode: number | undefined, o: CastOpts) {
  return {
    ...(castMode !== undefined && { mode: castMode }),
    ...(o.face15 !== undefined && { face15: o.face15 }),
    ...(o.x && { x: o.x }),
    ...(o.kicked && { kicked: true }),
    ...(o.buyback && { buyback: true }),
    ...(o.sacrifice !== undefined && { sacrifice: o.sacrifice }),
    ...(o.evoke && { evoke: true }),
    ...(o.alt10 && { alt10: true }),
    ...(o.cost20 && { cost20: o.cost20 }),
    ...(o.addCost11 !== undefined && { addCost11: o.addCost11 }),
    ...(o.kicks11 && { kicks11: o.kicks11 }),
    ...(o.discard13?.length && { discard13: o.discard13 }),
    ...(o.delve13?.length && { delve13: o.delve13 }),
    ...(o.dash && { dash: true }),
    ...(o.entwine && { entwine: true }),
    ...(o.exile && { exile: o.exile }),
    ...(o.bestow && { bestow: true }),
    ...(o.warp && { warp: true }),
    ...(o.blitz && { blitz: true }),
    ...(o.offspring && { offspring: true }),
    ...(o.casualty !== undefined && { casualty: o.casualty }),
    ...(o.bargain !== undefined && { bargain: o.bargain }),
  };
}

const AI_DELAY = 280;
/** Quanto resta visibile in pila ciò che risolve l'IA. */
const STACK_DELAY = 1100;
/** Quanto resta visibile l'avviso che un avversario ha pagato. */
const PAID_MS = 4000;

/** Indice delle carte della partita in corso: serve per le immagini delle pedine. */
let CARD_INDEX: CardIndex | undefined;
export const useCardIndex = (index: CardIndex | undefined) => { CARD_INDEX = index; };
/** Nomi italiani delle pedine create dal motore → nome inglese delle pedine Scryfall. */
export const TOKEN_EN: Record<string, string> = { Tesoro: 'Treasure', Cibo: 'Food', Indizio: 'Clue', Oro: 'Gold', Scheletro: 'Skeleton', Spirito: 'Spirit', Ribelle: 'Rebel', Insetto: 'Insect', Germe: 'Phyrexian Germ', Eroe: 'Hero' };

/**
 * L'immagine di un oggetto: la stampa scelta; per le pedine copia l'immagine della carta copiata;
 * per le altre pedine l'immagine Scryfall della pedina con lo stesso nome, forza/costituzione e colori.
 */
export function imageOf(o: CardObject): string | undefined {
  if (o.image) return o.image;
  const token = !!o.token || !!o.isToken || o.card.layout === 'token';
  // Le copie e le carte create in partita non hanno `o.image`: vale l'immagine scelta nel menù Immagini.
  const known = CARD_INDEX && CARD_INDEX.art.cards[o.card.name] ? CARD_INDEX.get(o.card.name) : undefined;
  if (known && known.name === o.card.name) return CARD_INDEX!.image(known);
  if (!token) return o.card.image;
  if (o.card.image) return o.card.image;
  if (!CARD_INDEX) return undefined;
  const it = o.card.name.replace(/ \(pedina\)$/, '');
  const pw = o.token?.power ?? o.card.power;
  const tg = o.token?.toughness ?? o.card.toughness;
  const colors = o.token?.colors ?? o.card.colors;
  const sub = (o.card.typeLine.split(' — ')[1] ?? '').trim();
  for (const n of [TOKEN_EN[it] ?? it, sub, TOKEN_EN[sub] ?? '']) {
    if (!n) continue;
    const img = CARD_INDEX.tokenImage(n, pw, tg, colors);
    if (img) return img;
  }
  return undefined;
}

const STOPS_KEY = 'iac.stops2';
function loadStops(): StopStep[] {
  try {
    const now = localStorage.getItem(STOPS_KEY);
    const v = JSON.parse(now ?? localStorage.getItem('iac.stops') ?? '[]');
    if (!Array.isArray(v)) return [];
    // Fino alla 1.3.4 il checkpoint "Inizio" si apriva dopo la pescata: adesso è quello dell'acquisizione.
    return now ? v : v.map((x) => (x === 'upkeep' ? 'draw' : x));
  } catch {
    return [];
  }
}

export function Table({ game, index, setups, resumed = false, onExit, onAgain = onExit, onQuit }: { game: GameState; index?: CardIndex; /** I mazzi della partita: servono per salvarla. */ setups?: PlayerSetup[]; resumed?: boolean; onExit: () => void; /** Un'altra partita subito, con lo stesso mazzo. */ onAgain?: () => void; onQuit: () => void }) {
  useCardIndex(index);
  useTouchTable(() => setHoverObj(undefined));
  const [moves, tick] = useReducer((x: number) => x + 1, 0);
  // La prova da solo non si salva: lascia stare una partita vera in sospeso.
  // Il replay: si registra ogni mossa, da rivedere poi dalle Statistiche.
  const [replay] = useState<Recording | undefined>(() => (game.practice || !setups ? undefined : { rec: new ReplayRecorder() }));
  const note = () => {
    if (!replay) return;
    // In una sotto-partita (Shahrazad) il riepilogo non c'è: vale l'id già visto.
    replay.id ??= game.recap?.id;
    try {
      replay.rec.add(game);
    } catch (e) {
      console.warn('Mossa non registrata nel replay:', e);
    }
  };
  useEffect(note, []);
  const saveNow = useAutosave(game, game.practice ? undefined : setups, moves, replay);
  const [aiSpeed, setAiSpeed] = useAiSpeed();
  useSpaceNext();
  const [mode, setMode] = useState<Mode>({ kind: 'idle' });
  const [error, setError] = useState<string>();
  const [hover, setHoverObj] = useState<CardObject>();
  const setHover = setHoverObj;
  const [previewSide, setPreviewSide] = useState<'left' | 'right'>('right');
  const [logOpen, setLogOpenState] = useState(() => (localStorage.getItem('iac.logOpen') ?? String(window.innerWidth >= 1400)) === 'true');
  const setLogOpen = (v: boolean) => {
    localStorage.setItem('iac.logOpen', String(v));
    setLogOpenState(v);
  };
  const [fast, setFast] = useState(false);
  /** Accelera: passo e risolvo per te finché la pila è vuota (si ferma se devi scegliere qualcosa). */
  const [autoStack, setAutoStack] = useState(false);
  const [muted, setMuted] = useMuted();
  const [stops, setStopsState] = useState<StopStep[]>(loadStops);
  const setStops = (v: StopStep[]) => {
    localStorage.setItem(STOPS_KEY, JSON.stringify(v));
    setStopsState(v);
  };
  game.stops = { ...game.stops, [ME]: stops };
  /** Le carte scelte per la scelta in cima alla pila (anche cliccandole sul campo). */
  const [choiceSel, setChoiceSel] = useState<{ item: number; ids: number[] }>();
  /** Carta della mano che si sta trascinando per riordinarla. */
  const handDrag = useRef<{ id: number; x: number; y: number; moved: boolean } | undefined>(undefined);
  const [dragging, setDragging] = useState<{ id: number; over?: number; after?: boolean }>();
  /** Trascinamento di una carta della mano: si sposta dove la lasci, prima o dopo la carta sotto il puntatore. */
  const startHandDrag = (e: React.PointerEvent, o: CardObject) => {
    if (e.button !== 0) return;
    handDrag.current = { id: o.id, x: e.clientX, y: e.clientY, moved: false };
    const targetAt = (x: number, y: number) => {
      const el = (document.elementFromPoint(x, y) as HTMLElement | null)?.closest('[data-hand-id]') as HTMLElement | null;
      if (!el) return undefined;
      const r = el.getBoundingClientRect();
      return { over: Number(el.dataset.handId), after: x > r.left + r.width / 2 };
    };
    const move = (ev: PointerEvent) => {
      const d = handDrag.current;
      if (!d) return;
      if (!d.moved && Math.hypot(ev.clientX - d.x, ev.clientY - d.y) < 8) return;
      if (!d.moved) setHover(undefined);
      d.moved = true;
      setDragging({ id: d.id, ...targetAt(ev.clientX, ev.clientY) });
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      const d = handDrag.current;
      setDragging(undefined);
      if (!d?.moved) {
        handDrag.current = undefined;
        return;
      }
      // Il clic che segue il rilascio non deve giocare la carta.
      setTimeout(() => (handDrag.current = undefined), 0);
      const t = ev.type === 'pointerup' ? targetAt(ev.clientX, ev.clientY) : undefined;
      const hand = s.players[ME].hand;
      const from = hand.findIndex((x) => x.id === d.id);
      if (!t || t.over === d.id || from < 0) return;
      const [moved] = hand.splice(from, 1);
      const to = hand.findIndex((x) => x.id === t.over);
      if (to < 0) hand.splice(from, 0, moved);
      else hand.splice(to + (t.after ? 1 : 0), 0, moved);
      tick();
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };
  // Il tasto "Segnala" allega la situazione di questa partita.
  useEffect(() => {
    setReportGame(game);
    return () => setReportGame(undefined);
  }, [game]);
  const logRef = useRef<HTMLOListElement>(null);
  const s = game;
  const myTurnToAct = s.step !== 'gameOver' && s.waitingFor === ME;

  // Carte rivelate da mostrare: finché la finestra è aperta l'IA aspetta.
  const lastReveal = s.reveals?.at(-1)?.id ?? 0;
  const [seenReveal, setSeenReveal] = useState(lastReveal);
  const revealed = (s.reveals ?? []).filter((r) => r.id > seenReveal);
  const revealOpen = revealed.length > 0;
  // Partita appena creata: prima delle mani si sorteggia chi inizia.
  const [drawing, setDrawing] = useState(() => !resumed && s.step === 'mulligan' && s.turn === 1 && s.players.every((p) => !p.kept && !p.mulligans));

  // I bersagli delle abilità delle IA si decidono appena l'abilità è in cima alla pila: le frecce li indicano prima che si risolva.
  useEffect(() => {
    if (drawing || revealOpen || fast || s.step === 'gameOver') return;
    try {
      if (planTargets(s)) {
        note();
        tick();
      }
    } catch {
      // Nessuna freccia: i bersagli si decideranno alla risoluzione.
    }
  });

  // L'IA gioca un'azione alla volta, così si vede cosa succede.
  useEffect(() => {
    if (drawing || revealOpen || s.step === 'gameOver' || s.players[s.waitingFor].isHuman) return;
    const t = setTimeout(() => {
      try {
        runAI(s, fast ? 2000 : 1, note);
      } catch (e) {
        setError(`Errore dell'IA: ${(e as Error).message}`);
      }
      tick();
    }, fast || autoStack ? 0 : (s.stack.length ? STACK_DELAY : AI_DELAY) * AI_SPEEDS[aiSpeed]);
    return () => clearTimeout(t);
  });

  // Accelera: senza risposte da parte tua, la pila si risolve tutta.
  useEffect(() => {
    if (!autoStack || revealOpen) return;
    if (!s.stack.length || s.step === 'gameOver') return setAutoStack(false);
    if (s.waitingFor !== ME) return;
    const t = s.stack[s.stack.length - 1];
    if (t.controller === ME && (t.choice || t.modal || t.madness || t.upkeep || stackTargetsNeeded(t).length)) return setAutoStack(false);
    try {
      perform(s, ME, t.controller === ME ? { type: 'resolve' } : { type: 'pass' });
      note();
    } catch (e) {
      setError((e as Error).message);
      setAutoStack(false);
    }
    tick();
  });

  // Un avviso quando un avversario paga per non farti avere l'effetto di una tua carta (Esper Sentinel, Smothering Tithe…).
  const [paid, setPaid] = useState<{ id: number; who: string; cost: string; card: string }[]>([]);
  // L'ultima riga già letta (le più vecchie del registro vengono tolte: l'indice non basta).
  const readLog = useRef(s.log.at(-1));
  const paidId = useRef(0);
  useEffect(() => {
    const last = readLog.current;
    if (last === s.log.at(-1)) return;
    readLog.current = s.log.at(-1);
    const fresh = s.log.slice(last ? s.log.lastIndexOf(last) + 1 : 0).flatMap((l) => {
      const m = /^(.+?) paga (.+?) (?:per |\()(.+?)\)?\.$/.exec(l.text) ?? /^(.+?) paga (\d+ energia)()/.exec(l.text);
      if (!m || !s.players.some((p) => p.id !== ME && p.name === m[1])) return [];
      const mine = s.battlefield.some((x) => x.controller === ME && x.obj.card.name === m[3]) || s.players[ME].graveyard.some((o) => o.card.name === m[3]);
      // Energia e mana neve si vedono sempre: non c'è altro sul tavolo che dica che sono stati pagati.
      const special = /^(?:\{[ES]\})+$|energia/.test(m[2]);
      return mine || special ? [{ id: ++paidId.current, who: m[1], cost: m[2], card: m[3] }] : [];
    });
    if (fresh.length) setPaid((old) => [...old, ...fresh].slice(-3));
  });
  useEffect(() => {
    if (!paid.length) return;
    const t = setTimeout(() => setPaid([]), PAID_MS);
    return () => clearTimeout(t);
  }, [paid]);

  // Quando tocca a me, preparo la modalità giusta.
  useEffect(() => {
    if (!myTurnToAct) return;
    if (s.stack.length || s.combatWindow || s.stepWin?.open) {
      if (fast) setFast(false);
      if (s.combatWindow && (mode.kind === 'attack' || mode.kind === 'block')) setMode({ kind: 'idle' });
      return;
    }
    if (s.step === 'attack' && mode.kind !== 'attack') {
      const opp = s.players.find((p) => p.id !== ME && !p.lost);
      const def = opp?.id ?? 1;
      // Le creature che devono attaccare sono già scelte.
      const forced = possibleAttackers(s, ME).filter(mustAttack).map((p) => ({ attacker: p.obj.id, defender: def }));
      setMode({ kind: 'attack', attacks: forced, defender: def, picked: s.players.filter((p) => p.id !== ME && !p.lost).length < 2 });
    } else if (s.step === 'block' && mode.kind !== 'block') setMode({ kind: 'block', blocks: [] });
    else if (s.step === 'discard' && mode.kind !== 'discard') setMode({ kind: 'discard', cards: [] });
    else if ((s.step === 'main1' || s.step === 'main2') && (mode.kind === 'attack' || mode.kind === 'block' || mode.kind === 'discard' || mode.kind === 'bottom')) setMode({ kind: 'idle' });
    if (fast) setFast(false);
  });

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [s.log.length]);

  /** Una mossa che toglierebbe il mana tenuto da parte per una carta: si chiede prima di farla. */
  const [keepAsk, setKeepAsk] = useState<{ action: Action; cards: CardObject[]; at: number; mode: Mode }>();
  const asking = keepAsk && keepAsk.at === moves && keepAsk.mode === mode ? keepAsk : undefined;
  const act = (a: Parameters<typeof perform>[2], sure = false) => {
    setError(undefined);
    const lost = sure ? [] : keepManaLost(s, ME, a);
    if (lost.length) {
      setKeepAsk({ action: a, cards: lost, at: moves, mode });
      return;
    }
    setKeepAsk(undefined);
    try {
      perform(s, ME, a);
      note();
      setMode({ kind: 'idle' });
    } catch (e) {
      setError((e as Error).message);
    }
    tick();
  };

  const castable = new Set(castableCards(s, ME).map((o) => o.id));
  const lands = new Set(playableLands(s, ME).map((o) => o.id));
  const cyclable = new Set(cyclableCards(s, ME).map((o) => o.id));
  const morphable = new Set(morphCastable(s, ME).map((o) => o.id));
  const unearthIds = new Set(unearthable(s, ME).map((o) => o.id));
  const suspendIds = new Set(suspendable(s, ME).map((o) => o.id));
  const plotIds = new Set(plottable(s, ME).map((o) => o.id));
  const graveIds = new Set(graveReturnable(s, ME).map((o) => o.id));
  const foretellIds = new Set(foretellable(s, ME).map((o) => o.id));
  const transmuteIds = new Set(transmutableCards(s, ME).map((o) => o.id));
  const channelIds = new Set(channelableCards(s, ME).map((o) => o.id));
  const faceOpts = faceOptions15(s, ME);
  const faceIds = new Set(faceOpts.map((f) => f.obj.id));
  const me = s.players[ME];

  const clickHand = (o: CardObject) => {
    if (handChoice && chooseCard(handChoice, o.id)) return;
    if (mode.kind === 'discard' || mode.kind === 'bottom') {
      setMode({ ...mode, cards: mode.cards.includes(o.id) ? mode.cards.filter((x) => x !== o.id) : [...mode.cards, o.id] });
      return;
    }
    if (faceIds.has(o.id)) return setMode({ kind: 'handMenu', obj: o, castable: castable.has(o.id), cyclable: cyclable.has(o.id), x: maxX(s, ME, o), kicked: false, morph: morphable.has(o.id), playLand: lands.has(o.id) });
    if (lands.has(o.id) && channelIds.has(o.id)) return setMode({ kind: 'handMenu', obj: o, castable: false, cyclable: false, x: 0, kicked: false });
    if (lands.has(o.id)) {
      const n = payLifeToEnterUntapped(o);
      if (n > 0) return setMode({ kind: 'payLife', obj: o, n });
      // Terre come Furycalm Snarl: scegli tu se e quale carta rivelare.
      const rev = revealCandidates(s, ME, o);
      if (rev.length) return setMode({ kind: 'reveal', obj: o, cards: rev });
      return act({ type: 'playLand', card: o.id });
    }
    if (unearthIds.has(o.id) && !castable.has(o.id)) return act({ type: 'unearth', card: o.id });
    if (graveIds.has(o.id) && !castable.has(o.id)) return act({ type: 'graveReturn', card: o.id });
    if (infoCongiura32(o)) return;
    const canCycle = cyclable.has(o.id);
    const sc = scriptFor(o.card);
    const morph = morphable.has(o.id);
    const alt = suspendIds.has(o.id) || plotIds.has(o.id) || foretellIds.has(o.id);
    const choices = modeCount(castView(s, o)) > 0 || sc.xCount > 0 || !!sc.kicker || !!sc.buyback || morph || !!sc.evoke || !!sc.dash || !!sc.entwine || alt || !!sc.bestow || !!sc.warp || !!sc.blitz || !!sc.offspring || !!sc.casualty || !!sc.bargain || !!sc.alt10 || !!sc.xLife || !!sc.xDisc23 || !!addCostOptions11(o) || transmuteIds.has(o.id);
    if (castable.has(o.id) && !canCycle && !choices) return castWith(o);
    if (castable.has(o.id) || canCycle || morph || alt || transmuteIds.has(o.id) || channelIds.has(o.id)) return setMode({ kind: 'handMenu', obj: o, castable: castable.has(o.id), cyclable: canCycle, x: maxX(s, ME, o), kicked: false, morph });
    // Non si può giocare: dico perché, invece di non fare niente.
    if (isLand(o) && isSorcerySpeed(s, ME) && me.landsPlayed >= landsAllowed(s, ME)) return setError(me.landsPlayed === 1 ? `${o.card.name}: hai già giocato una terra in questo turno.` : `${o.card.name}: in questo turno non puoi giocare altre terre.`);
    if (isLand(o)) return setError(`${o.card.name}: puoi giocare una terra solo in una delle tue due fasi principali, a pila vuota, una volta per turno.`);
    const sorceryTime = s.active === ME && (s.step === 'main1' || s.step === 'main2') && !s.stack.length;
    if (!sorceryTime && !isType(o, 'Instant') && !keywords(o).has('flash')) return setError(`${o.card.name}: si può lanciare solo nella tua fase principale, a pila vuota.`);
    if (!planCast(s, ME, o)) return setError(`${o.card.name}: non hai abbastanza mana (o del colore giusto) per lanciarla.`);
    if (!hasAllTargets(s, ME, o)) return setError(`${o.card.name}: non ci sono bersagli validi.`);
    setError(`${o.card.name}: non si può lanciare adesso.`);
  };

  /** Lancia una carta nel modo indicato (con X e kicker), chiedendo i bersagli se servono. */
  const castWith = (o: CardObject, castMode?: number, opts: CastOpts = {}): void => {
    if (opts.askCasualty) {
      const cands = casualtyCandidates(s, ME, o).map((p) => p.obj.id);
      return setMode({ kind: 'pick', title: `${o.card.name}: vittima ${scriptFor(o.card).casualty}, scegli la creatura da sacrificare per copiarla`, cands, chosen: [], done: ([id]) => castWith(o, castMode, { ...opts, askCasualty: false, casualty: id }), skip: () => castWith(o, castMode, { ...opts, askCasualty: false }) });
    }
    if (opts.askBargain) {
      const cands = bargainCandidates(s, ME, o).map((p) => p.obj.id);
      return setMode({ kind: 'pick', title: `${o.card.name}: patteggiare, scegli un artefatto, un incantesimo o una pedina da sacrificare`, cands, chosen: [], done: ([id]) => castWith(o, castMode, { ...opts, askBargain: false, bargain: id }), skip: () => castWith(o, castMode, { ...opts, askBargain: false }) });
    }
    if (opts.bestow) return setMode({ kind: 'target', obj: o, effects: [{ kind: 'attach', target: 'creature' }], chosen: [], castMode, cast: opts });
    if (scriptFor(o.card).sacrificeCreature && opts.sacrifice === undefined) {
      const cands = additionalSacrifice(s, ME, o).map((p) => p.obj.id);
      const what = scriptFor(o.card).sacrificeFilter === 'land' ? 'la terra' : scriptFor(o.card).sacrificeFilter === 'artifact or creature' ? "l'artefatto o la creatura" : 'la creatura';
      return setMode({ kind: 'pick', title: `${o.card.name}: scegli ${what} da sacrificare`, cands, chosen: [], done: ([id]) => castWith(o, castMode, { ...opts, sacrifice: id }) });
    }
    if (addCostSacCreature23(o, opts) && opts.sacrifice === undefined) {
      const cands = s.battlefield.filter((p) => p.controller === ME && isCreature(p.obj)).map((p) => p.obj.id);
      return setMode({ kind: 'pick', title: `${o.card.name}: scegli la creatura da sacrificare`, cands, chosen: [], done: ([id]) => castWith(o, castMode, { ...opts, sacrifice: id }) });
    }
    if (addCostSacArtifact13(o, opts) && opts.sacrifice === undefined) {
      const cands = s.battlefield.filter((p) => p.controller === ME && isType(p.obj, 'Artifact')).map((p) => p.obj.id);
      return setMode({ kind: 'pick', title: `${o.card.name}: scegli l'artefatto da sacrificare`, cands, chosen: [], done: ([id]) => castWith(o, castMode, { ...opts, sacrifice: id }) });
    }
    if (!opts.discard13) {
      const need = castDiscardNeed13(s, ME, o, opts);
      if (need.length) {
        const landOnly = need.every((k) => k === 'land');
        const cards = me.hand.filter((x) => x !== o && (!landOnly || isLand(x)));
        const n = Math.min(need.length, cards.length);
        if (n > 0) return setMode({ kind: 'cardPick', title: `${o.card.name}: scegli ${n === 1 ? (landOnly ? 'la terra' : 'la carta') : `${n} carte`} da scartare per il costo`, cards, n, chosen: [], done: (ids) => castWith(o, castMode, { ...opts, discard13: ids }) });
      }
    }
    if (!opts.delve13) {
      const n = delveNeed13(s, o, opts);
      const others = me.graveyard.filter((x) => x !== o);
      if (n > 0 && others.length > n) return setMode({ kind: 'cardPick', title: `${o.card.name}: Scavare, scegli ${n} carte del cimitero da esiliare`, cards: others, n, chosen: [], done: (ids) => castWith(o, castMode, { ...opts, delve13: ids }) });
    }
    const esc = escapeOf11(s, o);
    if (altCast(s, o) === 'escape' && esc && !opts.exile) {
      const others = me.graveyard.filter((x) => x !== o);
      return setMode({ kind: 'cardPick', title: `Fuga: scegli ${esc.n} altre carte del cimitero da esiliare`, cards: others, n: esc.n, chosen: [], done: (ids) => castWith(o, castMode, { ...opts, exile: ids }) });
    }
    const effects = targetedEffects(castView(s, o), castMode, opts.kicked, opts.entwine);
    const extra = castFields(castMode, opts);
    if (effects.length === 0) return act({ type: 'cast', card: o.id, ...extra });
    setMode({ kind: 'target', obj: o, effects, chosen: [], castMode, cast: opts });
  };

  const pickTarget = (t: TargetRef) => {
    if (mode.kind !== 'target') return;
    const chosen = [...mode.chosen, t];
    if (chosen.length === mode.effects.length) {
      if (mode.activation) act({ type: 'activate', perm: mode.activation.perm, ability: mode.activation.index, targets: chosen, ...(mode.activation.choose && { choose: mode.activation.choose }), ...(mode.activation.x !== undefined && { x: mode.activation.x }), ...(mode.activation.discard13 && { discard13: mode.activation.discard13 }), ...(mode.activation.cost17 && { cost17: mode.activation.cost17 }) });
      else if (mode.resolving) act({ type: 'resolve', targets: chosen, ...(mode.resolveMode !== undefined && { mode: mode.resolveMode }) });
      else act({ type: 'cast', card: mode.obj.id, targets: chosen, ...castFields(mode.castMode, mode.cast ?? {}) });
    }
    else setMode({ ...mode, chosen });
  };
  const skipTarget = () => {
    // Le abilità innescate possono restare senza bersaglio: quell'effetto non fa nulla.
    if (mode.kind !== 'target') return;
    act({ type: 'resolve', targets: mode.chosen, ...(mode.resolveMode !== undefined && { mode: mode.resolveMode }) });
  };
  const top = s.stack[s.stack.length - 1];
  const resolveTop = () => {
    if (!top) return;
    if (top.modal) return setMode({ kind: 'resolveMode' });
    const needs = stackTargetsNeeded(top);
    if (needs.length) setMode({ kind: 'target', obj: top.source, effects: needs, chosen: [], resolving: true });
    else act({ type: 'resolve' });
  };
  /** Abilità modale in pila: dopo il modo, i bersagli. */
  const resolveWithMode = (m: number) => {
    if (!top) return;
    const needs = stackTargetsNeeded(top, m);
    if (needs.length) setMode({ kind: 'target', obj: top.source, effects: needs, chosen: [], resolving: true, resolveMode: m });
    else act({ type: 'resolve', mode: m });
  };

  const activate = (perm: Permanent, index: number, ability: ActivatedAbility, choose?: number[], x?: number, discard13?: number[], cost17?: number[][]) => {
    const name = perm.obj.card.name;
    if (ability.xSac24 && x === undefined) return setMode({ kind: 'loyaltyX', perm, index, ability, x: maxSacX24(s, ME, perm, ability) });
    if (ability.cost17 && !cost17) {
      // Ondata 17: una scelta per ogni parte del costo (sacrificare, TAPpare, esiliare dal cimitero…).
      const steps = costSteps17(s, ME, perm, ability, ability.xSac24 ? x : undefined);
      const run = (i: number, acc: number[][]): void => {
        if (i >= steps.length) return activate(perm, index, ability, choose, x, discard13, acc);
        const st = steps[i];
        const pool = st.perms ?? st.cards!.map((o) => o.id);
        if (pool.length <= st.n) return run(i + 1, [...acc, pool]);
        const done = (ids: number[]) => run(i + 1, [...acc, ids]);
        if (st.perms) return setMode({ kind: 'pick', title: st.title, cands: st.perms, chosen: [], count: st.n, done });
        return setMode({ kind: 'cardPick', title: st.title, cards: st.cards!, n: st.n, chosen: [], done });
      };
      return run(0, []);
    }
    const c17 = cost17 ? { cost17 } : {};
    if (ability.discard > 0 && !discard13 && me.hand.length > ability.discard) {
      const n = ability.discard;
      return setMode({ kind: 'cardPick', title: `${name}: scegli ${n === 1 ? 'la carta' : `${n} carte`} da scartare per il costo`, cards: me.hand, n, chosen: [], done: (ids) => activate(perm, index, ability, choose, x, ids, cost17) });
    }
    const d13 = discard13?.length ? { discard13 } : {};
    if (ability.loyaltyX && x === undefined) return setMode({ kind: 'loyaltyX', perm, index, ability, x: perm.loyalty ?? 0 });
    if (ability.x11 && x === undefined) return setMode({ kind: 'loyaltyX', perm, index, ability, x: maxActX11(s, ME, perm, ability) });
    if (!choose) {
      const next = (ids: number[]) => activate(perm, index, ability, ids, x, discard13, cost17);
      if (ability.crew !== undefined)
        return setMode({ kind: 'pick', title: `${name}: scegli chi equipaggia (forza totale ${ability.crew} o più)`, cands: stationCandidates(s, perm).map((p) => p.obj.id), chosen: [], power: ability.crew, done: next });
      if (ability.station) return setMode({ kind: 'pick', title: `${name}: scegli la creatura da mettere in stazione`, cands: stationCandidates(s, perm).map((p) => p.obj.id), chosen: [], done: next });
      if (ability.sacCost) return setMode({ kind: 'pick', title: `${name}: scegli cosa sacrificare`, cands: sacrificeCandidates(s, ME, ability.sacCost, perm).map((p) => p.obj.id), chosen: [], done: next });
    }
    const needs = ability.effects.filter(effectNeedsTarget);
    if (needs.length) setMode({ kind: 'target', obj: perm.obj, effects: needs, chosen: [], activation: { perm: perm.obj.id, index, ...(choose && { choose }), ...(x !== undefined && { x }), ...d13, ...c17 } });
    else act({ type: 'activate', perm: perm.obj.id, ability: index, ...(choose && { choose }), ...(x !== undefined && { x }), ...d13, ...c17 });
  };

  const currentEffect = mode.kind === 'target' ? mode.effects[mode.chosen.length] : undefined;
  const validTargets = currentEffect && mode.kind === 'target' ? legalTargets(s, ME, currentEffect, mode.obj) : [];
  const isTarget = (t: TargetRef) => validTargets.some((x) => x.kind === t.kind && x.id === t.id);

  const attackers = new Set(mode.kind === 'attack' && myTurnToAct ? possibleAttackers(s, ME).map((p) => p.obj.id) : []);
  const incoming = s.attacks.filter((a) => a.defender === ME);

  // Scelta in cima alla pila (sacrificare, scegliere permanenti): si sceglie anche cliccando sul campo.
  const myChoice = top && top.choice && top.controller === ME && myTurnToAct ? top.choice : undefined;
  const choiceIds = choiceSel && top && choiceSel.item === top.id ? choiceSel.ids : [];
  const setChoiceIds = (f: (ids: number[]) => number[]) => top && setChoiceSel({ item: top.id, ids: f(choiceIds) });
  const boardChoice = myChoice?.kind === 'sacrifice' ? myChoice : undefined;
  const boardChoiceMax = boardChoice ? (boardChoice.why === 'edict' ? Math.min(boardChoice.n ?? 1, boardChoice.ids.length) : boardChoice.why === 'flickerEnd' || boardChoice.why === 'phaseOut' || boardChoice.why === 'proliferate' || boardChoice.why === 'devour' ? boardChoice.ids.length : 1) : 0;

  // Scelte fra carte della mano (scartare, "scegli una carta dalla tua mano", Seven of Nine…): si cliccano nella mano.
  // Le scelte 'opt' tengono gli indici delle opzioni, le altre gli id delle carte.
  const pickOf = (c: Choice | undefined, inZone: (id: number) => boolean) => {
    if (!c) return undefined;
    if (c.kind === 'opt' && c.ids?.length === c.options.length && c.ids.some(inZone)) return { ids: c.ids, max: c.max, byIndex: true, now: c.max === 1 };
    return undefined;
  };
  const handChoice = myChoice?.kind === 'discard' ? { ids: me.hand.map((o) => o.id), max: Math.min(myChoice.n, me.hand.length), byIndex: false, now: false }
    : myChoice?.kind === 'card' && myChoice.zone === 'hand' && !myChoice.anyGrave && (myChoice.from ?? ME) === ME ? { ids: myChoice.ids, max: myChoice.max ?? 1, byIndex: false, now: false }
    : pickOf(myChoice, (id) => me.hand.some((o) => o.id === id));
  const optBoard = pickOf(myChoice, (id) => !!findPerm(s, id));
  const chooseCard = (ch: NonNullable<typeof handChoice>, id: number) => {
    if (!ch.ids.includes(id)) return false;
    const key = ch.byIndex ? ch.ids.indexOf(id) : id;
    if (ch.now) {
      act({ type: 'resolve', pick: [key] });
      return true;
    }
    setChoiceIds((ids) => (ids.includes(key) ? ids.filter((x) => x !== key) : ch.max === 1 ? [key] : ids.length < ch.max ? [...ids, key] : ids));
    return true;
  };
  const isChosen = (ch: typeof handChoice, id: number) => !!ch && choiceIds.includes(ch.byIndex ? ch.ids.indexOf(id) : id);

  const forecast = useForecast(s, ME, !myTurnToAct ? undefined : mode.kind === 'block' ? { blocks: mode.blocks } : mode.kind === 'attack' && mode.picked ? { attacks: mode.attacks } : undefined);
  /** Sceglie chi attaccare. Le creature cliccate prima di aver scelto un avversario attaccano lui. */
  const aimAttack = (defender: PlayerId, pw?: number) => {
    if (mode.kind !== 'attack') return;
    const to = { defender, ...(pw !== undefined && { planeswalker: pw }) };
    setMode({ ...mode, defender, pw, picked: true, attacks: mode.picked ? mode.attacks : mode.attacks.map((a) => ({ attacker: a.attacker, ...to })) });
  };

  const clickPerm = (p: Permanent) => {
    if (optBoard && chooseCard(optBoard, p.obj.id)) return;
    if (boardChoice) {
      if (!boardChoice.ids.includes(p.obj.id)) return;
      const id = p.obj.id;
      setChoiceIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : boardChoiceMax === 1 ? [id] : ids.length < boardChoiceMax ? [...ids, id] : ids));
      return;
    }
    if (mode.kind === 'pick') {
      if (!mode.cands.includes(p.obj.id)) return;
      if (mode.power === undefined && (mode.count ?? 1) <= 1) return mode.done([p.obj.id]);
      const has = mode.chosen.includes(p.obj.id);
      if (mode.count !== undefined && !has && mode.chosen.length + 1 >= mode.count) return mode.done([...mode.chosen, p.obj.id]);
      setMode({ ...mode, chosen: has ? mode.chosen.filter((x) => x !== p.obj.id) : [...mode.chosen, p.obj.id] });
      return;
    }
    if (mode.kind === 'target') {
      const t: TargetRef = { kind: 'perm', id: p.obj.id };
      if (isTarget(t)) pickTarget(t);
      return;
    }
    if (mode.kind === 'attack' && attackers.has(p.obj.id)) {
      // Già scelta contro un altro: passa a chi è scelto adesso. Altrimenti il secondo clic la toglie.
      const has = mode.attacks.some((a) => a.attacker === p.obj.id && a.defender === mode.defender && a.planeswalker === mode.pw);
      const atk: Attack = { attacker: p.obj.id, defender: mode.defender, ...(mode.pw !== undefined && { planeswalker: mode.pw }) };
      setMode({ ...mode, attacks: [...mode.attacks.filter((a) => a.attacker !== p.obj.id), ...(has ? [] : [atk])] });
      return;
    }
    // Un planeswalker avversario: le prossime creature scelte attaccano lui.
    if (mode.kind === 'attack' && myTurnToAct && p.controller !== ME && isType(p.obj, 'Planeswalker')) {
      aimAttack(p.controller, mode.pw === p.obj.id ? undefined : p.obj.id);
      return;
    }
    // Una Battaglia: la si attacca se non la proteggi tu; il difensore è chi la protegge.
    if (mode.kind === 'attack' && myTurnToAct && isType(p.obj, 'Battle') && p.protector !== undefined && p.protector !== ME) {
      aimAttack(p.protector, mode.pw === p.obj.id ? undefined : p.obj.id);
      return;
    }
    if ((mode.kind === 'idle' || mode.kind === 'menu') && myTurnToAct && (p.controller === ME || activatableAbilities(s, ME, p).length > 0 || manaChoices(s, ME, p).length > 0)) {
      // Terre filtro: si sceglie la coppia ({U}{U}, {U}{R}, {R}{R}); i colori che vengono solo da lì non si offrono da soli.
      const combos = manaCombos(s, ME, p);
      const mana = manaChoices(s, ME, p).filter((c) => c === 'C' || !combos.some((k) => k.includes(c)));
      const abilities = activatableAbilities(s, ME, p);
      const faceUp = canTurnFaceUp(s, ME, p);
      if (mana.length === 1 && !combos.length && !abilities.length && !faceUp) return act({ type: 'activateMana', perm: p.obj.id, choice: mana[0] });
      if (mana.length || combos.length || abilities.length || faceUp) return setMode({ kind: 'menu', perm: p, mana, combos, abilities, faceUp });
      return;
    }
    if (mode.kind === 'block' && myTurnToAct) {
      if (p.controller === ME && isCreature(p.obj) && !p.tapped) {
        const already = mode.blocks.some((b) => b.blocker === p.obj.id);
        setMode({ ...mode, selected: already ? undefined : p.obj.id, blocks: mode.blocks.filter((b) => b.blocker !== p.obj.id) });
        return;
      }
      const atk = incoming.find((a) => a.attacker === p.obj.id);
      const other = !atk && s.attacks.find((a) => a.attacker === p.obj.id);
      if (other) return setError(`${p.obj.card.name} attacca ${s.players[other.defender].name}: puoi bloccare solo le creature che attaccano te.`);
      if (atk && mode.selected !== undefined) {
        const blocker = findPerm(s, mode.selected)!;
        if (!canBlock(blocker, p, s)) return setError(`${blocker.obj.card.name} non può bloccare ${p.obj.card.name}.`);
        if (menaceAlone(s, blocker, p)) return setError(`${p.obj.card.name} ha minaccia: servono almeno due creature per bloccarla, e tu ne hai solo una che può farlo.`);
        setError(undefined);
        if (mode.blocks.some((b) => b.blocker === mode.selected && b.attacker === p.obj.id)) return;
        const blocks = [...mode.blocks, { blocker: mode.selected, attacker: p.obj.id }];
        const extra = Number(scriptFor(blocker.obj.card).x11?.blockExtra14 ?? 0);
        // Chi può bloccare più creature resta selezionato finché non le ha scelte tutte.
        setMode({ kind: 'block', blocks, selected: blocks.filter((b) => b.blocker === mode.selected).length < 1 + extra ? mode.selected : undefined });
      }
    }
  };

  const permState = (p: Permanent): string[] => {
    const c: string[] = [];
    if (boardChoice?.ids.includes(p.obj.id)) c.push(choiceIds.includes(p.obj.id) ? 'selected' : 'targetable');
    if (optBoard?.ids.includes(p.obj.id)) c.push(isChosen(optBoard, p.obj.id) ? 'selected' : 'targetable');
    if (mode.kind === 'target' && isTarget({ kind: 'perm', id: p.obj.id })) c.push('targetable');
    if (mode.kind === 'pick' && mode.cands.includes(p.obj.id)) c.push(mode.chosen.includes(p.obj.id) ? 'selected' : 'targetable');
    if (attackers.has(p.obj.id)) c.push('can-act');
    if (mode.kind === 'menu' && mode.perm === p) c.push('selected');
    if (mode.kind === 'attack' && mode.attacks.some((a) => a.attacker === p.obj.id)) c.push('selected');
    if (s.attacks.some((a) => a.attacker === p.obj.id)) c.push('attacking');
    if (mode.kind === 'block') {
      if (mode.selected === p.obj.id || mode.blocks.some((b) => b.blocker === p.obj.id)) c.push('selected');
      if (incoming.some((a) => a.attacker === p.obj.id)) c.push('attacking');
      else if (myTurnToAct && p.controller === ME && isCreature(p.obj) && !p.tapped) c.push('can-act');
    }
    if (forecast?.dies.includes(p.obj.id)) c.push('doomed');
    return c;
  };

  const blockInfo = (p: Permanent): string | undefined => {
    if (mode.kind === 'block') {
      const b = mode.blocks.find((x) => x.blocker === p.obj.id);
      if (b) return `blocca ${findPerm(s, b.attacker)?.obj.card.name}`;
    }
    const bl = s.blocks.find((x) => x.blocker === p.obj.id);
    if (bl) return `blocca ${findPerm(s, bl.attacker)?.obj.card.name ?? ''}`;
    const a = s.attacks.find((x) => x.attacker === p.obj.id);
    if (a) return `→ ${a.planeswalker !== undefined ? findPerm(s, a.planeswalker)?.obj.card.name ?? s.players[a.defender].name : s.players[a.defender].name}`;
    if (p.attachedTo !== undefined) return `⚙ ${findPerm(s, p.attachedTo)?.obj.card.name ?? ''}`;
    if (mode.kind === 'attack') {
      const m = mode.attacks.find((x) => x.attacker === p.obj.id);
      if (m && !mode.picked) return '→ chi?';
      if (m) return `→ ${m.planeswalker !== undefined ? findPerm(s, m.planeswalker)?.obj.card.name : s.players[m.defender].name}`;
      if (mode.pw === p.obj.id) return '🎯 bersaglio dell\'attacco';
    }
  };

  const others = s.players.filter((p) => p.id !== ME);
  const winner = s.winner !== undefined ? s.players[s.winner] : undefined;
  // Posti al tavolo in senso orario, come seduti intorno a un tavolo vero: tu in basso a sinistra,
  // poi in alto a sinistra, in alto a destra e in basso a destra. Le vite stanno al centro.
  const seatOf = new Map<PlayerId, Seat>([[ME, 'bl'], ...others.map((p, i): [PlayerId, Seat] => [p.id, SEATS[i] ?? 'br'])]);
  const onOpponent = (id: PlayerId) => {
    const p = s.players[id];
    if (mode.kind === 'target' && isTarget({ kind: 'player', id })) pickTarget({ kind: 'player', id });
    // Cambia il bersaglio delle prossime creature scelte; quelle già scelte restano su chi attaccavano.
    else if (mode.kind === 'attack' && !p.lost) aimAttack(id);
  };
  const onMe = () => isTarget({ kind: 'player', id: ME }) && pickTarget({ kind: 'player', id: ME });
  const mulligan = s.step === 'mulligan' && myTurnToAct;
  const handCards = mulligan ? me.hand : [...me.commandZone, ...me.hand, ...me.graveyard.filter((o) => castable.has(o.id) || unearthIds.has(o.id) || graveIds.has(o.id) || lands.has(o.id) || faceIds.has(o.id)), ...me.exile.filter((o) => castable.has(o.id) || lands.has(o.id) || graveIds.has(o.id)), ...impulseCards10(s, ME).filter((o) => !me.exile.includes(o)), ...shown32(s, ME, (o) => castable.has(o.id) || lands.has(o.id)), ...(me.library[0] && (castable.has(me.library[0].id) || lands.has(me.library[0].id) || canSeeTop(s, ME)) ? [me.library[0]] : [])];
  const lastLog = [...s.log].reverse().find((l) => !l.text.startsWith('—'))?.text;

  const leave = async () => {
    if (s.practice) {
      if (!confirm('Finire la prova? Non si può riprendere.')) return;
    } else if (s.step !== 'gameOver') {
      if (!confirm('Lasciare il tavolo? La partita resta in sospeso: la puoi riprendere quando vuoi, anche dopo aver chiuso l\'app.')) return;
      if (!(await saveNow()) && !confirm('Non riesco a salvare la partita: se esci adesso la perdi. Uscire lo stesso?')) return;
    }
    onExit();
  };
  const kept = new Set(s.keepMana?.[ME] ?? []);

  return (
    <HoverCtx.Provider value={setHover}>
    <section className={['table', 'pg', mulligan ? 'mulligan' : '', logOpen ? 'log-open' : ''].join(' ')} onMouseMove={(e) => setPreviewSide(e.clientX > window.innerWidth / 2 ? 'left' : 'right')}>
      <div className="pg-top">
        <button className="pg-exit" title={s.practice ? 'Finisci la prova' : 'Lascia il tavolo: la partita resta in sospeso e la puoi riprendere'} onClick={() => void leave()}>← Esci</button>
        <div className="pg-turn">
          <b>Turno {s.turn}</b>
          <span className="muted">
            {s.players[s.active].name} · {stepLabel(s)}
            {s.dayNight && ` · ${s.dayNight === 'day' ? '☀ giorno' : '☾ notte'}`}
          </span>
        </div>
        <PhaseBar s={s} stops={stops} setStops={setStops} />
        <div className="pg-tools">
          <ReportButton inline />
          {s.stack.length > 0 && s.step !== 'gameOver' && (
            <button className={`small${autoStack ? ' on' : ''}`} onClick={() => setAutoStack(!autoStack)} title="Risolve tutta la pila passando per te (nessuna risposta). Si ferma se devi scegliere qualcosa.">
              {autoStack ? 'Accelera… (ferma)' : 'Accelera ⏭'}
            </button>
          )}
          {!myTurnToAct && s.step !== 'gameOver' && <button className="small" onClick={() => setFast(true)} title="Fai giocare l'IA senza pause fino al tuo prossimo turno">Avanti veloce ⏩</button>}
          <SpeedSelect speed={aiSpeed} onChange={setAiSpeed} />
          <button className="small icon" onClick={() => setMuted(!muted)} title={muted ? 'Attiva i suoni' : 'Disattiva i suoni'}>{muted ? '🔇' : '🔊'}</button>
          <VolumeSlider muted={muted} />
          <button className={`small icon${logOpen ? ' on' : ''}`} onClick={() => setLogOpen(!logOpen)} title={logOpen ? 'Nascondi il registro della partita' : 'Mostra il registro della partita'}>📜</button>
        </div>
      </div>
      <TableExtras s={s} me={ME} muted={muted} fast={fast} act={act} onRestart={onAgain} />
      {paid.length > 0 && (
        <div className="pg-paid" role="status" onClick={() => setPaid([])} title="Clicca per chiudere">
          {paid.map((x) => <p key={x.id}><b>{x.who}</b> ha pagato <PaidCost cost={x.cost} />{x.card && <> per <b>{x.card}</b></>}</p>)}
        </div>
      )}
      {error && <p className="pg-toast" onClick={() => setError(undefined)} title="Clicca per chiudere">{error}</p>}
      <div className="pg-body">
        <div className="pg-mats">
          {others.map((p) => (
            <PlayerArea
              key={p.id}
              s={s}
              id={p.id}
              seat={seatOf.get(p.id)!}
              compact
              targetable={isTarget({ kind: 'player', id: p.id })}
              defenderPick={mode.kind === 'attack' && myTurnToAct && !p.lost}
              defenderSelected={mode.kind === 'attack' && mode.picked && mode.defender === p.id}
              onPlayer={() => onOpponent(p.id)}
              onPerm={clickPerm}
              permState={permState}
              blockInfo={blockInfo}
              onHover={setHover}
            />
          ))}
          <PlayerArea
            s={s}
            id={ME}
            seat="bl"
            targetable={isTarget({ kind: 'player', id: ME })}
            onPlayer={onMe}
            onPerm={clickPerm}
            permState={permState}
            blockInfo={blockInfo}
            onHover={setHover}
          />
          <div className="pg-center">
            <div className="pg-lives">
              {(['tl', 'tr', 'bl', 'br'] as Seat[]).map((seat) => {
                const p = s.players.find((x) => seatOf.get(x.id) === seat);
                if (!p) return <span key={seat} />;
                const cls = ['pg-life', `at-${seat}`, s.active === p.id ? 'active' : '', s.waitingFor === p.id && s.step !== 'gameOver' ? 'waiting' : '', p.lost ? 'lost' : '', isTarget({ kind: 'player', id: p.id }) ? 'targetable' : '', mode.kind === 'attack' && myTurnToAct && p.id !== ME && !p.lost ? 'pickable' : '', mode.kind === 'attack' && mode.defender === p.id ? 'selected' : ''].join(' ');
                return (
                  <button key={seat} data-player={p.id} className={cls} onClick={() => (p.id === ME ? onMe() : onOpponent(p.id))} title={`${p.name}: ${p.life} punti vita`}>
                    <span className="pg-life-n">{p.life}</span>
                    <span className="pg-life-name">{p.name}</span>
                  </button>
                );
              })}
            </div>
            {lastLog && s.step !== 'gameOver' && <div className="pg-ticker" title="Ultima azione">{lastLog}</div>}
            {(livello32(s) > 0 || ante32(s).length > 0 || canale32(s, ME)) && s.step !== 'gameOver' && (
              <span className="row">
                {livello32(s) > 0 && <span className="hud-badge warn" title="La partita principale riprende quando questa finisce: chi non la vince perde metà dei punti vita">Sotto-partita (Shahrazad)</span>}
                {ante32(s).length > 0 && <span className="hud-badge" title={ante32(s).map((o) => `${o.card.name} (${s.players[o.owner].name})`).join('\n')}>Ante: {ante32(s).length}</span>}
                {canale32(s, ME) && s.waitingFor === ME && <button onClick={() => act({ type: 'life32' })} title="Channel: paga 1 punto vita e aggiungi {C} alla riserva">Paga 1 vita: {'{C}'}</button>}
              </span>
            )}
            {s.stack.length > 0 && <StackPanel s={s} onHover={setHover} isTarget={(id) => isTarget({ kind: 'stack', id })} onPick={(id) => pickTarget({ kind: 'stack', id })} />}
            {s.step === 'gameOver' && (
              <div className="pg-over">
                <b>{winner ? (winner.id === ME ? 'Hai vinto la partita!' : `Vince ${winner.name}.`) : 'Partita finita.'}</b>
                <span className="row">
                  <button className="primary" onClick={onAgain} title="Il tuo stesso mazzo contro tre mazzi avversari diversi">Nuova partita</button>
                  <button onClick={onQuit}>Torna ai mazzi</button>
                </span>
                <Recap s={s} />
              </div>
            )}
          </div>
        </div>
        {logOpen && (
          <aside className="pg-log">
            <div className="pg-log-title">Registro</div>
            <ol className="log" ref={logRef}>
              {s.log.map((l, i) => (
                <li key={i} className={l.text.startsWith('—') ? 'turn' : ''}>{l.text}</li>
              ))}
            </ol>
          </aside>
        )}
      </div>
      <div className="pg-dock">
        <div className="pg-hand">
          <span className="pg-hand-label">{mulligan ? 'Mano iniziale' : `${me.hand.length} ${me.hand.length === 1 ? 'carta' : 'carte'} in mano`}</span>
          <div className="pg-hand-cards">
            {handCards.map((o) => {
              const inCZ = me.commandZone.includes(o);
              const inGY = me.graveyard.includes(o);
              const cls = [
                'card-tile',
                castable.has(o.id) || lands.has(o.id) || channelIds.has(o.id) || cyclable.has(o.id) || morphable.has(o.id) || unearthIds.has(o.id) || graveIds.has(o.id) || suspendIds.has(o.id) || plotIds.has(o.id) ? 'can-act' : '',
                (mode.kind === 'discard' || mode.kind === 'bottom') && mode.cards.includes(o.id) ? 'selected' : '',
                handChoice?.ids.includes(o.id) ? (isChosen(handChoice, o.id) ? 'selected' : 'choosable') : '',
                mode.kind === 'target' && mode.obj.id === o.id ? 'selected' : '',
                dragging?.id === o.id ? 'dragging' : '',
                dragging && dragging.id !== o.id && dragging.over === o.id ? (dragging.after ? 'drop-after' : 'drop-before') : '',
                inCZ ? 'commander' : '',
              ].join(' ');
              const img = imageOf(o);
              const inHand = me.hand.includes(o);
              // Le carte in mano si riordinano trascinandole (con il puntatore: funziona anche nell'app desktop).
              const drag = inHand ? { 'data-hand-id': o.id, onPointerDown: (e: React.PointerEvent) => startHandDrag(e, o) } : {};
              return (
                <div key={o.id} className={`hand-slot${img ? ' with-image' : ''}`}>
                <button className={cls + (img ? ' with-image' : '')} onClick={() => !handDrag.current?.moved && clickHand(o)} onMouseEnter={() => !dragging && setHover(o)} onMouseLeave={() => setHover(undefined)} title={o.card.name + (inHand ? ' · trascinala per riordinare la mano' : '')} {...drag}>
                  {img ? (
                    <img src={img} alt={o.card.name} loading="lazy" draggable={false} />
                  ) : (
                    <>
                      <span className="tile-top">
                        <span className="tile-name">{o.card.name}</span>
                        <ManaCost cost={o.card.faces?.[0]?.manaCost ?? o.card.manaCost} />
                      </span>
                      <span className="tile-type muted">{shortType(o)}</span>
                    </>
                  )}
                  {inCZ && infoCongiura32(o) && <span className="tile-badge">{congiuraBadge(o, graveIds.has(o.id))}</span>}
                  {inCZ && !infoCongiura32(o) && <span className="tile-badge">Zona di comando{commanderTax(me, o) ? ` · tassa +${commanderTax(me, o)}` : ''}</span>}
                  {inGY && castable.has(o.id) && <span className="tile-badge">{graveBadge(s, o)}</span>}
                  {inGY && !castable.has(o.id) && unearthIds.has(o.id) && <span className="tile-badge">Dissotterra {scriptFor(o.card).unearth}</span>}
                  {inGY && !castable.has(o.id) && !unearthIds.has(o.id) && graveIds.has(o.id) && <span className="tile-badge">{scriptFor(o.card).graveReturn?.eternalize11 ? "Eternare" : scriptFor(o.card).graveReturn?.encore12 ? "Bis" : "Riprendi in mano"} {scriptFor(o.card).graveReturn?.cost}</span>}
                  {me.library[0] === o && <span className="tile-badge">Cima del grimorio</span>}
                  {o.owner !== ME && !impulseCards10(s, ME).includes(o) && <span className="tile-badge">Di {s.players[o.owner].name}{castable.has(o.id) || lands.has(o.id) ? ': puoi giocarla' : ''}</span>}
                  {!me.exile.includes(o) && impulseCards10(s, ME).includes(o) && <span className="tile-badge">Esiliata: giocala in questo turno</span>}
                  {me.exile.includes(o) && <span className="tile-badge">{impulseCards10(s, ME).includes(o) ? 'Esiliata: giocala in questo turno' : o.prepCopyOf !== undefined ? 'Preparata: copia della magia' : (s.warped ?? []).some((w) => w.obj === o.id) ? 'Curvatura: lanciala dall\'esilio' : altCast(s, o) === 'foretold' ? `Predetta: ${scriptFor(o.card).foretell}` : 'Complottata: gratis'}</span>}
                  {!scriptFor(o.card).fullySupported && <span className="tile-warn" title="Alcune abilità di questa carta non sono ancora gestite">⚠</span>}
                </button>
                {inHand && !mulligan && canKeepMana(o) && (
                  <button className={`keep-mana${kept.has(o.id) ? ' on' : ''}`} aria-pressed={kept.has(o.id)} onClick={() => { toggleKeepMana(s, ME, o.id); setKeepAsk(undefined); tick(); }} title={kept.has(o.id) ? `Tengo da parte il mana per ${o.card.name}. Clicca per non farlo più.` : `Tieni mana per ${o.card.name}: quando paghi altro uso, se si può, le terre che non servono a lei.`}>
                    💧{kept.has(o.id) && <span>Tieni mana</span>}
                  </button>
                )}
                </div>
              );
            })}
          </div>
        </div>
        <div className={`controls pg-controls${myTurnToAct ? ' mine' : ''}`}>
          {asking ? (
            <>
              <span>Così non potrai più lanciare <b>{asking.cards.map((o) => o.card.name).join(', ')}</b>, per cui stai tenendo il mana.</span>
              <button className="primary" onClick={() => act(asking.action, true)}>Continua</button>
              <button onClick={() => { setKeepAsk(undefined); setMode({ kind: 'idle' }); }}>Annulla</button>
            </>
          ) : <Controls s={s} forecast={forecast} mode={mode} myTurn={myTurnToAct} act={act} setMode={setMode} skipTarget={skipTarget} resolveTop={resolveTop} resolveWithMode={resolveWithMode} activate={activate} castWith={castWith} chosen={choiceIds} setChosen={setChoiceIds} />}
        </div>
      </div>
      {drawing && <StarterDraw s={s} seatOf={seatOf} muted={muted} onDone={() => setDrawing(false)} />}
      {revealOpen && !drawing && <RevealWindow s={s} reveals={revealed} onClose={() => { setHoverObj(undefined); setSeenReveal(Math.max(...revealed.map((r) => r.id))); }} />}
      <TargetArrows s={s} picking={mode.kind === 'target' && mode.resolving ? mode.chosen : undefined} attacks={mode.kind === 'attack' && mode.picked ? mode.attacks : undefined} blocks={mode.kind === 'block' ? [...s.blocks, ...mode.blocks] : s.blocks} />
      {hover && (
        <div className={`pg-preview ${previewSide}`}>
          <CardPreview card={hover.card} image={imageOf(hover)} withText />
          {((hp) => { const l = hp ? counterList(hp) : []; return l.length > 0 && <div className="preview-counters"><b>Segnalini:</b> {l.join(' · ')}</div>; })(findPerm(s, hover.id))}
        </div>
      )}
    </section>
    </HoverCtx.Provider>
  );
}

/** Congiure: il nome (o il numero) scelto e se è ancora a faccia in giù. */
function congiuraBadge(o: CardObject, canAct = false): string {
  const c = infoCongiura32(o)!;
  const what = [...c.nomi, ...(c.numero !== undefined ? [String(c.numero)] : [])].join(' / ');
  return `${c.giu ? 'Congiura segreta' : 'Congiura'}${what ? `: ${what}` : ''}${canAct ? (c.giu ? ' · clicca per rivelarla' : ' · clicca per attivarla') : ''}`;
}

export function stepLabel(s: GameState): string {
  switch (s.step) {
    case 'main1':
      return 'prima fase principale';
    case 'attack':
      return 'dichiarazione degli attacchi';
    case 'block':
      return s.waitingFor === ME ? 'scegli i bloccanti' : `${s.players[s.waitingFor].name} sceglie i bloccanti`;
    case 'main2':
      return 'seconda fase principale';
    case 'discard':
      return 'scarto';
    case 'gameOver':
      return 'partita finita';
    case 'upkeep':
      return 'mantenimento';
    case 'draw':
      return 'acquisizione';
    case 'mulligan':
      return 'mulligan';
    case 'end':
      return 'fine del turno';
  }
}

function graveBadge(s: GameState, o: CardObject): string {
  const sc = scriptFor(o.card);
  switch (altCast(s, o)) {
    case 'flashback':
      return `Flashback dal cimitero ${sc.flashback}`;
    case 'escape':
      return `Fuga ${escapeOf11(s, o)?.cost} (esili ${escapeOf11(s, o)?.n} carte)`;
    case 'grave11':
      return sc.x11?.jumpstart ? 'Jump-start: lancia dal cimitero scartando una carta' : 'Lanciabile dal cimitero';
    case 'disturb':
      return `Disturbare ${sc.disturb}`;
    default:
      return 'Dal cimitero (scarti una terra)';
  }
}

/** Chi mostra l'anteprima della carta sotto il mouse (il tavolo); le liste di scelta la usano. */
export const HoverCtx = createContext<(o: CardObject | undefined) => void>(() => {});

/** Elenco di carte da scegliere (cimitero, grimorio, mano). */
/** Quanti giri di nomi fa il sorteggio, e i tempi (ms) del primo e dell'ultimo passo e della pausa sul nome scelto. */
const DRAW = { laps: 4, fast: 70, slow: 420, hold: 1800 };
/** Il giro del tavolo in senso orario, a partire da te. */
const DRAW_ORDER: Seat[] = ['bl', 'tl', 'tr', 'br'];

/** Sorteggio di chi inizia: i nomi si accendono a turno, sempre più piano, fino a quello scelto dal motore. */
function StarterDraw({ s, seatOf, muted, onDone }: { s: GameState; seatOf: Map<PlayerId, Seat>; muted: boolean; onDone: () => void }) {
  const ring = DRAW_ORDER.flatMap((seat) => s.players.filter((p) => seatOf.get(p.id) === seat));
  const last = DRAW.laps * ring.length + ring.findIndex((p) => p.id === s.active);
  const [at, setAt] = useState(() => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? last : 0));
  const over = at >= last;
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (!muted) playSound(over ? 'cast' : 'tick');
    const t = setTimeout(() => (over ? done.current() : setAt(at + 1)), over ? DRAW.hold : DRAW.fast + (DRAW.slow - DRAW.fast) * (at / last) ** 2);
    return () => clearTimeout(t);
  }, [at]);
  // Un clic o Esc salta al risultato; un altro chiude.
  const skip = () => (over ? onDone() : setAt(last));
  const skipNow = useRef(skip);
  skipNow.current = skip;
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') skipNow.current(); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  const lit = ring[at % ring.length].id;
  return (
    <div className={`starter${over ? ' over' : ''}`} onClick={skip}>
      <h2 aria-live="polite">{!over ? 'Chi inizia?' : s.active === ME ? 'Inizi tu!' : `Inizia ${s.players[s.active].name}!`}</h2>
      <div className="starter-names">
        {ring.map((p) => {
          const art = commanderArt(s, p.id);
          return (
            <div key={p.id} className={`starter-name at-${seatOf.get(p.id)}${p.id === lit ? ' lit' : ''}`} style={art ? ({ '--art': `url("${art}")` } as React.CSSProperties) : undefined}>
              <b>{p.name}</b>
              <span>{p.commandZone.filter((o) => o.isCommander).map((o) => o.card.name).join(' · ')}</span>
            </div>
          );
        })}
      </div>
      <span className="muted small" {...next(over ? 'inizia' : 'sorteggio')}>{over ? 'Clicca per continuare' : 'Clicca per saltare'} <SpaceHint /></span>
    </div>
  );
}

/** Finestra con le carte appena rivelate: una sezione per ogni effetto, divisa per giocatore. */
function RevealWindow({ s, reveals, onClose }: { s: GameState; reveals: NonNullable<GameState['reveals']>; onClose: () => void }) {
  const onHover = useContext(HoverCtx);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') close.current(); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  const acts = [...new Set(reveals.map((r) => r.act))].map((act) => reveals.filter((r) => r.act === act));
  return (
    <div className="modal-backdrop reveal-backdrop" onClick={onClose}>
      <div className="reveal-box" role="dialog" aria-label="Carte rivelate" onClick={(e) => e.stopPropagation()}>
        <h3>Carte rivelate</h3>
        <div className="reveal-body">
          {acts.map((rs) => (
            <section key={rs[0].act}>
              {rs[0].source && <div className="reveal-source">{rs[0].source}</div>}
              {rs.map((r) => (
                <div key={r.id} className="reveal-player">
                  <div><b>{s.players[r.player].name}</b> <span className="muted small">{r.cards.length} {r.cards.length === 1 ? 'carta' : 'carte'}</span></div>
                  <div className="reveal-cards">
                    {r.cards.map((o) => {
                      const img = imageOf(o);
                      return (
                        <div key={o.id} className="reveal-card" onMouseEnter={() => onHover(o)} onMouseLeave={() => onHover(undefined)}>
                          {img ? <img src={img} alt={o.card.name} draggable={false} /> : <span>{o.card.name}</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </section>
          ))}
        </div>
        <button className="primary" autoFocus {...next(`rivelate:${reveals.at(-1)?.id}`, 600)} onClick={onClose}>Chiudi <SpaceHint /></button>
      </div>
    </div>
  );
}

/** Quanto si paga con la X scelta: gli sconti (affinità, "costano {1} in meno") valgono anche sulla parte di X. */
function xPrice(s: GameState, obj: CardObject, opts: CastOpts): string {
  const x = opts.x ?? 0;
  const pays = costValue(costOf(s, obj, opts));
  const full = costValue(parseCost(obj.card.faces?.[0]?.manaCost ?? obj.card.manaCost.split(' // ')[0])) + x * scriptFor(obj.card).xCount;
  return `, ${pays < full ? `costa ${full} meno ${full - pays} di sconti: ` : ''}paghi ${pays} mana`;
}

/** Una quantità scelta da un elenco lungo. */
function AmountPick({ text, options, onDone }: { text: string; options: string[]; onDone: (i: number) => void }) {
  const low = Number(options[0]);
  const top = low + options.length - 1;
  const [n, setN] = useState(top);
  return (
    <>
      <span><b>{text}</b></span>
      <label className="x-pick">
        <input type="number" min={low} max={top} value={n} onChange={(e) => setN(Math.max(low, Math.min(top, Math.floor(Number(e.target.value)) || low)))} />
        <span className="muted small">(max {top})</span>
      </label>
      <button className="primary" onClick={() => onDone(n - low)}>Conferma</button>
    </>
  );
}

function CardList({ cards, chosen, onToggle }: { cards: CardObject[]; chosen: number[]; onToggle: (id: number) => void }) {
  const [q, setQ] = useState('');
  const shown = cards.filter((o) => !q || o.card.name.toLowerCase().includes(q.toLowerCase()));
  const onHover = useContext(HoverCtx);
  // La lista sparisce dopo la scelta: l'anteprima non deve restare aperta.
  useEffect(() => () => onHover(undefined), [onHover]);
  return (
    <div className="choice-list">
      {cards.length > 12 && <input className="choice-search" placeholder="Cerca per nome…" value={q} onChange={(e) => setQ(e.target.value)} />}
      <div className="choice-items">
        {shown.map((o) => {
          const img = imageOf(o);
          return (
            <button key={o.id} className={[img ? 'choice-card' : '', chosen.includes(o.id) ? 'selected' : ''].join(' ')} onClick={() => onToggle(o.id)} onMouseEnter={() => onHover(o)} onMouseLeave={() => onHover(undefined)} title={`${o.card.name} · ${o.card.typeLine}`}>
              {img ? <img src={img} alt={o.card.name} loading="lazy" draggable={false} /> : <>{o.card.name} <span className="muted small">{o.card.manaCost}</span></>}
            </button>
          );
        })}
        {!shown.length && <span className="muted small">Nessuna carta.</span>}
      </div>
    </div>
  );
}

const COLOR_NAMES: Record<string, string> = { W: 'Bianco', U: 'Blu', B: 'Nero', R: 'Rosso', G: 'Verde' };

/** Le scelte che il motore chiede a te: tipo, colore, protettore, carta, scarto, sacrificio, sì/no. */
function ChoicePanel({ s, text, c, act, chosen, setChosen }: { s: GameState; text: string; c: Choice; act: (a: Parameters<typeof perform>[2]) => void; chosen: number[]; setChosen: (f: (ids: number[]) => number[]) => void }) {
  const [type, setType] = useState('');
  const onHover = useContext(HoverCtx);
  // Le opzioni che sono carte (profetizzare, sorvegliare…): passandoci sopra si vede la carta.
  const hoverOpt = (i: number) => {
    const id = c.kind === 'opt' ? c.ids?.[i] : undefined;
    const o = id !== undefined ? findObj(s, id) : undefined;
    return o ? { onMouseEnter: () => onHover(o), onMouseLeave: () => onHover(undefined) } : {};
  };
  useEffect(() => () => onHover(undefined), [onHover]);
  const me = s.players[ME];
  const pick = (p: (number | string)[]) => act({ type: 'resolve', pick: p });
  const toggle = (id: number, max: number) => setChosen((ch) => (ch.includes(id) ? ch.filter((x) => x !== id) : ch.length < max ? [...ch, id] : ch));
  /** Lo spazio conferma solo se hai già scelto qualcosa: "nessuna" va sempre cliccato. */
  const go = chosen.length ? next(`scelta:${chosen.join()}`) : {};
  const hint = chosen.length > 0 && <> <SpaceHint /></>;
  const onBoard = c.kind === 'sacrifice' ? ' Puoi anche cliccarle sul campo.' : '';
  switch (c.kind) {
    case 'type': {
      const types = creatureTypesFor(s, ME);
      const t = type || types[0] || '';
      return (
        <>
          <span><b>{text}</b></span>
          <select value={t} onChange={(e) => setType(e.target.value)}>
            {types.map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
          <button className="primary" disabled={!t} onClick={() => pick([t])}>Scegli</button>
        </>
      );
    }
    case 'color':
      return (
        <>
          <span><b>{text}</b></span>
          {(c.options ?? (['W', 'U', 'B', 'R', 'G'] as const)).map((col) => (
            <button key={col} onClick={() => pick([col])}><span className={`pip pip-${col}`}>{col}</span> {COLOR_NAMES[col]}</button>
          ))}
        </>
      );
    case 'protector':
      return (
        <>
          <span><b>{text}</b></span>
          {c.options.map((pid) => <button key={pid} onClick={() => pick([pid])}>{s.players[pid].name}</button>)}
        </>
      );
    case 'card': {
      const zp = c.from !== undefined ? s.players[c.from] : me;
      const zone = c.anyGrave ? s.players.flatMap((x) => x.graveyard) : c.zone === 'library' ? zp.library : c.zone === 'graveyard' ? zp.graveyard : c.zone === 'hand' ? zp.hand : zp.exile;
      const cards = zone.filter((o) => c.ids.includes(o.id)).sort((a, b) => (c.ordered ? 0 : a.card.name.localeCompare(b.card.name)));
      const max = c.max ?? 1;
      const exact = c.exact !== undefined ? Math.min(c.exact, cards.length) : undefined;
      return (
        <>
          <span><b>{text}</b>{max > 1 && ` (${chosen.length}${exact !== undefined ? `/${exact}` : ''} scelte)`}{c.ordered && chosen.length > 0 && ` · ordine: ${chosen.map((id) => cards.find((o) => o.id === id)?.card.name).join(' → ')}`}</span>
          <CardList cards={cards} chosen={chosen} onToggle={(id) => (max === 1 ? setChosen(() => [id]) : toggle(id, max))} />
          <button className="primary" disabled={!chosen.length || (exact !== undefined && chosen.length !== exact)} {...go} onClick={() => pick(chosen)}>{c.dest === 'battlefield' ? 'Metti sul campo' : c.dest === 'discard' ? (c.anyGrave ? 'Esilia' : 'Scarta') : c.dest === 'top' ? 'Metti in cima' : c.dest === 'graveyard' ? 'Metti nel cimitero' : 'Prendi'}{hint}</button>
          {(c.optional || !cards.length) && <button onClick={() => pick([])}>Nessuna</button>}
        </>
      );
    }
    case 'discard': {
      const need = Math.min(c.n, me.hand.length);
      return (
        <>
          <span><b>{text}</b> ({chosen.length}/{need}). Puoi anche cliccarle nella mano.</span>
          <CardList cards={me.hand} chosen={chosen} onToggle={(id) => toggle(id, need)} />
          <button className="primary" disabled={chosen.length !== need} {...go} onClick={() => pick(chosen)}>Scarta{hint}</button>
        </>
      );
    }
    case 'sacrifice': {
      const cards = c.ids.map((id) => findPerm(s, id)?.obj).filter((o): o is CardObject => !!o);
      if (c.why === 'flickerEnd' || c.why === 'phaseOut' || c.why === 'proliferate') {
        return (
          <>
            <span><b>{text}</b> ({chosen.length} scelti).{onBoard}</span>
            <CardList cards={cards} chosen={chosen} onToggle={(id) => toggle(id, cards.length)} />
            <button className="primary" {...go} onClick={() => pick(chosen)}>{chosen.length ? 'Conferma' : 'Nessuno'}{hint}</button>
          </>
        );
      }
      if (c.why === 'devour') {
        return (
          <>
            <span><b>{text}</b> ({chosen.length} scelte).{onBoard}</span>
            <CardList cards={cards} chosen={chosen} onToggle={(id) => toggle(id, cards.length)} />
            <button className="primary" {...go} onClick={() => pick(chosen)}>{chosen.length ? 'Divora' : 'Nessuna'}{hint}</button>
          </>
        );
      }
      const need = c.why === 'edict' ? Math.min(c.n ?? 1, cards.length) : 1;
      return (
        <>
          <span><b>{text}</b>{need > 1 && ` (${chosen.length}/${need})`}.{onBoard}</span>
          <CardList cards={cards} chosen={chosen} onToggle={(id) => (need === 1 ? setChosen(() => [id]) : toggle(id, need))} />
          <button className="primary" disabled={chosen.length !== need} {...go} onClick={() => pick(chosen)}>Sacrifica{hint}</button>
          {c.why !== 'edict' && <button onClick={() => pick([])}>Nessuna</button>}
        </>
      );
    }
    case 'opt': {
      if (c.div) {
        const src = findObj(s, c.perm);
        const targets = c.ids!.map((id, i): DamageTarget => {
          const x = id < 0 ? undefined : findPerm(s, id);
          if (!x) return { key: id, name: c.options[i], info: `${s.players[-1 - id]?.life ?? 0} punti vita` };
          const info = isCreature(x.obj) ? `${power(x)}/${toughness(x)}${x.damage ? `, ha già ${x.damage} ${x.damage === 1 ? 'danno' : 'danni'}` : ''}` : `fedeltà ${x.loyalty ?? 0}`;
          return { key: id, name: x.obj.card.name, image: imageOf(x.obj), info, safe: hasKw(x.obj, 'indestructible') };
        });
        return <DamageSplit key={c.perm} text={text} source={{ name: src?.card.name ?? '', image: src && imageOf(src) }} targets={targets} div={c.div} start={c.ai!} onDone={pick} />;
      }
      // Opzioni che sono carte (in mano, nel grimorio, al cimitero, sul campo): le mostro con l'immagine e l'anteprima.
      const ordered0 = c.why === 'scry13' || c.why === 'surveil13';
      const objs = !ordered0 && c.ids?.length === c.options.length ? c.ids.map((id) => findObj(s, id)) : [];
      if (objs.length && objs.every((o) => !!o)) {
        const cards = objs as CardObject[];
        const ids = c.ids!;
        const inHand = ids.some((id) => me.hand.some((o) => o.id === id));
        const onBf = ids.some((id) => !!findPerm(s, id));
        const where = inHand ? ' Puoi anche cliccarle nella mano.' : onBf ? ' Puoi anche cliccarle sul campo.' : '';
        return (
          <>
            <span><b>{text}</b>{c.max > 1 && ` (${chosen.length} scelte)`}.{where}</span>
            <CardList cards={cards} chosen={chosen.map((i) => ids[i])} onToggle={(id) => (c.max === 1 ? pick([ids.indexOf(id)]) : toggle(ids.indexOf(id), c.max))} />
            {c.max > 1 && <button className="primary" disabled={chosen.length < Math.min(c.min, c.options.length)} {...go} onClick={() => pick(chosen)}>Conferma{hint}</button>}
            {c.min === 0 && c.max === 1 && <button onClick={() => pick([])}>Nessuna</button>}
          </>
        );
      }
      // Tante quantità possibili (una X alta): una casella invece di una fila di tasti.
      if (c.max === 1 && c.min === 1 && c.options.length > 12 && c.options.every((o, i) => Number(o) === i + Number(c.options[0]))) {
        return <AmountPick key={text} text={text} options={c.options} onDone={(i) => pick([i])} />;
      }
      if (c.max === 1) {
        return (
          <>
            <span><b>{text}</b></span>
            {c.options.map((o, i) => <button key={i} className={i === 0 ? 'primary' : ''} onClick={() => pick([i])} {...hoverOpt(i)}>{o}</button>)}
            {c.min === 0 && <button onClick={() => pick([])}>Nessuna</button>}
          </>
        );
      }
      const ordered = ordered0;
      return (
        <>
          <span><b>{text}</b> ({chosen.length} scelte){ordered && chosen.length > 0 && ` · in cima: ${chosen.map((i) => c.options[i]).join(' → ')}`}</span>
          {c.options.map((o, i) => <button key={i} className={chosen.includes(i) ? 'primary' : ''} onClick={() => toggle(i, c.max)} {...hoverOpt(i)}>{ordered && chosen.includes(i) ? `${chosen.indexOf(i) + 1}. ` : ''}{o}</button>)}
          <button className="primary" disabled={chosen.length < Math.min(c.min, c.options.length)} {...go} onClick={() => pick(chosen)}>Conferma{hint}</button>
        </>
      );
    }
    case 'yesno':
      if (c.why === 'cmdZone') {
        return (
          <>
            <span><b>{text}</b></span>
            <button className="primary" onClick={() => pick(['yes'])}>Zona di comando</button>
            <button onClick={() => pick(['no'])}>{c.then === 'exile' ? 'Lascialo in esilio' : c.then === 'hand' ? 'Lascialo in mano' : 'Lascialo nel cimitero'}</button>
          </>
        );
      }
      return (
        <>
          <span><b>{text}</b></span>
          <button className="primary" onClick={() => pick(['yes'])}>Sì</button>
          <button onClick={() => pick(['no'])}>No</button>
        </>
      );
  }
}

export function shortType(o: CardObject): string {
  const t = o.card.faces?.[0]?.typeLine ?? o.card.typeLine.split(' // ')[0];
  return t.replace(/^Legendary /, 'Leggendaria ').split(' — ')[0];
}

function Controls({
  s,
  forecast,
  mode,
  myTurn,
  act,
  setMode,
  skipTarget,
  resolveTop,
  resolveWithMode,
  activate,
  castWith,
  chosen,
  setChosen,
}: {
  s: GameState;
  forecast: CombatForecast | undefined;
  mode: Mode;
  myTurn: boolean;
  act: (a: Parameters<typeof perform>[2]) => void;
  setMode: (m: Mode) => void;
  skipTarget: () => void;
  resolveTop: () => void;
  resolveWithMode: (m: number) => void;
  activate: (perm: Permanent, index: number, ability: ActivatedAbility, choose?: number[], x?: number) => void;
  castWith: (o: CardObject, mode?: number, opts?: CastOpts) => void;
  chosen: number[];
  setChosen: (f: (ids: number[]) => number[]) => void;
}) {
  if (s.step === 'gameOver') return null;
  if (s.step === 'mulligan' && myTurn && !s.stack.at(-1)?.choice) {
    const p = s.players[ME];
    const need = mulliganBottom(p);
    if (mode.kind === 'bottom') {
      return (
        <>
          <span>Scegli {need} {need === 1 ? 'carta' : 'carte'} da mettere in fondo al grimorio.</span>
          <button className="primary" disabled={mode.cards.length !== need} onClick={() => act({ type: 'keep', bottom: mode.cards })}>
            Tieni ({mode.cards.length}/{need})
          </button>
        </>
      );
    }
    return (
      <>
        <span>
          Mano iniziale{p.mulligans ? ` dopo ${p.mulligans} mulligan` : ''}: la tieni?{' '}
          {p.mulligans === 0 ? 'Il primo mulligan è gratuito.' : need === 0 ? 'Questa mano la tieni intera; un altro mulligan ti costa una carta.' : `Se tieni metti ${need} ${need === 1 ? 'carta' : 'carte'} in fondo.`}
        </span>
        <button onClick={() => act({ type: 'mulligan' })}>Mulligan</button>
        {p.hand.filter((o) => scriptFor(o.card).x11?.powder32).map((o) => <button key={o.id} onClick={() => act({ type: 'mulligan', powder32: o.id })} title="Esilia tutta la mano e pesca altrettante carte: non conta come mulligan">{o.card.name}</button>)}
        <button className="primary" onClick={() => (need ? setMode({ kind: 'bottom', cards: [] }) : act({ type: 'keep', bottom: [] }))}>Tieni</button>
      </>
    );
  }
  if (mode.kind === 'reveal') {
    return (
      <>
        <span><b>{mode.obj.card.name}</b>: riveli una carta per farla entrare stappata?</span>
        {mode.cards.map((o) => <button key={o.id} className="primary" onClick={() => act({ type: 'playLand', card: mode.obj.id, reveal: o.id })}>Rivela {o.card.name}</button>)}
        <button onClick={() => act({ type: 'playLand', card: mode.obj.id, reveal: -1 })}>Non rivelare (entra tappata)</button>
        <button onClick={() => setMode({ kind: 'idle' })}>Annulla</button>
      </>
    );
  }
  if (mode.kind === 'payLife') {
    return (
      <>
        <span><b>{mode.obj.card.name}</b>: paghi {mode.n} punti vita per farla entrare stappata?</span>
        <button className="primary" onClick={() => act({ type: 'playLand', card: mode.obj.id, payLife: true })}>Paga {mode.n} vita</button>
        <button onClick={() => act({ type: 'playLand', card: mode.obj.id, payLife: false })}>Entra tappata</button>
        <button onClick={() => setMode({ kind: 'idle' })}>Annulla</button>
      </>
    );
  }
  if (mode.kind === 'handMenu' && myTurn) {
    const sc = scriptFor(mode.obj.card);
    const n = modeCount(mode.obj);
    const cyc = cyclingOf(s, ME, mode.obj);
    const top = maxX(s, ME, mode.obj, mode.kicked, mode.kicks ?? 0);
    const opts: CastOpts = { ...((sc.xCount || sc.xLife || sc.xDisc23) && { x: Math.min(mode.x, top) }), ...(mode.kicked && { kicked: true }), ...(mode.kicks && { kicks11: mode.kicks }), ...(mode.buyback && { buyback: true }), ...(mode.offspring && { offspring: true }), ...(mode.casualty && { askCasualty: true }), ...(mode.bargain && { askBargain: true }) };
    const inHand = s.players[ME].hand.includes(mode.obj);
    const topKicks = sc.x11?.multikicker ? highest((k) => !!planCast(s, ME, mode.obj, { kicks11: k })) : 0;
    const xCost = sc.xCount > 0 ? xPrice(s, mode.obj, opts) : '';
    return (
      <>
        <span><b>{mode.obj.card.name}</b>:</span>
        {mode.castable && (sc.xCount > 0 || !!sc.xLife || !!sc.xDisc23) && (
          <label className="x-pick">
            X{sc.xLife ? ' (punti vita)' : sc.xDisc23 ? ' (carte da scartare)' : ''} = <input type="number" min={0} max={top} value={Math.min(mode.x, top)} onChange={(e) => setMode({ ...mode, x: Math.max(0, Math.min(top, Math.floor(Number(e.target.value)) || 0)) })} />
            <span className="muted small">(max {top}{xCost})</span>
          </label>
        )}
        {mode.castable && sc.kicker && sc.x11?.andOr22 && (
          <label className="x-pick">
            <input type="checkbox" checked={!!((mode.kicks ?? 0) & 1)} onChange={(e) => setMode({ ...mode, kicks: ((mode.kicks ?? 0) & 2) | (e.target.checked ? 1 : 0) })} /> Kicker {sc.kicker}{' '}
            <input type="checkbox" checked={!!((mode.kicks ?? 0) & 2)} onChange={(e) => setMode({ ...mode, kicks: ((mode.kicks ?? 0) & 1) | (e.target.checked ? 2 : 0) })} /> Kicker {String(sc.x11.andOr22)}
          </label>
        )}
        {mode.castable && sc.kicker && sc.x11?.multikicker && !sc.x11?.andOr22 && (
          <label className="x-pick">
            {sc.x11?.squad14 ? 'Squadra' : sc.x11?.replicate15 ? 'Replicare' : 'Multikicker'} {sc.kicker} × <input type="number" min={0} max={topKicks} value={mode.kicks ?? 0} onChange={(e) => setMode({ ...mode, kicks: Math.max(0, Math.min(topKicks, Math.floor(Number(e.target.value)) || 0)) })} />
          </label>
        )}
        {mode.castable && sc.kicker && !sc.x11?.multikicker && (
          <label className="x-pick">
            <input type="checkbox" checked={mode.kicked} onChange={(e) => setMode({ ...mode, kicked: e.target.checked, x: maxX(s, ME, mode.obj, e.target.checked) })} /> {sc.x11?.teamwork15 ? `Teamwork ${sc.x11.teamwork15} (TAPpa creature con forza totale ${sc.x11.teamwork15} o più)` : `Kicker ${sc.kicker}`}
          </label>
        )}
        {mode.castable && sc.offspring && (
          <label className="x-pick">
            <input type="checkbox" checked={!!mode.offspring} onChange={(e) => setMode({ ...mode, offspring: e.target.checked })} /> Prole {sc.offspring}
          </label>
        )}
        {mode.castable && !!sc.casualty && casualtyCandidates(s, ME, mode.obj).length > 0 && (
          <label className="x-pick">
            <input type="checkbox" checked={!!mode.casualty} onChange={(e) => setMode({ ...mode, casualty: e.target.checked })} /> Vittima {sc.casualty} (copia)
          </label>
        )}
        {mode.castable && sc.bargain && bargainCandidates(s, ME, mode.obj).length > 0 && (
          <label className="x-pick">
            <input type="checkbox" checked={!!mode.bargain} onChange={(e) => setMode({ ...mode, bargain: e.target.checked })} /> Patteggiare
          </label>
        )}
        {mode.castable && !n && !addCostOptions11(mode.obj) && (!(sc.evoke || sc.dash || sc.warp || sc.blitz || sc.bestow || sc.alt10) || !!planCast(s, ME, mode.obj, opts)) && <button className="primary" onClick={() => castWith(mode.obj, undefined, opts)}>{mode.obj.card.layout === 'split' && mode.obj.card.faces?.length ? `Lancia ${mode.obj.card.faces[0].name} ${mode.obj.card.faces[0].manaCost}` : 'Lancia'}</button>}
        {mode.castable && !n && (addCostOptions11(mode.obj) ?? []).map((k, i) =>
          addCostUsable11(s, ME, mode.obj, k) && !!planCast(s, ME, mode.obj, { ...opts, addCost11: i }) ? (
            <button key={k} className={i === 0 ? 'primary' : ''} onClick={() => castWith(mode.obj, undefined, { ...opts, addCost11: i })}>
              Lancia {ADD_COST11[k] ?? k}
            </button>
          ) : null,
        )}
        {mode.castable && sc.alt10 && alt10Usable(s, ME, mode.obj) && !!planCast(s, ME, mode.obj, { alt10: true }) && (
          <button
            onClick={() => {
              const a = sc.alt10!;
              if (a.kind === 'overload') return act({ type: 'cast', card: mode.obj.id, targets: [], alt10: true });
              const obj = mode.obj;
              // Ondata 20: una scelta per ogni parte del costo (sacrificare, TAPpare, far tornare in mano…).
              const go20 = (extra: CastOpts): void => {
                const steps = altSteps20(s, ME, obj);
                const run = (i: number, acc: number[][]): void => {
                  if (i >= steps.length) return castWith(obj, undefined, { ...extra, alt10: true, ...(acc.length && { cost20: acc }) });
                  const st = steps[i];
                  const pool = st.perms ?? st.cards!.map((o) => o.id);
                  if (pool.length <= st.n) return run(i + 1, [...acc, pool]);
                  const done = (ids: number[]) => run(i + 1, [...acc, ids]);
                  if (st.perms) return setMode({ kind: 'pick', title: st.title, cands: st.perms, chosen: [], count: st.n, done });
                  return setMode({ kind: 'cardPick', title: st.title, cards: st.cards!, n: st.n, chosen: [], done });
                };
                run(0, []);
              };
              if (a.pitch) return setMode({ kind: 'cardPick', title: `${obj.card.name}: scegli la carta ${PITCH20[a.pitch] ?? ''} da esiliare dalla mano`, cards: pitchCards10(s, ME, obj), n: 1, chosen: [], done: (ids) => go20({ exile: ids }) });
              if (a.cost20) return go20({});
              if (a.cond === 'sacWhite') return setMode({ kind: 'pick', title: `${mode.obj.card.name}: scegli la creatura bianca non pedina da sacrificare`, cands: s.battlefield.filter((p) => p.controller === ME && !p.obj.token && !p.obj.isToken && isCreature(p.obj) && colorsOf(p.obj).includes('W')).map((p) => p.obj.id), chosen: [], done: ([id]) => castWith(mode.obj, undefined, { alt10: true, sacrifice: id }) });
              castWith(mode.obj, undefined, { alt10: true });
            }}
            title="Costo alternativo"
          >
            {sc.alt10.kind === 'overload' ? `Sovraccarico ${sc.alt10.mana}` : ALT14[sc.alt10.cond ?? ''] ? `${ALT14[sc.alt10.cond!]} ${sc.alt10.mana}` : sc.alt10.cond === 'sacWhite' ? 'Sacrifica una creatura bianca invece di pagare' : [sc.alt10.life && `Paga ${sc.alt10.life} punti vita`, sc.alt10.pitch && `esilia una carta ${PITCH20[sc.alt10.pitch] ?? ''}`, sc.alt10.mana && `paga ${sc.alt10.mana}`, ...(sc.alt10.cost20 ?? []).map((c) => `${COST20[c.k] ?? c.k} ${c.n === 1 ? '' : `${c.n} `}${c.spec || 'permanente'}`)].filter(Boolean).join(' e ') || 'Lancia gratis'}
          </button>
        )}
        {mode.castable && sc.bestow && !!planCast(s, ME, mode.obj, { bestow: true }) && <button onClick={() => castWith(mode.obj, undefined, { ...opts, bestow: true })}>Conferisci {sc.bestow}</button>}
        {mode.castable && inHand && sc.warp && !!planCast(s, ME, mode.obj, { warp: true }) && <button onClick={() => castWith(mode.obj, undefined, { ...opts, warp: true })} title="A fine turno va in esilio; da un prossimo turno la puoi rilanciare">Curvatura {sc.warp}</button>}
        {mode.castable && inHand && sc.blitz && !!planCast(s, ME, mode.obj, { blitz: true }) && <button onClick={() => castWith(mode.obj, undefined, { ...opts, blitz: true })} title="Rapidità e pesca quando muore; si sacrifica a fine turno">Lampo di guerra {sc.blitz}</button>}
        {inHand && isLand(mode.obj) && playableLands(s, ME).some((o) => o.id === mode.obj.id) && <button className="primary" onClick={() => act({ type: 'playLand', card: mode.obj.id })}>Gioca la terra</button>}
        {!sc.channel && isLand(mode.obj) && channelableCards(s, ME).some((o) => o.id === mode.obj.id) && <button onClick={() => act({ type: 'channel', card: mode.obj.id })} title="Due segnalini carica sulla magia in pila, e puoi cambiarle bersaglio">Scarta per Lightning Storm</button>}
        {sc.channel && channelableCards(s, ME).some((o) => o.id === mode.obj.id) && <button onClick={() => act({ type: 'channel', card: mode.obj.id })} title="Abilità dalla mano">{sc.channel.effects.some((e) => e.kind === 'c9' && e.id === 'selfToBattlefield') ? 'Metti sul campo' : sc.channel.forecast28 ? 'Previsione' : 'Canalizza'} {sc.channel.cost}</button>}
        {sc.transmute && transmutableCards(s, ME).some((o) => o.id === mode.obj.id) && <button onClick={() => act({ type: 'transmute', card: mode.obj.id })} title="Scartala e cerca una carta con lo stesso valore di mana">Trasmuta {sc.transmute}</button>}
        {mode.castable && sc.dash && !!planCast(s, ME, mode.obj, { dash: true }) && <button onClick={() => castWith(mode.obj, undefined, { dash: true })}>Scatto {sc.dash}</button>}
        {sc.suspend && suspendable(s, ME).some((o) => o.id === mode.obj.id) && <button onClick={() => act({ type: 'suspend', card: mode.obj.id })}>Sospendi ({sc.suspend.n}) {sc.suspend.cost}</button>}
        {sc.plot && plottable(s, ME).some((o) => o.id === mode.obj.id) && <button onClick={() => act({ type: 'plot', card: mode.obj.id })}>Complotta {sc.plot}</button>}
        {sc.foretell && foretellable(s, ME).some((o) => o.id === mode.obj.id) && <button onClick={() => act({ type: 'foretell', card: mode.obj.id })} title={`Esiliala a faccia in giù: da un prossimo turno la lanci per ${sc.foretell}`}>Predici {'{2}'}</button>}
        {mode.castable && n > 0 && sc.entwine && !!planCast(s, ME, mode.obj, { ...opts, entwine: true }) && <button onClick={() => castWith(mode.obj, undefined, { ...opts, entwine: true })}>Intrecciare: tutti i modi (+{sc.entwine})</button>}
        {mode.castable && sc.evoke && !!planCast(s, ME, mode.obj, { evoke: true }) && <button onClick={() => castWith(mode.obj, undefined, { evoke: true })}>Evoca {sc.evoke}</button>}
        {mode.castable && Array.from({ length: n }, (_, i) => {
          const label = modeLabel(mode.obj, i);
          if (sc.modeCosts && !planCast(s, ME, mode.obj, { ...opts, mode: i })) return null;
          return (
            <button key={i} onClick={() => castWith(mode.obj, i, opts)} title={label}>
              {label.length > 60 ? `${label.slice(0, 57)}…` : label}
            </button>
          );
        })}
        {mode.castable && sc.buyback && (
          <label className="x-pick">
            <input type="checkbox" checked={!!mode.buyback} onChange={(e) => setMode({ ...mode, buyback: e.target.checked })} /> Buyback {sc.buyback}
          </label>
        )}
        {mode.morph && <button onClick={() => act({ type: 'cast', card: mode.obj.id, faceDown: true })}>A faccia in giù {'{3}'}</button>}
        {mode.playLand && <button onClick={() => act({ type: 'playLand', card: mode.obj.id })}>Gioca {mode.obj.card.faces?.[0]?.name ?? mode.obj.card.name}</button>}
        {faceOptions15(s, ME).filter((f) => f.obj.id === mode.obj.id).map((f) => (
          <button key={f.face} onClick={() => (f.land ? act({ type: 'playLand', card: f.obj.id, face15: f.face }) : castWith({ ...f.obj, card: f.card }, undefined, { face15: f.face }))}>
            {f.land ? `Gioca ${f.card.name}` : f.kind === 'fuse' ? `Lancia fuse (entrambe) ${f.card.manaCost}` : f.kind === 'adventure' ? `Avventura: ${f.card.name} ${f.card.manaCost}` : `Lancia ${f.card.name} ${f.card.manaCost}`}
          </button>
        ))}
        {mode.cyclable && cyc && <button onClick={() => act({ type: 'cycle', card: mode.obj.id })}>{cyc.landcycling ? 'Ciclo terre' : 'Ciclo'} {cyc.mana}</button>}
        <button onClick={() => setMode({ kind: 'idle' })}>Annulla</button>
      </>
    );
  }
  if (mode.kind === 'menu' && myTurn) {
    return (
      <>
        <span><b>{mode.perm.obj.card.name}</b>:</span>
        {mode.mana.map((c) => (
          <button key={c} onClick={() => act({ type: 'activateMana', perm: mode.perm.obj.id, choice: c })}>
            Aggiungi <span className={`pip pip-${c}`}>{c}</span>
          </button>
        ))}
        {(mode.combos ?? []).map((k) => (
          <button key={k.join('')} onClick={() => act({ type: 'activateMana', perm: mode.perm.obj.id, combo: k })} title="Paga il costo dell'abilità con mana della riserva o di un'altra fonte">
            Aggiungi {k.map((c, i) => <span key={i} className={`pip pip-${c}`}>{c}</span>)}
          </button>
        ))}
        {mode.faceUp && <button className="primary" onClick={() => act({ type: 'turnFaceUp', perm: mode.perm.obj.id })}>{faceUpCost18(mode.perm)?.room20 ? `Sblocca ${faceUpCost18(mode.perm)?.room20}` : 'Gira a faccia in su'} {faceUpCost18(mode.perm)?.mana}</button>}
        {mode.abilities.map(({ index, ability }) => (
          <button key={index} onClick={() => activate(mode.perm, index, ability)} title={ability.text}>
            {ability.text.length > 60 ? `${ability.text.slice(0, 57)}…` : ability.text}
          </button>
        ))}
        <button onClick={() => setMode({ kind: 'idle' })}>Annulla</button>
      </>
    );
  }
  const top = s.stack[s.stack.length - 1];
  if (!myTurn) {
    if (top) return <span className="muted">In pila: {top.source.card.name}. {s.players[top.controller].name} la sta risolvendo…</span>;
    return <span className="muted">Aspetta: sta giocando {s.players[s.waitingFor].name}…</span>;
  }
  if (mode.kind === 'target' && !mode.resolving) {
    const e = mode.effects[mode.chosen.length];
    return (
      <>
        <span>
          <b>{mode.obj.card.name}</b>: scegli il bersaglio {mode.effects.length > 1 ? `${mode.chosen.length + 1} di ${mode.effects.length} ` : ''}({effectLabel(e)}). Clicca {e?.kind === 'counter' ? 'una magia in pila' : 'un giocatore o un permanente'} evidenziato.
        </span>
        <button onClick={() => setMode({ kind: 'idle' })}>Annulla</button>
      </>
    );
  }
  if (mode.kind === 'pick') {
    const tot = mode.chosen.reduce((n, id) => n + (findPerm(s, id) ? crewPow21(findPerm(s, id)!) : 0), 0);
    return (
      <>
        <span>
          <b>{mode.title}</b>. Clicca {mode.power !== undefined ? 'le creature evidenziate' : (mode.count ?? 1) > 1 ? `${mode.count} permanenti evidenziati (${mode.chosen.length}/${mode.count})` : 'un permanente evidenziato'}.
          {mode.power !== undefined && ` Forza scelta: ${tot}/${mode.power}.`}
          {!mode.cands.length && ' Non hai niente di adatto.'}
        </span>
        {mode.power !== undefined && (
          <button className="primary" disabled={tot < mode.power} {...next('equipaggio')} onClick={() => mode.done(mode.chosen)}>
            Conferma <SpaceHint />
          </button>
        )}
        {mode.skip && <button onClick={mode.skip}>Nessuno</button>}
        <button onClick={() => setMode({ kind: 'idle' })}>Annulla</button>
      </>
    );
  }
  if (mode.kind === 'loyaltyX') {
    const manaX = !!mode.ability.x11 || !!mode.ability.xSac24;
    const max = mode.ability.xSac24 ? maxSacX24(s, ME, mode.perm, mode.ability) : manaX ? maxActX11(s, ME, mode.perm, mode.ability) : mode.perm.loyalty ?? 0;
    return (
      <>
        <span><b>{mode.perm.obj.card.name}</b>: {mode.ability.text.length > 70 ? `${mode.ability.text.slice(0, 67)}…` : mode.ability.text}</span>
        <label className="x-pick">
          X = <input type="number" min={0} max={max} value={mode.x} onChange={(e) => setMode({ ...mode, x: Math.max(0, Math.min(max, Number(e.target.value) || 0)) })} />
          <span className="muted small">{manaX ? `(max ${max})` : `(fedeltà ${max})`}</span>
        </label>
        <button className="primary" onClick={() => activate(mode.perm, mode.index, mode.ability, undefined, mode.x)}>Attiva</button>
        <button onClick={() => setMode({ kind: 'idle' })}>Annulla</button>
      </>
    );
  }
  if (mode.kind === 'cardPick') {
    return (
      <>
        <span><b>{mode.title}</b> ({mode.chosen.length}/{mode.n})</span>
        <CardList cards={mode.cards} chosen={mode.chosen} onToggle={(id) => setMode({ ...mode, chosen: mode.chosen.includes(id) ? mode.chosen.filter((x) => x !== id) : mode.chosen.length < mode.n ? [...mode.chosen, id] : mode.chosen })} />
        <button className="primary" disabled={mode.chosen.length !== mode.n} {...next(`carte:${mode.title}`)} onClick={() => mode.done(mode.chosen)}>Conferma <SpaceHint /></button>
        <button onClick={() => setMode({ kind: 'idle' })}>Annulla</button>
      </>
    );
  }
  if (top && top.choice && top.controller === ME) return <ChoicePanel key={top.id} s={s} text={top.text} c={top.choice} act={act} chosen={chosen} setChosen={setChosen} />;
  if (top && top.controller !== ME) {
    return (
      <>
        <span>
          In pila: <b>{top.faceDown ? 'una creatura a faccia in giù' : top.source.card.name}</b> di {s.players[top.controller].name}. Puoi rispondere con un istantaneo (o una carta con lampo) evidenziato in mano, oppure passare.
        </span>
        <button className="primary" {...next(`passa:${top.id}`)} onClick={() => act({ type: 'pass' })}>Passa <SpaceHint /></button>
      </>
    );
  }
  if (top && top.madness && top.controller === ME) {
    const canPay = !!planPayment(s, ME, parseCost(top.madness));
    return (
      <>
        <span>
          Follia: puoi lanciare <b>{top.source.card.name}</b> pagando <ManaCost cost={top.madness} />, altrimenti va nel cimitero.
        </span>
        <button className="primary" disabled={!canPay} onClick={() => act({ type: 'resolve', pay: true })}>
          Lancia
        </button>
        <button onClick={() => act({ type: 'resolve', pay: false })}>Nel cimitero</button>
      </>
    );
  }
  if (top && top.upkeep) {
    const canPay = canPayUpkeep(s, top);
    return (
      <>
        <span>
          <b>{top.source.card.name}</b> — {top.upkeep.what}: paghi {top.upkeep.life ? `${top.upkeep.life} punti vita` : <ManaCost cost={top.upkeep.cost} />} o lo sacrifichi?
        </span>
        <button className="primary" disabled={!canPay} onClick={() => act({ type: 'resolve', pay: true })} title={canPay ? '' : 'Non hai abbastanza mana'}>
          Paga
        </button>
        <button onClick={() => act({ type: 'resolve', pay: false })}>Sacrifica</button>
      </>
    );
  }
  if (top && top.modal && mode.kind === 'resolveMode') {
    return (
      <>
        <span><b>{top.source.card.name}</b>: scegli il modo.</span>
        {top.modal.choices.map((_, i) => {
          const label = modeLabel(top.source, i, top.modal);
          return (
            <button key={i} onClick={() => resolveWithMode(i)} title={label}>
              {label.length > 60 ? `${label.slice(0, 57)}…` : label}
            </button>
          );
        })}
      </>
    );
  }
  if (top && !(mode.kind === 'target' && mode.resolving)) {
    return (
      <>
        <span>
          In cima alla pila: <b>{top.source.card.name}</b> ({top.kind === 'spell' ? 'magia' : 'abilità innescata'}).
          {top.unsupported && ' Questa abilità non è ancora gestita: si risolverà senza effetto.'}
        </span>
        <button className="primary" {...next(`risolvi:${top.id}`)} onClick={resolveTop}>Risolvi <SpaceHint /></button>
      </>
    );
  }
  if (mode.kind === 'target') {
    const e = mode.effects[mode.chosen.length];
    const isSpell = !mode.resolving;
    void isSpell;
    return (
      <>
        <span>
          <b>{mode.obj.card.name}</b>: scegli il bersaglio {mode.effects.length > 1 ? `${mode.chosen.length + 1} di ${mode.effects.length} ` : ''}({effectLabel(e)}). Clicca un giocatore o un permanente evidenziato.
        </span>
        {mode.resolving && !(top && mustTarget(s, top, mode.resolveMode)) && <button onClick={skipTarget}>Nessun bersaglio</button>}
        {!mode.resolving && <button onClick={() => setMode({ kind: 'idle' })}>Annulla</button>}
      </>
    );
  }
  if (s.stepWin?.open && !top) {
    return (
      <>
        <span>
          Checkpoint · <b>{STOP_LABEL[s.stepWin.step]}</b> di {s.players[s.active].name}: puoi giocare un istantaneo, una carta con lampo o un'abilità, oppure passare.
        </span>
        <button className="primary" {...next(`passa:${s.turn}:${s.step}:${s.stepWin?.key}:${s.combatWindow?.stage}`)} onClick={() => act({ type: 'pass' })}>Passa <SpaceHint /></button>
      </>
    );
  }
  if (s.combatWindow) {
    return (
      <>
        <span>
          {s.combatWindow.stage === 'attackers' ? 'Attaccanti dichiarati.' : 'Bloccanti dichiarati.'} Puoi giocare un istantaneo (o una carta con lampo) o un'abilità prima che si vada avanti, oppure passare.
        </span>
        {ninjutsuOptions(s, ME).map((o) => {
          const ninja = s.players[ME].hand.find((h) => h.id === o.card)!;
          const atk = findPerm(s, o.attacker)!;
          return (
            <button key={`${o.card}-${o.attacker}`} onClick={() => act({ type: 'ninjutsu', card: o.card, attacker: o.attacker })}>
              {scriptFor(ninja.card).ninjutsu ? `Ninjutsu ${scriptFor(ninja.card).ninjutsu}` : `Sneak ${scriptFor(ninja.card).x11?.sneak14 ?? ''}`}: {ninja.card.name} al posto di {atk.obj.card.name}
            </button>
          );
        })}
        <button className="primary" {...next(`passa:${s.turn}:${s.step}:${s.stepWin?.key}:${s.combatWindow?.stage}`)} onClick={() => act({ type: 'pass' })}>Passa <SpaceHint /></button>
      </>
    );
  }
  switch (s.step) {
    case 'main1':
    case 'main2': {
      // Con creature che possono attaccare, lo spazio porta al combattimento invece di finire il turno.
      const fight = s.step === 'main1' && possibleAttackers(s, ME).length > 0;
      return (
        <>
          <span className="muted">Clicca una terra o una carta evidenziata in mano per giocarla; clicca un tuo permanente per TAPparlo per mana o usarne le abilità.</span>
          {s.step === 'main1' && <button {...(fight && next(`combatti:${s.turn}`, 600))} onClick={() => act({ type: 'goToCombat' })}>Vai al combattimento{fight && <> <SpaceHint /></>}</button>}
          {s.step === 'main2' && extraCombats11(s) > 0 && <button onClick={() => act({ type: 'goToCombat' })}>Combattimento aggiuntivo ({extraCombats11(s)})</button>}
          <button className="primary" {...(!fight && next(`fine:${s.turn}`, 600))} onClick={() => act({ type: 'endTurn' })}>Fine turno{!fight && <> <SpaceHint /></>}</button>
        </>
      );
    }
    case 'attack':
      if (mode.kind !== 'attack') return null;
      return (
        <>
          <span>
            {mode.picked
              ? <>Le creature che clicchi attaccano <b>{(mode.pw !== undefined && findPerm(s, mode.pw)?.obj.card.name) || s.players[mode.defender].name}</b>. Per dividere gli attacchi clicca un altro avversario e poi altre creature; se riclicchi una creatura già scelta, passa al nuovo avversario.</>
              : <><b>Scegli chi attaccare:</b> clicca un avversario e le creature che attaccano, nell'ordine che vuoi.</>}
          </span>
          {mode.attacks.length > 0 && mode.picked && <ForecastLine s={s} me={ME} f={forecast} mode="attack" chosen />}
          <button className="primary" disabled={mode.attacks.length > 0 && !mode.picked} {...next(`attacca:${s.turn}`)} onClick={() => act({ type: 'declareAttackers', attacks: mode.attacks })}>
            {!mode.attacks.length ? 'Non attaccare' : !mode.picked ? 'Prima scegli un avversario' : `Attacca ${attackText(s, mode.attacks)}`} <SpaceHint />
          </button>
        </>
      );
    case 'block': {
      if (mode.kind !== 'block') return null;
      const lose = !!forecast?.players.some((p) => p.player === ME && p.out);
      return (
        <>
          <span>
            Ti attaccano! {mode.selected === undefined ? 'Clicca una tua creatura stappata, poi la creatura attaccante che deve bloccare.' : 'Ora clicca la creatura attaccante da bloccare.'}
          </span>
          <ForecastLine s={s} me={ME} f={forecast} mode="block" chosen={mode.blocks.length > 0} />
          {mode.blocks.length > 0 && <button onClick={() => setMode({ kind: 'block', blocks: [] })}>Azzera</button>}
          {/* Se così si perde, lo spazio non basta: bisogna cliccare. */}
          <button className={`primary${lose ? ' lose' : ''}`} {...(!lose && next(`blocca:${s.turn}`))} onClick={() => act({ type: 'declareBlockers', blocks: mode.blocks })}>
            {mode.blocks.length ? `Blocca (${mode.blocks.length})` : 'Non bloccare'}{lose ? ': perdi la partita' : <> <SpaceHint /></>}
          </button>
        </>
      );
    }
    case 'discard': {
      if (mode.kind !== 'discard') return null;
      const need = s.players[ME].hand.length - maxHand20(s, ME);
      return (
        <>
          <span>Hai troppe carte: scegline {need} da scartare.</span>
          <button className="primary" disabled={mode.cards.length !== need} {...next('scarta')} onClick={() => act({ type: 'discard', cards: mode.cards })}>
            Scarta ({mode.cards.length}/{need}) <SpaceHint />
          </button>
        </>
      );
    }
  }
  return null;
}

function effectLabel(e: Effect | undefined): string {
  if (!e) return '';
  switch (e.kind) {
    case 'damage':
      return `${e.n} danni`;
    case 'destroy':
      return 'distruggi';
    case 'exile':
      return 'esilia';
    case 'bounce':
      return 'fai tornare in mano';
    case 'attach':
      return 'la creatura a cui attaccarla';
    case 'pump':
      return 'la creatura da potenziare';
    case 'tap':
      return 'cosa TAPpare';
    case 'untap':
      return 'cosa STAPpare';
    case 'counter':
      return 'la magia da neutralizzare';
    case 'counters':
      return 'la creatura che riceve i segnalini';
    default:
      return '';
  }
}

export type Seat = 'tl' | 'tr' | 'bl' | 'br';
/** Posti degli avversari, in senso orario dopo di te. */
export const SEATS: Seat[] = ['tl', 'tr', 'br'];

/** L'illustrazione del comandante, ritagliata, da usare come tappetino del giocatore. */
/** L'ultima illustrazione nota di ogni comandante: resta sul tappetino anche mentre è in pila o altrove. */
const ART_SEEN = new WeakMap<GameState, Map<PlayerId, string>>();

function commanderArt(s: GameState, id: PlayerId): string | undefined {
  const p = s.players[id];
  const seen = ART_SEEN.get(s) ?? new Map<PlayerId, string>();
  ART_SEEN.set(s, seen);
  const o = [...p.commandZone, ...s.stack.map((x) => x.source), ...s.battlefield.map((x) => x.obj), ...p.graveyard, ...p.exile, ...p.hand, ...p.library].find((x) => x.isCommander && x.owner === id && !x.faceDown);
  const img = o?.image ?? o?.card.image;
  if (!img) return seen.get(id);
  const art = /scryfall/.test(img) ? img.replace(/\/(normal|large|small|png|border_crop)\//, '/art_crop/').replace(/\.png(\?|$)/, '.jpg$1') : img;
  if (!seen.has(id)) seen.set(id, art);
  return seen.get(id);
}

export function PlayerArea({
  s,
  id,
  seat,
  compact,
  targetable,
  defenderPick,
  defenderSelected,
  onPlayer,
  onPerm,
  permState,
  blockInfo,
  onHover,
}: {
  s: GameState;
  id: PlayerId;
  seat: Seat;
  compact?: boolean;
  targetable: boolean;
  defenderPick?: boolean;
  defenderSelected?: boolean;
  onPlayer: () => void;
  onPerm: (p: Permanent) => void;
  permState: (p: Permanent) => string[];
  blockInfo: (p: Permanent) => string | undefined;
  onHover: (o?: CardObject) => void;
}) {
  const p = s.players[id];
  const perms = s.battlefield.filter((x) => x.controller === id);
  const landPerms = sortLands(perms.filter((x) => isLand(x.obj) && !isCreature(x.obj)));
  const otherPerms = perms.filter((x) => !landPerms.includes(x));
  const creatures = otherPerms.filter((x) => isCreature(x.obj));
  const noncreatures = otherPerms.filter((x) => !isCreature(x.obj));
  // Fuori fase: restano visibili, sbiaditi, ma non esistono finché non tornano.
  const phasedOut = (s.phased ?? []).filter((x) => x.controller === id);
  // Le congiure a faccia in su stanno fra gli emblemi del motore, ma si vedono già nella zona di comando.
  // Gli emblemi veri si vedono accanto ad artefatti e incantesimi, ma non sono permanenti: niente li bersaglia o li distrugge.
  // Le regole "fino a fine turno" o "fino al tuo prossimo turno", che il motore tiene allo stesso modo, restano nella riga del nome.
  const mine = emblemPerms(s).filter((x) => x.controller === id && !infoCongiura32(x.obj));
  const isTimed = (x: Permanent) => s.emblems!.some((e) => e.obj.id === x.obj.id && (!!e.eot23 || e.nt24 !== undefined || !!e.unt30 || e.nt30 !== undefined));
  const timed = mine.filter(isTimed);
  const emblems = mine.filter((x) => !isTimed(x));
  const ghost = (x: Permanent) => <Perm key={`ph${x.obj.id}`} p={x} cls={['phased']} info="fuori fase" onClick={() => {}} onHover={onHover} />;
  const cmdDmg = Object.entries(p.commanderDamage).filter(([, v]) => v > 0);
  const art = commanderArt(s, id);
  const cls = ['player', 'mat', `seat-${seat}`, compact ? 'compact' : 'mine', p.lost ? 'lost' : '', s.active === id ? 'active' : '', targetable ? 'targetable' : '', defenderPick ? 'pickable' : '', defenderSelected ? 'selected' : ''].join(' ');
  const [zone, setZone] = useState<'graveyard' | 'exile' | undefined>(undefined);
  const zoneCards = zone === 'graveyard' ? p.graveyard : zone === 'exile' ? p.exile : [];
  const toggle = (z: 'graveyard' | 'exile') => (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    setZone((cur) => (cur === z ? undefined : z));
  };
  const protectorOf = (x: Permanent) => (x.protector !== undefined ? `protetta da ${s.players[x.protector]?.name}` : x.enchantedPlayer !== undefined ? `incanta ${s.players[x.enchantedPlayer]?.name}` : undefined);
  const perm = (x: Permanent, extra = '') => (
    <Perm key={x.obj.id} p={x} cls={extra ? [...permState(x), extra] : permState(x)} info={blockInfo(x)} onClick={() => onPerm(x)} onHover={onHover} protector={protectorOf(x)} />
  );
  // Più di 5 permanenti uguali (pedine, artefatti, terre…: stesso nome, forza/costituzione, segnalini, danni) diventano una sola tessera con il numero.
  const grouped = (list: Permanent[], extra: (rest: Permanent[], i: number) => string = () => '') => {
    const key = (x: Permanent) => !x.obj.isCommander && !x.obj.faceDown && x.loyalty === undefined && !permState(x).some((c) => c === 'selected' || c === 'attacking') && !blockInfo(x) && x.attachedTo === undefined && !s.battlefield.some((y) => y.attachedTo === x.obj.id)
      ? [x.obj.card.name, isCreature(x.obj) ? `${power(x)}/${toughness(x)}` : '', x.counters ?? 0, x.damage, chargeTotal(x), namedCounters(x), x.time ?? x.fade ?? '', x.lore ?? '', x.obj.level ?? '', x.chosenType ?? '', x.chosenColor ?? '', protectorOf(x) ?? '', permState(x).join(' '),
        // Mentre si sceglie un bersaglio, tappate e stappate stanno in tessere diverse: "STAPpa una Foresta bersaglio" deve poter indicare quella giusta.
        permState(x).includes('targetable') ? x.tapped : ''].join('|') : undefined;
    const groups = new Map<string, Permanent[]>();
    for (const x of list) { const k = key(x); if (k) groups.set(k, [...(groups.get(k) ?? []), x]); }
    const out: React.ReactNode[] = [];
    const done = new Set<string>();
    const many = (x: Permanent) => { const k = key(x); const g = k ? groups.get(k)! : undefined; return g && g.length > 5 ? { k: k!, g } : undefined; };
    const rest = list.filter((x) => !many(x));
    for (const x of list) {
      const hit = many(x);
      if (!hit) { out.push(perm(x, extra(rest, rest.indexOf(x)))); continue; }
      const { k, g } = hit;
      if (done.has(k)) continue;
      done.add(k);
      const up = g.filter((y) => !y.tapped);
      const first = up[0] ?? g[0];
      out.push(
        <div key={`grp${first.obj.id}`} className="perm-group" data-group={g.map((y) => y.obj.id).join(' ')} title={`${g.length} × ${first.obj.card.name}: ${up.length} stappate, ${g.length - up.length} tappate`}>
          <Perm p={first} cls={permState(first)} info={`${up.length} stappate · ${g.length - up.length} tappate`} onClick={() => onPerm(first)} onHover={onHover} />
          <span className="group-count">×{g.length}</span>
        </div>,
      );
    }
    return out;
  };
  // Le terre uguali e stappate si sovrappongono, come un mazzetto sul tavolo.
  const sameAsPrev = (list: Permanent[], i: number) => i > 0 && list[i - 1].obj.card.name === list[i].obj.card.name && !list[i - 1].tapped && !list[i].tapped && !permState(list[i]).length && !permState(list[i - 1]).length;
  const gyTop = p.graveyard[p.graveyard.length - 1];
  const exTop = p.exile[p.exile.length - 1];
  return (
    <div className={cls} style={art ? ({ '--art': `url("${art}")` } as React.CSSProperties) : undefined}>
      <div className="mat-hud" onClick={onPlayer}>
        <span className="hud-life" title="Punti vita">{p.life}</span>
        <span className="hud-name">{p.name}</span>
        {s.active === id && <span className="hud-turn">di turno</span>}
        <span className="hud-stat" title="Carte in mano">✋ {p.hand.length}</span>
        <span className="hud-stat" title="Carte nel grimorio">📚 {p.library.length}</span>
        {initiative12(s) === id && <span className="hud-badge" title="Ha l'iniziativa: nel suo mantenimento avanza nella Sottocittà">👑 Iniziativa</span>}
        {p.x11?.undercity !== undefined && <span className="hud-badge" title="Stanza della Sottocittà">🗝 {UNDERCITY[p.x11.undercity as number]}</span>}
        {cmdDmg.length > 0 && (
          <span className="hud-badge warn" title="Danni da comandante subiti">
            ⚔ {cmdDmg.map(([cid, v]) => `${commanderName(s, Number(cid))}: ${v}/21`).join(' · ')}
          </span>
        )}
        {p.poison > 0 && <span className="hud-badge warn" title="Segnalini veleno: a 10 si perde">☠ {p.poison}/10</span>}
        {Number((p.x11 as Record<string, unknown> | undefined)?.rad22 ?? 0) > 0 && <span className="hud-badge warn" title="Segnalini radiazione: all'inizio della tua prima fase principale macini tante carte quanti segnalini; per ogni carta non terra perdi 1 punto vita e un segnalino">☢ {Number((p.x11 as Record<string, unknown>).rad22)}</span>}
        {s.monarch === id && <span className="hud-badge monarch" title="Il monarca pesca una carta in più alla fine del suo turno">♛ Monarca</span>}
        {(p.energy ?? 0) > 0 && <span className="hud-badge" title="Segnalini energia">⚡ {p.energy}</span>}
        {(p.speed ?? 0) > 0 && <span className="hud-badge" title="Velocità (massima 4)">🏁 {p.speed}/4</span>}
        {timed.length > 0 && (
          <span className="hud-badge" title={timed.map((e) => e.obj.card.oracleText).join('\n')} onClick={(e) => { const x = timed.find((y) => activatableAbilities(s, ME, y).length > 0); if (x) { e.stopPropagation(); onPerm(x); } }}>
            ✦ {timed.length === 1 ? 'Effetto a tempo' : `${timed.length} effetti a tempo`}
          </span>
        )}
        {p.blessing && <span className="hud-badge" title="Benedizione della città">🏙</span>}
        {p.lost && <span className="hud-badge warn">Eliminato ({p.lostReason})</span>}
        {p.manaPool.length > 0 && (
          <span className="pool hud-badge" title="Mana nella riserva">
            Riserva: {p.manaPool.map((c, i) => <span key={i} className={`pip pip-${c}`}>{c}</span>)}
            {Number(p.x11?.sn30 ?? 0) > 0 && <span className="pip pip-snow" title="Mana prodotto da permanenti neve">{Math.min(Number(p.x11!.sn30), p.manaPool.length)} ❄</span>}
          </span>
        )}
      </div>
      <div className="mat-body">
        <div className="mat-field">
          <div className="perms creatures" data-band="Creature">{grouped(creatures)}{phasedOut.filter((x) => isCreature(x.obj)).map(ghost)}</div>
          <div className="perms others" data-band="Artefatti e incantesimi">{grouped(noncreatures)}{emblems.map((x) => <Emblem key={`em${x.obj.id}`} p={x} cls={permState(x)} onClick={() => onPerm(x)} onHover={onHover} />)}{phasedOut.filter((x) => !isCreature(x.obj) && !isLand(x.obj)).map(ghost)}</div>
          <div className="perms lands" data-band="Terre">{grouped(landPerms, (l, i) => (sameAsPrev(l, i) ? 'stacked' : ''))}{phasedOut.filter((x) => isLand(x.obj) && !isCreature(x.obj)).map(ghost)}</div>
        </div>
        <div className="mat-zones">
          {p.commandZone.map((o) => (o.faceDown && id !== ME ? (
            <div key={o.id} className="pile cz-pile" title="Congiura a faccia in giù · zona di comando"><span className="pile-back" /><span className="pile-label">Comando</span></div>
          ) : (
            <div key={o.id} className="pile cz-pile" onMouseEnter={() => onHover(o)} onMouseLeave={() => onHover(undefined)} title={infoCongiura32(o) ? `${o.card.name} · ${congiuraBadge(o)}` : `${o.card.name} · zona di comando`}>
              {imageOf(o) ? <img src={imageOf(o)} alt="" draggable={false} /> : <span className="pile-name">{o.card.name}</span>}
              <span className="pile-label">Comando</span>
            </div>
          )))}
          {(() => {
            // La cima del grimorio si vede se una regola lo permette (Realmwalker, Future Sight…).
            const libTop = id === ME && p.library[0] && canSeeTop(s, ME) ? p.library[0] : undefined;
            const topImg = libTop && imageOf(libTop);
            return (
              <div className={`pile library${libTop ? ' top-seen' : ''}`} title={libTop ? `Grimorio: ${p.library.length} carte · in cima: ${libTop.card.name}` : `Grimorio: ${p.library.length} carte`} onMouseEnter={() => libTop && onHover(libTop)} onMouseLeave={() => libTop && onHover(undefined)}>
                {topImg ? <img src={topImg} alt="" draggable={false} /> : libTop ? <span className="pile-name">{libTop.card.name}</span> : <span className="pile-back" />}
                <span className="pile-count">{p.library.length}</span>
                <span className="pile-label">Grimorio</span>
              </div>
            );
          })()}
          <button className={`pile${zone === 'graveyard' ? ' on' : ''}`} title="Mostra il cimitero" onClick={toggle('graveyard')} onMouseEnter={() => gyTop && onHover(gyTop)} onMouseLeave={() => onHover(undefined)}>
            {gyTop && imageOf(gyTop) ? <img src={imageOf(gyTop)} alt="" draggable={false} /> : gyTop ? <span className="pile-name">{gyTop.card.name}</span> : null}
            <span className="pile-count">{p.graveyard.length}</span>
            <span className="pile-label">Cimitero</span>
          </button>
          <button className={`pile${zone === 'exile' ? ' on' : ''}`} title="Mostra l'esilio" onClick={toggle('exile')} onMouseEnter={() => exTop && !(exTop.faceDown && id !== ME) && onHover(exTop)} onMouseLeave={() => onHover(undefined)}>
            {exTop && !(exTop.faceDown && id !== ME) ? imageOf(exTop) ? <img src={imageOf(exTop)} alt="" draggable={false} /> : <span className="pile-name">{exTop.card.name}</span> : exTop ? <span className="pile-back" /> : null}
            <span className="pile-count">{p.exile.length}</span>
            <span className="pile-label">Esilio</span>
          </button>
        </div>
      </div>
      {zone && (
        <div className="zone-view">
          <div className="zone-title">
            {zone === 'graveyard' ? 'Cimitero' : 'Esilio'} di {p.name} ({zoneCards.length}){zoneCards.length > 0 && ' · dalla più recente'}
            <button className="zone-close" onClick={() => setZone(undefined)}>Chiudi</button>
          </div>
          {zoneCards.length === 0 ? (
            <span className="muted small">Vuoto.</span>
          ) : (
            <div className="zone-cards">
              {[...zoneCards].reverse().map((o) =>
                o.faceDown && id !== ME ? (
                  <span key={o.id} className="zone-card hidden-card" title="Carta esiliata a faccia in giù">a faccia in giù</span>
                ) : (
                  <span key={o.id} className="zone-card" onMouseEnter={() => onHover(o)} onMouseLeave={() => onHover(undefined)} title={o.card.typeLine}>{o.card.name}</span>
                ),
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}


function commanderName(s: GameState, id: number): string {
  for (const p of s.players) {
    const o = [...p.commandZone, ...p.graveyard, ...p.exile, ...p.hand].find((x) => x.id === id) ?? s.battlefield.find((x) => x.obj.id === id)?.obj;
    if (o) return `${o.card.name.split(',')[0]} di ${s.players[o.owner].name}`;
  }
  // Il proprietario è stato eliminato e le sue carte non ci sono più: il nome resta nel riepilogo.
  const c = s.recap?.commanders.find((x) => x.id === id);
  if (c) return `${c.name.split(',')[0]} di ${s.players[c.owner].name}`;
  return '?';
}

/** Terre ordinate per nome, così quelle uguali stanno vicine. */
function sortLands(lands: Permanent[]): Permanent[] {
  return [...lands].sort((a, b) => a.obj.card.name.localeCompare(b.obj.card.name) || a.obj.id - b.obj.id);
}

const PHASES: { label: string; steps: string[]; sub?: string[] }[] = [
  { label: 'STAP', steps: ['untap'] },
  { label: 'Mantenimento', steps: ['upkeep'] },
  { label: 'Acquisizione', steps: ['draw'] },
  { label: 'Principale 1', steps: ['main1'] },
  { label: 'Combattimento', steps: ['attack', 'block'], sub: ['Inizio', 'Attaccanti', 'Bloccanti', 'Danno', 'Fine'] },
  { label: 'Principale 2', steps: ['main2'] },
  { label: 'Finale', steps: ['end', 'discard'], sub: ['Fine turno', 'Cancellazione'] },
];

/** Nel passo di STAP nessuno può giocare niente: niente checkpoint. */
const STOP_OF: Partial<Record<string, StopStep>> = { Mantenimento: 'upkeep', Acquisizione: 'draw', 'Principale 1': 'main1', Combattimento: 'combat', 'Principale 2': 'main2', Finale: 'end' };
const STOP_LABEL: Record<StopStep, string> = { upkeep: 'mantenimento', draw: 'acquisizione', main1: 'fine della prima fase principale', combat: 'inizio del combattimento', main2: 'fine della seconda fase principale', end: 'fase finale' };
const STOP_HELP: Record<StopStep, string> = {
  upkeep: 'nel mantenimento, prima che peschino',
  draw: "nell'acquisizione, dopo che hanno pescato",
  main1: 'quando finiscono la prima fase principale (prima del combattimento)',
  combat: "all'inizio del combattimento, prima che dichiarino gli attaccanti",
  main2: 'quando finiscono la seconda fase principale',
  end: 'nella fase finale, prima che passi il turno',
};

const BEGIN = ['untap', 'upkeep', 'draw'];
/**
 * Il passo da evidenziare. STAP, mantenimento e acquisizione passano subito se non succede niente:
 * a ogni nuovo turno si illuminano uno dopo l'altro, fino al passo in cui la partita si trova davvero.
 */
function useShownStep(s: GameState): string {
  const [shown, setShown] = useState({ turn: s.turn, i: BEGIN.length });
  const i = shown.turn === s.turn ? shown.i : 0;
  const real = BEGIN.indexOf(s.step);
  const last = real < 0 ? BEGIN.length : real;
  const { turn } = s;
  useEffect(() => {
    if (i >= last) return;
    const t = setTimeout(() => setShown({ turn, i: i + 1 }), 280);
    return () => clearTimeout(t);
  }, [turn, i, last]);
  return i < last ? BEGIN[i] : s.step;
}

/** Le fasi del turno, con la fase e la sottofase attuali evidenziate, e i checkpoint (🚩). */
export function PhaseBar({ s, stops, setStops }: { s: GameState; stops: StopStep[]; /** Senza, le fasi si guardano e basta (replay). */ setStops?: (v: StopStep[]) => void }) {
  const step = useShownStep(s);
  if (s.step === 'mulligan' || s.step === 'gameOver') return null;
  const subOf: Record<string, string> = { attack: 'Attaccanti', block: 'Bloccanti', end: 'Fine turno', discard: 'Cancellazione' };
  return (
    <div className="phases">
      <span className="phase-player">{s.players[s.active].name}</span>
      {PHASES.map((ph) => {
        const on = ph.steps.includes(step);
        const stop = STOP_OF[ph.label];
        const flagged = !!stop && stops.includes(stop);
        const canStop = setStops && stop;
        return (
          <div
            key={ph.label}
            className={`phase ${on ? 'on' : ''} ${flagged ? 'stop' : ''}`}
            role={canStop && 'button'}
            onClick={() => canStop && setStops(flagged ? stops.filter((x) => x !== stop) : [...stops, stop])}
            title={!canStop ? (stop ? undefined : 'Nel passo di STAP nessuno può giocare niente.') : flagged ? `Checkpoint attivo: nei turni degli avversari ti fermi ${STOP_HELP[stop]} se hai un istantaneo, una carta con lampo o un'abilità da giocare. Clicca per toglierlo.` : `Clicca per mettere un checkpoint: nei turni degli avversari ti fermi ${STOP_HELP[stop]} per giocare istantanei o carte con lampo.`}
          >
            <span className="phase-name">{flagged && <span className="phase-flag">🚩</span>}{ph.label}</span>
            {ph.sub && (
              <span className="subs">
                {ph.sub.map((x) => <span key={x} className={on && subOf[step] === x ? 'sub on' : 'sub'}>{x}</span>)}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Un costo pagato: energia e neve coi loro simboli, il resto com'è scritto. */
export function PaidCost({ cost }: { cost: string }) {
  if (!/^(?:\{[ES]\})+$/.test(cost)) return <>{cost}</>;
  const n = cost.length / 3;
  const snow = cost.startsWith('{S}');
  return <span className={`pip ${snow ? 'pip-snow' : 'pip-energy'}`}>{n} {snow ? '❄' : '⚡'}</span>;
}

/** Un emblema: sta sul tavolo accanto ai permanenti, ma non è uno di loro. */
function Emblem({ p, cls, onClick, onHover }: { p: Permanent; cls: string[]; onClick: () => void; onHover: (o?: CardObject) => void }) {
  const from = /^Emblema \((.+)\)$/.exec(p.obj.card.name)?.[1] ?? p.obj.card.name;
  const text = p.obj.card.oracleText ?? '';
  return (
    <button className={['perm', 'emblem', ...cls].join(' ')} onClick={onClick} onMouseEnter={() => onHover(p.obj)} onMouseLeave={() => onHover(undefined)} title={`Emblema di ${from}\n${text}`} data-perm={p.obj.id}>
      <span className="emblem-tag">✦ Emblema</span>
      <span className="emblem-from">{from}</span>
      <span className="emblem-text">{text}</span>
    </button>
  );
}

function Perm({ p, cls, info, onClick, onHover, protector }: { p: Permanent; cls: string[]; info?: string; onClick: () => void; onHover: (o?: CardObject) => void; protector?: string }) {
  const kws = [...keywords(p.obj)];
  const creature = isCreature(p.obj);
  // Una carta a faccia in giù dell'avversario non si può vedere.
  const hidden = !!p.obj.faceDown && p.controller !== ME;
  const door = roomDoor(p.obj);
  const name = hidden ? 'A faccia in giù' : door ?? p.obj.card.name;
  const image = hidden ? undefined : imageOf(p.obj);
  return (
    <button
      className={['perm', p.tapped ? 'tapped' : '', p.obj.isCommander ? 'commander' : '', image ? 'with-image' : '', p.obj.faceDown ? 'face-down' : '', ...cls].join(' ')}
      onClick={onClick}
      onMouseEnter={() => !hidden && onHover(p.obj)}
      onMouseLeave={() => onHover(undefined)}
      title={name}
      data-perm={p.obj.id}
    >
      {image ? <img src={image} alt={name} loading="lazy" draggable={false} /> : <span className="tile-name">{name}</span>}
      {p.obj.faceDown && !hidden && <span className="perm-info">a faccia in giù</span>}
      {chargeTotal(p) > 0 && <span className="charge" title="Segnalini carica">⚡{chargeTotal(p)}</span>}
      {namedCounters(p) && <span className="charge" title="Segnalini">{namedCounters(p)}</span>}
      {p.obj.level !== undefined && <span className="charge" title="Livello">Liv. {p.obj.level}</span>}
      {!image && kws.length > 0 && <span className="kw muted">{kws.join(', ')}</span>}
      {(p.counters ?? 0) !== 0 && <span className="counters">{(p.counters ?? 0) > 0 ? '+' : ''}{p.counters}</span>}
      {p.loyalty !== undefined && !creature && <span className="loyalty" title="Fedeltà">◆ {p.loyalty}</span>}
      {p.defense !== undefined && isType(p.obj, 'Battle') && <span className="loyalty" title="Difesa">🛡 {p.defense}</span>}
      {p.lore !== undefined && <span className="charge" title="Capitolo della Saga">Cap. {p.lore}</span>}
      {(p.time ?? p.fade) !== undefined && <span className="charge" title="Segnalini tempo / dissolvenza">⏳{p.time ?? p.fade}</span>}
      {door && !hidden && <span className="perm-info" title="Porta ancora chiusa: sbloccala pagandone il costo">🔒 {p.obj.card.faces![1].name}</span>}
      {p.chosenType && <span className="perm-info">tipo: {p.chosenType}</span>}
      {p.chosenColor && <span className="perm-info">colore: {p.chosenColor}</span>}
      {protector && <span className="perm-info">{protector}</span>}
      {info && <span className="perm-info">{info}</span>}
      {cls.includes('doomed') && <span className="doom" title="Così muore, se nessuno risponde">💀</span>}
      {creature && (
        <span className="pt">
          <span className={statCls(power(p), basePT(p).p)}>{power(p)}</span>/<span className={statCls(toughness(p), basePT(p).t)}>{toughness(p)}</span>
          {p.damage > 0 && <span className="warn"> · {p.damage} danni</span>}
        </span>
      )}
      {!hidden && !p.obj.token && !scriptFor(p.obj.card).fullySupported && <span className="tile-warn" title="Alcune abilità non sono ancora gestite">⚠</span>}
    </button>
  );
}

export function StackPanel({ s, onHover, isTarget, onPick }: { s: GameState; onHover: (o?: CardObject) => void; isTarget: (id: number) => boolean; onPick: (id: number) => void }) {
  return (
    <div className={`stack ${s.stack.length ? 'busy' : ''}`}>
      <div className="stack-title">Pila {s.stack.length ? `(${s.stack.length})` : '· vuota'}</div>
      {[...s.stack].reverse().map((it, i) => (
        <StackRow key={it.id} it={it} s={s} top={i === 0} onHover={onHover} targetable={isTarget(it.id)} onPick={() => onPick(it.id)} />
      ))}
    </div>
  );
}

function StackRow({ it, s, top, onHover, targetable, onPick }: { it: StackItem; s: GameState; top: boolean; onHover: (o?: CardObject) => void; targetable: boolean; onPick: () => void }) {
  const hidden = !!it.faceDown && it.controller !== ME;
  const targets = targetsOf(it).map((t) =>
    t.kind === 'player' ? s.players[t.id].name : t.kind === 'stack' ? s.stack.find((x) => x.id === t.id)?.source.card.name ?? '—' : findPerm(s, t.id)?.obj.card.name ?? '—',
  );
  return (
    <div data-stack={it.id} className={`stack-item ${top ? 'top' : ''} ${it.unsupported ? 'unsupported' : ''} ${targetable ? 'targetable' : ''}`} onMouseEnter={() => !hidden && onHover(it.source)} onMouseLeave={() => onHover(undefined)} onClick={() => targetable && onPick()}>
      {imageOf(it.source) && !hidden && <img src={imageOf(it.source)} alt="" loading="lazy" />}
      <div className="stack-body">
        <div>
          <b>{hidden ? 'Creatura a faccia in giù' : it.source.card.name}</b> <span className="muted small">· {it.kind === 'spell' ? 'magia' : 'abilità innescata'} di {s.players[it.controller].name}</span>
        </div>
        <div className="stack-text small">{it.kind === 'trigger' ? it.text : shortText(it.text)}</div>
        {targets.length > 0 && <div className="small">Bersagli: {targets.join(', ')}</div>}
        {it.unsupported && <div className="small warn">Non ancora gestita: si risolve senza effetto.</div>}
      </div>
    </div>
  );
}

function shortText(t: string): string {
  return t.length > 160 ? `${t.slice(0, 157)}…` : t;
}

/** Segnalini carica: quelli della Stazione più quelli messi da altre carte (Seven of Nine…). */
function chargeTotal(p: Permanent): number {
  return (p.obj.charge ?? 0) + Math.max(0, Number(p.named?.charge ?? 0));
}
/** Tutti i segnalini del permanente, per l'anteprima. */
export function counterList(p: Permanent): string[] {
  const l: string[] = [];
  const c = p.counters ?? 0;
  if (c > 0) l.push(`${c} +1/+1`);
  if (c < 0) l.push(`${-c} -1/-1`);
  if (chargeTotal(p) > 0) l.push(`${chargeTotal(p)} carica`);
  if (p.loyalty !== undefined && !isCreature(p.obj)) l.push(`${p.loyalty} fedeltà`);
  if (p.defense !== undefined) l.push(`${p.defense} difesa`);
  if (p.lore !== undefined) l.push(`${p.lore} sapere`);
  if (p.time !== undefined) l.push(`${p.time} tempo`);
  if (p.fade !== undefined) l.push(`${p.fade} dissolvenza`);
  if (p.age) l.push(`${p.age} età`);
  if (p.oil) l.push(`${p.oil} olio`);
  if (p.stun) l.push(`${p.stun} storditore`);
  if (p.obj.level !== undefined) l.push(`livello ${p.obj.level}`);
  const named = namedCounters(p);
  if (named) l.push(named);
  return l;
}

/** Gli altri segnalini con nome (missione, olio, scudo…), in breve. */
function namedCounters(p: Permanent): string {
  const l = Object.entries(p.named ?? {}).filter(([k, n]) => k !== 'charge' && Number(n) > 0).map(([k, n]) => `${n} ${k}`);
  // Space Beleren: il settore della creatura.
  if (p.x11?.sett32 !== undefined) l.push(`settore ${['alfa', 'beta', 'gamma'][Number(p.x11.sett32)]}`);
  return l.join(' · ');
}

/** Una carta ovunque sia (zone dei giocatori o campo), per mostrarne l'immagine nelle scelte. */
function findObj(s: GameState, id: number): CardObject | undefined {
  for (const q of s.players) for (const z of [q.hand, q.library, q.graveyard, q.exile, q.commandZone]) { const o = z.find((x) => x.id === id); if (o) return o; }
  return s.battlefield.find((x) => x.obj.id === id)?.obj;
}

/** Forza e costituzione stampate (o della pedina), per colorare quelle modificate. */
function basePT(p: Permanent): { p: number; t: number } {
  const tk = p.obj.token;
  if (tk) return { p: tk.power, t: tk.toughness };
  const f = p.obj.card.faces?.[0];
  return { p: Number(p.obj.card.power ?? f?.power ?? 0) || 0, t: Number(p.obj.card.toughness ?? f?.toughness ?? 0) || 0 };
}
/** Verde se più alta di quella stampata, rossa se più bassa. */
function statCls(now: number, base: number): string {
  return now > base ? 'stat-up' : now < base ? 'stat-down' : '';
}

/** Il mazzo corrisponde alla ricerca (nome o comandante, senza badare a maiuscole e accenti). */
export function deckMatches(d: Deck, q: string): boolean {
  const norm = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const words = norm(q).split(/\s+/).filter(Boolean);
  const hay = norm([d.name, ...d.commanders].join(' '));
  return words.every((w) => hay.includes(w));
}

/** Frecce dalla magia o abilità in pila ai suoi bersagli (permanenti e giocatori). */
/** I bersagli già scelti di un oggetto in pila: quelli fissati, o quelli che un'IA ha deciso per la sua abilità. */
const targetsOf = (it: StackItem): TargetRef[] => (it.targets?.length ? it.targets : it.plan?.targets ?? []);

/** Frecce dalla pila ai bersagli; `picking`: quelli che stai scegliendo per la tua abilità in cima alla pila; `blocks`: chi blocca chi. */
/** "Brando con 2, Cora con 1": chi viene attaccato e da quante creature. */
function attackText(s: GameState, attacks: Attack[]): string {
  const n = new Map<string, number>();
  for (const a of attacks) {
    const who = (a.planeswalker !== undefined && findPerm(s, a.planeswalker)?.obj.card.name) || s.players[a.defender].name;
    n.set(who, (n.get(who) ?? 0) + 1);
  }
  return [...n].map(([who, k]) => `${who} con ${k}`).join(', ');
}

export function TargetArrows({ s, picking, blocks, attacks }: { s: GameState; picking?: TargetRef[]; blocks?: Block[]; /** Gli attacchi che sto scegliendo. */ attacks?: Attack[] }) {
  const [lines, setLines] = useState<{ k: string; x1: number; y1: number; x2: number; y2: number; top: boolean; block?: boolean }[]>([]);
  useLayoutEffect(() => {
    const calc = () => {
      const out: typeof lines = [];
      const permEl = (id: number) => document.querySelector(`[data-perm="${id}"]`) ?? document.querySelector(`[data-group~="${id}"]`);
      const center = (el: Element) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r }; };
      s.stack.forEach((it, i) => {
        const from = document.querySelector(`[data-stack="${it.id}"]`);
        if (!from || (it.faceDown && it.controller !== ME)) return;
        const a = center(from);
        for (const t of picking && i === s.stack.length - 1 ? picking : targetsOf(it)) {
          const to = t.kind === 'perm' ? permEl(t.id) : t.kind === 'stack' ? document.querySelector(`[data-stack="${t.id}"]`) : t.kind === 'player' ? document.querySelector(`[data-player="${t.id}"]`) : null;
          if (!to) continue;
          const b = center(to);
          // Parte dal bordo della riga della pila più vicino al bersaglio.
          const x1 = b.x < a.r.left ? a.r.left : b.x > a.r.right ? a.r.right : a.x;
          const y1 = b.y < a.r.top ? a.r.top : b.y > a.r.bottom ? a.r.bottom : a.y;
          out.push({ k: `${it.id}-${t.kind}-${t.id}`, x1, y1, x2: b.x, y2: b.y, top: i === s.stack.length - 1 });
        }
      });
      for (const a of attacks ?? []) {
        const from = permEl(a.attacker), to = a.planeswalker !== undefined ? permEl(a.planeswalker) : document.querySelector(`[data-player="${a.defender}"]`);
        if (!from || !to) continue;
        const x = center(from), y = center(to);
        out.push({ k: `a${a.attacker}`, x1: x.x, y1: x.y, x2: y.x, y2: y.y, top: true });
      }
      // Dal bloccante all'attaccante.
      for (const b of blocks ?? []) {
        const from = permEl(b.blocker), to = permEl(b.attacker);
        if (!from || !to) continue;
        const x = center(from), y = center(to);
        out.push({ k: `b${b.blocker}-${b.attacker}`, x1: x.x, y1: x.y, x2: y.x, y2: y.y, top: false, block: true });
      }
      setLines(out);
    };
    calc();
    window.addEventListener('resize', calc);
    const t = setInterval(calc, 500);
    return () => { window.removeEventListener('resize', calc); clearInterval(t); };
  }, [s, s.stack.length, s.stack.at(-1)?.plan, picking?.length, blocks?.map((b) => `${b.blocker}-${b.attacker}`).join(), attacks?.map((a) => `${a.attacker}-${a.defender}-${a.planeswalker}`).join()]);
  if (!lines.length) return null;
  return (
    <svg className="target-arrows" aria-hidden="true">
      <defs>
        <marker id="arrow-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#ff5a4f" />
        </marker>
        <marker id="arrow-block" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#4fb4ff" />
        </marker>
      </defs>
      {lines.map((l) => {
        const mx = (l.x1 + l.x2) / 2, my = (l.y1 + l.y2) / 2 - Math.min(80, Math.hypot(l.x2 - l.x1, l.y2 - l.y1) / 5);
        return <path key={l.k} className={l.block ? 'block' : l.top ? 'top' : ''} d={`M ${l.x1} ${l.y1} Q ${mx} ${my} ${l.x2} ${l.y2}`} markerEnd={l.block ? 'url(#arrow-block)' : 'url(#arrow-head)'} />;
      })}
    </svg>
  );
}
