# Meccaniche

Ogni file qui dentro è una meccanica del gioco (macinare, segnalini, pedine…) con tutto quello
che le serve nello stesso posto:

- **le frasi** che la riconoscono (`defineSentence`), sul testo già normalizzato: senza punto
  finale, con `~` al posto del nome della carta;
- **gli effetti** che esegue (`defineEffect`), con i campi che usa scritti nel tipo;
- **le scelte** del giocatore che tornano all'effetto (`pick`, per le scelte `opt` con `why` = id).

Gli effetti con parametri si scrivono con `defineTypedEffect<P>`: `P` dà un nome e un tipo a
ogni parametro (`{ count: number; until: 'turn' | 'next' }` invece di `n`/`m`/`s`). Le frasi
costruiscono l'effetto con `effetto.make({ … })` e `resolve` riceve i parametri già letti in `p`.
`encode`/`decode` traducono da e verso i campi grezzi del copione: `encode` deve scrivere gli
stessi campi nello stesso ordine di prima, così l'impronta delle carte non cambia. Gli effetti
senza parametri (solo `target`, o niente) restano con `defineEffect`.
Se l'unico parametro è un numero, `defineCountEffect({ id, fallback, resolve })` dà già
`{ count }` (salvato in `n`, con `fallback` quando manca).

Per aggiungere una meccanica: crea `nome.ts`, importalo in `index.ts`, aggiungi i test in
`packages/engine/test/nome.test.ts`, scritti con la base comune `test/harness.ts` (`table()`,
`cardTest()`, carte finte con `card()`/`creature()`, carte vere da `test/test-cards.ts`).

Per spostare qui una meccanica che oggi sta in abilities.ts/game.ts senza cambiare nulla:
tieni gli stessi id e gli stessi campi, togli le righe vecchie e controlla nel workflow
"Copertura carte" che `CARTE LETTE IN MODO DIVERSO` sia 0.

Le frasi delle meccaniche si provano prima di tutte le altre: non devono accettare forme che
una regola generale già gestisce meglio (per esempio "You may …", che diventa un effetto
facoltativo `may`). Il confronto in CI lo segnala con le carte lette in modo diverso.

Moduli presenti:

- `mill.ts` — Macinare (la macina vera e propria è `millCards` in game.ts);
- `tokens.ts` — Pedine: `makeToken`, `tokenCopy`, `cardTokens`, `createTreasure`,
  `createArtifactToken`. Ognuna applica da sola i raddoppi (Doubling Season, Ojer Taq…) e
  restituisce tutte le pedine create: non serve, e non si deve, moltiplicare fuori.
