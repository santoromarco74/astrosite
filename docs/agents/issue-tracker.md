# Issue tracker: GitHub

Le issue e le specifiche di questo repository stanno nelle GitHub Issues di `santoromarco74/astrosite`.
Il repository è **pubblico**: non scrivere nelle issue credenziali, dati personali o altro materiale riservato.

Usa `gh api` (REST) per tutte le operazioni: nelle sessioni cloud di Claude Code `gh issue` e `gh pr`
sono rifiutati, mentre `gh api` funziona sia lì sia in locale. Dentro il clone, `gh` sostituisce da solo
`{owner}` e `{repo}`; `<n>` è il numero della issue.

## Convenzioni

- **Creare**: `gh api repos/{owner}/{repo}/issues -f title="..." -F body=@<file>` (il testo lungo in un file); etichette con `-f 'labels[]=...'`
- **Leggere**: `gh api repos/{owner}/{repo}/issues/<n>` (etichette comprese) e `gh api 'repos/{owner}/{repo}/issues/<n>/comments?per_page=100'`
- **Elencare**: `gh api 'repos/{owner}/{repo}/issues?state=open&per_page=100' --jq '.[] | select(.pull_request | not) | {number, title, body, labels: [.labels[].name]}'`; filtra con `&labels=...`. Il `select` serve perché questo endpoint restituisce anche le pull request. Oltre i 100 risultati, aggiungi `&page=2` e così via.
- **Commentare**: `gh api repos/{owner}/{repo}/issues/<n>/comments -F body=@<file>`
- **Aggiungere un'etichetta**: `gh api repos/{owner}/{repo}/issues/<n>/labels -f 'labels[]=...'`
- **Togliere un'etichetta**: `gh api -X DELETE repos/{owner}/{repo}/issues/<n>/labels/<etichetta>`
- **Chiudere**: `gh api -X PATCH repos/{owner}/{repo}/issues/<n> -f state=closed -f state_reason=completed` (`not_planned` per `wontfix`), dopo l'eventuale commento

## Pull request come richieste da smistare

**PRs as a request surface: no.** _(Metti `yes` se le PR esterne vanno trattate come richieste di funzionalità; `/triage` legge questo valore.)_

Con `yes`, le PR passano per le stesse etichette e gli stessi stati delle issue:

- **Leggere una PR**: `gh api repos/{owner}/{repo}/pulls/<n>`; per il diff aggiungi `-H 'Accept: application/vnd.github.diff'`
- **Elencare le PR esterne**: `gh api 'repos/{owner}/{repo}/pulls?state=open&per_page=100'`, tenendo solo quelle con `author_association` `CONTRIBUTOR`, `FIRST_TIME_CONTRIBUTOR`, `FIRST_TIMER` o `NONE`
- **Commentare, etichettare, chiudere**: gli stessi comandi delle issue

Issue e PR condividono la numerazione: `#42` può essere l'una o l'altra. Se `repos/{owner}/{repo}/issues/42` contiene il campo `pull_request`, è una PR.

## Quando una skill dice "publish to the issue tracker"

Crea una issue su GitHub.

## Quando una skill dice "fetch the relevant ticket"

Leggi la issue e i suoi commenti con i comandi qui sopra.

## Operazioni di wayfinding

Usate da `/wayfinder`. La **mappa** è una sola issue, con issue **figlie** come ticket.

- **Mappa**: una issue con etichetta `wayfinder:map`, che contiene le sezioni Notes / Decisions-so-far / Fog.
- **Ticket figlio**: issue collegata alla mappa come sub-issue: `gh api repos/{owner}/{repo}/issues/<mappa>/sub_issues -F sub_issue_id=<id>`. Se le sub-issue non sono disponibili, aggiungi il figlio a un elenco di attività nella mappa e scrivi `Part of #<mappa>` in cima al figlio. Etichette: `wayfinder:<tipo>` (`research`/`prototype`/`grilling`/`task`).
- **Blocchi**: dipendenze native di GitHub: `gh api repos/{owner}/{repo}/issues/<figlio>/dependencies/blocked_by -F issue_id=<id>`. Se non sono disponibili, scrivi `Blocked by: #<n>, #<n>` in cima al figlio. Un ticket è sbloccato quando tutte le issue che lo bloccano sono chiuse.
- **Id**: nei due comandi qui sopra `<id>` è l'id numerico di database (`gh api repos/{owner}/{repo}/issues/<n> --jq .id`), non il numero della issue né il `node_id`.
- **Frontiera**: elenca le figlie aperte della mappa, scarta quelle con blocchi aperti (`issue_dependencies_summary.blocked_by > 0`, o una issue aperta nella riga `Blocked by`) o già assegnate; vince la prima nell'ordine della mappa.
- **Presa in carico**: assegna la issue a chi guida il lavoro, con `gh api repos/{owner}/{repo}/issues/<n>/assignees -f 'assignees[]=<login>'`. È la prima scrittura della sessione.
- **Risoluzione**: commenta con la risposta, chiudi la issue, poi aggiungi a Decisions-so-far nella mappa una riga con sintesi e link.
