"use strict";
/* Inventaire vocal Sylva GF – logique sans écran : essences, lecture de la dictée, volumes de Chaudé */

var ESSENCES = ["Bois blancs","Bouleau","Charme","Châtaignier","Chêne","Chêne pédonculé","Chêne rouge","Chêne sessile",
  "Cèdre de l'Atlas","Divers","Douglas","Epicéa commun","Epicéa de Sitka","Erable champêtre","Erable plane","Erable sycomore",
  "Feuillus divers","Hêtre","Merisier","Mélèze","Mélèze d'Europe","Mélèze hybride","Noisetier","Non défini","Noyer commun",
  "Noyer hybride","Noyer noir","Peuplier","Pin laricio de Calabre","Pin laricio de Corse","Pin maritime","Pin noir d'Autriche",
  "Pin sylvestre","Pin taeda","Pin weymouth","Robinier","Résineux divers","Sapin grandis","Sapin pectiné","Tremble"];
var CLASSES = []; for (var c0 = 10; c0 <= 100; c0 += 5) CLASSES.push(c0);
var MAX_ESS_SP = 6;               // 6 essences par onglet dans le classeur de saisie

function sans(s) { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }
/* mots entendus à la place d'un nombre (homophones) */
var HOMOPHONES = { vin: "vingt", vins: "vingt", vain: "vingt", vint: "vingt", vaint: "vingt", vingts: "vingt", "20e": "20",
  dis: "dix", dit: "dix", dits: "dix", sang: "cent", sans: "cent", sent: "cent", cens: "cent", sens: "cent", cents: "cent",
  trentes: "trente", quarantes: "quarante", cinquantes: "cinquante", soixantes: "soixante" };
