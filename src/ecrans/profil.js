/* Le profil : les points, les médailles, et les compteurs de toutes les parties. */
import { dessineBloc, dessineChrono, dessineMotif, dessineObjet } from '../affichage/blocs.js';
import { art } from '../affichage/images.js';
import { ctx, vignette } from '../affichage/toile.js';
import { poseLaPhoto } from '../compte/compte.js';
import { etat } from '../etat.js';
import { CHRONO, LOCALISATIONS } from '../moteur/index.js';
import { $, dit } from '../outils/dom.js';
import { duree, nombre, pluriel } from '../outils/textes.js';
import { medaille, MEDAILLES, points } from '../sauvegarde/progression.js';
import { sauve, somme } from '../sauvegarde/sauvegarde.js';
import { son } from '../sons/sons.js';
import { COURONNE } from './jeu/libre.js';
import { montreEcran } from './navigation.js';

export function ouvreProfil() {
  son.clic();
  etat.phase = 'profil';
  remplitProfil();
  montreEcran();
  $('#moi .stats').scrollTop = 0;
  $('#retour').focus({ preventScroll: true });
  dit('Profil.');
}

export function remplitProfil() {
  const jeux = LOCALISATIONS.flatMap((L, m) => L.jeux.map((_, n) => medaille(m, n))),
    parMedaille = [1, 2, 3, 4, 5].map(r => jeux.filter(x => x === r).length),
    p = points();
  /* le diamant ne se montre qu'à celui qui en a un */
  const vitrine = parMedaille.slice(0, parMedaille[4] ? 5 : 4).map(
    (n, i) => `<li${n ? '' : ' class="zero"'}><i class="med" style="--i:${i}"></i>
      <span class="sr">${MEDAILLES[i + 1]} : </span>${n}</li>`,
  );
  $('#moi .vitrine').innerHTML = `<p><b>${p}</b> ${pluriel(p, ['point', 'points'])}</p><ul>${vitrine.join('')}</ul>`;
  $('#moi .stats ul').replaceChildren(...lignes(jeux.filter(Boolean).length, jeux.length).map(ligne));
  poseLaPhoto();
}

/* [texte, valeur, petit dessin] */
function lignes(finis, tous) {
  const { p, l, o, t, m } = sauve.tot,
    sur = (n, total) => `${nombre(n)} <small>sur ${nombre(total)}</small>`,
    liste = [
      ['Blocs posés', nombre(p), () => dessineMotif(['pp.', '.pp'], 16)],
      ['Lignes cassées', nombre(l), () => dessineMotif(['rygb'], 13.4)],
      ['Objets ramassés', nombre(o), () => dessineObjet(0, 0, 0, 52)],
      ['Temps de jeu', duree(t), () => dessineChrono(0, 0, 50)],
      ['Jeux finis', sur(finis, tous), dessineCoche],
      ['Parties gagnées', sur(somme('r'), somme('e')), dessineMedaille],
      ['Grilles bloquées', nombre(somme('b')), () => dessineMotif(['s.s', 'sss'], 15.4)],
    ];
  if (p) liste.push(['Temps par bloc', (t / p).toFixed(1).replace('.', ',') + ' s', () => blocSeul(3, CHRONO)]);
  if (sauve.libre.rec)
    liste.push(['Record du mode libre', nombre(sauve.libre.rec), () => dessineMotif(COURONNE, 11.2)]);
  if (m > 1)
    liste.push(['Record d’un coup', `${m} <small>lignes</small>`, () => dessineMotif(['.r.', 'rrr', '.r.'], 14.6)]);
  return liste;
}
function ligne([texte, valeur, dessin]) {
  const e = document.createElement('li');
  e.innerHTML = `<span>${texte}</span><b>${valeur}</b>`;
  e.prepend(vignette(dessin));
  return e;
}

function blocSeul(v, effet = 0) {
  dessineBloc(v, 0, -2.5, 38, 'ombres', 0.55);
  dessineBloc(v, 0, -2.5, 38, 'corps', 1, effet);
}
function dessineCoche() {
  blocSeul(2);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 6;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.shadowColor = '#0b7a8a99';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  ctx.beginPath();
  ctx.moveTo(-9, 3);
  ctx.lineTo(-2.5, 9.5);
  ctx.lineTo(10, -4);
  ctx.stroke();
}
/* La médaille d'or, troisième de l'image : 320 pixels de large, 352 de haut. */
const dessineMedaille = () => ctx.drawImage(art.medailles, 640, 0, 320, 352, -22, -23, 44, 48.4);
