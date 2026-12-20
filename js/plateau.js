/* Le Grand Détour — plateau illustré (SVG) et animations des pions */
(function () {
  'use strict';

  const NB_CASES = 40;            // cases 0 (départ) à 39 (arrivée)
  const ARRIVEE = NB_CASES - 1;
  const VB_W = 360, VB_H = 540;

  // Cases spéciales (index → type)
  const SPECIALES = {
    4: 'pari', 7: 'pont', 12: 'retour', 16: 'puits', 20: 'vol',
    24: 'pari', 27: 'pont', 32: 'retour', 36: 'vol'
  };

  const INFOS = {
    pont:   { nom: 'Pont',   couleur: '#F2A20C', regle: 'Tu traverses le pont : saute 3 cases plus loin.' },
    puits:  { nom: 'Puits',  couleur: '#4A5578', regle: 'Tu tombes dans le puits : bloqué tant que tu n\u2019as pas gagné une manche.' },
    pari:   { nom: 'Pari',   couleur: '#8B5CF6', regle: 'Avant la prochaine question, mise 1 à 3 cases. Gagné : tu avances d\u2019autant en plus. Perdu : tu recules d\u2019autant.' },
    vol:    { nom: 'Vol',    couleur: '#1E2235', regle: 'Si tu gagnes la prochaine manche, tu peux échanger ta place avec l\u2019autre joueur.' },
    retour: { nom: 'Retour', couleur: '#E5484D', regle: 'Demi-tour ! Recule de 4 cases.' }
  };

  // ---------- Géométrie : un parcours qui serpente ----------
  const cases = [];
  for (let i = 0; i < NB_CASES; i++) {
    const rang = Math.floor(i / 5), k = i % 5;
    const col = rang % 2 === 0 ? k : 4 - k;
    const x = 44 + col * 68;
    const y = 494 - rang * 63 + Math.round(6 * Math.sin(i * 1.3));
    cases.push({ x, y, rang });
  }

  function pointsRoute() {
    const pts = [];
    for (let i = 0; i < NB_CASES; i++) {
      pts.push(cases[i]);
      if (i % 5 === 4 && i < ARRIVEE) {
        const droite = cases[i].x > 180;
        pts.push({ x: droite ? 340 : 20, y: (cases[i].y + cases[i + 1].y) / 2 });
      }
    }
    return pts;
  }

  // Catmull-Rom → courbes de Bézier
  function cheminLisse(pts) {
    let d = `M${pts[0].x},${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const c1x = p1.x + (p2.x - p0.x) / 6, c1y = p1.y + (p2.y - p0.y) / 6;
      const c2x = p2.x - (p3.x - p1.x) / 6, c2y = p2.y - (p3.y - p1.y) / 6;
      d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2.x},${p2.y}`;
    }
    return d;
  }

  // ---------- Petits dessins du décor ----------
  const deco = {
    maison(x, y, c) {
      return `<g transform="translate(${x},${y})"><path d="M-8 0 V-8 L0 -15 L8 -8 V0 Z" fill="${c}" stroke="#1E2235" stroke-width="1.6" stroke-linejoin="round"/><path d="M-10 -7 L0 -16 L10 -7" fill="none" stroke="#1E2235" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><rect x="-2.5" y="-6" width="5" height="6" fill="#1E2235"/></g>`;
    },
    arbre(x, y) {
      return `<g transform="translate(${x},${y})"><rect x="-1.2" y="-4" width="2.4" height="5" fill="#7A4B2A"/><circle cx="0" cy="-9" r="7" fill="#3FA163" stroke="#1E2235" stroke-width="1.4"/><circle cx="-2.5" cy="-11" r="2" fill="#6CC489"/></g>`;
    },
    sapin(x, y) {
      return `<g transform="translate(${x},${y})"><path d="M0 -18 L7 -6 H3 L8 1 H-8 L-3 -6 H-7 Z" fill="#23784A" stroke="#1E2235" stroke-width="1.4" stroke-linejoin="round"/><rect x="-1.2" y="1" width="2.4" height="3" fill="#7A4B2A"/></g>`;
    },
    ble(x, y) {
      return `<g transform="translate(${x},${y})" stroke="#C98B12" stroke-width="1.6" stroke-linecap="round"><path d="M-5 0 V-9 M0 0 V-11 M5 0 V-9"/><path d="M-5 -9 l-2 -3 M-5 -9 l2 -3 M0 -11 l-2 -3 M0 -11 l2 -3 M5 -9 l-2 -3 M5 -9 l2 -3"/></g>`;
    },
    vache(x, y) {
      return `<g transform="translate(${x},${y})"><rect x="-8" y="-9" width="14" height="8" rx="3" fill="#fff" stroke="#1E2235" stroke-width="1.4"/><circle cx="-3" cy="-6" r="2" fill="#1E2235"/><rect x="5" y="-11" width="5" height="6" rx="2" fill="#fff" stroke="#1E2235" stroke-width="1.4"/><path d="M-6 -1 v3 M3 -1 v3" stroke="#1E2235" stroke-width="1.6"/></g>`;
    },
    montagne(x, y, s) {
      return `<g transform="translate(${x},${y}) scale(${s})"><path d="M-20 0 L-4 -24 L4 -14 L10 -20 L24 0 Z" fill="#8C84B8" stroke="#1E2235" stroke-width="1.6" stroke-linejoin="round"/><path d="M-9 -16 L-4 -24 L1 -17 L-2 -15 L-5 -18 Z" fill="#fff"/></g>`;
    },
    nuage(x, y) {
      return `<g transform="translate(${x},${y})" fill="#fff" opacity=".9"><circle cx="-6" cy="0" r="5"/><circle cx="1" cy="-3" r="6.5"/><circle cx="8" cy="0" r="4.5"/><rect x="-11" y="0" width="23" height="4" rx="2"/></g>`;
    },
    soleil(x, y) {
      return `<g transform="translate(${x},${y})"><circle r="11" fill="#FFC93C" stroke="#1E2235" stroke-width="1.6"/><g stroke="#F2A20C" stroke-width="2.4" stroke-linecap="round"><path d="M0 -15 V-19 M0 15 V19 M-15 0 H-19 M15 0 H19 M-11 -11 l-3 -3 M11 11 l3 3 M-11 11 l-3 3 M11 -11 l3 -3"/></g></g>`;
    },
    vague(x, y) {
      return `<path d="M${x - 10} ${y} q5 -4 10 0 t10 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`;
    },
    parasol(x, y) {
      return `<g transform="translate(${x},${y})"><path d="M0 0 V-14" stroke="#1E2235" stroke-width="1.6"/><path d="M-11 -12 Q0 -24 11 -12 Z" fill="#FF5A3C" stroke="#1E2235" stroke-width="1.4"/><path d="M-4 -12 Q0 -22 4 -12" fill="#fff"/></g>`;
    },
    canard(x, y) {
      return `<g transform="translate(${x},${y})"><ellipse cx="0" cy="-3" rx="6" ry="4" fill="#FFD447" stroke="#1E2235" stroke-width="1.2"/><circle cx="5" cy="-8" r="3" fill="#FFD447" stroke="#1E2235" stroke-width="1.2"/><path d="M8 -8 l3 1 -3 1" fill="#F2A20C"/></g>`;
    }
  };

  // Icônes des cases spéciales (centrées sur 0,0)
  const ICONES = {
    pont: '<path d="M-10 -2 H10" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><path d="M-8 7 V2 Q0 -6 8 2 V7" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/>',
    puits: '<path d="M-9 -9 H9" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M-7 -9 V1 M7 -9 V1" stroke="#fff" stroke-width="2"/><path d="M0 -9 V-4" stroke="#fff" stroke-width="1.6"/><path d="M-2.5 -4 H2.5 L2 -1 H-2 Z" fill="#fff"/><path d="M-9 1 V7 Q0 11 9 7 V1" fill="#fff"/><ellipse cx="0" cy="1" rx="9" ry="3" fill="#1E2235" stroke="#fff" stroke-width="1.6"/>',
    pari: '<circle r="9" fill="#fff"/><circle r="9" fill="none" stroke="#8B5CF6" stroke-width="3" stroke-dasharray="3.5 3.6"/><circle r="5" fill="none" stroke="#8B5CF6" stroke-width="1.6"/><path d="M-2 0 H2 M0 -2 V2" stroke="#8B5CF6" stroke-width="1.6" stroke-linecap="round"/>',
    vol: '<path d="M-11 -3 Q-11 -7 -6 -6 Q0 -4 6 -6 Q11 -7 11 -3 Q11 5 4 4 Q0 2 -4 4 Q-11 5 -11 -3 Z" fill="#fff"/><ellipse cx="-5" cy="-1" rx="2.6" ry="2" fill="#1E2235"/><ellipse cx="5" cy="-1" rx="2.6" ry="2" fill="#1E2235"/>',
    retour: '<path d="M5 8 V-1 A5 5 0 0 0 -5 -1 V4" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><path d="M-9 1 L-5 6 L-1 1" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'
  };

  function voiture(couleur, id) {
    // Petite voiture vue de côté, centrée sur (0,0), roues au niveau y=0
    return `<g id="${id}" class="pion"><g class="pion-corps">
      <ellipse cx="0" cy="3" rx="15" ry="3" fill="rgba(30,34,53,.25)"/>
      <path d="M-15 -3 Q-15 -9 -9 -10 L-6 -16 Q-5 -18 -2 -18 H6 Q9 -18 10 -15 L12 -10 Q16 -9 16 -4 V-2 Q16 0 14 0 H-13 Q-15 0 -15 -3 Z" fill="${couleur}" stroke="#1E2235" stroke-width="2" stroke-linejoin="round"/>
      <path d="M-4 -15 H5 Q7 -15 8 -13 L9 -10 H-6 Z" fill="#CFEFFF" stroke="#1E2235" stroke-width="1.4" stroke-linejoin="round"/>
      <circle cx="-8" cy="0" r="4" fill="#1E2235"/><circle cx="-8" cy="0" r="1.6" fill="#fff"/>
      <circle cx="9" cy="0" r="4" fill="#1E2235"/><circle cx="9" cy="0" r="1.6" fill="#fff"/>
      <rect x="13" y="-7" width="3" height="2.4" rx="1" fill="#FFE27A"/>
    </g></g>`;
  }

  function dessiner(svgEl, couleurs) {
    const pts = pointsRoute();
    const d = cheminLisse(pts);
    let s = '';

    // Défs
    s += `<defs>
      <linearGradient id="g-mer" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4FC3E0"/><stop offset="1" stop-color="#8FDDEE"/></linearGradient>
      <pattern id="p-champ" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(20)"><rect width="12" height="12" fill="#D6EAA0"/><rect width="5" height="12" fill="#C9E28C"/></pattern>
    </defs>`;

    // Bandes de paysage (du bas vers le haut)
    const yRang = (r) => 494 - r * 63;
    const lim = (r) => yRang(r) + 31; // frontière basse du rang r
    s += `<rect x="0" y="${lim(1)}" width="${VB_W}" height="${VB_H - lim(1)}" fill="#F6E4C3"/>`;             // ville
    s += `<rect x="0" y="${lim(3)}" width="${VB_W}" height="${lim(1) - lim(3)}" fill="url(#p-champ)"/>`;     // champs
    s += `<rect x="0" y="${lim(5)}" width="${VB_W}" height="${lim(3) - lim(5)}" fill="#A8DCA6"/>`;           // forêt
    s += `<rect x="0" y="${lim(6)}" width="${VB_W}" height="${lim(5) - lim(6)}" fill="#D9D3EE"/>`;           // montagne
    s += `<rect x="0" y="0" width="${VB_W}" height="${lim(6)}" fill="#FBE3A6"/>`;                             // plage
    s += `<path d="M0 0 H${VB_W} V24 Q${VB_W - 40} 34 ${VB_W - 90} 26 T ${VB_W - 200} 28 T 80 26 T 0 30 Z" fill="url(#g-mer)"/>`;
    // lac dans la forêt
    s += `<ellipse cx="180" cy="${(yRang(4) + yRang(5)) / 2}" rx="54" ry="9" fill="#6FCDE3" stroke="#1E2235" stroke-width="1.4"/>`;

    // Décor : on place les éléments dans les bandes entre deux rangées
    const entre = (r) => (yRang(r) + yRang(r + 1)) / 2 + 9;
    const xs = [78, 146, 214, 282];
    const D = [];
    // ville
    D.push(deco.maison(xs[0], entre(0), '#FF8A65'), deco.maison(xs[1] + 4, entre(0), '#FFD447'), deco.arbre(xs[2], entre(0)), deco.maison(xs[3], entre(0), '#7FC8F8'));
    D.push(deco.maison(xs[0], entre(1), '#B794F6'), deco.arbre(xs[1], entre(1)), deco.maison(xs[2], entre(1), '#FF8A65'), deco.arbre(xs[3], entre(1)));
    D.push(deco.maison(340, VB_H - 6, '#7FC8F8'), deco.arbre(322, VB_H - 4));
    // champs
    D.push(deco.ble(xs[0], entre(2)), deco.vache(xs[1], entre(2)), deco.ble(xs[2], entre(2)), deco.ble(xs[3], entre(2)));
    D.push(deco.vache(xs[0], entre(3)), deco.ble(xs[1], entre(3)), deco.arbre(xs[2], entre(3)), deco.vache(xs[3], entre(3)));
    // forêt + lac
    D.push(deco.sapin(xs[0] - 6, entre(4) + 2), deco.canard(170, entre(4) - 7), deco.canard(196, entre(4) - 9), deco.sapin(xs[3] + 6, entre(4) + 2));
    D.push(deco.sapin(xs[0], entre(5)), deco.sapin(xs[1], entre(5)), deco.sapin(xs[2], entre(5)), deco.sapin(xs[3], entre(5)));
    // montagnes
    D.push(deco.montagne(xs[0], entre(6) + 3, 0.62), deco.montagne(xs[2] - 30, entre(6) + 3, 0.5), deco.montagne(xs[3] + 8, entre(6) + 3, 0.62));
    // plage
    D.push(deco.soleil(30, 16), deco.nuage(120, 12), deco.nuage(250, 10), deco.vague(70, 18), deco.vague(200, 20), deco.vague(300, 16));
    D.push(deco.parasol(xs[1] + 10, lim(6) - 2));
    s += D.join('');

    // Route
    s += `<path d="${d}" fill="none" stroke="#1E2235" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/>`;
    s += `<path d="${d}" fill="none" stroke="#4B5068" stroke-width="29" stroke-linecap="round" stroke-linejoin="round"/>`;
    s += `<path d="${d}" fill="none" stroke="#FFD447" stroke-width="2.4" stroke-dasharray="7 9" stroke-linecap="round"/>`;

    // Cases
    let c = '';
    for (let i = 0; i < NB_CASES; i++) {
      const { x, y } = cases[i];
      const t = SPECIALES[i];
      if (i === 0) {
        c += `<g class="case" data-i="0"><circle cx="${x}" cy="${y}" r="21" fill="#fff" stroke="#1E2235" stroke-width="3"/>
          <path d="M${x - 6} ${y + 9} V${y - 11}" stroke="#1E2235" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M${x - 5} ${y - 11} H${x + 9} L${x + 6} ${y - 6.5} L${x + 9} ${y - 2} H${x - 5} Z" fill="#2E9E5B" stroke="#1E2235" stroke-width="1.4" stroke-linejoin="round"/>
          <text x="${x + 2}" y="${y + 36}" text-anchor="middle" class="lib-case">DÉPART</text></g>`;
      } else if (i === ARRIVEE) {
        c += `<g class="case" data-i="${i}"><circle cx="${x}" cy="${y}" r="25" fill="#FFC93C" stroke="#1E2235" stroke-width="3.2"/>
          <g transform="translate(${x},${y + 9})">${deco.parasol(0, 0)}</g>
          <path d="M${x - 14} ${y + 10} H${x + 14}" stroke="#1E2235" stroke-width="2" stroke-linecap="round"/>
          <text x="${x}" y="${y - 31}" text-anchor="middle" class="lib-case">ARRIVÉE</text></g>`;
      } else if (t) {
        c += `<g class="case speciale" data-i="${i}" data-type="${t}"><circle cx="${x}" cy="${y}" r="20" fill="${INFOS[t].couleur}" stroke="#1E2235" stroke-width="3"/>
          <g transform="translate(${x},${y})">${ICONES[t]}</g></g>`;
      } else {
        c += `<g class="case" data-i="${i}"><circle cx="${x}" cy="${y}" r="18" fill="#FFFDF6" stroke="#1E2235" stroke-width="3"/>
          <text x="${x}" y="${y + 5.5}" text-anchor="middle" class="num-case">${i}</text></g>`;
      }
    }
    s += c;

    // Halo de surbrillance + pions
    s += `<circle id="halo" cx="-99" cy="-99" r="26" fill="none" stroke="#fff" stroke-width="4" opacity="0"/>`;
    s += voiture(couleurs[0], 'pion-0') + voiture(couleurs[1], 'pion-1');

    svgEl.setAttribute('viewBox', `0 0 ${VB_W} ${VB_H}`);
    svgEl.innerHTML = s;
  }

  // ---------- Positionnement & animation des pions ----------
  const posAffichee = [0, 0];
  function decalage(joueur, a, b) {
    return a === b ? (joueur === 0 ? -10 : 10) : 0;
  }
  function coordPion(joueur, caseIdx, autreCase) {
    const c = cases[caseIdx];
    return { x: c.x + decalage(joueur, caseIdx, autreCase), y: c.y + 4 };
  }
  function placer(svgEl, joueur, x, y, saut) {
    const g = svgEl.querySelector('#pion-' + joueur);
    if (g) g.setAttribute('transform', `translate(${x.toFixed(1)},${(y - (saut || 0)).toFixed(1)})`);
  }
  function placerTous(svgEl, positions) {
    posAffichee[0] = positions[0]; posAffichee[1] = positions[1];
    for (let j = 0; j < 2; j++) {
      const p = coordPion(j, positions[j], positions[1 - j]);
      placer(svgEl, j, p.x, p.y, 0);
    }
    // le pion du dessus : celui qui est le plus loin
    const g0 = svgEl.querySelector('#pion-0'), g1 = svgEl.querySelector('#pion-1');
    if (g0 && g1) (positions[0] > positions[1] ? g0 : g1).parentNode.appendChild(positions[0] > positions[1] ? g0 : g1);
  }

  const reduit = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function anim(duree, fn) {
    return new Promise((ok) => {
      if (reduit()) { fn(1); return ok(); }
      const t0 = performance.now();
      function pas(t) {
        const k = Math.min(1, (t - t0) / duree);
        fn(k);
        if (k < 1) requestAnimationFrame(pas); else ok();
      }
      requestAnimationFrame(pas);
    });
  }

  // Avance (ou recule) case par case
  async function deplacer(svgEl, joueur, de, vers, autreCase) {
    const g = svgEl.querySelector('#pion-' + joueur);
    if (g) g.parentNode.appendChild(g);
    const sens = vers > de ? 1 : -1;
    let cur = de;
    while (cur !== vers) {
      const next = cur + sens;
      const a = coordPion(joueur, cur, autreCase), b = coordPion(joueur, next, autreCase);
      await anim(170, (k) => {
        const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        placer(svgEl, joueur, a.x + (b.x - a.x) * e, a.y + (b.y - a.y) * e, Math.sin(Math.PI * k) * 9);
      });
      cur = next;
    }
    posAffichee[joueur] = vers;
    const p = coordPion(joueur, vers, autreCase);
    placer(svgEl, joueur, p.x, p.y, 0);
    const p2 = coordPion(1 - joueur, autreCase, vers);
    placer(svgEl, 1 - joueur, p2.x, p2.y, 0);
  }

  // Glissement direct (pont, échange)
  async function glisser(svgEl, joueur, de, vers, autreCase, duree) {
    const g = svgEl.querySelector('#pion-' + joueur);
    if (g) g.parentNode.appendChild(g);
    const a = coordPion(joueur, de, autreCase), b = coordPion(joueur, vers, autreCase);
    await anim(duree || 520, (k) => {
      const e = 1 - Math.pow(1 - k, 3);
      placer(svgEl, joueur, a.x + (b.x - a.x) * e, a.y + (b.y - a.y) * e, Math.sin(Math.PI * k) * 22);
    });
    posAffichee[joueur] = vers;
  }

  function halo(svgEl, caseIdx, couleur) {
    const h = svgEl.querySelector('#halo');
    if (!h) return;
    if (caseIdx == null) { h.setAttribute('opacity', '0'); h.classList.remove('pulse'); return; }
    const c = cases[caseIdx];
    h.setAttribute('cx', c.x); h.setAttribute('cy', c.y);
    h.setAttribute('stroke', couleur || '#fff');
    h.setAttribute('opacity', '1');
    h.classList.remove('pulse'); void h.getBBox(); h.classList.add('pulse');
  }

  window.Plateau = {
    NB_CASES, ARRIVEE, SPECIALES, INFOS, ICONES,
    dessiner, placerTous, deplacer, glisser, halo
  };
})();