function mots(s) {
  return sans(s).replace(/['’]/g, " ").replace(/(\d)[.,](\d)/g, "$1#$2").replace(/[.,;:!?…]/g, " ").replace(/#/g, ".")
    .replace(/(\d)\s*(cm|e|eme)\b/g, "$1").replace(/[^a-z0-9.\s-]/g, " ").split(/[\s-]+/).filter(Boolean)
    .map(function (w) { return HOMOPHONES[w] || w; });
}

/* ---------- façons de dire une essence ---------- */
var VIDES_NOM = { pin: 1, de: 1, d: 1, du: 1, des: 1, l: 1, la: 1, le: 1, commun: 1 };
var DEFORM = {                       // déformations connues de la dictée (sans accents)
  "Pin maritime": ["ben maritime", "pain maritime", "bain maritime", "pins maritimes", "un maritime", "maritimes", "pain maritimes"],
  "Douglas": ["douglass", "dougla", "duglas", "douglace", "dooglas", "douglasse"],
  "Pin laricio de Corse": ["laricio", "larissio", "laricot", "lariccio", "larycio", "corse"],
  "Pin laricio de Calabre": ["laricio", "larissio", "laricot", "calabre"],
  "Pin sylvestre": ["silvestre", "sylvestres", "sylvester"],
  "Epicéa commun": ["epicea", "epiceas", "episea", "epice"],
  "Epicéa de Sitka": ["sitka", "sitca"],
  "Chêne": ["chenes", "chaine", "chaines"],
  "Chêne rouge": ["chaine rouge", "chenes rouges"],
  "Chêne pédonculé": ["pedoncule", "chaine pedoncule"],
  "Chêne sessile": ["sessile", "chaine sessile"],
  "Châtaignier": ["chataigner", "chataigniers", "chataigne"],
  "Hêtre": ["hetres", "etre"],
  "Mélèze": ["melez", "melezes"],
  "Robinier": ["acacia"],
  "Feuillus divers": ["feuillus", "feuillu"],
  "Résineux divers": ["resineux"],
  "Sapin pectiné": ["sapin"],
  "Sapin grandis": ["grandis"],
  "Cèdre de l'Atlas": ["cedre", "cedres"],
  "Bois blancs": ["bois blanc"],
  "Pin noir d'Autriche": ["pin noir", "autriche"],
  "Pin weymouth": ["weymouth", "weimouth"],
  "Pin taeda": ["taeda", "teda"],
  "Peuplier": ["peupliers"], "Bouleau": ["bouleaux"], "Merisier": ["merisiers"], "Tremble": ["trembles"], "Charme": ["charmes"]
};
/* formes d'une liste d'essences : [essence, [mots]], les plus longues d'abord */
function formesEssences(liste, appris) {
  var f = [];
  liste.forEach(function (e) {
    var m = mots(e); f.push([e, m]);
    var net = m.filter(function (w) { return !VIDES_NOM[w]; });
    if (net.length && net.length < m.length) f.push([e, net]);
    if (net.length > 1) f.push([e, [net[net.length - 1]]]);           // « laricio de corse » → « corse »
    if (net.length > 1 && !/^chene$/.test(net[0])) f.push([e, [net[0]]]); // « pin laricio … » → « laricio »
    (DEFORM[e] || []).forEach(function (a) { f.push([e, a.split(" ")]); });
  });
  Object.keys(appris || {}).forEach(function (k) { if (liste.indexOf(appris[k]) >= 0) f.push([appris[k], k.split(" ")]); });
  return f.sort(function (a, b) { return b[1].length - a[1].length; });
}
function distance(a, b) {
  var d = [], i, j; for (i = 0; i <= a.length; i++) d[i] = [i];
  for (j = 1; j <= b.length; j++) d[0][j] = j;
  for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
function lireEssence(toks, i, formes) {
  for (var k = 0; k < formes.length; k++) {
    var m = formes[k][1], ok = true;
    for (var x = 0; x < m.length; x++) if (toks[i + x] !== m[x]) { ok = false; break; }
    if (ok) return { e: formes[k][0], n: m.length, proche: false };
  }
  var w = toks[i]; if (!w || w.length < 5 || /\d/.test(w)) return null;
  var best = null;
  formes.forEach(function (f) {
    if (f[1].length !== 1 || f[1][0].length < 5) return;
    var d = distance(w, f[1][0]), lim = f[1][0].length >= 8 ? 2 : 1;
    if (d <= lim && (!best || d < best.d)) best = { e: f[0], n: 1, proche: true, d: d };
  });
  return best;
}

/* ---------- nombres dictés (0 à 100, en chiffres ou en lettres) ---------- */
var UNI = { zero: 0, un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11,
  douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16 };
var DIZ = { vingt: 20, vingts: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60, cent: 100 };
function lireNombre(toks, i) {
  var t = toks[i]; if (t === undefined) return null;
  if (/^\d+([.,]\d+)?$/.test(t)) return [parseFloat(t.replace(",", ".")), 1];
  var v = 0, n = 0, vu = false;
  while (i + n < toks.length) {
    var w = toks[i + n];
    if (w === "et" && vu) { n++; continue; }
    if (!vu && w === "quatre" && /^vingts?$/.test(toks[i + n + 1] || "")) { v = 80; n += 2; vu = true; continue; }
    if (!vu && DIZ[w] !== undefined) { v = DIZ[w]; n++; vu = true; if (v === 100) break; continue; }
    if (UNI[w] !== undefined) {
      var u = UNI[w];
      var ok = !vu || ([20, 30, 40, 50, 60, 80].indexOf(v) >= 0 && u < 10) || ((v === 60 || v === 80) && u >= 10) ||
        ([10, 70, 90].indexOf(v) >= 0 && u >= 7 && u <= 9);
      if (!ok) break;
      v += u; n++; vu = true;
      var s2 = UNI[toks[i + n]];
      if ([10, 70, 90].indexOf(v) >= 0 && s2 >= 7 && s2 <= 9) continue;
      break;
    }
    break;
  }
  if (vu && toks[i + n - 1] === "et") n--;
  return vu ? [v, n] : null;
}

var MOTS_VIDES = { et: 1, de: 1, du: 1, le: 1, la: 1, les: 1, des: 1, en: 1, a: 1, ok: 1, alors: 1, puis: 1, encore: 1,
  classe: 1, arbre: 1, euh: 1, bon: 1, voila: 1, centimetres: 1, cm: 1 };
var MOTS_ANNULE = { annule: 1, annuler: 1, erreur: 1, efface: 1, effacer: 1, supprime: 1, supprimer: 1 };

/* Lit une phrase dictée. Renvoie une liste d'actions :
   {type:'essence', e} · {type:'arbre', c} · {type:'hauteur', h} · {type:'annule'} · {type:'erreur', texte} · {type:'inconnu', mot} */
function lirePhrase(texte, essencesSP, appris) {
  var toks = mots(texte), formes = formesEssences(essencesSP, appris), out = [], i = 0;
  while (i < toks.length) {
    var w = toks[i];
    if (MOTS_ANNULE[w]) { out.push({ type: "annule" }); i++; continue; }
    if (w === "hauteur" || w === "haut" || w === "hauteurs") {
      var h = lireNombre(toks, i + 1);
      if (h) { out.push({ type: "hauteur", h: h[0] }); i += 1 + h[1]; } else { out.push({ type: "erreur", texte: "hauteur sans nombre" }); i++; }
      continue;
    }
    var e = lireEssence(toks, i, formes);
    if (e) { out.push({ type: "essence", e: e.e, proche: e.proche, mot: w }); i += e.n; continue; }
    var n = lireNombre(toks, i);
    if (n) {
      if (CLASSES.indexOf(n[0]) >= 0) out.push({ type: "arbre", c: n[0] });
      else out.push({ type: "erreur", texte: n[0] + " n'est pas une classe" });
      i += n[1]; continue;
    }
    if (!MOTS_VIDES[w]) {
      var mot = w, s = toks[i + 1];
      if (s && !lireNombre(toks, i + 1) && !lireEssence(toks, i + 1, formes) && !MOTS_VIDES[s] && !MOTS_ANNULE[s] && s !== "hauteur") { mot = w + " " + s; i++; }
      out.push({ type: "inconnu", mot: mot });
    }
    i++;
  }
  return out;
}

/* ---------- hauteurs et volumes ---------- */
/* hauteurs d'une essence pour chaque classe : mesurées, sinon estimées entre les deux mesures voisines (la plus proche aux bouts) */
function hauteursEssence(mes) {
  var connues = CLASSES.filter(function (c) { return mes[c] > 0; }), out = {};
  CLASSES.forEach(function (c) {
    if (mes[c] > 0) { out[c] = { h: mes[c], est: false }; return; }
    if (!connues.length) { out[c] = null; return; }
    var lo = null, hi = null;
    connues.forEach(function (k) { if (k < c) lo = k; if (k > c && hi === null) hi = k; });
    var h = lo === null ? mes[hi] : hi === null ? mes[lo] : mes[lo] + (mes[hi] - mes[lo]) * (c - lo) / (hi - lo);
    out[c] = { h: Math.round(h * 10) / 10, est: true };
  });
  return out;
}
var TARIF_DEFAUT = 13;
var DIAM_MIN_CUBE = 15;            // diamètres sous 15 cm non cubés
/* résultat d'une essence d'une sous-parcelle */
function resultatEssence(sp, e) {
  var t = (sp.tarifs && sp.tarifs[e]) || TARIF_DEFAUT, mes = {};
  CLASSES.forEach(function (c) { var h = sp.hauteurs && sp.hauteurs[e + "|" + c]; if (h > 0) mes[c] = h; });
  var H = hauteursEssence(mes), lignes = [], N = 0, Nc = 0, V = 0, G = 0, D2 = 0, sansH = 0;
  CLASSES.forEach(function (c) {
    var n = sp.arbres.filter(function (a) { return a.e === e && a.c === c; }).length;
    var hh = H[c], v = null;
    if (n) {
      N += n; G += n * Math.PI * Math.pow(c / 200, 2); D2 += n * c * c;
      if (c >= DIAM_MIN_CUBE) {
        if (hh) { v = n * chVol(c, t, hh.h); V += v; Nc += n; } else sansH += n;
      }
    }
    if (n || (hh && !hh.est)) lignes.push({ c: c, n: n, h: hh ? hh.h : null, est: hh ? hh.est : false, v: v });
  });
  return { e: e, tarif: t, lignes: lignes, n: N, v: V, g: G, dg: N ? Math.sqrt(D2 / N) : 0,
    vu: Nc ? V / Nc : 0, sansHauteur: sansH };
}
function resultatSP(sp) {
  var R = sp.essences.map(function (e) { return resultatEssence(sp, e); });
  return { sp: sp, essences: R, n: R.reduce(function (s, r) { return s + r.n; }, 0), v: R.reduce(function (s, r) { return s + r.v; }, 0) };
}

if (typeof module !== "undefined") module.exports = { ESSENCES: ESSENCES, CLASSES: CLASSES, sans: sans, mots: mots, lirePhrase: lirePhrase,
  lireNombre: lireNombre, formesEssences: formesEssences, hauteursEssence: hauteursEssence, resultatEssence: resultatEssence,
  resultatSP: resultatSP, MAX_ESS_SP: MAX_ESS_SP };
