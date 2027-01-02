import type { Card, Color } from '@iac/cards';
import type { Effect, EquipBonus, Keyword, ManaSymbol, Modal } from './abilities.ts';

export type PlayerId = number;

/** Una copia fisica di una carta durante la partita. */
/** Ondata 11: dati vari per regola (chiave = regola). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Bag11 = Record<string, any>;

export interface CardObject {
  x11?: Bag11;
  id: number;
  card: Card;
  owner: PlayerId;
  isCommander: boolean;
  /** Immagine da mostrare (l'illustrazione scelta nel mazzo, se c'è). */
  image?: string;
  /** Pedina che non è una creatura (es. Tesoro): sparisce se lascia il campo. */
  isToken?: boolean;
  /** Parole chiave date da Equipaggiamenti (ricalcolate dal motore). */
  extraKeywords?: Keyword[];
  /** Tornata come incantesimo (Glimmer): non è più una creatura. */
  glimmer?: boolean;
  /** Lanciata pagando il kicker. */
  kicked?: boolean;
  /** La X pagata quando è stata lanciata. */
  xPaid?: number;
  /** Veicolo equipaggiato: è una creatura fino a fine turno. */
  crewed?: boolean;
  /** Segnalini carica (Stazione). */
  charge?: number;
  /** Livello (Level up: segnalini livello; Classi: livello attuale). */
  level?: number;
  /** A faccia in giù (Morph, Camuffare): una creatura 2/2 senza nome né abilità. */
  faceDown?: boolean;
  /** Lanciata con Evocare: si sacrifica quando entra. */
  evoked?: boolean;
  /** Lanciata con Sovraccarico. */
  overloaded?: boolean;
  /** Ondata 10: è entrata come copia; questa è la carta vera. */
  orig10?: Card;
  /** Lanciata con Scatto: rapidità e torna in mano a fine turno. */
  dashed?: boolean;
  /** Lanciata da Sospendere: entra con rapidità. */
  suspendHaste?: boolean;
  /** Lanciata con Disturbare: se andrebbe al cimitero, va in esilio. */
  disturbed?: boolean;
  /** Cavalcatura sellata fino a fine turno. */
  saddled?: boolean;
  /** Trasformata: `card` è il retro, qui la carta originale (e la sua immagine). */
  front?: Card;
  frontImage?: string;
  /** Lanciata con Conferire: è un'Aura finché è attaccata. */
  bestowed?: boolean;
  /** Riconfigurare: attaccata, non è una creatura. */
  reconfigured?: boolean;
  /** Lanciata con Curvatura / Lampo di guerra / pagando la Prole. */
  warped?: boolean;
  blitzed?: boolean;
  offspringPaid?: boolean;
  /** Colori di mana spesi per lanciarla (Bagliore). */
  colorsSpent?: number;
  /** Copia della magia preparata: l'id della creatura che la prepara. */
  prepCopyOf?: number;
  /** Pedina copia di Myriad: va in esilio a fine combattimento. */
  myriad?: boolean;
  /** Pedina creata da un effetto. */
  token?: { power: number; toughness: number; colors: Color[]; keywords: Keyword[] };
}

