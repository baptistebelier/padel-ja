/* Socle /RAM — socle/colonnes.js : deux colonnes qui défilent chacune de leur côté, et les discussions.
   - .colonnes, posée directement dans la page : sur iPad couché et ordinateur, l'écran ne bouge plus, chaque colonne défile seule
     (la mise en page est dans composants.css, classe .cadre) ;
   - l'en-tête reste en haut : data-defile dit que du contenu passe dessous (sur l'appli, ou sur la colonne qui défile) ;
   - .discussion[data-fil] : elle s'ouvre sur les derniers messages lus, ou tout en bas s'il n'y a rien de neuf.
   Usage, autour d'un dessin : const finir = Colonnes.avant(racine, page); …dessin…; finir(). */
(function () {
  const doc = document,
    rac = doc.documentElement;
  let ouverte = '', // la discussion à l'écran
    montre = '', // ce que montrait la colonne de droite
    fiche = '', // la ligne choisie au dernier dessin (le toucher la change avant que l'écran suive)
    colle = false; // elle est lue tout en bas : elle y reste quand la place change

  const fil = () => doc.querySelector('.discussion .discussion__fil');
  /* ce qui défile autour de la discussion : elle-même, sa colonne, ou la page */
  const defileur = el => {
    for (let x = el; x && x !== doc.body; x = x.parentElement)
      if (/auto|scroll/.test(getComputedStyle(x).overflowY)) return x;
    return doc.scrollingElement;
  };
  const aller = (d, y) => (d.scrollTop = y);
  function bas() {
    const f = fil();
    if (!f) return;
    const d = defileur(f);
    aller(d, d.scrollHeight);
    colle = true;
  }
  const enBas = d => d.scrollHeight - d.scrollTop - d.clientHeight < 60;
  function placer(ouverture, avant) {
    const f = fil();
    if (!f) return;
    const d = defileur(f),
      neufs = f.querySelector('.discussion__neufs');
    if (!ouverture) return avant && avant.colle ? bas() : undefined;
    if (!neufs) return bas();
    // des messages pas encore lus : le dernier message lu reste visible juste au-dessus
    const haut = d === doc.scrollingElement ? 0 : d.getBoundingClientRect().top;
    aller(d, d.scrollTop + neufs.getBoundingClientRect().top - haut - d.clientHeight / 3);
    colle = enBas(d);
  }

  /* ce qui a défilé porte data-defile : le voile de l'en-tête, ou l'effacement en haut de la colonne */
  const marquer = el => {
    const page = el === doc || el === doc.scrollingElement,
      cible = page ? doc.querySelector('.dj, .pi, .bv') : el;
    if (cible && (page || cible.matches('.colonnes > *, .discussion__fil')))
      cible.toggleAttribute('data-defile', (page ? scrollY : el.scrollTop) > 4);
  };
  const choisie = c => {
    const l = c && c.querySelector('.ligne[aria-selected="true"]');
    return l ? l.getAttribute('href') || l.dataset.id || '' : '';
  };
  /* data-cle : ce que montre la colonne de droite (une fiche, ou une section de son dossier) */
  const contenu = c => {
    const x = c && c.lastElementChild;
    return (x && x.dataset.cle) || '';
  };
  const releve = page => {
    const l = [...page.querySelectorAll(':scope > .colonnes > *')];
    return { l: l.map(c => c.scrollTop) };
  };
  /* un champ atteint au clavier ne se cache pas sous l'en-tête */
  const hauteurEntete = e => e && rac.style.setProperty('--entete', e.offsetHeight + 16 + 'px');
  function avant(racine, page) {
    const a = releve(page),
      f = fil(),
      etat = { colle: !!f && enBas(defileur(f)) },
      yFil = f ? f.scrollTop : 0,
      saisie = f && f.parentElement.querySelector('form [name="txt"]'),
      ecrit = saisie && { v: saisie.value, actif: doc.activeElement === saisie, pos: saisie.selectionStart };
    return nouvel => {
      const cadre = page.querySelector(':scope > .colonnes'),
        d = page.querySelector('.discussion');
      racine.classList.toggle('cadre', !!cadre);
      racine.classList.toggle('cadre--fil', !cadre && !!page.querySelector(':scope > .discussion'));
      if (cadre) {
        const l = [...cadre.children],
          choix = choisie(l[0]),
          autre = choix !== fiche || contenu(cadre) !== montre;
        fiche = choix;
        montre = contenu(cadre);
        l.forEach((c, i) => {
          // la liste garde sa place ; une autre fiche s'ouvre par son début
          if (a.l[i] && !(i && autre) && !(nouvel && !choix)) c.scrollTop = a.l[i];
        });
        const s = !a.l.length && l[0].querySelector('.ligne[aria-selected="true"]');
        if (s && l[0].scrollHeight > l[0].clientHeight) {
          const y = s.getBoundingClientRect().bottom - l[0].getBoundingClientRect().bottom;
          if (y > 0) l[0].scrollTop = y + l[0].clientHeight / 3;
        }
      }
      if (cadre) [...cadre.children].forEach(marquer);
      marquer(doc);
      hauteurEntete(racine.querySelector('.entete'));
      const id = d ? d.dataset.fil : '',
        ouverture = id !== ouverte;
      ouverte = id;
      if (!id) return (colle = false);
      if (!ouverture && fil()) fil().scrollTop = yFil;
      const champ = d.querySelector('form [name="txt"]');
      if (!ouverture && ecrit && champ) {
        // le message en cours d'écriture survit à une mise à jour de l'écran
        if (!champ.value) champ.value = ecrit.v;
        if (ecrit.actif) {
          champ.focus({ preventScroll: true });
          champ.setSelectionRange(ecrit.pos, ecrit.pos);
        }
      }
      placer(ouverture, etat);
      marquer(fil());
    };
  }

  /* la place change (clavier de la tablette, fenêtre, police arrivée) : une discussion lue en bas y reste */
  doc.addEventListener(
    'scroll',
    e => {
      marquer(e.target);
      const f = ouverte && fil();
      if (f) colle = enBas(defileur(f));
    },
    { capture: true, passive: true }
  );
  const vue = window.visualViewport;
  function mesurer() {
    const garde = colle;
    hauteurEntete(doc.querySelector('.entete'));
    // le clavier de l'iPhone et de l'iPad couvre la page sans la réduire : on donne la hauteur qui reste vraiment
    const clavier = vue && Math.abs(vue.scale - 1) < 0.05 && innerHeight - vue.height > 120;
    if (clavier) rac.style.setProperty('--ecran', vue.height + 'px');
    else rac.style.removeProperty('--ecran');
    if (clavier && doc.querySelector('.cadre, .cadre--fil')) scrollTo(0, 0);
    if (garde) bas();
  }
  if (vue) vue.addEventListener('resize', mesurer);
  addEventListener('resize', mesurer);
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(mesurer);

  window.Colonnes = { avant, bas };
})();
