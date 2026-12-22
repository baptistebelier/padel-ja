/* Nouvelle /Pista — pista/outils.js : petits outils sans rapport avec l'écran (texte, heures, noms).
   Tout le code de la nouvelle /Pista vit dans l'espace window.PI. */
(function () {
  const PI = (window.PI = window.PI || {});

  PI.esc = s =>
    String(s == null ? '' : s).replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
  PI.P = (nom, classe) => window.Socle.picto(nom, classe ? 'picto ' + classe : 'picto');
  PI.pluriel = (n, mot, pl) => `${n} ${n > 1 ? pl || mot + 's' : mot}`;
  PI.maj = s =>
    String(s || '')
      .charAt(0)
      .toUpperCase() + String(s || '').slice(1);
  PI.plat = s =>
    String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  PI.copie = o => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));

  /* ---------- dates et heures ---------- */
  PI.JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  PI.MOIS = [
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
  const iso = d =>
    d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  PI.iso = iso;
  PI.auj = () => iso(new Date());
  PI.date = s => {
    const [a, m, j] = String(s || PI.auj())
      .split('-')
      .map(Number);
    return new Date(a, m - 1, j, 12);
  };
  /* « Samedi 19 décembre » ; court : « Sam. 19 déc. » */
  PI.jourLong = s => {
    const d = PI.date(s);
    return `${PI.maj(PI.JOURS[d.getDay()])} ${d.getDate()} ${PI.MOIS[d.getMonth()]}`;
  };
  PI.jourCourt = s => {
    const d = PI.date(s);
    return `${PI.maj(PI.JOURS[d.getDay()].slice(0, 3))}. ${d.getDate()} ${['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'][d.getMonth()]}`;
  };
  /* heure d'un instant (millisecondes) : « 14 h 35 », « 15 h » */
  PI.heure = ms => {
    if (!ms) return '';
    const d = new Date(ms);
    return `${d.getHours()} h${d.getMinutes() ? ' ' + String(d.getMinutes()).padStart(2, '0') : ''}`;
  };
  /* « 09:30 » → « 9 h 30 » */
  PI.hm = s => {
    const m = String(s || '').match(/(\d+):(\d+)/);
    return m ? `${+m[1]} h${+m[2] ? ' ' + m[2] : ''}` : s || '';
  };
  PI.minutes = ms => Math.max(0, Math.round(ms / 60000));

  /* ---------- noms ---------- */
  PI.initiales = n =>
    String(n || '?')
      .split(/[\s/–-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(x => x[0].toUpperCase())
      .join('');
  /* nom de famille d'un joueur, avec sa majuscule (« Roux ») */
  PI.nomJoueur = j => {
    if (!j) return '';
    const n = String(j.last || j.first || '')
      .trim()
      .toLowerCase();
    return n.replace(/(^|[\s-])\S/g, x => x.toUpperCase());
  };
  PI.nomComplet = j => (j ? [String(j.first || '').trim(), PI.nomJoueur(j)].filter(Boolean).join(' ') : '');
})();
