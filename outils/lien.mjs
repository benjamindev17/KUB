/* Met une progression dans un lien : node outils/lien.mjs progression.json [adresse du jeu]
   Le fichier est la progression telle que le navigateur la garde (localStorage, clé « kub »). */
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const [, , fichier, adresse = 'https://benjamindev17.github.io/KUB/'] = process.argv;
if (!fichier) {
  console.error('Usage : node outils/lien.mjs progression.json [adresse du jeu]');
  process.exit(1);
}
const { rec, stat, tot, libre, vu, vus } = JSON.parse(readFileSync(fichier, 'utf8')),
  code = gzipSync(JSON.stringify({ rec, stat, tot, libre, vu, vus }), { level: 9 }).toString('base64url');
console.log(`${adresse}#sauvegarde=${code}`);
