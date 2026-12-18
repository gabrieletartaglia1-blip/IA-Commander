# Meccaniche

Ogni file qui dentro è una meccanica del gioco (macinare, segnalini, pedine…) con tutto quello
che le serve nello stesso posto:

- **le frasi** che la riconoscono (`defineSentence`), sul testo già normalizzato: senza punto
  finale, con `~` al posto del nome della carta;
- **gli effetti** che esegue (`defineEffect`), con i campi che usa scritti nel tipo;
- **le scelte** del giocatore che tornano all'effetto (`pick`, per le scelte `opt` con `why` = id).

Per aggiungere una meccanica: crea `nome.ts`, importalo in `index.ts`, aggiungi i test in
`packages/engine/test/nome.test.ts`.

Per spostare qui una meccanica che oggi sta in abilities.ts/game.ts senza cambiare nulla:
tieni gli stessi id e gli stessi campi, togli le righe vecchie e controlla nel workflow
"Copertura carte" che `CARTE LETTE IN MODO DIVERSO` sia 0.

`registry.ts` non importa nulla del motore; `text.ts` (fuori da qui) tiene numeri e parole
comuni a tutte le frasi.