export interface Permanent {
  x11?: Bag11;
  obj: CardObject;
  controller: PlayerId;
  tapped: boolean;
  /** Turno in cui è entrato: le creature non attaccano né usano {T} nel turno in cui entrano (salvo rapidità). */
  enteredTurn: number;
  damage: number;
  /** Ha subito danno da una fonte con tocco letale. */
  deathtouched: boolean;
  /** Segnalini +1/+1. */
  counters?: number;
  /** Equipaggiamento: la creatura (id dell'oggetto) a cui è attaccato. */
  attachedTo?: number;
  /** Bonus totale da Equipaggiamenti, Aure, effetti statici e fino a fine turno (ricalcolato dal motore). */
  bonus?: EquipBonus;
  /** Bonus fino alla fine del turno. */
  tempBonus?: EquipBonus;
  /** Scudi di rigenerazione (fino a fine turno). */
  regen?: number;
  /** Planeswalker: segnalini fedeltà. */
  loyalty?: number;
  /** Eco ancora da pagare al prossimo mantenimento. */
  echoDue?: boolean;
  /** Segnalini età (mantenimento cumulativo). */
  age?: number;
  /** Turno in cui ha già usato un'abilità di fedeltà. */
  loyaltyUsedTurn?: number;
  /** Segnalini dissolvenza, olio. */
  fade?: number;
  oil?: number;
  /** Rimanda in mano a fine turno (Scatto). */
  dashed?: boolean;
  /** Permanenti esiliati finché questo resta sul campo. */
  holding?: number[];
  /** Controllore prima che un'Aura lo rubasse. */
  stolenFrom?: PlayerId;
  /** Bonus "fino al tuo prossimo turno" (scade all'inizio del turno di `until`). */
  ntBonus?: { power: number; toughness: number; keywords: Keyword[]; until: PlayerId };
  /** Abilità ottenute in modo permanente (es. "gains flying" senza durata). */
  permKw?: Keyword[];
  /** Aura che incanta un giocatore (Maledizioni). */
  enchantedPlayer?: PlayerId;
  /** Forza/costituzione calcolate (caratteristiche definite, soglia). */
  dyn?: { power?: number; toughness?: number; tp?: number; tt?: number };
  /** Tipo di creatura o colore scelto quando è entrata. */
  chosenType?: string;
  chosenColor?: Color;
  /** Battaglia: segnalini difesa e l'avversario che la protegge. */
  defense?: number;
  protector?: PlayerId;
  /** Saga: segnalini sapere. */
  lore?: number;
  /** Saga: i segnalini sapere per cui i capitoli si sono già innescati (vedi loreChapters in game.ts). */
  loreSeen?: number;
  /** Mostruosità già usata. */
  monstrous?: boolean;
  /** Fama già ottenuta. */
  renowned?: boolean;
  /** Segnalini tempo (Svanire). */
  time?: number;
  /** Dissotterrata: va in esilio a fine turno o se lascerebbe il campo. */
  unearthed?: boolean;
  /** Danno da prevenire in questo turno. */
  prevent?: number;
  /** Controllo preso fino a fine turno: il controllore originale. */
  threatenedFrom?: PlayerId;
  /** Abilità "una volta per turno": indice -> turno in cui è stata usata. */
  usedTurn?: Record<number, number>;
  /** Segnalini storditore. */
  stun?: number;
  /** Segnalini con un nome (spora, carica…). */
  named?: Record<string, number>;
  /** Lampo di guerra: si sacrifica a fine turno. */
  blitzed?: boolean;
  /** Curvatura: va in esilio a fine turno. */
  warped?: boolean;
  /** Preparata: si può lanciare la copia della magia. */
  prepared?: boolean;
}

