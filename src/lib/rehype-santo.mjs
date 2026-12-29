// Trasforma il Markdown del blog in HTML "da giornale":
// - paragrafo con una sola immagine  -> <figure> con didascalia (dal title dell'immagine)
// - paragrafo con più immagini       -> galleria
// - paragrafo con solo un link YouTube/Spotify -> riquadro che carica il player solo su clic
// - immagini lazy e leggere (copie WebP, vedi img.mjs) con larghezza e altezza, link esterni in nuova scheda
import { cdn, srcset, dimensioni } from './img.mjs';

const isWs = (n) => n.type === 'text' && !n.value.trim();
const isBr = (n) => n.type === 'element' && n.tagName === 'br';

function youtubeId(url) {
  const m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{6,})/);
  return m ? m[1] : null;
}

function alleggerisci(img, sizes = '(max-width: 760px) 100vw, 700px') {
  const src = String(img.properties.src || '');
  const set = srcset(src);
  const dim = dimensioni(src);
  // larghezza e altezza: il browser riserva lo spazio prima che la foto arrivi (niente salti di pagina)
  if (dim) { img.properties.width = dim.width; img.properties.height = dim.height; }
  img.properties.src = cdn(src, 1000);
  if (set) { img.properties.srcSet = set; img.properties.sizes = sizes; }
  img.properties.loading = 'lazy';
  img.properties.decoding = 'async';
}

function figureFor(img, sizes) {
  const title = img.properties.title;
  delete img.properties.title;
  const originale = String(img.properties.src || '');
  alleggerisci(img, sizes);
  // Foto cliccabile: apre la versione grande (senza JS apre l'immagine; con JS la galleria a schermo intero)
  const link = { type: 'element', tagName: 'a', properties: { className: ['zoom'], href: cdn(originale, 1800), dataDidascalia: title ? String(title) : undefined, ariaLabel: 'Ingrandisci la foto' }, children: [img] };
  const children = [link];
  if (title) children.push({ type: 'element', tagName: 'figcaption', properties: {}, children: [{ type: 'text', value: String(title) }] });
  return { type: 'element', tagName: 'figure', properties: {}, children };
}

const testo = (value) => ({ type: 'text', value });
const el = (tagName, properties, children = []) => ({ type: 'element', tagName, properties, children });

// Il player non si carica da solo: nella pagina c'è un riquadro, e YouTube o Spotify vengono contattati
// solo quando il lettore preme il pulsante (vedi PlayerSuClic.astro). Niente anteprima presa da YouTube:
// anche quella sarebbe una richiesta esterna. Senza JavaScript resta il link.
function riquadro({ servizio, tipo, src, url, azione, privacy }) {
  return el('div', { className: ['embed', `embed-${tipo}`], dataPlayer: tipo, dataSrc: src, dataPagefindIgnore: '' }, [
    el('p', { className: ['embed-servizio'] }, [testo(servizio)]),
    el('button', { type: 'button', className: ['embed-avvia'], hidden: true }, [testo(azione)]),
    el('p', { className: ['embed-nota'] }, [
      testo(`Premendo il pulsante si carica il player di ${servizio}, che può raccogliere dati e usare cookie (`),
      el('a', { href: privacy, target: '_blank', rel: ['noopener'] }, [testo(`privacy di ${servizio}`)]),
      testo('). '),
      el('a', { href: url, target: '_blank', rel: ['noopener'] }, [testo(`Apri su ${servizio}`)]),
    ]),
  ]);
}

function embedFor(url) {
  const yid = youtubeId(url);
  if (yid) {
    return riquadro({
      servizio: 'YouTube', tipo: 'video', url, azione: 'Guarda il video',
      src: `https://www.youtube-nocookie.com/embed/${yid}?autoplay=1`, privacy: 'https://policies.google.com/privacy',
    });
  }
  const sp = url.match(/open\.spotify\.com\/(artist|album|track|playlist)\/(\w+)/);
  if (sp) {
    return riquadro({
      servizio: 'Spotify', tipo: 'spotify', url, azione: 'Carica il player',
      src: `https://open.spotify.com/embed/${sp[1]}/${sp[2]}`, privacy: 'https://www.spotify.com/it/legal/privacy-policy/',
    });
  }
  return null;
}

function walk(node) {
  if (!node.children) return;
  node.children = node.children.map((child) => {
    if (child.type === 'element' && child.tagName === 'p') {
      const kids = child.children.filter((k) => !isWs(k) && !isBr(k));
      if (kids.length && kids.every((k) => k.type === 'element' && k.tagName === 'img')) {
        if (kids.length === 1) return figureFor(kids[0]);
        return { type: 'element', tagName: 'div', properties: { className: ['galleria'] }, children: kids.map((k) => figureFor(k, '(max-width: 760px) 50vw, 240px')) };
      }
      if (kids.length === 1 && kids[0].type === 'element' && kids[0].tagName === 'a') {
        const href = String(kids[0].properties.href || '');
        const txt = (kids[0].children[0] && kids[0].children[0].value) || '';
        if (txt.trim() === href) {
          const e = embedFor(href);
          if (e) return e;
        }
      }
    }
    if (child.type === 'element' && child.tagName === 'img') alleggerisci(child);
    if (child.type === 'element' && child.tagName === 'a') {
      const href = String(child.properties.href || '');
      if (/^https?:\/\//.test(href) && !href.includes('lamusicadelsanto.it')) {
        child.properties.target = '_blank';
        child.properties.rel = ['noopener'];
      }
    }
    walk(child);
    return child;
  });
}

export default function rehypeSanto() {
  return (tree) => walk(tree);
}
