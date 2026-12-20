/* Le Grand Détour — vérification tolérante des réponses et outils numériques */
(function () {
  'use strict';

  const MOTS_VIDES = new Set(('le la les l un une des du de d au aux a et ou en ce ces c cest sont est etait etaient ' +
    'tous toutes tout toute ils elles il elle on y se s sa son ses leur leurs ont qui que qu quoi ' +
    'ca cela ceci the of avec par pour dans sur trucs truc choses chose genre').split(' '));

  function normaliser(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/œ/g, 'oe').replace(/æ/g, 'ae')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[’'`´-]/g, ' ')
      .replace(/[^a-z0-9 ]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function singulier(m) {
    if (m.length > 3 && /[sx]$/.test(m)) return m.slice(0, -1);
    return m;
  }

  function mots(s) {
    return normaliser(s).split(' ').filter((m) => m && !MOTS_VIDES.has(m)).map(singulier);
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    let prev = new Array(b.length + 1);
    for (let j = 0; j <= b.length; j++) prev[j] = j;
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[b.length];
  }

  // Tolérance aux fautes selon la longueur du mot
  function tolerance(n) {
    if (n <= 4) return 0;
    if (n <= 7) return 1;
    if (n <= 12) return 2;
    return 3;
  }

  function motProche(a, b) {
    return levenshtein(a, b) <= tolerance(b.length);
  }

  // Vrai si la réponse correspond à l'une des réponses acceptées
  const NEGATIONS = new Set(['pas', 'non', 'aucun', 'aucune', 'jamais', 'ni', 'sans']);

  function verifier(reponse, acceptees) {
    const A = mots(reponse);
    if (!A.length) return false;
    const negA = A.some((m) => NEGATIONS.has(m));
    const aJoint = A.join(' ');
    for (const acc of acceptees || []) {
      const B = mots(acc);
      if (!B.length) continue;
      const bJoint = B.join(' ');
      // « pas des animaux » ne doit pas valider « animaux » (et inversement)
      if (negA !== B.some((m) => NEGATIONS.has(m))) continue;
      if (aJoint === bJoint) return true;
      if (levenshtein(aJoint, bJoint) <= tolerance(bJoint.length)) return true;
      // tous les mots-clés de la réponse acceptée se retrouvent dans la réponse du joueur
      if (B.every((b) => A.some((a) => motProche(a, b)))) return true;
      // mots collés (« deterre » pour « de terre »)
      if (aJoint.replace(/ /g, '') === bJoint.replace(/ /g, '')) return true;
    }
    return false;
  }

  // ---------- Nombres ----------
  function lireNombre(txt) {
    if (txt == null) return NaN;
    let s = String(txt).trim().replace(/[\s\u00a0\u202f]/g, '').replace(/,/g, '.');
    // plusieurs points : séparateurs de milliers (« 1.300.000 »)
    if ((s.match(/\./g) || []).length > 1) s = s.replace(/\./g, '');
    if (!/^\d*\.?\d+$|^\d+\.$/.test(s)) return NaN;
    return parseFloat(s);
  }

  function formater(n) {
    if (n == null || !isFinite(n)) return '';
    const arrondi = Math.abs(n) >= 100 ? Math.round(n * 100) / 100 : Math.round(n * 1000) / 1000;
    return arrondi.toLocaleString('fr-FR', { maximumFractionDigits: 3 });
  }

  // Écart lisible : « Trop haut de 1 295 km », « Trop tôt de 12 ans », « Pile ! »
  function ecart(estimation, reponse, unite, uniteAffichee) {
    const d = Math.abs(estimation - reponse);
    if (d < 1e-9) return { abs: 0, texte: '🎯 Pile !' };
    if (unite === 'année') {
      return { abs: d, texte: (estimation < reponse ? 'Trop tôt' : 'Trop tard') + ' de ' + formater(d) + (d >= 2 ? ' ans' : ' an') };
    }
    const pct = reponse === 0 ? 100 : (d / Math.abs(reponse)) * 100;
    let t = (estimation < reponse ? 'Trop bas' : 'Trop haut') + ' de ' + formater(d) + (uniteAffichee ? ' ' + uniteAffichee : '');
    if (pct < 10) t += ' (' + (pct < 1 ? 'moins de 1' : pct.toFixed(1).replace('.', ',')) + ' %)';
    return { abs: d, pct, texte: t };
  }

  // Bonus « dans le mille » : réponse exacte ou à moins de 2 % (± 2 ans pour une année)
  function dansLeMille(estimation, reponse, unite) {
    const d = Math.abs(estimation - reponse);
    if (unite === 'année') return d <= 2;
    return d <= Math.abs(reponse) * 0.02 + 1e-9;
  }

  window.Verif = { normaliser, mots, verifier, levenshtein, lireNombre, formater, ecart, dansLeMille };
})();
