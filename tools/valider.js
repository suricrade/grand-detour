#!/usr/bin/env node
// Validation des paquets de questions.
// Usage : node tools/valider.js
// Sort avec le code 1 s'il y a la moindre erreur.

const fs = require('fs');
const path = require('path');

const DATA = path.join(__dirname, '..', 'data');
const MIN_QUESTIONS = 100;
const DIFFICULTES = ['facile', 'moyen', 'difficile'];

let erreurs = 0;
let alertes = 0;
const err = (m) => { erreurs++; console.log('  ✗ ' + m); };
const warn = (m) => { alertes++; console.log('  ! ' + m); };

const norm = (s) => String(s)
  .toLowerCase()
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, ' ')
  .trim();

const vide = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');

function charger(fichier) {
  const p = path.join(DATA, fichier);
  try {
    const data = JSON.parse(fs.readFileSync(p, 'utf8'));
    if (!Array.isArray(data)) { err(`${fichier} : le contenu doit être une liste [ ... ]`); return []; }
    return data;
  } catch (e) {
    err(`${fichier} : JSON illisible (${e.message})`);
    return [];
  }
}

function verifierIds(liste, prefixe, fichier) {
  const vus = new Set();
  const re = new RegExp('^' + prefixe + '\\d{3,}$');
  liste.forEach((q, i) => {
    if (vide(q.id)) return err(`${fichier} #${i + 1} : id manquant`);
    if (!re.test(q.id)) err(`${fichier} ${q.id} : format d'id invalide (attendu ${prefixe}001, ${prefixe}002…)`);
    if (vus.has(q.id)) err(`${fichier} ${q.id} : id en double`);
    vus.add(q.id);
  });
}

// ---------- Estimation ----------
console.log('\n▶ data/estimation.json');
const est = charger('estimation.json');
verifierIds(est, 'E', 'estimation');
if (est.length < MIN_QUESTIONS) err(`estimation : ${est.length} questions (il en faut au moins ${MIN_QUESTIONS})`);
const questionsVues = new Map();
est.forEach((q) => {
  const id = q.id || '?';
  for (const champ of ['question', 'reponse', 'unite', 'explication', 'source', 'theme']) {
    if (vide(q[champ])) err(`${id} : champ « ${champ} » vide ou manquant`);
  }
  if (typeof q.reponse !== 'number' || !isFinite(q.reponse)) err(`${id} : « reponse » doit être un nombre (sans guillemets)`);
  else if (q.reponse < 0) err(`${id} : réponse négative (le pavé numérique de l'iPhone n'a pas de signe moins)`);
  if (!vide(q.source) && !/^https?:\/\/\S+$/.test(q.source)) err(`${id} : « source » doit être une adresse web (https://…)`);
  const k = norm(q.question || '');
  if (k) {
    if (questionsVues.has(k)) err(`${id} : même question que ${questionsVues.get(k)}`);
    questionsVues.set(k, id);
  }
});

// ---------- Lien caché ----------
console.log('\n▶ data/lien.json');
const lien = charger('lien.json');
verifierIds(lien, 'L', 'lien');
if (lien.length < MIN_QUESTIONS) err(`lien : ${lien.length} questions (il en faut au moins ${MIN_QUESTIONS})`);
const combis = new Map();
const elementsVus = new Map();
lien.forEach((q) => {
  const id = q.id || '?';
  for (const champ of ['lien', 'explication', 'theme', 'difficulte']) {
    if (vide(q[champ])) err(`${id} : champ « ${champ} » vide ou manquant`);
  }
  if (!Array.isArray(q.elements) || q.elements.length !== 4) err(`${id} : il faut exactement 4 éléments`);
  else q.elements.forEach((e, j) => { if (vide(e)) err(`${id} : élément n°${j + 1} vide`); });
  if (!Array.isArray(q.acceptees) || q.acceptees.length === 0) err(`${id} : « acceptees » doit contenir au moins une réponse`);
  else q.acceptees.forEach((a, j) => { if (vide(a)) err(`${id} : réponse acceptée n°${j + 1} vide`); });
  if (!vide(q.difficulte) && !DIFFICULTES.includes(q.difficulte)) err(`${id} : difficulté « ${q.difficulte} » inconnue (facile, moyen ou difficile)`);
  if (Array.isArray(q.elements)) {
    const k = q.elements.map(norm).sort().join('|');
    if (combis.has(k)) err(`${id} : mêmes 4 éléments que ${combis.get(k)}`);
    combis.set(k, id);
    q.elements.forEach((e) => {
      const n = norm(e);
      if (elementsVus.has(n) && elementsVus.get(n) !== id) warn(`${id} : l'élément « ${e} » apparaît aussi dans ${elementsVus.get(n)}`);
      elementsVus.set(n, id);
    });
  }
});
const liensVus = new Map();
lien.forEach((q) => {
  const k = norm(q.lien || '');
  if (!k) return;
  if (liensVus.has(k)) err(`${q.id} : même lien que ${liensVus.get(k)}`);
  liensVus.set(k, q.id);
});

// ---------- Bilan ----------
console.log('\n────────────────────────');
console.log(`Estimation : ${est.length} questions`);
console.log(`Lien caché : ${lien.length} questions`);
if (alertes) console.log(`${alertes} alerte(s) (à vérifier, non bloquant)`);
if (erreurs) {
  console.log(`✗ ${erreurs} erreur(s) : à corriger avant de livrer.`);
  process.exit(1);
}
console.log('✓ Tout est valide.');
