/* /Buvette — app/27-idees.js : la boîte à idées du club (demande de Baptiste, 23/11/2026 ; règles tranchées le 30/11).
   - Tout adhérent propose une idée (titre + détails) ; tous les adhérents la voient et la soutiennent (un soutien par
     adhérent, rangé dans « likers » comme les j'aime : le serveur le garde par personne, jamais en compteur).
   - Le bureau et l'équipe pédagogique donnent un statut (Nouvelle, À l'étude, Retenue, Faite, Écartée) et une réponse.
   - Une idée est une publication « idee » qui ne va jamais sur le mur (mur: false) : elle vit dans Club > Boîte à idées.
   - Les commentaires sont ceux des publications (même fenêtre). L'auteur peut retirer son idée tant qu'elle est Nouvelle.
   Ce fichier n'est chargé que par index.html (/Buvette). */
I.bulb = '<path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0012 3z"/>';
TITLES.idees = () => ['Boîte à idées', 'Club'];

const ID_ST = {
  nouvelle: ['Nouvelle', ''],
  etude: ["À l'étude", 'hot'],
  retenue: ['Retenue', 'ac'],
  faite: ['Faite', 'ac'],
  ecartee: ['Écartée', '']
};
const idOuverte = p => !['faite', 'ecartee'].includes(p.st || 'nouvelle');
const idToutes = () => posts.filter(p => p.kind === 'idee' && !p.arch && canSee(p));
const idSoutiens = p => (p.likers || []).filter(k => k !== ME()).length + (S.liked.has(p.id) ? 1 : 0);
function idResume() {
  const l = idToutes(),
    n = l.filter(idOuverte).length;
  return l.length ? `${n} idée${n > 1 ? 's' : ''} en cours` : 'Propose une idée au club';
}

/* une idée : bouton de soutien à gauche, titre, détails, auteur, statut, réponse du bureau, commentaires */
function idCarte(p) {
  const st = ID_ST[p.st || 'nouvelle'] || ID_ST.nouvelle,
    n = idSoutiens(p),
    moi = S.liked.has(p.id),
    nCom = (p.com || []).length,
    quand = p.at ? fmtD(new Date(p.at).toISOString().slice(0, 10), 1) : '',
    gestion = isAdmin()
      ? `<div class="idgest"><label class="small muted" for="idst-${p.id}">Statut</label><select id="idst-${p.id}" data-ch="idStatut" data-id="${p.id}">${Object.entries(
          ID_ST
        )
          .map(([k, v]) => `<option value="${k}"${(p.st || 'nouvelle') === k ? ' selected' : ''}>${v[0]}</option>`)
          .join(
            ''
          )}</select><button class="btn sm ghost" data-a="idRepondre" data-id="${p.id}">${ic('com')}${p.rep ? 'Modifier la réponse' : 'Répondre'}</button></div>`
      : '',
    retirer =
      p.by === ME() && (p.st || 'nouvelle') === 'nouvelle'
        ? `<button class="btn sm ghost" data-a="idRetirer" data-id="${p.id}">${ic('trash')}Retirer</button>`
        : '';
  return `<article class="idcarte" id="idee-${p.id}"><button class="idvote${moi ? ' on' : ''}" data-a="idSoutenir" data-id="${p.id}" aria-pressed="${moi}" aria-label="${moi ? 'Retirer mon soutien' : 'Soutenir cette idée'} (${n})">${ic('up')}<b>${n}</b></button><div class="idcorps"><div class="idtete"><b class="idtitre">${esc(p.title || '')}</b>${st[1] || p.st ? `<span class="tag ${st[1]}">${st[0]}</span>` : ''}</div>${p.body ? `<p class="idtexte">${esc(p.body)}</p>` : ''}<span class="small muted">${esc(first(p.by))}${quand ? ' · ' + quand : ''}</span>${p.rep ? `<div class="idrep"><span class="small"><b>Réponse du club</b></span><p>${esc(p.rep)}</p></div>` : ''}<div class="idacts"><button class="btn sm ghost" data-a="comments" data-id="${p.id}">${ic('com')}${nCom ? nCom + ' commentaire' + (nCom > 1 ? 's' : '') : 'Commenter'}</button>${retirer}</div>${gestion}</div></article>`;
}

