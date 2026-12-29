# La musica del Santo — sito Astro

Sito statico di lamusicadelsanto.it, migrato da WordPress (32 articoli, 2 pagine, 225 immagini, stessi indirizzi).

## Struttura
- `src/content/articoli/*.md` — un file per articolo (frontmatter + testo Markdown)
- `src/content/pagine/*.md` — pagine fisse (Chi sono, Privacy)
- `public/wp-content/uploads/` — immagini, stesso percorso di WordPress (i vecchi link continuano a funzionare)
- `src/styles/global.css` — tema "Biglietti" chiaro: ogni articolo è un biglietto (titoli Big Shoulders Display, testo Literata, titoletti Archivo, dettagli Courier Prime, colori da carta stampata d’epoca: terracotta, salvia, carta da zucchero, senape)
- `keystatic.config.ts` — editor visuale
- `_wp/migrate.py` — script di migrazione (riutilizzabile)
- `server/commenti/` — commenti in PHP + MySQL sul server (unico PHP del sito): vedi `server/commenti/LEGGIMI.md`
- `src/components/Newsletter.astro` — riquadro della newsletter in home e in fondo agli articoli: apre la pagina di iscrizione di Substack con l’email già scritta (indirizzo in `src/lib/site.ts`)

## Comandi
```
npm install
npm run dev      # sito su http://localhost:4321  —  editor su http://localhost:4321/keystatic
npm run build    # genera il sito in dist/
```

## Scrivere un articolo
- Dall'editor: `npm run dev` → /keystatic → Articoli → Nuovo. Salva il file in `src/content/articoli/`.
- A mano: copia un file `.md` esistente e cambia frontmatter e testo.
- `draft: true` nel frontmatter = bozza, non viene pubblicata.
- Immagine con didascalia: `![testo alternativo](/percorso.jpg "Didascalia")`
- Più immagini nello stesso paragrafo (una per riga) = galleria.
- Un link YouTube o Spotify da solo su una riga = player incorporato.
- «Da ascoltare» (facoltativo): un disco consigliato accanto all'articolo. Nell'editor è il gruppo «Da ascoltare»; a mano:
  ```
  ascolto:
    titolo: 'Monkey Grip (1974)'
    nota: 'Il primo album solista di un Rolling Stone.'
    link: 'https://open.spotify.com/…'
  ```
  Se manca il titolo il riquadro non compare.

## Messa online (una volta sola)
1. Crea un repository GitHub (es. `lamusicadelsanto`) e carica questa cartella.
2. Collega il repository a Netlify o Cloudflare Pages: build `npm run build`, cartella `dist`.
3. Verifica l'anteprima, poi sposta il dominio lamusicadelsanto.it sul nuovo hosting.
4. (Facoltativo) Editor online: in `keystatic.config.ts` passa a `storage: { kind: 'github', repo: 'UTENTE/lamusicadelsanto' }` e aggiungi l'adapter del tuo hosting.

`public/_redirects` gestisce /feed/ → /rss.xml e i vecchi indirizzi /category/...
