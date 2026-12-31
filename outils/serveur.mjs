/* Le jeu sur ton ordinateur : node outils/serveur.mjs [dossier] [port]. Rien à fabriquer, une page rechargée suffit. */
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

export function sert(dossier, port = 0) {
  const racine = resolve(dossier),
    serveur = createServer((demande, reponse) => {
      let chemin = join(racine, normalize(decodeURIComponent(new URL(demande.url, 'http://x').pathname)));
      const stat = f => statSync(f, { throwIfNoEntry: false });
      if (stat(chemin)?.isDirectory()) chemin = join(chemin, 'index.html');
      if (!chemin.startsWith(racine) || !stat(chemin)) return reponse.writeHead(404).end();
      reponse.writeHead(200, {
        'Content-Type': TYPES[extname(chemin)] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      createReadStream(chemin).pipe(reponse);
    });
  return new Promise(pret => serveur.listen(port, () => pret({ serveur, port: serveur.address().port })));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , dossier = fileURLToPath(new URL('..', import.meta.url)), voulu = 8080] = process.argv,
    { port } = await sert(dossier, +voulu);
  console.log(`KUB : http://localhost:${port}/`);
}
