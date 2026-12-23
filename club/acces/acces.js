/* Pages d'accès neuves (21/12/2026), écrites de zéro : connexion, création de compte en 2 étapes, mot de passe
   oublié, nouveau mot de passe. Serveur : /api/auth/login, /signup, /forgot, /reset ; /api/ram/join (code du club),
   /api/clubs-directory et /api/me (club cherché). Adresse : #/ (connexion), #/creer, #/club, #/bienvenue, #/oubli,
   #/envoye ; ?t=jeton ouvre « Nouveau mot de passe ». */
(function () {
  const S = window.Socle;
  const html = document.documentElement;
  const q = new URLSearchParams(location.search);
  const APP = html.dataset.app;
  const NOMS = { dojo: '/Dojo', pista: '/Pista', buvette: '/Buvette' };
  const SLOGANS = {
    dojo: ['Tes cours, du planning au bilan', 'Un seul compte ouvre /Dojo, /Pista et /Buvette.'],
    pista: ['Le tournoi, du tirage au podium', 'Un seul compte ouvre /Pista, /Dojo et /Buvette.'],
    buvette: ['Ton club, dans ta poche', 'Un seul compte ouvre /Buvette, /Dojo et /Pista.']
  };
  /* l'accueil de chaque appli : son domaine l'ouvre à la racine, ailleurs elle est sous /club/ */
  const SUR = /^(dojo|coach|buvette|club)\./i.test(location.hostname);
  const ACCUEIL = { dojo: SUR ? '/' : '/club/dojo.html', pista: '/dashboard', buvette: SUR ? '/' : '/club/' };
  const NOM = NOMS[APP];
  const jeton = q.get('t') || '';
  const E = { prenom: '', club: '', rejoint: false, mail: '' };

  const esc = s =>
    String(s == null ? '' : s).replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
  const P = nom => S.picto(nom);
  const $ = sel => document.querySelector(sel);
  /* retour après connexion : une page du site, ou d'une des applis /RAM ; jamais une autre adresse */
  const retour = () => {
    const r = q.get('retour') || '';
    if (!r) return ACCUEIL[APP];
    try {
      const u = new URL(r, location.origin);
      if (
        u.origin === location.origin ||
        /^https:\/\/(buvette|club|dojo|coach|pista|ja)\.riseandmove\.fr$/.test(u.origin)
      )
        return u.href;
    } catch (e) {
      /* adresse illisible */
    }
    return ACCUEIL[APP];
  };
  const adresse = h => {
    const u = new URLSearchParams(q);
    u.delete('t');
    const s = u.toString();
    return location.pathname + (s ? '?' + s : '') + h;
  };

  async function appel(chemin, corps, methode) {
    let r;
    try {
      r = await fetch(chemin, {
        method: methode || (corps ? 'POST' : 'GET'),
        headers: corps ? { 'Content-Type': 'application/json' } : {},
        body: corps ? JSON.stringify(corps) : undefined,
        credentials: 'same-origin'
      });
    } catch (e) {
      throw Object.assign(new Error('Pas de connexion internet : réessaie dans un instant.'), { statut: 0 });
    }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(d.error || 'Une erreur est survenue : réessaie.'), { statut: r.status });
    return d;
  }

  /* ---------- briques ---------- */
  const champ = (nom, libelle, o = {}) =>
    `<label class="champ" data-nom="${nom}"><span class="champ__boite"><span class="champ__contenu"><input class="champ__saisie" name="${nom}" type="${o.type || 'text'}" placeholder=" "${o.auto ? ` autocomplete="${o.auto}"` : ''}${o.mode ? ` inputmode="${o.mode}"` : ''}${o.valeur ? ` value="${esc(o.valeur)}"` : ''}${o.requis === false ? '' : ' required'}${o.min ? ` minlength="${o.min}"` : ''}><span class="champ__nom">${esc(libelle)}</span></span><span class="champ__etat"></span></span><span class="champ__aide">${esc(o.aide || '')}</span></label>`;
  const bouton = (nom, picto, o = {}) =>
    `<button class="bouton${o.classe ? ' ' + o.classe : ''}" type="${o.type || 'button'}"${o.a ? ` data-a="${o.a}"` : ''}>${picto ? P(picto) : ''}<span class="bouton__nom">${esc(nom)}</span></button>`;
  const lien = (nom, picto, h) =>
    `<a class="bouton bouton--discret" href="${esc(adresse(h))}">${P(picto)}<span class="bouton__nom">${esc(nom)}</span></a>`;
  const entete = (titre, sous, h) =>
    `<header class="entete entete--sous-page ac-entete"><a class="bouton-picto" href="${esc(adresse(h))}" aria-label="Retour">${P('gauche')}</a><div class="entete__titres"><h1 class="entete__titre">${esc(titre)}</h1>${sous ? `<span class="entete__sous">${esc(sous)}</span>` : ''}</div></header>`;
  const marque = () =>
    `<div class="ac-marque"><span class="ac-logo">${window.SocleLogos.svg(APP, 46)}</span><span class="ac-marque__nom">${NOM}</span></div>`;
  const montrer = () => `<label class="case"><input type="checkbox" data-montrer>Afficher le mot de passe</label>`;
  const fait = (titre, texte) =>
    `<div class="ac-fait"><span class="ac-fait__rond">${P('cocher')}</span><h2 class="ac-titre">${esc(titre)}</h2><p class="ac-texte">${esc(texte)}</p></div>`;
  const action = contenu => `<div class="ac-action">${contenu}</div>`;

  /* ---------- écrans ---------- */
  const ECRANS = {
    connexion: () => ({
      titre: 'Connexion',
      corps: `<form class="ac-champs" id="f" novalidate>${marque()}<h1 class="ac-titre">Content de te revoir</h1><p class="ac-texte">Le même compte ouvre tes trois applis.</p>${champ(
        'email',
        'E-mail',
        { type: 'email', auto: 'username', mode: 'email' }
      )}${champ('password', 'Mot de passe', { type: 'password', auto: 'current-password' })}<div class="ac-liens">${lien(
        'Mot de passe oublié',
        'cadenas',
        '#/oubli'
      )}${lien('Créer un compte', 'plus', '#/creer')}</div>${action(
        bouton('Se connecter', '', { classe: 'bouton--principal', type: 'submit' })
      )}</form>`,
      envoi: async f => {
        const email = f.email.value.trim();
        if (!email) throw { champ: 'email', texte: 'Écris ton e-mail.' };
        if (!f.password.value) throw { champ: 'password', texte: 'Écris ton mot de passe.' };
        try {
          await appel('/api/auth/login', { email, password: f.password.value });
          // un autre compte a pu servir sur cet appareil : ce qu'il y avait gardé ne se montre pas
          try {
            indexedDB.deleteDatabase('ram-memoire');
          } catch (e) {
            /* stockage interdit */
          }
        } catch (e) {
          if (e.statut === 401)
            throw { champ: 'password', texte: 'E-mail ou mot de passe incorrect. Vérifie les majuscules.' };
          throw e;
        }
        location.href = retour();
      }
    }),
    creer: () => ({
      titre: 'Créer un compte',
      corps: `<form class="ac-champs" id="f" novalidate>${entete('Créer un compte', 'Étape 1 sur 2', '#/')}${champ(
        'first',
        'Prénom',
        { auto: 'given-name' }
      )}${champ('last', 'Nom', { auto: 'family-name' })}${champ('email', 'E-mail', {
        type: 'email',
        auto: 'email',
        mode: 'email'
      })}${champ('password', 'Mot de passe', {
        type: 'password',
        auto: 'new-password',
        min: 8,
        aide: '8 caractères au moins.'
      })}${montrer()}${action(bouton('Continuer', 'droite', { classe: 'bouton--principal', type: 'submit' }))}</form>`,
      envoi: async f => {
        const v = n => f[n].value.trim();
        if (!v('first')) throw { champ: 'first', texte: 'Écris ton prénom.' };
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('email')))
          throw { champ: 'email', texte: 'Cette adresse ne semble pas complète.' };
        if (f.password.value.length < 8) throw { champ: 'password', texte: '8 caractères au moins.' };
        try {
          await appel('/api/auth/signup', {
            first: v('first'),
            last: v('last'),
            email: v('email'),
            password: f.password.value,
            appli: APP
          });
        } catch (e) {
          if (e.statut === 409)
            throw { champ: 'email', texte: 'Un compte existe déjà avec cette adresse : connecte-toi.' };
          throw e;
        }
        E.prenom = v('first');
        aller('#/club');
      }
    }),
    club: () => ({
      titre: 'Mon club',
      corps: `<form class="ac-champs" id="f" novalidate>${entete('Créer un compte', 'Étape 2 sur 2', '#/bienvenue')}${champ(
        'code',
        'Code du club',
        { requis: false, auto: 'off', aide: 'Ton club te l’a donné, ou il est affiché au club-house.' }
      )}<h2 class="ac-section">Ou cherche-le</h2><label class="recherche">${P(
        'recherche'
      )}<input type="search" name="cherche" placeholder="Nom du club" autocomplete="off" aria-label="Nom du club"></label><ul class="ac-clubs" id="ac-clubs"></ul>${action(
        bouton('Terminer', 'cocher', { classe: 'bouton--principal', type: 'submit' }) +
          bouton('Plus tard', '', { classe: 'bouton--discret', a: 'plusTard' })
      )}</form>`,
      envoi: async f => {
        const code = f.code.value.trim();
        if (code) {
          try {
            const c = await appel('/api/ram/join', { code });
            E.club = (c && (c.name || c.nom)) || '';
            E.rejoint = true;
          } catch (e) {
            if (e.statut === 400)
              throw { champ: 'code', texte: e.message || 'Code inconnu : vérifie-le avec ton club.' };
            throw e;
          }
        } else if (E.choisi) {
          await appel('/api/me', { club: E.choisi });
          E.club = E.choisi;
        }
        aller('#/bienvenue');
      }
    }),
    bienvenue: () => ({
      titre: 'Bienvenue',
      corps: `${fait(
        E.prenom ? `Bienvenue, ${E.prenom}` : 'Bienvenue',
        E.rejoint
          ? `Le bureau de ${E.club || 'ton club'} valide ton adhésion. En attendant, tu vois déjà le mur et l’agenda du club.`
          : E.club
            ? `Ton club, ${E.club}, est noté sur ton compte. Il ouvre /Pista, /Dojo et /Buvette.`
            : 'Ton compte est prêt. Il ouvre /Pista, /Dojo et /Buvette.'
      )}${action(`<a class="bouton bouton--principal" href="${esc(retour())}">${P('droite')}<span class="bouton__nom">Ouvrir ${NOM}</span></a>`)}`
    }),
    oubli: () => ({
      titre: 'Mot de passe oublié',
      corps: `<form class="ac-champs" id="f" novalidate>${entete(
        'Mot de passe oublié',
        'Un seul compte pour les trois applis',
        '#/'
      )}<p class="ac-texte">Donne ton e-mail : on t’envoie un lien pour choisir un nouveau mot de passe.</p>${champ(
        'email',
        'E-mail',
        {
          type: 'email',
          auto: 'email',
          mode: 'email',
          valeur: E.mail
        }
      )}${action(bouton('Recevoir le lien', 'envoyer', { classe: 'bouton--principal', type: 'submit' }))}</form>`,
      envoi: async f => {
        const email = f.email.value.trim();
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
          throw { champ: 'email', texte: 'Cette adresse ne semble pas complète.' };
        await appel('/api/auth/forgot', { email });
        E.mail = email;
        aller('#/envoye');
      }
    }),
    envoye: () => ({
      titre: 'Regarde tes e-mails',
      corps: `${entete('Mot de passe oublié', '', '#/oubli')}${fait(
        'Regarde tes e-mails',
        'Le lien est valable une heure. Pense aux courriers indésirables.'
      )}${bouton('Renvoyer le lien', 'recharger', { a: 'renvoyer', classe: 'bouton--discret' })}`
    }),
    nouveau: () => ({
      titre: 'Nouveau mot de passe',
      corps: `<form class="ac-champs" id="f" novalidate>${entete(
        'Nouveau mot de passe',
        'Un seul compte pour les trois applis',
        '#/'
      )}${champ('password', 'Nouveau mot de passe', {
        type: 'password',
        auto: 'new-password',
        min: 8,
        aide: '8 caractères au moins.'
      })}${montrer()}${action(bouton('Enregistrer et me connecter', 'cocher', { classe: 'bouton--principal', type: 'submit' }))}</form>`,
      envoi: async f => {
        if (f.password.value.length < 8) throw { champ: 'password', texte: '8 caractères au moins.' };
        try {
          await appel('/api/auth/reset', { token: jeton, password: f.password.value });
        } catch (e) {
          if (e.statut === 400 && /expir|utilis/i.test(e.message)) {
            S.message({
              etat: 'erreur',
              titre: 'Lien expiré ou déjà utilisé',
              detail: 'Refais une demande : un nouveau lien part tout de suite.'
            });
            setTimeout(() => aller('#/oubli'), 300);
            return;
          }
          throw e;
        }
        location.href = retour();
      }
    })
  };
  const ROUTES = {
    '': 'connexion',
    creer: 'creer',
    club: 'club',
    bienvenue: 'bienvenue',
    oubli: 'oubli',
    envoye: 'envoye'
  };

  /* sans #, l'écran vient de l'adresse : /inscription, /mot-de-passe-oublie, ou le lien de l'e-mail (?t=) */
  const depart = jeton
    ? 'nouveau'
    : /\/inscription$/.test(location.pathname)
      ? 'creer'
      : /\/(mot-de-passe-oublie|reinitialiser)$/.test(location.pathname)
        ? 'oubli'
        : 'connexion';

  function aller(h) {
    if (location.hash === h) dessiner();
    else location.hash = h;
  }

  function dessiner() {
    const cle = (location.hash.replace(/^#\/?/, '') || '').split('/')[0];
    const nom = !location.hash ? depart : ROUTES[cle] || 'connexion';
    const e = ECRANS[nom]();
    document.title = `${e.titre} · ${NOM}`;
    const page = $('#ac-page');
    page.innerHTML = e.corps;
    S.init(page);
    const f = $('#f');
    if (f && e.envoi) f.addEventListener('submit', ev => envoyer(ev, f, e.envoi));
    if (nom === 'club') clubs('');
    const premier = page.querySelector('input:not([type=checkbox])');
    if (premier && matchMedia('(min-width: 900px)').matches) premier.focus();
    else page.focus({ preventScroll: true });
    scrollTo(0, 0);
  }

  async function envoyer(ev, f, travail) {
    ev.preventDefault();
    f.querySelectorAll('.champ[data-etat="erreur"]').forEach(c => {
      delete c.dataset.etat;
      const a = c.querySelector('.champ__aide');
      if (a) a.textContent = a.dataset.defaut || '';
    });
    const btn = f.querySelector('[type=submit]');
    try {
      await S.occupe(btn, () => travail(f));
    } catch (e) {
      const c = e && e.champ && f.querySelector(`.champ[data-nom="${e.champ}"]`);
      if (c) {
        S.erreur(c, e.texte);
        c.querySelector('input').focus();
      } else S.message({ etat: 'erreur', titre: (e && e.message) || 'Une erreur est survenue : réessaie.' });
    }
  }

  /* ---------- étape 2 : chercher son club ---------- */
  let attente = 0;
  async function clubs(texte) {
    const n = ++attente;
    const ul = $('#ac-clubs');
    if (!ul) return;
    let l = [];
    try {
      l = (await appel('/api/clubs-directory?q=' + encodeURIComponent(texte))).clubs || [];
    } catch (e) {
      if (n === attente)
        ul.innerHTML = `<li><p class="ac-vide">${esc(e.statut === 401 ? 'Crée d’abord ton compte pour chercher ton club.' : e.message)}</p></li>`;
      return;
    }
    if (n !== attente) return;
    l = l.slice(0, 8);
    ul.innerHTML = l.length
      ? l
          .map(
            c =>
              `<li><button class="ligne" type="button" data-club="${esc(c.name)}" aria-selected="${E.choisi === c.name}"><span class="avatar">${esc(
                c.name
                  .split(/\s+/)
                  .slice(0, 2)
                  .map(m => m[0] || '')
                  .join('')
                  .toUpperCase()
              )}</span><span class="ligne__textes"><span class="ligne__titre">${esc(c.name)}</span><span class="ligne__detail">${esc(
                [c.city, c.ramClub ? 'sur /Buvette' : ''].filter(Boolean).join(' · ')
              )}</span></span></button></li>`
          )
          .join('')
      : `<li><p class="ac-vide">Aucun club ne porte ce nom. Garde le code de ton club, ou passe cette étape.</p></li>`;
  }

  document.addEventListener('input', ev => {
    if (ev.target.name === 'cherche') {
      clearTimeout(clubs.t);
      clubs.t = setTimeout(() => clubs(ev.target.value.trim()), 250);
    }
  });
  document.addEventListener('change', ev => {
    if (ev.target.matches('[data-montrer]'))
      document
        .querySelectorAll('input[name=password]')
        .forEach(i => (i.type = ev.target.checked ? 'text' : 'password'));
  });
  document.addEventListener('click', async ev => {
    const c = ev.target.closest('[data-club]');
    if (c) {
      E.choisi = E.choisi === c.dataset.club ? '' : c.dataset.club;
      document
        .querySelectorAll('[data-club]')
        .forEach(b => b.setAttribute('aria-selected', String(b.dataset.club === E.choisi)));
      return;
    }
    const a = ev.target.closest('[data-a]');
    if (!a) return;
    if (a.dataset.a === 'plusTard') aller('#/bienvenue');
    if (a.dataset.a === 'renvoyer') {
      if (!E.mail) return aller('#/oubli');
      try {
        await S.occupe(a, () => appel('/api/auth/forgot', { email: E.mail }), { reussi: 'Lien renvoyé' });
      } catch (e) {
        S.message({ etat: 'erreur', titre: e.message });
      }
    }
  });

  /* panneau de l'appli sur ordinateur */
  const [slogan, sous] = SLOGANS[APP];
  $('#ac-cote').innerHTML =
    `<span class="ac-cote__logo">${window.SocleLogos.svg(APP, 72)}</span><p class="ac-cote__titre">${esc(slogan)}</p><p class="ac-cote__texte">${esc(sous)}</p>`;
  addEventListener('hashchange', dessiner);
  dessiner();
})();
