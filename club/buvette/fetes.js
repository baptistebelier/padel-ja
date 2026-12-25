/* Nouvelle /Buvette — buvette/fetes.js : les douze écrans de récompense animés, en plein écran, avec Kō.
   BV.feter(nom, d) joue une scène ; quand les jouer : fetes-moments.js.
   Toucher l'écran passe l'animation. Si l'appareil demande moins de mouvement, l'écran arrive déjà posé. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    esc = BV.esc;
  const VIF = 'cubic-bezier(.2,.9,.3,1)',
    REBOND = 'cubic-bezier(.3,1.7,.5,1)',
    NUIT = '#10275a',
    ORANGE = '#ff8c1a',
    JAUNE = '#ffd23f',
    CITRON = '#c8f526';
  const hasard = (a, b) => a + Math.random() * (b - a);
  const reduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- la scène en cours ---------- */
  let boite = null, // le <dialog>
    z = null, // la scène, dedans
    calme = false,
    vite = false,
    attentes = [],
    frappe = null; // « tape-m'en cinq » attend un toucher
  const mets = (cls, html = '', st = '') => {
    const e = document.createElement('div');
    e.className = cls;
    e.innerHTML = html;
    e.style.cssText = st;
    z.append(e);
    return e;
  };
  const ko = nom => {
    const e = document.createElement('img');
    Object.assign(e, { src: `buvette/ko/${nom}.webp`, alt: '', className: 'fete__c fete__ko', draggable: false });
    z.append(e);
    return e;
  };
  const joue = (e, images, ms, o = {}) => {
    const a = e.animate(images, { duration: ms, easing: VIF, fill: 'both', ...o });
    if (vite && o.iterations !== Infinity) a.finish();
    return a.finished.catch(() => {});
  };
  const pause = ms =>
    vite
      ? Promise.resolve()
      : new Promise(ok => {
          const t = setTimeout(ok, ms);
          attentes.push(() => {
            clearTimeout(t);
            ok();
          });
        });
  const passer = () => {
    vite = true;
    attentes.splice(0).forEach(f => f());
    z.getAnimations({ subtree: true }).forEach(a => {
      try {
        a.finish();
      } catch {
        /* une boucle sans fin ne se termine pas : elle continue */
      }
    });
  };

  /* ---------- effets ---------- */
  const surgit = (e, ms = 520, o) =>
    joue(
      e,
      [
        { scale: 0, opacity: 0 },
        { scale: 1, opacity: 1 }
      ],
      ms,
      { easing: REBOND, ...o }
    );
  const monte = (e, delay = 0) =>
    joue(
      e,
      [
        { transform: 'translateY(28px)', opacity: 0 },
        { transform: 'none', opacity: 1 }
      ],
      380,
      { delay }
    );
  const boucle = (e, images, ms) =>
    calme || joue(e, images, ms, { iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
  const flotte = e =>
    boucle(
      e,
      [{ transform: 'translateY(0) rotate(-1.5deg)' }, { transform: 'translateY(-12px) rotate(1.5deg)' }],
      1300
    );
  const secoue = (n = 12) =>
    joue(
      z,
      [0, 1, -1, 0.7, -0.6, 0.3, 0].map(v => ({ transform: `translate(${v * n}px,${v * n * 0.5}px)` })),
      360,
      { easing: 'linear' }
    );
  const fond = (c, encre) => {
    z.style.background = boite.style.background = c;
    if (encre) z.style.color = encre;
  };
  /* la couleur part d'un point et remplit l'écran */
  const vague = async (c, encre, haut = '33%', ms = 520) => {
    const v = mets('fete__c fete__vague', '', `background:${c};top:${haut}`);
    await joue(v, [{ scale: 0 }, { scale: 130 }], ms, { easing: 'cubic-bezier(.5,0,.2,1)' });
    fond(c, encre);
    v.remove();
  };
  const onde = (c, haut = '33%') => {
    const v = mets('fete__c fete__onde', '', `border-color:${c};top:${haut}`);
    joue(
      v,
      [
        { scale: 0.3, opacity: 1 },
        { scale: 4, opacity: 0 }
      ],
      620
    ).then(() => v.remove());
  };
  const eclats = (couleurs, n = 26, force = 1) => {
    if (vite) return;
    for (let i = 0; i < n; i++) {
      const a = hasard(0, 6.3),
        d = hasard(90, 260) * force,
        t = hasard(8, 18),
        x = Math.cos(a) * d,
        y = Math.sin(a) * d,
        p = mets(
          'fete__c',
          '',
          `top:33%;width:${t}px;height:${t * hasard(0.5, 1)}px;border-radius:${i % 2 ? '50%' : '3px'};background:${couleurs[i % couleurs.length]}`
        );
      joue(
        p,
        [
          { transform: 'translate(0,0)', opacity: 1 },
          { transform: `translate(${x}px,${y}px) rotate(${hasard(-300, 300)}deg)`, opacity: 1, offset: 0.6 },
          { transform: `translate(${x * 1.1}px,${y + 140}px) rotate(${hasard(-500, 500)}deg)`, opacity: 0 }
        ],
        hasard(900, 1500)
      ).then(() => p.remove());
    }
  };
  const pluie = (couleurs, n) => {
    if (vite) return;
    for (let i = 0; i < n; i++) {
      const t = hasard(8, 15),
        p = mets(
          '',
          '',
          `left:${hasard(0, 100)}%;top:-30px;width:${t}px;height:${t * 1.6}px;border-radius:3px;background:${couleurs[i % couleurs.length]}`
        );
      joue(
        p,
        [
          { transform: 'none' },
          {
            transform: `translate(${hasard(-60, 60)}px,${z.clientHeight + 60}px) rotate(${hasard(400, 1100)}deg)`
          }
        ],
        hasard(1600, 3200),
        { delay: hasard(0, 900), easing: 'linear' }
      ).then(() => p.remove());
    }
  };

  /* ---------- dessins et textes ---------- */
  const COCHE =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l5 5L19 7"/></svg>';
  const COEUR =
    '<svg viewBox="0 0 24 24" width="100%" aria-hidden="true"><path d="M12 21C4 15 2 11 2 7.5A5 5 0 0 1 12 6a5 5 0 0 1 10 1.5C22 11 20 15 12 21Z" fill="#e5304f"/></svg>';
  const balle = (t, grise) =>
    `<svg viewBox="0 0 100 100" width="${t}" height="${t}" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="${grise ? '#c4cad6' : CITRON}" stroke="${grise ? '#aab2c2' : '#14120f'}" stroke-width="5"/><path d="M18 18Q50 50 18 82M82 18Q50 50 82 82" fill="none" stroke="#fff" stroke-width="6"/></svg>`;
  /* grand nombre (HTML sûr), titre et détail ; ils arrivent avec ecrit() */
  const textes = (gros, titre, detail) => {
    const t = mets(
      'fete__textes',
      `${gros ? `<div class="fete__gros">${gros}</div>` : ''}<h2 class="fete__titre">${esc(titre)}</h2><p class="fete__detail">${esc(detail)}</p>`
    );
    [...t.children].forEach(x => (x.style.opacity = 0));
    return t;
  };
  const ecrit = async t => {
    [...t.children].forEach((x, i) => monte(x, i * 90));
    await pause(300);
  };
  const compte = async (e, n, ms) => {
    const t0 = performance.now();
    while (!vite) {
      const p = Math.min(1, (performance.now() - t0) / ms);
      e.textContent = BV.nombre(Math.round(n * (1 - (1 - p) ** 3)));
      if (p === 1) return;
      await new Promise(requestAnimationFrame);
    }
    e.textContent = BV.nombre(n);
  };

  /* ---------- les douze scènes : [couleur du fond, encre, scène, ce que dit le partage] ---------- */
  const SCENES = {
    serie: [
      '#ffffff',
      '#8b94a6',
      async d => {
        const b = mets('fete__c', balle(130, true)),
          t = mets(
            'fete__textes',
            `<div class="fete__gros"><span class="fete__rouleau"><span><b>${d.n - 1}</b><b>${d.n}</b></span></span></div><h2 class="fete__titre">semaines d’affilée</h2><div class="fete__semaines">${'<i></i>'.repeat(Math.min(d.n, 6))}</div>`
          ),
          [, titre, sem] = t.children;
        titre.style.opacity = sem.style.opacity = 0;
        await joue(
          b,
          [
            { transform: 'translateY(-420px)' },
            { transform: 'none', offset: 0.45, easing: 'ease-out' },
            { transform: 'translateY(-70px)', offset: 0.7, easing: 'ease-in' },
            { transform: 'none' }
          ],
          800,
          { easing: 'ease-in' }
        );
        await joue(
          b,
          Array.from({ length: 9 }, (_, i) => ({ transform: `rotate(${i % 2 ? 9 : -9}deg) scale(${1 - i * 0.025})` })),
          520,
          { easing: 'linear' }
        );
        b.innerHTML = balle(130);
        await joue(b, [{ scale: 0.8 }, { scale: 1.5 }], 160);
        b.remove();
        eclats([CITRON, '#fff', JAUNE], 30);
        const v = vague(ORANGE, '#1a1206'),
          k = ko('trop-content');
        k.style.zIndex = t.style.zIndex = 2;
        surgit(k, 620);
        await v;
        await joue(
          t.querySelector('.fete__rouleau > span'),
          [{ transform: 'none' }, { transform: 'translateY(-50%)' }],
          520,
          { easing: REBOND }
        );
        onde('#fff', '61%');
        monte(titre);
        monte(sem, 80);
        await pause(240);
        for (const i of sem.children) {
          i.innerHTML = COCHE;
          i.style.background = '#fff';
          joue(i, [{ scale: 0.4 }, { scale: 1 }], 240, { easing: REBOND });
          await pause(95);
        }
        flotte(k);
      },
      d => `${d.n} semaines d’affilée au club !`
    ],
    trophee: [
      JAUNE,
      '#1a1206',
      async d => {
        const x = M.trophees(D.moi).find(y => y.id === d.id) || { id: d.id, nom: 'Trophée', d: '', n: d.n },
          ombre = mets('fete__c fete__ombre'),
          k = ko('champion');
        joue(
          ombre,
          [
            { scale: 0.1, opacity: 0 },
            { scale: 1, opacity: 1 }
          ],
          420
        );
        await joue(
          k,
          [
            { transform: 'translateY(-120px) scale(3.4) rotate(-38deg)', opacity: 0 },
            { transform: 'none', opacity: 1 }
          ],
          420,
          { easing: 'cubic-bezier(.7,0,1,.6)' }
        );
        secoue(16);
        onde('#fff');
        eclats(['#fff', ORANGE, NUIT]);
        await joue(k, [{ scale: '1.12 .84' }, { scale: '.95 1.06' }, { scale: 1 }], 300);
        const a = mets('fete__ecusson', BV.autocollant(x, d.n, 108));
        joue(
          a,
          [
            { transform: 'translate(120px,-90px) rotate(60deg) scale(2)', opacity: 0 },
            { transform: 'none', opacity: 1 }
          ],
          360,
          { easing: REBOND }
        );
        await ecrit(textes('', x.nom, `Palier ${BV.PALIERS[d.n - 1]} : ${x.d.toLowerCase()}.`));
        flotte(k);
      },
      d => {
        const x = M.trophees(D.moi).find(y => y.id === d.id);
        return `Trophée ${x ? x.nom : ''}, palier ${BV.PALIERS[d.n - 1]} !`;
      }
    ],
    tournoi: [
      '#0a0d1c',
      '#ffffff',
      async d => {
        const f = [0, 1].map(() => mets('fete__projecteur')),
          k = ko('victoire'),
          r = [0, 1].map(i => mets('fete__rideau', '', `${i ? 'right' : 'left'}:0`));
        k.style.opacity = 0;
        await Promise.all(
          f.map((x, i) =>
            joue(
              x,
              [
                { transform: `rotate(${i ? -46 : 46}deg)` },
                { transform: `rotate(${i ? 32 : -32}deg)`, offset: 0.6 },
                { transform: 'rotate(0)' }
              ],
              1250,
              { easing: 'ease-in-out' }
            )
          )
        );
        r.forEach((x, i) =>
          joue(x, [{ transform: 'none' }, { transform: `translateX(${i ? 102 : -102}%)` }], 700, {
            easing: 'cubic-bezier(.7,0,.3,1)'
          }).then(() => x.remove())
        );
        fond('#5b0b20');
        await pause(260);
        f.forEach(x => joue(x, [{ opacity: 1 }, { opacity: 0 }], 400));
        joue(
          k,
          [
            { transform: 'translateY(340px)', opacity: 1 },
            { transform: 'none', opacity: 1 }
          ],
          560,
          { easing: REBOND }
        );
        await pause(360);
        pluie([JAUNE, ORANGE, '#fff', CITRON], 70);
        await ecrit(textes('', 'Tournoi gagné', d.nom + (d.avec ? `, avec ${d.avec}` : '') + '.'));
        flotte(k);
      },
      d => `Vainqueur du tournoi ${d.nom}${d.avec ? ` avec ${d.avec}` : ''} !`
    ],
    perf: [
      CITRON,
      '#1a2205',
      async d => {
        const camp = (gros, qui, x) =>
            mets(
              'fete__camp',
              `<div class="fete__gros fete__gros--camp">${esc(gros)}</div><b>${esc(qui)}</b>`,
              `left:${x}`
            ),
          a = camp(d.moi || 'Toi', d.moi ? 'Toi' : '', '4%'),
          b = camp(d.lui || 'Eux', d.lui ? 'En face' : '', '52%');
        surgit(a);
        await surgit(b, 520, { delay: 140 });
        await pause(260);
        joue(
          a,
          [
            { transform: 'none' },
            { transform: 'translate(54%,-120px) scale(1.2)' },
            { transform: 'translate(54%,-60px) scale(1.35)' }
          ],
          620
        );
        await joue(
          b,
          [
            { transform: 'none' },
            { transform: 'translate(-20%,120px) rotate(18deg) scale(.7)' },
            { transform: 'translate(-60%,900px) rotate(70deg)' }
          ],
          620,
          { easing: 'ease-in' }
        );
        secoue();
        await vague(NUIT, '#fff', '30%', 420);
        a.remove();
        b.remove();
        const k = ko('incroyable');
        joue(
          k,
          [
            { transform: 'translateY(500px) rotate(-20deg)' },
            { transform: 'translateY(-40px) rotate(6deg)', offset: 0.65 },
            { transform: 'none' }
          ],
          760
        );
        await pause(380);
        eclats([CITRON, '#fff', ORANGE], 30);
        await ecrit(
          textes('', 'Quelle perf !', `Tu bats ${d.contre || 'mieux classé que toi'}${d.score ? ', ' + d.score : ''}.`)
        );
        flotte(k);
      },
      null // le résultat est déjà sur le mur
    ],
    match: [
      '#5b8cff',
      '#081433',
      async d => {
        const b = mets('fete__c', balle(120));
        await joue(
          b,
          [{ transform: 'translate(90px,-60px) scale(.04) rotate(0)' }, { transform: 'scale(2.6) rotate(500deg)' }],
          620,
          { easing: 'cubic-bezier(.8,0,1,.8)' }
        );
        secoue(20);
        const fissures = Array.from({ length: 13 }, (_, i) => {
          const a = i * 0.483 + hasard(-0.15, 0.15),
            r = hasard(150, 430),
            p = (q, e) =>
              `${(250 + Math.cos(a) * r * q + hasard(-e, e)).toFixed(0)} ${(250 + Math.sin(a) * r * q + hasard(-e, e)).toFixed(0)}`;
          return `M250 250L${p(0.45, 14)}L${p(1, 0)}`;
        }).join('');
        const v = mets(
          'fete__c',
          `<svg class="fete__vitre" viewBox="0 0 500 500" width="560" height="560" aria-hidden="true"><path d="${fissures}M190 220L250 185 312 215 318 280 262 318 196 292Z" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round"/></svg>`
        );
        await joue(
          v,
          [
            { scale: 0.2, opacity: 1 },
            { scale: 1, opacity: 1 }
          ],
          160
        );
        await joue(
          b,
          [{ transform: 'scale(2.6)' }, { transform: 'translateY(700px) scale(1.6) rotate(200deg)' }],
          480,
          { easing: 'ease-in' }
        );
        b.remove();
        joue(v, [{ opacity: 1 }, { opacity: 0.3 }], 400);
        const k = ko('smash');
        await joue(k, [{ transform: 'translate(-420px,-160px) rotate(-50deg)' }, { transform: 'none' }], 440, {
          easing: REBOND
        });
        await ecrit(
          textes(
            d.score ? `<span class="fete__score">${esc(d.score)}</span>` : '',
            'Match gagné',
            d.suite > 1 ? `${d.suite} victoires de suite.` : d.avec ? `Bien joué, toi et ${d.avec} !` : 'Bien joué !'
          )
        );
        flotte(k);
      },
      null
    ],
    cinq: [
      '#ff6b4a',
      '#1f0703',
      async d => {
        const k = ko('high-five');
        await joue(
          k,
          [
            { scale: 0.15, transform: 'translateY(-60px)' },
            { scale: 1.15, transform: 'none' }
          ],
          700,
          { easing: REBOND }
        );
        const t = mets('fete__textes', '<h2 class="fete__titre">Tape dans sa main</h2>');
        monte(t);
        if (!vite) {
          const bat = k.animate([{ scale: 1.15 }, { scale: 1.24 }], {
            duration: 420,
            iterations: Infinity,
            direction: 'alternate',
            easing: 'ease-in-out'
          });
          await new Promise(ok => {
            const m = setTimeout(ok, 5000);
            frappe = () => {
              clearTimeout(m);
              ok();
            };
          });
          frappe = null;
          bat.cancel();
          if (navigator.vibrate) navigator.vibrate(30);
        }
        t.remove();
        secoue(22);
        onde('#fff');
        eclats(['#fff', JAUNE, NUIT], 40, 1.3);
        await joue(k, [{ scale: 1.4 }, { scale: 0.92 }, { scale: 1 }], 380);
        const x = textes(String(+d.n), 'cours suivis', 'Tu as pris un vrai rythme. On continue ?');
        await ecrit(x);
        flotte(k);
      },
      d => `${d.n} cours suivis au club !`
    ],
    aide: [
      '#ffc4d2',
      '#4a0a1f',
      async d => {
        const b = mets('fete__c', COEUR, 'width:150px');
        await joue(
          b,
          [0, 1, 0.86, 1.12, 0.9, 1.25].map(scale => ({ scale })),
          1150,
          { easing: 'ease-in-out' }
        );
        joue(
          b,
          [
            { scale: 1.25, opacity: 1 },
            { scale: 7, opacity: 0 }
          ],
          420
        ).then(() => b.remove());
        const k = ko('merci'),
          H = z.clientHeight;
        k.style.zIndex = 1;
        surgit(k, 560);
        if (!vite)
          for (let i = 0; i < 22; i++) {
            const p = mets(
              '',
              COEUR,
              `left:${hasard(0, 92)}%;bottom:-50px;width:${hasard(18, 46)}px;z-index:${i % 3 ? 0 : 2}`
            );
            joue(
              p,
              [
                { transform: 'none', opacity: 1 },
                {
                  transform: `translate(${hasard(-40, 40)}px,${-H * 0.6}px) rotate(${hasard(-20, 20)}deg)`,
                  opacity: 1,
                  offset: 0.7
                },
                { transform: `translate(${hasard(-60, 60)}px,${-H - 60}px)`, opacity: 0 }
              ],
              hasard(1900, 3400),
              { delay: hasard(0, 1300), easing: 'ease-out' }
            ).then(() => p.remove());
          }
        await pause(320);
        await ecrit(textes('', 'Le club te dit merci', `${d.nom} : c’était mieux avec toi.`));
        flotte(k);
      },
      null
    ],
    points: [
      '#17a673',
      '#041f14',
      async d => {
        const k = ko('balles-partout');
        joue(k, [{ transform: 'translateY(-500px)' }, { transform: 'none' }], 620, {
          easing: 'cubic-bezier(.3,1.4,.5,1)'
        });
        const t = textes(
          '0',
          'points',
          d.reste ? `Encore ${BV.nombre(d.reste)} points et tu passes au cadre ${d.cadre}.` : 'Tu as tous les cadres.'
        );
        t.style.zIndex = 2;
        monte(t.children[0]);
        const H = z.clientHeight,
          L = z.clientWidth;
        for (let i = 0; !vite && i < 26; i++) {
          const c = hasard(28, 52),
            sol = H - c,
            p = mets('', balle(c), `left:${hasard(0, L - c)}px;top:0`);
          joue(
            p,
            [
              { transform: 'translateY(-80px)', easing: 'ease-in' },
              { transform: `translateY(${sol}px)`, offset: 0.45, easing: 'ease-out' },
              {
                transform: `translate(${hasard(-30, 30)}px,${sol - hasard(60, 170)}px)`,
                offset: 0.68,
                easing: 'ease-in'
              },
              { transform: `translate(${hasard(-50, 50)}px,${sol}px)`, offset: 0.88 },
              { transform: `translate(${hasard(-90, 90)}px,${sol + 90}px)` }
            ],
            hasard(1300, 1900),
            { delay: i * 55, easing: 'linear' }
          ).then(() => p.remove());
        }
        await compte(t.children[0], d.n, 1700);
        onde('#fff', '61%');
        joue(t.children[0], [{ scale: 1.25 }, { scale: 1 }], 320, { easing: REBOND });
        monte(t.children[1]);
        monte(t.children[2], 80);
        await pause(300);
        flotte(k);
      },
      d => `${BV.nombre(d.n)} points au club !`
    ],
    an: [
      '#fff7e6',
      '#2b1700',
      async d => {
        const H = z.clientHeight,
          m = mets(
            'fete__verre',
            '<svg viewBox="0 0 460 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40V22Q40 0 80 20T160 18 240 20 320 16 400 20 460 18V40Z" fill="#fff"/></svg><i></i>'
          );
        joue(m, [{ transform: `translateY(${H}px)` }, { transform: 'translateY(9%)' }], 1300, {
          easing: 'cubic-bezier(.4,0,.3,1)'
        });
        for (let i = 0; !vite && i < 34; i++) {
          const c = hasard(8, 26),
            p = mets('fete__bulle', '', `left:${hasard(2, 96)}%;width:${c}px;height:${c}px`);
          joue(
            p,
            [
              { transform: 'none', opacity: 1 },
              { transform: `translate(${hasard(-30, 30)}px,${-H * 0.8}px)`, opacity: 0 }
            ],
            hasard(1300, 2800),
            { delay: hasard(300, 2200), easing: 'ease-in' }
          ).then(() => p.remove());
        }
        await pause(850);
        const k = ko('sante');
        await joue(
          k,
          [
            { transform: 'translateY(260px) rotate(-14deg)', opacity: 0 },
            { transform: 'none', opacity: 1 }
          ],
          560,
          { easing: REBOND }
        );
        await joue(
          k,
          ['0deg', '16deg', '-4deg', '0deg'].map(rotate => ({ rotate })),
          420
        );
        onde('#fff');
        await ecrit(textes(BV.pluriel(+d.n, 'an'), 'au club', `Merci de faire vivre ${M.nomClub()}.`));
        flotte(k);
      },
      d => `${BV.pluriel(d.n, 'an')} au club, ça se fête !`
    ],
    equipe: [
      '#081433',
      '#ffffff',
      async d => {
        const g = ['VA', 'MOS', '!'].map((s, i) =>
          mets('fete__cri', s, `top:${20 + i * 20}%;color:${['#fff', ORANGE, CITRON][i]}`)
        );
        g.forEach(x => (x.style.opacity = 0));
        for (const x of g) {
          await joue(
            x,
            [
              { scale: 3, opacity: 0 },
              { scale: 1, opacity: 1 }
            ],
            220,
            { easing: 'ease-in' }
          );
          secoue(14);
          await pause(130);
        }
        g.forEach((x, i) =>
          joue(x, [{ transform: 'none' }, { transform: `translateX(${i % 2 ? 110 : -110}%)` }], 320, {
            easing: 'ease-in'
          }).then(() => x.remove())
        );
        await vague(ORANGE, '#1a1206', '50%', 460);
        const k = ko('vamos');
        joue(k, [{ transform: 'translate(-460px,120px) rotate(-30deg)' }, { transform: 'none' }], 520, {
          easing: REBOND
        });
        const e = mets(
          'fete__joueurs',
          (d.qui || [])
            .slice(0, 5)
            .map(q => `<span>${BV.visageNu(q)}</span>`)
            .join('')
        );
        [...e.children].forEach((x, i) =>
          joue(
            x,
            [
              {
                transform: `translate(${i % 2 ? 260 : -260}px,${hasard(-80, 80)}px) rotate(${i % 2 ? 200 : -200}deg)`,
                opacity: 0
              },
              { transform: 'none', opacity: 1 }
            ],
            560,
            { delay: 240 + i * 110, easing: REBOND }
          )
        );
        await pause(900);
        const t = textes('', `${d.nom} gagne ${d.score}`, `Contre ${d.contre}. Quelle équipe\u00a0!`);
        t.classList.add('fete__textes--bas');
        await ecrit(t);
        flotte(k);
      },
      d => `${d.nom} gagne ${d.score} contre ${d.contre} !`
    ],
    retour: [
      '#3f7df0',
      '#ffffff',
      async d => {
        const k = ko('pret-a-jouer'),
          r = mets('fete__volet', '<span>Fermé</span>');
        await pause(420);
        await joue(
          r,
          [0, -14, 0, -22, 0].map(y => ({ transform: `translateY(${y}px)` })),
          420,
          { easing: 'linear' }
        );
        r.firstChild.textContent = 'Ouvert';
        await joue(r.firstChild, [{ scale: 1.4 }, { scale: 1 }], 240, { easing: REBOND });
        joue(r, [{ transform: 'none' }, { transform: 'translateY(-105%)' }], 760, {
          easing: 'cubic-bezier(.6,0,.2,1)'
        }).then(() => r.remove());
        joue(
          k,
          [
            { transform: 'translateX(-380px)' },
            { transform: 'translateX(20px) rotate(4deg)', offset: 0.8 },
            { transform: 'none' }
          ],
          900,
          { delay: 320 }
        );
        await pause(1050);
        eclats(['#fff', CITRON, ORANGE], 22);
        await ecrit(textes('', 'Content de te revoir', d.txt));
        flotte(k);
      },
      null
    ],
    cadre: [
      '#4b2a8c',
      '#ffffff',
      async d => {
        const [c, bord] = BV.TEINTES_CADRES[d.n] || BV.TEINTES_CADRES[1],
          roi = d.n === BV.CADRES.length - 1,
          a = mets('fete__c fete__photo', BV.visageNu(D.moi));
        await surgit(a, 460);
        const s = mets(
            'fete__c',
            `<svg class="fete__anneau" viewBox="0 0 240 240" width="250" height="250" aria-hidden="true"><circle cx="120" cy="120" r="100" fill="none" stroke="${c}" stroke-width="17" stroke-linecap="round" pathLength="1" stroke-dasharray="1" transform="rotate(-90 120 120)"/>${roi ? `<path d="M78 20L70-34 98-12 120-46 142-12 170-34 162 20Z" fill="${c}" stroke="${bord}" stroke-width="6" stroke-linejoin="round"/>` : ''}</svg>`
          ),
          cr = s.querySelector('path');
        if (cr) cr.style.opacity = 0;
        joue(a, [{ rotate: '0deg' }, { rotate: '360deg' }], 900, { easing: 'cubic-bezier(.5,0,.2,1)' });
        await joue(s.querySelector('circle'), [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], 900, {
          easing: 'cubic-bezier(.5,0,.2,1)'
        });
        onde(c);
        if (cr)
          await joue(
            cr,
            [
              { transform: 'translateY(-260px) rotate(30deg)', opacity: 1 },
              { transform: 'none', opacity: 1 }
            ],
            380,
            { easing: 'ease-in' }
          );
        secoue(9);
        eclats([c, '#fff', ORANGE], 34);
        const k = ko('top');
        k.className = 'fete__petit-ko';
        joue(k, [{ transform: 'translateX(200px) rotate(20deg)' }, { transform: 'none' }], 460, { easing: REBOND });
        await ecrit(
          textes(
            '',
            `Cadre ${BV.CADRES[d.n][0]}`,
            `${BV.nombre(BV.CADRES[d.n][1])} points. Il entoure ta photo partout.`
          )
        );
        if (cr) boucle(cr, [{ rotate: '-3deg' }, { rotate: '3deg' }], 900);
      },
      d => `Je passe au cadre ${BV.CADRES[d.n][0]} !`
    ]
  };
  BV.FETES = Object.keys(SCENES);

  /* ---------- jouer une fête ---------- */
  BV.enFete = () => !!boite;
  BV.feter = async (nom, d = {}) => {
    if (boite || !SCENES[nom] || D.prefs().fetesNon) return false;
    const [c, encre, scene, partage] = SCENES[nom],
      ici = (boite = document.createElement('dialog'));
    ici.className = 'fete';
    ici.dataset.fete = nom;
    ici.setAttribute('aria-label', 'Récompense');
    z = document.createElement('div');
    z.className = 'fete__scene';
    ici.append(z);
    document.body.append(ici);
    fond(c, encre);
    calme = vite = reduit();
    attentes = [];
    let finie = false;
    ici.addEventListener('close', () => {
      passer();
      if (frappe) frappe();
      ici.remove();
      boite = null;
    });
    z.addEventListener('click', ev => {
      if (ev.target.closest('button') || finie) return;
      if (frappe) frappe();
      else passer();
    });
    ici.showModal();
    try {
      await scene(d);
    } catch (e) {
      console.error('fête', nom, e);
    }
    if (boite !== ici) return true;
    finie = true;
    const sombre = getComputedStyle(z).color === 'rgb(255, 255, 255)',
      bas = mets(
        `fete__bas${sombre ? ' fete__bas--clair' : ''}`,
        `${partage && D.valide ? '<button type="button" data-partage>Partager sur le mur</button>' : ''}<button type="button" data-suite>Continuer</button>`
      ),
      p = bas.querySelector('[data-partage]'),
      suite = bas.querySelector('[data-suite]');
    monte(bas);
    suite.onclick = () => ici.close();
    if (p)
      p.onclick = () => {
        BV.creerPub({ kind: 'annonce', title: '', body: BV.sur(partage(d)) });
        p.disabled = true;
        p.textContent = 'Partagé sur le mur';
      };
    suite.focus({ preventScroll: true });
    return true;
  };
})();
