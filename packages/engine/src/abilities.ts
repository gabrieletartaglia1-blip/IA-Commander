/**
 * Dal testo oracle alle abilità che il motore sa eseguire.
 * Ogni riga del testo è riconosciuta (parola chiave, abilità di mana, effetto…)
 * oppure finisce in `unsupported`: così sappiamo sempre cosa la carta fa davvero.
 */
import type { Card, Color } from '@iac/cards';
import { COLORS, frontTypeLine } from '@iac/cards';

export type ManaSymbol = Color | 'C';

export const KNOWN_KEYWORDS = [
  'flying', 'reach', 'trample', 'deathtouch', 'lifelink', 'vigilance', 'haste', 'first strike',
  'double strike', 'menace', 'defender', 'indestructible', 'hexproof', 'flash', 'shroud',
  'shadow', 'fear', 'intimidate', 'horsemanship', 'infect', 'wither', 'prowess', 'exalted', 'changeling', 'devoid',
  'swampwalk', 'islandwalk', 'forestwalk', 'mountainwalk', 'plainswalk', 'flanking', 'persist',
  'undying', 'split second', 'evolve', 'mentor', 'battle cry', 'assist', 'ascend', 'skulk',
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
export const X_N = -9999;
export type Keyword = (typeof KNOWN_KEYWORDS)[number];

export interface ManaAbility {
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
}

/** Un'abilità attivata "costo: effetto" che non produce mana. */
export interface ActivatedAbility {
  /** Testo dell'abilità, per mostrarla. */
  text: string;
  /** Costo in mana (es. "{2}{G}"), vuoto se non c'è. */
  mana: string;
  tap: boolean;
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
}

/** Bonus che un Equipaggiamento dà alla creatura equipaggiata. */
export interface EquipBonus {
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
}

/** Regole statiche del permanente stesso. */
export interface SelfStatics {
  cantBlock?: boolean;
  unblockable?: boolean;
  mustAttack?: boolean;
  noUntap?: boolean;
  bushido?: number;
  toxic?: number;
  /** "Entra con N segnalini +1/+1" (X_N = la X pagata; negativo = segnalini -1/-1). */
  entersWithCounters?: number;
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
  /** Svanire N: entra con N segnalini tempo. */
  vanishing?: number;
  /** Dissolvenza N. */
  fading?: number;
  /** "Instant and sorcery spells you cast cost {1} less to cast." */
  costReduction?: { kind: string; n: number }[];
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
}

/** Effetto statico sulle tue creature ("Creatures you control get +1/+1"). */
export interface Anthem extends EquipBonus {
  /** "Other creatures…": non questa. */
  others: boolean;
  /** Solo le creature del tipo scelto quando è entrata. */
  chosenType?: boolean;
  /** Solo le creature di questo tipo ("Other Elves you control…"). */
  subtype?: string;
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
  | { kind: 'emblem'; text: string; who: 'you' | 'opponent' }
  /** "Each player sacrifices two creatures": ognuno sceglie i propri. */
  | { kind: 'edict'; who: 'each' | 'target' | 'eachOpponent'; n: number; filter: string }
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
  | { kind: 'playerDraw'; n: number; who: 'target' | 'each' }
  | { kind: 'playerDiscard'; n: number; who: 'target' | 'opponent' | 'eachOpponent' | 'each' }
  | { kind: 'playerMill'; n: number; who: 'target' | 'opponent' }
  /** Riprende una carta dal tuo cimitero (la migliore del tipo indicato). */
  | { kind: 'raiseDead'; filter: 'creature' | 'card' | 'artifact' | 'enchantment' | 'instant or sorcery' | 'permanent'; maxCmc?: number; subtype?: string; optional?: boolean; dest?: 'battlefield' }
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
  | { kind: 'token'; n: number; power: number; toughness: number; name: string; colors: Color[]; keywords: Keyword[]; count?: string; text?: string }
  | { kind: 'scry'; n: number }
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
  | { kind: 'chooseDiscard'; filter: 'nonland' | 'any' | 'noncreature, nonland' };

/** Quando si innesca un'abilità. */
export type TriggerEvent =
  | 'etb' | 'dies' | 'attacks' | 'upkeep' | 'endStep' | 'combatDamagePlayer'
  /** Eventi su altri oggetti: una terra entra, lanci una magia, una creatura muore o entra. */
  | 'landfall' | 'cast' | 'creatureDies' | 'creatureEtb'
  /** Guadagni punti vita; una Classe raggiunge un livello. */
  | 'gainLife' | 'levelReached' | 'sacrifice' | 'monstrous' | 'chapter' | 'exploits' | 'enchantedUpkeep'
  /** Un giocatore pesca; una tua creatura infligge danno da combattimento a un giocatore. */
  | 'draw' | 'creatureCombatDamage';

/** Per gli eventi su altri oggetti: di chi devono essere e se contano anche questo permanente. */
export interface TriggerFilter {
  /** 'you' = tuoi, 'any' = di chiunque, 'opponent' = di un avversario. */
  whose: 'you' | 'any' | 'opponent';
  /** "another": non questo permanente. */
  other?: boolean;
  /** Per 'cast': tipo di magia (creature, noncreature, instant or sorcery, artifact, enchantment). */
  spell?: string;
  /** Per creature: anche le pedine contano (sempre vero, per ora). */
  nontoken?: boolean;
  /** Sottotipo richiesto (una Montagna, un Elfo). */
  subtype?: string;
  /** Forza minima della creatura che entra. */
  powerMin?: number;
}

export interface Trigger {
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
}

/** Magia o abilità modale: i modi e le combinazioni che si possono scegliere. */
export interface Modal {
  modes: Effect[][];
  /** Ogni scelta possibile: gli indici dei modi (es. "one or both": [0], [1], [0,1]). */
  choices: number[][];
}

export type EntersTappedUnless =
  | { kind: 'otherLandsAtLeast'; n: number }
  | { kind: 'otherLandsAtMost'; n: number }
  | { kind: 'basicLandsAtLeast'; n: number }
  | { kind: 'controlLandType'; types: string[] }
  | { kind: 'payLife'; n: number }
  | { kind: 'never' };

export function effectNeedsTarget(e: Effect): boolean {
  if (e.kind === 'stun') return !e.same;
  if (e.kind === 'chooseDiscard') return true;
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
  statics: SelfStatics;
  /** Flashback: costo per lanciarla dal cimitero. */
  flashback?: string;
  /** Kicker: costo aggiuntivo facoltativo, ed effetti in più (o al posto) se pagato. */
  kicker?: string;
  kickedEffects?: Effect[];
  kickedReplaces?: boolean;
  /** Patteggiare: sacrificare un artefatto, un incantesimo o una pedina (vale come "kicker"). */
  bargain?: boolean;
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
  /** Spree: costo di ogni modo. */
  modeCosts?: string[];
  /** "Choose one. If you control a commander… choose both instead." */
  modesBothIfCommander?: boolean;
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
  /** Costo aggiuntivo: sacrificare una creatura. */
  sacrificeCreature?: boolean;
  /** Protezione dai colori indicati. */
  protection?: Color[];
  /** Non può essere neutralizzata. */
  uncounterable?: boolean;
  /** "Esilia ~": la magia va in esilio invece che nel cimitero. */
  selfExile?: boolean;
  /** Scavare: carte esiliate dal cimitero pagano il generico. */
  delve?: boolean;
  /** Improvvisare: artefatti TAPpati pagano il generico. */
  improvise?: boolean;
  /** Evocare: costo alternativo, si sacrifica quando entra. */
  evoke?: string;
  /** Cascata (quante volte). */
  cascade?: number;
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
  nightbound?: boolean;
  madness?: string;
  storm?: boolean;
  suspend?: { n: number; cost: string };
  plot?: string;
  leyline?: boolean;
  /** Costo aggiuntivo: scarta N carte. */
  discardCost?: number;
  /** "{…}: Return ~ from your graveyard to your hand." */
  graveReturn?: { cost: string; sorcery: boolean };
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

const NUM: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fifteen: 15, twenty: 20, x: X_N };
const num = (s: string) => NUM[s.toLowerCase()] ?? Number(s);
const COST = '(?:\\{(?:\\d+|[WUBRGC]|[WUBRG]/P|2/[WUBRG]|[WUBRG]/[WUBRG])\\})+';
const NUM_RE = '(a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fifteen|twenty|X|\\d+)';

const BASIC_TYPES: Record<string, Color> = { Plains: 'W', Island: 'U', Swamp: 'B', Mountain: 'R', Forest: 'G' };

/** Testo normalizzato: nome della carta e "this creature/spell…" diventano "~", niente testo di richiamo. */
export function normalizeText(card: Card, text: string, faceName?: string): string[] {
  const names = [card.name, faceName, card.name.split(' // ')[0], card.name.split(',')[0]].filter(Boolean) as string[];
  let t = text.replace(/\([^)]*\)/g, '');
  for (const n of names.sort((a, b) => b.length - a.length)) t = t.split(n).join('~');
  t = t.replace(/\bthis (creature|artifact|enchantment|land|permanent|spell|planeswalker|card|aura|equipment|vehicle|class|spacecraft|saga|battle|siege|room|case|background|role|token|food|clue|treasure|attraction|contraption|fortification|curse|shrine|mount|ship|plan|sphere|shard|rune|cartouche|trap|lesson|adventure|omen|emblem)\b/gi, '~');
  // Spazi prima della punteggiatura lasciati dal testo di richiamo tolto ("you get {E}{E} (…).").
  t = t.replace(/ +([.,])/g, '$1');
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
  types: string[];
  /** Tipi esclusi ("nonland", "nonblack" è un colore). */
  notTypes: string[];
  subtype?: string;
  notSubtype?: string;
  notColor?: string;
  colored?: boolean;
  who?: 'you' | 'opponent' | 'notYou';
  mvMin?: number;
  mvMax?: number;
  powerMin?: number;
  powerMax?: number;
  tapped?: boolean;
  flyingCreature?: boolean;
  other?: boolean;
  legendary?: boolean;
}

const SPEC_CACHE = new Map<string, FilterSpec | null>();
const PERM_TYPES = ['creature', 'artifact', 'enchantment', 'planeswalker', 'land', 'permanent', 'battle'];

/** "artifact, enchantment, or creature with flying", "creature an opponent controls with mana value 3 or greater", "non-Zombie creature"… */
export function filterSpec(f: string): FilterSpec | undefined {
  const hit = SPEC_CACHE.get(f);
  if (hit !== undefined) return hit ?? undefined;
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
  take(/ with power (\d+) or (greater|less)$/, (x) => (x[2] === 'greater' ? (spec.powerMin = Number(x[1])) : (spec.powerMax = Number(x[1]))));
  take(/ that's one or more colors$/, () => (spec.colored = true));
  take(/ other than ~$/, () => (spec.other = true));
  take(/ (an opponent controls|you control|you don't control)$/, (x) => (spec.who = x[1] === 'you control' ? 'you' : x[1] === 'an opponent controls' ? 'opponent' : 'notYou'));
  take(/,? or creature with flying$/, () => (spec.flyingCreature = true));
  take(/^tapped /, () => (spec.tapped = true));
  take(/^another /, () => (spec.other = true));
  take(/^other /, () => (spec.other = true));
  take(/^legendary /, () => (spec.legendary = true));
  if ((m = /^non(black|white|blue|red|green) /.exec(s))) {
    spec.notColor = ({ black: 'B', white: 'W', blue: 'U', red: 'R', green: 'G' } as Record<string, string>)[m[1]];
    s = s.slice(m[0].length);
  }
  if ((m = /^non-?([A-Z][a-z]+) /.exec(s))) {
    spec.notSubtype = m[1];
    s = s.slice(m[0].length);
  }
  if ((m = /^non(land|creature|artifact|enchantment) /.exec(s))) {
    spec.notTypes.push(m[1]);
    s = s.slice(m[0].length);
  }
  if ((m = /^([A-Z][a-z]+)(?: creature)?$/.exec(s))) {
    spec.subtype = m[1];
    spec.types = ['creature'];
    if (PERM_TYPES.includes(m[1].toLowerCase())) return SPEC_CACHE.set(f, null), undefined;
  } else {
    const parts = s.split(/,? (?:or|and\/or) |, /).map((x) => x.trim()).filter(Boolean);
    if (!parts.length || !parts.every((p) => PERM_TYPES.includes(p))) return SPEC_CACHE.set(f, null), undefined;
    spec.types = parts;
  }
  if (spec.flyingCreature) spec.types.push('creature');
  SPEC_CACHE.set(f, spec);
  return spec;
}

/** Un numero che dipende dal gioco ("for each creature you control", "equal to the number of lands you control"). */
export function countSpecOk(c: string): boolean {
  return /^(?:the number of )?(?:(?:green|white|blue|black|red) )?(creatures?|lands?|artifacts?|planeswalkers?|[A-Z][a-z]+s?) you control$/.test(c) || /^(?:the number of )?(creature|instant and sorcery|land|artifact)? ?cards in your (graveyard|hand)$/.test(c) || c === 'your life total' || c === 'the greatest power among creatures you control';
}

function filterFrom(s: string): PermanentFilter | undefined {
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
  const s = sentence.trim().replace(/\.$/, '').replace(/\b[Uu]p to one target\b/g, (x) => (x[0] === 'U' ? 'Target' : 'target'));
  let m: RegExpExecArray | null;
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
  if ((m = new RegExp(`^(?:Scry|Surveil) ${NUM_RE}$`).exec(s))) return [{ kind: 'scry', n: num(m[1]) }];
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
  if ((m = /^Counter target (spell|noncreature spell|creature spell|instant or sorcery spell|artifact or enchantment spell)(?: unless its controller pays \{(\d+)\})?$/.exec(s))) {
    return [{ kind: 'counter', filter: m[1] as SpellFilter, ...(m[2] && { unless: Number(m[2]) }) }];
  }
  if ((m = new RegExp(`^(?:You )?[Mm]ill ${NUM_RE} cards?$`).exec(s))) return [{ kind: 'mill', n: num(m[1]) }];
  if ((m = new RegExp(`^(?:You )?[Cc]reate ${NUM_RE} (Food|Clue) tokens?$`).exec(s))) return [{ kind: 'artifactToken', token: m[2] as 'Food' | 'Clue', n: num(m[1]) }];
  if ((m = new RegExp(`^[Pp]ut ${NUM_RE} \\+1/\\+1 counters? on target creature(?: you control)?$`).exec(s))) return [{ kind: 'counters', n: num(m[1]), on: 'target' }];
  if (/^[Aa]ttach (?:it|~) to target creature you control$/.test(s)) return [{ kind: 'attach', target: 'creature you control' }];
  if (/^You become the monarch$/i.test(s)) return [{ kind: 'monarch' }];
  if ((m = /^[Tt]ap target (creature|artifact|land|permanent|nonland permanent)$/.exec(s))) return [{ kind: 'tap', target: filterFrom(m[1])! }];
  if ((m = /^[Uu]ntap target (creature|artifact|land|permanent)$/.exec(s))) return [{ kind: 'untap', target: filterFrom(m[1])! }];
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
    if (!f) return undefined;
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
  if ((m = new RegExp(`^Create ${NUM_RE} (\\d+)/(\\d+) (white|blue|black|red|green|colorless) ((?:[A-Z][a-z]+ ?)+) (?:artifact )?creature tokens?(?: with ([a-z ,]+))?$`).exec(s))) {
    const colorMap: Record<string, Color[]> = { white: ['W'], blue: ['U'], black: ['B'], red: ['R'], green: ['G'], colorless: [] };
    const kws = (m[6] ?? '').split(/,? and |, /).map((k) => k.trim()).filter(Boolean);
    if (!kws.every((k) => (KNOWN_KEYWORDS as readonly string[]).includes(k))) return undefined;
    return [{ kind: 'token', n: num(m[1]), power: Number(m[2]), toughness: Number(m[3]), colors: colorMap[m[4]], name: m[5].trim(), keywords: kws as Keyword[] }];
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
  if ((m = /^(?:You )?[Ii]nvestigate (twice|three times|X times)$/.exec(s))) return [{ kind: 'artifactToken', token: 'Clue', n: m[1] === 'twice' ? 2 : m[1] === 'X times' ? X_N : 3 }];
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
  if ((m = /^Target (?:opponent|player) reveals (?:their|his or her) hand\. You choose an? (nonland|noncreature, nonland)? ?card from it\. That player discards that card$/.exec(s))) {
    return [{ kind: 'chooseDiscard', filter: (m[1] ?? 'any') as 'nonland' }];
  }
  // Pedine con più colori o "per ogni…" / "dove X è…".
  const tok = new RegExp(`^Create (${NUM_RE.slice(1, -1)}|X) (\\d+)/(\\d+) ([a-z ,]+?) ((?:[A-Z][a-z]+ ?)+) (?:artifact )?creature tokens?(?: with ([a-z ,]+?))?(?: for each (.+?)|, where X is (.+?))?$`).exec(s);
  if (tok) {
    const colors = tokenColors(tok[4]);
    const kws = (tok[6] ?? '').split(/,? and |, /).map((k) => k.trim()).filter(Boolean);
    const count = tok[7] ?? tok[8];
    if (colors && kws.every((k) => (KNOWN_KEYWORDS as readonly string[]).includes(k)) && (!count || countSpecOk(count)) && (tok[1] !== 'X' || tok[8])) {
      return [{ kind: 'token', n: tok[1] === 'X' ? 1 : num(tok[1]), power: Number(tok[2]), toughness: Number(tok[3]), colors, name: tok[5].trim(), keywords: kws as Keyword[], ...(count && { count }) }];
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
  if ((m = new RegExp(`^Add ${NUM_RE} mana in any combination of colors$`).exec(s))) return [{ kind: 'addMana', color: 'W', n: num(m[1]), choice: ['W', 'U', 'B', 'R', 'G'] }];
  if ((m = new RegExp(`^Add ${NUM_RE} mana of any (?:one )?color$`).exec(s))) return [{ kind: 'addMana', color: 'W', n: num(m[1]), choice: ['W', 'U', 'B', 'R', 'G'] }];
  // Ricerche con filtro.
  if ((m = /^Search your library for (?:a|an) (basic )?([A-Z][a-z]+|artifact|creature|enchantment|land|instant|sorcery|planeswalker|legendary|permanent) card(?: with mana value (X|\d+) or less)?, (?:reveal it, )?put it (into your hand|onto the battlefield)( tapped)?, then shuffle$/.exec(s))) {
    return [{ kind: 'tutor', top: false, filter: `${m[1] ?? ''}${m[2]}`, dest: m[4] === 'into your hand' ? 'hand' : 'battlefield', tapped: !!m[5], ...(m[3] && { maxMv: m[3] === 'X' ? X_N : Number(m[3]) }) }];
  }
  if ((m = /^Return target (creature|artifact|enchantment|permanent) card from your graveyard to the battlefield$/.exec(s))) return [{ kind: 'raiseDead', filter: m[1] as 'creature', dest: 'battlefield' }];
  if ((m = /^Return target (creature|artifact|enchantment|permanent) card with mana value (X|\d+) or less from your graveyard to the battlefield$/.exec(s))) return [{ kind: 'raiseDead', filter: m[1] as 'creature', dest: 'battlefield', maxCmc: m[2] === 'X' ? X_N : Number(m[2]) }];
  if (/^That creature is an? [a-z ]*[A-Z][a-z]+ in addition to its other (?:colors and )?types$/.test(s)) return [];
  // Distruzioni con filtro.
  if ((m = /^(Destroy|Exile) all (.+?)s( with power \d+ or (?:greater|less))?$/.exec(s))) {
    const f = `${m[2]}${m[3] ?? ''}`;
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
  const qt = new RegExp(`^Create (${NUM_RE.slice(1, -1)}) (\\d+)/(\\d+) ([a-z ,]+?) ((?:[A-Z][a-z]+ ?)+) (?:artifact )?creature tokens? with (?:([a-z ,]+?) and )?"(.+)"$`).exec(s)
    ?? new RegExp(`^Create (a) () ?()([a-z ,]+?) ((?:[A-Z][a-z]+ ?)+) creature token with (?:([a-z ,]+?) and )?"(.+)"$`).exec(s);
  if (qt) {
    const colors = tokenColors(qt[4]);
    const kws = (qt[6] ?? '').split(/,? and |, /).map((k) => k.trim()).filter(Boolean);
    const inner = qt[7].replace(/\bthis token\b/gi, 'This creature');
    const probe = scriptFor({ id: `tok:${inner}`, name: 'Pedina', manaCost: '', cmc: 0, colors: [], colorIdentity: [], keywords: [], layout: 'token', legality: 'legal', firstReleased: '', typeLine: 'Token Creature', oracleText: inner } as Card);
    if (colors && probe.fullySupported && kws.every((k) => (KNOWN_KEYWORDS as readonly string[]).includes(k))) {
      return [{ kind: 'token', n: num(qt[1]), power: Number(qt[2] || 0), toughness: Number(qt[3] || 0), colors, name: qt[5].trim(), keywords: kws as Keyword[], text: inner }];
    }
  }
  return CUSTOM_LINES[s];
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
  const l = line.replace(/\.$/, '').replace(/^Enchanted creature/, 'Equipped creature');
  if (/^Equipped creature can't attack or block(?:, and its activated abilities can't be activated)?$/.test(l)) return { power: 0, toughness: 0, keywords: [], cantAttackOrBlock: true };
  if (/^Equipped creature can't block$/.test(l)) return { power: 0, toughness: 0, keywords: [], cantBlock: true };
  if (/^You control enchanted (?:creature|permanent|artifact|land)$/.test(l)) return { power: 0, toughness: 0, keywords: [], control: true };
  if (/^Equipped creature can't be blocked$/.test(l)) return { power: 0, toughness: 0, keywords: [], unblockable: true };
  if (/^Equipped creature doesn't untap during its controller's untap step$/.test(l)) return { power: 0, toughness: 0, keywords: [], noUntap: true };
  let m = /^Equipped creature gets ([+-]\d+)\/([+-]\d+)(?: and has (.+))?$/.exec(l);
  if (m) {
    const kws = m[3] ? parseKeywordList(m[3]) : [];
    if (!kws) return undefined;
    return { power: Number(m[1]), toughness: Number(m[2]), keywords: kws };
  }
  m = /^Equipped creature has (.+)$/.exec(l);
  if (m) {
    const kws = parseKeywordList(m[1]);
    return kws ? { power: 0, toughness: 0, keywords: kws } : undefined;
  }
  return undefined;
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
  if ((tm = /^(Other )?([A-Z][a-z]+)(?: creatures)? you control (get|have) (.+)$/.exec(l)) && !/^(Other )?Creatures/.test(l)) {
    subtype = singular(tm[2]);
    l = `${tm[1] ?? ''}${tm[1] ? 'c' : 'C'}reatures you control ${tm[3]} ${tm[4]}`;
  }
  const a = parseAnthemBase(l);
  return a && { ...a, ...(chosenType && { chosenType }), ...(subtype && { subtype }) };
}

function parseAnthemBase(l: string): Anthem | undefined {
  const m = /^(Other )?[Cc]reatures you control get \+(\d+)\/\+(\d+)(?: and have (.+))?$/.exec(l) ?? /^(Other )?[Cc]reatures you control have (.+)$/.exec(l);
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
    if (l.startsWith('•') && out.length && /[Cc]hoose (one|two|three|one or both|one or more|any number) —|[Cc]hoose (two|three|four)\. You may choose the same mode more than once\.|Choose one\. If you control a commander as you cast ~, you may choose both instead\./.test(out[out.length - 1])) out[out.length - 1] += `\n${l}`;
    else if (/^\+ \{/.test(l) && out.length && /^Spree/.test(out[out.length - 1])) out[out.length - 1] += `\n${l}`;
    else out.push(l);
  }
  return out;
}

function parseKeywordList(s: string): Keyword[] | undefined {
  const parts = s.split(/,? and |, /).map((k) => k.trim().toLowerCase()).filter(Boolean);
  return parts.every((k) => (KNOWN_KEYWORDS as readonly string[]).includes(k)) ? (parts as Keyword[]) : undefined;
}

/** "{2}, {T}, Sacrifice ~: Draw a card." e "Equip {2}". */
function parseActivated(line: string): ActivatedAbility | undefined {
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
  for (const part of m[1].split(/,\s*/)) {
    const pt = part.trim();
    if (/^(?:\{(?:\d+|[WUBRGC]|[WUBRG]\/P|2\/[WUBRG]|[WUBRG]\/[WUBRG])\})+$/.test(pt)) ab.mana += pt;
    else if (pt === '{T}') ab.tap = true;
    else if (pt === 'Sacrifice ~') ab.sacrifice = true;
    else if ((rc = new RegExp(`^Remove ${NUM_RE} ([a-z]+) counters? from ~$`).exec(pt)) && rc[2] !== 'loyalty') ab.removeCounters = { name: rc[2], n: num(rc[1]) };
    else if (/^Sacrifice (?:a|an|another) (land|creature|artifact|enchantment|permanent|nonland permanent|[A-Z][a-z]+)$/.test(pt)) ab.sacCost = pt.replace(/^Sacrifice (?:a|an) /, '').replace(/^Sacrifice another /, 'another ');
    else if (/^Pay (\d+) life$/.test(pt)) ab.payLife = Number(/\d+/.exec(pt)![0]);
    else if (/^Pay (?:\{E\})+$/.test(pt)) ab.energy = (pt.length - 4) / 3;
    else if (/^Discard a card$/.test(pt)) ab.discard = 1;
    else return undefined;
  }
  let body = m[2];
  if (/ Activate only if seven or more cards are in your graveyard\.?$/.test(body)) {
    ab.threshold = true;
    body = body.replace(/ Activate only if seven or more cards are in your graveyard\.?$/, '');
  }
  if (/ Activate only once each turn\.$/.test(body)) {
    ab.oncePerTurn = true;
    body = body.replace(/ Activate only once each turn\.$/, '');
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
  [/^When(?:ever)? ~ enters(?: the battlefield)?, (.+)$/, ['etb']],
  [/^When(?:ever)? ~ dies, (.+)$/, ['dies']],
  [/^When ~ is put into a graveyard from the battlefield, (.+)$/, ['dies']],
  [/^When ~ becomes monstrous, (.+)$/, ['monstrous']],
  [/^When ~ exploits a creature, (.+)$/, ['exploits']],
  [/^At the beginning of (?:the upkeep of enchanted player|enchanted player's upkeep), (.+)$/, ['enchantedUpkeep']],
  [/^Whenever ~ attacks, (.+)$/, ['attacks']],
  [/^At the beginning of your upkeep, (.+)$/, ['upkeep']],
  [/^At the beginning of your end step, (.+)$/, ['endStep']],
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
  [/^Whenever (a|another) (nontoken )?creature (?:you control )?enters(?: the battlefield)?(?: under your control)?, (.+)$/, 'creatureEtb', (m) => ({ whose: 'you', other: m[1] === 'another', nontoken: !!m[2] })],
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
function parseEffects(text: string): Effect[] | undefined {
  // Prima prova la riga intera (alcune forme contengono più frasi), poi frase per frase.
  // "It deals/gets …" all'inizio è la carta stessa; "… counter on it" solo se non c'è un bersaglio a cui riferirsi.
  text = text.replace(/^[Ii]t (deals|gets|gains|explores|fights)\b/, '~ $1');
  if (!/\btarget\b/.test(text)) text = text.replace(/\b([Rr]eturn) it to (the battlefield|its owner's hand)/g, '$1 ~ to $2');
  if (!/\btarget\b/.test(text)) text = text.replace(/ counters? on it\b/g, (x) => x.replace(/it$/, '~'));
  const whole = parseEffectSentence(text);
  if (whole) return whole;
  const sentences = text.split(/(?<=\.)\s+/).filter(Boolean);
  const out: Effect[] = [];
  for (const s of sentences) {
    const hasTarget = out.some(effectNeedsTarget);
    let e: Effect[] | undefined;
    const it = /^(?:It|That creature) (gets|gains) (.+)$/.exec(s.replace(/\.$/, ''));
    if (it && hasTarget) {
      const inner = parseEffectSentence(`Target creature ${it[1]} ${it[2]}`);
      e = inner?.map((x) => (x.kind === 'pump' ? { ...x, same: true } : x));
    } else if (/^Untap (?:it|that creature)\.?$/.test(s) && hasTarget) e = [{ kind: 'untap', target: 'permanent', same: true }];
    else e = parseEffectSentence(s) ?? parseAnded(s) ?? parseThen(s);
    if (!e) return undefined;
    out.push(...e);
  }
  return out;
}

/** "Scry 1, then draw a card": due effetti uniti da ", then". */
function parseThen(s: string): Effect[] | undefined {
  const parts = s.replace(/\.$/, '').split(/, then /);
  if (parts.length < 2) return undefined;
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
function parseModal(raw: string): { head: string; modal: Modal; commanderBoth?: boolean; costs?: string[] } | undefined {
  const both = /^Choose one\. If you control a commander as you cast ~, you may choose both instead\.\n(.+)$/s.exec(raw);
  if (both) {
    const modes = both[1].split('\n').map((l) => parseEffects(l.replace(/^•\s*/, '')));
    if (!modes.every((x): x is Effect[] => !!x && x.length > 0)) return undefined;
    return { head: '', modal: { modes, choices: modalChoices('one or both', modes.length) }, commanderBoth: true };
  }
  const spree = /^Spree\n(.+)$/s.exec(raw);
  if (spree) {
    const lines = spree[1].split('\n').map((l) => new RegExp(`^\\+ (${COST}) — (.+)$`).exec(l));
    if (!lines.every(Boolean)) return undefined;
    const modes = lines.map((l) => parseEffects(l![2]));
    if (!modes.every((x): x is Effect[] => !!x && x.length > 0)) return undefined;
    return { head: '', modal: { modes, choices: modalChoices('any', modes.length) }, costs: lines.map((l) => l![1]) };
  }
  const rep = /^(.*?)[Cc]hoose (two|three|four)\. You may choose the same mode more than once\.\n(.+)$/s.exec(raw);
  const m = rep ?? /^(.*?)[Cc]hoose (one|two|three|one or both|one or more|any number) —\n(.+)$/s.exec(raw);
  if (!m) return undefined;
  const modes = m[3].split('\n').map((l) => parseEffects(l.replace(/^•\s*/, '')));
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
export function withX(effects: Effect[], x: number): Effect[] {
  return effects.map((e) => {
    let r = 'n' in e && e.n === X_N ? ({ ...e, n: x } as Effect) : e;
    if ('maxMv' in r && r.maxMv === X_N) r = { ...r, maxMv: x } as Effect;
    if ('maxCmc' in r && r.maxCmc === X_N) r = { ...r, maxCmc: x } as Effect;
    if (r.kind === 'destroyAllFilter') r = { ...r, x };
    return r;
  });
}

const usesX = (effects: Effect[]) => effects.some((e) => 'n' in e && e.n === X_N);

const cache = new WeakMap<Card, CardScript>();

export function scriptFor(card: Card): CardScript {
  const hit = cache.get(card);
  if (hit) return hit;
  const face = card.faces?.[0];
  const typeLine = frontTypeLine(card);
  const text = face ? face.oracleText : card.oracleText;
  const lines = mergeModes(normalizeText(card, text, face?.name));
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
    if (l0 === "~ can't block") { st.cantBlock = true; return; }
    if (l0 === "~ can't be blocked") { st.unblockable = true; return; }
    if (l0 === '~ attacks each combat if able') { st.mustAttack = true; return; }
    if (l0 === "~ doesn't untap during your untap step") { st.noUntap = true; return; }
    if (l0 === 'You may choose not to untap ~ during your untap step') return;
    if (l0 === 'You may look at the top card of your library any time') return;
    if (l0 === '~ can block only creatures with flying') { st.blockOnlyFlyers = true; return; }
    if ((sm = /^~ can't be blocked by creatures with power (\d+) or less$/.exec(l0))) { st.evadePowerAtMost = Number(sm[1]); return; }
    if (l0 === "~ can't be blocked by more than one creature") { st.maxBlockers = 1; return; }
    if ((sm = new RegExp(`^If ~ was kicked, it enters(?: the battlefield)? with ${NUM_RE} \\+1/\\+1 counters? on it$`).exec(l0)) && !isSpell) { st.kickedCounters = num(sm[1]); return; }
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
    if ((sm = /^(Instant and sorcery|Creature|Artifact|Enchantment|Noncreature|Instant|Sorcery|Legendary|Dragon|Elf|Goblin|Zombie|Wizard|Knight|Vampire|Angel|Merfolk|)\s?spells you cast cost \{(\d+)\} less to cast$/i.exec(l0))) {
      (st.costReduction ??= []).push({ kind: sm[1].toLowerCase() || 'spell', n: Number(sm[2]) });
      return;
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
    if ((sm = /^At the beginning of your upkeep, sacrifice ~ unless you pay ((?:\{(?:\d+|[WUBRGC]|[WUBRG]\/P|2\/[WUBRG]|[WUBRG]\/[WUBRG])\})+)$/.exec(l0))) { script.upkeepUnless = sm[1]; return; }
    if ((sm = /^Buyback ((?:\{(?:\d+|[WUBRGC]|[WUBRG]\/P|2\/[WUBRG]|[WUBRG]\/[WUBRG])\})+)$/.exec(l0))) { script.buyback = sm[1]; return; }
    if (l0 === 'Improvise') { script.improvise = true; return; }
    if (/^Exile ~$/.test(l0) && isSpell) { script.selfExile = true; return; }
    if ((sm = /^(Bushido|Toxic) (\d+)$/.exec(l0))) {
      if (sm[1] === 'Bushido') st.bushido = Number(sm[2]);
      else st.toxic = Number(sm[2]);
      return;
    }
    if ((sm = new RegExp(`^~ enters(?: the battlefield)? with ${NUM_RE} \\+1/\\+1 counters? on it$`).exec(l0))) {
      st.entersWithCounters = num(sm[1]);
      return;
    }
    // Costi alternativi e aggiuntivi.
    if ((sm = /^Flashback ((?:\{(?:\d+|[WUBRGC]|[WUBRG]\/P|2\/[WUBRG]|[WUBRG]\/[WUBRG])\})+)$/.exec(l0))) { script.flashback = sm[1]; return; }
    if ((sm = /^Kicker ((?:\{(?:\d+|[WUBRGC]|[WUBRG]\/P|2\/[WUBRG]|[WUBRG]\/[WUBRG])\})+)$/.exec(l0))) { script.kicker = sm[1]; return; }
    if (l0 === 'Convoke') { script.convoke = true; return; }
    if (l0 === 'Affinity for artifacts') { script.affinityArtifacts = true; return; }
    if (/^As an additional cost to cast ~, sacrifice a creature$/.test(l0)) { script.sacrificeCreature = true; return; }
    if ((sm = /^If ~ was kicked, (.+?)( instead)?$/.exec(l0)) && isSpell) {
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
      if (modal.costs) script.modeCosts = modal.costs;
      return;
    }
    if (modal && !isSpell) {
      const head = parseTrigger(`${modal.head} draw a card`);
      if (head) {
        for (const event of head.events) script.triggers.push({ event, effects: [], text: line, supported: true, modal: modal.modal });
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
      script.station = { creatureAt: at ? Number(at[1]) : 0 };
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
    const before = JSON.stringify([script.statics, script.equipBonus, script.spellEffects, script.entersTapped, script.enchant]);
    handleLine(raw);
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
  const allEffects = [...script.spellEffects, ...script.triggers.flatMap((t) => t.effects), ...script.activated.flatMap((a) => a.effects), ...(script.modes ?? []).flat(), ...(script.kickedEffects ?? [])];
  if (!script.hasX && (usesX(allEffects) || script.statics.entersWithCounters === X_N)) script.unsupported.push('X non pagata');
  if (script.hasX && (script.flashback || script.kicker)) script.unsupported.push('Costo con X e costo alternativo');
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
  return true;
}