/** Un oggetto in pila: una magia o un'abilità innescata. */
export interface StackItem {
  /** Ondata 31: gli eventi raccolti da un innesco "one or more"; i dati di un innesco rimandato. */
  l31?: import('./mechanics/turn-log.ts').Ev[];
  d31?: Record<string, any>;
  id: number;
  /** Ondata 21: la magia o abilità che ha bersagliato (Ward e simili). */
  tgtItem21?: number;
  /** Ondata 10: pagata con mana che la rende non neutralizzabile. */
  uncounterable10?: boolean;
  kind: 'spell' | 'trigger' | 'ability';
  source: CardObject;
  controller: PlayerId;
  effects: Effect[];
  /** Bersagli scelti (magie: al lancio; abilità: alla risoluzione). */
  targets?: TargetRef[];
  /** Testo dell'abilità, da mostrare. */
  text: string;
  /** Il testo dell'innesco da cui nasce questa scelta. */
  evText?: string;
  /** L'abilità si innesca ma il motore non sa ancora cosa fa: si risolve senza effetto. */
  unsupported?: boolean;
  /** Il giocatore dell'evento ("that player"). */
  subjectPlayer?: PlayerId;
  /** X pagata. */
  x?: number;
  /** Lanciata con flashback: va in esilio invece che nel cimitero. */
  flashback?: boolean;
  /** Abilità modale: il modo si sceglie quando si risolve. */
  modal?: Modal;
  /** Lanciata con buyback: torna in mano. */
  buyback?: boolean;
  /** Lanciata a faccia in giù. */
  faceDown?: boolean;
  /** Lanciata dalla mano con Ripresa: si esilia invece di andare nel cimitero. */
  rebound?: boolean;
  /** Magia lanciata senza pagare (Cascata, Ripresa) come abilità: alla fine va nel cimitero. */
  castFree?: boolean;
  /** Una scelta che deve fare chi la controlla (il giocatore umano). */
  choice?: Choice;
  /** Follia: costo per lanciarla dall'esilio, altrimenti va nel cimitero. */
  madness?: string;
  /** Copia (Tempesta): non è una carta. */
  copy?: boolean;
  /** Costo di mantenimento da pagare, altrimenti si sacrifica il permanente. */
  upkeep?: { perm: number; cost: string; what: string; life?: number };
  /** L'oggetto che ha innescato l'abilità (la creatura che è entrata…). */
  subject?: number;
  /** Continuazione di una risoluzione interrotta da una scelta: l'ultimo bersaglio. */
  contLast?: TargetRef;
  /** Ondata 9: quantità dell'evento ("that much life"). */
  amount?: number;
  /** Ondata 27: l'innesco vale solo se il soggetto è entrato TAPpato / STAPpato (si guarda appena l'azione è finita). */
  tap27?: 'tapped' | 'untapped';
  /** Innesco con i bersagli già scelti, rimesso in pila sotto l'innesco di ward. */
  ward21Set?: boolean;
  /** Innesco di un'IA: modo e bersagli già decisi (planTargets), così il tavolo li mostra prima che si risolva. */
  plan?: { targets: TargetRef[]; mode?: number };
}

/** Scelte del giocatore umano che il motore non fa al posto suo. */
export type Choice =
  | { kind: 'type'; perm: number; w9?: string }
  /** Un colore: per un permanente, o (mana) da aggiungere alla riserva tra `options`. */
  | { kind: 'color'; perm: number; mana?: boolean; options?: ('W' | 'U' | 'B' | 'R' | 'G')[]; w9?: 'nykthos' | 'threeTree' }
  | { kind: 'protector'; perm: number; options: PlayerId[] }
  /** Una carta (o nessuna, se facoltativa) da una zona: in mano, in cima al grimorio o sul campo. */
  | { kind: 'card'; ids: number[]; zone: 'library' | 'graveyard' | 'exile' | 'hand'; dest: 'hand' | 'top' | 'battlefield' | 'discard' | 'graveyard'; optional?: boolean; from?: PlayerId; thenDraw?: number; shuffle?: boolean; tapped?: boolean; max?: number; rest?: { ids: number[]; to: 'bottom' | 'graveyard' }; ordered?: boolean; exact?: number; anyGrave?: boolean; control?: PlayerId; landsField?: boolean; shareType?: boolean }
  | { kind: 'discard'; n: number }
  /** Un permanente da sacrificare (facoltativo): Sfruttare. */
  | { kind: 'sacrifice'; perm: number; ids: number[]; why: 'exploit' | 'edict' | 'vraska' | 'devour' | 'flickerEnd' | 'phaseOut' | 'proliferate'; n?: number }
  /** Ondata 10: una o più opzioni a parole (`options`), tra `min` e `max`; `ai` = la scelta dell'IA. */
  | { kind: 'opt'; perm: number; why: string; options: string[]; min: number; max: number; ai?: number[]; n?: number; ids?: number[];
      /** Un numero da dividere: `pick` dice quanto a ciascuna opzione, e la somma dev'essere `tot`. `need`: quanto serve a ucciderla.
       * `over`: l'opzione che prende qualcosa solo se tutte le altre hanno almeno `need` (travolgere). */
      div?: { tot: number; need: number[]; over?: number } }
  /** Sì o no. */
  | { kind: 'yesno'; perm: number; why: 'unleash' | 'explore' | 'extort' | 'riot' | 'graft' | 'tax' | 'shuffle' | 'mayDraw' | 'search' | 'may' | 'cmdZone' | 'payLand'; other?: number; cost?: number; then?: string; owner?: PlayerId; effects?: Effect[] };

