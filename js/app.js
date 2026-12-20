/* Le Grand Détour — logique du jeu et écrans */
(function () {
  'use strict';

  const { NB_CASES, ARRIVEE, SPECIALES, INFOS, ICONES } = window.Plateau;
  const V = window.Verif;

  const COULEURS = ['#FF6B4A', '#3D8BFF'];
  const SEUIL_ALERTE = 20;
  const CLE_PARTIE = 'gd.partie.v1';
  const CLE_JOUEES = 'gd.jouees.v1';
  const CLE_NOMS = 'gd.noms.v1';
  const CLE_MODE = 'gd.mode.v1';

  const MODES = {
    estimation: { nom: 'L\u2019Estimation', court: 'Estimation', desc: 'Le plus proche du bon chiffre gagne' },
    lien: { nom: 'Le Lien caché', court: 'Lien caché', desc: 'Trouve ce qui relie 4 éléments' },
    melange: { nom: 'Mélange', court: 'Mélange', desc: 'Une question de chaque, à tour de rôle' }
  };

  const $ = (sel, el) => (el || document).querySelector(sel);
  // Espaces fines insécables avant ! ? ; : et dans les guillemets (pas d'orphelins en fin de ligne)
  const typo = (html) => html
    .replace(/ ([!?;»])/g, '\u202f$1')
    .replace(/« /g, '«\u202f')
    .replace(/([^\s"=]) : /g, '$1\u202f: ');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- Stockage ----------
  const store = {
    lire(cle, defaut) {
      try { const v = localStorage.getItem(cle); return v ? JSON.parse(v) : defaut; } catch (e) { return defaut; }
    },
    ecrire(cle, val) {
      try { localStorage.setItem(cle, JSON.stringify(val)); } catch (e) { /* stockage plein ou privé */ }
    },
    effacer(cle) { try { localStorage.removeItem(cle); } catch (e) { /* rien */ } }
  };

  // ---------- Questions ----------
  const PAQUETS = { estimation: [], lien: [] };
  let jouees = { estimation: [], lien: [] };

  function chargerJouees() {
    const j = store.lire(CLE_JOUEES, null);
    jouees = { estimation: (j && j.estimation) || [], lien: (j && j.lien) || [] };
  }
  function marquerJouee(type, id) {
    if (!jouees[type].includes(id)) jouees[type].push(id);
    store.ecrire(CLE_JOUEES, jouees);
  }
  function compteur(type) {
    const ids = new Set(PAQUETS[type].map((q) => q.id));
    const faites = jouees[type].filter((id) => ids.has(id)).length;
    return { faites, total: PAQUETS[type].length, reste: PAQUETS[type].length - faites };
  }
  function tirer(type) {
    const deja = new Set(jouees[type]);
    const dispo = PAQUETS[type].filter((q) => !deja.has(q.id));
    if (!dispo.length) return null;
    return dispo[Math.floor(Math.random() * dispo.length)];
  }
  function trouver(type, id) { return PAQUETS[type].find((q) => q.id === id); }

  async function chargerPaquets() {
    const charger = async (f) => {
      const r = await fetch(f, { cache: 'no-cache' });
      if (!r.ok) throw new Error(f);
      return r.json();
    };
    const [e, l] = await Promise.all([charger('data/estimation.json'), charger('data/lien.json')]);
    PAQUETS.estimation = e; PAQUETS.lien = l;
  }

  // ---------- État de la partie ----------
  let S = null;
  const sauver = () => { if (S) store.ecrire(CLE_PARTIE, S); };

  function nouvellePartie(mode, noms) {
    S = {
      v: 1, mode,
      joueurs: noms.map((nom) => ({ nom, pos: 0, bloque: false, vol: false, pari: false, mise: 0 })),
      manche: 1, premier: 0,
      phase: 'plateau',
      q: null, reponses: [null, null], etape: 0,
      verdicts: [false, false], auto: [false, false],
      file: [], message: { titre: 'C\u2019est parti !', texte: 'Premier arrivé à la plage a gagné.' },
      vainqueur: null
    };
    sauver();
  }

  const ordre = () => [S.premier, 1 - S.premier];
  const J = (i) => S.joueurs[i];
  const nomJ = (i) => esc(J(i).nom);

  function typeManche() {
    if (S.mode !== 'melange') return S.mode;
    const prefere = S.manche % 2 === 1 ? 'estimation' : 'lien';
    const autre = prefere === 'estimation' ? 'lien' : 'estimation';
    if (compteur(prefere).reste > 0) return prefere;
    if (compteur(autre).reste > 0) return autre;
    return prefere;
  }

  // ---------- Navigation ----------
  const ecrans = { accueil: $('#ecran-accueil'), jeu: $('#ecran-jeu') };
  const overlay = $('#overlay');
  const svg = $('#plateau');

  function montrer(nom) {
    Object.entries(ecrans).forEach(([k, el]) => el.classList.toggle('actif', k === nom));
  }
  function ouvrirOverlay(html, classe) {
    overlay.className = 'overlay ouvert ' + (classe || '');
    overlay.innerHTML = '<div class="overlay-contenu">' + typo(html) + '</div>';
    overlay.scrollTop = 0;
    const c = overlay.firstElementChild; if (c) c.scrollTop = 0;
  }
  function fermerOverlay() {
    overlay.className = 'overlay';
    overlay.innerHTML = '';
  }

  // ---------- ACCUEIL ----------
  function rendreAccueil() {
    montrer('accueil');
    fermerOverlay();
    const noms = store.lire(CLE_NOMS, ['', '']);
    const modeChoisi = store.lire(CLE_MODE, 'melange');
    const sauvegarde = store.lire(CLE_PARTIE, null);
    const enCours = sauvegarde && sauvegarde.phase !== 'victoire' ? sauvegarde : null;

    const carteMode = (m) => {
      let compte = '';
      if (m === 'melange') {
        const a = compteur('estimation'), b = compteur('lien');
        compte = `${a.faites + b.faites} / ${a.total + b.total} jouées`;
      } else {
        const c = compteur(m);
        compte = `${c.faites} / ${c.total} jouées`;
      }
      return `<button class="carte-mode ${m === modeChoisi ? 'choisi' : ''}" data-mode="${m}" type="button" aria-pressed="${m === modeChoisi}">
        <span class="icone-mode">${iconeMode(m)}</span>
        <span class="texte-mode"><strong>${MODES[m].nom}</strong><small>${MODES[m].desc}</small><em>${compte}</em></span>
        <span class="coche" aria-hidden="true"></span>
      </button>`;
    };

    const alertes = ['estimation', 'lien'].map((t) => {
      const c = compteur(t);
      if (c.reste > SEUIL_ALERTE) return '';
      return `<p class="alerte">⛽ ${MODES[t].court} : plus que ${c.reste} question${c.reste > 1 ? 's' : ''}. Bientôt à court : demande de nouvelles questions à Claude.</p>`;
    }).join('');

    ecrans.accueil.innerHTML = typo(`
      <div class="accueil-inner">
        <header class="logo">
          ${logoSVG()}
          <h1>Le Grand Détour</h1>
          <p class="sous-titre">Le jeu de culture G de la banquette arrière</p>
        </header>

        ${enCours ? `<button class="btn btn-principal btn-reprendre" id="btn-reprendre" type="button">▶ Reprendre la partie<small>${esc(enCours.joueurs[0].nom)} case ${enCours.joueurs[0].pos} · ${esc(enCours.joueurs[1].nom)} case ${enCours.joueurs[1].pos}</small></button>` : ''}

        <section class="bloc">
          <h2>Les joueurs</h2>
          <label class="champ-joueur" style="--c:${COULEURS[0]}">
            <span class="pastille">${voitureMini(COULEURS[0])}</span>
            <input id="nom-0" type="text" maxlength="14" placeholder="Joueur 1" value="${esc(noms[0])}" autocomplete="off" autocapitalize="words" enterkeyhint="next">
          </label>
          <label class="champ-joueur" style="--c:${COULEURS[1]}">
            <span class="pastille">${voitureMini(COULEURS[1])}</span>
            <input id="nom-1" type="text" maxlength="14" placeholder="Joueur 2" value="${esc(noms[1])}" autocomplete="off" autocapitalize="words" enterkeyhint="done">
          </label>
        </section>

        <section class="bloc">
          <h2>Le mode</h2>
          ${alertes}
          <div class="modes">${['estimation', 'lien', 'melange'].map(carteMode).join('')}</div>
        </section>
        <button class="btn-lien" id="btn-regles" type="button">Comment jouer ?</button>
      </div>
      <div class="actions-accueil">
        <button class="btn ${enCours ? 'btn-secondaire' : 'btn-principal'}" id="btn-jouer" type="button">${enCours ? 'Nouvelle partie' : 'C\u2019est parti !'}</button>
      </div>`);

    ecrans.accueil.querySelectorAll('.carte-mode').forEach((b) => b.addEventListener('click', () => {
      store.ecrire(CLE_MODE, b.dataset.mode);
      ecrans.accueil.querySelectorAll('.carte-mode').forEach((x) => {
        x.classList.toggle('choisi', x === b); x.setAttribute('aria-pressed', x === b);
      });
    }));
    const memoNoms = () => store.ecrire(CLE_NOMS, [$('#nom-0').value.trim(), $('#nom-1').value.trim()]);
    $('#nom-0').addEventListener('input', memoNoms);
    $('#nom-1').addEventListener('input', memoNoms);
    $('#nom-0').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('#nom-1').focus(); } });
    $('#nom-1').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } });

    $('#btn-jouer').addEventListener('click', () => {
      const n0 = $('#nom-0').value.trim() || 'Joueur 1';
      let n1 = $('#nom-1').value.trim() || 'Joueur 2';
      if (n1.toLowerCase() === n0.toLowerCase()) n1 += ' 2';
      const mode = store.lire(CLE_MODE, 'melange');
      const lance = () => {
        memoNoms();
        nouvellePartie(mode, [n0, n1]);
        demarrerJeu();
      };
      if (enCours) confirmer('Nouvelle partie ?', 'La partie en cours sera perdue.', 'Oui, on recommence', lance);
      else lance();
    });
    const rep = $('#btn-reprendre');
    if (rep) rep.addEventListener('click', () => { S = enCours; demarrerJeu(); });
    $('#btn-regles').addEventListener('click', () => afficherRegles());
  }

  function confirmer(titre, texte, oui, action) {
    ouvrirOverlay(`<div class="carte-dialogue">
      <h2>${titre}</h2><p>${texte}</p>
      <button class="btn btn-principal" id="dlg-oui" type="button">${oui}</button>
      <button class="btn btn-secondaire" id="dlg-non" type="button">Annuler</button>
    </div>`, 'dialogue');
    $('#dlg-oui').addEventListener('click', () => { fermerOverlay(); action(); });
    $('#dlg-non').addEventListener('click', () => { fermerOverlay(); if (!S || !ecrans.jeu.classList.contains('actif')) rendreAccueil(); else rendrePhase(); });
  }

  function afficherRegles(retour) {
    const ligne = (t) => `<li><span class="mini-case" style="background:${INFOS[t].couleur}"><svg viewBox="-14 -14 28 28">${ICONES[t]}</svg></span><span><strong>${INFOS[t].nom}</strong> ${INFOS[t].regle}</span></li>`;
    ouvrirOverlay(`<div class="carte-dialogue regles">
      <h2>Comment jouer ?</h2>
      <ol class="etapes">
        <li>Les deux joueurs répondent à la même question, <strong>chacun en secret</strong>, en se passant le téléphone.</li>
        <li>On révèle : le gagnant de la manche <strong>lance le dé</strong> et avance.</li>
        <li>Le premier à atteindre <strong>la plage</strong> (case 39) gagne.</li>
      </ol>
      <h3>L\u2019Estimation</h3>
      <p>Le plus proche du bon chiffre gagne. Pile ou à moins de 2 % (± 2 ans pour une date) : <strong>+3 cases bonus</strong>. Égalité : les deux avancent.</p>
      <h3>Le Lien caché</h3>
      <p>Trouve ce qui relie les 4 éléments. Ceux qui trouvent avancent. Le verdict automatique se trompe ? Corrigez-le ensemble avec <strong>« Je valide »</strong> ou <strong>« Je conteste »</strong>.</p>
      <h3>Les cases spéciales</h3>
      <ul class="legende">${['pont', 'puits', 'pari', 'vol', 'retour'].map(ligne).join('')}</ul>
      <p class="petit">Une case atteinte grâce à un pont, un retour ou un échange ne déclenche pas d\u2019autre effet.</p>
      <button class="btn btn-principal" id="regles-ok" type="button">Compris !</button>
    </div>`, 'dialogue');
    $('#regles-ok').addEventListener('click', () => { fermerOverlay(); if (retour) retour(); });
  }

  // ---------- JEU ----------
  function demarrerJeu() {
    montrer('jeu');
    Plateau.dessiner(svg, COULEURS);
    svg.querySelectorAll('.case.speciale').forEach((c) => c.addEventListener('click', () => {
      if (document.querySelector('.banniere') || S.phase === 'roule') return;
      banniere(c.dataset.type, null);
    }));
    Plateau.placerTous(svg, [J(0).pos, J(1).pos]);
    // Une animation interrompue (fermeture de l'appli) reprend proprement
    if (S.phase === 'roule') S.phase = 'des';
    rendrePhase();
  }

  function rendreEntete() {
    const statut = (j) => {
      const s = [];
      if (j.bloque) s.push(`<span class="statut" style="background:${INFOS.puits.couleur}">PUITS</span>`);
      if (j.vol) s.push(`<span class="statut" style="background:${INFOS.vol.couleur}">VOL</span>`);
      if (j.pari) s.push(`<span class="statut" style="background:${INFOS.pari.couleur}">PARI</span>`);
      return s.join('');
    };
    const ce = compteur('estimation'), cl = compteur('lien');
    $('#entete').innerHTML = `
      <div class="joueurs">
        ${[0, 1].map((i) => `<div class="chip-joueur" style="--c:${COULEURS[i]}">
          <span class="pastille">${voitureMini(COULEURS[i])}</span>
          <span class="chip-txt"><strong>${nomJ(i)}</strong><small>case ${J(i).pos} ${statut(J(i))}</small></span>
        </div>`).join('')}
        <button class="btn-menu" id="btn-menu" type="button" aria-label="Menu"><span></span><span></span><span></span></button>
      </div>
      <div class="compteurs ${ce.reste <= SEUIL_ALERTE || cl.reste <= SEUIL_ALERTE ? 'bas' : ''}">
        <span>Estimation : <b>${ce.faites} / ${ce.total}</b><i> jouées</i></span>
        <span>Lien caché : <b>${cl.faites} / ${cl.total}</b><i> jouées</i></span>
      </div>`;
    $('#btn-menu').addEventListener('click', ouvrirMenu);
  }

  function ouvrirMenu() {
    ouvrirOverlay(`<div class="carte-dialogue">
      <h2>Pause</h2>
      <p>Manche ${S.manche} · ${MODES[S.mode].nom}</p>
      <button class="btn btn-principal" id="m-reprendre" type="button">Continuer la partie</button>
      <button class="btn btn-secondaire" id="m-regles" type="button">Règles et cases spéciales</button>
      <button class="btn btn-secondaire" id="m-accueil" type="button">Retour à l\u2019accueil<small>la partie est sauvegardée</small></button>
      <button class="btn-lien danger" id="m-abandon" type="button">Abandonner la partie</button>
    </div>`, 'dialogue');
    $('#m-reprendre').addEventListener('click', () => { fermerOverlay(); rendrePhase(); });
    $('#m-regles').addEventListener('click', () => afficherRegles(() => rendrePhase()));
    $('#m-accueil').addEventListener('click', () => { sauver(); rendreAccueil(); });
    $('#m-abandon').addEventListener('click', () => confirmer('Abandonner ?', 'La partie sera effacée. Les questions déjà jouées restent jouées.', 'Abandonner', () => {
      store.effacer(CLE_PARTIE); S = null; rendreAccueil();
    }));
  }

  function panneau(html) {
    $('#panneau').innerHTML = typo(html);
  }

  function rendrePhase() {
    sauver();
    rendreEntete();
    Plateau.halo(svg, null);
    switch (S.phase) {
      case 'plateau': return phasePlateau();
      case 'pari': return phasePari();
      case 'question': return phaseQuestion();
      case 'passe': return phasePasse();
      case 'revelation': return phaseRevelation();
      case 'des': return phaseDes();
      case 'victoire': return phaseVictoire();
      case 'epuise': return phaseEpuise();
      default: S.phase = 'plateau'; return phasePlateau();
    }
  }

  // --- Entre deux manches
  function phasePlateau() {
    fermerOverlay();
    const t = typeManche();
    const m = S.message || {};
    panneau(`
      <div class="msg">${m.titre ? `<strong>${m.titre}</strong>` : ''}${m.texte ? `<span>${m.texte}</span>` : ''}</div>
      <button class="btn btn-principal" id="btn-suivante" type="button">
        ${S.manche === 1 ? 'Première question' : 'Question suivante'}
        <small>Manche ${S.manche} · ${MODES[t].nom} · ${nomJ(S.premier)} répond en 1er</small>
      </button>`);
    $('#btn-suivante').addEventListener('click', debutManche);
  }

  function debutManche() {
    const parieurs = ordre().filter((i) => J(i).pari);
    if (parieurs.length) { S.phase = 'pari'; S.pariIdx = parieurs[0]; return rendrePhase(); }
    lancerQuestion();
  }

  function phasePari() {
    const i = S.pariIdx;
    ouvrirOverlay(`<div class="ecran-pari" style="--c:${COULEURS[i]}">
      <div class="bandeau-joueur">${voitureMini(COULEURS[i])}<span>${nomJ(i)}</span></div>
      <div class="mini-case grande" style="background:${INFOS.pari.couleur}"><svg viewBox="-14 -14 28 28">${ICONES.pari}</svg></div>
      <h2>Case Pari !</h2>
      <p>Tu es case ${J(i).pos}. Combien de cases mises-tu sur la prochaine question ?</p>
      <div class="choix-mise">${[1, 2, 3].map((n) => `<button class="btn-mise" data-n="${n}" type="button">${n}</button>`).join('')}</div>
      <p class="regle-pari"><b>Gagné</b> : tu avances d\u2019autant en plus du dé.<br><b>Perdu</b> : tu recules d\u2019autant.</p>
    </div>`, 'plein');
    overlay.querySelectorAll('.btn-mise').forEach((b) => b.addEventListener('click', () => {
      J(i).mise = +b.dataset.n;
      J(i).pari = false;
      const reste = ordre().filter((k) => J(k).pari);
      if (reste.length) { S.pariIdx = reste[0]; rendrePhase(); } else lancerQuestion();
    }));
  }

  function lancerQuestion() {
    const type = typeManche();
    const q = tirer(type);
    if (!q) { S.phase = 'epuise'; S.typeEpuise = type; return rendrePhase(); }
    marquerJouee(type, q.id);
    S.q = { type, id: q.id };
    S.reponses = [null, null];
    S.etape = 0;
    S.phase = 'question';
    rendrePhase();
  }

  // --- Saisie d'une réponse
  function phaseQuestion() {
    const qi = trouver(S.q.type, S.q.id);
    if (!qi) { S.phase = 'plateau'; return rendrePhase(); }
    const i = ordre()[S.etape];
    const entete = `<div class="bandeau-joueur" style="--c:${COULEURS[i]}">${voitureMini(COULEURS[i])}<span>À toi, ${nomJ(i)}</span></div>
      <p class="type-q">${iconeMode(S.q.type)} ${MODES[S.q.type].nom} · ${compteur(S.q.type).faites}/${compteur(S.q.type).total} · ${S.etape === 0 ? '1re' : '2e'} réponse${J(i).mise ? ` · <b>pari : ${J(i).mise} case${J(i).mise > 1 ? 's' : ''}</b>` : ''}</p>`;

    if (S.q.type === 'estimation') {
      const annee = qi.unite === 'année';
      ouvrirOverlay(`<div class="ecran-question" style="--c:${COULEURS[i]}">
        ${entete}
        <h2 class="question">${esc(qi.question)}</h2>
        <p class="unite-label">Ta réponse ${annee ? '(une année)' : 'en <b>' + esc(qi.unite) + '</b>'}</p>
        <div class="ligne-saisie">
          <div class="saisie-nombre">
            <input id="rep" type="text" inputmode="decimal" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="${annee ? 'Année' : '?'}" enterkeyhint="done" aria-label="Ta réponse">
          </div>
          <button class="btn btn-principal btn-ok" id="btn-valider" type="button" disabled>OK</button>
        </div>
        <p id="apercu" class="apercu">&nbsp;</p>
      </div>`, 'plein');
      const inp = $('#rep'), ok = $('#btn-valider'), ap = $('#apercu');
      const maj = () => {
        const n = V.lireNombre(inp.value);
        ok.disabled = !isFinite(n);
        ap.textContent = isFinite(n) ? (annee ? 'Année ' + Math.round(n) : '= ' + V.formater(n) + ' ' + qi.unite) : (inp.value ? 'Nombre non reconnu' : '\u00a0');
        ap.classList.toggle('erreur', !!inp.value && !isFinite(n));
      };
      inp.addEventListener('input', maj);
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !ok.disabled) valider(); });
      const valider = () => {
        const n = V.lireNombre(inp.value);
        if (!isFinite(n)) return;
        inp.blur();
        enregistrerReponse(i, n);
      };
      ok.addEventListener('click', valider);
      garderVisible(inp);
      setTimeout(() => inp.focus(), 250);
    } else {
      ouvrirOverlay(`<div class="ecran-question" style="--c:${COULEURS[i]}">
        ${entete}
        <h2 class="question petite">Qu\u2019est-ce qui relie ces 4 éléments ?</h2>
        <div class="tuiles">${qi.elements.map((e) => `<div class="tuile"><span>${esc(e)}</span></div>`).join('')}</div>
        <div class="ligne-saisie">
          <input id="rep" class="saisie-texte" type="text" autocomplete="off" autocorrect="off" spellcheck="false" autocapitalize="off" placeholder="Le lien, c\u2019est…" enterkeyhint="done" maxlength="60" aria-label="Ta réponse">
          <button class="btn btn-principal btn-ok" id="btn-valider" type="button" disabled>OK</button>
        </div>
        <button class="btn-lien" id="btn-seche" type="button">Aucune idée</button>
      </div>`, 'plein');
      const inp = $('#rep'), ok = $('#btn-valider');
      inp.addEventListener('input', () => { ok.disabled = !inp.value.trim(); });
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && inp.value.trim()) { inp.blur(); enregistrerReponse(i, inp.value.trim()); } });
      ok.addEventListener('click', () => { inp.blur(); enregistrerReponse(i, inp.value.trim()); });
      $('#btn-seche').addEventListener('click', () => enregistrerReponse(i, ''));
      garderVisible(inp);
    }
  }

  // Quand le clavier iOS s'ouvre, garde la ligne de saisie (et son bouton OK) visible
  function garderVisible(inp) {
    const ligne = inp.closest('.ligne-saisie') || inp;
    const recentrer = () => setTimeout(() => {
      if (document.activeElement !== inp) return;
      const vv = window.visualViewport;
      const r = ligne.getBoundingClientRect();
      const bas = vv ? vv.height + vv.offsetTop : window.innerHeight;
      if (r.bottom > bas - 8 || r.top < 0) ligne.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }, 320);
    inp.addEventListener('focus', recentrer);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', recentrer);
  }

  function enregistrerReponse(i, valeur) {
    S.reponses[i] = valeur;
    if (S.etape === 0) { S.etape = 1; S.phase = 'passe'; }
    else {
      if (S.q.type === 'lien') {
        const qi = trouver('lien', S.q.id);
        S.auto = [0, 1].map((k) => V.verifier(S.reponses[k], qi.acceptees));
        S.verdicts = S.auto.slice();
      }
      S.phase = 'revelation';
      S.revelee = false;
    }
    rendrePhase();
  }

  // --- Écran de transition
  function phasePasse() {
    const i = ordre()[1];
    ouvrirOverlay(`<div class="ecran-passe" style="--c:${COULEURS[i]}">
      <div class="grosse-voiture">${voitureMini(COULEURS[i])}</div>
      <p>Passe le téléphone à</p>
      <h2>${nomJ(i)}</h2>
      <p class="petit">🙈 Pas de triche : la réponse de l\u2019autre reste secrète.</p>
      <button class="btn btn-blanc" id="btn-pret" type="button">C\u2019est moi, ${nomJ(i)} !</button>
    </div>`, 'plein passe');
    $('#btn-pret').addEventListener('click', () => { S.phase = 'question'; rendrePhase(); });
  }

  // --- Révélation
  function resultatEstimation(qi) {
    const r = qi.reponse;
    const d = S.reponses.map((a) => Math.abs(a - r));
    let gagnants;
    if (d[0] < d[1]) gagnants = [0];
    else if (d[1] < d[0]) gagnants = [1];
    else gagnants = [0, 1];
    const bonus = [0, 1].map((k) => gagnants.includes(k) && V.dansLeMille(S.reponses[k], r, qi.unite));
    return { gagnants, bonus };
  }
  function gagnantsLien() { return [0, 1].filter((k) => S.verdicts[k]); }

  function phaseRevelation() {
    const qi = trouver(S.q.type, S.q.id);
    if (!qi) { S.phase = 'plateau'; return rendrePhase(); }
    const anime = !S.revelee;
    S.revelee = true; sauver();
    if (S.q.type === 'estimation') revelationEstimation(qi, anime);
    else revelationLien(qi, anime);
  }

  function texteGagnants(g, nomManche) {
    if (g.length === 2) return nomManche === 'lien' ? 'Les deux ont trouvé : les deux avancent !' : 'Égalité parfaite : les deux avancent !';
    if (g.length === 0) return 'Personne n\u2019a trouvé : personne n\u2019avance.';
    return `${nomJ(g[0])} gagne la manche !`;
  }

  function revelationEstimation(qi, anime) {
    const { gagnants, bonus } = resultatEstimation(qi);
    const r = qi.reponse;
    const unite = qi.unite === 'année' ? '' : ' ' + esc(qi.unite);
    const aff = (n) => qi.unite === 'année' ? String(Math.round(n)) : V.formater(n);
    // Barre des écarts : la bonne réponse au centre
    const ec = S.reponses.map((a) => a - r);
    const maxE = Math.max(Math.abs(ec[0]), Math.abs(ec[1])) || 1;
    const posBarre = (e) => 50 + (e / maxE) * 42;
    const cartes = [0, 1].map((k) => {
      const e = V.ecart(S.reponses[k], r, qi.unite, qi.unite === 'année' ? '' : qi.unite);
      const gagne = gagnants.includes(k);
      return `<div class="carte-rep ${gagne ? 'gagne' : ''}" style="--c:${COULEURS[k]}">
        <div class="carte-nom">${voitureMini(COULEURS[k])}<strong>${nomJ(k)}</strong>${gagne ? '<span class="badge">🏆</span>' : ''}</div>
        <div class="carte-val">${aff(S.reponses[k])}${unite}</div>
        <div class="carte-ecart">${e.texte}</div>
        ${bonus[k] ? '<div class="badge-bonus">🎯 Dans le mille : +3 cases</div>' : ''}
      </div>`;
    }).join('');
    ouvrirOverlay(`<div class="ecran-revel ${anime ? 'anime' : ''}">
      <p class="type-q">${iconeMode('estimation')} ${esc(qi.question)}</p>
      <div class="bonne-rep"><small>La réponse</small><span id="compteur-rep">${anime ? '0' : aff(r)}</span><em>${unite}</em></div>
      <div class="barre-ecart" aria-hidden="true">
        <div class="barre-fond"></div>
        <div class="barre-cible"></div>
        ${[0, 1].map((k) => `<div class="barre-point" style="left:${posBarre(ec[k])}%;--d:${k * 120}ms">${voitureMini(COULEURS[k])}</div>`).join('')}
        <div class="barre-legende"><span>trop bas</span><span>trop haut</span></div>
      </div>
      <div class="cartes-rep">${cartes}</div>
      <p class="verdict">${texteGagnants(gagnants, 'estimation')}</p>
      <div class="explication">${esc(qi.explication)}${qi.source ? ` <a href="${esc(qi.source)}" target="_blank" rel="noopener">Source</a>` : ''}</div>
      <div class="barre-collante"><button class="btn btn-principal" id="btn-continuer" type="button">${gagnants.length ? 'Au dé !' : 'Continuer'}</button></div>
    </div>`, 'plein revel');
    if (anime) compterJusqua($('#compteur-rep'), r, aff);
    $('#btn-continuer').addEventListener('click', () => resoudreManche(gagnants, bonus));
  }

  function compterJusqua(el, cible, aff) {
    if (!el) return;
    const t0 = performance.now(), duree = 700;
    const pas = (t) => {
      const k = Math.min(1, (t - t0) / duree);
      const e = 1 - Math.pow(1 - k, 3);
      el.textContent = k < 1 ? aff(cible < 100 && cible % 1 ? cible * e : Math.round(cible * e)) : aff(cible);
      if (k < 1) requestAnimationFrame(pas);
    };
    requestAnimationFrame(pas);
  }

  function revelationLien(qi, anime) {
    const rendre = () => {
      const g = gagnantsLien();
      const cartes = [0, 1].map((k) => {
        const rep = S.reponses[k];
        const ok = S.verdicts[k];
        const corrige = S.verdicts[k] !== S.auto[k];
        let bouton = '';
        if (rep) {
          if (corrige) bouton = `<button class="btn-conteste" data-k="${k}" type="button">↩ Annuler</button>`;
          else if (ok) bouton = `<button class="btn-conteste" data-k="${k}" type="button">✗ Je conteste</button>`;
          else bouton = `<button class="btn-conteste" data-k="${k}" type="button">✓ Je valide</button>`;
        }
        return `<div class="carte-rep ${ok ? 'gagne' : 'rate'}" style="--c:${COULEURS[k]}">
          <div class="carte-nom">${voitureMini(COULEURS[k])}<strong>${nomJ(k)}</strong></div>
          <div class="carte-texte">${rep ? '« ' + esc(rep) + ' »' : '<i>aucune idée</i>'}</div>
          <div class="carte-verdict">${ok ? '✓ Trouvé' : '✗ Raté'}${corrige ? ' <small>corrigé à la main</small>' : ''}</div>
          ${bouton}
        </div>`;
      }).join('');
      ouvrirOverlay(`<div class="ecran-revel ${anime ? 'anime' : ''}">
        <div class="bonne-rep lien"><small>Le lien</small><span>${esc(qi.lien)}</span></div>
        <div class="cartes-rep">${cartes}</div>
        <p class="aide-conteste">Le verdict automatique se trompe ? Décidez-en ensemble : « Je valide » ou « Je conteste ».</p>
        <p class="verdict">${texteGagnants(g, 'lien')}</p>
        <div class="explication">${esc(qi.explication)}</div>
        <div class="tuiles mini">${qi.elements.map((e) => `<div class="tuile"><span>${esc(e)}</span></div>`).join('')}</div>
        <div class="barre-collante"><button class="btn btn-principal" id="btn-continuer" type="button">${g.length ? 'Au dé !' : 'Continuer'}</button></div>
      </div>`, 'plein revel');
      anime = false;
      overlay.querySelectorAll('.btn-conteste').forEach((b) => b.addEventListener('click', () => {
        const k = +b.dataset.k;
        const haut = overlay.firstElementChild ? overlay.firstElementChild.scrollTop : 0;
        S.verdicts[k] = !S.verdicts[k];
        sauver();
        rendre();
        if (overlay.firstElementChild) overlay.firstElementChild.scrollTop = haut;
      }));
      $('#btn-continuer').addEventListener('click', () => resoudreManche(gagnantsLien(), [false, false]));
    };
    rendre();
  }

  // --- Résolution : qui bouge, de combien
  function resoudreManche(gagnants, bonus) {
    const file = [];
    const notes = [];
    ordre().forEach((k) => {
      const j = J(k);
      const gagne = gagnants.includes(k);
      if (gagne) {
        let sortie = false;
        if (j.bloque) { j.bloque = false; sortie = true; }
        file.push({ j: k, type: 'de', bonus: bonus[k] ? 3 : 0, mise: j.mise || 0, vol: j.vol, sortie });
      } else if (j.mise) {
        file.push({ j: k, type: 'recul', n: j.mise });
      } else if (j.bloque) {
        notes.push(`${nomJ(k)} reste au fond du puits.`);
      }
      j.vol = false;
      j.mise = 0;
    });
    S.file = file;
    S.q = null;
    if (!file.length) {
      finManche({ titre: 'Personne n\u2019avance', texte: notes.join(' ') });
      return;
    }
    S.notes = notes;
    S.phase = 'des';
    rendrePhase();
  }

  function finManche(message) {
    S.manche += 1;
    S.premier = 1 - S.premier;
    S.phase = 'plateau';
    S.message = message;
    S.file = [];
    rendrePhase();
  }

  // --- Dé et déplacements
  function phaseDes() {
    fermerOverlay();
    const item = S.file[0];
    if (!item) return finManche(S.dernierMessage || { titre: 'À la suivante !' });
    const k = item.j;
    Plateau.halo(svg, J(k).pos, COULEURS[k]);
    if (item.type === 'recul') {
      panneau(`<div class="msg" style="--c:${COULEURS[k]}"><strong>Pari perdu pour ${nomJ(k)}</strong><span>Recule de ${item.n} case${item.n > 1 ? 's' : ''}.</span></div>
        <button class="btn btn-principal" id="btn-recul" type="button">OK, je recule</button>`);
      $('#btn-recul').addEventListener('click', async () => {
        desactiverPanneau();
        S.phase = 'roule'; sauver();
        const dest = Math.max(0, J(k).pos - item.n);
        await bouger(k, dest, 'pas');
        const effet = await appliquerCase(k);
        terminerItem(k, `${nomJ(k)} recule de ${item.n}.`, effet);
      });
      return;
    }
    const autre = 1 - k;
    const details = [];
    if (item.sortie) details.push('🎉 Sorti du puits !');
    if (item.bonus) details.push('🎯 +3 dans le mille');
    if (item.mise) details.push(`+${item.mise} grâce au pari`);
    const peutVoler = item.vol && J(autre).pos !== J(k).pos;
    panneau(`<div class="msg" style="--c:${COULEURS[k]}"><strong>${nomJ(k)}, lance le dé !</strong>${details.length ? `<span>${details.join(' · ')}</span>` : ''}</div>
      <div class="actions-de ${peutVoler ? 'deux' : ''}">
        <button class="btn btn-principal" id="btn-de" type="button">🎲 Lancer le dé${item.bonus + item.mise ? `<small>+${item.bonus + item.mise} en plus</small>` : ''}</button>
        ${peutVoler ? `<button class="btn btn-vol" id="btn-vol" type="button">🎭 Prendre la case ${J(autre).pos}<small>de ${nomJ(autre)}, sans dé ni bonus</small></button>` : ''}
      </div>`);
    $('#btn-de').addEventListener('click', async () => {
      desactiverPanneau();
      S.phase = 'roule'; sauver();
      const n = 1 + Math.floor(Math.random() * 6);
      await animerDe(n);
      const total = n + item.bonus + item.mise;
      const dest = Math.min(ARRIVEE, J(k).pos + total);
      montrerTotal(n, item, total);
      await bouger(k, dest, 'pas');
      if (dest >= ARRIVEE) return victoire(k);
      const effet = await appliquerCase(k);
      if (J(k).pos >= ARRIVEE) return victoire(k);
      terminerItem(k, `${nomJ(k)} avance de ${total}.`, effet);
    });
    const bv = $('#btn-vol');
    if (bv) bv.addEventListener('click', async () => {
      desactiverPanneau();
      S.phase = 'roule'; sauver();
      const a = J(k).pos, b = J(autre).pos;
      const libere = J(autre).bloque;
      J(autre).bloque = false;
      J(k).pos = b; J(autre).pos = a;
      await Promise.all([
        Plateau.glisser(svg, k, a, b, a, 650),
        Plateau.glisser(svg, autre, b, a, b, 650)
      ]);
      Plateau.placerTous(svg, [J(0).pos, J(1).pos]);
      rendreEntete();
      terminerItem(k, `🎭 ${nomJ(k)} a volé la place de ${nomJ(autre)} !${libere ? ` ${nomJ(autre)} sort du puits.` : ''}`, null);
    });
  }

  function desactiverPanneau() {
    const z = $('#panneau .actions-de') || $('#panneau .btn');
    if (z) z.style.visibility = 'hidden';
    $('#panneau').querySelectorAll('button').forEach((b) => { b.disabled = true; });
  }

  function montrerTotal(n, item, total) {
    const extra = [];
    if (item.bonus) extra.push('3 bonus');
    if (item.mise) extra.push(item.mise + ' pari');
    const m = $('#panneau .msg');
    const dest = Math.min(ARRIVEE, J(item.j).pos + total);
    if (m) m.innerHTML = extra.length
      ? `<strong>🎲 ${n} + ${extra.join(' + ')} = ${total} cases</strong><span>direction case ${dest}</span>`
      : `<strong>🎲 ${n} → case ${dest}</strong>`;
  }

  async function bouger(k, dest, style) {
    const de = J(k).pos;
    J(k).pos = dest;
    if (de === dest) return;
    if (style === 'glisse') await Plateau.glisser(svg, k, de, dest, J(1 - k).pos);
    else await Plateau.deplacer(svg, k, de, dest, J(1 - k).pos);
    Plateau.halo(svg, dest, COULEURS[k]);
    rendreEntete();
  }

  // Effet de la case d'arrivée (pas d'effet en cascade)
  async function appliquerCase(k) {
    const t = SPECIALES[J(k).pos];
    if (!t) return null;
    await banniere(t, k);
    const j = J(k);
    if (t === 'pont') { await bouger(k, Math.min(ARRIVEE, j.pos + 3), 'glisse'); return 'Pont : +3 cases !'; }
    if (t === 'retour') { await bouger(k, Math.max(0, j.pos - 4), 'pas'); return 'Retour : −4 cases.'; }
    if (t === 'puits') { j.bloque = true; rendreEntete(); return 'Tombé dans le puits !'; }
    if (t === 'pari') { j.pari = true; rendreEntete(); return 'Pari à faire avant la prochaine question.'; }
    if (t === 'vol') { j.vol = true; rendreEntete(); return 'Vol : gagne la prochaine manche pour pouvoir voler la place de l\u2019autre.'; }
    return null;
  }

  function banniere(type, k) {
    return new Promise((ok) => {
      const el = document.createElement('div');
      el.className = 'banniere';
      el.style.setProperty('--b', INFOS[type].couleur);
      el.innerHTML = `<div class="mini-case grande" style="background:${INFOS[type].couleur}"><svg viewBox="-14 -14 28 28">${ICONES[type]}</svg></div>
        <strong>${INFOS[type].nom} !</strong><span>${INFOS[type].regle}</span><button class="btn btn-principal" type="button">OK</button>`;
      $('#zone-plateau').appendChild(el);
      const fin = () => { el.remove(); ok(); };
      el.querySelector('button').addEventListener('click', fin);
    });
  }

  function terminerItem(k, texte, effet) {
    S.file.shift();
    const msgs = (S.journal || []);
    msgs.push(texte + (effet ? ' ' + effet : ''));
    S.journal = msgs;
    if (S.file.length) { S.phase = 'des'; return rendrePhase(); }
    const notes = (S.notes || []).concat(S.journal);
    S.journal = []; S.notes = [];
    finManche({ titre: 'Fin de la manche', texte: notes.join(' ') });
  }

  // Dé animé (2D, court, pour ne pas donner mal au cœur)
  function faceDe(n) {
    const P = { 1: [5], 2: [3, 7], 3: [3, 5, 7], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
    return Array.from({ length: 9 }, (_, i) => `<i class="${P[n].includes(i + 1) ? 'on' : ''}"></i>`).join('');
  }
  function animerDe(n) {
    return new Promise((ok) => {
      const el = document.createElement('div');
      el.className = 'de-scene';
      el.innerHTML = `<div class="de">${faceDe(1 + Math.floor(Math.random() * 6))}</div>`;
      $('#zone-plateau').appendChild(el);
      const de = el.firstElementChild;
      const reduit = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      let i = 0; const tours = reduit ? 1 : 8;
      const tick = () => {
        i++;
        if (i < tours) {
          de.innerHTML = faceDe(1 + Math.floor(Math.random() * 6));
          de.style.transform = `rotate(${(i % 2 ? 1 : -1) * (14 + i * 2)}deg) scale(${1 + (i % 2) * 0.06})`;
          setTimeout(tick, 70 + i * 12);
        } else {
          de.innerHTML = faceDe(n);
          de.style.transform = 'rotate(0) scale(1.08)';
          de.classList.add('pose');
          setTimeout(() => { el.classList.add('sort'); setTimeout(() => { el.remove(); ok(); }, 220); }, 650);
        }
      };
      setTimeout(tick, 60);
    });
  }

  // --- Victoire
  function victoire(k) {
    S.vainqueur = k;
    S.phase = 'victoire';
    S.file = [];
    rendrePhase();
  }
  function phaseVictoire() {
    const k = S.vainqueur;
    store.effacer(CLE_PARTIE);
    const confettis = Array.from({ length: 20 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--r:${(i * 53) % 360}deg;--d:${(i % 12) * 0.12}s;--c:${['#FF6B4A', '#3D8BFF', '#FFC93C', '#2E9E5B', '#8B5CF6'][i % 5]}"></i>`).join('');
    ouvrirOverlay(`<div class="ecran-victoire" style="--c:${COULEURS[k]}">
      <div class="confettis">${confettis}</div>
      <div class="soleil-victoire">${voitureMini(COULEURS[k])}</div>
      <p>🏖️ Premier à la plage !</p>
      <h2>${nomJ(k)}<br>gagne !</h2>
      <p class="petit">En ${S.manche} manche${S.manche > 1 ? 's' : ''}. ${nomJ(1 - k)} finit case ${J(1 - k).pos}.</p>
      <button class="btn btn-blanc" id="btn-revanche" type="button">La revanche !</button>
      <button class="btn-lien clair" id="btn-accueil" type="button">Retour à l\u2019accueil</button>
    </div>`, 'plein victoire');
    $('#btn-revanche').addEventListener('click', () => {
      nouvellePartie(S.mode, [J(0).nom, J(1).nom]);
      S.premier = 1 - k; // le perdant commence
      demarrerJeu();
    });
    $('#btn-accueil').addEventListener('click', () => { S = null; rendreAccueil(); });
  }

  // --- Paquet épuisé
  function phaseEpuise() {
    const t = S.typeEpuise || typeManche();
    const autre = t === 'estimation' ? 'lien' : 'estimation';
    const resteAutre = compteur(autre).reste;
    ouvrirOverlay(`<div class="carte-dialogue">
      <h2>⛽ Plus d\u2019essence !</h2>
      <p>Toutes les questions « ${MODES[t].nom} » ont été jouées.</p>
      <p><strong>Demande de nouvelles questions à Claude</strong> : elles s\u2019ajouteront sans perdre ta progression.</p>
      ${resteAutre ? `<button class="btn btn-principal" id="e-autre" type="button">Passer ${autre === 'lien' ? 'au Lien caché' : 'à l\u2019Estimation'}<small>${resteAutre} questions restantes</small></button>` : ''}
      <button class="btn btn-secondaire" id="e-reset" type="button">Rejouer les anciennes questions</button>
      <button class="btn-lien" id="e-accueil" type="button">Accueil</button>
    </div>`, 'dialogue');
    const a = $('#e-autre');
    if (a) a.addEventListener('click', () => { S.mode = autre; S.phase = 'plateau'; rendrePhase(); });
    $('#e-reset').addEventListener('click', () => confirmer('Rejouer les anciennes ?', `Les ${PAQUETS[t].length} questions « ${MODES[t].nom} » redeviendront disponibles.`, 'Oui, on les rejoue', () => {
      jouees[t] = []; store.ecrire(CLE_JOUEES, jouees); S.phase = 'plateau'; rendrePhase();
    }));
    $('#e-accueil').addEventListener('click', () => { S.phase = 'plateau'; sauver(); rendreAccueil(); });
  }

  // ---------- Petits dessins ----------
  function voitureMini(c) {
    return `<svg class="voiture-mini" viewBox="-18 -21 36 27" aria-hidden="true"><path d="M-15 -3 Q-15 -9 -9 -10 L-6 -16 Q-5 -18 -2 -18 H6 Q9 -18 10 -15 L12 -10 Q16 -9 16 -4 V-2 Q16 0 14 0 H-13 Q-15 0 -15 -3 Z" fill="${c}" stroke="#1E2235" stroke-width="2.2" stroke-linejoin="round"/><path d="M-4 -15 H5 Q7 -15 8 -13 L9 -10 H-6 Z" fill="#CFEFFF" stroke="#1E2235" stroke-width="1.4" stroke-linejoin="round"/><circle cx="-8" cy="0" r="4" fill="#1E2235"/><circle cx="9" cy="0" r="4" fill="#1E2235"/><circle cx="-8" cy="0" r="1.5" fill="#fff"/><circle cx="9" cy="0" r="1.5" fill="#fff"/></svg>`;
  }
  function iconeMode(m) {
    if (m === 'estimation') return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="7" width="20" height="10" rx="2" fill="#FFC93C" stroke="#1E2235" stroke-width="2"/><path d="M6 7v4M10 7v3M14 7v4M18 7v3" stroke="#1E2235" stroke-width="2"/></svg>';
    if (m === 'lien') return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="8" width="11" height="8" rx="4" fill="none" stroke="#1E2235" stroke-width="2.6"/><rect x="11" y="8" width="11" height="8" rx="4" fill="none" stroke="#8B5CF6" stroke-width="2.6"/></svg>';
    return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h4l10 10h4M3 17h4L17 7h4" fill="none" stroke="#1E2235" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M19 4l3 3-3 3M19 14l3 3-3 3" fill="none" stroke="#FF6B4A" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }
  function logoSVG() {
    return `<svg class="logo-svg" viewBox="0 0 220 90" aria-hidden="true">
      <circle cx="176" cy="30" r="18" fill="#FFC93C" stroke="#1E2235" stroke-width="2.5"/>
      <path d="M0 70 Q40 40 80 58 T160 50 T220 44 V90 H0 Z" fill="#A8DCA6" stroke="#1E2235" stroke-width="2.5"/>
      <path d="M-5 84 Q60 56 110 70 T225 60" fill="none" stroke="#1E2235" stroke-width="16" stroke-linecap="round"/>
      <path d="M-5 84 Q60 56 110 70 T225 60" fill="none" stroke="#4B5068" stroke-width="12" stroke-linecap="round"/>
      <path d="M-5 84 Q60 56 110 70 T225 60" fill="none" stroke="#FFD447" stroke-width="1.8" stroke-dasharray="6 7"/>
      <g transform="translate(92 66) rotate(-4)">${voitureMini(COULEURS[0]).replace('<svg class="voiture-mini" viewBox="-18 -21 36 27" aria-hidden="true">', '<g transform="scale(.9)">').replace('</svg>', '</g>')}</g>
      <g transform="translate(140 62) rotate(-6)">${voitureMini(COULEURS[1]).replace('<svg class="voiture-mini" viewBox="-18 -21 36 27" aria-hidden="true">', '<g transform="scale(.9)">').replace('</svg>', '</g>')}</g>
    </svg>`;
  }

  // ---------- Démarrage ----------
  async function init() {
    chargerJouees();
    try {
      await chargerPaquets();
    } catch (e) {
      ecrans.accueil.innerHTML = `<div class="accueil-inner"><div class="carte-dialogue"><h2>Oups</h2><p>Impossible de charger les questions. Ouvre le jeu une première fois avec du réseau, il marchera ensuite hors ligne.</p><button class="btn btn-principal" onclick="location.reload()">Réessayer</button></div></div>`;
      montrer('accueil');
      return;
    }
    rendreAccueil();
  }

  window.addEventListener('pagehide', sauver);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') sauver(); });

  init();
})();
