# Documenti di dominio

Come le skill di sviluppo devono usare la documentazione di dominio quando esplorano il codice.
Contesto singolo: un solo `CONTEXT.md` e una sola cartella `docs/adr/`, nella radice del repository.

## Prima di esplorare, leggi

- **`CONTEXT.md`**: il glossario del progetto
- **`docs/adr/`**: le decisioni che riguardano la parte su cui stai per lavorare

Se non esistono, **prosegui senza segnalarlo** e senza proporre di crearli. Li crea `/domain-modeling`
(anche tramite `/grill-with-docs` e `/improve-codebase-architecture`) quando un termine o una decisione viene davvero definito.

Le regole di redazione restano in `redazione/WORKFLOW.md` e `redazione/guida-stile.md`: non copiarle qui né in `CONTEXT.md`.

## Usa il vocabolario del glossario

Quando nomini un concetto di dominio (titolo di una issue, proposta di refactoring, ipotesi, nome di un test),
usa il termine definito in `CONTEXT.md`, non i sinonimi che il glossario esclude.

Se il concetto manca dal glossario, o stai inventando un termine che il progetto non usa (ripensaci)
o c'è una lacuna vera (annotala per `/domain-modeling`).

## Segnala i conflitti con gli ADR

Se la tua proposta contraddice un ADR, dillo apertamente invece di ignorarlo:

> _Contraddice ADR-0007 (titolo), ma vale la pena riaprirlo perché…_