- `counters.ts` — Segnalini: `addPlusCounters` (con Hardened Scales, Doubling Season,
  Innkeeper's Talent…) per ogni segnalino +1/+1 messo, `addCounters` per gli altri tipi.
  Eccezione: `enterBattlefield` somma prima i segnalini con cui il permanente entra e poi
  applica le sostituzioni una volta sola sul totale.
  Qui anche `proliferate`, spostare, distribuire (uno alla volta) e togliere segnalini.
- `graveyard.ts` — Cimitero: riprendere in mano, rimettere in cima o sul campo, esiliare e
  rimescolare cimiteri; `takeFromGraveyard` toglie una carta dal cimitero in cui si trova.
  Le scelte con `why` del tipo `grave16:0` arrivano al `pick` dell'effetto `grave16`.
- `life.ts` — Vita: `gainLife` (anche per il legame vitale) e `loseLife` sono le sole funzioni
  che cambiano la vita per un effetto; il danno passa da `dealDamage`, i costi in vita si pagano
  dove servono.
- `draw.ts` — Pescare e scartare: `drawCards` (Narset, pescate in più, Dragare, grimorio
  vuoto), `discardObj` (Follia, inneschi "whenever you discard") e `discardCards` (l'umano
  sceglie, l'IA scarta le meno utili) sono le sole strade tra grimorio, mano e cimitero per
  pescare e scartare. Qui anche ruote (Wheel of Fortune, Windfall), frugare e tramare.
- `removal.ts` — Rimozione: effetti che distruggono, esiliano o fanno tornare in mano permanenti
  e magie. Le primitive restano in game.ts: `destroy` (indistruttibile, rigenerazione, armatura
  umbra) e `removePermanent` (con le sostituzioni "exile it instead").
- `damage.ts` — Danno: chi infligge quanto danno a chi (giocatori, permanenti, "each …",
  danno pari alla forza). Il danno vero e proprio passa sempre da `dealDamage` in game.ts;
  `fight` è l'unica strada per lottare (con tocco letale).
- `tapping.ts` — TAPpare e STAPpare con un effetto (non come costo); `untapWhere` STAPpa i
  permanenti di un giocatore che rispettano una condizione.
- `pump.ts` — Potenziare fino a fine turno (+X/+Y, abilità guadagnate o perse, "can't be
  blocked"): ogni bonus passa da `addTemp` in game.ts.
- `library.ts` — Grimorio: guardare le prime carte e prenderne alcune, cercare copie con lo
  stesso nome, rimettere un permanente in cima (`putOnTop`).
- `control.ts` — Controllo: `takeControl` (per sempre), "fino a fine turno" tramite
  `threaten21` in game.ts, dare e restituire il controllo.
- `sacrifice.ts` — Sacrificare i propri permanenti come effetto, editti e sacrifici rimandati
  (fine combattimento, fine turno). Il sacrificio passa sempre da `sacrifice` in game.ts.
- `mana.ts` — Mana prodotto da un effetto (rituali, Mana Drain, Lotus Petal); `addMana`
  aggiunge mana alla riserva. Le abilità di mana restano in `src/mana.ts`.
- `blink.ts` — Esiliare e far tornare (`flickerPerm`, `exileUntilEnd`) e fuori fase
  (`phaseOut`: con quello che è attaccato, ed esce dal combattimento).
- `impulse.ts` — Pescata impulsiva: `exileToPlay` esilia carte che si possono giocare
  in questo turno, fino alla fine del prossimo o finché restano esiliate.
- `protection.ts` — Protezione fino a fine turno (da un colore scelto o scritto, da tutto).
- `goad.ts` — Provocare: `goad` è l'unico modo di provocare una creatura.
- `regenerate.ts` — Scudi di rigenerazione (`addRegenShield`) e "can't be regenerated".
- `copies.ts` — Copiare magie (`copySpell`, `copyStackItem`) e abilità in pila, cambiare
  bersaglio a una magia.
- `rules.ts` — Regole statiche generali: danno in più (Torbran), sconti a magie e abilità, magie
  gratis (Omniscience), cascata concessa, mana che non si svuota, limiti agli attacchi, macinare
  di più. Le righe si leggono in `fallback27` (abilities.ts) e finiscono in `x11`.
- `group.ts` — Effetti su un gruppo descritto a parole ("creatures target player controls",
  "creatures you control with power 2 or less"): +N/+M, abilità, danno, STAPpare.
- `become-copy.ts` — Diventare una copia o un'altra creatura, per sempre o fino a fine turno:
  `becomeCard` è l'unica strada e rimette tutto a posto da sola.

- `transform.ts` — "As ~ transforms into ~, …": effetti che succedono mentre un permanente si trasforma
  (Sephiroth), senza passare dalla pila.
- `reveal.ts` — Carte rivelate, mostrate dall'interfaccia in una finestra: chi rivela passa le carte a `log`
  (quarto argomento) o a `reveal`; una rete confronta grimori e mani per gli effetti che non lo fanno.
- `turn-log.ts` — Registro degli eventi del turno (`note`, `notePerm`): chi ha lanciato, perso, scartato,
  inflitto cosa. Da qui leggono gli inneschi generali (`log28`, `head28`), le condizioni (`cond28`) e i
  conteggi (`number28`). Un evento nuovo si annota una volta e poi si legge a parole in questi tre punti.
- `restrict.ts` — Chi non può attaccare o bloccare, colori fissati, abilità perse, danno che non si
  previene, abilità concesse alle magie ("Creature spells you cast have convoke").
- `extra-costs.ts` — Riscatto, potenziamento, intreccio e flashback pagati senza mana; mantenimento
  cumulativo ed eco con un costo qualsiasi.
- `instead.ts` — "Se C, B invece" sullo stesso bersaglio, scambi di controllo, airbend, segnalini sulle
  pedine appena create.

**Due letture (ondata 28).** `scriptFor` legge prima con le regole consolidate; solo se restano righe
scoperte rilegge con quelle dell'ondata 28 (`W28`) e tiene il risultato migliore. Così una regola nuova
non cambia le carte già gestite. `REJECT28` e `odd28` scartano le letture che sembrano buone ma non lo sono.

**Terza lettura (ondata 29).** I moduli `w29-*.ts` registrano le loro regole con le funzioni in fondo a
`registry.ts`: frasi (`defineSentence29`, `defineWhole`), condizioni (`defineCond`), numeri (`defineCount`), costi
(`defineCost`), teste d'innesco (`defineHead`), righe (`defineLine`), riscritture (`defineRewrite`), filtri
(`defineFilter`). Valgono solo se le prime due letture lasciano righe scoperte. Ogni regola appartiene a un'area
(magie `spells`, inneschi `triggers`, attivate `activated`, statiche `statics`; vedi `w29-reg-*.ts`): una carta si
legge prima con le regole della sua area, poi con tutte. `DOUBT29` in abilities.ts elenca le carte che si
leggerebbero solo in parte: restano scoperte apposta.

**Quarta lettura (ondata 30).** Solo per le carte che le prime tre lasciano scoperte, quindi non cambia quelle già
gestite. I moduli `w30-<gruppo>*.ts` importano le stesse funzioni `define…` da `w30-reg-<gruppo>.ts` (gruppi: `trigself`,
`trigother`, `spelltarget`, `spellrest`, `statics`, `activated`; `groupOf30` in abilities.ts dice il gruppo di una carta).
Le loro regole si provano PRIMA delle vecchie, dapprima con il solo gruppo della carta e poi con tutti. In abilities.ts i
rami nuovi vanno sotto `groupOn30('…')`. `defineCleared30('Nome')` riapre una carta esclusa apposta (`DOUBT29`, `REJECT…`):
va usato solo dopo aver controllato la lettura. Molte carte dell'ondata 30 sono scritte per nome.

**Quinta lettura (ondata 31).** Come la quarta, ma con in più, e per prime, le regole dei moduli `w31-*.ts`, che importano
le `define…` da `w31-reg-<gruppo>.ts`. Vale solo per le carte che le prime quattro lasciano scoperte. In codice comune i
rami di lettura nuovi vanno sotto `groupOn31('…')`/`wave31()`; i testi letti a partita in corso si leggono con `with31`.
Quasi tutte le carte sono scritte per nome con le librerie a passi (`K`, `S`, `R` in `w30-trigother-lib.ts`).

**Ondata 32.** Le ultime carte dal testo unico, tutte scritte per nome nella quinta lettura: `w32-a*.ts` (giocare carte altrui,
controllare un giocatore), `w32-b*.ts` (attacchi e blocchi decisi da altri, bande, danno diviso), `w32-c*.ts` (mana e costi),
`w32-d*.ts` (copie, nomi, testi cambiati, Attrazioni), `w32-e*.ts` (congiure, nella zona di comando), `w32-f*.ts` (altre bandite:
ante, sotto-partita di Shahrazad…). I file `*-hook.ts`, `w32-e-ganci.ts` e `w32-f-canale.ts` sono gli agganci chiamati da game.ts:
non importano il motore, altrimenti cambia l'ordine di caricamento dei moduli. I fogli di adesivi restano fuori apposta.

**Regola delle leggende.** `legend-rule.ts`, chiamata da `checkStateBased`: resta il permanente più "carico".

Le regole generali come quelle di `group.ts` si registrano con `defineLastSentence`: si provano
solo quando nessun'altra ha riconosciuto la frase, così le carte già lette non cambiano.
Se una riga dice con altre parole qualcosa che il motore sa già fare, basta una riscrittura in
`candidates27` (abilities.ts): vale solo se la riga nuova si legge tutta.

`registry.ts` non importa nulla del motore; `text.ts` (fuori da qui) tiene numeri e parole
comuni a tutte le frasi.
