/**
 * Dal testo oracle alle abilità che il motore sa eseguire.
 * Ogni riga del testo è riconosciuta (parola chiave, abilità di mana, effetto…)
 * oppure finisce in `unsupported`: così sappiamo sempre cosa la carta fa davvero.
 */
import type { Card, Color } from '@iac/cards';
import { COLORS, frontTypeLine } from '@iac/cards';
import { X_N, NUM, NUM_RE, NUMW, num } from './text.ts';
import { type K28, cond28, head28, number28 } from './mechanics/turn-log.ts';
import { wave31, type Group30, groupOn30, groupOn31, mano30, cleared30, key30, setWave30, wave30, area29, areaOn29, setArea29, type Area29, busy29, cardRules29, whole29, parseSentence29, costRule29, head29, lineRules29, readRule29, rewrites29, defineLastSentence, parseLastSentence, parseMechanicSentence, firstLines29, parseFirst29, pre29, readFilter29, type F29, ZONES30 } from './mechanics/registry.ts';
import { REJECT30, itIsThat29, readTarget29 } from './mechanics/w29-triggers-lib.ts';

export { X_N };

export type ManaSymbol = Color | 'C';

export const KNOWN_KEYWORDS = [
  'flying', 'reach', 'trample', 'deathtouch', 'lifelink', 'vigilance', 'haste', 'first strike',
  'double strike', 'menace', 'defender', 'indestructible', 'hexproof', 'flash', 'shroud',
  'shadow', 'fear', 'intimidate', 'horsemanship', 'infect', 'wither', 'prowess', 'exalted', 'changeling', 'devoid',
  'swampwalk', 'islandwalk', 'forestwalk', 'mountainwalk', 'plainswalk', 'flanking', 'persist',
  'undying', 'split second', 'evolve', 'mentor', 'battle cry', 'assist', 'ascend', 'skulk', 'banding',
] as const;

/** Da quale soglia in su vale una parte del testo (segnalini carica o livello). */
export interface Gate {
  min: number;
  max?: number;
}

/** Una sezione a soglia: parole chiave e forza/costituzione che valgono lì. */
export interface Tier extends Gate {
  keywords: Keyword[];
  power?: number;
  toughness?: number;
}

/** Valore segnaposto per "X" negli effetti: diventa la X pagata quando la magia si risolve. */
export type Keyword = (typeof KNOWN_KEYWORDS)[number];

export interface ManaAbility {
  /** Ondata 32: "This mana can't be spent to pay generic mana costs". */
  noGen32?: boolean;
  /** Mana generico da pagare per attivarla (es. i Sigilli: {1}, {T}). */
  genericCost: number;
  /** Una voce per ogni mana prodotto: i colori tra cui scegliere. */
  produces: ManaSymbol[][];
  /** Colori dell'identità del comandante ("Command Tower", "Arcane Signet"). */
  commanderIdentity?: boolean;
  /** Colori che le terre degli avversari potrebbero produrre ("Exotic Orchard", "Fellwar Stone"). */
  opponentLands?: boolean;
  /** Colori che le tue terre potrebbero produrre ("Reflecting Pool"). */
  ownLands?: boolean;
  /** "Add one mana of the chosen color". */
  chosenColor?: boolean;
  /** Si sacrifica per produrre mana (Tesori). */
  sacrifice?: boolean;
  /** Solo da questa soglia in su (Stazione). */
  gate?: Gate;
  /** "Activate only if you control …" (filtro sul campo). */
  requires?: string;
  /** Mana ripetuto: "for each creature you control", "X is ~'s power". */
  perCount?: string;
  /** Danno a chi la usa (Ancient Tomb) o vita da pagare. */
  selfDamage?: number;
  /** Punti vita che si guadagnano usandola (The Great Henge). */
  gain?: number;
  /** Costo ibrido da pagare oltre al generico (terre filtro {B/R}). */
  costPip?: ManaSymbol[];
  /** Terre di Urza: {C}{C}{C} o {C}{C} con le altre due. */
  tron?: number;
  /** "Any color among legendary creatures and planeswalkers you control". */
  among?: string;
  /** Si esilia dalla mano (Spirit Guide). */
  fromHand?: boolean;
  /** Restrizione di spesa: solo per queste magie (non applicata: il mana resta utilizzabile solo se la restrizione è rispettata). */
  spendOnly?: string;
  /** Ondata 10: la magia pagata con questo mana non può essere neutralizzata. */
  spendUncounter?: boolean;
  /** Ondata 12: un colore fisso oppure il colore scelto (Thriving, Gate). */
  orChosen12?: boolean;
  /** Ondata 14: chi la TAPpa per mana non la STAPpa al prossimo STAP. */
  noUntap14?: boolean;
  /** Ondata 11: i colori della carta impressa (Chrome Mox). */
  imprint11?: boolean;
  /** Ondata 11: per usarla si TAPpa anche una tua creatura non TAPpata (Springleaf Drum). */
  tapAlso11?: string;
  /** Ondata 11: tre mana se ha un segnalino +1/+1 (Incubation Druid). */
  incubation11?: boolean;
  /** Ondata 20: si attiva solo se la condizione (codice di cond18) è vera. */
  gate20?: string;
  /** Ondata 29: cosa succede alla magia pagata con questo mana; mana contato dal gioco (vedi mechanics/w29-activated-mana.ts). */
  rider29?: string;
  dyn29?: string;
}

/** Un'abilità attivata "costo: effetto" che non produce mana. */
export interface ActivatedAbility {
  /** Testo dell'abilità, per mostrarla. */
  text: string;
  /** Costo in mana (es. "{2}{G}"), vuoto se non c'è. */
  mana: string;
  tap: boolean;
  /** Ondata 21: {Q}, STAPpare questo permanente come costo. */
  untap21?: boolean;
  /** Ondata 21: Dominare l'acqua: creature e artefatti non TAPpati pagano {1}. */
  wb21?: boolean;
  sacrifice: boolean;
  payLife: number;
  discard: number;
  effects: Effect[];
  /** Solo come una stregoneria (es. Equipaggiare). */
  sorcery: boolean;
  /** Equipaggio N: TAPpa creature con forza totale N o più. */
  crew?: number;
  /** Abilità di fedeltà dei planeswalker: segnalini da aggiungere (+1) o togliere (-2). */
  loyalty?: number;
  /** "−X:": togli X segnalini fedeltà (X scelto all'attivazione). */
  loyaltyX?: boolean;
  /** Stazione: TAPpa un'altra creatura per mettere segnalini carica. */
  station?: boolean;
  /** Classe: porta la Classe a questo livello (dal livello precedente). */
  classLevel?: number;
  /** Utilizzabile solo da questa soglia in su. */
  gate?: Gate;
  /** Costo in energia ("Pay {E}{E}"). */
  energy?: number;
  /** "Max speed —": solo a velocità 4. */
  maxSpeed?: boolean;
  /** Sellare: come Equipaggio, ma la rende "sellata". */
  saddle?: boolean;
  /** Costo "Sacrifica un/a …": il tipo di permanente (land, creature, artifact, another creature…). */
  sacCost?: string;
  /** "Attiva solo una volta per turno." */
  oncePerTurn?: boolean;
  /** Costo "Remove N <nome> counters from ~". */
  removeCounters?: { name: string; n: number };
  /** Soglia: solo con 7+ carte nel cimitero. */
  threshold?: boolean;
  /** Riconfigurare: si stacca e torna creatura. */
  unattach?: boolean;
  /** Ondata 10: "Activate only if …" ('power4' | 'artifacts3'). */
  requires10?: string;
  /** Ondata 10: costo "Exile ~". */
  exileSelf10?: boolean;
  /** Ondata 11: il costo contiene {X} (x2: {X}{X}). */
  x11?: boolean;
  x2?: boolean;
  /** Ondata 24: il costo è "Sacrifice X <tipo>" (X = quanti ne sacrifichi). */
  xSac24?: boolean;
  /** Ondata 30: "{X}{X}{X}". */
  x3?: boolean;
  /** Ondata 11: Equipaggiare solo un comandante / una creatura leggendaria. */
  equipOnly11?: string;
  /** Ondata 17: altri costi (sacrifica/TAPpa/fai tornare/esilia/scarta N cose, togli segnalini…). */
  cost17?: Cost17[];
  /** Ondata 17: Esaurire (una sola volta), Potenziamento (costa meno se è entrata in questo turno), Vantarsi (solo se ha attaccato). */
  exhaust17?: boolean;
  powerUp17?: boolean;
  boast17?: boolean;
  /** Ondata 18: qualsiasi giocatore può attivarla. */
  anyPlayer18?: boolean;
  /** Ondata 29: "Only your opponents may activate this ability". */
  opp29?: boolean;
  /** Ondata 19: riduzione del costo ("This ability costs {1} less to activate …"). */
  less19?: string;
}

/** Ondata 17: una parte di costo di un'abilità attivata. */
export interface Cost17 {
  k: 'blight21' | 'sacSelf' | 'sac' | 'tap' | 'bounce' | 'exileGrave' | 'exileYou' | 'discard' | 'discardRandom' | 'discardHand' | 'mill' | 'rmAny' | 'rmAmong' | 'selfBounce' | 'exert' | 'ctrSelf' | 'exTop28' | 'evid28' | 'forage28' | 'putCtr28' | 'rmOne28' | 'half28' | 'discNm28' | 'proc28' | 'sacHost28' | 'c29';
  n: number;
  /** Descrizione a parole (castSpec16), vuota = qualsiasi. */
  spec?: string;
  /** "another"/"other": non questo permanente. */
  other?: boolean;
  /** Tipo di segnalino ('+1/+1', '-1/-1' o il nome). */
  ctr?: string;
  /** Ondata 24: n = la X scelta all'attivazione. */
  x24?: boolean;
}

/** Bonus che un Equipaggiamento dà alla creatura equipaggiata. */
export interface EquipBonus {
  /** Ondata 11: protezione da questi colori (lettere). */
  prot11?: string;
  /** Ondata 21: le abilità attivate del permanente incantato non si possono attivare. */
  noAct21?: boolean;
  /** Ondata 21: forza e costituzione base della creatura incantata. */
  base21?: [number, number];
  /** Ondata 10: protezione temporanea da questi colori. */
  prot10?: Color[];
  power: number;
  toughness: number;
  keywords: Keyword[];
  /** "Enchanted creature can't attack or block." */
  cantAttackOrBlock?: boolean;
  cantBlock?: boolean;
  unblockable?: boolean;
  /** Non si STAPpa nel proprio mantenimento. */
  noUntap?: boolean;
  /** "You control enchanted creature": l'Aura ruba la creatura. */
  control?: boolean;
  /** Ondata 15: non può attaccare; è provocata (goad) finché l'Aura resta. */
  cantAttack15?: boolean;
  goad15?: boolean;
  /** Ondata 23: non può attaccare te (il controllore dell'Aura) né i tuoi planeswalker. */
  noAtkYou23?: boolean;
  /** Ondata 19: abilità concesse ("~" = la creatura che le riceve). */
  grant19?: string[];
  /** Ondata 19: tipi aggiunti ("is a Wizard in addition to its other types"). */
  add19?: string;
  /** Ondata 29: abilità perse, tipi e nome cambiati (mechanics/w29-statics.ts). */
  m29?: import('./mechanics/w29-statics.ts').Mod29[];
  /** Ondata 20: bonus solo se la creatura soddisfa la descrizione ("As long as equipped creature is a Human, …"). */
  cond20?: { sp: string; g20?: string; power: number; toughness: number; keywords: Keyword[]; grant19?: string[] }[];
}

/** Regole statiche del permanente stesso. */
export interface SelfStatics {
  cantBlock?: boolean;
  unblockable?: boolean;
  mustAttack?: boolean;
  /** Ondata 21: "blocks each combat if able". */
  mustBlock21?: boolean;
  noUntap?: boolean;
  protAll22?: boolean;
  protCh22?: boolean;
  /** Ondata 23: la seconda magia di ogni turno costa {N} in meno; equipaggiare questa creatura costa {N} in meno. */
  secondDisc23?: number;
  /** Ondata 23: "<gruppo> have protection from <colore>". */
  protGrp23?: { s: string; all: boolean; other: boolean; c: string }[];
  bushido?: number;
  toxic?: number;
  /** "Entra con N segnalini +1/+1" (X_N = la X pagata; negativo = segnalini -1/-1). */
  entersWithCounters?: number;
  /** Ondata 20: segnalini +1/+1 in entrata contati ("N|c19:{…}"). */
  ewc20?: string;
  /** Ondata 20: può attaccare / bloccare solo se la condizione (codice di cond18) è vera. */
  atkIf20?: string;
  blkIf20?: string;
  /** Ondata 20: può attaccare come se non avesse difensore (codice di cond18, 'always20' sempre). */
  atkDef20?: string;
  /** Ondata 22: "Creatures you control can attack as though they didn't have defender" (spec del gruppo). */
  allDef22?: string;
  /** Ondata 22: "~ is also a Cleric, Rogue, Warrior, and Wizard". */
  alsoSub22?: string[];
  /** Ondata 22: dèi di Theros: "As long as your devotion to X [and Y] is less than N, ~ isn't a creature". */
  notCr22?: { c: string; n: number };
  /** "Non può essere bloccata da creature con forza N o meno." */
  evadePowerAtMost?: number;
  /** "Può bloccare solo creature con volare." */
  blockOnlyFlyers?: boolean;
  /** "Non hai limite massimo di carte in mano." */
  noMaxHand?: boolean;
  /** "Puoi giocare una terra aggiuntiva in ciascuno dei tuoi turni." */
  extraLand?: number;
  /** "Non può essere bloccata da più di una creatura." */
  maxBlockers?: number;
  /** "Se è stata potenziata, entra con N segnalini +1/+1." */
  kickedCounters?: number;
  /** Ondata 21: "… and with haste" se è stata pagata la kicker. */
  kickedKw21?: Keyword;
  /** Svanire N: entra con N segnalini tempo. */
  vanishing?: number;
  /** Dissolvenza N. */
  fading?: number;
  /** "Instant and sorcery spells you cast cost {1} less to cast." */
  costReduction?: { kind: string; n: number; cnt22?: string }[];
  /** Ondata 20: le creature perdono un'abilità e non possono averla ("lose flying and can't have or gain flying"). */
  loseKw20?: { kws: Keyword[]; who: string }[];
  /** Ondata 20: tasse sulle magie ("Noncreature spells cost {1} more to cast"). who: all|opp|you; tgt: self|yours|<spec> you control. */
  tax20?: { sp: string; cost: string; who: string; tgt?: string }[];
  /** Forza/costituzione pari al numero di… */
  cda?: { what: 'lands' | 'creatures' | 'hand' | 'graveyard' | 'artifacts'; power: boolean; toughness: boolean };
  /** Soglia: con 7+ carte nel cimitero. */
  threshold?: { power: number; toughness: number; keywords: Keyword[] };
  /** Si sacrifica quando diventa bersaglio. */
  sacWhenTargeted?: boolean;
  /** Può attaccare solo se il difensore controlla questo tipo di terra. */
  attackOnlyIf?: string;
  /** Abilità di fedeltà a velocità istantaneo (sempre, o nel turno in cui è entrato). */
  instantLoyalty?: 'always' | 'enteredTurn';
  /** Le pedine create sono il doppio. */
  doubleTokens?: boolean;
  /** I tuoi artefatti, creature, incantesimi e terre sono indistruttibili (emblema). */
  indestructibleAll?: boolean;
  /** Segnalini olio quando entra. */
  oil?: number;
  /** Fabbricare N (segnalini +1/+1). */
  fabricate?: number;
  /** Modulare N. */
  modular?: number;
  /** Fama N. */
  renown?: number;
  /** Sete di sangue N. */
  bloodthirst?: number;
  /** Parole chiave solo durante il tuo turno. */
  yourTurnKw?: Keyword[];
  /** Salta la fase di acquisizione. */
  skipDraw?: boolean;
  /** Si sacrifica se non controlli una terra di questo tipo. */
  sacNoLand?: string;
  /** Innesto N. */
  graft?: number;
  /** Bagliore: segnalini +1/+1 per ogni colore di mana speso. */
  sunburst?: boolean;
  /** Divorare N. */
  devour?: number;
  /** Sommossa: segnalino +1/+1 o rapidità. */
  riot?: boolean;
  /** Vorace: entra con X segnalini, pesca se X ≥ 5. */
  ravenous?: boolean;
  /** Ondata 9: regole statiche varie, lette da game.ts. */
  w9?: W9Flags;
}

/** Regole statiche dell'ondata 9 (chiave = regola; valore = parametro). */
/** Ondata 10: costo alternativo di una magia. */
export interface Alt10 {
  kind: 'overload' | 'alt';
  /** Mana da pagare al posto del costo (vuoto = nulla). */
  mana: string;
  /** Punti vita da pagare. */
  life?: number;
  /** Esilia una carta di questo colore dalla mano. */
  pitch?: string;
  /** Condizione: 'notYourTurn' | 'swamp' | 'creatures13' | 'opp3spells'. */
  cond?: string;
  /** Sovraccarico: gli effetti con "each" al posto di "target". */
  effects?: Effect[];
  /** Ondata 20: parti del costo come i costi delle abilità (sacrificare, TAPpare…). */
  cost20?: Cost17[];
  /** Ondata 21: Emergere, il generico cala del valore di mana della creatura sacrificata. */
  emerge21?: boolean;
}

export interface W9Flags {
  /** Pedine: moltiplicatore (2 = il doppio, 3 = il triplo) e pedine extra. */
  tokenMult?: number;
  creatureTokenMult?: number;
  extraFood?: boolean;
  extraTreasure?: boolean;
  /** Segnalini +1/+1: +1 (Hardened Scales) o ×2. */
  counterPlus?: number;
  counterDouble?: boolean;
  /** Le tue magie (o le tue magie creatura) non possono essere neutralizzate. */
  uncounterableSpells?: 'all' | 'creature';
  unctr22?: string;
  noBlk22?: boolean;
  /** Ondata 23: creature provocate di continuo (spec|solo avversari|forza minore di ~) e provocate che non bloccano. */
  goadS23?: string;
  noAtkMe23?: 'you' | 'pw';
  flyNoBlk23?: boolean;
  noLandW23?: 'you' | 'all' | 'opp';
  noCastW23?: string;
  othersKw23?: Keyword[];
  noWalk23?: string[];
  blkShadow23?: boolean;
  drawTwoAll23?: boolean;
  landAll23?: boolean;
  flyBlk23?: boolean;
  nobleH23?: boolean;
  noBlkGoad23?: boolean;
  /** Ondata 23: il danno non porta la tua vita sotto 1. */
  life1_23?: boolean;
  noLose23?: boolean;
  /** Ondata 23: "Other Xs you control enter with an additional +1/+1 counter on them" (spec|other). */
  extraCtr23?: string;
  /** Ondata 22: "<Gruppo> you control have ward {N}": 'other|spec|N'. */
  wardG22?: string;
  /** Ondata 25: "<gruppo> you control have afflict N" = 'spec|N'. */
  afflG25?: string;
  /** Ondata 26: "Players can't activate planeswalkers' loyalty abilities" (The Immortal Sun). */
  noLoy26?: boolean;
  /** Ondata 26: le tue creature sono anche del tipo scelto (Xenograft); 'all' = anche magie e carte fuori dal campo (Arcane Adaptation). */
  allCt26?: 'bf' | 'all';
  /** Ondata 25: "Once during each of your turns, you may cast a <X> spell from your graveyard" = 'spec[|fin]'. */
  gyOnce25?: string;
  /** Ondata 26: le magie di questo tipo lanciate dal tuo cimitero vanno in esilio quando muoiono (Rivaz of the Claw). */
  gyDieEx26?: string;
  /** Ondata 26: un segnalino veleno in più dalle tue creature con tossico (Necrogen Rotpriest). */
  toxPlus26?: boolean;
  /** Ondata 25: "<gruppo> have 'Whenever a creature blocks ~, that creature gets -N/-N'" = 'spec|N|N'. */
  blkMin25?: string;
  /** Ondata 22: "Creatures enter tapped" (per tutti): la descrizione. */
  allEnterT22?: string;
  moat22?: boolean;
  noUnt22?: string;
  /** Gli avversari non possono lanciare magie nel tuo turno. */
  oppNoCastYourTurn?: boolean;
  /** Gli avversari possono lanciare magie solo dalla mano. */
  oppHandOnly?: boolean;
  /** Puoi giocare terre dal cimitero. */
  landsFromGraveyard?: boolean;
  /** Puoi giocare terre dalla cima del grimorio. */
  landsFromTop?: boolean;
  /** Lanci magie (o magie non creatura) come se avessero lampo. */
  flashAll?: 'all' | 'noncreature' | 'auraEquipment' | 'sorcery' | `cs22:${string}`;
  /** "Each land is a Swamp in addition to its other land types". */
  landType?: string;
  /** Le terre hanno tutti i tipi base. */
  allLandTypes?: boolean;
  /** Abilità di mana concesse: chi le riceve. */
  grantMana?: 'lands' | 'creatures' | 'tokens' | 'countered' | 'nontokenCreaturesForest';
  /** Mana extra quando una terra di quel tipo (o qualsiasi) viene TAPpata per mana. */
  /** Ondata 24: "If you tap a permanent for mana, it produces twice/three times as much". */
  manaMult24?: number;
  extraManaOnTap?: { land: string; add: ManaSymbol | 'same' | 'chosen' | 'any'; enchanted?: boolean; each?: boolean; n?: number; all?: boolean };
  /** I danni dei tuoi oggetti agli avversari sono raddoppiati/triplicati. */
  damageMult?: { n: number; oppOnly: boolean; noncombat?: boolean; anySrc23?: boolean; cr23?: boolean; all23?: boolean; self23?: boolean; combat23?: boolean };
  /** Gli avversari perdono il doppio della vita nel tuo turno. */
  doubleOppLifeLoss?: boolean;
  /** Il guadagno di punti vita è raddoppiato. */
  doubleLifeGain?: boolean;
  /** Dalla seconda carta pescata nel turno: ne peschi due. */
  drawTwoExceptFirst?: boolean;
  /** Pesca da grimorio vuoto: vinci (Laboratory Maniac). */
  labMan?: boolean;
  /** Gli avversari non possono pescare più di una carta per turno. */
  oppOneDraw?: boolean;
  /** Le creature degli avversari (e/o artefatti) entrano TAPpate. */
  oppEnterTapped?: 'creatures' | 'artifactsCreatures' | `spec20:${string}`;
  /** Le tue terre entrano STAPpate. */
  landsUntapped?: boolean;
  /** Le creature degli avversari possono attaccarti solo pagando {N} ciascuna (N<0: numero di incantesimi). */
  attackTax?: number;
  /** Gli altri tuoi permanenti sono indistruttibili. */
  othersIndestructible?: boolean;
  /** Le creature comandante che controlli prendono +2/+2 e indistruttibile. */
  commanderBuff?: boolean;
  /** Si STAPpa durante il mantenimento degli altri giocatori (questo / i tuoi artefatti / i tuoi permanenti). */
  untapOthers?: 'self' | 'artifacts' | 'all' | `spec:${string}`;
  /** Le creature degli avversari hanno -2/-2 e le altre tue +2/+2 (Elesh Norn). */
  eleshNorn?: boolean;
  /** Ward—Pay 2 life alle altre tue creature (non applicata in combattimento). */
  hexproofArtifacts?: boolean;
  /** Le tue pedine creatura prendono +1/+1 e vigilanza. */
  tokenAnthem?: { power: number; toughness: number; keywords: Keyword[] };
  /** Le creature leggendarie +2/+1, le altre +1/+1 (Flowering). */
  legendAnthem?: boolean;
  /** Quest/charge: soglia di segnalini per un bonus. */
  questBonus?: { name: string; n: number; power: number; toughness: number };
  /** Necropotence/Teferi's: altre regole. */
  noLifeChange?: boolean;
  /** Raddoppio delle abilità innescate che entrano (Panharmonicon) / da terre (Greenwarden) / da leggendarie (Annie) / da magie (Veyran). */
  triggerDouble?: `w27:${string}` | 'etbArtifactCreature' | 'landEtb' | 'legendary' | 'instantSorcery' | 'smallPower' | 'shamanWizard' | 'chosenType';
  /** Forza dell'attaccante: +1/+0 per ogni volta che ha attaccato (Moraug). */
  /** Creature con forza minore di questa non possono bloccare le tue. */
  lambholt?: boolean;
  /** Puoi lanciare magie creatura del tipo scelto / artefatti dalla cima. */
  castFromTop?: 'chosenTypeCreature' | 'artifactColorless' | 'citadel' | 'all21' | `spec21:${string}`;
  /** Guarda la cima del grimorio quando vuoi. */
  lookTop?: boolean;
  /** Ondata 10: +P/+T per ogni oggetto contato (Storm-Kiln Artist, Faeburrow Elder). */
  selfPer?: { what: string; p: number; t: number; g25?: number };
  /** Ondata 10: dal cimitero, con una terra di quel tipo, le tue creature hanno questa abilità (Anger, Wonder). */
  fromGrave?: { kw: Keyword; land: string };
  /** Ondata 10: le tue creature non pedina hanno sommossa. */
  riotAll?: boolean;
  /** Ondata 10: le altre tue creature del tipo scelto entrano con un segnalino +1/+1 in più. */
  mimic?: boolean;
  /** Ondata 10: le tue creature possono usare le abilità come se avessero rapidità. */
  elixir?: boolean;
  /** Ondata 10: con sei o più terre, le tue terre producono mana di ogni colore. */
  worldTree?: boolean;
  /** Ondata 10: le tue creature del colore scelto prendono +P/+T. */
  colorAnthem?: { p: number; t: number };
  /** Ondata 10: Coat of Arms. */
  coatOfArms?: boolean;
}

/** Effetto statico sulle tue creature ("Creatures you control get +1/+1"). */
export interface Anthem extends EquipBonus {
  /** "Other creatures…": non questa. */
  others: boolean;
  /** Solo le creature del tipo scelto quando è entrata. */
  chosenType?: boolean;
  /** Solo le creature di questo tipo ("Other Elves you control…"). */
  subtype?: string;
  /** Ondata 17: filtro a parole e parola chiave richiesta. */
  spec17?: string;
  kw17?: string;
  /** Solo da questa soglia in su (Classi). */
  gate?: Gate;
}

/** Il valore che sblocca le sezioni a soglia: segnalini carica, segnalini livello o livello della Classe. */
export function tierValueOf(o: { card: Card; charge?: number; level?: number; token?: unknown }): number {
  if (o.token) return 0;
  const s = scriptFor(o.card);
  if (s.levelKind === 'class') return o.level ?? 1;
  if (s.levelKind === 'level') return o.level ?? 0;
  return o.charge ?? 0;
}
export function gateOpenFor(o: { card: Card; charge?: number; level?: number; token?: unknown }, g?: Gate): boolean {
  if (!g) return true;
  const v = tierValueOf(o);
  return v >= g.min && (g.max === undefined || v <= g.max);
}

export type SpellFilter = 'spell' | 'noncreature spell' | 'creature spell' | 'instant or sorcery spell' | 'artifact or enchantment spell';

export type PermanentFilter =
  | 'creature'
  | 'nonblack creature'
  | 'artifact'
  | 'enchantment'
  | 'artifact or enchantment'
  | 'planeswalker'
  | 'nonland permanent'
  | 'permanent'
  | 'land'
  | 'artifact or creature'
  | 'creature or planeswalker'
  | 'creature you control'
  /** Altri filtri descritti a parole ("creature an opponent controls with mana value 3 or greater"): vedi filterSpec. */
  | (string & {});

export type Effect =
  | { kind: 'draw'; n: number; count?: string }
  | { kind: 'gainLife'; n: number; count?: string }
  /** Emblema: il testo tra virgolette diventa un'abilità permanente del giocatore. */
  | { kind: 'emblem'; text: string; who: 'you' | 'opponent'; eot23?: boolean; nt24?: boolean; unt30?: boolean }
  /** "Each player sacrifices two creatures": ognuno sceglie i propri. */
  | { kind: 'edict'; who: 'each' | 'target' | 'eachOpponent'; n: number; filter: string; /** Il bersaglio può essere solo un avversario. */ opp?: boolean }
  /** Segnalini fedeltà su ~. */
  | { kind: 'loyalty'; n: number }
  /** "Target creature you control fights target creature you don't control" (il secondo bersaglio). */
  | { kind: 'fight'; target: PermanentFilter }
  /** "Its controller draws N cards" (il controllore del bersaglio precedente). */
  | { kind: 'controllerDraws'; n: number }
  /** "Destroy all creatures with power 4 or greater". */
  | { kind: 'destroyAllFilter'; filter: string; exile?: boolean; x?: number }
  /** "~ deals 1 damage to that player", "that player loses the game": il giocatore dell'evento. */
  | { kind: 'thatPlayer'; what: 'damage' | 'loses' | 'loseGame'; n: number }
  /** "Look at the top N cards… put one (filtro) into your hand, the rest on the bottom." */
  | { kind: 'dig'; n: number; filter: string; rest: 'bottom' | 'graveyard'; take: number; dest?: 'hand' | 'battlefield'; maxMv?: number; all?: boolean }
  /** Effetti scritti per una carta precisa (planeswalker). */
  | { kind: 'custom'; id: string; n?: number; same?: boolean }
  /** "Puoi giocare una terra aggiuntiva in questo turno." */
  | { kind: 'extraLand' }
  /** "Rimetti ~ in mano al proprietario" (dal cimitero, dopo che è morta). */
  | { kind: 'returnSelfToHand' }
  /** Prende il controllo di un permanente fino a fine turno, lo STAPpa e gli dà rapidità. */
  | { kind: 'threaten'; target: PermanentFilter }
  /** Previene i prossimi N danni a un bersaglio in questo turno. */
  | { kind: 'prevent'; n: number; target: 'any' | 'creature' }
  /** Mostruosità N. */
  | { kind: 'monstrosity'; n: number }
  /** Sacrifica ~ (Evocare). */
  | { kind: 'sacrificeSelf' }
  /** Effetti su un giocatore bersaglio (o su tutti). */
  | { kind: 'playerDraw'; n: number; who: 'target' | 'each'; /** Il bersaglio può essere solo un avversario. */ opp?: boolean }
  | { kind: 'playerDiscard'; n: number; who: 'target' | 'opponent' | 'eachOpponent' | 'each' }
  | { kind: 'playerMill'; n: number; who: 'target' | 'opponent' }
  /** Riprende una carta dal tuo cimitero (la migliore del tipo indicato). */
  | { kind: 'raiseDead'; filter: 'creature' | 'card' | 'artifact' | 'enchantment' | 'instant or sorcery' | 'permanent'; maxCmc?: number; minCmc?: number; maxPow24?: number; subtype?: string; optional?: boolean; dest?: 'battlefield' }
  /** Aggiunge mana alla riserva (Dominare il fuoco). */
  | { kind: 'addMana'; color: ManaSymbol; n: number; choice?: ManaSymbol[]; symbols?: ManaSymbol[] }
  /** Esplorare. */
  | { kind: 'explore' }
  /** Adattare N: segnalini solo se non ne ha. */
  | { kind: 'adapt'; n: number }
  /** Previene tutto il danno da combattimento del turno. */
  | { kind: 'preventCombat' }
  /** Effetti sul giocatore incantato (Maledizioni). */
  | { kind: 'enchantedPlayer'; what: 'damage' | 'loseLife' | 'discard' | 'mill'; n: number }
  /** Aura che incanta un giocatore. */
  | { kind: 'attachPlayer' }
  /** Cerca una carta nel grimorio: in mano o in cima. */
  | { kind: 'tutor'; top: boolean; filter?: string; dest?: 'hand' | 'battlefield'; tapped?: boolean; maxMv?: number }
  /** STAPpa N tue terre. */
  | { kind: 'untapLands'; n: number }
  /** Trasforma ~ (gira sull'altra faccia). */
  | { kind: 'transform' }
  /** Ottieni N segnalini energia. */
  | { kind: 'energy'; n: number }
  /** Esilia un permanente finché ~ resta sul campo. */
  | { kind: 'exileUntil'; target: PermanentFilter; opponent: boolean }
  /** TAPpa la creatura incantata. */
  | { kind: 'tapEnchanted' }
  /** Esilia ~ e lo rimette sul campo trasformato (Saghe, planeswalker che si girano). */
  | { kind: 'exileReturnTransformed' }
  | { kind: 'eachOpponentLoses'; n: number; count?: string }
  | { kind: 'damage'; n: number; target: 'any' | 'creature' | 'player' | 'opponent' | 'attackingOrBlocking' | 'creatureOrPlaneswalker' | 'playerOrPlaneswalker'; count?: string }
  | { kind: 'damageEachOpponent'; n: number }
  | { kind: 'damageEachCreature'; n: number }
  | { kind: 'destroy'; target: PermanentFilter; controllerGainsLifeEqualPower?: boolean }
  | { kind: 'exile'; target: PermanentFilter; controllerGainsLifeEqualPower?: boolean }
  | { kind: 'bounce'; target: PermanentFilter }
  | { kind: 'destroyAll'; filter: 'creatures' }
  | { kind: 'searchBasics'; n: number; toBattlefield: number; tapped: boolean }
  | { kind: 'token'; n: number; power: number; toughness: number; name: string; colors: Color[]; keywords: Keyword[]; count?: string; text?: string; types?: string }
  | { kind: 'scry'; n: number; surveil?: boolean }
  | { kind: 'loseLife'; n: number }
  | { kind: 'counters'; n: number; on: 'self' | 'eachYours' | 'target'; same?: boolean; filter?: string }
  /** Contromagia: `unless` = l'avversario può pagare {N} per evitarla. */
  | { kind: 'counter'; filter: SpellFilter; unless?: number }
  | { kind: 'mill'; n: number }
  /** Pedine artefatto con abilità (Cibo, Indizio). */
  | { kind: 'artifactToken'; token: 'Food' | 'Clue'; n: number }
  /** Stazione: segnalini carica pari alla forza della creatura TAPpata. */
  | { kind: 'station'; n?: number }
  /** Un segnalino livello (Level up) o il livello successivo (Classi). */
  | { kind: 'levelCounter' }
  /** Pesca all'inizio del prossimo mantenimento. */
  | { kind: 'delayedDraw'; n: number }
  /** Equipaggiare: la fonte si attacca alla creatura bersaglio. */
  | { kind: 'attach'; target: PermanentFilter }
  | { kind: 'treasure'; n: number }
  /** Scarta carte a scelta (l'IA sceglie le peggiori). */
  | { kind: 'discard'; n: number }
  /** Fino alla fine del turno. `target` = creatura bersaglio; altrimenti tutte le tue creature. */
  | { kind: 'pump'; power: number; toughness: number; keywords: Keyword[]; target?: PermanentFilter; self?: boolean; all?: boolean; same?: boolean; withFlying?: boolean; untilNext?: boolean }
  /** Scudo di rigenerazione su questo permanente. */
  | { kind: 'regenerate' }
  | { kind: 'monarch' }
  /** Equipaggio: il Veicolo diventa una creatura fino a fine turno. */
  | { kind: 'crew' }
  | { kind: 'tap'; target: PermanentFilter; same?: boolean; stun?: number }
  | { kind: 'untap'; target: PermanentFilter; same?: boolean }
  /** Rimetti in mano una terra che controlli (terre "rimbalzo"). */
  | { kind: 'returnLand' }
  /** Segnalini con un nome (spora, carica, …) su ~. */
  | { kind: 'namedCounter'; name: string; n: number }
  /** Segnalini storditore: la prossima volta che si STAPperebbe, toglie un segnalino invece. */
  | { kind: 'stun'; target: PermanentFilter; n: number; same?: boolean }
  /** "Target opponent reveals their hand. You choose a nonland card from it. That player discards that card." */
  | { kind: 'chooseDiscard'; filter: 'nonland' | 'any' | 'noncreature, nonland'; spec?: string; to?: 'opponent' }
  /** Ondata 9: cerca nel grimorio N carte con filtro, verso una destinazione. */
  | { kind: 'search'; n: number; filter: string; dest: 'hand' | 'battlefield' | 'top' | 'graveyard'; tapped?: boolean; maxMv?: number; upTo?: boolean; reveal?: boolean; s?: string }
  /** Il controllore dell'ultimo bersaglio crea una pedina (o dei Tesori), o può cercare una terra base. */
  | { kind: 'controllerGets'; what: 'token' | 'treasure' | 'basicTapped' | 'basic' | 'life' | 'draw'; n: number; token?: { power: number; toughness: number; name: string; colors: Color[]; keywords: Keyword[] } }
  /** Perdi punti vita pari al valore di mana dell'ultimo bersaglio. */
  | { kind: 'loseLifeMv' }
  /** Neutralizza una magia con filtro speciale (colore, valore di mana). */
  | { kind: 'counterSpecial'; filter: string; un22?: number }
  /** Effetto scritto per una carta (ondata 9): `id` + parametri numerici. */
  | { kind: 'c9'; id: string; n?: number; m?: number; target?: PermanentFilter | 'player' | 'opponent' | 'spell' | 'graveCard' | 'any'; s?: string; inner?: Effect[]; same?: boolean };

/** Quando si innesca un'abilità. */
export type TriggerEvent =
  /** Ondata 20: inizio di ogni combattimento, tua fase di acquisizione. */
  | 'log28' | 'permTapped23' | 'actAb23' | 'crewed23' | 'xformAny23' | 'ctrAny23' | 'ctrSelf23' | 'tapMana23' | 'state23' | 'playLand23' | 'tokCreate23' | 'anyCombat20' | 'yourDraw20' | 'enchDmg20' | 'enchCDmg20' | 'enchTapped20' | 'unlock20' | 'fullUnlock20' | 'expend20' | 'xform20' | 'dayChange20' | 'permLeaves20' | 'enchLeaves20' | 'plDealt21' | 'oppCombat21' | 'oppDraw21' | 'main2_21' | 'anyMain2_21' | 'anyMain1_21' | 'enchCtlUp21' | 'enchCtlEnd21' | 'enchCtlDraw21' | 'epEnd21' | 'epDraw21' | 'monEnd21' | 'untapSelf21' | 'yourDmgCr26' | 'dmgByDies26' | 'eoc21' | 'sacSelf21' | 'dealtC21' | 'eqDealt21'
  | 'etb' | 'dies' | 'attacks' | 'upkeep' | 'endStep' | 'combatDamagePlayer'
  /** Eventi su altri oggetti: una terra entra, lanci una magia, una creatura muore o entra. */
  | 'landfall' | 'cast' | 'creatureDies' | 'creatureEtb'
  /** Guadagni punti vita; una Classe raggiunge un livello. */
  | 'gainLife' | 'levelReached' | 'sacrifice' | 'monstrous' | 'chapter' | 'exploits' | 'enchantedUpkeep'
  /** Un giocatore pesca; una tua creatura infligge danno da combattimento a un giocatore. */
  | 'draw' | 'creatureCombatDamage'
  /** Ondata 9. */
  | 'loseLife' | 'permDies' | 'permEtb' | 'oppUpkeep' | 'eachUpkeep' | 'beginCombat' | 'firstMain' | 'eachDrawStep' | 'creatureAttacks'
  | 'enchantedAttacks' | 'equippedDies' | 'equippedCombatDamage' | 'becomesTapped' | 'oppSearch' | 'enchantedAttacked' | 'equippedAttacks'
  /** Ondata 10: una o più tue creature infliggono danno da combattimento a un giocatore. */
  | 'oneOrMoreCombat'
  /** Ondata 15: blocca, viene bloccata, Valoroso, una creatura che ha ferito muore, Mutare. */
  | 'blocks15' | 'blocked15' | 'valiant15' | 'dmgDies15' | 'mutates15' | 'selfCast15' | 'heroic15'
  /** Ondata 16. */
  | 'leaves16' | 'dealt16' | 'dmgOpp16' | 'dmgPlayer16' | 'dmgAny16' | 'dmgCombat16' | 'cycled16' | 'counters16' | 'faceUp16' | 'enchDies16' | 'enchUpkeep16'
  | 'youAttack16' | 'alone16' | 'discard16' | 'cycleAny16'
  /** Ondata 17: per ogni creatura che blocca o da cui è bloccata (soggetto = l'altra creatura). */
  | 'blockedBy17' | 'blocksCr17' | 'unatt22' | 'att22' | 'auraAtt22' | 'dmgCreature17' | 'scry17' | 'surveil17'
  /** Ondata 18. */
  | 'tempt21' | 'unblkYou23' | 'plotted23' | 'phaseIn23' | 'anyAttack21' | 'atkEach22' | 'prolif22' | 'roll22' | 'crDealt22' | 'enchDmgP22' | 'ctrOn21' | 'gyEnter21' | 'oppDisc21' | 'selfDisc21' | 'enchBlocked21' | 'evolves21' | 'energy21'
  | 'crime18' | 'graveLeave18' | 'eachEnd18' | 'oppEnd18' | 'targeted18' | 'attacksYou18' | 'yourBlocked18' | 'unblocked18' | 'dungeonDone18' | 'dmgAnyCr18' | 'enchDealt18' | 'dmgPw18' | 'explores18' | 'connives24' | 'ctrNth24' | 'anyBlocks18' | 'enchBlocks18' | 'anyFaceUp18';

/** Per gli eventi su altri oggetti: di chi devono essere e se contano anche questo permanente. */
export interface TriggerFilter {
  /** Ondata 10: solo oggetti del tipo di creatura scelto per questo permanente. */
  chosenType10?: boolean;
  /** 'you' = tuoi, 'any' = di chiunque, 'opponent' = di un avversario. */
  whose: 'you' | 'any' | 'opponent';
  /** "another": non questo permanente. */
  other?: boolean;
  /** Danno da combattimento: solo a un avversario di chi controlla questo permanente (Edric). */
  hitsOpp?: boolean;
  /** Per 'cast': tipo di magia (creature, noncreature, instant or sorcery, artifact, enchantment). */
  spell?: string;
  /** Per creature: anche le pedine contano (sempre vero, per ora). */
  nontoken?: boolean;
  /** Sottotipo richiesto (una Montagna, un Elfo). */
  subtype?: string;
  /** Forza minima della creatura che entra. */
  powerMin?: number;
  /** Ondata 10: forza massima della creatura che entra. */
  powerMax10?: number;
  /** Ondata 11: prima magia non creatura del turno; non la prima pescata nella fase di acquisizione; N-esima pescata; più terre di te; parola chiave; creatura modificata; nessun mana speso; non nel suo turno. */
  first11?: boolean;
  exceptFirst11?: boolean;
  nth11?: number;
  moreLands11?: boolean;
  kw11?: string;
  modified11?: boolean;
  noMana11?: boolean;
  notTheirTurn11?: boolean;
  /** Ondata 9: forza / valore di mana massimi, colore, una volta per turno, seconda magia del turno. */
  powerMax?: number;
  mvMax?: number;
  color?: string;
  once?: boolean;
  /** Ondata 23: "one or more": una volta per gruppo di eventi simultanei. */
  batch23?: boolean;
  second?: boolean;
  first21?: boolean;
  /** Ondata 16. */
  w16?: Watch16;
  /** Ondata 28: un evento del registro del turno (mechanics/turn-log.ts). */
  k28?: K28;
  /** Ondata 27: solo se entra TAPpato (o STAPpato). */
  tap27?: 'tapped' | 'untapped';
}

export interface Trigger {
  /** Ondata 24: "When ~ dies or is put into exile from the battlefield": scatta anche se esiliata dal campo. */
  ex24?: boolean;
  /** Ondata 24: "When the fifth plan counter is put on ~" = 'plan|5'. */
  nth24?: string;
  event: TriggerEvent;
  filter?: TriggerFilter;
  effects: Effect[];
  /** Testo originale dell'abilità (normalizzato). */
  text: string;
  /** false se il motore riconosce quando si innesca ma non sa ancora cosa fa. */
  supported: boolean;
  /** "…, if it was kicked, …": solo se è stata lanciata con il kicker. */
  ifKicked?: boolean;
  /** Abilità modale ("choose one —"): scelta quando si risolve. */
  modal?: Modal;
  /** Solo da questa soglia in su. */
  gate?: Gate;
  /** Saga: il capitolo di questa abilità. */
  chapter?: number;
  /** "…attacks while saddled". */
  ifSaddled?: boolean;
  /** Ondata 9: condizione "if …" controllata quando si innesca. */
  gate9?: string;
  /** Ondata 16: si innesca una sola volta per turno. */
  once16?: boolean;
}

/** Magia o abilità modale: i modi e le combinazioni che si possono scegliere. */
export interface Modal {
  modes: Effect[][];
  /** Ogni scelta possibile: gli indici dei modi (es. "one or both": [0], [1], [0,1]). */
  choices: number[][];
  /** Ondata 23: "choose one that hasn't been chosen [this turn]". */
  un23?: 'game' | 'turn';
}

export type EntersTappedUnless =
  | { kind: 'otherLandsAtLeast'; n: number }
  | { kind: 'otherLandsAtMost'; n: number }
  | { kind: 'basicLandsAtLeast'; n: number }
  | { kind: 'controlLandType'; types: string[] }
  | { kind: 'payLife'; n: number }
  /** Ondata 10: nei primi tre turni del giocatore. */
  | { kind: 'earlyTurns' }
  /** Ondata 10: puoi rivelare una carta di quei tipi dalla mano. */
  | { kind: 'revealType'; types: string[] }
  /** Ondata 11: controlli N o più altre terre di quel tipo; controlli una creatura leggendaria. */
  | { kind: 'landTypeCount'; type: string; n: number }
  | { kind: 'legendaryCreature' }
  /** Ondata 14: controlli un permanente di quel tipo. */
  | { kind: 'controlType14'; type: string }
  /** Ondata 15: un avversario controlla N o più terre. */
  | { kind: 'oppLands15'; n: number }
  /** Ondata 12: un giocatore ha N o meno punti vita. */
  | { kind: 'lowLife'; n: number }
  | { kind: 'spec21'; spec: string }
  | { kind: 'never' };

export function effectNeedsTarget(e: Effect): boolean {
  if (e.kind === 'stun') return !e.same;
  if (e.kind === 'chooseDiscard') return true;
  if (e.kind === 'c9') return !!e.target;
  if (e.kind === 'counterSpecial') return true;
  if ('same' in e && e.same) return false;
  if (e.kind === 'pump') return !!e.target;
  if (e.kind === 'counters') return e.on === 'target';
  if (e.kind === 'fight') return true;
  if (e.kind === 'edict') return e.who === 'target';
  if (e.kind === 'custom') return CUSTOM_TARGETS[e.id] !== undefined;
  if (e.kind === 'exileUntil' || e.kind === 'attachPlayer') return true;
  if (e.kind === 'playerDraw' || e.kind === 'playerMill') return e.who !== 'each';
  if (e.kind === 'playerDiscard') return e.who === 'target' || e.who === 'opponent';
  return e.kind === 'counter' || e.kind === 'damage' || e.kind === 'threaten' || e.kind === 'prevent' || e.kind === 'destroy' || e.kind === 'exile' || e.kind === 'bounce' || e.kind === 'attach' || e.kind === 'tap' || e.kind === 'untap';
}

export interface CardScript {
  keywords: Set<Keyword>;
  manaAbilities: ManaAbility[];
  entersTapped: boolean;
  /** Effetti di istantanei e stregonerie. */
  spellEffects: Effect[];
  /** "Quando … entra" (solo gli effetti riconosciuti, per comodità). */
  etbEffects: Effect[];
  /** Abilità innescate, anche quelle non ancora eseguibili (per mostrarle in pila). */
  triggers: Trigger[];
  /** "Entra tappata a meno che…" */
  entersTappedUnless?: EntersTappedUnless;
  /** Terre "dolorose": perdono 1 punto vita quando producono mana colorato. */
  painLand?: boolean;
  /** Abilità attivate (non di mana). */
  activated: ActivatedAbility[];
  /** Se è un Equipaggiamento o un'Aura: cosa dà alla creatura. */
  equipBonus?: EquipBonus;
  /** Aura: cosa può incantare. */
  enchant?: PermanentFilter;
  /** "Enchant player" (Maledizioni). */
  enchantPlayer?: boolean;
  /** Sfruttare: entrando può sacrificare una creatura. */
  exploit?: boolean;
  /** Scegliere un lavoro: crea un Eroe 1/1 e gli si attacca. */
  jobSelect?: boolean;
  disturb?: string;
  entwine?: string;
  escape?: { cost: string; n: number };
  foretell?: string;
  ninjutsu?: string;
  /** Armatura umbra: l'Aura si distrugge al posto della creatura. */
  umbra?: boolean;
  /** Scatenare. */
  unleash?: boolean;
  /** Effetti statici sulle tue creature. */
  anthems: Anthem[];
  /** Magie modali ("Choose one —"): un elenco di effetti per ogni modo. */
  modes?: Effect[][];
  /** Combinazioni di modi ammesse (indici in `modes`). */
  modeChoices?: number[][];
  /** Ondata 21: "Cast ~ only during combat / if …". */
  castOnly21?: string;
  /** Ondata 21: Escalation, costo in più per ogni modo oltre il primo. */
  escalate21?: string;
  statics: SelfStatics;
  /** Ondata 21: "Enchanted land is an Island". */
  encLand21?: string;
  /** Ondata 21: "Nonbasic lands are Mountains", "All Mountains are Plains". */
  ltAll21?: { spec: string; t: string };
  /** Ondata 21: "~ enters with two depletion counters on it". */
  entCtr21?: { k: string; n: number; hand?: boolean }[];
  /** Ondata 21: "~ doesn't untap during your untap step if it has a depletion counter on it". */
  noUntapCtr21?: string;
  /** Ondata 21: "Activated abilities of artifacts can't be activated" (spec, solo avversari, anche mana). */
  noAct21?: { spec: string; opp?: boolean; mana: boolean };
  /** Ondata 23: "~ is all colors". */
  allCol23?: boolean;
  /** Ondata 23: Assedi di Tarkir ("As ~ enters, choose Khans or Dragons" + righe "• Khans — …"). */
  siege23?: string[];
  /** Ondata 21: "As ~ enters, choose a [nonland] card name". */
  chooseName21?: string;
  /** Ondata 21: le magie con il nome scelto non si possono lanciare ('all' o 'opp'). */
  noCastName21?: string;
  /** Ondata 21: "Your opponents can't gain life". */
  oppNoGain21?: boolean;
  noMaxAll21?: boolean;
  /** Ondata 21: "assigns combat damage equal to its toughness rather than its power". */
  tDmg21?: 'you' | 'all' | 'tgp' | 'self' | 'ench' | 'yourTurn' | 'def';
  /** Ondata 21: Torpor Orb. */
  torpor21?: boolean;
  /** Ondata 21: "If ~ would die, exile it instead". */
  dieEx21?: boolean;
  crewPlus21?: number;
  crewTgh21?: boolean;
  oppDieEx21?: 'opp' | 'oppNt' | 'other';
  /** Ondata 21: "If a creature dealt damage by ~ this turn would die, exile it instead". */
  dmgEx21?: boolean;
  /** Ondata 20: ogni giocatore non può lanciare più di una magia per turno. */
  oneSpell20?: boolean;
  /** Ondata 20: limite di carte in mano ridotto. */
  handRed20?: { who: 'you' | 'opp'; n: number };
  /** Ondata 21: "You can't cast creature spells". */
  noCast21?: string;
  /** Ondata 20: punti vita da pagare in più col flashback. */
  fbLife20?: number;
  /** Flashback: costo per lanciarla dal cimitero. */
  flashback?: string;
  /** Kicker: costo aggiuntivo facoltativo, ed effetti in più (o al posto) se pagato. */
  kicker?: string;
  kickedEffects?: Effect[];
  kickedReplaces?: boolean;
  /** Patteggiare: sacrificare un artefatto, un incantesimo o una pedina (vale come "kicker"). */
  bargain?: boolean;
  /** Ondata 21: cosa si sacrifica per il kicker ("Kicker—Sacrifice a land"). */
  bargainSpec21?: string;
  /** Ondata 21: costo aggiuntivo facoltativo "reveal a Dragon card from your hand" / "behold a Dragon" (non si sacrifica nulla). */
  bargainKind21?: 'reveal' | 'behold';
  /** Conferire: si lancia come Aura su una creatura. */
  bestow?: string;
  /** Curvatura: costo alternativo, va in esilio a fine turno e si rilancia più avanti. */
  warp?: string;
  /** Lampo di guerra: rapidità, pesca quando muore, si sacrifica a fine turno. */
  blitz?: string;
  /** Prole: costo aggiuntivo, una copia pedina 1/1 quando entra. */
  offspring?: string;
  /** Vittima N: sacrifica una creatura con forza N o più per copiare la magia. */
  casualty?: number;
  /** Ondata 23: Dimostrare (copia per te e per un avversario a scelta). */
  demo23?: boolean;
  /** Ondata 23: Epico. */
  epic23?: boolean;
  /** Spree: costo di ogni modo. */
  modeCosts?: string[];
  /** "Choose one. If you control a commander… choose both instead." */
  modesBothIfCommander?: boolean;
  /** Ondata 21: "Choose one. If COND, [you may] choose both instead." (codice della condizione). */
  modesBoth21?: string;
  /** Entra preparata: si può lanciare una copia della magia sul retro. */
  prepare?: boolean;
  /** Trasmutare: dalla mano, cerca una carta con lo stesso valore di mana. */
  transmute?: string;
  /** Riconfigurare: Equipaggiamento creatura. */
  reconfigure?: string;
  /** Estorsione. */
  extort?: boolean;
  /** Costo aggiuntivo: cosa sacrificare (se non è una creatura qualsiasi). */
  sacrificeFilter?: string;
  convoke?: boolean;
  /** Affinità per artefatti: costa {1} in meno per ogni artefatto che controlli. */
  affinityArtifacts?: boolean;
  /** Ondata 21: "Affinity for creatures/enchantments/Equipment…". */
  affin21?: string;
  /** Costo aggiuntivo: sacrificare una creatura. */
  sacrificeCreature?: boolean;
  /** Protezione dai colori indicati. */
  protection?: Color[];
  /** Non può essere neutralizzata. */
  uncounterable?: boolean;
  /** Ondata 10: costo alternativo (Sovraccarico, Force of Will, Snuff Out…). */
  alt10?: Alt10;
  /** Ondata 10: X si paga in punti vita (Toxic Deluge). */
  xLife?: boolean;
  /** Ondata 23: "As an additional cost to cast ~, discard X cards [at random]" (1 = a scelta, 2 = a caso). */
  xDisc23?: number;
  /** Ondata 23: costa {N} in meno se patteggiata. */
  bargDisc23?: number;
  /** Ondata 23: costo aggiuntivo "waterbend {N}" (si può pagare TAPpando artefatti e creature). */
  wb23?: boolean;
  wbAdd23?: number;
  /** Ondata 10: entra come copia (Phyrexian Metamorph, Spark Double, Sculpting Steel, Mockingbird). */
  clone10?: { from: 'artifactOrCreature' | 'creatureOrPwYou' | 'artifact' | 'creatureMv' | 'creatureAny' | 'land' | 'spec19'; extra?: 'artifact' | 'counter' | 'bird' | 'hasteEot' | 'tapped'; spec?: string; ctl?: 'you' | 'opp'; add?: string; notLegend?: boolean; kws?: string[]; ctr?: number; pt?: [number, number]; keepName?: boolean; txt20?: string; x29?: import('./mechanics/w29-statics-enter.ts').Clone29 };
  /** Ondata 11: regole varie (vedi X11). */
  x11?: X11;
  /** "Esilia ~": la magia va in esilio invece che nel cimitero. */
  selfExile?: boolean;
  /** Ondata 10: Mox Diamond (scarta una terra o va nel cimitero). */
  moxDiamond10?: boolean;
  /** Ondata 10: dopo la risoluzione si mescola nel grimorio (Green Sun's Zenith). */
  shuffleSelf10?: boolean;
  /** Scavare: carte esiliate dal cimitero pagano il generico. */
  delve?: boolean;
  /** Improvvisare: artefatti TAPpati pagano il generico. */
  improvise?: boolean;
  /** Evocare: costo alternativo, si sacrifica quando entra. */
  evoke?: string;
  /** Cascata (quante volte). */
  cascade?: number;
  ripple21?: number;
  /** Ripresa: dalla mano, si esilia e si rilancia al tuo prossimo mantenimento. */
  rebound?: boolean;
  /** Dissotterrare: costo per riportarla dal cimitero per un turno. */
  unearth?: string;
  /** Arma vivente: entra con un Germe 0/0 a cui si attacca. */
  livingWeapon?: boolean;
  /** Licantropi: si trasforma al mantenimento se nessuno ha lanciato magie (toNight) o se qualcuno ne ha lanciate due (toDay). */
  werewolf?: 'toNight' | 'toDay';
  /** Giorno/notte: fronte di giorno, retro di notte. */
  daybound?: boolean;
  /** Ondata 14: "whenever day becomes night or night becomes day". */
  dayChange14?: Effect[];
  /** Ondata 14: Infestare, l'effetto quando muore la creatura infestata. */
  hauntDies14?: Effect[];
  nightbound?: boolean;
  madness?: string;
  storm?: boolean;
  suspend?: { n: number; cost: string };
  plot?: string;
  leyline?: boolean;
  /** Costo aggiuntivo: scarta N carte. */
  discardCost?: number;
  /** "{…}: Return ~ from your graveyard to your hand." */
  graveReturn?: { cost: string; sorcery: boolean; battlefield?: boolean; req23?: string; untapped23?: boolean; disc22?: number; eternalize11?: boolean; encore12?: boolean; sac24?: string[]; embalm14?: boolean; scavenge15?: boolean; effects15?: Effect[]; /** Ondata 28: costi non di mana (tappa, esilia dal cimitero, sacrificane due). */ pay28?: Cost17[]; /** Ondata 30: le abilità dalla mano o dal cimitero stanno in `x11.zone30`. */ z30?: boolean };
  /** Ondata 9: costo ridotto della carta stessa ("costs {1} less for each creature on the battlefield"). */
  selfCost?: string;
  /** "If you control a commander, you may cast ~ without paying its mana cost". */
  freeCommander?: boolean;
  /** Canalizzare (e simili): si attiva dalla mano scartando/mettendo la carta. */
  channel?: { cost: string; effects: Effect[]; legendDiscount?: boolean; exile11?: boolean; sorcery17?: boolean; /** Ondata 28, Previsione: si rivela soltanto, una volta per turno, nel tuo mantenimento. */ forecast28?: boolean; pay28?: Cost17[]; /** Ondata 30: le abilità dalla mano o dal cimitero stanno in `x11.zone30`. */ z30?: boolean };
  dash?: string;
  retrace?: boolean;
  /** "Start your engines!" (velocità). */
  engines?: boolean;
  /** "Mentre entra, scegli un tipo di creatura / un colore." */
  chooseType?: boolean;
  chooseColor?: boolean;
  /** Saga: il capitolo finale. */
  sagaFinal?: number;
  /** Sezioni a soglia (Stazione, Level up, Classi). */
  tiers?: Tier[];
  /** Stazione: diventa una creatura artefatto da N segnalini carica. */
  station?: { creatureAt: number };
  /** Livelli: segnalini livello (Level up) o livello della Classe. */
  levelKind?: 'level' | 'class';
  /** Morph/Megamorph/Camuffare: costo per girarla a faccia in su. */
  morph?: { mana: string; mega?: boolean };
  echo?: string;
  cumulativeUpkeep?: string;
  /** Ondata 21: "Cumulative upkeep—Pay N life". */
  cumLife21?: number;
  /** "All'inizio del tuo mantenimento, sacrifica ~ a meno che non paghi {…}." */
  upkeepUnless?: string;
  buyback?: string;
  /** Ciclo: costo in mana; `landcycling`: cerca una base invece di pescare. */
  cycling?: { mana: string; landcycling?: boolean };
  /** Righe che il motore non sa ancora eseguire. */
  unsupported: string[];
  /** Tutte le righe sono supportate. */
  fullySupported: boolean;
  /** Costo con X: quante X (la X si sceglie al lancio). */
  hasX: boolean;
  xCount: number;
}

const COST = '(?:\\{(?:\\d+|[WUBRGC]|[WUBRG]/P|2/[WUBRG]|[WUBRG]/[WUBRG])\\})+';

const BASIC_TYPES: Record<string, Color> = { Plains: 'W', Island: 'U', Swamp: 'B', Mountain: 'R', Forest: 'G' };

/** Testo normalizzato: nome della carta e "this creature/spell…" diventano "~", niente testo di richiamo. */
export function normalizeText(card: Card, text: string, faceName?: string): string[] {
  const legend = /\bLegendary\b/.test(card.typeLine);
  const names = [card.name, faceName, card.name.split(' // ')[0], card.name.split(',')[0], legend && / of (?:the )?/.test(card.name) && card.name.split(' of ')[0].length >= 4 && card.name.split(' of ')[0]].filter(Boolean) as string[];
  // "(pedina)" fa parte del nome delle pedine, non è testo di richiamo.
  let t = text.replace(/\((?!pedina\))[^)]*\)/g, '').replace(/ deals combat damage to a player or battle\b/g, ' deals combat damage to a player').replace(/ deal combat damage to a player or battle\b/g, ' deal combat damage to a player');
  // Ondata 29: in un'abilità concessa (tra virgolette) il nome è questa carta, "this creature" è chi la riceve.
  if (W29 && areaOn29('statics')) t = t.replace(/"[^"]*"/g, (q) => names.sort((a, b) => b.length - a.length).reduce((x, n) => x.split(n).join('Ξ'), q));
  for (const n of names.sort((a, b) => b.length - a.length)) t = t.split(n).join('~');
  // Ondata 23: nomi plurali ("Dark Leo & Shredder deal combat damage", "Bebop & Rocksteady attack or block").
  t = t.replace(/(?<!\b(?:[Hh]ave|[Hh]as|had|make|makes|let|lets|could|would|can|can't|may|must|might|to) )~ deal (combat )?damage\b/g, '~ deals $1damage').replace(/(?<!\b(?:[Hh]ave|[Hh]as|had|make|makes|let|lets|could|would|can|can't|may|must|might|to) )~ attack or block\b/g, '~ attacks or blocks').replace(/(?<!\b(?:[Hh]ave|[Hh]as|had|make|makes|let|lets|could|would|can|can't|may|must|might|to) )~ attack\b(?! or)/g, '~ attacks').replace(/(?<!\b(?:[Hh]ave|[Hh]as|had|make|makes|let|lets|could|would|can|can't|may|must|might|to) )~ enter\b/g, '~ enters').replace(/(?<!\b(?:[Hh]ave|[Hh]as|had|make|makes|let|lets|could|would|can|can't|may|must|might|to) )~ die\b/g, '~ dies');
  // Ondata 23: Two-Headed Giant: in Commander la "squadra" sei solo tu.
  t = t.replace(/\byour team controls\b/g, 'you control').replace(/\beach player on your team\b/g, 'you').replace(/\beach of your teammates\b/g, 'you');
  // Ondata 22: le leggende chiamate col solo primo nome ("Zurgo attacks", "Acererak the Archlich" -> "Acererak").
  if (legend && /\bCreature\b|\bPlaneswalker\b/.test(card.typeLine)) {
    const fw = card.name.split(' // ')[0].split(/[ ,]/)[0];
    const subs = (card.typeLine.split(' — ')[1] ?? '').split(' ');
    if (fw.length >= 3 && /^[A-Z][a-zà-ÿ'-]+$/.test(fw) && fw !== card.name && !subs.includes(fw) && !subs.includes(fw.replace(/s$/, '')) && !/^(The|General|King|Queen|Captain|Lady|Lord|Sir|Old|Grand|High|Elder|Ancient|Dark|Black|White|Red|Green|Blue|Mother|Father|Doctor|Professor|Agent|Commander|Prince|Princess|Saint|Mister|Master|Baron|Count|Duke|Emperor|Empress|Admiral|Chief|Sister|Brother|Uncle|Aunt|Grandmother|Grandfather|Avatar|God|Death|Time|War|Fire|Water|Night|Day|Iron|Stone|Golden|Silver|Great|Little|Big|First|Last|Young|Wise|Mad|Lost|Kind|Blind)$/.test(fw)) t = t.replace(new RegExp(`\\b${fw}\\b(?!['’]s? [A-Z])`, 'g'), '~');
  }
  // Ondata 22: i pronomi delle leggende ("He deals 2 damage", "put a +1/+1 counter on her", "his power").
  if (legend && /\bCreature\b|\bPlaneswalker\b/.test(card.typeLine) && /\b(?:[Hh]e|[Ss]he|him|his|her)\b/.test(t)) {
    t = t.replace(/\b([Hh])e's\b|\b([Ss])he's\b/g, (_x, a, b2) => ((a ?? b2) === (a ?? b2).toUpperCase() ? "It's" : "it's"))
      .replace(/\b(?:his|her) (owner|controller|other)\b/g, 'its $1')
      .replace(/\b(?:His|Her) (owner|controller|other)\b/g, 'Its $1')
      .replace(/\b(?:him|her)(?=[.,;:"]|$| (?:to|from|and|until|this|with|on|in|into|under|transformed|onto|at|if|for|as|unless|instead|or)\b)/gm, '~')
      .replace(/\b(?:his|her)\b(?= [a-z+{0-9])/g, "~'s")
      .replace(/\b(?:He|She|he|she)\b(?= [a-z])/g, '~');
  }
  t = t.replace(/\bthis (creature|artifact|enchantment|land|permanent|spell|planeswalker|card|aura|equipment|vehicle|class|spacecraft|saga|battle|siege|room|case|background|role|token|food|clue|treasure|attraction|contraption|fortification|curse|shrine|mount|ship|plan|sphere|shard|rune|cartouche|trap|lesson|adventure|omen|emblem)\b/gi, '~');
  // Spazi prima della punteggiatura lasciati dal testo di richiamo tolto ("you get {E}{E} (…).").
  t = t.replace(/ +([.,])/g, '$1');
  // Ondata 23: "If a land card is revealed this way," = "If it's a land card,".
  t = t.replace(/\bIf an? ([a-z]+) card is revealed this way, /g, "If it's a $1 card, ");
  // Vecchia formulazione di Soglia.
  t = t.replace(/([Aa]s long as) there are seven or more cards in your graveyard/g, '$1 seven or more cards are in your graveyard');
  // Ondata 15: Teamwork funziona come un kicker ("se è stata lanciata usando teamwork").
  t = t.replace(/ was cast using teamwork\b/g, ' was kicked');
  return t
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
}

function parseManaSymbols(s: string): ManaSymbol[][] | undefined {
  // "{G}", "{C}{C}", "{G}{U}"
  const syms = s.match(/\{([WUBRGC])\}/g);
  if (!syms || syms.join('') !== s.replace(/\s/g, '')) return undefined;
  return syms.map((x) => [x[1] as ManaSymbol]);
}

/** Riconosce "{T}: Add …" e "{1}, {T}: Add …". */
function parseManaAbility(line: string): ManaAbility | undefined {
  const m = /^(?:\{(\d+)\}, )?\{T\}(, Sacrifice ~)?: Add (.+?)\.?$/.exec(line);
  if (!m) return undefined;
  const genericCost = m[1] ? Number(m[1]) : 0;
  const what = m[3].trim();
  const ab = parseManaWhat(what, genericCost);
  if (ab && m[2]) ab.sacrifice = true;
  return ab;
}

function parseManaWhat(what: string, genericCost: number): ManaAbility | undefined {
  const fixed = parseManaSymbols(what);
  if (fixed) return { genericCost, produces: fixed };
  const or = /^\{([WUBRGC])\} or \{([WUBRGC])\}$/.exec(what) ?? /^\{([WUBRGC])\}, \{([WUBRGC])\}, or \{([WUBRGC])\}$/.exec(what);
  if (or) return { genericCost, produces: [or.slice(1).filter(Boolean) as ManaSymbol[]] };
  const any = /^(one|two|three) mana of any (?:one )?color$/i.exec(what);
  if (any) return { genericCost, produces: Array.from({ length: num(any[1]) }, () => [...COLORS]) };
  if (/^one mana of the chosen color$/i.test(what)) return { genericCost, produces: [[...COLORS]], chosenColor: true };
  if (/^one mana of any color in your commander's color identity$/i.test(what)) {
    return { genericCost, produces: [[...COLORS]], commanderIdentity: true };
  }
  if (/^one mana of any (color|type) that a land an opponent controls could produce$/i.test(what)) {
    return { genericCost, produces: [[...COLORS]], opponentLands: true };
  }
  if (/^one mana of any (color|type) that a land you control could produce$/i.test(what)) {
    return { genericCost, produces: [[...COLORS]], ownLands: true };
  }
  return undefined;
}

/** Un filtro di permanenti scritto a parole, scomposto. */
export interface FilterSpec {
  /** Ondata 29: condizioni registrate con defineFilter. */
  f29?: F29[];
  /** Ondata 29: prova in più scritta in mechanics/w29-triggers-lib.ts. */
  fn29?: string;
  /** Ondata 28: forza minore di quella della fonte; forza o costituzione N o meno/più; nome diverso o uguale a quello della fonte. */
  lt28?: 'power' | 'toughness';
  pt28?: { n: number; up: boolean };
  nm28?: 'not' | 'same';
  /** Ondata 19: alternative di tipi e sottotipi ("Treefolk or Forest", "creature or Vehicle"). */
  alts19?: string[];
  /** Ondata 19: a faccia in giù. */
  faceDown19?: boolean;
  /** Ondata 19: con almeno un segnalino di questo tipo. */
  ctr19?: string;
  /** Ondata 19: almeno uno di questi colori ("white or blue creature"). */
  colors19?: string[];
  /** Ondata 10: le terre devono essere non base. */
  nonbasic10?: boolean;
  types: string[];
  /** Tipi esclusi ("nonland", "nonblack" è un colore). */
  notTypes: string[];
  subtype?: string;
  notSubtype?: string;
  notColor?: string;
  colored?: boolean;
  who?: 'you' | 'opponent' | 'notYou' | 'defending17';
  /** Ondata 17: ha subito danno in questo turno. */
  damaged17?: boolean;
  /** Ondata 22: "with power less than or equal to <quantità>" (c19:…). */
  powLe22?: string;
  ent22?: boolean;
  dmg22?: string;
  /** Ondata 22: descrizione per castSpec16 quando i campi non bastano. */
  cs22?: string;
  /** Ondata 22: "you own". */
  own22?: boolean;
  toughMin17?: number;
  toughMax17?: number;
  mvMin?: number;
  mvMax?: number;
  powerMin?: number;
  powerMax?: number;
  tapped?: boolean;
  flyingCreature?: boolean;
  other?: boolean;
  legendary?: boolean;
  /** Colore richiesto ("blue permanent"). */
  color?: string;
  /** Non pedina. */
  nontoken?: boolean;
  /** Solo pedine. */
  token?: boolean;
  /** Ondata 20: solo i comandanti. */
  commander20?: boolean;
  /** "noncreature artifact or noncreature enchantment". */
  noncreature?: boolean;
  /** Ondata 15: attaccante / bloccante; con o senza un'abilità; STAPpato. */
  combat15?: 'attacking' | 'blocking' | 'either';
  kw15?: string;
  noKw15?: string;
  untapped15?: boolean;
}

const LAND_SUBTYPES = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Desert', 'Gate', 'Cave', 'Town', 'Sphere', 'Planet', 'Locus'];
const SPEC_CACHE = new Map<string, FilterSpec | null>();
const PERM_TYPES = ['creature', 'artifact', 'enchantment', 'planeswalker', 'land', 'permanent', 'battle'];

/** "artifact, enchantment, or creature with flying", "creature an opponent controls with mana value 3 or greater", "non-Zombie creature"… */
export function filterSpec(f: string): FilterSpec | undefined {
  if (f.startsWith('28|')) return filterSpec28(f);
  if (f.startsWith('29|') || f.startsWith('31|') || f.startsWith('32|')) return filterSpec29(f);
  if (f.startsWith('30|')) return { types: ['permanent'], notTypes: [], fn29: f };
  const hit = SPEC_CACHE.get(f);
  if (hit !== undefined) return hit ?? undefined;
  return filterSpec0(f);
}
/** Sottotipi di artefatto, incantesimo e battaglia: il permanente può non essere una creatura. */
const NONCRE_SUB = new Set('Equipment Aura Vehicle Saga Shrine Class Background Room Curse Case Cartouche Rune Role Shard Food Treasure Clue Blood Map Powerstone Gold Junk Fortification Contraption Attraction Incubator Spacecraft Siege'.split(' '));
function filterSpec0(f: string): FilterSpec | undefined {
  const spec: FilterSpec = { types: [], notTypes: [] };
  let s = f.trim();
  let m: RegExpExecArray | null;
  const take = (re: RegExp, fn: (m: RegExpExecArray) => void) => {
    const x = re.exec(s);
    if (x) {
      fn(x);
      s = (s.slice(0, x.index) + s.slice(x.index + x[0].length)).trim();
    }
  };
  take(/ with mana value (\d+|X) or (greater|less)/, (x) => (x[2] === 'greater' ? (spec.mvMin = Number(x[1])) : (spec.mvMax = x[1] === 'X' ? X_N : Number(x[1]))));
  take(/ with mana value (\d+)$/, (x) => { spec.mvMin = Number(x[1]); spec.mvMax = Number(x[1]); });
  take(/ with power less than or equal to (.+)$/, (x) => { const c = cnt19(x[1]); if (c) spec.powLe22 = `c19:${JSON.stringify(c)}`; else spec.powLe22 = 'bad'; });
  take(/ with power (\d+|X) or (greater|less)$/, (x) => (x[2] === 'greater' ? (x[1] === 'X' ? (spec.powLe22 = 'bad') : (spec.powerMin = Number(x[1]))) : (spec.powerMax = x[1] === 'X' ? X_N : Number(x[1]))));
  take(/ that entered (?:the battlefield )?this turn$/, () => (spec.ent22 = true));
  take(/ that dealt damage to you this turn$/, () => (spec.dmg22 = 'you'));
  take(/ that dealt (?:combat )?damage this turn$/, () => (spec.dmg22 = 'any'));
  take(/ with toughness (\d+) or (greater|less)$/, (x) => (x[2] === 'greater' ? (spec.toughMin17 = Number(x[1])) : (spec.toughMax17 = Number(x[1]))));
  take(/ that's one or more colors$/, () => (spec.colored = true));
  take(/ other than ~$/, () => (spec.other = true));
  take(/ that was dealt damage this turn$/, () => (spec.damaged17 = true));
  take(/ defending player controls$/, () => (spec.who = 'defending17'));
  take(/ you own$/, () => (spec.own22 = true));
  take(/ (an opponent controls|your opponents control|you control|you don't control)$/, (x) => (spec.who = x[1] === 'you control' ? 'you' : x[1] === "you don't control" ? 'notYou' : 'opponent'));
  take(/,? or creature with flying$/, () => (spec.flyingCreature = true));
  take(/^(?:another|other) (?=(?:tapped|untapped|attacking|blocking) )/, () => (spec.other = true));
  take(/^tapped /, () => (spec.tapped = true));
  take(/^untapped /, () => (spec.untapped15 = true));
  take(/^(attacking or blocking|attacking|blocking) /, (x) => (spec.combat15 = x[1] === 'attacking' ? 'attacking' : x[1] === 'blocking' ? 'blocking' : 'either'));
  take(/ with (flying|trample|deathtouch|defender|reach|first strike|haste|lifelink|menace|vigilance|shadow|islandwalk|swampwalk|forestwalk|mountainwalk|plainswalk|horsemanship|fear|intimidate|double strike|indestructible|hexproof|infect|wither|flash|toxic)$/, (x) => (spec.kw15 = x[1]));
  take(/ without (flying|trample|deathtouch|defender|reach|first strike|haste|lifelink|menace|vigilance)$/, (x) => (spec.noKw15 = x[1]));
  take(/ with (?:an?|one or more) (\+1\/\+1|-1\/-1|[a-z]+) counters? on (?:it|them)$/, (x) => (spec.ctr19 = x[1]));
  take(/ (an opponent controls|your opponents control|you control|you don't control)$/, (x) => (spec.who = x[1] === 'you control' ? 'you' : x[1] === "you don't control" ? 'notYou' : 'opponent'));
  take(/ other than ~$/, () => (spec.other = true));
  if (/\bnonbasic land\b/.test(s)) {
    spec.nonbasic10 = true;
    s = s.replace(/\bnonbasic land\b/, 'land');
  }
  take(/^another /, () => (spec.other = true));
  take(/^other /, () => (spec.other = true));
  take(/^commander /, () => (spec.commander20 = true));
  take(/^legendary /, () => (spec.legendary = true));
  take(/^nontoken /, () => (spec.nontoken = true));
  take(/^token /, () => (spec.token = true));
  take(/ token$/, () => (spec.token = true));
  if (/^noncreature artifact or noncreature enchantment$/.test(s)) {
    spec.noncreature = true;
    s = 'artifact or enchantment';
  }
  if ((m = /^(white|blue|black|red|green),? (?:(white|blue|black|red|green),? )?(?:and\/)?or (white|blue|black|red|green) /.exec(s))) {
    const C: Record<string, string> = { black: 'B', white: 'W', blue: 'U', red: 'R', green: 'G' };
    spec.colors19 = [m[1], m[2], m[3]].filter(Boolean).map((c) => C[c]);
    s = s.slice(m[0].length);
  }
  if ((m = /^(white|blue|black|red|green) /.exec(s))) {
    spec.color = ({ black: 'B', white: 'W', blue: 'U', red: 'R', green: 'G' } as Record<string, string>)[m[1]];
    s = s.slice(m[0].length);
  }
  if ((m = /^non(black|white|blue|red|green) /.exec(s))) {
    spec.notColor = ({ black: 'B', white: 'W', blue: 'U', red: 'R', green: 'G' } as Record<string, string>)[m[1]];
    s = s.slice(m[0].length);
  }
  if ((m = /^non-?([A-Z][a-z]+) /.exec(s))) {
    spec.notSubtype = m[1];
    s = s.slice(m[0].length);
  }
  while ((m = /^non(land|creature|artifact|enchantment),? /.exec(s))) {
    spec.notTypes.push(m[1]);
    s = s.slice(m[0].length);
  }
  if (!spec.notColor && (m = /^non(black|white|blue|red|green) /.exec(s))) {
    spec.notColor = ({ black: 'B', white: 'W', blue: 'U', red: 'R', green: 'G' } as Record<string, string>)[m[1]];
    s = s.slice(m[0].length);
  }
  if (s === '' && spec.token) s = 'permanent';
  if ((m = /^face-down /.exec(s))) { spec.faceDown19 = true; s = s.slice(m[0].length); }
  if ((m = /^([A-Z][a-z]+)(?: creature)?$/.exec(s))) {
    spec.subtype = m[1];
    spec.types = LAND_SUBTYPES.includes(m[1]) ? ['land'] : ['creature'];
    // "Target Saga you control" non è una creatura: senza questo non c'era nessun bersaglio legale.
    if (NONCRE_SUB.has(m[1]) && !/ creature$/.test(s)) spec.types = ['permanent'];
    if (PERM_TYPES.includes(m[1].toLowerCase())) return SPEC_CACHE.set(f, null), undefined;
  } else {
    const parts = s.split(/,? (?:or|and\/or) |, /).map((x) => x.trim()).filter(Boolean);
    const alt = (p: string) => PERM_TYPES.includes(p) || /^[A-Z][a-z]+$/.test(p) || /^(artifact|enchantment|legendary|snow) (creature|land|artifact|enchantment)$/.test(p);
    if (parts.length && parts.every(alt) && !parts.every((p) => PERM_TYPES.includes(p))) {
      spec.types = ['permanent'];
      spec.alts19 = parts;
    } else {
      if (!parts.length || !parts.every((p) => PERM_TYPES.includes(p))) {
        // Ondata 22: aggettivi che il confronto a parole conosce ("nonlegendary creature", "multicolored permanent", "basic land").
        if (!/\b(card|spell|cards|spells)\b/.test(s) && parts.every((p) => /\b(creature|artifact|enchantment|land|planeswalker|permanent|battle)\b/.test(p)) && spec16Ok(s)) { spec.types = ['permanent']; spec.cs22 = s; }
        else return SPEC_CACHE.set(f, null), undefined;
      } else spec.types = parts;
    }
  }
  if (spec.flyingCreature) spec.types.push('creature');
  if (spec.powLe22 === 'bad') return SPEC_CACHE.set(f, null), undefined;
  SPEC_CACHE.set(f, spec);
  return spec;
}

/** Un numero che dipende dal gioco ("for each creature you control", "equal to the number of lands you control"). */
export function countSpecOk(c: string): boolean {
  if (c.startsWith('c17:')) return true;
  return /^(?:the number of )?(?:(?:green|white|blue|black|red) )?(creatures?|lands?|artifacts?|planeswalkers?|[A-Z][a-z]+s?) you control$/.test(c) || /^(?:the number of )?(creature|instant and sorcery|land|artifact)? ?cards in your (graveyard|hand)$/.test(c) || c === 'your life total' || c === 'the greatest power among creatures you control';
}

export function filterFrom(s: string): PermanentFilter | undefined {
  const r = filterFrom0(s);
  if (r || !W28) return r;
  if (filterSpec28(`28|${s}`)) return `28|${s}` as PermanentFilter;
  if (!W29) return undefined;
  if (areaOn29('activated') && filterSpec29(`29|${s}`)) return `29|${s}` as PermanentFilter;
  const t = areaOn29('triggers') ? (readTarget29(s, filterFrom) as PermanentFilter | undefined) : undefined;
  // Ondata 30: il prefisso `31|` usa anche le regole di filtro dei moduli `w30-*`.
  return t ?? (wave30() && filterSpec29(`31|${s}`) ? (`31|${s}` as PermanentFilter) : wave31() && filterSpec29(`32|${s}`) ? (`32|${s}` as PermanentFilter) : undefined);
}
const SPEC29 = new Map<string, FilterSpec | null>();
function filterSpec29(f: string): FilterSpec | undefined {
  const hit = SPEC29.get(f);
  if (hit !== undefined) return hit ?? undefined;
  const x = readFilter29(f.slice(3), /^3[12]\|/.test(f), f.startsWith('32|'));
  const base = x && filterSpec(x.rest);
  const r = x && base ? { ...base, f29: x.f29 } : undefined;
  SPEC29.set(f, r ?? null);
  return r;
}
function filterFrom0(s: string): PermanentFilter | undefined {
  const t0 = s.trim();
  if (!filterMap(t0.toLowerCase()) && filterSpec(t0)) return t0;
  return filterMap(t0.toLowerCase());
}

function filterMap(t: string): PermanentFilter | undefined {
  const map: Record<string, PermanentFilter> = {
    creature: 'creature',
    'nonblack creature': 'nonblack creature',
    artifact: 'artifact',
    enchantment: 'enchantment',
    'artifact or enchantment': 'artifact or enchantment',
    'artifact or creature': 'artifact or creature',
    'creature or planeswalker': 'creature or planeswalker',
    planeswalker: 'planeswalker',
    'nonland permanent': 'nonland permanent',
    permanent: 'permanent',
    land: 'land',
    'creature you control': 'creature you control',
  };
  return map[t];
}

/** Una frase di effetto ("Draw two cards.", "Destroy target creature." …). */
export function parseEffectSentence(sentence: string): Effect[] | undefined {
  // La stessa frase viene riletta molte volte mentre si provano i modi di dividere una riga: si ricorda il risultato.
  // La chiave contiene tutto ciò da cui dipende la lettura (profondità di ricorsione e carta in esame).
  const c = CUR16;
  const key = `${pass28()}${key29()}${sentence}\u0001${DEPTH18},${COND22_DEPTH},${SPECT19},${SPLIT19},${QG19},${EACH19}\u0001${c ? `${frontTypeLine(c)}|${c.name}|${c.manaCost}|${c.cmc}|${c.power}|${c.toughness}` : ''}`;
  if (SENT_MEMO.has(key)) {
    const hit = SENT_MEMO.get(key);
    return hit && structuredClone(hit);
  }
  const gen = MEMO_GEN;
  const r = (W29 ? parseFirst29(sentence.trim().replace(/\.$/, '')) : undefined) ?? parseEffectSentenceRaw(sentence) ?? parseLastSentence(sentence.trim().replace(/\.$/, '')) ?? (W29 ? parseSentence29(sentence.trim().replace(/\.$/, '')) : undefined);
  if (gen === MEMO_GEN) {
    try {
      if (SENT_MEMO.size > 50000) SENT_MEMO.clear();
      SENT_MEMO.set(key, r && structuredClone(r));
    } catch {
      // Un risultato che non si può copiare non si ricorda.
    }
  }
  return r;
}
const SENT_MEMO = new Map<string, Effect[] | undefined>();
/** Cambia quando cambia una risposta ricordata da cui dipendono le letture (grantOk19): le frasi ricordate non valgono più. */
let MEMO_GEN = 0;
function bumpMemo() {
  MEMO_GEN++;
  SENT_MEMO.clear();
}

function parseEffectSentenceRaw(sentence: string): Effect[] | undefined {
  const r = parseEffectSentence0(sentence);
  if (r) return r;
  // Ondata 17: forme equivalenti ("of their choice", "another target X" = "target another X").
  const tk = /^(.*\bCreate .+? tokens?)\. (?:It has|They have|They each have) ("[^"]+")\.?$/s.exec(sentence.trim());
  if (tk && !/ with "/.test(tk[1])) { const r2 = parseEffectSentence0(`${tk[1]} with ${tk[2]}`); if (r2) return r2; }
  const n = sentence.replace(/^Attach it to target /, 'Attach ~ to target ').replace(/\btransform it\b/g, 'transform ~').replace(/ can't be blocked this combat(\.?)$/, " can't be blocked this turn$1").replace(/ of their choice\b/g, '').replace(/ also (gains?|gets?|has|have) /, ' $1 ').replace(/\btarget ([a-z ]+?) that's (white|blue|black|red|green|multicolored|colorless)(?: or (white|blue|black|red|green))?\b/, (_x, t: string, c1: string, c2?: string) => `target ${c1}${c2 ? ` or ${c2}` : ''} ${t}`).replace(/\bup to one other target /, 'up to one target another ').replace(/\b([Aa])nother target (?!player|opponent|spell)/g, (_x, a: string) => (a === 'A' ? 'Target another ' : 'target another '));
  const r3 = n !== sentence ? parseEffectSentence0(n) : undefined;
  if (r3) return r3;
  // Ondata 23: "… onto/to the battlefield … with N <tipo> counters on it": i segnalini al permanente che entra.
  {
    const wc = / with (a|an|one|two|three|four|five|six|seven|eight|nine|ten)( additional)? (\+1\/\+1|-1\/-1|[a-z]+(?: strike)?) counters? on (?:it|them|~|that creature)\b/.exec(sentence);
    if (wc && /\bthe battlefield\b/.test(sentence) && !/\b(?:At the beginning|at the beginning|next end step|end of combat|exiled with ~)\b/.test(sentence) && DEPTH18 < 2 && !['loyalty', 'charge', 'oil', 'shield', 'time', 'fade'].includes(wc[3])) {
      DEPTH18++;
      try {
        const inner = parseEffectSentence(sentence.replace(wc[0], ''));
        if (inner?.length) return [C9('ent23', { s: JSON.stringify({ k: wc[3], n: num(wc[1]) }) }), ...inner, C9('ent23')];
      } finally { DEPTH18--; }
    }
  }
  // Ondata 23: "that creature" = la creatura dell'innesco (o il primo bersaglio), come "target creature".
  if ((sentence.match(/\b[Tt]hat (?:creature|permanent|land|artifact|enchantment|planeswalker|token)\b/g) ?? []).length === 1 && !/\btarget\b|\bTarget\b/.test(sentence) && DEPTH18 < 2) {
    DEPTH18++;
    try {
      const inner = parseEffectSentence(sentence.replace(/\bthat (creature|permanent|land|artifact|enchantment|planeswalker|token)\b/, 'target $1').replace(/\bThat (creature|permanent|land|artifact|enchantment|planeswalker|token)\b/, 'Target $1'));
      if (inner && inner.filter(effectNeedsTarget).length === 1) return [C9('thatC23', { inner })];
    } finally { DEPTH18--; }
  }
  // Ondata 19: "That player <fa qualcosa>" = "Target player <…>" con il giocatore dell'innesco.
  {
    const tp = /^That player (.+?)\.?$/s.exec(sentence.trim());
    if (tp && !/\bthat player\b|\btarget\b/i.test(tp[1])) {
      const inner = parseEffectSentence(`Target player ${tp[1]}`);
      if (inner && inner.filter(effectNeedsTarget).length === 1 && effectNeedsTarget(inner[0])) return [C9('thatP19', { inner })];
    }
  }
  // Ondata 19: "Its controller / That creature's controller <fa qualcosa>": il controllore del bersaglio precedente.
  {
    const ic = /^(?:Its|That creature's|That permanent's|Their) controller (.+?)\.?$/s.exec(sentence.trim());
    if (ic && !/\bthat player\b|\btarget\b/i.test(ic[1])) {
      const inner = parseEffectSentence(`Target player ${ic[1]}`);
      if (inner && inner.filter(effectNeedsTarget).length === 1 && effectNeedsTarget(inner[0])) return [C9('itsCtl19', { inner })];
    }
  }
  // Ondata 19: un effetto su ogni permanente di un gruppo ("Each creature you control with … gains …", "Put a +1/+1 counter on each …").
  { const r8 = each19(sentence.trim().replace(/\.$/, '')); if (r8) return r8; }
  // Ondata 19: "gains "<abilità>"" fino a fine turno: un segnaposto al posto delle virgolette.
  { const r7 = quoteGain19(sentence.trim().replace(/\.$/, '')); if (r7) return r7; }
  // Ondata 19: "deals damage equal to <numero> to <bersaglio>" = "deals X damage to <bersaglio>, where X is <numero>".
  {
    const t = sentence.trim().replace(/\.$/, '');
    const d1 = /^(~|It|That creature|Target creature you control) deals damage equal to (.+?) to (.+)$/.exec(t);
    const d2 = /^(~|It|That creature|Target creature you control) deals damage to (.+?) equal to (.+)$/.exec(t);
    const d = d1 ? [d1[1], d1[3], d1[2]] : d2 ? [d2[1], d2[2], d2[3]] : undefined;
    if (d && !/\bX\b|, where/.test(t) && !/ and | plus /.test(d[2])) {
      const r = parseEffectSentence(`${d[0]} deals X damage to ${d[1]}, where X is ${d[2]}`);
      if (r) return r;
    }
    // Ondata 21: "Draw cards equal to …", "Put a number of +1/+1 counters on … equal to …", "Create a number of … tokens equal to …".
    if (!/\bX\b|, where/.test(t)) {
      const rw = t
        .replace(/^(Draw|You draw|Target player draws|That player draws|Mill|Target player mills|Each opponent mills) cards equal to (.+)$/, (_a, v: string, n: string) => `${v} X cards, where X is ${n}`)
        .replace(/^Put a number of (\+1\/\+1|[a-z]+) counters on (.+?) equal to (.+)$/, 'Put X $1 counters on $2, where X is $3')
        .replace(/^Create a number of (.+?) tokens equal to (.+)$/, 'Create X $1 tokens, where X is $2')
        .replace(/^Scry X, where/, 'Scry X, where');
      if (rw !== t) {
        const r = parseEffectSentence(rw);
        if (r) return r;
      }
    }
    const l1 = /^(Target (?:player|opponent)|Each opponent|That player|You) (gains?|loses?) life equal to (.+)$/.exec(t);
    if (l1 && !/\bX\b/.test(t)) {
      const r = parseEffectSentence(`${l1[1]} ${l1[2]} X life, where X is ${l1[3]}`);
      if (r) return r;
    }
  }
  // Ondata 19: "…X…, where X is <numero>".
  {
    const wx = /^(.+), where X is (.+?)\.?$/s.exec(sentence.trim());
    if (wx && !/\bX\b/.test(wx[2])) {
      const self = /^~'s power$|^FE20$/.test(wx[2]) ? { c: 'selfPow19', mul: 1, plus: 0 } : /^~'s toughness$/.test(wx[2]) ? { c: 'selfTgh19', mul: 1, plus: 0 } : /^half (.+?)$/.test(wx[2]) && !/, rounded (up|down)$/.test(wx[2]) ? undefined : cnt19(wx[2]);
      const base = self ? parseEffectSentence(wx[1]) : undefined;
      const xs = base?.filter((e) => 'n' in e && (e as { n?: number }).n === X_N) ?? [];
      if (base && xs.length >= 1 && xs.length === base.filter((e) => JSON.stringify(e).includes(String(X_N))).length) {
        return base.map((e) => (xs.includes(e) ? ({ ...e, n: 1, count: `c19:${JSON.stringify(self)}` } as Effect) : e));
      }
      // Ondata 20: X anche fuori da "n" (+X/+X, X/X…): il numero si calcola alla risoluzione.
      const xa = base?.filter((e) => JSON.stringify(e).includes(String(-X_N))) ?? [];
      if (base && self && xa.length && xa.every((e) => !JSON.stringify(withX([e], 7)).includes(String(-X_N)))) {
        return base.map((e) => (xa.includes(e) ? ({ ...e, x20: `c19:${JSON.stringify(self)}` } as unknown as Effect) : e));
      }
    }
  }
  // Ondata 20: "… for each <cosa>" = "…X…, where X is the number of <cosa>".
  {
    const fe = /^(.+?),? for each (.+?)\.?$/s.exec(sentence.trim());
    if (fe && !/\bX\b|where X|for each/.test(fe[1]) && !/^(?:time(?! (?:it|~) was kicked$| you've cast (?:your|a) commander)|1 life|one|{|mana|color(?! of mana spent to cast ~$)|opponent who)/.test(fe[2])) {
      const c = cnt19(`the number of ${fe[2]}`) ?? cnt19(`the number of ${fe[2].replace(/^(.*?\b(?:card type|power|mana value|color|card|creature|land|artifact|enchantment|permanent|spell|opponent|player|token|counter|Aura|Equipment|time))(?=$| among| you| in| on| that| attacking| with| dealt| your| they| who| named| other| exiled| discarded| milled| put| sacrificed| destroyed| returned| removed)/, '$1s')}`) ?? (fe[2] === 'basic land type among lands you control' ? { c: 'dom21', mul: 1, plus: 0 } : fe[2] === 'creature in your party' ? { c: 'party21', mul: 1, plus: 0 } : fe[2] === 'color among permanents you control' ? { c: 'cols21', mul: 1, plus: 0 } : fe[2] === 'color of mana spent to cast ~' ? { c: 'scN23', mul: 1, plus: 0 } : undefined) ?? (/^(?:attacking|blocking|tapped|untapped) creatures?$/.test(fe[2]) ? { c: `atk20|${fe[2].split(' ')[0]}`, mul: 1, plus: 0 } : undefined);
      let t = fe[1];
      const before = t;
      t = t.replace(/([+-])1\/([+-])1\b(?! counter)/, '$1X/$2X').replace(/([+-])1\/([+-]0)\b(?! counter)/, '$1X/$2').replace(/([+-]0)\/([+-])1\b(?! counter)/, '$1/$2X');
      if (t === before) {
        t = t.replace(/\b(?:gains?|loses?) 1 life\b/, (x) => x.replace('1', 'X'))
          .replace(/\bdeals 1 damage\b/, 'deals X damage')
          .replace(/^Draw a card$/, 'Draw X cards').replace(/ draws a card$/, ' draws X cards').replace(/ discards a card$/, ' discards X cards')
          .replace(/\bmills? a card\b/, (x) => x.replace('a card', 'X cards'))
          .replace(/^Put a ([+-]1\/[+-]1|[a-z]+) counter on /, 'Put X $1 counters on ')
          .replace(/^Scry 1$/, 'Scry X').replace(/^Surveil 1$/, 'Surveil X')
          .replace(/^Create a (\d+\/\d+ .+?) token\b/, 'Create X $1 tokens')
          .replace(/^Create an? ([A-Z][a-z]+) token$/, 'Create X $1 tokens');
      }
      // Ondata 22: "gain 3 life / deals 2 damage for each …" = X moltiplicato.
      if (t === before && c) { const nm = /\b(?:gains?|loses?) (\d+) life\b|\bdeals (\d+) damage\b/.exec(t); const k = nm ? Number(nm[1] ?? nm[2]) : 0; if (k > 1) { t = t.replace(nm![0], nm![0].replace(String(k), 'X')); c.mul *= k; c.plus *= k; } }
      // Ondata 23: "+2/+2 for each …", "+3/+0 for each …".
      if (t === before && c) { const pm = /([+-])(\d+)\/([+-])(\d+)\b(?! counter)/.exec(t); const a = pm ? Number(pm[2]) : 0, b = pm ? Number(pm[4]) : 0; const k = Math.max(a, b); if (pm && k > 1 && (a === k || a === 0) && (b === k || b === 0)) { t = t.replace(pm[0], `${pm[1]}${a ? 'X' : '0'}/${pm[3]}${b ? 'X' : '0'}`); c.mul *= k; c.plus *= k; } }
      if (c && t !== before) {
        const r = parseEffectSentence(`${t}, where X is FE20`);
        if (r?.length) {
          const js = JSON.stringify(r);
          if (js.includes('selfPow19')) {
            const fixed = js.split(JSON.stringify(`c19:${JSON.stringify({ c: 'selfPow19', mul: 1, plus: 0 })}`)).join(JSON.stringify(`c19:${JSON.stringify(c)}`));
            if (!fixed.includes('selfPow19')) return JSON.parse(fixed) as Effect[];
          }
        }
      }
    }
  }
  // Ondata 19: due frasi unite da "and" / ", then" (ognuna deve essere riconosciuta da sola).
  { const r6 = splitAnd19(sentence.trim().replace(/\.$/, '')); if (r6) return r6; }
  // Ondata 19: "You may have X <verbo>" = facoltativo "X <verbo>s".
  {
    const mh = /^You may have (.+?) (deal|get|gain|lose|mill|discard|sacrifice|fight|become|block|exchange|return|put|draw|create|tap|untap|gets|connive)\b(.*?)\.?$/s.exec(sentence.trim());
    if (mh && !/\b(?:deal|get|gain|lose)\b/.test(mh[1])) {
      const subj = mh[1] === 'it' && /^(?:deal|fight|gain|get)$/.test(mh[2]) ? '~' : mh[1];
      const plural = /(?:creatures|Allies|Elves|players|[a-z]s) you control$|players$|^other [a-z ]*creatures$|^(?:two|three|\d+) target/.test(subj);
      const v = plural ? mh[2] : ({ deal: 'deals', get: 'gets', gain: 'gains', lose: 'loses', mill: 'mills', discard: 'discards', sacrifice: 'sacrifices', fight: 'fights', become: 'becomes', block: 'blocks', exchange: 'exchanges', return: 'returns', put: 'puts', draw: 'draws', create: 'creates', tap: 'taps', untap: 'untaps', gets: 'gets' } as Record<string, string>)[mh[2]];
      const t = mh[2] === 'connive' ? `Have ${subj} connive${mh[3]}` : `${subj[0].toUpperCase()}${subj.slice(1)} ${v}${mh[3]}`;
      const inner = parseEffectSentence(t);
      if (inner?.length) return inner.some(effectNeedsTarget) ? inner : [C9('may', { inner })];
    }
  }
  // Ondata 19: prevenzione del danno in forma generale.
  { const pv = prev19(sentence.trim().replace(/\.$/, ''), false); if (pv) return pv.target ? [C9('prev19', { s: JSON.stringify(pv), target: pv.target as PermanentFilter })] : [C9('prev19', { s: JSON.stringify(pv) })]; }
  // Ondata 19: "target <descrizione>" = "target creature" con il filtro della descrizione.
  { const r5 = specTarget19(sentence.trim().replace(/\.$/, '')); if (r5) return r5; }
  // Ondata 19: altre forme generali (ogni avversario, scarti a caso, segnalini tolti…).
  { const r9 = parse19b(sentence.trim().replace(/\.$/, '').replace(/ of their choice\b/g, '')); if (r9) return r9; }
  // Ondata 19: "If <condizione>, <effetto>" (senza "instead").
  const cf = /^If (.+?), (.+?)\.?$/s.exec(sentence.trim());
  if (cf && !/\binstead\b/.test(cf[2]) && !/^(?:you do|you don't|they do|they don't|that player does|that player doesn't|it was kicked|~ was kicked)$/.test(cf[1])) {
    const c = cond18(cf[1]);
    const inner = c ? parseEffectSentence(`${cf[2][0].toUpperCase()}${cf[2].slice(1)}`) : undefined;
    if (c && inner?.length) return [C9('if19', { s: JSON.stringify({ s: c, k: inner.length }) }), ...inner];
  }
  // Ondata 19: "Until end of turn, X" = "X until end of turn"; "This turn, X" = "X this turn".
  const ue = /^(Until end of turn|This turn), (.+?)\.?$/s.exec(sentence.trim());
  if (ue && !/\b(?:whenever|when|at the beginning|you may)\b/i.test(ue[2])) {
    const body = ue[2][0].toUpperCase() + ue[2].slice(1);
    const r4 = parseEffectSentence0(`${body} ${ue[1] === 'This turn' ? 'this turn' : 'until end of turn'}`);
    if (r4) return r4;
  }
  // Ondata 18: le forme generali anche quando un parser precedente si è fermato prima.
  const s0 = sentence.trim().replace(/\.$/, '');
  if (DEPTH18 > 2) return undefined;
  DEPTH18++;
  try {
    return parseEffect16(s0) ?? parseEffect17(s0) ?? (n !== sentence ? parseEffectSentence(n) : undefined) ?? split23(s0) ?? tokQ23(s0);
  } finally {
    DEPTH18--;
  }
}
let DEPTH18 = 0;
/** Ondata 23: le eccezioni di una copia ("except it's a 1/1 green Frog", "except it has \"...\"", "except it's an artifact in addition to its other types"). */
function exc23(t: string): string | undefined {
  const out: string[] = [];
  const COL: Record<string, string> = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' };
  const parts = t.replace(/\.$/, '').split(/, and (?=it|the token)|, (?=it|the token)| and (?=it(?:'s| has| isn't| is| enters)|the token)/);
  for (let p of parts) {
    p = p.trim().replace(/^(?:it|the token) (?:isn't|is not) /, "it's not ");
    let m: RegExpExecArray | null;
    if (/^it's not legendary$/.test(p)) { out.push('nl'); continue; }
    if ((m = /^(?:it|the token) has "At the beginning of (?:the|your) (?:next )?end step, (sacrifice|exile) (?:~|it|this (?:creature|token|permanent))\.?"$/.exec(p))) { out.push(m[1] === 'exile' ? 'exEnd' : 'sacEnd'); continue; }
    if ((m = /^(?:it|the token) has (.+?)(?: and "At the beginning of (?:the|your) (?:next )?end step, (sacrifice|exile) (?:~|it)\.?")?$/.exec(p)) && !/"/.test(m[1])) {
      const k = kwList(m[1]);
      if (!k) return undefined;
      out.push(...k.map((x) => `kw=${x}`));
      if (m[2]) out.push(m[2] === 'exile' ? 'exEnd' : 'sacEnd');
      continue;
    }
    if ((m = /^(?:it|the token) enters with an additional \+1\/\+1 counter on it$/.exec(p))) { out.push('ctr=1'); continue; }
    if ((m = /^(?:it's|the token is|it is) (\d+)\/(\d+)$/.exec(p))) { out.push(`pt=${m[1]}/${m[2]}`); continue; }
    if ((m = /^(?:it's|it is) (?:a|an) (?:(\d+)\/(\d+) )?((?:(?:white|blue|black|red|green)(?:,? and |, | ))*)((?:[A-Z][a-z]+ )*)((?:(?:legendary |artifact |enchantment |creature )+)?)(in addition to its other (?:colors and )?types)?$/.exec(`${p} `.replace(/ $/, ' ').replace(/(\S) $/, '$1 ').replace(/ in addition/, ' in addition').trim() + ' ')) || (m = /^(?:it's|it is) (?:a|an) (?:(\d+)\/(\d+) )?((?:(?:white|blue|black|red|green)(?:,? and |, | ))*)((?:[A-Z][a-z]+ ?)*)((?:(?:legendary |artifact |enchantment |creature ?)+)?)(in addition to its other (?:colors and )?types)?$/.exec(p))) {
      const subs = (m[4] ?? '').trim();
      const types = (m[5] ?? '').trim();
      if (!m[1] && !subs && !types && !m[3]) return undefined;
      if (m[1]) out.push(`pt=${m[1]}/${m[2]}`);
      const cols = (m[3] ?? '').split(/,? and |, | /).filter(Boolean).map((c) => COL[c]).join('');
      if (cols) out.push(`col=${cols}${m[6] && /colors/.test(m[6]) ? '+' : ''}`);
      if (types) out.push(`ty=${types.split(' ').map((x) => x.charAt(0).toUpperCase() + x.slice(1)).join(' ')}`);
      if (subs) out.push(`${m[6] ? 'sub' : 'setSub'}=${subs}`);
      continue;
    }
    return undefined;
  }
  return out.length ? out.join(',') : undefined;
}
/** Ondata 23: "A and B" / "A, then B" / "A, and B" quando A e B sono due frasi complete già gestite. */
/** Ondata 23: pedine con abilità a parola chiave con parametro ("with firebending 1", "with flying and devour 2") = abilità tra virgolette. */
function tokQ23(s0: string): Effect[] | undefined {
  const m = /^(.*?\bCreate .+? tokens? with )([^"]+?)((?: that (?:are|is|'s) [a-z ]+)?)$/.exec(s0);
  if (!m) return undefined;
  const parts = m[2].split(/, and |, | and /);
  const kws: string[] = [];
  const q: string[] = [];
  for (const p of parts) {
    if (kwList(p)) kws.push(p);
    else if (/^[a-z]+(?: [a-z]+)? (?:\d+|\{[^}]+\})$/.test(p)) q.push(`"${p.charAt(0).toUpperCase()}${p.slice(1)}"`);
    else return undefined;
  }
  if (!q.length || q.length > 1) return undefined;
  return parseEffectSentence(`${m[1]}${[...kws, ...q].join(' and ')}${m[3]}`);
}

function split23(s0: string): Effect[] | undefined {
  // Ondata 23: "A, then A again" ("Proliferate, then proliferate again", "It explores, then it explores again").
  { const ag = /^(.+?), then (?:(?:it|that creature|you) )?(\w+) again\.?$/.exec(s0.trim());
    if (ag && new RegExp(`\\b${ag[2]}\\b`, 'i').test(ag[1])) { const e = parseEffectSentence(ag[1]); if (e?.length && !e.some(effectNeedsTarget)) return [...e, ...e]; } }
  // Ondata 23: "Return target A and target B to their owners' hands" (due bersagli, stessa destinazione).
  { const tb = /^(Return|Put) ((?:up to one )?target [a-z ,'-]+?) and ((?:up to one )?target [a-z ,'-]+?) (to their owners' hands|on top of their owners' libraries|on the bottom of their owners' libraries)\.?$/.exec(s0.trim());
    if (tb) { const d = ({ "to their owners' hands": "to its owner's hand", "on top of their owners' libraries": "on top of its owner's library", "on the bottom of their owners' libraries": "on the bottom of its owner's library" } as Record<string, string>)[tb[4]];
      const ea = parseEffectSentence(`${tb[1]} ${tb[2]} ${d}`); const eb = ea?.length ? parseEffectSentence(`${tb[1]} ${tb[3]} ${d}`) : undefined;
      if (ea?.length && eb?.length) return [...ea, ...eb]; } }
  // Ondata 23: "You draw X cards and you lose X life, where X is …": la X vale per entrambe le parti.
  const wx = /^(.+?)(, where X is [^,]+(?:, rounded (?:up|down))?)\.?$/.exec(s0.trim());
  const s = wx ? wx[1] : s0;
  const W = wx ? wx[2] : '';
  if (/^(?:If|Unless|You may|Each player may|Any player may|Choose|For each)\b/.test(s) || (!wx && /\bX\b/.test(s)) || /\binstead\b|"|where X/.test(s)) return undefined;
  const re = /(?:, then | and |, and |, (?!then |and ))/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    const a = s.slice(0, m.index).trim();
    let b = s.slice(m.index + m[0].length).trim();
    // Ondata 23: "<Soggetto> gets X and gains/can't/deals Y": il secondo verbo ha lo stesso soggetto.
    if (/^(?:gets|gains|has|can|can't|loses|deals|becomes|must|doesn't|fights|is|attacks|blocks)\b/.test(b) && !/\b(?:may|unless)\b/.test(a)) {
      const tn = (a.match(/\btarget\b/gi) ?? []).length;
      const bS = /^~ /.test(a) ? `~ ${b}` : /^(?:It|That creature) /.test(a) && tn === 0 ? `That creature ${b}` : /^(?:Up to one )?[Tt]arget [a-z ,]+? (?:gets|gains|has|can|can't|loses|deals|becomes|must|doesn't|fights|is|attacks|blocks)\b/.test(a) && tn === 1 ? `${/creature/.test(a) ? 'That creature' : 'That permanent'} ${b}` : undefined;
      if (bS) {
        const wa = W && /\bX\b/.test(a) ? W : '';
        const wb = W && /\bX\b/.test(b) ? W : '';
        const ea = parseEffectSentence0(a + wa) ?? parseEffectSentence(a + wa);
        const eb = ea?.length ? parseEffectSentence(bS + wb) : undefined;
        if (ea?.length && eb?.length && eb.filter(effectNeedsTarget).length === 0) return [...ea, ...eb];
      }
    }
    if (/\b(?:it|its|them|they|their|that creature|those creatures|that player|that card|that permanent)\b/i.test(b) || (/\bthat spell\b/i.test(b) && /\bspell\b/.test(a))) {
      // Ondata 23: "<A con un bersaglio> and <B su it/that creature>": B colpisce lo stesso bersaglio.
      if (/\btarget (?:[a-z]+ )*creature\b/.test(a) && (a.match(/\btarget\b/g) ?? []).length === 1 && !/\b(?:them|they|their|those creatures|that player|that card|that spell|that permanent|its)\b/i.test(b) && !/\bup to\b/.test(a)) {
        const b2 = b.replace(/\b(?:it|that creature)\b/, 'target creature');
        if (!/\b(?:it|that creature)\b/.test(b2)) {
          const ea = parseEffectSentence0(a + (W && /\bX\b/.test(a) ? W : '')) ?? parseEffectSentence(a + (W && /\bX\b/.test(a) ? W : ''));
          const eb = ea?.length && ea.filter(effectNeedsTarget).length === 1 ? parseEffectSentence(b2.charAt(0).toUpperCase() + b2.slice(1) + (W && /\bX\b/.test(b) ? W : '')) : undefined;
          if (ea?.length && eb?.length && eb.filter(effectNeedsTarget).length === 1) return [...ea, C9('thatC23', { inner: eb })];
        }
      }
      if (/\btarget\b|\btokens?\b|\bcards?\b|\bspell\b/.test(a) || !/~/.test(a)) continue;
      b = b.replace(/\b[Ii]ts\b/g, "~'s").replace(/\b[Ii]t\b/g, '~');
      if (/\b(?:them|they|their|that creature|those creatures|that player|that card|that spell|that permanent)\b/i.test(b)) continue;
    }
    // Ondata 23: verbo sottinteso ("Put A on B and C on D", "Destroy all A and all B", "~ deals N damage to A and M damage to B").
    { const vb = /^(Put|Destroy|Exile|Return|Tap|Untap|Sacrifice|~ deals|It deals|Create)\b/.exec(a);
      if (vb && /^(?:a|an|another|target|up to|each|all|\d+|one|two|three|four|five|six|seven|X|half)\b/.test(b) && !/\b(?:may|unless)\b/.test(a) && (vb[1] !== '~ deals' && vb[1] !== 'It deals' || /\bdamage\b/.test(b))) {
        const wa = W && /\bX\b/.test(a) ? W : '';
        const wb = W && /\bX\b/.test(b) ? W : '';
        const ea = parseEffectSentence0(a + wa) ?? parseEffectSentence(a + wa);
        const eb = ea?.length ? parseEffectSentence(`${vb[1] === 'It deals' ? '~ deals' : vb[1]} ${b}${wb}`) : undefined;
        if (ea?.length && eb?.length) return [...ea, ...eb];
      }
    }
    if (!b || /^(?:a|an|another|target|up to|each|all|any|other|\d+|one|two|three|four|five|six|seven|eight|nine|ten|its|their|your|that much|half|those|toughness|power|loses \d+ life|attacking|blocking|planeswalker|creature|land|artifact|enchantment|untapped|tapped|nonland|noncreature|[+-]\d)\b/.test(b)) continue;
    if (/\b(?:may|unless)\b/.test(a)) continue;
    const wa = W && /\bX\b/.test(a) ? W : '';
    const wb = W && /\bX\b/.test(b) ? W : '';
    const ea = parseEffectSentence0(a + wa) ?? parseEffectSentence(a + wa);
    if (!ea?.length) continue;
    const eb = parseEffectSentence(`${b.charAt(0).toUpperCase()}${b.slice(1)}${wb}`) ?? (/^You /.test(a) && /^[a-z]/.test(b) && !/^you /.test(b) ? parseEffectSentence(`You ${b}${wb}`) : undefined);
    if (!eb?.length) continue;
    return [...ea, ...eb];
  }
  return undefined;
}

function parseEffectSentence0(sentence: string): Effect[] | undefined {
  const s = sentence.trim().replace(/\.$/, '').replace(/\b[Uu]p to one target\b/g, (x) => (x[0] === 'U' ? 'Target' : 'target'));
  let m: RegExpExecArray | null;
  // Le frasi delle meccaniche in mechanics/ (stesso testo normalizzato).
  { const mr = parseMechanicSentence(s); if (mr) return mr; }
  if (/protection from the color of your choice until end of turn$/.test(s) || /^Exile (?:another )?target .+\. Return (?:that card|it|that creature|the exiled card) to the battlefield under (?:its owner's|your) control at the beginning of the next end step$/.test(s)) return parseEffect17(s);
  { const w10 = /^[A-Z]/.test(s) ? parseEffect10(s) : undefined; if (w10) return w10; }
  if ((m = new RegExp(`^Each player draws ${NUM_RE} cards?$`).exec(s))) return [{ kind: 'playerDraw', n: num(m[1]), who: 'each' }];
  if ((m = new RegExp(`^Target player draws ${NUM_RE} cards?$`).exec(s))) return [{ kind: 'playerDraw', n: num(m[1]), who: 'target' }];
  if ((m = new RegExp(`^Target (player|opponent) discards ${NUM_RE} cards?$`).exec(s))) return [{ kind: 'playerDiscard', n: num(m[2]), who: m[1] === 'player' ? 'target' : 'opponent' }];
  if ((m = new RegExp(`^Each opponent discards ${NUM_RE} cards?$`).exec(s))) return [{ kind: 'playerDiscard', n: num(m[1]), who: 'eachOpponent' }];
  if ((m = new RegExp(`^Target (player|opponent) mills ${NUM_RE} cards?$`).exec(s))) return [{ kind: 'playerMill', n: num(m[2]), who: m[1] === 'player' ? 'target' : 'opponent' }];
  if ((m = /^Return (?:up to one )?target (creature|artifact|enchantment|instant or sorcery|permanent)? ?card from your graveyard to your hand$/.exec(s))) return [{ kind: 'raiseDead', filter: (m[1] ?? 'card') as 'creature' }];
  if ((m = new RegExp(`^Untap (?:up to )?${NUM_RE} target lands$`).exec(s))) return [{ kind: 'untapLands', n: num(m[1]) }];
  if (/^Search your library for a card, then shuffle and put that card on top$/.test(s) || /^Search your library for a card, then shuffle(?: your library)? and put that card on top of it$/.test(s)) return [{ kind: 'tutor', top: true }];
  if (/^Search your library for a card, put (?:it|that card) into your hand, then shuffle$/.test(s)) return [{ kind: 'tutor', top: false }];
  if ((m = /^Those creatures gain (.+?) until end of turn$/.exec(s))) {
    const kws = kwList(m[1]);
    return kws ? [{ kind: 'pump', power: 0, toughness: 0, keywords: kws }] : undefined;
  }
  if ((m = new RegExp(`^(?:You )?[Dd]raw ${NUM_RE} cards?$`).exec(s))) return [{ kind: 'draw', n: num(m[1]) }];
  if ((m = new RegExp(`^(?:You )?[Gg]ain ${NUM_RE} life$`).exec(s))) return [{ kind: 'gainLife', n: num(m[1]) }];
  if (/^You may play an additional land this turn$/.test(s)) return [{ kind: 'extraLand' }];
  if (/^[Rr]eturn ~ to its owner's hand$/.test(s)) return [{ kind: 'returnSelfToHand' }];
  if (/^Transform ~$/.test(s)) return [{ kind: 'transform' }];
  if (/^~ explores$/.test(s)) return [{ kind: 'explore' }];
  if ((m = /^Adapt (\d+)$/.exec(s))) return [{ kind: 'adapt', n: Number(m[1]) }];
  if (/^Prevent all combat damage that would be dealt this turn$/.test(s)) return [{ kind: 'preventCombat' }];
  if ((m = new RegExp(`^~ deals ${NUM_RE} damage to that player$`).exec(s))) return [{ kind: 'enchantedPlayer', what: 'damage', n: num(m[1]) }];
  if ((m = new RegExp(`^(?:That|Enchanted) player loses ${NUM_RE} life$`).exec(s))) return [{ kind: 'enchantedPlayer', what: 'loseLife', n: num(m[1]) }];
  if ((m = new RegExp(`^(?:That|Enchanted) player discards ${NUM_RE} cards?$`).exec(s))) return [{ kind: 'enchantedPlayer', what: 'discard', n: num(m[1]) }];
  if ((m = new RegExp(`^(?:That|Enchanted) player mills ${NUM_RE} cards?$`).exec(s))) return [{ kind: 'enchantedPlayer', what: 'mill', n: num(m[1]) }];
  if ((m = new RegExp(`^~ deals ${NUM_RE} damage to target attacking or blocking creature$`).exec(s))) return [{ kind: 'damage', n: num(m[1]), target: 'attackingOrBlocking' }];
  if ((m = /^All creatures get ([+-]\d+)\/([+-]\d+) until end of turn$/.exec(s))) return [{ kind: 'pump', power: Number(m[1]), toughness: Number(m[2]), keywords: [], all: true }];
  if (/^Sacrifice ~$/.test(s)) return [{ kind: 'sacrificeSelf' }];
  if (/^Tap enchanted creature$/.test(s)) return [{ kind: 'tapEnchanted' }];
  if ((m = /^You get ((?:\{E\})+)$/.exec(s))) return [{ kind: 'energy', n: m[1].length / 3 }];
  if ((m = /^Exile (?:up to one )?target (.+?)( an opponent controls)? until ~ leaves the battlefield$/.exec(s))) {
    const f = filterFrom(m[1]);
    return f ? [{ kind: 'exileUntil', target: f, opponent: !!m[2] }] : undefined;
  }
  if (/^Exile ~, then return (?:it|~) to the battlefield transformed under (?:your|its owner's) control$/.test(s)) return [{ kind: 'exileReturnTransformed' }];
  if ((m = /^Gain control of target (creature|artifact or creature|artifact|permanent) until end of turn\. Untap (?:that (?:creature|permanent|artifact)|it)\. (?:It|That creature) gains haste until end of turn$/.exec(s))) {
    return [{ kind: 'threaten', target: filterFrom(m[1])! }];
  }
  if ((m = new RegExp(`^Prevent the next ${NUM_RE} damage that would be dealt to (any target|target creature) this turn$`).exec(s))) return [{ kind: 'prevent', n: num(m[1]), target: m[2] === 'any target' ? 'any' : 'creature' }];
  if ((m = /^Monstrosity (\d+|X)$/.exec(s))) return [{ kind: 'monstrosity', n: num(m[1]) }];
  if ((m = new RegExp(`^(?:You )?[Ll]ose ${NUM_RE} life$`).exec(s))) return [{ kind: 'loseLife', n: num(m[1]) }];
  if ((m = new RegExp(`^Each opponent loses ${NUM_RE} life and you gain ${NUM_RE} life$`).exec(s))) return [{ kind: 'eachOpponentLoses', n: num(m[1]) }, { kind: 'gainLife', n: num(m[2]) }];
  if ((m = new RegExp(`^You draw ${NUM_RE} cards? and (?:you )?lose ${NUM_RE} life$`).exec(s))) return [{ kind: 'draw', n: num(m[1]) }, { kind: 'loseLife', n: num(m[2]) }];
  if ((m = new RegExp(`^[Pp]ut ${NUM_RE} \\+1/\\+1 counters? on ~$`).exec(s))) return [{ kind: 'counters', n: num(m[1]), on: 'self' }];
  if ((m = new RegExp(`^[Pp]ut ${NUM_RE} \\+1/\\+1 counters? on each creature you control$`).exec(s))) return [{ kind: 'counters', n: num(m[1]), on: 'eachYours' }];
  if ((m = new RegExp(`^(Scry|Surveil) ${NUM_RE}$`).exec(s))) return [{ kind: 'scry', n: num(m[2]), ...(m[1] === 'Surveil' && { surveil: true }) }];
  if (/^You may draw a card$/i.test(s)) return [{ kind: 'draw', n: 1 }];
  if ((m = new RegExp(`^(?:You )?[Cc]reate ${NUM_RE} Treasure tokens?$`).exec(s))) return [{ kind: 'treasure', n: num(m[1]) }];
  if ((m = new RegExp(`^[Dd]raw ${NUM_RE} cards?, then discard ${NUM_RE} cards?$`).exec(s))) return [{ kind: 'draw', n: num(m[1]) }, { kind: 'discard', n: num(m[2]) }];
  if ((m = new RegExp(`^(?:You may )?[Dd]iscard ${NUM_RE} cards?\\. If you do, draw ${NUM_RE} cards?$`).exec(s))) return [{ kind: 'discard', n: num(m[1]) }, { kind: 'draw', n: num(m[2]) }];
  if ((m = /^[Tt]arget creature gets ([+-]\d+)\/([+-]\d+)(?: and gains (.+?))? until end of turn$/.exec(s))) {
    const kws = m[3] ? kwList(m[3]) : [];
    return kws ? [{ kind: 'pump', power: Number(m[1]), toughness: Number(m[2]), keywords: kws, target: 'creature' }] : undefined;
  }
  if ((m = /^[Tt]arget ((?:attacking |blocking |tapped |nonblack |other )?creature(?: an opponent controls| you control| you don't control)?|attacking or blocking creature) gets ([+-]\d+)\/([+-]\d+)(?: and gains (.+?))? until end of turn$/.exec(s))) {
    const f = m[1] === 'attacking or blocking creature' ? 'creature' : filterFrom(m[1]);
    const kws = m[4] ? kwList(m[4]) : [];
    return kws && f ? [{ kind: 'pump', power: Number(m[2]), toughness: Number(m[3]), keywords: kws, target: f }] : undefined;
  }
  if ((m = /^[Tt]arget creature gains (.+?) until end of turn$/.exec(s))) {
    const kws = kwList(m[1]);
    return kws ? [{ kind: 'pump', power: 0, toughness: 0, keywords: kws, target: 'creature' }] : undefined;
  }
  if ((m = /^[Cc]reatures you control get \+(\d+)\/\+(\d+)(?: and gain (.+?))? until end of turn$/.exec(s))) {
    const kws = m[3] ? kwList(m[3]) : [];
    return kws ? [{ kind: 'pump', power: Number(m[1]), toughness: Number(m[2]), keywords: kws }] : undefined;
  }
  if ((m = /^[Cc]reatures you control gain (.+?) until end of turn$/.exec(s))) {
    const kws = kwList(m[1]);
    return kws ? [{ kind: 'pump', power: 0, toughness: 0, keywords: kws }] : undefined;
  }
  if ((m = /^~ gets ([+-]\d+)\/([+-]\d+)(?: and gains (.+?))? until end of turn$/.exec(s))) {
    const kws = m[3] ? kwList(m[3]) : [];
    return kws ? [{ kind: 'pump', power: Number(m[1]), toughness: Number(m[2]), keywords: kws, self: true }] : undefined;
  }
  if ((m = /^~ gains (.+?) until end of turn$/.exec(s))) {
    const kws = kwList(m[1]);
    return kws ? [{ kind: 'pump', power: 0, toughness: 0, keywords: kws, self: true }] : undefined;
  }
  if (/^Regenerate ~$/.test(s)) return [{ kind: 'regenerate' }];
  if ((m = new RegExp(`^[Dd]raw ${NUM_RE} cards? at the beginning of the next turn's upkeep$`).exec(s))) return [{ kind: 'delayedDraw', n: num(m[1]) }];
  if ((m = /^Counter target (spell|noncreature spell|creature spell|instant or sorcery spell|artifact or enchantment spell)(?: unless its controller pays \{(\d+|X)\})?$/.exec(s))) {
    return [{ kind: 'counter', filter: m[1] as SpellFilter, ...(m[2] && { unless: m[2] === 'X' ? X_N : Number(m[2]) }) }];
  }
  if ((m = new RegExp(`^(?:You )?[Mm]ill ${NUM_RE} cards?$`).exec(s))) return [{ kind: 'mill', n: num(m[1]) }];
  if ((m = new RegExp(`^(?:You )?[Cc]reate ${NUM_RE} (Food|Clue) tokens?$`).exec(s))) return [{ kind: 'artifactToken', token: m[2] as 'Food' | 'Clue', n: num(m[1]) }];
  if ((m = new RegExp(`^[Pp]ut ${NUM_RE} \\+1/\\+1 counters? on target creature( you control)?$`).exec(s))) return [{ kind: 'counters', n: num(m[1]), on: 'target', ...(m[2] && { filter: 'creature you control' }) }];
  if (/^[Aa]ttach (?:it|~) to target creature you control$/.test(s)) return [{ kind: 'attach', target: 'creature you control' }];
  if (/^You become the monarch$/i.test(s)) return [{ kind: 'monarch' }];
  if ((m = /^[Tt]ap target (creature|artifact|land|permanent|nonland permanent)$/.exec(s))) return [{ kind: 'tap', target: filterFrom(m[1])! }];
  if ((m = /^[Uu]ntap target (creature|artifact|land|permanent)$/.exec(s))) return [{ kind: 'untap', target: filterFrom(m[1])! }];
  if ((m = /^[Uu]ntap target (.+)$/.exec(s)) && filterFrom(m[1])) return [{ kind: 'untap', target: filterFrom(m[1])! }];
  if (/^[Rr]eturn a land you control to its owner's hand$/.test(s)) return [{ kind: 'returnLand' }];
  if ((m = new RegExp(`^Each opponent loses ${NUM_RE} life$`).exec(s))) return [{ kind: 'eachOpponentLoses', n: num(m[1]) }];
  if ((m = new RegExp(`^~ deals ${NUM_RE} damage to (any target|target creature|target player|target opponent|target creature or planeswalker|target player or planeswalker|target opponent or planeswalker)$`).exec(s))) {
    const t = m[2];
    const target = t === 'any target' ? 'any' : t.startsWith('target creature') ? 'creature' : t.startsWith('target opponent') ? 'opponent' : 'player';
    return [{ kind: 'damage', n: num(m[1]), target }];
  }
  if ((m = new RegExp(`^~ deals ${NUM_RE} damage to each opponent$`).exec(s))) return [{ kind: 'damageEachOpponent', n: num(m[1]) }];
  if ((m = new RegExp(`^~ deals ${NUM_RE} damage to each creature$`).exec(s))) return [{ kind: 'damageEachCreature', n: num(m[1]) }];
  if ((m = /^(Destroy|Exile) target (.+?)(?:\. Its controller gains life equal to its power)?$/.exec(s))) {
    const f = filterFrom(m[2]);
    if (!f) return parseEffect9(s);
    const gains = /Its controller gains life equal to its power/.test(s);
    return [m[1] === 'Destroy' ? { kind: 'destroy', target: f, controllerGainsLifeEqualPower: gains } : { kind: 'exile', target: f, controllerGainsLifeEqualPower: gains }];
  }
  if ((m = /^Return target (.+?) to its owner's hand$/.exec(s))) {
    const f = filterFrom(m[1]);
    return f ? [{ kind: 'bounce', target: f }] : undefined;
  }
  if (/^Destroy all creatures(?:\. They can't be regenerated)?$/.test(s)) return [{ kind: 'destroyAll', filter: 'creatures' }];
  // Cultivate / Kodama's Reach
  if (/^Search your library for up to two basic land cards, reveal those cards, put one onto the battlefield tapped and the other into your hand, then shuffle$/.test(s)) {
    return [{ kind: 'searchBasics', n: 2, toBattlefield: 1, tapped: true }];
  }
  // Rampant Growth / Farseek-like (solo base) / Evolving Wilds no
  if ((m = /^Search your library for (a|up to two) basic land cards?, put (it|them) onto the battlefield( tapped)?, then shuffle$/.test(s) ? /^Search your library for (a|up to two)/.exec(s) : null)) {
    const n = m[1] === 'a' ? 1 : 2;
    return [{ kind: 'searchBasics', n, toBattlefield: n, tapped: /tapped/.test(s) }];
  }
  if ((m = /^Search your library for a basic land card, reveal it, put it into your hand, then shuffle$/.exec(s))) {
    return [{ kind: 'searchBasics', n: 1, toBattlefield: 0, tapped: false }];
  }
  if ((m = new RegExp(`^Create ${NUM_RE} (\\d+)/(\\d+) (white|blue|black|red|green|colorless) ((?:[A-Z][a-z]+ ?)+) (artifact |enchantment |artifact enchantment |enchantment artifact )?creature tokens?(?: with ([a-z ,]+))?$`).exec(s))) {
    const colorMap: Record<string, Color[]> = { white: ['W'], blue: ['U'], black: ['B'], red: ['R'], green: ['G'], colorless: [] };
    const kws = (m[7] ?? '').split(/,? and |, /).map((k) => k.trim()).filter(Boolean);
    if (!kws.every((k) => (KNOWN_KEYWORDS as readonly string[]).includes(k))) return undefined;
    return [{ kind: 'token', n: num(m[1]), power: Number(m[2]), toughness: Number(m[3]), colors: colorMap[m[4]], name: m[5].trim(), keywords: kws as Keyword[], ...tokTypes(m[6]) }];
  }
  return parseEffectMore(s);
}

const COLOR_WORDS: Record<string, Color> = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' };
/** "red and green", "black and green", "colorless". */
function tokenColors(s: string): Color[] | undefined {
  if (s === 'colorless') return [];
  const parts = s.split(/,? and |, /);
  return parts.every((p) => COLOR_WORDS[p]) ? parts.map((p) => COLOR_WORDS[p]) : undefined;
}

/** Battute in più: pedine multicolore, numeri variabili, emblemi, editti, scavare tra le prime carte, planeswalker. */
function parseEffectMore(s: string): Effect[] | undefined {
  let m: RegExpExecArray | null;
  // Ondata 8.
  if (/^(?:You )?[Ii]nvestigate$/.test(s)) return [{ kind: 'artifactToken', token: 'Clue', n: 1 }];
  if ((m = /^(?:You )?[Ii]nvestigate (twice|three times|four times|five times|X times)$/.exec(s))) return [{ kind: 'artifactToken', token: 'Clue', n: m[1] === 'twice' ? 2 : m[1] === 'X times' ? X_N : m[1] === 'four times' ? 4 : m[1] === 'five times' ? 5 : 3 }];
  if (/^(?:You )?[Ll]earn$/.test(s)) return [{ kind: 'custom', id: 'learn' }];
  if ((m = new RegExp(`^[Pp]ut ${NUM_RE} ([a-z]+) counters? on ~$`).exec(s)) && !['loyalty', 'lore', 'time', 'oil', 'stun', 'shield', 'level'].includes(m[2])) return [{ kind: 'namedCounter', name: m[2], n: num(m[1]) }];
  if ((m = new RegExp(`^[Pp]ut ${NUM_RE} stun counters? on target (.+)$`).exec(s))) {
    const f = filterFrom(m[2]);
    return f ? [{ kind: 'stun', target: f, n: num(m[1]) }] : undefined;
  }
  if ((m = new RegExp(`^[Pp]ut ${NUM_RE} stun counters? on (?:it|that creature|that permanent)$`).exec(s))) return [{ kind: 'stun', target: 'permanent', n: num(m[1]), same: true }];
  if ((m = /^Tap target (.+?)\. Put (a|two) stun counters? on it$/.exec(s))) {
    const f = filterFrom(m[1]);
    return f ? [{ kind: 'tap', target: f }, { kind: 'stun', target: 'permanent', n: num(m[2]), same: true }] : undefined;
  }
  // Ondata 23: forme equivalenti ("Look at target player's hand and choose…", "You may choose … That player discards that card").
  {
    const s2 = s
      .replace(/^Look at target (opponent|player)'s hand(?: and|\.) (?:you )?(may )?choose /i, (_x, w: string, may: string) => `Target ${w} reveals their hand. You ${may ? 'may ' : ''}choose `)
      .replace(/^(Target (?:opponent|player) reveals their hand\. You may choose (?:a|an) [^.]+? from it)\. (?:That player|They) discards? that card$/, '$1. If you do, that player discards that card')
      .replace(/^(Target (?:opponent|player) reveals their hand\. You (?:may )?choose (?:a|an)) ([a-z]+), ([a-z]+), or ([a-z]+) card/, '$1 $2, $3, or $4 card');
    if (s2 !== s) { const r = parseEffects(`${s2}.`); if (r) return r; }
  }
  if ((m = /^Target (?:opponent|player) reveals (?:their|his or her) hand\. You choose an? (nonland|noncreature, nonland)? ?card from it\. That player discards that card$/.exec(s))) {
    return [{ kind: 'chooseDiscard', filter: (m[1] ?? 'any') as 'nonland' }];
  }
  // Ondata 21: la stessa cosa con una descrizione qualsiasi ("creature", "artifact or creature", "nonland card with mana value 3 or less").
  if ((m = /^Target (opponent|player) reveals (?:their|his or her) hand\. You choose (?:a|an) (.+?) card(?: from it)?( with mana value \d+ or (?:less|greater))?(?: from it)?\. (?:That player|They) discards? that card$/.exec(s)) && spec16Ok(m[2] + (m[3] ?? ''))) {
    return [{ kind: 'chooseDiscard', filter: 'any', spec: m[2] + (m[3] ?? ''), ...(m[1] === 'opponent' && { to: 'opponent' as const }) }];
  }
  // Ondata 23: "You may choose a nonland card from it. If you do, that player discards that card."
  if ((m = /^Target (opponent|player) reveals (?:their|his or her) hand\. You may choose (?:a|an) (?:(.+?) )?card from it\. If you do, (?:that player|they) discards? (?:that card|it)$/.exec(s)) && (!m[2] || spec16Ok(m[2]))) {
    return [{ kind: 'chooseDiscard', filter: 'any', ...(m[2] && { spec: m[2] }), may23: true, ...(m[1] === 'opponent' && { to: 'opponent' as const }) } as Effect];
  }
  if ((m = /^Target (opponent|player) reveals (?:their|his or her) hand\. You choose a card from it( with mana value \d+ or (?:less|greater))\. (?:That player|They) discards? that card$/.exec(s))) {
    return [{ kind: 'chooseDiscard', filter: 'any', spec: m[2].trim(), ...(m[1] === 'opponent' && { to: 'opponent' as const }) }];
  }
  // Pedine con più colori o "per ogni…" / "dove X è…".
  const tok = new RegExp(`^Create (${NUM_RE.slice(1, -1)}|X) (\\d+|X)/(\\d+|X) ([a-z ,]+?) ((?:[A-Z][a-z]+ ?)+) (artifact |enchantment |artifact enchantment |enchantment artifact )?creature tokens?(?: with ([a-z ,]+?))?(?: for each (.+?)|, where X is (.+?))?$`).exec(s);
  if (tok) {
    const colors = tokenColors(tok[4]);
    const kws = (tok[7] ?? '').split(/,? and |, /).map((k) => k.trim()).filter(Boolean);
    let count = tok[8] ?? tok[9];
    // Ondata 23: conteggi generici (cnt19) per "where X is …".
    if (tok[9] && !countSpecOk(tok[9])) { const c = cnt19(tok[9]); if (c) count = `c19:${JSON.stringify(c)}`; }
    const xpt = tok[2] === 'X' || tok[3] === 'X';
    if (colors && kws.every((k) => (KNOWN_KEYWORDS as readonly string[]).includes(k)) && (!count || count.startsWith('c19:') || countSpecOk(count)) && (tok[1] !== 'X' || tok[9]) && !(xpt && (tok[1] === 'X' || count))) {
      return [{ kind: 'token', n: tok[1] === 'X' ? 1 : num(tok[1]), power: tok[2] === 'X' ? X_N : Number(tok[2]), toughness: tok[3] === 'X' ? X_N : Number(tok[3]), colors, name: tok[5].trim(), keywords: kws as Keyword[], ...(count && { count }), ...tokTypes(tok[6]) }];
    }
  }
  if ((m = /^Draw a card for each (.+)$/.exec(s)) && countSpecOk(m[1].replace(/(\w+) (you control)$/, '$1s $2'))) return [{ kind: 'draw', n: 1, count: m[1].replace(/(\w+) (you control)$/, '$1s $2') }];
  if ((m = /^Draw cards equal to (.+)$/.exec(s)) && countSpecOk(m[1])) return [{ kind: 'draw', n: 1, count: m[1] }];
  if ((m = /^You gain 1 life for each (.+)$/.exec(s)) && countSpecOk(m[1].replace(/(\w+) (you control)$/, '$1s $2'))) return [{ kind: 'gainLife', n: 1, count: m[1].replace(/(\w+) (you control)$/, '$1s $2') }];
  if ((m = /^You gain X life and draw X cards, where X is (.+)$/.exec(s)) && countSpecOk(m[1])) return [{ kind: 'gainLife', n: 1, count: m[1] }, { kind: 'draw', n: 1, count: m[1] }];
  if ((m = /^Each opponent loses life equal to (.+)$/.exec(s)) && countSpecOk(m[1])) return [{ kind: 'eachOpponentLoses', n: 1, count: m[1] }];
  if ((m = /^~ deals damage to target creature equal to (.+)$/.exec(s)) && countSpecOk(m[1])) return [{ kind: 'damage', n: 1, target: 'creature', count: m[1] }];
  if ((m = new RegExp(`^~ deals ${NUM_RE} damage to target creature or planeswalker$`).exec(s))) return [{ kind: 'damage', n: num(m[1]), target: 'creatureOrPlaneswalker' }];
  if ((m = new RegExp(`^~ deals ${NUM_RE} damage to target player or planeswalker$`).exec(s))) return [{ kind: 'damage', n: num(m[1]), target: 'playerOrPlaneswalker' }];
  // Ondata 24: "Until the end of your next turn, whenever X, Y": emblema fino alla fine del tuo prossimo turno.
  if ((m = /^Until the end of your next turn, whenever ([^,"]+?), ([^"]+)$/.exec(s))) {
    const text = `Whenever ${m[1]}, ${m[2].replace(/\.$/, '')}.`;
    const probe = scriptFor({ id: `emblem:${text}`, name: 'Emblema', manaCost: '', cmc: 0, colors: [], colorIdentity: [], keywords: [], layout: 'emblem', legality: 'legal', firstReleased: '', typeLine: 'Emblem', oracleText: text } as Card);
    if (probe.fullySupported && probe.triggers.length === 1) return [{ kind: 'emblem', text, who: 'you', nt24: true }];
  }
  // Ondata 23: innescate temporanee ("Whenever X this turn, Y") come emblema fino a fine turno.
  if ((m = /^(?:Until end of turn, )?(Whenever|When) ([^,"]+?)(?: this turn)?, ([^"]+)$/.exec(s.replace(/^((?:Until end of turn, )?Whenever an? [^,~]*creature[^,~]* this turn, [^~]*counters? on) ~/, '$1 it'))) && (/ this turn,/.test(s) || /^Until end of turn, /.test(s)) && !/~|\bthat (?:creature|card|spell|permanent)\b|\bnext\b|\bthis way\b|\bthose\b/.test(m[2] + ' ' + m[3])) {
    const text = `Whenever ${m[2]}, ${m[3].replace(/\.$/, '')}.`;
    const probe = scriptFor({ id: `emblem:${text}`, name: 'Emblema', manaCost: '', cmc: 0, colors: [], colorIdentity: [], keywords: [], layout: 'emblem', legality: 'legal', firstReleased: '', typeLine: 'Emblem', oracleText: text } as Card);
    if (probe.fullySupported && probe.triggers.length === 1) return [{ kind: 'emblem', text, who: 'you', eot23: true }];
  }
  // Emblemi.
  if ((m = /^(You get|Target opponent gets|Each opponent gets) an emblem with "(.+)"$/.exec(s))) {
    const text = m[2].replace(/'/g, '"');
    const probe = scriptFor({ id: `emblem:${text}`, name: 'Emblema', manaCost: '', cmc: 0, colors: [], colorIdentity: [], keywords: [], layout: 'emblem', legality: 'legal', firstReleased: '', typeLine: 'Emblem', oracleText: text.replace(/\bthis emblem\b/g, 'Emblema') } as Card);
    if (!probe.fullySupported) return undefined;
    return [{ kind: 'emblem', text, who: m[1] === 'You get' ? 'you' : 'opponent' }];
  }
  // Editti e scarti per tutti.
  if ((m = new RegExp(`^(Each player|Target player|Each opponent) sacrifices ${NUM_RE} (creature|creatures|permanent|permanents|artifact|planeswalker)s?(?: of their choice)?$`).exec(s))) {
    return [{ kind: 'edict', who: m[1] === 'Each player' ? 'each' : m[1] === 'Target player' ? 'target' : 'eachOpponent', n: num(m[2]), filter: m[3].replace(/s$/, '') }];
  }
  if ((m = new RegExp(`^Each player discards ${NUM_RE} cards?$`).exec(s))) return [{ kind: 'playerDiscard', n: num(m[1]), who: 'each' }];
  // Fedeltà.
  if (/^[Pp]ut a loyalty counter on ~$/.test(s)) return [{ kind: 'loyalty', n: 1 }];
  // Mana.
  if ((m = /^Add ((?:\{[WUBRGC]\})+)$/.exec(s))) {
    const syms = (m[1].match(/[WUBRGC]/g) ?? []) as ManaSymbol[];
    return [{ kind: 'addMana', color: syms[0], n: syms.length, symbols: syms }];
  }
  if ((m = /^Add \{([WUBRG])\} or \{([WUBRG])\}$/.exec(s))) return [{ kind: 'addMana', color: m[1] as ManaSymbol, n: 1, choice: [m[1], m[2]] as ManaSymbol[] }];
  if ((m = /^Add \{([WUBRG])\}, \{([WUBRG])\}, or \{([WUBRG])\}$/.exec(s))) return [{ kind: 'addMana', color: m[1] as ManaSymbol, n: 1, choice: [m[1], m[2], m[3]] as ManaSymbol[] }];
  if ((m = new RegExp(`^Add ${NUM_RE} mana in any combination of \\{([WUBRG])\\} and/or \\{([WUBRG])\\}$`).exec(s)) && m[1] !== 'X') return [{ kind: 'addMana', color: m[2] as ManaSymbol, n: num(m[1]), choice: [m[2], m[3]] as ManaSymbol[] }];
  if ((m = new RegExp(`^Add ${NUM_RE} mana in any combination of colors$`).exec(s))) return [{ kind: 'addMana', color: 'W', n: num(m[1]), choice: ['W', 'U', 'B', 'R', 'G'] }];
  if ((m = new RegExp(`^Add ${NUM_RE} mana of any (?:one )?color$`).exec(s))) return [{ kind: 'addMana', color: 'W', n: num(m[1]), choice: ['W', 'U', 'B', 'R', 'G'] }];
  // Ricerche con filtro.
  if ((m = /^Search your library for (?:a|an) (basic )?([A-Z][a-z]+|artifact|creature|enchantment|land|instant|sorcery|planeswalker|legendary|permanent) card(?: with mana value (X|\d+) or less)?, (?:reveal it, )?put it (into your hand|onto the battlefield)( tapped)?, then shuffle$/.exec(s))) {
    return [{ kind: 'tutor', top: false, filter: `${m[1] ?? ''}${m[2]}`, dest: m[4] === 'into your hand' ? 'hand' : 'battlefield', tapped: !!m[5], ...(m[3] && { maxMv: m[3] === 'X' ? X_N : Number(m[3]) }) }];
  }
  if ((m = /^Return target (creature|artifact|enchantment|permanent) card from your graveyard to the battlefield$/.exec(s))) return [{ kind: 'raiseDead', filter: m[1] as 'creature', dest: 'battlefield' }];
  // Ondata 23: "with mana value N|X [or greater]".
  if ((m = /^Return (?:up to one )?target (creature|artifact|enchantment|permanent) card with mana value (\d+|X)( or greater)? from your graveyard to (the battlefield|your hand)$/.exec(s))) {
    const v = m[2] === 'X' ? X_N : Number(m[2]);
    return [{ kind: 'raiseDead', filter: m[1] as 'creature', minCmc: v, ...(!m[3] && { maxCmc: v }), ...(m[4] === 'the battlefield' && { dest: 'battlefield' as const }) }];
  }
  if ((m = /^Return target creature card with power (X|\d+) or less from your graveyard to (the battlefield|your hand)$/.exec(s))) return [{ kind: 'raiseDead', filter: 'creature', ...(m[2] === 'the battlefield' && { dest: 'battlefield' as const }), maxPow24: m[1] === 'X' ? X_N : Number(m[1]) }];
  if ((m = /^Return target (creature|artifact|enchantment|permanent) card with mana value (X|\d+) or less from your graveyard to the battlefield$/.exec(s))) return [{ kind: 'raiseDead', filter: m[1] as 'creature', dest: 'battlefield', maxCmc: m[2] === 'X' ? X_N : Number(m[2]) }];
  if (/^That creature is an? [a-z ]*[A-Z][a-z]+ in addition to its other (?:colors and )?types$/.test(s)) return [];
  // Distruzioni con filtro.
  if ((m = /^(Destroy|Exile) all (.+?)s( with (?:power|mana value) \d+ or (?:greater|less))?$/.exec(s))) {
    const f = `${/^[A-Z][a-z]+$/.test(m[2]) ? sing17(`${m[2]}s`) : m[2]}${m[3] ?? ''}`;
    if (filterSpec(f)) return [{ kind: 'destroyAllFilter', filter: f, exile: m[1] === 'Exile' }];
  }
  // Due bersagli in lotta.
  if (/^Target creature you control fights target creature you don't control$/.test(s)) return [{ kind: 'pump', power: 0, toughness: 0, keywords: [], target: 'creature you control' }, { kind: 'fight', target: "creature you don't control" }];
  if ((m = new RegExp(`^Its controller draws ${NUM_RE} cards?$`).exec(s))) return [{ kind: 'controllerDraws', n: num(m[1]) }];
  // Scavare tra le prime carte.
  if ((m = new RegExp(`^Look at the top ${NUM_RE} cards of your library\\. (?:You may reveal|Put) (?:a|an|one) (?:(.+?) card )?(?:from among them|of them) (?:and put it )?into your hand(?: and the other)?\\.? (?:Put )?the rest (?:on the bottom of your library(?: in (?:a random|any) order)?|into your graveyard)$`).exec(s))) {
    const f = m[2] ?? 'card';
    return [{ kind: 'dig', n: num(m[1]), filter: f, rest: /graveyard/.test(s) ? 'graveyard' : 'bottom', take: 1 }];
  }
  if ((m = new RegExp(`^Look at the top ${NUM_RE} cards of your library\\. Put one of them into your hand and the (?:other|rest) (on the bottom of your library|into your graveyard)(?: in any order)?$`).exec(s))) {
    return [{ kind: 'dig', n: num(m[1]), filter: 'card', rest: /graveyard/.test(m[2]) ? 'graveyard' : 'bottom', take: 1 }];
  }
  if ((m = new RegExp(`^Reveal the top ${NUM_RE} cards of your library\\. Put all (land|creature) cards revealed this way into your hand and the rest into your graveyard$`).exec(s))) {
    return [{ kind: 'dig', n: num(m[1]), filter: m[2], rest: 'graveyard', take: 99, all: true }];
  }
  if ((m = /^Untap (?:up to )?(two|three|four) target (.+?)s$/.exec(s))) {
    const f = filterFrom(m[2]);
    if (f) return Array.from({ length: num(m[1]) }, () => ({ kind: 'untap', target: f }) as Effect);
  }
  if ((m = new RegExp(`^[Pp]ut ${NUM_RE} \\+1/\\+1 counters? on (?:up to one )?target (.+)$`).exec(s))) {
    const f = filterFrom(m[2]);
    if (f) return [{ kind: 'counters', n: num(m[1]), on: 'target', filter: f }];
  }
  if ((m = /^Creatures you control with flying get ([+-]\d+)\/([+-]\d+) until end of turn$/.exec(s))) return [{ kind: 'pump', power: Number(m[1]), toughness: Number(m[2]), keywords: [], withFlying: true }];
  if ((m = /^Those creatures gain (.+?) until your next turn$/.exec(s))) {
    const kws = parseKeywordList(m[1]);
    if (kws) return [{ kind: 'pump', power: 0, toughness: 0, keywords: kws, untilNext: true }];
  }
  if (/^Tap target permanent, then untap another target permanent$/.test(s)) return [{ kind: 'tap', target: 'permanent' }, { kind: 'untap', target: 'permanent' }];
  if ((m = new RegExp(`^~ deals ${NUM_RE} damage to that player$`).exec(s))) return [{ kind: 'thatPlayer', what: 'damage', n: num(m[1]) }];
  if (/^That player loses the game$/i.test(s)) return [{ kind: 'thatPlayer', what: 'loseGame', n: 0 }];
  if ((m = /^It becomes an? [A-Z][a-z]+ in addition to its other types and gains (flying)$/.exec(s))) return [{ kind: 'custom', id: 'permFlying', same: true }];
  // Pedine con abilità tra virgolette.
  const qt = new RegExp(`^Create (${NUM_RE.slice(1, -1)}) (\\d+)/(\\d+) ([a-z ,]+?) ((?:[A-Z][a-z]+ ?)+) (artifact |enchantment )?creature tokens? with (?:([a-z ,]+?) and )?"(.+)"$`).exec(s)
    ?? new RegExp(`^Create (a) () ?()([a-z ,]+?) ((?:[A-Z][a-z]+ ?)+) ()creature token with (?:([a-z ,]+?) and )?"(.+)"$`).exec(s);
  if (qt) {
    const colors = tokenColors(qt[4]);
    const kws = (qt[7] ?? '').split(/,? and |, /).map((k) => k.trim()).filter(Boolean);
    const inner = qt[8].replace(/\bthis token\b/gi, 'This creature');
    const probe = scriptFor({ id: `tok:${inner}`, name: 'Pedina', manaCost: '', cmc: 0, colors: [], colorIdentity: [], keywords: [], layout: 'token', legality: 'legal', firstReleased: '', typeLine: 'Token Creature', oracleText: inner } as Card);
    if (colors && probe.fullySupported && kws.every((k) => (KNOWN_KEYWORDS as readonly string[]).includes(k))) {
      return [{ kind: 'token', n: num(qt[1]), power: Number(qt[2] || 0), toughness: Number(qt[3] || 0), colors, name: qt[5].trim(), keywords: kws as Keyword[], text: inner, ...tokTypes(qt[6]) }];
    }
  }
  return CUSTOM_LINES[s] ?? parseEffect9(s) ?? parseEffect16(s) ?? parseEffect17(s);
}

/** Effetti scritti apposta per una frase precisa (soprattutto abilità finali dei planeswalker). */
const CUSTOM_LINES: Record<string, Effect[]> = {
  "Target opponent's life total becomes 10": [{ kind: 'custom', id: 'lifeBecomes', n: 10 }],
  'Take two extra turns after this one': [{ kind: 'custom', id: 'extraTurns', n: 2 }],
  'Take an extra turn after this one': [{ kind: 'custom', id: 'extraTurns', n: 1 }],
  'Draw seven cards. Then if your library has no cards in it, you win the game': [{ kind: 'draw', n: 7 }, { kind: 'custom', id: 'winIfEmptyLibrary' }],
  "Exile each permanent with mana value X or less that's one or more colors": [{ kind: 'destroyAllFilter', filter: "permanent with mana value X or less that's one or more colors", exile: true }],
  'Destroy all other permanents except for lands and tokens': [{ kind: 'custom', id: 'wrathNonlandNontoken' }],
  'Put all creature cards from all graveyards onto the battlefield under your control': [{ kind: 'custom', id: 'massReanimate' }],
  'Return all permanent cards from your graveyard to your hand': [{ kind: 'custom', id: 'permanentsGraveToHand' }],
  'Return all nonland permanent cards with mana value 3 or less from your graveyard to the battlefield': [{ kind: 'custom', id: 'smallGraveToBattlefield', n: 3 }],
  'Return all enchantment cards from your graveyard to the battlefield': [{ kind: 'custom', id: 'enchantGraveToBattlefield' }],
  'Exile all cards from all graveyards': [{ kind: 'custom', id: 'exileAllGraveyards' }],
  'Put a +1/+1 counter on each creature you control and a loyalty counter on each other planeswalker you control': [{ kind: 'counters', n: 1, on: 'eachYours' }, { kind: 'custom', id: 'loyaltyOthers' }],
  'Draw a card. If you control three or more artifacts, draw two cards instead': [{ kind: 'custom', id: 'tezzDraw' }],
  "Creature spells you cast this turn can't be countered": [{ kind: 'custom', id: 'uncounterableCreatures' }],
  'At the beginning of the next end step, untap up to two lands': [{ kind: 'custom', id: 'endUntapLands', n: 2 }],
  'Create a 1/1 black and green Insect creature token, then mill a card. If an Insect card was milled this way, put a loyalty counter on ~ and repeat this process': [{ kind: 'custom', id: 'gristInsects' }],
  'You may sacrifice another permanent. If you do, you gain 1 life and draw a card': [{ kind: 'custom', id: 'vraskaSac' }],
  'Put any number of land cards from your hand onto the battlefield tapped': [{ kind: 'custom', id: 'landsFromHand' }],
  'Exile the top seven cards of your library. You may put any number of creature and/or land cards from among them onto the battlefield': [{ kind: 'custom', id: 'xenagosUlt' }],
  'Target player mills twenty cards': [{ kind: 'playerMill', n: 20, who: 'target' }],
  'Any number of target players each draw twenty cards': [{ kind: 'draw', n: 20 }],
  'Each opponent loses 3 life': [{ kind: 'eachOpponentLoses', n: 3 }],
  'You gain 7 life, draw seven cards, then put up to seven permanent cards from your hand onto the battlefield': [{ kind: 'gainLife', n: 7 }, { kind: 'draw', n: 7 }, { kind: 'custom', id: 'permanentsFromHand', n: 7 }],
  "Put target nonland permanent into its owner's library third from the top": [{ kind: 'custom', id: 'tuckThird' }],
  'Target creature you don\'t control phases out': [{ kind: 'custom', id: 'phaseOut' }],
  'Exile target tapped creature. You gain 2 life': [{ kind: 'exile', target: 'tapped creature' }, { kind: 'gainLife', n: 2 }],
  'Each opponent sacrifices a creature with the greatest power among creatures that player controls': [{ kind: 'custom', id: 'edictBiggest' }],
  "Exile all but the bottom card of target player's library": [{ kind: 'custom', id: 'exileLibraryButOne' }],
  'Flip five coins. Take an extra turn after this one for each coin that comes up heads': [{ kind: 'custom', id: 'coinTurns', n: 5 }],
};

/** Per gli effetti custom con bersaglio: il filtro. */
export const CUSTOM_TARGETS: Record<string, PermanentFilter | 'player' | 'opponent'> = {
  lifeBecomes: 'opponent',
  tuckThird: 'nonland permanent',
  phaseOut: "creature you don't control",
  exileLibraryButOne: 'player',
};

function parseEquipBonus(line: string): EquipBonus | undefined {
  const l = line.replace(/\.$/, '').replace(/^Enchanted (?:creature|land|permanent|artifact)\b/, 'Equipped creature');
  if (/^Equipped creature can't attack or block(?:, and its activated abilities can't be activated)?$/.test(l)) return { power: 0, toughness: 0, keywords: [], cantAttackOrBlock: true };
  if (/^Equipped creature can't block$/.test(l)) return { power: 0, toughness: 0, keywords: [], cantBlock: true };
  if (/^Equipped creature can't attack$/.test(l)) return { power: 0, toughness: 0, keywords: [], cantAttack15: true };
  {
    const g = /^Equipped creature (?:gets ([+-]\d+)\/([+-]\d+)(?:,| and)? )?(?:has (.+?),? and )?is goaded$/.exec(l);
    if (g) {
      const kws = g[3] ? parseKeywordList(g[3]) : [];
      if (!kws) return undefined;
      return { power: Number(g[1] ?? 0), toughness: Number(g[2] ?? 0), keywords: kws, goad15: true };
    }
  }
  if (/^You control enchanted (?:creature|permanent|artifact|land)$/.test(l)) return { power: 0, toughness: 0, keywords: [], control: true };
  if (/^Equipped creature can't be blocked$/.test(l)) return { power: 0, toughness: 0, keywords: [], unblockable: true };
  if (/^Equipped creature doesn't untap during its controller's untap step$/.test(l)) return { power: 0, toughness: 0, keywords: [], noUntap: true };
  let m = /^Equipped creature gets ([+-]\d+)\/([+-]\d+)(?: and has (.+))?$/.exec(l);
  if (m) {
    const kws = m[3] ? parseKeywordList(m[3]) : [];
    if (kws) return { power: Number(m[1]), toughness: Number(m[2]), keywords: kws };
  }
  m = /^Equipped creature has (.+)$/.exec(l);
  if (m) {
    const kws = parseKeywordList(m[1]);
    if (kws) return { power: 0, toughness: 0, keywords: kws };
  }
  return equipBonus19(l);
}

/** Ondata 19: "Equipped creature gets +N/+N, has X and "…", and is a Y in addition to its other types". */
function equipBonus19(l: string): EquipBonus | undefined {
  const m = /^Equipped creature ?(?:gets ([+-]\d+)\/([+-]\d+))?(?:(?:,| and)? ?(?:has|have) (.+?))?(?:,? and is (?:an? )?(.+?) in addition to its other (?:creature )?types)?$/.exec(l);
  if (!m || (!m[1] && !m[3] && !m[4])) {
    // Una regola della creatura stessa, concessa come testo ("attacks each combat if able", "can't block creatures with flying").
    const r = /^Equipped creature (?:gets ([+-]\d+)\/([+-]\d+)(?:,| and) )?(?:has ([a-z ,]+?),? and )?(.+)$/.exec(l);
    if (!r || /^(?:gets|has|have|is|loses)\b/.test(r[4])) return undefined;
    const kws = r[3] ? parseKeywordList(r[3]) : [];
    if (!kws) return undefined;
    const parts = grantOk19(`~ ${r[4]}`) ? [r[4]] : r[4].split(/,? and (?=can|attacks|blocks|must)/);
    if (!parts.every((p) => grantOk19(`~ ${p}`))) return undefined;
    return { power: Number(r[1] ?? 0), toughness: Number(r[2] ?? 0), keywords: kws, grant19: parts.map((p) => `~ ${p}`) };
  }
  const kq = m[3] ? kwq19(m[3]) ?? kwq20(m[3]) : { kws: [], grants: [] };
  if (!kq) return undefined;
  if (m[4] && !/^(?:[a-z]+ )?[A-Z][a-z]+(?: [A-Z][a-z]+)*$|^artifact$|^(white|blue|black|red|green) [A-Z][a-z]+$/.test(m[4])) return undefined;
  return { power: Number(m[1] ?? 0), toughness: Number(m[2] ?? 0), keywords: kq.kws, ...(kq.grants.length && { grant19: kq.grants }), ...(m[4] && { add19: m[4].replace(/^(white|blue|black|red|green) /, '') }) };
}

/** Ondata 19: un elenco di parole chiave e abilità tra virgolette ("flying and "{T}: …""). */
export function kwq19(text: string): { kws: Keyword[]; grants: string[] } | undefined {
  const grants: string[] = [];
  const rest = text.replace(/"([^"]+)"/g, (_x, q: string) => {
    grants.push(q.replace(/\.$/, ''));
    return '';
  }).replace(/,? and\s*$/, '').replace(/^\s*,?\s*(?:and )?/, '').replace(/,\s*,/g, ',').replace(/,?\s*and\s*,?\s*$/, '').replace(/,\s*$/, '').trim();
  if (!grants.length) return undefined;
  const kws = rest ? parseKeywordList(rest.replace(/^and /, '')) : [];
  if (!kws) return undefined;
  for (const g of grants) if (!grantOk19(g)) return undefined;
  return { kws, grants };
}

const GRANT_OK19 = new Map<string, boolean>();
/** Un'abilità concessa a una creatura ("~" = la creatura) che il motore sa gestire. */
export function grantOk19(text: string): boolean {
  const gk = pass28() + text;
  const hit = GRANT_OK19.get(gk);
  if (hit !== undefined) return hit;
  GRANT_OK19.set(gk, false);
  bumpMemo();
  const card = { id: `grant19:${text}`, name: 'Ospite Prova', manaCost: '{2}', cmc: 2, colors: [], colorIdentity: [], keywords: [], layout: 'normal', legality: 'legal', firstReleased: '', typeLine: 'Creature — Human', oracleText: `${text.replace(/~/g, 'Ospite Prova')}${KWLINE20.test(text) ? '' : '.'}`, power: '2', toughness: '2' } as unknown as Card;
  const sv = CUR16;
  const ok = scriptFor(card).unsupported.length === 0;
  CUR16 = sv;
  GRANT_OK19.set(gk, ok);
  bumpMemo();
  return ok;
}

const SINGULAR: Record<string, string> = { Elves: 'Elf', Wolves: 'Wolf', Dwarves: 'Dwarf', Merfolk: 'Merfolk', Faeries: 'Faerie', Zombies: 'Zombie', Sphinxes: 'Sphinx', Fungi: 'Fungus', Mice: 'Mouse', Werewolves: 'Werewolf', Allies: 'Ally', Kor: 'Kor', Slivers: 'Sliver', Phyrexians: 'Phyrexian' };
function singular(w: string): string {
  return SINGULAR[w] ?? (w.endsWith('ies') ? `${w.slice(0, -3)}y` : w.endsWith('s') ? w.slice(0, -1) : w);
}

function parseAnthem(line: string): Anthem | undefined {
  let l = line.replace(/\.$/, '');
  let chosenType = false;
  let subtype: string | undefined;
  if (/ of the chosen type/.test(l)) {
    chosenType = true;
    l = l.replace(/ of the chosen type( you control)?/, (_x, yc) => (yc ? ' you control' : ''));
  }
  let tm: RegExpExecArray | null;
  { const ot = /^Other (artifacts|enchantments) you control have (.+)$/.exec(l); if (ot) l = `Other ${ot[1].charAt(0).toUpperCase()}${ot[1].slice(1)} you control have ${ot[2]}`; }
  if ((tm = /^(Other )?([A-Z][a-z]+)(?: creatures)? you control (get|have) (.+)$/.exec(l)) && !/^(Other )?[Cc]reatures/.test(l)) {
    subtype = singular(tm[2]);
    l = `${tm[1] ?? ''}${tm[1] ? 'c' : 'C'}reatures you control ${tm[3]} ${tm[4]}`;
  }
  const a = parseAnthemBase(l);
  return a && { ...a, ...(chosenType && { chosenType }), ...(subtype && { subtype }) };
}

function parseAnthemBase(l: string): Anthem | undefined {
  const m = /^(Other )?[Cc]reatures you control get ([+-]\d+)\/([+-]\d+)(?: and have (.+))?$/.exec(l) ?? /^(Other )?[Cc]reatures you control have (.+)$/.exec(l);
  if (!m) return undefined;
  if (m.length === 3) {
    const kws = parseKeywordList(m[2]);
    return kws ? { others: !!m[1], power: 0, toughness: 0, keywords: kws } : undefined;
  }
  const kws = m[4] ? parseKeywordList(m[4]) : [];
  return kws ? { others: !!m[1], power: Number(m[2]), toughness: Number(m[3]), keywords: kws } : undefined;
}

/** Unisce "Choose one —" con le righe "•" che seguono. */
function mergeModes(lines: string[]): string[] {
  const out: string[] = [];
  for (const l of lines) {
    if (l.startsWith('•') && out.length && /[Cc]hoose (one|two|three|one or both|one or more|any number|up to one) —|[Cc]hoose one at random\. |[Cc]hoose one at random\.\n|[Cc]hoose one at random\.$|[Cc]hoose one that hasn't been chosen(?: this turn)? —|[Cc]hoose (two|three|four)\. You may choose the same mode more than once\.|Choose one\. If you control a commander as you cast ~, you may choose both instead\.|^Choose one\. If [^.]+, (?:you may )?choose (?:both|two) instead\./.test(out[out.length - 1])) out[out.length - 1] += `\n${l}`;
    else if (/^(?:\{P\})+ — /.test(l) && out.length && /[Cc]hoose up to \w+ \{P\} worth of modes\. You may choose the same mode more than once\./.test(out[out.length - 1])) out[out.length - 1] += `\n${l}`;
    else if (/^\+ \{/.test(l) && out.length && /^Spree/.test(out[out.length - 1])) out[out.length - 1] += `\n${l}`;
    else if (/^\d+(?:—\d+)? \| /.test(l) && out.length && /(?:\bRoll a (?:d\d+|six-sided die)\.|\n\d+(?:—\d+)? \| .*)$/.test(out[out.length - 1])) out[out.length - 1] += `\n${l}`;
    else out.push(l);
  }
  return out;
}

export function parseKeywordList(s: string): Keyword[] | undefined {
  const parts = s.split(/,? and |, /).map((k) => k.trim().toLowerCase()).filter(Boolean);
  return parts.every((k) => (KNOWN_KEYWORDS as readonly string[]).includes(k)) ? (parts as Keyword[]) : undefined;
}

/** "{2}, {T}, Sacrifice ~: Draw a card." e "Equip {2}". */
export function parseActivated(line: string): ActivatedAbility | undefined {
  const crew = /^Crew (\d+)$/.exec(line.replace(/\.$/, ''));
  if (crew) return { text: line, mana: '', tap: false, sacrifice: false, payLife: 0, discard: 0, sorcery: false, crew: Number(crew[1]), effects: [{ kind: 'crew' }] };
  const saddle = /^Saddle (\d+)$/.exec(line.replace(/\.$/, ''));
  if (saddle) return { text: line, mana: '', tap: false, sacrifice: false, payLife: 0, discard: 0, sorcery: true, crew: Number(saddle[1]), saddle: true, effects: [{ kind: 'crew' }] };
  const ms = /^Max speed — (.+)$/.exec(line);
  if (ms) {
    const inner = parseActivated(ms[1]);
    return inner && { ...inner, text: line, maxSpeed: true };
  }
  const equip = /^Equip ((?:\{(?:\d+|[WUBRGC]|[WUBRG]\/P|2\/[WUBRG]|[WUBRG]\/[WUBRG])\})+)$/.exec(line.replace(/\.$/, ''));
  if (equip) {
    return { text: line, mana: equip[1], tap: false, sacrifice: false, payLife: 0, discard: 0, sorcery: true, effects: [{ kind: 'attach', target: 'creature you control' }] };
  }
  // Ondata 23: "Equip Knight {1}" / "Equip Shaman, Warlock, or Wizard {1}" / "Equip creature token {1}".
  const eqs = /^Equip ([A-Za-z ,]+?) ((?:\{(?:\d+|[WUBRGC])\})+)$/.exec(line.replace(/\.$/, ''));
  if (eqs && !/^(?:commander|legendary creature|planeswalker|worthy)$/.test(eqs[1])) {
    const sp = eqs[1].replace(/, or /g, ' or ').replace(/, /g, ' or ');
    const f = filterFrom(/creature/.test(sp) ? `${sp} you control` : `${sp.split(' or ').map((x) => `${x} creature`).join(' or ')} you control`);
    if (f) return { text: line, mana: eqs[2], tap: false, sacrifice: false, payLife: 0, discard: 0, sorcery: true, effects: [{ kind: 'attach', target: f }] };
  }
  const loy = /^([+−-]?)(\d+|X): (.+)$/.exec(line);
  if (loy) {
    const effects = parseEffects(loy[3]);
    if (!effects) return undefined;
    if (loy[2] === 'X') return { text: line, mana: '', tap: false, sacrifice: false, payLife: 0, discard: 0, sorcery: true, loyalty: 0, loyaltyX: true, effects };
    const n = Number(loy[2]) * (loy[1] === '+' ? 1 : loy[1] ? -1 : 0);
    return { text: line, mana: '', tap: false, sacrifice: false, payLife: 0, discard: 0, sorcery: true, loyalty: loy[1] === '+' ? n : loy[1] ? n : 0, effects };
  }
  const m = /^([^:"]+): (.+)$/.exec(line);
  if (!m) return undefined;
  const ab: ActivatedAbility = { text: line, mana: '', tap: false, sacrifice: false, payLife: 0, discard: 0, sorcery: false, effects: [] };
  let rc: RegExpExecArray | null;
  for (const part of m[1].split(/,\s*/).flatMap((x) => (/^Remove .+ from ~ and sacrifice it$/.test(x.trim()) ? [x.trim().replace(/ and sacrifice it$/, ''), 'Sacrifice ~'] : [x]))) {
    let pt = part.trim();
    // Ondata 20: {X} nel costo di un'abilità attivata.
    const xs20 = (pt.match(/\{X\}/g) ?? []).length;
    if (xs20 && xs20 <= (groupOn30('activated') ? 3 : 2) && !ab.x11) {
      if (pt === 'Waterbend {X}') { ab.wb21 = true; pt = '{X}'; }
      pt = pt.replace(/\{X\}/g, '');
      ab.x11 = true;
      if (xs20 === 3) ab.x3 = true;
      if (xs20 === 2) ab.x2 = true;
      if (!pt) continue;
    }
    if (/^(?:\{(?:\d+|[WUBRGC]|[WUBRG]\/P|2\/[WUBRG]|[WUBRG]\/[WUBRG])\})+$/.test(pt)) ab.mana += pt;
    else if (pt === '{T}') ab.tap = true;
    else if (pt === '{Q}') ab.untap21 = true;
    else if ((rc = /^Waterbend (\{\d+\})$/.exec(pt))) { ab.mana += rc[1]; ab.wb21 = true; }
    else if (pt === 'Sacrifice ~') ab.sacrifice = true;
    else if (pt === 'Exile ~') ab.exileSelf10 = true;
    else if (pt === 'Remove a +1/+1 counter from ~') ab.removeCounters = { name: '+1/+1', n: 1 };
    else if ((rc = new RegExp(`^Remove ${NUM_RE} ([a-z]+) counters? from ~$`).exec(pt)) && rc[2] !== 'loyalty' && rc[1] !== 'X') ab.removeCounters = { name: rc[2], n: num(rc[1]) };
    else if (/^Sacrifice (?:a|an|another) (land|creature|artifact|enchantment|permanent|nonland permanent|token|black creature|[A-Z][a-z]+)$/.test(pt)) ab.sacCost = pt.replace(/^Sacrifice (?:a|an) /, '').replace(/^Sacrifice another /, 'another ');
    else if (/^Pay (\d+) life$/.test(pt)) ab.payLife = Number(/\d+/.exec(pt)![0]);
    else if (/^Pay (?:\{E\})+$/.test(pt)) ab.energy = (pt.length - 4) / 3;
    else if (/^Discard a card$/.test(pt)) ab.discard = 1;
    else if (!cost17p(ab, pt)) return undefined;
  }
  let body = m[2];
  if (ab.cost17 && /~ from your graveyard/.test(body) && !ab.cost17.every((c) => c.k === 'sac' && c.n === 1 && !c.x24 && !c.other) && !(W28 && /^Return ~ from your graveyard/.test(body) && ab.cost17.every((c) => ['sac', 'tap', 'exileGrave', 'discard', 'evid28', 'forage28', ...(W29 ? ['blight21', 'mill'] : []), ...(groupOn30('activated') ? ['bounce', 'c29'] : [])].includes(c.k) && !c.x24))) return undefined;
  if (/ Activate only if seven or more cards are in your graveyard\.?$/.test(body)) {
    ab.threshold = true;
    body = body.replace(/ Activate only if seven or more cards are in your graveyard\.?$/, '');
  }
  if (/ Activate only once each turn\.$/.test(body)) {
    ab.oncePerTurn = true;
    body = body.replace(/ Activate only once each turn\.$/, '');
  }
  const req10 = / Activate only if you control (a creature with power 4 or greater|three or more artifacts)\.?$/.exec(body);
  if (req10) {
    ab.requires10 = req10[1].startsWith('a creature') ? 'power4' : 'artifacts3';
    body = body.slice(0, req10.index);
  }
  if (/ Activate only as a sorcery\.$/.test(body)) {
    ab.sorcery = true;
    body = body.replace(/ Activate only as a sorcery\.$/, '');
  }
  const eff = parseEffects(body);
  if (!eff) return undefined;
  ab.effects = eff;
  return ab;
}

const TRIGGERS: [RegExp, TriggerEvent[]][] = [
  [/^When(?:ever)? ~ enters(?: the battlefield)? or attacks, (.+)$/, ['etb', 'attacks']],
  [/^When(?:ever)? ~ enters(?: the battlefield)? or dies, (.+)$/, ['etb', 'dies']],
  [/^When ~ enters(?: the battlefield)? or is put into a graveyard from the battlefield, (.+)$/, ['etb', 'dies']],
  [/^When(?:ever)? ~ enters(?: the battlefield)?, (.+)$/, ['etb']],
  [/^When(?:ever)? ~ dies, (.+)$/, ['dies']],
  [/^When ~ is put into a graveyard from the battlefield, (.+)$/, ['dies']],
  [/^When ~ becomes monstrous, (.+)$/, ['monstrous']],
  [/^When ~ exploits a creature, (.+)$/, ['exploits']],
  [/^At the beginning of (?:the upkeep of enchanted player|enchanted player's upkeep), (.+)$/, ['enchantedUpkeep']],
  [/^Whenever ~ attacks, (.+)$/, ['attacks']],
  [/^At the beginning of your upkeep, (.+)$/, ['upkeep']],
  [/^At the beginning of your end step, (.+)$/, ['endStep']],
  [/^At the beginning of your (?:first|precombat) main phase, (.+)$/, ['firstMain']],
  [/^At the beginning of the end step, (.+)$/, ['endStep']],
  [/^Whenever ~ deals combat damage to a player, (.+)$/, ['combatDamagePlayer']],
];

const WATCHERS: [RegExp, TriggerEvent, (m: RegExpExecArray) => TriggerFilter][] = [
  [/^(?:Landfall — )?Whenever a land (?:you control )?enters(?: the battlefield)?(?: under your control)?, (.+)$/, 'landfall', () => ({ whose: 'you' })],
  [/^Whenever an? (Plains|Island|Swamp|Mountain|Forest) (?:you control )?enters(?: the battlefield)?(?: under your control)?, (.+)$/, 'landfall', (m) => ({ whose: 'you', subtype: m[1] })],
  [/^Whenever a creature (?:you control )?with power (\d+) or greater enters(?: the battlefield)?(?: under your control)?, (.+)$/, 'creatureEtb', (m) => ({ whose: 'you', powerMin: Number(m[1]) })],
  [/^Whenever you draw a card, (.+)$/, 'draw', () => ({ whose: 'you' })],
  [/^Whenever an opponent draws a card, (.+)$/, 'draw', () => ({ whose: 'opponent' })],
  [/^Whenever a player draws a card, (.+)$/, 'draw', () => ({ whose: 'any' })],
  [/^Whenever a creature you control deals combat damage to a player, (.+)$/, 'creatureCombatDamage', () => ({ whose: 'you' })],
  [/^Whenever you cast (?:a|an) (noncreature |creature |instant or sorcery |artifact |enchantment |legendary |)spell, (.+)$/, 'cast', (m) => ({ whose: 'you', spell: m[1].trim() || undefined })],
  [/^Whenever (a|another) (nontoken )?creature you control dies, (.+)$/, 'creatureDies', (m) => ({ whose: 'you', other: m[1] === 'another', nontoken: !!m[2] })],
  [/^Whenever (a|another) (nontoken )?creature dies, (.+)$/, 'creatureDies', (m) => ({ whose: 'any', other: m[1] === 'another', nontoken: !!m[2] })],
  [/^Whenever a creature an opponent controls dies, (.+)$/, 'creatureDies', () => ({ whose: 'opponent' })],
  [/^Whenever you gain life, (.+)$/, 'gainLife', () => ({ whose: 'you' })],
  [/^Whenever you sacrifice (?:a|an|another) (land|creature|artifact|permanent|nontoken permanent|Treasure|Food|Clue), (.+)$/, 'sacrifice', (m) => ({ whose: 'you', spell: m[1] })],
  [/^Whenever (a|another) (nontoken )?creature (?:you control )?enters(?: the battlefield)?(?: under your control)?, (.+)$/, 'creatureEtb', (m) => ({ whose: /^[^,]*(?:you control|under your control)/.test(m[0]) ? 'you' : 'any', other: m[1] === 'another', nontoken: !!m[2] })],
];

function parseWatcher(line: string): { event: TriggerEvent; filter: TriggerFilter; effects?: Effect[] } | undefined {
  for (const [re, event, f] of WATCHERS) {
    const m = re.exec(line);
    if (!m) continue;
    const bodyRaw = m[m.length - 1];
    const body = bodyRaw.charAt(0).toUpperCase() + bodyRaw.slice(1);
    return { event, filter: f(m), effects: parseEffects(body) };
  }
  return undefined;
}

/** "Quando ~ entra, …": riconosce il momento; gli effetti sono undefined se non li sa eseguire. */
function parseTrigger(line: string): { events: TriggerEvent[]; effects?: Effect[] } | undefined {
  for (const [re, events] of TRIGGERS) {
    const m = re.exec(line);
    if (!m) continue;
    const body = m[1].charAt(0).toUpperCase() + m[1].slice(1);
    return { events, effects: parseEffects(body) };
  }
  return undefined;
}

const WORD_NUM = '(one|two|three|four|five|\\d+)';
function parseEntersTappedUnless(line: string): EntersTappedUnless | undefined {
  let m: RegExpExecArray | null;
  const l = line.replace(/\.$/, '');
  if (/^~ enters( the battlefield)? tapped unless you have two or more opponents$/.test(l)) return { kind: 'never' };
  if ((m = new RegExp(`^~ enters( the battlefield)? tapped unless you control ${WORD_NUM} or more other lands$`).exec(l))) return { kind: 'otherLandsAtLeast', n: num(m[2]) };
  if ((m = new RegExp(`^~ enters( the battlefield)? tapped unless you control ${WORD_NUM} or fewer other lands$`).exec(l))) return { kind: 'otherLandsAtMost', n: num(m[2]) };
  if ((m = new RegExp(`^~ enters( the battlefield)? tapped unless you control ${WORD_NUM} or more basic lands$`).exec(l))) return { kind: 'basicLandsAtLeast', n: num(m[2]) };
  if ((m = /^~ enters( the battlefield)? tapped unless you control an? (Plains|Island|Swamp|Mountain|Forest)(?:,? or an? (Plains|Island|Swamp|Mountain|Forest))?$/.exec(l))) {
    return { kind: 'controlLandType', types: [m[2], m[3]].filter(Boolean) as string[] };
  }
  if ((m = /^As ~ enters( the battlefield)?, you may pay (\d+) life\. If you don't, it enters( the battlefield)? tapped$/.exec(l))) return { kind: 'payLife', n: Number(m[2]) };
  return undefined;
}

function kwList(s: string): Keyword[] | undefined {
  const parts = s.split(/,? and |, /).map((k) => k.trim().toLowerCase()).filter(Boolean);
  return parts.every((k) => (KNOWN_KEYWORDS as readonly string[]).includes(k)) ? (parts as Keyword[]) : undefined;
}

/** Più frasi separate da punto: tutte devono essere riconosciute. */
/** Ondata 22: un "may" con bersagli dentro: i bersagli devono stare fuori (si scelgono al lancio), il "sì" lo ricorda. */
function fixMay22(effs: Effect[] | undefined): Effect[] | undefined {
  if (!effs || !effs.some((e) => e.kind === 'c9' && (e.id === 'may' || e.id === 'payMay') && (e.inner ?? []).some(effectNeedsTarget))) return effs;
  return effs.flatMap((e) => (e.kind === 'c9' && (e.id === 'may' || e.id === 'payMay') && (e.inner ?? []).some(effectNeedsTarget) ? [C9('clrDid22'), { ...e, inner: [C9('did22')] }, C9('ifDid22', { n: (e.inner ?? []).length }), ...(e.inner ?? [])] : [e]));
}

/** Ondata 25: "… where X is <conto>. You gain X life." = la X delle frasi dopo è lo stesso conto. */
function xShare25(text: string, r: Effect[] | undefined): Effect[] | undefined {
  if (!r || !/, where X is [^.]+\. /.test(text)) return r;
  const i = r.findIndex((e) => typeof (e as { count?: unknown }).count === 'string');
  if (i < 0) return r;
  const count = (r[i] as { count: string }).count;
  let changed = false;
  const out = r.map((e, j) => {
    if (j <= i || !['gainLife', 'draw', 'loseLife'].includes(e.kind) || (e as { n?: number }).n !== X_N || (e as { count?: string }).count) return e;
    changed = true;
    return { ...e, n: 1, count } as Effect;
  });
  return changed ? out : r;
}

export function parseEffects(text: string): Effect[] | undefined {
  // Terza lettura: prima il testo ritoccato dai moduli, poi, se non basta, quello originale.
  if (W29) { const t = pre29(text); if (t !== text) return parseEffects1(t) ?? parseEffects1(text); }
  return parseEffects1(text);
}
function parseEffects1(text: string): Effect[] | undefined {
  // "Those creatures" dopo "Untap all creatures you control" sono le stesse creature, non un tipo.
  text = text.replace(/^(Untap all creatures you control\. )Those creatures (?=get|gain)/, '$1Creatures you control ');
  text = text.replace(/^~ deals damage equal to twice its power /, "~ deals damage equal to twice ~'s power ");
  const r = xShare25(text, fixMay22(parseEffects0(text)));
  // Ondata 25: una frase che finisce dentro le virgolette ('… "This creature can't block." If X …').
  if (!r && /\.(") (?=[A-Z])/.test(text)) return fixMay22(parseEffects0(text.replace(/\.(") (?=[A-Z])/g, '$1. ')));
  // Ondata 25: "All nonartifact creatures get …" = "Nonartifact creatures get …".
  if (!r && / instead\b| instead\./.test(text)) { const a = parseInstead28(text); if (a) return a; }
  if (!r && W29) { const a = whole29(text); if (a) return a; }
  if (!r && /^All ([a-z-]+) creatures (?:get|gain) /.test(text)) return fixMay22(parseEffects0(text.replace(/^All ([a-z-]+)/, (_x, w: string) => w.charAt(0).toUpperCase() + w.slice(1))));
  return r;
}
function parseEffects0(text: string): Effect[] | undefined {
  { const sm = /^(.+?)\.? Each opponent attacking that player does the same\.?$/.exec(text); if (sm) { const inner = parseEffects(sm[1].replace(/^[Yy]ou (draw|gain)/, (_x, v: string) => v.charAt(0).toUpperCase() + v.slice(1))); return inner?.length && !inner.some(effectNeedsTarget) ? [C9('curseSame23', { inner })] : undefined; } }
  // Prima prova la riga intera (alcune forme contengono più frasi), poi frase per frase.
  // "It deals/gets …" all'inizio è la carta stessa; "… counter on it" solo se non c'è un bersaglio a cui riferirsi.
  // "Search … for A, B, and C. Reveal those cards, …" (Conflux) e "Search … for A. If …, instead search … for B. Reveal those cards, …" (Nissa's Triumph): la frase finale vale per ogni ricerca.
  text = text
    .replace(/^(Search your library for an? [^,.]+? card(?:, an? [^,.]+? card)*,? and an? [^,.]+? card)\. Reveal those cards, put them into your hand, then shuffle\b/, '$1, reveal them, put them into your hand, then shuffle')
    .replace(/^(Search your library for [^.]+?)\. (If you control [^.,]+, instead search your library for [^.]+?)\. (Reveal those cards, put them into your hand, then shuffle)\b/, (_x, a, b) => `${a}, reveal them, put them into your hand, then shuffle. ${b}, reveal them, put them into your hand, then shuffle`);
  // "Whenever a goaded creature attacks, it deals 1 damage to its controller" (Vengeful Ancestor): infligge danno la creatura, non questa carta.
  text = text.replace(/^[Ii]t (deals \d+ damage to its controller)\b/, 'The event creature $1');
  text = text.replace(/^[Ii]t (deals|gets|gains|explores|fights)\b/, '~ $1');
  text = text.replace(/(\.) X can't be 0\.?$/, '$1');
  if (/^Exile the Borg assimilated with ~, then return (?:it|them) to the battlefield under (?:its|their) owner's control\.?$/.test(text.trim())) return [C9('asmBack25')];
  // Ondata 26: "You may look at the top N…, then put them back in any order" (Mirri's Guile): guardare e riordinare è già facoltativo.
  text = text.replace(/^You may look at (the top \w+ cards of your library, then put them back in any order)/, 'Look at $1');
  if (/^Look at target player's hand\. You may choose a nonland card from it\. If you do, that player reveals the chosen card, puts it on the bottom of their library, then draws a card\.?$/.test(text.trim())) return [C9('clique26', { target: 'player' })];
  if (/^Choose a color\. Target opponent exiles the top X cards of their library\. For each card of the chosen color exiled this way, create a 1\/1 blue and black Faerie Rogue creature token with flying\.?$/.test(text.trim())) return [C9('oona26', { target: 'opponent', n: X_N })];
  if (/^Exile any number of cards from your hand face down\. Put that many cards from the top of your library into your hand\. Then look at the exiled cards and put them on top of your library in any order\.?$/.test(text.trim())) return [C9('scrollRack26')];
  // Ondata 26: "Roll a d20. <effetto> equal to the result" (Ancient Gold/Silver Dragon): il risultato diventa X.
  { const rd = /^[Rr]oll a d(\d+)\. (.+?)\.?$/.exec(text.trim()); if (rd && /equal to the result/.test(rd[2]) && !/\b(?:When you do|target)\b/.test(rd[2])) {
    const t2 = rd[2].replace(/^You create a number of (.+?) tokens? (with [^.]+? )?equal to the result/, (_x, a: string, w?: string) => `Create X ${a} tokens${w ? ` ${w.trim()}` : ''}`).replace(/^Draw cards equal to the result/, 'Draw X cards');
    const inner = t2 === rd[2] ? undefined : parseEffects(`${t2}.`);
    if (inner?.length && inner.some((x) => 'n' in x && x.n === X_N)) return [C9('rollX26', { n: Number(rd[1]), inner } as never)];
  } }
  if (/^[Cc]hoose target artifact card in your graveyard\. You may sacrifice an artifact\. If you do, return the chosen card to the battlefield\.?$/.test(text.trim())) return [C9('daretti26')];
  // Ondata 26: "[You may] reveal that many cards from the top of your library. Put an artifact card revealed this way into your hand and the rest into your graveyard" (Glint Raker).
  { const rv = /^(You may r|R)eveal that many cards from the top of your library\. Put an? (.+?) card revealed this way into your hand and the rest into your graveyard\.?$/.exec(text.trim()); if (rv && spec16Ok(rv[2])) { const e = C9('amt17', { s: `rev26:${rv[2]}` }); return [rv[1] === 'R' ? e : C9('may', { inner: [e] })]; } }
  if (/^[Ee]xile it\. When you do, return up to X target cards from your graveyard to your hand, where X is the number of opponents who have three or more poison counters\.?$/.test(text.trim())) return [C9('glissaRet26')];
  if (/^[Ee]ach opponent who has three or more poison counters exiles the top card of their library face down\. You may look at and play those cards for as long as they remain exiled, and you may spend mana as though it were mana of any color to cast those spells\.?$/.test(text.trim())) return [C9('ixhel26')];
  // Ondata 26: "Gain control of up to one target X for as long as you control ~" (Pyreswipe Hawk): come con un bersaglio.
  text = text.replace(/^Gain control of up to one target ([a-z]+) for as long as you control ~/, 'Gain control of target $1 for as long as you control ~');
  if (/^[Cc]reate a token that's a copy of that creature, except it's a Food artifact with "\{2\}, \{T\}, Sacrifice (?:this token|~): You gain 3 life," and it loses all other card types\.?$/.test(text.trim())) return [C9('foodCopy26')];
  // Ondata 26: carte "from outside the game" (desideri, Vivien Arkbow Ranger): in Commander qui non c'è una riserva, quindi non si prende nulla.
  if (/^You may (?:reveal|choose) an? (?:[a-z]+ )?card you own from outside the game(?:,| and) (?:reveal it, and )?put it into your hand\.?$/.test(text.trim())) return [C9('wish26')];
  // Ondata 26: Assimilare dal grimorio (The Borg Queen, Gift of Perfection).
  if (/^[Tt]arget opponent exiles cards from the top of their library until they exile a creature card\. Assimilate that card\. They put the rest on the bottom (?:of their library )?in a random order\.?$/.test(text.trim())) return [C9('asmDig25', { target: 'opponent' })];
  if (/^Each opponent reveals cards from the top of their library until they reveal a creature card\. Assimilate one of the creature cards revealed this way\. Then each opponent puts the other cards they revealed this way on the bottom of their library in a random order\.?$/.test(text.trim())) return [C9('asmDig25', { m: 1 })];
  // Ondata 25: "the next A spell and the next B spell you cast this turn have undaunted" (Võx) = due riduzioni di {1} per avversario.
  { const ud = /^[Tt]he next (.+?) spell and the next (.+?) spell you cast this turn have undaunted\.?$/.exec(text.trim()); if (ud) { const a = parseEffects(`The next ${ud[1]} spell you cast this turn costs {X} less to cast, where X is the number of opponents you have.`); const b = parseEffects(`The next ${ud[2]} spell you cast this turn costs {X} less to cast, where X is the number of opponents you have.`); if (a && b) return [...a, ...b]; } }
  // Ondata 24: "You may sacrifice another creature [you control]. If you do, … that creature's power".
  if (/^You may sacrifice (?:a|an|another) [a-z]+(?: you control)?\. If you do, /.test(text) && /\bthat (?:creature|artifact|permanent)'s (?:power|toughness|mana value)\b/.test(text)) text = text.replace(/^(You may sacrifice (?:a|an|another) [a-z]+) you control\./, '$1.').replace(/\bthat (creature|artifact|permanent)'s\b/g, "the sacrificed $1's");
  { const cd = /^Choose (artifact|creature|enchantment|land|planeswalker) or (artifact|creature|enchantment|land|planeswalker)\. (Destroy|Exile) all permanents of the chosen type\.?$/.exec(text.trim()); if (cd) return [C9('chDestroy24', { s: `${cd[1]}|${cd[2]}`, m: cd[3] === 'Exile' ? 1 : 0 })]; }
  { const cc = /^Choose (?:an? )?(.+?) you control\. Create a token that's a copy of it\.?$/.exec(text.trim()); const sp = cc ? cc[1].replace(/ or an? /g, ' or ') : ''; if (cc && spec16Ok(sp)) return [C9('chCopy24', { s: sp })]; }
  // Ondata 24: Terastodon: "… destroy up to three target X. For each permanent put into a graveyard this way, its controller creates a 3/3 green Elephant creature token."
  { const te = /^((?:You may )?[Dd]estroy up to (?:two|three|four) target .+?)\. For each (?:permanent|creature|land) put into a graveyard this way, its controller creates an? (\d+)\/(\d+) (white|blue|black|red|green|colorless) ([A-Z][a-z]+) creature token\.?$/.exec(text.trim());
    const r = te ? parseEffects(te[1]) : undefined;
    const inner = r?.length === 1 ? (r[0].kind === 'c9' && r[0].id === 'may' ? (r[0].inner as Effect[])[0] : r[0]) : undefined;
    if (te && r && inner?.kind === 'c9' && inner.id === 'multiT18') { const d = JSON.parse(String(inner.s)); if (d.v === 'destroy') { const col = ({ white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G', colorless: '' } as Record<string, string>)[te[4]]; const ni = { ...inner, s: JSON.stringify({ ...d, tok24: `${te[5]}|${te[2]}|${te[3]}|${col}` }) }; return r[0] === inner ? [ni] : [{ ...r[0], inner: [ni] } as Effect]; } } }
  // Ondata 24: "Sacrifice another creature. <X with that creature's power>" (Disciple of Bolas).
  { const sa = /^Sacrifice (a|another) (creature|artifact|permanent)\. (.+)$/.exec(text.trim());
    if (sa && /\bthat (?:creature|artifact|permanent)'s (?:power|toughness|mana value)\b/.test(sa[3])) { const r = parseEffects(sa[3].replace(/\bthat (creature|artifact|permanent)'s\b/g, "the sacrificed $1's")); if (r?.length) return [C9('sacYou16', { n: 1, s: sa[2], ...(sa[1] === 'another' && { m: 1 }) }), ...r]; } }
  // Ondata 24: Ilharg / Sneak Attack: "You may put a X card from your hand onto the battlefield [tapped and attacking]. [That creature gains haste.] [Return that creature to your hand | Sacrifice the creature | Exile it] at the beginning of the next end step."
  { const hb = /^You may put (?:a|an) (.+?) card from your hand onto the battlefield( tapped and attacking| tapped)?\.(?: (?:That creature|It) gains haste(?: until end of turn)?\.)?(?: (Return (?:that creature|it) to (?:your|its owner's) hand|Sacrifice (?:the|that) creature|Sacrifice it|Exile (?:it|that creature)) at the beginning of the next end step\.?)?$/.exec(text.trim());
    if (hb && spec16Ok(hb[1]) && (/gains haste/.test(text) || hb[3] || /attacking/.test(hb[2] ?? ''))) return [C9('handToBf17', { s: hb[1], m: /attacking/.test(hb[2] ?? '') ? 2 : hb[2] ? 1 : 0, n: (/gains haste/.test(text) ? 1 : 0), ...(hb[3] && { t24: /^Return/.test(hb[3]) ? 'bounce' : /^Sacrifice/.test(hb[3]) ? 'sac' : 'exile' }) } as never)]; }
  // Ondata 23: "Look at the top N cards of your library, then put …" = due frasi.
  text = text.replace(/^(Look at the top (?:\w+ )?cards? of your library), then (put(?! them back)|you may (?:put|reveal)|reveal|exile)\b/, (_x, a: string, v: string) => `${a}. ${v.charAt(0).toUpperCase()}${v.slice(1)}`);
  if (!/\btarget\b/.test(text)) text = text.replace(/\b([Rr]eturn) it to (the battlefield|its owner's hand)/g, '$1 ~ to $2');
  if (!/\btarget\b/.test(text)) text = text.replace(/\b([Pp]ut) it into its owner's library (second|third|fourth) from the top/g, "$1 ~ into its owner's library $2 from the top");
  if (!/\btarget\b/.test(text)) text = text.replace(/(with (?:a|an|one or more|no|one|two|three|four|five|six|seven|eight|nine|ten|X|\d+)(?: \S+)?)? counters? on it\b/g, (x, w) => (w ? x : x.replace(/it$/, '~')));
  const whole = parseEffectSentence(text);
  if (whole) return whole;
  // Ondata 22: "Tap any number of untapped X you control. <effetto> for each X tapped this way."
  { const ta = /^(?:You may )?[Tt]ap any number of untapped (.+?) you control\. (.+?)\.?$/s.exec(text); const sp = ta ? single16(ta[1].charAt(0).toLowerCase() + ta[1].slice(1)) ?? (/^[A-Z][a-z]+s$/.test(ta[1]) ? ta[1].slice(0, -1) : undefined) : undefined;
    if (ta && sp && /tapped this way/.test(ta[2])) { const inner = parseEffects(`${ta[2].replace(/\b(?:creature|[A-Z][a-z]+) tapped this way\b/g, 'creature tapped this way')}.`); if (inner?.length) return [C9('tapAny22', { s: sp, inner })]; } }
  // Ondata 22: "If COND, A. Otherwise, B." = "If COND, A. B unless COND."
  // Ondata 23: "A if C. Otherwise, B." = "If C, A. Otherwise, B."
  { const t2 = text.replace(/(^|\. )([A-Za-z~][^."]*?) if ([^,."]+)\. Otherwise, /g, (x, pre, a, c) => (!/^If /.test(a) && cond18(c) ? `${pre}If ${c}, ${a.charAt(0).toLowerCase()}${a.slice(1)}. Otherwise, ` : x)); if (t2 !== text) return parseEffects0(t2); }
  { const t2 = text.replace(/(^|\. )If ([^,."]+), ([^."]+)\. Otherwise, ([^,."]+)\./g, (x, pre, c, a, b) => (cond18(c) && !/^(?:you do|you don't|they do|it was kicked|~ was kicked)$/.test(c) ? `${pre}If ${c}, ${a}. ${b.charAt(0).toUpperCase()}${b.slice(1)} unless ${c}.` : x)); if (t2 !== text) return parseEffects0(t2); }
  const sentences = text.split(/(?<=\.)\s+/).filter(Boolean);
  // Ondata 23: "X reveals their hand. You choose ... from it. That player discards that card." resta un blocco unico.
  for (let i = 0; i + 2 < sentences.length; i++) {
    if (/reveals (?:their|his or her) hand\.$/.test(sentences[i]) && /^You (?:may )?choose .+\.$/.test(sentences[i + 1]) && /^(?:(?:That player|They) discards? that card|Exile that card|If you do, (?:(?:that player|they) discards? (?:that card|it)|exile (?:that card|it)))\.$/.test(sentences[i + 2])) sentences.splice(i, 3, `${sentences[i]} ${sentences[i + 1]} ${sentences[i + 2]}`);
  }
  const out: Effect[] = [];
  let prevS = '';
  let grpStart22 = 0;
  for (const s of sentences) {
    const hasTarget = out.some(effectNeedsTarget);
    let e: Effect[] | undefined;
    const it18 = /^It (gains (.+?)|can't be blocked this turn|fights (?:up to one )?target (.+?))( until end of turn)?\.?$/.exec(s);
    if (it18) {
      const selfRef = !hasTarget && /~/.test(prevS) && !/\b(token|card)\b/.test(prevS);
      if (selfRef) e = parseEffectSentence(s.replace(/^It /, '~ '));
      else if (hasTarget && it18[1] === "can't be blocked this turn") e = [C9('unblIt18')];
      else if (hasTarget && it18[3] && !it18[4]) {
        const f = filterFrom(it18[3]);
        if (f) e = [{ kind: 'fight', target: f }];
      } else if (hasTarget && it18[2] && !it18[4]) {
        const k = kwList(it18[2]);
        if (k) e = [C9('kwIt18', { s: k.join(',') })];
      }
      if (e) {
        out.push(...e);
        prevS = s;
        continue;
      }
    }
    // Ondata 20: "You may X. If you do, Y": Y solo se hai fatto X.
    // Ondata 22: "A. If COND, B instead." (B al posto di A se la condizione vale).
    const ins = /^If (.+?), (.+?) instead\.?$/.exec(s.replace(/^If ([^,]+), instead (.+?)\.?$/, 'If $1, $2 instead.').replace(/^(?!If )([^,]+?) instead if ([^,]+?)\.?$/, 'If $2, $1 instead.'));
    if (ins && out.length && grpStart22 < out.length && !/^you do|^you don't|^they do|^it was kicked|^~ was kicked/.test(ins[1])) {
      const cd = cond18(ins[1]);
      const A = out.slice(grpStart22);
      const nm22 = /\b(a|an|one|two|three|four|five|six|seven|eight|nine|ten|twice|\d+)\b(?= (?:damage|life|cards?|of those|\+1\/\+1|tokens?|[0-9]+\/[0-9]+))/.exec(ins[2]);
      if (cd && A.length === 1 && 'n' in A[0] && typeof A[0].n === 'number' && nm22 && !/\btarget\b/.test(ins[2]) && !/\bplus\b|, then |\band (?:\d+ damage|that|you|each|it|~)\b|\breveals?\b/.test(ins[2]) && !(W29 && /can't be prevented/.test(ins[2]))) {
        const nn = nm22[1] === 'twice' ? -2 : num(nm22[1]);
        out.splice(grpStart22, 0, C9('instN22', { s: cd, n: nn }));
        prevS = s;
        continue;
      }
      const Y = cd ? parseEffectSentence(cap(ins[2])) : undefined;
      if (cd && Y && !Y.some(effectNeedsTarget)) {
        out.splice(grpStart22, 0, C9('instA22', { s: cd, n: A.length }));
        out.push(C9('instB22', { s: cd, n: Y.length }), ...Y);
        prevS = s;
        continue;
      }
    }
    const prevGrp23 = grpStart22;
    grpStart22 = out.length;
    const ido = /^If you do, (.+?)\.?$/.exec(s);
    // Ondata 23: "X. If you can't/don't, Y" con X obbligatoria: Y solo se X non ha cambiato nulla.
    const icn = /^If you (?:can't|don't), (.+?)\.?$/.exec(s);
    if (icn && prevS && !/^(?:You may |If )/.test(prevS) && !/\bmay\b/.test(prevS) && out.length > prevGrp23) {
      const y = parseEffectSentence(cap(icn[1])) ?? parseEffects(`${cap(icn[1])}.`);
      if (y?.length) {
        out.splice(prevGrp23, 0, C9('snap23'));
        out.push(C9('snapDid23'), C9('ifNot23', { n: y.length }), ...y);
        prevS = s;
        continue;
      }
    }
    // Ondata 23: "If you do, A. Otherwise/If you don't, B." (B solo se l'azione precedente non è stata fatta).
    const odn = /^(?:Otherwise|If you don't), (.+?)\.?$/.exec(s);
    if (odn && /^If you do\b/.test(prevS) && out.length) {
      const y = parseEffectSentence(cap(odn[1])) ?? parseEffects(`${cap(odn[1])}.`);
      if (y?.length) {
        let k = -1;
        for (let i = out.length - 1; i >= prevGrp23; i--) { const o = out[i]; if (o.kind === 'c9' && o.id === 'ifDid22') { k = i; break; } }
        const ok = out[k];
        if (k >= 0 && ok.kind === 'c9') {
          out[k] = { ...ok, m: 1 };
          out.push(C9('ifNot23', { n: y.length }), ...y);
          prevS = s;
          continue;
        }
        let j = -1;
        for (let i = out.length - 1; i >= 0; i--) { const o = out[i]; if (o.kind === 'c9' && o.id === 'may' && !o.s) { j = i; break; } }
        const oj = out[j];
        if (j >= 0 && j === out.length - 1 && oj.kind === 'c9') {
          out[j] = { ...oj, inner: [...(oj.inner ?? []), C9('did22')] };
          out.splice(j, 0, C9('clrDid22'));
          out.push(C9('ifNot23', { n: y.length }), ...y);
          prevS = s;
          continue;
        }
      }
    }

    // Ondata 22: "Sacrifice ~. If you do, X" (X solo se ~ era ancora in campo).
    if (ido && /^(?:Sacrifice ~|Exile ~|Return ~ to its owner's hand)\.?$/.test(prevS) && out.length) {
      const y = parseEffectSentence(cap(ido[1])) ?? parseEffects(`${cap(ido[1])}.`);
      const last = out[out.length - 1];
      const k = last.kind === 'sacrificeSelf' ? 'sac' : last.kind === 'returnSelfToHand' ? 'bounce' : last.kind === 'c9' && last.id === 'exSelf20' && !last.n ? 'exile' : undefined;
      if (y && k && !y.some(effectNeedsTarget)) {
        out[out.length - 1] = C9('selfDo22', { s: k, inner: y });
        prevS = s;
        continue;
      }
    }
    if (ido && /^You may /.test(prevS) && out.length) {
      const y = parseEffectSentence(cap(ido[1])) ?? parseEffects(`${cap(ido[1])}.`);
      const last = out[out.length - 1];
      if (y && last.kind === 'c9' && last.id === 'may' && !y.some(effectNeedsTarget)) {
        out[out.length - 1] = { ...last, inner: [...(last.inner ?? []), ...y] };
        prevS = s;
        continue;
      }
      // Ondata 22: Y con bersagli dopo "You may X": X ricorda di essere stato fatto, Y lo controlla.
      if (y && last.kind === 'c9' && last.id === 'may' && !last.s && y.some(effectNeedsTarget) && !(last.inner ?? []).some(effectNeedsTarget)) {
        out[out.length - 1] = { ...last, inner: [...(last.inner ?? []), C9('did22')] };
        out.splice(out.length - 1, 0, C9('clrDid22'));
        out.push(C9('ifDid22', { n: y.length }), ...y);
        prevS = s;
        continue;
      }
      if (y && out.some(effectNeedsTarget) && !(last.kind === 'c9' && last.id === 'may')) {
        out.push(...y);
        prevS = s;
        continue;
      }
    }
    // Ondata 23: "X. If you do, Y" con X obbligatoria che può non riuscire ("Remove a counter from ~", "Exile a creature card from your graveyard"):
    // Y solo se X ha cambiato qualcosa nella partita.
    if (ido && !/^You may /.test(prevS) && prevS && out.length > prevGrp23 && !/^If /.test(prevS)) {
      const y = parseEffectSentence(cap(ido[1])) ?? parseEffects(`${cap(ido[1])}.`);
      if (y?.length) {
        out.splice(prevGrp23, 0, C9('snap23'));
        out.push(C9('snapDid23'), C9('ifDid22', { n: y.length }), ...y);
        prevS = s;
        continue;
      }
    }
    // Ondata 20: "That creature …" senza bersagli prima = la creatura dell'evento.
    const sj = /^(That creature|It) (.+?)\.?$/.exec(s);
    if (sj && !hasTarget && !(sj[1] === 'It' && /~/.test(prevS)) && !/\b(?:deals|it|its)\b/.test(sj[2])) {
      const inner = parseEffectSentence(`Target creature ${sj[2]}`);
      if (inner && inner.length >= 1 && inner.filter(effectNeedsTarget).length === 1 && effectNeedsTarget(inner[0])) {
        out.push(C9('subj20', { inner }));
        prevS = s;
        continue;
      }
    }
    if (/^You may choose new targets for the cop(?:y|ies)\.?$/.test(s) && out.some((x) => x.kind === 'c9' && /^copy/.test(x.id))) {
      prevS = s;
      continue;
    }
    // Ondata 23: "They gain K until end of turn" dopo un effetto di gruppo o pedine appena create.
    { const tg = /^(?:They|Those creatures|Those tokens|That token|It) gains? ([a-z ,]+?) until end of turn\.?$/.exec(s); const kws = tg ? kwList(tg[1]) : undefined;
      if (tg && kws?.length) {
        if (/\b[Cc]reate\b/.test(prevS) && /\btokens?\b/.test(prevS)) { out.push(...kws.map((k) => C9('newTok21', { s: k === 'haste' ? 'haste' : `kw23:${k}` }))); prevS = s; continue; }
        const gm = /\b(?:each|all) ((?:other )?(?:legendary |attacking |nontoken )?(?:creature|[A-Z][a-z]+))s? you control\b/.exec(prevS) ?? (/^Untap all creatures you control/.test(prevS) ? ['', 'creature'] : null);
        if (gm) { const g = parseEffectSentence(`${cap(gm[1])}s you control gain ${tg[1]} until end of turn`); if (g) { out.push(...g); prevS = s; continue; } }
      } }
    // Ondata 28: "Create a 0/0 token. Put X +1/+1 counters on it, where X is …": i segnalini vanno sulla pedina.
    if (W28 && /\b[Cc]reate an? [^.]*\btoken\b/.test(prevS)) {
      const pc = /^Put (.+?) \+1\/\+1 counters? on (?:it|~|that token)((?:,? (?:where X is|equal to|for each)) .+?)?\.?$/.exec(s);
      const inner = pc ? parseEffectSentence(`Put ${pc[1]} +1/+1 counter${pc[1] === 'a' ? '' : 's'} on ~${pc[2] ?? ''}`) : undefined;
      if (inner?.length === 1 && inner[0].kind === 'counters' && inner[0].on === 'self') { out.push(C9('tokCtr28', { inner })); prevS = s; continue; }
    }
    // Ondata 21: le pedine appena create ("That token gains haste", "Sacrifice them at the beginning of the next end step").
    if (/\b[Cc]reate\b/.test(sentences.slice(0, sentences.indexOf(s)).join(' '))) {
      const nt = /^(?:That token gains|Those tokens gain|They gain|It gains) haste(?: until end of turn)?\.?$/.test(s) ? 'haste' : /^(Exile|Sacrifice) (?:it|them|those tokens|that token|the tokens?) at the beginning of the next end step\.?$/.exec(s)?.[1];
      if (nt) {
        out.push(C9('newTok21', { s: nt.toLowerCase() }));
        prevS = s;
        continue;
      }
    }
    prevS = s;
    const it = /^(?:It|That creature) (gets|gains) (.+)$/.exec(s.replace(/\.$/, ''));
    if (it && hasTarget) {
      const inner = parseEffectSentence(`Target creature ${it[1]} ${it[2]}`);
      e = inner?.map((x) => (x.kind === 'pump' ? { ...x, same: true } : x));
    } else if (/^Untap (?:it|that creature)\.?$/.test(s) && hasTarget) e = [{ kind: 'untap', target: 'permanent', same: true }];
    else e = parseEffectSentence(s) ?? parseAnded(s) ?? parseThen(s);
    if (!e) return split20(sentences);
    out.push(...e);
  }
  return out;
}

/** "If C, A and B" / "A and B unless C": la condizione vale per tutti gli effetti, non solo per il primo o l'ultimo. */
function gated28(s: string): Effect[] | undefined {
  const t = s.replace(/\.$/, '');
  const m = /^(?:Then )?[Ii]f ([^,"]+), ([^"]+)$/.exec(t);
  const u = m ? null : /^([A-Z~][^"]*?) unless ([^,"]+)$/.exec(t);
  if (m && (/\binstead\b/.test(m[2]) || /^(?:you do|you don't|they do|they don't|that player does|that player doesn't)$/.test(m[1]))) return undefined;
  if (u && (/\b(?:unless|if)\b/i.test(u[1]) || /^(?:you|they|that player|its controller|any player|a player|an opponent) /.test(u[2]) && !/^you (?:control|have|attacked|gained|cast)/.test(u[2]))) return undefined;
  const c = m ? cond18(m[1]) : u ? cond18(u[2]) : undefined;
  if (!c || (u && c.includes('¦'))) return undefined;
  const body = cap(m ? m[2] : u![1]);
  const e = parseEffectSentence(body) ?? parseAnded(body) ?? parseThen(body);
  return e?.length ? [C9('if19', { s: JSON.stringify({ s: u ? `not22:${c}` : c, k: e.length }) }), ...e] : undefined;
}

/** "Scry 1, then draw a card": due effetti uniti da ", then". */
function parseThen(s: string): Effect[] | undefined {
  const parts = s.replace(/\.$/, '').split(/, then /);
  if (parts.length < 2) return undefined;
  { const g = gated28(s); if (g) return g; }
  const out: Effect[] = [];
  for (const p of parts) {
    const t = p.trim();
    const e = parseEffectSentence(t.charAt(0).toUpperCase() + t.slice(1));
    if (!e) return undefined;
    out.push(...e);
  }
  return out;
}

/** "You gain 1 life and draw a card": due effetti uniti da "and". */
function parseAnded(s: string): Effect[] | undefined {
  const parts = s.replace(/\.$/, '').split(/,? and (?=(?:you )?(?:draw|gain|lose|create|scry|surveil|put|each opponent)\b)/i);
  if (parts.length < 2) return undefined;
  { const g = gated28(s); if (g) return g; }
  const out: Effect[] = [];
  for (const p of parts) {
    const t = p.trim();
    const e = parseEffectSentence(t.charAt(0).toUpperCase() + t.slice(1));
    if (!e) return undefined;
    out.push(...e);
  }
  return out;
}

/** Le combinazioni ammesse da "choose one / one or both / two / one or more". */
function modalChoices(kind: string, n: number): number[][] {
  const all: number[][] = [];
  for (let mask = 1; mask < 1 << n; mask++) all.push([...Array(n).keys()].filter((i) => mask & (1 << i)));
  switch (kind) {
    case 'one':
      return all.filter((c) => c.length === 1);
    case 'one or both':
      return all.filter((c) => c.length <= 2);
    case 'two':
      return all.filter((c) => c.length === 2);
    case 'three':
      return all.filter((c) => c.length === 3);
    default:
      return all;
  }
}

/** "…choose one —" seguito dalle righe "•": i modi, se tutti eseguibili. */
function parseModal(raw: string): { head: string; modal: Modal; commanderBoth?: boolean; costs?: string[]; both21?: string } | undefined {
  const both = /^Choose one\. If you control a commander as you cast ~, you may choose both instead\.\n(.+)$/s.exec(raw);
  if (both) {
    const modes = both[1].split('\n').map((l) => parseEffects(l.replace(/^•\s*/, '')));
    if (!modes.every((x): x is Effect[] => !!x && x.length > 0)) return undefined;
    return { head: '', modal: { modes, choices: modalChoices('one or both', modes.length) }, commanderBoth: true };
  }
  const both21 = /^Choose one\. If ([^.]+?)(?: as you cast ~)?, (?:you may )?choose (?:both|two) instead\.\n(.+)$/s.exec(raw);
  if (both21) {
    const g = /^(?:it|~) was kicked$/.test(both21[1]) ? 'kicked' : cond18(both21[1]);
    const modes = both21[2].split('\n').map((l) => parseEffects(l.replace(/^•\s*/, '')));
    if (!g || modes.length !== 2 || !modes.every((x): x is Effect[] => !!x && x.length > 0)) return undefined;
    return { head: '', modal: { modes, choices: modalChoices('one or both', modes.length) }, both21: g };
  }
  const spree = /^Spree\n(.+)$/s.exec(raw);
  if (spree) {
    const lines = spree[1].split('\n').map((l) => new RegExp(`^\\+ (${COST}) — (.+)$`).exec(l));
    if (!lines.every(Boolean)) return undefined;
    const modes = lines.map((l) => parseEffects(l![2]));
    if (!modes.every((x): x is Effect[] => !!x && x.length > 0)) return undefined;
    return { head: '', modal: { modes, choices: modalChoices('any', modes.length) }, costs: lines.map((l) => l![1]) };
  }
  // Ondata 24: Stagioni (Bloomburrow): "Choose up to five {P} worth of modes".
  const paw = /^(.*?)[Cc]hoose up to (\w+) \{P\} worth of modes\. You may choose the same mode more than once\.\n(.+)$/s.exec(raw);
  if (paw) {
    const lines = paw[3].split('\n').map((l) => /^((?:\{P\})+) — (.+)$/.exec(l));
    if (!lines.every(Boolean)) return undefined;
    const modes = lines.map((l) => parseEffects(l![2]));
    if (!modes.every((x): x is Effect[] => !!x && x.length > 0)) return undefined;
    const w = lines.map((l) => l![1].length / 3);
    const cap = num(paw[2]);
    const choices: number[][] = [];
    const rec = (start: number, acc: number[], tot: number) => {
      if (acc.length) choices.push(acc);
      for (let i = start; i < modes.length; i++) if (tot + w[i] <= cap) rec(i, [...acc, i], tot + w[i]);
    };
    rec(0, [], 0);
    return { head: paw[1].trim(), modal: { modes, choices } };
  }
  const rep = /^(.*?)[Cc]hoose (two|three|four)\. You may choose the same mode more than once\.\n(.+)$/s.exec(raw);
  const un = /^(.*?)[Cc]hoose one that hasn't been chosen( this turn)? —\n(.+)$/s.exec(raw);
  if (un) {
    const modes = un[3].split('\n').map((l) => parseEffects(l.replace(/^•\s*/, '').replace(/^[A-Z][A-Za-z' -]+ — /, '')));
    if (!modes.every((x): x is Effect[] => !!x && x.length > 0)) return undefined;
    return { head: un[1].trim(), modal: { modes, choices: modalChoices('one', modes.length), un23: un[2] ? 'turn' : 'game' } };
  }
  const m = rep ?? /^(.*?)[Cc]hoose (one|two|three|one or both|one or more|any number) —\n(.+)$/s.exec(raw);
  if (!m) return undefined;
  const modes = m[3].split('\n').map((l) => parseEffects(l.replace(/^•\s*/, '').replace(/^[A-Z][A-Za-z' -]+ — /, '')));
  if (!modes.every((x): x is Effect[] => !!x && x.length > 0)) return undefined;
  return { head: m[1].trim(), modal: { modes, choices: rep ? repeatChoices(num(m[2]), modes.length) : modalChoices(m[2], modes.length) } };
}

/** Scelte con ripetizione (Confluenze): tutte le combinazioni non ordinate di k modi. */
function repeatChoices(k: number, n: number): number[][] {
  const out: number[][] = [];
  const rec = (start: number, acc: number[]) => {
    if (acc.length === k) return void out.push(acc);
    for (let i = start; i < n; i++) rec(i, [...acc, i]);
  };
  rec(0, []);
  return out;
}

/** Sostituisce la X pagata negli effetti. */
export function withX(effects: Effect[], x: number, x20 = false): Effect[] {
  return effects.map((e) => {
    // Ondata 22: un effetto con la sua X ("where X is …") non prende la X della magia.
    if (!x20 && (e as { x20?: string }).x20) return e;
    let r = 'n' in e && e.n === X_N ? ({ ...e, n: x } as Effect) : e;
    if ('maxMv' in r && r.maxMv === X_N) r = { ...r, maxMv: x } as Effect;
    if (r.kind === 'counter' && r.unless === X_N) r = { ...r, unless: x };
    if ('maxCmc' in r && r.maxCmc === X_N) r = { ...r, maxCmc: x } as Effect;
    if ('minCmc' in r && r.minCmc === X_N) r = { ...r, minCmc: x } as Effect;
    if ('maxPow24' in r && r.maxPow24 === X_N) r = { ...r, maxPow24: x } as Effect;
    if (r.kind === 'destroyAllFilter') r = { ...r, x };
    if (r.kind === 'token' && (r.power === X_N || r.toughness === X_N)) r = { ...r, power: r.power === X_N ? x : r.power, toughness: r.toughness === X_N ? x : r.toughness };
    if (r.kind === 'pump' && (Math.abs(r.power) === -X_N || Math.abs(r.toughness) === -X_N)) {
      const v = (k: number) => (k === X_N ? x : k === -X_N ? -x : k);
      r = { ...r, power: v(r.power), toughness: v(r.toughness) };
    }
    return r;
  });
}

const usesX = (effects: Effect[]) => effects.some((e) => !(e as { x20?: string }).x20 && (('n' in e && e.n === X_N) || (e.kind === 'token' && (e.power === X_N || e.toughness === X_N)) || (e.kind === 'counter' && e.unless === X_N) || (e.kind === 'pump' && (Math.abs(e.power) === -X_N || Math.abs(e.toughness) === -X_N))));

const cache = new WeakMap<Card, CardScript>();

/** Ondata 28: le regole generali più recenti valgono solo in una seconda lettura, fatta quando la prima lascia righe scoperte. */
let W28 = false;
/** Ondata 29: terza lettura, con le regole registrate dai moduli `mechanics/w29-*.ts` (vedi registry.ts). */
let W29 = false;
const pass28 = () => (W29 ? `29${area29()}${key30()}` : W28 ? '28' : '');
export const third29 = () => W29;
/** Ondata 29: la carta che si sta leggendo. */
let CUR29: Card | undefined;
export const cur29 = (): Card | undefined => CUR29;
/** Ondata 30: legge un testo d'effetto (o altro) con tutte le regole registrate, anche a partita in corso. */
export function with30<T>(f: () => T, w31 = wave31()): T {
  const was = [W28, W29] as const, area = area29(), k = key30();
  W28 = W29 = true;
  setArea29(undefined);
  setWave30(true, undefined, w31);
  try { return f(); } finally { [W28, W29] = was; setArea29((area || undefined) as Area29 | undefined); setWave30(k !== '', (k.slice(2) || undefined) as Group30 | undefined, k.startsWith('31')); }
}
/** Come `with30`, ma sempre con anche le regole dei moduli `w31-*` (per i testi letti durante la partita). */
export const with31 = <T>(f: () => T): T => with30(f, true);
const key29 = () => (W29 ? `${busy29()}${/\b(?:Instant|Sorcery)\b/.test(CUR29?.typeLine ?? '') ? 's' : ''}${/\{X\}/.test(`${CUR29?.manaCost}${CUR29?.oracleText}`) ? 'x' : ''}` : '');
let DEPTH28 = 0;
/** Letture da scartare: un filtro che ha inghiottito altre frasi, o un ritorno dal cimitero attivabile solo dal campo. */
function odd28(s: CardScript): boolean {
  return /"(?:filter|spec|sp)\\*":\\*"[^"]*(?:then shuffle|\. [A-Z])/.test(JSON.stringify(s)) || s.activated.some((a) => a.effects.some((e) => e.kind === 'c9' && e.id === 'graveSelf17'));
}
/** Frasi che la seconda lettura accetterebbe ma capirebbe male: meglio lasciarle scoperte. */
const REJECT28 = new RegExp([
  "As long as (?:equipped|enchanted) creature(?:'s)? [^,\\n]+, it (?:assigns|can attack)",
  'For each card drawn this way, discard a card unless',
  'It has "[^"]*in each graveyard',
  'That land becomes a 0/0[^.]+\\. Put an? ',
  "If it's paired with a creature, that creature also",
].join('|'));
/** "If kicked, instead choose target Y. Destroy it": la frase dopo vale anche senza kicker, e divisa in due si perderebbe. */
const REJECT29 = /evidence was collected, it has base power|instead choose target [^.]+\. (?:Return|Exile) the chosen/;
/**
 * Con le regole di tutte le aree insieme, "Until end of turn, A and B" può spezzarsi e A resterebbe per sempre; le carte
 * nell'elenco si leggerebbero solo in parte (rilette a mano): restano scoperte.
 */
const DOUBT29 = new Set(['Sivriss, Nightmare Speaker', 'Silent Assassin', "Dragon's Approach", "Sphinx's Approach", 'Earthshape', 'Reap', "Tsabo's Decree", 'Brenard, Ginger Sculptor', 'Awakened Awareness', 'Axis of Mortality', 'Delaying Shield', 'Fear of Abduction', 'Homer, the Hermit', 'Kain, Traitorous Dragoon', 'Parallax Dementia', 'The Revelations of Ezio', 'Mindlink Mech']);
function odd29(s: CardScript, card: Card): boolean {
  if (cleared30(card.name)) return false;
  if (DOUBT29.has(card.name)) return true;
  return /\buntil (?:end of turn|your next)/i.test(card.faces?.[0]?.oracleText ?? card.oracleText) && /"pump\\*":\[[^\]]*\](?:(?!"until).)*"until\\*":\\*"perm/.test(JSON.stringify(s));
}
/** Il gruppo della quarta lettura (ondata 30). */
export function groupOf30(card: Card, line: string): Group30 {
  const a = areaOf29(card, line);
  if (a === 'spells') return /\btarget\b/.test(line) ? 'spelltarget' : 'spellrest';
  if (a === 'triggers') return /^(?:When|Whenever) (?:~|this )/.test(line.replace(/^[A-Z][^—\n]{1,40} — /, '')) ? 'trigself' : 'trigother';
  return a;
}
/** L'area della terza lettura: dal tipo della carta e dalla prima riga rimasta scoperta. */
function areaOf29(card: Card, line: string): Area29 {
  if (/\b(?:Instant|Sorcery)\b/.test(card.faces?.[0]?.typeLine ?? card.typeLine)) return 'spells';
  const l = line.replace(/^[A-Z][^—\n]{1,40} — /, '');
  if (/^(?:When|Whenever|At the|At end)/.test(l)) return 'triggers';
  return /^[^".]*\{[^}]*\}[^".]*:|^[+−0]|^[^".]{3,80}: /.test(l) ? 'activated' : 'statics';
}
/** Ondata 30: la quarta lettura, con le regole dei moduli `mechanics/w30-*.ts` (vedi registry.ts). */
function fourth30(card: Card, before: CardScript): CardScript {
  const txt = card.faces?.[0]?.oracleText ?? card.oracleText;
  const was = [W28, W29];
  let best = before;
  const g = groupOf30(card, best.unsupported[0]);
  W28 = W29 = true;
  try {
    for (const [group, w31] of [[g, false], [undefined, false], [g, true], [undefined, true]] as const) {
      setArea29(group && areaOf29(card, before.unsupported[0]));
      setWave30(true, group, w31);
      if (!cleared30(card.name) && (REJECT28.test(txt) || REJECT29.test(txt) || REJECT30.test(txt) || REJECT30.test(txt.replaceAll(card.faces?.[0]?.name ?? card.name, '~')))) continue;
      cache.delete(card);
      if (DEPTH28 === 1 && (mano30(card.name) || mano30(card.faces?.[0]?.name ?? ''))) {
        const r = cardRules29(card, (c) => { CUR29 = c; try { return scriptFor(c); } finally { CUR29 = card; } });
        if (r) { best = r; break; }
      }
      const s = scriptFor0(card);
      if (s.unsupported.length < best.unsupported.length && !odd28(s) && !odd29(s, card)) best = s;
      if (best.unsupported.length && DEPTH28 === 1) {
        const r = cardRules29(card, (c) => { CUR29 = c; try { return scriptFor(c); } finally { CUR29 = card; } });
        if (r && !odd28(r) && !odd29(r, card)) best = r;
      }
      if (!best.unsupported.length) break;
    }
  } finally {
    setWave30(false);
    setArea29(undefined);
    [W28, W29] = was;
  }
  return best;
}
/** Ondata 32: una carta che ha preso un altro nome (Psychic Paper) si legge col suo nome vero, che è quello scritto nelle regole. */
function vero32(card: Card): Card {
  const n = String((card as { nm32?: string }).nm32), f = (t: string) => t.replaceAll(card.faces?.[0]?.name ?? card.name, n);
  const { nm32: _n, ...c } = card as Card & { nm32?: string };
  return { ...c, id: `${c.id}:vero32`, name: n, oracleText: f(c.oracleText), ...(c.faces?.length && { faces: [{ ...c.faces[0], name: n, oracleText: f(c.faces[0].oracleText) }, ...c.faces.slice(1)] }) };
}
export function scriptFor(card: Card): CardScript {
  const hit = cache.get(card);
  if (hit) return hit;
  if ((card as { nm32?: string }).nm32) { const s = scriptFor(vero32(card)); cache.set(card, s); return s; }
  DEPTH28++;
  const prev29 = CUR29;
  CUR29 = card;
  try {
    const first = scriptFor0(card);
    if (DEPTH28 > 1 || W28 || !first.unsupported.length) return first;
    if (REJECT28.test(card.faces?.[0]?.oracleText ?? card.oracleText)) { const b = fourth30(card, first); cache.set(card, b); return b; }
    cache.delete(card);
    W28 = true;
    const second = scriptFor0(card);
    let best = second.unsupported.length < first.unsupported.length && !odd28(second) ? second : first;
    const txt = card.faces?.[0]?.oracleText ?? card.oracleText;
    if (best.unsupported.length && !REJECT30.test(txt) && !REJECT30.test(txt.replaceAll(card.faces?.[0]?.name ?? card.name, '~')) && !REJECT29.test(txt)) {
      W29 = true;
      for (const area of [areaOf29(card, best.unsupported[0]), undefined]) {
        setArea29(area);
        cache.delete(card);
        const third = scriptFor0(card);
        if (third.unsupported.length < best.unsupported.length && !odd28(third) && (area || !odd29(third, card))) best = third;
        if (best.unsupported.length && DEPTH28 === 1) {
          const r = cardRules29(card, (c) => { CUR29 = c; try { return scriptFor(c); } finally { CUR29 = card; } });
          if (r && !odd28(r) && (area || !odd29(r, card))) best = r;
        }
        if (!best.unsupported.length) break;
      }
    }
    if (best.unsupported.length) best = fourth30(card, best);
    cache.set(card, best);
    return best;
  } finally {
    DEPTH28--;
    CUR29 = prev29;
    if (!DEPTH28) { W28 = W29 = false; setArea29(undefined); NO16.clear(); }
  }
}
/** "It" che è la creatura dell'evento, non questo permanente. */
const fix28 = (l: string) => (/^(?:This spell|~) costs |rather than pay |without paying its mana cost/.test(l) ? l.replace(/you've cast another /g, "you've cast a ") : l)
  // Prima di lanciarla, "another spell" è una qualsiasi già lanciata.
  .replace(/^(Whenever a permanent deals (?:combat )?damage to you, return) it to its owner's hand/, "$1 that permanent to its owner's hand")
  .replace(/(other creatures you control get [^.]+\. If that land is [^,]+,) those creatures get/, '$1 other creatures you control get')
  .replace(/^(Whenever (?:a|another) creature you control enters, if that creature is [^,]+, put .+ counters? on) it\.?$/, '$1 that creature.')
  .replace(/^(Whenever a creature dealt damage by (enchanted|equipped) creature this turn dies, put .+ counters? on) that creature\.?$/, '$1 $2 creature.');
function scriptFor0(card: Card): CardScript {
  const face = card.faces?.[0];
  const typeLine = frontTypeLine(card);
  const text = face ? face.oracleText : card.oracleText;
  const lines = joinInstead28(card, mergeModes(normalizeText(card, text, face?.name)), typeLine).map((l) => (W28 ? fix28(l) : l)).flatMap((l) => rewrite27(card, l)).flatMap((l) => {
    // Ondata 20: "~ has flying as long as COND" = "As long as COND, ~ has flying".
    const al = /^(~|Equipped creature|Enchanted creature) (has|gets|can't|can|is|assigns) (.+?) as long as (.+?)\.?$/.exec(l);
    if (al && !/\bas long as\b/.test(al[3]) && !/,/.test(al[4]) && !lineOk20(card, l)) {
      const c = al[4].replace(/^it's\b/, al[1] === '~' ? '~ is' : `${al[1].toLowerCase()} is`).replace(/^it\b/, al[1] === '~' ? '~' : al[1].toLowerCase());
      return [`As long as ${c}, ${al[1] === '~' ? '~' : al[1].toLowerCase()} ${al[2]} ${al[3]}.`];
    }
 // Ondata 21: "Whenever you cast an instant, sorcery, or Wizard spell," = "… an instant or sorcery or Wizard spell,".
    { const c3 = /^(Whenever (?:you cast|a player casts|an opponent casts) (?:a|an) )([a-zA-Z]+), ([a-zA-Z]+), or ([a-zA-Z]+) spell, (.+)$/.exec(l); if (c3) return [`${c3[1]}${c3[2]} or ${c3[3]} or ${c3[4]} spell, ${c3[5]}`]; }
 // Ondata 21: "During your turn, creatures you control get +1/+0" = "As long as it's your turn, …".
    { const ch = /^((?:I|II|III|IV|V|VI)(?:, (?:I|II|III|IV|V|VI))*) — ([A-Z][^—.]{1,30}) — (.+)$/.exec(l); if (ch && !lineOk20(card, l)) return [`${ch[1]} — ${ch[3]}`]; }
    // Ondata 22: parole-abilità senza significato di regole ("Domain — …"): si toglie il prefisso se la riga così non va.
    { const aw = /^(Domain|Converge|Ferocious|Raid|Delirium|Threshold|Morbid|Metalcraft|Hellbent|Corrupted|Coven|Parley|Radiance|Chroma|Undergrowth|Alliance|Celebration|Revolt|Formidable|Spell mastery|Adamant|Battalion|Constellation|Enrage|Fateful hour|Grandeur|Heroic|Inspired|Kinship|Lieutenant|Magecraft|Pack tactics|Valiant|Void|Descend \d+|Fathomless descent|Eerie|Survival|Flurry|Strange new worlds|Vivid|Infusion|Repartee|Battlefront) — (.+)$/.exec(l); if (aw && !lineOk20(card, l)) return [aw[2]]; }
    { const nw = /^([A-Z][^—\n]{1,40}) — (.+)$/s.exec(l); if (nw && !/^(Channel|Bloodrush|Renew|Forecast|Transmute|Ninjutsu|Reinforce|Craft|Waterbend|Firebending|Airbend|Earthbend|Disturb|Unearth|Scavenge|Outlast|Station|Prototype|Blitz|Spectacle|Dash|Embalm|Eternalize|Encore|Plot|Suspend|Foretell|Morph|Disguise|Cleave|Teamwork|Level up|Sneak|Warp|Offspring|Gift|Impending|Mobilize|Harmonize|Freerunning|Job select|Web-slinging|Mayhem|Paradigm|Specialize|Read ahead|Squad|Toxic|Ward|Escape|Flashback|Kicker|Overload|Miracle|Madness|Evoke|Emerge|Surge|Awaken|Entwine|Buyback|Retrace|Jump-start|Aftermath|Afterlife|Backup|Bargain|Casualty|Cipher|Companion|Daybound|Exploit|Fabricate|Mentor|Mutate|Partner|Ravenous|Riot|Soulbond|Spree|Training|Undying|Persist|Max speed|Visit|Exhaust|Boast|Power-up|To solve|Solved|Equip|Cycling|Crew|Saddle|Echo|Cumulative upkeep|Eminence|Hidden agenda|Double agenda|Council's dilemma|Will of the council|Secret council|Tempting offer|Join forces|Lieutenant|Sweep|Grandeur|Rulebreaker|Hero's Reward|Collect evidence|Celebration|Coven|I|II|III|IV|V|VI)$/i.test(nw[1]) && !/^[IVX]+(, [IVX]+)*$/.test(nw[1]) && !lineOk20(card, l) && lineOk20(card, nw[2])) return [nw[2]]; }
    if (/^~ enters tapped and doesn't untap during your untap step\.?$/.test(l)) return ['~ enters tapped.', "~ doesn't untap during your untap step."];
    { const ft = /^(Whenever ~ (?:attacks|becomes crewed|becomes tapped|deals combat damage to a player)) for the first time each turn, (.+?)\.?$/.exec(l); if (ft) return [`${ft[1]}, ${ft[2]}. This ability triggers only once each turn.`]; }
    { const ft = /^(Whenever [^,"]+?) for the first time each turn, (.+?)\.?$/.exec(l); if (ft && !lineOk20(card, l)) { const l2 = `${ft[1]}, ${ft[2]}. This ability triggers only once each turn.`; if (lineOk20(card, l2)) return [l2]; } }
    { const wh = /^(Whenever ~ attacks|Whenever ~ blocks|Whenever ~ attacks or blocks) while (.+?), (.+)$/.exec(l); if (wh && !/,/.test(wh[2]) && wh[2] !== "saddled") return [`${wh[1]}, if ${wh[2].replace(/\byou don't control\b/, "you control no").replace(/^you control no another\b/, 'you control no other')}, ${wh[3]}`]; }
    { const ds = /^When ~ enters during the declare (attackers|blockers) step, (.+)$/.exec(l); if (ds) return [`When ~ enters, if it's the declare ${ds[1]} step, ${ds[2]}`]; }
    { const ac = /^(As long as [^,"]+), (Enchanted|Equipped) (creature|permanent|artifact|land)\b(.*)$/.exec(l); if (ac) return [`${ac[1]}, ${ac[2].toLowerCase()} ${ac[3]}${ac[4]}`]; }
    { const hx = /^(~|Enchanted creature|Equipped creature|Enchanted permanent) can't be the target of spells or abilities your opponents control\.?$/.exec(l); if (hx) return [`${hx[1]} has hexproof.`]; }
    // Ondata 22: Casi ("To solve — COND" / "Solved — X").
    { const ts = /^To solve — ([^"]+?)\.(?: \(.*\))?$/.exec(l); if (ts) return [`At the beginning of your end step, if ${ts[1].charAt(0).toLowerCase()}${ts[1].slice(1)}, solve ~.`]; }
    { const sv = /^Solved — (.+)$/s.exec(l); if (sv) { const x = sv[1].replace(/\.$/, '');
      const hd = /^((?:When|Whenever|At) [^,]+), (.+)$/.exec(x);
      if (hd) return [`${hd[1]}, if ~ is solved, ${hd[2]}.`];
      if (/^[^"]*?: /.test(x)) return [`${x}. Activate only if ~ is solved.`];
      return [`As long as ~ is solved, ${x.charAt(0).toLowerCase()}${x.slice(1)}.`]; } }
    { const ea = /^(Enchanted|Equipped) (creature|permanent) ([^"]+?)\.?$/.exec(l); if (ea && !lineOk20(card, l)) { const parts = ea[3].split(/,? and (?=(?:has|gets|loses|can't|is|gains) )|, (?=(?:has|gets|loses|can't|is|gains) )/); if (parts.length > 1) { const ls = parts.map((x) => `${ea[1]} ${ea[2]} ${x}.`); if (ls.every((x) => lineOk20(card, x))) return ls; } } }
    // Ondata 22: il danno da combattimento a un giocatore è sempre a un avversario.
    { const co = /^((?:Whenever|When) [^,"]*?deals? combat damage to )(?:an opponent|one of your opponents)\b(.*)$/.exec(l); if (co && !lineOk20(card, l)) { const l2 = `${co[1]}a player${co[2]}`; if (lineOk20(card, l2)) return [l2]; } }
    // Ondata 22: "kicked with its {A} kicker" = primo/secondo kicker di "Kicker A and/or B".
    { const ko = /^Kicker ((?:\{[^}]+\})+) and\/or ((?:\{[^}]+\})+)$/m.exec(card.oracleText ?? ''); if (ko && / kicked with its \{/.test(l)) { const l2 = l.split(` kicked with its ${ko[1]} kicker`).join(' kicked with its first kicker').split(` kicked with its ${ko[2]} kicker`).join(' kicked with its second kicker'); if (l2 !== l) return [l2]; } }
    // Ondata 22: "Whenever X while ~ is in your graveyard, Y" = "Whenever X, if ~ is in your graveyard, Y".
    { const wg = /^((?:Whenever|When) [^,"]+?) while ~ is in your graveyard, (.+)$/.exec(l); if (wg) return [`${wg[1]}, if ~ is in your graveyard, ${wg[2]}`]; }
    // Ondata 22: "a number of N counters/tokens … equal to Z" = "X …, where X is Z".
    { const an = /^([^."]*?)\ba number of ([^."]+?) equal to ([^."]+?)\.?$/.exec(l); if (an && !/\bX\b/.test(l) && !lineOk20(card, l)) { const l2 = `${an[1]}X ${an[2]}, where X is ${an[3]}.`; if (lineOk20(card, l2)) return [l2]; } }
    // Ondata 22: "All creatures attack each combat if able" = concedono la regola a ciascuna.
    { const ma = /^(All creatures|Creatures|Creatures your opponents control|Creatures you control|Other creatures you control|Creatures target opponent controls) (attack|block|attack or block) each combat if able\.?$/.exec(l); if (ma && !lineOk20(card, l)) { const l2 = `${ma[1] === 'Creatures' ? 'All creatures' : ma[1]} have "~ ${ma[2] === 'attack' ? 'attacks' : ma[2] === 'block' ? 'blocks' : 'attacks or blocks'} each combat if able."`; if (lineOk20(card, l2)) return [l2]; } }
    // Ondata 22: "Whenever X while ~ has a C counter on it, Y" = "Whenever X, if ~ has a C counter on it, Y".
    { const wh = /^((?:Whenever|When) [^,"]+?) while (~ has (?:a|an|one or more) [^,"]+? counters? on it), (.+)$/.exec(l); if (wh && !lineOk20(card, l)) { const l2 = `${wh[1]}, if ${wh[2]}, ${wh[3]}`; if (lineOk20(card, l2)) return [l2]; } }
    { const ew = /^(~ enters with .+ counters? on) ~(\.?)$/.exec(l); if (ew && !lineOk20(card, l)) { const l2 = `${ew[1]} it${ew[2]}`; if (lineOk20(card, l2)) return [l2]; } }
    // Ondata 23: "... attack, they gain X" = le creature attaccanti.
    if (/^Whenever (?:one or more creatures you control|~ and at least \w+ other creatures|you) attack/.test(l) && /(?:, t|\. T)hey (?:gain|get) /.test(l) && !lineOk20(card, l)) { const l2 = l.replace(/, they (gain|get) /, ', attacking creatures you control $1 ').replace(/\. They (gain|get) /, '. Attacking creatures you control $1 '); if (lineOk20(card, l2)) return [l2]; }
    if (/^~ can't attack or block\.?$/.test(l)) return ["~ can't attack.", "~ can't block."];
    // Ondata 23: "Attacking Ninjas you control have X" = "Attacking Ninja creatures you control have X".
    { const ag = /^((?:Attacking|Untapped|Tapped|Blocking|Other|Nontoken|Legendary|White|Blue|Black|Red|Green) )?([A-Z][a-z]+) (tokens )?you control (have|get|gain) (.+)$/.exec(l);
      if (ag && !/^(?:Creature|Permanent|Artifact|Enchantment|Land|Planeswalker|Token)s?$/.test(ag[2]) && !lineOk20(card, l)) { const sg = ag[3] ? ag[2] : sing23(ag[2]) ?? ag[2]; const l2 = `${ag[1] ?? ''}${sg} creature${ag[3] ? ' tokens' : 's'} you control ${ag[4]} ${ag[5]}`; if (sg !== ag[2] || ag[3]) { if (lineOk20(card, l2)) return [l2]; } } }
    if (/protection from \w+ and from \w+/.test(l) && !lineOk20(card, l)) { const l2 = l.replace(/protection from (\w+) and from (\w+)/g, 'protection from $1 and protection from $2'); if (lineOk20(card, l2)) return [l2]; }
    { const ca = /^(Enchanted|Equipped) creature (gets [+-]\d+\/[+-]\d+)(?:, has ([a-z ]+?),)? and can't attack you(.*)$/.exec(l); if (ca && !lineOk20(card, l)) { const l1 = `${ca[1]} creature ${ca[2]}${ca[3] ? ` and has ${ca[3]}` : ''}.`; const l2 = `${ca[1]} creature can't attack you${ca[4].replace(/\.$/, '')}.`; if (lineOk20(card, l1) && lineOk20(card, l2)) return [l1, l2]; } }
    { const pk = /^((?:[A-Za-z ]+, )*[A-Za-z ]+), protection from (white|blue|black|red|green) and from (white|blue|black|red|green)$/.exec(l.replace(/\.$/, '')); if (pk && !lineOk20(card, l)) { const ls = [pk[1], `Protection from ${pk[2]} and from ${pk[3]}`]; if (ls.every((x) => lineOk20(card, x))) return ls; } }
    { const kp = /^((?:[A-Za-z ]+, )*[A-Za-z ]+), ((?:protection|hexproof) from .+)$/.exec(l.replace(/\.$/, '')); if (kp && !/ and from /.test(kp[2]) && !lineOk20(card, l)) { const ls = [kp[1], kp[2].charAt(0).toUpperCase() + kp[2].slice(1)]; if (ls.every((x) => lineOk20(card, x))) return ls; } }
    { const ao = /^Whenever ~ and at least one other ([^,]+?) attack, (.+)$/.exec(l); if (ao && !lineOk20(card, l)) { const sp = ao[1] === 'creature' ? 'creature' : (sing23(ao[1]) ?? ao[1]); const l2 = `Whenever ~ attacks, if you control another attacking ${sp}, ${ao[2]}`; if (lineOk20(card, l2)) return [l2]; } }
    { const od = /^Whenever ~ (deals combat damage to a player|attacks|blocks|becomes blocked|is dealt damage) or (dies|deals combat damage to a player|attacks|blocks), (.+)$/.exec(l); if (od && !lineOk20(card, l)) { const a1 = `Whenever ~ ${od[1]}, ${od[3]}`; const a2 = `${od[2] === 'dies' ? 'When' : 'Whenever'} ~ ${od[2]}, ${od[3]}`; if (lineOk20(card, a1) && lineOk20(card, a2)) return [a1, a2]; } }
    // Ondata 23: "Whenever you cast a X spell or a Y you control enters, E", "When ~ enters and whenever it ..., E", "enters or dies" = due inneschi.
    if (!lineOk20(card, l)) {
      const cs = /^Whenever (you cast [^,]+?) or (an? [^,]+? enters(?: [^,]*?)?), (.+)$/.exec(l);
      if (cs) { const a1 = `Whenever ${cs[1]}, ${cs[3]}`; const a2 = `Whenever ${cs[2]}, ${cs[3]}`; if (lineOk20(card, a1) && lineOk20(card, a2)) return [a1, a2]; }
      const ew = /^When ~ enters(?: the battlefield)? and whenever (?:it|~) ([^,]+), (.+)$/.exec(l);
      if (ew) { const a1 = `When ~ enters, ${ew[2]}`; const a2 = `Whenever ~ ${ew[1]}, ${ew[2]}`; if (lineOk20(card, a1) && lineOk20(card, a2)) return [a1, a2]; }
      const ed = /^Whenever ((?:another |a |an )[^,]+?) (enters|dies|attacks|blocks) or (enters|dies|attacks|blocks|leaves the battlefield), (.+)$/.exec(l);
      if (ed) { const a1 = `Whenever ${ed[1]} ${ed[2]}, ${ed[4]}`; const a2 = `Whenever ${ed[1]} ${ed[3]}, ${ed[4]}`; if (lineOk20(card, a1) && lineOk20(card, a2)) return [a1, a2]; }
    }
    // Ondata 23: "Whenever ~ or another X <evento>, E" = due inneschi separati.
    { const oa = /^Whenever ~ or another ([^,]+?) (leaves the battlefield|dies|enters|attacks|blocks|becomes tapped|becomes the target of [^,]+|deals combat damage to a player|is dealt damage), (.+)$/.exec(l); if (oa && !lineOk20(card, l)) { const v1 = oa[2].replace(/^(enters|attacks|blocks|dies)$/, '$1'); let l1 = `Whenever ~ ${v1}, ${oa[3]}`; if (!lineOk20(card, l1)) l1 = `When ~ ${v1}, ${oa[3]}`; const l2 = `Whenever another ${oa[1]} ${oa[2]}, ${oa[3]}`; if (lineOk20(card, l1) && lineOk20(card, l2)) return [l1, l2]; } }
    // Ondata 23: "a X is put into an opponent's graveyard from the battlefield" = "a X an opponent controls dies".
    { const og = /^When(?:ever)? (a|an|another) ([^,]+?) (?:is put into an opponent's graveyard from the battlefield|an opponent controls is put into a graveyard from the battlefield), (.+)$/.exec(l); if (og && !lineOk20(card, l)) { const l2 = `Whenever ${og[1]} ${og[2]} an opponent controls dies, ${og[3]}`; if (lineOk20(card, l2)) return [l2]; } }
    // Ondata 22: trigger riflessivo "When you do, Y" ~ "If you do, Y"
    if (/\bWhen you do, /.test(l) && !lineOk20(card, l)) { const l2 = l.replace(/\bWhen you do, /g, 'If you do, '); if (lineOk20(card, l2)) return [l2]; const l3 = l.replace(/([.]) When you do, /g, '$1 Then '); if (l3 !== l && lineOk20(card, l3)) return [l3]; }
    // Ondata 22: "Equip—<costo non di mana>" = "<costo>: Attach ~ to target creature you control. Activate only as a sorcery."
    { const eq = /^Equip—([^"]+?)\.?$/.exec(l); if (eq && !lineOk20(card, l)) { const l2 = `${eq[1]}: Attach ~ to target creature you control. Activate only as a sorcery.`; if (lineOk20(card, l2)) return [l2]; } }
    // Ondata 22: "Whenever X during your turn, Y" = "Whenever X, if it's your turn, Y".
    { const dt = /^((?:Whenever|When) [^,"]+?) during (your|an opponent's|each opponent's) turn, (?!if )(.+)$/.exec(l); if (dt && !lineOk20(card, l)) { const l2 = `${dt[1]}, if it's ${dt[2] === 'your' ? '' : 'not '}your turn, ${dt[3]}`; if (lineOk20(card, l2.replace(/ This ability triggers only once each turn\.?$/, ''))) return [l2]; } }
    { const dy = /^During your turn, (?!you may|prevent|spells|as long as|if )([^"]+)$/.exec(l); if (dy && !lineOk20(card, l)) return [`As long as it's your turn, ${dy[1]}`]; }
    // Ondata 23: "~ can't be blocked if C" / "~ can't attack [or block] unless C" = "As long as [not] C, …".
    { const cb = /^(~ can't be blocked|~ has [a-z ]+|~ gets [+-]\d+\/[+-]\d+) if ([^,"]+?)\.?$/.exec(l); if (cb && !lineOk20(card, l) && cond18(cb[2])) { const l2 = `As long as ${cb[2]}, ${cb[1]}.`; if (lineOk20(card, l2)) return [l2]; } }
    // Ondata 23: "If C, ~ costs {N} less to cast" = "~ costs {N} less to cast if C".
    { const ic = /^If ([^,"]+), ~ costs (\{\d+\}) less to cast\.?$/.exec(l); if (ic && !lineOk20(card, l)) { const l2 = `~ costs ${ic[2]} less to cast if ${ic[1]}.`; if (lineOk20(card, l2)) return [l2]; } }
    // Ondata 23: "a creature you control that's <aggettivi> <verbo>" = "a <aggettivi> creature you control <verbo>".
    { const tq = /^((?:Whenever|When) )an? (creature|permanent|artifact|nontoken creature) (you control|an opponent controls) that's ((?:[a-z-]+)(?: or [a-z-]+)?) ([^,"]+, .+)$/.exec(l); if (tq && !lineOk20(card, l)) { const l2 = `${tq[1]}${/^[aeiou]/.test(tq[4]) ? 'an' : 'a'} ${tq[4]} ${tq[2]} ${tq[3]} ${tq[5]}`; if (lineOk20(card, l2)) return [l2]; } }
    // Ondata 24: "Each [other] creature you control gets +N/+N as long as it's [not] attacking [or blocking]".
    { const ea = /^Each (other )?creature you control gets ([+-]\d+\/[+-]\d+) as long as it's (not )?(attacking or blocking|attacking|blocking)\.?$/.exec(l); if (ea && !lineOk20(card, l)) { const w = ea[3] ? ea[4].split(' or ').map((x) => `non${x}`).join(' ') : ea[4] === 'attacking or blocking' ? '' : ea[4]; if (w) { const l2 = `${ea[1] ? 'Other' : 'All'} ${w} creatures you control get ${ea[2]}.`; if (lineOk20(card, l2)) return [l2]; } } }
    // Ondata 25: "<gruppo> have flying, …, and ward {2}" = parole chiave + ward a parte.
    { const gw = /^(.+? (?:have|has)) (.+?),? and ward \{(\d+)\}\.?$/.exec(l); if (gw && !lineOk20(card, l)) { const ls = [`${gw[1]} ${gw[2].replace(/, ([a-z ]+)$/, ', and $1').replace(/^([a-z ]+), and ([a-z ]+)$/, '$1 and $2')}.`, `${gw[1]} ward {${gw[3]}}.`]; if (ls.every((x) => lineOk20(card, x))) return ls; } }
    // Ondata 25: "<gruppo> have menace and "Whenever a creature blocks ~, …"" = due righe.
    { const gq = /^(.+? (?:have|has)) ([a-z ]+) and (".+")\.?$/.exec(l); if (gq && !lineOk20(card, l)) { const ls = [`${gq[1]} ${gq[2]}.`, `${gq[1]} ${gq[3]}`]; if (ls.every((x) => lineOk20(card, x))) return ls; } }
    // Ondata 25: "<X> spells you cast have affinity for artifacts" = costano {1} in meno per ogni artefatto.
    { const af = /^(.+?) spells you cast have affinity for ([a-z]+)s\.?$/.exec(l); if (af && !lineOk20(card, l)) { const l2 = `${af[1]} spells you cast cost {1} less to cast for each ${af[2]} you control.`; if (lineOk20(card, l2)) return [l2]; } }
    // Ondata 25: "Menace, toxic 1" = parole chiave + "Toxic 1".
    { const tx = /^(.+), (toxic|bushido) (\d+)\.?$/i.exec(l); if (tx && !lineOk20(card, l)) { const ls = [tx[1], `${tx[2][0].toUpperCase()}${tx[2].slice(1).toLowerCase()} ${tx[3]}`]; if (ls.every((x) => lineOk20(card, x))) return ls; } }
    // Ondata 24: "if you have fewer than N cards in hand, draw cards equal to the difference" (Doctor Octopus).
    { const df = /^(At the beginning of [^,"]+), if you have fewer than ([a-z]+) cards in (?:your )?hand, draw cards equal to the difference\.?$/.exec(l); if (df && !lineOk20(card, l)) { const l2 = `${df[1]}, draw cards until you have ${df[2]} cards in hand.`; if (lineOk20(card, l2)) return [l2]; } }
    // Ondata 23: "{3}, {T} or {U}, {T}: X" (Schegge) = due abilità attivate.
    { const sh = /^((?:\{[^}]+\}(?:, )?)+) or ((?:\{[^}]+\}(?:, )?)+): (.+)$/.exec(l); if (sh && !lineOk20(card, l)) { const ls = [`${sh[1]}: ${sh[3]}`, `${sh[2]}: ${sh[3]}`]; if (ls.every((x) => lineOk20(card, x))) return ls; } }
    // Ondata 23: "All Xs get +N/+N and are goaded" = due righe.
    { const ag = /^(All [^,"]+?) get ([+-]\d+\/[+-]\d+) and are goaded\.?$/.exec(l); if (ag && !lineOk20(card, l)) { const ls = [`${ag[1]} get ${ag[2]}.`, `${ag[1]} are goaded.`]; if (ls.every((x) => lineOk20(card, x))) return ls; } }
    { const cu = /^(~ can't (?:attack|block|attack or block)) unless ([^,"]+?)\.?$/.exec(l); if (cu && !lineOk20(card, l) && cond18(cu[2])) { const l2 = `As long as NOT⟨${cu[2]}⟩, ${cu[1]}.`; if (lineOk20(card, l2)) return [l2]; } }
 // Ondata 21: "When a creature … enters, …" (non "When ~") si legge come "Whenever …".
    { const wn = /^When (a|an|another|one or more|an opponent|a player|you|equipped creature|enchanted creature) (.+)$/.exec(l); if (wn && !lineOk20(card, l)) { const l2 = `Whenever ${wn[1]} ${wn[2]}`; if (lineOk20(card, l2)) return [l2]; } }
 // Ondata 21: "If you revealed a Dragon card or controlled a Dragon as you cast ~" / "If a Dragon was beheld" = come "if kicked".
    { const rv = l.replace(/\b(if )?you revealed an? [A-Z][a-z]+ card or (?:controlled|chose) an? [A-Z][a-z]+ as you cast ~/i, (x, f) => (f ? (f[0] === 'I' ? 'If ~ was kicked' : 'if it was kicked') : 'it was kicked')).replace(/\bIf an? [A-Z][a-z]+ (?:creature )?was beheld\b/, 'If ~ was kicked').replace(/\bIf ~'s additional cost was paid\b/, 'If ~ was kicked');
      if (rv !== l) { const r2 = rv.replace(/^If it was kicked, /, 'If ~ was kicked, ').replace(/^(.+?) if it was kicked\.$/, 'If ~ was kicked, $1.'); return [r2]; } }
 // Ondata 21: "When A and whenever B, E" = due inneschi separati.
    { const aw = /^(When|Whenever|At) ([^,"]+?) and (whenever|when|at) ([^,"]+?), (.+)$/.exec(l);
      if (aw && !/only once/.test(l) && !lineOk20(card, l)) { const l1 = `${aw[1]} ${aw[2]}, ${aw[5]}`; const l2 = `${aw[3] === 'at' ? 'At' : 'Whenever'} ${aw[4]}, ${aw[5]}`; if (lineOk20(card, l1) && lineOk20(card, l2)) return [l1, l2]; } }
 // Ondata 21: "This effect doesn't remove ~." non cambia nulla (la protezione qui non fa cadere le Aure).
    if (/ This effect doesn't remove ~\.$/.test(l)) return [l.replace(/ This effect doesn't remove ~\.$/, '')];
 // Ondata 21: "Defender; reach" = "Defender, reach".
    if (/^[A-Z][a-z]+(?: [a-z]+)?(?:; [a-z]+(?: [a-z]+)?)+\.?$/.test(l)) return [l.replace(/; /g, ', ')];
    // Ondata 20: "Each creature you control <regola>" = "Creatures you control have "~ <regola>."".
    const ec = /^Each creature you control( with [^,"]+?)? (can't be blocked by more than one creature|can block an additional creature each combat)\.?$/.exec(l);
    if (ec && !lineOk20(card, l)) return [`Creatures you control${ec[1] ?? ''} have "~ ${ec[2]}."`];
    // "Search … for a basic land card. If ~ was kicked, instead search … for a basic land card and a Shrine card. Reveal those cards, …" (Aang's Journey): la seconda carta si aggiunge.
    const two = /^Search your library for (an? [^.]+? card)\. If ~ was kicked, instead search your library for \1 and (an? [^.]+? card)\. Reveal those cards, put them into your hand, then shuffle\.?$/.exec(l);
    if (two) return [`Search your library for ${two[1]}, reveal it, put it into your hand, then shuffle.`, `If ~ was kicked, search your library for ${two[2]}, reveal it, put it into your hand, then shuffle.`];
    // Ondata 20: "Effetto. If ~ was kicked, altro effetto" diventa due righe, come se il kicker fosse a parte.
    const k = /^(?!When|Whenever|At )(.+?\.) If (?:~|it) was kicked, (.+)$/.exec(l);
    if (!k || /\n/.test(l) || parseEffects(l)) return [l];
    const rest = k[2].replace(/^instead (.+?)\.?$/, '$1 instead').replace(/^it (deals|gets|gains)\b/, '~ $1');
    const dt = /deals \d+ damage to (.+?)\.$/.exec(k[1]);
    if (dt) {
      const r2 = rest.replace(/^~ deals (\d+) damage instead\.?$/, `~ deals $1 damage to ${dt[1]} instead`);
      return [k[1], `If ~ was kicked, ${r2}`];
    }
    return [k[1], `If ~ was kicked, ${rest}`];
  });
  const script: CardScript = {
    keywords: new Set(),
    manaAbilities: [],
    entersTapped: false,
    spellEffects: [],
    etbEffects: [],
    triggers: [],
    activated: [],
    anthems: [],
    statics: {},
    unsupported: [],
    fullySupported: true,
    hasX: /\{X\}/.test(face?.manaCost ?? card.manaCost),
    xCount: ((face?.manaCost ?? card.manaCost.split(' // ')[0]).match(/\{X\}/g) ?? []).length,
  };
  // Le terre base producono il loro colore anche senza testo.
  for (const [type, color] of Object.entries(BASIC_TYPES)) {
    if (new RegExp(`\\b${type}\\b`).test(typeLine)) script.manaAbilities.push({ genericCost: 0, produces: [[color]] });
  }
  const isSpell = /\b(Instant|Sorcery)\b/.test(typeLine);
  const handleLine = (raw: string): void => {
    const line = raw.replace(/\s+/g, ' ');
    // Ondata 23: righe di un Assedio ("• Khans — <abilità>"): inneschi validi solo con la scelta fatta.
    { const sg = /^• ([A-Z][A-Za-z]+) — (.+)$/.exec(line);
      if (sg && groupOn31('statics') && firstLines29(script, line, isSpell)) return;
      if (sg && script.siege23?.includes(sg[1])) {
        const kw0 = [...script.keywords];
        const snap = JSON.stringify({ ...script, triggers: undefined });
        const nT = script.triggers.length;
        const nU = script.unsupported.length;
        handleLine(sg[2]);
        const added = script.triggers.slice(nT);
        if (script.unsupported.length > nU) return;
        if (JSON.stringify({ ...script, triggers: undefined }) !== snap || !added.length) {
          const old = JSON.parse(snap) as CardScript;
          for (const k of Object.keys(script)) if (k !== 'triggers') delete (script as unknown as Record<string, unknown>)[k];
          Object.assign(script, old, { triggers: script.triggers.slice(0, nT), keywords: new Set(kw0) });
          // Ondata 29: una regola statica è testo concesso finché vale la scelta.
          const g29 = W29 ? gated29(card, sg[2]) : undefined;
          if (g29) list27(script, 'anthG19', { sp: 'self', p: 0, t: 0, kws: [], g: [g29], c: `g18:siege23:${sg[1]}` }); else
          script.unsupported.push(line);
          return;
        }
        for (const t of added) t.gate9 = `siege23:${sg[1]}${t.gate9 ? `¤${t.gate9}` : ''}`;
        return;
      } }
    // Parole chiave: "Flying, vigilance"
    const kws = line.toLowerCase().split(/,\s*/);
    if (kws.every((k) => (KNOWN_KEYWORDS as readonly string[]).includes(k) || /^ward \{\d+\}$/.test(k) || /^ward—/.test(k))) {
      for (const k of kws) if ((KNOWN_KEYWORDS as readonly string[]).includes(k)) kwTarget.add(k as Keyword);
      return;
    }
    // Righe che non cambiano il gioco per il motore
    if (/^(Partner|Partner with .+|Partner—.+|Friends forever|Choose a Background|Doctor's companion|~ can be your commander\.?)$/i.test(line)) return;
    if (/^A deck can have (any number|up to \w+) of cards named ~\.?$/i.test(line) || /^A deck can have (any number|up to \w+) cards named ~\.?$/i.test(line)) return;
    if (/^This spell can't be countered\.?$/i.test(line) || /^~ can't be countered\.?$/i.test(line)) {
      script.uncounterable = true;
      return;
    }
    // Regole del permanente stesso.
    const st = script.statics;
    const l0 = line.replace(/\.$/, '');
    let sm: RegExpExecArray | null;
    if (W29 && firstLines29(script, line, isSpell)) return;
    if (handleLine9(script, l0, isSpell)) return;
    if (l0 === "~ can't block") { st.cantBlock = true; return; }
    if (l0 === "~ can't attack") { st.atkIf20 = 'never20'; return; }
    if (l0 === "~ can't be blocked") { st.unblockable = true; return; }
    if (l0 === '~ attacks each combat if able') { st.mustAttack = true; return; }
    if (l0 === '~ blocks each combat if able') { st.mustBlock21 = true; return; }
    if (l0 === "~ doesn't untap during your untap step") { st.noUntap = true; return; }
    if (l0 === 'You may choose not to untap ~ during your untap step') return;
    if (l0 === 'You may look at the top card of your library any time') return;
    if (l0 === '~ can block only creatures with flying') { st.blockOnlyFlyers = true; return; }
    if ((sm = /^~ can't be blocked by creatures with power (\d+) or less$/.exec(l0))) { st.evadePowerAtMost = Number(sm[1]); return; }
    if (l0 === "~ can't be blocked by more than one creature") { st.maxBlockers = 1; return; }
    if ((sm = new RegExp(`^If ~ was kicked, it enters(?: the battlefield)? with ${NUM_RE} \\+1/\\+1 counters? on it$`).exec(l0)) && !isSpell) { st.kickedCounters = num(sm[1]); return; }
    if ((sm = new RegExp(`^If ~ was kicked, it enters(?: the battlefield)? with ${NUM_RE} \\+1/\\+1 counters? on it and with (flying|haste|trample|first strike|fear|deathtouch|lifelink|vigilance|menace|reach)$`).exec(l0)) && !isSpell) { st.kickedCounters = num(sm[1]); st.kickedKw21 = sm[2] as Keyword; return; }
    if ((sm = /^(Vanishing|Renown|Bloodthirst) (\d+)$/.exec(l0))) {
      const k = sm[1] === 'Vanishing' ? 'vanishing' : sm[1] === 'Renown' ? 'renown' : 'bloodthirst';
      st[k] = Number(sm[2]);
      return;
    }
    if ((sm = /^Evoke ((?:\{(?:\d+|[WUBRGC]|[WUBRG]\/P|2\/[WUBRG]|[WUBRG]\/[WUBRG])\})+)$/.exec(l0))) { script.evoke = sm[1]; return; }
    if ((sm = /^Unearth ((?:\{(?:\d+|[WUBRGC]|[WUBRG]\/P|2\/[WUBRG]|[WUBRG]\/[WUBRG])\})+)$/.exec(l0))) { script.unearth = sm[1]; return; }
    if (l0 === 'Cascade') { script.cascade = (script.cascade ?? 0) + 1; return; }
    if (l0 === 'Rebound' && isSpell) { script.rebound = true; return; }
    if (l0 === 'Living weapon') { script.livingWeapon = true; return; }
    if (l0 === 'Daybound') { script.daybound = true; return; }
    if ((sm = /^Soulshift (\d+)$/.exec(l0))) {
      script.triggers.push({ event: 'dies', effects: [{ kind: 'raiseDead', filter: 'creature', subtype: 'Spirit', maxCmc: Number(sm[1]), optional: true }], text: line, supported: true });
      return;
    }
    if (l0 === 'Exploit') { script.exploit = true; return; }
    // ————— ondata 8 —————
    if ((sm = /^(?:During your turn|As long as it's your turn), ~ has (.+)$/.exec(l0)) && parseKeywordList(sm[1])) { st.yourTurnKw = parseKeywordList(sm[1]); return; }
    if (l0 === 'Skip your draw step') { st.skipDraw = true; return; }
    if ((sm = /^When you control no (Islands|Swamps|Forests|Mountains|Plains), sacrifice ~$/.exec(l0))) { st.sacNoLand = sm[1] === 'Plains' ? 'Plains' : sm[1].slice(0, -1); return; }
    if (l0 === 'Play with the top card of your library revealed') return;
    if (l0 === '~ is all colors') { script.allCol23 = true; return; }
    if (/^(?:Players play with the top card of their libraries revealed|Players play with their hands revealed|Your opponents play with their hands revealed|You play with your hand revealed)$/.test(l0)) return;
    if ((sm = /^(?:Threshold — )?(?:~ gets \+(\d+)\/\+(\d+)(?: and has (.+?))?|~ has (.+?)) as long as seven or more cards are in your graveyard$/.exec(l0)) || (sm = /^(?:Threshold — )?As long as seven or more cards are in your graveyard, ~ (?:gets \+(\d+)\/\+(\d+)(?: and has (.+))?|has (.+))$/.exec(l0))) {
      const kws = sm[3] ?? sm[4] ? parseKeywordList((sm[3] ?? sm[4])!) : [];
      if (kws) {
        st.threshold = { power: Number(sm[1] ?? 0), toughness: Number(sm[2] ?? 0), keywords: kws };
        return;
      }
    }
    if ((sm = /^Threshold — (.+)$/s.exec(line)) && !isSpell) {
      const a = parseActivated(sm[1]);
      if (a && a.threshold) { script.activated.push({ ...a, text: line }); return; }
    }
    if (/^When ~ leaves the battlefield, return the exiled (?:card|creature|permanent) to the battlefield under (?:its|their) owner's control$/.test(l0)) {
      const t = [...script.triggers].reverse().find((x) => x.event === 'etb' && x.effects.length === 1 && x.effects[0].kind === 'exile');
      if (t) {
        const ex = t.effects[0] as { target: PermanentFilter };
        t.effects = [{ kind: 'exileUntil', target: ex.target, opponent: false }];
        script.etbEffects = script.etbEffects.map((e) => (e.kind === 'exile' ? t.effects[0] : e));
        return;
      }
    }
    if (l0 === 'Ravenous') { st.ravenous = true; st.entersWithCounters = X_N; return; }
    if (/^As an additional cost to cast ~, sacrifice an? (?:artifact or creature|creature or artifact)$/.test(l0)) { script.sacrificeCreature = true; script.sacrificeFilter = 'artifact or creature'; return; }
    if (l0 === 'Training' || l0 === 'Melee' || l0 === 'Myriad') {
      script.triggers.push({ event: 'attacks', effects: [{ kind: 'custom', id: l0.toLowerCase() }], text: l0, supported: true });
      return;
    }
    if (l0 === 'Riot') { st.riot = true; return; }
    if ((sm = /^Devour (\d+)$/.exec(l0))) { st.devour = Number(sm[1]); return; }
    if ((sm = /^Graft (\d+)$/.exec(l0)) && !isSpell) {
      st.graft = Number(sm[1]);
      st.entersWithCounters = Number(sm[1]);
      script.triggers.push({ event: 'creatureEtb', filter: { whose: 'any', other: true }, effects: [{ kind: 'custom', id: 'graft' }], text: line, supported: true });
      return;
    }
    if (l0 === 'Sunburst' && /\bCreature\b/.test(typeLine)) { st.sunburst = true; return; }
    if (l0 === 'Sunburst' && !isSpell) { (script.x11 ??= {}).sunCharge18 = true; return; }
    if (l0 === 'Extort') { script.extort = true; return; }
    if (l0 === 'For Mirrodin!') {
      script.triggers.push({ event: 'etb', effects: [{ kind: 'custom', id: 'forMirrodin' }], text: line, supported: true });
      return;
    }
    if (l0 === 'Bargain' && isSpell) { script.bargain = true; return; }
    if ((sm = /^(.+?\.) If ~ was (?:bargained|kicked), (.+?)( instead)?$/.exec(l0)) && isSpell && !script.kickedEffects) {
      const base = parseEffects(sm[1]);
      const eff = parseEffects(sm[2].charAt(0).toUpperCase() + sm[2].slice(1));
      if (base && eff) {
        script.spellEffects.push(...base);
        script.kickedEffects = eff;
        script.kickedReplaces = !!sm[3];
        return;
      }
    }
    if ((sm = /^If ~ was bargained, (.+?)( instead)?$/.exec(l0)) && isSpell) {
      const eff = parseEffects(sm[1].charAt(0).toUpperCase() + sm[1].slice(1));
      if (eff) {
        script.kickedEffects = eff;
        script.kickedReplaces = !!sm[2];
        return;
      }
    }
    if ((sm = /^When ~ enters(?: the battlefield)?, if it was bargained, (.+)$/.exec(l0)) && !isSpell) {
      const eff = parseEffects(sm[1].charAt(0).toUpperCase() + sm[1].slice(1));
      if (eff) {
        script.triggers.push({ event: 'etb', effects: eff, text: line, supported: true, ifKicked: true });
        return;
      }
    }
    if ((sm = new RegExp(`^(Bestow|Warp|Blitz|Offspring|Transmute|Reconfigure) (${COST})$`).exec(l0))) {
      const k = sm[1].toLowerCase() as 'bestow' | 'warp' | 'blitz' | 'offspring' | 'transmute' | 'reconfigure';
      if (k === 'transmute' && isSpell === false && !/\b(Instant|Sorcery|Creature|Artifact|Enchantment|Planeswalker)\b/.test(typeLine)) { script.unsupported.push(raw); return; }
      script[k] = sm[2];
      if (k === 'reconfigure') {
        script.activated.push({ text: `Riconfigurare ${sm[2]}: attacca a una tua creatura`, mana: sm[2], tap: false, sacrifice: false, payLife: 0, discard: 0, sorcery: true, effects: [{ kind: 'attach', target: 'creature you control' }] });
        script.activated.push({ text: `Riconfigurare ${sm[2]}: stacca e torna creatura`, mana: sm[2], tap: false, sacrifice: false, payLife: 0, discard: 0, sorcery: true, unattach: true, effects: [{ kind: 'custom', id: 'unattachSelf' }] });
      }
      return;
    }
    if ((sm = /^Casualty (\d+)$/.exec(l0)) && isSpell) { script.casualty = Number(sm[1]); return; }
    if (l0 === 'Demonstrate' && isSpell) { script.demo23 = true; return; }
    if (l0 === 'Epic' && isSpell) { script.epic23 = true; return; }
    if (l0 === '~ enters prepared' && faceSpell(card)) { script.prepare = true; return; }
    if ((sm = /^Backup (\d+)$/.exec(l0))) {
      script.triggers.push({ event: 'etb', effects: [{ kind: 'counters', n: Number(sm[1]), on: 'target' }], text: line, supported: true });
      return;
    }
    if (l0 === 'Job select') { script.jobSelect = true; return; }
    if (l0 === 'Unleash') { script.unleash = true; return; }
    if (l0 === 'Umbra armor' || l0 === 'Totem armor') { script.umbra = true; return; }
    if ((sm = /^Firebending (\d+)$/.exec(l0))) {
      script.triggers.push({ event: 'attacks', effects: [{ kind: 'addMana', color: 'R', n: Number(sm[1]) }], text: line, supported: true });
      return;
    }
    if ((sm = new RegExp(`^(Disturb|Entwine|Foretell|Ninjutsu) (${COST})$`).exec(l0))) {
      script[sm[1].toLowerCase() as 'disturb' | 'entwine' | 'foretell' | 'ninjutsu'] = sm[2];
      return;
    }
    if ((sm = new RegExp(`^Escape—(${COST}), Exile ${NUM_RE} other cards? from your graveyard$`).exec(l0))) { script.escape = { cost: sm[1], n: num(sm[2]) }; return; }
    if ((sm = /^(Creatures your opponents control|Creatures you control|All creatures|Creatures) lose ([a-z ,]+?) and can't have or gain \2$/.exec(l0)) && parseKeywordList(sm[2])) {
      (st.loseKw20 ??= []).push({ kws: parseKeywordList(sm[2])!, who: /opponents/.test(sm[1]) ? 'opp' : /you control/.test(sm[1]) ? 'you' : 'all' });
      return;
    }
    // Ondata 20: tasse sulle magie.
    if ((sm = /^(?:(.+?) )?[Ss]pells(?: (your opponents|you) cast)?(?: that target (~|you or a permanent you control|(?:a|an|one or more) .+? you control))? cost (\{(?:\d+|[WUBRG])\}) more to cast$/.exec(l0))) {
      const sp = (sm[1] ?? '').replace(/ and /g, ' or ').replace(/^(\w)/, (c) => c.toLowerCase());
      const tg = sm[3] ? (sm[3] === '~' ? 'self' : sm[3] === 'you or a permanent you control' ? 'yours' : sm[3].replace(/^(?:a|an|one or more) /, '').replace(/ you control$/, '').replace(/s$/, '')) : undefined;
      if ((!sp || spec16Ok(sp)) && (!tg || tg === 'self' || tg === 'yours' || spec16Ok(tg.replace(/ or /g, ' or ')))) {
        (st.tax20 ??= []).push({ sp, cost: sm[4], who: sm[2] === 'you' ? 'you' : sm[2] ? 'opp' : 'all', ...(tg && { tgt: tg }) });
        return;
      }
    }
    if ((sm = /^(Instant and sorcery|Creature|Artifact|Enchantment|Noncreature|Instant|Sorcery|Legendary|Dragon|Elf|Goblin|Zombie|Wizard|Knight|Vampire|Angel|Merfolk|)\s?spells you cast cost \{(\d+)\} less to cast$/i.exec(l0))) {
      (st.costReduction ??= []).push({ kind: sm[1].toLowerCase() || 'spell', n: Number(sm[2]) });
      return;
    }
    if ((sm = /^Spells you cast from your graveyard cost \{(\d+)\} less to cast$/.exec(l0))) { (st.costReduction ??= []).push({ kind: 'gy23', n: Number(sm[1]) }); return; }
    if ((sm = /^During turns other than yours, spells you cast cost \{(\d+)\} less to cast$/.exec(l0))) { (st.costReduction ??= []).push({ kind: 'nyt23', n: Number(sm[1]) }); return; }
    // Ondata 22: riduzioni con un filtro qualsiasi ("Dinosaur spells you cast cost {1} less to cast").
    if ((sm = /^(.+?) spells you cast cost \{(\d+|X)\} less to cast(?:,? (?:for each|where X is) (.+))?$/.exec(l0.replace(/^(.+?) spells you cast with (mana value \d+ or (?:greater|less)) cost /, '$1 with $2 spells you cast cost ').replace(/^([A-Z][a-z]+) spells (?:you cast )?with ([a-z ]+?) (?:you cast )?cost /, '$1 with $2 spells you cast cost '))) && (sm[2] === 'X') === /, where X is/.test(l0)) {
      const cn = sm[3] ? cnt19(/where X is/.test(l0) || /^(?:the number of|twice)/.test(sm[3]) ? sm[3] : `the number of ${sm[3]}`) : undefined;
      const sp0 = sm[3] && !cn ? '¿' : sm[1].replace(/ spells and /g, ' or ').replace(/ and /g, ' or ').replace(/, /g, ' or ');
      const sp = /^(Creature|Artifact|Enchantment|Instant|Sorcery|Land|Planeswalker|Noncreature|Nonartifact|Multicolored|Colorless|Monocolored|Legendary|Historic|White|Blue|Black|Red|Green|Battle|Kindred)\b/.test(sp0) ? sp0.replace(/^(\w)/, (c) => c.toLowerCase()) : sp0;
      if (spec16Ok(sp)) { (st.costReduction ??= []).push({ kind: `cs22:${sp}`, n: sm[2] === 'X' ? 1 : Number(sm[2]), ...(cn && { cnt22: `c19:${JSON.stringify(cn)}` }) }); return; }
    }
    {
      const cm = /^~'s (power and toughness are each|power is|toughness is) equal to (.+?)(?: and its toughness is equal to (.+))?$/.exec(l0);
      const c1 = cm ? cnt19(cm[2]) : undefined;
      const c2 = cm?.[3] ? cnt19(cm[3]) : undefined;
      if (cm && c1 && (!cm[3] || c2) && !/^the number of (lands you control|creatures you control|cards in your hand|cards in your graveyard|artifacts you control)$/.test(cm[2])) {
        const x = (script.x11 ??= {});
        const list = JSON.parse(String(x.cda19 ?? '[]')) as unknown[];
        if (cm[1] !== 'toughness is') list.push({ k: 'p', ...c1 });
        if (cm[1] === 'toughness is' || cm[1].startsWith('power and')) list.push({ k: 't', ...c1 });
        if (c2) list.push({ k: 't', ...c2 });
        x.cda19 = JSON.stringify(list);
        return;
      }
    }
    if ((sm = /^~'s (power and toughness are each|power is|toughness is) equal to the number of (lands you control|creatures you control|cards in your hand|cards in your graveyard|artifacts you control)$/.exec(l0))) {
      const what = ({ 'lands you control': 'lands', 'creatures you control': 'creatures', 'cards in your hand': 'hand', 'cards in your graveyard': 'graveyard', 'artifacts you control': 'artifacts' } as const)[sm[2] as 'lands you control'];
      st.cda = { what, power: sm[1] !== 'toughness is', toughness: sm[1] !== 'power is' };
      return;
    }
    if ((sm = /^Threshold — As long as seven or more cards are in your graveyard, ~ gets \+(\d+)\/\+(\d+)(?: and has (.+))?$/.exec(l0))) {
      const kws = sm[3] ? parseKeywordList(sm[3]) : [];
      if (kws) {
        st.threshold = { power: Number(sm[1]), toughness: Number(sm[2]), keywords: kws };
        return;
      }
    }
    if (/^When ~ becomes the target of a spell or ability, sacrifice (?:it|~)$/.test(l0)) { st.sacWhenTargeted = true; return; }
    if ((sm = /^~ can't attack unless defending player controls an? (Island|Swamp|Forest|Mountain|Plains)$/.exec(l0))) { st.attackOnlyIf = sm[1]; return; }
    if ((sm = /^Madness ((?:\{(?:\d+|[WUBRGC]|[WUBRG]\/P|2\/[WUBRG]|[WUBRG]\/[WUBRG])\})+)$/.exec(l0))) { script.madness = sm[1]; return; }
    if (l0 === 'Storm' && isSpell) { script.storm = true; return; }
    if ((sm = /^Suspend (\d+)—((?:\{(?:\d+|[WUBRGC]|[WUBRG]\/P|2\/[WUBRG]|[WUBRG]\/[WUBRG])\})+)$/.exec(l0))) { script.suspend = { n: Number(sm[1]), cost: sm[2] }; return; }
    if ((sm = /^Plot ((?:\{(?:\d+|[WUBRGC]|[WUBRG]\/P|2\/[WUBRG]|[WUBRG]\/[WUBRG])\})+)$/.exec(l0))) { script.plot = sm[1]; return; }
    if ((sm = /^Dash ((?:\{(?:\d+|[WUBRGC]|[WUBRG]\/P|2\/[WUBRG]|[WUBRG]\/[WUBRG])\})+)$/.exec(l0))) { script.dash = sm[1]; return; }
    if (l0 === 'Retrace' && isSpell) { script.retrace = true; return; }
    if (l0 === 'Start your engines!' || l0 === 'Start your engines') { script.engines = true; return; }
    if (/^If ~ is in your opening hand, you may begin the game with it on the battlefield$/.test(l0)) { script.leyline = true; return; }
    if ((sm = new RegExp(`^As an additional cost to cast ~, discard ${NUM_RE} cards?$`).exec(l0))) { script.discardCost = num(sm[1]); return; }
    if ((sm = /^((?:\{(?:\d+|[WUBRGC]|[WUBRG]\/P|2\/[WUBRG]|[WUBRG]\/[WUBRG])\})+): Return ~ from your graveyard to your hand(\. Activate only as a sorcery)?$/.exec(l0))) { script.graveReturn = { cost: sm[1], sorcery: !!sm[2] }; return; }
    if ((sm = /^(Fading|Fabricate|Modular) (\d+)$/.exec(l0))) {
      st[sm[1] === 'Fading' ? 'fading' : sm[1] === 'Fabricate' ? 'fabricate' : 'modular'] = Number(sm[2]);
      return;
    }
    if ((sm = new RegExp(`^~ enters(?: the battlefield)? with ${NUM_RE} oil counters? on it$`).exec(l0))) { st.oil = num(sm[1]); return; }
    if ((sm = /^Whenever ~ attacks while saddled, (.+)$/.exec(l0))) {
      const eff = parseEffects(sm[1].charAt(0).toUpperCase() + sm[1].slice(1));
      script.triggers.push({ event: 'attacks', effects: eff ?? [], text: line, supported: !!eff, ifSaddled: true });
      if (!eff) script.unsupported.push(raw);
      return;
    }
    if (/^As ~ enters(?: the battlefield)?, choose a creature type$/.test(l0)) { script.chooseType = true; return; }
    if (/^As ~ enters(?: the battlefield)?, choose a color$/.test(l0)) { script.chooseColor = true; return; }
    if (l0 === 'Nightbound') { script.nightbound = true; return; }
    if (/^At the beginning of each upkeep, if no spells were cast last turn, transform ~$/.test(l0)) { script.werewolf = 'toNight'; return; }
    if (/^At the beginning of each upkeep, if a player cast two or more spells last turn, transform ~$/.test(l0)) { script.werewolf = 'toDay'; return; }
    if ((sm = /^((?:I|II|III|IV|V|VI)(?:, (?:I|II|III|IV|V|VI))*) — (.+)$/.exec(l0))) {
      const ROMAN: Record<string, number> = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6 };
      const chs = sm[1].split(', ').map((r) => ROMAN[r]);
      const eff = parseEffects(sm[2].charAt(0).toUpperCase() + sm[2].slice(1));
      for (const ch of chs) script.triggers.push({ event: 'chapter', chapter: ch, effects: eff ?? [], text: line, supported: !!eff });
      script.sagaFinal = Math.max(script.sagaFinal ?? 0, ...chs);
      if (!eff) script.unsupported.push(raw);
      return;
    }
    if ((sm = new RegExp(`^~ enters(?: the battlefield)? with ${NUM_RE} -1/-1 counters? on it$`).exec(l0))) { st.entersWithCounters = -num(sm[1]); return; }
    if (l0 === 'Protection from everything') { st.protAll22 = true; return; }
    { const sd = /^(?:[A-Z][a-z]+ — )?The second spell you cast each turn costs \{(\d+)\} less to cast$/.exec(l0); if (sd) { st.secondDisc23 = Number(sd[1]); return; } }
    { const bd = /^~ costs \{(\d+)\} less to cast if it's bargained$/.exec(l0); if (bd) { script.bargain = true; script.bargDisc23 = Number(bd[1]); return; } }
    { const pg = /^(All |Other )?(.+?)( you control)? have protection from (white|blue|black|red|green)(?: and from (white|blue|black|red|green))?$/.exec(l0);
      const sp0 = pg ? sing23(pg[2].replace(/^creatures$/, 'creature')) ?? pg[2] : '';
      if (pg && (pg[1] === 'All ' ? !pg[3] : !!pg[3]) && sp0 && spec16Ok(sp0)) { (st.protGrp23 ??= []).push({ s: sp0, all: pg[1] === 'All ', other: pg[1] === 'Other ', c: [pg[4], pg[5]].filter(Boolean).map((c) => ({ white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' } as Record<string, string>)[c!]).join('') }); return; } }
    if (l0 === '~ has protection from the chosen color') { st.protCh22 = true; script.chooseColor = true; return; }
    if ((sm = /^Protection from (white|blue|black|red|green)(?: and from (white|blue|black|red|green))?$/.exec(l0))) {
      const map: Record<string, Color> = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' };
      script.protection = [...(script.protection ?? []), ...[sm[1], sm[2]].filter(Boolean).map((c) => map[c])];
      return;
    }
    if (l0 === 'Delve') { script.delve = true; return; }
    if (l0 === 'You have no maximum hand size') { st.noMaxHand = true; return; }
    if (/^You may activate (?:the )?loyalty abilities of ~ on any player's turn any time you could cast an instant$/.test(l0)) { st.instantLoyalty = 'always'; return; }
    if (/^As long as ~ entered this turn, you may activate (?:her|his|its|their) loyalty abilities any time you could cast an instant$/.test(l0)) { st.instantLoyalty = 'enteredTurn'; return; }
    if (/^If one or more tokens would be created under your control, twice that many of those tokens are created instead$/.test(l0)) { st.doubleTokens = true; return; }
    if (/^As long as ~ isn't on the battlefield, it's a \d+\/\d+ [A-Z][a-z]+ creature in addition to its other types$/.test(l0)) return;
    if (/^Artifacts, creatures, enchantments, and lands you control have indestructible$/.test(l0)) { st.indestructibleAll = true; return; }
    if (/^You may play an additional land on each of your turns$/.test(l0)) { st.extraLand = (st.extraLand ?? 0) + 1; return; }
    if (/^You may play two additional lands on each of your turns$/.test(l0)) { st.extraLand = (st.extraLand ?? 0) + 2; return; }
    if ((sm = /^(Morph|Megamorph|Disguise) ((?:\{(?:\d+|[WUBRGC]|[WUBRG]\/P|2\/[WUBRG]|[WUBRG]\/[WUBRG])\})+)$/.exec(l0))) { script.morph = { mana: sm[2], ...(sm[1] === 'Megamorph' && { mega: true }) }; return; }
    if ((sm = /^Echo ((?:\{(?:\d+|[WUBRGC]|[WUBRG]\/P|2\/[WUBRG]|[WUBRG]\/[WUBRG])\})+)$/.exec(l0))) { script.echo = sm[1]; return; }
    if ((sm = /^Cumulative upkeep ((?:\{(?:\d+|[WUBRGC]|[WUBRG]\/P|2\/[WUBRG]|[WUBRG]\/[WUBRG])\})+)$/.exec(l0))) { script.cumulativeUpkeep = sm[1]; return; }
    if ((sm = /^Cumulative upkeep—Pay (\d+) life$/.exec(l0))) { script.cumLife21 = Number(sm[1]); return; }
    if ((sm = /^Cumulative upkeep \{([WUBRG])\} or \{([WUBRG])\}$/.exec(l0))) { script.cumulativeUpkeep = `{${sm[1]}/${sm[2]}}`; return; }
    if (l0 === 'Cumulative upkeep {S}') { script.cumulativeUpkeep = '{S}'; return; }
    if ((sm = /^At the beginning of your upkeep, sacrifice ~ unless you pay ((?:\{(?:\d+|[WUBRGC]|[WUBRG]\/P|2\/[WUBRG]|[WUBRG]\/[WUBRG])\})+)$/.exec(l0))) { script.upkeepUnless = sm[1]; return; }
    if ((sm = /^Buyback ((?:\{(?:\d+|[WUBRGC]|[WUBRG]\/P|2\/[WUBRG]|[WUBRG]\/[WUBRG])\})+)$/.exec(l0))) { script.buyback = sm[1]; return; }
    if (l0 === 'Improvise') { script.improvise = true; return; }
    if (/^Exile ~$/.test(l0) && isSpell) { script.selfExile = true; return; }
    if ((sm = /^(Bushido|Toxic) (\d+)$/.exec(l0))) {
      if (sm[1] === 'Bushido') st.bushido = Number(sm[2]);
      else st.toxic = Number(sm[2]);
      return;
    }
    // Ondata 20: "[As long as C, ](~|it) can attack as though it didn't have defender".
    if ((sm = /^As long as your devotion to (white|blue|black|red|green)(?: and (white|blue|black|red|green))? is less than (five|seven), ~ isn't a creature$/.exec(l0))) { const K: Record<string, string> = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' }; st.notCr22 = { c: K[sm[1]] + (sm[2] ? K[sm[2]] : ''), n: sm[3] === 'five' ? 5 : 7 }; return; }
    if ((sm = /^~ is also an? ((?:[A-Z][a-z]+, )+(?:and )?[A-Z][a-z]+)$/.exec(l0))) { st.alsoSub22 = sm[1].replace(/\band /, '').split(', '); return; }
    if ((sm = /^(?:([A-Z][a-z]+) )?[Cc]reatures you control can attack as though they didn't have defender$/.exec(l0)) && (!sm[1] || (sm[1] !== 'Modified' && spec16Ok(sm[1])))) { st.allDef22 = sm[1] ?? ''; return; }
    if ((sm = /^(?:As long as (.+?), )?(?:~|it) can attack (?:this turn )?as though (?:it|he|she|they) didn't have defender$/.exec(l0)) && !/this turn/.test(l0)) {
      const c = sm[1] ? cond18(sm[1]) : 'always20';
      if (c) { st.atkDef20 = c; return; }
    }
    // Ondata 20: "~ can't attack [or block] unless <condizione>".
    if ((sm = /^~ can't (attack|block|attack or block) unless (.+)$/.exec(l0)) && !st.atkIf20) {
      const c = cond18(sm[2]);
      if (c) {
        if (sm[1] !== 'block') st.atkIf20 = c;
        if (sm[1] !== 'attack') st.blkIf20 = c;
        return;
      }
    }
    if ((sm = new RegExp(`^~ enters(?: the battlefield)? with (?:X \\+1/\\+1 counters? on (?:it|him|her|them), where X is (.+)|${NUM_RE} \\+1/\\+1 counters? on (?:it|him|her|them) for each (.+))$`).exec(l0))) {
      const k = cnt19(sm[1] ?? sm[3]);
      if (k) {
        st.ewc20 = `${sm[1] ? 1 : num(sm[2])}|c19:${JSON.stringify(k)}`;
        return;
      }
    }
    if ((sm = new RegExp(`^~ enters(?: the battlefield)? with ${NUM_RE} \\+1/\\+1 counters? on it$`).exec(l0))) {
      st.entersWithCounters = num(sm[1]);
      return;
    }
    // Costi alternativi e aggiuntivi.
    if ((sm = /^Flashback ((?:\{(?:\d+|[WUBRGC]|[WUBRG]\/P|2\/[WUBRG]|[WUBRG]\/[WUBRG])\})+)$/.exec(l0))) { script.flashback = sm[1]; return; }
    // Ondata 22: Harmonize = flashback (la riduzione TAPpando una creatura è facoltativa).
    if ((sm = /^Harmonize ((?:\{(?:\d+|[WUBRGC])\})+)$/.exec(l0))) { script.flashback = sm[1]; return; }
    if ((sm = /^Flashback—((?:\{(?:\d+|[WUBRGC]|[WUBRG]\/P|2\/[WUBRG]|[WUBRG]\/[WUBRG])\})+), Pay (\d+) life$/.exec(l0))) { script.flashback = sm[1]; script.fbLife20 = Number(sm[2]); return; }
    if ((sm = /^Kicker ((?:\{(?:\d+|[WUBRGC]|[WUBRG]\/P|2\/[WUBRG]|[WUBRG]\/[WUBRG])\})+)$/.exec(l0))) { script.kicker = sm[1]; return; }
    if (l0 === 'Convoke') { script.convoke = true; return; }
    if (l0 === 'Affinity for artifacts') { script.affinityArtifacts = true; return; }
    if ((sm = /^Affinity for ([a-zA-Z ]+)$/.exec(l0)) && spec16Ok(sm[1].replace(/s$/, '').replace(/(?<!Zomb|Faer|Pix)ies$/, 'y'))) { script.affin21 = sm[1].replace(/(?<!Zomb|Faer|Pix)ies$/, 'y').replace(/s$/, ''); return; }
    if (/^As an additional cost to cast ~, sacrifice a creature$/.test(l0)) { script.sacrificeCreature = true; return; }
    if ((sm = /^If ~ was kicked, (?:instead )?(.+?)( instead)?$/.exec(l0)) && isSpell) {
      if (/^If ~ was kicked, instead /.test(l0)) sm[2] = ' instead';
      const eff = parseEffects(sm[1].charAt(0).toUpperCase() + sm[1].slice(1));
      if (eff) {
        script.kickedEffects = eff;
        script.kickedReplaces = !!sm[2];
        return;
      }
    }
    if ((sm = /^When ~ enters(?: the battlefield)?, if it was kicked, (.+)$/.exec(l0)) && !isSpell) {
      const eff = parseEffects(sm[1].charAt(0).toUpperCase() + sm[1].slice(1));
      script.triggers.push({ event: 'etb', effects: eff ?? [], text: line, supported: !!eff, ifKicked: true });
      if (eff) return;
    }
    if (/^~ enters( the battlefield)? tapped\.?$/.test(line)) {
      script.entersTapped = true;
      return;
    }
    const unless = parseEntersTappedUnless(line);
    if (unless) {
      script.entersTappedUnless = unless;
      return;
    }
    // Terre dolorose: "{T}: Add {R} or {G}. ~ deals 1 damage to you."
    const pain = /^(.+?\.) ~ deals 1 damage to you\.?$/.exec(line);
    const mana = parseManaAbility(pain ? pain[1] : line);
    if (mana) {
      script.manaAbilities.push(mana);
      if (pain) script.painLand = true;
      return;
    }
    if (line === 'Enchant player' || line === 'Enchant opponent') {
      script.enchantPlayer = true;
      return;
    }
    const enchant = /^Enchant (creature|creature you control|land|artifact|permanent|artifact or creature)$/.exec(line);
    if (enchant) {
      script.enchant = filterFrom(enchant[1]);
      return;
    }
    const anthem = parseAnthem(line);
    if (anthem) {
      script.anthems.push(anthem);
      return;
    }
    const cyc = /^(Basic landcycling|Landcycling|Cycling) ((?:\{(?:\d+|[WUBRGC]|[WUBRG]\/P|2\/[WUBRG]|[WUBRG]\/[WUBRG])\})+)$/.exec(line);
    if (cyc) {
      script.cycling = { mana: cyc[2], ...(cyc[1] !== 'Cycling' && { landcycling: true }) };
      return;
    }
    const modal = parseModal(raw);
    if (modal && isSpell && modal.head === '') {
      script.modes = modal.modal.modes;
      script.modeChoices = modal.modal.choices;
      if (modal.commanderBoth) script.modesBothIfCommander = true;
      if (modal.both21) script.modesBoth21 = modal.both21;
      if (modal.costs) script.modeCosts = modal.costs;
      return;
    }
    if (modal && !isSpell) {
      const head = parseTrigger(`${modal.head} draw a card`);
      if (head) {
        for (const event of head.events) script.triggers.push({ event, effects: [], text: line, supported: true, modal: modal.modal });
        return;
      }
      for (const [re, event, mk] of WATCHERS) {
        const wm = re.exec(`${modal.head} draw a card`);
        if (!wm) continue;
        script.triggers.push({ event, filter: mk(wm), effects: [], text: line, supported: true, modal: modal.modal });
        return;
      }
      const h18 = modalHead18(modal.head);
      if (h18) {
        for (const event of h18.events) script.triggers.push({ event, ...(h18.filter && { filter: h18.filter }), ...(h18.gate9 && { gate9: h18.gate9 }), effects: [], text: line, supported: true, modal: modal.modal });
        return;
      }
    }
    // Ondata 20: abilità attivata modale "Costo: Choose one — • A. • B." = un'abilità per modo.
    const ah = /^(.+:)\s*Choose one —\n(.+)$/s.exec(raw);
    if (ah && !isSpell && !/^(When|Whenever|At) /.test(ah[1])) {
      const acts = ah[2].split('\n').map((l) => parseActivated(`${ah[1]} ${l.replace(/^•\s*/, '')}`));
      if (acts.every(Boolean)) {
        script.activated.push(...(acts as NonNullable<(typeof acts)[number]>[]));
        return;
      }
    }
    const bonus = parseEquipBonus(line);
    if (bonus) {
      const b = (script.equipBonus ??= { power: 0, toughness: 0, keywords: [] });
      b.power += bonus.power;
      b.toughness += bonus.toughness;
      b.keywords.push(...bonus.keywords);
      if (bonus.cantAttackOrBlock) b.cantAttackOrBlock = true;
      if (bonus.cantBlock) b.cantBlock = true;
      if (bonus.unblockable) b.unblockable = true;
      if (bonus.noUntap) b.noUntap = true;
      if (bonus.control) b.control = true;
      if (bonus.grant19) b.grant19 = [...(b.grant19 ?? []), ...bonus.grant19];
      if (bonus.add19) b.add19 = `${b.add19 ? `${b.add19} ` : ''}${bonus.add19}`;
      return;
    }
    const act = !isSpell ? parseActivated(line) : undefined;
    if (act) {
      script.activated.push(act);
      return;
    }
    if (isSpell) {
      const eff = parseEffects(line);
      if (eff) {
        script.spellEffects.push(...eff);
        return;
      }
    } else {
      const w = parseWatcher(line);
      if (w) {
        script.triggers.push({ event: w.event, filter: w.filter, effects: w.effects ?? [], text: line, supported: !!w.effects });
        if (w.effects) return;
      }
      const trig = w ? undefined : parseTrigger(line);
      if (trig) {
        for (const event of trig.events) script.triggers.push({ event, effects: trig.effects ?? [], text: line, supported: !!trig.effects });
        if (trig.effects) {
          if (trig.events.includes('etb')) script.etbEffects.push(...trig.effects);
          return;
        }
      }
    }
    if (fallback16(script, line, isSpell, card)) {
      script.triggers = script.triggers.filter((x) => x.supported || x.text !== line);
      return;
    }
    script.unsupported.push(raw);
  };
  // Sezioni a soglia (Stazione "N+ |", livelli "LEVEL a-b", Classi "Level N"): le righe che seguono valgono da lì in su.
  let gate: Gate | undefined;
  let kwTarget: Set<Keyword> = script.keywords;
  const rawText = face ? face.oracleText : card.oracleText;
  for (const raw0 of lines) {
    let raw = raw0;
    const l1 = raw.replace(/\.$/, '');
    let gm: RegExpExecArray | null;
    if (l1 === 'Station') {
      const at = /It's an artifact creature at (\d+)\+/.exec(rawText);
      // Senza testo di richiamo (Borg Cube su Scryfall): un'astronave con forza/costituzione è una creatura
      // dalla sezione più alta in su.
      const tops = [...rawText.matchAll(/^(\d+)\+ \|/gm)].map((g) => Number(g[1]));
      const pt = (face ?? card).power !== undefined && tops.length ? Math.max(...tops) : 0;
      script.station = { creatureAt: at ? Number(at[1]) : pt };
      script.activated.push({ text: 'Stazione: TAPpa un’altra tua creatura, segnalini carica pari alla sua forza', mana: '', tap: false, sacrifice: false, payLife: 0, discard: 0, sorcery: true, station: true, effects: [{ kind: 'station' }] });
      continue;
    }
    if ((gm = /^(?:Level up|Level Up) ((?:\{(?:\d+|[WUBRGC]|[WUBRG]\/P|2\/[WUBRG]|[WUBRG]\/[WUBRG])\})+)$/.exec(l1))) {
      script.activated.push({ text: raw, mana: gm[1], tap: false, sacrifice: false, payLife: 0, discard: 0, sorcery: true, effects: [{ kind: 'levelCounter' }] });
      script.levelKind = 'level';
      continue;
    }
    if ((gm = /^LEVEL (\d+)-(\d+)$/.exec(l1)) || (gm = /^LEVEL (\d+)\+$/.exec(l1))) {
      gate = { min: Number(gm[1]), ...(gm[2] && { max: Number(gm[2]) }) };
      script.tiers = [...(script.tiers ?? []), { ...gate, keywords: [] }];
      kwTarget = new Set();
      continue;
    }
    if ((gm = /^((?:\{(?:\d+|[WUBRGC]|[WUBRG]\/P|2\/[WUBRG]|[WUBRG]\/[WUBRG])\})+): Level (\d+)$/.exec(l1))) {
      const lv = Number(gm[2]);
      script.activated.push({ text: raw, mana: gm[1], tap: false, sacrifice: false, payLife: 0, discard: 0, sorcery: true, classLevel: lv, effects: [{ kind: 'levelCounter' }] });
      script.levelKind = 'class';
      gate = { min: lv };
      script.tiers = [...(script.tiers ?? []), { ...gate, keywords: [] }];
      kwTarget = new Set();
      continue;
    }
    if ((gm = /^(\d+)\+ \| (.+)$/s.exec(raw))) {
      gate = { min: Number(gm[1]) };
      if (!script.tiers?.some((t) => t.min === gate!.min)) script.tiers = [...(script.tiers ?? []), { ...gate, keywords: [] }];
      kwTarget = new Set();
      raw = gm[2];
    }
    const tier = gate && script.tiers?.find((t) => t.min === gate!.min && t.max === gate!.max);
    if ((gm = /^When ~ becomes level (\d+), (.+)$/.exec(raw.replace(/\s+/g, ' ')))) {
      const effects = parseEffects(gm[2].charAt(0).toUpperCase() + gm[2].slice(1));
      script.triggers.push({ event: 'levelReached', gate: { min: Number(gm[1]) }, effects: effects ?? [], text: raw, supported: !!effects });
      if (effects) continue;
      script.unsupported.push(raw);
      continue;
    }
    if (tier && (gm = /^(\d+)\/(\d+)$/.exec(raw.trim()))) {
      tier.power = Number(gm[1]);
      tier.toughness = Number(gm[2]);
      continue;
    }
    const nT = script.triggers.length;
    const nA = script.activated.length;
    const nM = script.manaAbilities.length;
    const nAn = script.anthems.length;
    const nU = script.unsupported.length;
    // Ondata 29: una regola statica dentro una soglia vale come testo concesso a sé finché la soglia è aperta.
    if (gate && W29 && !lineRuns29(script, raw)) {
      const g29 = gated29(card, raw);
      if (g29) { list27(script, 'anthG19', { sp: 'self', p: 0, t: 0, kws: [], g: [g29], c: `g18:k29:tier29:${JSON.stringify(gate)}` }); continue; }
    }
    const before = JSON.stringify([script.statics, script.equipBonus, script.spellEffects, script.entersTapped, script.enchant]);
    const sp0 = script.statics.w9?.selfPer;
    const anth0 = String(script.x11?.anth18 ?? '');
    const grant0 = list27Of(script, 'anthG19').length;
    handleLine(raw);
    // "Artifact creatures you control get +1/+1" dentro una soglia: vale solo quando la soglia è aperta.
    if (gate && script.x11) {
      const open = `g18:k29:tier29:${JSON.stringify(gate)}`;
      const anth = String(script.x11.anth18 ?? '');
      if (anth.length > anth0.length) script.x11.anth18 = anth0 + anth.slice(anth0.length).split(';').map((a) => (a.endsWith('|') ? a + open : a)).join(';');
      const grants = list27Of(script, 'anthG19') as { c?: string }[];
      if (grants.length > grant0) script.x11.anthG19 = JSON.stringify(grants.map((g, i) => (i < grant0 || g.c ? g : { ...g, c: open })));
    }
    // Ondata 25: "N+ | ~ gets +1/+0 for each …" (astronavi): la forza dinamica vale dalla soglia in su.
    if (gate && !gate.max && !sp0 && script.statics.w9?.selfPer && script.unsupported.length === nU) {
      const w = script.statics.w9;
      const cur = w.selfPer!;
      delete w.selfPer;
      const empty = !Object.keys(w).length;
      if (empty) delete script.statics.w9;
      const same = JSON.stringify([script.statics, script.equipBonus, script.spellEffects, script.entersTapped, script.enchant]) === before;
      script.statics.w9 = w;
      w.selfPer = same ? { ...cur, g25: gate.min } : cur;
      if (same) { kwTarget = new Set(); continue; }
    }
    if (gate) {
      for (const t of script.triggers.slice(nT)) t.gate = gate;
      for (const a of script.activated.slice(nA)) a.gate = gate;
      for (const a of script.manaAbilities.slice(nM)) a.gate = gate;
      for (const a of script.anthems.slice(nAn)) a.gate = gate;
      // Altre regole dentro una soglia non le sappiamo ancora limitare: meglio dirlo.
      if (script.unsupported.length === nU && JSON.stringify([script.statics, script.equipBonus, script.spellEffects, script.entersTapped, script.enchant]) !== before) script.unsupported.push(raw);
      if (tier) tier.keywords.push(...kwTarget);
      kwTarget = new Set();
    }
  }
  // Una X che non viene dal costo ("dove X è…") non la sappiamo ancora calcolare.
  const allEffects = [...script.spellEffects, ...script.triggers.filter((t) => !t.effects.some((e) => e.kind === 'c9' && e.id === 'mayPayX21')).flatMap((t) => t.effects), ...script.activated.filter((a) => !a.x11 && !a.loyaltyX && !a.xSac24).flatMap((a) => a.effects), ...(script.modes ?? []).flat(), ...(script.kickedEffects ?? [])];
  // Ondata 18: "that many/that much" solo dopo un innesco che porta una quantità (danno).
  if (script.triggers.some((t) => t.effects.some((e) => e.kind === 'c9' && e.id === 'amt17') && !['enchDmg20', 'enchCDmg20', 'enchDmgP22', 'crDealt22', 'dealt16', 'dmgAny16', 'dmgCombat16', 'dmgPlayer16', 'dmgOpp16', 'combatDamagePlayer', 'creatureCombatDamage', 'gainLife', 'loseLife', 'plDealt21', 'eqDealt21', 'dealtC21', 'ctrOn21', 'energy21'].includes(t.event)) || script.spellEffects.concat(script.activated.flatMap((a) => a.effects)).some((e) => e.kind === 'c9' && e.id === 'amt17')) script.unsupported.push('Quantità senza innesco');
  if (!script.hasX && !/\{X\}/.test(script.cycling?.mana ?? '') && !script.xLife && !script.xDisc23 && (usesX(allEffects) || script.statics.entersWithCounters === X_N)) script.unsupported.push('X non pagata');
  // Ondata 30: la stessa cosa con altri effetti ("with a finality counter on it", "You lose 1 life"…).
  if (!script.graveReturn) ZONES30.fix?.(script);
  // Ondata 23: "{…}: Return ~ from your graveyard to the battlefield/your hand. [Activate only …]": si attiva dal cimitero.
  if (!script.graveReturn) {
    // "Sacrifice a land: Return ~ from your graveyard…": il sacrificio semplice è un costo come gli altri.
    for (const a of script.activated) if (a.sacCost && a.effects.length === 1 && a.effects[0].kind === 'c9' && a.effects[0].id === 'graveSelf17' && spec16Ok(String(a.sacCost))) { a.cost17 = [...(a.cost17 ?? []), { k: 'sac', n: 1, spec: String(a.sacCost), other: false }]; delete a.sacCost; }
    const i = script.activated.findIndex((a) => a.effects.length === 1 && a.effects[0].kind === 'c9' && a.effects[0].id === 'graveSelf17' && [0, 1, 2].includes(Number(a.effects[0].m ?? 0)) && !a.effects[0].n && !a.tap && !a.sacrifice && !a.payLife && !a.discard && !a.energy && !a.sacCost && !a.removeCounters && !a.exileSelf10 && !a.x11 && (!a.cost17?.length || a.cost17.every((c) => c.k === 'sac' && c.n === 1 && !c.x24 && !c.other) || (W28 && a.cost17.every((c) => ['sac', 'tap', 'exileGrave', 'discard', 'evid28', 'forage28'].includes(c.k) && !c.x24))) && !a.oncePerTurn && a.loyalty === undefined && !a.crew && !a.untap21 && !a.gate && !/^(?:once16|twice16|thrice16|yourTurnOnce16|sorceryOnce16)$/.test(a.requires10 ?? '') && (/^(?:\{[^}]+\})+$/.test(a.mana) || (a.mana === '' && !!a.cost17?.length)));
    if (i >= 0) {
      const a = script.activated[i];
      const m = Number((a.effects[0] as { m?: number }).m ?? 0);
      script.graveReturn = { cost: a.mana, sorcery: a.sorcery, ...(m > 0 && { battlefield: true }), ...(m === 1 && { untapped23: true }), ...(a.requires10 && { req23: a.requires10 }), ...(a.cost17?.length && (a.cost17.every((c) => c.k === 'sac' && c.n === 1 && !c.other) ? { sac24: a.cost17.map((c) => c.spec ?? '') } : { pay28: a.cost17 })) };
      script.activated.splice(i, 1);
    }
  }
  if (script.hasX && script.flashback && !script.x11?.xfb31 && !/\{X\}/.test(script.flashback)) script.unsupported.push('Costo con X e costo alternativo');
  script.fullySupported = script.unsupported.length === 0;
  cache.set(card, script);
  return script;
}

/** Il retro istantaneo/stregoneria di una carta a due parti (Preparare). */
export function faceSpell(card: Card): Card | undefined {
  const f = card.faces?.[1];
  if (!f || !/\b(Instant|Sorcery)\b/.test(f.typeLine)) return undefined;
  return { ...card, id: `${card.id}:prep`, name: f.name, manaCost: f.manaCost, typeLine: f.typeLine, oracleText: f.oracleText, faces: undefined, layout: 'normal', cmc: card.cmc };
}

/** Le carte che il motore sa giocare: permanenti sempre (le abilità non lette restano inattive), magie solo se lette del tutto. */
export function isPlayable(card: Card): boolean {
  const s = scriptFor(card);
  const t = frontTypeLine(card);
  if (/\b(Instant|Sorcery)\b/.test(t)) return s.fullySupported && (s.spellEffects.length > 0 || !!s.modes);
  if (/\bConspiracy\b/.test(t)) return false; // le congiure restano nella zona di comando
  return true;
}

// ───────────────────────── Ondata 9: le carte più giocate ─────────────────────────

const C9 = (id: string, extra: Omit<Effect & { kind: 'c9' }, 'kind' | 'id'> = {}): Effect => ({ kind: 'c9', id, ...extra });
const TOK_COLORS = '(white|blue|black|red|green|colorless|white and black|black and green|red and green|blue and red|green and white)';

/** "a 3/3 green Beast creature token" → pedina. */
function tokenSpec(s: string): { power: number; toughness: number; name: string; colors: Color[]; keywords: Keyword[] } | undefined {
  const m = new RegExp(`^(?:a|an) (\\d+)/(\\d+) ${TOK_COLORS} ((?:[A-Z][a-z]+ ?)+) (?:artifact )?creature token(?: with ([a-z ,]+))?$`).exec(s);
  if (!m) return undefined;
  const colors = tokenColors(m[3]);
  const kws = (m[5] ?? '').split(/,? and |, /).map((k) => k.trim()).filter(Boolean);
  if (!colors || !kws.every((k) => (KNOWN_KEYWORDS as readonly string[]).includes(k))) return undefined;
  return { power: Number(m[1]), toughness: Number(m[2]), name: m[4].trim(), colors, keywords: kws as Keyword[] };
}

/** Frasi d'effetto dell'ondata 9. */
function parseEffect9(s: string): Effect[] | undefined {
  let m: RegExpExecArray | null;
  s = s.charAt(0).toUpperCase() + s.slice(1);
  const w10 = parseEffect10(s);
  if (w10) return w10;
  if (/^Each opponent loses X life, where X is your devotion to black\. You gain life equal to the life lost this way$/.test(s)) return [C9('grayMerchant')];
  if (/^You may put a land card from your hand onto the battlefield$/.test(s)) return [C9('landFromHand')];
  if ((m = /^Its controller may draw up to (one|two) cards? at the beginning of the next turn's upkeep$/.exec(s))) return [C9('delayedDrawCtrl', { n: m[1] === 'one' ? 1 : 2 })];
  if (/^You draw a card at the beginning of the next turn's upkeep$/.test(s)) return [C9('delayedDrawMe', { n: 1 })];
  if ((m = /^(?:You may )?[Aa]ttach it to target (legendary )?creature you control$/.exec(s))) return [C9('attachIt', { target: `${m[1] ?? ''}creature you control` })];
  // Ondata 23: "Search …, put it into your hand, shuffle, then discard a card at random".
  if ((m = /^((?:You may )?[Ss]earch your library for .+?), shuffle, then (.+)$/.exec(s))) {
    const a1 = parseEffectSentence(`${m[1]}, then shuffle`);
    const b1 = a1 ? parseEffectSentence(cap16(m[2])) : undefined;
    if (a1 && b1) return [...a1, ...b1];
  }
  // Ondata 23: "Search your library for up to N X cards with different names, …": candidati con nomi distinti.
  if ((m = /^((?:You may )?[Ss]earch your library for .+?) with different names(,.+)$/.exec(s))) {
    const r = parseEffectSentence(`${m[1]}${m[2]}`);
    if (r?.length === 1 && r[0].kind === 'search' && !r[0].s && !/\bcards\b/.test(r[0].filter)) return [{ ...r[0], s: 'diff23' } as Effect];
  }
  // "Search … for a Forest card and a Plains card", "an Aura card and/or an Equipment card": una carta di ogni tipo, due ricerche.
  if ((m = /^Search your library for ((?:an? [^,.]+? card, )*an? [^,.]+? card,? and(?:\/or)? an? [^,.]+? card),( reveal them,)? put them (into your hand|onto the battlefield( tapped)?), then shuffle$/.exec(s))) {
    const each = m[1].split(/, and |, | and\/or | and /).map((x) => parseEffectSentence(`Search your library for ${x},${m![2] ? ' reveal it,' : ''} put it ${m![3]}, then shuffle`));
    if (each.every((x) => x?.length === 1)) return each.flatMap((x) => x!);
  }
  // Ricerche nel grimorio.
  if ((m = new RegExp(`^Search your library for (a|an|up to ${NUMW}|any number of) (.+?) cards?( with (?:mana value|power|toughness) (?:X|\\d+)(?: or less| or greater)?| that have mana value \\d+)?(?:,| and)(?: reveal (?:it|them|that card|those cards),)? put (?:it|them|that card|those cards|the card) (into your hand|onto the battlefield|into your graveyard)( tapped)?, then shuffle$`).exec(s))) {
    const n = m[1] === 'a' || m[1] === 'an' ? 1 : m[1] === 'any number of' ? 99 : num(m[2]);
    const filter = `${m[3]}${(m[4] ?? '').replace(' that have ', ' with ')}`.replace(/ cards?$/, '');
    // Il punto vuol dire che la frase ne ha inghiottita un'altra ("… If ~ was kicked, instead …"): la legge un'altra regola.
    if (filter.includes('.')) return undefined;
    const dest = m[5] === 'into your hand' ? 'hand' : m[5] === 'into your graveyard' ? 'graveyard' : 'battlefield';
    return [{ kind: 'search', n, filter, dest, tapped: !!m[6], upTo: n > 1 }];
  }
  // Ondata 23: "Search your library for three cards, put them into your hand", "four basic land cards", "up to X …, where X is …".
  if ((m = /^Search your library for (one|two|three|four|five|six|seven|up to X|X) ((?:[A-Za-z-]+ )*?)cards?( with mana value \d+(?: or less| or greater)?)?(, where X is [^,]+)?, (?:reveal (?:them|those cards), )?(?:and )?put (?:them|those cards) (into your hand|onto the battlefield|into your graveyard)( tapped)?, then shuffle$/.exec(s))) {
    const sp = m[2].trim();
    const cx = m[4] ? cnt19(m[4].replace(/^, where X is /, '')) : undefined;
    if ((!sp || spec16Ok(sp)) && /X/.test(m[1]) === !!m[4] && (!m[4] || cx)) {
      const n = /X/.test(m[1]) ? X_N : num(m[1]);
      const dest = m[5] === 'into your hand' ? 'hand' : m[5] === 'into your graveyard' ? 'graveyard' : 'battlefield';
      return [{ kind: 'search', n, filter: sp ? `${sp}${m[3] ?? ''}` : 'any', dest, tapped: !!m[6], upTo: true, ...(cx && { x20: `c19:${JSON.stringify(cx)}` }) } as Effect];
    }
  }
  if ((m = new RegExp(`^Search your library for (a|up to ${NUMW}|any number of) cards? named ([^~]+?), (?:reveal (?:it|them|that card|those cards), )?put (?:it|them|that card|those cards) (into your hand|onto the battlefield)( tapped)?, then shuffle$`).exec(s))) {
    const n = m[1] === 'a' ? 1 : m[1] === 'any number of' ? 99 : num(m[2]);
    return [{ kind: 'search', n, filter: `named ${m[3]}`, dest: m[4] === 'into your hand' ? 'hand' : 'battlefield', tapped: !!m[5], upTo: n > 1 }];
  }
  if ((m = /^Search your library for (?:a|an) (.+?) card, reveal (?:it|that card), then shuffle and put (?:that card|the card|it) on top(?: of it)?$/.exec(s))) {
    return [{ kind: 'search', n: 1, filter: m[1], dest: 'top' }];
  }
  if ((m = /^Search your library for (?:a|an) (.+?) card and reveal it\. Put it onto the battlefield tapped if it's a land card\. Otherwise, put it into your hand\. Then shuffle$/.exec(s))) {
    return [{ kind: 'search', n: 1, filter: m[1], dest: 'hand', s: 'landsToBattlefield' } as Effect];
  }
  if ((m = /^(?:You may )?search your library for (a|up to two) basic land cards?, put (?:it|them|that card) onto the battlefield( tapped)?, then shuffle$/i.exec(s))) {
    return [{ kind: 'search', n: m[1] === 'a' ? 1 : 2, filter: 'basic land', dest: 'battlefield', tapped: !!m[2], upTo: true }];
  }
  if (/^Search your library for up to two basic land cards that share a land type, put them onto the battlefield tapped, then shuffle$/.test(s)) return [C9('myriadLandscape')];
  // Il controllore del bersaglio riceve qualcosa.
  if ((m = /^(?:Its|That (?:creature|permanent|spell|land)'s|The (?:creature|permanent)'s) controller (?:may )?(?:searches|search) (?:their|his or her) library for a basic land card, puts? (?:it|that card) onto the battlefield( tapped)?, then shuffles?$/.exec(s))) {
    return [{ kind: 'controllerGets', what: m[1] ? 'basicTapped' : 'basic', n: 1 }];
  }
  if ((m = /^(?:Its|That (?:creature|permanent|spell)'s) controller creates (.+? creature token(?: with [a-z ,]+)?)$/.exec(s))) {
    const t = tokenSpec(m[1]);
    return t ? [{ kind: 'controllerGets', what: 'token', n: 1, token: t }] : undefined;
  }
  if ((m = new RegExp(`^(?:Its|That (?:creature|permanent|spell)'s) controller creates ${NUMW} Treasure tokens?$`).exec(s))) return [{ kind: 'controllerGets', what: 'treasure', n: num(m[1]) }];
  if ((m = /^Its controller gains (\d+) life$/.exec(s))) return [{ kind: 'controllerGets', what: 'life', n: Number(m[1]) }];
  if (/^You lose life equal to (?:that permanent's|its|that spell's|the creature's|that card's) mana value$/.test(s)) return [{ kind: 'loseLifeMv' }];
  // Contromagie speciali.
  if ((m = /^Counter target (instant spell|spell with mana value \d+|blue spell|spell if it's blue|enchantment, instant, or sorcery spell|creature or planeswalker spell)$/.exec(s))) {
    return [{ kind: 'counterSpecial', filter: m[1] === "spell if it's blue" ? 'blue spell' : m[1] }];
  }
  if ((m = /^(Destroy|Exile) target (blue|white|black|red|green) permanent$/.exec(s)) || (m = /^(Destroy) target permanent if it's (blue)$/.exec(s))) {
    return [m[1] === 'Destroy' ? { kind: 'destroy', target: `${m[2]} permanent` } : { kind: 'exile', target: `${m[2]} permanent` }];
  }
  if ((m = /^(Destroy|Exile) target (.+?)\. (?:It|That creature|A creature destroyed this way) can't be regenerated$/.exec(s))) {
    const f = filterFrom(m[2]);
    if (f) return [m[1] === 'Destroy' ? { kind: 'destroy', target: f } : { kind: 'exile', target: f }];
  }
  if (/^(?:It|They) can't be regenerated$/.test(s)) return [];
  // Stappare terre, ritmi di pescate.
  if ((m = new RegExp(`^Untap up to ${NUMW} lands$`).exec(s))) return [{ kind: 'untapLands', n: num(m[1]) }];
  if ((m = /^Look at the top (three|two|four) cards of your library, then put them back in any order(?:\. You may shuffle)?$/.exec(s))) return [C9('lookOrder', { n: num(m[1]), m: /shuffle/.test(s) ? 1 : 0 })];
  if ((m = /^Draw (three|two) cards, then put (two|a|one) cards? from your hand on top of your library in any order$/.exec(s))) return [{ kind: 'draw', n: num(m[1]) }, C9('putBack', { n: num(m[2]) })];
  // Protezioni di gruppo.
  if ((m = /^(?:You and )?[Pp]ermanents you control gain (.+?) until end of turn$/.exec(s))) {
    const kws = kwList(m[1].replace(/hexproof from blue and from black/, 'hexproof'));
    return kws ? [C9('permsGain', { s: kws.join(',') })] : undefined;
  }
  if ((m = /^Target permanent you control gains (.+?) until end of turn$/.exec(s))) {
    const kws = kwList(m[1]);
    return kws ? [C9('permGains', { target: 'permanent you control', s: kws.join(',') })] : undefined;
  }
  if ((m = /^Target (creature|legendary creature|creature you control) gains (.+?) until end of turn$/.exec(s))) {
    const kws = kwList(m[2]);
    return kws ? [{ kind: 'pump', power: 0, toughness: 0, keywords: kws, target: m[1] }] : undefined;
  }
  if ((m = /^Target creature you control gets \+X\/\+X and gains (.+?) until end of turn$/.exec(s))) {
    const kws = kwList(m[1]);
    return kws ? [C9('pumpX', { target: 'creature you control', s: kws.join(',') })] : undefined;
  }
  // Tremolio e simili.
  // Cimiteri.
  if ((m = /^(?:You may )?[Rr]eturn (?:up to one )?(?:another )?target (creature|artifact|enchantment|instant or sorcery|permanent|land)? ?card from your graveyard to your hand$/.exec(s))) return [{ kind: 'raiseDead', filter: (m[1] ?? 'card') as 'creature', optional: true }];
  if ((m = /^(?:You may )?[Rr]eturn (?:up to one )?target (creature|artifact|enchantment|permanent) card with mana value (\d+) or less from your graveyard to the battlefield$/.exec(s))) return [{ kind: 'raiseDead', filter: m[1] as 'creature', dest: 'battlefield', maxCmc: Number(m[2]), optional: true }];
  // Giocatori.
  if ((m = new RegExp(`^Target player draws ${NUMW} cards? and loses ${NUMW} life$`).exec(s))) return [{ kind: 'playerDraw', n: num(m[1]), who: 'target' }, C9('lastPlayerLoses', { n: num(m[2]) })];
  if ((m = new RegExp(`^(?:They|That player) loses? ${NUMW} life$`).exec(s))) return [{ kind: 'thatPlayer', what: 'loses', n: num(m[1]) }];
  if (/^(?:Each other player|Each opponent) sacrifices a creature of their choice$/.test(s)) return [{ kind: 'edict', who: 'eachOpponent', n: 1, filter: 'creature' }];
  if ((m = /^(Each opponent|Target opponent|Target player|Each player) sacrifices an? (creature|creature or planeswalker|artifact|nonland permanent) (?:they control )?with the (greatest|least) (power|mana value|toughness) among (?:creatures|creatures and planeswalkers|artifacts|nonland permanents) they control$/.exec(s))) {
    return [{ kind: 'edict', who: m[1] === 'Each player' ? 'each' : m[1] === 'Each opponent' ? 'eachOpponent' : 'target', ...(m[1] === 'Target opponent' && { opp: true }), n: 1, filter: `${m[2]}|gp23:${m[3] === 'least' ? '-' : ''}${m[4] === 'power' ? 'pow' : m[4] === 'toughness' ? 'tgh' : 'mv'}` }];
  }
  if ((m = /^Each player sacrifices a (nontoken creature|creature or planeswalker) of their choice$/.exec(s))) return [{ kind: 'edict', who: 'each', n: 1, filter: m[1] }];
  if ((m = /^Each opponent loses X life\. You gain life equal to the life lost this way$/.exec(s))) return [{ kind: 'eachOpponentLoses', n: X_N }, C9('gainLostX')];
  if (/^Look at target player's hand$/.test(s)) return [C9('lookHand', { target: 'player' })];
  if (/^Put your commander into your hand from the command zone$/.test(s)) return [C9('commanderToHand')];
  // Permanenti.
  if (/^Untap ~$/.test(s)) return [C9('untapSelf')];
  if (/^Destroy all nonland permanents your opponents control$/.test(s)) return [C9('wipeOpponents')];
  if ((m = /^~ deals X damage to each creature, where X is the number of creatures on the battlefield$/.exec(s))) return [C9('chainReaction')];
  if ((m = /^Each creature gets -X\/-X until end of turn$/.exec(s))) return [{ kind: 'pump', power: -X_N, toughness: -X_N, keywords: [], all: true }];
  if ((m = /^Put a \+1\/\+1 counter on each of up to two target creatures$/.exec(s))) return [{ kind: 'counters', n: 1, on: 'target', filter: 'creature' }, { kind: 'counters', n: 1, on: 'target', filter: 'creature' }];
  if (/^Double the power and toughness of each creature you control until end of turn$/.test(s)) return [C9('doublePT')];
  if ((m = /^Until end of turn, creatures you control gain (.+?) and get \+X\/\+X, where X is the greatest power among creatures you control$/.exec(s))) {
    const kws = kwList(m[1]);
    return kws ? [{ kind: 'pump', power: 1, toughness: 1, keywords: kws, count: 'the greatest power among creatures you control' } as Effect] : undefined;
  }
  if ((m = /^Creatures you control gain (.+?) and get \+X\/\+X until end of turn, where X is the number of creatures you control$/.exec(s))) {
    const kws = kwList(m[1]);
    return kws ? [{ kind: 'pump', power: 1, toughness: 1, keywords: kws, count: 'creatures you control' } as Effect] : undefined;
  }
  if ((m = /^Target creature gets -1\/-1 until end of turn for each (Swamp) you control$/.exec(s))) return [C9('defile', { target: 'creature', s: m[1] })];
  if ((m = /^Target creature gets -(\d+)\/-(\d+) until end of turn$/.exec(s))) return [{ kind: 'pump', power: -Number(m[1]), toughness: -Number(m[2]), keywords: [], target: 'creature' }];
  // Mana.
  if ((m = /^Add \{([WUBRG])\}\{\1\}, then add \{\1\} for each card named ~ in each graveyard$/.exec(s))) return [C9('riteOfFlame')];
  if ((m = /^Choose a color\. Add an amount of mana of that color equal to your devotion to that color$/.exec(s))) return [C9('nykthos')];
  if ((m = /^Choose a color\. Add an amount of mana of that color equal to the number of creatures you control of that color$/.exec(s))) return [C9('threeTree')];
  // Varie.
  if (/^You may cast spells this turn as though they had flash$/.test(s)) return [C9('flashTurn')];
  if ((m = /^You may cast (.+?) spells this turn as though they had flash$/.exec(s))) {
    const sp0 = m[1].replace(/ spells and /g, ' or ').replace(/,? and /g, ' or ').replace(/, /g, ' or ');
    const sp = /^(Creature|Artifact|Enchantment|Instant|Sorcery|Noncreature|Legendary|Historic|Colorless|White|Blue|Black|Red|Green)\b/.test(sp0) ? sp0.replace(/^(\w)/, (c) => c.toLowerCase()) : sp0;
    if (spec16Ok(sp)) return [C9('flashTurn', { s: sp })];
  }
  if (/^Your opponents can't cast spells this turn$/.test(s)) return [C9('silence')];
  if (/^Your opponents can't cast noncreature spells this turn$/.test(s)) return [C9('silence', { s: 'noncreature' })];
  if ((m = /^Choose a creature type\. Draw a card for each permanent you control of that type$/.exec(s))) return [C9('distantMelody')];
  if (/^Choose a creature type\. Destroy all creatures that aren't of the chosen type$/.test(s)) return [C9('kindredWipe', { s: 'destroy' })];
  if (/^Choose a creature type\. Return all creatures that aren't of the chosen type to their owners' hands$/.test(s)) return [C9('kindredWipe', { s: 'bounce' })];
  if (/^You have no maximum hand size for the rest of the game$/.test(s)) return [C9('noMaxHandGame')];
  if (/^You have no maximum hand size (?:until end of turn|this turn|until your next turn)$/.test(s)) return [C9('noMaxT23', { m: /next/.test(s) ? 1 : 0 })];
  if (/^Draw X cards, then discard a card$/.test(s)) return [{ kind: 'draw', n: X_N }, { kind: 'discard', n: 1 }];
  if (/^Draw two cards, then proliferate$/.test(s)) return [{ kind: 'draw', n: 2 }, C9('proliferate')];
  if (/^Draw a card\. Scry 2$/.test(s)) return [{ kind: 'draw', n: 1 }, { kind: 'scry', n: 2 }];
  if ((m = /^Draw (two|three) cards and create a Treasure token$/.exec(s))) return [{ kind: 'draw', n: num(m[1]) }, { kind: 'treasure', n: 1 }];
  if (/^Create a token that's a copy of target creature(?: you control)?$/.test(s)) return [C9('copyToken', { target: /you control/.test(s) ? 'creature you control' : 'creature' })];
  { const ct = /^Create a token that's a copy of target ([a-z][a-z ,]*?)$/.exec(s); const f = ct && !/\bcard\b/.test(ct[1]) ? filterFrom(ct[1].replace(/^token\b/, 'permanent token')) : undefined; if (f) return [C9('copyToken', { target: f })]; }
  if (/^For each token you control, create a token that's a copy of that permanent$/.test(s)) return [C9('secondHarvest')];
  if (/^Return target spell to its owner's hand$/.test(s)) return [C9('bounceSpell', { target: 'spell' })];
  if (/^Return target spell or nonland permanent an opponent controls to its owner's hand$/.test(s)) return [C9('bounceSpellOrPerm', { target: 'spell' })];
  if (/^You may sacrifice another creature\. If you do, you gain X life and draw X cards, where X is that creature's power$/.test(s)) return [C9('sacGainDraw')];
  return undefined;
}

const COLOR_OF: Record<string, ManaSymbol> = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' };

/** Abilità di mana dell'ondata 9 (condizioni, quantità variabili, terre filtro…). */
function parseMana9(l: string): ManaAbility | undefined {
  let m: RegExpExecArray | null;
  const line = l.replace(/^(?:Metalcraft|Ferocious|Vivid) — /, '');
  // Ondata 20: "… Activate only if <condizione> / during your turn / during an opponent's turn".
  {
    const g = /^(.+?)\. Activate only (if (.+)|during your turn|during an opponent's turn)$/.exec(line.replace(/^[A-Z][a-z]+ — /, ''));
    if (g && !/^if you control /.test(g[2])) {
      const code = g[3] ? cond18(g[3]) : g[2] === 'during your turn' ? 'myTurn18' : 'notMyTurn18';
      const a = code ? parseManaAbility(`${g[1]}.`) ?? parseMana9(g[1]) : undefined;
      if (a && code) return { ...a, gate20: code };
    }
  }
  if ((m = /^\{T\}: Add ((?:\{[WUBRGC]\})+)\. ~ deals ([2-9]) damage to you$/.exec(line))) return { genericCost: 0, produces: parseManaSymbols(m[1])!, selfDamage: Number(m[2]) };
  // The Great Henge: resta un'abilità di mana anche se fa guadagnare vita.
  if ((m = /^\{T\}: Add ((?:\{[WUBRGC]\})+)\. You gain (\d+) life$/.exec(line))) return { genericCost: 0, produces: parseManaSymbols(m[1])!, gain: Number(m[2]) };
  if ((m = /^\{T\}: Add (.+?)\. ~ deals ([2-9]) damage to you$/.exec(line))) {
    const a = parseManaWhat(m[1], 0);
    return a && { ...a, selfDamage: Number(m[2]) };
  }
  if ((m = /^\{T\}: Add (.+?)\. Activate only if ~ entered this turn or if you control a basic land$/.exec(line))) {
    const a = parseManaWhat(m[1], 0);
    return a && { ...a, requires: 'entered22' };
  }
  if ((m = /^(?:\{(\d+)\}, )?\{T\}(?:, Pay (\d+) life)?: Add (.+?)\. Activate only if you control (.+)$/.exec(line))) {
    const a = parseManaWhat(m[3], m[1] ? Number(m[1]) : 0);
    return a && { ...a, requires: m[4], ...(m[2] && { selfDamage: Number(m[2]) }) };
  }
  if ((m = /^\{T\}, Pay (\d+) life: Add (.+)$/.exec(line))) {
    const a = parseManaWhat(m[2], 0);
    return a && { ...a, selfDamage: Number(m[1]) };
  }
  if ((m = /^(?:\{(\d+)\}, )?\{T\}: Add \{([WUBRGC])\} for each (.+)$/.exec(line))) {
    const what = m[3].replace(/^\+1\/\+1 counter on ~$/, '+1/+1 counter on ~');
    if (/target|sacrificed|that creature/.test(what)) return undefined;
    return { genericCost: m[1] ? Number(m[1]) : 0, produces: [[m[2] as ManaSymbol]], perCount: what };
  }
  if ((m = /^\{T\}: Add an amount of \{([WUBRGC])\} equal to (~'s power|the greatest power among creatures you control|your devotion to (?:white|blue|black|red|green))$/.exec(line))) return { genericCost: 0, produces: [[m[1] as ManaSymbol]], perCount: m[2] };
  if ((m = /^\{T\}: Choose a color\. Add one mana of that color for each (charge counter on ~)$/.exec(line))) return { genericCost: 0, produces: [[...COLORS]], perCount: 'charge counters on ~' };
  if ((m = /^\{T\}: Add X mana of any one color, where X is (.+)$/.exec(line)) && !/target|sacrificed|that creature/.test(m[1])) return { genericCost: 0, produces: [[...COLORS]], perCount: m[1] };
  if (/^\{T\}: For each color among permanents you control, add one mana of that color$/.test(line)) return { genericCost: 0, produces: [[...COLORS]], perCount: 'colors among permanents you control' };
  if ((m = /^\{([WUBRG])\/([WUBRG])\}, \{T\}: Add \{(.)\}\{(.)\}, \{(.)\}\{(.)\}, or \{(.)\}\{(.)\}$/.exec(line))) {
    const pair = [m[1], m[2]] as ManaSymbol[];
    return { genericCost: 1, costPip: pair, produces: [pair, pair] };
  }
  if ((m = /^\{T\}: Add \{C\}\. If you control an Urza's .+? and an Urza's .+?, add ((?:\{C\})+) instead$/.exec(line))) return { genericCost: 0, produces: [['C']], tron: m[1].length / 3 };
  if ((m = /^\{T\}: Add one mana of any color among (legendary creatures and planeswalkers|legendary permanents) you control$/.exec(line))) return { genericCost: 0, produces: [[...COLORS]], among: m[1] };
  if ((m = /^\{T\}: Add (two|three|four|five) mana in any combination of (colors|\{[WUBRGC]\}(?:, \{[WUBRGC]\})*,? and\/or \{[WUBRGC]\})$/.exec(line))) {
    const n = ({ two: 2, three: 3, four: 4, five: 5 } as Record<string, number>)[m[1]];
    const cs = m[2] === 'colors' ? [...COLORS] : ([...m[2].matchAll(/\{([WUBRGC])\}/g)].map((x) => x[1]) as ManaSymbol[]);
    return { genericCost: 0, produces: Array.from({ length: n }, () => [...cs]) };
  }
  if ((m = /^\{T\}: Add \{C\}\{C\}\. Activate only if you control (five or more lands)$/.exec(line))) return { genericCost: 0, produces: [['C'], ['C']], requires: m[1] };
  return undefined;
}

/** Righe intere dell'ondata 9 (regole statiche, abilità innescate, attivate): true se la riga è gestita. */
function handleLine9(script: CardScript, l0: string, isSpell: boolean): boolean {
  if (handleLine10(script, l0, isSpell)) return true;
  let m: RegExpExecArray | null;
  const st = script.statics;
  const w9 = (): W9Flags => (st.w9 ??= {});
  const trig = (event: TriggerEvent, body: string, filter?: TriggerFilter, extra: Partial<Trigger> = {}): boolean => {
    const eff = parseEffects(body.charAt(0).toUpperCase() + body.slice(1));
    if (!eff) return false;
    script.triggers.push({ event, ...(filter && { filter }), effects: eff, text: l0, supported: true, ...extra });
    if (event === 'etb') script.etbEffects.push(...eff);
    return true;
  };
  const trigE = (event: TriggerEvent, effects: Effect[], filter?: TriggerFilter, extra: Partial<Trigger> = {}): boolean => {
    script.triggers.push({ event, ...(filter && { filter }), effects, text: l0, supported: true, ...extra });
    return true;
  };
  // Mana.
  const mana = parseMana9(l0);
  if (mana) {
    script.manaAbilities.push(mana);
    return true;
  }
  // Riduzioni di costo.
  if ((m = /^(White|Blue|Black|Red|Green) (creature )?spells you cast cost \{(\d+)\} less to cast$/.exec(l0))) {
    (st.costReduction ??= []).push({ kind: `color:${COLOR_OF[m[1].toLowerCase()]}${m[2] ? ' creature' : ''}`, n: Number(m[3]) });
    return true;
  }
  if ((m = /^Each spell you cast that's (red|green|white|blue|black) or (red|green|white|blue|black) costs \{(\d+)\} less to cast$/.exec(l0))) {
    (st.costReduction ??= []).push({ kind: `colors:${COLOR_OF[m[1]]}${COLOR_OF[m[2]]}`, n: Number(m[3]) });
    return true;
  }
  if ((m = /^Aura and Equipment spells you cast cost \{(\d+)\} less to cast$/.exec(l0))) {
    (st.costReduction ??= []).push({ kind: 'aura', n: Number(m[1]) }, { kind: 'equipment', n: Number(m[1]) });
    return true;
  }
  if ((m = /^Creature spells you cast of the chosen type cost \{(\d+)\} less to cast$/.exec(l0)) || (m = /^Creature spells of the chosen type cost \{(\d+)\} less to cast$/.exec(l0))) {
    (st.costReduction ??= []).push({ kind: 'chosenType', n: Number(m[1]) });
    script.chooseType = true;
    return true;
  }
  if ((m = /^Creature spells you cast with power 4 or greater cost \{(\d+)\} less to cast$/.exec(l0))) {
    (st.costReduction ??= []).push({ kind: 'power4', n: Number(m[1]) });
    return true;
  }
  if ((m = /^~ costs \{1\} less to cast for each creature on the battlefield$/.exec(l0))) { script.selfCost = 'creatures on the battlefield'; return true; }
  if (/^~ costs \{X\} less to cast, where X is the total power of creatures you control$/.test(l0)) { script.selfCost = 'total power'; return true; }
  if (/^~ costs \{X\} less to cast, where X is the greatest power among creatures you control$/.test(l0)) { script.selfCost = 'greatest power'; return true; }
  if ((m = /^~ costs \{(\d+)\} less to cast if you control a creature with power 4 or greater$/.exec(l0))) { script.selfCost = `ferocious:${m[1]}`; return true; }
  // Pedine e segnalini.
  if (/^If an effect would create one or more tokens under your control, it creates twice that many of those tokens instead$/.test(l0)) { st.doubleTokens = true; return true; }
  if (/^If one or more creature tokens would be created under your control, three times that many of those tokens are created instead$/.test(l0)) { w9().creatureTokenMult = 3; return true; }
  if (/^If one or more tokens would be created under your control, those tokens plus an additional Food token are created instead$/.test(l0)) { w9().extraFood = true; return true; }
  if (/^If you would create one or more Treasure tokens, instead create those tokens plus an additional Treasure token$/.test(l0)) { w9().extraTreasure = true; return true; }
  if (/^If one or more \+1\/\+1 counters would be put on (?:a creature|a permanent|an artifact or creature) you control, that many plus one \+1\/\+1 counters are put on (?:it|that creature|that permanent) instead$/.test(l0)) { w9().counterPlus = 1; return true; }
  if (/^If one or more \+1\/\+1 counters would be put on a creature you control, twice that many \+1\/\+1 counters are put on (?:it|that creature) instead$/.test(l0) || /^If an effect would put one or more counters on a permanent you control, it puts twice that many of those counters on that permanent instead$/.test(l0)) { w9().counterDouble = true; return true; }
  // Neutralizzare e lanciare.
  if (/^Spells you control can't be countered$/.test(l0)) { w9().uncounterableSpells = 'all'; return true; }
  if (/^Creature spells you control can't be countered$/.test(l0)) { w9().uncounterableSpells = 'creature'; return true; }
  if (/^Creatures can't block$/.test(l0)) { w9().noBlk22 = true; return true; }
  // Ondata 23: provocazione continua.
  if (l0 === 'Commander creatures you own have "When ~ enters and at the beginning of your upkeep, each player may put two +1/+1 counters on a creature they control. For each opponent who does, you gain protection from that player until your next turn."') { w9().nobleH23 = true; return true; }
  if (/^Creatures with flying can block only creatures with flying$/.test(l0)) { w9().flyBlk23 = true; return true; }
  { const lw = /^Creatures with (islandwalk|swampwalk|forestwalk|mountainwalk|plainswalk) can be blocked as though they didn't have \1$/.exec(l0); if (lw) { w9().noWalk23 = [...(w9().noWalk23 ?? []), lw[1]]; return true; } }
  if (l0 === "~ can block creatures with shadow as though it had shadow") { w9().blkShadow23 = true; return true; }
  { const nl = /^(You|Players|Your opponents) can't play lands$/.exec(l0); if (nl) { w9().noLandW23 = nl[1] === 'You' ? 'you' : nl[1] === 'Players' ? 'all' : 'opp'; return true; } }
  { const nc = /^(?:(Creature|Noncreature|Instant|Sorcery|Artifact|Enchantment|Instant and sorcery|Planeswalker) spells can't be cast|Your opponents can't cast (creature|noncreature|instant|sorcery|artifact|enchantment|instant or sorcery) spells)$/.exec(l0);
    if (nc) { const sp = (nc[1] ?? nc[2]).toLowerCase().replace(' and ', ' or '); if (spec16Ok(sp)) { w9().noCastW23 = `${nc[1] ? 'all' : 'opp'}|${sp}`; return true; } } }
  { const na = /^Creatures can't attack you( or planeswalkers you control)?$/.exec(l0); if (na) { w9().noAtkMe23 = na[1] ? 'pw' : 'you'; return true; } }
  if (/^Creatures with flying can't block creatures you control$/.test(l0)) { w9().flyNoBlk23 = true; return true; }
  if (/^If you would draw a card, draw two cards instead$/.test(l0)) { w9().drawTwoAll23 = true; return true; }
  if (/^Each player may play an additional land on each of their turns$/.test(l0)) { w9().landAll23 = true; return true; }
  if (/^Goaded creatures your opponents control can't block$/.test(l0)) { w9().noBlkGoad23 = true; return true; }
  { const mm = /^If you tap a permanent for mana, it produces (twice|three times) as much of that mana instead$/.exec(l0); if (mm) { w9().manaMult24 = mm[1] === 'twice' ? 2 : 3; return true; } }
  // Ondata 24: The Muckslinger Gang.
  if (/^Creature spells you control and creature cards you own in any zone other than the battlefield or the stack get \+\d+\/\+\d+$/.test(l0)) return true;
  { const gc = /^Each (.+?) card in your hand has cycling (\{[^ ]+\})$/.exec(l0); if (gc && spec16Ok(gc[1])) { (script.x11 ??= {}).grantCyc24 = `${gc[1]}|${gc[2]}`; return true; } }
  if (/^If ~ would be destroyed, regenerate it$/.test(l0)) { (script.x11 ??= {}).regenSelf24 = true; return true; }
  if (/^If a creature you control would connive, instead you draw a card, then that creature connives$/.test(l0)) { (script.x11 ??= {}).connDraw24 = true; return true; }
  { const tp = /^Tap any number of untapped creatures you control(?: other than ~)? with total power (\d+) or (?:greater|more): (.+?)\.?$/.exec(l0);
    const ef = tp ? parseEffects(tp[2]) : undefined;
    if (tp && ef?.length && !ef.some(effectNeedsTarget)) { script.activated.push({ text: l0, mana: '', tap: false, sacrifice: false, payLife: 0, discard: 0, sorcery: false, crew: Number(tp[1]), effects: ef }); return true; } }
  { const rm = /^((?:When|Whenever|At) [^,]+), choose one at random\.(?: If ([^.]+), you choose one instead\.)?\s+(• .+)$/.exec(l0); if (rm) {
    const cond = rm[2] ? cond18(rm[2]) : undefined;
    const modes = rm[3].split(/\s*• /).filter(Boolean).map((x) => x.replace(/^(?:[^—]+ — )?/, '').trim().replace(/\.$/, ''));
    const effs = modes.map((x) => parseEffects(x));
    const sub = sub16(`${rm[1]}, draw a card.`, false);
    if ((!rm[2] || cond) && effs.every((x) => x?.length && !x.some(effectNeedsTarget)) && sub && sub.triggers.length === 1 && !sub.activated.length) {
      script.triggers.push({ ...sub.triggers[0], text: l0, effects: [C9('rndMode24', { ...(cond && { s: cond }), inner: effs.map((x, i) => C9('m24', { s: modes[i], inner: x! })) })] });
      return true;
    }
  } }
  { const nt = /^When the (second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth) ([a-z]+) counter is put on ~, (.+)$/.exec(l0); if (nt && nt[2] !== 'hour') { const sd = /^sacrifice it\. (?:If|When) you do, (\w)(.+?)\.?$/.exec(nt[3]); const y = sd ? parseEffects(`${sd[1].toUpperCase()}${sd[2]}.`) : undefined; const sub = sub16(`When ~ dies, ${sd ? 'draw a card.' : `${nt[3]}${/\.$/.test(nt[3]) ? '' : '.'}`}`, false); if (sd && sub?.triggers.length === 1) { if (!y?.length) return false; sub.triggers[0].effects = y.some(effectNeedsTarget) ? [{ kind: 'sacrificeSelf' } as Effect, ...y] : [C9('selfDo22', { s: 'sac', inner: y })]; } if (sub && sub.triggers.length === 1 && !sub.activated.length && sub.triggers[0].supported) { const ord = ['second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'].indexOf(nt[1]) + 2; script.triggers.push({ ...sub.triggers[0], event: 'ctrNth24', text: l0, nth24: `${nt[2]}|${ord}` }); return true; } } }
  { const de = /^When ~ dies or is put into exile from the battlefield, (.+)$/.exec(l0); if (de) { const sub = sub16(`When ~ dies, ${de[1]}.`, false); if (sub && sub.triggers.length === 1 && !sub.activated.length) { script.triggers.push({ ...sub.triggers[0], text: l0, ex24: true }); return true; } } }
  { const gz = /^(?:All (.+?)|Creatures your opponents control( with power less than ~'s power)?) are goaded$/.exec(l0);
    if (gz) { const sp = gz[1] ? (/^[A-Z][a-z]+s$/.test(gz[1]) ? gz[1].slice(0, -1) : gz[1].replace(/s$/, '')) : 'creature'; if (spec16Ok(sp)) { w9().goadS23 = `${sp}|${gz[1] ? 0 : 1}|${gz[2] ? 1 : 0}`; return true; } } }
  { const ec = /^(?:Each (other )?(.+?) you control enters with an additional \+1\/\+1 counter on it|(Other )?(.+?)s you control enter with an additional \+1\/\+1 counter on them)(?: for each (.+))?$/.exec(l0);
    const ecn = ec?.[5] ? cnt19(ec[5]) : undefined;
    if (ec && (!ec[5] || (ecn && ecn.mul === 1 && ecn.plus === 0))) { const sp = (ec[2] ?? ec[4]).replace(/^([A-Z][a-z]+)(?= creature)/, (x) => x).replace(/^(Creature|Legendary creature|Nontoken creature)$/, (x) => x.toLowerCase()); const sp2 = /^[A-Z][a-z]+$/.test(sp) || spec16Ok(sp) ? sp : sp.charAt(0).toLowerCase() + sp.slice(1); if (spec16Ok(sp2)) { w9().extraCtr23 = `${sp2}|${ec[1] || ec[3] ? 1 : 0}${ecn ? `|c19:${JSON.stringify(ecn)}` : ''}`; return true; } } }
  if (/^Damage that would reduce your life total to less than 1 reduces it to 1 instead$/.test(l0)) { w9().life1_23 = true; return true; }
  if (/^You can't lose the game(?: and your opponents can't win the game)?$/.test(l0)) { w9().noLose23 = true; return true; }
  { const et = /^(Permanents|Creatures|Nonbasic lands|Artifacts|Artifacts and creatures|Non-[A-Z][a-z]+ creatures) enter tapped$/.exec(l0); const sp = et ? single16(et[1].charAt(0).toLowerCase() + et[1].slice(1)) : undefined; if (sp) { w9().allEnterT22 = sp; return true; } }
  { const rp = /^(.+?) spells you cast have replicate ((?:\{[^}]+\})+)$/.exec(l0); const sp = rp ? rp[1].replace(/^(\w)/, (c) => c.toLowerCase()).replace(/ and /g, ' or ') : ''; if (rp && spec16Ok(sp)) { script.triggers.push({ event: 'cast', filter: { whose: 'you', w16: { spec: sp } }, effects: [C9('repl25', { s: rp[2] })], text: l0, supported: true }); return true; } }
  { const go = /^Once during each of your turns, you may cast (?:an? )?(.+?) spell from your graveyard(\. If you cast a spell this way, (?:that|it) (?:artifact creature|creature|permanent|artifact) enters (?:with a finality counter on it|(tapped)))?$/.exec(l0); if (go && spec16Ok(go[1])) { w9().gyOnce25 = `${go[1]}${go[3] ? '|tap' : go[2] ? '|fin' : ''}`; return true; } }
  if (/^(?:Creatures you control are|Each creature you control is) the chosen type in addition to (?:their|its) other types$/.test(l0)) { w9().allCt26 ??= 'bf'; return true; }
  if (/^Creatures you control are the chosen type in addition to their other types\. The same is true for creature spells you control and creature cards you own that aren't on the battlefield$/.test(l0)) { w9().allCt26 = 'all'; return true; }
  { const rv = /^Whenever you cast an? (.+?) spell from your graveyard, it gains "When (?:this creature|~) dies, exile it\."$/.exec(l0); if (rv && spec16Ok(rv[1])) { w9().gyDieEx26 = rv[1]; return true; } }
  if (/^Whenever a creature you control with toxic deals combat damage to a player, that player gets an additional poison counter$/.test(l0)) { w9().toxPlus26 = true; return true; }
  if (/^Players can't activate planeswalkers' loyalty abilities$/.test(l0)) { w9().noLoy26 = true; return true; }
  { const af = /^(.+?) you control have afflict (\d+)$/.exec(l0); const sp = af ? single16(af[1].charAt(0).toLowerCase() + af[1].slice(1)) : undefined; if (af && sp) { w9().afflG25 = `${sp}|${af[2]}`; return true; } }
  { const bm = /^(.+?) you control have "Whenever a creature blocks (?:~|this creature), that creature gets -(\d+)\/-(\d+) until end of turn\.?"$/.exec(l0); const sp = bm ? single16(bm[1].charAt(0).toLowerCase() + bm[1].slice(1)) : undefined; if (bm && sp) { w9().blkMin25 = `${sp}|${bm[2]}|${bm[3]}`; return true; } }
  { const wg = /^Each (other )?(.+?) you control has ward \{(\d+)\}$/.exec(l0) ?? /^(?:(Other) )?(.+?) you control (?:have|has) ward \{(\d+)\}$/.exec(l0); const sp = wg ? (/^Each/.test(l0) ? (spec16Ok(wg[2].toLowerCase()) ? wg[2].toLowerCase() : undefined) : single16(wg[2].charAt(0).toLowerCase() + wg[2].slice(1)) ?? (/^[A-Z][a-z]+s$/.test(wg[2]) ? wg[2].slice(0, -1) : undefined)) : undefined; if (wg && sp) { w9().wardG22 = `${wg[1] ? 1 : 0}|${sp}|${wg[3]}`; return true; } }
  if (/^Creatures without flying can't attack$/.test(l0)) { w9().moat22 = true; return true; }
  { const nu = /^(.+?) don't untap during their controllers' untap steps$/.exec(l0); const sp = nu ? (/^(?:Plains|Islands|Swamps|Mountains|Forests)$/.test(nu[1]) ? nu[1].replace(/s$/, '').replace(/^Plain$/, 'Plains') : single16(nu[1].charAt(0).toLowerCase() + nu[1].slice(1))) : undefined; if (nu && sp) { w9().noUnt22 = sp; return true; } }
  { const uc = /^([A-Za-z, -]+?) spells( you control| you cast)? can't be countered$/.exec(l0); const sp = uc ? uc[1].replace(/^([A-Z])/, (c) => c.toLowerCase()) : ''; if (uc && (sp === 'creature' || spec16Ok(sp))) { w9().unctr22 = `${uc[2] ? 'you' : 'all'}|${sp}`; return true; } }
  if (/^(?:During your turn, )?[Yy]our opponents can't cast spells(?: during your turn)?$/.test(l0)) { w9().oppNoCastYourTurn = true; return true; }
  if (/^Your opponents can't cast spells from anywhere other than their hands$/.test(l0)) { w9().oppHandOnly = true; return true; }
  if (/^You may play lands from your graveyard$/.test(l0)) { w9().landsFromGraveyard = true; return true; }
  if (/^You may cast spells as though they had flash$/.test(l0)) { w9().flashAll = 'all'; return true; }
  if (/^You may cast noncreature spells as though they had flash$/.test(l0)) { w9().flashAll = 'noncreature'; return true; }
  if (/^You may cast sorcery spells as though they had flash$/.test(l0)) { w9().flashAll = 'sorcery'; return true; }
  if (/^Players have no maximum hand size$/.test(l0)) { script.noMaxAll21 = true; return true; }
  if (/^You may cast Aura and Equipment spells as though they had flash$/.test(l0)) { w9().flashAll = 'auraEquipment'; return true; }
  // Ondata 22: lampo per un filtro qualsiasi ("You may cast Spirit spells as though they had flash").
  if ((m = /^You may cast (.+?) spells as though they had flash$/.exec(l0))) {
    const sp0 = m[1].replace(/ spells and /g, ' or ').replace(/,? and /g, ' or ').replace(/, /g, ' or ');
    const sp = /^(Creature|Artifact|Enchantment|Instant|Sorcery|Land|Planeswalker|Noncreature|Multicolored|Colorless|Legendary|Historic|White|Blue|Black|Red|Green|Battle|Kindred|Green creature|Blue creature)\b/.test(sp0) ? sp0.replace(/^(\w)/, (c) => c.toLowerCase()) : sp0;
    if (spec16Ok(sp)) { w9().flashAll = `cs22:${sp}`; return true; }
  }
  // Terre e mana.
  if ((m = /^Each land is a (Swamp|Forest|Island|Mountain|Plains) in addition to its other land types$/.exec(l0))) { w9().landType = m[1]; return true; }
  if (/^Lands you control are every basic land type in addition to their other types$/.test(l0)) { w9().allLandTypes = true; return true; }
  if (/^Lands you control have "\{T\}: Add one mana of any color\."$/.test(l0)) { w9().grantMana = 'lands'; return true; }
  if (/^Creatures you control have "\{T\}: Add one mana of any color\."$/.test(l0)) { w9().grantMana = 'creatures'; return true; }
  if (/^Tokens you control have "\{T\}: Add \{G\}\."$/.test(l0)) { w9().grantMana = 'tokens'; return true; }
  if (/^Each creature you control with a counter on it has "\{T\}: Add \{G\}\."$/.test(l0)) { w9().grantMana = 'countered'; return true; }
  if ((m = /^Whenever you tap an? (Swamp|Forest|Island|Mountain|Plains) for mana, add an additional \{([WUBRG])\}$/.exec(l0))) { w9().extraManaOnTap = { land: m[1], add: m[2] as ManaSymbol }; return true; }
  // Ondata 22: "Whenever a Forest is tapped for mana, its controller adds an additional {G}" e creature tappate per mana.
  if ((m = /^Whenever (?:a player taps )?an? (Swamp|Forest|Island|Mountain|Plains)(?: is tapped)? for mana, (?:its controller|that player) adds an additional \{([WUBRGC])\}$/.exec(l0))) { w9().extraManaOnTap = { land: m[1], add: m[2] as ManaSymbol, all: true }; return true; }
  if ((m = /^Whenever you tap a creature for mana, add an additional \{([WUBRGC])\}$/.exec(l0))) { w9().extraManaOnTap = { land: 'creature', add: m[1] as ManaSymbol }; return true; }
  if (/^Whenever you tap a land for mana, add one mana of any type that land produced$/.test(l0)) { w9().extraManaOnTap = { land: 'land', add: 'same' }; return true; }
  if ((m = /^Whenever enchanted land is tapped for mana, its controller adds an additional (one mana of any color|two mana in any combination of colors|\{G\}\{G\})$/.exec(l0))) { w9().extraManaOnTap = { land: 'land', add: m[1] === '{G}{G}' ? 'G' : 'any', enchanted: true, n: /^one/.test(m[1]) ? 1 : 2 }; return true; }
  if (/^Whenever a player taps a land for mana, that player adds one mana of any type that land produced$/.test(l0)) { w9().extraManaOnTap = { land: 'land', add: 'same', all: true }; return true; }
  if ((m = /^Whenever enchanted (land|Forest) is tapped for mana, its controller adds an additional (\{G\}|one mana of the chosen color)$/.exec(l0))) {
    w9().extraManaOnTap = { land: m[1], add: m[2] === '{G}' ? 'G' : 'chosen', enchanted: true };
    if (m[2] !== '{G}') script.chooseColor = true;
    return true;
  }
  if (/^Whenever a land's ability causes you to add one or more mana of the chosen color, add an additional one mana of that color$/.test(l0)) { w9().extraManaOnTap = { land: 'land', add: 'chosen' }; return true; }
  if (/^Whenever you tap a permanent for \{C\}, add an additional \{C\}$/.test(l0)) { w9().extraManaOnTap = { land: 'C', add: 'C', each: true }; return true; }
  if (/^Lands you control enter untapped$/.test(l0)) { w9().landsUntapped = true; return true; }
  // Danni e punti vita.
  if (/^If a source you control would deal damage to an opponent or a permanent an opponent controls, it deals double that damage instead$/.test(l0)) { w9().damageMult = { n: 2, oppOnly: true }; return true; }
  if (/^If a source you control would deal noncombat damage to an opponent or a permanent an opponent controls, it deals double that damage to that player or permanent instead$/.test(l0)) { w9().damageMult = { n: 2, oppOnly: true, noncombat: true }; return true; }
  if (/^If a source you control would deal damage to a permanent or player, it deals triple that damage(?: to that permanent or player)? instead$/.test(l0)) { w9().damageMult = { n: 3, oppOnly: false }; return true; }
  if (/^If a source would deal damage to a permanent or player, it deals (double|triple) that damage(?: to that permanent or player)? instead$/.test(l0)) { w9().damageMult = { n: /triple/.test(l0) ? 3 : 2, oppOnly: false, all23: true }; return true; }
  if (/^If ~ would deal (?:combat )?damage to a player, it deals double that damage to that player instead$/.test(l0)) { w9().damageMult = { n: 2, oppOnly: true, self23: true, ...(/combat/.test(l0) && { combat23: true }) } as never; return true; }
  if (/^If a source would deal damage to an opponent, it deals double that damage to that player instead$/.test(l0)) { w9().damageMult = { n: 2, oppOnly: true, anySrc23: true }; return true; }
  if (/^If a creature you control would deal damage to a permanent or player, it deals double that damage(?: to that permanent or player)? instead$/.test(l0)) { w9().damageMult = { n: 2, oppOnly: false, cr23: true }; return true; }
  if (/^If a source you control would deal damage to a permanent or player, it deals double that damage(?: to that permanent or player)? instead$/.test(l0)) { w9().damageMult = { n: 2, oppOnly: false }; return true; }
  if (/^If an opponent would lose life during your turn, they lose twice that much life instead$/.test(l0)) { w9().doubleOppLifeLoss = true; return true; }
  if (/^If you would gain life, you gain twice that much life instead$/.test(l0)) { w9().doubleLifeGain = true; return true; }
  if (/^If you would draw a card except the first one you draw in each of your draw steps, draw two cards instead$/.test(l0)) { w9().drawTwoExceptFirst = true; return true; }
  if (/^If you would draw a card while your library has no cards in it, you win the game instead$/.test(l0)) { w9().labMan = true; return true; }
  if (/^Each opponent can't draw more than one card each turn$/.test(l0)) { w9().oppOneDraw = true; return true; }
  // Combattimento e campo.
  if (/^Creatures your opponents control enter tapped$/.test(l0)) { w9().oppEnterTapped = 'creatures'; return true; }
  if (/^Artifacts and creatures your opponents control enter tapped$/.test(l0)) { w9().oppEnterTapped = 'artifactsCreatures'; return true; }
  if (/^Each player can't cast more than one spell each turn$/.test(l0)) { script.oneSpell20 = true; return true; }
  if (/^If ~ would die, exile it instead$/.test(l0)) { script.dieEx21 = true; return true; }
  if ((m = /^Ripple (\d+)$/.exec(l0))) { script.ripple21 = Number(m[1]); return true; }
  if ((m = /^~ (?:saddles Mounts and crews Vehicles|crews Vehicles|saddles Mounts) as though (?:its|his|her) power were (\d+) greater$/.exec(l0))) { script.crewPlus21 = Number(m[1]); return true; }
  if (/^~ (?:saddles Mounts and crews Vehicles|crews Vehicles|saddles Mounts) using its toughness rather than its power$/.test(l0)) { script.crewTgh21 = true; return true; }
  if ((m = /^If (a|a nontoken|another) creature (an opponent controls )?would die, exile it instead$/.exec(l0)) && (m[1] === 'another') !== !!m[2]) { script.oppDieEx21 = m[1] === 'another' ? 'other' : m[1] === 'a' ? 'opp' : 'oppNt'; return true; }
  if (/^If a creature dealt damage by ~ this turn would die, exile it instead$/.test(l0)) { script.dmgEx21 = true; return true; }
  if (/^Your opponents can't gain life$/.test(l0)) { script.oppNoGain21 = true; return true; }
  if ((m = /^If a spell or ability an opponent controls causes you to discard ~, put it onto the battlefield(?: with (two|three|a) \+1\/\+1 counters? on it)? instead of putting it into your graveyard$/.exec(l0))) {
    script.triggers.push({ event: 'oppDisc21', effects: [C9('graveSelf17', { m: 1 }), ...(m[1] ? [{ kind: 'counters', n: NUM[m[1]], on: 'self' } as Effect] : [])], text: l0, supported: true });
    return true;
  }
  if ((m = /^As ~ enters, choose ([A-Z][a-z]+) or ([A-Z][a-z]+)$/.exec(l0)) && !isSpell) { script.siege23 = [m[1], m[2]]; return true; }
  if ((m = /^As ~ enters(?: the battlefield)?, choose a (nonland |creature |noncreature |nonartifact, nonland )?card name$/.exec(l0))) { script.chooseName21 = (m[1] ?? '').trim().replace(/,/, ''); return true; }
  if ((m = /^Activated abilities of sources with the chosen name can't be activated( unless they're mana abilities)?$/.exec(l0))) { script.noAct21 = { spec: 'name21', mana: !m[1] }; return true; }
  if (/^Spells with the chosen name can't be cast$/.test(l0)) { script.noCastName21 = 'all'; return true; }
  if (/^Your opponents can't cast spells with the chosen name$/.test(l0)) { script.noCastName21 = 'opp'; return true; }
  if ((m = /^Activated abilities of (artifacts|creatures|lands|artifacts, creatures, and planeswalkers|artifacts and creatures)( your opponents control)? can't be activated( unless they're mana abilities)?$/.exec(l0))) { script.noAct21 = { spec: m[1].replace(/, and |, | and /g, ' or ').replace(/s\b/g, ''), ...(m[2] && { opp: true }), mana: !m[3] }; return true; }
  if (/^(?:Enchanted|Equipped) creature can't attack you(?: or (?:a )?planeswalkers? you control)?(?: or battles you protect)?$/.test(l0)) { script.equipBonus = { ...(script.equipBonus ?? { power: 0, toughness: 0, keywords: [] }), noAtkYou23: true }; return true; }
  if (/^Enchanted (?:creature|permanent)'s activated abilities can't be activated$/.test(l0) || /^Enchanted creature can't attack or block, and its activated abilities can't be activated$/.test(l0) || /^Enchanted permanent doesn't untap during its controller's untap step and its activated abilities can't be activated$/.test(l0)) {
    script.equipBonus = { ...(script.equipBonus ?? { power: 0, toughness: 0, keywords: [] }), noAct21: true, ...(/can't attack or block/.test(l0) && { cantAttackOrBlock: true }), ...(/doesn't untap/.test(l0) && { noUntap: true }) };
    return true;
  }
  if ((m = /^Enchanted creature (?:gets ([+-]\d+)\/([+-]\d+) and )?loses all abilities$/.exec(l0)) && !script.equipBonus && !script.x11?.becomes) {
    (script.x11 ??= {}).becomes = 'blank21';
    if (m[1]) script.equipBonus = { power: Number(m[1]), toughness: Number(m[2]), keywords: [] };
    return true;
  }
  if ((m = /^~ can't block or be blocked by non-([A-Z][a-z]+) creatures$/.exec(l0))) { (script.x11 ??= {}).blkNon21 = m[1]; return true; }
  if ((m = /^~ can't block creatures with power (\d+) or (greater|less)$/.exec(l0))) { (script.x11 ??= {}).blkPow21 = `${m[1]}|${m[2]}`; return true; }
  if ((m = /^Enchanted creature has base power and toughness (\d+)\/(\d+)$/.exec(l0))) { script.equipBonus = { ...(script.equipBonus ?? { power: 0, toughness: 0, keywords: [] }), base21: [Number(m[1]), Number(m[2])] }; return true; }
  if (/^(?:Enchanted|Equipped) creature has protection from the chosen color$/.test(l0) && !script.equipBonus) { script.equipBonus = { power: 0, toughness: 0, keywords: [], prot11: '*' }; return true; }
  {
    const td = /^(Each creature you control|Each creature|During your turn, each creature|Each creature you control with toughness greater than its power|~|Each creature you control with defender) assigns combat damage equal to its toughness rather than its power$/.exec(l0);
    if (td) { script.tDmg21 = ({ 'Each creature you control': 'you', 'Each creature': 'all', 'During your turn, each creature': 'yourTurn', 'Each creature you control with toughness greater than its power': 'tgp', '~': 'self', 'Each creature you control with defender': 'def' } as const)[td[1] as 'Each creature']; return true; }
    const te = /^Enchanted creature gets \+0\/\+2 and assigns combat damage equal to its toughness rather than its power$/.exec(l0);
    if (te) { script.equipBonus = { power: 0, toughness: 2, keywords: [] }; script.tDmg21 = 'ench'; return true; }
  }
  if (/^~ attacks or blocks each combat if able$/.test(l0)) { script.statics.mustAttack = true; script.statics.mustBlock21 = true; return true; }
  if ((m = /^Enchanted land is (?:a|an) (Plains|Island|Swamp|Mountain|Forest)$/.exec(l0))) { script.encLand21 = m[1]; return true; }
  if ((m = /^(Nonbasic lands|All (?:Plains|Islands|Swamps|Mountains|Forests)) are (Plains|Islands|Swamps|Mountains|Forests)$/.exec(l0))) {
    const sp = m[1] === 'Nonbasic lands' ? 'nonbasic land' : m[1].slice(4).replace(/s$/, '');
    script.ltAll21 = { spec: sp === 'Plain' ? 'Plains' : sp, t: m[2] === 'Plains' ? 'Plains' : m[2].replace(/s$/, '') };
    return true;
  }
  if (/^Creatures entering(?: the battlefield)? don't cause abilities to trigger$/.test(l0)) { script.torpor21 = true; return true; }
  if ((m = /^~ doesn't untap during your untap step if it has an? (\w+) counter on it$/.exec(l0))) { script.noUntapCtr21 = m[1]; return true; }
  if (/^If you control two or more other lands, ~ enters tapped$/.test(l0)) { script.entersTappedUnless = { kind: 'otherLandsAtMost', n: 1 }; return true; }
  if ((m = /^~ enters(?: the battlefield)? tapped unless you control an? (.+)$/.exec(l0)) && spec16Ok(m[1])) { script.entersTappedUnless = { kind: 'spec21', spec: m[1] }; return true; }
  if ((m = new RegExp(`^~ enters(?: the battlefield)?( tapped)? with ${NUMW} ([a-z]+(?: strike)?) counters? on it( if you cast it from your hand)?$`).exec(l0)) && !['charge', 'oil', 'loyalty', 'shield'].includes(m[3]) && m[2] !== 'X') {
    (script.entCtr21 ??= []).push({ k: m[3], n: num(m[2]), ...(m[4] && { hand: true }) });
    if (m[1]) script.entersTapped = true;
    return true;
  }
  if ((m = new RegExp(`^(Each opponent's|Your) maximum hand size is reduced by ${NUMW}$`).exec(l0))) { script.handRed20 = { who: m[1] === 'Your' ? 'you' : 'opp', n: num(m[2]) }; return true; }
  if ((m = new RegExp(`^Your maximum hand size is ${NUM_RE}$`).exec(l0)) && m[1] !== "X") { script.handRed20 = { who: 'you', n: 7 - num(m[1]) }; return true; }
  if ((m = new RegExp(`^Your maximum hand size is increased by ${NUMW}$`).exec(l0))) { script.handRed20 = { who: 'you', n: -num(m[1]) }; return true; }
  if ((m = /^You can't cast (creature|noncreature|instant|sorcery|artifact|enchantment) spells$/.exec(l0))) { script.noCast21 = m[1]; return true; }
  if ((m = /^([A-Z][a-z, ]+?) your opponents control enter tapped$/.exec(l0))) {
    // Ondata 20: "Artifacts, creatures, and lands your opponents control enter tapped", "Nonbasic lands …".
    const alts = m[1].toLowerCase().split(/,? and |,? or |, /).map((w) => w.replace(/s$/, ''));
    const spec = alts.join(' or ');
    if (alts.every((a) => a && spec16Ok(a))) { w9().oppEnterTapped = `spec20:${spec}`; return true; }
  }
  if ((m = /^Creatures can't attack you(?: or planeswalkers you control)? unless their controller pays \{(\d+|X)\} for each (?:creature they control that's attacking you|of those creatures)(?:, where X is the number of enchantments you control)?$/.exec(l0))) { w9().attackTax = m[1] === 'X' ? -1 : Number(m[1]); return true; }
  if (/^Other permanents you control have indestructible$/.test(l0)) { w9().othersIndestructible = true; return true; }
  { const ok = /^Other permanents you control have (hexproof|shroud|indestructible and hexproof|hexproof and indestructible)$/.exec(l0); if (ok) { w9().othersKw23 = ok[1].split(' and ') as Keyword[]; return true; } }
  if (/^Commander creatures you control get \+2\/\+2 and have indestructible$/.test(l0)) { w9().commanderBuff = true; return true; }
  if (/^Untap ~ during each other player's untap step$/.test(l0)) { w9().untapOthers = 'self'; return true; }
  if (/^Untap all artifacts you control during each other player's untap step$/.test(l0)) { w9().untapOthers = 'artifacts'; return true; }
  if (/^Untap all permanents you control during each other player's untap step$/.test(l0)) { w9().untapOthers = 'all'; return true; }
  // Ondata 26: "Untap all green and/or blue creatures you control during each other player's untap step" (Murkfiend Liege).
  { const uo = /^Untap all (.+?)s you control during each other player's untap step$/.exec(l0); if (uo && spec16Ok(uo[1])) { w9().untapOthers = `spec:${uo[1]}`; return true; } }
  if (/^Creatures your opponents control get -2\/-2$/.test(l0)) { w9().eleshNorn = true; return true; }
  if (/^Artifacts you control have hexproof$/.test(l0)) { w9().hexproofArtifacts = true; return true; }
  if ((m = /^Creature tokens you control get \+(\d+)\/\+(\d+)(?: and have (.+))?$/.exec(l0))) {
    const kws = m[3] ? kwList(m[3]) : [];
    if (kws) { w9().tokenAnthem = { power: Number(m[1]), toughness: Number(m[2]), keywords: kws }; return true; }
  }
  if (/^Legendary creatures you control get \+2\/\+1 and have ward \{1\}$/.test(l0)) { w9().legendAnthem = true; return true; }
  if (/^Nonlegendary creatures you control get \+1\/\+1$/.test(l0)) return true;
  if ((m = /^As long as ~ has (seven|three|four|five) or more (quest|charge) counters on it, creatures you control get \+(\d+)\/\+(\d+)$/.exec(l0))) { w9().questBonus = { name: m[2], n: num(m[1]), power: Number(m[3]), toughness: Number(m[4]) }; return true; }
  if (/^Creatures with power less than ~'s power can't block creatures you control$/.test(l0)) { w9().lambholt = true; return true; }
  if (/^~ can't block and can't be blocked$/.test(l0)) { st.cantBlock = true; st.unblockable = true; return true; }
  if (/^~ is the chosen type in addition to its other types$/.test(l0)) return true;
  // Abilità innescate.
  if (/^If you control a commander, you may cast ~ without paying its mana cost$/.test(l0)) { script.freeCommander = true; return true; }
  if ((m = /^Whenever one or more other creatures die, (.+?)\. This ability triggers only once each turn$/.exec(l0))) return trig('creatureDies', m[1], { whose: 'any', other: true, once: true } as TriggerFilter);
  if ((m = /^Magecraft — Whenever you cast or copy an instant or sorcery spell, (.+)$/.exec(l0))) return trig('cast', m[1], { whose: 'you', spell: 'instant or sorcery' });
  if ((m = /^Whenever equipped creature attacks, (.+)$/.exec(l0))) return trig('equippedAttacks', m[1]);
  if ((m = /^Whenever you gain life, (.+)$/.exec(l0))) return trig('gainLife', m[1], { whose: 'you' });
  if ((m = /^Whenever an opponent loses life, (.+)$/.exec(l0))) return trig('loseLife', m[1], { whose: 'opponent' });
  if ((m = /^Whenever ~ or another creature (you control )?dies, (.+)$/.exec(l0))) return trig('creatureDies', m[2], { whose: m[1] ? 'you' : 'any' });
  if ((m = /^Whenever ~ or another creature or planeswalker you control dies, (.+)$/.exec(l0))) return trig('creatureDies', m[1], { whose: 'you' });
  if ((m = /^Whenever another creature or artifact you control is put into a graveyard from the battlefield, (.+)$/.exec(l0))) return trig('permDies', m[1], { whose: 'you', other: true, spell: 'artifact or creature' });
  if ((m = /^Whenever another creature enters, (.+)$/.exec(l0))) return trig('creatureEtb', m[1], { whose: 'any', other: true });
  if ((m = /^Whenever a creature an opponent controls enters, (.+)$/.exec(l0))) return trig('creatureEtb', m[1], { whose: 'opponent' });
  if ((m = /^Whenever (?:~ or )?another (black )?creature you control enters, (.+)$/.exec(l0)) && /^Whenever ~ or/.test(l0)) return trig('creatureEtb', m[2], { whose: 'you', ...(m[1] && { color: 'B' }) } as TriggerFilter);
  if ((m = /^Whenever (?:one or more )?(?:other )?creatures? you control with power (\d+) or less enters?, (.+?)(?:\. This ability triggers only once each turn)?$/.exec(l0))) return trig('creatureEtb', m[2], { whose: 'you', other: /other/.test(l0), powerMax: Number(m[1]), ...(/once each turn/.test(l0) && { once: true }) } as TriggerFilter);
  if ((m = /^Whenever one or more creatures you control with mana value 3 or less enter, (.+?)\. This ability triggers only once each turn$/.exec(l0))) return trig('creatureEtb', m[1], { whose: 'you', mvMax: 3, once: true } as TriggerFilter);
  if ((m = /^Whenever an? (artifact|Equipment|enchantment) you control enters, (.+)$/.exec(l0))) return trig('permEtb', m[2], { whose: 'you', spell: m[1] });
  if ((m = /^(?:Constellation — )?Whenever ~ or another enchantment you control enters, (.+)$/.exec(l0))) return trig('permEtb', m[1], { whose: 'you', spell: 'enchantment' });
  if ((m = /^Whenever ~ or another artifact you control enters, (.+)$/.exec(l0))) return trig('permEtb', m[1], { whose: 'you', spell: 'artifact' });
  if ((m = /^Whenever one or more tokens you control enter, (.+?)\. This ability triggers only once each turn$/.exec(l0))) return trig('permEtb', m[1], { whose: 'you', spell: 'token', once: true } as TriggerFilter);
  if ((m = /^Whenever a player sacrifices a permanent, (.+)$/.exec(l0))) return trig('sacrifice', m[1], { whose: 'any' });
  if ((m = /^Whenever you cast an Aura, Equipment, or Vehicle spell, (.+)$/.exec(l0))) return trig('cast', m[1], { whose: 'you', spell: 'Aura, Equipment, or Vehicle' });
  if ((m = /^Whenever you cast an? (enchantment|artifact|colorless|creature|noncreature) spell, you may copy it, except the copy isn't legendary$/.exec(l0))) { script.triggers.push({ event: 'cast', filter: { whose: 'you', spell: m[1] }, effects: [C9('may', { inner: [C9('copyNL25')] })], text: l0, supported: true }); return true; }
  if ((m = /^Whenever you cast an? (enchantment|artifact|colorless|creature|noncreature) spell, (?:you may )?(.+)$/.exec(l0))) return trig('cast', m[2], { whose: 'you', spell: m[1] });
  if ((m = /^Whenever you cast a spell, (.+)$/.exec(l0))) return trig('cast', m[1], { whose: 'you' });
  if ((m = /^Whenever an opponent casts a spell, (?:you may )?(.+)$/.exec(l0)) && !/unless/.test(l0) && !/if no mana/.test(l0)) return trig('cast', m[1], { whose: 'opponent' });
  if ((m = /^Whenever a player casts an instant or sorcery spell, (.+)$/.exec(l0))) return trig('cast', m[1], { whose: 'any', spell: 'instant or sorcery' });
  if ((m = /^Whenever (?:a player|an opponent) casts their second spell each turn, (.+)$/.exec(l0))) return trig('cast', m[1], { whose: /an opponent/.test(l0) ? 'opponent' : 'any', second: true } as TriggerFilter);
  if ((m = /^Whenever an opponent casts a (noncreature )?spell, you may draw a card unless that player pays \{(\d+)\}$/.exec(l0))) return trigE('cast', [C9('tax', { n: Number(m[2]), s: 'draw' })], { whose: 'opponent', ...(m[1] && { spell: 'noncreature' }) });
  if ((m = /^Whenever an opponent draws a card, that player may pay \{(\d+)\}\. If the player doesn't, you create a Treasure token$/.exec(l0))) return trigE('draw', [C9('tax', { n: Number(m[1]), s: 'treasure' })], { whose: 'opponent' });
  if ((m = /^Whenever an opponent draws a card, (.+)$/.exec(l0))) return trig('draw', m[1], { whose: 'opponent' });
  if ((m = /^At the beginning of each opponent's upkeep, (.+)$/.exec(l0))) return trig('oppUpkeep', m[1]);
  if ((m = /^At the beginning of each upkeep, (.+)$/.exec(l0)) && !/\bif\b/.test(m[1])) return trig('eachUpkeep', m[1]);
  if ((m = /^At the beginning of combat on your turn, (.+)$/.exec(l0))) return trig('beginCombat', m[1]);
  if ((m = /^At the beginning of your (?:first|precombat) main phase, (.+)$/.exec(l0))) return trig('firstMain', m[1]);
  if ((m = /^At the beginning of each player's draw step, if ~ is untapped, that player draws an additional card$/.exec(l0))) return trigE('eachDrawStep', [C9('howlingMine')]);
  if ((m = /^At the beginning of your end step, (?:you may )?exile (?:up to one )?target (creature|artifact or creature) you control, then return that card to the battlefield under (?:your|its owner's) control$/.exec(l0))) return trigE('endStep', [C9('flicker', { target: `${m[1]} you control` })]);
  if ((m = /^At the beginning of your upkeep, return target creature card from your graveyard to the battlefield$/.exec(l0))) return trigE('upkeep', [{ kind: 'raiseDead', filter: 'creature', dest: 'battlefield' }]);
  if ((m = /^Whenever a creature you control enters, it deals damage equal to its power to any target$/.exec(l0)) || (m = /^Whenever another creature you control enters, ~ deals damage equal to that creature's power to any target$/.exec(l0))) {
    return trigE('creatureEtb', [C9('subjectPowerDamage', { target: 'any' })], { whose: 'you', other: /another/.test(l0) });
  }
  if ((m = /^Whenever a creature you control enters, draw a card if its power is 3 or greater\. Otherwise, put two \+1\/\+1 counters on it$/.exec(l0))) return trigE('creatureEtb', [C9('worldTree')], { whose: 'you' });
  if ((m = /^Whenever a creature you control enters, put a \+1\/\+1 counter on each creature you control$/.exec(l0))) return trigE('creatureEtb', [{ kind: 'counters', n: 1, on: 'eachYours' }], { whose: 'you' });
  if ((m = /^Whenever another creature you control enters, put a \+1\/\+1 counter on ~$/.exec(l0))) return trigE('creatureEtb', [{ kind: 'counters', n: 1, on: 'self' }], { whose: 'you', other: true });
  if ((m = /^Whenever a creature you control attacks, you may put a quest counter on ~$/.exec(l0))) return trigE('creatureAttacks', [{ kind: 'namedCounter', name: 'quest', n: 1 }], { whose: 'you' });
  if ((m = /^Whenever a creature dies, put a charge counter on ~$/.exec(l0))) return trigE('creatureDies', [{ kind: 'namedCounter', name: 'charge', n: 1 }], { whose: 'any' });
  if ((m = /^At the beginning of your (?:first|precombat) main phase, add \{B\} for each charge counter on ~$/.exec(l0))) return trigE('firstMain', [C9('blackMarket')]);
  if ((m = /^Whenever enchanted creature attacks, (.+)$/.exec(l0))) return trig('enchantedAttacks', m[1].replace(/^put a \+1\/\+1 counter on it\b/i, 'put a +1/+1 counter on enchanted creature'));
  if ((m = /^Whenever equipped creature dies, (.+)$/.exec(l0))) return trig('equippedDies', m[1]);
  if ((m = /^Whenever equipped creature deals combat damage to a player, (.+)$/.exec(l0)) && !isSpell) return trig('equippedCombatDamage', m[1]);
  if ((m = /^When(?:ever)? ~ becomes tapped, (.+)$/.exec(l0))) return trig('becomesTapped', m[1]);
  if ((m = /^Whenever ~ deals combat damage to a player, roll a d20\. You create a number of Treasure tokens equal to the result$/.exec(l0))) return trigE('combatDamagePlayer', [C9('d20Treasure')]);
  if ((m = /^Whenever an opponent searches their library, (.+)$/.exec(l0))) return trig('oppSearch', m[1]);
  if ((m = /^When ~ dies, if it was a creature, return it to the battlefield under its owner's control\. It's an enchantment$/.exec(l0))) return trigE('dies', [C9('glimmerReturn')]);
  if ((m = /^When ~ enters, if you control a creature with power 4 or greater, (.+)$/.exec(l0))) return trig('etb', m[1], undefined, { gate9: 'ferocious' } as Partial<Trigger>);
  if ((m = /^When ~ enters, if an opponent controls more lands than you, (?:you may )?(.+)$/.exec(l0))) return trig('etb', m[1], undefined, { gate9: 'fewerLands' } as Partial<Trigger>);
  if ((m = /^At the beginning of each upkeep, if you control no Snakes, (.+)$/.exec(l0))) return trig('eachUpkeep', m[1], undefined, { gate9: 'noSnakes' } as Partial<Trigger>);
  if ((m = /^At the beginning of your upkeep, if an opponent controls more lands than you, you may search your library for up to three basic land cards, reveal them, put them into your hand, then shuffle$/.exec(l0))) return trigE('upkeep', [{ kind: 'search', n: 3, filter: 'basic land', dest: 'hand', upTo: true }], undefined, { gate9: 'fewerLands' } as Partial<Trigger>);
  if ((m = /^At the beginning of your upkeep, if you control an artifact, (.+)$/.exec(l0))) return trig('upkeep', m[1], undefined, { gate9: 'artifact' } as Partial<Trigger>);
  if ((m = /^At the beginning of your end step, if you control four or more creatures, transform ~$/.exec(l0))) return trigE('endStep', [{ kind: 'transform' }], undefined, { gate9: 'fourCreatures' } as Partial<Trigger>);
  if ((m = /^Whenever ~ attacks, mill three cards\. You may put a land card from among them into your hand$/.exec(l0))) return trigE('attacks', [C9('millTakeLand', { n: 3 })]);
  if ((m = /^Whenever ~ attacks, put a \+1\/\+1 counter on it, then create a number of 1\/1 red Goblin creature tokens equal to ~'s power$/.exec(l0))) return trigE('attacks', [{ kind: 'counters', n: 1, on: 'self' }, C9('krenko')]);
  // Attivate speciali.
  if ((m = /^((?:\{[^}]+\})+), Discard ~: (.+?)\. This ability costs \{1\} less to activate for each legendary creature you control$/.exec(l0.replace(/^Channel — /, '')))) {
    const eff = parseEffects(m[2].replace(/^It deals/, '~ deals') + '.');
    if (!eff) return false;
    script.channel = { cost: m[1], effects: eff, legendDiscount: true };
    return true;
  }
  if ((m = /^\{(\d+)\}: Put ~ from your hand onto the battlefield$/.exec(l0))) {
    script.channel = { cost: `{${m[1]}}`, effects: [C9('selfToBattlefield')] };
    return true;
  }
  if ((m = /^((?:\{[^}]+\})+), Discard (a|two|three) cards?: Return ~ from your graveyard to the battlefield tapped$/.exec(l0))) {
    script.graveReturn = { cost: m[1], sorcery: false, battlefield: true, disc22: NUM[m[2]] ?? 1 };
    return true;
  }
  if ((m = /^((?:\{[^}]+\})+): Return ~ from your graveyard to the battlefield tapped$/.exec(l0))) {
    script.graveReturn = { cost: m[1], sorcery: false, battlefield: true };
    return true;
  }
  return false;
}

// ───────────────────────── Ondata 10 ─────────────────────────

const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

function parseEffect10(s: string): Effect[] | undefined {
  const w11 = parseEffect11(s);
  if (w11) return w11;
  let m: RegExpExecArray | null;
  if (/^All creatures get -X\/-X until end of turn$/.test(s)) return [C9('allMinus', { n: X_N })];
  if (/^Create a token that's a copy of target creature\. If ~ was kicked, create five of those tokens instead$/.test(s)) return [C9('copyToken', { target: 'creature' })];
  if (/^Destroy each nonland permanent with mana value 2 or less\. Add \{B\} or \{G\} for each permanent destroyed this way$/.test(s)) return [C9('culling')];
  if (/^Reveal the top five cards of your library\. An opponent separates those cards into two piles\. Put one pile into your hand and the other into your graveyard$/.test(s)) return [C9('factOrFiction')];
  if (/^The next spell you cast this turn can't be countered$/.test(s)) return [C9('uncounterNext')];
  if (/^Destroy target artifact, enchantment, or nonbasic land an opponent controls\. That player may search their library for a land card with a basic land type, put it onto the battlefield, then shuffle$/.test(s)) return [C9('destroyThenSearch', { target: 'artifact, enchantment, or nonbasic land an opponent controls', s: 'that' })];
  if (/^Destroy target nonbasic land an opponent controls\. (?:Each player searches their library for a basic land card, puts it onto the battlefield, then shuffles|That land's controller may search their library for a basic land card, put it onto the battlefield, then shuffle\. You may search your library for a basic land card, put it onto the battlefield, then shuffle)$/.test(s)) return [C9('destroyThenSearch', { target: 'nonbasic land an opponent controls', s: 'both' })];
  if (/^Create two 1\/1 colorless Spirit creature tokens\. They gain haste until end of turn$/.test(s)) return [C9('sokenzan')];
  if (/^Draw cards equal to the sacrificed creature's power, then discard three cards$/.test(s)) return [C9('greaterGood')];
  if (/^Create a token that's a copy of equipped creature, except the token isn't legendary\. That token gains haste$/.test(s)) return [C9('helm')];
  if (/^Put a \+1\/\+1 counter on each creature you control\. Those creatures gain vigilance until end of turn$/.test(s)) return [C9('counterEachVig')];
  if (/^Look at the top X cards of your library, where X is your devotion to blue\. Put up to one of them on top of your library and the rest on the bottom of your library in a random order\. If X is greater than or equal to the number of cards in your library, you win the game$/.test(s)) return [C9('thassa')];
  if (/^Each player sacrifices all permanents they control that are one or more colors$/.test(s)) return [C9('allIsDust')];
  if (/^Target opponent sacrifices a creature or planeswalker of their choice, discards a card, and loses 3 life\. You draw a card and gain 3 life$/.test(s)) return [C9('archon', { target: 'opponent' })];
  if ((m = /^You may draw (two|three) cards\. If you do, discard (a card|two cards)$/.exec(s))) return [C9('may', { inner: [{ kind: 'draw', n: num(m[1]) }, ...(parseEffects(`Discard ${m[2]}.`) ?? [])] })];
  if ((m = /^You may sacrifice an? (land|creature|artifact)\. (?:If|When) you do, (.+)$/.exec(s))) {
    const inner = parseEffects(cap(m[2]));
    return inner && [C9('sacMay', { s: m[1], inner })];
  }
  if (/^Draw cards equal to the greatest toughness among creatures you control, then put any number of creature cards from your hand onto the battlefield$/.test(s)) return [C9('lastMarch')];
  if (/^Return target spell to its owner's hand$/.test(s)) return [C9('bounceSpell', { target: 'spell' })];
  if (/^Each creature you control with power 4 or greater gets \+1\/\+1 and gains trample until end of turn$/.test(s)) return [C9('goreclaw')];
  if ((m = /^You gain (\d+) life for each spell you've cast this turn$/.exec(s))) return [C9('gainPerSpell', { n: Number(m[1]) })];
  if ((m = /^(?:Ferocious — )?You gain (\d+) life for each creature you control with power 4 or greater$/.exec(s))) return [C9('gainPerBig', { n: Number(m[1]) })];
  if (/^Target creature you control deals damage equal to its power to each other creature and each opponent$/.test(s)) return [C9('ignition', { target: 'creature you control' })];
  if (/^Each player exiles all creature cards from their graveyard, then sacrifices all creatures they control, then puts all cards they exiled this way onto the battlefield$/.test(s)) return [C9('livingDeath')];
  if (/^Draw a card for each creature you control with a \+1\/\+1 counter on (?:it|~)\. Those creatures gain indestructible until end of turn$/.test(s)) return [C9('inspiringCall')];
  if ((m = /^You may cast a spell with mana value (\d+) or less from your hand without paying its mana cost$/.exec(s))) return [C9('freeFromHand', { n: Number(m[1]) })];
  // Ondata 23: "You may cast an instant or sorcery spell [with mana value X or less] from your hand without paying its mana cost".
  if ((m = /^You may cast (?:a|an) (?:(.+?) )?spell(?: with mana value (\d+|X) or less)? from your hand without paying its mana cost(, where X is .+)?$/.exec(s)) && (!m[1] || spec16Ok(m[1])) && (m[2] === 'X') === !!m[3]) {
    const cx = m[3] ? cnt19(m[3].replace(/^, where X is /, '')) : undefined;
    if (!m[3] || cx) return [{ ...C9('freeFromHand', { n: m[2] === 'X' ? X_N : m[2] ? Number(m[2]) : 99, ...(m[1] && { s: m[1] }) }), ...(cx && { x20: `c19:${JSON.stringify(cx)}` }) } as Effect];
  }
  if (/^Exile the top card of your library$/.test(s)) return [C9('exileTopSelf')];
  if (/^The owner of target permanent shuffles it into their library, then reveals the top card of their library\. If it's a permanent card, they put it onto the battlefield$/.test(s)) return [C9('chaosWarp', { target: 'permanent' })];
  if (/^Search your library for a basic land card, put it onto the battlefield tapped, then shuffle\. Then if you control four or more lands, untap that land$/.test(s)) return [C9('fabledPassage')];
  // Ondata 23: "Return ~ to your hand" (dal campo o dal cimitero, dove si trova).
  if (/^Return ~ to your hand$/.test(s)) return [C9('selfHand23')];
  if (/^Destroy ~$/.test(s)) return [C9('destSelf23')];
  // Ondata 26: "Artifact spells you cast this turn cost {1} less to cast" (Armor Wars): come nxtDisc23 ma per tutte le magie del turno (m:1).
  if ((m = /^(?:([A-Z][a-z]+(?: (?:and|or) [a-z]+)?) )?[Ss]pells you cast this turn cost \{(\d+)\} less to cast$/.exec(s)) && (!m[1] || spec16Ok(m[1].toLowerCase().replace(/ and /, ' or ')))) return [C9('nxtDisc23', { n: Number(m[2]), s: (m[1] ?? '').toLowerCase().replace(/ and /, ' or '), m: 1 })];
  if ((m = /^[Tt]he next (?:(.+?) )?spell you cast this turn costs \{(\d+|X)\} less to cast(?:, where X is (.+?)(?: as this ability resolves)?)?$/.exec(s)) && (!m[1] || spec16Ok(m[1].replace(/ and /, ' or '))) && (m[2] === 'X') === !!m[3]) {
    const cx = m[3] ? cnt19(m[3]) : undefined;
    if (!m[3] || cx) return [{ ...C9('nxtDisc23', { n: m[2] === 'X' ? X_N : Number(m[2]), s: (m[1] ?? '').replace(/ and /, ' or ') }), ...(cx && { x20: `c19:${JSON.stringify(cx)}` }) } as Effect];
  }
  if ((m = /^You may pay \{(\d+)\}\. (?:If|When) you do, (.+)$/.exec(s))) {
    const inner = parseEffects(cap(m[2]));
    return inner && [C9('payMay', { n: Number(m[1]), inner })];
  }
  if ((m = /^Search your library for a card, put (?:that card|it) (into your hand|into your graveyard), then shuffle$/.exec(s))) {
    return [{ kind: 'search', n: 1, filter: 'any', dest: m[1] === 'into your hand' ? 'hand' : 'graveyard' }];
  }
  if (!/\. (?:Otherwise|If you don't),/.test(s) && (m = /^You may (?!cast|play|have|choose|look|reveal)(.+)$/.exec(s))) {
    const inner = parseEffects(cap(m[1])) ?? parseEffects(`You ${m[1]}`);
    if (!inner) return undefined;
    return inner.some(effectNeedsTarget) ? inner : [C9('may', { inner })];
  }
  return undefined;
}

// ───────────────────────── Ondata 10 ─────────────────────────

const COST_RE = '((?:\\{(?:\\d+|[WUBRGC]|[WUBRG]\\/P|2\\/[WUBRG]|[WUBRG]\\/[WUBRG])\\})+)';

function handleLine10(script: CardScript, l0: string, isSpell: boolean): boolean {
  if (handleLine11(script, l0, isSpell)) return true;
  let m: RegExpExecArray | null;
  const w9 = (): W9Flags => (script.statics.w9 ??= {});
  // Mana con restrizione di spesa.
  if ((m = /^(\{T\}: Add one mana of any color)\. Spend this mana only to cast (a creature spell of the chosen type|a legendary spell)(?: or activate an ability of a creature source of the chosen type)?(, and that spell can't be countered)?$/.exec(l0))) {
    const a = parseManaAbility(m[1] + '.') ?? parseMana9(m[1]);
    if (!a) return false;
    a.spendOnly = m[2] === 'a legendary spell' ? 'legendary' : 'chosenCreature';
    if (m[3]) a.spendUncounter = true;
    script.manaAbilities.push(a);
    return true;
  }
  if ((m = /^(\{T\}: Add one mana of any color in your commander's color identity)\. When that mana is spent to cast a creature spell that shares a creature type with your commander, scry 1$/.exec(l0))) {
    const a = parseManaAbility(m[1] + '.') ?? parseMana9(m[1]);
    if (!a) return false;
    script.manaAbilities.push(a);
    return true;
  }
  // Costi alternativi.
  if ((m = new RegExp(`^Web-slinging ${COST_RE}$`).exec(l0)) && !script.alt10) { script.alt10 = { kind: 'alt', mana: m[1], cost20: [{ k: 'bounce', n: 1, spec: 'tapped creature' }] }; return true; }
  if ((m = new RegExp(`^Craft with (artifact|an? [A-Z][a-z]+|[A-Z][a-z]+|one or more(?: (?:creatures|artifacts|lands|[A-Z][a-z]+s))?) ${COST_RE}$`).exec(l0)) && !isSpell) {
    // Ondata 21: Creare: esilia questo permanente e i materiali, poi torna trasformato.
    const w = m[1].replace(/^(?:an? |one or more ?)/, '').replace(/s$/, '');
    const spec = w;
    const many = /^one or more/.test(m[1]) ? 1 : 0;
    script.activated.push({ text: l0, mana: m[2], tap: false, effects: [C9('craft21', { s: spec, n: many })], sorcery: true, requires10: `g18:craft21:${spec}` } as ActivatedAbility);
    return true;
  }
  if ((m = new RegExp(`^Recover ${COST_RE}$`).exec(l0))) { script.triggers.push({ event: 'creatureDies', effects: [C9('recover21', { s: `m:${m[1]}` })], text: l0, supported: true, filter: { whose: 'you' } as TriggerFilter }); return true; }
  if ((m = new RegExp(`^Escalate ${COST_RE}$`).exec(l0)) && isSpell) { script.escalate21 = m[1]; return true; }
  if ((m = new RegExp(`^Emerge(?: from (artifact))? ${COST_RE}$`).exec(l0)) && !script.alt10) { script.alt10 = { kind: 'alt', mana: m[2], cost20: [{ k: 'sac', n: 1, spec: m[1] ? 'artifact' : 'creature' }], emerge21: true }; return true; }
  if ((m = new RegExp(`^Overload ${COST_RE}$`).exec(l0)) && isSpell) { script.alt10 = { kind: 'overload', mana: m[1] }; return true; }
  if (/^You may pay 1 life and exile a blue card from your hand rather than pay ~'s mana cost$/.test(l0)) { script.alt10 = { kind: 'alt', mana: '', life: 1, pitch: 'U' }; return true; }
  if (/^If it's not your turn, you may exile a blue card from your hand rather than pay ~'s mana cost$/.test(l0)) { script.alt10 = { kind: 'alt', mana: '', pitch: 'U', cond: 'notYourTurn' }; return true; }
  if (/^If you control a Swamp, you may pay 4 life rather than pay ~'s mana cost$/.test(l0)) { script.alt10 = { kind: 'alt', mana: '', life: 4, cond: 'swamp' }; return true; }
  if (/^You may pay \{B\} rather than pay ~'s mana cost if there are thirteen or more creatures on the battlefield$/.test(l0)) { script.alt10 = { kind: 'alt', mana: '{B}', cond: 'creatures13' }; return true; }
  if (/^If an opponent cast three or more spells this turn, you may pay \{0\} rather than pay ~'s mana cost$/.test(l0)) { script.alt10 = { kind: 'alt', mana: '', cond: 'opp3spells' }; return true; }
  if ((m = /^(?:If (.+?), )?[Yy]ou may (.+?) rather than pay ~'s mana cost$/.exec(l0)) && !script.alt10) {
    // Ondata 20: costo alternativo generico (mana, punti vita, sacrificare, TAPpare, far tornare in mano…).
    const a = alt20(m[2]);
    const cond = m[1] ? cond18(m[1]) : undefined;
    if (a && (!m[1] || cond)) { script.alt10 = { ...a, ...(cond && { cond: `g18:${cond}` }) }; return true; }
  }
  // Costi aggiuntivi.
  if (/^As an additional cost to cast ~, sacrifice a land$/.test(l0)) { script.sacrificeCreature = true; script.sacrificeFilter = 'land'; return true; }
  // Ondata 23: Compleated. Il motore paga sempre il mana phyrexiano col colore, quindi i segnalini fedeltà non calano mai.
  if (l0 === 'Compleated') return true;
  if (/^As an additional cost to cast ~, pay X life$/.test(l0)) { script.xLife = true; return true; }
  if ((m = /^As an additional cost to cast ~, discard X cards( at random)?$/.exec(l0)) && !script.xCount) { script.xDisc23 = m[1] ? 2 : 1; return true; }
  if (/^Splice onto Arcane \{.+\}$/.test(l0)) return true;
  {
    const dbl: [RegExp, NonNullable<W9Flags['triggerDouble']>][] = [
      [/^If a triggered ability of another creature you control of the chosen type triggers, it triggers an additional time$/, 'chosenType'],
      [/^If an artifact or creature entering causes a triggered ability of a permanent you control to trigger, that ability triggers an additional time$/, 'etbArtifactCreature'],
      [/^If a triggered ability of a Shaman or another Wizard you control triggers, that ability triggers an additional time$/, 'shamanWizard'],
      [/^If a land entering causes a triggered ability of a permanent you control to trigger, that ability triggers an additional time$/, 'landEtb'],
      [/^If you casting or copying an instant or sorcery spell causes a triggered ability of a permanent you control to trigger, that ability triggers an additional time$/, 'instantSorcery'],
      [/^If a triggered ability of a creature you control with power 2 or less triggers, that ability triggers an additional time$/, 'smallPower'],
      [/^If a triggered ability of a legendary creature you control triggers, that ability triggers an additional time$/, 'legendary'],
    ];
    for (const [re, k] of dbl) {
      if (!re.test(l0)) continue;
      w9().triggerDouble = k;
      if (k === 'chosenType') script.chooseType = true;
      return true;
    }
  }
  if ((m = /^Enchant (Forest|Island|Mountain|Plains|Swamp)$/.exec(l0))) { script.enchant = m[1]; return true; }
  if (/^If ~ would enter, you may discard a land card instead\. If you do, put ~ onto the battlefield\. If you don't, put it into its owner's graveyard$/.test(l0)) { script.moxDiamond10 = true; return true; }
  if (/^Each other creature you control of the chosen type enters with an additional \+1\/\+1 counter on it$/.test(l0)) { w9().mimic = true; script.chooseType = true; return true; }
  if (/^You may activate abilities of creatures you control as though those creatures had haste$/.test(l0)) { w9().elixir = true; return true; }
  if (/^As long as you control six or more lands, lands you control have "\{T\}: Add one mana of any color\."$/.test(l0)) { w9().worldTree = true; return true; }
  if (/^Whenever an opponent plays a land, you may put a land card from your hand onto the battlefield$/.test(l0)) { script.triggers.push({ event: 'landfall', filter: { whose: 'opponent' }, effects: [C9('landFromHand')], text: l0, supported: true }); return true; }
  if (/^Shuffle ~ into its owner's library$/.test(l0) && isSpell) { script.shuffleSelf10 = true; return true; }
  if ((m = /^(.+\.) Shuffle ~ into its owner's library$/.exec(l0)) && isSpell) {
    const eff = parseEffects(m[1]);
    if (!eff) return false;
    script.spellEffects.push(...eff);
    script.shuffleSelf10 = true;
    return true;
  }
  if (/^You may have ~ enter as a copy of any artifact or creature on the battlefield, except it's an artifact in addition to its other types$/.test(l0)) { script.clone10 = { from: 'artifactOrCreature', extra: 'artifact' }; return true; }
  if ((m = /^(?:[A-Z][\w' ]+ — )?You may have ~ enter(?: the battlefield)?( tapped)? as a copy of (?:any|an?) (.+?)( on the battlefield| you control| an opponent controls)(?:, except (.+))?$/.exec(l0)) && !script.clone10) {
    const c = cond18(`you control a ${m[2]}`);
    const cl: NonNullable<CardScript['clone10']> = { from: 'spec19', spec: c?.startsWith('ctrl18:1:') ? c.slice(9) : undefined };
    if (m[3] === ' you control') cl.ctl = 'you';
    if (m[3] === ' an opponent controls') cl.ctl = 'opp';
    if (m[1]) cl.extra = 'tapped';
    let ok = !!cl.spec;
    const qs20: string[] = [];
    const ex20 = (m[4] ?? '').replace(/"([^"]+)"/g, (_x, q: string) => (qs20.push(q.replace(/\.$/, '')), 'Q20'));
    for (const part of ex20.split(/, and |, | and (?=it|its|his|her|has)/).filter(Boolean)) {
      let q: RegExpExecArray | null;
      if (/^(?:it )?has Q20$/.test(part) && qs20.length === 1 && grantOk19(qs20[0])) (cl as { txt20?: string }).txt20 = qs20[0];
      else if ((q = /^it's (?:an? )?([A-Za-z ]+?) in addition to its other (?:creature )?types$/.exec(part))) cl.add = `${cl.add ? `${cl.add} ` : ''}${q[1]}`;
      else if (/^it's an artifact$/.test(part)) cl.add = `${cl.add ? `${cl.add} ` : ''}artifact`;
      else if ((q = /^(?:it )?has ([a-z ,]+)$/.exec(part)) && parseKeywordList(q[1])) cl.kws = [...(cl.kws ?? []), ...parseKeywordList(q[1])!];
      else if (/^is an artifact in addition to its other types$/.test(part)) cl.add = `${cl.add ? `${cl.add} ` : ''}artifact`;
      else if (/^it (?:isn't|is not) legendary$/.test(part)) cl.notLegend = true;
      else if (/^(?:its|his|her|~'s) name is ~$/.test(part)) cl.keepName = true;
      else if ((q = /^it has (.+)$/.exec(part)) && parseKeywordList(q[1])) cl.kws = [...(cl.kws ?? []), ...parseKeywordList(q[1])!];
      else if ((q = /^it enters with (an|one|two|three) additional \+1\/\+1 counters? on it$/.exec(part))) cl.ctr = n18(q[1]);
      else if ((q = /^it's (\d+)\/(\d+)$/.exec(part))) cl.pt = [Number(q[1]), Number(q[2])];
      else ok = false;
    }
    if (ok) { script.clone10 = cl; return true; }
  }
  if (/^You may have ~ enter as a copy of any artifact on the battlefield$/.test(l0)) { script.clone10 = { from: 'artifact' }; return true; }
  if (/^You may have ~ enter as a copy of a creature or planeswalker you control, except it enters with an additional \+1\/\+1 counter on it if it's a creature, it enters with an additional loyalty counter on it if it's a planeswalker, and it isn't legendary$/.test(l0)) { script.clone10 = { from: 'creatureOrPwYou', extra: 'counter' }; return true; }
  if (/^You may have ~ enter as a copy of any creature on the battlefield with mana value less than or equal to the amount of mana spent to cast ~, except it's a Bird in addition to its other types and it has flying$/.test(l0)) { script.clone10 = { from: 'creatureMv', extra: 'bird' }; return true; }
  if ((m = /^Creatures you control of the chosen color get \+(\d+)\/\+(\d+)$/.exec(l0))) { w9().colorAnthem = { p: Number(m[1]), t: Number(m[2]) }; script.chooseColor = true; return true; }
  if (/^Each creature gets \+1\/\+1 for each other creature on the battlefield that shares at least one creature type with it$/.test(l0)) { w9().coatOfArms = true; return true; }
  if ((m = /^((?:[a-z ]+, )*[a-z ]+), protection from (white|blue|black|red|green)$/i.exec(l0))) {
    const kws = m[1].toLowerCase().split(/,\s*/);
    if (!kws.every((k) => (KNOWN_KEYWORDS as readonly string[]).includes(k))) return false;
    for (const k of kws) script.keywords.add(k as Keyword);
    script.protection = [...(script.protection ?? []), COLOR_OF[m[2].toLowerCase()] as Color];
    return true;
  }
  if (/^Put a -1\/-1 counter on ~: Untap ~$/.test(l0)) { script.activated.push({ text: l0, mana: '', tap: false, sacrifice: false, payLife: 0, discard: 0, sorcery: false, effects: [C9('minusOneSelf'), C9('untapSelf')] }); return true; }
  if ((m = /^Whenever ~ or another ([A-Z][a-z]+) you control dies, (.+)$/.exec(l0))) {
    const eff = parseEffects(cap(m[2]));
    if (!eff) return false;
    script.triggers.push({ event: 'dies', effects: eff, text: l0, supported: true }, { event: 'creatureDies', filter: { whose: 'you', other: true, subtype: m[1] }, effects: eff, text: l0, supported: true });
    return true;
  }
  if (/^At the beginning of your (?:first|precombat) main phase, add \{B\} for each charge counter on ~$/.test(l0)) { script.triggers.push({ event: 'firstMain', effects: [C9('blackMarket')], text: l0, supported: true }); return true; }
  if (/^~ enters(?: the battlefield)? tapped unless it's your first, second, or third turn of the game$/.test(l0)) { script.entersTappedUnless = { kind: 'earlyTurns' }; return true; }
  if ((m = /^When ~ enters, sacrifice it\. When you do, (search your library for a basic \w+, \w+, or \w+ card, put it onto the battlefield tapped, then shuffle) and you gain 1 life$/.exec(l0))) {
    const eff = parseEffects(cap(m[1]) + '.');
    if (!eff) return false;
    script.triggers.push({ event: 'etb', effects: [C9('sacSelfNow'), ...eff, { kind: 'gainLife', n: 1 }], text: l0, supported: true });
    return true;
  }
  if (/^When ~ enters, each player sacrifices a creature or planeswalker of their choice\. Each player who can't discards a card$/.test(l0)) {
    script.triggers.push({ event: 'etb', effects: [C9('plagueDiscard')], text: l0, supported: true });
    return true;
  }
  if ((m = /^Whenever another creature you control with power (\d+) or less enters, you may pay \{(\d+)\}\. If you do, draw a card$/.exec(l0))) {
    script.triggers.push({ event: 'creatureEtb', filter: { whose: 'you', other: true, powerMax10: Number(m[1]) }, effects: [C9('payMay', { n: Number(m[2]), inner: [{ kind: 'draw', n: 1 }] })], text: l0, supported: true });
    return true;
  }
  if (/^Threshold — Add \{B\}\{B\}\{B\}\{B\}\{B\} instead if there are seven or more cards in your graveyard$/.test(l0) && isSpell) { script.spellEffects.push(C9('thresholdBB')); return true; }
  if (/^At the beginning of each combat, double the power and toughness of each creature you control until end of turn$/.test(l0)) { script.triggers.push({ event: 'beginCombat', effects: [C9('doubleAllMine')], text: l0, supported: true }); return true; }
  if (/^Whenever ~ or another land you control enters, if you control seven or more lands with different names, create a 2\/2 black Zombie creature token$/.test(l0)) {
    script.triggers.push({ event: 'etb', effects: [C9('fieldOfDead')], text: l0, supported: true }, { event: 'landfall', filter: { whose: 'you', other: true }, effects: [C9('fieldOfDead')], text: l0, supported: true });
    return true;
  }
  if (/^Whenever you cast a creature spell of the chosen type, draw a card$/.test(l0)) { script.chooseType = true; script.triggers.push({ event: 'cast', filter: { whose: 'you', spell: 'creature', chosenType10: true }, effects: [{ kind: 'draw', n: 1 }], text: l0, supported: true }); return true; }
  if (/^Whenever a creature you control of the chosen type enters or attacks, draw a card$/.test(l0)) {
    script.chooseType = true;
    script.triggers.push({ event: 'creatureEtb', filter: { whose: 'you', chosenType10: true }, effects: [{ kind: 'draw', n: 1 }], text: l0, supported: true }, { event: 'creatureAttacks', filter: { whose: 'you', chosenType10: true }, effects: [{ kind: 'draw', n: 1 }], text: l0, supported: true });
    return true;
  }
  if ((m = /^As ~ enters(?: the battlefield)?, you may reveal an? ([A-Z]\w+) card from your hand\. If you don't, ~ enters(?: the battlefield)? tapped$/.exec(l0))) { script.entersTappedUnless = { kind: 'revealType', types: [m[1]] }; return true; }
  if ((m = /^As ~ enters(?: the battlefield)?, you may reveal an? (\w+) or (\w+) card from your hand\. If you don't, ~ enters(?: the battlefield)? tapped$/.exec(l0))) { script.entersTappedUnless = { kind: 'revealType', types: [m[1], m[2]] }; return true; }
  if ((m = /^~ gets \+1\/\+(0|1) for each (artifact|land|creature|color among permanents) you control$/.exec(l0))) { w9().selfPer = { what: m[2], p: 1, t: Number(m[1]) }; return true; }
  if ((m = /^As long as ~ is in your graveyard and you control an? (Mountain|Island|Forest|Plains|Swamp), creatures you control have (haste|flying|trample|first strike)$/.exec(l0))) { w9().fromGrave = { kw: m[2] as Keyword, land: m[1] }; return true; }
  if (/^Nontoken creatures you control have riot$/.test(l0)) { w9().riotAll = true; return true; }
  if (/^Counter target spell\. At the beginning of your next main phase, add an amount of \{C\} equal to that spell's mana value$/.test(l0) && isSpell) { script.spellEffects.push({ kind: 'counter', filter: 'spell' }, C9('manaDrain')); return true; }
  if (/^\{3\}, \{T\}, Pay life equal to the number of colors in your commanders' color identity: Draw a card$/.test(l0)) {
    script.activated.push({ text: l0, mana: '{3}', tap: true, sacrifice: false, payLife: 0, discard: 0, sorcery: false, effects: [C9('payLifeCI'), { kind: 'draw', n: 1 }] });
    return true;
  }
  if (/^At the beginning of your upkeep, look at the top card of your library\. If it's a creature card of the chosen type, you may reveal it and put it into your hand$/.test(l0)) { script.triggers.push({ event: 'upkeep', effects: [C9('heraldsHorn')], text: l0, supported: true }); return true; }
  if (/^(?:Landfall — )?Whenever a land you control enters, create a Food token or a Treasure token$/.test(l0)) { script.triggers.push({ event: 'landfall', filter: { whose: 'you' }, effects: [C9('foodOrTreasure')], text: l0, supported: true }); return true; }
  if ((m = /^Whenever one or more ([A-Z][a-z]+) you control deal combat damage to a player, (.+)$/.exec(l0))) {
    const eff = parseEffects(cap(m[2]));
    if (!eff) return false;
    const sub = singular(m[1]);
    script.triggers.push({ event: 'oneOrMoreCombat', filter: { whose: 'you', spell: `sub22:${sub}` }, effects: eff, text: l0, supported: true });
    return true;
  }
  if ((m = /^Whenever one or more creatures you control deal combat damage to one or more players, (.+)$/.exec(l0))) {
    const eff = parseEffects(cap(m[1]));
    if (!eff) return false;
    script.triggers.push({ event: 'oneOrMoreCombat', filter: { whose: 'you', spell: 'players25' }, effects: eff, text: l0, supported: true });
    return true;
  }
  if ((m = /^Whenever one or more (artifact )?creatures you control deal combat damage to a player, (.+)$/.exec(l0))) {
    const eff = parseEffects(cap(m[2]));
    if (!eff) return false;
    script.triggers.push({ event: 'oneOrMoreCombat', ...(m[1] && { filter: { whose: 'you', spell: 'artifact' } }), effects: eff, text: l0, supported: true });
    return true;
  }
  // Giocare dalla cima del grimorio.
  if (/^You may play lands from the top of your library$/.test(l0)) { w9().landsFromTop = true; return true; }
  if (/^You may cast creature spells of the chosen type from the top of your library$/.test(l0)) { w9().castFromTop = 'chosenTypeCreature'; script.chooseType = true; return true; }
  if (/^You may cast artifact spells and colorless spells from the top of your library$/.test(l0)) { w9().castFromTop = 'artifactColorless'; return true; }
  if (/^You may play lands and cast spells from the top of your library$/.test(l0) || /^You may play the top card of your library$/.test(l0)) { w9().castFromTop = 'all21'; return true; }
  if ((m = /^You may cast (.+?) spells from the top of your library$/.exec(l0)) && spec16Ok(m[1].replace(/ and /g, ' or '))) { w9().castFromTop = `spec21:${m[1].replace(/ and /g, ' or ')}`; return true; }
  if (/^You may play lands and cast spells from the top of your library\. If you cast a spell this way, pay life equal to its mana value rather than pay its mana cost$/.test(l0)) { w9().castFromTop = 'citadel'; return true; }
  if (/^At the beginning of your draw step, if ~ is tapped, it deals 1 damage to you$/.test(l0)) { script.triggers.push({ event: 'yourDraw20', gate9: 'tapped22', effects: [C9('vaultDmg')], text: l0, supported: true }); return true; }
  if (/^Counter target noncreature spell\. If that spell is countered this way, exile it instead of putting it into its owner's graveyard$/.test(l0) && isSpell) {
    script.spellEffects.push({ kind: 'counter', filter: 'noncreature spell' });
    return true;
  }
  return false;
}

// ───────────────────────── Ondata 11 ─────────────────────────

/** Ondata 11: regole varie della carta, lette da game.ts (chiave = regola). */
export type X11 = Record<string, string | number | boolean | undefined>;

const act11 = (text: string, mana: string, effects: Effect[], extra: Partial<ActivatedAbility> = {}): ActivatedAbility => ({ text, mana, tap: false, sacrifice: false, payLife: 0, discard: 0, sorcery: false, effects, ...extra });
const trig11 = (event: TriggerEvent, effects: Effect[], text: string, extra: Partial<Trigger> = {}): Trigger => ({ event, effects, text, supported: true, ...extra });
const ANY5: ManaSymbol[] = ['W', 'U', 'B', 'R', 'G'];

/** Frasi d'effetto dell'ondata 11. */
function parseEffect11(s: string): Effect[] | undefined {
  const w15 = parseEffect15(s);
  if (w15) return w15;
  let m: RegExpExecArray | null;
  if (/^One or two target creatures can't block this turn$/.test(s)) return [C9('cantBlock11', { target: 'creature' })];
  if (/^Put a \+1\/\+1 counter on target creature you control\. It deals damage equal to its power to target creature you don't control$/.test(s)) return [C9('biteCounter11', { target: 'creature you control' })];
  if (/^Search your library for a creature or land card and reveal it\. Put it onto the battlefield tapped if it's a land card\. Otherwise, put it into your hand\. Then shuffle$/.test(s)) return [C9('archdruid11')];
  if (/^Target permanent gains hexproof and indestructible until end of turn(\. You gain 3 life)?$/.test(s)) return [C9('hexInd11', { target: 'permanent' }), ...(/3 life/.test(s) ? [{ kind: 'gainLife', n: 3 } as Effect] : [])];
  if (/^Permanents you control gain hexproof and indestructible until end of turn\. You gain 6 life$/.test(s)) return [C9('hexIndAll11'), { kind: 'gainLife', n: 6 }];
  if (/^Return target spell you don't control to its owner's hand$/.test(s)) return [C9('bounceSpell', { target: 'spell' })];
  if (/^Each opponent loses 3 life$/.test(s)) return [{ kind: 'eachOpponentLoses', n: 3 }];
  if ((m = /^Target creature you control gets \+(\d+)\/\+(\d+) until end of turn\. It fights up to one target creature you don't control$/.exec(s))) return [{ kind: 'pump', power: Number(m[1]), toughness: Number(m[2]), keywords: [], target: 'creature you control' }, { kind: 'fight', target: "creature you don't control" }];
  if (/^~ deals 5 damage to target creature or planeswalker an opponent controls$/.test(s)) return [C9('dmgFilter15', { n: 5, target: 'creature or planeswalker an opponent controls' })];
  return undefined;
}

function parseEffects9b(s: string): Effect[] | undefined {
  return parseEffects(s);
}

/** Righe intere dell'ondata 11 (carte precise e meccaniche nuove). */
function handleLine11(script: CardScript, l0: string, isSpell: boolean): boolean {
  if (handleLine12(script, l0, isSpell)) return true;
  let m: RegExpExecArray | null;
  const x = (): X11 => (script.x11 ??= {});
  const st = script.statics;
  const T = (t: Trigger) => { script.triggers.push(t); return true; };
  const A = (a: ActivatedAbility) => { script.activated.push(a); return true; };
  const S = (...e: Effect[]) => { script.spellEffects.push(...e); return true; };
  const F = (k: string, v: string | number | boolean = true) => { x()[k] = v; return true; };
  // ——— meccaniche ———
  if ((m = /^Hideaway (\d+)$/.exec(l0))) return T(trig11('etb', [C9('hideaway11', { n: Number(m[1]) })], l0));
  if ((m = /^((?:\{[^}]+\})+), \{T\}: You may play the exiled card without paying its mana cost if (.+)$/.exec(l0))) {
    const cond = /total power 10/.test(m[2]) ? 'power10' : /three or more creatures/.test(m[2]) ? 'attacked3' : /7 or more damage/.test(m[2]) ? 'opp7' : '';
    if (!cond) return false;
    return A(act11(l0, m[1], [C9('hideawayPlay11', { s: cond })], { tap: true }));
  }
  if ((m = /^Mobilize (\d+)$/.exec(l0))) return T(trig11('attacks', [C9('mobilize11', { n: Number(m[1]) })], l0));
  // Ondata 22: typecycling di qualunque sottotipo ("Wizardcycling {3}", "Swampcycling {2}, mountaincycling {2}").
  if ((m = /^([A-Z][a-z]+)cycling ((?:\{[^}]+\})+)(?:, ([a-z]+)cycling \2)?$/.exec(l0)) && !/^(?:Basic|Land)$/.test(m[1])) { const ts = [m[1], ...(m[3] ? [m[3].charAt(0).toUpperCase() + m[3].slice(1)] : [])]; script.cycling = { mana: m[2], ...(ts.every((t) => /^(?:Plains|Island|Swamp|Mountain|Forest)$/.test(t)) && { landcycling: true }) }; return F('typecycling', ts.join('|')); }
  if ((m = /^Eternalize ((?:\{[^}]+\})+)$/.exec(l0))) { script.graveReturn = { cost: m[1], sorcery: true, eternalize11: true }; return true; }
  if (/^Whenever you discard a card, choose one that hasn't been chosen this turn —/.test(l0)) return F('monument');
  if (/^• (Draw a card|Create a Treasure token|Each opponent loses 3 life)\.?$/.test(l0) && script.x11?.monument) return true;
  // Ondata 23: Tempting offer generico ("A. Each opponent may B. For each opponent who does, C").
  { const to = /^Tempting [Oo]ffer — (.+?)\. (?:Then )?[Ee]ach opponent may (.+?)\. For each opponent who does, (.+)$/.exec(l0);
    if (to) {
      const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
      const a = parseEffects(to[1]);
      const b = parseEffects(cap(to[2].replace(/\btheir\b/g, 'your').replace(/\bthey\b/g, 'you')));
      const c = parseEffects(cap(to[3].replace(/^you /, '').replace(/ and you /g, ' and ')));
      if (a?.length && b?.length && c?.length && ![...b, ...c].some(effectNeedsTarget)) return S(C9('tempt23', { inner: a, s: JSON.stringify({ b, c }) }));
    } }
  // ——— carte ———
  switch (l0) {
    case 'Whenever this creature attacks, the Ring tempts you':
    case 'Whenever ~ attacks, the Ring tempts you':
      return T(trig11('attacks', [C9('tempt11')], l0));
    case '{1}{B}: Each player mills a card':
      return A(act11(l0, '{1}{B}', [C9('millEach11', { n: 1 })]));
    case 'Target creature you control gets +2/+2 until end of turn. It fights up to one target creature you don\'t control':
      return S({ kind: 'pump', power: 2, toughness: 2, keywords: [], target: 'creature you control' }, { kind: 'fight', target: "creature you don't control" });
    case 'Until end of turn, your life total can\'t change, and permanents you control gain hexproof and indestructible':
      return S(C9('flare11', { s: 'noCmd' }));
    case 'Search your library for a creature card with mana value X or less, where X is 2 plus the sacrificed creature\'s mana value. Put that card onto the battlefield, then shuffle. Exile ~':
      script.selfExile = true;
      return S(C9('eldritch11'));
    case 'Proliferate, then choose any number of permanents you control that had a counter put on them this way. Those permanents phase out':
      return S(C9('proliferate'), C9('ripplesPhase11'));
    case 'Sacrifice ~: Creatures you control gain indestructible until end of turn. The Ring tempts you':
      return A(act11(l0, '', [C9('indYours11'), C9('tempt11')], { sacrifice: true }));
    case '~ costs {X} less to cast, where X is the total mana value of historic permanents you control':
      return F('excalibur');
    case '{T}, Sacrifice ~: Choose an exiled card an opponent owns with a void counter on it. You may play it this turn without paying its mana cost':
      return A(act11(l0, '', [C9('dauthiPlay11')], { tap: true, sacrifice: true }));
    case 'Whenever a player casts a spell, you may put a +1/+1 counter on ~':
      return T(trig11('cast', [C9('may', { inner: [{ kind: 'counters', n: 1, on: 'self' }] })], l0, { filter: { whose: 'any' } }));
    case 'At the beginning of your upkeep, you may move any number of +1/+1 counters from ~ onto other creatures':
      return T(trig11('upkeep', [C9('ancient11')], l0));
    case 'Whenever an opponent casts their first noncreature spell each turn, draw a card unless that player pays {X}, where X is ~\'s power':
      return T(trig11('cast', [C9('esper11')], l0, { filter: { whose: 'opponent', spell: 'noncreature', first11: true } }));
    case 'When ~ enters, if you cast it, you gain protection from everything until your next turn':
      return T(trig11('etb', [C9('protAll11')], l0, { gate9: 'wasCast' }));
    case 'At the beginning of your upkeep, you lose 1 life for each burden counter on ~':
      return T(trig11('upkeep', [C9('loseNamed11', { s: 'burden' })], l0));
    case '{T}: Put a burden counter on ~, then draw a card for each burden counter on ~':
      return A(act11(l0, '', [{ kind: 'namedCounter', name: 'burden', n: 1 }, C9('drawNamed11', { s: 'burden' })], { tap: true }));
    case 'Until your next turn, your life total can\'t change and you gain protection from everything. All permanents you control phase out':
      return S(C9('teferiProt11'));
    case 'I — ~ gains "{T}: Add {C}."':
      script.manaAbilities.push({ genericCost: 0, produces: [['C']], gate: { min: 1 } });
      script.sagaFinal = Math.max(script.sagaFinal ?? 0, 1);
      return T(trig11('chapter', [C9('sagaLevel11', { n: 1 })], l0, { chapter: 1 }));
    case 'II — ~ gains "{2}, {T}: Create a 0/0 colorless Construct artifact creature token with \'~ gets +1/+1 for each artifact you control.\'"':
      script.activated.push(act11('{2}, {T}: crea un Costrutto 0/0 (+1/+1 per ogni artefatto)', '{2}', [C9('construct11')], { tap: true, gate: { min: 2 } }));
      script.sagaFinal = Math.max(script.sagaFinal ?? 0, 2);
      return T(trig11('chapter', [C9('sagaLevel11', { n: 2 })], l0, { chapter: 2 }));
    case 'III — Search your library for an artifact card with mana cost {0} or {1}, put it onto the battlefield, then shuffle':
      script.sagaFinal = 3;
      return T(trig11('chapter', [{ kind: 'search', n: 1, filter: 'artifact', dest: 'battlefield', maxMv: 1 }], l0, { chapter: 3 }));
    case 'Choose two target creature cards in your graveyard. Sacrifice a creature. If you do, return the chosen cards to the battlefield tapped':
      return S(C9('victimize11'));
    case 'Imprint — When ~ enters, you may exile a nonartifact, nonland card from your hand':
      return T(trig11('etb', [C9('imprint11', { s: 'nonartifact, nonland' })], l0));
    case 'Imprint — When ~ enters, you may exile an instant card with mana value 2 or less from your hand':
      return T(trig11('etb', [C9('imprint11', { s: 'instant2' })], l0));
    case '{2}, {T}: You may copy the exiled card. If you do, you may cast the copy without paying its mana cost':
      return A(act11(l0, '{2}', [C9('isochron11')], { tap: true }));
    case '{T}: Add one mana of any of the exiled card\'s colors':
      script.manaAbilities.push({ genericCost: 0, produces: [[...ANY5]], imprint11: true });
      return true;
    case 'Return target spell or nonland permanent an opponent controls to its owner\'s hand':
      if (!isSpell) return false;
      script.modes = [[C9('bounceSpell', { target: 'spell' })], [{ kind: 'bounce', target: 'nonland permanent an opponent controls' }]];
      script.modeChoices = [[0], [1]];
      return true;
    case '~ enters tapped unless you control three or more other Islands':
      script.entersTappedUnless = { kind: 'landTypeCount', type: 'Island', n: 3 };
      return true;
    case '~ enters tapped unless you control three or more other Swamps':
      script.entersTappedUnless = { kind: 'landTypeCount', type: 'Swamp', n: 3 };
      return true;
    case 'When ~ enters untapped, you may put target instant or sorcery card from your graveyard on top of your library':
      return T(trig11('etb', [C9('graveToTop11', { s: 'instant or sorcery' })], l0, { gate9: 'untapped' }));
    case 'When ~ enters untapped, you may put target creature card from your graveyard on top of your library':
      return T(trig11('etb', [C9('graveToTop11', { s: 'creature' })], l0, { gate9: 'untapped' }));
    case '{2}, {T}: Choose a color. Add an amount of mana of that color equal to the number of creatures you control of the chosen type':
      script.manaAbilities.push({ genericCost: 2, produces: [[...ANY5]], perCount: 'creatures of the chosen type' });
      return true;
    case '{T}: Draw a card. Activate only if you created a token this turn':
      return A(act11(l0, '', [{ kind: 'draw', n: 1 }], { tap: true, requires10: 'tokenThisTurn' }));
    case 'Enchant creature card in a graveyard':
      return F('animateDead');
    case 'When ~ enters, if it\'s on the battlefield, it loses "enchant creature card in a graveyard" and gains "enchant creature put onto the battlefield with ~." Return enchanted creature card to the battlefield under your control and attach ~ to it. When ~ leaves the battlefield, that creature\'s controller sacrifices it':
      return T(trig11('etb', [C9('animateDead11')], l0));
    case 'Choose target creature. You lose 2 life. Until end of turn, that creature gains "When ~ dies, return it to the battlefield tapped under its owner\'s control."':
      return S(C9('rebirth11', { target: 'creature' }), { kind: 'loseLife', n: 2 });
    case 'Whenever you create or sacrifice a token, each opponent loses 1 life':
      return F('bats');
    case 'Landfall — Whenever a land you control enters, create a 1/1 green Insect creature token. If you control six or more lands, create a token that\'s a copy of ~ instead':
      return T(trig11('landfall', [C9('scute11')], l0, { filter: { whose: 'you' } }));
    case 'Search your library for a card, put that card into your hand, discard a card at random, then shuffle':
      return S({ kind: 'search', n: 1, filter: 'any', dest: 'hand' }, C9('discardRandom11'));
    case 'During your turn, your opponents can\'t cast spells or activate abilities of artifacts, creatures, or enchantments':
      (st.w9 ??= {}).oppNoCastYourTurn = true;
      return F('abolisher');
    case 'At the beginning of your draw step, you may draw two additional cards. If you do, choose two cards in your hand drawn this turn. For each of those cards, pay 4 life or put the card on top of your library':
      return T(trig11('eachDrawStep', [C9('sylvan11')], l0, { gate9: 'yourTurn' }));
    case 'At the beginning of your upkeep, if you control three or more artifacts, you gain 1 life':
      return T(trig11('upkeep', [{ kind: 'gainLife', n: 1 }], l0, { gate9: 'artifacts3' }));
    case 'If you would create a Clue, Food, or Treasure token, instead create one of each':
      return F('manufactor');
    case 'When ~ enters and whenever an opponent draws a card except the first one they draw in each of their draw steps, ~ deals 1 damage to any target. Then amass Orcs 1': {
      const eff: Effect[] = [{ kind: 'damage', n: 1, target: 'any' }, C9('amass11', { n: 1 })];
      script.triggers.push(trig11('etb', eff, l0), trig11('draw', eff, l0, { filter: { whose: 'opponent', exceptFirst11: true } }));
      return true;
    }
    case 'Whenever another creature dies, or a creature card is put into a graveyard from anywhere other than the battlefield, or a creature card leaves your graveyard, ~ deals 1 damage to each opponent':
      script.triggers.push(trig11('creatureDies', [{ kind: 'damageEachOpponent', n: 1 }], l0, { filter: { whose: 'any', other: true } }));
      return F('konrad');
    case 'Whenever you cast a spell, choose up to one — • Return target spell you don\'t control to its owner\'s hand. • Return target nonland permanent to its owner\'s hand':
      return T(trig11('cast', [], l0, { filter: { whose: 'you' }, modal: { modes: [[C9('bounceSpell', { target: 'spell' })], [{ kind: 'bounce', target: 'nonland permanent' }]], choices: [[], [0], [1]] } }));
    case '{T}, Sacrifice ten nonland permanents: Each opponent loses 10 life':
      return A(act11(l0, '', [C9('sacN11', { n: 10, s: 'nonland permanent' }), { kind: 'eachOpponentLoses', n: 10 }], { tap: true, requires10: 'tenNonland' }));
    case 'Whenever an opponent draws their second card each turn, you draw a card':
      return T(trig11('draw', [{ kind: 'draw', n: 1 }], l0, { filter: { whose: 'opponent', nth11: 2 } }));
    case 'Whenever ~ attacks, exile the top card of each player\'s library, then you may cast any number of spells from among those cards without paying their mana costs':
      return T(trig11('attacks', [C9('etali11')], l0));
    case 'When ~ enters, each player exiles cards from the top of their library until they exile a nonland card. You may cast any number of spells from among the nonland cards exiled this way without paying their mana costs':
      return T(trig11('etb', [C9('etali11', { n: 1 })], l0));
    case 'Exile target creature. Its controller manifests the top card of their library':
      return S(C9('realityShift11', { target: 'creature' }));
    case 'Search your library and/or graveyard for a creature card with mana value X or less and put it onto the battlefield. If you search your library this way, shuffle. If X is 10 or more, creatures you control get +X/+X and gain haste until end of turn':
      return S(C9('finale11'));
    case 'At the beginning of your end step, you may sacrifice an artifact, creature, enchantment, land, or planeswalker. If you do, each opponent may sacrifice a permanent of their choice that shares a card type with it. For each opponent who doesn\'t, that player loses 2 life and you draw a card':
      return T(trig11('endStep', [C9('braids11')], l0));
    case '{1}: Permanents your opponents control lose hexproof and indestructible until end of turn':
      return A(act11(l0, '{1}', [C9('shadowspear11')]));
    case 'Whenever a creature you control leaves the battlefield, if it had counters on it, put those counters on ~':
      return F('ozolith');
    case 'At the beginning of combat on your turn, if ~ has counters on it, you may move all counters from ~ onto target creature': 
      return T(trig11('beginCombat', [C9('ozolithMove11')], l0));
    case 'Whenever a nontoken creature you control enters, if it doesn\'t have the same name as another creature you control or a creature card in your graveyard, draw a card':
      return T(trig11('creatureEtb', [C9('guardianProject11')], l0, { filter: { whose: 'you', nontoken: true } }));
    case 'Equipped creature can\'t be blocked and has shroud':
      script.equipBonus = { ...(script.equipBonus ?? { power: 0, toughness: 0, keywords: [] }), unblockable: true };
      script.equipBonus.keywords.push('shroud');
      return true;
    case 'Return target permanent card with mana value 3 or less from your graveyard to the battlefield. If ~ was cast from a graveyard, you may copy ~ and may choose a new target for the copy':
      return S(C9('sevinne11'));
    case 'Whenever ~ attacks or becomes the target of a spell, create a Treasure token':
      script.triggers.push(trig11('attacks', [{ kind: 'treasure', n: 1 }], l0));
      return F('goldspanTarget');
    case 'Treasures you control have "{T}, Sacrifice ~: Add two mana of any one color."':
      return F('goldspan');
    case 'Equipped creature gets +1/+1 for each land you control':
      script.equipBonus ??= { power: 0, toughness: 0, keywords: [] };
      return F('equipPerLand');
    case 'At the beginning of your next upkeep, pay {3}{U}{U}. If you don\'t, you lose the game':
      return S(C9('pact11', { s: '{3}{U}{U}' }));
    case 'At the beginning of your next upkeep, pay {2}{G}{G}. If you don\'t, you lose the game':
      return S(C9('pact11', { s: '{2}{G}{G}' }));
    case 'Each nonland card in your graveyard has escape. The escape cost is equal to the card\'s mana cost plus exile three other cards from your graveyard':
      return F('breach');
    case '{X}{R}{G}, {T}: Target creature gets +X/+0 and gains trample until end of turn':
      return A(act11(l0, '{R}{G}', [{ kind: 'pump', power: X_N, toughness: 0, keywords: ['trample'], target: 'creature' }], { tap: true, x11: true }));
    case '{X}{X}, {T}, Sacrifice ~: Create X Treasure tokens':
      return A(act11(l0, '', [C9('treasureX11')], { tap: true, sacrifice: true, x11: true, x2: true }));
    case 'As ~ enters, you may have it become a copy of any creature on the battlefield until end of turn, except it has haste':
      script.clone10 = { from: 'creatureAny', extra: 'hasteEot' };
      return true;
    case 'As an additional cost to cast ~, sacrifice an artifact or discard a card':
      return F('addCost', 'sacArtifact|discard');
    case 'As an additional cost to cast ~, pay 5 life or pay {2}':
      return F('addCost', 'life5|mana2');
    case 'As an additional cost to cast ~, sacrifice a creature or discard a card':
      return F('addCost', 'sacCreature|discard');
    case 'As an additional cost to cast ~, discard a card or pay 3 life':
      return F('addCost', 'discard|life3');
    case '~ enters tapped unless you control a legendary creature':
      script.entersTappedUnless = { kind: 'legendaryCreature' };
      return true;
    case '{1}{W}, {T}: Draw a card. Activate only if you attacked with two or more creatures this turn':
      return A(act11(l0, '{1}{W}', [{ kind: 'draw', n: 1 }], { tap: true, requires10: 'attacked2' }));
    case 'Metalcraft — If you control three or more artifacts, exile that creature':
      return S(C9('exileSameIf11', { s: 'artifacts3' }));
    case 'Exile ~ from your hand: Add {R}':
      script.channel = { cost: '', effects: [{ kind: 'addMana', color: 'R', n: 1 }], exile11: true };
      return true;
    case 'Exile ~ from your hand: Add {G}':
      script.channel = { cost: '', effects: [{ kind: 'addMana', color: 'G', n: 1 }], exile11: true };
      return true;
    case '{1}{W/P}{W/P}, Sacrifice two other artifacts and/or creatures: Put an indestructible counter on ~':
      return A(act11(l0, '{1}{W/P}{W/P}', [C9('sacN11', { n: 2, s: 'other artifact or creature' }), C9('indCounter11')], { requires10: 'twoOtherArtCre' }));
    case '{1}{R/P}{R/P}, Discard two cards: Put an indestructible counter on ~':
      return A(act11(l0, '{1}{R/P}{R/P}', [C9('indCounter11')], { discard: 2 }));
    case '{1}{U}, {T}: Creatures your opponents control attack this turn if able':
      return A(act11(l0, '{1}{U}', [C9('lure11')], { tap: true }));
    case 'Sacrifice a land. Search your library for up to two basic land cards, put them onto the battlefield tapped, then shuffle. If you control a creature with power 4 or greater, instead search your library for up to three basic land cards, put them onto the battlefield tapped, then shuffle':
      return S(C9('sacLands', { n: 1 }), C9('entish11'));
    case 'Equipped creature gets +3/+3 and has protection from each color that\'s not in your commander\'s color identity':
      script.equipBonus = { ...(script.equipBonus ?? { power: 0, toughness: 0, keywords: [] }), power: 3, toughness: 3 };
      return F('plate');
    case 'Equip commander {3}':
      return A(act11(l0, '{3}', [{ kind: 'attach', target: 'commander creature you control' }], { sorcery: true, equipOnly11: 'commander' }));
    case 'Equip legendary creature {3}':
    case 'Equip legendary creature {2}':
    case 'Equip legendary creature {1}':
      return A(act11(l0, /\{\d\}/.exec(l0)![0], [{ kind: 'attach', target: 'legendary creature you control' }], { sorcery: true, equipOnly11: 'legendary' }));
    case 'Whenever you attack, for each opponent, create a 1/1 white Human creature token that\'s tapped and attacking that player or a planeswalker they control':
      return F('adeline');
    case 'Creatures you control are every creature type. The same is true for creature spells you control and creature cards you own that aren\'t on the battlefield':
      return F('maskwood');
    case 'Other creatures you control have "Ward—Pay 2 life."':
      return true;
    case 'Spells your opponents cast that target ~ cost an additional 3 life to cast':
      return F('terror');
    case 'Whenever you cast a spell, add {R}. Until end of turn, you don\'t lose this mana as steps and phases end':
      return T(trig11('cast', [C9('birgi11')], l0, { filter: { whose: 'you' } }));
    case 'Creatures you control can boast twice during each of your turns':
      return true;
    case '{T}: Target nonland permanent becomes an artifact in addition to its other types until end of turn':
      return A(act11(l0, '', [C9('becomeArtifact11', { target: 'nonland permanent' })], { tap: true }));
    case 'Draw a card if an opponent has cast a blue or black spell this turn. Spells you control can\'t be countered this turn. You and permanents you control gain hexproof from blue and from black until end of turn':
      return S(C9('veil11'));
    case 'Put any number of cards from your hand on the bottom of your library, then draw that many cards plus one':
      return S(C9('valakut11'));
    case 'Tap an untapped legendary creature you control: Add one mana of any color':
      return F('relic');
    case '{T}, Tap an untapped creature you control: Add one mana of any color':
      script.manaAbilities.push({ genericCost: 0, produces: [[...ANY5]], tapAlso11: 'creature' });
      return true;
    case 'Tap an untapped artifact you control: Add {U}':
      return F('urzaArt');
    case 'Whenever you discard a card, exile that card from your graveyard':
      return F('necroDiscard');
    case 'Pay 1 life: Exile the top card of your library face down. Put that card into your hand at the beginning of your next end step':
      return A(act11(l0, '', [C9('necro11')], { payLife: 1 }));
    case '~ enters with three wish counters on it':
      return F('wish3');
    case '{1}, {T}, Remove a wish counter from ~: Search your library for a card, put it into your hand, then shuffle. An opponent gains control of ~. Activate only during your turn':
      return A(act11(l0, '{1}', [{ kind: 'search', n: 1, filter: 'any', dest: 'hand' }, C9('giveToOpp11')], { tap: true, removeCounters: { name: 'wish', n: 1 }, requires10: 'yourTurn' }));
    case 'At the beginning of your first main phase, mill three cards. Then you may pay {1} and 3 life. If you do, put a card from among those cards into your hand':
      return T(trig11('firstMain', [C9('ripples11')], l0));
    case 'Equipped creature gets +1/+1 and has trample and "Whenever ~ deals combat damage to a player or planeswalker, create that many Treasure tokens."':
      script.equipBonus = { power: 1, toughness: 1, keywords: ['trample'] };
      return T(trig11('equippedCombatDamage', [C9('treasureThatMuch')], l0));
    case 'Flashback—Sacrifice three creatures':
      script.flashback = '{0}';
      return F('flashbackSac', 3);
    case 'Avoidance — Whenever you cast a noncreature spell, exile up to one target nonland permanent you control, then return that card to the battlefield under its owner\'s control':
      return T(trig11('cast', [C9('flickerNow11', { target: 'nonland permanent you control' })], l0, { filter: { whose: 'you', spell: 'noncreature' } }));
    case 'Equipped creature gets +2/+2 and has protection from black and from green':
      script.equipBonus = { power: 2, toughness: 2, keywords: [], prot11: 'BG' } as EquipBonus;
      return true;
    case 'Equipped creature gets +2/+2 and has protection from green and from white':
      script.equipBonus = { power: 2, toughness: 2, keywords: [], prot11: 'GW' } as EquipBonus;
      return true;
    case 'Whenever equipped creature deals combat damage to a player, that player discards a card and you untap all lands you control':
      return T(trig11('equippedCombatDamage', [C9('thatDiscards11'), C9('untapAllLands11')], l0));
    case 'Whenever equipped creature deals combat damage to a player, exile up to one target creature you own, then search your library for a basic land card. Put both cards onto the battlefield under your control, then shuffle':
      return T(trig11('equippedCombatDamage', [C9('hearthHome11')], l0));
    case 'Exile any number of target spells':
      return S(C9('exileSpells11'));
    case '{1}, {T}: Move a counter from target permanent you control onto a second target permanent. Activate only as a sorcery':
      return A(act11(l0, '{1}', [C9('moveCounter11')], { tap: true, sorcery: true }));
    case 'When ~ enters, up to one target creature phases out':
      return T(trig11('etb', [C9('phaseOut11', { target: 'creature' })], l0));
    case '{T}: Untap target attacking creature. Prevent all combat damage that would be dealt to and dealt by that creature this turn':
      return A(act11(l0, '', [C9('maze11', { target: 'attacking creature' })], { tap: true }));
    case 'Destroy target creature. If that creature dies this way, its controller creates two tokens that are copies of that creature, except their power is half that creature\'s power and their toughness is half that creature\'s toughness. Round up each time':
      return S(C9('sawInHalf11', { target: 'creature' }));
    case 'Equipped creature has ward {2}, is an Assassin in addition to its other types, and can\'t be blocked':
      script.equipBonus = { power: 0, toughness: 0, keywords: [], unblockable: true };
      return true;
    case 'Whenever enchanted creature deals damage to an opponent, you may draw a card':
      return T(trig11('equippedCombatDamage', [C9('may', { inner: [{ kind: 'draw', n: 1 }] })], l0, { gate9: 'opponentHit' }));
    case 'Addendum — If you cast ~ during your main phase, put a +1/+1 counter on each of those creatures and they gain vigilance until end of turn':
      return S(C9('addendum11', { inner: [C9('counterEachVig')] }));
    case 'Enchanted creature is an Insect artifact creature with base power and toughness 0/1 and has indestructible, and it loses all other abilities, card types, and creature types':
      return F('becomes', 'darksteel');
    case 'Enchanted creature loses all abilities and is a green Elk creature with base power and toughness 3/3':
      return F('becomes', 'elk');
    case 'Enchanted permanent is a colorless land with "{T}: Add {C}" and loses all other card types and abilities':
      return F('becomes', 'moon');
    case 'Enchant creature, land, or planeswalker':
      script.enchant = 'creature, land, or planeswalker';
      return true;
    case 'Enchant creature or planeswalker you control':
      script.enchant = 'creature or planeswalker you control';
      return true;
    case 'During your turn, nonland permanent cards in your graveyard have retrace':
      return F('six');
    case 'Metalcraft — Equipment you control have equip {0} as long as you control three or more artifacts':
      return F('puresteel');
    case 'As ~ enters, choose artifact, creature, enchantment, instant, or sorcery':
      return F('chooseCardType');
    case 'Spells you cast of the chosen type cost {1} less to cast':
      return F('cloudKey');
    case '{T}: Choose target artifact card in your graveyard. You may cast that card this turn':
      return A(act11(l0, '', [C9('emry11')], { tap: true }));
    case 'When ~ enters, you may change the target of target instant or sorcery spell with a single target to ~':
      return T(trig11('etb', [C9('retargetSelf11', { target: 'spell' })], l0));
    case 'Whenever an opponent attacks with creatures, if two or more of those creatures are attacking you and/or planeswalkers you control, draw a card':
      return F('mangara');
    case '{2}, {T}: Copy target triggered ability you control. You may choose new targets for the copy':
      return A(act11(l0, '{2}', [C9('copyTrigger11')], { tap: true }));
    case 'If an opponent would begin an extra turn, that player skips that turn instead':
      return F('noExtraTurns');
    case 'Whenever an opponent attacks you with two or more creatures, draws their second card each turn, or casts their second spell each turn, you draw a card':
      script.triggers.push(trig11('draw', [{ kind: 'draw', n: 1 }], l0, { filter: { whose: 'opponent', nth11: 2 } }));
      script.triggers.push(trig11('cast', [{ kind: 'draw', n: 1 }], l0, { filter: { whose: 'opponent', second: true } }));
      return F('mangara');
    case 'As ~ enters, choose a creature type. ~ enters with a fellowship counter on it for each creature you control of the chosen type':
      script.chooseType = true;
      return F('banner');
    case 'Creatures you control of the chosen type get +1/+1 for each fellowship counter on ~':
      return F('bannerAnthem');
    case '{T}: Exile target land card from a graveyard. Add one mana of any color':
      return A(act11(l0, '', [C9('deathrite11', { s: 'land' })], { tap: true }));
    case '{B}, {T}: Exile target instant or sorcery card from a graveyard. Each opponent loses 2 life':
      return A(act11(l0, '{B}', [C9('deathrite11', { s: 'instant or sorcery' })], { tap: true }));
    case '{G}, {T}: Exile target creature card from a graveyard. You gain 2 life':
      return A(act11(l0, '{G}', [C9('deathrite11', { s: 'creature' })], { tap: true }));
    case 'Repeat the following process X times. Each opponent loses 3 life unless that player sacrifices a nonland permanent of their choice or discards a card':
      return S(C9('torment11', { n: X_N }));
    case 'You may cast ~ from your graveyard as long as you control a Zombie':
      return F('castFromGrave', 'Zombie');
    case '{4}{G}{G}, {T}: Distribute two +1/+1 counters among one or two target creatures you control':
      return A(act11(l0, '{4}{G}{G}', [C9('distribute11', { n: 2 })], { tap: true }));
    case '{4}{R}{R}, {T}: Create a token that\'s a copy of target creature you control. Sacrifice it at the beginning of the next end step':
      return A(act11(l0, '{4}{R}{R}', [C9('fireCrystal11', { target: 'creature you control' })], { tap: true }));
    case '{T}: Add one mana of any type that a land you control could produce. If ~ has a +1/+1 counter on it, add three mana of that type instead':
      script.manaAbilities.push({ genericCost: 0, produces: [[...ANY5]], ownLands: true, incubation11: true });
      return true;
    case 'Whenever a land an opponent controls enters, if that player controls more lands than you, you may put a land card from your hand onto the battlefield':
      return T(trig11('landfall', [C9('landFromHand')], l0, { filter: { whose: 'opponent', moreLands11: true } }));
    case 'Enchanted creature gets +1/+1 for each artifact and/or enchantment you control':
      script.equipBonus ??= { power: 0, toughness: 0, keywords: [] };
      return F('glitters');
    case 'Equipped creature has nonbasic landwalk':
      script.equipBonus ??= { power: 0, toughness: 0, keywords: [] };
      return F('nonbasicWalk');
    case 'When the twelfth hour counter is put on ~, shuffle your hand and graveyard into your library, then draw seven cards. Exile ~':
      return F('midnight');
    case 'Whenever a creature you control attacks, it gets +1/+0 until end of turn for each other attacking creature that shares a creature type with it':
      return T(trig11('creatureAttacks', [C9('animosity11')], l0, { filter: { whose: 'you' } }));
    case 'Whenever enchanted player is attacked, create a Gold token. Each opponent attacking that player does the same':
      return T(trig11('enchantedAttacked', [C9('opulence11')], l0));
    case 'Destroy target land. Its controller may search their library for a basic land card, put it onto the battlefield tapped, then shuffle. Creatures without flying can\'t block this turn':
      return S({ kind: 'destroy', target: 'land' }, { kind: 'controllerGets', what: 'basicTapped', n: 1 }, C9('groundNoBlock11'));
    case '{3}{R}{R}: Untap all creatures you control. After this main phase, there is an additional combat phase followed by an additional main phase. Activate only as a sorcery':
      return A(act11(l0, '{3}{R}{R}', [C9('untapAllCreatures11'), C9('extraCombat11')], { sorcery: true }));
    case 'When ~ dies, create X 1/1 blue Squid creature tokens with islandwalk, where X is the number of +1/+1 counters on ~':
      return T(trig11('dies', [C9('squids11')], l0));
    case 'As long as your devotion to red is less than five, ~ isn\'t a creature':
      return F('godDevotion', 'R');
    case 'Whenever you cast a spell of the chosen type, copy that spell':
      script.chooseType = true;
      return T(trig11('cast', [C9('copySpellCast11')], l0, { filter: { whose: 'you', chosenType10: true } }));
    case 'Permanents you control with counters on them have ward {1}':
      return true;
    case 'If you would put one or more counters on a permanent or player, put twice that many of each of those kinds of counters on that permanent or player instead':
      return F('innkeeper');
    case 'If an opponent would put one or more counters on a permanent or player, they put half that many of each of those kinds of counters on that permanent or player instead, rounded down':
      return F('halfOpp25');
    case '{2}{B}{B}, {T}: Return target creature card from your graveyard to the battlefield. It gains haste. Exile it at the beginning of the next end step. If it would leave the battlefield, exile it instead of putting it anywhere else. Activate only as a sorcery':
      return A(act11(l0, '{2}{B}{B}', [C9('whip11')], { tap: true, sorcery: true }));
    case 'Whenever ~ or another Equipment you control enters, you may attach that Equipment to target creature you control':
      script.triggers.push(trig11('etb', [C9('attachEntering11')], l0));
      return T(trig11('permEtb', [C9('attachEntering11')], l0, { filter: { whose: 'you', other: true, spell: 'Equipment' } }));
    case 'At the beginning of your end step, discover 5':
      return T(trig11('endStep', [C9('discover11', { n: 5 })], l0));
    case 'Whenever ~ deals combat damage to a player, gain control of all artifacts that player controls':
      return T(trig11('combatDamagePlayer', [C9('stealArtifacts11')], l0));
    case 'At the beginning of your upkeep, if you control twenty or more artifacts, you win the game':
      return T(trig11('upkeep', [C9('winGame11')], l0, { gate9: 'artifacts20' }));
    case 'As long as equipped creature is legendary, it has hexproof':
      return F('helmLegend');
    case '{2}{G}{G}, {T}: Add six {G}. Spend this mana only to cast creature spells or activate abilities of creatures':
      script.manaAbilities.push({ genericCost: 4, produces: Array.from({ length: 6 }, () => ['G'] as ManaSymbol[]), spendOnly: 'creatureSpell', costPip: ['G', 'G'] as ManaSymbol[] });
      return true;
    case 'Discard your hand, Sacrifice ~: Add three mana of any one color. Activate only as an instant':
      return A(act11(l0, '', [C9('discardHand11'), C9('lotus11', { n: 3 })], { sacrifice: true }));
    case 'You may sacrifice a nontoken white creature rather than pay ~\'s mana cost':
      script.alt10 = { kind: 'alt', mana: '', cond: 'sacWhite' };
      return true;
    case 'Until end of turn, your life total can\'t change, and permanents you control gain hexproof and indestructible. If you control a commander, creatures you control also get +2/+0 until end of turn':
      return S(C9('flare11'));
    case 'When ~ enters, draw a card, then you may put a land card from your hand onto the battlefield. If you put a Cave onto the battlefield this way, you gain 4 life':
      return T(trig11('etb', [{ kind: 'draw', n: 1 }, C9('landFromHandCave11')], l0));
    case 'Lieutenant — At the beginning of combat on your turn, if you control your commander, create a 1/1 colorless Thopter artifact creature token with flying. That token gains haste until end of turn':
      return T(trig11('beginCombat', [C9('thopterHaste11')], l0, { gate9: 'commander' }));
    case 'Whenever you tap ~ for mana, target opponent creates a 1/1 colorless Spirit creature token':
      return F('orchard');
    case '{T}: Put a +1/+1 counter on each green creature that entered this turn':
      return A(act11(l0, '', [C9('oranRief11')], { tap: true }));
    case 'Enchanted creature loses all abilities and is a green Elk creature with base power and toughness 3/3.':
      return F('becomes', 'elk');
    case 'Whenever you cast a noncreature spell, Birds, Frogs, Otters, and Rats you control get +1/+1 until end of turn. Untap them':
      return T(trig11('cast', [C9('floodcaller11')], l0, { filter: { whose: 'you', spell: 'noncreature' } }));
    case 'When enchanted permanent dies or is put into exile, return that card to the battlefield under your control':
      return F('ghostform');
    case 'Search your library for a creature card with mana value X or less, where X is 2 plus the sacrificed creature\'s mana value. Put that card onto the battlefield, then shuffle':
      return S(C9('eldritch11'));
    case '{6}{B}, {T}, Exile a creature you control: Harness ~':
      return A(act11(l0, '{6}{B}', [C9('harness11')], { tap: true }));
    case '∞ — At the beginning of your upkeep, return target creature card from your graveyard to the battlefield':
      return T(trig11('upkeep', [{ kind: 'raiseDead', filter: 'creature', dest: 'battlefield' }], l0, { gate9: 'harnessed' }));
    case 'Prevent all combat damage that would be dealt to you this turn. For each 1 damage prevented this way, create a 2/1 white and black Inkling creature token with flying':
      return S(C9('inkshield11'));
    case '{1}{U}, Sacrifice two artifacts: Draw a card':
      return A(act11(l0, '{1}{U}', [C9('sacN11', { n: 2, s: 'artifact' }), { kind: 'draw', n: 1 }], { requires10: 'twoArtifacts' }));
    case 'Sacrifice three Foods: Draw a card':
      return A(act11(l0, '', [C9('sacN11', { n: 3, s: 'Food' }), { kind: 'draw', n: 1 }], { requires10: 'threeFoods' }));
    case '{5}: Shuffle your library, then exile the top card. Until end of turn, you may play that card without paying its mana cost':
      return A(act11(l0, '{5}', [C9('urzaPlay11')]));
    case 'Until end of turn, whenever a player taps an Island for mana, that player adds an additional {U}':
      return S(C9('highTide11'));
    case 'Whenever ~ attacks for the first time each turn, untap all creatures you control. After this phase, there is an additional combat phase':
      return T(trig11('attacks', [C9('aurelia11')], l0));
    case 'Whenever equipped creature deals combat damage to a player, draw a card, then you may cast a spell from your hand with mana value less than or equal to that damage without paying its mana cost':
      return T(trig11('equippedCombatDamage', [{ kind: 'draw', n: 1 }, C9('freeFromHandDmg11')], l0));
    case 'Equipped creature gets +10/+10 and loses flying':
      script.equipBonus = { power: 10, toughness: 10, keywords: [] };
      return F('losesFlying');
    case 'Exile target card that\'s an instant or sorcery from your graveyard. For each card exiled this way, copy it, and you may cast the copy without paying its mana cost. Exile ~':
      script.selfExile = true;
      return S(C9('mizzix11'));
    case '{G}, {T}: Add {G} for each creature you control':
      script.manaAbilities.push({ genericCost: 0, produces: [['G']], perCount: 'creatures you control', costPip: ['G'] as ManaSymbol[] });
      return true;
    case 'Whenever ~ is dealt damage, it deals that much damage to target opponent':
      return F('brash');
    case '{2}{R}, {T}: ~ fights another target creature':
      return A(act11(l0, '{2}{R}', [C9('fightSelf11', { target: 'creature' })], { tap: true }));
    case 'Protection from Humans':
      return F('protHumans');
    case 'Pay 1 life, Sacrifice another creature: Put a -1/-1 counter on up to one target creature and draw a card':
      return A(act11(l0, '', [C9('minusCounterDraw11', { target: 'creature' })], { payLife: 1, sacCost: 'another creature' }));
    case 'Whenever a creature you control with flying enters, it gains haste until end of turn':
      return T(trig11('creatureEtb', [C9('hasteThat11')], l0, { filter: { whose: 'you', kw11: 'flying' } }));
    case 'Whenever a Dragon you control enters, it deals X damage to any target, where X is the number of Dragons you control':
      return T(trig11('creatureEtb', [{ kind: 'damage', n: 0, target: 'any', count: 'dragons11' }], l0, { filter: { whose: 'you', subtype: 'Dragon' } }));
    case 'Whenever a player casts their second spell each turn, ~ connives':
      return T(trig11('cast', [C9('connive11')], l0, { filter: { whose: 'any', second: true } }));
    case 'Nontoken creatures you control are Forest lands in addition to their other types':
      (st.w9 ??= {}).grantMana = 'nontokenCreaturesForest';
      return true;
    case '{1}, Sacrifice ~: Choose one — • Destroy target artifact. • Destroy target enchantment. • Proliferate':
      script.activated.push(act11('{1}, sacrifica: distruggi un artefatto bersaglio', '{1}', [{ kind: 'destroy', target: 'artifact' }], { sacrifice: true }));
      script.activated.push(act11('{1}, sacrifica: distruggi un incantesimo bersaglio', '{1}', [{ kind: 'destroy', target: 'enchantment' }], { sacrifice: true }));
      return A(act11('{1}, sacrifica: proliferare', '{1}', parseEffects('Proliferate.') ?? [], { sacrifice: true }));
    case '{4}{G}{G}, {T}: Look at the top six cards of your library. You may reveal a creature card with mana value less than or equal to the number of lands you control from among them and put it onto the battlefield. Put the rest on the bottom in a random order':
      return A(act11(l0, '{4}{G}{G}', [C9('loot11')], { tap: true }));
    case 'Threshold — {U}, {T}, Sacrifice ~: Target player draws three cards, then discards three cards. Activate only if there are seven or more cards in your graveyard':
      return A(act11(l0, '{U}', [C9('coliseum11', { target: 'player' })], { tap: true, sacrifice: true, threshold: true }));
    case 'Search your library for a card, exile it face down, then shuffle. If ~ was bargained, you may cast the exiled card without paying its mana cost if that spell\'s mana value is 4 or less. Put the exiled card into your hand if it wasn\'t cast this way':
      return S(C9('beseech11'));
    case '{0}: Remove target attacking creature you control from combat and untap it':
      return A(act11(l0, '', [C9('removeCombat11', { target: 'attacking creature you control' })]));
    case 'Whenever you discard a card, choose one that hasn\'t been chosen this turn — • Draw a card. • Create a Treasure token. • Each opponent loses 3 life':
      return F('monument');
    case 'Whenever a token you control leaves the battlefield, each opponent loses 1 life and you gain 1 life':
      return F('nightblade');
    case 'Creatures you control with power 2 or less can\'t be blocked by creatures with power 3 or greater':
      return F('delney');
    case 'Look at the top three cards of your library. Put one of them into your hand, put one of them on the bottom of your library, and exile one of them. You may play the exiled card this turn':
      return S(C9('expressive11'));
    case 'Whenever ~ or another artifact you control enters, put a +1/+1 counter on ~. It can\'t be blocked this turn':
      script.triggers.push(trig11('etb', [C9('kappa11')], l0));
      return T(trig11('permEtb', [C9('kappa11')], l0, { filter: { whose: 'you', other: true, spell: 'artifact' } }));
    case 'Equipped creature has myriad':
      return T(trig11('equippedAttacks', [C9('myriadEquipped11')], l0));
    case 'At the beginning of your upkeep, if you control the artifact with the greatest mana value or tied for the greatest mana value, draw a card':
      return T(trig11('upkeep', [{ kind: 'draw', n: 1 }], l0, { gate9: 'greatestArtifact' }));
    case 'Exile X target creatures. For each creature exiled this way, its controller creates a 2/2 green Boar creature token':
      return S(C9('swine11', { n: X_N }));
    case 'Whenever a modified creature you control deals combat damage to a player, search your library for a basic land card, put it onto the battlefield tapped, then shuffle':
      return T(trig11('creatureCombatDamage', [{ kind: 'search', n: 1, filter: 'basic land', dest: 'battlefield', tapped: true }], l0, { filter: { whose: 'you', modified11: true } }));
    case 'Each player mills ten cards. For each player, choose a creature or planeswalker card in that player\'s graveyard. Put those cards onto the battlefield under your control. Then each creature you control becomes a Phyrexian in addition to its other types':
      return S(C9('breachMulti11'));
    case 'Goad all creatures you don\'t control':
      return S(C9('goadAll11'));
    case 'Goad all creatures your opponents control':
      return S(C9('goadAll11'));
    case 'Goad all creatures your opponents control. Until your next turn, those creatures can\'t block':
      return S(C9('goadAll11', { m: 1 }));
    case 'Whenever an opponent casts a spell, if no mana was spent to cast it, counter that spell':
      return T(trig11('cast', [C9('boromir11')], l0, { filter: { whose: 'opponent', noMana11: true } }));
    case 'Sacrifice ~: Creatures you control gain indestructible until end of turn. If none of them have legendary, create a 1/1 white Human Soldier creature token with "Whenever ~ attacks, the Ring tempts you."':
      return A(act11(l0, '', [C9('indYours11'), C9('boromirToken11')], { sacrifice: true }));
    case 'Whenever ~ dies or another artifact you control is put into a graveyard from the battlefield, return to your hand target artifact card in your graveyard with lesser mana value':
      script.triggers.push(trig11('dies', [C9('scrapTrawler11')], l0));
      return T(trig11('permDies', [C9('scrapTrawler11')], l0, { filter: { whose: 'you', other: true, spell: 'artifact' } }));
    case 'Morbid — That creature gets -13/-13 until end of turn instead if a creature died this turn':
      return S(C9('morbidSlip11'));
    case 'At the beginning of your upkeep, if you control seven or more Plains, you may return target creature card from your graveyard to the battlefield':
      return T(trig11('upkeep', [{ kind: 'raiseDead', filter: 'creature', dest: 'battlefield', optional: true }], l0, { gate9: 'plains7' }));
    case 'At the beginning of your upkeep, sacrifice ~ unless you sacrifice a land':
      return T(trig11('upkeep', [C9('gitrogUpkeep11')], l0));
    case 'Whenever one or more land cards are put into your graveyard from anywhere, draw a card':
      return F('gitrog');
    case 'At the beginning of your upkeep, put two descent counters on ~. Then each player creates X Treasure tokens and ~ deals X damage to each player, where X is the number of descent counters on ~':
      return T(trig11('upkeep', [{ kind: 'namedCounter', name: 'descent', n: 2 }, C9('avernus11')], l0));
    case 'Each player puts a vow counter on a creature they control and sacrifices the rest. Each of those creatures can\'t attack you or planeswalkers you control for as long as it has a vow counter on it':
      return S(C9('promise11'));
    case 'Tempting offer — Search your library for a land card and put it onto the battlefield. Each opponent may search their library for a land card and put it onto the battlefield. For each opponent who searches a library this way, search your library for a land card and put it onto the battlefield. Then each player who searched a library this way shuffles':
      return S(C9('temptDiscovery11'));
    case 'Exile the top card of your library. You may put that card into your hand unless it has the same name as another card exiled this way. Repeat this process until you put a card into your hand or you exile two cards with the same name, whichever comes first':
      return S(C9('taintedPact11'));
    case 'You may have ~ enter tapped as a copy of any land on the battlefield':
      script.clone10 = { from: 'land', extra: 'tapped' };
      return true;
    case 'Scions\' Secretary — Whenever an opponent draws a card, if it isn\'t that player\'s turn, create a tapped Treasure token. This ability triggers only once each turn':
      return T(trig11('draw', [C9('tappedTreasure11')], l0, { filter: { whose: 'opponent', notTheirTurn11: true, once: true } }));
    case 'Whenever ~ attacks, you may tap X untapped Myr you control. If you do, ~ gets +X/+0 until end of turn and deals X damage to the player or planeswalker it\'s attacking':
      return T(trig11('attacks', [C9('battlesphere11')], l0));
    case 'Enchanted creature gets +2/+2 and has "Whenever ~ attacks, untap all lands you control."':
      script.equipBonus = { power: 2, toughness: 2, keywords: [] };
      return T(trig11('enchantedAttacks', [C9('untapAllLands11')], l0));
    case 'Choose a card name. Exile the top six cards of your library, then reveal cards from the top of your library until you reveal a card with the chosen name. Put that card into your hand and exile all other cards revealed this way':
      return S(C9('consultation11'));
    case 'If ~ would be put into a graveyard from anywhere, reveal ~ and shuffle it into its owner\'s library instead':
      return F('blightsteel');
    case 'If ~ was cast from your hand and you\'ve cast another spell named ~ this game, you win the game. Otherwise, put ~ into its owner\'s library seventh from the top and you gain 7 life':
      return S(C9('approach11'));
    case 'Each creature you control gets +1/+0 for each time it has attacked this turn':
      return F('moraug');
    case 'Landfall — Whenever a land you control enters, if it\'s your main phase, there\'s an additional combat phase after this phase. At the beginning of that combat, untap all creatures you control':
      return T(trig11('landfall', [C9('extraCombat11', { n: 1 })], l0, { filter: { whose: 'you' }, gate9: 'mainPhase' }));
    case 'This spell costs {X} less to cast, where X is the total mana value of historic permanents you control':
      script.selfCost = 'the total mana value of historic permanents you control';
      return true;
    case 'When ~ dies, return it to the battlefield tapped and transformed under its owner\'s control':
      return T(trig11('dies', [C9('returnTransformed11')], l0));
    case 'Return from your graveyard to the battlefield any number of target creature cards that each have a different mana value X or less':
      return S(C9('agadeem11'));
    case 'Create a token that\'s a copy of target creature you control, except the token has flying and it isn\'t legendary':
      return S(C9('copyFlying11', { target: 'creature you control' }));
    case 'Enchant artifact you control':
      script.enchant = 'artifact you control';
      return true;
    case 'At the beginning of your upkeep, create a token that\'s a copy of enchanted artifact. Then if you control eight or more artifacts with the same name as one another, you win the game':
      return T(trig11('upkeep', [C9('mechanized11')], l0));
    case 'When ~ enters, exile up to two target artifacts and/or enchantments':
      return T(trig11('etb', [C9('exileUpTo11', { n: 2, s: 'artifact or enchantment' })], l0));
    case '~ has haste as long as an opponent has 10 or less life':
      return F('bloodghastHaste');
    case 'Landfall — Whenever a land you control enters, you may return ~ from your graveyard to the battlefield':
      return F('bloodghast');
    case 'Whenever equipped creature attacks, if it\'s the first combat phase of the turn, untap it. After this phase, there is an additional combat phase':
      return T(trig11('equippedAttacks', [C9('genji11')], l0));
    case 'Nonartifact spells you cast have improvise':
      return F('statuary');
    case 'Return target nonland permanent to its owner\'s hand. Then that permanent\'s controller may sacrifice a land of their choice. If the player does, they may copy ~ and may choose a new target for that copy':
      return S(C9('chainVapor11', { target: 'nonland permanent' }));
    case 'When ~ enters, it deals 5 damage to target creature or planeswalker an opponent controls':
      return T(trig11('etb', [C9('dmgFilter15', { n: 5, target: 'creature or planeswalker an opponent controls' })], l0));
    case 'Whenever another creature enters, its controller may draw a card if its power is greater than each other creature\'s power':
      return T(trig11('creatureEtb', [C9('selvala11')], l0, { filter: { whose: 'any', other: true } }));
    case '{G}, {T}: Add X mana in any combination of colors, where X is the greatest power among creatures you control':
      script.manaAbilities.push({ genericCost: 0, produces: [[...ANY5]], perCount: 'the greatest power among creatures you control', costPip: ['G'] as ManaSymbol[] });
      return true;
    case 'Whenever one or more creatures you control each with power greater than its base power deals combat damage to a player, draw a card':
      return T(trig11('oneOrMoreCombat', [{ kind: 'draw', n: 1 }], l0, { filter: { whose: 'you', spell: 'boosted11' } }));
    case 'If a card would be put into an opponent\'s graveyard from anywhere, instead exile it with a void counter on it':
      return F('dauthi');
    case 'Whenever an opponent draws a card, if it isn\'t that player\'s turn, create a tapped Treasure token. This ability triggers only once each turn':
      return T(trig11('draw', [C9('tappedTreasure11')], l0, { filter: { whose: 'opponent', notTheirTurn11: true, once: true } }));
    case 'Landfall — Whenever a land you control enters, you may pay {1}{G} if ~ is attached to a creature you control. If you do, create a token that\'s a copy of that creature. If you didn\'t create a token this way, create a 1/1 green Insect creature token':
      return T(trig11('landfall', [C9('springheart11')], l0, { filter: { whose: 'you' } }));
    case 'Whenever one or more +1/+1 counters are put on ~, return target permanent card from your graveyard to your hand':
      return false;
  }
  if (/^Tiered$/.test(l0) && isSpell) return F('tiered');
  if ((m = /^Tiered • (\w+) — (\{[^}]*\}(?:\{[^}]*\})*) — (.+?) • (\w+) — (\{[^}]*\}(?:\{[^}]*\})*) — (.+?) • (\w+) — (\{[^}]*\}(?:\{[^}]*\})*) — (.+)$/.exec(l0))) return false;
  return false;
}

// ───────────────────────── Ondata 12 ─────────────────────────

const N12 = (w: string) => num(w);

/** Righe dell'ondata 12: parole chiave e formule comuni in tutto il pool. */
function handleLine12(script: CardScript, l0: string, isSpell: boolean): boolean {
  // Ondata 23: tributo con un effetto a bersaglio (prima delle condizioni generiche).
  { const tw = /^When ~ enters(?: the battlefield)?, if tribute wasn't paid, (.+)$/.exec(l0); if (tw) { const inner = parseEffects(cap(tw[1].replace(/^it (gets|gains)/, '~ $1'))); if (inner?.length) { script.triggers.push({ ...trig11('etb', [C9('tribute12', { n: Number(script.x11?.tribute ?? 1), inner })], l0) }); return true; } } }
  if (handleLine14(script, l0, isSpell)) return true;
  let m: RegExpExecArray | null;
  const x = (): X11 => (script.x11 ??= {});
  const T = (t: Trigger) => { script.triggers.push(t); return true; };
  const A = (a: ActivatedAbility) => { script.activated.push(a); return true; };
  const S = (...e: Effect[]) => { script.spellEffects.push(...e); return true; };
  const F = (k: string, v: string | number | boolean = true) => { x()[k] = v; return true; };
  const NUM = NUM_RE;
  if ((m = /^Enchant (.+)$/.exec(l0)) && !script.enchant && filterFrom(m[1]) && !/^(creature|creature you control|land|artifact|permanent|artifact or creature)$/.test(m[1])) { script.enchant = filterFrom(m[1]); return true; }
  if (/^As long as enchanted permanent is a Vehicle, it's a creature in addition to its other types$/.test(l0)) return F('vehicleCreature');
  if (/^As ~ enters(?: the battlefield)?, choose a color other than (white|blue|black|red|green)$/.test(l0)) { script.chooseColor = true; return true; }
  if ((m = /^\{T\}: Add \{([WUBRG])\} or one mana of the chosen color$/.exec(l0))) { script.manaAbilities.push({ genericCost: 0, produces: [[m[1] as ManaSymbol]], orChosen12: true }); return true; }
  if ((m = /^Kinship — At the beginning of your upkeep, you may look at the top card of your library\. If it shares a creature type with ~, you may reveal it\. If you do, (.+)$/.exec(l0))) {
    const inner = parseEffects(m[1]);
    if (!inner || inner.some(effectNeedsTarget)) return false;
    return T(trig11('upkeep', [C9('kinship12', { inner })], l0));
  }
  if ((m = /^Tribute (\d+)$/.exec(l0))) return F('tribute', Number(m[1]));
  if ((m = /^When ~ enters(?: the battlefield)?, if tribute wasn't paid, (.+)$/.exec(l0))) {
    const inner = parseEffects(m[1].replace(/^it (gets|gains)/, '~ $1'));
    if (!inner) return false;
    return T(trig11('etb', [C9('tribute12', { n: Number(script.x11?.tribute ?? 1), inner })], l0));
  }
  if (/^At the beginning of your upkeep, if ~ is tapped, put a storage counter on it$/.test(l0)) return T(trig11('upkeep', [C9('storageAdd12')], l0));
  // Ondata 22: terre deposito bicolori e batterie di mana.
  if ((m = /^\{1\}, Remove X storage counters from ~: Add X mana in any combination of \{([WUBRG])\} and\/or \{([WUBRG])\}$/.exec(l0))) return A(act11(l0, '{1}', [C9('stoMix22', { s: m[1] + m[2], m: 0 })], {}));
  if ((m = /^\{T\}, Remove any number of charge counters from ~: Add \{([WUBRGC])\}, then add an additional \{\1\} for each charge counter removed this way$/.exec(l0))) return A(act11(l0, '', [C9('stoMix22', { s: m[1], m: 1 })], { tap: true }));
  if ((m = /^\{T\}, Remove any number of storage counters from ~: Add \{([WUBRGC])\} for each storage counter removed this way$/.exec(l0))) return A(act11(l0, '', [C9('storage12', { s: m[1] })], { tap: true }));
  if ((m = /^Afterlife (\d+)$/.exec(l0))) return T(trig11('dies', [{ kind: 'token', n: Number(m[1]), power: 1, toughness: 1, name: 'Spirit', colors: ['W', 'B'], keywords: ['flying'] }], l0));
  if ((m = /^Annihilator (\d+)$/.exec(l0))) return T(trig11('attacks', [C9('annihilator12', { n: Number(m[1]) })], l0));
  if ((m = /^Dredge (\d+)$/.exec(l0))) return F('dredge', Number(m[1]));
  if ((m = /^Encore ((?:\{[^}]+\})+)$/.exec(l0))) { script.graveReturn = { cost: m[1], sorcery: true, encore12: true }; return true; }
  if (/^Jump-start$/.test(l0) && isSpell) return F('jumpstart');
  if (/^Phasing$/.test(l0)) return F('phasing');
  if (/^Soulbond$/.test(l0)) return F('soulbond');
  if (/^Cipher$/.test(l0) && isSpell) return F('cipher');
  if (/^Enlist$/.test(l0)) return T(trig11('attacks', [C9('enlist12')], l0));
  if ((m = /^Multikicker ((?:\{[^}]+\})+)$/.exec(l0))) { script.kicker = m[1]; return F('multikicker'); }
  // Ondata 22: "Kicker A and/or B" = due kicker indipendenti (kicks11 è una maschera: 1 = A, 2 = B).
  if ((m = /^Kicker ((?:\{[^}]+\})+) and\/or ((?:\{[^}]+\})+)$/.exec(l0))) { script.kicker = m[1]; F('multikicker'); return F('andOr22', m[2]); }
  if ((m = /^Strive — ~ costs ((?:\{[^}]+\})+) more to cast for each target beyond the first$/.exec(l0)) && isSpell && !script.kicker) { script.kicker = m[1]; F('multikicker'); return F('strive21'); }
  if ((m = new RegExp(`^~ enters(?: the battlefield)? with ${NUM} (\\+1/\\+1|charge) counters? on it for each time it was kicked$`).exec(l0))) return F(m[2] === 'charge' ? 'kickCharge' : 'kickPlus', N12(m[1]));
  if ((m = new RegExp(`^~ enters(?: the battlefield)? with ${NUM} charge counters? on it$`).exec(l0))) return F('charge', N12(m[1]));
  if ((m = new RegExp(`^~ enters(?: the battlefield)? tapped (?:and )?with ${NUM} charge counters? on it$`).exec(l0))) { script.entersTapped = true; return F('charge', N12(m[1])); }
  if (/^(?:Converge — )?~ enters with a \+1\/\+1 counter on it for each color of mana spent to cast it$/.test(l0) && !isSpell) { script.statics.sunburst = true; return true; }
  if ((m = new RegExp(`^(?:Raid — )?~ enters with ${NUM} \\+1/\\+1 counters? on it if you attacked this turn$`).exec(l0)) && !isSpell) return F('raid18', N12(m[1]));
  { const ie = new RegExp(`^If ([^,]+), ~ enters with ${NUM} (?:additional )?\\+1/\\+1 counters? on it$`).exec(l0); if (ie && !isSpell && cond18(ie[1])) return F('ewc18', `${String(script.x11?.ewc18 ?? '')};${N12(ie[2])}|${cond18(ie[1])}`); }
  if ((m = new RegExp(`^(?:[A-Z][a-z]+ — )?~ enters with ${NUM} \\+1/\\+1 counters? on it if (.+)$`).exec(l0)) && !isSpell && cond18(m[2])) return F('ewc18', `${String(script.x11?.ewc18 ?? '')};${N12(m[1])}|${cond18(m[2])}`);
  if ((m = /^~ can't be blocked by creatures with power (\d+) or greater$/.exec(l0))) return F('evadePowerMin', Number(m[1]));
  if (/^Creatures with power less than ~'s power can't block it$/.test(l0)) return F('evadeLessPower');
  if ((m = /^~ enters(?: the battlefield)? tapped unless a player has (\d+) or less life$/.exec(l0))) { script.entersTappedUnless = { kind: 'lowLife', n: Number(m[1]) }; return true; }
  if (/^Enchant creature or Vehicle$/.test(l0)) { script.enchant = filterFrom('artifact or creature'); return true; }
  if (/^You have hexproof$/.test(l0)) return F('playerHexproof');
  if ((m = /^Afflict (\d+)$/.exec(l0))) return F('afflict', Number(m[1]));
  if ((m = new RegExp(`^(?:When ~ enters(?: the battlefield)?, )?[Ss]upport ${NUM}$`).exec(l0))) {
    const e = C9('support12', { n: N12(m[1]), s: isSpell ? 'any' : 'other' });
    return isSpell ? S(e) : T(trig11('etb', [e], l0));
  }
  if ((m = new RegExp(`^When ~ enters(?: the battlefield)?, tap target creature an opponent controls and put ${NUM} stun counters? on it$`).exec(l0))) return T(trig11('etb', [{ kind: 'tap', target: "creature you don't control" } as Effect, { kind: 'stun', target: 'permanent', n: N12(m[1]), same: true }], l0));
  if ((m = new RegExp(`^Tap up to ${NUM} target creatures$`).exec(l0))) {
    const e = C9('tapUpTo12', { n: N12(m[1]) });
    return isSpell ? S(e) : false;
  }
  if ((m = /^((?:\{[^}]+\})+): Enchanted creature gets \+(\d+)\/\+(\d+) until end of turn$/.exec(l0))) return A(act11(l0, m[1], [C9('pumpEnchanted12', { n: Number(m[2]), m: Number(m[3]) })]));
  if ((m = /^~ deals (\d+) damage to each creature and each player$/.exec(l0))) {
    const e: Effect[] = [{ kind: 'damageEachCreature', n: Number(m[1]) }, C9('damageEachPlayer12', { n: Number(m[1]) })];
    return isSpell ? S(...e) : false;
  }
  if ((m = /^Whenever you draw your second card each turn, (.+)$/.exec(l0))) {
    const eff = parseEffects(m[1]);
    return eff ? T(trig11('draw', eff, l0, { filter: { whose: 'you', nth11: 2 } })) : false;
  }
  if (/^Gain control of target creature until end of turn\. Untap that creature\. It gains haste until end of turn$/.test(l0) && isSpell) return S({ kind: 'threaten', target: 'creature' });
  if (/^When ~ enters(?: the battlefield)?, you take the initiative$/.test(l0)) return T(trig11('etb', [C9('initiative12')], l0));
  if (/^You take the initiative$/.test(l0) && isSpell) return S(C9('initiative12'));
  if (/^You may cast ~ as though it had flash\. If you cast it any time a sorcery couldn't have been cast, the controller of the permanent it becomes sacrifices it at the beginning of the next cleanup step$/.test(l0)) return F('flashSac');
  if ((m = /^As long as ~ is paired with another creature, (?:each of those creatures|both creatures) (?:has|have|gets?) (.+)$/.exec(l0))) {
    const r = m[1];
    // Ondata 20: un'abilità tra virgolette per entrambe.
    const q20 = /^"([^"]+?)\.?"$/.exec(r);
    if (q20) {
      if (!grantOk19(q20[1])) return false;
      x().pairBonus = JSON.stringify({ p: 0, t: 0, kws: [], g: [q20[1]] });
      return true;
    }
    let pm: RegExpExecArray | null;
    let p = 0, t = 0;
    let kwText = r;
    if ((pm = /^([+-]\d+)\/([+-]\d+)(?: and (?:has|have) (.+))?$/.exec(r))) { p = Number(pm[1]); t = Number(pm[2]); kwText = pm[3] ?? ''; }
    const kws = kwText ? parseKeywordList(kwText) : [];
    if (!kws) return false;
    x().pairBonus = JSON.stringify({ p, t, kws });
    return true;
  }
  return false;
}

// ===================== Ondata 14: meccaniche frequenti del pool =====================

const COST14 = '((?:\\{[^}]+\\})+)';
function handleLine14(script: CardScript, l0: string, isSpell: boolean): boolean {
  if (handleLine15(script, l0, isSpell)) return true;
  let m: RegExpExecArray | null;
  const x = (): X11 => (script.x11 ??= {});
  const T = (t: Trigger) => { script.triggers.push(t); return true; };
  const S = (...e: Effect[]) => { script.spellEffects.push(...e); return true; };
  const F = (k: string, v: string | number | boolean = true) => { x()[k] = v; return true; };
  const re = (s: string) => new RegExp(s);
  // Regole che in una partita non fanno nulla (draft, posta).
  if (/^Draft ~ face up$/.test(l0) || /^Remove ~ from your deck before playing if you're not playing for ante$/.test(l0)) return true;
  if (/^Cast ~ only during the declare attackers step and only if you've been attacked this step$/.test(l0)) return F('ambush14');
  {
    const co = ({ 'during combat': 'combat', 'during combat before blockers are declared': 'preBlk', 'during the declare blockers step': 'blk', 'during combat after blockers are declared': 'blk', 'during the declare attackers step': 'atk', 'during combat on an opponent\'s turn': 'oppCombat', 'before the combat damage step': 'combat', 'after combat': 'after', 'during your turn': 'myTurn', 'if you\'ve cast another spell this turn': 'another', 'during an opponent\'s turn': 'oppTurn' } as Record<string, string>)[l0.replace(/^Cast ~ only /, '')];
    if (co && /^Cast ~ only /.test(l0)) { script.castOnly21 = co; return true; }
    if (/^As an additional cost to cast ~, reveal a creature card from your hand$/.test(l0)) { script.castOnly21 = 'revCr23'; return true; }
    const ci = /^Cast ~ only if (.+)$/.exec(l0);
    // Qui la magia non è ancora stata lanciata: "another spell" è una qualsiasi già lanciata.
    const g = ci && !/\bthis spell\b/.test(ci[1]) ? cond18(ci[1].replace(/^you've cast another /, 'you\'ve cast a ')) : undefined;
    if (g) { script.castOnly21 = `g18:${g}`; return true; }
  }
  if ((m = re(`^Squad ${COST14}$`).exec(l0)) && !script.kicker) { script.kicker = m[1]; F('multikicker'); return F('squad14'); }
  if ((m = /^Gain control of target creature until end of turn\. Untap that creature\. It gets \+(\d+)\/\+0 and gains haste until end of turn$/.exec(l0)) && isSpell)
    return S({ kind: 'threaten', target: 'creature' }, { kind: 'pump', power: Number(m[1]), toughness: 0, keywords: [], same: true });
  if (/^~ must be blocked if able$/.test(l0)) return F('mustBeBlocked14');
  if (/^All creatures able to block ~ do so$/.test(l0)) return F('lure14');
  if ((m = re(`^(Freerunning|Prowl) ${COST14}$`).exec(l0)) && !script.alt10) { script.alt10 = { kind: 'alt', mana: m[2], cond: m[1] === 'Prowl' ? 'prowl' : 'freerun' }; return true; }
  if ((m = re(`^Mayhem ${COST14}$`).exec(l0))) return F('mayhem14', m[1]);
  if ((m = re(`^Impending (\\d+)—${COST14}$`).exec(l0)) && !script.alt10) { script.alt10 = { kind: 'alt', mana: m[2], cond: 'impend22' }; return F('impend22', Number(m[1])); }
  if ((m = re(`^Prototype ${COST14} — (\\d+)/(\\d+)$`).exec(l0)) && !script.alt10) { script.alt10 = { kind: 'alt', mana: m[1], cond: 'proto' }; return F('proto14', `${m[2]}/${m[3]}`); }
  if (/^Read ahead$/.test(l0)) return F('readAhead14');
  if (/^When ~ enters(?: the battlefield)?, target creature can't block this turn$/.test(l0)) return T(trig11('etb', [C9('cantBlock14', { target: 'creature' })], l0));
  if ((m = /^\{T\}: Add \{([WUBRG])\} or \{([WUBRG])\}\. ~ doesn't untap during your next untap step$/.exec(l0))) {
    script.manaAbilities.push({ genericCost: 0, produces: [[m[1] as ManaSymbol, m[2] as ManaSymbol]], noUntap14: true });
    return true;
  }
  if (/^~ costs \{1\} less to cast for each creature in your party$/.test(l0)) return F('party14');
  if (/^~ enters(?: the battlefield)? tapped unless you control a basic land$/.test(l0)) { script.entersTappedUnless = { kind: 'basicLandsAtLeast', n: 1 }; return true; }
  if (/^~ enters(?: the battlefield)? tapped unless you control a planeswalker$/.test(l0)) { script.entersTappedUnless = { kind: 'controlType14', type: 'Planeswalker' }; return true; }
  if (/^Whenever ~ deals damage, you gain that much life$/.test(l0)) { script.keywords.add('lifelink'); return true; }
  if (/^When ~ enters(?: the battlefield)?, tap target creature an opponent controls\. That creature doesn't untap during its controller's next untap step$/.test(l0))
    return T(trig11('etb', [C9('tapFreeze14', { target: 'creature an opponent controls' })], l0));
  if ((m = /^Rampage (\d+)$/.exec(l0))) return F('rampage14', Number(m[1]));
  if ((m = re(`^Embalm ${COST14}$`).exec(l0))) { script.graveReturn = { cost: m[1], sorcery: true, embalm14: true }; return true; }
  if ((m = re(`^You may cast ~ as though it had flash if you pay ${COST14} more to cast it$`).exec(l0))) return F('flashFor14', m[1]);
  // Ondata 23: "You may cast ~ as though it had flash if you control a Faerie".
  if ((m = /^(?:You may cast ~ as though it had flash (?:if|as long as) (.+)|As long as (.+?), you may cast ~ as though it had flash)$/.exec(l0))) { const c = cond18(m[1] ?? m[2]); if (c) return F('flashCond23', c); }
  if ((m = /^Amplify (\d+)$/.exec(l0))) return F('amplify14', Number(m[1]));
  if (/^Players can't gain life$/.test(l0)) return F('noGain14');
  if (/^Ingest$/.test(l0)) return F('ingest14');
  if ((m = /^~ deals (\d+) damage to target creature\. If that creature would die this turn, exile it instead$/.exec(l0)) && isSpell) return S(C9('dmgExile14', { target: 'creature', n: Number(m[1]) }));
  if (/^~ enters(?: the battlefield)? tapped\. As it enters, choose a color$/.test(l0)) { script.entersTapped = true; script.chooseColor = true; return true; }
  if ((m = /^(?:When ~ enters(?: the battlefield)?, i|I)ncubate (\d+)$/.exec(l0))) {
    const e = C9('incubate14', { n: Number(m[1]) });
    return l0.startsWith('When') ? T(trig11('etb', [e], l0)) : isSpell ? S(e) : false;
  }
  if (/^\{2\}: Transform (?:this artifact|~)$/.test(l0)) { script.activated.push(act11(l0, '{2}', [C9('incubFlip14')])); return true; }
  if ((m = re(`^Awaken (\\d+)—${COST14}$`).exec(l0)) && !script.alt10 && isSpell) { script.alt10 = { kind: 'alt', mana: m[2], cond: 'awaken' }; return F('awaken14', Number(m[1])); }
  if (/^Whenever ~ or another Ally you control enters(?: the battlefield)?, you may put a \+1\/\+1 counter on ~$/.test(l0))
    return T(trig11('creatureEtb', [{ kind: 'counters', n: 1, on: 'self' }], l0, { filter: { whose: 'you', subtype: 'Ally' } }));
  if ((m = re(`^Miracle ${COST14}$`).exec(l0)) && isSpell) return F('miracle14', m[1]);
  if (/^Each creature you control with a \+1\/\+1 counter on it has trample$/.test(l0)) return F('ctrTrample14');
  if (/^Increment$/.test(l0)) return F('increment14');
  if (/^Whenever you cast a Spirit or Arcane spell, you may put a ki counter on ~$/.test(l0))
    return T(trig11('cast', [{ kind: 'namedCounter', name: 'ki', n: 1 }], l0, { filter: { whose: 'you', spell: 'spirit or arcane' } }));
  if (/^Conspire$/.test(l0) && isSpell) return F('conspire14');
  if (/^Haunt$/.test(l0) && !isSpell) return F('haunt14');
  if ((m = /^When ~ enters(?: the battlefield)? or the creature it haunts dies, (.+)$/.exec(l0)) && !isSpell) {
    const inner = parseEffects(m[1]) ?? parseEffects(m[1].charAt(0).toUpperCase() + m[1].slice(1));
    if (!inner) return false;
    script.hauntDies14 = inner;
    return T(trig11('etb', inner, l0));
  }
  if ((m = /^When the creature ~ haunts dies, (.+)$/.exec(l0)) && !isSpell) {
    const inner = parseEffects(m[1]) ?? parseEffects(m[1].charAt(0).toUpperCase() + m[1].slice(1));
    if (!inner) return false;
    script.hauntDies14 = inner;
    return true;
  }
  if ((m = /^~ can block (an|two|three) additional creatures? each combat$/.exec(l0))) return F('blockExtra14', m[1] === 'an' ? 1 : m[1] === 'two' ? 2 : 3);
  if (/^~ can block any number of creatures$/.test(l0)) return F('blockExtra14', 99);
  if ((m = /^~ can't be blocked (by|except by) (.+)$/.exec(l0)) && !/ as long as | this turn|more than|power \d/.test(m[2])) {
    const ok = m[2].split(/ and\/or | or /).every((alt) => /^(?:creatures )?with (flying|reach|defender|horsemanship)$/.test(alt.trim()) || /^(?:reach|defender|horsemanship)$/.test(alt.trim()) || alt.trim() === 'creatures with greater power' || /^tokens?$/.test(alt.trim()) || spec16Ok(alt.trim().replace(/ creatures?$/, '').replace(/s$/, '')));
    if (ok) return F(m[1] === 'by' ? 'evade18' : 'evadeEx18', m[2]);
  }
  if (/^If it's neither day nor night, it becomes day as ~ enters(?: the battlefield)?$/.test(l0)) return F('dayEnter14');
  if ((m = /^Whenever day becomes night or night becomes day, (.+)$/.exec(l0)) && !isSpell) {
    const inner = parseEffects(m[1]);
    if (!inner || inner.some(effectNeedsTarget)) return false;
    script.dayChange14 = inner;
    return true;
  }
  if ((m = /^Gift (?:a|an) (card|extra card|extra turn|Food|tapped Fish|Treasure|Octopus)$/.exec(l0))) return F('gift14', m[1]);
  if (script.x11?.gift14) {
    const gift = (s: string, not: boolean): Effect[] | undefined => {
      const inner = parseEffects(s) ?? parseEffects(s.charAt(0).toUpperCase() + s.slice(1));
      if (inner?.some(effectNeedsTarget)) return [C9('if19', { s: JSON.stringify({ s: not ? 'not22:gift23' : 'gift23', k: inner.length }) }), ...inner];
      return inner ? [C9(not ? 'ifNoGift14' : 'ifGift14', { inner })] : undefined;
    };
    if ((m = /^If the gift (was|wasn't) promised, (.+)$/.exec(l0)) && isSpell) {
      const g = gift(m[2], m[1] === "wasn't");
      return g ? S(...g) : false;
    }
    if ((m = /^(.+?)\. If the gift (was|wasn't) promised, (.+)$/.exec(l0)) && isSpell) {
      const first = parseEffects(m[1]);
      const g = gift(m[3], m[2] === "wasn't");
      return first && g ? S(...first, ...g) : false;
    }
    if ((m = /^When ~ enters(?: the battlefield)?, if the gift was promised, (.+)$/.exec(l0)) && !isSpell) {
      const inner = parseEffects(m[1]);
      if (inner?.some(effectNeedsTarget)) return T(trig11('etb', [C9('if19', { s: JSON.stringify({ s: 'gift23', k: inner.length }) }), ...inner], l0));
      return inner ? T(trig11('etb', [C9('ifGift14', { inner })], l0)) : false;
    }
  }
  if ((m = re(`^Sneak ${COST14}$`).exec(l0)) && (!isSpell || groupOn30('spellrest')) && !script.ninjutsu) return F('sneak14', m[1]);
  return false;
}

// ───────────────────────── Ondata 15 ─────────────────────────

const PROT15: Record<string, string> = { artifacts: 'Artifact', creatures: 'Creature', enchantments: 'Enchantment', instants: 'Instant', sorceries: 'Sorcery', planeswalkers: 'Planeswalker', lands: 'Land', Dragons: 'Dragon', Goblins: 'Goblin', Zombies: 'Zombie', Vampires: 'Vampire', Demons: 'Demon', Elves: 'Elf', Wizards: 'Wizard', Walls: 'Wall', Spirits: 'Spirit', Slivers: 'Sliver', multicolored: 'multicolored', monocolored: 'monocolored', colorless: 'colorless' };
const COUNTER_WORD15 = '(a|an|one|two|three|four|five|\\d+)';
const N15 = (w: string) => ({ a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5 } as Record<string, number>)[w] ?? Number(w);

/** Frasi d'effetto dell'ondata 15. */
function parseEffect15(s: string): Effect[] | undefined {
  let m: RegExpExecArray | null;
  if ((m = /^Empower Jace (\d+)$/i.exec(s))) return [C9('empowerJace15', { n: Number(m[1]) })];
  if ((m = /^~ deals (\d+) damage to target (.+)$/.exec(s)) && !/\b(any|target)\b|(?:^|or )(?:player|opponent)\b|\b(?:and|unless|instead|where|that's)\b/.test(m[2]) && filterSpec(m[2]) && /creature|permanent|artifact|planeswalker/.test(m[2])) return [C9('dmgFilter15', { n: Number(m[1]), target: m[2] })];
  // Ondata 23: "~ deals N damage to each <descrizione qualsiasi>" (senza giocatori).
  if ((m = /^(?:~|It) deals (\d+) damage to each (.+?)\. Tap (?:those creatures|them)$/.exec(s))) { const r = parseEffectSentence(`~ deals ${m[1]} damage to each ${m[2]}`); if (r?.length === 1 && r[0].kind === 'c9' && r[0].id === 'dmgEach15') return [{ ...r[0], m: 1 }]; }
  if ((m = /^~ deals (\d+) damage to each (.+)$/.exec(s)) && !/\b(?:player|opponent|and|or each)\b/.test(m[2]) && filterSpec(m[2].replace(/your opponents control$/, "you don't control"))) return [C9('dmgEach15', { n: Number(m[1]), s: m[2].replace(/your opponents control$/, "you don't control") })];
  if ((m = /^~ deals (\d+) damage to each (creature without flying|creature with flying|attacking creature|blocking creature|attacking or blocking creature|creature you don't control|creature your opponents control|tapped creature|untapped creature)$/.exec(s))) return [C9('dmgEach15', { n: Number(m[1]), s: m[2].replace('your opponents control', "you don't control") })];
  if ((m = /^Target player gains (\d+) life$/.exec(s))) return [C9('playerGain15', { n: Number(m[1]), target: 'player' })];
  if ((m = /^Up to (two|three) target creatures can't block this turn$/.exec(s))) return Array.from({ length: m[1] === 'two' ? 2 : 3 }, () => C9('cantBlock14', { target: 'creature' }));
  if ((m = /^Target creature gets \+(\d+)\/\+(\d+) until end of turn\. Another target creature gets -(\d+)\/-(\d+) until end of turn$/.exec(s)))
    return [{ kind: 'pump', power: Number(m[1]), toughness: Number(m[2]), keywords: [], target: 'creature' }, { kind: 'pump', power: -Number(m[3]), toughness: -Number(m[4]), keywords: [], target: 'creature' }];
  if ((m = /^Amass ([A-Z][a-z]+) (\d+|X)$/i.exec(s))) return [C9('amass15', { n: m[2] === 'X' ? X_N : Number(m[2]), s: m[1] })];
  if ((m = /^(?:Up to one )?[Tt]arget (creature you control|creature) connives$/.exec(s))) return [C9('connT21', { target: m[1] as PermanentFilter })];
  if (/^Discard a card at random$/.test(s)) return [C9('randSelf21')];
  if (/^The Ring tempts you$/i.test(s)) return [C9('tempt11')];
  if ((m = /^Earthbend (\d+|X)$/i.exec(s))) return [C9('earthbend15', { n: m[1] === 'X' ? X_N : Number(m[1]), target: 'land you control' })];
  if (/^~ can't be blocked this (?:turn|combat)$/.test(s)) return [C9('unblockSelf15')];
  if ((m = /^Tap target (creature|permanent|artifact or creature)(?: an opponent controls)?\. (?:It|That (?:creature|permanent)) doesn't untap during its controller's next untap step$/.exec(s)))
    return [C9('tapFreeze14', { target: /an opponent controls/.test(s) ? `${m[1]} an opponent controls` : m[1] })];
  if ((m = /^Tap up to (two|three) target creatures\. Those creatures don't untap during their controller's next untap step$/.exec(s)))
    return Array.from({ length: m[1] === 'two' ? 2 : 3 }, () => C9('tapFreeze14', { target: 'creature' }));
  if ((m = /^Gain control of target (creature|permanent|artifact or creature)( an opponent controls)? until end of turn\. Untap (?:that creature|it|that permanent)\. It gains haste until end of turn(?:\. (.+))?$/.exec(s))) {
    const first: Effect = { kind: 'threaten', target: m[2] ? `${m[1]} an opponent controls` : m[1] };
    if (!m[3]) return [first];
    if (/^If it's equipped, you may destroy all Equipment attached to that creature$/.test(m[3])) return [first, C9('unequip15', { same: true } as never)];
    const rest = parseEffects(m[3]);
    return rest && !rest.some(effectNeedsTarget) ? [first, ...rest] : undefined;
  }
  if ((m = /^Put target (creature|nonland permanent|artifact or creature|permanent)( an opponent controls| you don't control)? on top of its owner's library(?:\. (.+))?$/.exec(s))) {
    const first = C9('topLib15', { target: m[2] ? `${m[1]}${m[2]}` : m[1] });
    if (!m[3]) return [first];
    const rest = parseEffects(m[3]);
    return rest && !rest.some(effectNeedsTarget) ? [first, ...rest] : undefined;
  }
  if ((m = /^Target creature you control deals damage equal to (twice )?its power to (?:another )?target (creature or planeswalker|creature) (you don't control|an opponent controls)$/.exec(s)))
    return [{ kind: 'pump', power: 0, toughness: 0, keywords: [], target: 'creature you control' }, C9('bite15', { target: `${m[2]} you don't control`, ...(m[1] && { n: 2 }) })];
  if ((m = /^Put a \+1\/\+1 counter on target creature you control\. Then that creature deals damage equal to its power to target (creature or planeswalker|creature) (you don't control|an opponent controls)$/.exec(s)))
    return [{ kind: 'counters', n: 1, on: 'target', filter: 'creature you control' }, C9('bite15', { target: `${m[1]} you don't control` })];
  if ((m = /^Target creature you control gets \+(\d+)\/\+(\d+) until end of turn\. (?:It|Then it) deals damage equal to its power to target (creature or planeswalker|creature) (you don't control|an opponent controls)$/.exec(s)))
    return [{ kind: 'pump', power: Number(m[1]), toughness: Number(m[2]), keywords: [], target: 'creature you control' }, C9('bite15', { target: `${m[3]} you don't control` })];
  if ((m = new RegExp(`^Put ${COUNTER_WORD15} (oil|charge|lore|time|fade|age|quest|ki|verse|page|blood|study|shield|feather|luck|wish|fuse|growth|hatchling|depletion|storage|mining|level|pressure|spore|egg|dream|flood|gem|gold|hour|ice|infection|knowledge|net|omen|plague|polyp|prey|pupa|rust|slime|soot|strife|tower|trap|velocity|vitality|void|wage|winch) counters? on ~$`).exec(s)))
    return [m[2] === 'shield' ? C9('shieldSelf15', { n: N15(m[1]) }) : { kind: 'namedCounter', name: m[2], n: N15(m[1]) }];
  if ((m = /^Put a shield counter on (?:up to one )?target (creature|permanent|creature you control|nonland permanent)$/.exec(s))) return [C9('shield15', { target: m[1] })];
  if ((m = /^Put a \+(\d)\/\+(\d) counter on ~$/.exec(s)) && m[1] === m[2]) return [{ kind: 'counters', n: Number(m[1]), on: 'self' }];
  if ((m = /^~ gets \+(\d+)\/\+(\d+) until end of turn for each creature blocking it$/.exec(s))) return [C9('pumpPerBlocker15', { n: Number(m[1]), m: Number(m[2]) })];
  return undefined;
}

/** Righe intere dell'ondata 15. */
function handleLine15(script: CardScript, l0: string, isSpell: boolean): boolean {
  let m: RegExpExecArray | null;
  const x = (): X11 => (script.x11 ??= {});
  const T = (t: Trigger) => { script.triggers.push(t); return true; };
  const S = (...e: Effect[]) => { script.spellEffects.push(...e); return true; };
  const F = (k: string, v: string | number | boolean = true) => { x()[k] = v; return true; };
  const A = (a: ActivatedAbility) => { script.activated.push(a); return true; };
  const re = (s: string) => new RegExp(s);
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const eff = (s: string) => parseEffects(cap(s)) ?? parseEffects(s);
  // Parole chiave che non fanno nulla da sole o che sono note al motore come regole.
  if ((m = /^Teamwork (\d+)$/.exec(l0)) && isSpell && !script.kicker) { script.kicker = '{0}'; return F('teamwork15', Number(m[1])); }
  if (l0 === 'Bargain') { script.bargain = true; return true; }
  // Ondata 21: "Kicker—Sacrifice an artifact or creature." funziona come Patteggiare (sacrificio facoltativo che conta come kicker).
  if ((m = /^Kicker—Sacrifice (?:a|an) (.+?)$/.exec(l0)) && !script.kicker && !script.bargain && spec16Ok(m[1])) { script.bargain = true; script.bargainSpec21 = m[1]; return true; }
  if ((m = /^As an additional cost to cast ~, you may (reveal an? ([A-Z][a-z]+) card from your hand(?: or choose an? \2 you control)?|behold an? ([A-Z][a-z]+)(?: creature)?)$/.exec(l0)) && !script.kicker && !script.bargain) {
    script.bargain = true;
    script.bargainSpec21 = m[2] ?? m[3];
    script.bargainKind21 = m[2] && !/choose/.test(m[1]) ? 'reveal' : 'behold';
    return true;
  }
  if (l0 === 'Fuse' && isSpell) return F('fuse15');
  if (l0 === 'Aftermath' && isSpell) return F('aftermath15');
  if ((m = /^(.+?\.) If ~ was (?:bargained|kicked), (?:that creature|it) (?:also )?(gets|gains) (.+)$/.exec(l0)) && isSpell && !script.kickedEffects) {
    const base = parseEffects(m[1]);
    const add = parseEffectSentence(`Target creature ${m[2]} ${m[3]}`);
    if (!base || !add || add.some((e) => e.kind !== 'pump')) return false;
    script.kickedEffects = add.map((e) => ({ ...e, same: true }) as Effect);
    return S(...base);
  }
  if ((m = /^(.+?\.) Also put a \+1\/\+1 counter on that creature if ~ was kicked$/.exec(l0)) && isSpell && !script.kickedEffects) {
    const base = parseEffects(m[1]);
    if (!base) return false;
    script.kickedEffects = [{ kind: 'counters', n: 1, on: 'target', same: true }];
    return S(...base);
  }
  if ((m = re(`^Replicate ${COST14}$`).exec(l0)) && isSpell && !script.kicker) { script.kicker = m[1]; F('multikicker'); return F('replicate15'); }
  if ((m = /^Dethrone$/.exec(l0))) return T(trig11('attacks', [{ kind: 'counters', n: 1, on: 'self' }], l0, { gate9: 'dethrone15' }));
  if (/^Provoke$/.test(l0)) return T(trig11('attacks', [C9('provoke15')], l0));
  if ((m = /^~ enters(?: the battlefield)? with (a|two|three) shield counters? on (?:it|him|her)$/.exec(l0))) return F('shield15', N15(m[1]));
  if (/^You may have ~ assign its combat damage as though it weren't blocked$/.test(l0)) return F('unblockedDmg15');
  if ((m = /^Whenever ~ (blocks or becomes blocked|becomes blocked|blocks), (.+)$/.exec(l0))) {
    const e = eff(m[2]);
    if (!e || e.some(effectNeedsTarget)) return false;
    if (m[1] !== 'becomes blocked') script.triggers.push(trig11('blocks15', e, l0));
    if (m[1] !== 'blocks') script.triggers.push(trig11('blocked15', e, l0));
    return true;
  }
  if ((m = /^Valiant — Whenever ~ becomes the target of a spell or ability you control for the first time each turn, (.+)$/.exec(l0))) {
    const e = eff(m[1].replace(/\bit gets\b/, '~ gets').replace(/ on it$/, ' on ~'));
    return e ? T(trig11('valiant15', e, l0)) : false;
  }
  if ((m = /^Whenever a creature dealt damage by ~ this turn dies, (.+)$/.exec(l0))) {
    const e = eff(m[1]);
    return e && !e.some(effectNeedsTarget) ? T(trig11('dmgDies15', e, l0)) : false;
  }
  if (/^When ~ leaves the battlefield, return the exiled (?:card|cards|creature|creatures|permanent) to (?:its|their) owners?'s? hands?$/.test(l0)) {
    const t = [...script.triggers].reverse().find((y) => y.event === 'etb' && y.effects.length === 1 && y.effects[0].kind === 'exile');
    if (!t) return false;
    const target = (t.effects[0] as { target: PermanentFilter }).target;
    t.effects = [C9('exileLinked15', { target })];
    script.etbEffects = script.etbEffects.map((e) => (e.kind === 'exile' ? t.effects[0] : e));
    return F('linkedExile15', 'hand');
  }
  if ((m = /^When you cast ~, (.+)$/.exec(l0)) && !isSpell) {
    const e = eff(m[1]);
    return e ? T(trig11('selfCast15', e, l0)) : false;
  }
  if ((m = /^If you would gain life, you gain that much life plus (\d+) instead$/.exec(l0))) return F('lifePlus15', Number(m[1]));
  if ((m = re(`^Reinforce (\\d+)—${COST14}$`).exec(l0)) && !script.channel) { script.channel = { cost: m[2], effects: [{ kind: 'counters', n: Number(m[1]), on: 'target', filter: 'creature' }] }; return F('reinforce15'); }
  if ((m = re(`^Scavenge ${COST14}$`).exec(l0)) && !script.graveReturn) { script.graveReturn = { cost: m[1], sorcery: true, scavenge15: true }; return true; }
  if ((m = re(`^(?:[A-Z][\\w' ]+ — )?${COST14}, Exile ~ from your graveyard: (.+?)(?:\\. Activate only as a sorcery)?$`).exec(l0)) && !script.graveReturn) {
    const e = eff(m[2]);
    if (!e) return false;
    script.graveReturn = { cost: m[1], sorcery: /Activate only as a sorcery$/.test(l0), effects15: e };
    return true;
  }
  if ((m = /^Pack tactics — Whenever ~ attacks, if you attacked with creatures with total power (\d+) or greater this combat, (.+)$/.exec(l0))) {
    if (/tapped and attacking/.test(m[2])) {
      const t = /^create a (\d+)\/(\d+) (red|white|black|green|blue) ([A-Z][a-z]+) creature token that's tapped and attacking$/.exec(m[2]);
      if (!t) return false;
      return T(trig11('attacks', [C9('tokenAttacking15', { n: Number(t[1]), m: Number(t[2]), s: `${t[4]}:${t[3]}` })], l0, { gate9: `pack15:${m[1]}` }));
    }
    const e = eff(m[2].replace(/^~ gains/, '~ gains'));
    return e && !e.some(effectNeedsTarget) ? T(trig11('attacks', e, l0, { gate9: `pack15:${m[1]}` })) : false;
  }
  if ((m = re(`^Spectacle ${COST14}$`).exec(l0)) && !script.alt10) { script.alt10 = { kind: 'alt', mana: m[1], cond: 'spect20' }; return true; }
  if ((m = /^~ escapes with (a|an|one|two|three|four|five|six) \+1\/\+1 counters? on (?:it|him|her|them)$/.exec(l0))) return F('escCtr20', String(n18(m[1] === 'a' || m[1] === 'an' ? 'one' : m[1])));
  // Ondata 23: magie gratuite con una condizione ("If an opponent controls a Swamp and you control a Plains, you may cast ~ without paying its mana cost").
  if ((m = /^If (.+), you may cast ~ without paying its mana cost$/.exec(l0)) && isSpell && !script.alt10) {
    const ll = /^an opponent controls an? (\w+) and you control an? (\w+)$/.exec(m[1]);
    const g = ll ? `land23:${ll[1]}:${ll[2]}` : cond18(m[1]) ? `g23:${cond18(m[1])}` : undefined;
    if (g) { script.alt10 = { kind: 'alt', mana: '', cond: g }; return true; }
  }
  if ((m = re(`^Surge ${COST14}$`).exec(l0)) && !script.alt10) { script.alt10 = { kind: 'alt', mana: m[1], cond: 'surge15' }; return true; }
  if (/^As an additional cost to cast ~, exile a creature card from your graveyard$/.test(l0)) return F('exileGraveCreature15');
  if (/^Prevent /.test(l0) || /^If an? [a-z ]*source(?: an opponent controls)? would deal damage to (?:you|~), prevent \d+ of that damage$/.test(l0)) {
    const pv = prev19(l0, true);
    if (pv) return F('prevS19', JSON.stringify([...(JSON.parse(String(script.x11?.prevS19 ?? '[]')) as unknown[]), pv]));
  }
  // Ondata 23: "As an additional cost to cast ~, [you may] waterbend {N|X}".
  if ((m = /^As an additional cost to cast ~, (you may )?waterbend \{(\d+|X)\}$/.exec(l0))) {
    if (m[1] && m[2] !== 'X' && !script.kicker) { script.kicker = `{${m[2]}}`; script.wb23 = true; return true; }
    if (!m[1] && m[2] === 'X' && !script.xCount) { script.xCount = 1; script.wb23 = true; return true; }
    if (!m[1] && m[2] !== 'X') { script.wbAdd23 = Number(m[2]); script.wb23 = true; return true; }
  }
  if ((m = /^As an additional cost to cast ~, (.+)$/.exec(l0)) && isSpell && !script.x11?.addCost19 && !/^(?:sacrifice an? (?:creature|land|artifact|artifact or creature|creature or artifact)|discard (?:a|an|one|two|three|\d+) cards?|pay X life)$/.test(m[1])) {
    const MANA20 = '((?:\\{(?:\\d+|[WUBRGC])\\})+)';
    const op = new RegExp(`^(.+?) or pay ${MANA20}$`).exec(m[1]);
    const op2 = !op ? new RegExp(`^pay ${MANA20} or (.+)$`).exec(m[1]) : null;
    if ((op || op2) && !/^pay /.test(op ? op[1] : op2![2])) {
      const part = op ? op[1] : op2![2];
      const mc2 = rev23(part) ?? mayCost17(part);
      if (mc2 && !mc2.mana && (mc2.cost17?.length ?? 0) <= 1 && !mc2.cost17?.some((c) => c.k === 'sacSelf' || c.k === 'selfBounce' || c.k === 'exert' || c.k === 'ctrSelf' || c.k === 'rmAny')) return F('addCost19', JSON.stringify({ ...mc2, orPay20: op ? op[2] : op2![1] }));
    }
    const mc = rev23(m[1]) ?? mayCost17(m[1]);
    if (mc && !mc.mana && (mc.cost17?.length ?? 0) <= 1 && !mc.cost17?.some((c) => c.k === 'sacSelf' || c.k === 'selfBounce' || c.k === 'exert' || c.k === 'ctrSelf' || c.k === 'rmAny')) return F('addCost19', JSON.stringify(mc));
  }
  if (/^~ costs \{1\} less to cast for each creature card in your graveyard$/.test(l0) || /^Undergrowth — ~ costs \{1\} less to cast for each creature card in your graveyard$/.test(l0)) { script.selfCost = 'creature cards in your graveyard'; return true; }
  if ((m = /^~ costs \{1\} less to cast for each (artifact|enchantment|land|instant and sorcery|card type among cards) (?:card )?(?:you control|in your graveyard)$/.exec(l0)) && /graveyard|control/.test(l0)) {
    script.selfCost = l0.includes('graveyard') ? `${m[1]} cards in your graveyard` : `${m[1]}s you control`;
    return true;
  }
  if ((m = /^(?:[A-Z][a-z]+(?: [a-z]+)? — )?~ costs \{(\d+)\} less to cast (?:if|as long as) (.+)$/.exec(l0)) && !/targets|bargained|this way/.test(m[2])) {
    const c = cond18(m[2]);
    if (c) { script.selfCost = `g19|${m[1]}|${c}`; return true; }
  }
  if ((m = /^~ costs \{(\d+)\} less to cast during your turn$/.exec(l0))) { script.selfCost = `g19|${m[1]}|myTurn18`; return true; }
  if ((m = /^Champion an? ((?:[A-Z][a-z]+(?: or [A-Z][a-z]+)?)|creature)$/.exec(l0))) return T(trig11('etb', [C9('champ22', { s: m[1] })], l0));
  if (l0 === 'Undaunted') { script.selfCost = 'c20|{"c":"opps","mul":1,"plus":0}'; return true; }
  if ((m = /^(?:[A-Z][a-z]+(?: [a-z]+)? — )?~ costs \{1\} less to cast for each (.+)$/.exec(l0))) {
    const w = m[1];
    let k: string | undefined;
    let mm: RegExpExecArray | null;
    if (w === 'attacking creature you control') k = 'atkMine';
    else if (w === 'attacking creature') k = 'atk';
    else if (w === "card you've drawn this turn") k = 'drawn';
    else if (w === 'creature that attacked this turn') k = 'atkTurn21';
    else if (w === 'spell your opponents have cast this turn') k = 'oppCast';
    else if ((mm = /^(.+) you control$/.exec(w))) { const c = cond18(`you control a ${mm[1]}`); if (c?.startsWith('ctrl18:1:')) k = `mine~${c.slice(9)}`; }
    else if ((mm = /^(.+) your opponents control$/.exec(w))) { const c = cond18(`you control a ${mm[1]}`); if (c?.startsWith('ctrl18:1:')) k = `opp~${c.slice(9)}`; }
    else if ((mm = /^(.+) card in your graveyard$/.exec(w))) { if (spec16Ok(mm[1])) k = `grave~${mm[1]}`; }
    if (k) { script.selfCost = `each19|${k}`; return true; }
  }
  // Ondata 20: riduzione con un numero qualsiasi.
  if (!script.selfCost && (m = /^(?:[A-Z][a-z]+(?: [a-z]+)? — )?~ costs \{(1|X)\} less to cast(?:, where X is| for each) (.+)$/.exec(l0)) && (m[1] === 'X') === /where X is/.test(l0)) {
    const w = m[2];
    const plural = w.replace(/^(\w+)( |$)/, (_x, a: string, b: string) => `${/s$/.test(a) ? a : a.replace(/y$/, 'ie').replace(/(ch|sh|x)$/, '$1e') + 's'}${b}`);
    const c = m[1] === 'X' ? cnt19(w) : cnt19(`the number of ${plural}`) ?? cnt19(`the number of ${w}`);
    if (c) { script.selfCost = `c20|${JSON.stringify(c)}`; return true; }
  }
  if ((m = /^~ costs \{X\} less to cast, where X is your devotion to (white|blue|black|red|green)$/.exec(l0))) { script.selfCost = `each19|devotion~${({ white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' } as Record<string, string>)[m[1]]}`; return true; }
  if ((m = /^~ costs \{(\d+)\} (less|more) to cast if it targets (?:an? )?(.+?)$/.exec(l0)) && isSpell && !/^(?:tapped creature|creature that was dealt damage this turn|attacking creature|blocking creature|legendary creature you control|black permanent|white permanent|red permanent|green permanent|blue permanent)$/.test(m[3]) && filterSpec(m[3])) return F('targetDiscount15', `${m[2] === 'more' ? -Number(m[1]) : m[1]}|spec23:${m[3]}`);
  if ((m = /^~ costs \{(\d+)\} less to cast if it targets an? (tapped creature|creature that was dealt damage this turn|attacking creature|blocking creature|legendary creature you control|black permanent|white permanent|red permanent|green permanent|blue permanent)$/.exec(l0)) && isSpell) return F('targetDiscount15', `${m[1]}|${m[2]}`);
  if ((m = /^(?:((?:[a-z ]+, )*[a-z ]+), )?[Hh]exproof from (white|blue|black|red|green|monocolored|multicolored|instants|sorceries|planeswalkers|artifacts|creatures|enchantments)(?: and from (white|blue|black|red|green))?$/.exec(l0))) {
    const kws = m[1] ? m[1].toLowerCase().split(/,\s*/) : [];
    if (kws.every((k) => (KNOWN_KEYWORDS as readonly string[]).includes(k))) {
      for (const k of kws) script.keywords.add(k as Keyword);
      const code = (w: string) => ({ white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G', monocolored: 'mono', multicolored: 'multi', instants: 'Instant', sorceries: 'Sorcery', planeswalkers: 'Planeswalker', artifacts: 'Artifact', creatures: 'Creature', enchantments: 'Enchantment' } as Record<string, string>)[w];
      return F('hexFrom23', [m[2], m[3]].filter(Boolean).map((w) => code(w!)).join('|'));
    }
  }
  if ((m = /^Protection from (artifacts|creatures|enchantments|instants|sorceries|planeswalkers|lands|Dragons|Goblins|Zombies|Vampires|Demons|Elves|Wizards|Walls|Spirits|Slivers|multicolored|monocolored|colorless)$/.exec(l0))) return F('protFrom15', `${String(script.x11?.protFrom15 ?? '')}|${PROT15[m[1]]}`);
  // Ondata 23: protezione da un tipo di creatura qualsiasi ("Protection from Clerics"), anche in elenco ("Flying, protection from Humans").
  if ((m = /^(?:((?:[a-z ]+, )*[a-z ]+), )?[Pp]rotection from ([A-Z][a-z]+(?:s|es)?)(?: and from ([A-Z][a-z]+s))?$/.exec(l0))) {
    const kws = m[1] ? m[1].toLowerCase().split(/,\s*/) : [];
    const ts = [m[2], m[3]].filter(Boolean).map((t) => (t === 'Werewolves' ? 'Werewolf' : sing23(t!) ?? t!));
    if (kws.every((k) => (KNOWN_KEYWORDS as readonly string[]).includes(k)) && ts.every((t) => /^[A-Z][a-z]+$/.test(t) && !/s$/.test(t))) {
      for (const k of kws) script.keywords.add(k as Keyword);
      return F('protFrom15', `${String(script.x11?.protFrom15 ?? '')}|${ts.join('|')}`);
    }
  }
  if ((m = /^((?:[a-z ]+, )*[a-z ]+), protection from (artifacts|creatures|enchantments|Dragons|Demons|Zombies|multicolored)$/i.exec(l0))) {
    const kws = m[1].toLowerCase().split(/,\s*/);
    if (!kws.every((k) => (KNOWN_KEYWORDS as readonly string[]).includes(k))) return false;
    for (const k of kws) script.keywords.add(k as Keyword);
    return F('protFrom15', `${String(script.x11?.protFrom15 ?? '')}|${PROT15[m[2]] ?? PROT15[m[2].toLowerCase()]}`);
  }
  if ((m = /^Kinship — At the beginning of your upkeep, you may look at the top card of your library\. If it shares a creature type with ~, you may reveal it\. If you do, (.+)$/.exec(l0))) {
    const e = eff(m[1]);
    return e && !e.some(effectNeedsTarget) ? T(trig11('upkeep', [C9('kinship15', { inner: e })], l0)) : false;
  }
  if ((m = /^~ enters(?: the battlefield)? tapped unless an opponent controls (\w+) or more lands$/.exec(l0)) || (m = /^~ enters(?: the battlefield)? tapped unless your opponents control (\w+) or more lands$/.exec(l0))) {
    script.entersTappedUnless = { kind: 'oppLands15', n: num(m[1]) };
    return true;
  }
  if ((m = re(`^Outlast ${COST14}$`).exec(l0))) return A(act11(l0, m[1], [{ kind: 'counters', n: 1, on: 'self' }], { tap: true, sorcery: true }));
  if ((m = /^Each (?:other )?creature you control with a \+1\/\+1 counter on it has (flying|first strike|lifelink|deathtouch|vigilance|trample|haste|menace|reach|hexproof|indestructible)$/.exec(l0))) return F(`ctrKw15:${m[1]}${/other/.test(l0) ? ':other' : ''}`);
  if ((m = /^Creatures you control with (\+1\/\+1 )?counters on them have (flying|first strike|lifelink|deathtouch|vigilance|trample|haste|menace|reach|hexproof|indestructible|double strike)$/.exec(l0))) return F(`ctrKw15:${m[2]}${m[1] ? '' : '::any'}`);
  if ((m = /^Empower Jace (\d+)$/.exec(l0)) && isSpell) return S(C9('empowerJace15', { n: Number(m[1]) }));
  if ((m = re(`^Beam me up ${COST14}$`).exec(l0)) && isSpell) return F('beam15', m[1]);
  if ((m = re(`^Mutate ${COST14}$`).exec(l0)) && !isSpell && !script.alt10) { script.alt10 = { kind: 'alt', mana: m[1], cond: 'mutate15' }; return F('mutate15', m[1]); }
  if (/^You may cast ~ from your graveyard using its mutate ability$/.test(l0)) return F('mutateGrave15');
  if (/^You may cast ~ from exile$/.test(l0)) return F('castEx22');
  // Ondata 23: "You may cast ~ from your graveyard [if/as long as COND]".
  if ((m = /^You may cast ~ from your graveyard(?: (?:if|as long as) (.+))?$/.exec(l0))) { const c = m[1] ? cond18(m[1]) : '1'; if (c) return F('gyCond23', c); }
  if ((m = /^Whenever ~ mutates, (.+)$/.exec(l0))) {
    const e = eff(m[1]);
    return e ? T(trig11('mutates15', e, l0)) : false;
  }
  if ((m = /^~ can't be blocked except by (two|three) or more creatures$/.exec(l0))) return F('minBlockers15', m[1] === 'two' ? 2 : 3);
  if ((m = /^Storied$/.exec(l0))) return F('storied15');
  if ((m = /^All ([A-Z][a-z]+?)s?(?: creatures)? (?:get ([+-]\d+)\/([+-]\d+)|have (.+))$/.exec(l0)) && !/^(Creature|Other|Nonland|Permanent)/.test(m[1])) {
    const kws = m[4] ? parseKeywordList(m[4]) : [];
    const sub = SINGULAR[`${m[1]}s`] ?? m[1];
    const kq = !kws && m[4] ? kwq19(m[4]) : undefined;
    if (kq) {
      const list = JSON.parse(String(script.x11?.anthG19 ?? '[]')) as unknown[];
      list.push({ sp: sub, p: 0, t: 0, kws: kq.kws, g: kq.grants, c: '' });
      return F('anthG19', JSON.stringify(list));
    }
    if (!kws) return false;
    return F('allType15', `${String(script.x11?.allType15 ?? '')};${sub}|${m[2] ?? 0}|${m[3] ?? 0}|${kws.join(',')}`);
  }
  {
    // Ondata 23: "<X> you control can't be blocked" (gruppo imbloccabile).
    { const ub = /^(?:As long as (.+?), )?(.+? you control) can't be blocked$/.exec(l0);
      const sp = ub && !/\b(?:target|~|enchanted|equipped|this turn|except|with power|with toughness)\b/.test(ub[2]) ? single16(ub[2].replace(/^Other /, 'other ').replace(/^(Creatures?|Artifacts?)\b/, (x) => x.toLowerCase())) : undefined;
      const cc = ub?.[1] ? cond18(ub[1]) : undefined;
      if (ub && sp && /creature|^[A-Z]/.test(sp) && (!ub[1] || cc)) return F('anth18', `${String(script.x11?.anth18 ?? '')};${sp}|0|0|unbl23|${cc ? `g18:${cc}` : ''}`); }
    // Ondata 23: "Creatures enchanted player controls get -1/-1" (Maledizioni): marcatore ' ep23'.
    { const ep = /^(.*?)([Cc]reatures) enchanted player controls (get [+-]\d+\/[+-]\d+(?: and have .+)?|have .+)$/.exec(l0);
      if (ep) {
        const kwm = /^get ([+-]\d+)\/([+-]\d+)(?: and have (.+))?$|^have (.+)$/.exec(ep[3])!;
        const kws = kwm[3] ?? kwm[4] ? parseKeywordList(kwm[3] ?? kwm[4]) : [];
        const sp0 = `${ep[1].trim().toLowerCase()}${ep[1].trim() ? ' ' : ''}creature`;
        if (kws && spec16Ok(sp0)) return F('anth18', `${String(script.x11?.anth18 ?? '')};${sp0} ep23|${kwm[1] ?? 0}|${kwm[2] ?? 0}|${kws.join(',')}|`); } }
    // Ondata 18: "<descrizione> get +N/+N (and have …)" per creature descritte a parole, anche con "as long as …".
    const an = /^(?:[A-Z][a-z]+(?: [a-z]+)? — )?(?:As long as (.+?), )?(.+?) (?:get ([+-]\d+)\/([+-]\d+)(?: and (?:have|gain) (.+?))?|have (.+?))(?: as long as (.+))?$/.exec(l0.replace(/^Commander creatures you own /, 'Commander creatures you control '));
    if (an && !/\b(target|~|enchanted|equipped|this turn|until)\b/.test(an[2]) && (!/^(?:Other )?Creatures you control$/.test(an[2]) || (/ have "~ [^"]+"$/.test(l0) && !an[3])) && !/power|toughness/.test(an[2].replace(/ with (?:power|toughness) \d+ or (?:greater|less)$/, ''))) {
      const sp0 = /^You\b/.test(an[2]) ? undefined : single16(an[2].replace(/^All (?:other )?/, (x) => (/other/.test(x) ? 'other ' : '')).replace(/^Other /, 'other ').replace(/^(\w+) tokens\b/, (_x: string, w: string) => `token ${w.toLowerCase()}s`).replace(/^(Creatures?|Artifacts?|Enchantments?|Lands?|Nontoken|Tokens?|Legendary|White|Blue|Black|Red|Green|Attacking|Blocking|Commander|Tapped|Untapped|Multicolored|Monocolored|Colorless|Noncreature|Nonland|Nonartifact)\b/, (c) => c.toLowerCase()));
      // I tipi di creatura al singolare ("Goblins you control" non trovava nessun Goblin).
      const sp = sp0?.replace(/\b[A-Z][a-z]+\b/g, (w) => { const s1 = sing17(w); return PERM_TYPES.includes(s1.toLowerCase()) ? s1.toLowerCase() : s1; });
      const kw = an[5] ?? an[6];
      const kws = kw ? parseKeywordList(kw) : [];
      const cw = an[1] ?? an[7];
      const cc = cw ? cond18(cw) : undefined;
      if (sp && kws && (!cw || cc) && /creature|^[A-Z]/.test(sp)) return F('anth18', `${String(script.x11?.anth18 ?? '')};${sp}|${an[3] ?? 0}|${an[4] ?? 0}|${kws.join(',')}|${cc ? `g18:${cc}` : ''}`);
      const kq = kw && !kws && !/\b(?:Unattach|attached)\b/.test(kw) ? kwq19(kw) : undefined;
      if (sp && kq && (!cw || cc) && /creature|^[A-Z]/.test(sp)) {
        const list = JSON.parse(String(script.x11?.anthG19 ?? '[]')) as unknown[];
        list.push({ sp, p: Number(an[3] ?? 0), t: Number(an[4] ?? 0), kws: kq.kws, g: kq.grants, c: cc ? `g18:${cc}` : '' });
        return F('anthG19', JSON.stringify(list));
      }
    }
  }
  {
    const cond: Record<string, string> = { 'you control three or more artifacts': 'metalcraft', 'seven or more cards are in your graveyard': 'threshold', 'there are four or more card types among cards in your graveyard': 'delirium', "it's attacking": 'attacking', "it's blocking": 'blocking', "you have 30 or more life": 'life30' };
    const g = /^(?:(?:Metalcraft|Threshold|Delirium|[A-Z][a-z]+(?: [a-z]+)?) — )?~ (?:gets ([+-]\d+)\/([+-]\d+)(?: and has (.+?))?|has (.+?)) as long as (.+)$/.exec(l0);
    const t = /^During your turn, ~ (?:gets ([+-]\d+)\/([+-]\d+)(?: and has (.+?))?|has (.+?))$/.exec(l0);
    const fr = !g && !t ? /^(?:[A-Z][a-z]+(?: [a-z]+)? — )?As long as (.+?), (?:~|it) (?:gets ([+-]\d+)\/([+-]\d+)(?: and has (.+?))?|has (.+?))$/.exec(l0) : null;
    if (fr) {
      const cc = cond[fr[1]] ?? (cond18(fr[1]) && `g18:${cond18(fr[1])}`);
      const kw = fr[4] ?? fr[5];
      const kws = kw ? parseKeywordList(kw) : [];
      if (cc && kws) return F('condSelf15', `${String(script.x11?.condSelf15 ?? '')};${cc}|${fr[2] ?? 0}|${fr[3] ?? 0}|${kws.join(',')}`);
      const kq = cc && kw && !kws && !/\b(?:Unattach|attached)\b/.test(kw) ? kwq19(kw) : undefined;
      if (kq) {
        const list = JSON.parse(String(script.x11?.anthG19 ?? '[]')) as unknown[];
        list.push({ sp: 'self', p: Number(fr[2] ?? 0), t: Number(fr[3] ?? 0), kws: kq.kws, g: kq.grants, c: cc });
        return F('anthG19', JSON.stringify(list));
      }
    }
    // Ondata 20: "As long as equipped/enchanted creature is a Human, it gets +1/+0 / has lifelink".
    const eqc = /^As long as (?:equipped|enchanted) (?:creature|permanent)(?: is (?:a |an )?(.+?)|'s (power|toughness) is (greater|less) than its (power|toughness)), (?:it|that creature) (?:gets (?:an additional )?([+-]\d+)\/([+-]\d+)(?:,? and (?:has |gains )?(.+?))?|has (.+?))$/.exec(l0);
    if (eqc && eqc[1] && !/\b(?:it|its|~)\b/.test(eqc[1])) {
      const sp = eqc[1].replace(/ or an? /g, ' or ').replace(/^(Creature|Artifact)\b/, (x) => x.toLowerCase());
      const kw = eqc[7] ?? eqc[8];
      const kws = kw ? parseKeywordList(kw) : [];
      const kq = kw && !kws ? kwq19(kw) ?? kwq20(kw) : undefined;
      if (spec16Ok(sp) && (kws || kq)) {
        const b = (script.equipBonus ??= { power: 0, toughness: 0, keywords: [] });
        (b.cond20 ??= []).push({ sp, power: Number(eqc[5] ?? 0), toughness: Number(eqc[6] ?? 0), keywords: kws ?? kq!.kws, ...(kq?.grants.length && { grant19: kq.grants }) });
        return true;
      }
    }
    // Ondata 20: "During your turn, equipped creature has first strike", "As long as you control a Wizard, enchanted creature gets +1/+1".
    const eqg = /^(During your turn|As long as (.+?)), (?:equipped|enchanted) creature (?:gets ([+-]\d+)\/([+-]\d+)(?:,? and (?:has |gains )?(.+?))?|has (.+?))$/.exec(l0);
    if (eqg) {
      const g = eqg[2] ? cond18(eqg[2]) : 'myTurn18';
      const kw = eqg[5] ?? eqg[6];
      const kws = kw ? parseKeywordList(kw) : [];
      const kq = kw && !kws ? kwq19(kw) ?? kwq20(kw) : undefined;
      if (g && (kws || kq)) {
        const b = (script.equipBonus ??= { power: 0, toughness: 0, keywords: [] });
        (b.cond20 ??= []).push({ sp: '', g20: g, power: Number(eqg[3] ?? 0), toughness: Number(eqg[4] ?? 0), keywords: kws ?? kq!.kws, ...(kq?.grants.length && { grant19: kq.grants }) });
        return true;
      }
    }
    // Ondata 20: "As long as C, ~ gets +N/+N and can't block": la regola come testo concesso.
    const fr2 = !g && !t && !/can attack as though (?:it|he|she) didn't have defender$/.test(l0) ? /^(?:[A-Z][a-z]+(?: [a-z]+)? — )?As long as (.+?), (?:~|it) (?:gets ([+-]\d+)\/([+-]\d+)(?:,| and) )?(?:has ([a-z ,]+?),? and )?((?:can't|can|attacks|must|doesn't|blocks|assigns) .+)$/.exec(l0) : null;
    if (fr2) {
      const cc = cond[fr2[1]] ?? (cond18(fr2[1]) && `g18:${cond18(fr2[1])}`);
      const kws = fr2[4] ? parseKeywordList(fr2[4]) : [];
      if (cc && kws && grantOk19(`~ ${fr2[5]}`)) {
        const list = JSON.parse(String(script.x11?.anthG19 ?? '[]')) as unknown[];
        list.push({ sp: 'self', p: Number(fr2[2] ?? 0), t: Number(fr2[3] ?? 0), kws, g: [`~ ${fr2[5]}`], c: cc });
        return F('anthG19', JSON.stringify(list));
      }
    }
    const hit = g ?? t;
    const c18 = g && !cond[g[5]] ? cond18(g[5]) : undefined;
    const c = g ? cond[g[5]] ?? (c18 && `g18:${c18}`) : t ? 'yourTurn' : undefined;
    if (hit && c) {
      const kw = hit[3] ?? hit[4];
      const kws = kw ? parseKeywordList(kw) : [];
      const kq = kw && !kws && !/\b(?:Unattach|attached)\b/.test(kw) ? kwq19(kw) : undefined;
      if (kq) {
        const list = JSON.parse(String(script.x11?.anthG19 ?? '[]')) as unknown[];
        list.push({ sp: 'self', p: Number(hit[1] ?? 0), t: Number(hit[2] ?? 0), kws: kq.kws, g: kq.grants, c });
        return F('anthG19', JSON.stringify(list));
      }
      if (!kws) return false;
      return F('condSelf15', `${String(script.x11?.condSelf15 ?? '')};${c}|${hit[1] ?? 0}|${hit[2] ?? 0}|${kws.join(',')}`);
    }
  }
  if ((m = /^~ can't (attack or block|attack|block) alone$/.exec(l0))) return F('alone15', m[1]);
  if (/^If damage would be dealt to ~, prevent that damage\. Remove a \+1\/\+1 counter from ~$/.test(l0)) return F('phantom15');
  if ((m = /^Heroic — Whenever you cast a spell that targets ~, (.+)$/.exec(l0))) {
    const e = eff(m[1]);
    return e ? T(trig11('heroic15', e, l0)) : false;
  }
  if ((m = /^Revolt — When ~ enters(?: the battlefield)?, if a permanent you controlled left the battlefield this turn, (.+)$/.exec(l0))) {
    const e = eff(m[1]);
    return e ? T(trig11('etb', e, l0, { gate9: 'revolt15' })) : false;
  }
  if ((m = re(`^Whenever ~ attacks, you may pay ${COST14}\\. If you do, (.+)$`).exec(l0))) {
    const e = eff(m[2].replace(/ on it$/, ' on ~'));
    return e && !e.some(effectNeedsTarget) ? T(trig11('attacks', [C9('mayPay15', { s: m[1], inner: e })], l0)) : false;
  }
  if (/^As an additional cost to cast ~, sacrifice an artifact$/.test(l0)) { script.sacrificeCreature = true; script.sacrificeFilter = 'artifact'; return true; }
  return false;
}

// ————— Ondata 15: le altre facce (carte split, Fuse, Aftermath, avventure, retro delle carte modali) —————

export interface Face15 {
  /** Indice dell'opzione (1, 2, …). */
  face: number;
  card: Card;
  kind: 'split' | 'fuse' | 'aftermath' | 'adventure' | 'back' | 'room';
}

const faceCache15 = new WeakMap<Card, Face15[]>();
function mvOf15(cost: string): number {
  let n = 0;
  for (const m of cost.match(/\{([^}]+)\}/g) ?? []) {
    const k = m.slice(1, -1);
    if (/^\d+$/.test(k)) n += Number(k);
    else if (k !== 'X') n += /^2\//.test(k) ? 2 : 1;
  }
  return n;
}

/** Le facce di una carta che si possono lanciare o giocare oltre a quella frontale. */
export function faceCards15(card: Card): Face15[] {
  const hit = faceCache15.get(card);
  if (hit) return hit;
  const out: Face15[] = [];
  const fs = card.faces ?? [];
  const mk = (i: number, extra: Partial<Card> = {}): Card => {
    const f = fs[i];
    return { ...card, id: `${card.id}:f${i}`, name: f.name, manaCost: f.manaCost, cmc: mvOf15(f.manaCost), typeLine: f.typeLine, oracleText: f.oracleText, faces: undefined, layout: 'normal', power: f.power, toughness: f.toughness, loyalty: f.loyalty, ...(f.colors && { colors: f.colors as Color[] }), ...extra };
  };
  if (fs.length >= 2) {
    if (card.layout === 'split' && !/\bRoom\b/.test(card.typeLine)) {
      const aftermath = /^Aftermath$/m.test(fs[1].oracleText);
      out.push({ face: 1, card: mk(1), kind: aftermath ? 'aftermath' : 'split' });
      if (/^Fuse$/m.test(fs[0].oracleText) && /^Fuse$/m.test(fs[1].oracleText)) {
        const strip = (t: string) => t.split('\n').filter((l) => l.trim() !== 'Fuse').join('\n');
        out.push({ face: 2, kind: 'fuse', card: { ...card, id: `${card.id}:fuse`, name: card.name, manaCost: fs[0].manaCost + fs[1].manaCost, cmc: mvOf15(fs[0].manaCost) + mvOf15(fs[1].manaCost), typeLine: fs[0].typeLine, oracleText: `${strip(fs[0].oracleText)}\n${strip(fs[1].oracleText)}`, faces: undefined, layout: 'normal' } });
      }
    } else if (card.layout === 'split') out.push({ face: 1, card: mk(1), kind: 'room' });
    else if (card.layout === 'adventure') out.push({ face: 1, card: mk(1), kind: 'adventure' });
    else if (card.layout === 'modal_dfc') out.push({ face: 1, card: mk(1), kind: 'back' });
  }
  faceCache15.set(card, out);
  return out;
}

/** Le righe non gestite di tutte le facce giocabili (per la copertura). */
export function allFacesUnsupported15(card: Card): string[] {
  const out = [...scriptFor(card).unsupported];
  for (const f of faceCards15(card)) if (f.kind !== 'fuse') for (const u of scriptFor(f.card).unsupported) if (!out.includes(u)) out.push(u);
  return out;
}

// ————— Ondata 16: forme generali (inneschi, filtri, effetti con bersaglio a parole) —————

/** La carta di cui si sta leggendo il testo (per rileggere una riga senza la sua coda). */
let CUR16: Card | undefined;

/** Filtri dell'ondata 16 per le abilità che guardano altri oggetti. */
export interface Watch16 {
  /** Descrizione a parole della magia o del permanente ("red", "historic", "Spirit or Arcane", "creature with mana value 4 or greater"). */
  spec?: string;
  /** "Whenever you attack with N or more creatures". */
  attackN?: number;
  atkYou21?: boolean;
  self21?: boolean;
  gyWho21?: 'you' | 'opp' | 'any';
  oneOrMore21?: boolean;
  atkEp21?: boolean;
  atkOpp22?: boolean;
  plAtk23?: boolean;
  atkOpp21?: boolean;
  /** Magia che bersaglia questo permanente. */
  targetsMe?: boolean;
  /** Ondata 21: magia con {X}, con una parola chiave, con un'Avventura, che bersaglia un tuo permanente. */
  x21?: boolean;
  kw21?: string;
  eq21?: boolean;
  /** Ondata 23: "your first <spec> spell each turn". */
  firstSp23?: string;
  /** "your first/second instant or sorcery spell each turn". */
  firstIS21?: number;
  adv21?: boolean;
  tm21?: string;
  /** Ondata 23: la magia lanciata bersaglia "who|only|spec" (who any/you/opp/self). */
  tm23?: string;
  /** Prima magia durante il turno di un avversario. */
  firstOppTurn?: boolean;
  /** Ondata 18: solo durante il turno di un avversario / il tuo turno. */
  oppTurn18?: boolean;
  self18?: boolean;
  gate18?: string;
  kicked18?: boolean;
  /** Ondata 20: la magia è del colore scelto. */
  chosenColor20?: boolean;
  /** Ondata 20: N-esima magia del turno; prima volta che guadagni punti vita nel turno. */
  nth20?: number;
  firstGain20?: boolean;
  expend20?: number;
  firstLoss20?: boolean;
  /** Ondata 21: un giocatore riceve danno (chi, da combattimento o no, fonte). */
  from21?: 'hand' | 'exile' | 'nothand';
  pd21?: { who: 'you' | 'opp' | 'any'; combat?: boolean; src?: 'opp' | 'you'; cr?: boolean };
  fromGy20?: boolean;
  /** Bersagliato: chi viene bersagliato, da chi, solo magie, solo la prima volta nel turno. */
  who18?: 'self' | 'ench' | 'yourCreature' | 'yourPerm' | 'anyCreature' | 'youOrPerm';
  by18?: 'opp' | 'you';
  spellOnly18?: boolean;
  first18?: boolean;
  /** Attacca te (o un tuo planeswalker). */
  pw18?: boolean;
  oppAttack18?: boolean;
  myTurn18?: boolean;
}

const SPEC16_WORDS = new Set(['nonwhite', 'nonblue', 'nonblack', 'nonred', 'nongreen', 'white', 'blue', 'black', 'red', 'green', 'multicolored', 'monocolored', 'colorless', 'historic', 'creature', 'noncreature', 'instant', 'sorcery', 'artifact', 'nonartifact', 'enchantment', 'nonenchantment', 'planeswalker', 'land', 'nonland', 'legendary', 'nonlegendary', 'token', 'nontoken', 'permanent', 'kindred', 'battle', 'snow', 'outlaw', 'basic', 'nonbasic', 'modified', 'attacking', 'blocking', 'tapped', 'untapped', 'commander', 'face-down', 'goaded', 'equipped', 'enchanted', 'transformed', 'blocked', 'unblocked', 'double-faced', 'nonbattle', 'suspected', 'colorles', 'stickered', 'chcol23', 'nonsnow', 'nonhistoric', 'nonplaneswalker', 'nonattacking', 'nonblocking', 'nonoutlaw', 'unenchanted', 'uncountered', 'unplussed']);

/** La descrizione a parole è di quelle che il motore sa confrontare? */
export const KW20 = 'flying|trample|deathtouch|defender|reach|first strike|haste|lifelink|menace|vigilance|shadow|horsemanship|fear|intimidate|double strike|indestructible|hexproof|infect|wither|flash|ward|toxic|prowess';
export const SUF20 = new RegExp(` (?:with(?:out)? (?:${KW20})|with (?:(?:a|one or more) )?(?:\\+1/\\+1 |-1/-1 )?counters? on (?:it|them))$`);
export function spec16Ok(s: string): boolean {
  const body = s.replace(/ with (?:mana value|power|toughness) \d+ or (?:greater|less)$/, '').replace(SUF20, '').trim();
  if (!body) return true;
  return body.split(/,? or |, |,? and\/or /).every((alt) => alt.trim().split(' ').every((w) => SPEC16_WORDS.has(w) || /^[A-Z][a-z]+$/.test(w) || /^non-[A-Z][a-z]+$/.test(w)));
}

const cap16 = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const eff16 = (s: string) => parseEffects(cap16(s));

/** Ondata 20: "pay {1} and return a basic land you control to its owner's hand" come costo alternativo. */
function alt20(txt: string): Alt10 | undefined {
  const out: Alt10 = { kind: 'alt', mana: '' };
  const t = { mana: '' } as unknown as ActivatedAbility;
  for (const part of txt.split(/,? and |, /)) {
    let m: RegExpExecArray | null;
    if ((m = /^pay ((?:\{(?:\d+|[WUBRGC]|[WUBRG]\/[WUBRG])\})+)$/.exec(part))) out.mana += m[1];
    else if ((m = /^pay (\d+) life$/.exec(part))) out.life = (out.life ?? 0) + Number(m[1]);
    else if ((m = /^exile an? (white|blue|black|red|green) card from your hand$/.exec(part)) && !out.pitch) out.pitch = ({ white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' } as Record<string, string>)[m[1]];
    else if (!cost17p(t, part.charAt(0).toUpperCase() + part.slice(1))) return undefined;
  }
  if (t.mana || t.energy) return undefined;
  if (t.cost17?.some((c) => !['sac', 'tap', 'bounce', 'exileGrave', 'discard', 'exileYou', 'c29'].includes(c.k))) return undefined;
  if (t.cost17) out.cost20 = t.cost17;
  return out;
}

/** Rilegge un testo come se fosse la carta in esame (stesso tipo): per togliere una coda e riusare il resto. */
export function sub16(text: string, isSpell: boolean): CardScript | undefined {
  const c = CUR16;
  const typeLine = isSpell ? 'Instant' : c ? frontTypeLine(c) : 'Creature';
  const card = { id: `sub16:${typeLine}:${text}`, name: c?.name ?? (wave30() ? 'Zzq' : 'X'), manaCost: c?.manaCost ?? '', cmc: c?.cmc ?? 0, colors: [], colorIdentity: [], keywords: [], layout: 'normal', legality: 'legal', firstReleased: '', typeLine, oracleText: text, power: c?.power, toughness: c?.toughness } as Card;
  // La stessa frase viene riprovata decine di volte dentro la lettura di una carta: se non si legge, non si legge nemmeno dopo.
  const k = DEPTH28 ? `${pass28()}|${card.name}|${CUR29?.name}|${card.id}` : '';
  if (k && NO16.has(k)) return undefined;
  const s = scriptFor(card);
  if (!s.unsupported.length) return s;
  if (k) NO16.add(k);
  return undefined;
}
/** Frasi già provate a vuoto da `sub16` nella lettura in corso (si svuota alla fine di ogni carta). */
const NO16 = new Set<string>();

/** Inneschi scritti in forme generali. */
const HEADS16: [RegExp, (m: RegExpExecArray) => { events: TriggerEvent[]; filter?: TriggerFilter } | undefined][] = [
  [/^When ~ leaves the battlefield$/, () => ({ events: ['leaves16'] })],
  // Ondata 20: altre forme con una descrizione.
  [/^At the beginning of each combat$/, () => ({ events: ['anyCombat20'] })],
  [/^When you unlock this door$/, () => ({ events: ['unlock20'] })],
  [/^Whenever day becomes night or night becomes day$/, () => ({ events: ['dayChange20'] })],
  [/^When(?:ever)? ~ enter$/, () => ({ events: ['etb'] })],
  [/^Whenever ~ enter or attack$/, () => ({ events: ['etb', 'attacks'] })],
  [/^When you cast a spell$/, () => ({ events: ['cast'], filter: { whose: 'you' } })],
  [/^Whenever you scry or surveil$/, () => ({ events: ['scry17', 'surveil17'] })],
  [/^Whenever (a|an) (.+?) player sacrifices (?:a|an) (.+)$/, () => undefined],
  [/^Whenever a player sacrifices (?:a|an) (.+)$/, (m) => (spec16Ok(m[1]) ? { events: ['sacrifice'], filter: { whose: 'any', w16: { spec: m[1] } } } : undefined)],
  [/^Whenever an opponent sacrifices (?:a|an) (.+)$/, (m) => (spec16Ok(m[1]) ? { events: ['sacrifice'], filter: { whose: 'opponent', w16: { spec: m[1] } } } : undefined)],
  [/^Whenever (an opponent|a player) is dealt (noncombat |combat )?damage$/, (m) => ({ events: ['plDealt21'], filter: { whose: 'any', w16: { pd21: { who: m[1] === 'a player' ? 'any' : 'opp', ...(m[2] && { combat: m[2] === 'combat ' }) } } } })],
  [/^Whenever a source (an opponent|you) controls? deals (noncombat |combat )?damage to (you|an opponent)$/, (m) => ({ events: ['plDealt21'], filter: { whose: 'any', w16: { pd21: { who: m[3] === 'you' ? 'you' : 'opp', src: m[1] === 'you' ? 'you' : 'opp', ...(m[2] && { combat: m[2] === 'combat ' }) } } } })],
  [/^Whenever a creature (?:an opponent controls )?deals damage to you$/, () => ({ events: ['plDealt21'], filter: { whose: 'any', w16: { pd21: { who: 'you', cr: true } } } })],
  [/^Whenever a source deals damage to you$/, () => ({ events: ['plDealt21'], filter: { whose: 'any', w16: { pd21: { who: 'you' } } } })],
  [/^Whenever a creature (?:an opponent controls )?deals combat damage to you$/, () => ({ events: ['plDealt21'], filter: { whose: 'any', w16: { pd21: { who: 'you', combat: true, cr: true } } } })],
  [/^Whenever you lose life for the first time each turn$/, () => ({ events: ['loseLife'], filter: { whose: 'you', w16: { firstLoss20: true } } })],
  [/^At end of combat$/, () => ({ events: ['eoc21'] })],
  [/^Whenever an opponent gains life$/, () => ({ events: ['gainLife'], filter: { whose: 'opponent' } })],
  [/^Whenever you cast your (first|second) instant or sorcery spell each turn$/, (m) => ({ events: ['cast'], filter: { whose: 'you', w16: { firstIS21: m[1] === 'first' ? 1 : 2 } } })],
  [/^When ~ enters and when you sacrifice it$/, () => ({ events: ['etb', 'sacSelf21'] })],
  [/^When you cast or cycle ~$/, () => ({ events: ['selfCast15', 'cycled16'] })],
  [/^When you sacrifice (a|an|another) (.+?)$/, (m) => (spec16Ok(m[2]) ? { events: ['sacrifice'], filter: { whose: 'you', ...(m[1] === 'another' && { other: true }), w16: { spec: m[2] } } } : undefined)],
  [/^Whenever (?:your commander|a commander you control) enters or attacks$/, () => ({ events: ['creatureEtb', 'creatureAttacks'], filter: { whose: 'you', w16: { spec: 'commander' } } })],
  [/^Whenever you cast a spell with \{X\} in its mana cost$/, () => ({ events: ['cast'], filter: { whose: 'you', w16: { x21: true } } })],
  [/^Whenever you cast a spell with (cascade|convoke|flashback|delve|improvise|affinity)$/, (m) => ({ events: ['cast'], filter: { whose: 'you', w16: { kw21: m[1] } } })],
  [/^Whenever you cast a creature spell that has an Adventure$/, () => ({ events: ['cast'], filter: { whose: 'you', w16: { spec: 'creature', adv21: true } } })],
  [/^Whenever you cast (?:a|an) (?:(.+?) )?spell that targets (?:a|one or more) (creature|permanent|artifact|creature or planeswalker)s? you control$/, (m) => (!m[1] || spec16Ok(m[1]) ? { events: ['cast'], filter: { whose: 'you', w16: { ...(m[1] && { spec: m[1] }), tm21: m[2] } } } : undefined)],
  [/^Whenever (?:the Ring tempts you|you choose a creature as your Ring-bearer)$/, () => ({ events: ['tempt21'] })],
  [/^When ~ is put into your graveyard from the battlefield$/, () => ({ events: ['dies'] })],
  [/^Whenever (a|another) (nontoken )?creature is put into your graveyard from the battlefield$/, (m) => ({ events: ['creatureDies'], filter: { whose: 'you', other: m[1] === 'another', nontoken: !!m[2] } })],
  [/^Whenever (you cast|a player casts|an opponent casts) (?:a|an) ([a-zA-Z]+(?:, [a-zA-Z]+)+,? or [a-zA-Z]+) spell$/, (m) => { const sp = m[2].replace(/,? or /g, ', ').split(', ').join(' or '); return spec16Ok(sp) ? { events: ['cast'], filter: { whose: m[1] === 'you cast' ? 'you' : m[1] === 'a player casts' ? 'any' : 'opponent', w16: { spec: sp } } } : undefined; }],
  [/^When ~ enters and at the beginning of your upkeep$/, () => ({ events: ['etb', 'upkeep'] })],
  [/^When you sacrifice ~$/, () => ({ events: ['sacSelf21'] })],
  [/^When(?:ever)? ~ attacks?$/, () => ({ events: ['attacks'] })],
  [/^When(?:ever)? ~ deals combat damage to (?:a player or battle|an opponent|a player)$/, () => ({ events: ['combatDamagePlayer'] })],
  [/^Whenever you attack a player$/, () => ({ events: ['youAttack16'], filter: { whose: 'you', w16: {} } })],
  [/^Whenever you're dealt damage$/, () => ({ events: ['plDealt21'], filter: { whose: 'any', w16: { pd21: { who: 'you' } } } })],
  [/^Whenever you lose life$/, () => ({ events: ['loseLife'], filter: { whose: 'you', w16: {} } })],
  [/^Whenever you cast (?:(?:a|an) (.+?) spell|a spell) from (your hand|exile|anywhere other than your hand)$/, (m) => (!m[1] || spec16Ok(m[1]) ? { events: ['cast'], filter: { whose: 'you', w16: { ...(m[1] && { spec: m[1] }), from21: m[2] === 'your hand' ? 'hand' : m[2] === 'exile' ? 'exile' : 'nothand' } } } : undefined)],
  [/^When(?:ever)? another creature enters$/, () => ({ events: ['creatureEtb'], filter: { whose: 'any', other: true } })],
  [/^Whenever you cast a spell from your graveyard$/, () => ({ events: ['cast'], filter: { whose: 'you', w16: { fromGy20: true } } })],
  [/^Whenever you sacrifice ~ or another (.+?)$/, (m) => (spec16Ok(m[1]) ? { events: ['sacSelf21', 'sacrifice'], filter: { whose: 'you', w16: { spec: m[1] } } } : undefined)],
  [/^Whenever you sacrifice (a|an|another) (.+?)$/, (m) => (spec16Ok(m[2]) ? { events: ['sacrifice'], filter: { whose: 'you', ...(m[1] === 'another' && { other: true }), w16: { spec: m[2] } } } : undefined)],
  [/^When(?:ever)? (a|an|another) (.+?) you control leaves the battlefield$/, (m) => (spec16Ok(m[2]) ? { events: ['permLeaves20'], filter: { whose: 'you', ...(m[1] === 'another' && { other: true }), w16: { spec: m[2] } } } : undefined)],
  [/^When(?:ever)? enchanted (?:creature|permanent|land|artifact|enchantment|planeswalker) leaves the battlefield$/, () => ({ events: ['enchLeaves20'] })],
  // Ondata 23: "Whenever a <X> [you control|an opponent controls] becomes tapped", "Whenever another creature leaves the battlefield".
  [/^Whenever (you|an opponent|a player) creates? (a|an|one or more) ?(.*?) tokens?$/, (m) => { const sp = m[3] ? (sing23(m[3]) ?? m[3]) : 'permanent'; const sp2 = /^(?:creature|artifact|enchantment|land|permanent|nontoken|[a-z]+ creature)$/.test(sp) || spec16Ok(sp) ? sp : spec16Ok(`${sp} permanent`) ? sp : undefined; return sp2 && spec16Ok(sp2) ? { events: ['tokCreate23'], filter: { whose: m[1] === 'you' ? 'you' : m[1] === 'a player' ? 'any' : 'opponent', w16: { spec: sp2 }, ...(m[2] === 'one or more' && { batch23: true }) } } : undefined; }],
  [/^Whenever (you play|a player plays|an opponent plays) (?:a|an) (land|nonbasic land|basic land|[A-Z][a-z]+)$/, (m) => (spec16Ok(m[2]) ? { events: ['playLand23'], filter: { whose: m[1] === 'you play' ? 'you' : m[1] === 'a player plays' ? 'any' : 'opponent', w16: { spec: m[2] } } } : undefined)],
  [/^Whenever (you|a player|an opponent) taps? (?:a|an) (.+?) for mana$/, (m) => (spec16Ok(m[2]) ? { events: ['tapMana23'], filter: { whose: m[1] === 'you' ? 'you' : m[1] === 'a player' ? 'any' : 'opponent', w16: { spec: m[2] } } } : undefined)],
  [/^Whenever (a|an|another) (.+?)(?: (you control|an opponent controls))? becomes tapped$/, (m) => { const sp = m[2].replace(/ you control$/, ''); return spec16Ok(sp) ? { events: ['permTapped23'], filter: { whose: m[3] === 'you control' ? 'you' : m[3] ? 'opponent' : 'any', ...(m[1] === 'another' && { other: true }), w16: { spec: sp } } } : undefined; }],
  [/^When(?:ever)? (a|an|another) (creature|permanent|artifact|enchantment|nontoken creature|land) leaves the battlefield$/, (m) => ({ events: ['permLeaves20'], filter: { whose: 'any', ...(m[1] === 'another' && { other: true }), w16: { spec: m[2] } } })],
  [/^Whenever you expend (\d+)$/, (m) => ({ events: ['expend20'], filter: { whose: 'you', w16: { expend20: Number(m[1]) } } })],
  [/^When(?:ever)? ~ enters or transforms into ~$/, () => ({ events: ['etb', 'xform20'] })],
  [/^Whenever ~ attacks a player$/, () => ({ events: ['attacks'] })],
  [/^Whenever ~ and at least (two|three) other creatures attack$/, (m) => ({ events: ['youAttack16'], filter: { whose: 'you', w16: { gate18: 'batt20', attackN: m[1] === 'two' ? 3 : 4 } } })],
  [/^Whenever (you cast your|a player casts their|an opponent casts their) (second|third|fourth|fifth) spell each turn$/, (m) => ({ events: ['cast'], filter: { whose: m[1] === 'you cast your' ? 'you' : m[1] === 'a player casts their' ? 'any' : 'opponent', w16: { nth20: { second: 2, third: 3, fourth: 4, fifth: 5 }[m[2]]! } } })],
  [/^Whenever you gain life for the first time each turn$/, () => ({ events: ['gainLife'], filter: { whose: 'you', w16: { firstGain20: true } } })],
  [/^(?:Eerie — )?Whenever an enchantment you control enters and whenever you fully unlock a Room$/, () => ({ events: ['permEtb', 'fullUnlock20'], filter: { whose: 'you', w16: { spec: 'enchantment' } } })],
  [/^Whenever (?:enchanted|equipped) creature deals damage$/, () => ({ events: ['enchDmg20'] })],
  [/^Whenever (?:enchanted|equipped) creature deals damage to (?:a player|an opponent)$/, () => ({ events: ['enchDmgP22'] })],
  [/^Whenever (?:enchanted|equipped) creature deals combat damage$/, () => ({ events: ['enchCDmg20'] })],
  [/^When(?:ever)? (?:enchanted|equipped) (?:creature|land|permanent|artifact) becomes tapped$/, () => ({ events: ['enchTapped20'] })],
  [/^At the beginning of your draw step$/, () => ({ events: ['yourDraw20'] })],
  [/^Whenever (you cast|a player casts|an opponent casts) (?:a|an) (.+?) spell with (mana value|power|toughness) (\d+) or (greater|less)$/, (m) => (spec16Ok(m[2]) ? { events: ['cast'], filter: { whose: m[1] === 'you cast' ? 'you' : m[1] === 'a player casts' ? 'any' : 'opponent', w16: { spec: `${m[2]} with ${m[3]} ${m[4]} or ${m[5]}` } } } : undefined)],
  [/^Whenever (you cast|a player casts|an opponent casts) (?:a|an) ?(.*?) spell of the chosen color$/, (m) => (!m[2] || spec16Ok(m[2]) ? { events: ['cast'], filter: { whose: m[1] === 'you cast' ? 'you' : m[1] === 'a player casts' ? 'any' : 'opponent', w16: { ...(m[2] && { spec: m[2] }), chosenColor20: true } } } : undefined)],
  [/^Whenever (a|an|another) (.+?)(?: (an opponent controls))? deals combat damage to (a player|an opponent|one of your opponents)$/, (m) => (!/ you control$/.test(m[2]) && spec16Ok(m[2]) && !/~/.test(m[2]) ? { events: ['creatureCombatDamage'], filter: { whose: m[3] ? 'opponent' : 'any', ...(m[1] === 'another' && { other: true }), ...(m[4] !== 'a player' && { hitsOpp: true }), w16: { spec: m[2] } } } : undefined)],
  [/^Whenever (a|an|another) (.+?) you control deals combat damage to a player$/, (m) => (spec16Ok(m[2]) && !/~/.test(m[2]) ? { events: ['creatureCombatDamage'], filter: { whose: 'you', ...(m[1] === 'another' && { other: true }), w16: { spec: m[2] } } } : undefined)],
  [/^Whenever (a|an|another) (.+?) attacks$/, (m) => (spec16Ok(m[2]) && !/~|\b(?:you|opponent|player)\b/.test(m[2]) && /creature|^[A-Z]/.test(m[2]) ? { events: ['creatureAttacks'], filter: { whose: 'any', ...(m[1] === 'another' && { other: true }), w16: { spec: m[2] } } } : undefined)],
  [/^Whenever you commit a crime$/, () => ({ events: ['crime18'] })],
  [/^At the beginning of each player's draw step$/, () => ({ events: ['eachDrawStep'] })],
  [/^At the beginning of combat on each player's turn$/, () => ({ events: ['anyCombat20'] })],
  [/^At the beginning of combat on each opponent's turn$/, () => ({ events: ['oppCombat21'] })],
  [/^At the beginning of each (?:opponent's|other player's) draw step$/, () => ({ events: ['oppDraw21'] })],
  [/^At the beginning of (?:each of )?your (?:postcombat|second) main phases?$/, () => ({ events: ['main2_21'] })],
  [/^At the beginning of each of your main phases$/, () => ({ events: ['firstMain', 'main2_21'] })],
  [/^At the beginning of each postcombat main phase$/, () => ({ events: ['anyMain2_21'] })],
  [/^At the beginning of each player's (?:first|precombat) main phase$/, () => ({ events: ['anyMain1_21'] })],
  [/^At the beginning of the upkeep of enchanted (?:creature|permanent|land|artifact|enchantment)'s controller$/, () => ({ events: ['enchCtlUp21'] })],
  [/^At the beginning of the end step of enchanted (?:creature|permanent|land|artifact)'s controller$/, () => ({ events: ['enchCtlEnd21'] })],
  [/^At the beginning of the draw step of enchanted (?:creature|permanent|land|artifact)'s controller$/, () => ({ events: ['enchCtlDraw21'] })],
  [/^At the beginning of enchanted (?:player|opponent)'s end step$/, () => ({ events: ['epEnd21'] })],
  [/^At the beginning of enchanted player's draw step$/, () => ({ events: ['epDraw21'] })],
  [/^At the beginning of the monarch's end step$/, () => ({ events: ['monEnd21'] })],
  [/^Whenever ~ deals combat damage to a player or planeswalker$/, () => ({ events: ['combatDamagePlayer', 'dmgPw18'] })],
  [/^Whenever you cast a kicked spell$/, () => ({ events: ['cast'], filter: { whose: 'you', w16: { kicked18: true } } })],
  [/^Whenever ~ connives$/, () => ({ events: ['connives24'] })],
  [/^Whenever (a|another) (.+?) you control connives$/, (m) => (spec16Ok(m[2]) ? { events: ['connives24'], filter: { whose: 'you', ...(m[1] === 'another' && { other: true }), w16: { spec: m[2] } } } : undefined)],
  [/^Whenever (a|another) (.+?) you control explores$/, (m) => (spec16Ok(m[2]) ? { events: ['explores18'], filter: { whose: 'you', ...(m[1] === 'another' && { other: true }), w16: { spec: m[2] } } } : undefined)],
  [/^Whenever (a|another) ((?:nontoken )?(?:creature|Detective|Assassin|Beast|Elf|Warrior|Soldier|Wizard)) (you control )?is turned face up$/, (m) => ({ events: ['anyFaceUp18'], filter: { whose: m[3] ? 'you' : 'any', ...(m[1] === 'another' && { other: true }), w16: { spec: m[2] } } })],
  [/^Whenever a permanent (?:you control )?is turned face up$/, (m) => ({ events: ['anyFaceUp18'], filter: { whose: /you control/.test(m[0]) ? 'you' : 'any', w16: {} } })],
  [/^Whenever (a|another) (.+?) (?:(you control) )?blocks$/, (m) => (spec16Ok(m[2]) && !/~/.test(m[2]) ? { events: ['anyBlocks18'], filter: { whose: m[3] ? 'you' : 'any', ...(m[1] === 'another' && { other: true }), w16: { spec: m[2] } } } : undefined)],
  [/^Whenever an opponent draws their second card each turn$/, () => ({ events: ['draw'], filter: { whose: 'opponent', nth11: 2 } })],
  [/^Whenever enchanted creature attacks or blocks$/, () => ({ events: ['enchantedAttacks', 'enchBlocks18'] })],
  [/^Whenever enchanted creature blocks$/, () => ({ events: ['enchBlocks18'] })],
  [/^When(?:ever)? enchanted creature is dealt damage$/, () => ({ events: ['enchDealt18'] })],
  [/^Whenever you cycle another card$/, () => ({ events: ['cycleAny16'], filter: { whose: 'you', other: true, w16: {} } })],
  [/^Whenever ~ deals damage to a creature$/, () => ({ events: ['dmgAnyCr18'], filter: { whose: 'any', w16: {} } })],
  // Ondata 26: "Whenever another creature dealt damage this turn by a Spider you controlled dies" (Shelob, Child of Ungoliant).
  [/^Whenever another creature dealt damage this turn by (?:a|an) (.+?) you controlled dies$/, (m) => (spec16Ok(m[1]) ? { events: ['dmgByDies26'], filter: { whose: 'any', w16: { spec: m[1] } } } : undefined)],
  // Ondata 26: "Whenever an Archer you control deals damage to a creature" (Ohabi Caleria).
  [/^Whenever (?:a|an) (.+?) you control deals damage to a creature$/, (m) => (spec16Ok(m[1]) ? { events: ['yourDmgCr26'], filter: { whose: 'you', w16: { spec: m[1] } } } : undefined)],
  [/^Whenever ~ deals damage to (?:a|an) ([A-Z][a-z]+(?: or [A-Z][a-z]+)?|creature with [a-z ]+)$/, (m) => (spec16Ok(m[1]) ? { events: ['dmgAnyCr18'], filter: { whose: 'any', w16: { spec: m[1] } } } : undefined)],
  [/^When(?:ever)? (a|an|another) (.+?) you control (dies|leaves the battlefield)$/, (m) => (spec16Ok(m[2]) && m[3] === 'dies' ? { events: ['permDies'], filter: { whose: 'you', ...(m[1] === 'another' && { other: true }), w16: { spec: m[2] } } } : undefined)],
  [/^Whenever you complete a dungeon$/, () => ({ events: ['dungeonDone18'] })],
  [/^Whenever ~ attacks and isn't blocked$/, () => ({ events: ['unblocked18'] })],
  [/^Whenever one or more creatures an opponent controls attack you and aren't blocked$/, () => ({ events: ['unblkYou23'] })],
  [/^When(?:ever)? ~ becomes plotted$/, () => ({ events: ['plotted23'] })],
  [/^When(?:ever)? ~ phases in$/, () => ({ events: ['phaseIn23'] })],
  [/^When ~ blocks$/, () => ({ events: ['blocks15'] })],
  [/^When you cycle ~ and when ~ dies$/, () => ({ events: ['cycled16', 'dies'] })],
  [/^Whenever enchanted creature deals combat damage to a player$/, () => ({ events: ['equippedCombatDamage'] })],
  [/^When (a|an|another) (.+?) you control enters$/, (m) => (spec16Ok(m[2]) ? { events: ['permEtb'], filter: { whose: 'you', ...(m[1] === 'another' && { other: true }), w16: { spec: m[2] } } } : undefined)],
  [/^When (you cast|a player casts|an opponent casts) (?:a|an) (.+?) spell$/, (m) => (spec16Ok(m[2]) ? { events: ['cast'], filter: { whose: m[1] === 'you cast' ? 'you' : m[1] === 'a player casts' ? 'any' : 'opponent', w16: { spec: m[2] } } } : undefined)],
  [/^Whenever you attack while (.+)$/, (m) => { const g = cond18(m[1]); return g ? { events: ['youAttack16'], filter: { whose: 'you', w16: { gate18: g } } } : undefined; }],
  [/^Whenever (?:a|an) (.+?) you control becomes blocked$/, (m) => (spec16Ok(m[1]) ? { events: ['yourBlocked18'], filter: { whose: 'you', w16: { spec: m[1] } } } : undefined)],
  [/^Whenever (?:a|an) ([A-Z][a-z]+|creature) becomes blocked$/, (m) => (spec16Ok(m[1]) ? { events: ['yourBlocked18'], filter: { whose: 'any', w16: { spec: m[1] } } } : undefined)],
  [/^When(?:ever)? (~|enchanted creature|equipped creature|a creature you control|a permanent you control|a creature|you or a permanent you control) becomes the target of a (spell or ability|spell)(?: (an opponent controls|you control))?( for the first time each turn)?$/, (m) => {
    const who = ({ '~': 'self', 'enchanted creature': 'ench', 'equipped creature': 'ench', 'a creature you control': 'yourCreature', 'a permanent you control': 'yourPerm', 'a creature': 'anyCreature', 'you or a permanent you control': 'youOrPerm' } as const)[m[1] as '~'];
    return { events: ['targeted18'], filter: { whose: 'any', w16: { who18: who, ...(m[3] && { by18: m[3] === 'you control' ? 'you' : 'opp' }), ...(m[2] === 'spell' && { spellOnly18: true }), ...(m[4] && { first18: true }) } } };
  }],
  // Ondata 23: "Whenever a Dragon you control becomes the target of a spell or ability an opponent controls".
  [/^When(?:ever)? (?:a|an|another) (.+?) you control becomes the target of a (spell or ability|spell)(?: (an opponent controls|you control))?( for the first time each turn)?$/, (m) => {
    if (/^(?:creature|permanent)$/.test(m[1]) || !spec16Ok(m[1])) return undefined;
    return { events: ['targeted18'], filter: { whose: 'any', w16: { who18: 'yourPerm', spec: m[1], ...(m[3] && { by18: m[3] === 'you control' ? 'you' : 'opp' }), ...(m[2] === 'spell' && { spellOnly18: true }), ...(m[4] && { first18: true }) } } };
  }],
  [/^When(?:ever)? you draw your third card (?:in a|each) turn$/, () => ({ events: ['draw'], filter: { whose: 'you', nth11: 3 } })],
  [/^Whenever (?:a|an) (.+?) attacks you( or a planeswalker you control)?$/, (m) => (spec16Ok(m[1].replace(/ with(?:out)? (flying)$/, '')) ? { events: ['attacksYou18'], filter: { whose: 'opponent', w16: { spec: m[1], ...(m[2] && { pw18: true }) } } } : undefined)],
  [/^Whenever a player attacks one of your opponents$/, () => ({ events: ['atkEach22'], filter: { whose: 'any', w16: { atkOpp22: true, plAtk23: true } } })],
  [/^Whenever (?:a|an) (creature|[A-Z][a-z]+)(?: an opponent controls)? attacks (enchanted player|one of your opponents|an opponent)( or a planeswalker (?:they|that player) controls?)?$/, (m) => (m[1] === 'creature' || spec16Ok(m[1]) ? { events: ['atkEach22'], filter: { whose: / an opponent controls /.test(m[0]) ? 'opponent' : 'any', w16: { ...(m[2] === 'enchanted player' ? { atkEp21: true } : { atkOpp22: true }), ...(m[1] !== 'creature' && { spec: m[1] }) } } } : undefined)],
  [/^Whenever (?:a player|an opponent) attacks you( or a planeswalker you control| and\/or one or more planeswalkers you control)?$/, (m) => ({ events: ['attacksYou18'], filter: { whose: 'opponent', w16: { oppAttack18: true, ...(m[1] && { pw18: true }) } } })],
  [/^At the beginning of (?:each|the|each player's) end step$/, () => ({ events: ['eachEnd18'] })],
  [/^At the beginning of each opponent's end step$/, () => ({ events: ['oppEnd18'] })],
  [/^Whenever (?:one or more (?:(.+?) )?cards leave|a card leaves) your graveyard( during your turn)?$/, (m) => {
    const sp = (m[1] ?? '').replace(/ and\/or /g, ' or ');
    if (sp && !spec16Ok(sp)) return undefined;
    return { events: ['graveLeave18'], ...((sp || m[2]) && { filter: { whose: 'you', w16: { ...(sp && { spec: sp }), ...(m[2] && { myTurn18: true }) } } }) };
  }],
  [/^Whenever ~ attacks alone$/, () => ({ events: ['alone16'], filter: { whose: 'you', w16: { self18: true } } })],
  [/^Whenever (?:a|an) (.+?) you control attacks alone$/, (m) => (spec16Ok(m[1]) ? { events: ['alone16'], filter: { whose: 'you', w16: { spec: m[1] } } } : undefined)],
  [/^Whenever (?:a|an|another) (.+?) you control with (power|toughness|mana value) (\d+) or (greater|less) (enters|dies)$/, (m) => (spec16Ok(m[1]) ? { events: [m[5] === 'enters' ? 'permEtb' : 'permDies'], filter: { whose: 'you', ...(/^Whenever another/.test(m.input) && { other: true }), w16: { spec: `${m[1]} with ${m[2]} ${m[3]} or ${m[4]}` } } } : undefined)],
  [/^Whenever (you cast|a player casts|an opponent casts) a spell$/, (m) => ({ events: ['cast'], filter: { whose: m[1] === 'you cast' ? 'you' : m[1] === 'a player casts' ? 'any' : 'opponent', w16: {} } })],
  [/^Whenever (you cast|a player casts) (?:a|an) ?(.*?) spell during (an opponent's|your) turn$/, (m) => (spec16Ok(m[2]) ? { events: ['cast'], filter: { whose: m[1] === 'you cast' ? 'you' : 'any', w16: { ...(m[2] && { spec: m[2] }), ...(m[3] === 'your' ? { myTurn18: true } : { oppTurn18: true }) } } } : undefined)],
  [/^Whenever (~ or )?(a|an|another) (.+?) you control with ([a-z ]+?) enters$/, (m) => (spec16Ok(`${m[3]} with ${m[4]}`) ? { events: m[1] ? ['etb', 'permEtb'] : ['permEtb'], filter: { whose: 'you', ...(m[2] === 'another' && { other: true }), w16: { spec: `${m[3]} with ${m[4]}` } } } : undefined)],
  [/^When ~ enters or leaves the battlefield$/, () => ({ events: ['etb', 'leaves16'] })],
  [/^Whenever ~ attacks or blocks$/, () => ({ events: ['attacks', 'blocks15'] })],
  [/^Whenever ~ blocks or becomes blocked$/, () => ({ events: ['blocks15', 'blocked15'] })],
  [/^Whenever ~ becomes blocked$/, () => ({ events: ['blocked15'] })],
  [/^Whenever ~ blocks$/, () => ({ events: ['blocks15'] })],
  [/^Whenever ~ is dealt damage$/, () => ({ events: ['dealt16'] })],
  [/^Whenever a source deals damage to ~$/, () => ({ events: ['dealt16'] })],
  [/^Whenever ~ is dealt combat damage$/, () => ({ events: ['dealtC21'] })],
  [/^When(?:ever)? equipped creature is dealt damage$/, () => ({ events: ['eqDealt21'] })],
  [/^Whenever ~ deals damage to an opponent$/, () => ({ events: ['dmgOpp16'] })],
  [/^Whenever ~ deals damage to a player$/, () => ({ events: ['dmgPlayer16'] })],
  [/^Whenever ~ deals damage$/, () => ({ events: ['dmgAny16'] })],
  [/^Whenever ~ deals combat damage$/, () => ({ events: ['dmgCombat16'] })],
  [/^Whenever ~ becomes tapped$/, () => ({ events: ['becomesTapped'] })],
  [/^(?:Inspired — )?Whenever ~ becomes untapped$/, () => ({ events: ['untapSelf21'] })],
  [/^When you cycle ~$/, () => ({ events: ['cycled16'] })],
  [/^When you cycle or discard ~$/, () => ({ events: ['cycled16', 'selfDisc21'] })],
  [/^When you discard ~$/, () => ({ events: ['selfDisc21'] })],
  [/^When(?:ever)? ~ is put into a graveyard from anywhere$/, () => ({ events: ['gyEnter21'], filter: { whose: 'any', w16: { self21: true } } })],
  [/^Whenever (a|an|one or more) (.+?) (?:is|are) put into (your|an opponent's|a) graveyard from anywhere$/, (m) => {
    const sp = m[2].replace(/ cards?$/, '').replace(/s$/, '');
    if (sp !== 'card' && sp !== '' && !spec16Ok(sp)) return undefined;
    return { events: ['gyEnter21'], filter: { whose: 'any', w16: { ...(sp && sp !== 'card' && { spec: sp }), gyWho21: m[3] === 'your' ? 'you' : m[3] === 'a' ? 'any' : 'opp', ...(m[1] === 'one or more' && { oneOrMore21: true }) } } };
  }],
  [/^When a spell or ability an opponent controls causes you to discard ~$/, () => ({ events: ['oppDisc21'] })],
  [/^Whenever ~ evolves$/, () => ({ events: ['evolves21'] })],
  [/^Whenever you get one or more \{E\}$/, () => ({ events: ['energy21'] })],
  [/^When ~ dies and when you discard ~$/, () => ({ events: ['dies', 'selfDisc21'] })],
  [/^Whenever enchanted creature becomes blocked$/, () => ({ events: ['enchBlocked21'] })],
  [/^Whenever enchanted creature blocks or becomes blocked$/, () => ({ events: ['enchBlocks18', 'enchBlocked21'] })],
  [/^Whenever equipped creature attacks alone$/, () => ({ events: ['alone16'], filter: { whose: 'you', w16: { eq21: true } } })],
  [/^Whenever one or more \+1\/\+1 counters are put on ~$/, () => ({ events: ['counters16'] })],
  [/^Whenever a \+1\/\+1 counter is put on ~$/, () => ({ events: ['counters16'] })],
  [/^When(?:ever)? ~ is turned face up$/, () => ({ events: ['faceUp16'] })],
  [/^When(?:ever)? ~ enters or is turned face up$/, () => ({ events: ['etb', 'faceUp16'] })],
  [/^When ~ attacks or blocks$/, () => ({ events: ['attacks', 'blocks15'] })],
  [/^Whenever you scry$/, () => ({ events: ['scry17'] })],
  [/^Whenever you surveil$/, () => ({ events: ['surveil17'] })],
  [/^Whenever you scry or surveil$/, () => ({ events: ['scry17', 'surveil17'] })],
  [/^Whenever ~ becomes blocked by (?:a|an) (.+)$/, (m) => { const sp = m[1].replace(/^creature$/, '').replace(/ creature$/, ' creature'); return spec16Ok(sp.replace(/^non-([A-Z]\w+) /, '')) ? { events: ['blockedBy17'], filter: { whose: 'any', w16: { spec: sp } } } : undefined; }],
  [/^Whenever ~ becomes unattached from a permanent$/, () => ({ events: ['unatt22'] })],
  [/^Whenever ~ becomes attached to a creature$/, () => ({ events: ['att22'] })],
  [/^Whenever an Aura becomes attached to ~$/, () => ({ events: ['auraAtt22'] })],
  [/^Whenever ~ blocks (?:a|an) (.+)$/, (m) => (spec16Ok(m[1].replace(/ with (flying|trample|first strike|reach)$/, '')) ? { events: ['blocksCr17'], filter: { whose: 'any', w16: { spec: m[1] } } } : undefined)],
  [/^Whenever ~ blocks or becomes blocked by (?:a|an) (.+)$/, (m) => { const sp = m[1]; return spec16Ok(sp.replace(/^non-([A-Z]\w+) /, '')) ? { events: ['blockedBy17', 'blocksCr17'], filter: { whose: 'any', w16: { spec: sp } } } : undefined; }],
  [/^Whenever ~ deals combat damage to a creature$/, () => ({ events: ['dmgCreature17'], filter: { whose: 'any', w16: {} } })],
  [/^Whenever ~ or another (.+?) you control enters$/, (m) => (spec16Ok(m[1]) ? { events: ['permEtb'], filter: { whose: 'you', w16: { spec: m[1] } } } : undefined)],
  // Ondata 23: "Whenever ~ and/or one or more other Vampires you control enter" (una volta per gruppo).
  [/^Whenever ~ and\/or one or more other (creatures|[A-Z][a-z]+s|[a-z]+ creatures) you control enter$/, (m) => { const sp = m[1].replace(/s$/, ''); return spec16Ok(sp) ? { events: ['permEtb'], filter: { whose: 'you', w16: { spec: sp }, batch23: true } } : undefined; }],
  [/^Whenever (you|a player|an opponent) activates? an ability(?: of (?:a|an) (.+?))?(?: that isn't a mana ability)?$/, (m) => {
    const sp = m[2]?.replace(/ (?:they|you) control$/, '');
    if (sp && sp !== 'permanent' && !spec16Ok(sp)) return undefined;
    return { events: ['actAb23'], filter: { whose: m[1] === 'you' ? 'you' : m[1] === 'a player' ? 'any' : 'opponent', w16: { ...(sp && sp !== 'permanent' && { spec: sp }) } } };
  }],
  [/^When(?:ever)? ~ becomes crewed(?: for the first time each turn)?$/, () => ({ events: ['crewed23'] })],
  [/^Whenever (?:a|another) (permanent|creature|[A-Z][a-z]+) you control transforms(?: into a (?:creature|[A-Z][a-z]+))?$/, (m) => (m[1] === 'permanent' || spec16Ok(m[1]) ? { events: ['xformAny23'], filter: { whose: 'you', ...(/another/.test(m[0]) && { other: true }), w16: { ...(m[1] !== 'permanent' && { spec: m[1] }) } } } : undefined)],
  [/^Whenever you gain or lose life$/, () => ({ events: ['gainLife', 'loseLife'], filter: { whose: 'you', w16: {} } })],
  [/^Whenever (a|an|another) (.+?) you control attacks$/, (m) => (spec16Ok(m[2]) ? { events: ['creatureAttacks'], filter: { whose: 'you', ...(m[1] === 'another' && { other: true }), w16: { spec: m[2] } } } : undefined)],
  [/^When enchanted creature dies$/, () => ({ events: ['enchDies16'] })],
  [/^When enchanted creature is put into a graveyard$/, () => ({ events: ['enchDies16'] })],
  [/^When equipped creature dies$/, () => ({ events: ['equippedDies'] })],
  [/^At the beginning of the upkeep of enchanted creature's controller$/, () => ({ events: ['enchUpkeep16'] })],
  [/^At the beginning of each player's upkeep$/, () => ({ events: ['eachUpkeep'] })],
  [/^At the beginning of each upkeep$/, () => ({ events: ['eachUpkeep'] })],
  [/^At the beginning of combat on your turn$/, () => ({ events: ['beginCombat'] })],
  [/^Whenever you attack$/, () => ({ events: ['youAttack16'], filter: { whose: 'you', w16: {} } })],
  [/^Whenever you put (?:a|one or more) \+1\/\+1 counters? on ~$/, () => ({ events: ['counters16'] })],
  [/^Whenever (?:you put (?:a|one or more) \+1\/\+1 counters? on (a|an|another|one or more) (.+?)|one or more \+1\/\+1 counters are put on (a|an|another|one or more) (.+?))$/, (m) => {
    const q = m[1] ?? m[3];
    const sp0 = (m[2] ?? m[4]).replace(/ you control$/, '');
    const sp = sp0.replace(/^(creatures|[A-Z][a-z]+s)$/, (x) => (x === 'creatures' ? 'creature' : x.slice(0, -1)));
    if (sp !== 'creature' && !spec16Ok(sp)) return undefined;
    return { events: ['ctrOn21'], filter: { whose: 'you', ...(q === 'another' && { other: true }), w16: { ...(sp !== 'creature' && { spec: sp }) } } };
  }],
  // Ondata 23: segnalini di qualsiasi tipo.
  [/^Whenever (?:you put (?:a|one or more) counters? on (a|an|another) (.+?) you control|(?:a|one or more) counters? (?:is|are) put on (a|an|another) (.+?) you control)$/, (m) => {
    const q = m[1] ?? m[3];
    const sp = m[2] ?? m[4];
    if (sp !== 'creature' && !spec16Ok(sp)) return undefined;
    return { events: ['ctrAny23'], filter: { whose: 'you', ...(q === 'another' && { other: true }), w16: { ...(sp !== 'creature' && { spec: sp }) } } };
  }],
  [/^Whenever (?:you put )?(?:a|one or more) counters? (?:is |are )?(?:put )?on ~$/, () => ({ events: ['ctrSelf23'] })],
  [/^Whenever (?:one|two|three|four) or more (creatures|[A-Z][a-z]+s) attack( you)?$/, (m) => ({ events: ['anyAttack21'], filter: { whose: 'any', w16: { attackN: NUM[m[0].split(' ')[1]] ?? 1, ...(m[1] !== 'creatures' && { spec: m[1].slice(0, -1) }), ...(m[2] && { atkYou21: true }) } } })],
  [/^Whenever enchanted player is attacked$/, () => ({ events: ['anyAttack21'], filter: { whose: 'any', w16: { atkEp21: true } } })],
  [/^Whenever a player attacks enchanted player with (one|two|three) or more creatures$/, (m) => ({ events: ['anyAttack21'], filter: { whose: 'any', w16: { atkEp21: true, attackN: NUM[m[1]] } } })],
  [/^Whenever (?:a player|an opponent) attacks$/, (m) => ({ events: ['anyAttack21'], filter: { whose: 'any', w16: { ...(/opponent/.test(m[0]) && { atkOpp21: true }) } } })],
  [new RegExp(`^Whenever you attack with ${NUM_RE} or more creatures$`), (m) => ({ events: ['youAttack16'], filter: { whose: 'you', w16: { attackN: num(m[1]) } } })],
  [new RegExp(`^Whenever you attack with ${NUM_RE} or more (.+)$`), (m) => { const sp = sing23(m[2]); return sp && spec16Ok(sp) ? { events: ['youAttack16'], filter: { whose: 'you', w16: { attackN: num(m[1]), spec: sp } } } : undefined; }],
  [new RegExp(`^Whenever you attack with ${NUM_RE} or more ([a-zA-Z]+) creatures$`), (m) => (spec16Ok(`${m[2]} creature`) ? { events: ['youAttack16'], filter: { whose: 'you', w16: { attackN: num(m[1]), spec: `${m[2]} creature` } } } : undefined)],
  [new RegExp(`^Whenever ${NUM_RE} or more creatures you control attack$`), (m) => ({ events: ['youAttack16'], filter: { whose: 'you', w16: { attackN: num(m[1]) } } })],
  [/^Whenever a creature you control attacks alone$/, () => ({ events: ['alone16'], filter: { whose: 'you', w16: {} } })],
  [/^Whenever you draw your second card each turn$/, () => ({ events: ['draw'], filter: { whose: 'you', nth11: 2 } })],
  [/^Whenever you cycle or discard (?:a|another) card$/, () => ({ events: ['discard16'], filter: { whose: 'you', w16: {} } })],
  [/^Whenever you discard (?:a|one or more) cards?$/, () => ({ events: ['discard16'], filter: { whose: 'you', w16: {} } })],
  [/^Whenever an opponent discards a card$/, () => ({ events: ['discard16'], filter: { whose: 'opponent', w16: {} } })],
  [/^Whenever you proliferate$/, () => ({ events: ['prolif22'] })],
  [/^Whenever (?:a|another) (.+?) (you control |an opponent controls )?is dealt damage$/, (m) => (spec16Ok(m[1]) && /creature|[A-Z]/.test(m[1]) ? { events: ['crDealt22'], filter: { whose: m[2] ? (m[2].startsWith('you') ? 'you' : 'opponent') : 'any', ...(/^Whenever another/.test(m.input) && { other: true }), w16: { spec: m[1] } } } : undefined)],
  [/^Whenever you roll (?:one or more dice|a die)$/, () => ({ events: ['roll22'] })],
  [/^Whenever (you|an opponent|a player) discards? (?:a|an|one or more) (.+?) cards?$/, (m) => (spec16Ok(m[2]) ? { events: ['discard16'], filter: { whose: m[1] === 'you' ? 'you' : m[1] === 'a player' ? 'any' : 'opponent', w16: { spec: m[2] } } } : undefined)],
  [/^Whenever one or more players discard one or more cards$/, () => ({ events: ['discard16'], filter: { whose: 'any', w16: {} } })],
  [/^Whenever a player discards a card$/, () => ({ events: ['discard16'], filter: { whose: 'any', w16: {} } })],
  [/^Whenever you cycle a card$/, () => ({ events: ['cycleAny16'], filter: { whose: 'you', w16: {} } })],
  [/^Whenever a player cycles a card$/, () => ({ events: ['cycleAny16'], filter: { whose: 'any', w16: {} } })],
  [/^Whenever you cast your second spell each turn$/, () => ({ events: ['cast'], filter: { whose: 'you', second: true } })],
  [/^Whenever (you cast your|an opponent casts their|a player casts their|each opponent casts their) first (.+?) spell each turn$/, (m) => { const sp = sing23(m[2]) ?? m[2]; return spec16Ok(sp) ? { events: ['cast'], filter: { whose: m[1].startsWith('you') ? 'you' : /opponent/.test(m[1]) ? 'opponent' : 'any', w16: { spec: sp, firstSp23: sp } } } : undefined; }],
  [/^Whenever (you cast your|an opponent casts their|a player casts their) first spell each turn$/, (m) => ({ events: ['cast'], filter: { whose: m[1].startsWith('you') ? 'you' : m[1].startsWith('an') ? 'opponent' : 'any', first21: true } })],
  [/^Whenever you cast your first spell during each opponent's turn$/, () => ({ events: ['cast'], filter: { whose: 'you', w16: { firstOppTurn: true } } })],
  [/^Whenever you cast a spell that targets ~$/, () => ({ events: ['cast'], filter: { whose: 'you', w16: { targetsMe: true } } })],
  [/^Whenever you cast (?:a|an) (?:(.+?) )?spell that targets (only )?(?:(?:a|an|one or more|a single) )?(~|creature|permanent|artifact|land|planeswalker|creature or planeswalker|artifact or land|nonland permanent|player)s?( you control| an opponent controls| you don't control)?$/, (m) => (!m[1] || spec16Ok(m[1]) ? { events: ['cast'], filter: { whose: 'you', w16: { ...(m[1] && { spec: m[1] }), tm23: `${m[3] === '~' ? 'self' : m[4] === ' you control' ? 'you' : m[4] ? 'opp' : 'any'}|${m[2] ? 1 : 0}|${m[3]}` } } } : undefined)],
  [/^Whenever (you cast|a player casts|an opponent casts) (?:a|an) (.+?) spell$/, (m) => (spec16Ok(m[2]) ? { events: ['cast'], filter: { whose: m[1] === 'you cast' ? 'you' : m[1] === 'a player casts' ? 'any' : 'opponent', w16: { spec: m[2] } } } : undefined)],
  [/^Whenever (you cast|a player casts|an opponent casts) a spell with mana value (\d+) or (greater|less)$/, (m) => ({ events: ['cast'], filter: { whose: m[1] === 'you cast' ? 'you' : m[1] === 'a player casts' ? 'any' : 'opponent', w16: { spec: `with mana value ${m[2]} or ${m[3]}` } } })],
  [/^Whenever (a|an|another) (.+?) (?:(you control|an opponent controls) )?(enters|dies|is put into a graveyard from the battlefield)$/, (m) => {
    if (!spec16Ok(m[2]) || /\b(you|opponent|player)\b/.test(m[2])) return undefined;
    return { events: [m[4] === 'enters' ? 'permEtb' : 'permDies'], filter: { whose: m[3] === 'you control' ? 'you' : m[3] ? 'opponent' : 'any', ...(m[1] === 'another' && { other: true }), w16: { spec: m[2] } } };
  }],
  // Ondata 23: "is put into your graveyard / a player's graveyard from the battlefield".
  [/^Whenever (a|an|another) (.+?) is put into (your|a player's) graveyard from the battlefield$/, (m) => (spec16Ok(m[2]) && !/\b(you|opponent|player)\b/.test(m[2]) ? { events: ['permDies'], filter: { whose: m[3] === 'your' ? 'you' : 'any', ...(m[1] === 'another' && { other: true }), w16: { spec: m[2] } } } : undefined)],
  [/^Whenever (a|an|another) (.+?) you control is put into a graveyard from the battlefield$/, (m) => (spec16Ok(m[2]) ? { events: ['permDies'], filter: { whose: 'you', ...(m[1] === 'another' && { other: true }), w16: { spec: m[2] } } } : undefined)],
];

/** Code che si possono togliere a una riga: il resto si legge come al solito. */
function tail16(script: CardScript, line: string, isSpell: boolean): boolean {
  let m: RegExpExecArray | null;
  // "Activate only …": restrizioni di un'abilità attivata.
  const REQ: [RegExp, string][] = [
    [/^(.+)\. Activate only during your turn$/, 'yourTurn'],
    [/^(.+)\. Activate only during your upkeep$/, 'upkeep16'],
    [/^(.+)\. Activate only during your turn, before attackers are declared$/, 'beforeAttack16'],
    [/^(.+)\. Activate only before attackers are declared$/, 'beforeAttack16'],
    [/^(.+)\. Activate only during combat$/, 'combat16'],
    [/^(.+)\. Activate only during your turn and only once each turn$/, 'yourTurnOnce16'],
    [/^(.+)\. Activate no more than twice each turn$/, 'twice16'],
    [/^(.+)\. Activate no more than three times each turn$/, 'thrice16'],
    [/^(.+)\. Activate only once each turn$/, 'once16'],
    [/^(.+)\. Activate only as a sorcery and only once each turn$/, 'sorceryOnce16'],
    [/^(.+)\. Activate only if you control an? (.+)$/, 'ctrl16'],
    [/^(.+)\. Activate only if there are seven or more cards in your graveyard$/, 'threshold16'],
    [/^(.+)\. Activate only if a creature died this turn$/, 'died16'],
    [/^(.+)\. Activate only if ~ is attacking$/, 'attacking16'],
    [/^(.+)\. Activate only if (.+)$/, 'cond23'],
    [/^(.+)\. Activate only during your upkeep and only if (.+)$/, 'upCond23'],
    [/^(.+)\. Activate only during your turn and only if (.+)$/, 'ytCond23'],
  ];
  for (const [re, req] of REQ) {
    if (!(m = re.exec(line)) || isSpell) continue;
    const s = sub16(m[1], false);
    // Ondata 23: "{…}: Return ~ from your graveyard …" con una restrizione: si attiva dal cimitero.
    if (s && !s.activated.length && s.graveReturn && !s.graveReturn.z30 && !s.triggers.length && !script.graveReturn && !/once|twice|thrice/i.test(req) && !s.graveReturn.req23) {
      let r: string | undefined = req;
      if (req === 'ctrl16') r = filterSpec(m[2]) ? `ctrl16:${m[2]}` : undefined;
      else if (req === 'cond23' || req === 'upCond23' || req === 'ytCond23') { const g = cond18(m[2]); r = g ? (req === 'cond23' ? `g18:${g}` : req === 'upCond23' ? `upk23:${g}` : `g18:and21:${g}`) : undefined; }
      if (r) { script.graveReturn = { ...s.graveReturn, req23: r }; return true; }
    }
    if (!s || s.activated.length !== 1 || s.triggers.length || s.manaAbilities.length) continue;
    const a = { ...s.activated[0], text: line };
    if (req === 'once16') a.oncePerTurn = true;
    else if (req === 'sorceryOnce16') { a.oncePerTurn = true; a.sorcery = true; }
    else if (req === 'yourTurnOnce16') { a.oncePerTurn = true; a.requires10 = 'yourTurn'; }
    else if (req === 'ctrl16') { if (!filterSpec(m[2])) continue; a.requires10 = `ctrl16:${m[2]}`; }
    else if (req === 'cond23' || req === 'upCond23' || req === 'ytCond23') {
      const g = cond18(m[2]);
      if (!g) continue;
      a.requires10 = req === 'cond23' ? `g18:${g}` : `g18:and21:${g}`;
      if (req !== 'cond23') a.requires10 = req === 'upCond23' ? `upk23:${g}` : `g18:and21:${g}`;
    }
    else a.requires10 = req;
    script.activated.push(a);
    return true;
  }
  // Ondata 19: "This ability costs {N} less to activate if …/for each …".
  // Ondata 23: "This ability costs {X} less to activate, where X is …" e "for each …" generico (conteggio).
  if ((m = /^(.+)\. This ability costs \{(X|\d+)\} less to activate(?:, where X is (.+)| for each (.+))$/.exec(line)) && !isSpell && (m[2] === 'X') === !!m[3]) {
    const k = m[3] ? cnt19(m[3]) : cnt19(`the number of ${m[4].replace(/^(a|an) /, '')}`.replace(/(?<=number of )(\w+) you control$/, '$1s you control')) ?? undefined;
    const sb = sub16(m[1], false);
    if (k && sb && sb.activated.length === 1 && !sb.triggers.length && !sb.manaAbilities.length && !(m[4] && cond18(`you control a ${m[4]}`))) {
      script.activated.push({ ...sb.activated[0], text: line, less19: `cnt23|${m[2] === 'X' ? 1 : m[2]}|c19:${JSON.stringify(k)}` });
      return true;
    }
  }
  if ((m = /^(.+)\. This ability costs \{(\d+)\} less to activate (?:if (.+)|for each (.+))$/.exec(line)) && !isSpell) {
    const sb = sub16(m[1], false);
    let code: string | undefined;
    if (m[3]) { const c = cond18(m[3]); if (c) code = `g19|${m[2]}|${c}`; }
    else {
      const w = m[4];
      let mm: RegExpExecArray | null;
      if ((mm = /^(\w+) counter on ~$/.exec(w))) code = `each19|ctr~${mm[1]}|${m[2]}`;
      else if ((mm = /^(.+) you control$/.exec(w))) { const c = cond18(`you control a ${mm[1].replace(/^other /, '')}`); if (c?.startsWith('ctrl18:1:')) code = `each19|mine~${c.slice(9)}|${m[2]}`; }
      else if ((mm = /^(.+) card in your graveyard$/.exec(w))) { if (spec16Ok(mm[1])) code = `each19|grave~${mm[1]}|${m[2]}`; }
    }
    if (sb && code && sb.activated.length === 1 && !sb.triggers.length && !sb.manaAbilities.length) {
      script.activated.push({ ...sb.activated[0], text: line, less19: code });
      return true;
    }
  }
  // Ondata 18: "Any player may activate this ability."
  if ((m = /^(.+)\. Any player may activate this ability( but only during any upkeep step| but only as a sorcery)?$/.exec(line)) && !isSpell) {
    const sb = sub16(m[1], false);
    if (sb && sb.activated.length === 1 && !sb.triggers.length && !sb.manaAbilities.length) {
      script.activated.push({ ...sb.activated[0], text: line, anyPlayer18: true, ...(m[2] === ' but only as a sorcery' && { sorcery: true }), ...(m[2] === ' but only during any upkeep step' && { requires10: 'g18:upkeep18' }) });
      return true;
    }
  }
  // Ondata 21: "Activate only during your upkeep / during combat / before attackers are declared / as an instant".
  if ((m = /^(.+)\. Activate only (during your upkeep|during any upkeep step|during combat|during the declare blockers step|before attackers are declared|during your turn, before attackers are declared|as an instant|during your turn and only once each turn|during your turn)$/.exec(line)) && !isSpell) {
    const code = ({ 'during your upkeep': 'myUpkeep21', 'during any upkeep step': 'upkeep18', 'during combat': 'combat21', 'during the declare blockers step': 'dBlk21', 'before attackers are declared': 'preAtk21', 'during your turn, before attackers are declared': 'myPreAtk21', 'as an instant': '', 'during your turn and only once each turn': 'myTurn18', 'during your turn': 'myTurn18' } as Record<string, string>)[m[2]];
    const sb = sub16(m[1], false);
    if (sb && sb.activated.length === 1 && !sb.triggers.length && !sb.manaAbilities.length && !sb.activated[0].requires10 && !sb.activated[0].sorcery) {
      script.activated.push({ ...sb.activated[0], text: line, ...(code && { requires10: `g18:${code}` }), ...(/once each turn/.test(m[2]) && { oncePerTurn: true }) });
      return true;
    }
  }
  // Ondata 18: "Activate only if <condizione>" con le condizioni degli inneschi.
  if ((m = /^(.+)\. Activate only if (.+?)( and only once each turn| and only as a sorcery| and only during your turn)?$/.exec(line)) && !isSpell) {
    const g = m[3] === ' and only during your turn' ? (cond18(m[2]) ? `and21:${cond18(m[2])}` : undefined) : cond18(m[2]);
    const sb = g ? sub16(m[1], false) : undefined;
    if (g && sb && sb.activated.length === 1 && !sb.triggers.length && !sb.manaAbilities.length && !sb.activated[0].requires10) {
      script.activated.push({ ...sb.activated[0], text: line, requires10: `g18:${g}`, ...(m[3] === ' and only once each turn' && { oncePerTurn: true }), ...(m[3] === ' and only as a sorcery' && { sorcery: true }) });
      return true;
    }
  }
  // "This ability triggers only once each turn."
  // Ondata 21: "…, you may X. Do this only once each turn." = il "puoi" vale una volta per turno.
  if ((m = /^(.+)\. Do this only once each turn$/.exec(line)) && !isSpell) {
    const s = sub16(m[1], false);
    const t = s && s.triggers.length === 1 && !s.activated.length ? s.triggers[0] : undefined;
    if (t && t.supported !== false && t.effects.some((e) => e.kind === 'c9' && e.id === 'may')) {
      const effects = t.effects.map((e) => (e.kind === 'c9' && e.id === 'may' ? { ...e, s: 'once21' } : e));
      script.triggers.push({ ...t, effects, text: line });
      if (t.event === 'etb') script.etbEffects.push(...effects);
      return true;
    }
  }
  if ((m = /^(.+)\. This ability triggers only once each turn$/.exec(line)) && !isSpell) {
    const s = sub16(m[1], false) ?? (/^Whenever [^,]*\bone or more\b/.test(m[1]) ? sub16(once20(m[1]), false) : undefined);
    if (s && s.triggers.length >= 1 && !s.activated.length) {
      for (const t of s.triggers) {
        script.triggers.push({ ...t, text: line, filter: t.filter ? { ...t.filter, once: true } : undefined, once16: true });
        if (t.event === 'etb') script.etbEffects.push(...t.effects);
      }
      return true;
    }
  }
  // Ondata 23: "Whenever one or more X <evento>, E" = una volta per gruppo di eventi simultanei.
  if (/^Whenever [^,]*\bone or more\b/.test(line) && !isSpell && !/only once each turn/.test(line)) {
    const s = sub16(once20(line), false);
    if (s && s.triggers.length >= 1 && !s.activated.length && s.triggers.every((t) => t.filter && t.supported !== false)) {
      for (const t of s.triggers) script.triggers.push({ ...t, text: line, filter: { ...t.filter!, batch23: true } });
      return true;
    }
  }
  return false;
}

/** Ondata 20: "Whenever one or more Humans you control die" (una volta per turno) = "Whenever a Human you control dies". */
function once20(t: string): string {
  const i = t.indexOf(', ');
  let h = t.slice(0, i);
  h = h.replace(/\bone or more other /, 'another ').replace(/\bone or more /g, 'a ');
  h = h.replace(/\byour opponents control\b/, 'an opponent controls');
  h = h.replace(/\b(creature|token|card|artifact|enchantment|land|permanent|counter|spell|Treasure|Clue|Food)s\b/g, '$1').replace(/\bElves\b/g, 'Elf').replace(/\b(Dwarves)\b/g, 'Dwarf').replace(/\b([A-Z][a-z]+[^s])s\b(?= you control| are| die| attack| enter| leave| deal| become|$)/g, '$1');
  h = h.replace(/\bdie\b/, 'dies').replace(/\battack\b/, 'attacks').replace(/\benter\b/, 'enters').replace(/\bleave\b/, 'leaves').replace(/\bare put\b/, 'is put').replace(/\bdeal\b/, 'deals').replace(/\bbecome\b/, 'becomes').replace(/\bare\b/, 'is');
  h = h.replace(/\ba (?=[aeiouAEIOU])/g, 'an ');
  return h + t.slice(i);
}

/** Ultima possibilità per una riga che il motore non ha riconosciuto. */
export function fallback16(script: CardScript, line: string, isSpell: boolean, card: Card): boolean {
  const prev = CUR16;
  CUR16 = card;
  try {
    return fallback16b(script, line, isSpell) || fallback27(script, line, isSpell) || fallback28(script, line, isSpell) || (W29 && lineRules29(script, line, isSpell));
  } finally {
    CUR16 = prev;
  }
}

function fallback16b(script: CardScript, line: string, isSpell: boolean): boolean {
  const l0 = line.replace(/\.$/, '');
  if (tail16(script, l0, isSpell)) return true;
  if (fallback17(script, l0, isSpell)) return true;
  // Ondata 21: anche istantanei e stregonerie si innescano quando un avversario te li fa scartare.
  if (isSpell && /^When a spell or ability an opponent controls causes you to discard ~, /.test(l0)) return fallback16b(script, line, false);
  if (isSpell) return false;
  if (ifTrig18(script, line, l0)) return true;
  if (stateTrig23(script, line, l0)) return true;
  if (orTrig19(script, line, l0)) return true;
  {
    // Ondata 21: Licid. "{cost}: ~ loses this ability and becomes an Aura enchantment with enchant creature. Attach it to target creature. You may pay {X} to end this effect."
    const lc = /^(.+?): ~ loses this ability and becomes an Aura enchantment with enchant creature\. Attach it to target creature\. You may pay ((?:\{[^}]+\})+) to end this effect$/.exec(l0);
    const sb = lc ? sub16(`${lc[1]}: Draw a card.`, false) : undefined;
    if (lc && sb && sb.activated.length === 1 && !sb.activated[0].requires10) {
      script.activated.push({ ...sb.activated[0], text: line, effects: [C9('licid21', { target: 'creature' })], requires10: 'g18:notLicid21' });
      script.activated.push({ text: `${lc[2]}: termina l'effetto (torna una creatura).`, mana: lc[2], tap: false, sacrifice: false, payLife: 0, discard: 0, sorcery: false, effects: [C9('unlicid21')], requires10: 'g18:licid21' });
      return true;
    }
  }
  {
    // Ondata 21: "~ enters with your choice of a flying counter or a first strike counter on it."
    const KC = '(flying|first strike|double strike|deathtouch|hexproof|indestructible|lifelink|menace|reach|trample|vigilance|haste)';
    let km = new RegExp(`^~ enters with your choice of (?:a|an) ${KC} counter or (?:a|an) ${KC} counter on it$`).exec(l0);
    let ks: string[] | undefined, kn = 1;
    if (km) ks = [km[1], km[2]];
    else if ((km = new RegExp(`^~ enters with your choice of two different counters on it from among ${KC}, ${KC}, and ${KC}$`).exec(l0))) { ks = [km[1], km[2], km[3]]; kn = 2; }
    if (ks) {
      const effects = [C9('kwCh21', { s: ks.join(','), n: kn })];
      script.triggers.push({ event: 'etb', effects, text: line, supported: true });
      script.etbEffects.push(...effects);
      return true;
    }
  }
  {
    const ex = /^You may exert ~ as it attacks\. When you do, (.+)$/.exec(l0);
    const sub = ex ? sub16(`Whenever ~ attacks, you may exert ~. If you do, ${ex[1]}.`, false) : undefined;
    if (sub && sub.triggers.length && sub.triggers.every((t) => t.supported) && !sub.activated.length) {
      for (const t of sub.triggers) script.triggers.push({ ...t, text: line });
      return true;
    }
  }
  const m = /^(?:(?!Max speed)[A-Z][a-z]+(?: [a-z]+)? — )?((?:When|Whenever|At) [^,]+), (.+)$/.exec(l0);
  if (!m) return false;
  // Ondata 20: "a creature you control with a +1/+1 counter on it dies" = "a creature with a +1/+1 counter on it you control dies".
  const hn20 = m[1].replace(/^(When(?:ever)? (?:a|an|another|one or more) )(.+?) you control ((?:with|without) .+?) (dies|die|attacks|attack|enters|enter|deals combat damage to a player|deal combat damage to a player|becomes blocked|attacks alone|blocks)$/, '$1$2 $3 you control $4');
  for (const [re, mk] of HEADS16) {
    const hm = re.exec(m[1]) ?? (hn20 !== m[1] ? re.exec(hn20) : null);
    if (!hm) continue;
    const h = mk(hm);
    if (!h) continue;
    const effects = eff16(m[2]);
    if (!effects) return false;
    for (const event of h.events) script.triggers.push({ event, ...(h.filter && { filter: h.filter }), effects, text: line, supported: true });
    if (h.events.includes('etb')) script.etbEffects.push(...effects);
    return true;
  }
  return false;
}

/** Plurali comuni ("artifacts and enchantments") al singolare per filterSpec. */
export function single16(s: string): string | undefined {
  const t = s
    .replace(/\bcreatures\b/g, 'creature').replace(/\bartifacts\b/g, 'artifact').replace(/\benchantments\b/g, 'enchantment').replace(/\blands\b/g, 'land')
    .replace(/\bplaneswalkers\b/g, 'planeswalker').replace(/\bpermanents\b/g, 'permanent').replace(/\btokens\b/g, 'token').replace(/ and /g, ' or ');
  return filterSpec(t) ? t : undefined;
}

/** Filtro di un bersaglio a parole, con le forme nuove dell'ondata 16. */
function tf16(s: string): PermanentFilter | undefined {
  return filterFrom(s);
}

/** Pedine artefatto con un nome noto. */
export const NAMED_TOKENS16: Record<string, string> = {
  Powerstone: '{T}: Add {C}.',
  Map: '{1}, {T}, Sacrifice this artifact: Target creature you control explores. Activate only as a sorcery.',
  Lander: '{2}, {T}, Sacrifice this artifact: Search your library for a basic land card, put it onto the battlefield tapped, then shuffle.',
  Mutagen: '{1}, {T}, Sacrifice this artifact: Put a +1/+1 counter on target creature. Activate only as a sorcery.',
  Gold: 'Sacrifice this artifact: Add one mana of any color.',
  Shard: '{2}, Sacrifice this artifact: Scry 1, then draw a card.',
  Junk: '{T}, Sacrifice this artifact: Exile the top card of your library. You may play that card this turn. Activate only as a sorcery.',
};

/** Frasi d'effetto dell'ondata 16 (chiamate per ultime). */
export function parseEffect16(s0: string): Effect[] | undefined {
  const s = s0.replace(/ of (?:their|his or her) choice\b/g, '');
  if (s !== s0) return parseEffectSentence(s);
  let m: RegExpExecArray | null;
  let f: PermanentFilter | undefined;
  // TAPpa / STAPpa un bersaglio descritto a parole.
  if ((m = /^(Tap|Untap) target (.+)$/.exec(s)) && (f = tf16(m[2]))) return [m[1] === 'Tap' ? { kind: 'tap', target: f } : { kind: 'untap', target: f }];
  if ((m = /^(?:You may )?[Tt]ap or untap target (.+)$/.exec(s)) && (f = tf16(m[1]))) return [C9('tapUntap16', { target: f })];
  if ((m = /^Put target (.+) on (top|the bottom) of its owner's library$/.exec(s)) && (f = tf16(m[1]))) return [C9('tuck16', { target: f, s: m[2] === 'top' ? 'top' : 'bottom' })];
  if ((m = /^Target (.+?)'s owner shuffles it into their library$/.exec(s)) && (f = tf16(m[1]))) return [C9('tuck16', { target: f, s: 'shuf' })];
  if (/^(?:Its|That (?:creature|permanent|artifact|enchantment)'s|Enchanted creature's|~'s) owner shuffles it into their library$/.test(s)) return [C9('subj17', { s: 'shuf', m: 1 })];
  if ((m = /^Put ~ into its owner's library (second|third|fourth) from the top$/.exec(s))) return [C9('selfLib24', { n: m[1] === 'second' ? 2 : m[1] === 'third' ? 3 : 4 })];
  if ((m = /^Put target (.+) into its owner's library second from the top$/.exec(s)) && (f = tf16(m[1]))) return [C9('tuck16', { target: f, s: 'second' })];
  if ((m = /^Target (.+?) can't (block|attack|attack or block) this turn$/.exec(s)) && (f = tf16(m[1]))) return [C9('restrict16', { target: f, s: m[2] })];
  if ((m = /^Target (.+?) attacks this turn if able$/.exec(s)) && (f = tf16(m[1]))) return [C9('restrict16', { target: f, s: 'mustAttack' })];
  if ((m = /^Target (.+?) can't block ~ this turn$/.exec(s)) && (f = tf16(m[1]))) return [C9('restrict16', { target: f, s: 'block' })];
  if ((m = /^Target (.+?) loses (flying|trample|deathtouch|lifelink|reach|first strike|vigilance|menace|haste|indestructible) until end of turn$/.exec(s)) && (f = tf16(m[1]))) return [C9('loseKw16', { target: f, s: m[2] })];
  // Ondata 23: perdite di parole chiave per ~, "it" e qualsiasi parola chiave nota.
  { const lk = /^(Target .+?|~|It|That creature|That permanent) loses ([a-z ]+?)(?: and ([a-z ]+?))? until end of turn$/.exec(s); const ks = lk ? [lk[2], lk[3]].filter(Boolean) as string[] : []; if (lk && ks.every((k) => (KNOWN_KEYWORDS as readonly string[]).includes(k))) { const tf = /^Target /.test(lk[1]) ? tf16(lk[1].slice(7)) : undefined; if (!/^Target /.test(lk[1]) || tf) return ks.map((k) => C9('loseKw16', { ...(tf ? { target: tf } : { m: lk![1] === '~' ? 1 : 2 }), s: k })); } }
  if ((m = /^Target (.+?) doesn't untap during its controller's next untap step$/.exec(s)) && (f = tf16(m[1]))) return [C9('freeze16', { target: f })];
  if (/^(?:That creature|It) doesn't untap during its controller's next untap step$/.test(s)) return [C9('freezeSame16')];
  if (/^(?:That land|That permanent|That artifact) doesn't untap during its controller's next untap step$/.test(s)) return [C9('freezeSame16')];
  if ((m = /^(?:That creature|It|That permanent|That artifact|That land) doesn't untap during its controller's untap step for as long as (~ remains tapped|you control ~)$/.exec(s))) return [C9('lock21', { s: m[1] === '~ remains tapped' ? 'tapped' : 'ctl' })];
  if (/^Lands you control don't untap during your next untap step$/.test(s)) return [C9('landFreeze21')];
  // Ondata 23: "Destroy/Exile all <tipo>s with/that/you control …" con filtro generico.
  if ((m = /^(Destroy|Exile) all ([a-z][a-z -]*?[^s])s ((?:with|without|that|you|an opponent|your opponents) .+)$/.exec(s)) && !/\b(?:target|~|it|that creature|its|their)\b/.test(m[3])) {
    const f = `${m[2]} ${m[3].replace(/ on them$/, ' on it')}`;
    if (filterSpec(f)) return [{ kind: 'destroyAllFilter', filter: f, exile: m[1] === 'Exile' }];
  }
  if ((m = /^(Destroy|Exile) all (.+)$/.exec(s)) && !/ (?:with|that|you|an opponent|target)\b/.test(m[2])) {
    const t = single16(m[2]);
    if (t) return [{ kind: 'destroyAllFilter', filter: t, exile: m[1] === 'Exile' }];
  }
  if ((m = /^(Destroy|Exile) (enchanted|equipped) creature$/.exec(s))) return [C9('killAtt16', { s: m[1] })];
  // Contatori.
  if ((m = new RegExp(`^Put ${NUM_RE} -1/-1 counters? on target (.+)$`).exec(s)) && (f = tf16(m[2]))) return [C9('minus16', { target: f, n: num(m[1]) })];
  if ((m = new RegExp(`^Put ${NUM_RE} -1/-1 counters? on (?:that creature|it)$`).exec(s))) return [C9('minusSame16', { n: num(m[1]) })];
  if ((m = new RegExp(`^Put ${NUM_RE} \\+1/\\+1 counters? on (?:that creature|it)$`).exec(s))) return [C9('plusSame16', { n: num(m[1]) })];
  if ((m = new RegExp(`^Put ${NUM_RE} \\+1/\\+1 counters? on (?:another )?target (.+)$`).exec(s)) && (f = tf16(/^another /.test(s.split(' on ')[1]) ? `another ${m[2]}` : m[2]))) return [C9('plus16', { target: f, n: num(m[1]) })];
  if ((m = new RegExp(`^Put ${NUM_RE} \\+1/\\+1 counters? on each (other )?(.+?) you control$`).exec(s)) && filterSpec(`${m[3]} you control`)) return [C9('plusEach16', { n: num(m[1]), s: `${m[2] ? 'other ' : ''}${m[3]} you control` })];
  if ((m = new RegExp(`^Put ${NUM_RE} \\+1/\\+1 counters? on (?:enchanted|equipped) creature$`).exec(s))) return [C9('plusAtt16', { n: num(m[1]) })];
  if ((m = new RegExp(`^Bolster ${NUM_RE}$`).exec(s))) return [C9('bolster16', { n: num(m[1]) })];
  // Cimitero.
  if ((m = /^(?:You may )?[Rr]eturn (?:(up to (?:one|two|three)) )?(?:another )?target (.+?) cards? (?:with mana value (\d+|X) or less )?from your graveyard to (your hand|the battlefield)( tapped)?$/.exec(s)) && spec16Ok(m[2]) && !/\bor less\b/.test(m[2])) {
    const n = m[1] ? num(m[1].replace('up to ', '')) : 1;
    return [C9('grave16', { n, s: `${m[2]}${m[3] ? ` with mana value ${m[3]} or less` : ''}`, m: m[4] === 'your hand' ? 0 : m[5] ? 2 : 1 })];
  }
  if ((m = /^Put target (.+?) card from your graveyard on top of your library$/.exec(s)) && spec16Ok(m[1])) return [C9('grave16', { n: 1, s: m[1], m: 3 })];
  // Ondata 23: "… card with power/toughness N or less from your graveyard …".
  if ((m = /^(?:You may )?[Rr]eturn (?:(up to (?:one|two|three)) )?(?:another )?target (.+?) cards? (with (?:power|toughness|mana value) (?:\d+|X) or (?:less|greater)|with mana value \d+|with (?:flying|defender|lifelink|deathtouch|haste|vigilance|trample|reach|flash))(?: (?:and|or) (?:power|toughness) \d+ or (?:less|greater))? from your graveyard to (your hand|the battlefield)( tapped)?$/.exec(s)) && spec16Ok(`${m[2]} ${m[3]}`) && !/\bwith\b/.test(m[2]) && !/ (?:and|or) (?:power|toughness)/.test(s)) {
    const n = m[1] ? num(m[1].replace('up to ', '')) : 1;
    return [C9('grave16', { n, s: `${m[2]} ${m[3]}`, m: m[4] === 'your hand' ? 0 : m[5] ? 2 : 1 })];
  }
  if ((m = /^Put target card from (a|your|an opponent's) graveyard on the bottom of (?:its owner's|your) library$/.exec(s))) return [C9('graveHate16', { n: 1, s: `bottom:${m[1]}` })];
  if ((m = new RegExp(`^Exile (?:(up to ${NUM_RE}) )?target cards? from (a|an opponent's|a single|target player's) graveyard$`).exec(s))) return [C9('graveHate16', { n: m[1] ? num(m[2]) : 1, s: `exile:${m[3]}` })];
  // Sacrifici e ritorni propri.
  if ((m = /^Sacrifice (?:a|an) ([a-z]+) other than ~$/.exec(s)) && spec16Ok(m[1])) return [C9('sacYou16', { n: 1, s: m[1], m: 1 })];
  if ((m = new RegExp(`^Sacrifice ${NUM_RE} (.+?)s?$`).exec(s)) && spec16Ok(m[2].replace(/s$/, '')) && !/\b(you|target|with|that)\b/.test(m[2])) return [C9('sacYou16', { n: num(m[1]), s: m[2].replace(/s$/, '') })];
  if ((m = new RegExp(`^Return ${NUM_RE} (.+?)s? you control to (?:its|their) owner's hand$`).exec(s)) && spec16Ok(m[2])) return [C9('bounceYou16', { n: num(m[1]), s: m[2] })];
  // Giocatori.
  if ((m = new RegExp(`^(?:Its|That creature's|That permanent's) controller (loses|gains|mills|draws|discards) ${NUM_RE} (?:life|cards?)$`).exec(s))) return [C9('ctrlSame16', { s: m[1], n: num(m[2]) })];
  if ((m = new RegExp(`^Defending player (loses|discards|mills|sacrifices) ${NUM_RE} (life|cards?|creatures?|permanents?)$`).exec(s))) return [C9('defending16', { s: m[1], n: num(m[2]) })];
  if (/^(?:Look at target (?:opponent's|player's) hand|Target (?:opponent|player) reveals their hand)$/.test(s)) return [C9('lookHand16', { target: /opponent/.test(s) ? 'opponent' : 'player' })];
  // Pedine con un nome.
  if ((m = new RegExp(`^Create ${NUM_RE} (tapped )?(Powerstone|Map|Lander|Mutagen|Gold|Shard|Junk) tokens?$`).exec(s))) return [C9('named16', { n: num(m[1]), s: m[3], m: m[2] ? 1 : 0 })];
  if ((m = new RegExp(`^Create ${NUM_RE} tapped (\\d+)/(\\d+) (.+)$`).exec(s))) {
    const inner = parseEffectSentence(`Create ${m[1]} ${m[2]}/${m[3]} ${m[4]}`);
    if (inner && inner.length === 1 && inner[0].kind === 'token') return [C9('tappedTok16', { inner })];
  }
  return undefined;
}

// ————— Ondata 17: conteggi, "quella creatura", ritorni dal cimitero, signori, scambi —————

/** Parola al singolare (creatures → creature, Elves → Elf). */
function sing17(w: string): string {
  if (w === 'Plains') return w;
  if (w === 'Mice') return 'Mouse';
  if (w === 'Fungi') return 'Fungus';
  if (w === 'Heroes') return 'Hero';
  if (/^(Elves|Dwarves|Wolves)$/.test(w)) return w.replace(/ves$/, 'f');
  // Ondata 23: Zombies → Zombie (non "Zomby"), Sphinxes → Sphinx.
  if (/^(Zombies|Faeries|Pixies|Brownies|Kelpies|Yetis)$/.test(w)) return w.replace(/s$/, '');
  if (/^[A-Z]\w*(x|ch|sh)es$/.test(w)) return w.replace(/es$/, '');
  if (w === 'Cyclopes') return 'Cyclops';
  if (/ies$/.test(w) && w.length > 4) return w.replace(/ies$/, 'y');
  if (/(ss|us)$/.test(w)) return w;
  return w.replace(/s$/, '');
}

/** Un conteggio a parole ("creature you control", "cards in your hand", "+1/+1 counter on ~"): la forma normalizzata, o undefined. */
export function count17(c0: string): string | undefined {
  // Ondata 20: "creatures you control with a +1/+1 counter on them" = "creatures with … you control".
  const c = c0.trim().replace(/^the number of /, '').replace(/^(.+?) (you control|your opponents control|an opponent controls) ((?:with|without) .+)$/, '$1 $3 $2');
  let m: RegExpExecArray | null;
  if ((m = /^(other )?(.+?) (you control|on the battlefield|your opponents control|an opponent controls)$/.exec(c))) {
    const spec = m[2].split(' ').map(sing17).join(' ').replace(/ and\/or /g, ' or ').replace(/ and /g, ' or ');
    const kw = / with (flying|trample|deathtouch|defender|reach|first strike|haste|lifelink|menace|vigilance)$/.exec(spec);
    const body = kw ? spec.slice(0, kw.index) : spec;
    if (!spec16Ok(body)) return undefined;
    return `perm|${m[1] ? 'other' : ''}|${m[3]}|${body}|${kw?.[1] ?? ''}`;
  }
  if ((m = /^(?:(.+?) )?cards? in (your hand|your graveyard|all graveyards|target opponent's graveyard)$/.exec(c))) {
    const spec = (m[1] ?? '').split(' ').map(sing17).join(' ').replace(/ and\/or /g, ' or ').replace(/ and /g, ' or ');
    if (spec && !spec16Ok(spec)) return undefined;
    return `zone|${m[2]}|${spec}`;
  }
  if ((m = /^(\+1\/\+1|-1\/-1|charge|[a-z]+) counters? on (~|it|that creature)$/.exec(c))) return `ctr|${m[1]}`;
  if ((m = /^(Aura|Equipment|Aura and Equipment|Aura or Equipment) attached to (~|it)$/.exec(c))) return `att|${m[1]}`;
  if (/^opponents? you have$/.test(c)) return 'opps';
  if (/^experience counters? you have$/.test(c)) return 'exp21';
  return (W28 ? number28(c) : undefined) ?? (W29 ? readRule29('count', c) : undefined);
}

/** Signori con un filtro a parole ("Other green creatures you control get +1/+1", "Other creatures you control with flying…"). */
function anthem17(l: string): Anthem | undefined {
  const m = /^(Other )?(.*?)creatures you control( with [a-z ]+)? get ([+-]\d+)\/([+-]\d+)(?: and have (.+))?$/.exec(l);
  if (!m) return undefined;
  const spec = m[2].trim();
  if (spec && !spec16Ok(spec)) return undefined;
  const kw = m[3] ? /^ with (flying|trample|deathtouch|defender|reach|first strike|haste|lifelink|menace|vigilance)$/.exec(m[3]) : null;
  if (m[3] && !kw) return undefined;
  const kws = m[6] ? parseKeywordList(m[6]) : [];
  if (!kws) return undefined;
  return { others: !!m[1], power: Number(m[4]), toughness: Number(m[5]), keywords: kws, spec17: `${spec}${spec ? ' ' : ''}creature`, ...(kw && { kw17: kw[1] }) } as Anthem;
}

/** Righe intere dell'ondata 17 (ultima possibilità). */
function fallback17(script: CardScript, l0: string, isSpell: boolean): boolean {
  let m: RegExpExecArray | null;
  const x = (): X11 => (script.x11 ??= {});
  // Mana che si può spendere solo per certe magie.
  if ((m = /^(.+?)\. Spend this mana only to cast your commander$/.exec(l0)) && !isSpell) {
    const sub = sub16(m[1] + '.', false);
    if (sub && sub.manaAbilities.length === 1 && !sub.activated.length && !sub.triggers.length) { script.manaAbilities.push({ ...sub.manaAbilities[0], spendOnly: 'spec17:commander' }); return true; }
  }
  if ((m = /^(.+?)\. Spend this mana only to cast (?:an? )?(creature|noncreature|instant or sorcery|instant and sorcery|artifact|legendary|planeswalker|multicolored|enchantment|[A-Z][a-z]+)? ?spells?$/.exec(l0)) && !isSpell) {
    const sub = sub16(m[1] + '.', false);
    if (sub && sub.manaAbilities.length === 1 && !sub.activated.length && !sub.triggers.length) {
      const sp = (m[2] ?? 'any').replace(' and ', ' or ').replace(/^instant or sorcery$/, 'instant or sorcery');
      script.manaAbilities.push({ ...sub.manaAbilities[0], spendOnly: `spec17:${sp}` });
      return true;
    }
  }
  // Ondata 20: "Spend this mana only to activate abilities [of X]" / "… spells or activate abilities [of X]".
  if ((m = /^(.+?)\. Spend this mana only to (?:cast (?:an? )?(.+?) spells? or (?:to )?)?activate (?:an ability|abilities)(?: of (?:an? )?(.+?)(?: sources?)?)?$/.exec(l0)) && !isSpell) {
    const sp = m[2]?.replace(/ and\/or /g, ' or ').replace(/ and /g, ' or ');
    const ab = m[3]?.replace(/s$/, '');
    const sub = (!sp || spec16Ok(sp)) && (!ab || spec16Ok(ab)) ? sub16(m[1] + '.', false) : undefined;
    if (sub && sub.manaAbilities.length === 1 && !sub.activated.length && !sub.triggers.length) {
      script.manaAbilities.push({ ...sub.manaAbilities[0], spendOnly: `${sp ? `spec17:${sp}` : 'ab20'}|ab20:${ab ?? ''}` });
      return true;
    }
  }
  // Ondata 19: "Spend this mana only to cast <descrizione> spells (or activate abilities of …)".
  if ((m = /^(.+?)\. Spend this mana only to cast (?:an? )?(.+?) spells?(?: or activate abilities(?: of (?:an? )?.+?)?)?$/.exec(l0)) && !isSpell) {
    const sp = m[2].replace(/ and\/or /g, ' or ').replace(/ and /g, ' or ');
    const sub = spec16Ok(sp) ? sub16(m[1] + '.', false) : undefined;
    if (sub && sub.manaAbilities.length === 1 && !sub.activated.length && !sub.triggers.length) {
      script.manaAbilities.push({ ...sub.manaAbilities[0], spendOnly: `spec17:${sp}` });
      return true;
    }
  }
  // Parola d'abilità o nome dell'abilità davanti ("Smear Campaign — {1}, {T}: …"): conta solo il resto.
  if ((m = /^([A-Z][\w' ,!.-]{1,40}) — (.+)$/.exec(l0)) && !isSpell && !/^(Channel|Bloodrush|Renew|Forecast|Transmute|Ninjutsu|Reinforce|Craft|Waterbend|Firebending|Airbend|Earthbend|Disturb|Unearth|Scavenge|Outlast|Station|Prototype|Blitz|Spectacle|Dash|Embalm|Eternalize|Encore|Plot|Suspend|Foretell|Morph|Disguise|Cleave|Teamwork|Level up|Sneak|Warp|Offspring|Gift|Impending|Mobilize|Harmonize|Freerunning|Job select|Web-slinging|Mayhem|Paradigm|Specialize|Read ahead|Squad|Toxic|Ward|Escape|Flashback|Kicker|Overload|Miracle|Madness|Evoke|Emerge|Surge|Awaken|Entwine|Buyback|Retrace|Jump-start|Aftermath|Embalm|Afterlife|Backup|Bargain|Casualty|Cipher|Companion|Daybound|Exploit|Fabricate|Mentor|Mutate|Partner|Ravenous|Riot|Soulbond|Spree|Training|Undying|Persist)$/i.test(m[1])) {
    const sub = sub16(m[2], false) ?? (/\.$/.test(m[2]) ? undefined : sub16(`${m[2]}.`, false));
    if (sub && sub.activated.length + sub.triggers.length + sub.manaAbilities.length === 1 && !sub.anthems.length && !sub.spellEffects.length) {
      const nm17 = m[1];
      script.activated.push(...sub.activated.map((a) => ({ ...a, text: l0, ...(nm17 === 'Max speed' && { maxSpeed: true }), ...(nm17 === 'Exhaust' && { exhaust17: true }), ...(nm17 === 'Power-up' && { exhaust17: true, powerUp17: true }), ...(nm17 === 'Boast' && { oncePerTurn: true, boast17: true }) })));
      if (sub.manaAbilities.length && /^(Max speed|Exhaust|Power-up|Boast)$/.test(nm17)) return false;
      script.triggers.push(...sub.triggers.map((t) => ({ ...t, text: l0 })));
      script.manaAbilities.push(...sub.manaAbilities);
      for (const t of sub.triggers) if (t.event === 'etb') script.etbEffects.push(...t.effects);
      return true;
    }
  }
  // Previsione: "Forecast — {cost}, Reveal ~ from your hand: effetto".
  if (W28 && (m = /^Forecast — (?:((?:\{[^}X]+\})+)|(Tap [^,]+)), Reveal ~ from your hand: (.+)$/.exec(l0)) && !script.channel) {
    const ab = {} as ActivatedAbility;
    if (m[2] && !cost17p(ab, m[2])) return false;
    const e = eff16(m[3]);
    if (!e) return false;
    script.channel = { cost: m[1] ?? '', effects: e, forecast28: true, ...(ab.cost17 && { pay28: ab.cost17 }) };
    return true;
  }
  // Canalizzare e simili: "{cost}, Discard ~: effetto" (dalla mano).
  if ((m = /^(?:[A-Z][\w' ]+ — )?(?:((?:\{[^}X]+\})+), )?Discard ~: (.+?)(?:\. Activate only as a sorcery)?$/.exec(l0)) && !script.channel) {
    const e = eff16(m[2]);
    if (!e) return false;
    script.channel = { cost: m[1] ?? '', effects: e, ...(/Activate only as a sorcery$/.test(l0) && { sorcery17: true }) };
    return true;
  }
  if (!isSpell) {
    const a = anthem17(l0);
    if (a) { script.anthems.push(a); return true; }
    // Ondata 20: "Equipped creature gets +X/+X, where X is <numero>".
    if ((m = /^(~|Equipped creature|Enchanted creature) gets ([+-])X\/([+-])(X|0)(?: and has (.+?))?, where X is (.+)$/.exec(l0))) {
      const c19 = cnt19(m[6]);
      const cnt = count17(m[6].replace(/^the number of /, '')) ?? (c19 ? `c19:${JSON.stringify(c19)}` : undefined);
      const kws = m[5] ? parseKeywordList(m[5]) : [];
      if (cnt && kws) {
        x().dyn17 = JSON.stringify({ who: m[1] === '~' ? 'self' : 'att', p: m[2] === '-' ? -1 : 1, t: m[4] === 'X' ? (m[3] === '-' ? -1 : 1) : 0, cnt, kws });
        return true;
      }
    }
    // Ondata 23: "(Other) <X> creatures you control get +1/+1 for each …".
    if ((m = /^(Other )?(?:(.+?) )?[Cc]reatures you control get ([+-]\d+)\/([+-]\d+) for each (.+?)$/.exec(l0)) && !script.x11?.dyn17) {
      const sp0 = m[2] ? `${m[2].replace(/^(?:Attacking|Blocking|Tapped|Untapped|Legendary|Nontoken|Artifact|White|Blue|Black|Red|Green)\b/, (w) => w.toLowerCase())} creature` : 'creature';
      const c19 = count17(m[5]) ? undefined : cnt19(`the number of ${m[5]}`) ?? cnt19(`the number of ${m[5].replace(/^(\S+)/, '$1s')}`);
      const cnt = count17(m[5]) ?? (c19 ? `c19:${JSON.stringify(c19)}` : undefined);
      if (cnt && spec16Ok(sp0)) { x().dyn17 = JSON.stringify({ who: 'grp', sp: sp0, oth: !!m[1], p: Number(m[3]), t: Number(m[4]), cnt, kws: [] }); return true; }
    }
    // Forza dinamica: "~ gets +1/+1 for each …", "Equipped creature gets +1/+1 for each …".
    if ((m = /^(~|Equipped creature|Enchanted creature) gets ([+-]\d+)\/([+-]\d+) for each (.+?)(?: and has (.+))?$/.exec(l0))) {
      const c19 = count17(m[4]) ? undefined : cnt19(`the number of ${m[4]}`);
      const cnt = count17(m[4]) ?? (c19 ? `c19:${JSON.stringify(c19)}` : undefined);
      const kws = m[5] ? parseKeywordList(m[5]) : [];
      if (cnt && kws) {
        x().dyn17 = JSON.stringify({ who: m[1] === '~' ? 'self' : 'att', p: Number(m[2]), t: Number(m[3]), cnt, kws });
        return true;
      }
    }
  }
  return false;
}

/** Frasi d'effetto dell'ondata 17 (dopo quelle dell'ondata 16). */
export function parseEffect17(s: string): Effect[] | undefined {
  let m: RegExpExecArray | null;
  let f: PermanentFilter | undefined;
  // Forme brevi con bersagli a parole.
  if ((m = /^Target (.+?) (?:gets ([+-](?:\d+|X))\/([+-](?:\d+|X))(?: and gains (.+?))?|gains (.+?)) until end of turn$/.exec(s))) {
    const f = filterFrom(m[1]);
    const kws = m[4] ? kwList(m[4]) : m[5] ? kwList(m[5]) : [];
    const v = (t?: string) => (!t ? 0 : t === '+X' ? X_N : t === '-X' ? -X_N : Number(t));
    if (f && kws && /creature|permanent/.test(m[1])) return [{ kind: 'pump', power: v(m[2]), toughness: v(m[3]), keywords: kws, target: f }];
  }
  if ((m = new RegExp(`^(Target opponent|Target player|Each player|Each opponent) sacrifices ${NUM_RE} (.+)$`).exec(s)) && !/ (?:and|then|for) /.test(m[3])) {
    const sp = m[3].replace(/\b(creature|artifact|enchantment|land|permanent|planeswalker|token)s\b/g, '$1').replace(/ and\/or /g, ' or ');
    if (spec16Ok(sp)) return [{ kind: 'edict', who: m[1] === 'Each player' ? 'each' : m[1] === 'Each opponent' ? 'eachOpponent' : 'target', ...(m[1] === 'Target opponent' && { opp: true }), n: num(m[2]), filter: sp }];
  }
  if (/^(Tap|Untap) ~$/.test(s)) return [C9(s.startsWith('Tap') ? 'tapSelf17' : 'untapSelf17')];
  if ((m = new RegExp(`^Discard ${NUM_RE} cards?$`).exec(s))) return [{ kind: 'discard', n: num(m[1]) }];
  if ((m = /^Discover (\d+|X)$/.exec(s))) return [C9('discover11', { n: m[1] === 'X' ? X_N : Number(m[1]) })];
  if ((m = /^Creatures your opponents control get ([+-]\d+)\/([+-]\d+) until end of turn$/.exec(s))) return [C9('oppPump17', { n: Number(m[1]), m: Number(m[2]) })];
  if (/^(?:It's|It is|They're) still an? lands?$/.test(s)) return [];
  if (/^Manifest the top card of your library$/.test(s)) return [C9('manifest18')];
  if ((m = /^Manifest the top (two|three|four|five) cards of your library$/.exec(s))) return Array.from({ length: num(m[1]) }, () => C9('manifest18'));
  if (/^(?:You )?[Vv]enture into the dungeon$/.test(s)) return [C9('venture18')];
  if ((m = /^(?:~|Target (.+?)) gets \+X\/\+(X|\d+) until end of turn, where X is its power$/.exec(s))) {
    const f = m[1] ? filterFrom(m[1]) : undefined;
    if (m[1] && !f) return undefined;
    return [C9('powPump18', { s: JSON.stringify({ t: m[2] }), ...(f && { target: f }) })];
  }
  if ((m = new RegExp(`^(Defending player|That player) gets ${NUM_RE} poison counters?$`).exec(s))) return [C9('poison18', { n: num(m[2]), s: JSON.stringify({ w: m[1] === 'Defending player' ? 'def' : 'that' }) })];
  if (/^Reveal the top card of your library and put that card into your hand$/.test(s)) return [C9('bob18', { s: '{}' })];
  if ((m = /^Reveal the top card of your library and put that card into your hand\. You (lose|gain) life equal to its mana value$/.exec(s))) return [C9('bob18', { s: JSON.stringify({ life: m[1] }) })];
  if ((m = /^Put target (?:(.+?) )?card from your graveyard on top of your library$/.exec(s)) && (!m[1] || spec16Ok(m[1]))) return [C9('graveTop18', { s: JSON.stringify({ spec: m[1] ?? '' }) })];
  if ((m = /^Gain control of target (.+)$/.exec(s)) && !/until|for as long/.test(m[1]) && (f = filterFrom(m[1]))) return [C9('steal18', { target: f })];
  if (/^You lose that much life$/.test(s)) return [C9('amt17', { s: 'loseSelf' })];
  if (/^(?:~|It) deals that much damage to each opponent$/.test(s)) return [C9('amt17', { s: 'dmgOpp' })];
  if (/^(?:~|It) deals that much damage to each other opponent$/.test(s)) return [C9('amt17', { s: 'dmgOtherOpp' })];
  if ((m = /^(?:~|It) deals (\d+) damage to each (player|opponent)$/.exec(s))) return [C9('dmgMass18', { s: JSON.stringify({ n: Number(m[1]), parts: [m[2]] }) })];
  if ((m = new RegExp(`^(?:Up to|One or) ${NUM_RE} target (.+?) each (?:get ([+-]\\d+)/([+-]\\d+) and gain|gain) (.+?) until end of turn$`).exec(s))) {
    const f = filterFrom(m[2].replace(/\b(creatures|permanents)\b/, (x) => x.slice(0, -1)));
    const kws = parseKeywordList(m[5]);
    if (f && kws) return [C9('multiT18', { s: JSON.stringify({ v: 'pump', n: num(m[1]), f, upTo: true, p: Number(m[3] ?? 0), t: Number(m[4] ?? 0), kw: kws }) })];
  }
  if ((m = new RegExp(`^Up to ${NUM_RE} target (.+?) each get ([+-]\\d+)/([+-]\\d+) until end of turn$`).exec(s))) {
    const f = filterFrom(m[2].replace(/\b(creatures|permanents)\b/, (x) => x.slice(0, -1)));
    if (f) return [C9('multiT18', { s: JSON.stringify({ v: 'pump', n: num(m[1]), f, upTo: true, p: Number(m[3]), t: Number(m[4]) }) })];
  }
  if (/^You gain life equal to the life lost this way$/.test(s)) return [C9('gainLost18')];
  if ((m = /^Sacrifice (?:it|~) unless you pay \{(\d+)\}$/.exec(s))) return [C9('sacUnless18', { n: Number(m[1]) })];
  if ((m = /^(?:~|It) endures (\d+|X)$/.exec(s)) && m[1] !== 'X') return [C9('endure18', { n: Number(m[1]) })];
  if ((m = /^Target (.+?)'s owner puts it on their choice of the top or bottom of their library$/.exec(s)) && (f = filterFrom(m[1]))) return [C9('tuckChoice18', { target: f })];
  if ((m = /^(?:~|It) deals (\d+) damage divided as you choose among (one or two|one, two, or three|any number of) targets$/.exec(s))) return [C9('divDmg18', { n: Number(m[1]), m: m[2] === 'one or two' ? 2 : m[2] === 'any number of' ? 99 : 3 })];
  // Ondata 20: X danni, o divisi tra creature di una descrizione.
  if ((m = /^(?:~|It) deals (\d+|X) damage divided as you choose among (one or two|one, two, or three|any number of|up to two|up to three) (targets|target (.+))$/.exec(s))) {
    const sp = m[4]?.replace(/\bcreatures\b/g, 'creature').replace(/\bplaneswalkers\b/g, 'planeswalker').replace(/ and\/or /g, ' or ');
    if (sp && !spec16Ok(sp)) return undefined;
    const mx = /one or two|up to two/.test(m[2]) ? 2 : m[2] === 'any number of' ? 99 : 3;
    return [C9('divDmg18', { n: m[1] === 'X' ? X_N : Number(m[1]), m: mx, ...(sp && { s: sp }) })];
  }
  if ((m = /^(?:~|It) deals (\d+|X) damage to each (.+)$/.exec(s))) {
    const parts: string[] = [];
    let ok = true;
    // Ondata 23: "each opponent and each creature and planeswalker they control".
    const m2 = m[2].replace(/^opponent and each (.+?) they control$/, 'opponent and each $1 your opponents control').replace(/(^|each )(creature|planeswalker|artifact|enchantment) and (planeswalker|battle|creature) ((?:you|your opponents|that player|an opponent) (?:don't )?controls?)$/, '$1$2 $4 and each $3 $4');
    for (const p0 of m2.split(/,? and each |, each /)) {
      const p1 = p0.replace(/^each /, '');
      if (p1 === 'player') parts.push('player');
      else if (p1 === 'opponent') parts.push('opponent');
      else {
        const sp = p1.replace(/^other /, 'other ');
        if (filterSpec(sp)) parts.push(`perm:${sp}`);
        else ok = false;
      }
    }
    if (ok && parts.length >= (m2 === m[2] ? 2 : 1)) return [C9('dmgMass18', { s: JSON.stringify({ n: m[1] === 'X' ? -1 : Number(m[1]), parts }), ...(m[1] === 'X' && { n: X_N }) })];
  }
  if ((m = /^(Regenerate|Tap|Untap) (?:each|all) (.+)$/.exec(s))) {
    const sp = single16(m[2]);
    if (sp) return [C9('massDo18', { s: JSON.stringify({ v: m[1].toLowerCase().replace('regenerate', 'regen'), spec: sp }) })];
  }
  if ((m = /^(.+?) can't (block|attack) this turn$/.exec(s)) && !/target|~/.test(m[1])) {
    const sp = single16(m[1].replace(/^All /, '').replace(/^./, (c) => c.toLowerCase()));
    if (sp) return [C9('massDo18', { s: JSON.stringify({ v: m[2] === 'block' ? 'noBlock' : 'noAttack', spec: sp }) })];
  }
  if ((m = /^Double target (.+?)'s power and toughness until end of turn$/.exec(s)) && (f = filterFrom(m[1]))) return [C9('doublePT18', { target: f })];
  if ((m = new RegExp(`^(Tap|Untap|Destroy|Exile|Return|Goad) (up to )?(?:${NUM_RE}|(one|two|three) or (two|three|four)|(X)) (?:other )?target (.+?)( to (?:their|its) owners?'s? hands?)?$`).exec(s))) {
    const v = m[1] === 'Return' ? (m[8] ? 'bounce' : '') : m[1].toLowerCase();
    const n = m[6] ? X_N : m[3] ? num(m[3]) : num(m[5]);
    const sp = m[7].replace(/\b(creatures|artifacts|enchantments|lands|planeswalkers|permanents)\b/g, (x) => x.slice(0, -1)).replace(/ and\/or /g, ' or ');
    const f = filterFrom(sp);
    if (v && f && (n > 1 || n === X_N) && (m[1] !== 'Return' || m[8])) return [C9('multiT18', { s: JSON.stringify({ v, n, f, upTo: !!m[2] || !!m[4] }) })];
  }
  if ((m = /^(?:~|It) deals damage equal to its power to (any target|target (.+)|that creature)$/.exec(s))) {
    if (m[1] === 'that creature') return [C9('powDmg18')];
    const f = m[2] ? filterFrom(m[2]) : 'any';
    if (!f) return undefined;
    return [C9('powDmg18', { target: f as PermanentFilter })];
  }
  if ((m = /^Return that card to (the battlefield under your control|the battlefield under its owner's control|its owner's hand)$/.exec(s))) return [C9('retThat18', { s: JSON.stringify({ dest: /hand/.test(m[1]) ? 'hand' : /owner/.test(m[1]) ? 'owner' : 'you' }) })];
  if ((m = /^(Target opponent|Target player|Each opponent|That player|Defending player) loses half (?:their|his or her) life, rounded up$/.exec(s))) {
    const w = m[1] === 'Each opponent' ? 'each' : m[1].startsWith('Target') ? 'target' : m[1] === 'Defending player' ? 'def' : 'that';
    return [C9('halfLife18', { s: JSON.stringify({ w }), ...(w === 'target' && { target: m[1] === 'Target opponent' ? 'opponent' : 'player' }) })];
  }
  if ((m = /^Detain target (.+)$/.exec(s)) && (f = filterFrom(m[1]))) return [C9('detain18', { target: f })];
  if (/^Manifest dread$/.test(s)) return [C9('dread18')];
  if ((m = /^(You may )?[Aa]ttach ~ to (?:it|that creature)$/.exec(s))) return [C9('attachSubj18', { s: JSON.stringify({ may: !!m[1] }) })];
  if ((m = new RegExp(`^(You may )?[Ss]earch your library for (a card|up to ${NUM_RE} cards|any number of cards) named ~, (?:reveal (?:it|them), )?put (?:it|them) (into your hand|onto the battlefield( tapped)?), then shuffle$`).exec(s))) {
    const n = m[2] === 'a card' ? 1 : m[2] === 'any number of cards' ? 99 : num(m[3]);
    return [C9('tutorName18', { s: JSON.stringify({ n, may: !!m[1] || m[2] !== 'a card', dest: m[4] === 'into your hand' ? 'hand' : m[5] ? 'bfT' : 'bf' }) })];
  }
  if ((m = new RegExp(`^Exile (target|up to ${NUM_RE} target|${NUM_RE} target) (?:(.+?) )?cards? from (a graveyard|an opponent's graveyard|target player's graveyard|target opponent's graveyard|a single graveyard)$`).exec(s))) {
    const spec = m[4] ? m[4].replace(/s$/, '') : '';
    if (spec && !spec16Ok(spec)) return undefined;
    const n = m[1] === 'target' ? 1 : num(m[2] ?? m[3]);
    return [C9('exGrave18', { s: JSON.stringify({ n, upTo: !!m[2], spec, w: /opponent/.test(m[5]) ? 'opp' : /target/.test(m[5]) ? 'target' : 'any', single: m[5] === 'a single graveyard' }) })];
  }
  // Ondata 21: "…becomes an artifact creature with power and toughness each equal to its mana value" e "that's still a land".
  if (/ that's still an? (?:land|artifact)(?= until end of turn$|$)/.test(s)) { const r = parseEffects(s.replace(/ that's still an? (?:land|artifact)/, '')); if (r) return r; }
  if ((m = /^(.+?) becomes an artifact creature with power and toughness each equal to its mana value( until end of turn)?$/.exec(s))) {
    const r = parseEffects(`${m[1]} becomes a 1/1 artifact creature${m[2] ?? ''}`);
    if (r?.length === 1 && r[0].kind === 'c9' && r[0].id === 'anim17') return [{ ...r[0], s: String(r[0].s).replace(/^\{/, '{"mv21":true,') } as Effect];
  }
  if ((m = /^(Until end of turn, )?(~|[Tt]arget (.+?)|It|That land) becomes? an? (?:(\d+)\/(\d+) )?((?:(?:white|blue|black|red|green|colorless)(?:,? and |, | ))*)((?:[A-Z][\w'-]+ )*)(artifact )?creature(?: with (.+?))?( until end of turn)?$/.exec(s))) {
    const eot = !!(m[1] || m[10]);
    if (m[1] && m[10]) return undefined;
    let kw: string[] = [];
    let every = false;
    if (m[9]) {
      let w = m[9];
      if (/ and all creature types$/.test(w) || w === 'all creature types') {
        every = true;
        w = w.replace(/,? ?(?:and )?all creature types$/, '');
      }
      if (w) {
        const k = kwList(w);
        if (!k) return undefined;
        kw = k;
      }
    }
    if (!m[4] && !every) return undefined;
    const cols = (m[6] ?? '').match(/white|blue|black|red|green/g) ?? [];
    const C: Record<string, string> = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' };
    const data = { p: Number(m[4] ?? 0), t: Number(m[5] ?? 0), kw, eot, every, c: cols.map((x) => C[x]), sub: (m[7] ?? '').trim(), art: !!m[8] };
    if (m[3]) {
      const f = filterFrom(m[3]);
      if (!f) return undefined;
      return [C9('anim17', { s: JSON.stringify(data), target: f })];
    }
    if (m[2] === 'It' || m[2] === 'That land') return [{ ...C9('anim17', { s: JSON.stringify(data) }), same: true } as Effect];
    return [C9('anim17', { s: JSON.stringify(data) })];
  }
  // Ondata 23: "<gruppo> gain <parole chiave> until end of turn" (gruppi con filtri: "with a counter on it", ecc.).
  if ((m = /^(?:Each )?(.+?) gains? ([a-z ,]+?) until end of turn$/.exec(s)) && !/target|~|\bthat\b|\bthose\b|^It\b/.test(m[1]) && / you control\b/.test(m[1])) {
    const g = single16(m[1].replace(/^(?:Each|each) /, '').replace(/ with (?:an? )?(\+1\/\+1 |-1\/-1 |)counters? on (?:it|them)$/, ' with a $1counter on it').replace(/^(.+?) you control (with .+)$/, '$1 $2 you control').replace(/^./, (c) => c.toLowerCase()));
    const kws = kwList(m[2]);
    if (g && kws?.length) return [C9('groupPump17', { s: g, n: 0, m: 0, inner: kws as never })];
  }
  if ((m = /^(?:Target (.+?)|~) has base power and toughness (\d+)\/(\d+) until end of turn$/.exec(s))) {
    const f = m[1] ? filterFrom(m[1]) : undefined;
    if (m[1] && !f) return undefined;
    return [C9('base17', { n: Number(m[2]), m: Number(m[3]), ...(f && { target: f }) })];
  }
  if ((m = /^You may put (?:a|an) (.+?) card from your hand onto the battlefield( tapped)?$/.exec(s)) && spec16Ok(m[1].replace(/ card (?:and\/)?or an? /g, ' or '))) return [C9('handToBf17', { s: m[1].replace(/ card (?:and\/)?or an? /g, ' or '), m: m[2] ? 1 : 0 })];
  if ((m = /^(.+?) get ([+-]\d+|[+-]X)\/([+-]\d+|[+-]X)(?: and gain (.+?))? until end of turn$/.exec(s)) && !/target|~|^Creatures you control$|^All creatures$/.test(m[1]) || (m = /^Creatures (target player) controls get ([+-]\d+)\/([+-]\d+)(?: and gain (.+?))? until end of turn$/.exec(s))) {
    const tp17 = m[1] === 'target player';
    const g = tp17 ? 'creature' : single16(m[1].replace(/^All (?=other )/, '').replace(/^(\w+) tokens\b/, (_x: string, w: string) => `token ${w.toLowerCase()}s`).replace(/^./, (c) => c.toLowerCase()));
    const kws = m[4] ? kwList(m[4]) : [];
    if (g && kws && !/X/.test(m[2] + m[3])) return [C9('groupPump17', { s: g, n: Number(m[2]), m: Number(m[3]), ...(kws.length && { inner: kws as never }), ...(tp17 && { target: 'player' }) })];
  }
  if ((m = new RegExp(`^Target player gains ${NUM_RE} life$`).exec(s)) && m[1] !== 'X') return [C9('gainTarget17', { n: num(m[1]), target: 'player' })];
  if (/^Draw that many cards$/.test(s)) return [C9('amt17', { s: 'draw' })];
  if (/^You gain that much life$/.test(s)) return [C9('amt17', { s: 'gain' })];
  if (/^Put that many \+1\/\+1 counters on ~$/.test(s)) return [C9('amt17', { s: 'ctr' })];
  if ((m = /^(?:~|It) deals that much damage to (any target|target creature|target player|target opponent)$/.exec(s))) return [C9('amt17', { s: 'dmg', target: m[1] === 'any target' ? 'any' : m[1] === 'target creature' ? 'creature' : m[1] === 'target opponent' ? 'opponent' : 'player' })];
  if (/^Each opponent loses that much life$/.test(s)) return [C9('amt17', { s: 'oppLose' })];
  if (/^Mill that many cards$/.test(s)) return [C9('amt17', { s: 'mill' })];
  if ((m = /^(Exile (?:target|another target) .+?)\. Return (?:that card|it|that creature|the exiled card) to the battlefield under (its owner's|your) control at the beginning of the next end step$/.exec(s))) {
    const ex = parseEffects(m[1]);
    if (ex?.length === 1 && ex[0].kind === 'exile') return [...ex, C9('retEnd17', { m: m[2] === 'your' ? 1 : 0 })];
  }
  if ((m = /^You gain life equal to (that creature's|its|the sacrificed creature's) (power|toughness)$/.exec(s))) return [C9('gainLki17', { s: m[2], m: m[1].startsWith('the sac') ? 1 : 0 })];
  if ((m = /^(You gain|Its controller gains) life equal to (?:its|that card's|that creature's|that permanent's) (mana value|power|toughness)$/.exec(s))) return [C9('gainLki17', { s: m[2] === 'mana value' ? 'mv' : m[2], m: 0, n: m[1] === 'You gain' ? 0 : 1 })];
  if ((m = /^~ deals damage equal to the sacrificed creature's (power|toughness) to (any target|target creature|target player or planeswalker|each opponent)$/.exec(s))) {
    const t = m[2] === 'any target' ? 'any' : m[2] === 'target creature' ? 'creature' : m[2] === 'each opponent' ? undefined : 'player';
    if (t === 'player') return undefined;
    return [C9('dmgSac17', { s: m[1], ...(t && { target: t }) })];
  }
  if (!/\. (?:Otherwise|If you don't),/.test(s) && (m = /^You may ([^.]+)\. (?:If|When) you do, ([^]+)$/.exec(s)) && !/^(pay|sacrifice|discard|exile|tap|return|remove|mill) /.test(m[1])) {
    const a = parseEffects(cap16(m[1]));
    const b = parseEffects(cap16(m[2]));
    if (a && b && !a.some(effectNeedsTarget) && !b.some(effectNeedsTarget)) return [C9('may', { inner: [...a, ...b] })];
  }
  // Guarda le prime N carte e prendine alcune (scelta del giocatore).
  { const d = dig17(s); if (d) return d; }
  // Ondata 23: "You may <costo>. If you don't, Y" = "Y unless you <costo>".
  if ((m = /^You may ((?:pay|sacrifice|discard|exile|tap|return|remove|mill) [^.]+)\. If you don't, ([^.]+)$/.exec(s)) && !/\bunless\b/.test(m[2])) {
    const r = parseEffectSentence(`${cap16(m[2])} unless you ${m[1]}`);
    if (r) return r;
  }
  // "You may pay/sacrifice/discard … . If you do, …": un costo facoltativo, poi il resto.
  // Ondata 22: "You may sacrifice a creature or discard a creature card. If you do, …": due costi a scelta.
  if (!/\. (?:Otherwise|If you don't),/.test(s) && (m = /^You may ((?:pay|sacrifice|discard|exile|tap|return|remove|mill) [^.]+?) or ((?:pay|sacrifice|discard|exile|tap|return|remove|mill) [^.]+)\. (?:If|When) you do, (.+)$/.exec(s))) {
    const c1 = mayCost17(m[1]);
    const c2 = mayCost17(m[2]);
    const inner = c1 && c2 && parseEffects(cap16(m[3]));
    if (c1 && c2 && inner) return [C9('mayOr22', { s: JSON.stringify({ c: [c1, c2], t: [m[1], m[2]] }) }), ...inner];
  }
  if (!/\. (?:Otherwise|If you don't),/.test(s) && (m = /^You may (pay [^.]+|sacrifice [^.]+|discard [^.]+|exile [^.]+ from your graveyard|tap [^.]+|return [^.]+ to (?:its|their) owner's hand|remove [^.]+|mill [^.]+|exert [^.]+|reveal (?:a|an) [^.]+ from your hand|behold (?:a|an) [^.]+)\. (?:If|When) you do, (.+)$/.exec(s))) {
    const c = rev23(m[1]) ?? mayCost17(m[1]);
    const inner = c && parseEffects(cap16(m[2]));
    return c && inner ? [C9('mayPay17', { s: JSON.stringify(c) }), ...inner] : undefined;
  }
  // "Quella creatura" / "it": il bersaglio precedente o l'oggetto dell'innesco.
  if ((m = /^(Destroy|Exile|Tap|Untap) (that creature|that permanent|it)( at end of combat)?$/.exec(s))) return [C9('subj17', { s: `${m[1].toLowerCase()}${m[3] ? 'Eoc' : ''}`, m: m[2] === 'it' ? 1 : 0 })];
  if ((m = /^~ deals (\d+) damage to (that creature|it)$/.exec(s))) return [C9('subj17', { s: 'damage', n: Number(m[1]), m: m[2] === 'it' ? 1 : 0 })];
  if ((m = /^That creature gets ([+-]\d+)\/([+-]\d+) until end of turn$/.exec(s))) return [C9('subj17', { s: 'pump', n: Number(m[1]), m: Number(m[2]) })];
  if ((m = /^Return (that creature|that permanent|that artifact|that enchantment|that land|that token|it) to its owner's hand$/.exec(s))) return [C9('subj17', { s: 'bounce', m: m[1] === 'it' ? 1 : 0 })];
  if ((m = /^(Destroy|Exile|Tap|Untap) (that artifact|that enchantment|that land|that token|that planeswalker)$/.exec(s))) return [C9('subj17', { s: m[1].toLowerCase(), m: 0 })];
  if ((m = /^(Sacrifice|Exile) (it|~|that creature|that token|the token) at the beginning of your next end step$/.exec(s))) return [C9('sacLater17', { s: m[1] === 'Exile' ? 'exileEnd' : 'end', m: m[2] === '~' ? 2 : 1 })];
  // "… for each …": lo stesso effetto moltiplicato.
  if ((m = /^(.+) for each (.+)$/.exec(s))) {
    const cnt = count17(m[2]);
    const base = cnt ? parseEffectSentence(m[1]) : undefined;
    if (cnt && base && base.length === 1 && 'n' in base[0] && typeof base[0].n === 'number' && base[0].n !== X_N && !('count' in base[0] && base[0].count)) return [{ ...base[0], count: `c17:${cnt}` } as Effect];
  }
  if ((m = /^(.+?) equal to (?:the number of )?(.+)$/.exec(s)) && !/\b(power|toughness|mana value|life)\b/.test(m[2])) {
    const cnt = count17(m[2]);
    const base = cnt ? parseEffectSentence(m[1].replace(/^You gain life$/, 'You gain 1 life').replace(/^~ deals damage to/, '~ deals 1 damage to').replace(/^Draw cards$/, 'Draw a card').replace(/^Each opponent loses life$/, 'Each opponent loses 1 life').replace(/^Mill cards$/, 'Mill a card')) : undefined;
    if (cnt && base && base.length === 1 && 'n' in base[0] && base[0].n === 1) return [{ ...base[0], count: `c17:${cnt}` } as Effect];
  }
  // Scambia forza e costituzione.
  if ((m = /^Switch target (.+?)'s power and toughness until end of turn$/.exec(s)) && (f = filterFrom(m[1]))) return [C9('switch17', { target: f })];
  if (/^Switch ~'s power and toughness until end of turn$/.test(s)) return [C9('switch17')];
  // "… and can't be blocked this turn".
  if ((m = /^(.+) and can't be blocked this turn$/.exec(s))) {
    const base = parseEffectSentence(`${m[1]} until end of turn`) ?? parseEffectSentence(m[1].replace(/ until end of turn$/, '') + ' until end of turn');
    if (base && base.length === 1 && base[0].kind === 'pump') return [base[0], C9('unblock17', { m: base[0].target ? 0 : 1 })];
  }
  if (/^~ can attack this turn as though it didn't have defender$/.test(s)) return [C9('noDefender17')];
  if ((m = /^Target (.+?) deals damage to itself equal to its power$/.exec(s)) && (f = filterFrom(m[1]))) return [C9('selfHit17', { target: f })];
  if (/^If that spell is countered this way, exile it instead of putting it into its owner's graveyard$/.test(s)) return [C9('ctrMove17', { s: 'exile' })];
  if (/^If that spell is countered this way, put it on top of its owner's library instead of into that player's graveyard$/.test(s)) return [C9('ctrMove17', { s: 'top' })];
  // Copie di sé e popolare.
  if ((m = new RegExp(`^Create ${NUM_RE} tokens? that(?:'s| are) (?:a )?cop(?:y|ies) of ~$`).exec(s))) return [C9('copySelf17', { n: num(m[1]) })];
  if (/^Populate$/.test(s)) return [C9('populate17')];
  // Ritorno di sé stessa dal cimitero (l'innesco funziona dal cimitero).
  if ((m = /^(?:You may )?[Rr]eturn ~ from your graveyard to (your hand|the battlefield)( tapped)?( and attacking)?( with a \+1\/\+1 counter on it)?$/.exec(s)) && (!m[3] || m[2])) return [C9('graveSelf17', { m: m[1] === 'your hand' ? 0 : m[3] ? 4 : m[2] ? 2 : 1, ...(m[4] && { n: 1 }) })];
  if ((m = /^Other creatures you control get ([+-]\d+)\/([+-]\d+)(?: and gain (.+?))? until end of turn$/.exec(s))) {
    const kws = m[3] ? parseKeywordList(m[3]) : [];
    if (kws) return [C9('pumpOthers17', { n: Number(m[1]), m: Number(m[2]), s: kws.join(',') })];
  }
  return undefined;
}

// ————— Ondata 17: costi generali delle abilità attivate —————

const W17 = '(a|an|one|two|three|four|five|six|seven|eight|nine|ten|X|\\d+)';

/** Una descrizione a parole al singolare ("untapped Elves" → "Elf"). */
function specSing17(s: string): string | undefined {
  const t = s.trim().split(' ').map((w) => (/^[A-Z]/.test(w) || /^(creatures|artifacts|enchantments|lands|permanents|tokens|planeswalkers|cards)$/.test(w) ? sing17(w) : w)).join(' ').replace(/ cards?$/, '').replace(/^cards?$/, '').replace(/,? and\/or /g, ' or ');
  return spec16Ok(t) ? t : undefined;
}

/** Legge una parte di costo nuova; true se l'ha aggiunta all'abilità. */
function cost17p(ab: ActivatedAbility, pt: string): boolean {
  const add = (c: Cost17) => ((ab.cost17 ??= []).push(c), true);
  if (groupOn30('activated')) { const c = costRule29(pt) as Cost17 | undefined; if (c) { if (!c.x24) return add(c); if (ab.xSac24) return false; ab.xSac24 = true; return add(c); } }
  if (W28) {
    if (/^Sacrifice another .+ or an? /.test(pt)) pt = pt.replace(/ or an? /, ' or ');
    pt = pt.replace(/^(Sacrifice (?:~ and )?an? [a-z]+) you control$/, '$1').replace(/^(Exile (?:two|three|four|five|seven) )other cards from your graveyard$/, '$1cards from your graveyard');
    if (/^Sacrifice enchanted (?:creature|permanent|land|artifact)$/.test(pt)) return add({ k: 'sacHost28', n: 1 });
  }
  let m: RegExpExecArray | null;
  if ((m = /^Blight (\d+)$/.exec(pt))) return add({ k: 'blight21', n: Number(m[1]), spec: 'creature' });
  const n = (s: string) => (s === 'X' ? 1 : num(s));
  if (/^(?:\{(?:\d+|[WUBRGC]|[WUBRG]\/P|2\/[WUBRG]|[WUBRG]\/[WUBRG]|S)\})+$/.test(pt) && pt.includes('{S}')) { ab.mana += pt; return true; }
  if ((m = new RegExp(`^Pay ${W17} \\{E\\}$`).exec(pt))) { ab.energy = (ab.energy ?? 0) + n(m[1]); return true; }
  if ((m = /^Sacrifice (an? [A-Za-z]+) and (an? [A-Za-z]+)$/.exec(pt))) { const n0 = (ab.cost17 ?? []).length; if (cost17p(ab, `Sacrifice ${m[1]}`) && cost17p(ab, `Sacrifice ${m[2]}`)) return true; if (ab.cost17) ab.cost17.length = n0; return false; }
  if ((m = /^Sacrifice X (.+)$/.exec(pt))) { const sp = specSing17(m[1]); if (sp) { ab.xSac24 = true; return add({ k: 'sac', n: 0, spec: sp, x24: true }); } }
  if ((m = new RegExp(`^Sacrifice (another|${W17})( other)? (.+)$`).exec(pt)) && m[1] !== 'X') {
    const sp = specSing17(m[4]);
    if (sp === undefined || !sp) return false;
    return add({ k: 'sac', n: m[1] === 'another' ? 1 : n(m[1]), spec: sp, other: m[1] === 'another' || !!m[3] });
  }
  if ((m = new RegExp(`^Tap (another|${W17})( other)? untapped (.+?) you control$`).exec(pt)) && m[1] !== 'X') {
    const sp = specSing17(m[4]);
    if (sp === undefined) return false;
    return add({ k: 'tap', n: m[1] === 'another' ? 1 : n(m[1]), spec: sp, other: m[1] === 'another' || !!m[3] });
  }
  if ((m = new RegExp(`^Return (another|${W17})( other)? (.+?) you control to (?:its|their) owner's hand$`).exec(pt)) && m[1] !== 'X') {
    const sp = specSing17(m[4]);
    if (sp === undefined) return false;
    return add({ k: 'bounce', n: m[1] === 'another' ? 1 : n(m[1]), spec: sp, other: m[1] === 'another' || !!m[3] });
  }
  if ((m = new RegExp(`^Exile ${W17} (.*?)cards? from your graveyard$`).exec(pt)) && m[1] !== 'X') {
    const sp = specSing17(m[2]);
    if (sp === undefined) return false;
    return add({ k: 'exileGrave', n: n(m[1]), spec: sp });
  }
  if ((m = new RegExp(`^Exile (another|${W17})( other)? (.+?) you control$`).exec(pt)) && m[1] !== 'X') {
    const sp = specSing17(m[4]);
    if (sp === undefined) return false;
    return add({ k: 'exileYou', n: m[1] === 'another' ? 1 : n(m[1]), spec: sp, other: m[1] === 'another' || !!m[3] });
  }
  if ((m = new RegExp(`^Discard ${W17} (.*?)cards? at random$`).exec(pt)) && m[1] !== 'X') return add({ k: 'discardRandom', n: n(m[1]) });
  if (pt === 'Discard your hand') return add({ k: 'discardHand', n: 0 });
  if ((m = new RegExp(`^Discard ${W17} (.*?)cards?$`).exec(pt)) && m[1] !== 'X') {
    const sp = specSing17(m[2]);
    if (sp === undefined) return false;
    return add({ k: 'discard', n: n(m[1]), spec: sp });
  }
  if ((m = new RegExp(`^Mill ${W17} cards?$`).exec(pt)) && m[1] !== 'X') return add({ k: 'mill', n: n(m[1]) });
  if ((m = new RegExp(`^Remove ${W17} counters? from ~$`).exec(pt)) && m[1] !== 'X') return add({ k: 'rmAny', n: n(m[1]) });
  if ((m = new RegExp(`^Remove ${W17} (\\+1/\\+1|-1/-1|[a-z]+) counters? from ~$`).exec(pt)) && m[1] !== 'X' && m[2] !== 'loyalty') return add({ k: 'ctrSelf', n: n(m[1]), ctr: m[2] });
  if ((m = new RegExp(`^Remove ${W17} (\\+1/\\+1|-1/-1|[a-z]+) counters? from (?:among )?(?:${W17} )?(.+?) you control$`).exec(pt)) && m[1] !== 'X') {
    const sp = specSing17(m[4]);
    if (sp === undefined) return false;
    return add({ k: 'rmAmong', n: n(m[1]), ctr: m[2], spec: sp });
  }
  if (/^Return ~ to its owner's hand$/.test(pt)) return add({ k: 'selfBounce', n: 1 });
  if (pt === 'Exert ~') return add({ k: 'exert', n: 1 });
  if (W29) {
    // Ondata 29: costi con X (la X si sceglie attivando) e costi registrati.
    let x: RegExpExecArray | null;
    const xc = (c: Cost17) => { if (ab.xSac24 || (ab.x11 && !groupOn30('activated'))) return false; ab.xSac24 = true; return add(c); };
    if ((x = /^Remove X (\+1\/\+1|-1\/-1|[a-z]+) counters from ~$/.exec(pt)) && x[1] !== 'loyalty') return xc({ k: 'ctrSelf', n: 0, ctr: x[1], x24: true });
    if ((x = /^Remove X (\+1\/\+1|-1\/-1|[a-z]+) counters from among (.+?) you control$/.exec(pt))) { const sp = specSing17(x[2]); return sp !== undefined && xc({ k: 'rmAmong', n: 0, ctr: x[1], spec: sp, x24: true }); }
    if ((x = /^Tap X untapped (.+?) you control$/.exec(pt))) { const sp = specSing17(x[1]); return sp !== undefined && xc({ k: 'tap', n: 0, spec: sp, x24: true }); }
    if ((x = /^Exile X (.*?)cards from your graveyard$/.exec(pt))) { const sp = specSing17(x[1]); return sp !== undefined && xc({ k: 'exileGrave', n: 0, spec: sp, x24: true }); }
    if ((x = /^Sacrifice X other (.+)$/.exec(pt))) { const sp = specSing17(x[1]); return !!sp && xc({ k: 'sac', n: 0, spec: sp, other: true, x24: true }); }
    const c = costRule29(pt); if (c) return (c as Cost17).x24 ? xc(c as unknown as Cost17) : add(c as unknown as Cost17);
  }
  if (!W28) return false;
  // Ondata 28.
  if ((m = /^Exile the top (?:([a-z]+) )?cards? of your (library|graveyard)$/.exec(pt)) && (!m[1] || NUM[m[1]])) return add({ k: 'exTop28', n: m[1] ? NUM[m[1]] : 1, ctr: m[2] });
  if ((m = /^Exile the top ([a-z]+) card of your graveyard$/.exec(pt)) && spec16Ok(m[1])) return add({ k: 'exTop28', n: 1, ctr: 'graveyard', spec: m[1] });
  if ((m = /^Collect evidence (\d+)$/.exec(pt))) return add({ k: 'evid28', n: Number(m[1]) });
  if (pt === 'Forage') return add({ k: 'forage28', n: 1 });
  if ((m = /^Put (an?|two|three) (\+1\/\+1|-1\/-1|[a-z]+) counters? on ~$/.exec(pt))) return add({ k: 'putCtr28', n: num(m[1]), ctr: m[2] });
  if ((m = /^Remove a counter from (another|an?) (.+?)( you control)?$/.exec(pt)) && m[3]) { const sp = specSing17(m[2]); if (sp !== undefined && !/ or /.test(sp)) return add({ k: 'rmOne28', n: 1, spec: sp === 'permanent' ? '' : sp, ...(m[1] === 'another' && { other: true }) }); }
  if (pt === 'Pay half your life, rounded up') return add({ k: 'half28', n: 1 });
  if (pt === 'Discard another card named ~') return add({ k: 'discNm28', n: 1 });
  if (/^Put a card an opponent owns from exile into that player's graveyard$/.test(pt)) return add({ k: 'proc28', n: 1 });
  if ((m = /^Sacrifice (another|an?|two|three) (.+?) or (?:an?|another) (.+)$/.exec(pt))) { const sp = specSing17(`${m[2]} or ${m[3]}`); if (sp) return add({ k: 'sac', n: m[1] === 'another' ? 1 : n(m[1]), spec: sp, other: m[1] === 'another' }); }
  if ((m = /^Sacrifice ~ and (?:an?|another) (.+)$/.exec(pt))) { const sp = specSing17(m[1]); if (sp) { add({ k: 'sac', n: 1, spec: sp, other: true }); return add({ k: 'sacSelf', n: 1 }); } }
  return false;
}

/** Ondata 17: un costo facoltativo ("you may pay {2}", "sacrifice a creature", "discard a card"…). */
export interface MayCost17 {
  mana?: string;
  life?: number;
  energy?: number;
  cost17?: Cost17[];
  /** Ondata 20: "… or pay {N}": in alternativa si paga questo mana. */
  orPay20?: string;
  /** Ondata 23: "reveal a X card from your hand" / "behold a X" (spec; beh23 = anche un permanente che controlli). */
  rev23?: string;
  beh23?: boolean;
}

function mayCost17(x: string): MayCost17 | undefined {
  let m: RegExpExecArray | null;
  if ((m = /^pay ((?:\{(?:\d+|[WUBRGC]|[WUBRG]\/P|2\/[WUBRG]|[WUBRG]\/[WUBRG])\})+)$/.exec(x))) return { mana: m[1] };
  if ((m = /^pay (\d+) life$/.exec(x))) return { life: Number(m[1]) };
  if ((m = /^pay ((?:\{(?:\d+|[WUBRGC])\})+) and (\d+) life$/.exec(x))) return { mana: m[1], life: Number(m[2]) };
  if ((m = /^pay ((?:\{E\})+)$/.exec(x))) return { energy: m[1].length / 3 };
  if (/^sacrifice (?:~|it|him|her)$/.test(x)) return { cost17: [{ k: 'sacSelf', n: 1 }] };
  const ab = { mana: '', energy: 0 } as ActivatedAbility;
  const parts = x.split(/ and (?=(?:sacrifice|discard|exile|tap|pay|remove|mill) )/);
  for (const pt of parts) {
    const t = cap16(pt);
    if (t === 'Discard a card') (ab.cost17 ??= []).push({ k: 'discard', n: 1, spec: '' });
    else if (/^Sacrifice (?:a|an) (land|creature|artifact|enchantment|permanent)$/.test(t)) (ab.cost17 ??= []).push({ k: 'sac', n: 1, spec: t.replace(/^Sacrifice an? /, '') });
    else if ((m = /^Pay (\d+) life$/.exec(t))) ab.payLife = Number(m[1]);
    else if (!cost17p(ab, t)) return undefined;
  }
  if (ab.mana || ab.cost17?.some((c) => c.k === 'selfBounce' || c.k === 'exert' || c.k === 'rmAny' || c.k === 'ctrSelf')) {
    if (ab.mana) return undefined;
  }
  return { ...(ab.cost17 && { cost17: ab.cost17 }), ...(ab.energy && { energy: ab.energy }), ...(ab.payLife && { life: ab.payLife }) };
}

/** "Look at the top N cards of your library. You may reveal a creature card from among them and put it into your hand. Put the rest on the bottom…" */
function dig17(s0: string): Effect[] | undefined {
  // Ondata 23: "Look at the top X cards of your library, where X is …. …".
  const wx = /^((?:Look at|Reveal) the top X cards of your library), where X is ([^.]+?)\. (.+)$/.exec(s0);
  if (wx) {
    const c = /^~'s power$|^its power$/.test(wx[2]) ? { c: 'selfPow19', mul: 1, plus: 0 } : cnt19(wx[2]);
    const r = c && !/\bX\b/.test(wx[3]) ? dig17(`${wx[1].replace(' X ', ' TEN23 ')}. ${wx[3]}`) : undefined;
    if (r?.length === 1 && r[0].kind === 'c9') return [{ ...r[0], n: 1, count: `c19:${JSON.stringify(c)}` } as Effect];
    return undefined;
  }
  const s = s0.replace(' TEN23 ', ' ten ');
  const N = '(a|an|one|two|three|four|five|six|seven|eight|nine|ten|X|\\d+)';
  let m = new RegExp(`^Look at the top (?:${N} )?cards? of your library\\. (You may reveal|You may put|Reveal|Put) (a|an|one|two|three|up to (?:one|two|three|four|five|X|\\d+)|any number of) (.+?) from among them(?: and put (?:it|that card|them|those cards|the revealed cards?) (into your hand)| (onto the battlefield(?: tapped and attacking(?: that player)?| tapped)?|into your hand|into your graveyard))\\. Put the rest (on the bottom(?: of your library)? in (?:a random|any) order|into your graveyard|(?:back )?on top of your library in any order)$`).exec(s);
  let n: number, min: number, max: number, spec: string, dest: string, rest: string;
  if (m) {
    n = m[1] ? (m[1] === 'X' ? -1 : num(m[1])) : 1;
    const may = m[2].startsWith('You may');
    const q = m[3];
    max = /^any number/.test(q) ? 99 : /^up to/.test(q) ? (q.endsWith('X') ? -1 : num(q.replace(/^up to /, ''))) : /^(a|an|one)$/.test(q) ? 1 : num(q);
    min = may || /^(up to|any number)/.test(q) ? 0 : max;
    const sp = m[4].replace(/ cards?(?= with|$)/, '').replace(/^cards?$/, '');
    if (!spec16Ok(sp)) return dig20(s);
    spec = sp;
    dest = m[5] ?? m[6];
    rest = m[7];
  } else {
    m = new RegExp(`^Look at the top ${N} cards of your library\\. Put (up to )?${N} of (?:them|those cards|those) into your hand and the (?:rest|other|others) (on the bottom(?: of your library)? in (?:a random|any) order|into your graveyard|(?:back )?on top of your library in any order)$`).exec(s);
    if (!m) return dig20(s);
    n = m[1] === 'X' ? -1 : num(m[1]);
    if (m[3] === 'X') return undefined;
    max = num(m[3]);
    min = m[2] ? 0 : max;
    m = [m[0], m[1], m[3], m[4]] as unknown as RegExpExecArray;
    spec = '';
    dest = 'into your hand';
    rest = m[3];
  }
  if (max === -1) return undefined;
  const d = dest === 'into your hand' ? 'hand' : dest === 'into your graveyard' ? 'grave' : /attacking/.test(dest) ? 'bfTA' : dest.endsWith('tapped') ? 'bfT' : 'bf';
  return [C9('dig17', { n: n === -1 ? X_N : n, s: JSON.stringify({ spec, min, max, d, rest: rest.startsWith('into') ? 'grave' : /\btop\b/.test(rest) ? 'top' : 'bottom' }) })];
}

// ————— Ondata 18: inneschi con condizione ("When ~ enters, if you attacked this turn, …") —————
const W18N: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, thirteen: 13, fifteen: 15, twenty: 20, thirty: 30 };
const n18 = (w: string) => W18N[w] ?? Number(w);
/** La condizione a parole in un codice per il motore. */
export function cond18(c: string): string | undefined {
  // Ondata 29: le uscite anticipate di `cond18a` non fermano più le condizioni del registro.
  if (W29 && areaOn29('triggers') && c === "it's a creature") return 'objIs22:creature';
  if (W29 && area29() !== 'triggers') { const k = readRule29('cond', c); if (k) return k; }
  return cond18a(c) ?? (W29 ? cond28(c) ?? readRule29('cond', c) : undefined);
}
function cond18a(c: string): string | undefined {
  let m: RegExpExecArray | null;
  { const ng = /^NOT⟨(.+)⟩$/.exec(c); if (ng) { const k = cond18(ng[1]); return k && !k.includes('¦') && !k.startsWith('not22:') ? `not22:${k}` : undefined; } }
  // Ondata 21.
  if (c === "you've cast an instant or sorcery spell this turn") return 'isCast21:1';
  if ((m = /^you've cast (two|three|four) or more (?:instant and\/or sorcery |instant and sorcery )?spells this turn$/.exec(c))) return `${/instant/.test(c) ? 'isCast21' : 'casts21'}:${W18N[m[1]]}`;
  if (/^an opponent (?:was|has been) dealt damage this turn$/.test(c)) return 'oppLost18';
  // Ondata 26: "a player was dealt combat damage by a Zombie this turn" (Lost Monarch of Ifnir).
  if ((m = /^(a player|an opponent) (?:was|has been) dealt combat damage (?:by an? (.+?) )?this turn$/.exec(c)) && (!m[2] || spec16Ok(m[2]))) return `cdh26:${m[1] === 'a player' ? 'any' : 'opp'}:${m[2] ?? ''}`;
  if ((m = /^(?:there are (two|three|four|five|six|seven|eight|nine|ten|\d+) or more ([a-z]+|\+1\/\+1|-1\/-1) counters on (?:~|it)|(?:~|it) has (a|an|one|two|three|four|five|six|seven|eight|nine|ten|\d+) or more ([a-z]+|\+1\/\+1|-1\/-1) counters on (?:~|it))$/.exec(c))) return `nctr21:${n18(m[1] ?? m[3])}:${m[2] ?? m[4]}`;
  if (c === '~ is blocked') return 'blocked21';
  if (c === 'the gift was promised') return 'gift23';
  if ((m = /^(?:an?|one or more|any) (.+?) (?:cards? )?(?:was|were|is|are) (discarded|milled|exiled|sacrificed|put into (?:your|a|their) graveyard) this way$/.exec(c))) {
    const k = cnt19(`the number of ${m[1]} cards ${m[2]} this way`) ?? cnt19(`the number of ${m[1]} ${m[2]} this way`);
    if (k) return `cntC23:1:c19:${JSON.stringify(k)}`;
  }
  if (c === "the gift wasn't promised") return 'not22:gift23';
  // Ondata 22.
  if (c === "it's the declare attackers step") return 'atkStep22';
  if (c === '~ is untapped') return 'untapped22';
  if (c === '~ is tapped') return 'tapped22';
  if (c === "you're the monarch") return 'monarch22';
  if (c === '~ is attached to a creature') return 'attached22';
  if (c === '~ is enchanted') return 'enchanted22';
  if (c === '~ is attacking') return 'attacking22';
  if (c === "it's the declare blockers step") return 'blkStep22';
  if (c === 'you descended this turn') return 'desc21';
  if ((m = /^there are (two|three|four|five|six|seven) or more mana values among cards in your graveyard$/.exec(c))) return `mvs21:${W18N[m[1]]}`;
  if ((m = /^X is (\d+) or more$/.exec(c))) return `xGe21:${m[1]}`;
  if ((m = /^at least (two|three|four|five|six|seven|eight|\d+) mana was spent to cast (?:it|that spell)$/.exec(c)) || (m = /^(two|three|four|five|six|seven|eight|\d+) or more mana was spent to cast (?:it|that spell)$/.exec(c))) return `spent21:${W18N[m[1]] ?? Number(m[1])}`;
  const T: Record<string, string> = {
    'you cast it': 'wasCast',
    'it was cast': 'wasCast',
    'you attacked this turn': 'raid18',
    'you attacked with a creature this turn': 'raid18',
    'a creature died this turn': 'died18',
    'a permanent left the battlefield under your control this turn': 'revolt15',
    'a permanent you controlled left the battlefield this turn': 'revolt15',
    'you gained life this turn': 'gl18:1',
    'there are four or more card types among cards in your graveyard': 'delirium18',
    '~ is tapped': 'tapped18',
    '~ is untapped': 'untapped18',
    "you've cast a noncreature spell this turn": 'nc18',
    "you're the monarch": 'monarch18',
    'there is no monarch': 'noMonarch18',
    'you have the initiative': 'initiative18',
    'you have no cards in hand': 'hand0',
    'you control your commander': 'cmdr18',
    'there are seven or more cards in your graveyard': 'grave7',
    'seven or more cards are in your graveyard': 'grave7',
    "it's your turn": 'myTurn18',
    "it's not your turn": 'notMyTurn18',
    'no creatures are on the battlefield': 'noCr18',
    'an opponent has three or more poison counters': 'poison18',
    'an opponent controls more creatures than you': 'moreCr18',
    'an opponent controls more lands than you': 'fewerLands',
    'you have more life than each opponent': 'mostLife18',
    'an opponent has more life than you': 'lessLife18',
    "it's a creature": 'selfCr18',
    "you've completed a dungeon": 'dungeon18',
    'you completed a dungeon': 'dungeon18',
    'you control three or more creatures with different powers': 'coven18',
    'a nonland permanent left the battlefield this turn or a spell was warped this turn': 'void18',
    'a nonland permanent left the battlefield this turn': 'void18',
    'an opponent lost life this turn': 'oppLost18',
    'you cast it from your hand': 'fromHand18',
    'it was cast from your hand': 'fromHand18',
    'a creature died under your control this turn': 'diedMine18',
    '~ is equipped': 'equipped19',
    '~ is enchanted': 'enchanted19',
    '~ is enchanted or equipped': 'encEq19',
    '~ is monstrous': 'monstrous19',
    '~ is renowned': 'renowned19',
    '~ is attacking': 'atk19',
    '~ is attacking alone': 'alone21',
    "~ is attacking or blocking": 'atkBlk19',
    '~ is blocking': 'blk19',
    "it's attacking": 'atk19',
    '~ is paired with another creature': 'paired19',
    'you control another multicolored permanent': 'multiOther19',
    '~ entered this turn': 'entered19',
    '~ attacked this turn': 'attacked19',
    "you have the city's blessing": 'blessing19',
    "you've lost life this turn": 'lostLife19',
    'you have more cards in hand than each opponent': 'mostHand19',
    "~ is modified": 'modified19',
    "~ is your Ring-bearer": 'ringBearer19',
    "~ is on the battlefield": 'onBf19',
    "you've committed a crime this turn": 'crime19',
    "it's night": 'night19',
    "you've cast another spell this turn": 'cast19',
  };
  if (T[c]) return T[c];
  if ((m = /^(?:(a|an|another) (.+?) entered the battlefield under your control|you had (another|a|an) (.+?) enter the battlefield under your control|(one or more|another|a|an) (.+?) you control entered) this turn$/.exec(c))) {
    const w = m[1] ?? m[3] ?? m[5];
    const sp = (m[2] ?? m[4] ?? m[6]).replace(/s$/, '');
    if (spec16Ok(sp)) return `ent20:${w === 'another' ? 'o' : ''}:${sp}`;
  }
  if (c === 'no opponent has more life than that player') return 'atkTop20';
  if ((m = /^you gained (\d+|two|three|four|five) or more life this turn$/.exec(c))) return `gl18:${n18(m[1])}`;
  if ((m = /^~ is an? (artifact|enchantment|creature|land)$/.exec(c))) return `selfType18:${m[1][0].toUpperCase()}${m[1].slice(1)}`;
  if ((m = /^you have (\d+) or less life$/.exec(c))) return `lifeLe18:${m[1]}`;
  if ((m = /^your opponents control (\w+) or more creatures$/.exec(c))) return `oppCr19:${n18(m[1])}`;
  if ((m = /^you control (another|no|no other) (.+?)$/.exec(c))) {
    const k = cond18(`you control a ${m[2].replace(/^(\w+)s\b/, '$1').replace(/^([A-Z][a-z]+)s$/, '$1')}`);
    if (!k?.startsWith('ctrl18:1:')) return undefined;
    return `${m[1] === 'another' ? 'ctrlO19' : m[1] === 'no' ? 'none19' : 'noneO19'}:${k.slice(9)}`;
  }
  if ((m = /^an opponent controls (a|an|two|three|four|five|six|seven) (?:or more )?(.+?)$/.exec(c))) {
    const k = cond18(`you control a ${m[2].replace(/s$/, '')}`);
    if (!k?.startsWith('ctrl18:1:')) return undefined;
    return `oppCtl19:${n18(m[1])}:${k.slice(9)}`;
  }
  if ((m = /^an opponent has drawn (\w+) or more cards this turn$/.exec(c))) return `oppDrew19:${n18(m[1])}`;
  if ((m = /^~ has (a|an|one|two|three|four|five|six|seven|eight|nine|ten)(?: or more)? (\+1\/\+1 |oil |fire |shield |\w+ )?counters? on (?:it|him|her)$/.exec(c))) return `ctr19:${n18(m[1] === 'a' || m[1] === 'an' ? 'one' : m[1])}:${(m[2] ?? '').trim()}`;
  if ((m = /^you've drawn (\w+) or more cards this turn$/.exec(c))) return `drawn19:${n18(m[1])}`;
  if ((m = /^you have (\w+) or more cards in hand$/.exec(c))) return `handGe19:${n18(m[1])}`;
  if ((m = /^you have exactly (\w+) cards in (?:your )?hand$/.exec(c)) && n18(m[1]) >= 0) return `handEq27:${n18(m[1])}`;
  if ((m = /^you have (\w+) or fewer cards in hand$/.exec(c))) return `handLe19:${n18(m[1])}`;
  if ((m = /^there are (\w+) or more creature cards in your graveyard$/.exec(c))) return `graveCr19:${n18(m[1])}`;
  if ((m = /^there are (\w+) or more cards in your graveyard$/.exec(c))) return `graveN19:${n18(m[1])}`;
  if ((m = /^(?:there's an? |there is an? |an? )([a-zA-Z ,]+?) cards? (?:is )?in your graveyard$/.exec(c)) && spec16Ok(m[1].replace(/ or /g, ' or '))) return `graveSp20:1:${m[1]}`;
  if ((m = /^(?:there are|you have) (\w+) or more ([a-zA-Z ,]+?) cards in your graveyard$/.exec(c)) && n18(m[1]) && spec16Ok(m[2])) return `graveSp20:${n18(m[1])}:${m[2]}`;
  if ((m = /^~'s power is (\d+) or greater$/.exec(c))) return `selfPow19:${m[1]}`;
  if ((m = /^you control exactly (\w+) (creatures?|lands?)$/.exec(c))) return `exact19:${n18(m[1] === 'one' ? 'one' : m[1])}:${m[2].replace(/s$/, '')}`;
  if ((m = /^an opponent has (\w+) or more cards in their graveyard$/.exec(c))) return `oppGrave19:${n18(m[1])}`;
  if ((m = /^your devotion to (white|blue|black|red|green)(?: and (white|blue|black|red|green))? is less than (\w+)$/.exec(c))) return `devLt19:${n18(m[3])}:${m[1]}${m[2] ? `,${m[2]}` : ''}`;
  if ((m = /^you have (\d+) or more life$/.exec(c))) return `lifeGe18:${m[1]}`;
  if ((m = /^defending player controls (.+)$/.exec(c))) {
    // Ondata 20: per le creature che attaccano.
    const k = cond18(`you control ${m[1]}`);
    return k?.startsWith('ctrl18:') ? `dctl20:${k.slice(7)}` : undefined;
  }
  if ((m = /^creatures you control have total power (\d+) or greater$/.exec(c))) return `pow18:${m[1]}`;
  if ((m = /^you control (a|an|one|two|three|four|five|six|seven|eight|nine|ten|\d+)(?: or more)? (other |tapped |untapped |other tapped |other untapped )?(.+?)$/.exec(c)) && m[2]) {
    const k = cond18(`you control ${m[1]}${/or more/.test(c) ? ' or more' : ''} ${m[3]}`);
    return k?.startsWith('ctrl18:') ? `${k.split(':').slice(0, 2).join(':')}:${m[2]}${k.split(':').slice(2).join(':')}` : undefined;
  }
  if ((m = /^you control (a|an|two|three|four|five|six|seven|eight|nine|ten)(?: or more)? (.+?)$/.exec(c))) {
    const sp = m[2].replace(/\b(creatures|artifacts|enchantments|lands|planeswalkers|permanents|tokens)\b/, (x) => x.slice(0, -1)).replace(/\b[A-Z][a-z]+s\b/, (w) => (w === 'Plains' ? w : sing17(w))).replace(/\bwith (power|toughness|mana value) (\d+) or (greater|less)$/, 'with $1 $2 or $3');
    if ((m[1] === 'a' || m[1] === 'an') && /or more/.test(c)) return cond22(c);
    if (!spec16Ok(sp)) return cond22(c);
    return `ctrl18:${n18(m[1])}:${sp}`;
  }
  return cond22(c) ?? (W28 ? cond28(c) : undefined) ?? (W29 ? readRule29('cond', c) : undefined);
}
/** Ondata 22: negazioni e combinazioni di condizioni ("you don't control a Faerie", "A or B"). */
let COND22_DEPTH = 0;
function cond22(c: string): string | undefined {
  if (COND22_DEPTH > 2) return undefined;
  COND22_DEPTH++;
  try {
    let m: RegExpExecArray | null;
    if (/^you have a full party$/.test(c)) return 'fullParty22';
    // Ondata 23: condizioni con conteggi di questo turno.
    { const ne = /^(\w+) or more nonland permanents entered the battlefield under your control this turn$/.exec(c); if (ne && n18(ne[1])) return `nlEnt23:${n18(ne[1])}`; }
    if (/^a card left your graveyard this turn$/.test(c)) return 'gyL23';
    { const mc = /^(white|blue|black|red|green) is the most common color among all permanents or is tied for most common$/.exec(c); if (mc) return `mostCol23:${COLOR_OF[mc[1]]}`; }
    if (/^~ hasn't dealt damage yet$/.test(c)) return 'noDmgYet23';
    if (/^enchanted (?:permanent|artifact|land|enchantment) is a creature$/.test(c)) return 'hostCr23';
    if (/^enchanted (?:permanent|artifact|land|enchantment) (?:isn't|is not) a creature$/.test(c)) return 'not22:hostCr23';
    if (/^there are no cards in your graveyard$/.test(c)) return 'gy0_23';
    { const hk = /^~ has ([a-z ]+)$/.exec(c); if (hk && (KNOWN_KEYWORDS as readonly string[]).includes(hk[1])) return `hasKw23:${hk[1]}`; }
    if (/^your life total is greater than your starting life total$/.test(c)) return 'lifeGe18:41';
    if (/^your life total is (?:greater than or equal to|at least) your starting life total$/.test(c)) return 'lifeGe18:40';
    { const ac = /^any player controls an? (white|blue|black|red|green) permanent$/.exec(c); if (ac) return `anyCol23:${COLOR_OF[ac[1]]}`; }
    { const nc = /^you've cast (\w+) or more noncreature spells this turn$/.exec(c); if (nc && n18(nc[1])) return `ncN23:${n18(nc[1])}`; }
    { const ll = /^a library has (\w+) or fewer cards in it$/.exec(c); if (ll) return `libLe23:${({ twenty: 20, ten: 10, five: 5 } as Record<string, number>)[ll[1]] ?? Number(ll[1])}`; }
    { const st = /^you(?:'ve)? sacrificed (an|a|two|three|four|five)(?: or more)?\b ?(.*?) this turn$/.exec(c); if (st) { const sp = st[2] ? (sing23(st[2]) ?? st[2]) : 'permanent'; if (spec16Ok(sp)) return `sacT23:${n18(st[1] === 'a' || st[1] === 'an' ? 'one' : st[1])}:${sp}`; } }
    { const no = /^no opponent controls (.+)$/.exec(c); if (no) { const k = cond18(`an opponent controls ${no[1]}`); if (k && !k.includes('¦')) return `not22:${k}`; } }
    if (/^~ has no \+1\/\+1 counters on it$/.test(c)) return 'not22:hasCtr22:+1/+1';
    if (/^~ has no (\w+) counters on it$/.test(c)) { const k = /^~ has no (\w+) counters on it$/.exec(c)![1]; return `not22:hasCtr22:${k}`; }
    { const tc = /^~ has (twenty|fifteen|twelve|eleven|ten|\d+) or more (\w+) counters on it$/.exec(c); if (tc) return `ctrN23:${({ twenty: 20, fifteen: 15, twelve: 12, eleven: 11, ten: 10 } as Record<string, number>)[tc[1]] ?? Number(tc[1])}:${tc[2]}`; }
    if (/^a player has no cards in hand$/.test(c)) return 'anyHand0_23';
    if (/^there are no creatures on the battlefield$/.test(c)) return 'noCr18';
    { const ol = /^an opponent has (\d+) or less life$/.exec(c); if (ol) return `oppLifeLe23:${ol[1]}`; }
    if (/^another creature died this turn$/.test(c)) return 'died18';
    if (/^(?:~|it) was cast from (?:a|your) graveyard$/.test(c)) return 'from23:gy';
    if (/^(?:~|it) was cast from exile$/.test(c)) return 'from23:exile';
    if (/^you cast (?:~|it) from anywhere other than your hand$/.test(c)) return 'from23:nothand';
    if (/^you (?:didn't|did not) play a land this turn$/.test(c)) return 'noLand23';
    if (/^(?:it's|~ is) attacking the player with the most life or tied for most life$/.test(c)) return 'atkMost24';
    if (/^(?:it's|~ is) attacking the player with the (?:fewest|least) life or tied for (?:fewest|least) life$/.test(c)) return 'atkLeast24';
    if (c === "it's renowned") return cond18('~ is renowned');
    { const sm = /^that spell has mana value (\d+) or (greater|less)$/.exec(c); if (sm) return cond18(`that spell's mana value is ${sm[1]} or ${sm[2]}`); }
    { const th = /^(?:that player|they) (?:has|have) (no|one or more|(?:a|an|one|two|three|four|five|six|seven|\d+) or (?:more|fewer)) cards? in (?:hand|their hand)$/.exec(c);
      if (th) { const w = th[1]; const w0 = w.split(' ')[0]; const n = w === 'no' ? 0 : /^\d+$/.test(w0) ? Number(w0) : ({ a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7 } as Record<string, number>)[w0] ?? 1; const k = w === 'no' || / fewer$/.test(w) ? 'le' : 'ge'; return `thpHand23:${k}:${n}`; } }
    { const hd = /^it had (?:(a|an|one|two|three|\d+|one or more|no) )?(?:([+-]1\/[+-]1|[a-z]+) )?counters? on it$/.exec(c); if (hd) return `had23:${hd[2] ?? 'any'}:${hd[1] === 'no' ? 0 : !hd[1] ? 1 : /^\d+$/.test(hd[1]) ? hd[1] : hd[1] === 'two' ? 2 : hd[1] === 'three' ? 3 : 1}`; }
    if (/^there are (?:one or more )?cards exiled with ~$/.test(c)) return 'exW23';
    { const lg = /^(two|three|\d+) or more players have lost the game$/.exec(c); if (lg) return `lost23:${lg[1] === 'two' ? 2 : lg[1] === 'three' ? 3 : lg[1]}`; }
    { const cs = /^you've cast (?:a|an) (.+?) spell this turn$/.exec(c); if (cs && spec16Ok(cs[1])) return `castSp23:${cs[1]}`; }
    { const tb = /^there is (?:a|an) (.+?) on the battlefield$/.exec(c); if (tb && spec16Ok(tb[1])) return `anyBf23:${tb[1]}`; }
    { const al = /^you control at least (\w+) (.+)$/.exec(c); if (al) { const k = cond18(`you control ${al[1]} or more ${al[2]}`); if (k) return k; } }
    { const gm = /^you control (the|a) creature with the greatest (power|toughness)(?: among creatures on the battlefield)?( or tied for (?:the )?greatest \2)?$/.exec(c); if (gm) return `gMine23:${gm[2] === 'power' ? 'pow' : 'tgh'}:${gm[3] || gm[1] === 'a' ? 't' : 'x'}`; }
    if (/^you played a land this turn$/.test(c)) return 'land23x';
    if (/^you cast (?:~|it) during your main phase$/.test(c)) return 'mainNow23';
    { const sc = /^\{([WUBRGC])\} was spent to cast (?:~|it|this spell|that spell)$/.exec(c); if (sc) return `sc23:${sc[1]}:1`; }
    { const sc = /^at least (\w+) (white|blue|black|red|green) mana was spent to cast (?:~|it|this spell)$/.exec(c); if (sc && n18(sc[1])) return `sc23:${({ white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' } as Record<string, string>)[sc[2]]}:${n18(sc[1])}`; }
    { const lw = /^(a player|an opponent|you|each opponent|that player) lost (\w+) or more life this turn$/.exec(c); if (lw && n18(lw[2])) return `lsN23:${n18(lw[2])}:${lw[1] === 'you' ? 'y' : lw[1] === 'a player' ? 'a' : lw[1] === 'each opponent' ? 'e' : lw[1] === 'that player' ? 't' : 'o'}`; }
    if (/^(?:you lost life last turn|you've lost life last turn)$/.test(c)) return 'llLast23';
    if (/^(?:~|it) dealt damage to an opponent this turn$/.test(c)) return 'dOpp23';
    if (/^(?:~|it) dealt damage to a player this turn$/.test(c)) return 'dOpp23:a';
    if (/^you(?:'ve)? created a token this turn$/.test(c)) return 'tok23';
    if (/^you(?:'ve)? discarded a card this turn$/.test(c)) return 'disc23';
    if (/^you've cast both a creature spell and a noncreature spell this turn$/.test(c)) return 'both23';
    if (/^it's the first combat phase of the turn$/.test(c)) return 'firstCb23';
    if (/^you haven't cast a spell from your hand this turn$/.test(c)) return 'noFH23';
    { const an = /^this ability has been activated (\w+) or more times this turn$/.exec(c); if (an && n18(an[1])) return `actN23:${n18(an[1])}`; }
    { const rn = /^this is the (first|second|third|fourth|fifth) time this ability has resolved this turn$/.exec(c); if (rn) return `resN23:${['first', 'second', 'third', 'fourth', 'fifth'].indexOf(rn[1]) + 1}`; }
  if (/^~ is in your graveyard$/.test(c)) return 'inGy22';
  { const hc = /^~ has (?:a|an|one or more) ([+-]1\/[+-]1|[a-z]+) counters? on it$/.exec(c); if (hc) return `hasCtr22:${hc[1]}`; }
  if (/^(?:it|~) was kicked twice$/.test(c)) return 'kk22:3';
  { const kk = /^(?:it|~) was kicked with its (first|second) kicker$/.exec(c); if (kk) return `kk22:${kk[1] === 'first' ? 1 : 2}`; }
    if (/^~ is solved$/.test(c)) return 'solved22';
    if (/^you've gained life this turn$/.test(c)) return cond18('you gained 1 or more life this turn');
    if (/^you've gained /.test(c)) return cond18(c.replace(/^you've gained /, 'you gained '));
    if ((m = new RegExp(`^(?:${NUM_RE} or more creatures attacked this turn|you attacked with ${NUM_RE} or more creatures this turn)$`).exec(c))) return `atkN22:${num(m[1] ?? m[2])}`;
    // "it's a Vampire", "it was a creature card", "that creature is legendary", "its mana value was 3 or less".
    if ((m = /^(?:it's|it is|it was|that creature is|that creature was|that card is|that card was|that permanent is|that permanent was|that spell is|that spell was) (?:an? )?(.+?)(?: card| spell)?$/.exec(c)) && !/\b(?:this|you|your|turn|than|by|from|with|that|its)\b/.test(m[1])) {
      const sp = m[1].replace(/ and\/or /g, ' or ');
      if (spec16Ok(sp) || spec16Ok(sp.replace(/^(\w)/, (x) => x.toLowerCase()))) return `objIs22:${spec16Ok(sp) ? sp : sp.replace(/^(\w)/, (x) => x.toLowerCase())}`;
    }
    if ((m = /^(?:its|that (?:creature|card|permanent|spell)'s) mana value (?:was|is) (\d+) or (less|greater)$/.exec(c))) return `objIs22:card with mana value ${m[1]} or ${m[2]}`;
    if ((m = /^(?:its|that creature's) power (?:was|is) (\d+) or (less|greater)$/.exec(c))) return `objIs22:creature with power ${m[1]} or ${m[2]}`;
    if (/^(?:~ was|it's|it was) bargained$/.test(c)) return 'kicked';
    if (/^an opponent has more cards in hand than you$/.test(c)) return 'oppMoreHand22';
    if (/^a creature is attacking you$/.test(c)) return 'atkMe22';
    if ((m = /^you have exactly (\d+) life$/.exec(c))) return `lifeEq22:${m[1]}`;
    if ((m = /^there is an? (.+?) card in (your graveyard|your hand)$/.exec(c))) { const k = count17(`${m[1]} cards in ${m[2]}`); if (k) return `cntGe22:1:${k}`; }
    if ((m = /^(two|three|four|five|\d+) or more creatures died this turn$/.exec(c))) return `diedN22:${n18(m[1])}`;
    if ((m = /^you have at least (\d+) life more than your starting life total$/.exec(c))) return `lifeGe18:${40 + Number(m[1])}`;
    if (/^your life total is less than or equal to half your starting life total$/.test(c)) return 'lifeLe18:20';
    if (/^it's your main phase$/.test(c)) return 'main22';
    if (/^an opponent has no cards in hand$/.test(c)) return 'oppHand0_22';
    if ((m = /^you have fewer than (two|three|four|five|\d+) cards in hand$/.exec(c))) return `handLt22:${n18(m[1])}`;
    if ((m = /^(enchanted|equipped) creature is (untapped|tapped|attacking)$/.exec(c))) return `host22:${m[2]}`;
    if ((m = /^there (?:are|is) (two|three|four|five|six|seven|eight|nine|ten|\d+) or more (.+?) in (your graveyard|your hand|all graveyards)$/.exec(c))) {
      const k = count17(`${m[2].replace(/ and\/or /g, ' or ')} in ${m[3]}`);
      if (k) return `cntGe22:${n18(m[1])}:${k}`;
    }
    if ((m = /^you have (two|three|four|five|six|seven|eight|nine|ten|\d+) or more (.+?) in (your graveyard|your hand)$/.exec(c))) {
      const k = count17(`${m[2].replace(/ and\/or /g, ' or ')} in ${m[3]}`);
      if (k) return `cntGe22:${n18(m[1])}:${k}`;
    }
    if (/^you (?:didn't|did not) attack(?: with a creature| with any creatures)? this turn$/.test(c)) return 'not22:raid18';
    if ((m = /^you (?:don't|do not) control (.+)$/.exec(c))) { const k = cond18(`you control ${m[1]}`); return k && !k.includes('¦') ? `not22:${k}` : undefined; }
    if ((m = /^you control no (.+)$/.exec(c))) { const k = cond18(`you control an ${m[1].replace(/(?<!Zomb|Faer|Pix)ies$/, 'y').replace(/(?<!s)s$/, '')}`) ?? cond18(`you control a ${m[1].replace(/(?<!Zomb|Faer|Pix)ies$/, 'y').replace(/(?<!s)s$/, '')}`); return k && !k.includes('¦') ? `not22:${k}` : undefined; }
    if ((m = /^(?:~|it) (?:isn't|is not) (.+)$/.exec(c))) { const k = cond18(`~ is ${m[1]}`); return k && !k.includes('¦') ? `not22:${k}` : undefined; }
    // Ondata 23: negazioni generiche ("~ didn't attack this turn", "you haven't …", "that player doesn't have …").
    if ((m = /^(.+?) (didn't|did not|don't|do not|doesn't|does not|isn't|is not|aren't|are not|wasn't|was not|weren't|haven't|have not|hasn't|has not) (.+)$/.exec(c)) && !/\bn't\b|\bnot\b/.test(m[3])) {
      const [, sub, ng, rest] = m;
      const w = rest.split(' ');
      const v = w[0];
      const past = (x: string) => ({ cast: 'cast', put: 'put', deal: 'dealt', have: 'had', lose: 'lost', gain: 'gained', draw: 'drew', enter: 'entered', attack: 'attacked', block: 'blocked', come: 'came', leave: 'left', win: 'won', pay: 'paid', play: 'played', get: 'got' } as Record<string, string>)[x] ?? (/e$/.test(x) ? `${x}d` : `${x}ed`);
      const third = (x: string) => x === 'have' ? 'has' : /(?:s|sh|ch|x|o)$/.test(x) ? `${x}es` : `${x}s`;
      const pos = /^did/.test(ng) ? [past(v), ...w.slice(1)].join(' ')
        : /^do/.test(ng) && !/^does/.test(ng) ? rest
        : /^does/.test(ng) ? [third(v), ...w.slice(1)].join(' ')
        : /^(?:is|isn't)/.test(ng) ? `is ${rest}` : /^are/.test(ng) ? `are ${rest}` : /^was/.test(ng) ? `was ${rest}` : /^were/.test(ng) ? `were ${rest}`
        : /^ha(?:ve|ven't)/.test(ng) ? `have ${rest}` : `has ${rest}`;
      const k = cond18(`${sub} ${pos}`);
      if (k && !k.includes('¦') && !k.startsWith('not22:')) return `not22:${k}`;
    }
    if ((m = /^(.+?) (or|and) (.+)$/.exec(c))) {
      const x = cond18(m[1]);
      const y = x ? cond18(m[3]) ?? (/^you control /.test(m[1]) ? cond18(`you control ${m[3]}`) : undefined) : undefined;
      if (x && y && !x.includes('¦') && !y.includes('¦')) return `${m[2] === 'or' ? 'or22' : 'and22'}:${x}¦${y}`;
    }
    return undefined;
  } finally { COND22_DEPTH--; }
}

/** Ondata 23: inneschi di stato ("When you control no artifacts, sacrifice ~"). */
function stateTrig23(script: CardScript, line: string, l0: string): boolean {
  const m = /^When ([^,]+), (.+)$/.exec(l0);
  if (!m || /^(?:~|you|an opponent|a player|there|it) (?:cast|casts|attack|attacks|block|blocks|enters|dies|draw|draws|play|plays|deal|deals|is dealt|becomes|leaves|gain|gains|lose|loses)\b/.test(m[1])) return false;
  if (!/^(?:you control|you have|an opponent (?:has|controls)|a player has|there (?:are|is)|~ has)\b/.test(m[1])) return false;
  const g = cond18(m[1]);
  if (!g) return false;
  const sub = sub16(`When ~ enters, ${m[2]}.`, false);
  if (!sub || sub.triggers.length !== 1 || sub.activated.length || !sub.triggers[0].supported || sub.triggers[0].gate9 || sub.triggers[0].modal) return false;
  script.triggers.push({ ...sub.triggers[0], event: 'state23', gate9: g, text: line });
  return true;
}
function ifTrig18(script: CardScript, line: string, l0: string): boolean {
  const m = /^((?:When|Whenever|At) [^,]+), if (.+?), (.+)$/.exec(l0);
  if (!m) return false;
  const kicked = /^it was kicked$/.test(m[2]);
  const g = kicked ? 'kicked' : cond18(m[2]);
  if (!g) return false;
  const sub = sub16(`${m[1]}, ${m[3]}.`, false);
  if (!sub || !sub.triggers.length || sub.activated.length || sub.manaAbilities.length) return false;
  if (sub.triggers.some((t) => t.gate9 || t.ifKicked || !t.supported)) return false;
  for (const t of sub.triggers) {
    const tt: Trigger = { ...t, text: line };
    if (kicked) tt.ifKicked = true;
    else {
      tt.gate9 = g;
      if (tt.modal) return false;
      tt.effects = [C9('gate18', { s: g }), ...tt.effects];
    }
    script.triggers.push(tt);
  }
  return true;
}

/** Ondata 18: testa di un'abilità modale scritta in una forma generale. */
function modalHead18(head: string): { events: TriggerEvent[]; filter?: TriggerFilter; gate9?: string } | undefined {
  const h = head.replace(/,$/, '').trim();
  if (/^When ~ enters untapped$/.test(h)) return { events: ['etb'], gate9: 'untapped' };
  const ig = /^((?:When|Whenever|At) [^,]+), if (.+)$/.exec(h);
  if (ig) {
    const g = cond18(ig[2]);
    const inner: { events: TriggerEvent[]; filter?: TriggerFilter; gate9?: string } | undefined = g ? modalHead18(ig[1]) ?? (() => { const t = parseTrigger(`${ig[1]}, draw a card`); return t ? { events: t.events } : undefined; })() : undefined;
    if (inner && !inner.gate9) return { ...inner, gate9: g };
  }
  for (const [re, mk] of HEADS16) {
    const hm = re.exec(h);
    if (hm) return mk(hm);
  }
  return undefined;
}

/** Ondata 19: una frase con "target <descrizione lunga>": si analizza con il tipo base e poi si mette il filtro. */
let SPECT19 = 0;
function specTarget19(s: string): Effect[] | undefined {
  if (SPECT19 > 0) return undefined;
  const re = /\b([Tt])arget /g;
  let mm: RegExpExecArray | null;
  const found: { start: number; end: number; spec: string; base: string }[] = [];
  while ((mm = re.exec(s))) {
    const from = mm.index + mm[0].length;
    const words = s.slice(from).split(' ');
    for (let n = Math.min(words.length, 9); n >= 2; n--) {
      const ph = words.slice(0, n).join(' ').replace(/[,.]$/, '');
      if (/[,.]/.test(words.slice(0, n - 1).join(' '))) continue;
      const sp = filterSpec(ph);
      if (!sp || sp.types.length !== 1) continue;
      const base = sp.types[0];
      if (ph === base) break;
      if (!['creature', 'artifact', 'enchantment', 'land', 'permanent', 'planeswalker'].includes(base)) break;
      found.push({ start: from, end: from + ph.length, spec: ph, base });
      break;
    }
  }
  if (found.length !== 1) return undefined;
  const f = found[0];
  const t = `${s.slice(0, f.start)}${f.base}${s.slice(f.end)}`;
  SPECT19++;
  let r: Effect[] | undefined;
  try {
    r = parseEffectSentence(t);
  } finally {
    SPECT19--;
  }
  if (!r) return undefined;
  const hits = r.filter((e) => (e as { target?: unknown }).target === f.base);
  if (hits.length !== 1) return undefined;
  return r.map((e) => (e === hits[0] ? ({ ...e, target: f.spec } as Effect) : e));
}

/** Ondata 19: un numero per forza/costituzione definite da caratteristiche ("twice the number of …", "1 plus …"). */
/** Ondata 26: "artifact creature token" ecc.: i tipi di carta della pedina oltre a creatura ({ types: 'Artifact' }), solo se ci sono. */
function tokTypes(w: string | undefined): { types?: string } {
  const t = (w ?? '').trim().split(' ').filter(Boolean).map((x) => x.charAt(0).toUpperCase() + x.slice(1)).join(' ');
  return t ? { types: t } : {};
}

export function cnt19(c0: string): { c: string; mul: number; plus: number } | undefined {
  let c = c0.trim().replace(/ as (?:this ability resolves|you cast ~)$/, '');
  c = c.replace(/^the (mana value|power|toughness) of that (spell|creature|permanent|card|artifact|enchantment)$/, "that $2's $1").replace(/^that (?:enchantment|Saga|artifact|land|Aura|Equipment|Vehicle)'s (mana value|power|toughness)$/, "that creature's $1");
  let mul = 1;
  let plus = 0;
  let m: RegExpExecArray | null;
  if ((m = /^(\d+|one|two|three|four|five) plus (.+)$/.exec(c))) { plus = /^\d/.test(m[1]) ? Number(m[1]) : ['', 'one', 'two', 'three', 'four', 'five'].indexOf(m[1]); c = m[2]; }
  if ((m = /^twice (.+)$/.exec(c))) { mul = 2; c = m[1]; }
  c = c.replace(/^the total number of /, 'the number of ');
  if (c === 'your life total') return { c: 'life19', mul, plus };
  // Ondata 20: numeri riferiti a "quel giocatore" ("lands they control", "cards in their hand").
  {
    const t = c.replace(/\b(?:they control|that player controls|target player controls|target opponent controls)$/, 'you control').replace(/\b(?:in their hand|in that player's hand|in target player's hand|in target opponent's hand)$/, 'in your hand').replace(/\b(?:in their graveyard|in that player's graveyard)$/, 'in your graveyard');
    if (t !== c) {
      const k = cnt19(t);
      if (k && !k.c.startsWith('thp20|')) return { c: `thp20|${k.c}`, mul: k.mul * mul, plus: k.plus * mul + plus };
      return undefined;
    }
    if (c === 'that player\'s life total' || c === 'their life total') return { c: 'thp20|life19', mul, plus };
  }
  if ((m = /^your devotion to (white|blue|black|red|green)(?: and (white|blue|black|red|green))?$/.exec(c))) {
    const L: Record<string, string> = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' };
    return { c: `dev20|${[m[1], m[2]].filter(Boolean).map((x) => L[x!]).join(',')}`, mul, plus };
  }
  if (c === "~'s power") return { c: 'selfPow19', mul, plus };
  // Ondata 22: conteggi semplici ("for each opponent", "your starting life total", …).
  if (/^(?:the number of )?opponents?(?: you have)?$/.test(c)) return { c: 'opps', mul, plus };
  if (/^(?:the number of )?players?(?: in the game)?$/.test(c)) return { c: 'nply22', mul, plus };
  if (c === 'your starting life total') return { c: 'start22', mul, plus };
  if (/^(?:the )?(?:amount of )?life you(?: have|'ve)? lost this turn$/.test(c)) return { c: 'lostY22', mul, plus };
  if (/^(?:the )?(?:amount of )?life (?:that player|they)(?: have| has)? lost this turn$/.test(c)) return { c: 'thp20|lostY22', mul, plus };
  if (/^(?:the )?(?:total )?(?:amount of )?life your opponents(?: have)? lost this turn$/.test(c)) return { c: 'lostO22', mul, plus };
  if (/^(?:the number of )?creatures? tapped this way$/.test(c)) return { c: 'tapped22', mul, plus };
  if ((m = /^(?:the number of )?(other )?(creatures?|permanents?|artifacts?|enchantments?) (?:you control |on the battlefield )?named ~(?: you control| on the battlefield)?$/.exec(c))) return { c: `nmBf23|${m[1] ? 1 : 0}|${/you control/.test(c) ? 1 : 0}|${m[2].replace(/s$/, '')}`, mul, plus };
  if ((m = /^(?:the number of )?cards? named ~ in (all graveyards|your graveyard)$/.exec(c))) return { c: m[1] === 'all graveyards' ? 'named22a' : 'named22y', mul, plus };
  if (/^(?:the number of )?cards in all graveyards with the same name as (?:that spell|that card|that creature|it)$/.test(c)) return { c: 'obj21|gyName', mul, plus };
  if (/^(?:the number of )?creatures? blocking (?:it|~)( beyond the first)?$/.test(c)) return { c: /beyond/.test(c) ? 'blk22b' : 'blk22', mul, plus };
  if (/^(?:the number of )?times? (?:it|~) was kicked$/.test(c)) return { c: 'kicks22', mul, plus };
  if (c === 'the greatest mana value among permanents you control') return { c: 'gmv22', mul, plus };
  { const ct = /^creature types? among (.+?)s you (?:already )?control$/.exec(c); if (ct && spec16Ok(ct[1])) return { c: `ctTypes26|${ct[1]}`, mul, plus }; }
  { const gm = /^the greatest mana value among (.+?)s you control$/.exec(c); if (gm && gm[1] !== 'permanent' && spec16Ok(gm[1])) return { c: `gmv25|${gm[1]}`, mul, plus }; }
  if (/^the number of counters on ~$/.test(c)) return { c: 'selfCtr22', mul, plus };
  if (/^the number of times? you've cast your commander from the command zone this game$/.test(c)) return { c: 'cmdCast22', mul, plus };
  // Ondata 23: altri conteggi.
  if (/^the number of different powers among creatures you control$/.test(c)) return { c: 'pows23', mul, plus };
  if (/^the number of different mana values among (?:nonland )?permanents you control$/.test(c)) return { c: 'mvs23', mul, plus };
  if (/^the number of poison counters? (?:your opponents have|each opponent has|all opponents have)$/.test(c)) return { c: 'poisO23', mul, plus };
  if (/^the number of card types among (?:spells|cards) you've cast this turn$/.test(c)) return { c: 'ctypes23', mul, plus };
  if (/^the number of (?:other )?instant and(?:\/or)? sorcery spells you've cast this turn$/.test(c)) return { c: `isCast23|${/other/.test(c) ? 1 : 0}`, mul, plus };
  if (/^the number of times you've cast a commander from the command zone this game$/.test(c)) return { c: 'cmdCast22', mul, plus };
  if (/^the number of card types among cards in your graveyard$/.test(c)) return { c: 'gyTypes22', mul, plus };
  if (/^the number of cards you've drawn this turn$/.test(c)) return { c: 'drawn22', mul, plus };
  // Ondata 23: altri conteggi.
  if ((m = /^(.+?) minus (\d+|one|two|three|four|five)$/.exec(c)) && !/ minus /.test(m[1])) { const k = cnt19(m[1]); const d = /^\d/.test(m[2]) ? Number(m[2]) : ['', 'one', 'two', 'three', 'four', 'five'].indexOf(m[2]); return k ? { c: k.c, mul: k.mul * mul, plus: (k.plus - d) * mul + plus } : undefined; }
  if ((m = /^half (.+?), rounded (down|up)$/.exec(c))) { const k = cnt19(m[1]); return k && mul === 1 && plus === 0 ? { c: k.c, mul: k.mul / 2, plus: k.plus / 2, ...(m[2] === 'up' && { r: 'u' }) } as { c: string; mul: number; plus: number } : undefined; }
  if (/^the number of colors of mana spent to cast (?:~|it|this spell)$/.test(c)) return { c: 'scN23', mul, plus };
  if (/^the (?:amount|total amount) of mana spent to cast (?:~|it|this spell)$/.test(c)) return { c: 'spentSelf23', mul, plus };
  if (/^the number of (?:other )?spells you've cast this turn$/.test(c)) return { c: 'casts23', mul, plus: /other/.test(c) ? plus - mul : plus };
  if (/^the number of cards in your library$/.test(c)) return { c: 'lib23', mul, plus };
  if ((m = /^(?:the number of )?(nontoken )?(creatures?|[A-Z][a-z]+(?:s|es)?|Zubera|creature cards?) (?:that )?(?:died|(?:were |was )?put into (?:your|a) graveyard from the battlefield)( under your control)? this turn$/.exec(c))) {
    const sp = m[2].startsWith('creature') ? 'creature' : sing17(m[2]);
    if (sp !== 'creature' && !spec16Ok(sp)) return undefined;
    return { c: `died23|${m[3] || /your graveyard/.test(c) ? 'you' : 'any'}|${sp}|${m[1] ? 1 : 0}`, mul, plus };
  }
  if (/^the number of cards you've discarded this turn$/.test(c)) return { c: 'discN23', mul, plus };
  if ((m = /^the number of (nontoken )?(.+?) (discarded|milled|put into (?:your|their|a|that player's|its owner's|their owners') graveyards?(?: from (?:the top of )?(?:your|their|that player's) library)?|exiled|sacrificed) this way$/.exec(c))) {
    let sp = m[2].replace(/ cards?$/, '').replace(/^cards?$/, '');
    if (sp) sp = sing17(sp);
    if (m[1]) sp = `nontoken ${sp || 'permanent'}`;
    if (sp && !spec16Ok(sp)) return undefined;
    if (m[1] && m[3] !== 'sacrificed') return undefined;
    return { c: `way23|${m[3] === 'sacrificed' ? 'sac' : m[3] === 'exiled' ? 'ex' : 'gy'}|${sp}`, mul, plus };
  }
  if (/^the number of (?:creature|permanent|artifact|enchantment|land|nonland permanent|nontoken creature|nonartifact creature)s? destroyed this way$/.test(c)) return { c: 'destr23', mul, plus };
  if ((m = /^the number of (.+?) defending player controls$/.exec(c))) { const k = cnt19(`the number of ${m[1]} you control`); return k && !k.c.includes('|thp20') && !k.c.startsWith('def23|') ? { c: `def23|${k.c}`, mul: k.mul * mul, plus: k.plus * mul + plus } : undefined; }
  if (/^the number of creatures attacking you$/.test(c)) return { c: 'atkYou23', mul, plus };
  if (/^the number of (?:players|opponents) being attacked$/.test(c)) return { c: 'atkPl23', mul, plus };
  if (/^the number of (?:opponents|players) you(?:'ve)? attacked this (?:turn|combat)$/.test(c)) return { c: 'atkO23', mul, plus };
  if (/^the number of card types among cards in all graveyards$/.test(c)) return { c: 'gyTypesA23', mul, plus };
  if (/^the spell's mana value$/.test(c)) return cnt19("that spell's mana value");
  // "A plus B": la somma di due conteggi.
  if ((m = /^(the (?:number|amount) of .+?) plus (the (?:number|amount) of .+)$/.exec(c))) {
    const a = cnt19(m[1]), b = cnt19(m[2]);
    if (a && b && !a.c.includes('§') && !b.c.includes('§')) return { c: `sum23|${JSON.stringify(a)}§${JSON.stringify(b)}`, mul, plus };
  }
  if (/^the amount of mana spent to cast (?:that spell|it)$/.test(c)) return { c: 'obj21|spent', mul, plus };
  if (c === 'the number of times you descended this turn') return { c: 'desc21', mul, plus };
  if ((m = /^(?:its|that creature's|that permanent's|that card's|the exiled card's|that spell's|the revealed card's|the returned creature's|the destroyed creature's|that artifact's) (power|toughness|mana value)$/.exec(c))) return { c: `obj21|${m[1] === 'power' ? 'pow' : m[1] === 'toughness' ? 'tgh' : 'mv'}`, mul, plus };
  if ((m = /^the sacrificed (?:creature|artifact|permanent)'s (power|toughness|mana value)$/.exec(c))) return { c: `sac21|${m[1] === 'power' ? 'pow' : m[1] === 'toughness' ? 'tgh' : 'mv'}`, mul, plus };
  if (c === 'the amount of life you gained this turn') return { c: 'gain21', mul, plus };
  if (/^the number of basic land types? among lands you control$/.test(c)) return { c: 'dom21', mul, plus };
  if (/^the number of creatures in your party$/.test(c)) return { c: 'party21', mul, plus };
  if (/^the number of colors among permanents you control$/.test(c)) return { c: 'cols21', mul, plus };
  // Ondata 22: "other attacking X" senza controllore: attaccano solo i permanenti del giocatore attivo.
  if (/^(?:the number of )?(?:other )?attacking [A-Za-z ]+?s?$/.test(c) && !/\bcontrols?\b/.test(c) && c !== 'the number of attacking creatures') { const k = count17(`${c} you control`); if (k) return { c: k, mul, plus }; }
  if (c === 'the number of attacking creatures') return { c: 'atk20|attacking', mul, plus };
  if (c === "~'s toughness") return { c: 'selfTgh19', mul, plus };
  if (/^(?:the number of )?creatures? that died this turn$/.test(c)) return { c: 'died20', mul, plus };
  if (c === 'the greatest power among creatures you control') return { c: 'gpow20', mul, plus };
  if (c === 'the greatest toughness among creatures you control') return { c: 'gtgh20', mul, plus };
  if (c === 'the greatest toughness among other creatures you control') return { c: 'gtghO22', mul, plus };
  if (c === 'the greatest power among other creatures you control') return { c: 'gpowO22', mul, plus };
  if (c === 'the total power of creatures you control') return { c: 'tpow20', mul, plus };
  if (c === 'the total toughness of creatures you control') return { c: 'ttgh20', mul, plus };
  if (c === 'the number of differently named lands you control') return { c: 'dnl20', mul, plus };
  if ((m = /^the (?:total mana value|total mana values) of (.+?) you control$/.exec(c))) { const k = count17(`${m[1]} you control`); return k?.startsWith("perm|") ? { c: `mv20|${k}`, mul, plus } : undefined; }
  if (c === "the number of cards in all players' hands") return { c: 'hands19', mul, plus };
  if (c === 'the number of cards in all graveyards') return { c: 'zone|all graveyards|', mul, plus };
  if ((m = /^the number of (.+?) cards in all graveyards$/.exec(c))) { const k = count17(`${m[1]} cards in all graveyards`); return k ? { c: k, mul, plus } : undefined; }
  if ((m = /^the number of (.+?) on the battlefield$/.exec(c)) && /^[A-Z]/.test(m[1])) { const k = count17(`${m[1]} on the battlefield`); return k ? { c: k, mul, plus } : undefined; }
  const k = count17(c) ?? (W28 ? number28(c) : undefined) ?? (W29 ? readRule29('count', c) : undefined);
  return k ? { c: k, mul, plus } : undefined;
}

/** Ondata 19: uno scudo di prevenzione ("Prevent all damage that would be dealt to you this turn by attacking creatures"). */
export interface Prev19 { gl23?: boolean; who: string; by?: string; kind: 'all' | 'combat' | 'noncombat'; n?: number; target?: string; both20?: boolean; subj20?: boolean }
function who19(w: string, stat: boolean): { who: string; target?: string } | undefined {
  let m: RegExpExecArray | null;
  if (w === 'you') return { who: 'you' };
  if (w === 'players' || w === 'each player') return { who: 'players' };
  if (w === '~') return { who: 'self' };
  if (w === 'enchanted creature' || w === 'equipped creature') return stat ? { who: 'host' } : undefined;
  if (w === 'each creature and each player' || w === 'creatures and players') return { who: 'any' };
  if ((m = /^target (.+)$/.exec(w)) && !stat) {
    const t = m[1] === 'creature' ? 'creature' : filterSpec(m[1]) ? m[1] : undefined;
    return t ? { who: 'target', target: t } : undefined;
  }
  if ((m = /^you and (.+)$/.exec(w))) {
    const sp = m[1].replace(/s you control$/, ' you control').replace(/^other /, 'other ');
    return filterSpec(sp) ? { who: `youAnd:${sp}` } : undefined;
  }
  const sp = w.replace(/^(\w+(?: \w+)?)s( you control| your opponents control)?$/, '$1$2').replace(/^creatures$/, 'creature');
  if (filterSpec(sp)) return { who: `spec:${sp}` };
  return undefined;
}
function by19(b: string): string | undefined {
  if (b === 'creatures') return 'creature';
  if (b === 'artifact sources') return 'artifact';
  const sp = b.replace(/^(\w+(?: \w+)?)s( you control| your opponents control| without flying| with flying)?$/, '$1$2');
  return filterSpec(sp) ? sp : undefined;
}
export function prev19(s0: string, stat: boolean): Prev19 | undefined {
  let m: RegExpExecArray | null;
  // Ondata 23: "If a green source would deal damage to you, prevent 2 of that damage."
  if (stat && (m = /^If (?:a|an) (white|blue|black|red|green|)\s?source( an opponent controls)? would deal damage to (you|~), prevent (\d+) of that damage$/.exec(s0))) {
    const col = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' }[m[1]];
    if (!col && !m[2]) return undefined;
    return { who: m[3] === 'you' ? 'you' : 'self', by: col ? `@col:${col}` : '@opp', kind: 'all', n: Number(m[4]) };
  }
  const tt = stat ? '' : ' this turn';
  const s = s0.replace(/^Prevent all (combat )?damage (~|target creature|enchanted creature|equipped creature) would deal\b/, 'Prevent all $1damage that $2 would deal')
    .replace(/^Prevent all (combat |noncombat )?damage that would be dealt this turn (by|to) (.+)$/, 'Prevent all $1damage that would be dealt $2 $3 this turn')
    .replace(/^Prevent all (combat )?damage (?!that\b)((?:[A-Za-z-]+ )*?creatures(?: [a-z0-9 +/-]+?)?) would deal this turn$/, 'Prevent all $1damage that would be dealt by $2 this turn');
  // Ondata 23: "dealt by <gruppo> this turn" (creature con forza 3 o meno, non-Elfi, creature attaccanti…).
  if (!stat && (m = /^Prevent all (combat )?damage that would be dealt by ((?:[A-Za-z-]+ )*?(?:creatures|sources)(?: .+?)?) this turn$/.exec(s))) {
    const b = by19(m[2]) ?? (() => { const sp = sing23(m![2].replace(/\bsources\b/, 'permanents').replace(/ with no \+1\/\+1 counters on them$/, ' without a +1/+1 counter on it')); return sp && filterSpec(sp) ? sp : undefined; })();
    if (b) return { who: 'any', by: b, kind: m[1] ? 'combat' : 'all' };
  }
  // Ondata 20: "dealt by X" e "dealt to and dealt by X".
  if (!stat && (m = /^Prevent all (combat )?damage that would be dealt (to and dealt by|to|by) (it|that creature) this turn$/.exec(s))) {
    return { who: m[2] === 'by' ? 'any' : 'target', ...(m[2] !== 'to' && { by: '@target' }), kind: m[1] ? 'combat' : 'all', subj20: true, ...(m[2] === 'to and dealt by' && { both20: true }) };
  }
  if ((m = new RegExp(`^Prevent all (combat )?damage that would be dealt (to and dealt )?by (~|target creature|target attacking creature|target blocking creature|target creature you control|enchanted creature|equipped creature)${tt}$`).exec(s))) {
    const x = m[3] === '~' ? 'self' : m[3].startsWith('target') ? (stat ? undefined : 'target') : stat ? 'host' : undefined;
    if (!x) return undefined;
    const tg = m[3].startsWith('target') ? m[3].slice(7) : undefined;
    return { who: m[2] ? x : 'any', by: `@${x}`, kind: m[1] ? 'combat' : 'all', ...(tg && { target: tg }), ...(m[2] && { both20: true }) };
  }
  if ((m = new RegExp(`^Prevent all (combat |noncombat )?damage that would be dealt to (.+?)${tt}(?: by (.+?))?${stat ? '' : '(?: this turn)?'}$`).exec(s))) {
    if (!stat && !/this turn/.test(s)) return undefined;
    if (stat && /this turn/.test(s)) return undefined;
    const w = who19(m[2].replace(/ this turn$/, ''), stat);
    const b = m[3] ? by19(m[3].replace(/ this turn$/, '')) : undefined;
    if (!w || (m[3] && !b)) return undefined;
    return { who: w.who, ...(w.target && { target: w.target }), ...(b && { by: b }), kind: m[1] ? (m[1].trim() as 'combat' | 'noncombat') : 'all' };
  }
  if (!stat && (m = /^Prevent the next (\d+|X) damage that would be dealt to (you|~|target creature|target player or planeswalker|target creature or player) this turn$/.exec(s)) && m[1] !== 'X') {
    const w = who19(m[2], stat);
    return w ? { who: w.who, ...(w.target && { target: w.target }), kind: 'all', n: Number(m[1]) } : undefined;
  }
  if ((m = new RegExp(`^Prevent all (combat )?damage that (~|target creature|enchanted creature|equipped creature) would deal${tt}(?: to (.+))?$`).exec(s))) {
    const src = m[2] === '~' ? 'self' : m[2] === 'target creature' ? (stat ? undefined : 'target') : stat ? 'host' : undefined;
    const w = m[3] ? who19(m[3], true) : { who: 'any' };
    if (!src || !w || w.who === 'host') return undefined;
    return { who: w.who, by: `@${src}`, kind: m[1] ? 'combat' : 'all', ...(src === 'target' && { target: 'creature' }) };
  }
  return undefined;
}

/** Ondata 19: "Whenever ~ or another X you control dies, …" = due inneschi. */
function orTrig19(script: CardScript, line: string, l0: string): boolean {
  let m = /^(Whenever) ~ or ((?:another|a|an|one or more) .+?|equipped creature|enchanted creature) ((?:dies|enters|attacks|leaves the battlefield|blocks|becomes blocked|deals combat damage to a player|is put into a graveyard from the battlefield|is turned face up)\b.*?), (.+)$/.exec(l0);
  let parts: string[] | undefined;
  if (m) parts = [`${m[1]} ~ ${m[3]}, ${m[4]}.`, `${m[1]} ${m[2]} ${m[3]}, ${m[4]}.`];
  else if ((m = /^(When|Whenever) ~ (enters|attacks|dies|blocks) or (attacks|blocks|dies|deals combat damage to a player|becomes blocked|leaves the battlefield), (.+)$/.exec(l0))) parts = [`${m[1]} ~ ${m[2]}, ${m[4]}.`, `Whenever ~ ${m[3]}, ${m[4]}.`];
  if (!parts) return false;
  const subs = parts.map((t) => sub16(t, false));
  if (subs.some((x) => !x || !x.triggers.length || x.activated.length || x.manaAbilities.length || x.triggers.some((t) => !t.supported))) return false;
  for (const x of subs) for (const t of x!.triggers) script.triggers.push({ ...t, text: line });
  return true;
}

let SPLIT19 = 0;
function splitAnd19(s: string): Effect[] | undefined {
  { const g = gated28(s); if (g) return g; }
  if (SPLIT19 > 1 || s.includes('"') || /^Each (?:player|opponent) may /.test(s)) return undefined;
  const re = /, then | and (?=(?:it|he|she|they|that creature|that player|you|~|draw|add|tap|untap|create|put|return|exile|destroy|sacrifice|each|target|scry|surveil|mill|investigate|proliferate)\b)/g;
  let mm: RegExpExecArray | null;
  SPLIT19++;
  try {
    while ((mm = re.exec(s))) {
      const a = s.slice(0, mm.index);
      let b = s.slice(mm.index + mm[0].length).replace(/^(he|she) /, 'it ');
      b = `${b[0].toUpperCase()}${b.slice(1)}`;
      if (/^(?:It|They) /.test(b) && !/\b(?:target|~)\b|^(?:Put|Exile|Return|Destroy|Tap|Untap)/.test(a)) continue;
      const ea = parseEffectSentence(a);
      if (!ea?.length) continue;
      const eb = parseEffectSentence(b);
      if (!eb?.length) continue;
      return [...ea, ...eb];
    }
  } finally {
    SPLIT19--;
  }
  return undefined;
}

let QG19 = 0;
function quoteGain19(s: string): Effect[] | undefined {
  if (QG19 > 0 || !/\b(?:gains?|has|have) (?:[a-z ,]*and )?"/.test(s)) return undefined;
  const qs: string[] = [];
  s.replace(/"([^"]+)"/g, (_x, q: string) => (qs.push(q.replace(/\.$/, '')), ''));
  if (qs.length !== 1 || /\b(?:Unattach|attached)\b/.test(qs[0]) || !grantOk19(qs[0])) return undefined;
  QG19++;
  try {
    for (const kw of ['shroud', 'reach', 'vigilance', 'lifelink', 'haste', 'trample', 'flying', 'deathtouch']) {
      if (new RegExp(`\\b${kw}\\b`).test(s)) continue;
      const r = parseEffectSentence(s.replace(/"[^"]+"/, kw));
      if (!r?.length) continue;
      const js = JSON.stringify(r);
      if (!js.includes(`"${kw}"`)) continue;
      return JSON.parse(js.split(`"${kw}"`).join(JSON.stringify(`g19:${qs[0]}`))) as Effect[];
    }
  } finally {
    QG19--;
  }
  return undefined;
}

let EACH19 = 0;
function groupSpec19(g0: string): string | undefined {
  let g = g0.trim();
  let m: RegExpExecArray | null;
  const o: Record<string, string> = {};
  for (let k = 0; k < 3; k++) {
    if ((m = / with (?:a|one or more) ([+\-]1\/[+\-]1|\w+) counters? on (?:it|them)$/.exec(g))) { o.ctr = m[1]; g = g.slice(0, m.index); }
    if ((m = / (with|without) (flying|trample|deathtouch|defender|reach|first strike|haste|lifelink|menace|vigilance)$/.exec(g))) { o[m[1] === 'with' ? 'kw' : 'nokw'] = m[2]; g = g.slice(0, m.index); }
    if ((m = / (you control|your opponents control|an opponent controls|you don't control)$/.exec(g))) { o.who = m[1] === 'you control' ? 'you' : 'opp'; g = g.slice(0, m.index); }
  }
  if ((m = /^(other|another) /.exec(g))) { o.other = '1'; g = g.slice(m[0].length); }
  if ((m = /^(tapped|untapped|attacking|blocking) /.exec(g))) { o.st = m[1]; g = g.slice(m[0].length); }
  const words = g.split(' ');
  words[words.length - 1] = sing17(words[words.length - 1]);
  let body = words.join(' ').replace(/ and\/or /g, ' or ');
  { const am = /^([A-Z][a-z]+)s?(?:, ([A-Z][a-z]+))?,? and ([A-Z][a-z]+)$/.exec(g); if (am) body = [am[1], am[2], am[3]].filter(Boolean).map((w) => sing17((w as string).replace(/oes$/, "o"))).join(' or '); }
  if (!spec16Ok(body)) return undefined;
  o.body = body;
  return JSON.stringify(o);
}
function each19(s: string): Effect[] | undefined {
  if (EACH19 > 0) return undefined;
  let m: RegExpExecArray | null;
  let spec: string | undefined;
  let inner: string | undefined;
  if ((m = /^Put (.+?) counters? on each (.+?)$/.exec(s)) && !/\bof\b|\band\b/.test(m[2])) {
    spec = groupSpec19(m[2]);
    inner = `Put ${m[1]} counter${/^(a|an|one) /.test(m[1]) ? '' : 's'} on ~`;
  } else if ((m = /^Each (.+?) (gets|gains|has|loses|deals|can't|untaps|phases) (.+)$/.exec(s)) && !/\b(player|opponent)\b/.test(m[1])) {
    spec = groupSpec19(m[1]);
    inner = `~ ${m[2]} ${m[3]}`;
  } else if ((m = /^((?:(?:[A-Z][a-z]+|[a-z]+)(?: [a-z]+)*?s|Mice|Merfolk|Fungi)(?:,? and [A-Z][a-z]+s)?(?: you control| your opponents control)(?: with [^,]+?| without \w+)?) (get|gain|have|lose) (.+)$/.exec(s)) && !/^Creatures you control$/.test(m[1])) {
    spec = groupSpec19(m[1]);
    inner = `~ ${m[2]}s ${m[3].replace(/ and (gain|have|lose|get) /, ' and $1s ')}`;
  }
  if (!spec || !inner) return undefined;
  EACH19++;
  try {
    const e = parseEffectSentence(inner);
    if (!e?.length || e.some(effectNeedsTarget)) return undefined;
    return [C9('each19', { s: spec, inner: e })];
  } finally {
    EACH19--;
  }
}

// ————— Ondata 19: altre forme generali —————
function parse19b(s: string): Effect[] | undefined {
  let m: RegExpExecArray | null;
  if ((m = /^Each opponent discards a card\. (For each opponent who can't,|Each opponent who can't) (.+)$/.exec(s))) {
    if (m[1].startsWith('Each')) { const lz = /^loses (\d+) life$/.exec(m[2]); if (lz) return [C9('cntEmpty22'), { kind: 'playerDiscard', n: 1, who: 'eachOpponent' } as Effect, C9('emptyLose22', { n: Number(lz[1]) })]; }
    const body = m[1].startsWith('Each') ? undefined : m[2];
    if (body) { const r = parseEffectSentence(body.charAt(0).toUpperCase() + body.slice(1).replace(/^You /, 'You ')); if (r) return [C9('cntEmpty22'), { kind: 'playerDiscard', n: 1, who: 'eachOpponent' } as Effect, C9('repEmpty22', { inner: r })]; }
  }
  const N = NUM_RE.slice(1, -1);
  // Ondata 21: "Each opponent sacrifices a permanent of their choice unless they pay {3}", "that player loses 2 life unless they pay {2}".
  if ((m = /^(Each opponent|That player|Target opponent|Target player) (sacrifices a (permanent|creature|land|nonland permanent)(?: of their choice)?|loses (\d+) life|discards a card) unless they pay \{(\d+)\}$/.exec(s))) {
    const k = m[3] ? `sac:${m[3]}` : m[4] ? `life:${m[4]}` : 'disc';
    return [C9('unless21', { s: k, n: Number(m[5]), m: m[1] === 'Each opponent' ? 1 : m[1] === 'That player' ? 2 : 0, ...(/^Target/.test(m[1]) && { target: m[1] === 'Target opponent' ? 'opponent' : 'player' }) })];
  }
  if ((m = /^~ deals (\d+) damage to (that player|each opponent|target opponent) unless (?:they pay|that player pays) \{(\d+)\}$/.exec(s))) return [C9('unless21', { s: `dmg:${m[1]}`, n: Number(m[3]), m: m[2] === 'each opponent' ? 1 : m[2] === 'that player' ? 2 : 0, ...(m[2] === 'target opponent' && { target: 'opponent' }) })];
  // Ondata 23: "~ deals damage to each player/opponent equal to <numero di quel giocatore>".
  if ((m = /^~ deals damage to (each player|each opponent) equal to (.+)$/.exec(s)) && /\b(?:they|their)\b/.test(m[2])) {
    const inner = parseEffectSentence(`~ deals damage to target player equal to ${m[2]}`);
    if (inner?.length === 1 && effectNeedsTarget(inner[0])) return [C9('eachP19', { s: m[1] === 'each player' ? 'all' : 'opp', inner })];
  }
  // Ondata 30: "Each opponent loses 3 life, you gain 3 life, and you draw three cards": dal secondo pezzo in poi riguarda te.
  if ((m = /^(Each opponent [^,]+), (you [^,]+), and (you [^,]+)$/.exec(s))) {
    const ps = [m[1], m[2], m[3]].map((x) => parseEffectSentence(x[0].toUpperCase() + x.slice(1)));
    return ps.every(Boolean) ? ps.flatMap((x) => x!) : undefined;
  }
  // "Each opponent <fa qualcosa>" = per ogni avversario, "Target player <…>".
  if ((m = /^(Each opponent|Each player|Each other player) (.+)$/.exec(s)) && !/\b(?:target|that player|of them|who|each|their choice)\b/.test(m[2])) {
    const inner = parseEffectSentence(`Target player ${m[2]}`);
    if (inner && inner.filter(effectNeedsTarget).length === 1 && effectNeedsTarget(inner[0])) return [C9('eachP19', { s: m[1] === 'Each player' ? 'all' : 'opp', inner })];
  }
  if (/^Discard your hand$/.test(s)) return [C9('discHand19')];
  if (/^(?:~|It) assigns no combat damage this turn$/.test(s)) return [C9('noCd20')];
  // Ondata 20: "~ becomes prepared" (la magia della carta si può lanciare dall'esilio).
  if (/^(?:If ~ isn't prepared, )?(?:~|it|It) becomes prepared$/.test(s)) return [C9('prep20', { m: 1 })];
  if ((m = /^Target (creature(?: you control)?(?: that attacked this turn)?) becomes prepared$/.exec(s)) && !/attacked/.test(m[1])) return [C9('prep20', { target: m[1] as PermanentFilter })];
  // Ondata 20: cercare una carta con un nome nel grimorio e/o nel cimitero.
  if ((m = /^(?:You may )?[Ss]earch your library and\/or graveyard for a card named (.+?), reveal it, and put it into your hand$/.exec(s)) && !/~/.test(m[1])) return [C9('srchLG20', { s: m[1] })];
  if (/^If you search your library this way, shuffle$/.test(s)) return [C9('none20')];
  // Ondata 20: controllo fino a fine turno o finché resta una condizione.
  if ((m = /^Gain control of target (.+?) (until end of turn|for as long as you control ~|for as long as ~ remains on the battlefield|for as long as you control ~ and ~ remains tapped|for as long as ~ remains tapped)$/.exec(s))) {
    const f = m[1] === 'creature' ? 'creature' : filterSpec(m[1]) ? m[1] : undefined;
    if (f) return [C9('ctl20', { target: f as PermanentFilter, s: m[2] === 'until end of turn' ? 'eot' : /remains tapped/.test(m[2]) ? 'ctlTap' : /you control/.test(m[2]) ? 'ctl' : 'bf' })];
  }
  // Ondata 20: sacrifica/distruggi/esilia/fai tornare più tardi.
  if ((m = /^(Sacrifice|Destroy|Exile|Return) (it|~|that creature|that token|the token|that permanent)(?: to (?:its owner's|your) hand)? (at end of combat|at the beginning of the next end step)$/.exec(s)) && (m[1] !== 'Return' || / to (?:its owner's|your) hand /.test(s))) {
    const act = { Sacrifice: 'sac', Destroy: 'destroy', Exile: 'exile', Return: 'bounce' }[m[1]]!;
    return [C9('later20', { s: `${act}|${/combat/.test(m[3]) ? 'eoc' : 'end'}`, m: m[2] === '~' ? 1 : 2 })];
  }
  if (/^(?:It|That creature|~) gains haste(?: until your next turn)?$/.test(s)) return [C9('kwPerm20', { s: 'haste' })];
  // Ondata 22: "It/That creature/Enchanted creature fights [up to one] [other] target X"
  if ((m = /^(?:Then )?(It|He|She|That creature|Enchanted creature|Equipped creature) fights (?:up to one )?(?:other |another )?target (.+)$/.exec(s))) {
    const f = filterFrom(/^(?:other|another)\b/.test(s.split(' fights ')[1].replace(/^up to one /, '')) ? `another ${m[2]}` : m[2]);
    if (f && /creature/.test(m[2])) return [C9('fight22', { target: f, m: /^(?:Enchanted|Equipped)/.test(m[1]) ? 1 : 2 })];
  }
  if ((m = /^~ fights (?:up to one )?((?:another|other) )?target (.+)$/.exec(s))) {
    m = [m[0], m[1] ? `another ${m[2]}` : m[2]] as unknown as RegExpExecArray;
    const f = filterFrom(m[1]);
    if (f && /creature/.test(m[1])) return [C9('fight20', { target: f })];
  }
  if ((m = /^Target (player|opponent) can't play lands this turn$/.exec(s))) return [C9('noLand20', { target: m[1] as 'player' | 'opponent' })];
  if ((m = /^(~|It|That creature) loses defender( until end of turn)?$/.exec(s))) return [C9('noDef20', { m: m[1] === '~' ? 1 : 2, ...(m[2] && { s: 'eot' }) })];
  // Ondata 20: colore o tipo di creatura cambiati fino alla fine del turno.
  if ((m = /^(~|It|That creature|Target (creature|permanent|artifact|creature you control|land|spell or permanent)) becomes (the color of your choice|the color or colors of your choice|colorless|white|blue|black|red|green|the creature type of your choice) until end of turn$/.exec(s)) && m[2] !== 'spell or permanent') {
    const k = /creature type/.test(m[3]) ? 'sub' : /choice/.test(m[3]) ? 'col' : m[3];
    return [C9('col20', { s: k, ...(m[2] ? { target: m[2] as PermanentFilter } : { m: m[1] === '~' ? 1 : 2 }) })];
  }
  if ((m = new RegExp(`^(Target player|Target opponent|Your|Each player)'s life total becomes (${N})$`).exec(s))) return [C9('life20', { n: num(m[2]), ...(m[1] === 'Your' ? { m: 1 } : m[1] === 'Each player' ? { m: 3 } : { target: m[1] === 'Target player' ? 'player' : 'opponent' }) })];
  if ((m = /^(~|Target creature|Target creature you control) can block (an|one|two|three|any number of) (?:additional )?creatures? this turn$/.exec(s))) return [C9('blkX20', { n: m[2] === 'an' ? 1 : m[2] === 'any number of' ? 99 : num(m[2]), ...(m[1] === '~' ? { m: 1 } : { target: (m[1] === 'Target creature' ? 'creature' : 'creature you control') as PermanentFilter }) })];
  // Ondata 20: più tipi di segnalini sullo stesso permanente ("a +1/+1 counter and a reach counter on target creature").
  {
    const CT = '(?:a|an|one|two|three|four|\\d+|X) (?:\\+1\\/\\+1|-1\\/-1|[a-z]+(?: [a-z]+)?) counters?';
    const mc = new RegExp(`^Put ((?:${CT}(?:,? and |, ))+${CT}) on (.+)$`).exec(s);
    if (mc) {
      const items = mc[1].split(/,? and |, /);
      const rest = mc[2] === '~' || mc[2] === 'it' || /^each /.test(mc[2]) ? mc[2] : 'that creature';
      const out: Effect[] = [];
      for (let i = 0; i < items.length; i++) {
        const e = parseEffectSentence(`Put ${items[i]} on ${i === 0 ? mc[2] : rest}`);
        if (!e?.length) { out.length = 0; break; }
        out.push(...e);
      }
      if (out.length) return out;
    }
  }
  // Segnalini di ogni tipo su ~ / quella creatura / un bersaglio.
  if ((m = /^Put (a|an|one|two|three|four|X|\d+) (-1\/-1|\+1\/\+1|[a-z]+(?: [a-z]+)?) counters? on (~|it|that creature|target (.+))$/.exec(s)) && !(m[2] === '+1/+1' && m[3] !== 'that creature')) {
    const n = m[1] === 'X' ? X_N : num(m[1]);
    if (m[4]) {
      const f = m[4] === 'creature' ? 'creature' : filterSpec(m[4]) ? m[4] : undefined;
      return f ? [C9('ctr20', { n, s: m[2], target: f as PermanentFilter })] : undefined;
    }
    return [C9('ctr20', { n, s: m[2], m: m[3] === 'that creature' ? 2 : 1 })];
  }
  if ((m = /^(~|It) deals (\d+|X) damage to target (player|opponent|player or planeswalker|opponent or planeswalker) and each creature( and planeswalker)? (?:that player|that player or that planeswalker's controller|that opponent|they) controls?$/.exec(s))) {
    const a2 = parseEffectSentence(`${m[1]} deals ${m[2]} damage to target ${m[3]}`);
    if (a2?.length === 1) return [...a2, C9('dmgEachCrP20', { n: m[2] === 'X' ? X_N : Number(m[2]), ...(m[4] && { m: 1 }) })];
  }
  if ((m = /^(~|It) deals (\d+|X) damage to target (player|opponent|player or planeswalker|opponent or planeswalker) and (\d+|X) damage to each creature (?:that player|that player or that planeswalker's controller|that opponent|that opponent or that planeswalker's controller) controls$/.exec(s))) {
    const a2 = parseEffectSentence(`${m[1]} deals ${m[2]} damage to target ${m[3]}`);
    if (a2?.length === 1) return [...a2, C9('dmgEachCrP20', { n: m[4] === 'X' ? X_N : Number(m[4]) })];
  }
  // Ondata 23: "… to target creature and each other creature with the same name as that creature / that shares a color with it".
  if ((m = /^(~|It) deals (\d+|X) damage to target (creature|creature or planeswalker) and each other creature (with the same name as that creature|that shares a color with it)$/.exec(s))) {
    const a2 = parseEffectSentence(`${m[1]} deals ${m[2]} damage to target ${m[3]}`);
    if (a2?.length === 1) return [...a2, C9('dmgShare23', { n: m[2] === 'X' ? X_N : Number(m[2]), s: m[4].startsWith('with') ? 'name' : 'color' })];
  }
  // "~ deals 3 damage to target creature and 2 damage to that creature's controller" = due frasi.
  if ((m = /^(~|It) deals (\d+|X) damage to (.+?) and (\d+|X) damage to (.+)$/.exec(s)) && !/ and /.test(m[3])) {
    const a2 = parseEffectSentence(`${m[1]} deals ${m[2]} damage to ${m[3]}`);
    const b2 = parseEffectSentence(`${m[1]} deals ${m[4]} damage to ${m[5].replace(/^any other target$/, 'any target').replace(/^(?:another|any other) target /, 'target ')}`);
    if (a2?.length && b2?.length) return [...a2, ...b2];
  }
  if ((m = /^Create a number of (.+?) tokens? (with .+? )?equal to (.+)$/.exec(s)) && EACH19 === 0) {
    const r = parseEffectSentence(`Create X ${m[1]} tokens${m[2] ? ` ${m[2].trim()}` : ''}, where X is ${m[3]}`);
    if (r?.length) return r;
  }
  if ((m = /^(?:It|~) gets ([+-]X\/[+-](?:X|\d+)|[+-]\d+\/[+-]X) until end of turn$/.exec(s))) {
    const r = parseEffectSentence(`Target creature gets ${m[1]} until end of turn`);
    if (r?.length === 1 && r[0].kind === 'pump') return [{ ...r[0], target: undefined, self: true } as Effect];
  }
  // "Sacrifice it unless you discard a land card / return a land you control to its owner's hand / sacrifice a Forest / …".
  if ((m = /^Sacrifice (?:it|~) unless you (discard a card at random|discard (?:a|an) (.+?) card|discard a card|discard two cards|return (?:a|an|another) (.+?) you control to its owner's hand|sacrifice (?:a|an|another) (.+?)|exile a card from your graveyard)$/.exec(s))) {
    const k = /at random/.test(m[1]) ? 'rnd' : /^discard two/.test(m[1]) ? 'disc2' : /^discard/.test(m[1]) ? 'disc' : /^return/.test(m[1]) ? 'ret' : /^sacrifice/.test(m[1]) ? 'sac' : 'exg';
    const sp = (m[2] ?? m[3] ?? m[4] ?? '').replace(/^non-([A-Z]\w+) /, 'non$1 ');
    if (sp && !spec16Ok(sp.replace(/^non[A-Z]\w+ /, ''))) return undefined;
    return [C9('sacUnl20', { s: JSON.stringify({ k, sp, other: /another/.test(m[1]) }) })];
  }
  if ((m = new RegExp(`^Put ${NUM_RE} -1\\/-1 counters? on (?:enchanted|equipped) creature$`).exec(s))) return [C9('minusAtt20', { n: num(m[1]) })];
  // "Attacking creatures gain first strike until end of turn" = "Each attacking creature gains …".
  if ((m = /^(Attacking|Blocking|Tapped|Untapped|Attacking and blocking|Attacking or blocking) creatures (get|gain) (.+)$/.exec(s)) && EACH19 === 0) {
    const r = parseEffectSentence(`Each ${m[1].toLowerCase().replace(' and ', ' or ')} creature ${m[2]}s ${m[3]}`);
    if (r?.length) return r;
  }
  // "Return another creature you control to its owner's hand" (senza bersaglio: scelta alla risoluzione).
  if ((m = /^Return (another|a) (creature|land|artifact|enchantment|nonland permanent|permanent|[A-Z][a-z]+) you control to its owner's hand$/.exec(s))) {
    return [C9('retOther20', { s: m[2], m: m[1] === 'another' ? 1 : 0 })];
  }
  // Ondata 20: "Return it to the battlefield [tapped] under its owner's/your control [with a +1/+1 counter on it]" (dal cimitero).
  if ((m = /^Return (?:it|~|that card) to the battlefield( tapped)? under (its owner's|your) control(?: with (a|two|three) \+1\/\+1 counters? on (?:it|~))?$/.exec(s))) {
    return [C9('graveSelf20', { m: m[1] ? 1 : 0, n: m[3] ? num(m[3]) : 0, s: m[2] === 'your' ? 'you' : 'owner' })];
  }
  // Ondata 20: "Look at the top card of your library. If it's a land card, you may put it onto the battlefield (tapped)."
  if ((m = /^(?:Look at|Reveal) the top card of your library\. If it's an? ([a-zA-Z ,]+?) card, you may (?:reveal it and )?put it (onto the battlefield(?: tapped)?|into your hand)(?:\. (?:If you don't put the card into your hand|Otherwise), you may put it (into your graveyard|on the bottom of your library))?$/.exec(s))) {
    const sp = m[1].replace(/,? or /g, ' or ');
    if (spec16Ok(sp)) return [C9('top20', { s: JSON.stringify({ sp, dest: m[2].startsWith('onto') ? (/tapped/.test(m[2]) ? 'bfT' : 'bf') : 'hand', else: m[3] ? (m[3].includes('graveyard') ? 'grave' : 'bottom') : '' }) })];
  }
  if ((m = /^Look at the top (?:card|(\w+) cards) of target (player|opponent)'s library$/.exec(s))) return [C9('peek20', { target: m[2] as 'player' | 'opponent', n: m[1] ? num(m[1]) : 1 })];
  if (/^(?:Then shuffle|If you search your library this way, shuffle|Shuffle your library|Then shuffle your library)$/.test(s)) return [C9('shufMe20')];
  if (/^Then (?:that player|they) shuffles?(?: their library)?$/.test(s)) return [C9('last20', { inner: [C9('shufLib20', { target: 'player' })] })];
  // Ondata 20: "Exile ~" come effetto (e il ritorno alla fine del turno o subito).
  if (/^Exile ~$/.test(s)) return [C9('exSelf20')];
  if ((m = new RegExp(`^Exile ~ with ${NUMW} time counters? on it$`).exec(s))) return [C9('exSelf20', { n: num(m[1]) })];
  if (/^You skip your next turn$/.test(s)) return [C9('skip20')];
  // Ondata 21.
  if ((m = new RegExp(`^(Each opponent|Target player|Target opponent) gets? ${NUMW} poison counters?$`).exec(s))) return [C9('poison18', { n: num(m[2]), s: JSON.stringify({ w: m[1] === 'Each opponent' ? 'each' : 'tgt' }), ...(m[1] !== 'Each opponent' && { target: m[1] === 'Target player' ? 'player' : 'opponent' }) })];
  if ((m = /^(Another )?[Tt]arget (.+?) can't be blocked this turn$/.exec(s))) {
    const f = filterFrom(m[1] ? `another ${m[2]}` : m[2]);
    if (f && /creature|[A-Z][a-z]+$/.test(m[2])) return [C9('unblockable', { target: f })];
  }
  if (/^Exile each opponent's graveyard$/.test(s)) return [C9('exOppGy21')];
  if ((m = /^Exile all (?:(.+?) )?cards (?:from|in) (target player's|target opponent's|each opponent's|all|your|each player's) graveyards?$/.exec(s))) {
    const sp = (m[1] ?? '').replace(/ and\/or /g, ' or ').replace(/ and /g, ' or ').replace(/, /g, ' or ');
    if (!m[1] || spec16Ok(sp)) return [C9('exGyAll23', { s: sp || 'card', m: /^target/.test(m[2]) ? 0 : /opponent/.test(m[2]) ? 1 : m[2] === 'your' ? 3 : 2, ...(/^target/.test(m[2]) && { target: /opponent/.test(m[2]) ? 'opponent' : 'player' }) })];
  }
  if (/^Tap enchanted (?:permanent|creature|artifact|land)$/.test(s)) return [C9('tapEnch21')];
  if ((m = /^(Return .+? to the battlefield(?: tapped)?(?: under your control)?) with a finality counter on it$/.exec(s))) {
    const base = parseEffectSentence(m[1]);
    if (base) return [...base, C9('final21', { m: /^Return ~ /.test(m[1]) ? 1 : 2 })];
  }
  // Ondata 21: "Reveal/Exile cards from the top of your library until you reveal a X card. Put that card …".
  if ((m = /^(You may |Target opponent |Target player |That player )?(reveal|exile)s? cards from the top of (?:your|their) library until (?:you|they) (?:reveal|exile) (a|an|two|three) (.+?) cards?( with mana value \d+ or (?:less|greater))?\. (.+?)\.?$/i.exec(s))) {
    const spec = m[4] + (m[5] ?? '');
    const t = m[6];
    const who = !m[1] ? 'you' : /^Target opponent/.test(m[1]) ? 'opponent' : /^Target player/.test(m[1]) ? 'player' : /^That player/.test(m[1]) ? 'that' : 'you';
    let dest = '';
    let rest = '';
    let r2: RegExpExecArray | null;
    if ((r2 = /^(?:You )?[Pp]ut (?:that card|those cards|those land cards|it) (into your hand|onto the battlefield(?: tapped and attacking| tapped)?(?: under your control)?) and (?:put )?(?:the rest|all other cards revealed this way)(?: of the revealed cards)? (on the bottom of (?:your|their) library in (?:a random|any) order|into (?:your|their) graveyard)$/.exec(t))) {
      dest = /hand/.test(r2[1]) ? 'hand' : /attacking/.test(r2[1]) ? 'bfTA' : /tapped/.test(r2[1]) ? 'bfT' : 'bf';
      if (/under your control/.test(r2[1])) dest += 'C';
      rest = /graveyard/.test(r2[2]) ? 'grave' : 'bottom';
    } else if ((r2 = /^You may cast (?:that card|it) without paying its mana cost(?:\. (?:Then )?(?:put|that player puts|they put) (?:all revealed cards not cast this way|the exiled cards that weren't cast this way|each other card exiled this way|the rest|all other cards revealed this way) on the bottom of (?:your|their) library in a random order)?$/.exec(t))) {
      dest = 'cast';
      rest = /bottom/.test(t) ? 'bottom' : m[2].toLowerCase() === 'exile' ? 'exile' : '';
    }
    const n = num(m[3] === 'an' ? 'a' : m[3]);
    if (dest && rest && spec16Ok(spec.replace(/^(?:a|an) /, '')) && !(who === 'you' && m[2].toLowerCase() === 'exile' && /^(?:hand|bf)/.test(dest) && false)) {
      const d = JSON.stringify({ spec, n, dest, rest, v: m[2].toLowerCase() });
      const e = who === 'opponent' || who === 'player' ? C9('revU21', { s: d, target: who }) : C9('revU21', { s: d, ...(who === 'that' && { n: 1 }) });
      return m[1] === 'You may ' ? [C9('may', { inner: [e] })] : [e];
    }
  }
  if (/^Double target creature's power until end of turn$/.test(s)) return [C9('dblPow21', { target: 'creature' })];
  if ((m = /^(Create .+? creature tokens?) with (toxic|bushido) (\d+)(?: and "([^"]+)")?$/.exec(s))) {
    const r = parseEffectSentence(m[1]);
    if (r?.length === 1 && r[0].kind === 'token' && !r[0].text) {
      const t: Effect = { ...r[0], text: [`${m[2] === 'toxic' ? 'Toxic' : 'Bushido'} ${m[3]}`, m[4]].filter(Boolean).join('\n') };
      return / artifact creature tokens?$/.test(m[1]) ? [C9('tok19', { s: JSON.stringify({ pre: 'Artifact' }), inner: [t] })] : [t];
    }
  }
  if ((m = /^You (create|draw|gain|mill|scry|surveil|investigate|proliferate) (.+)$/.exec(s))) {
    const r = parseEffectSentence(`${m[1].charAt(0).toUpperCase()}${m[1].slice(1)} ${m[2]}`);
    if (r) return r;
  }
  if ((m = /^One or (two|three) target (.+)$/.exec(s))) {
    const r = parseEffectSentence(`Up to ${m[1]} target ${m[2]}`);
    if (r) return r;
  }
  if ((m = /^(?:[Uu]p to one )?[Tt]arget ((?:[A-Z][a-z]+ )?creature you control|[A-Z][a-z]+ you control|blocking creature) fights (another )?target (.+)$/.exec(s))) {
    const f1 = filterFrom(m[1]);
    const f2 = filterFrom(m[2] ? `another ${m[3]}` : m[3]);
    if (f1 && f2) return [{ kind: 'pump', power: 0, toughness: 0, keywords: [], target: f1 }, { kind: 'fight', target: f2 }];
  }
  if (/^Exchange life totals with target (?:opponent|player)$/.test(s)) return [C9('swapLife21', { target: /opponent$/.test(s) ? 'opponent' : 'player' })];
  if (/^Creatures you control can't be blocked this turn$/.test(s)) return [C9('unblAll21')];
  if (/^Each player discards their hand$/.test(s)) return [C9('discHandAll21')];
  if (/^Return all creature cards from your graveyard to the battlefield$/.test(s)) return [C9('massRean21')];
  if ((m = /^Double the power(?: and toughness)? of each (?:(other) )?creature you control until end of turn$/.exec(s))) return [C9('dblPowAll23', { m: m[1] ? 1 : 0, ...(/toughness/.test(s) && { s: 'pt' }) })];
  if ((m = /^Double (~'s|its|that creature's) power(?: and toughness)? until end of turn$/.exec(s))) return [C9('dblPow21', { m: m[1] === "~'s" ? 1 : 2, ...(/toughness/.test(s) && { s: 'pt' }) })];
  if ((m = /^Two target (.+? each .+)$/.exec(s))) {
    const r = parseEffectSentence(`Up to two target ${m[1]}`);
    if (r?.length === 1 && r[0].kind === 'c9' && r[0].id === 'multiT18') {
      const d = JSON.parse(String(r[0].s));
      return [{ ...r[0], s: JSON.stringify({ ...d, upTo: false }) }];
    }
  }
  if ((m = /^You lose half your life, rounded (up|down)$/.exec(s))) return [C9('halfLife21', { m: m[1] === 'up' ? 1 : 0 })];
  if ((m = /^Target (player|opponent) takes an extra turn after this one$/.exec(s))) return [C9('xturn21', { target: m[1] as 'player' | 'opponent' })];
  if (/^Put a \+1\/\+1 counter on each creature you control with a \+1\/\+1 counter on it$/.test(s)) return [C9('ctrEachMod21')];
  if ((m = /^Target (land|land you control|nonbasic land|land an opponent controls) becomes (?:a |an |the )(Plains|Island|Swamp|Mountain|Forest|basic land type of your choice)( until end of turn)?$/.exec(s))) return [C9('lt21', { target: m[1] as PermanentFilter, s: m[2].startsWith('basic') ? 'choice' : m[2], m: m[3] ? 1 : 0 })];
  if (/^(?:~|It) becomes an artifact creature until end of turn$/.test(s)) return [C9('crewSelf20')];
  if ((m = /^Target (player|opponent) skips their next turn$/.exec(s))) return [C9('skip20', { target: m[1] as 'player' | 'opponent' })];
  if ((m = /^Exile ~\. Return (?:it|~) to the battlefield under (its owner's|your) control at the beginning of the next end step$/.exec(s))) return [C9('exSelf20'), C9('retSelf20', { m: m[1] === 'your' ? 1 : 0 })];
  if (/^Exile ~, then return (?:it|that card|~) to the battlefield (?:tapped )?under (?:its owner's|your) control$/.test(s)) return [C9('flkSelf20', { s: / tapped /.test(s) ? 't' : '' })];
  // Ondata 21: "Reveal/Look at the top card of your library. If it's a X card, [you may] A. Otherwise / If you don't …, [you may] B."
  if ((m = /^(?:Reveal|Look at) the top card of your library\. If it's (?:a|an) (.+?) card, (you may )?(?:reveal it and )?(.+?)(?:\. (Otherwise|If you don't put (?:it|that card|the card) (?:into your hand|onto the battlefield)), (you may )?(.+?))?\.?$/.exec(s)) && spec16Ok(m[1])) {
    const a = top21(m[3]);
    const b = m[6] ? top21(m[6]) : 'none';
    if (a && b) return [C9('topIf21', { s: JSON.stringify({ spec: m[1], a, b, am: !!m[2], bm: !!m[5], dont: !!m[4] && m[4] !== 'Otherwise' }) })];
  }
  // Ondata 21: "Target instant or sorcery card in your graveyard gains flashback until end of turn. The flashback cost is equal to its mana cost."
  if ((m = /^(Target|Each) (instant or sorcery|instant and sorcery|instant|sorcery) cards? in your graveyard gains? flashback until end of turn\. The flashback cost is equal to (?:its|that card's) mana cost$/.exec(s))) {
    return [C9('fb21', { s: m[2].replace(' and ', ' or '), n: m[1] === 'Each' ? 1 : 0 })];
  }
  if ((m = /^(?:You )?[Gg]et (an|one|two|three) experience counters?$/.exec(s))) return [C9('exp21', { n: num(m[1]) })];
  // Ondata 21: "Roll a d20." con la tabella dei risultati sulle righe seguenti.
  if ((m = /^Roll a (d\d+|six-sided die)\.((?:\s\d+(?:—\d+)? \| .+?)+)$/s.exec(s))) {
    const sides = m[1] === 'six-sided die' ? 6 : Number(m[1].slice(1));
    const rows: { lo: number; hi: number; eff: Effect[] }[] = [];
    for (const r of m[2].trim().split(/\s(?=\d+(?:—\d+)? \| )/)) {
      const rm = /^(\d+)(?:—(\d+))? \| (.+)$/.exec(r);
      const eff = rm ? parseEffects(rm[3].endsWith('.') ? rm[3] : `${rm[3]}.`) : undefined;
      if (!rm || !eff || eff.some(effectNeedsTarget)) return undefined;
      rows.push({ lo: Number(rm[1]), hi: Number(rm[2] ?? rm[1]), eff });
    }
    return [C9('die21', { n: sides, s: JSON.stringify(rows) })];
  }
  // Ondata 21: "You may cast target instant or sorcery card from your graveyard without paying its mana cost. If that spell would be put into your graveyard, exile it instead."
  if ((m = /^You may cast target ((?:red |blue |black |white |green )?(?:instant or sorcery|instant|sorcery)) card( with mana value \d+ or less)? from your graveyard( without paying its mana cost| this turn)\. If that spell would be put into (?:your|a) graveyard, exile it instead$/.exec(s))) {
    return [C9('gyCast21', { s: m[1] + (m[2] ?? ''), n: / this turn/.test(m[3]) ? 0 : 1 })];
  }
  // Ondata 23: la stessa cosa con una descrizione qualsiasi e da qualunque cimitero ("from a graveyard", "from that player's graveyard").
  if ((m = /^You may cast (?:target (.+?) card|an? (.+?) spell)( with [^.]+?)? from (your|a|that player's) graveyard( with [^.]+?)?( without paying its mana cost| this turn)\. If that spell would be put into (?:your|a) graveyard, exile it instead$/.exec(s))) {
    const spec = (m[1] ?? m[2]) + (m[3] ?? '') + (m[5] ?? '');
    if (spec16Ok(spec) && !/\bX\b/.test(spec) && (m[4] === 'your' || !/ this turn/.test(m[6]))) return [C9('gyCast21', { s: spec, n: / this turn/.test(m[6]) ? 0 : 1, ...(m[4] !== 'your' && { m: m[4] === 'a' ? 1 : 2 }) })];
  }
  if (/^Target opponent exiles a card from their hand$/.test(s)) return [C9('oppExHand21', { target: 'opponent' })];
  if ((m = /^~ deals (\d+) damage to target creature\. Excess damage is dealt to that creature's controller instead$/.exec(s))) return [C9('excess21', { n: Number(m[1]), target: 'creature' })];
  if (/^Suspect (?:it|that creature)$/.test(s)) return [C9('suspect21')];
  if ((m = /^Suspect (?:up to one )?target (.+)$/.exec(s)) && filterFrom(m[1])) return [C9('suspect21', { target: filterFrom(m[1])! })];
  // Ondata 22: le eccezioni della copia ("except it isn't legendary", "except it has haste").
  let ex22 = '';
  {
    const ex = /^(Create a token that's a copy of .+?), except (?:it|the token) (isn't legendary|has haste|has haste and (?:it )?isn't legendary|isn't legendary and has haste|has flying and (?:it )?isn't legendary)$/.exec(s);
    if (ex) { ex22 = ex[2]; s = ex[1]; }
  }
  let ex23 = '';
  if (!ex22) {
    const ex = /^(Create a token that's a copy of [^"]+?), except (.+)$/.exec(s);
    const f = ex ? exc23(ex[2]) : undefined;
    if (ex && f) { ex23 = f; ex22 = 'x'; s = ex[1]; }
  }
  if ((m = /^Create a token that's a copy of (?:(target|another target|up to one target|up to one other target) (.+)|that creature|it|that permanent|that artifact|enchanted creature|equipped creature)$/.exec(s))) {
    const flags = { ...(ex22 && { s: ex23 || [/legendary/.test(ex22) ? 'nl' : '', /haste/.test(ex22) ? 'haste' : '', /flying/.test(ex22) ? 'flying' : ''].filter(Boolean).join(',') }) };
    if (/ (?:enchanted|equipped) creature$/.test(s)) return [C9('cpTok21', { ...flags, m: 3 })];
    if (!m[1]) return [C9('cpTok21', flags)];
    const f = filterFrom(/another|other/.test(m[1]) ? `another ${m[2]}` : m[2]) ?? filterFrom(m[2]);
    if (f) return [C9('cpTok21', { target: f, ...flags })];
  }
  if (ex22) return undefined;
  if (/^After this (?:main )?phase, there is an additional combat phase(?: followed by an additional main phase)?$/.test(s)) return [C9('extraCombat11')];
  if (/^Untap all (?:attacking creatures|creatures that attacked this turn|creatures you control|each creature you control)$/.test(s.replace('Untap each creature you control', 'Untap all creatures you control'))) return [C9(/attack/.test(s) ? 'untapAtk21' : 'untapAllCreatures11')];
  if (/^Vehicles you control become artifact creatures until end of turn$/.test(s)) return [C9('vehAll21')];
  if ((m = /^(?:Put|Return) target (creature|artifact or creature|permanent|artifact) card from an opponent's graveyard (?:onto|to) the battlefield under your control$/.exec(s))) return [C9('reanOpp21', { s: m[1] })];
  // Ondata 22: morso generico "Target X deals damage equal to its power to [another] target Y".
  if ((m = /^Target ((?:[A-Z][a-z]+ )?creature(?: you control| an opponent controls)?) deals damage equal to its power to (another |other )?target (.+)$/.exec(s)) && !/^creature you control$/.test(m[1])) {
    const f1 = filterFrom(m[1]);
    const f2 = filterFrom(m[2] ? `another ${m[3]}` : m[3]);
    if (f1 && f2) return [{ kind: 'pump', power: 0, toughness: 0, keywords: [], target: f1 }, C9('bite15', { target: f2 })];
  }
  if ((m = /^Target creature you control deals damage equal to its power to (?:another )?target (creature|creature you don't control|creature an opponent controls|creature or planeswalker)$/.exec(s))) return [{ kind: 'pump', power: 0, toughness: 0, keywords: [], target: 'creature you control' }, C9('bite15', { target: (m[1] === 'creature an opponent controls' ? "creature you don't control" : m[1]) as PermanentFilter })];
  // Ondata 24: Burn Together / Ram Through.
  if ((m = /^Target creature you control deals damage equal to its power to (?:any other target|another target creature or player|any target)(\. Then sacrifice it)?$/.exec(s))) return [{ kind: 'pump', power: 0, toughness: 0, keywords: [], target: 'creature you control' }, C9('bite15', { target: 'any', ...(m[1] && { m: 2 }) })];
  if ((m = /^Target creature you control deals damage equal to its power to target (creature you don't control|creature an opponent controls|creature or planeswalker you don't control)\. If the creature you control has trample, excess damage is dealt to that (?:creature's|permanent's) controller instead$/.exec(s))) return [{ kind: 'pump', power: 0, toughness: 0, keywords: [], target: 'creature you control' }, C9('bite15', { target: m[1] === 'creature an opponent controls' ? "creature you don't control" : m[1], m: 1 })];
  if ((m = new RegExp(`^Put (?:a|${NUM_RE}) \\+1/\\+1 counters? on each of (up to )?(two|three|four) (?:other )?target (creatures?(?: you control)?)$`).exec(s))) {
    const k = /^Put a /.test(s) ? 1 : num(m[1]);
    const f = filterFrom(m[4].replace('creatures', 'creature'));
    if (f) return [C9('multiT18', { s: JSON.stringify({ v: 'ctr', n: num(m[3]), f, upTo: !!m[2], p: k }) })];
  }
  if ((m = /^~ deals (\d+) damage to each of (up to )?(two|three) target (creatures|creatures and\/or planeswalkers)$/.exec(s))) return [C9('multiT18', { s: JSON.stringify({ v: 'dmg', n: num(m[3]), f: m[4] === 'creatures' ? 'creature' : 'creature or planeswalker', upTo: !!m[2], p: Number(m[1]) }) })];
  if (/^Shuffle your graveyard into your library$/.test(s)) return [C9('shufGy21')];
  if ((m = /^Target (creature you control|creature) explores$/.exec(s))) return [C9('exploreT21', { target: m[1] as PermanentFilter })];
  if ((m = /^Target opponent draws (a|two|three) cards?$/.exec(s))) return [{ kind: 'playerDraw', n: num(m[1]), who: 'target', opp: true }];
  if ((m = /^Draw a card for each color among permanents you control$/.exec(s))) return [{ kind: 'draw', n: 1, count: `c19:${JSON.stringify({ c: 'cols21', mul: 1, plus: 0 })}` } as Effect];
  { const ui = /^Untap all (.+?) and gain control of them until end of turn\. They gain haste until end of turn$/.exec(s); if (ui) return parseEffectSentence(`Gain control of all ${ui[1]} until end of turn. Untap them. They gain haste until end of turn`); }
  // Ondata 21: "Gain control of all creatures [target opponent controls] until end of turn. Untap them. They gain haste until end of turn."
  if ((m = /^(?:Then )?[Gg]ain control of all (.+?)(?: (target opponent|target player|your opponents) controls?)? until end of turn\. Untap (?:them|those creatures|those permanents|those artifacts)\. (?:They|Those creatures) gain haste until end of turn$/.exec(s))) {
    const sp = specSing17(m[1].replace(/ with (power|toughness|mana value) (\d+) or (greater|less)$/, ''));
    const tail = / with (power|toughness) (\d+) or (greater|less)$/.exec(m[1]);
    if (sp !== undefined && !/ with mana value/.test(m[1])) return [C9('ctlAll21', { s: (sp || 'creature') + (tail ? tail[0] : ''), ...(m[2] && m[2] !== 'your opponents' && { target: m[2].slice(7) as 'opponent' | 'player' }), m: m[2] === 'your opponents' ? 1 : 0 })];
  }
  // Sylvan Primordial: "For each opponent, destroy target X that player controls. For each permanent destroyed this way, search … Forest card … onto the battlefield tapped. Then shuffle".
  if ((m = /^For each opponent, destroy target (.+?) that player controls\. For each permanent destroyed this way, search your library for an? (Forest|basic land|land) card and put (?:it|that card) onto the battlefield tapped\. Then shuffle$/.exec(s)) && spec16Ok(m[1])) {
    return [C9('eachOpp23', { s: JSON.stringify({ sp: m[1], v: 'destroy', min: 1, fetch: m[2] }) })];
  }
  // Ondata 23: "For each opponent, destroy/exile/tap/goad/return up to one target X that player controls".
  if ((m = /^For each opponent, (destroy|exile|tap|goad|return|gain control of) (up to one )?target (.+?) that player controls( to its owner's hand)?$/.exec(s)) && (m[1] === 'return') === !!m[4] && spec16Ok(m[3])) {
    return [C9('eachOpp23', { s: JSON.stringify({ sp: m[3], v: m[1] === 'gain control of' ? 'ctl' : m[1], min: m[2] ? 0 : 1 }) })];
  }
  if ((m = /^For each opponent, gain control of up to one target (creature|artifact|creature or artifact|artifact or creature) that player controls( with mana value \d+ or less| with power \d+ or less)? until end of turn\. Untap (?:those creatures|them|those permanents)\. (?:They|Those creatures) gain haste until end of turn$/.exec(s))) {
    return [C9('ctlEach21', { s: m[1].replace('creature or artifact', 'artifact or creature') + (m[2] ?? '') })];
  }
  // Ondata 21: "Creatures you control get +1/+1 until end of turn. Untap those creatures."
  if ((m = /^(.+?)\. Untap (?:them|those creatures)$/.exec(s)) && /^(?:Creatures you control (?:get|gain)|Put an? .*counters? on each creature you control$)/.test(m[1])) {
    const a = parseEffects(`${m[1]}.`);
    if (a) return [...a, C9('untapAll', { s: 'creature' })];
  }
  if ((m = /^Target player shuffles up to (one|two|three|four|five) target cards? from their graveyard into their library$/.exec(s))) return [C9('shufT21', { target: 'player', n: num(m[1]) })];
  if ((m = /^[Ww]hen you next cast (?:a|an) (instant or sorcery|instant|sorcery|creature|noncreature|Dragon) spell( with mana value \d+ or (?:less|greater))? this turn, copy (?:that spell|it)( twice)?\. You may choose new targets for the cop(?:y|ies)$/.exec(s))) return [C9('nextCopy21', { s: m[1] + (m[2] ?? ''), n: m[3] ? 2 : 1 })];
  if ((m = /^Look at the top (two|three|four|five|six|seven|X) cards of (your|target player's|target opponent's) library(?:, where X is ([^,]+))?, then put them back in any order$/.exec(s))) {
    const c = m[3] ? cnt19(m[3]) : undefined;
    if (m[3] && !c) return undefined;
    return [{ ...C9('reorder21', { n: m[1] === 'X' ? X_N : num(m[1]), ...(m[2] !== 'your' && { target: m[2].startsWith('target player') ? 'player' : 'opponent' }) }), ...(c && { x20: `c19:${JSON.stringify(c)}` }) } as unknown as Effect];
  }
  if ((m = /^Counter target (spell|noncreature spell|creature spell|instant or sorcery spell) unless its controller pays \{(\d)\} for each (.+)$/.exec(s))) {
    const what = m[3].replace(/\b(card|artifact|creature|permanent|land|Wizard|Faerie|Elf|Goblin|Island)\b/, '$1s');
    const c = cnt19(`the number of ${what}`);
    if (c) return [{ kind: 'counter', filter: m[1] as SpellFilter, unless: X_N, x20: `c19:${JSON.stringify({ ...c, mul: c.mul * Number(m[2]) })}` } as unknown as Effect];
  }
  if ((m = /^Target (opponent|player) reveals (?:their|his or her) hand\. You (?:may )?choose (?:a|an) (?:(.+?) )?card from it( with mana value \d+ or (?:less|greater))?(?:\. That player shuffles that card into their library| and exile that card|\. Exile that card|\. If you do, exile (?:that card|it))$/.exec(s)) && (!m[2] || spec16Ok(m[2] + (m[3] ?? '')))) {
    return [C9('handEx21', { target: m[1] as 'opponent' | 'player', s: (m[2] ?? '') + (m[3] ?? ''), m: /shuffles/.test(s) ? 1 : 0 })];
  }
  if ((m = /^(Destroy|Exile) each (.+?)$/.exec(s)) && !/\b(target|that|those|~|it|them)\b/.test(m[2]) && filterSpec(m[2])) return [{ kind: 'destroyAllFilter', filter: m[2], exile: m[1] === 'Exile' }];
  if (/^Target creature fights another target creature$/.test(s)) return [{ kind: 'pump', power: 0, toughness: 0, keywords: [], target: 'creature' }, { kind: 'fight', target: 'another creature' as PermanentFilter }];
  if ((m = /^Draw (a|two|three|four) cards?(?:, then|\. Then) discard (a|two|three) cards? at random$/.exec(s))) return [{ kind: 'draw', n: num(m[1]) }, C9('randDisc21', { n: num(m[2]) })];
  if ((m = /^(?:You )?[Dd]iscard (a|two|three) cards? at random$/.exec(s))) return [C9('randDisc21', { n: num(m[1]) })];
  if ((m = /^(?:Mill (two|three|four|five) cards, then you may|You may) return (?:a|an) (creature|land|artifact|enchantment|instant or sorcery|permanent|creature or land) card from your graveyard to your hand$/.exec(s))) return [...(m[1] ? [{ kind: 'mill', n: num(m[1]) } as Effect] : []), C9('gyToHand21', { s: m[2] })];
  if ((m = /^Return all (.+?) cards from your graveyard to the battlefield( tapped)?$/.exec(s)) && spec16Ok(m[1].replace(/ and /g, ' or '))) return [C9('massRean21', { s: m[1].replace(/ and /g, ' or '), m: m[2] ? 1 : 0 })];
  if ((m = /^Target (opponent|player) gains (\d+|one|two|three|four|five) life$/.exec(s))) return [C9('tGain21', { target: m[1] as 'opponent' | 'player', n: num(m[2]) })];
  if ((m = /^Exile up to (two|three|four|five) target cards from (?:a single graveyard|graveyards)$/.exec(s))) return [C9('exGy21', { n: num(m[1]) })];
  if ((m = /^(~ gets [+-]\d+\/[+-]\d+ until end of turn) and (deals \d+ damage to you|can attack this turn as though it didn't have defender|gains [a-z ]+ until end of turn)$/.exec(s))) {
    const a = parseEffects(`${m[1]}.`);
    const b = parseEffects(`~ ${m[2]}.`);
    if (a && b) return [...a, ...b];
  }
  if ((m = /^(Destroy all .+?)\. You gain (\d+|one|two|three) life for each (?:creature|permanent) destroyed this way$/.exec(s))) {
    const a = parseEffects(`${m[1]}.`);
    if (a?.length === 1 && (a[0].kind === 'destroyAllFilter' || a[0].kind === 'destroyAll')) return [...a, C9('gainDestroyed21', { n: num(m[2]) })];
  }
  if ((m = /^Draw (two|three) cards, then put (a|one|two) cards? from your hand on top of your library(?: in any order)?$/.exec(s))) return [{ kind: 'draw', n: num(m[1]) }, C9('putBack', { n: num(m[2]) })];
  if ((m = /^Target (player|opponent) exiles (a|two|three) cards? from their graveyard$/.exec(s))) return [C9('tExGy21', { target: m[1] as 'player' | 'opponent', n: num(m[2]) })];
  if ((m = /^(.+? deals .+?)\. You gain life equal to the damage dealt this way$/.exec(s)) && !/\. /.test(m[1])) {
    const a = parseEffects(`${m[1]}.`);
    if (a) return [...a, C9('gainDealt21')];
  }
  if ((m = /^(Return target nonland permanent to its owner's hand|Destroy up to one target artifact|Destroy target (?:artifact|creature|permanent|nonland permanent))\. If you controlled that permanent, draw a card$/.exec(s))) {
    const a = parseEffects(`${m[1]}.`);
    if (a?.length === 1 && effectNeedsTarget(a[0])) return [C9('preCtl21'), ...a, C9('ctlDraw21')];
  }
  if ((m = /^(Tap (?:up to )?(?:one or two|two|three|four) target .+?)\. Put a stun counter on each of them$/.exec(s))) {
    const a = parseEffectSentence(m[1]);
    if (a?.length === 1 && a[0].kind === 'c9' && a[0].id === 'multiT18') {
      const d = JSON.parse(String(a[0].s));
      if (d.v === 'tap') return [{ ...a[0], s: JSON.stringify({ ...d, v: 'tapStun' }) }];
    }
  }
  if ((m = /^Return (X|two|three) target (creature|artifact|enchantment|permanent) cards from your graveyard to the battlefield$/.exec(s))) return [C9('gyToHandN21', { s: m[2], n: m[1] === 'X' ? X_N : num(m[1]), m: 2 })];
  if ((m = /^Return (up to )?(X|two|three|four|five) target (creature|artifact|enchantment|land|permanent|instant|sorcery|instant and\/or sorcery|artifact and\/or enchantment|creature and\/or land) cards from your graveyard to your hand$/.exec(s))) return [C9('gyToHandN21', { s: m[3].replace(' and/or ', ' or '), n: m[2] === 'X' ? X_N : num(m[2]), ...(m[1] && { m: 1 }) })];
  if (/^Target opponent puts a card from their hand on top of their library$/.test(s)) return [C9('oppTop21', { target: 'opponent' })];
  if (/^Return ~ and another target creature to their owners' hands$/.test(s)) return [{ kind: 'bounce', target: 'another creature' as PermanentFilter }, { kind: 'returnSelfToHand' }];
  if ((m = /^~ gets ([+-]\d+)\/([+-]\d+) or ([+-]\d+)\/([+-]\d+) until end of turn$/.exec(s))) return [C9('pmCh21', { s: [m[1], m[2], m[3], m[4]].join(',') })];
  if ((m = /^Detain up to (two|three) target (creatures|nonland permanents) your opponents control$/.exec(s))) return [C9('multiT18', { s: JSON.stringify({ v: 'detain', n: num(m[1]), f: m[2] === 'creatures' ? 'creature your opponents control' : 'nonland permanent your opponents control', upTo: true }) })];
  // Ondata 21: "Flip a coin. If you win the flip, A. If you lose the flip, B."
  if ((m = /^[Ff]lip a coin\. If you (win|lose) the flip, (.+?)(?:\. If you (win|lose) the flip, (.+?))?\.?$/s.exec(s)) && (!m[3] || m[3] !== m[1])) {
    const a = parseEffects(`${cap(m[2])}.`);
    const b = m[4] ? parseEffects(`${cap(m[4])}.`) : [];
    if (a?.length && b) {
      const out: Effect[] = [C9('coin21'), C9('coinIf21', { n: m[1] === 'win' ? 1 : 0, m: a.length }), ...a];
      if (b.length) out.push(C9('coinIf21', { n: m[3] === 'win' ? 1 : 0, m: b.length }), ...b);
      return out;
    }
  }
  // Ondata 21: Scontro. "Clash with an opponent. If you win, A. [Otherwise, B.]"
  if ((m = /^(?:(.+?)\. )?(?:You may )?[Cc]lash with (an opponent|defending player)(?:, then (.+?))?\. If you win, (.+?)(?:\. Otherwise, (.+?))?\.?$/s.exec(s))) {
    const pre = m[1] ? parseEffects(`${cap(m[1])}.`) : [];
    const then = m[3] ? parseEffects(`${cap(m[3])}.`) : [];
    const a = parseEffects(`${cap(m[4])}.`);
    const b = m[5] ? parseEffects(`${cap(m[5])}.`) : [];
    if (pre && then && a?.length && b) {
      const out: Effect[] = [...pre, C9('clash21', { n: m[2] === 'defending player' ? 1 : 0 }), ...then, C9('coinIf21', { n: 1, m: a.length }), ...a];
      if (b.length) out.push(C9('coinIf21', { n: 0, m: b.length }), ...b);
      return out;
    }
  }
  // Ondata 21: "copy that spell" negli inneschi di lancio (la magia dell'evento).
  // Ondata 20: copie di magie descritte.
  if (s === 'End the turn') return [C9('endTurn21')];
  if ((m = /^(~|Enchanted creature|Equipped creature|(?:Another target|Target) (.+?)) gains protection from (white|blue|black|red|green|artifacts|colorless|each color|the color of your choice|colorless or from the color of your choice|artifacts or from the color of your choice|the color of its controller's choice) until end of turn$/.exec(s))) {
    const CL22: Record<string, string> = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G', artifacts: 'A', colorless: 'C', 'each color': 'WUBRG' };
    const what = m[3];
    const subj = m[1] === '~' ? 0 : m[2] ? 1 : 2;
    const tf = m[2] ? filterFrom((m[1].startsWith('Another') ? 'another ' : '') + m[2]) : undefined;
    if (!m[2] || tf) {
      const ch = /choice/.test(what) ? (what.startsWith('colorless') ? 'C' : what.startsWith('artifacts') ? 'A' : '-') : undefined;
      return [C9('protC22', { m: subj, s: ch ? 'ch' + ch : CL22[what], ...(what.includes('its controller') && { n: 1 }), ...(tf && { target: tf }) })];
    }
  }
  if (/^(?:Until end of turn, )?[Yy]ou may (?:play|cast) (?:that card|it) this turn$|^Until end of turn, you may (?:play|cast) that card$/.test(s)) return [C9('playThat22')];
  if (/^(?:Until the end of your next turn, you may play that card|You may play that card until the end of your next turn)$/.test(s)) return [C9('playThatN24')];
  if ((m = /^(?:Then )?[Dd]iscard (two|three|four) cards unless you discard (?:a|an) (.+?) card$/.exec(s)) && spec16Ok(m[2])) return [C9('discUnl22', { n: num(m[1]), s: m[2] })];
  if ((m = /^(You|Target player|Target opponent) skips? (?:your|their) next draw step$/.exec(s))) return [C9('skipDr23', m[1] === 'You' ? {} : { target: m[1] === 'Target player' ? 'player' : 'opponent' })];
  if ((m = /^(You|Target player|Target opponent) skips? (?:your|their) next untap step$/.exec(s))) return [C9('skipUn22', m[1] === 'You' ? {} : { target: m[1] === 'Target player' ? 'player' : 'opponent' })];
  if ((m = /^(~|Target creature(?: you control)?) can't be blocked by creatures with power (\d+) or less this turn$/.exec(s))) return [C9('evPow22', { n: Number(m[2]), m: m[1] === '~' ? 1 : 0, ...(m[1] !== '~' && { target: m[1].includes('you control') ? 'creature you control' : 'creature' }) })];
  { const lk = /^Look at target (face-down .+)$/.exec(s); const lf = lk ? filterFrom(lk[1]) : undefined; if (lf) return [C9('look22', { target: lf })]; }
  if (/^[Yy]ou win the game$/.test(s)) return [C9('win22')];
  if ((m = /^~ deals (\d+|X) damage to each of (up to )?(two|three|four|five|X) targets$/.exec(s))) return [C9('eachT22', { n: m[1] === 'X' ? X_N : Number(m[1]), m: m[3] === 'X' ? X_N : num(m[3]), s: m[2] ? 'up' : '' })];
  // Ondata 22: "Target Vampire gets +1/+1 until end of turn", "Target Goblin gains haste until end of turn".
  { const tg = /^[Tt]arget ([A-Za-z][A-Za-z' -]*?) (?:gets ([+-]\d+)\/([+-]\d+)(?: and gains (.+?))?|gains (.+?)) until end of turn$/.exec(s);
    const tf = tg && !/^creature$/.test(tg[1]) ? filterFrom(tg[1]) : undefined;
    const kws = tg ? (tg[4] ?? tg[5] ? kwList(tg[4] ?? tg[5]) : []) : undefined;
    if (tg && tf && kws) return [{ kind: 'pump', power: Number(tg[2] ?? 0), toughness: Number(tg[3] ?? 0), keywords: kws, target: tf }]; }
  { const pa = new RegExp(`^(Put .+? counters? on (?:that creature|it|target creature(?: you control)?)) and ${NUM_RE} \\+1\\/\\+1 counters? on ~$`).exec(s); const p1 = pa ? parseEffectSentence(pa[1]) : undefined; if (pa && p1) return [...p1, { kind: 'counters', n: num(pa[2]), on: 'self' }]; }
  { const em = /^Each (player|opponent) may (.+)$/.exec(s); const r = em ? em[2].replace(/\btheir\b/g, 'your').replace(/\bthey\b/g, 'you') : '';
    const inner = em && !/\b(?:target|that player|each)\b/.test(r) ? parseEffectSentence(r.charAt(0).toUpperCase() + r.slice(1)) : undefined;
    if (em && inner?.length && !inner.some(effectNeedsTarget)) return [C9('eachMay22', { s: em[1], inner })]; }
  { const gr = /^Return (X|two|three|four|five) target (?:(.+?) )?cards from your graveyard to your hand$/.exec(s); const sp = gr?.[2] ? gr[2].replace(/ and\/or | and /g, ' or ') : 'any';
    if (gr && (sp === 'any' || spec16Ok(sp))) return [C9('gyToHandN21', { s: sp, n: gr[1] === 'X' ? X_N : num(gr[1]) })]; }
  { const ga = /^Return all (.+?) cards from your graveyard to your hand$/.exec(s); const sp = ga ? ga[1].replace(/ and\/or | and /g, ' or ') : '';
    if (ga && spec16Ok(sp)) return [C9('gyAllHand22', { s: sp })]; }
  { const ta = /^(.+?) target (.+?) that (?:has|have) (an?|one or more) (.+)$/.exec(s); if (ta) { const r = parseEffectSentence(`${ta[1]} target ${ta[2]} with ${ta[3]} ${ta[4]}`); if (r) return r; } }
  { const yv = /^You (take|discard|sacrifice|exile|return|put|search|reveal|shuffle|untap|tap|destroy|create|mill|scry|surveil|investigate|proliferate|explore|choose) (.+)$/.exec(s); if (yv) { const r = parseEffectSentence(`${yv[1].charAt(0).toUpperCase()}${yv[1].slice(1)} ${yv[2]}`); if (r) return r; } }
  { const ge = new RegExp(`^You get ${NUM_RE} \\{E\\}$`).exec(s); if (ge && ge[1] !== 'X') return [{ kind: 'energy', n: num(ge[1]) }]; }
  { const th = /^Untap target (.+?) and gain control of it until end of turn$/.exec(s); if (th) { const r = parseEffects(`Gain control of target ${th[1]} until end of turn. Untap that creature`); if (r) return r; } }
  if (s === 'Sacrifice it') return [C9('subj17', { s: 'sac', m: 1 })];
  if (s === 'Return it to your hand') return parseEffectSentence("Return it to its owner's hand");
  if (/ each opponent controls$/.test(s) && / each [a-z]+ each opponent controls$/.test(s)) { const r = parseEffectSentence(s.replace(/ each opponent controls$/, ' an opponent controls')); if (r) return r; }
  { const ru = /^Return up to (one|two|three|four|five|X) (?!target)(.+? cards? from your graveyard to your hand)$/.exec(s); if (ru) { const r = parseEffectSentence(`Return up to ${ru[1]} target ${ru[2]}`); if (r) return r; } }
  if (/^Put them into their owner's graveyard, then ~ deals that much damage to each opponent$/.test(s)) return [C9('valakut23')];
  { const ld = /^~ deals damage to each of those creatures equal to the number of attacking creatures$/.test(s); if (ld) return parseEffectSentence('~ deals damage to each attacking creature equal to the number of attacking creatures'); }
  { const el = /^[Tt]hat attacking player creates a tapped (\d+)\/(\d+) (white|blue|black|red|green) ((?:[A-Z][a-z]+ )+)creature token named ([A-Z][\w',]*(?: [A-Z][\w',]*)*) that's attacking that opponent$/.exec(s);
    if (el) return [C9('ellie23', { s: JSON.stringify({ p: Number(el[1]), t: Number(el[2]), c: ({ white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' } as Record<string, string>)[el[3]], ty: el[4].trim(), nm: el[5] }) })]; }
  if (/^(?:Goad (?:that creature|it)|Untap and goad that creature)$/.test(s)) return [...(s.startsWith('Untap') ? [C9('subj17', { s: 'untap', m: 0 })] : []), C9('goadS22', { m: /it$/.test(s) ? 1 : 0 })];
  { const ag = /^(.+ target creature) and goad it$/.exec(s); const r = ag ? parseEffectSentence(ag[1]) : undefined; if (r?.length && r.filter(effectNeedsTarget).length === 1) return [...r, C9('goadS22', { m: 1 })]; }
  if (/^That player or that planeswalker's controller /.test(s)) return parseEffectSentence(s.replace(/^That player or that planeswalker's controller /, 'That player '));
  { const kc = /^(~|Target creature(?: you control)?) (?:gets ([+-]\d+)\/([+-]\d+) and )?gains your choice of ([a-z ,]+?),? or ([a-z ]+) until end of turn$/.exec(s);
    const ks = kc ? parseKeywordList(`${kc[4]}, ${kc[5]}`) : undefined;
    if (kc && ks) return [C9('kwCh22', { s: ks.join(','), m: kc[1] === '~' ? 1 : 0, n: Number(kc[2] ?? 0), ...(kc[3] && { d: Number(kc[3]) }), ...(kc[1] !== '~' && { target: kc[1].includes('you control') ? 'creature you control' : 'creature' }) } as never)]; }
  if (s === 'Solve ~') return [C9('solve22')];
  { const ct = /^Choose target (.+)$/.exec(s); const cf = ct && !/\b(spell|card|player|opponent)\b/.test(ct[1]) ? filterFrom(ct[1]) : undefined; if (cf) return [C9('chooseT22', { target: cf })]; }
  if (/^(?:It|That creature) can't be blocked this combat$/.test(s)) return parseEffectSentence(s.replace('this combat', 'this turn'));
  if (/^Its owner gains (\d+|X) life$/.test(s)) return parseEffectSentence(s.replace('Its owner', 'Its controller'));
  if (/^(?:Target|An) opponent gains control of it$/.test(s)) return parseEffectSentence('Target opponent gains control of ~');
  if ((m = /^The next (\d+) damage that would be dealt to ~ this turn is dealt to target (creature you control|creature) instead$/.exec(s))) return [C9('redir22', { n: Number(m[1]), target: m[2] as PermanentFilter })];
  // Ondata 22: "Discard a card unless you attacked this turn" = se la condizione manca.
  { const xu = /^((?:Then )?[A-Z][^,"]+?) unless ([^,"]+)$/.exec(s); if (xu && !/\b(?:unless|if)\b/.test(xu[1]) && !/^(?:you|they|that player|its controller|any player|a player|an opponent) (?:pay|pays|discard|discards|sacrifice|sacrifices|exile|exiles|return|returns|tap|taps|remove|removes|put|puts|reveal|reveals)\b/.test(xu[2])) {
    const k = cond18(xu[2]); const body = xu[1].replace(/^Then /, ''); const inner = k && !k.includes('¦') ? parseEffectSentence(`${body.charAt(0).toUpperCase()}${body.slice(1)}`) : undefined;
    if (k && inner?.length) return [C9('if19', { s: JSON.stringify({ s: `not22:${k}`, k: inner.length }) }), ...inner]; } }
  // Ondata 22: "Draw a card if you control a Zombie" = "If you control a Zombie, draw a card".
  { const xi = /^((?:Then )?[A-Z][^,"]+?) if ([^,"]+)$/.exec(s); if (xi && !/\bif\b/.test(xi[1]) && !/^(?:Then )?(?:Counter target|You may)/.test(xi[1]) && cond18(xi[2])) { const body = xi[1].replace(/^Then /, ''); const r = parseEffectSentence(`If ${xi[2]}, ${body.charAt(0).toLowerCase()}${body.slice(1)}`); if (r) return r; } }
  // Ondata 23: "Destroy target creature with mana value X [or less]": il valore si controlla quando si risolve.
  // Ondata 26: "… target spell with mana value X or less, where X is <conteggio>" (Spellstutter Sprite).
  { const mw = /^(.*\btarget [^.,]+?) with mana value X( or less| or greater)?, where X is (.+)$/.exec(s); const cw = mw ? cnt19(mw[3]) : undefined; if (mw && cw && cw.mul === 1 && cw.plus === 0 && (s.match(/\btarget\b/g) ?? []).length === 1) { const r = parseEffectSentence(mw[1]); if (r?.length && r.filter(effectNeedsTarget).length === 1) return [C9('mvX23', { s: mw[2] ? mw[2].trim().replace('or ', '') : 'eq', n: r.length, x26: `c19:${JSON.stringify(cw)}` } as never), ...r]; } }
  { const mx = /^(.*\btarget [^.,]+?) with mana value X( or less| or greater)?\b(.*)$/.exec(s); if (mx && (s.match(/\btarget\b/g) ?? []).length === 1 && !/where X/.test(s)) { const r = parseEffectSentence(`${mx[1]}${mx[3]}`); if (r?.length && r.filter(effectNeedsTarget).length === 1) return [C9('mvX23', { s: mx[2] ? mx[2].trim().replace('or ', '') : 'eq', n: r.length }), ...r]; } }
  // Ondata 23: "For each land you control, create a Treasure token" = "Create a Treasure token for each land you control".
  { const fe = /^For each ([^,"]+), ([a-z].+)$/.exec(s); if (fe && !/\b(?:it|its|that|those|them|they|their)\b/.test(fe[2]) && !/\bfor each\b/.test(fe[2])) { const r = parseEffectSentence(`${fe[2].charAt(0).toUpperCase()}${fe[2].slice(1)} for each ${fe[1]}`); if (r) return r; } }
  // Ondata 22: "Then <frase>" come frase autonoma.
  { const th = /^Then ([a-z~].+)$/.exec(s); if (th && !/^Then you may /.test(s)) { const t1 = `${th[1].charAt(0).toUpperCase()}${th[1].slice(1)}`; const r = parseEffectSentence(t1) ?? parseEffects(`${t1}.`); if (r?.length) return r; } }
  if (/^[Rr]eturn (?:those cards|the exiled cards|that card|the exiled card|it) to the battlefield under (?:their owner's|their owners'|its owner's) control$/.test(s)) return [C9('retEx22', { s: 'now' })];
  if (/^(?:[Rr]eturn (?:those cards|the exiled cards|that card|the exiled card|it) to the battlefield under (?:their owner's|their owners'|its owner's) control at the beginning of the next end step|At the beginning of the next end step, return (?:those cards|the exiled cards|that card|the exiled card|it) to the battlefield under (?:their owner's|their owners'|its owner's) control)$/.test(s)) return [C9('retEx22', { s: 'end' })];
  if (/^Double the number of \+1\/\+1 counters on (?:it|that creature)$/.test(s)) return [C9('dblCtr22', { m: 2 })];
  { const dc = /^Double the number of \+1\/\+1 counters on (target .+|~)$/.exec(s); const df = dc && dc[1] !== '~' ? tf16(dc[1].slice(7)) : undefined; if (dc && (dc[1] === '~' || df)) return [C9('dblCtr22', df ? { target: df } : { m: 1 })]; }
  // Ondata 22: terre animate in gruppo ("All lands you control become 1/1 creatures until end of turn. They're still lands").
  { const ga = /^(Until end of turn, )?(All lands|All lands you control|Lands you control|All (?:Forests|Islands|Swamps|Mountains|Plains)(?: you control)?|(?:Forests|Islands|Swamps|Mountains|Plains) you control) become (\d+\/\d+ .*?creatures.*?)( until end of turn)?\. They're still lands$/.exec(s);
    if (ga) { const one = parseEffectSentence(`Target land becomes a ${ga[3].replace(/creatures/, 'creature')}${ga[1] || ga[4] ? ' until end of turn' : ''}`); const an = one?.length === 1 && one[0].kind === 'c9' && one[0].id === 'anim17' ? one[0] : undefined;
      if (an) { const ty = /(Forest|Island|Swamp|Mountain|Plains)/.exec(ga[2])?.[1] ?? ''; return [C9('animAll22', { s: an.s, n: /you control/.test(ga[2]) ? 0 : 1, m: ['', 'Forest', 'Island', 'Swamp', 'Mountain', 'Plains'].indexOf(ty) })]; } } }
  // Ondata 22: danno al giocatore o planeswalker che la creatura sta attaccando.
  { const da = /^(~|It) deals (\d+|damage equal to its power) (?:damage )?to the player or planeswalker (?:it's|that creature is|it is) attacking$/.exec(s); if (da) return [C9('dmgAtk22', { n: /^\d/.test(da[2]) ? Number(da[2]) : -1, m: da[1] === 'It' ? 1 : 0 })]; }
  { const an = /^([^."]*?)\ba number of ([^."]+?) equal to ([^."]+)$/.exec(s); if (an && !/\bX\b/.test(s)) { const r = parseEffectSentence(`${an[1]}X ${an[2]}, where X is ${an[3]}`); if (r?.length) return r; } }
  if (/^(?:All c|C)reatures can't be blocked this turn$/.test(s)) return [C9('unblAll21', { m: 1 })];
  // Ondata 22: le creature che bloccano la creatura ("each creature blocking it").
  { const bp = /^Each creature blocking (?:it|~) gets ([+-]\d+)\/([+-]\d+) until end of turn$/.exec(s); if (bp) return [C9('blkGrp22', { n: Number(bp[1]), m: Number(bp[2]), s: 'pump' })]; }
  { const bd = /^(?:~|It) deals (\d+) damage to each creature blocking it$/.exec(s); if (bd) return [C9('blkGrp22', { n: Number(bd[1]), s: 'dmg' })]; }
  // Ondata 22: segnalini radiazione.
  { const rd = /^(Target player|Target opponent|Each player|Each opponent|You|Defending player|That player|They) gets? (a|an|one|two|three|four|five|six|\d+) rad counters?$/.exec(s); if (rd) { const n = /^\d/.test(rd[2]) ? Number(rd[2]) : ['a', 'one', 'two', 'three', 'four', 'five', 'six'].indexOf(rd[2]) || 1; const w = { 'Target player': 'tgt', 'Target opponent': 'tgt', 'Each player': 'each', 'Each opponent': 'opp', You: 'you', 'Defending player': 'def', 'That player': 'that', They: 'that' }[rd[1]]!; return [C9('rad22', { n, s: w, ...(w === 'tgt' && { target: rd[1] === 'Target opponent' ? 'opponent' : 'player' }) })]; } }
  if (/^Suspect (?:enchanted|equipped) creature$/.test(s)) return [C9('suspect21', { m: 7 })];
  // Ondata 22: innesco ritardato "When that creature dies this turn, X".
  if ((m = /^When (that creature|it|the permanent you don't control|the creature an opponent controls|target creature(?: other than ~)?) (dies|leaves the battlefield) this turn, (.+)$/.exec(s))) {
    const inner = parseEffects(m[3].charAt(0).toUpperCase() + m[3].slice(1));
    const lv = m[2] === 'dies' ? {} : { m: 1 };
    if (inner?.length) return m[1].startsWith('target') ? [C9('dieT22', { inner, ...lv, target: (/other than/.test(m[1]) ? 'another creature' : 'creature') as PermanentFilter })] : [C9('dieT22', { inner, ...lv })];
  }
  if (/^You may choose new targets for the cop(?:y|ies)$/.test(s)) return [C9('none20')];
  if ((m = /^(Target creature(?: you control| an opponent controls| you don't control)?|~|That creature) loses all abilities until end of turn$/.exec(s))) return [C9('blank22', m[1] === '~' ? { m: 1 } : m[1] === 'That creature' ? { m: 2 } : { target: (m[1].replace(/^Target /, '') as PermanentFilter) })];
  // Ondata 22: "Until end of turn, X" e i predicati multipli ("gets +1/+1 for each … and gains trample until end of turn").
  if ((m = /^Until end of turn, (.+)$/.exec(s))) {
    const wx = /^(.+?)(, where X is .+)$/.exec(m[1]);
    const body = wx ? wx[1] : m[1];
    const r = parseEffectSentence(`${cap(body)} until end of turn${wx ? wx[2] : ''}`);
    if (r) return r;
    // Ondata 23: forme gestite solo a livello di testo ("It has base power and toughness 5/5 until end of turn").
    if (!/[.]/.test(body) && !/^(?:whenever|when|at the beginning|if)\b/i.test(body)) {
      const r2 = parseEffects(`${cap(body)} until end of turn${wx ? wx[2] : ''}.`);
      if (r2?.length) return r2;
    }
  }
  if ((m = /^(Target creature(?: you control| an opponent controls| you don't control)?|~|Creatures you control|Enchanted creature|Equipped creature|That creature|It) ((?:gets|gains|has|loses|becomes|can't) .+?) until end of turn(, where X is .+)?$/.exec(s))) {
    const parts = m[2].split(/,? and (?=(?:gets|gains|has|loses|becomes|can't)\b)|, (?=(?:gets|gains|has|loses|becomes|can't)\b)/);
    if (parts.length >= 2 && parts.length <= 4) {
      const one = (p0: string) => { const fe = /^(.+?) (for each .+)$/.exec(p0); return parseEffectSentence(`${m![1]} ${p0} until end of turn${m![3] && /\bX\b/.test(p0) ? m![3] : ''}`) ?? (fe ? parseEffectSentence(`${m![1]} ${fe[1]} until end of turn ${fe[2]}`) : undefined); };
      const effs = parts.map(one);
      if (effs.every((x) => x?.length)) {
        const first = effs[0]!;
        const tgt = first.some(effectNeedsTarget);
        const rest = effs.slice(1).map((x) => x!);
        if (!tgt) { if (rest.every((x) => !x.some(effectNeedsTarget))) return [...first, ...rest.flat()]; }
        else if (first.length === 1 && rest.every((x) => x.filter(effectNeedsTarget).length === x.length)) return [...first, ...rest.map((x) => C9('sameT22', { inner: x }))];
      }
    }
  }
  // Ondata 22: "Target player creates two Treasure tokens", "Target opponent scries 3": l'effetto come se lo facesse quel giocatore.
  { const tm = /^(Target player|Target opponent) may (draw|create|scry|surveil|investigate|mill|gain|discard|sacrifice|search|put|return|exile|shuffle|reveal)\b ?(.*)$/.exec(s);
    if (tm) { const r = tm[3].replace(/\btheir\b/g, 'your').replace(/\bthey\b/g, 'you'); const inner = parseEffectSentence(`${tm[2].charAt(0).toUpperCase()}${tm[2].slice(1)}${r ? ` ${r}` : ''}`);
      if (inner?.length && !inner.some(effectNeedsTarget)) return [C9('asP22', { target: tm[1] === 'Target opponent' ? 'opponent' : 'player', inner: [C9('may', { inner })] })]; } }
  if ((m = /^(Target player|Target opponent) (creates|scries|surveils|investigates|draws|mills|gains|loses|discards|sacrifices|exiles|puts|returns|shuffles|searches|reveals|proliferates|amasses|manifests|takes|gets)\b ?(.*)$/.exec(s))) {
    const v = m[2].replace(/ies$/, 'y').replace(/(ch|sh|ss|x)es$/, '$1').replace(/s$/, '');
    const rest = m[3].replace(/\btheir\b/g, 'your').replace(/\bthey\b/g, 'you').replace(/\bthemselves\b/g, 'yourself').replace(/(, (?:then )?|\bthen |\band )(puts|shuffles|draws|discards|reveals|sacrifices|exiles|returns|gains|loses|creates|mills|scries|searches)\b/g, (_x, a1: string, v1: string) => a1 + v1.replace(/ies$/, 'y').replace(/(ch|sh|ss|x)es$/, '$1').replace(/s$/, ''));
    const cands = [`${v.charAt(0).toUpperCase()}${v.slice(1)}${rest ? ` ${rest}` : ''}`, `You ${v}${rest ? ` ${rest}` : ''}`];
    for (const c of cands) {
      const inner = parseEffectSentence(c);
      if (inner?.length && !inner.some(effectNeedsTarget) && !inner.some((x) => x.kind === 'c9' && /^(?:asP22|eachP19|thatP19|itsCtl19)$/.test(x.id))) return [C9('asP22', { target: m[1] === 'Target opponent' ? 'opponent' : 'player', inner })];
    }
  }
  if (/^You lose the game$/.test(s)) return [C9('loseGame22')];
  if (/^At the beginning of that turn's end step, you lose the game$/.test(s)) return [C9('loseEx23')];
  if ((m = /^Your life total becomes (\d+)$/.exec(s))) return [C9('lifeBe22', { n: Number(m[1]) })];
  if ((m = /^All creatures gain (.+?) until end of turn$/.exec(s)) && kwList(m[1])) return [{ kind: 'pump', power: 0, toughness: 0, keywords: kwList(m[1])!, all: true } as Effect];
  if (/^Destroy that (?:planeswalker|artifact|enchantment|land|permanent|token)$/.test(s)) return [C9('subj17', { s: 'destroy', m: 0 })];
  if (/^Destroy all (?:Equipment|Auras) attached to (?:that creature|it|~)$/.test(s)) return [C9('dAtt22', { s: /Aura/.test(s) ? 'Aura' : 'Equipment', m: /~$/.test(s) ? 1 : 0 })];
  if ((m = /^Tap ~ unless you pay (?:(\d+) life|\{(\d+)\})$/.exec(s))) return [C9('pun22', { s: m[1] ? `life:${m[1]}` : `mana:${m[2]}`, inner: [C9('tapSelf22')], m: 3 })];
  if ((m = /^(?:Sacrifice ~|Return ~ to its owner's hand|Exile ~) unless you pay (?:(\d+) life|\{(\d+)\})$/.exec(s))) { const inner = parseEffectSentence(s.split(' unless ')[0]); if (inner) return [C9('pun22', { s: m[1] ? `life:${m[1]}` : `mana:${m[2]}`, inner, m: 3 })]; }
  { const da = /^(Target player|Target opponent|Each opponent|Each player) reveals (?:their|his or her) hand and discards all (.+?) ?cards(?: with that name)?$/.exec(s);
    const sp = da ? (da[2] || 'card').replace(/ and\/or | or /g, ' or ') : '';
    if (da && (sp === 'card' || spec16Ok(sp))) return [C9('discAll23', { s: sp, m: da[1] === 'Each opponent' ? 1 : da[1] === 'Each player' ? 2 : 0, ...(da[1].startsWith('Target') && { target: da[1] === 'Target opponent' ? 'opponent' : 'player' }) })]; }
  { const dt = /^(Destroy|Exile|Gain control of) all (creatures|artifacts|enchantments|lands|nonland permanents|permanents) target (opponent|player) controls$/.exec(s);
    if (dt) return [C9('destAllT23', { s: dt[2].replace(/s$/, ''), m: dt[1] === 'Exile' ? 1 : dt[1] === 'Destroy' ? 0 : 2, target: dt[3] as 'opponent' | 'player' })]; }
  if (/^Each player's life total becomes the (highest|lowest) life total among all players$/.test(s)) return [C9('lifeAll23', { m: /highest/.test(s) ? 1 : 0 })];
  if (/^Until your next turn, creatures can't attack you(?: or planeswalkers you control)?$/.test(s)) return [C9('noAtkT23')];
  if ((m = /^Enchanted creature and other creatures that share a creature type with it (gets? .+|gains? .+)$/.exec(s))) {
    const r = parseEffectSentence(`Creatures you control ${m[1].replace(/^gets\b/, 'get').replace(/^gains\b/, 'gain')}`);
    if (r?.length === 1 && r[0].kind === 'pump' && !(r[0] as { target?: string }).target) return [C9('crown23', { inner: r })];
  }
  if ((m = /^(Target player|Target opponent|Each opponent|Your opponents|Players|Each player) can't cast (?:(.+?) )?spells this turn$/.exec(s))) {
    const sp = (m[2] ?? 'spell').toLowerCase().replace(/ and /g, ' or ').replace(/, /g, ' or ');
    if (m[2] === undefined || spec16Ok(sp)) return [C9('noCastT23', { s: sp, m: /^Target/.test(m[1]) ? 0 : /opponent/i.test(m[1]) ? 1 : 2, ...(/^Target/.test(m[1]) && { target: m[1] === 'Target opponent' ? 'opponent' : 'player' }) })];
  }
  if (/^Double (?:your|target player's) life total$/.test(s)) return [C9('dblLife23', /target/.test(s) ? { target: 'player' } : {})];
  { const oc = /^(?:Each player gains|(Gain)) control of all (creatures|permanents|nontoken permanents) (?:they|you) own$/.exec(s); if (oc) return [C9('ownCtl23', { s: oc[2].replace(/s$/, ''), ...(oc[1] && { m: 1 }) })]; }
  if (/^Remove target creature from combat$/.test(s)) return [C9('unCombat22', { m: 1, target: 'creature' })];
  if ((m = /^Remove target (attacking or blocking|attacking|blocking) creature from combat$/.exec(s))) return [C9('unCombat22', { m: 1, target: `${m[1]} creature` as PermanentFilter })];
  if ((m = /^Each creature you control named ~ gets ([+-]\d+)\/([+-]\d+) until end of turn$/.exec(s))) return [C9('named22', { n: Number(m[1]), m: Number(m[2]) })];
  if ((m = /^(Its controller|Defending player|That player|Target player) may draw (a|two|three) cards?$/.exec(s))) return [C9('mayDraw22', { n: num(m[2]), m: m[1] === 'Target player' ? 0 : 1, ...(m[1] === 'Target player' && { target: 'player' }) })];
  // Ondata 22: più pedine diverse ("Create a 1/1 … token and a 2/2 … token", "Create a Food token or a Treasure token").
  if (/^Create .+ tokens?(?: with .+)?$/.test(s) && / (?:and|or) (?:a|an|one|two|three|four|five|X|\d+) /.test(s)) {
    const body = s.slice(7);
    const re = /(?:,? and |,? or |, )(?=(?:a|an|one|two|three|four|five|X|\d+) )/g;
    const cuts = [...body.matchAll(re)];
    const isOr = / or (?:a|an|one|two|three|four|five|X|\d+) /.test(body) && !/ and (?:a|an|one|two|three|four|five|X|\d+) /.test(body);
    if (cuts.length >= 1 && cuts.length <= 3) {
      const parts: string[] = [];
      let last = 0;
      for (const c of cuts) { parts.push(body.slice(last, c.index)); last = c.index! + c[0].length; }
      parts.push(body.slice(last));
      const effs = parts.map((p) => parseEffectSentence(`Create ${p}`));
      if (effs.every((x) => x?.length)) {
        if (!isOr) return effs.flatMap((x) => x!);
        if (effs.some((x) => x!.length !== 1)) return undefined;
        return [C9('chTok22', { s: JSON.stringify(parts), inner: effs.flatMap((x) => x!) , n: effs[0]!.length })];
      }
    }
  }
  // Ondata 23: "<effetto su un bersaglio> if its power/toughness/mana value is …" / "if it's a X" / "if it has a X counter on it": controllato alla risoluzione.
  if ((m = /^(.+?) if (?:its|that creature's|that permanent's|that spell's|it's|it has|it|that creature has|that creature is|that creature) (.+)$/.exec(s)) && !/\bif\b/.test(m[1])) {
    const head = s.slice(m[1].length + 4);
    const inner = parseEffectSentence(m[1].charAt(0).toUpperCase() + m[1].slice(1));
    let pr: Record<string, unknown> | undefined;
    let q: RegExpExecArray | null;
    const val = (v: string): Record<string, unknown> | undefined => {
      let w: RegExpExecArray | null;
      if ((w = /^(\d+) or (less|greater)$/.exec(v))) return { op: w[2] === 'less' ? 'le' : 'ge', v: Number(w[1]) };
      if ((w = /^(\d+)$/.exec(v))) return { op: 'eq', v: Number(w[1]) };
      if ((w = /^(less than or equal to|greater than or equal to|less than|greater than|equal to) (.+)$/.exec(v))) {
        const op = { 'less than or equal to': 'le', 'greater than or equal to': 'ge', 'less than': 'lt', 'greater than': 'gt', 'equal to': 'eq' }[w[1]];
        const sp = /^~'s power$/.test(w[2]) ? { c: 'selfPow19', mul: 1, plus: 0 } : cnt19(w[2]);
        return sp ? { op, c: `c19:${JSON.stringify(sp)}` } : undefined;
      }
      return undefined;
    };
    if ((q = /^(?:its|that creature's|that permanent's|that spell's) (power|toughness|mana value) is (.+)$/.exec(head))) { const v = val(q[2]); if (v) pr = { a: q[1] === 'power' ? 'pow' : q[1] === 'toughness' ? 'tgh' : 'mv', ...v }; }
    else if ((q = /^(?:it's|that creature is) (?:an? )?(.+)$/.exec(head)) && spec16Ok(q[1])) pr = { a: 'spec', sp: q[1] };
    else if ((q = /^(?:it|that creature) has (?:an?|one or more) (\+1\/\+1|-1\/-1|[a-z]+) counters? on it$/.exec(head))) pr = { a: 'ctr', sp: q[1] };
    else if ((q = /^(?:it|that creature) has (flying|trample|deathtouch|defender|reach|first strike|haste|lifelink|menace|vigilance|flash)$/.exec(head))) pr = { a: 'kw', sp: q[1] };
    if (pr && inner?.length && inner.filter(effectNeedsTarget).length === 1 && effectNeedsTarget(inner[0])) return [C9('tgtIf23', { s: JSON.stringify(pr), n: inner.length }), ...inner];
  }
  // Ondata 23: "Target player reveals N cards from their hand and you choose one of them. That player discards that card."
  if ((m = /^Target (player|opponent) reveals (X|a|one|two|three|four|five|a number of) cards? from their hand(?: equal to (.+?))?(?:, where X is (.+?))?(?:,? and you choose one of (?:them|those cards)|\. You choose one of (?:them|those cards))\. That player discards that card$/.exec(s))) {
    const cs = m[3] ?? m[4];
    const c = cs ? cnt19(cs) : undefined;
    if ((m[2] === 'X' || m[2] === 'a number of') !== !!cs || (cs && !c)) return undefined;
    return [C9('revDisc23', { target: m[1] as 'player', n: c ? 1 : m[2] === 'X' ? X_N : num(m[2]), ...(c && { count: `c19:${JSON.stringify(c)}` }) })];
  }
  // Ondata 23: "Choose target creature you control and target creature you don't control. <bonus>. Then those creatures fight each other."
  if ((m = /^Choose target creature you control and target creature you don't control\. (.+)\. Then (?:those|the chosen) creatures fight each other$/.exec(s))) {
    const mid = m[1].replace(/\b(?:[Tt]he (?:chosen )?creature you control)\b/g, (x) => (x[0] === 'T' ? 'That creature' : 'that creature')).replace(/ on it\b/g, ' on that creature').replace(/ if it's an? /, " if that creature is a ");
    const e = parseEffects(`${mid}.`);
    if (e && !e.some((x) => effectNeedsTarget(x))) return [{ kind: 'pump', power: 0, toughness: 0, keywords: [], target: 'creature you control' }, ...e, { kind: 'fight', target: "creature you don't control" }];
  }
  // Ondata 23: punitori con due costi a scelta ("unless they sacrifice a nonland permanent of their choice or discard a card").
  if ((m = /^(.+?) unless (they|that player|the player|its controller|that creature's controller|that permanent's controller) ((?:pays?|discards?|sacrifices?) [^,]+?) or ((?:pays?|discards?|sacrifices?) .+)$/.exec(s)) && !/\bunless\b/.test(m[1]) && !/^Counter /.test(m[1])) {
    const r1 = parseEffectSentence(`${m[1]} unless ${m[2]} ${m[3]}`);
    const r2 = parseEffectSentence(`${m[1]} unless ${m[2]} ${m[4]}`);
    const p1 = r1?.length === 1 && r1[0].kind === 'c9' && r1[0].id === 'pun22' ? r1[0] : undefined;
    const p2 = r2?.length === 1 && r2[0].kind === 'c9' && r2[0].id === 'pun22' ? r2[0] : undefined;
    if (p1 && p2 && p1.m === p2.m) return [{ ...p1, s: `${p1.s}‖${p2.s}` }];
  }
  // Ondata 22: punitori generici ("~ deals 5 damage to target opponent unless that player sacrifices a creature of their choice").
  if ((m = /^(.+?) unless (they|that player|the player|its controller|that creature's controller|that permanent's controller|any player|a player) (?:pays? \{(\d+)\}|pays? (\d+) life|discards? (a|two) cards?|sacrifices? (?:a|an) (.+?)(?: of their choice)?|ha(?:s|ve) ~ deal (\d+) damage to (?:them|him or her))$/.exec(s)) && !/\bunless\b/.test(m[1]) && !/^Counter /.test(m[1])) {
    const inner = parseEffectSentence(m[1].charAt(0).toUpperCase() + m[1].slice(1));
    const sp = m[6] ? m[6].replace(/ or /g, ' or ') : undefined;
    const ok = inner?.length && inner.filter((x) => (x as { target?: unknown }).target).length <= 1 && !inner.some((x) => x.kind === 'c9' && /unless|pun22/.test(String(x.id))) && (!sp || sp === 'creature' || sp === 'permanent' || spec16Ok(sp));
    if (ok) {
      const cost = m[3] ? `mana:${m[3]}` : m[4] ? `life:${m[4]}` : m[5] ? `disc:${m[5] === 'two' ? 2 : 1}` : m[7] ? `dmg:${m[7]}` : `sac:${sp}`;
      const tg = inner!.find((x) => (x as { target?: unknown }).target) as { target?: string } | undefined;
      return [C9('pun22', { s: cost, inner: inner!, m: m[2] === 'any player' || m[2] === 'a player' ? 1 : /controller$/.test(m[2]) ? 2 : 0, ...(tg?.target && { target: tg.target }) })];
    }
  }
  // Ondata 23: "Discard any number of cards, then draw that many cards" e simili.
  if ((m = /^(Discard any number of cards|Sacrifice any number of (.+?)|Shuffle any number of cards from your hand into your library|Shuffle the cards from your hand into your library|Shuffle your hand into your library), then draw that many cards$/.exec(s))) {
    const sp = m[2]?.replace(/ you control$/, '').replace(/,? and\/or /g, ' or ').replace(/, /g, ' or ').replace(/\b(artifact|enchantment|token|creature|permanent|land)s\b/g, '$1');
    if (!sp || sp === 'permanent' || spec16Ok(sp)) return [C9('anyDraw23', { s: /^Discard/.test(m[1]) ? 'disc' : /^Sacrifice/.test(m[1]) ? `sac:${sp === 'permanent' ? '' : sp}` : /any number/.test(m[1]) ? 'shufAny' : 'shufAll' })];
  }
  // Ondata 23: "Exile a creature card from your graveyard" (scelta, obbligatoria se possibile).
  // Ondata 23: "… card with mana value N or less from your graveyard …": il filtro dopo "card".
  { const wm = /^((?:You may )?(?:[Rr]eturn|[Pp]ut) (?:a|an|one|two|three|four|five|up to one|up to two|up to three|up to four|up to five) )(.+?) cards? (with (?:mana value|power|toughness) \d+ or (?:less|greater)) (from your graveyard .+)$/.exec(s);
    if (wm && spec16Ok(`${wm[2]} ${wm[3]}`)) { const r = parseEffectSentence(`${wm[1]}${wm[2]} ${wm[3]} card ${wm[4]}`); if (r) return r; } }
  if ((m = /^(You may )?(?:[Rr]eturn|[Pp]ut) (a|an|one|two|three|four|five|up to one|up to two|up to three|up to four|up to five) (?:(.+?) )?cards? from your graveyard (?:to your hand|on(?:to)? the battlefield( tapped)?|to the battlefield( tapped)?)( under your control)?$/.exec(s)) && (!m[3] || spec16Ok(m[3]))) {
    const dest = /to your hand/.test(s) ? 'hand' : m[4] || m[5] ? 'bfT' : 'bf';
    if (dest !== 'hand' || !m[6]) return [C9('gyRet23', { n: num(m[2].replace('up to ', '')), m: m[1] || /up to/.test(m[2]) ? 0 : 1, s: JSON.stringify({ sp: m[3] ?? '', d: dest }) })];
  }
  if ((m = /^(You may )?[Pp]ut (a|an|one|two|three|four|five) cards? from your hand on (?:the )?(top|bottom) of your library(?: in any order)?$/.exec(s))) return [C9('handBot23', { n: num(m[2]), m: m[1] ? 0 : 1, s: m[3] })];
  if ((m = /^Exile (a|an|one|two|three|four|five) (?:(.+?) )?cards? from your graveyard$/.exec(s)) && (!m[2] || spec16Ok(m[2]))) return [C9('exGy23', { n: num(m[1]), ...(m[2] && { s: m[2] }) })];
  // Ondata 23: "X unless you <costo>" (sacrifichi due terre, paghi {E}, togli un segnalino…): paghi oppure succede X.
  if ((m = /^(.+?) unless you (.+)$/.exec(s)) && !/\bunless\b/.test(m[1])) {
    let mc: unknown = rev23(m[2]) ?? mayCost17(m[2]);
    // Ondata 23: due costi a scelta ("unless you sacrifice a creature or discard a card").
    if (!mc) { const o2 = /^((?:pay|sacrifice|discard|exile|tap|return|remove|mill|put) .+?) or ((?:pay|sacrifice|discard|exile|tap|return|remove|mill|put) .+)$/.exec(m[2]); if (o2) { const c1 = rev23(o2[1]) ?? mayCost17(o2[1]); const c2 = rev23(o2[2]) ?? mayCost17(o2[2]); if (c1 && c2) mc = [c1, c2]; } }
    const inner = mc ? parseEffectSentence(m[1].charAt(0).toUpperCase() + m[1].slice(1)) : undefined;
    if (mc && inner?.length && !inner.some(effectNeedsTarget) && !inner.some((x) => x.kind === 'c9' && /unless|pun22|unl/i.test(String(x.id)))) return [C9('unlY23', { s: JSON.stringify(mc), n: inner.length }), ...inner];
  }
  if (/^[Cc]ounter (?:that spell|the spell)$/.test(s)) return [C9('ctrCast22')];
  // Ondata 22.
  if ((m = /^(?:Then )?[Ii]f (?:it|~) has (two|three|four|five) or more \+1\/\+1 counters on (?:it|~), sacrifice ~$/.exec(s))) return [C9('ordeal22', { n: NUM[m[1]] })];
  if ((m = /^(~ deals \d+ damage to each of (?:up to )?(?:two|three) target creatures)\. Those creatures can't block this turn$/.exec(s))) {
    const r = parseEffectSentence(m[1]);
    if (r?.length === 1 && r[0].kind === 'c9' && r[0].id === 'multiT18') { const d0 = JSON.parse(String(r[0].s)); return [{ ...r[0], s: JSON.stringify({ ...d0, nb22: 1 }) }]; }
  }
  if (s === 'Add two mana of different colors') return [C9('twoDiff22')];
  if ((m = /^(?:All )?([A-Z][a-z]+) creatures get (.+? until end of turn)$/.exec(s))) return parseEffectSentence(`Each ${m[1]} creature gets ${m[2]}`);
  if ((m = /^([A-Z][a-z]+) creatures you control get (.+?) and gain (.+? until end of turn)$/.exec(s))) return parseEffectSentence(`Each ${m[1]} creature you control gets ${m[2]} and gains ${m[3]}`);
  if (s === "The damage can't be prevented") return [C9('none20')];
  // Ondata 23: "Put a +1/+1 counter on a creature you control" (scelta alla risoluzione, senza bersaglio).
  if ((m = new RegExp(`^(Each opponent|Target opponent|Target player|Each player) exiles (${N}) cards? from their hand$`).exec(s))) return [C9('handEx23', { n: num(m[2]), m: m[1] === 'Each opponent' ? 1 : m[1] === 'Each player' ? 2 : 0, ...(m[1].startsWith('Target') && { target: (m[1] === 'Target opponent' ? 'opponent' : 'player') as 'opponent' }) })];
  if ((m = /^Return target (.+?) and all other (?:.+?) with the same name as that (?:.+?) to their owners' hands$/.exec(s))) { const f = filterFrom(m[1]); if (f) return [C9('sameName23', { s: 'bounce', target: f })]; }
  if ((m = /^Target (creature) and all other creatures with the same name as that creature (get [+-]\d+\/[+-]\d+(?: and gain .+?)? until end of turn|gain .+? until end of turn)$/.exec(s))) { const pm = /^get ([+-]\d+)\/([+-]\d+) until end of turn$/.exec(m[2]); const r = pm ? [{ kind: 'pump', power: Number(pm[1]), toughness: Number(pm[2]), keywords: [] } as Effect] : parseEffectSentence(`Creatures you control ${m[2]}`); if (r?.length === 1 && r[0].kind === 'pump') return [C9('sameName23', { s: 'pump', target: 'creature', inner: r })]; }
  if ((m = /^(Destroy|Exile) target (.+?) and all other (?:.+?) with the same name as that (?:.+?)$/.exec(s))) { const f = filterFrom(m[2]); if (f) return [C9('sameName23', { s: m[1].toLowerCase(), target: f })]; }
  if ((m = /^Destroy each nonland permanent with mana value equal to the number of (\w+) counters on ~$/.exec(s))) return [C9('destMvCtr23', { s: m[1] })];
  // Ondata 23: "Put N +1/+1 (o -1/-1) counters on each <descrizione>" in forma generale.
  { const pe = new RegExp(`^Put ${NUM_RE} ([+-])1/[+-]1 counters? on each (other )?(.+)$`).exec(s); if (pe && pe[1] !== 'X' && !/\b(?:target|of|for each|where)\b/.test(pe[4])) { const sp = sing23(pe[4]) ?? pe[4]; if (filterSpec(sp)) return [C9('plusEach16', { n: (pe[2] === '-' ? -1 : 1) * num(pe[1]), s: `${pe[3] ? 'other ' : ''}${sp}` })]; } }
  if ((m = /^Attach ~ to target (creature(?: an opponent controls| you control)?)$/.exec(s))) return [C9('attachSelf22', { target: m[1] as PermanentFilter })];
  if ((m = /^Attach (?:up to one )?target (Equipment|Aura) you control to (?:target|another target) (creature(?: you control)?)$/.exec(s))) { const f1 = filterFrom(`${m[1]} you control`); if (f1) return [C9('noteT23', { target: f1 }), C9('attachT23', { target: m[2] as PermanentFilter })]; }
  if (/^Return the top creature card of your graveyard to the battlefield\. That creature gains haste until end of turn\. Exile it at the beginning of the next end step$/.test(s)) return [C9('topRean22', { m: 1 })];
  if (s === 'Put any number of creature cards from your hand onto the battlefield') return [C9('handDrop22')];
  if ((m = /^Exchange control of ~ and target (nonland permanent|creature|artifact|permanent)$/.exec(s))) return [C9('exch22', { target: m[1] as PermanentFilter })];
  if (/^(?:[Uu]ntap it|untap ~) and remove it from combat$/.test(s)) return [C9('unCombat22')];
  if (/^[Rr]emove (?:it|~) from combat$/.test(s)) return [C9('unCombat22', { m: 1 })];
  if ((m = /^(?:[Rr]emove a \+1\/\+1 counter from (?:it|~)|[Pp]ut a (-1\/-1|\+1\/\+1) counter on (?:it|~)) at end of combat$/.exec(s))) return [C9('eocCtr22', { s: !m[1] ? 'rmCtr22' : m[1] === '-1/-1' ? 'mCtr22' : 'pCtr22' })];
  if ((m = /^(Destroy|Exile) all (creatures|permanents) of the creature type of your choice$/.exec(s))) { const e = parseEffectSentence(`${m[1]} all Chosentype ${m[2]}`); if (e) return [C9('chType22'), ...e]; }
  if ((m = /^Creatures of the creature type of your choice get (.+)$/.exec(s))) { const e = parseEffectSentence(`Each Chosentype creature gets ${m[1]}`); if (e) return [C9('chType22'), ...e]; }
  // "Choose a creature type. <resto con "the chosen type">": il tipo scelto diventa il sottotipo "Chosentype".
  if ((m = /^Choose a creature type\. (.+)$/s.exec(s)) && /\b(?:the chosen type|that type)\b/.test(m[1])) {
    const r = m[1]
      .replace(/\b([Cc])reatures (?:that|who) aren't of (?:the chosen type|that type)\b/g, (_x, c: string) => `${c === 'C' ? 'N' : 'n'}on-Chosentype creatures`)
      .replace(/\b([Cc])reatures of (?:the chosen type|that type)( you control)?\b/g, (_x, c: string, yc?: string) => `${c === 'C' ? 'Chosentype' : 'Chosentype'} creatures${yc ?? ''}`)
      .replace(/\bcreatures you control of (?:the chosen type|that type)\b/gi, (x) => (x[0] === 'C' ? 'Chosentype creatures you control' : 'Chosentype creatures you control'))
      .replace(/\b(creature cards?|creatures?|permanents?|cards?) (?:you control )?of (?:the chosen type|that type)( you control)?\b/g, (_x, w: string, yc?: string) => `Chosentype ${w}${yc ?? (/ you control /.test(_x) ? ' you control' : '')}`)
      .replace(/\bpermanents? of the chosen type you control\b/g, 'Chosentype permanent you control');
    if (!/\b(?:the chosen type|that type)\b/.test(r)) {
      const e = parseEffects(r.replace(/^./, (c) => c.toUpperCase()));
      if (e) return [C9('chType22'), ...e];
    }
  }
  if (/^Sacrifice that (?:permanent|creature)$/.test(s)) return [C9('subj17', { s: 'sac', m: 0 })];
  if (/^~ becomes an artifact creature$/.test(s)) return [C9('becArtCr22')];
  if ((m = /^Mill (two|three|four|five|six) cards, then (you may )?(?:put|return) (up to two|up to one|an?|all) (.+?) cards? (?:milled this way |from among (?:them|the cards milled this way|the milled cards) )(?:in)?to your hand$/.exec(s))) {
    const r = parseEffectSentence(`Mill ${m[1]} cards. ${m[2] ? 'You may put' : 'Put'} ${m[3]} ${m[4]} card from among them into your hand`);
    if (r) return r;
  }
  if ((m = /^You may exile (?:it|~)\. (?:If|When) you do, (.+)$/s.exec(s))) {
    const r = parseEffects(m[1].charAt(0).toUpperCase() + m[1].slice(1));
    if (r) return [C9('may', { inner: [C9('exSelfGy22', { m: r.length }), ...r] })];
  }
  if ((m = /^[Ii]f that player has (one|two|three|four) or fewer cards in hand, ~ deals (\d+) damage to (?:that player|them)$/.exec(s))) return [C9('handLe22', { n: NUM[m[1]], m: Number(m[2]) })];
  if ((m = /^~ deals X damage to that player, where X is (\d+) minus the number of cards in their hand$/.exec(s))) return [C9('handDiff22', { n: Number(m[1]) })];
  if ((m = /^Search your library for any number of ([A-Z][a-z]+) cards, reveal them, then shuffle and put those cards on top in any order$/.exec(s))) return [C9('stackTop22', { s: m[1] })];
  if (s === 'Target player discards their hand') return [C9('discHand22', { target: 'player' as never })];
  if ((m = /^(you may )?[Pp]ut (?:it|~) on (top|the bottom) of its owner's library$/.exec(s))) return [C9('selfTuck22', { m: m[2] === 'top' ? 1 : 0, ...(m[1] && { n: 1 }) })];
  // "Target creature gets +1/+1 [and has trample] for as long as ~ remains tapped".
  if ((m = /^Target (.+?) (?:gets|has) (?:([+-]\d+)\/([+-]\d+))?(?: and has )?(flying|trample|haste|vigilance|fear|shroud|first strike|lifelink|deathtouch)? ?for as long as ~ remains tapped$/.exec(s)) && (m[2] || m[4])) {
    const f = m[1] === 'creature' ? 'creature' : filterSpec(m[1]) ? m[1] : undefined;
    if (f) return [C9('tapPump22', { target: f as PermanentFilter, s: JSON.stringify({ p: Number(m[2] ?? 0), t: Number(m[3] ?? 0), kw: m[4] ?? '' }) })];
  }
  if ((m = /^(Untap (?:up to two|one or two|two) target creatures)\. They each get ([+-]\d+)\/([+-]\d+) until end of turn$/.exec(s))) {
    return [C9('multiT18', { s: JSON.stringify({ v: 'pump', n: 2, f: 'creature', upTo: !/^Untap two/.test(m[1]), p: Number(m[2]), t: Number(m[3]), un21: 1 }) })];
  }
  if ((m = /^Add an amount of \{([WUBRGC])\} equal to (.+)$/.exec(s))) {
    const c = cnt19(m[2]);
    if (c) return [{ kind: 'addMana', color: m[1] as ManaSymbol, n: X_N, x20: `c19:${JSON.stringify(c)}` } as unknown as Effect];
  }
  // Ondata 23: "<gruppo> get +X/+X until end of turn, where X is …" (X vale per forza e costituzione).
  if ((m = /^(.+? gets? )([+-])X\/([+-])(X|0)( until end of turn)?, where X is (.+)$/.exec(s)) && !/\bX\b/.test(m[1])) {
    const c = /^~'s power$/.test(m[6]) ? { c: 'selfPow19', mul: 1, plus: 0 } : cnt19(m[6]);
    const a = c ? parseEffects(`${m[1]}${m[2]}1/${m[3]}${m[4] === 'X' ? 1 : 0}${m[5] ?? ''}.`) : undefined;
    if (c && a?.length === 1 && a[0].kind === 'c9' && a[0].id === 'groupPump17') return [{ ...a[0], x23: `c19:${JSON.stringify(c)}` } as unknown as Effect];
    if (c && a?.length === 1 && a[0].kind === 'pump' && !a[0].target && !a[0].self && !a[0].all && /^Creatures you control get/.test(m[1])) return [C9('groupPump17', { s: 'creature you control', n: a[0].power, m: a[0].toughness, ...(a[0].keywords.length && { inner: a[0].keywords as unknown as Effect[] }), x23: `c19:${JSON.stringify(c)}` } as never)];
    if (c && a?.length === 1 && a[0].kind === 'c9' && a[0].id === 'oppCreaturesPump') return [C9('groupPump17', { s: 'creature an opponent controls', n: a[0].n, m: a[0].m, x23: `c19:${JSON.stringify(c)}` } as never)];
  }
  // Ondata 23: "<prevenzione>. You gain life equal to the damage prevented this way."
  if ((m = /^(.+?)\. You gain life equal to the damage prevented this way$/.exec(s))) {
    const a = parseEffects(`${m[1]}.`);
    if (a?.length === 1 && a[0].kind === 'c9' && (a[0].id === 'prev19' || a[0].id === 'cop20')) return [{ ...a[0], s: JSON.stringify({ ...JSON.parse(String(a[0].s)), gl23: true }) }];
  }
  // Ondata 23: "Target player reveals a card at random from their hand. <effetto con il valore di mana di quella carta>".
  if ((m = /^(Target player|Target opponent|That player) reveals a card at random from their hand(?:\. |, then )(.+)$/.exec(s))) {
    const rest = m[2].charAt(0).toUpperCase() + m[2].slice(1);
    const a = parseEffects(/^(?:loses|discards|mills|draws)\b/.test(m[2]) ? `That player ${m[2]}.` : `${rest}.`);
    const js = a ? JSON.stringify(a) : '';
    if (a?.length && js.includes('obj21|mv') && !a.some((e) => effectNeedsTarget(e) && 'target' in e && (e as { target?: unknown }).target === 'player')) return [C9('revRnd23', m[1] === 'That player' ? {} : { target: m[1] === 'Target player' ? 'player' : 'opponent' }), ...(JSON.parse(js.split('obj21|mv').join('revMv23')) as Effect[])];
  }
  // Ondata 23: "Reveal the top card of your library. You gain life equal to that card's mana value."
  if ((m = /^Reveal the top card of your library\. ([^.]*\b(?:that card's|the revealed card's) mana value[^.]*)$/.exec(s))) {
    const a = parseEffects(`${m[1]}.`);
    const js = a ? JSON.stringify(a) : '';
    if (a?.length && js.includes('obj21|mv')) return [C9('revTop21', { s: '' }), ...(JSON.parse(js.split('obj21|mv').join('revMv23')) as Effect[])];
  }
  // Ondata 21: "Reveal the top card of your library. If it's a land card, ~ gets …" (la carta resta in cima).
  if ((m = /^Reveal the top card of your library\. If (?:it's an? ([a-z]+) card|an? ([a-z]+) card is revealed this way), (.+?)\.?$/.exec(s)) && (m[1] = m[1] ?? m[2], m[2] = m[3], spec16Ok(m[1]))) {
    const a = parseEffects(`${m[2][0].toUpperCase()}${m[2].slice(1)}.`);
    if (a?.length && !/\b(?:it|that card)\b/.test(m[2])) return [C9('revTop21', { s: m[1] }), C9('coinIf21', { n: 1, m: a.length }), ...a];
  }
  if ((m = /^Then (you may .+)$/.exec(s))) { const r = parseEffectSentence(`Y${m[1].slice(1)}`); if (r?.length) return r; }
  // Ondata 21: "You may pay {X}. If you do, … X …" (X scelta pagando).
  if ((m = /^You may pay \{X\}\. (?:If|When) you do, (.+)$/.exec(s))) {
    const inner = parseEffects(`${m[1][0].toUpperCase()}${m[1].slice(1)}${/\.$/.test(m[1]) ? '' : '.'}`);
    if (inner?.length && usesX(inner)) return [C9('mayPayX21'), ...inner];
  }
  { const sa = /^Sacrifice all (.+? you control)$/.exec(s); const sp = sa ? single16(sa[1]) : undefined; if (sp && !/\b(?:target|that|those)\b/.test(sa![1])) return [C9('massDo18', { s: JSON.stringify({ v: 'sac23', spec: sp }) })]; }
  { const rn = /^Return all cards named ~ from your graveyard to the battlefield$/.exec(s); if (rn) return [C9('retNamed23')]; }
  if (/^Destroy target Aura attached to a creature$/.test(s)) return [{ kind: 'destroy', target: 'Aura' as PermanentFilter, controllerGainsLifeEqualPower: false }];
  if ((m = /^(That creature|Target creature|It) can't block this combat$/.exec(s))) return parseEffectSentence(`${m[1] === 'It' ? 'That creature' : m[1]} can't block this turn`);
  if ((m = /^Copy target (instant or sorcery|instant|sorcery) spell, except that the copy is (?:white|blue|black|red|green)$/.exec(s))) return parseEffectSentence(`Copy target ${m[1]} spell`);
  if (/^Return all nonland permanents to their owners' hands$/.test(s)) return [C9('massDo18', { s: JSON.stringify({ v: 'bounce21', spec: 'nonland permanent' }) })];
  { const pb = /^Put all (.+?) on the bottom of their owners' libraries$/.exec(s); const sp = pb ? single16(pb[1]) : undefined; if (sp) return [C9('massDo18', { s: JSON.stringify({ v: 'bottom22', spec: sp }) })]; }
  if (/^Exile all cards from your library$/.test(s)) return [C9('exLib22')];
  { const rb = /^Return (all|each) (.+?) to (?:their|its) owners?'s? hands?$/.exec(s); const sp = rb ? (rb[1] === 'each' ? (filterSpec(rb[2]) ? rb[2] : undefined) : single16(rb[2])) : undefined; if (rb && sp && !/\b(?:exiled|attached|target|that|choice)\b/.test(rb[2])) return [C9('massDo18', { s: JSON.stringify({ v: 'bounce21', spec: sp }) })]; }
  // Ondata 21: animazioni "in addition to its other types" / "It's still an enchantment".
  if (/ in addition to its other types\b|\. It's still an? (?:enchantment|artifact)$/.test(s)) {
    const r = parseEffectSentence(s.replace(/ in addition to its other types\b/, '').replace(/\. It's still an? (?:enchantment|artifact)$/, ''));
    if (r?.length && r.every((e) => e.kind === 'c9' && e.id === 'anim17')) return r;
  }
  if ((m = /^~ becomes an artifact creature and gets ([+-]\d+)\/([+-]\d+) until end of turn$/.exec(s))) return [C9('crewSelf20'), { kind: 'pump', power: Number(m[1]), toughness: Number(m[2]), keywords: [], self: true } as Effect];
  if ((m = /^(.+? on ~) and (?:it|he|she) (gains|gets|can't|has|deals) (.+)$/.exec(s))) {
    const r = parseEffects(`${m[1]}. It ${m[2]} ${m[3]}.`);
    if (r?.length) return r;
  }
  // Ondata 21: "target X that player controls" (giocatore dell'innesco).
  if ((m = /^(.*?\b[Tt]arget )([a-z][a-z ,]*?) that player controls\b(.*)$/.exec(s)) && !/that player controls/.test(m[1] + m[3])) {
    const f = filterFrom(m[2]);
    const r = f ? parseEffectSentence(`${m[1]}${m[2]}${m[3]}`) : undefined;
    const tg = r?.filter(effectNeedsTarget) ?? [];
    if (r && f && tg.length === 1 && (tg[0] as { target?: string }).target === f) return r.map((e) => (e === tg[0] ? ({ ...e, target: `${f} that player controls` } as Effect) : e));
  }
  // Ondata 22: "target creature blocking (or blocked by) ~".
  if ((m = /^(.*?\b[Tt]arget )([a-z][a-z ,]*?) (?:that's )?(blocking or blocked by|blocking or being blocked by|blocking|blocked by) (?:~|it\b)(.*)$/.exec(s))) {
    const f = filterFrom(m[2]);
    const r = f ? parseEffectSentence(`${m[1]}${m[2]}${m[4]}`) : undefined;
    const tg = r?.filter(effectNeedsTarget) ?? [];
    const k = m[3] === 'blocking' ? 'b' : m[3] === 'blocked by' ? 'a' : 'ba';
    if (r && f && tg.length === 1 && (tg[0] as { target?: string }).target === f) return r.map((e) => (e === tg[0] ? ({ ...e, target: `${f} blk22:${k}` } as Effect) : e));
  }
  // Ondata 23: "Exile target instant or sorcery card from your graveyard. Copy it. You may cast the copy without paying its mana cost."
  if ((m = /^Exile (up to one )?target (.+?) card(?: (with [^.]+?))? from (your|a|an opponent's|defending player's) graveyard(?: and copy it|\. (?:Copy (?:it|that card)|If you do, copy it))\. You may cast the copy without paying its mana cost$/.exec(s))) {
    const spec = m[2].replace(/ cards?$/, '') + (m[3] ? ` ${m[3]}` : '');
    if (spec16Ok(spec)) return [C9('exCopy23', { s: JSON.stringify({ spec, upTo: !!m[1], w: m[4] === 'your' ? 'you' : m[4] === 'a' ? 'any' : 'opp' }) })];
  }
  // Ondata 23: "Choose a color. <effetto con 'of that color'/'of the chosen color'>" (anche "choose a color, then …").
  if ((m = /^Choose a color(?:\. |, then )(.+)$/.exec(s)) && /\b(?:of (?:that|the chosen) color|that color|the chosen color)\b/.test(m[1])) {
    const r = m[1].charAt(0).toUpperCase() + m[1].slice(1);
    const t = r.replace(/\b(cards?|creatures?|permanents?|spells?|lands?|artifacts?|nonland permanents?)( [^.]*?)? of (?:that|the chosen) color\b/g, (_x, a: string, b: string) => `chcol23 ${a}${b ?? ''}`);
    if (!/\b(?:that|the chosen) color\b/.test(t)) {
      const a = parseEffects(/\.$/.test(t) ? t : `${t}.`);
      if (a?.length) return [C9('chCol23'), ...a];
    }
  }
  // Ondata 21: "Choose a color. <gruppo> gain protection from the chosen color until end of turn."
  // Ondata 21: impulsi con X calcolata / dal grimorio di un avversario.
  if ((m = /^Exile the top X cards of your library, where X is ([^.]+)\. (?:You may play (?:those cards|them) (this turn|until the end of your next turn)|Until (end of turn|the end of your next turn), you may play (?:those cards|them))$/.exec(s))) {
    const c = /^~'s power$/.test(m[1]) ? { c: 'selfPow19', mul: 1, plus: 0 } : cnt19(m[1]);
    const nx = m[2] === 'until the end of your next turn' || m[3] === 'the end of your next turn';
    if (c) return [{ ...C9(nx ? 'impulseNext17' : 'impulse', { n: X_N }), x20: `c19:${JSON.stringify(c)}` } as unknown as Effect];
  }
  if ((m = new RegExp(`^Exile the top (?:${NUM_RE} )?cards? of your library\\. You may play (?:cards exiled this way|the exiled cards?) (this turn|until the end of your next turn)$`).exec(s))) return [C9(m[2] === 'this turn' ? 'impulse' : 'impulseNext17', { n: m[1] ? num(m[1]) : 1 })];
  // Ondata 21: più bersagli che non possono bloccare / furto di gruppo / "Choose ... target creatures. Put a counter on each of them".
  if ((m = new RegExp(`^(?:Up to )?(two|three|nine|X) target (creatures(?: your opponents control)?) can't (block|attack)(?: or block)? this turn$`).exec(s))) return [C9('multiT18', { s: JSON.stringify({ v: m[3] === 'block' ? 'noBlock21' : 'noAtk21', n: m[1] === 'X' ? X_N : num(m[1]), f: m[2].replace('creatures', 'creature'), upTo: /^Up/.test(s) }) })];
  if ((m = /^Gain control of (up to (?:two|three|nine) )?target creatures until end of turn\. Untap (?:those creatures|them)\. They gain haste until end of turn$/.exec(s)) && m[1]) return [C9('multiT18', { s: JSON.stringify({ v: 'ctl21', n: num(m[1].split(' ')[2]), f: 'creature', upTo: true }) })];
  if ((m = /^Choose (up to (?:two|three|nine) )target (creatures(?: you control)?)\. Put a \+1\/\+1 counter on each of them$/.exec(s))) return [C9('multiT18', { s: JSON.stringify({ v: 'ctr', n: num(m[1].split(' ')[2]), f: m[2].replace('creatures', 'creature'), upTo: true, p: 1 }) })];
  if ((m = /^(.+? each get [+-]\d+\/[+-]\d+ until end of turn)\. Untap (?:those creatures|them)$/.exec(s))) {
    const r = parseEffectSentence(m[1]);
    if (r?.length === 1 && r[0].kind === 'c9' && r[0].id === 'multiT18') { const d0 = JSON.parse(String(r[0].s)); return [{ ...r[0], s: JSON.stringify({ ...d0, un21: 1 }) }]; }
  }
  if ((m = /^Choose (any target|target creature), then choose another (?:any )?(?:target|target creature) for each time ~ was kicked\. (?:~ deals X damage to each of them|Put X \+1\/\+1 counters on each of them)$/.exec(s))) return [C9('kickMulti21', { s: /damage/.test(s) ? 'dmg' : 'ctr', m: m[1] === 'any target' ? 1 : 0 })];
  // Ondata 21: "any number of target X" (Sforzo: quanti bersagli = 1 + volte pagato il costo extra).
  if (/\b[Aa]ny number of target /.test(s) && !/\bcards?\b/.test(s)) {
    const r = parseEffects(s.replace(/\b([Aa])ny number of target /, (_x, a1) => `${a1 === 'A' ? 'Up' : 'up'} to nine target `));
    if (r?.length && r.every((e) => e.kind === 'c9' && e.id === 'multiT18' && /"n":9,/.test(String(e.s)))) return r.map((e) => ({ ...e, s: String((e as { s: string }).s).replace('"n":9,', '"n":-7777,') }) as Effect);
  }
  if (/^Its owner shuffles their graveyard into their library$/.test(s)) return [C9('gyShuf21')];
  if ((m = /^(?:(You may|Target opponent|Each opponent) )?[Bb]lights? (\d+)$/.exec(s))) {
    if (m[1] === 'Target opponent') return [C9('blight21', { target: 'opponent', n: Number(m[2]) })];
    if (m[1] === 'Each opponent') return [C9('eachP19', { s: 'opp', inner: [C9('blight21', { target: 'player', n: Number(m[2]) })] })];
    return [C9('blight21', { n: Number(m[2]), m: m[1] ? 1 : 0 })];
  }
  if ((m = /^Put any number of target (creature|artifact) cards from your graveyard on top of your library$/.exec(s))) return [C9('gyTop21', { s: m[1] })];
  if (/^(?:That creature|It|~|Target creature|That player|You) also /.test(s)) { const r = parseEffects(s.replace(' also ', ' ')); if (r) return r; }
  if ((m = /^(?:(you may) )?[Ff]lip (?:it|~)$/.exec(s))) return [C9('flip21', { n: m[1] ? 1 : 0 })];
  if (/^(?:You may )?[Rr]eturn ~ from your graveyard to the battlefield attached to that creature$/.test(s)) return [C9('graveSelf17', { m: 3 })];
  if ((m = /^Create an? (Cursed|Monster|Royal|Sorcerer|Wicked|Young Hero|Virtuous) Role token attached to (?:(up to one|another) )?target (.+)$/.exec(s))) {
    const f = filterFrom(m[2] === 'another' ? `another ${m[3]}` : m[3]);
    if (f) return [C9('role21', { target: f, s: m[1], ...(m[2] === 'up to one' && { optional: true }) })];
  }
  if ((m = /^Create an? (Cursed|Monster|Royal|Sorcerer|Wicked|Young Hero|Virtuous) Role token attached to (~|it|that creature)$/.exec(s))) return [C9('role21', { s: m[1], m: m[2] === '~' ? 1 : 2 })];
  if (/^Return that card to your hand$/.test(s)) return [C9('retThat18', { s: JSON.stringify({ dest: 'hand' }) })];
  if ((m = /^That creature deals damage equal to its power to (any target|target creature|target player|target opponent)$/.exec(s))) { const f = m[1] === 'any target' ? 'any' : filterFrom(m[1].replace(/^target /, '')); if (f) return [C9('subjPow23', { target: f as PermanentFilter })]; }
  if ((m = /^[Cc]ounter that spell or ability(?: unless its controller pays \{(\d+)\})?$/.exec(s))) return [C9('ward21', { n: m[1] ? Number(m[1]) : 0, m: m[1] ? 1 : 0 })];
  // Ondata 21: "Copy target activated or triggered ability you control [from a creature source]."
  // Ondata 20: "target creature an opponent controls" = "target creature you don't control" (in Commander non ci sono compagni).
  if (/\btarget [a-z ]+? an opponent controls\b/.test(s)) {
    const r = parseEffectSentence(s.replace(/\b(target [a-z ]+?) an opponent controls\b/g, "$1 you don't control"));
    if (r) return r;
  }
  // Ondata 23: "Investigate that many times", "You get that many {E}".
  { const tm = /^(Investigate|You get) that many( \{E\})?(?: times)?$/.exec(s);
    if (tm && (tm[1] === 'Investigate') === !tm[2]) { const r = parseEffectSentence(tm[1] === 'Investigate' ? 'Investigate' : 'You get {E}'); if (r?.length === 1 && 'n' in r[0] && r[0].n === 1) return [C9('amt20', { inner: [{ ...r[0], n: X_N } as Effect] })]; } }
  // Ondata 20: "that much / that many" = la quantità dell'evento.
  if ((m = /^((?:[Yy]ou )?[Cc]reate )that many( (?:tapped )?(?:\d+\/\d+ |[A-Z][a-z]+ tokens))(.*)$/.exec(s))) {
    const r = parseEffectSentence(`${m[1]}9999${m[2]}${m[3]}`.replace(/^you c/, 'C'));
    const js = r ? JSON.stringify(r) : '';
    if (r && !r.some(effectNeedsTarget) && js.split('9999').length === 2 && r.filter((e) => 'n' in e && e.n === 9999).length === 1) return [C9('amt20', { inner: r.map((e) => ('n' in e && e.n === 9999 ? ({ ...e, n: X_N } as Effect) : e)) })];
  }
  if ((m = /^(.*?)\bthat (?:much|many)( damage| life| cards?| \+1\/\+1 counters?)\b(.*)$/.exec(s)) && !/\bthat (?:much|many)\b/.test(m[1] + m[3])) {
    const r = parseEffectSentence(`${m[1]}9999${m[2]}${m[3]}`);
    const js = r ? JSON.stringify(r) : '';
    if (r && !r.some(effectNeedsTarget) && js.split('9999').length === 2 && r.filter((e) => 'n' in e && e.n === 9999).length === 1) return [C9('amt20', { inner: r.map((e) => ('n' in e && e.n === 9999 ? ({ ...e, n: X_N } as Effect) : e)) })];
  }
  // Ondata 20: "Target player draws two cards, then discards a card" / "Target creature gets +2/+2 and must be blocked": il secondo verbo sullo stesso bersaglio.
  if ((m = /^(Target (?:player|opponent|creature|permanent|artifact|land|creature you control|creature an opponent controls|creature you don't control)) (.+?)(?:, then | and )(gets|gains|draws|discards|loses|mills|must|can't|deals|attacks|blocks|becomes|sacrifices|shuffles|reveals|exiles|fights|explores|phases|doesn't)\b(.*)$/.exec(s))) {
    const a = parseEffectSentence(`${m[1]} ${m[2]}`);
    const b = parseEffectSentence(`${m[1]} ${m[3]}${m[4]}`);
    if (a && b && a.filter(effectNeedsTarget).length === 1 && effectNeedsTarget(a[0]) && b.length === 1 && effectNeedsTarget(b[0])) return [...a, C9('last20', { inner: b })];
  }
  if ((m = new RegExp(`^Draw (${N}) additional cards?$`).exec(s))) return [{ kind: 'draw', n: num(m[1]) }];
  if ((m = /^Target (player|opponent) shuffles their library$/.exec(s))) return [C9('shufLib20', { target: m[1] as 'player' | 'opponent' })];
  if ((m = /^(Destroy|Exile|Tap|Untap) (target [a-z ]+?) and (target [a-z ]+)$/.exec(s))) {
    const a = parseEffectSentence(`${m[1]} ${m[2]}`);
    const b = parseEffectSentence(`${m[1]} ${m[3]}`);
    if (a?.length === 1 && b?.length === 1) return [...a, ...b];
  }
  // Ondata 20: "The next time a (red) source of your choice would deal damage to you this turn, prevent that damage".
  if ((m = /^The next time (?:an? )?((?:[a-z]+ )*)source of your choice would deal damage to (you|any target) this turn, prevent that damage$/.exec(s))) {
    const sp = m[1].trim();
    if (!sp || spec16Ok(sp)) return [C9('cop20', { s: JSON.stringify({ sp, who: m[2] === 'you' ? 'you' : 'any' }) })];
  }
  // Ondata 21: pedine non creatura con abilità ("Create a tapped Planet land token named New Planet with "{T}: …"").
  if ((m = /^Create (a|an|one|two|three) (tapped )?([A-Za-z ]+?) tokens?(?: named ([A-Z][\w' ,-]+?))? with "([^"]+)"$/.exec(s)) && !/\bcreature\b/.test(m[3])) {
    const colors: string[] = [];
    const types: string[] = [];
    const subs: string[] = [];
    let ok = true;
    for (const w of m[3].split(' ').filter((x) => x && x !== 'and')) {
      const c = ({ white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' } as Record<string, string>)[w];
      if (c) colors.push(c);
      else if (w === 'colorless') continue;
      else if (['artifact', 'enchantment', 'land', 'legendary'].includes(w)) types.push(w.charAt(0).toUpperCase() + w.slice(1));
      else if (/^[A-Z][a-z]+$/.test(w)) subs.push(w);
      else ok = false;
    }
    const text = m[5].replace(/\.$/, '');
    const nm = m[4] ?? (subs.join(' ') || 'Token');
    if (ok && types.some((t) => t !== 'Legendary')) {
      const tl = `Token ${types.sort((a, b) => (a === 'Legendary' ? -1 : b === 'Legendary' ? 1 : 0)).join(' ')}${subs.length ? ` — ${subs.join(' ')}` : ''}`;
      const card = { id: `tok21:${tl}:${text}`, name: nm, manaCost: '', cmc: 0, colors, colorIdentity: colors, keywords: [], layout: 'token', legality: 'legal', firstReleased: '', typeLine: tl, oracleText: `${text}.` } as unknown as Card;
      if (!scriptFor(card).unsupported.length) return [C9('ncTok21', { n: num(m[1]), s: JSON.stringify({ tl, nm, text: `${text}.`, colors, tapped: !!m[2] }) })];
    }
  }
  // Pedine con tipi in più, decomposte, con un nome o TAPpate e attaccanti.
  if (/^Create .+ tokens?\b/.test(s)) {
    let t = s;
    const o: Record<string, string | boolean> = {};
    t = t.replace(/ (?:that's|that are) tapped and attacking$/, () => ((o.atk = true), ''));
    t = t.replace(/ (?:with|and) decayed(?=$|, where | for each )/, () => ((o.dec = true), ''));
    t = t.replace(/ named ([A-Z][\w',-]*(?: [A-Z][\w',-]*)*)(?= with|$)/, (_x, n: string) => ((o.nm = n), ''));
    t = t.replace(/ enchantment (creature tokens?)\b/, (_x, c: string) => ((o.pre = 'Enchantment'), ` ${c}`));
    t = t.replace(/ artifact (creature tokens?)\b/, (_x, c: string) => ((o.pre = 'Artifact'), ` ${c}`));
    t = t.replace(/ land (creature tokens?)\b/, (_x, c: string) => ((o.pre = 'Land'), ` ${c}`));
    t = t.replace(/\b([A-Z][a-z]+)-([A-Z][a-z]+)(?= [a-z])/, (x, a: string, b: string) => ((o.hy = x), `${a}${b}`));
    if (t !== s && (o.atk || o.dec || o.pre || o.nm || o.hy)) {
      const r = parseEffectSentence(t);
      if (r?.length === 1 && (r[0].kind === 'token' || (r[0].kind === 'c9' && r[0].id === 'tappedTok16'))) return [C9('tok19', { s: JSON.stringify(o), inner: r })];
    }
  }
  // Contromagie su abilità e su magie descritte.
  if ((m = /^Counter target (activated ability|triggered ability|activated or triggered ability|spell, activated ability, or triggered ability)$/.exec(s))) {
    return [{ kind: 'counterSpecial', filter: `ab19:${m[1].startsWith('spell') ? 'all' : m[1] === 'activated ability' ? 'act' : m[1] === 'triggered ability' ? 'trig' : 'both'}` }];
  }
  if ((m = /^Counter target (?:([a-z, -]+?|non-[A-Z][a-z]+) )?spell(?: with mana value (\d+) or (less|greater))?(?: that targets (you|a player|you or a (?:creature|permanent) you control|a (?:creature|permanent|planeswalker|creature or planeswalker)(?: you control)?|(?:a )?(?:creature|permanent)s? you control))?( you don't control| cast from a graveyard| if it was kicked| if no mana was spent to cast it)?(?: unless its controller pays \{(\d+)\})?$/.exec(s)) && (m[1] || m[2] || m[4] || m[5])) {
    const sp = (m[1] ?? '').replace(/,? or /g, ' or ').replace(/, /g, ' or ');
    if (!sp || spec16Ok(sp)) return [{ kind: 'counterSpecial', filter: `sp19:${JSON.stringify({ sp, mv: m[2] ? Number(m[2]) : undefined, cmp: m[3], tg: m[4]?.replace(/^a (?!player)/, ''), ...(m[5] && { x21: m[5].trim() }) })}`, ...(m[6] && { un22: Number(m[6]) }) } as Effect];
  }
  // Una X sola in "X damage / X life / X cards": il numero scelto al lancio.
  if ((m = /^(.*?)\bX( damage| life| cards?| \+1\/\+1 counters?)\b(.*)$/.exec(s)) && !/\bX\b/.test(m[1] + m[3])) {
    const r = parseEffectSentence(`${m[1]}9999${m[2]}${m[3]}`);
    const js = r ? JSON.stringify(r) : '';
    if (r && js.split('9999').length === 2 && r.filter((e) => 'n' in e && e.n === 9999).length === 1) return r.map((e) => ('n' in e && e.n === 9999 ? ({ ...e, n: X_N } as Effect) : e));
  }
  if ((m = /^~ deals (\d+) damage to (.+?) and (\d+) damage to itself$/.exec(s))) {
    const a = parseEffectSentence(`~ deals ${m[1]} damage to ${m[2]}`);
    if (a) return [...a, C9('dmgSelf19', { n: Number(m[3]) })];
  }
  if ((m = /^~ deals (\d+) damage to them$/.exec(s))) return parseEffectSentence(`~ deals ${m[1]} damage to that player`);
  if ((m = new RegExp(`^Target (player|opponent) discards (${N}) cards? at random$`).exec(s))) return [C9('randDisc19', { n: num(m[2]), target: m[1] as 'player' | 'opponent' })];
  // Segnalini tolti.
  // Ondata 22: "Remove a counter from target permanent" (tipo a scelta).
  if ((m = new RegExp(`^Remove (all|${N}) ([+-]1/[+-]1|[a-z]+) counters? from (~|enchanted creature|equipped creature|target (?:creature|permanent|artifact))$`).exec(s))) {
    const w = m[3] === '~' ? 'self' : m[3].startsWith('target') ? 'target' : 'host';
    const d = JSON.stringify({ k: m[2], n: m[1] === 'all' ? -1 : num(m[1]), w });
    return w === 'target' ? [C9('rmCtr19', { s: d, target: m[3].slice(7) as PermanentFilter })] : [C9('rmCtr19', { s: d })];
  }
  if ((m = /^(Your opponents|Players|Each opponent|Each player) can't gain life this turn$/.exec(s))) return [C9('noGain19', { s: /opponent/i.test(m[1]) ? 'opp' : 'all' })];
  if ((m = /^Target (opponent|player) can't gain life this turn$/.exec(s))) return [C9('noGain19', { s: 'target', target: m[1] as 'player' | 'opponent' })];
  // Sacrifici di creature in combattimento o TAPpate.
  if ((m = new RegExp(`^(Target opponent|Target player|Each opponent|Each player|Defending player) sacrifices (${N}) ((?:attacking|blocking|tapped|untapped) (?:creature|artifact|land|permanent)s?)$`).exec(s))) {
    const who = m[1] === 'Each player' ? 'each' : m[1] === 'Each opponent' ? 'eachOpponent' : m[1] === 'Defending player' ? undefined : 'target';
    if (who) return [{ kind: 'edict', who, ...(m[1] === 'Target opponent' && { opp: true }), n: num(m[2]), filter: m[3].replace(/s$/, '') }];
  }
  // Danno a ogni altra creatura.
  if ((m = /^~ deals (\d+|X) damage to each other (creature|[a-z ]+? creature|creature with [a-z]+)$/.exec(s))) {
    if (spec16Ok(m[2].replace(/ with [a-z]+$/, ''))) return [C9('dmgOther19', { n: m[1] === 'X' ? X_N : Number(m[1]), s: m[2] })];
  }
  // Danno al controllore del permanente dell'evento.
  if ((m = /^~ deals (\d+) damage to (?:that (?:land|artifact|creature|permanent|enchantment)'s|its) controller$/.exec(s))) {
    const inner = parseEffectSentence(`~ deals ${m[1]} damage to target player`);
    if (inner?.length === 1) return [C9('itsCtl19', { inner })];
  }
  if ((m = /^~ deals (\d+|X) damage to target (creature|creature or planeswalker) and (\d+|X) damage to that (?:creature|permanent)'s controller$/.exec(s))) {
    const a = parseEffectSentence(`~ deals ${m[1]} damage to target ${m[2]}`);
    const inner = parseEffectSentence(`~ deals ${m[3]} damage to target player`);
    if (a && inner?.length === 1) return [...a, C9('itsCtl19', { inner })];
  }
  if ((m = /^~ deals (\d+|X) damage to (target creature|any target) and (\d+|X) damage to (target (?:player|opponent|player or planeswalker|opponent or planeswalker))$/.exec(s))) {
    const a = parseEffectSentence(`~ deals ${m[1]} damage to ${m[2]}`);
    const b = parseEffectSentence(`~ deals ${m[3]} damage to ${m[4]}`);
    if (a && b) return [...a, ...b];
  }
  // Rimescolare questa carta nel grimorio del proprietario (dal cimitero o dal campo).
  if (/^(?:Shuffle (?:it|~) into its owner's library|~'s owner shuffles it into their library)$/.test(s)) return [C9('shufSelf19')];
  // Fuori fase.
  // Obblighi di blocco.
  if ((m = /^Target creature blocks (~ )?this turn if able$/.exec(s))) return [C9('mustBlock19', { target: 'creature', s: m[1] ? 'self' : '' })];
  if ((m = /^(~|Target creature) must be blocked this turn if able$/.exec(s))) return m[1] === '~' ? [C9('mbb19')] : [C9('mbb19', { target: 'creature' })];
  if ((m = /^All creatures able to block (~|target creature) this turn do so$/.exec(s))) return m[1] === '~' ? [C9('lure19')] : [C9('lure19', { target: 'creature' })];
  return undefined;
}

/** Ondata 20: la riga, da sola su una carta dello stesso tipo, è già gestita? */
function lineOk20(card: Card, line: string): boolean {
  if (card.id.startsWith('line20:')) return true;
  // La stessa riga della stessa carta viene provata più volte mentre la si normalizza: la risposta non cambia.
  let memo = lineOkMemo20.get(card);
  if (!memo) lineOkMemo20.set(card, (memo = new Map()));
  const mk = pass28() + line;
  const hit = memo.get(mk);
  if (hit !== undefined) return hit;
  const c = { ...card, id: `line20:${card.id}:${line}`, oracleText: line, faces: undefined, layout: 'normal' } as Card;
  const sv = CUR16;
  const ok = scriptFor(c).unsupported.length === 0;
  CUR16 = sv;
  memo.set(mk, ok);
  return ok;
}
/** Ondata 29: la riga è un innesco o un'abilità attivata (che la soglia sa già limitare)? */
const lineRuns29 = (_s: CardScript, raw: string) => /^(?:When|Whenever|At) |^[^"]*?: /.test(raw);
/** Ondata 29: la riga statica (senza punto) se la si può dare a sé come testo, altrimenti undefined. */
function gated29(card: Card, raw: string): string | undefined {
  const t = raw.replace(/\s+/g, ' ').replace(/\.$/, '');
  if (parseKeywordList(t) || /^\d+\/\d+$/.test(t) || !grantOk19(t)) return undefined;
  const s = scriptFor({ ...card, id: `line20:g29:${card.id}:${t}`, oracleText: `${t}.`, faces: undefined, layout: 'normal' } as Card);
  return s.unsupported.length || s.triggers.length || s.activated.length || s.manaAbilities.length || s.anthems.length ? undefined : t;
}
const lineOkMemo20 = new WeakMap<Card, Map<string, boolean>>();

/** Ondata 20: un gruppo di frasi riconosciuto insieme (es. "Look at the top… Put the rest…") seguito o preceduto da altre frasi. */
function split20(sentences: string[]): Effect[] | undefined {
  if (sentences.length < 2 || sentences.length > 6) return undefined;
  for (let k = sentences.length - 1; k >= 1; k--) {
    const a = parseEffectSentence(sentences.slice(0, k).join(' '));
    if (!a) continue;
    const b = parseEffects(sentences.slice(k).join(' '));
    if (b) return [...a, ...b];
  }
  return undefined;
}

/** Ondata 20: le altre forme del "guarda/rivela le prime N carte e prendine alcune". */
function dig20(s0: string): Effect[] | undefined {
  const N = '(a|an|one|two|three|four|five|six|seven|eight|nine|ten|X|\\d+)';
  const wx = /^((?:Look at|Reveal) the top X cards of your library), where X is ([^.]+)\.(.*)$/.exec(s0);
  if (wx) {
    const c = /^~'s power$/.test(wx[2]) ? { c: 'selfPow19', mul: 1, plus: 0 } : cnt19(wx[2]);
    const r = c ? dig20(`${wx[1]}.${wx[3]}`) : undefined;
    return r?.length === 1 ? [{ ...r[0], x20: `c19:${JSON.stringify(c)}` } as unknown as Effect] : undefined;
  }
  const s = s0.replace(/, then put (?:the rest|them) /, '. Put the rest ').replace(/ and the (?:rest|other|others)(?: of the revealed cards)? (on the bottom|into your graveyard|into exile|into your hand)/, '. Put the rest $1').replace(/, put (.+?) into your hand, and exile the rest$/, '. Put $1 into your hand. Exile the rest');
  const h = new RegExp(`^(?:Look at|Reveal) the top (?:${N} )?cards? of your library\\. (.+)$`).exec(s);
  if (!h) return undefined;
  const n = h[1] ? (h[1] === 'X' ? -1 : num(h[1])) : 1;
  const parts = h[2].split(/(?<=\.) /).map((x) => x.replace(/\.$/, ''));
  // Ondata 21: "If you didn't put a card into your hand this way, Y."
  const nh = /^If you didn't put a card into your hand this way, (.+)$/.exec(parts[parts.length - 1]);
  if (nh && parts.length > 1) {
    const y = parseEffects(`${nh[1][0].toUpperCase()}${nh[1].slice(1)}.`);
    const r = y?.length ? dig20(s0.slice(0, s0.lastIndexOf(' If you didn')).replace(/\.?$/, '')) : undefined;
    return r?.length === 1 && y ? [...r, C9('digNone21', { m: y.length }), ...y] : undefined;
  }
  let rest = '';
  const last = parts[parts.length - 1];
  const rm = /^(?:Then )?(?:[Pp]ut the (?:rest|other|others|remaining cards) (on the bottom of your library(?: in (?:a random|any) order)?|on the bottom in (?:a random|any) order|into your graveyard|into your hand)|Exile the rest)$/.exec(last);
  if (rm) { rest = rm[1] ? (rm[1] === 'into your hand' ? 'hand' : rm[1].startsWith('into') ? 'grave' : 'bottom') : 'exile'; parts.pop(); }
  // Ondata 23: "Put one of them into your graveyard." (le altre restano in cima).
  else if (parts.length === 1 && /^[Pp]ut (?:one|two|a) (?:of (?:them|those cards) )?into your (?:graveyard|hand)$/.test(parts[0])) rest = 'top';
  if (parts.length === 1) parts[0] = parts[0].replace(/^([Pp]ut|You may put) (one|two|three|a) (into|onto)/, '$1 $2 of them $3');
  if (parts.length !== 1 || !rest) return undefined;
  const Q = '(a|an|one|two|three|four|five|up to (?:one|two|three|four|five|\\d+)|any number of)';
  const DEST = '(into your hand|onto the battlefield(?: tapped and attacking(?: that player)?| tapped)?|into your graveyard|into exile|(?:back )?on top of your library)';
  let q: string, spec = '', dest: string, may = false;
  let each: string[] | undefined;
  {
    // Ondata 21: "You may put a creature card and/or a land card from among them into your hand".
    const e2 = new RegExp(`^(You may )?(?:[Rr]eveal |[Pp]ut )(?:a|an) (\\w+) card and/or (?:a|an) (\\w+) card from among (?:them|those cards)(?: and put (?:it|them|those cards|the revealed cards) | )${DEST}$`).exec(parts[0]);
    if (e2 && spec16Ok(e2[2]) && spec16Ok(e2[3])) parts[0] = `${e2[1] ?? ''}put up to two ${e2[2]} or ${e2[3]} cards from among them ${e2[4]}`.replace(/^put/, e2[1] ? 'put' : 'Put'), each = [e2[2], e2[3]];
  }
  {
    // Ondata 23: "an Angel card, a Demon card, and/or a Dragon card".
    const e3 = new RegExp(`^(You may )?(?:[Rr]eveal |[Pp]ut )((?:(?:a|an) [\\w-]+ card(?:, |,? and\\/or ))+(?:a|an) [\\w-]+ card) from among (?:them|those cards)(?: and put (?:it|them|those cards|the revealed cards) | )${DEST}$`).exec(parts[0]);
    const ts = e3 ? e3[2].split(/,? and\/or |, /).map((x) => x.replace(/^(?:a|an) /, '').replace(/ card$/, '')) : [];
    if (e3 && !each && ts.length >= 2 && ts.every(spec16Ok)) { parts[0] = `${e3[1] ? 'You may put' : 'Put'} up to ${['', '', 'two', 'three', 'four', 'five'][ts.length] ?? 'five'} ${ts.join(' or ')} cards from among them ${e3[3]}`; each = ts; }
  }
  let m = new RegExp(`^(You may )?(?:[Rr]eveal |[Pp]ut |[Ee]xile )?${Q} (.+?) from among (?:them|those cards)(?: and put (?:it|that card|them|those cards) | )${DEST}$`).exec(parts[0]);
  if (m) { may = !!m[1]; q = m[2]; spec = m[3]; dest = m[4]; }
  else if ((m = new RegExp(`^(You may )?(?:reveal|exile) ${Q} (.+?) from among (?:them|those cards)$`).exec(parts[0]))) { may = !!m[1]; q = m[2]; spec = m[3]; dest = /exile/.test(parts[0]) ? 'into exile' : 'into your hand'; if (/reveal/.test(parts[0])) return undefined; }
  else if ((m = new RegExp(`^(You may )?[Pp]ut ${Q} of (?:them|those cards) ${DEST}$`).exec(parts[0]))) { may = !!m[1]; q = m[2]; dest = m[3]; }
  else if ((m = new RegExp(`^[Pp]ut all (.+?) (?:revealed this way|from among them) ${DEST}$`).exec(parts[0]))) { q = 'all'; spec = m[1].replace(/ and (?=\w+ cards$)/, ' or '); dest = m[2]; }
  else return undefined;
  const max = q === 'all' ? 99 : /^any number/.test(q) ? 99 : /^up to/.test(q) ? num(q.replace(/^up to /, '')) : /^(a|an|one)$/.test(q) ? 1 : num(q);
  const min = q === 'all' ? -2 : may || /^(up to|any number)/.test(q) ? 0 : max;
  const sp = spec.replace(/ cards?(?= with|$)/, '').replace(/^cards?$/, '').replace(/^(?:permanent|nonland|nonland permanent|land|creature)s$/, (x) => x.slice(0, -1));
  if (sp && !spec16Ok(sp)) return undefined;
  const d = dest === 'into your hand' ? 'hand' : dest === 'into your graveyard' ? 'grave' : dest === 'into exile' ? 'exile' : /top of your library$/.test(dest) ? 'top' : /attacking/.test(dest) ? 'bfTA' : dest.endsWith('tapped') ? 'bfT' : 'bf';
  return [C9('dig17', { n: n === -1 ? X_N : n, s: JSON.stringify({ spec: sp, min, max, d, rest, ...(each && { each }) }) })];
}

/** Ondata 20: elenco "has reach, ward {2} and protection from creatures": parole chiave o righe intere concesse. */
function kwq20(text: string): { kws: Keyword[]; grants: string[] } | undefined {
  if (/"/.test(text)) return undefined;
  const kws: Keyword[] = [];
  const grants: string[] = [];
  for (const it of text.split(/,? and |, /).map((x) => x.trim()).filter(Boolean)) {
    const k = parseKeywordList(it);
    if (k) { kws.push(...k); continue; }
    const line = /^(?:can't|can|must|attacks|blocks|doesn't|assigns|isn't) /.test(it) ? `~ ${it}` : it.charAt(0).toUpperCase() + it.slice(1);
    if (!grantOk19(line)) return undefined;
    grants.push(line);
  }
  return { kws, grants };
}

/** Ondata 20: una riga di parola chiave ("Ward {2}", "Afflict 2", "Protection from creatures"): senza punto finale. */
export const KWLINE20 = /^(?:Ward|Afflict|Annihilator|Bushido|Toxic|Rampage|Flanking|Dethrone|Exalted|Myriad|Banding|Fading|Vanishing|Protection from|Hexproof from|Mobilize|Modular|Afterlife|Renown|Frenzy|Training|Battle cry)\b(?:[^.]*)$/;

/** Ondata 21: dove va la carta in cima ("put it onto the battlefield tapped", "put that card into your hand", "draw a card"). */
function top21(x: string): string | undefined {
  if (/^put (?:it|that card) onto the battlefield$/.test(x)) return 'bf';
  if (/^put (?:it|that card) onto the battlefield tapped$/.test(x)) return 'bfT';
  if (/^put (?:it|that card) into your hand$/.test(x)) return 'hand';
  if (/^put (?:it|that card) into your graveyard$/.test(x)) return 'grave';
  if (/^put (?:it|that card) on the bottom of your library$/.test(x)) return 'bottom';
  if (/^draw a card$/.test(x)) return 'draw';
  return undefined;
}

/** Ondata 23: descrizione al plurale -> singolare ("Goblins and/or Orcs" -> "Goblin or Orc"). */
function sing23(s: string): string | undefined {
  const irr: Record<string, string> = { Elves: 'Elf', Dwarves: 'Dwarf', Wolves: 'Wolf', Faeries: 'Faerie', Allies: 'Ally', Mercenaries: 'Mercenary', Fungi: 'Fungus', Heroes: 'Hero', Sphinxes: 'Sphinx', Foxes: 'Fox', Ponies: 'Pony', Zombies: 'Zombie' };
  const t = s.replace(/ and\/or /g, ' or ').replace(/\b([A-Z][a-z]+)\b/g, (w) => irr[w] ?? (/(?:ss|us)$|^Plains$/.test(w) ? w : w.replace(/s$/, '')))
    .replace(/\bcreatures\b/g, 'creature').replace(/\bartifacts\b/g, 'artifact').replace(/\btokens\b/g, 'token').replace(/\bpermanents\b/g, 'permanent')
    .replace(/ with counters on them$/, ' with a counter on it').replace(/ with \+1\/\+1 counters on them$/, ' with a +1/+1 counter on it');
  return t === s && !/s$/.test(s) ? t : t;
}

/** Ondata 23: costo "reveal a X card from your hand" o "behold a X". */
function rev23(part: string): MayCost17 | undefined {
  const m = /^(?:reveal (?:a|an) (.+?) card from your hand|behold (?:a|an) (.+?))$/.exec(part);
  if (!m) return undefined;
  const sp = (m[1] ?? m[2]).replace(/ card$/, '');
  return spec16Ok(sp) ? { rev23: sp, ...(m[2] && { beh23: true }) } : undefined;
}


// ————— Ondata 27: riscritture di righe con lo stesso significato e regole statiche generali —————

/** Una riga che il motore non legge, riscritta in righe con lo stesso significato (solo se così le legge tutte). */
function rewrite27(card: Card, l: string): string[] {
  // Le prove di una riga sola non provano a loro volta altre riscritture.
  if (card.id.startsWith('line20:w27:')) return [l];
  const cands = candidates27(l);
  if (!cands.length || ok27(card, l)) return [l];
  for (const c of cands) if (c.every((x) => ok27(card, x))) return c;
  return [l];
}
const ok27Memo = new WeakMap<Card, Map<string, boolean>>();
function ok27(card: Card, line: string): boolean {
  let memo = ok27Memo.get(card);
  if (!memo) ok27Memo.set(card, (memo = new Map()));
  const mk = pass28() + line;
  const hit = memo.get(mk);
  if (hit !== undefined) return hit;
  const sv = CUR16;
  const ok = scriptFor({ ...card, id: `line20:w27:${card.id}:${line}`, oracleText: line, faces: undefined, layout: 'normal' } as Card).unsupported.length === 0;
  CUR16 = sv;
  memo.set(mk, ok);
  return ok;
}

/** Le riscritture possibili di una riga. */
function candidates27(l0: string): string[][] {
  const out: string[][] = [];
  const l = l0.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  const swap = (re: RegExp, to: string) => { if (re.test(l0)) out.push([l0.replace(re, to)]); };
  // "~ has first strike during your turn" = "As long as it's your turn, ~ has first strike".
  if ((m = /^(~|Equipped creature|Enchanted creature) (has|gets) ([^".]+) during your turn$/.exec(l))) out.push([`As long as it's your turn, ${m[1] === '~' ? '~' : m[1].toLowerCase()} ${m[2]} ${m[3]}.`]);
  // "Cascade, cascade", "Myriad, myriad": una riga per volta.
  if (/^([A-Z][a-z]+)(?:, [a-z]+)+$/.test(l)) { const p = l.toLowerCase().split(', '); if (p.every((x) => x === p[0])) out.push(p.map(cap16)); }
  // "Flying, first strike, protection from Demons and from Dragons".
  if ((m = /^(?:(.+), )?[Pp]rotection from ([\w ]+?) and from ([\w ]+)$/.exec(l)) && !/[.:"]/.test(l)) out.push([...(m[1] ? [m[1]] : []), `Protection from ${m[2]}`, `Protection from ${m[3]}`]);
  // Gruppi: "Exile all nonland permanents that aren't legendary".
  swap(/^(Destroy|Exile) all ([a-z]+(?: [a-z]+)*) that aren't (legendary|enchanted)\b/, (m = / that aren't (legendary|enchanted)\b/.exec(l0)) ? `$1 all ${m[1] === 'legendary' ? 'nonlegendary' : 'unenchanted'} $2` : '');
  swap(/^(Destroy|Exile) all ([a-z]+(?: [a-z]+)*) with no counters on them\b/, '$1 all uncountered $2');
  swap(/^Destroy target creature with no counters on it\b/, 'Destroy target uncountered creature');
  if ((m = /^Return each (nonland permanent|creature|permanent)( that's not historic| without a \+1\/\+1 counter on it| that isn't legendary) to its owner's hand$/.exec(l))) out.push([`Return all ${/historic/.test(m[2]) ? 'nonhistoric' : /legendary/.test(m[2]) ? 'nonlegendary' : 'unplussed'} ${m[1]}s to their owners' hands.`]);
  // "they lose half their life" (chi ha subito il danno), "It's", "each player's".
  if ((m = /^(Whenever ~ deals combat damage to a player), they (lose|discard|sacrifice|mill|exile) (.+)$/.exec(l))) out.push([`${m[1]}, that player ${m[2]}s ${m[3]}.`]);
  swap(/^Double the power of target creature( you control)? until end of turn/, "Double target creature$1's power until end of turn");
  swap(/^Until end of turn, double target creature's power and it gains ([a-z ]+)\.?$/, "Double target creature's power until end of turn. It gains $1 until end of turn.");
  swap(/\bnoncreature, nonland card\b/, 'noncreature nonland card');
  // "Each other Human you control gets +1/+0 and has ward {1}" / "Each other creature you control that's a Fungus or Saproling gets +1/+1".
  if ((m = /^Each other creature you control that's an? ([A-Z][a-z]+) or ([A-Z][a-z]+) (gets|has) (.+)$/.exec(l))) out.push([`Other ${m[1]} and ${m[2]} creatures you control ${m[3] === 'gets' ? 'get' : 'have'} ${m[4].replace(/ and has /, ' and have ')}.`]);
  if ((m = /^Each other ([A-Z][a-z]+) you control gets ([+-]\d+\/[+-]\d+) and has (.+)$/.exec(l))) out.push([`Other ${m[1]} creatures you control get ${m[2]}.`, `Other ${m[1]} creatures you control have ${m[3]}.`]);
  if ((m = /^(Other )?([A-Z][a-z]+) you control have ward (\{\d+\})$/.exec(l))) { const s = sing23(m[2]) ?? m[2]; out.push([`${m[1] ?? ''}${s} creatures you control have ward ${m[3]}.`]); }
  if ((m = /^([A-Z][a-z]+) and ([A-Z][a-z]+) you control have ward (\{\d+\})$/.exec(l))) out.push([`${sing23(m[1]) ?? m[1]} and ${sing23(m[2]) ?? m[2]} creatures you control have ward ${m[3]}.`]);
  // "Other Goblins get +1/+1 and have mountainwalk", "Skeletons you control and other Zombies you control get +1/+1 and have deathtouch".
  if ((m = /^(.+? (?:you control|creatures)|Other [A-Z][a-z]+) get ([+-]\d+\/[+-]\d+) and have (.+)$/.exec(l)) && !/[.:]/.test(m[1])) out.push([`${m[1]} get ${m[2]}.`, `${m[1]} have ${m[3]}.`]);
  if ((m = /^([A-Z][a-z]+ you control) and (other [A-Z][a-z]+ you control) (get|have) (.+)$/.exec(l))) out.push([`${m[1]} ${m[3]} ${m[4]}.`, `${cap16(m[2])} ${m[3]} ${m[4]}.`]);
  // "All Zombies gain menace until end of turn" (anche dopo un costo).
  if ((m = /^(.*?)\b([Aa])ll ([A-Z][a-z]+) (gain|get) (.+ until end of turn)$/.exec(l)) && sing23(m[3])) out.push([`${m[1]}${m[2]}ll ${sing23(m[3])} creatures ${m[4]} ${m[5]}.`]);
  // "As ~ is turned face up, put N +1/+1 counters on it" = innesco a faccia in su.
  swap(/^As ~ is turned face up, put /, 'When ~ is turned face up, put ');
  swap(/^Whenever ~ enters or attacks, sacrifice another permanent\.?$/, 'Whenever ~ enters or attacks, sacrifice a permanent other than ~.');
  swap(/^Whenever ~ deals combat damage to a player, it deals that much damage to each creature that player controls\.?$/, 'Whenever ~ deals combat damage to a player, ~ deals that much damage to each creature that player controls.');
  // "choose up to one —" = uno dei modi, o nessuno.
  if (/\bchoose up to one —\n/.test(l0)) out.push([`${l0.replace(/\bchoose up to one —/, 'choose one —')}\n• Do nothing.`]);
  // "Other Goblins get +1/+1" (di chiunque) = "Other Goblin creatures get +1/+1".
  if ((m = /^Other ([A-Z][a-z]+) (get|have) (.+)$/.exec(l)) && sing23(m[1]) !== m[1]) {
    const g = `Other ${sing23(m[1])} creatures`;
    out.push([`${g} ${m[2]} ${m[3]}.`]);
    const two = /^([+-]\d+\/[+-]\d+) and have (.+)$/.exec(m[3]);
    if (two) out.push([`${g} get ${two[1]}.`, `${g} have ${two[2]}.`]);
  }
  candidates28(l0, l, out);
  if (W29) out.push(...rewrites29(l0));
  // Parole diverse per lo stesso effetto.
  if ((m = /^You may play (?:up to )?(two|three) additional lands this turn$/.exec(l))) out.push([Array.from({ length: num(m[1]) }, () => 'You may play an additional land this turn.').join(' ')]);
  swap(/\bincubate (\d+) twice\b/i, 'incubate $1. Incubate $1');
  swap(/\bmanifest dread twice\b/, 'manifest dread, then manifest dread');
  swap(/^Return all nonland permanents target player controls to their owner's hand\.?$/, "Return all nonland permanents target player controls to their owners' hands.");
  swap(/, exile the top ([a-z]+) cards of your library\. You may play them this turn\b/, ', exile the top $1 cards of your library. You may play those cards this turn');
  return out;
}

/** Mette una regola statica dell'ondata 27 in una lista (più righe uguali si sommano). */
export function list27(script: CardScript, key: string, v: object): true {
  const x = (script.x11 ??= {});
  x[key] = JSON.stringify([...(x[key] ? (JSON.parse(String(x[key])) as object[]) : []), v]);
  return true;
}

/** L'elenco già scritto con list27 (vuoto se non c'è). */
const list27Of = (script: CardScript, key: string): object[] => (script.x11?.[key] ? (JSON.parse(String(script.x11[key])) as object[]) : []);

/** "source", "red source", "red or artifact source", "Lizard, Mouse, Otter, or Raccoon": la descrizione per castSpec16 ('' = tutto). */
function src27(s: string): string | undefined {
  const t = s.replace(/ ?sources?$/, '').replace(/, or /g, ' or ').trim();
  return !t || spec16Ok(t) ? t : undefined;
}

/** Regole statiche generali dell'ondata 27 (ultima possibilità). */
function fallback27(script: CardScript, line: string, isSpell: boolean): boolean {
  const l0 = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  const x = (k: string, v: string | number | boolean): true => { (script.x11 ??= {})[k] = v; return true; };
  if (isSpell) return false;
  const N27: Record<string, number> = { one: 1, two: 2, three: 3 };
  const COL: Record<string, string> = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' };
  // Terre Thriving: il colore scelto non può essere il loro.
  if ((m = /^~ enters tapped\. As it enters, choose a color other than (white|blue|black|red|green)$/.exec(l0))) { script.entersTapped = true; script.chooseColor = true; return x('noCol27', COL[m[1]]); }
  // Evocare esiliando una carta dalla mano: costo alternativo più il sacrificio all'entrata.
  if ((m = /^Evoke—Exile a (white|blue|black|red|green) card from your hand$/.exec(l0)) && !script.alt10) { script.alt10 = { kind: 'alt', mana: '', pitch: COL[m[1]] }; return x('evo27', true); }
  // Titani di Theros.
  if (/^When ~ enters, sacrifice it unless it escaped$/.test(l0)) { const effects = [C9('escSac27')]; script.triggers.push({ event: 'etb', effects, text: line, supported: true }); script.etbEffects.push(...effects); return true; }
  // Il mana di un colore che non si svuota.
  if ((m = /^You don't lose unspent (white|blue|black|red|green) mana as steps and phases end$/.exec(l0))) return x('keep27', `${script.x11?.keep27 ?? ''}${COL[m[1]]}`);
  if (/^If you would lose unspent mana, that mana becomes colorless instead$/.test(l0)) return x('keep27', 'C');
  // Abilità innescate che si innescano una volta in più.
  if ((m = /^If (a|an) (.+?)( you control)? (attacking|dying|entering(?: the battlefield)?) causes a triggered ability of a permanent you control to trigger, that ability triggers an additional time$/.exec(l0)) && (m[2] === 'permanent' || spec16Ok(m[2]))) {
    ((script.statics.w9 ??= {}) as W9Flags).triggerDouble = `w27:${m[4].split(' ')[0]}:${m[3] ? 'you' : 'any'}:${m[2]}`;
    return true;
  }
  // Danno in più o raddoppiato.
  if ((m = /^If (a|an|another) (.+?) you control( with a \+1\/\+1 counter on it)? would deal (noncombat |combat )?damage to (an opponent or a permanent an opponent controls|a permanent or player|an opponent|a player), (?:instead )?it deals (?:that much damage plus (\d+|X)|(double|triple) that damage|(twice) that much damage)(?: to that player)?(?: instead)?(, where X is ~'s power)?$/.exec(l0)) && (m[6] === 'X') === !!m[9]) {
    const sp = src27(m[2]);
    if (sp !== undefined) return list27(script, 'dmg27', { sp, ...(m[1] === 'another' && { other: true }), ...(m[3] && { ctr: true }), ...(m[4] && { when: m[4].trim() }), to: m[5].startsWith('an opponent or') ? 'oppSide' : m[5] === 'an opponent' ? 'opp' : m[5] === 'a player' ? 'player' : 'any', ...(m[6] && { plus: m[6] === 'X' ? 'power' : Number(m[6]) }), ...(m[7] && { mult: m[7] === 'triple' ? 3 : 2 }), ...(m[8] && { mult: 2 }) });
  }
  // Danno prevenuto togliendo segnalini, o trasformato in segnalini.
  if ((m = /^If damage would be dealt to ~ while it has a \+1\/\+1 counter on it, prevent that damage and remove (that many|a) \+1\/\+1 counters? from (?:it|~)$/.exec(l0))) return x('ph27', m[1] === 'a' ? 'one' : 'all');
  if (/^If damage would be dealt to another creature you control, prevent that damage\. Put a \+1\/\+1 counter on that creature for each 1 damage prevented this way$/.test(l0)) return x('vig27', true);
  // Cascata concessa.
  if ((m = /^(?:The first (.*?)spell you cast (from exile )?each turn has cascade|(.*?)[Ss]pells you cast( from your hand)?(?: with (mana value \d+ or (?:greater|less)))? (?:have cascade|have "(Cascade, cascade)\."))$/.exec(l0))) {
    const kind = (m[1] ?? m[3] ?? '').trim().replace(/^Instant and sorcery$/, 'instant or sorcery').replace(/^(Colorless|Enchantment|Artifact|Creature|Commander)\b/, (w) => w.toLowerCase());
    const sp = `${kind || 'nonland'}${m[5] ? ` with ${m[5]}` : ''}`;
    if (spec16Ok(sp)) return list27(script, 'casc27', { sp, first: m[1] !== undefined, from: m[2] ? 'exile' : m[4] ? 'hand' : '', n: m[6] ? 2 : 1 });
  }
  // Magie gratis, o per {W}{U}{B}{R}{G}.
  if (/^You may cast spells from your hand without paying their mana costs$/.test(l0)) return list27(script, 'free27', { sp: 'nonland', hand: true });
  if ((m = /^(?:You may cast (.+?) spells without paying their mana costs|You may pay \{0\} rather than pay the mana cost for (.+?) spells you cast)$/.exec(l0)) && spec16Ok(m[1] ?? m[2])) return list27(script, 'free27', { sp: m[1] ?? m[2] });
  if (/^You may pay \{W\}\{U\}\{B\}\{R\}\{G\} rather than pay the mana cost for spells you cast$/.test(l0)) return x('fist27', true);
  // Costi: la prima magia di ogni turno, le magie non lanciate dalla mano, tutte le magie.
  if ((m = /^The first (.+?) spell you cast each turn costs \{(\d+)\} less to cast$/.exec(l0)) && spec16Ok(m[1])) return list27(script, 'less27', { sp: m[1], n: Number(m[2]), first: true });
  if ((m = /^Spells you cast from anywhere other than your hand cost \{(\d+)\} less to cast$/.exec(l0))) return list27(script, 'less27', { sp: '', n: Number(m[1]), notHand: true });
  if ((m = /^Spells cost \{(\d+)\} less to cast$/.exec(l0))) return list27(script, 'less27', { sp: '', n: Number(m[1]), all: true });
  // Costi delle abilità attivate.
  if ((m = /^Activated abilities of ([a-z]+|[A-Z][a-z]+)( you control)? cost \{(\d+|X)\} less to activate(, where X is ~'s power)?(\. This effect can't reduce the mana in that cost to less than one mana)?$/.exec(l0)) && (m[3] === 'X') === !!m[4]) {
    const sp = /^[A-Z]/.test(m[1]) ? sing23(m[1]) : single16(m[1]);
    if (sp && spec16Ok(sp)) return list27(script, 'act27', { sp, n: m[3] === 'X' ? 'power' : Number(m[3]), ...(!m[2] && { all: true }), ...(m[5] && { min: true }) });
  }
  if ((m = /^Equip abilities you activate( of other Equipment)? cost \{(\d+)\} less to activate$/.exec(l0))) return list27(script, 'act27', { sp: '', n: Number(m[2]), equip: true, ...(m[1] && { other: true }) });
  // Gruppi che non si possono bloccare.
  if (/^Creatures you control with \+1\/\+1 counters on them can't be blocked$/.test(l0)) return x('unblk27', 'ctr');
  if (/^Creatures you control with power or toughness 1 or less can't be blocked$/.test(l0)) return x('unblk27', 'small');
  // Egida a un tipo di creature.
  if (!script.statics.w9?.wardG22 && ((m = /^(Other )?(.+?) you control have ward \{(\d+)\}$/.exec(l0)) || (m = /^Each (other )?(.+?) you control has ward \{(\d+)\}$/.exec(l0)))) {
    const sp = m[2].replace(/ creatures?$/, '').split(/ and | or /).map((w) => sing23(w) ?? w).join(' or ');
    if (/^[A-Z][a-z]+(?: or [A-Z][a-z]+)*$/.test(sp)) { ((script.statics.w9 ??= {}) as W9Flags).wardG22 = `${m[1] ? 1 : 0}|${sp}|${m[3]}`; return true; }
  }
  // "When you play another land, …" (City of Traitors).
  if ((m = /^When(?:ever)? you play another land, (.+)$/.exec(l0))) {
    const sb = sub16(`Whenever you play a land, ${m[1]}.`, false);
    if (sb?.triggers.length === 1 && sb.triggers[0].filter) { script.triggers.push({ ...sb.triggers[0], text: line, filter: { ...sb.triggers[0].filter, other: true } }); return true; }
  }
  // Limiti.
  if ((m = /^No more than (one|two|three) creatures? can attack you each combat$/.exec(l0))) return x('atkMax27', N27[m[1]]);
  if ((m = /^Each player can't cast more than one (.+?) spell each turn$/.exec(l0)) && spec16Ok(m[1])) return x('oneSp27', m[1]);
  // Vita e macinare.
  if (/^If an opponent would gain life, that player loses that much life instead$/.test(l0)) return x('gainLose27', true);
  if (/^If a player would gain life, that player gains no life instead$/.test(l0)) return x('noGain14', true);
  if ((m = /^If an opponent would mill one or more cards, they mill (twice that many cards|that many cards plus (four|\w+)) instead$/.exec(l0)) && (!m[2] || NUM[m[2]])) return x('mill27', m[2] ? NUM[m[2]] : -2);
  // "~ becomes a copy of …, except it has this ability": serve la riga intera.
  if ((m = /^([^"]+?): (~ becomes a copy of .+|Until end of turn, ~ becomes a copy of .+)$/.exec(l0))) {
    const effects = parseBecomeCopy(m[2], line);
    const sb = effects ? sub16(`${m[1]}: Draw a card.`, false) : undefined;
    if (effects && sb && sb.activated.length === 1 && !sb.triggers.length) { script.activated.push({ ...sb.activated[0], text: line, effects }); return true; }
  }
  // "Whenever a permanent you control enters tapped, …".
  if ((m = /^Whenever (an? [^,]+?) enters (tapped|untapped), (.+)$/s.exec(l0))) {
    const sb = sub16(`Whenever ${m[1]} enters, ${m[3]}`, false);
    if (sb && sb.triggers.length && sb.triggers.every((t) => t.supported && t.filter) && !sb.activated.length) {
      for (const t of sb.triggers) script.triggers.push({ ...t, text: line, filter: { ...t.filter!, tap27: m[2] as 'tapped' | 'untapped' } });
      return true;
    }
  }
  return false;
}

/** Legge "~ becomes a copy of target …" (`line` è la riga intera, per "except it has this ability"). */
export function parseBecomeCopy(s: string, line: string): Effect[] | undefined {
  const m = /^(?:Until end of turn, )?~ becomes a copy of target (.+?)( until end of turn)?(, except it has this ability)?( until end of turn)?$/.exec(s);
  if (!m) return undefined;
  const eot = !!m[2] || !!m[4] || s.startsWith('Until end of turn, ');
  const keep = m[3] ? { keep: line } : {};
  const g = /^(.+?) card in your graveyard$/.exec(m[1]);
  if (g) return spec16Ok(g[1]) ? [C9('becomeCopy27', { s: JSON.stringify({ eot, grave: g[1], ...keep }) })] : undefined;
  const target = /mana value X/.test(m[1]) ? undefined : filterFrom(m[1]);
  return target ? [C9('becomeCopy27', { target, s: JSON.stringify({ eot, ...keep }) })] : undefined;
}

// ————— Ondata 28: "instead", registro del turno, costi non di mana, regole sui gruppi —————

/** "A. If C, B instead": un effetto con due rami sullo stesso bersaglio. */
let INST28 = 0;
function parseInstead28(text: string): Effect[] | undefined {
  if (!W28) return undefined;
  if (INST28 > 1) return undefined;
  const ss = text.trim().split(/(?<=\.) (?=[A-Z~])/);
  if (ss.length < 2) return undefined;
  const last = ss[ss.length - 1].replace(/\.$/, '');
  const m = /^If ([^,]+), (?:instead (.+)|(.+) instead)$/.exec(last) ?? ((x) => (x ? [x[0], x[2], x[1]] : null))(/^(.+?) instead if (.+)$/.exec(last));
  if (!m) return undefined;
  const c = m[1];
  const code = /^(?:~|it) was (?:kicked|bargained)$/.test(c) ? 'kick28' : cond18(c);
  if (!code) return undefined;
  const b0 = m[2] ?? m[3];
  INST28++;
  try {
    for (let k = ss.length - 2; k >= 0; k--) {
      const a = ss.slice(k, -1).join(' ').replace(/\.$/, '');
      const pre = k ? parseEffects(ss.slice(0, k).join(' ')) : [];
      const A = pre && parseEffects(`${a}.`);
      if (!A) continue;
      const need = A.filter(effectNeedsTarget);
      if (need.length > 1) return undefined;
      const t = (e: Effect | undefined) => JSON.stringify(e && 'target' in e ? e.target : e && 'filter' in e ? e.filter : '');
      const B = variants28(a, b0).map((x) => parseEffects(`${x}.`)).find((e) => {
        const nb = e?.filter(effectNeedsTarget) ?? [];
        return !!e && nb.length <= need.length && (!nb.length || t(nb[0]) === t(need[0]) || need[0].kind === 'counter' || need[0].kind === 'counterSpecial');
      });
      if (!B) continue;
      const tg = need[0];
      const target = tg && (tg.kind === 'counters' ? 'creature' : (tg as { target?: PermanentFilter }).target);
      if (tg && !target) return undefined;
      return [...pre, C9('alt28', { ...(target && { target }), s: code, inner: [C9('b28', { inner: A }), C9('b28', { inner: B })] })];
    }
    return undefined;
  } finally {
    INST28--;
  }
}
/** Le forme complete del secondo ramo: "it gets +3/+3" = "target creature gets +3/+3 until end of turn". */
function variants28(a: string, b: string): string[] {
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const out = new Set<string>();
  const tg = /\b(any target|(?:up to one |another )?target [^.,]+?)(?= gets?\b| gains?\b| until\b| unless\b| to its\b|$|\.)/i.exec(a)?.[1];
  const dm = /^(?:~|it) deals (\S+) damage$/.exec(b);
  // "it" e "that creature" sono il bersaglio del primo ramo, non questo permanente.
  if (!(tg && /^(?:it|they|that (?:creature|permanent|artifact|land))\b/i.test(b))) out.add(cap(b));
  if (dm) { const to = /deals? \S+ damage to (.+)$/.exec(a); if (to) out.add(`~ deals ${dm[1]} damage to ${to[1]}`); }
  if (tg) {
    const w = b.replace(/\b(?:that (?:creature|permanent|spell|player|artifact|land|card)|it)\b(?!')/i, tg);
    out.add(cap(w));
    if (/ until end of turn$/.test(a) && !/ until end of turn$/.test(w)) out.add(cap(`${w} until end of turn`));
  }
  const tk = /^[Cc]reate (\S+) (?:of those tokens|(?:of )?those tokens)$/.exec(b);
  const ca = /^(Create )(?:an?|X|one|two|three|four|five) (.+?) tokens?\b(.*)$/.exec(a);
  if (tk && ca) out.add(`${ca[1]}${tk[1]} ${ca[2]} tokens${ca[3]}`);
  return [...out];
}

/** Una riga "~ deals 5 damage instead if …" (o "If …, … instead") si legge insieme a quella prima. */
function joinInstead28(card: Card, lines: string[], typeLine: string): string[] {
  if (!W28 || !/\b(?:Instant|Sorcery)\b/.test(typeLine) || card.id.startsWith('line20:')) return lines;
  const out: string[] = [];
  for (const l of lines) {
    const x = l.replace(/^[A-Z][a-z]+(?: [a-z]+)* — /, '');
    const prev = out[out.length - 1];
    if (prev && !/[•\n]/.test(prev) && !/^If ~ was (?:kicked|bargained)/.test(x) && (/^If [^,]+, (?:instead .+|.+ instead)\.?$/.test(x) || /^.+? instead if .+$/.test(x)) && !ok27(card, l)) {
      const j = `${prev} ${x}`;
      if (ok27(card, j) && !/can't be prevented/.test(x) && clean28(card, j)) { out[out.length - 1] = j; continue; }
    }
    if (prev && /^If ~ was kicked, .+ instead\.?$/.test(x) && !ok27(card, `Kicker {1}\n${l}`)) {
      const j = `${prev} ${x}`;
      if (ok27(card, j) && clean28(card, j)) { out[out.length - 1] = j; continue; }
    }
    out.push(l);
  }
  return out;
}

/** Una regola vecchia può "mangiarsi" la seconda frase dentro un filtro: allora la lettura non vale. */
function clean28(card: Card, line: string): boolean {
  const s = scriptFor({ ...card, id: `line20:w27:clean:${card.id}:${line}`, oracleText: line, faces: undefined, layout: 'normal' } as Card);
  return !/\binstead\b/.test(JSON.stringify([s.spellEffects, s.kickedEffects ?? []]));
}

/** Riscritture dell'ondata 28 (vedi candidates27). */
function candidates28(l0: string, l: string, out: string[][]) {
  if (!W28) return;
  let m: RegExpExecArray | null;
  // Parole d'abilità con un nome proprio ("Hive Mind — Whenever …").
  if ((m = /^([A-Z][\w' ,!-]{1,40}) — ((?:When|Whenever|At|As long as|If|Creatures|Spells|Other|Protection) .+)$/s.exec(l0)) && !/^(?:Max speed|Solved|To solve|I+|IV|V|VI)\b/.test(m[1])) out.push([m[2]]);
  // Velocità massima.
  if ((m = /^Max speed — (.+)$/.exec(l))) out.push([`As long as you have max speed, ${m[1].replace(/^([A-Z])/, (x) => x.toLowerCase())}.`]);
  // "Creatures you control have myriad" = '… have "Myriad"'.
  if ((m = /^(.+?) (have|has) ([a-z]+(?: \d+| [a-z]+| \{[^}]+\})?)$/.exec(l)) && !/^(?:Enchanted|Equipped|~)\b/.test(m[1])) {
    const g = m[1].replace(/^(Other )?Creatures you control$/, (x, o) => (o ? x : 'All creatures you control'));
    out.push([`${g} have "${cap16(m[3])}"`]);
  }
  if ((m = /^(Creatures|Lands) you control have (".+")$/.exec(l0))) out.push([`All ${m[1].toLowerCase()} you control have ${m[2]}`]);
  if ((m = /^Each (.+?) you control has (.+)$/.exec(l0)) && !/counter/.test(m[1])) out.push([`${cap16(m[1])}s you control have ${m[2]}`], [`${cap16(m[1]).replace(/ and ([A-Za-z]+)$/, 's and $1')}s you control have ${m[2]}`]);
  if ((m = /^(Enchanted|Equipped) (creature|permanent) is an? (.+ in addition to its other types)$/.exec(l))) out.push([`${m[1]} ${m[2]} gets +0/+0 and is a ${m[3]}.`]);
  if ((m = /^All (creatures (?:with flying )?able to block) (equipped|enchanted) creature do so$/.exec(l))) out.push([`${cap16(m[2])} creature has "All ${m[1]} ~ do so."`]);
  if ((m = /^Creatures you control that are (enchanted|equipped|tapped|modified) (get|have) (.+)$/.exec(l))) out.push([`${cap16(m[1])} creatures you control ${m[2]} ${m[3]}.`]);
  // "Protection from Vampires, from Werewolves, and from Zombies".
  if ((m = /^((?:.+, )?)([Pp]rotection|[Hh]exproof) from ([\w ]+?)((?:,? (?:and )?from [\w ]+)+)$/.exec(l)) && !/[."]/.test(l)) out.push([...(m[1] ? [m[1].replace(/, $/, '')] : []), ...[m[3], ...m[4].split(/,? (?:and )?from /).filter(Boolean)].map((x) => `${cap16(m![2])} from ${x}`)]);
  if ((m = /^(?:(.+), )?([Pp]rotection) from each color$/.exec(l))) out.push([...(m[1] ? [m[1]] : []), ...['white', 'blue', 'black', 'red', 'green'].map((c) => `Protection from ${c}`)]);
  if ((m = /^([A-Z][a-z]+(?: [a-z]+)*)[;,] (rampage \d+|soulshift \d+|legendary landwalk|banding)$/.exec(l))) out.push([m[1], cap16(m[2])]);
  // Un innesco doppio: "Whenever you play a land or cast a spell, E".
  if ((m = /^(Whenever|When) (you|a player|an opponent) (play a land|plays a land|casts? [^,]+?) or (casts? [^,]+?|activates? [^,]+?|play a land|discards? [^,]+?|mills? [^,]+?|copy [^,]+?), (.+)$/s.exec(l0))) out.push([`${m[1]} ${m[2]} ${m[3]}, ${m[5]}`, `${m[1]} ${m[2]} ${m[4]}, ${m[5]}`]);
  if ((m = /^(?:Whenever|When) you play a card, (.+)$/s.exec(l0))) out.push([`Whenever you play a land, ${m[1]}`, `Whenever you cast a spell, ${m[1]}`]);
  if ((m = /^(Whenever|When) (~|[^,]+?) or ((?:another|an?|equipped|enchanted|one or more|you|~) [^,]+?), (.+)$/s.exec(l0))) {
    const v = /( (?:enters|dies|attacks|becomes|deals|leaves|blocks|is|are)\b.*)$/.exec(m[3])?.[1] ?? '';
    out.push([`${m[1]} ${m[2]}${/ (?:enters|dies|attacks|becomes|deals|leaves|blocks|is|are|cast|play|discard|gain)\b/.test(m[2]) ? '' : v}, ${m[4]}`, `Whenever ${m[3]}, ${m[4]}`]);
  }
  // "a spell that's both white and black".
  if ((m = /^(Whenever you cast a) spell that's both (\w+) and (\w+), (.+)$/s.exec(l0))) out.push([`${m[1]} ${m[2]} ${m[3]} spell, ${m[4]}`]);
  // "Two target players each draw a card", "each of up to N".
  if ((m = /^(.*?)\b(?:Two|two) target players each draw (a card|two cards)$/.exec(l))) out.push([`${m[1]}Up to two target players each draw ${m[2]}.`]);
  if ((m = /^One or more target creatures (.+)$/.exec(l))) out.push([`Any number of target creatures ${m[1]}.`]);
  if ((m = /^Reinforce X—/.exec(l))) return;
  // "~ enters tapped and with three coin counters on it", "~ enters tapped with …".
  if ((m = /^~ enters tapped and with (.+)$/.exec(l))) out.push(['~ enters tapped.', `~ enters with ${m[1]}.`]);
  if ((m = /^~ enters tapped with (.+)$/.exec(l))) out.push(['~ enters tapped.', `~ enters with ${m[1]}.`]);
  if ((m = /^(.*?)\b(proliferate|populate) X times$/i.exec(l)) && !m[1]) return;
  // "During turns other than yours".
  if ((m = /^During turns other than yours, (~ (?:gets|has) .+)$/.exec(l))) out.push([`As long as it's not your turn, ${m[1]}.`]);
  // "Counter target X spell, or activated ability".
  if ((m = /^As an additional cost to cast ~, reveal an? ([A-Z][a-z]+) card from your hand or pay (\{\d+\})$/.exec(l))) out.push([`As an additional cost to cast ~, behold a ${m[1]} or pay ${m[2]}.`]);
}

/** Le parti di un costo scritto dopo un trattino ("{1}{R}, Discard a card", "Sacrifice two lands"). */
function extra28(txt: string): { mana: string; s: string } | undefined {
  const ab = { mana: '' } as unknown as ActivatedAbility;
  let life = 0;
  let mana = '';
  for (const p0 of txt.replace(/\.$/, '').split(/, (?=[A-Z{])/)) {
    const p = cap16(p0.trim());
    let m: RegExpExecArray | null;
    if (/^(?:\{(?:\d+|[WUBRGC]|[WUBRG]\/[WUBRG])\})+$/.test(p)) mana += p;
    else if ((m = /^Pay (\d+) life$/.exec(p))) life += Number(m[1]);
    else if (!cost17p(ab, p)) return undefined;
  }
  if (ab.mana || ab.energy || ab.cost17?.some((c) => ['sacSelf', 'selfBounce', 'exert', 'ctrSelf', 'rmAny'].includes(c.k))) return undefined;
  if (!ab.cost17?.length && !life) return undefined;
  return { mana, s: JSON.stringify({ ...(ab.cost17?.length && { cost17: ab.cost17 }), ...(life && { life }) }) };
}

/** Ondata 29: le parti di un costo non di mana già separate ("Discard a card", "Sacrifice two creatures"). */
export function extraCost29(parts: string[]): { cost17?: Cost17[] } | undefined {
  const ab = { mana: '' } as unknown as ActivatedAbility;
  for (const p of parts) if (!cost17p(ab, p)) return undefined;
  if (ab.mana || ab.energy || !ab.cost17?.length || ab.cost17.some((c) => ['sacSelf', 'selfBounce', 'exert', 'ctrSelf', 'rmAny'].includes(c.k))) return undefined;
  return { cost17: ab.cost17 };
}

const LOSE_KW28 = /^(?:Enchanted|Equipped) creature (?:gets ([+-]\d+)\/([+-]\d+) and )?(?:has ([a-z ]+) and )?loses ([a-z]+(?: strike)?)$/;
const COLN28: Record<string, string> = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G', colorless: '', 'all colors': 'all', 'the chosen color': 'chosen' };

/** Un gruppo a parole: "Black creatures", "Creatures without flying your opponents control". */
function group28(g: string): { sp: string; who: string; ch?: string } | undefined {
  let s = g;
  let who = 'any';
  let ch: string | undefined;
  s = s.replace(/^(?:All|Each) /, '');
  if (/ you control\b/.test(s)) { who = 'you'; s = s.replace(/ you control\b/, ''); } else if (/ your opponents control\b/.test(s)) { who = 'opp'; s = s.replace(/ your opponents control\b/, ''); }
  if (/ of the chosen (color|type)\b/.test(s)) { ch = / color/.test(s) ? 'color' : 'type'; s = s.replace(/ of the chosen (?:color|type)\b/, ''); }
  s = s.replace(/^creatures? that are ([a-z]+)$/i, '$1 creatures');
  const sp = single16(s.charAt(0).toLowerCase() + s.slice(1).replace(/ and\/or | and /g, ' or ')) ?? sing23(s);
  if (!sp || !spec16Ok(sp) || /^~|\btarget\b/.test(sp)) return undefined;
  return { sp: /^[A-Z][a-z]+$/.test(sp) ? sp : sp, who, ...(ch && { ch }) };
}

/** Righe intere dell'ondata 28 (ultima possibilità). */
function fallback28(script: CardScript, line: string, isSpell: boolean): boolean {
  if (!W28) return false;
  const l0 = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  const x = (k: string, v: string | number | boolean): true => { (script.x11 ??= {})[k] = v; return true; };
  // Il ciclo di un istantaneo o di una stregoneria.
  if (isSpell && /^When you cycle ~, /.test(l0)) {
    const c = CUR16;
    const s = c && scriptFor({ ...c, id: `cyc28:${c.id}:${l0}`, typeLine: 'Creature', oracleText: line, faces: undefined, layout: 'normal' } as Card);
    if (s && !s.unsupported.length && s.triggers.length) { script.triggers.push(...s.triggers); return true; }
  }
  // Costi non di mana.
  if ((m = /^(Buyback|Kicker|Entwine|Flashback)—(.+)$/.exec(l0))) {
    const e = extra28(m[2]);
    if (!e) return false;
    const k = m[1];
    if (k === 'Buyback' && !script.buyback) { script.buyback = e.mana || '{0}'; return x('buy28', e.s); }
    if (k === 'Kicker' && !script.kicker) { script.kicker = e.mana || '{0}'; return x('kick28', e.s); }
    if (k === 'Entwine' && !script.entwine) { script.entwine = e.mana || '{0}'; return x('entw28', e.s); }
    if (k === 'Flashback' && !script.flashback) { script.flashback = e.mana || '{0}'; return x('fb28', e.s); }
    return false;
  }
  if (isSpell) return false;
  if ((m = /^(Cumulative upkeep|Echo)—(.+)$/.exec(l0))) {
    const e = extra28(m[2]);
    const fx = e ? undefined : /^(?:Add|Draw|An opponent gains|You lose)/.test(m[2]) ? parseEffects(`${m[2]}.`) : undefined;
    if ((e && !e.mana) || (fx && !fx.some(effectNeedsTarget))) { script.triggers.push({ event: 'upkeep', effects: [C9('upkeep28', { s: e?.s ?? '{}', m: m[1] === 'Echo' ? 0 : 1, ...(fx && { inner: fx }) })], text: line, supported: true }); return true; }
  }
  // Danno che non si può prevenire.
  if (l0 === "Damage can't be prevented") return x('noPrev28', 'all');
  if (l0 === "Combat damage can't be prevented") return x('noPrev28', 'combat');
  if (l0 === "Damage that would be dealt by ~ can't be prevented") return x('noPrev28', 'self');
  // Chi spegne la regola delle leggende si legge dal testo in mechanics/legend-rule.ts.
  if (/^The "legend rule" doesn't apply(?: to (?:permanents|creatures|tokens) you control)?$/.test(l0)) return true;
  // Chi non può attaccare o bloccare.
  if ((m = /^(.+?) can't (attack or block|attack|block)( you(?: or planeswalkers you control)?)?$/.exec(l0)) && !/^(?:~|Enchanted|Equipped)\b|\bunless\b|\bas long as\b/.test(m[1])) {
    const g = group28(m[1]);
    if (g && !(m[3] && m[2] !== 'attack')) return list27(script, 'rst28', { ...g, act: m[2], ...(m[3] && { me: true }) });
  }
  // Colori.
  if ((m = /^(.+?) (?:is|are) (colorless|all colors|the chosen color|white|blue|black|red|green)( in addition to (?:its|their) other colors)?$/.exec(l0))) {
    const g = m[1] === '~' ? { g: 'self' } : /^(?:Enchanted|Equipped) (?:creature|permanent|land)$/.test(m[1]) ? { g: 'host' } : ((y) => y && { g: 'group', ...y })(group28(m[1]));
    if (g && !('ch' in g && g.ch)) { if (m[2] === 'the chosen color') script.chooseColor = true; return list27(script, 'col28', { ...g, c: COLN28[m[2]], ...(m[3] && { add: true }) }); }
  }
  // "Enchanted creature gets +3/+3 and loses flying".
  if ((m = LOSE_KW28.exec(l0)) && parseKeywordList(m[4])) {
    const kws = m[3] ? parseKeywordList(m[3]) : [];
    if (kws) { const b = (script.equipBonus ??= { power: 0, toughness: 0, keywords: [] }); b.power += Number(m[1] ?? 0); b.toughness += Number(m[2] ?? 0); b.keywords = [...b.keywords, ...kws]; return x('lose28', m[4]); }
  }
  // Abilità delle magie che lanci.
  if ((m = /^(?:(.+?) )?[Ss]pells you cast( from exile)? have (convoke|improvise)$/.exec(l0))) {
    const sp = (m[1] ?? '').replace(/^Instant and sorcery$/, 'instant or sorcery').replace(/^([A-Z][a-z]+)$/, (w) => (/^(?:Artifact|Creature|Enchantment|Noncreature|Historic|Legendary)$/.test(w) ? w.toLowerCase() : w));
    if (!sp || spec16Ok(sp)) return list27(script, 'has28', { sp, kw: m[3], ...(m[2] && { ex: true }) });
  }
  // Tarmogoyf e simili.
  if ((m = /^~'s power is equal to (.+?) and its toughness is equal to that number plus 1$/.exec(l0))) {
    const c = cnt19(m[1]);
    if (c) return x('cda19', JSON.stringify([{ k: 'p', ...c }, { k: 't', ...c, plus: c.plus + 1 }]));
  }
  if ((m = /^~'s (power|toughness) is equal to (.+)$/.exec(l0)) || (m = /^~'s (power and toughness) are each equal to (.+)$/.exec(l0))) {
    const c = cnt19(m[2]);
    if (c && !script.x11?.cda19) return x('cda19', JSON.stringify(m[1] === 'power' ? [{ k: 'p', ...c }] : m[1] === 'toughness' ? [{ k: 't', ...c }] : [{ k: 'p', ...c }, { k: 't', ...c }]));
  }
  // Inneschi letti dal registro del turno.
  if ((m = /^((?:When|Whenever) [^,]+), (.+)$/s.exec(l0))) {
    const k = head28(m[1]) ?? (W29 ? (head29(m[1]) as K28 | undefined) : undefined);
    if (k) {
      const b29 = W29 && areaOn29('triggers') && !k.self ? itIsThat29(m[2]) : m[2];
      const sb = sub16(`Whenever you cast a spell, ${b29}${/[."]$/.test(b29) ? '' : '.'}`, false);
      if (sb && sb.triggers.length === 1 && sb.triggers[0].supported && !sb.activated.length) {
        const t = sb.triggers[0];
        script.triggers.push({ ...t, event: 'log28', filter: { whose: 'any', ...(t.filter?.once && { once: true }), k28: k }, text: line });
        return true;
      }
    }
  }
  return false;
}

/** Frasi dell'ondata 28. */
defineLastSentence((s) => {
  if (!W28) return undefined;
  let m: RegExpExecArray | null;
  let f: PermanentFilter | undefined;
  if (/^Damage can't be prevented this turn$/.test(s)) return [C9('noPrev28')];
  if ((m = /^Airbend (?:up to one )?(?:other )?target (.+)$/i.exec(s)) && (f = filterFrom(/other target/.test(s) ? `another ${m[1]}` : m[1]))) return [C9('airbend28', { target: f })];
  if ((m = /^The next spell you cast this turn has (convoke|improvise)$/.exec(s))) return [C9('nextHas28', { s: m[1] })];
  if ((m = /^Exchange control of ~ and target (.+)$/.exec(s)) && (f = filterFrom(m[1]))) return [C9('swapA28', { s: 'self' }), C9('swapB28', { target: f })];
  if ((m = /^Exchange control of target (.+?) and target (.+)$/.exec(s))) { const a = filterFrom(m[1]); f = filterFrom(m[2]); if (a && f) return [C9('swapA28', { target: a }), C9('swapB28', { target: f })]; }
  if ((m = /^Exchange control of two target (creature|artifact|land|enchantment|permanent|nonland permanent)s$/.exec(s))) { f = filterFrom(m[1])!; return [C9('swapA28', { target: f }), C9('swapB28', { target: f })]; }
  return undefined;
});

/** Filtri dell'ondata 28: hanno il prefisso "28|", così non cambiano quelli che si leggevano già. */
const SPEC28 = new Map<string, FilterSpec | null>();
function filterSpec28(f: string): FilterSpec | undefined {
  const hit = SPEC28.get(f);
  if (hit !== undefined) return hit ?? undefined;
  let s = f.slice(3).replace(/\bnon-outlaw\b/, 'nonoutlaw');
  const extra: Partial<FilterSpec> = {};
  let m: RegExpExecArray | null;
  if ((m = / with (?:(power|toughness) less than ~'s (?:power|toughness)|lesser (power|toughness))\b/.exec(s))) { extra.lt28 = (m[1] ?? m[2]) as 'power'; s = s.replace(m[0], ''); }
  if ((m = / with power or toughness (\d+) or (less|greater)\b/.exec(s))) { extra.pt28 = { n: Number(m[1]), up: m[2] === 'greater' }; s = s.replace(m[0], ''); }
  if ((m = / (not named|with the same name as) ~/.exec(s))) { extra.nm28 = m[1] === 'not named' ? 'not' : 'same'; s = s.replace(m[0], ''); }
  s = s.replace(/^(.+?) that's attacking or blocking\b/, 'attacking or blocking $1').replace(/^(.+?) that isn't enchanted\b/, 'unenchanted $1').replace(/^(.+?) an opponent controls with power (\d+ or (?:greater|less))$/, '$1 with power $2 an opponent controls').replace(/^(.+?) with power (\d+ or (?:greater|less)) an opponent controls$/, '$1 an opponent controls with power $2');
  const base = s === f.slice(3) ? undefined : filterSpec(s);
  const r = base ? { ...base, ...extra } : undefined;
  SPEC28.set(f, r ?? null);
  return r;
}