/** Difficoltà dell'IA. */
export type AiLevel = 'facile' | 'normale' | 'difficile';

export interface PlayerState {
  x11?: Bag11;
  id: PlayerId;
  name: string;
  isHuman: boolean;
  life: number;
  library: CardObject[];
  hand: CardObject[];
  graveyard: CardObject[];
  exile: CardObject[];
  commandZone: CardObject[];
  /** Quanto gioca bene l'IA di questo giocatore (senza: normale). */
  level?: AiLevel;
  /** Un avversario che non fa niente (Prova da solo). */
  passive?: boolean;
  /** Il mazzo salvato da cui viene (senza: un mazzo casuale). */
  deck?: { id: string; name: string };
  /** Quante volte ha lanciato ciascun comandante (per la tassa). */
  commanderCasts: Record<number, number>;
  /** Danno da comandante subito, per id dell'oggetto comandante. */
  commanderDamage: Record<number, number>;
  landsPlayed: number;
  lost: boolean;
  lostReason?: string;
  /** Ha provato a pescare da un grimorio vuoto. */
  drewFromEmpty: boolean;
  /** Laboratory Maniac: ha pescato da un grimorio vuoto e vince. */
  labWin?: boolean;
  colorIdentity: Color[];
  /** Mana prodotto e non ancora speso (si svuota a ogni cambio di fase). */
  manaPool: ManaSymbol[];
  /** Mulligan fatti e se ha già tenuto la mano. */
  mulligans: number;
  kept: boolean;
  /** Segnalini veleno (10 = perde). */
  poison: number;
  /** Terre aggiuntive che può giocare in questo turno. */
  extraLands?: number;
  /** Danno da prevenire in questo turno. */
  prevent?: number;
  /** Segnalini energia. */
  energy?: number;
  /** Velocità (0 = nessuna, max 4) e turno dell'ultimo aumento. */
  speed?: number;
  speedTurn?: number;
  /** Benedizione della città (Ascendere). */
  legendOff?: number;
  blessing?: boolean;
}

export type Step = 'mulligan' | 'upkeep' | 'draw' | 'main1' | 'attack' | 'block' | 'main2' | 'end' | 'discard' | 'gameOver';

export interface Attack {
  attacker: number; // id dell'oggetto
  defender: PlayerId;
  /** Se attacca un planeswalker del difensore: il suo id. */
  planeswalker?: number;
}

export interface Block {
  blocker: number;
  attacker: number;
}

/** Bersaglio: un giocatore, un permanente o un oggetto in pila (per le contromagie). */
export type TargetRef = { kind: 'player'; id: PlayerId } | { kind: 'perm'; id: number } | { kind: 'stack'; id: number };

