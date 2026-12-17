// Immagini leggere.
// - In build (`astro build`): per ogni JPG/PNG di public/images si generano copie WebP
//   ridimensionate (vedi l'integrazione `varianti-immagini` in astro.config.mjs) e le pagine
//   le usano con srcset. Le copie stanno accanto all'originale: foto.jpg -> foto.w700.webp
// - Su Netlify (NETLIFY=true o IMG_CDN=1): Image CDN, come prima.
// - In locale con `npm run dev`: gli originali.
import fs from 'node:fs';
import path from 'node:path';

const LARGHEZZE = [400, 700, 1000, 1400, 1800];
const PUBLIC = path.resolve('public');

const suNetlify = () => process.env.NETLIFY === 'true' || process.env.IMG_CDN === '1';
// impostata dall'integrazione solo durante `astro build`
const conVarianti = () => process.env.IMG_VARIANTI === '1';

export function locale(src) {
  return typeof src === 'string' && (src.startsWith('/wp-content/') || src.startsWith('/images/'));
}
const convertibile = (src) => locale(src) && /\.(jpe?g|png)$/i.test(src);

// Larghezza e altezza dell'originale, lette dall'intestazione del file (JPEG o PNG), senza decodificarlo.
const cacheDim = new Map();
export function dimensioni(src) {
  if (!convertibile(src)) return null;
  if (cacheDim.has(src)) return cacheDim.get(src);
  let dim = null;
  try {
    const b = fs.readFileSync(path.join(PUBLIC, decodeURIComponent(src)));
    if (b[0] === 0x89 && b[1] === 0x50) dim = { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
    else if (b[0] === 0xff && b[1] === 0xd8) {
      let i = 2;
      while (i < b.length) {
        if (b[i] !== 0xff) { i++; continue; }
        const m = b[i + 1];
        if (m === 0xff) { i++; continue; } // byte di riempimento
        // marcatori SOF (escluse le tabelle DHT C4, JPG C8, DAC CC)
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
          dim = { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
          break;
        }
        i += 2 + b.readUInt16BE(i + 2);
      }
    }
  } catch { dim = null; }
  cacheDim.set(src, dim);
  return dim;
}

/** Larghezze delle copie WebP di un'immagine: quelle standard più piccole dell'originale, più l'originale. */
export function larghezzeVarianti(src) {
  const d = dimensioni(src);
  if (!d) return [];
  return [...LARGHEZZE.filter((w) => w < d.width), d.width];
}

export const nomeVariante = (src, w) => src.replace(/\.(jpe?g|png)$/i, `.w${w}.webp`);

export function cdn(src, w) {
  if (suNetlify() && locale(src)) return `/.netlify/images?url=${encodeURIComponent(src)}&w=${w}&fm=webp&q=72`;
  if (conVarianti()) {
    const ws = larghezzeVarianti(src);
    if (ws.length) return nomeVariante(src, ws.find((x) => x >= w) ?? ws.at(-1));
  }
  return src;
}

export function srcset(src, max = 1400) {
  if (suNetlify() && locale(src)) {
    return [400, 700, 1000, 1400].filter((w) => w <= max).map((w) => `${cdn(src, w)} ${w}w`).join(', ');
  }
  if (!conVarianti()) return undefined;
  const ws = larghezzeVarianti(src);
  if (!ws.length) return undefined;
  const entro = ws.filter((w) => w <= max);
  return (entro.length ? entro : [ws[0]]).map((w) => `${nomeVariante(src, w)} ${w}w`).join(', ');
}