V.idees = () => {
  const toutes = idToutes(),
    vue = S.idv || 'cours',
    l = toutes.filter(p => (vue === 'cours' ? idOuverte(p) : (p.st || 'nouvelle') === vue));
  // les idées en cours : les plus soutenues d'abord, puis les plus récentes
  l.sort((a, b) => (vue === 'cours' ? idSoutiens(b) - idSoutiens(a) : 0) || (b.at || 0) - (a.at || 0));
  const nb = k => toutes.filter(p => (k === 'cours' ? idOuverte(p) : (p.st || 'nouvelle') === k)).length,
    seg = segs('idv', [
      ['cours', `En cours · ${nb('cours')}`, 'bulb'],
      ['faite', `Faites · ${nb('faite')}`, 'check'],
      ['ecartee', `Écartées · ${nb('ecartee')}`, 'x']
    ]);
  const vide = {
    cours: ['Aucune idée en cours', 'Une envie pour le club ? Un tournoi, un horaire, un aménagement… Propose-la.'],
    faite: ['Aucune idée faite pour le moment', 'Les idées réalisées par le club arrivent ici.'],
    ecartee: ['Aucune idée écartée', 'Les idées que le club ne retient pas arrivent ici, avec sa réponse.']
  }[vue];
  return (
    seg +
    `<div class="pad idpage"><div class="idhaut"><p class="small muted grow">Propose une idée au club, soutiens celles des autres. Le bureau répond à chacune.</p><button class="btn" data-a="idProposer">${ic('plus')}Proposer une idée</button></div>${
      l.length ? `<div class="card idliste">${l.map(idCarte).join('')}</div>` : emptyCard('bulb', vide[0], vide[1])
    }</div>`
  );
};
if (typeof S.idv === 'undefined') S.idv = 'cours';

A.idProposer = () => {
  if (typeof pending === 'function' && pending()) {
    toast('Tu pourras proposer une idée quand le club aura validé ton accès');
    return;
  }
  sheet(
    'Proposer une idée',
    `<form id="idee-form" class="pad" style="display:flex;flex-direction:column;gap:12px"><label class="small" for="id-t">Ton idée en une phrase</label><input id="id-t" maxlength="90" required placeholder="Ex. : un tournoi de double mixte en juin"><label class="small" for="id-b">Détails (facultatif)</label><textarea id="id-b" rows="5" maxlength="800" placeholder="Pourquoi, pour qui, comment…"></textarea><p class="small muted">Tous les adhérents verront ton idée et pourront la soutenir.</p><button class="btn full">${ic('send')}Envoyer au club</button></form>`
  );
  setTimeout(() => $('id-t') && $('id-t').focus(), 50);
};
A.idSoutenir = d => {
  if (S.liked.has(d.id)) S.liked.delete(d.id);
  else S.liked.add(d.id);
  render(true);
};
A.idRetirer = d => {
  const p = posts.find(x => x.id === d.id);
  if (!p || p.by !== ME()) return;
  const fait = () => {
    const i = posts.indexOf(p);
    if (i < 0) return;
    posts.splice(i, 1);
    render(true);
    toast('Idée retirée', () => {
      posts.splice(i, 0, p);
      render(true);
    });
  };
  if (window.ramRetire) window.ramRetire(`[data-a="idRetirer"][data-id="${d.id}"]`, fait);
  else fait();
};
A.idRepondre = d => {
  const p = posts.find(x => x.id === d.id);
  if (!p || !isAdmin()) return;
  sheet(
    'Réponse du club',
    `<form id="idrep-form" data-id="${p.id}" class="pad" style="display:flex;flex-direction:column;gap:12px"><p class="small"><b>${esc(p.title || '')}</b></p><label class="small" for="idr-x">Réponse visible par tous les adhérents</label><textarea id="idr-x" rows="5" maxlength="800">${esc(p.rep || '')}</textarea><button class="btn full">${ic('check')}Enregistrer la réponse</button></form>`
  );
};
/* changement de statut (bureau) : la liste déroulante envoie un « change » */
document.addEventListener('change', e => {
  const s = e.target;
  if (!s.matches || !s.matches('[data-ch="idStatut"]') || !isAdmin()) return;
  const p = posts.find(x => x.id === s.dataset.id);
  if (!p) return;
  p.st = s.value;
  render(true);
  toast(`Statut : ${ID_ST[s.value][0]}`);
});
document.addEventListener('submit', e => {
  const f = e.target;
  if (f.id === 'idee-form') {
    const t = ($('id-t').value || '').trim(),
      b = ($('id-b').value || '').trim();
    if (!t) return;
    posts.unshift({
      id: 'p' + Date.now(),
      by: ME(),
      t: "À l'instant",
      at: Date.now(),
      kind: 'idee',
      mur: false,
      title: t,
      body: b,
      st: 'nouvelle',
      com: []
    });
    closeSheet();
    S.idv = 'cours';
    render(true);
    toast('Idée envoyée au club');
  } else if (f.id === 'idrep-form') {
    const p = posts.find(x => x.id === f.dataset.id);
    if (!p || !isAdmin()) return;
    const x = ($('idr-x').value || '').trim();
    if (x) p.rep = x;
    else delete p.rep;
    if (x && (p.st || 'nouvelle') === 'nouvelle') p.st = 'etude';
    closeSheet();
    render(true);
    toast(x ? 'Réponse enregistrée' : 'Réponse retirée');
  }
});
/* une idée ouverte seule (notification d'un commentaire, lien « publication ») : la carte de l'idée, pas une publication du mur */
const idVuePost = V.post;
V.post = id => {
  const p = posts.find(x => x.id === id);
  if (!p || p.kind !== 'idee') return idVuePost(id);
  return `<div class="pad idpage"><div class="card idliste">${idCarte(p)}</div><button class="btn ghost full" data-a="open" data-v="idees">${ic('bulb')}Toutes les idées du club</button></div>`;
};