export type Action =
  | { type: 'playLand'; card: number; /** Per le terre "puoi pagare N punti vita": undefined = decide il motore. */ payLife?: boolean; /** Ondata 15: gioca l'altra faccia (carte modali). */ face15?: number; /** Terre "you may reveal a X card": la carta rivelata (-1 = nessuna); undefined = decide il motore. */ reveal?: number }
  /** TAPpa una fonte di mana: il mana va nella riserva. `choice`: il colore, se l'abilità ne offre più d'uno. */
  /** Ondata 32: Channel, paga 1 punto vita per {C}. */
  | { type: 'life32' }
  | { type: 'activateMana'; perm: number; choice?: ManaSymbol; /** Terre filtro: la combinazione scelta ({U}{R}). */ combo?: ManaSymbol[] }
  /** Attiva un'abilità non di mana (indice in CardScript.activated). */
  | {
      type: 'activate';
      perm: number;
      ability: number;
      targets?: TargetRef[];
      /** Permanenti scelti per il costo: chi equipaggia, chi va in stazione, cosa sacrificare. */
      choose?: number[];
      /** Abilità "−X" dei planeswalker: il valore di X. */
      x?: number;
      /** Carte della mano scartate per il costo (scelte dal giocatore). */
      discard13?: number[];
      /** Ondata 17: le scelte per i costi (una lista per ogni passo di costSteps17). */
      cost17?: number[][];
    }
  | { type: 'mulligan'; /** Ondata 32, Serum Powder: esilia la mano con questa carta e ne pesca altrettante (non è un mulligan). */ powder32?: number }
  /** Tiene la mano mettendo in fondo le carte indicate (una per ogni mulligan dopo il primo). */
  | { type: 'keep'; bottom: number[] }
  | {
      type: 'cast';
      card: number;
      /** Ondata 15: lancia un'altra faccia (metà destra, Fuse, avventura, retro modale): indice di faceCards15. */
      face15?: number;
      targets?: TargetRef[];
      /** Magie modali: indice della scelta (CardScript.modeChoices). */
      mode?: number;
      /** Valore di X. */
      x?: number;
      /** Paga anche il kicker. */
      kicked?: boolean;
      /** Paga anche il buyback. */
      buyback?: boolean;
      /** Lancia a faccia in giù per {3} (Morph, Camuffare). */
      faceDown?: boolean;
      /** Costo aggiuntivo "sacrifica una creatura": quale. */
      sacrifice?: number;
      /** Paga il costo di Evocare (la creatura si sacrifica quando entra). */
      evoke?: boolean;
      /** Ondata 10: costo alternativo (Sovraccarico, Force of Will…). */
      alt10?: boolean;
      /** Ondata 20: scelte per le parti non di mana del costo alternativo. */
      cost20?: number[][];
      /** Ondata 11: quale costo aggiuntivo (0 o 1) e quante volte il multikicker. */
      addCost11?: number;
      kicks11?: number;
      /** Carte della mano da scartare per i costi (Jump-start, Ripercorrere, costi aggiuntivi). */
      discard13?: number[];
      /** Carte del cimitero da esiliare con Scavare. */
      delve13?: number[];
      /** Paga il costo di Scatto. */
      dash?: boolean;
      /** Paga anche il costo di Intrecciare (tutti i modi). */
      entwine?: boolean;
      /** Fuga: le carte del cimitero da esiliare. */
      exile?: number[];
      /** Conferire, Curvatura, Lampo di guerra, Prole. */
      bestow?: boolean;
      warp?: boolean;
      blitz?: boolean;
      offspring?: boolean;
      /** Vittima: la creatura sacrificata per copiare la magia. */
      casualty?: number;
      /** Patteggiare: il permanente sacrificato. */
      bargain?: number;
    }
  /** Trasmutare: scarta la carta pagando il costo e cerca una carta con lo stesso valore di mana. */
  | { type: 'transmute'; card: number }
  /** Canalizzare (o "{N}: metti ~ dalla mano sul campo"): abilità della carta in mano. */
  | { type: 'channel'; card: number }
  /** Predire: esilia a faccia in giù pagando {2}. */
  | { type: 'foretell'; card: number }
  /** Ninjutsu: rimetti in mano un attaccante non bloccato e metti questa carta al suo posto. */
  | { type: 'ninjutsu'; card: number; attacker: number }
  /** Sospendere: esilia dalla mano con segnalini tempo. */
  | { type: 'suspend'; card: number }
  /** Complottare: esilia dalla mano, si lancia gratis in un turno successivo. */
  | { type: 'plot'; card: number }
  /** "Return ~ from your graveyard to your hand". */
  | { type: 'graveReturn'; card: number }
  /** Dissotterrare: riporta la creatura dal cimitero fino a fine turno. */
  | { type: 'unearth'; card: number }
  /** Gira a faccia in su una creatura a faccia in giù pagando il suo costo. */
  | { type: 'turnFaceUp'; perm: number }
  /** Ciclo: scarta la carta pagando il costo e pesca (o cerca una base). */
  | { type: 'cycle'; card: number }
  | { type: 'goToCombat' }
  | { type: 'declareAttackers'; attacks: Attack[] }
  | { type: 'declareBlockers'; blocks: Block[] }
  | { type: 'endTurn' }
  | { type: 'discard'; cards: number[] }
  /** Risolve l'oggetto in cima alla pila (lo fa chi lo controlla); i bersagli servono per le abilità innescate. */
  | {
      type: 'resolve';
      /** Risposta a una scelta: id di carte/permanenti/giocatori, un tipo, un colore, "yes"/"no". */
      pick?: (number | string)[];
      targets?: TargetRef[];
      /** Abilità modali: indice della scelta. */
      mode?: number;
      /** Costi di mantenimento (Eco, Mantenimento cumulativo, "sacrifica a meno che paghi"): paga o no. */
      pay?: boolean;
    }
  /** Non risponde a ciò che è in cima alla pila. */
  | { type: 'pass' }
  /** Prova da solo: pesca una carta, aggiunge un mana o STAPpa tutto. Nelle partite vere è illegale. */
  | { type: 'practice'; tool: 'draw' | 'untap' }
  | { type: 'practice'; tool: 'mana'; color: ManaSymbol };

