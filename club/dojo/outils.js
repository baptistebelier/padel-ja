/* Nouvelle /Dojo — dojo/outils.js : petits outils sans rapport avec l'écran (texte, dates, noms).
   Tout le code de la nouvelle /Dojo vit dans l'espace window.DJ. */
(function () {
  const DJ = (window.DJ = window.DJ || {});

  /* texte sûr dans le HTML */
  DJ.esc = s =>
    String(s == null ? '' : s).replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
  /* pictogramme du socle, en texte */
  DJ.P = (nom, classe) => window.Socle.picto(nom, classe ? 'picto ' + classe : 'picto');
  /* « 3 séances », « 1 séance », « aucune séance » */
  DJ.pluriel = (n, mot, pl) => `${n} ${n > 1 ? pl || mot + 's' : mot}`;

  /* ---------- dates : toujours des chaînes AAAA-MM-JJ, à l'heure de l'appareil ---------- */
  const iso = d =>
    d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const date = s => {
    const [a, m, j] = s.split('-').map(Number);
    return new Date(a, m - 1, j, 12);
  };
  DJ.iso = iso;
  DJ.date = date;
  DJ.auj = () => iso(new Date());
  DJ.plus = (s, n) => {
    const d = date(s);
    d.setDate(d.getDate() + n);
    return iso(d);
  };
  DJ.lundi = s => DJ.plus(s, -((date(s).getDay() + 6) % 7));
  DJ.JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  DJ.MOIS = [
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
  DJ.moisCourt = m =>
    ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'][m];
  const maj = s => s.charAt(0).toUpperCase() + s.slice(1);
  DJ.maj = maj;
  /* « Lundi 21 décembre » ; court : « Lun. 21 déc. » */
  DJ.jourLong = s => {
    const d = date(s);
    return `${maj(DJ.JOURS[d.getDay()])} ${d.getDate()} ${DJ.MOIS[d.getMonth()]}`;
  };
  DJ.jourCourt = s => {
    const d = date(s);
    return `${maj(DJ.JOURS[d.getDay()].slice(0, 3))}. ${d.getDate()} ${DJ.moisCourt(d.getMonth())}`;
  };
  /* « Aujourd'hui », « Demain », « Hier », sinon le jour */
  DJ.quand = s => {
    const a = DJ.auj();
    if (s === a) return 'Aujourd’hui';
    if (s === DJ.plus(a, 1)) return 'Demain';
    if (s === DJ.plus(a, -1)) return 'Hier';
    return DJ.jourLong(s);
  };
  /* « 19 h » + « 1 h 30 » → « 19 h – 20 h 30 » */
  DJ.plage = (h, dur) => {
    const m = String(h || '').match(/(\d+)\s*h\s*(\d+)?/);
    if (!m) return h || '';
    const debut = +m[1] * 60 + (+m[2] || 0),
      fin = debut + window.REGLES.durMin(dur),
      t = x => `${Math.floor(x / 60) % 24} h${x % 60 ? ' ' + String(x % 60).padStart(2, '0') : ''}`;
    return `${t(debut)} – ${t(fin)}`;
  };
  /* minutes depuis minuit d'une heure « 18 h 30 » (pour trier) */
  DJ.minutes = h => {
    const m = String(h || '').match(/(\d+)\s*h\s*(\d+)?/);
    return m ? +m[1] * 60 + (+m[2] || 0) : 0;
  };
  /* « 1 h 30 » à partir de minutes */
  DJ.duree = min => {
    const h = Math.floor(min / 60),
      m = min % 60;
    return h ? `${h} h${m ? ' ' + String(m).padStart(2, '0') : ''}` : `${m} min`;
  };

  /* ---------- noms ---------- */
  DJ.initiales = n =>
    String(n || '?')
      .split(/[\s-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(x => x[0].toUpperCase())
      .join('');
  /* « Camille R. » */
  DJ.nomCourt = n => {
    const p = String(n || '')
      .trim()
      .split(/\s+/);
    return p.length > 1 ? `${p[0]} ${p[p.length - 1][0]}.` : p[0] || '';
  };
  DJ.prenom = n =>
    String(n || '')
      .trim()
      .split(/\s+/)[0] || '';
  /* sans accents ni majuscules, pour chercher */
  DJ.plat = s =>
    String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  DJ.copie = o => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));
})();
