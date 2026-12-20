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

`registry.ts` non importa nulla del motore; `text.ts` (fuori da qui) tiene numeri e parole
comuni a tutte le frasi.