export interface LogEntry {
  turn: number;
  player?: PlayerId;
  text: string;
}

/** Stato dell'ondata 9 (regole varie che durano un turno o la partita). */
export interface W9State {
  /** Punti vita al controllo precedente (per "perde punti vita" / "guadagna punti vita"). */
  life?: number[];
  /** Carte pescate in questo turno, per giocatore. */
  draws?: Record<number, number>;
  drawsTurn?: number;
  /** Turno in cui il giocatore attivo ha già fatto la prima pescata del suo passo di acquisizione. */
  drawStep?: number;
  /** "Puoi lanciare magie come se avessero lampo" per un turno. */
  flash?: { player: PlayerId; turn: number; sp22?: string; una30?: boolean }[];
  /** "Gli avversari non possono lanciare magie in questo turno". */
  silence?: { player: PlayerId; turn: number; noncreature?: boolean }[];
  /** "Non hai limite massimo di carte in mano per il resto della partita". */
  noMaxHand?: PlayerId[];
  /** Abilità "una volta per turno": chiave = id permanente + testo, valore = turno. */
  once?: Record<string, number>;
  /** Pedine create in questo turno, per giocatore. */
  tokensTurn?: Record<number, number>;
  /** Creature da far tornare alla fine del turno (Eerie Interlude). */
  returnAtEnd?: { player: PlayerId; obj: number }[];
  /** Ultimo permanente sacrificato come costo: la sua forza. */
  lastSacPower?: number;
}

