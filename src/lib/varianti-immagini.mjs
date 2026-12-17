// Integrazione Astro: durante `astro build` crea le copie WebP ridimensionate delle foto
// (public/images/... -> dist/images/.../foto.w700.webp). Le pagine le usano tramite img.mjs.
// Le copie sono deterministiche: se la foto non cambia, il file è identico e il deploy non lo ricarica.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { larghezzeVarianti, nomeVariante } from './img.mjs';

const CARTELLE = ['images', 'wp-content'];

function elenca(dir, base = dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) elenca(p, base, out);
    else if (/\.(jpe?g|png)$/i.test(f.name)) out.push('/' + path.relative(base, p).split(path.sep).join('/'));
  }
  return out;
}

export function variantiImmagini() {
  return {
    name: 'varianti-immagini',
    hooks: {
      'astro:config:setup': ({ command }) => {
        if (command === 'build' && process.env.NETLIFY !== 'true' && process.env.IMG_CDN !== '1') process.env.IMG_VARIANTI = '1';
      },
      'astro:build:done': async ({ dir, logger }) => {
        if (process.env.IMG_VARIANTI !== '1') return;
        const pub = path.resolve('public');
        const out = fileURLToPath(dir);
        const foto = CARTELLE.flatMap((c) => elenca(path.join(pub, c), pub));
        const lavori = foto.flatMap((src) => larghezzeVarianti(src).map((w) => ({ src, w })));
        let fatte = 0;
        const t0 = Date.now();
        // poche alla volta: il runner di GitHub ha 2-4 core
        const coda = [...lavori];
        await Promise.all(Array.from({ length: 4 }, async () => {
          for (let l = coda.shift(); l; l = coda.shift()) {
            const dest = path.join(out, nomeVariante(l.src, l.w));
            fs.mkdirSync(path.dirname(dest), { recursive: true });
            await sharp(path.join(pub, l.src)).rotate().resize({ width: l.w, withoutEnlargement: true })
              .webp({ quality: 72, effort: 4 }).toFile(dest);
            fatte++;
          }
        }));
        logger.info(`${fatte} copie WebP da ${foto.length} foto in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
      },
    },
  };
}
