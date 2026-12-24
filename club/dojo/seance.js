/* Nouvelle /Dojo — dojo/seance.js : une séance (sous-page, maquette Figma 19:369).
   L'appel, le thème, le bilan, et le panneau des actions (Reporter, Déplacer, Remplaçant, Annuler). */
(function () {
  const DJ = window.DJ,
    M = DJ.M,
    P = DJ.P,
    esc = DJ.esc;

  DJ.ECRANS.seance = {
    parent: 'planning',
    menu: 'planning',
    titre: id => {
      const x = M.trouver(id);
      return x ? [x.g.name || 'Cours', `${DJ.quand(x.d)} · ${DJ.plage(x.h, x.dur)}`] : ['Séance', ''];
    },
    outils: id =>
      `<button class="bouton-picto" type="button" data-a="seanceMenu" data-id="${esc(id)}" aria-label="Plus d’options">${P('plusdoptions')}</button>`,
    corps: id => {
      const x = M.trouver(id);
      if (!x)
        return DJ.etat(
          'attention',
          'Séance introuvable',
          'Elle a peut-être été supprimée.',
          `<a class="bouton" href="#/planning">Retour au planning</a>`
        );
      const s = x.s || {},
        coach = x.coach && x.coach !== DJ.D.moi ? M.nom(x.coach) : '';
      const infos = `<div class="carte dj-infos">
        <span class="dj-info">${P('horloge')}${esc(DJ.jourLong(x.d))} · ${esc(DJ.plage(x.h, x.dur))}</span>
        ${x.lieu ? `<span class="dj-info">${P('lieu')}${esc(x.lieu)}</span>` : ''}
        <span class="dj-info">${P('groupe')}${esc(DJ.pluriel(M.eleves(x.g).length, 'élève'))}${x.g.max ? ' sur ' + x.g.max : ''}</span>
        ${coach ? `<span class="dj-info">${P('joueur')}Avec ${esc(coach)}</span>` : ''}
      </div>`;
      const bilan = `<div class="carte dj-champ-bloc">
        <label class="champ"><span class="champ__boite"><span class="champ__contenu"><input class="champ__saisie" type="text" placeholder=" " value="${esc(s.theme || '')}" data-champ-seance="theme" data-id="${esc(x.id)}"><span class="champ__nom">Thème</span></span></span></label>
        <label class="champ champ--long"><span class="champ__boite"><span class="champ__contenu"><textarea class="champ__saisie" placeholder=" " rows="5" data-champ-seance="recap" data-id="${esc(x.id)}">${esc(s.recap || '')}</textarea><span class="champ__nom">Bilan de la séance</span></span></span><span class="champ__aide">Les élèves le retrouvent dans /Buvette.</span></label>
      </div>`;
      return `<div class="colonnes dj-fiche-seance">
        <div>
          ${DJ.carteSeance(x, false)}
          ${!x.annulee && M.eleves(x.g).some(k => !M.presences(x)[k]) ? `<div class="dj-pied" style="margin-top:var(--space-4)"><button class="bouton" type="button" data-a="tousPresents" data-id="${esc(x.id)}">${P('cocher')}<span class="bouton__nom">Tout le monde est présent</span></button></div>` : ''}
        </div>
        <div class="pile">${infos}${DJ.blocReglements(x)}${bilan}
          <div class="dj-pied"><button class="bouton bouton--principal bouton--plein" type="button" data-a="enregistrerBilan" data-id="${esc(x.id)}">${P('crayon')}<span class="bouton__nom">Enregistrer le bilan</span></button></div>
        </div>
      </div>`;
    }
  };

  DJ.A.tousPresents = d => {
    const x = M.trouver(d.id);
    if (x) M.tousPresents(x);
  };
  DJ.A.enregistrerBilan = (d, btn) => {
    const x = M.trouver(d.id);
    if (!x) return;
    const champs = {};
    document
      .querySelectorAll(`[data-champ-seance][data-id="${CSS.escape(d.id)}"]`)
      .forEach(c => (champs[c.dataset.champSeance] = c.value.trim()));
    window.Socle.occupe(btn, async () => M.ecrireSeance(x, champs), {
      enCours: 'Enregistrement…',
      reussi: 'Enregistré'
    });
  };
  DJ.A.seanceMenu = d => {
    const x = M.trouver(d.id);
    if (!x) return;
    const action = (a, picto, titre, detail, danger) =>
      `<button class="action-panneau${danger ? ' action-panneau--danger' : ''}" type="button" data-fermer data-a="${a}" data-id="${esc(x.id)}">${P(picto)}<span class="ligne__textes"><span class="ligne__titre">${titre}</span><span class="ligne__detail">${detail}</span></span>${danger ? '' : P('droite', 'ligne__chevron')}</button>`;
    DJ.panneau(
      x.g.name || 'Séance',
      `<div class="panneau__actions">${action('bilan', 'crayon', 'Écrire le bilan', 'Ce qui a été travaillé')}</div>
      <div class="panneau__actions">${action('reporter', 'reporter', 'Reporter', 'Les suivantes glissent d’autant')}${action('deplacer', 'fleche', 'Déplacer', 'Un autre jour ou une autre heure')}${action('remplacant', 'echange', 'Remplaçant', 'Un autre enseignant fait le cours')}</div>
      <div class="panneau__actions">${
        x.annulee
          ? action('retablir', 'recharger', 'Rétablir la séance', 'Elle revient au planning')
          : action('annuler', 'interdit', 'Annuler la séance', 'Tu pourras la rétablir', true)
      }</div>`,
      '',
      { sous: `${DJ.jourLong(x.d)}, ${x.h}` }
    );
  };
})();
