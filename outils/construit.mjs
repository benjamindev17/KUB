/* Fabrique ce qui part en ligne.

     node outils/construit.mjs <environnement> <dossier>      environnement : production ou staging

   Le code n'est pas transformé : il est copié tel quel, et chaque fichier est appelé avec sa version (?v=…).
   Ainsi une mise à jour arrive tout de suite chez tout le monde, et une image qui n'a pas changé n'est pas rechargée. */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = fileURLToPath(new URL('..', import.meta.url));
const EN_LIGNE = ['index.html', 'manifest.webmanifest', 'service.js', 'assets', 'src', 'styles'];

const [, , environnement, sortie] = process.argv;
if (!['production', 'staging'].includes(environnement) || !sortie) {
  console.error('Usage : node outils/construit.mjs <production|staging> <dossier>');
  process.exit(1);
}

const version = execFileSync('git', ['-C', RACINE, 'rev-parse', '--short=8', 'HEAD'], { encoding: 'utf8' }).trim();
const site = resolve(sortie);
const lis = chemin => readFileSync(join(site, chemin), 'utf8');
const ecris = (chemin, texte) => writeFileSync(join(site, chemin), texte);
const fichiers = (dossier, fin) =>
  readdirSync(join(site, dossier), { recursive: true })
    .filter(f => f.endsWith(fin))
    .map(f => join(dossier, f).replaceAll('\\', '/'))
    .sort();

/* 1. Une copie neuve. */
rmSync(site, { recursive: true, force: true });
mkdirSync(site, { recursive: true });
for (const quoi of EN_LIGNE) cpSync(join(RACINE, quoi), join(site, quoi), { recursive: true });

/* 2. L'empreinte de chaque image, tirée de son contenu. */
const empreintes = {};
for (const image of fichiers('assets/images', '.webp'))
  empreintes[relative('assets/images', image)] = createHash('sha256')
    .update(readFileSync(join(site, image)))
    .digest('hex')
    .slice(0, 8);

/* 3. La carte d'identité de cette version. */
ecris(
  'src/config.js',
  `export const ENVIRONNEMENT = ${JSON.stringify(environnement)};
export const VERSION = ${JSON.stringify(version)};
export const EMPREINTES = ${JSON.stringify(empreintes)};
`,
);

/* 4. Les appels d'un fichier à l'autre. */
const IMPORT = /(\bfrom\s+|\bimport\s*\(?\s*)'(\.{1,2}\/[^']+\.js)'/g;
for (const module of fichiers('src', '.js')) ecris(module, lis(module).replace(IMPORT, `$1'$2?v=${version}'`));

const avecEmpreinte = chemin => {
  const cle = chemin.replace(/^(\.\.\/)?assets\/images\//, '');
  if (!empreintes[cle]) throw new Error(`Image introuvable : ${chemin}`);
  return `${chemin}?v=${empreintes[cle]}`;
};
for (const feuille of fichiers('styles', '.css'))
  ecris(
    feuille,
    lis(feuille).replace(/url\((\.\.\/assets\/images\/[^)]+)\)/g, (_, c) => `url(${avecEmpreinte(c)})`),
  );

/* 5. La page : elle annonce tous ses modules d'avance, pour qu'ils arrivent ensemble. */
const modules = [];
(function suit(module) {
  if (modules.includes(module)) return;
  modules.push(module);
  for (const [, chemin] of lis(module).matchAll(/\bfrom\s+'(\.{1,2}\/[^'?]+\.js)/g))
    suit(join(dirname(module), chemin));
})('src/main.js');

let page = lis('index.html')
  .replace(/(src|href)="((?:src|styles)\/[^"]+)"/g, `$1="$2?v=${version}"`)
  .replace(/src="(assets\/images\/[^"]+\.webp)"/g, (_, chemin) => `src="${avecEmpreinte(chemin)}"`)
  .replace(
    '</head>',
    modules.map(m => `  <link rel="modulepreload" href="${m}?v=${version}" />\n  `).join('') + '</head>',
  );
if (environnement === 'staging') {
  page = page
    .replace('<title>KUB</title>', '<title>KUB (staging)</title>\n    <meta name="robots" content="noindex" />')
    .replaceAll('github.io/KUB/', 'github.io/KUB/staging/')
    .replace('mobile-web-app-title" content="KUB"', 'mobile-web-app-title" content="KUB test"');
  ecris('manifest.webmanifest', lis('manifest.webmanifest').replaceAll('"KUB"', '"KUB test"'));
}
ecris('index.html', page);

console.log(
  `${environnement} ${version} : ${modules.length} modules, ${Object.keys(empreintes).length} images → ${site}`,
);
