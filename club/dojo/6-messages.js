/* Nouvelle /Dojo — dojo/6-messages.js : Messages (Figma « Messages » 30:4828, « Conversation » 30:4896).
   Une seule liste : conversations privées avec les élèves (SUIVI, svOf) et discussions des groupes (chans), la plus
   récente en haut. Sur ordinateur, la conversation privée choisie s'ouvre à droite avec la barre de saisie de
   coach/8-ui2.js (formulaire u2dm, S.u2Dm). Les conversations ouvertes en page (dm, chan) gardent leurs écrans et leur
   barre de saisie (#foot), habillés par la passerelle. */
(function () {
  const P = DJ.P;
  S.djMsF = S.djMsF || 'tout';
  S.djMsQ = S.djMsQ || '';
  A.djMsF = d => {
    S.djMsF = d.k;
    render(true);
  };
  document.addEventListener('input', e => {
    if (e.target.id !== 'dj-ms-q') return;
    S.djMsQ = e.target.value;
    const p = e.target.selectionStart;
    render(true);
    const n = $('dj-ms-q');
    if (n) {
      n.focus();
      n.setSelectionRange(p, p);
    }
  });
  const heure = t => {
    if (!t) return '';
    const d = new Date(t),
      iso =
        d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    if (iso === TODAY) return d.getHours() + ' h ' + String(d.getMinutes()).padStart(2, '0');
    if (iso === isoIn(-1)) return 'Hier';
    if (iso > isoIn(-7)) return ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'][d.getDay()];
    return fmtD(iso, 1);
  };
  /* toutes les conversations : { k: 'e'|'g', id, nom, apercu, at, un } */
  function conversations() {
    const el = coStudents()
        .filter(k => svOf(k).length)
        .map(k => {
          const x = svOf(k).slice(-1)[0];
          return {
            k: 'e',
            id: k,
            nom: svName(k),
            apercu: (coIsMe(x.by) ? 'Moi : ' : '') + (x.txt || (SV_KIND[x.k] || SV_KIND.msg)[1]),
            at: x.at || 0,
            un: svUnread(k)
          };
        }),
      gr = coGroups('', true)
        .filter(coIsGrp)
        .map(g => chans.find(c => c.id === g.id))
        .filter(Boolean)
        .map(c => {
          const m = (c.msgs || []).slice(-1)[0];
          return {
            k: 'g',
            id: c.id,
            nom: c.name,
            apercu: m ? String(m.x || 'Photo') : 'Aucun message',
            at: (m && m.at) || 0,
            un: c.un || 0
          };
        });
    return el.concat(gr).sort((a, b) => b.at - a.at);
  }
  function liste(sel) {
    const q = fold(S.djMsQ),
      l = conversations()
        .filter(c => S.djMsF === 'tout' || (S.djMsF === 'eleves' ? c.k === 'e' : c.k === 'g'))
        .filter(c => !q || fold(c.nom).includes(q)),
      lignes = l
        .map(
          c =>
            `<a class="ligne" href="#" data-a="open" data-v="${c.k === 'e' ? 'dm' : 'chan'}" data-id="${c.id}"${c.k === 'e' && c.id === sel ? ' aria-current="true" aria-selected="true"' : ''}>${c.k === 'e' ? DJ.avatar(c.id, 40) : `<span class="avatar avatar--40 dj-avatar-groupe" aria-hidden="true">${P('groupe')}</span>`}<span class="ligne__textes"><span class="ligne__titre">${DJ.esc(c.nom)}</span><span class="ligne__detail dj-une-ligne">${DJ.esc(coApercu(c.apercu, 60))}${c.at ? ' · ' + heure(c.at) : ''}</span></span>${c.un ? `<span class="nombre" aria-label="${plural(c.un, 'message non lu', 'messages non lus')}">${c.un}</span>` : P('droite', 'ligne__chevron')}</a>`
        )
        .join('');
    return `<label class="recherche">${P('recherche')}<input id="dj-ms-q" type="search" placeholder="Rechercher une conversation" aria-label="Rechercher une conversation" value="${DJ.esc(S.djMsQ)}" autocomplete="off"></label>
<div class="filtres" role="group" aria-label="Filtrer les conversations">${[
      ['tout', 'Tout'],
      ['eleves', 'Élèves'],
      ['groupes', 'Groupes']
    ]
      .map(
        ([k, n]) =>
          `<button class="filtre" type="button" aria-pressed="${S.djMsF === k}" data-a="djMsF" data-k="${k}">${S.djMsF === k ? P('cocher') : ''}${n}</button>`
      )
      .join('')}</div>
${l.length ? `<div class="liste">${lignes}</div>` : `<div class="dj-carte">${DJ.etat('message', q ? 'Aucune conversation trouvée' : 'Pas encore de message', q ? 'Essaie un autre nom.' : 'Écris à un élève ou à un groupe : il le reçoit dans /Buvette.')}</div>`}`;
  }
  /* sur ordinateur : la conversation privée choisie, à droite */
  function conversation(k) {
    if (!k)
      return `<div class="dj-carte">${DJ.etat('message', 'Choisis une conversation', 'Elle s’affiche ici.')}</div>`;
    const ok = typeof dmCanWrite !== 'function' || dmCanWrite(k);
    requestAnimationFrame(() => {
      const b = document.querySelector('.dj-fil__corps');
      if (b) b.scrollTop = b.scrollHeight;
    });
    return `<section class="dj-carte dj-fil" aria-label="Conversation avec ${DJ.esc(svName(k))}"><header class="dj-fil__tete">${DJ.avatar(k, 40)}<span class="dj-fiche__nom"><span class="t-carte">${DJ.esc(svName(k))}</span><span class="t-petit t-second">${DJ.esc(
      coGroupsOf(k)
        .map(g => g.name)
        .join(' · ')
    )}</span></span><button class="bouton bouton--surface bouton--petit" type="button" data-a="open" data-v="eleve" data-id="${k}">${P('joueur')}Voir la fiche</button></header><div class="dj-fil__corps dj-ancien">${dmView(k)}</div><div class="dj-fil__pied">${
      ok
        ? `<form class="dj-saisie" id="u2dm" data-id="${k}"><textarea id="u2dm-in" rows="1" autocomplete="off" autocapitalize="sentences" spellcheck="true" placeholder="${DJ.esc(dmPlaceholder(k))}" aria-label="Message"></textarea><button class="bouton-picto" aria-label="Envoyer">${P('envoyer')}</button></form>`
        : '<p class="t-petit t-second">Cet élève n’a pas encore de compte : la conversation s’ouvrira quand il sera relié.</p>'
    }</div></section>`;
  }
  DJ.V.msgs = () => {
    if (!DJ.large())
      return `<div class="dj-page">${liste('')}</div><button class="bouton bouton--principal dj-flottant" type="button" data-a="coNewMsg">${P('plus')}<span class="bouton__nom">Message</span></button>`;
    S.msTab = 'eleves'; // la conversation s'ouvre à droite (A.open de coach/8-ui2.js)
    const els = conversations().filter(c => c.k === 'e'),
      k = els.some(c => c.id === S.u2Dm) ? S.u2Dm : (els[0] || {}).id;
    S.u2Dm = k;
    return `<div class="dj-page dj-eleves"><div class="dj-col dj-eleves__liste">${liste(k)}</div><div class="dj-col">${conversation(k)}</div></div>`;
  };
  DJ.T.msgs = () => {
    const n = conversations().reduce((s, c) => s + (c.un ? 1 : 0), 0);
    return ['Messages', n ? plural(n, 'conversation non lue', 'conversations non lues') : 'Tout est lu'];
  };
  DJ.Tx.msgs = () =>
    DJ.large()
      ? `<button class="bouton bouton--principal bouton--petit" type="button" data-a="coNewMsg">${P('plus')}Message</button>`
      : '';
  DJ.T.chan = id => {
    const c = chans.find(x => x.id === id);
    return [c ? c.name : 'Discussion', 'Discussion du groupe · visible dans /Buvette'];
  };
  render();
})();
