/* Vitrine du socle : sélecteurs d'appli, de mode et de taille du texte, et démonstrations des composants. */
(function () {
  'use strict';
  const S = window.Socle;
  const root = document.documentElement;
  const attente = ms => new Promise(r => setTimeout(r, ms));
  const params = new URLSearchParams(location.search);

  /* Appli, mode et taille du texte : aussi par l'adresse (?app=pista&mode=nuit&texte=130) */
  const NOMS = {
    dojo: ['/Dojo', 'Nouveau'],
    pista: ['/Pista', 'Nouveau tournoi'],
    buvette: ['/Buvette', 'Publier'],
    petrole: ['/Pista', 'Nouveau tournoi']
  };
  const BARRES = {
    dojo: [
      ['accueil', 'Aujourd’hui'],
      ['agenda', 'Planning'],
      ['joueur', 'Élèves'],
      ['message', 'Messages']
    ],
    pista: [
      ['terrain', 'Terrains'],
      ['agenda', 'Programme'],
      ['pointage', 'Pointage'],
      ['tv', 'TV']
    ],
    buvette: [
      ['accueil', 'Accueil'],
      ['agenda', 'Agenda'],
      ['cours', 'Mes cours'],
      ['message', 'Messages'],
      ['club', 'Club']
    ]
  };
  function appli(v) {
    const app = v === 'petrole' ? 'pista' : v;
    root.dataset.app = app;
    if (v === 'petrole') root.dataset.teinte = 'petrole';
    else delete root.dataset.teinte;
    document.querySelectorAll('[data-logo]').forEach(l => l.closest('.laterale') && (l.dataset.logo = app));
    document.querySelector('.v-nom-appli').textContent = NOMS[v][0];
    document.querySelector('.laterale__nouveau span').textContent = NOMS[v][1];
    const b = document.querySelector('.v-barre');
    b.innerHTML =
      '<span class="barre-bas__curseur"></span>' +
      BARRES[app]
        .map(
          ([p, n], i) =>
            `<a class="onglet-bas" href="#"${i ? '' : ' aria-current="page"'}>${S.picto(p)}<span class="onglet-bas__nom">${n}</span></a>`
        )
        .join('');
    window.SocleLogos.poser();
    S.init(b);
  }
  function choix(sel, v) {
    const g = document.querySelector(sel);
    const s = [...g.querySelectorAll('.segment')].find(o => o.dataset.valeur === v);
    if (s) s.click();
  }
  document.querySelector('.v-app').addEventListener('choix', e => appli(e.detail.valeur));
  document.querySelector('.v-mode').addEventListener('click', e => {
    const s = e.target.closest('.segment');
    if (s) S.mode(s.dataset.valeur, e);
  });
  document
    .querySelector('.v-texte')
    .addEventListener('choix', e => (root.style.fontSize = e.detail.valeur === '130' ? '130%' : ''));
  if (params.get('app')) choix('.v-app', params.get('app'));
  if (params.get('mode')) {
    S.mode(params.get('mode'));
    const s = [...document.querySelectorAll('.v-mode .segment')].find(o => o.dataset.valeur === params.get('mode'));
    s &&
      [...document.querySelectorAll('.v-mode .segment')].forEach(o => o.setAttribute('aria-checked', String(o === s)));
    S.majSegments(document.querySelector('.v-mode'));
  } else {
    localStorage.removeItem('socle-mode');
    S.mode('auto');
  }
  if (params.get('texte') === '130') choix('.v-texte', '130');

  /* Démonstrations */
  document.getElementById('v-partielle').indeterminate = true;
  S.calendrier(document.getElementById('v-calendrier'), {
    annee: 2026,
    mois: 11,
    choisi: 17,
    seances: [16, 18, 22],
    indispo: [24, 25, 26, 27]
  });
  document.getElementById('v-pictos').innerHTML = Object.keys(window.SoclePictos)
    .map(n => `<figure>${S.picto(n)}<figcaption>${n}</figcaption></figure>`)
    .join('');
  window.SocleLogos.poser();

  const essai = document.getElementById('v-champ-essai');
  essai.querySelector('input').addEventListener('blur', e => {
    const v = e.target.value.trim();
    if (!v) return;
    if (/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(v)) S.valide(essai, 'Adresse valide.');
    else
      S.erreur(
        essai,
        v.includes('@') ? 'Il manque la fin de l’adresse, par exemple « .fr ».' : 'Il manque le « @ » de l’adresse.'
      );
  });

  let n = 48;
  document.addEventListener('click', async e => {
    const d = e.target.closest('[data-demo]');
    if (!d) return;
    const quoi = d.dataset.demo;
    if (quoi === 'occupe') S.occupe(d, () => attente(1200));
    if (quoi === 'roule')
      S.roule(document.getElementById('v-roule'), (n = n + Math.ceil(Math.random() * 60) - 20 + 1000) % 1000);
    if (quoi === 'retirer') S.retirer(d.closest('.ligne'), { texte: 'Inès Faure retirée du groupe' });
    if (quoi === 'message-ok')
      S.promesse(() => attente(1400), {
        enCours: 'Envoi du bilan…',
        reussi: 'Bilan envoyé',
        detailReussi: '5 élèves prévenus'
      }).catch(() => {});
    if (quoi === 'message-erreur')
      S.promesse(() => attente(1400).then(() => Promise.reject(new Error('réseau'))), {
        enCours: 'Envoi du bilan…',
        erreur: 'Bilan non envoyé',
        detailErreur: 'Ton texte est gardé',
        reessayer: true
      }).catch(() => {});
    if (quoi === 'message-annulable')
      S.message({
        etat: 'annulable',
        titre: 'Séance reportée',
        detail: 'Au jeudi 24',
        action: {
          nom: 'Annuler',
          faire: m => m.maj({ etat: 'info', titre: 'Report annulé', detail: '', action: null })
        }
      });
    if (quoi === 'message-info')
      S.message({
        etat: 'info',
        titre: 'Nouvelle version prête',
        action: { nom: 'Recharger', faire: m => m.fermer() }
      });
  });
})();
