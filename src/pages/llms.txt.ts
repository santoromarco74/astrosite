// /llms.txt: indice del sito in Markdown per gli assistenti IA (proposta llmstxt.org).
// Si rigenera a ogni build dagli articoli pubblicati.
import { getArticoli, SITE, SEZIONI, nomeCategoria, url } from '../lib/site';
import categorie from '../data/categorie.json';

export async function GET() {
  const articoli = await getArticoli();
  const righe = [
    `# ${SITE.name}`,
    '',
    `> ${SITE.tagline}. Blog italiano di ${SITE.author} su storia della musica: anniversari di dischi e artisti, storie dietro le canzoni, film e musical.`,
    '',
    '## Sezioni',
    ...SEZIONI.filter((s) => articoli.some((a) => a.data.categories.includes(s))).map((s) => {
      const d = (categorie as Record<string, { description: string }>)[s]?.description;
      return `- [${nomeCategoria(s)}](${SITE.url}/${s}/)${d ? `: ${d}` : ''}`;
    }),
    `- [Chi sono](${SITE.url}/chi-sono/): l'autore del blog`,
    '',
    '## Articoli',
    ...articoli.map((a) => `- [${a.data.title}](${SITE.url}${url(a)})${a.data.description ? `: ${a.data.description}` : ''}`),
    '',
    '## Altro',
    `- [Feed RSS](${SITE.url}/rss.xml)`,
    '',
  ];
  return new Response(righe.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
