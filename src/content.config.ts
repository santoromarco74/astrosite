import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const disco = z.object({ titolo: z.string().nullish(), nota: z.string().nullish(), link: z.string().nullish() });

const articoli = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/articoli' }),
  schema: z.object({
    title: z.string(),
    // titolo per Google (tag <title>), se `title` supera i 60 caratteri; in pagina resta `title`
    seoTitle: z.string().max(60, 'seoTitle: al massimo 60 caratteri').optional(),
    headline: z.string().optional(),
    description: z.string().default(''),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    categories: z.array(z.string()).default([]),
    tags: z.array(z.string()).default([]),
    cover: z.string().optional(),
    // punto della copertina da tenere in vista quando viene ritagliata (il «fuoco» del Fotografo), es. '50% 30%'
    coverFuoco: z.string().regex(/^(\d{1,3}% \d{1,3}%)?$/, 'Formato: "50% 30%"').optional(),
    // versione verticale della copertina: la home la usa su desktop, dove il riquadro è alto e stretto
    coverVerticale: z.string().optional(),
    coverAlt: z.string().optional(),
    coverCredit: z.string().optional(),
    // «Da ascoltare»: un disco, oppure un elenco di dischi (un riquadro per ciascuno)
    ascolto: z.union([disco, z.array(disco)]).nullish(),
    draft: z.boolean().default(false),
    wpId: z.number().optional(),
  }),
});

const pagine = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/pagine' }),
  schema: z.object({ title: z.string(), description: z.string().optional(), updated: z.coerce.date().optional() }),
});

export const collections = { articoli, pagine };