export interface GameState {
  x11?: Bag11;
  players: PlayerState[];
  battlefield: Permanent[];
  turn: number;
  active: PlayerId;
  step: Step;
  /** Chi deve decidere adesso. */
  waitingFor: PlayerId;
  attacks: Attack[];
  /** Difensori che devono ancora dichiarare i bloccanti, in ordine. */
  pendingBlockers: PlayerId[];
  blocks: Block[];
  /** La pila: l'ultimo elemento è in cima. */
  stack: StackItem[];
  nextId: number;
  rngState: number;
  log: LogEntry[];
  /** Il riepilogo di fine partita (recap.ts). Manca nelle prove dell'IA e nelle sotto-partite. */
  recap?: import('./recap.ts').Recap;
  /** Prova da solo: non conta per le statistiche e permette gli aiuti ('practice'). */
  practice?: boolean;
  /** Tempo massimo dell'IA per una decisione, in millisecondi (senza: quello della difficoltà). */
  aiMs?: number;
  /** Le ultime carte rivelate, divise per giocatore (mechanics/reveal.ts). */
  reveals?: import('./mechanics/reveal.ts').Reveal[];
  revealSnap?: import('./mechanics/reveal.ts').RevealSnap;
  winner?: PlayerId;
  /** Il monarca: pesca una carta in più alla fine del suo turno. */
  monarch?: PlayerId;
  /** Priorità sull'oggetto in cima alla pila: chi ha già passato. */
  priority?: { item: number; passed: PlayerId[] };
  /** Pescate rimandate al prossimo mantenimento. */
  delayedDraws?: { player: PlayerId; n: number }[];
  /** Emblemi dei giocatori. */
  emblems?: { player: PlayerId; obj: CardObject; eot23?: boolean; nt24?: number; unt30?: boolean; nt30?: PlayerId }[];
  /** Turni extra da giocare (in ordine). */
  extraTurns?: PlayerId[];
  /** Le magie creatura di questo giocatore non possono essere neutralizzate in questo turno. */
  uncounterable?: { player: PlayerId; turn: number }[];
  /** Effetti rimandati alla fine del turno ("At the beginning of the next end step…"). */
  delayedEnd?: { player: PlayerId; untapLands: number }[];
  /** Permanenti fuori fase: tornano al prossimo turno del loro controllore. */
  phased?: Permanent[];
  /** Carte sospese (segnalini tempo) e carte complottate (dal turno indicato). */
  suspended?: { player: PlayerId; obj: number; time: number }[];
  plotted?: { player: PlayerId; obj: number; turn: number }[];
  /** Carte predette (esiliate a faccia in giù) e il turno in cui lo sono state. */
  foretold?: { player: PlayerId; obj: number; turn: number }[];
  /** Curvatura: carte esiliate a fine turno, da rilanciare in un turno successivo. */
  warped?: { player: PlayerId; obj: number; turn: number }[];
  /** Ondata 10: carte esiliate che un giocatore può giocare fino alla fine del turno `turn` (free = senza pagare). */
  impulse10?: { player: PlayerId; obj: number; turn: number; free?: boolean; next17?: boolean; exp17?: number; src23?: number; any26?: boolean; ab28?: boolean }[];
  /** Ondata 10: mana incolore da aggiungere alla prossima fase principale (Mana Drain). */
  manaDrain10?: { player: PlayerId; n: number }[];
  /** Ondata 10: la prossima magia del giocatore in questo turno non può essere neutralizzata. */
  uncounterNext10?: { player: PlayerId; turn: number; sp30?: string }[];
  /** Turno in cui tutto il danno da combattimento è prevenuto. */
  preventCombatTurn?: number;
  /** Magie con Ripresa in esilio, da rilanciare al prossimo mantenimento di chi le ha lanciate. */
  rebounds?: { player: PlayerId; obj: number }[];
  /** Magie lanciate da ciascun giocatore in questo turno e in quello prima (licantropi, giorno/notte). */
  castsThisTurn?: Record<number, number>;
  castsLastTurn?: Record<number, number>;
  w9?: W9State;
  /** Chi era il giocatore attivo nel turno prima. */
  prevActive?: PlayerId;
  /** Giorno o notte (solo dopo che una carta con giorno/notte è entrata). */
  dayNight?: 'day' | 'night';
  /** Giocatori che hanno subito danno in questo turno (Sete di sangue). */
  damagedThisTurn?: PlayerId[];
  /** Finestra di combattimento in cui si possono giocare istantanei (dopo attaccanti o dopo bloccanti). */
  combatWindow?: { stage: 'attackers' | 'blockers'; passed: PlayerId[] };
  /**
   * Checkpoint sulle fasi (stop): per ogni giocatore umano, le fasi dei turni degli avversari in cui
   * vuole fermarsi per giocare istantanei o carte con lampo ('upkeep', 'draw', 'main1', 'combat', 'main2', 'end').
   */
  stops?: Partial<Record<PlayerId, StopStep[]>>;
  /** Carte in mano per cui il giocatore vuole tenere da parte il mana (id), nell'ordine in cui le ha segnate. */
  keepMana?: Partial<Record<PlayerId, number[]>>;
  /** La finestra di un checkpoint: in che fase e turno, chi ha già passato, se aspetta qualcuno. */
  stepWin?: { key: string; step: StopStep; passed: PlayerId[]; open: boolean };
  /** La finestra dopo i bloccanti è già stata aperta in questo combattimento. */
  blockersWindowDone?: boolean;
}

/** Le fasi su cui si può mettere un checkpoint. */
export type StopStep = 'upkeep' | 'draw' | 'main1' | 'combat' | 'main2' | 'end';
