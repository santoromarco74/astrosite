// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import keystatic from '@keystatic/astro';
import rehypeSanto from './src/lib/rehype-santo.mjs';
import { variantiImmagini } from './src/lib/varianti-immagini.mjs';

// Keystatic (l'editor su /keystatic) gira in locale con `npm run dev`.
// Per usarlo anche online serve un adapter (Netlify/Cloudflare) + storage GitHub: vedi README.
const k = keystatic();
const keystaticSoloDev = {
  name: 'keystatic-solo-dev',
  hooks: {
    'astro:config:setup': (opts) => { if (opts.command === 'dev') return k.hooks['astro:config:setup'](opts); },
  },
};

export default defineConfig({
  site: 'https://lamusicadelsanto.it',
  trailingSlash: 'ignore', // 'always' blocca le rotte di Keystatic; gli URL restano /slug/
  // CSS dentro la pagina (circa 7 KB compressi): una richiesta in meno prima che compaia qualcosa
  build: { format: 'directory', inlineStylesheets: 'always' },
  // nella sitemap solo articoli, sezioni e pagine: fuori tag, ricerca e 404 (vedi noindex in Base.astro)
  integrations: [variantiImmagini(), react(), sitemap({ filter: (page) => !/\/(tag|cerca|404)\//.test(page) }), keystaticSoloDev],
  markdown: { rehypePlugins: [rehypeSanto] },
});
