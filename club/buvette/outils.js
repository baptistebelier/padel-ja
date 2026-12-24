/* Nouvelle /Buvette — buvette/outils.js : petits outils sans rapport avec l'écran (texte, dates, noms).
   Tout le code de la nouvelle /Buvette vit dans l'espace window.BV. */
(function () {
  const BV = (window.BV = window.BV || {});

  /* texte sûr dans le HTML */
  BV.esc = s =>
    String(s == null ? '' : s).replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
  /* pictogramme du socle, en texte */
  BV.P = (nom, classe) => window.Socle.picto(nom, classe ? 'picto ' + classe : 'picto');
  /* « 3 séances », « 1 séance », « aucune séance » */
  BV.pluriel = (n, mot, pl) => `${n} ${n > 1 ? pl || mot + 's' : mot}`;

  /* ---------- dates : toujours des chaînes AAAA-MM-JJ, à l'heure de l'appareil ---------- */
  const iso = d =>
    d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const date = s => {
    const [a, m, j] = s.split('-').map(Number);
    return new Date(a, m - 1, j, 12);
  };
  BV.iso = iso;
  BV.date = date;
  BV.auj = () => iso(new Date());
  BV.plus = (s, n) => {
    const d = date(s);
    d.setDate(d.getDate() + n);
    return iso(d);
  };
  BV.lundi = s => BV.plus(s, -((date(s).getDay() + 6) % 7));
  BV.JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  BV.MOIS = [
    'janvier',
    'février',
    'mars',
    'avril',
    'mai',
    'juin',
    'juillet',
    'août',
    'septembre',
    'octobre',
    'novembre',
    'décembre'
  ];
  BV.moisCourt = m =>
    ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'][m];
  const maj = s => s.charAt(0).toUpperCase() + s.slice(1);
  BV.maj = maj;
  /* « Lundi 21 décembre » ; court : « Lun. 21 déc. » */
  BV.jourLong = s => {
    const d = date(s);
    return `${maj(BV.JOURS[d.getDay()])} ${d.getDate()} ${BV.MOIS[d.getMonth()]}`;
  };
  BV.jourCourt = s => {
    const d = date(s);
    return `${maj(BV.JOURS[d.getDay()].slice(0, 3))}. ${d.getDate()} ${BV.moisCourt(d.getMonth())}`;
  };
  /* « Aujourd'hui », « Demain », « Hier », sinon le jour */
  BV.quand = s => {
    const a = BV.auj();
    if (s === a) return 'Aujourd’hui';
    if (s === BV.plus(a, 1)) return 'Demain';
    if (s === BV.plus(a, -1)) return 'Hier';
    return BV.jourLong(s);
  };
  /* « 19 h » + « 1 h 30 » → « 19 h – 20 h 30 » */
  BV.plage = (h, dur) => {
    const m = String(h || '').match(/(\d+)\s*h\s*(\d+)?/);
    if (!m) return h || '';
    const debut = +m[1] * 60 + (+m[2] || 0),
      fin = debut + window.REGLES.durMin(dur),
      t = x => `${Math.floor(x / 60) % 24} h${x % 60 ? ' ' + String(x % 60).padStart(2, '0') : ''}`;
    return `${t(debut)} – ${t(fin)}`;
  };
  /* minutes depuis minuit d'une heure « 18 h 30 » (pour trier) */
  BV.minutes = h => {
    const m = String(h || '').match(/(\d+)\s*h\s*(\d+)?/);
    return m ? +m[1] * 60 + (+m[2] || 0) : 0;
  };
  /* « 1 h 30 » à partir de minutes */
  BV.duree = min => {
    const h = Math.floor(min / 60),
      m = min % 60;
    return h ? `${h} h${m ? ' ' + String(m).padStart(2, '0') : ''}` : `${m} min`;
  };

  /* ---------- noms ---------- */
  BV.initiales = n =>
    String(n || '?')
      .split(/[\s-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(x => x[0].toUpperCase())
      .join('');
  /* « Camille R. » */
  BV.nomCourt = n => {
    const p = String(n || '')
      .trim()
      .split(/\s+/);
    return p.length > 1 ? `${p[0]} ${p[p.length - 1][0]}.` : p[0] || '';
  };
  BV.prenom = n =>
    String(n || '')
      .trim()
      .split(/\s+/)[0] || '';
  /* sans accents ni majuscules, pour chercher */
  BV.plat = s =>
    String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  BV.copie = o => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));
})();

/* ---------- textes du club ---------- */
(function () {
  const BV = window.BV;
  /* les textes déjà enregistrés portent parfois des signes codés (&amp;, <em>) : on n'en garde que le texte */
  const SIGNES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
  BV.net = s =>
    String(s == null ? '' : s)
      .replace(/(\d) h(?: (\d\d)\b)?/g, (m, a, b) => a + '\u00a0h' + (b ? '\u00a0' + b : ''))
      .replace(/ ([!?:;»])/g, '\u00a0$1')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/?[a-z][^>]*>/gi, '')
      .replace(/&(#x?[\da-f]+|\w+);/gi, (m, n) => {
        if (n[0] !== '#') return SIGNES[n.toLowerCase()] || m;
        const c = /^#x/i.test(n) ? parseInt(n.slice(2), 16) : +n.slice(1);
        return c > 31 && c < 0x10ffff ? String.fromCodePoint(c) : '';
      });
  /* net, puis sûr dans la page */
  BV.t = s => BV.esc(BV.net(s));
  /* les paragraphes d'un texte long, liens cliquables */
  BV.texte = s =>
    BV.t(s)
      .replace(
        /https?:\/\/[^\s<]+/g,
        u => `<a href="${u}" target="_blank" rel="noopener">${u.replace(/^https?:\/\/(www\.)?/, '')}</a>`
      )
      .replace(/\n/g, '<br>');
  /* ce qui part dans une publication : l'appli actuelle l'affiche telle quelle, on protège donc dès l'envoi */
  BV.sur = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  /* une adresse web, et rien d'autre */
  BV.lienSur = u => {
    const x = BV.net(u).trim();
    if (!x) return '';
    const y = /^https?:\/\//i.test(x) ? x : /^[\w-]+(\.[\w-]+)+/.test(x) ? 'https://' + x : '';
    return y;
  };
  BV.image = u => (/^(https?:\/\/|\/medias\/|data:image\/)/.test(String(u || '')) ? String(u) : '');
  /* « 18 h 30 » ↔ « 18:30 » (les champs heure des appareils) */
  BV.versChamp = h => {
    const m = BV.minutes(h);
    return h ? `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` : '';
  };
  BV.deChamp = v => {
    const m = /^(\d{1,2}):(\d{2})/.exec(v || '');
    return m ? BV.heure(+m[1] * 60 + +m[2]) : '';
  };
  /* « Samedi 9 janvier · 9 h – 12 h », comme les publications déjà enregistrées */
  BV.dateDe = (d, d2, h1, h2) =>
    (d2 && d2 !== d ? `Du ${BV.jourCourt(d).toLowerCase()} au ${BV.jourCourt(d2).toLowerCase()}` : BV.jourLong(d)) +
    (h1 ? ' · ' + h1 + (h2 ? ' – ' + h2 : '') : '');
  BV.nombre = n => (+n || 0).toLocaleString('fr-FR');
})();
