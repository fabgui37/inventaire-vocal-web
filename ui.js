"use strict";
/* Inventaire vocal Sylva GF – écrans */

var NAT = window.Android || null;                 // pont vers Android (absent dans un navigateur)
var CLE = "sgf_inventaire_v1";
var VERSION_WEB = "web 1.2";
var D = charger();
var E = { ecran: "accueil", ess: null, saisie: "", hauteur: null, ecoute: false, parle: false, msg: "", msgErr: false, entendu: "", inconnus: [], detail: null, fichier: null };

function charger() {
  var d = null; try { d = JSON.parse(localStorage.getItem(CLE) || "null"); } catch (e) {}
  d = d || {}; d.seances = d.seances || []; d.appris = d.appris || {}; d.prefs = d.prefs || { operateur: "", retour: "bip", mode: "voix" };
  return d;
}
function sauver() { try { localStorage.setItem(CLE, JSON.stringify(D)); } catch (e) { alerteMsg("Enregistrement impossible dans le téléphone"); } }
function S() { return D.seances.filter(function (s) { return s.id === D.cur; })[0] || null; }
function SP() { var s = S(); return s && s.sps[s.spi] || null; }
function aujourdhui() { var d = new Date(); return ("0" + d.getDate()).slice(-2) + "/" + ("0" + (d.getMonth() + 1)).slice(-2) + "/" + d.getFullYear(); }
function h(s) { return String(s === null || s === undefined ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
function nf(x, d) { return (Math.round(x * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d).replace(".", ","); }
function court(e) { return e.replace(/^Pin laricio de /, "Laricio ").replace(/^Pin /, "P. ").replace(/^Epicéa /, "Épicéa ").replace(/^Chêne /, "Ch. "); }
var $ = function (id) { return document.getElementById(id); };
var ICO_MICRO = '<svg viewBox="0 0 24 24"><path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2z"/></svg>';

/* ---------- sons et voix ---------- */
var actx = null;
function bip(err) {
  if (NAT && NAT.bip) { NAT.bip(err ? "err" : "ok"); return; }
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    var o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = err ? 220 : 880; o.connect(g); g.connect(actx.destination);
    g.gain.setValueAtTime(.25, actx.currentTime); o.start(); o.stop(actx.currentTime + (err ? .35 : .12)); } catch (e) {}
}
function signal(texte, err) {
  var r = D.prefs.retour;
  if (err) { bip(true); return; }
  if (r === "bip") bip(false);
  else if (r === "voix" && texte) parler(texte);
}
function parler(t) {
  if (NAT && NAT.parler) { E.parle = true; NAT.parler(String(t)); return; }
  if (!window.speechSynthesis) return;
  var u = new SpeechSynthesisUtterance(String(t)); u.lang = "fr-FR"; u.rate = 1.15;
  E.parle = true; if (webRec) try { webRec.abort(); } catch (e) {}         // ne pas s'entendre soi-même
  u.onend = u.onerror = function () { setTimeout(window.surParoleFin, 250); };
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}
window.surParoleFin = function () { E.parle = false; if (E.ecoute) setTimeout(ecouter, 150); };

/* ---------- reconnaissance vocale ---------- */
var webRec = null, webLocal = false, webErreur = null;
var SRw = window.SpeechRecognition || window.webkitSpeechRecognition;
/* Chrome récent : reconnaissance dans le téléphone (sans réseau) si le français y est installé */
function etatLocal(cb) {
  if (!SRw || !SRw.available || !("processLocally" in SRw.prototype)) { cb("absent"); return; }
  try { SRw.available({ langs: ["fr-FR"], processLocally: true }).then(cb, function () { cb("absent"); }); } catch (e) { cb("absent"); }
}
function installerLocal() {
  try { SRw.install({ langs: ["fr-FR"], processLocally: true }).then(function (ok) { alerteMsg(ok ? "Français installé pour la dictée sans réseau" : "Installation refusée"); verifierLocal(); }); }
  catch (e) { alerteMsg("Installation impossible"); }
}
function verifierLocal() { etatLocal(function (r) { E.local = r; webLocal = r === "available"; if (E.ecran === "accueil") dessiner(); }); }
function ecouter() {
  if (!E.ecoute || E.parle || E.ecran !== "saisie") return;
  if (NAT && NAT.ecouter) { NAT.ecouter(); return; }
  if (!SRw) { message("Pas de reconnaissance vocale dans ce navigateur : utilisez le clavier", true); E.ecoute = false; dessiner(); return; }
  webRec = new SRw(); webRec.lang = "fr-FR"; webRec.interimResults = true; webRec.continuous = false;
  if (webLocal && "processLocally" in webRec) webRec.processLocally = true;
  webErreur = null; var partiel = "", final = false;
  webRec.onresult = function (ev) {
    var r = ev.results[ev.results.length - 1];
    if (r.isFinal) { final = true; partiel = ""; window.surVoix(r[0].transcript); }
    else { partiel = r[0].transcript; window.surVoixPartielle(partiel); }
  };
  webRec.onerror = function (ev) { webErreur = ev.error; };
  webRec.onend = function () {
    var e = webErreur;
    if (e === "not-allowed" || e === "service-not-allowed") return window.surVoixFin(9);
    if (e === "network") { E.ecoute = false; message("Pas de réseau pour la dictée : passez au clavier", true); bip(true); dessiner(); return; }
    if (e === "language-not-supported" && webLocal) { webLocal = false; }
    /* mot court (« vingt ») : Chrome l'entend parfois sans le confirmer → on prend ce qu'il a entendu */
    if (!final && partiel.trim()) window.surVoix(partiel);
    window.surVoixFin(0);
  };
  try { webRec.start(); } catch (e) { setTimeout(function () { window.surVoixFin(0); }, 300); }
}
function arreterEcoute() {
  E.ecoute = false;
  if (NAT && NAT.arreterEcoute) NAT.arreterEcoute(); else if (webRec) try { webRec.abort(); } catch (e) {}
}
/* écran toujours allumé pendant la saisie (navigateur) */
var verrou = null;
function garderEcran(oui) {
  if (NAT || !navigator.wakeLock) return;
  if (oui && !verrou) navigator.wakeLock.request("screen").then(function (v) { verrou = v; v.addEventListener("release", function () { verrou = null; }); }, function () {});
  if (!oui && verrou) { verrou.release(); verrou = null; }
}
document.addEventListener("visibilitychange", function () {
  if (document.visibilityState === "visible" && E.ecran === "saisie") garderEcran(true);
  if (document.visibilityState === "hidden" && E.ecoute && !NAT) { arreterEcoute(); message("Micro arrêté (appli en arrière-plan)"); dessiner(); }
});
window.surVoixPartielle = function (t) { var x = $("entendu"); if (x) x.textContent = "… " + t; };
window.surVoix = function (t) { if (E.parle) return; E.entendu = t; traiterDictee(t); };
window.surVoixFin = function (code) {
  if (code === 9) { E.ecoute = false; message("Le micro est refusé : autorisez-le dans les réglages du téléphone", true); dessiner(); return; }
  if (E.ecoute && !E.parle) setTimeout(ecouter, 150);
};
window.surEtatMicro = function (actif) { var b = $("micro"); if (b) b.classList.toggle("on", !!actif || E.ecoute); };

function traiterDictee(texte) {
  var sp = SP(); if (!sp) return;
  var A = lirePhrase(texte, sp.essences, D.appris), dits = [], err = false;
  A.forEach(function (a) {
    if (a.type === "essence") { choisirEssence(a.e, true); dits.push(a.e); }
    else if (a.type === "arbre") { ajouterArbre(a.c, true); dits.push(String(a.c)); }
    else if (a.type === "hauteur") { if (poserHauteur(a.h, null)) dits.push("hauteur " + a.h); else err = true; }
    else if (a.type === "annule") { annulerDernier(true); dits.push("annulé"); }
    else if (a.type === "erreur") { message(a.texte, true); err = true; }
    else if (a.type === "inconnu") { if (E.inconnus.indexOf(a.mot) < 0) E.inconnus.push(a.mot); message("« " + a.mot + " » non compris", true); err = true; }
  });
  dessiner();
  if (err) signal(null, true); else if (dits.length) signal(dits.join(", "));
}

/* ---------- actions de saisie ---------- */
function message(t, err) { E.msg = t; E.msgErr = !!err; }
function alerteMsg(t) { message(t, true); dessiner(); }
function choisirEssence(e, silencieux) {
  var sp = SP(); if (!sp || sp.essences.indexOf(e) < 0) return;
  E.ess = e; sp.courante = e; sauver(); message("Essence : " + e);
  if (!silencieux) { dessiner(); signal(e); }
}
function ajouterArbre(c, silencieux) {
  var sp = SP(); if (!sp) return;
  if (!E.ess) { message("Choisissez d'abord une essence", true); if (!silencieux) { dessiner(); bip(true); } return; }
  sp.arbres.push({ e: E.ess, c: c, t: Date.now() }); sauver(); message("Arbre n° " + sp.arbres.length + " · " + E.ess);
  if (!silencieux) { dessiner(); signal(String(c)); }
}
function annulerDernier(silencieux) {
  var sp = SP(); if (!sp || !sp.arbres.length) { message("Rien à annuler", true); if (!silencieux) dessiner(); return; }
  var a = sp.arbres.pop(); sauver(); message("Annulé : " + a.e + " " + a.c);
  if (!silencieux) { dessiner(); signal("annulé"); }
}
/* hauteur pour l'essence en cours et la classe donnée (par défaut : celle du dernier arbre de l'essence) */
function poserHauteur(hm, classe) {
  var sp = SP(); if (!sp || !E.ess) return false;
  var c = classe; if (!c) { for (var i = sp.arbres.length - 1; i >= 0; i--) if (sp.arbres[i].e === E.ess) { c = sp.arbres[i].c; break; } }
  if (!c) { message("Pas encore d'arbre en " + E.ess + " pour la hauteur", true); return false; }
  if (!(hm > 0 && hm <= 60)) { message("Hauteur " + hm + " m refusée", true); return false; }
  sp.hauteurs[E.ess + "|" + c] = hm; sauver(); message("Hauteur " + nf(hm, hm % 1 ? 1 : 0) + " m · " + E.ess + " classe " + c);
  return true;
}

/* ---------- navigation ---------- */
function aller(ecran) {
  if (ecran !== "saisie" && E.ecoute) arreterEcoute();
  E.ecran = ecran; fermer(); dessiner(); window.scrollTo(0, 0);
}
window.retourAndroid = function () {                      // bouton retour d'Android : "1" si géré ici
  if ($("voile").classList.contains("on")) { fermer(); return "1"; }
  var m = { seance: "accueil", sp: S() && S().sps.length ? "saisie" : "accueil", saisie: "resultat", corriger: "saisie", resultat: "saisie", detail: "resultat", export: "resultat" };
  if (m[E.ecran]) { if (E.ecran === "sp" && !(S() && S().sps.length)) aller("accueil"); else if (E.ecran === "resultat" && !SP()) aller("accueil"); else aller(m[E.ecran]); return "1"; }
  return "0";
};
function ouvrir(html) { $("fen").innerHTML = html; $("voile").classList.add("on"); }
function fermer() { $("voile").classList.remove("on"); $("fen").innerHTML = ""; }
$("voile").addEventListener("click", function (ev) { if (ev.target.id === "voile") fermer(); });

/* ---------- écrans ---------- */
function dessiner() {
  var f = ECRANS[E.ecran] || ECRANS.accueil;
  $("app").innerHTML = f();
  if (E.ecran === "saisie") { var m = $("micro"); if (m) m.classList.toggle("on", E.ecoute); }
  garderEcran(E.ecran === "saisie");
}
var ECRANS = {};

ECRANS.accueil = function () {
  var L = D.seances.slice().reverse().map(function (s) {
    var n = s.sps.reduce(function (t, p) { return t + p.arbres.length; }, 0);
    return '<div class="bloc"><b>' + h(s.massif || "Sans massif") + '</b><div class="aide">' + h(s.date) + ' · ' + h(s.operateur) + ' · ' +
      s.sps.length + ' SP · ' + n + ' arbre' + (n > 1 ? 's' : '') + '</div><div class="rang" style="margin-top:8px">' +
      '<button class="btn plein" onclick="reprendreSeance(\'' + s.id + '\')">Ouvrir</button>' +
      '<button class="btn rouge" onclick="supprimerSeance(\'' + s.id + '\')">Supprimer</button></div></div>';
  }).join("");
  return '<header><span class="t">Inventaire Sylva GF</span></header><main>' +
    '<button class="btn plein" onclick="aller(\'seance\')">＋ Nouvelle séance d\'inventaire</button>' +
    (L ? '<div class="aide">Séances enregistrées dans le téléphone</div>' + L : '<div class="vide">Aucune séance pour le moment.</div>') +
    (!NAT && E.local === "downloadable" ? '<button class="btn" onclick="installerLocal()">Installer le français pour dicter sans réseau</button>' : '') +
    (!NAT ? '<div class="aide" style="text-align:center">Dictée sans réseau : ' + ({ available: "oui (français installé)", downloadable: "possible après installation du français", downloading: "français en cours d'installation", unavailable: "non proposée par ce Chrome", absent: "non proposée par ce Chrome" }[E.local] || "…") + '</div>' : '') +
    '<div class="aide" style="text-align:center">Version ' + h(NAT && NAT.version ? NAT.version() : VERSION_WEB) + '</div></main>';
};
function reprendreSeance(id) {
  D.cur = id; sauver(); var s = S();
  if (!s.sps.length) { aller("sp"); return; }
  E.ess = SP().courante || SP().essences[0]; aller("resultat");
}
function supprimerSeance(id) {
  var s = D.seances.filter(function (x) { return x.id === id; })[0];
  ouvrir('<h3>Supprimer la séance ?</h3><div>' + h(s.massif) + ' · ' + h(s.date) + ' · ' + s.sps.length + ' SP</div><div class="aide">Les arbres saisis seront effacés du téléphone. Les fichiers Excel déjà créés restent dans Téléchargements.</div>' +
    '<div class="rang"><button class="btn" onclick="fermer()">Garder</button><button class="btn rouge" onclick="supprimerSeanceOk(\'' + id + '\')">Supprimer</button></div>');
}
function supprimerSeanceOk(id) { D.seances = D.seances.filter(function (x) { return x.id !== id; }); if (D.cur === id) D.cur = null; sauver(); fermer(); dessiner(); }

ECRANS.seance = function () {
  return '<header><span class="t">Nouvelle séance</span></header><main><div class="bloc">' +
    '<label>Massif (code et nom)</label><input type="text" id="fMassif" placeholder="72005 Paillerie">' +
    '<label>Opérateur</label><input type="text" id="fOp" value="' + h(D.prefs.operateur) + '" placeholder="FABGUI">' +
    '<label>Date</label><input type="text" id="fDate" value="' + aujourdhui() + '"></div>' +
    '<div id="fErr" class="err"></div><button class="btn plein" onclick="creerSeance()">Continuer</button>' +
    '<button class="btn" onclick="aller(\'accueil\')">Annuler</button></main>';
};
function creerSeance() {
  var m = $("fMassif").value.trim(), o = $("fOp").value.trim();
  if (!m) { $("fErr").textContent = "Indiquez le massif"; return; }
  if (!o) { $("fErr").textContent = "Indiquez l'opérateur"; return; }
  var s = { id: "s" + Date.now(), massif: m, operateur: o, date: $("fDate").value.trim() || aujourdhui(), sps: [], spi: 0 };
  D.prefs.operateur = o; D.seances.push(s); D.cur = s.id; sauver(); E.choix = []; aller("sp");
}

/* nouvelle sous-parcelle : nom, essences de la parcelle, mode, retour */
ECRANS.sp = function () {
  var s = S(); E.choix = E.choix || [];
  var liste = listeEssHTML();
  return '<header><span class="t">' + h(s.massif) + ' · sous-parcelle ' + (s.sps.length + 1) + '</span></header><main><div class="bloc">' +
    '<label>Sous-parcelle</label><input type="text" id="fSP" value="' + h(E.nomSP || "") + '" placeholder="2a">' +
    '<label>Essences de la parcelle (' + E.choix.length + ' / ' + MAX_ESS_SP + ')</label>' +
    '<div>' + (E.choix.length ? E.choix.map(function (e) { return '<span class="puce on" data-e="' + h(e) + '" onclick="basculerEss(this.dataset.e)">' + h(e) + ' ✕</span>'; }).join("") : '<span class="aide">Touchez les essences ci-dessous</span>') + '</div>' +
    '<input type="text" id="fFiltre" placeholder="Chercher une essence" value="' + h(E.filtre || "") + '" oninput="E.filtre=this.value;E.nomSP=$(\'fSP\').value;redessinerListe()" style="margin-top:8px">' +
    '<div id="listeEss" style="margin-top:6px;max-height:220px;overflow:auto">' + liste + '</div></div>' +
    '<div class="bloc"><label>Saisie</label><div class="seg">' +
    '<button class="' + (D.prefs.mode === "voix" ? 'on' : '') + '" onclick="D.prefs.mode=\'voix\';garderNom();dessiner()">À la voix</button>' +
    '<button class="' + (D.prefs.mode === "clavier" ? 'on' : '') + '" onclick="D.prefs.mode=\'clavier\';garderNom();dessiner()">Sans voix</button></div>' +
    '<label>Retour après chaque arbre</label><div class="seg">' +
    ['bip', 'voix', 'aucun'].map(function (r) { return '<button class="' + (D.prefs.retour === r ? 'on' : '') + '" onclick="D.prefs.retour=\'' + r + '\';garderNom();dessiner()">' + { bip: "Bip", voix: "Voix", aucun: "Aucun" }[r] + '</button>'; }).join("") +
    '</div><div class="aide" style="margin-top:6px">Modifiables pendant la saisie.</div></div>' +
    '<div id="fErr" class="err"></div><button class="btn plein" onclick="creerSP()">Commencer la sous-parcelle</button>' +
    '<button class="btn" onclick="E.choix=[];E.nomSP=\'\';E.filtre=\'\';aller(S().sps.length?\'resultat\':\'accueil\')">Annuler</button></main>';
};
function garderNom() { var x = $("fSP"); if (x) E.nomSP = x.value; sauver(); }
function listeEssHTML() {
  var s = S(), deja = {}; s.sps.forEach(function (p) { p.essences.forEach(function (e) { deja[e] = 1; }); });
  var tri = ESSENCES.slice().sort(function (a, b) { return (deja[b] || 0) - (deja[a] || 0) || a.localeCompare(b, "fr"); });
  var filtre = sans(E.filtre || "");
  return tri.filter(function (e) { return !filtre || sans(e).indexOf(filtre) >= 0; }).map(function (e) {
    return '<span class="puce' + (E.choix.indexOf(e) >= 0 ? ' on' : '') + '" onclick="basculerEss(this.dataset.e)" data-e="' + h(e) + '">' + h(e) + '</span>'; }).join("");
}
function redessinerListe() { var l = $("listeEss"); if (l) l.innerHTML = listeEssHTML(); }
function basculerEss(e) {
  garderNom(); var i = E.choix.indexOf(e);
  if (i >= 0) E.choix.splice(i, 1);
  else { if (E.choix.length >= MAX_ESS_SP) { var f = $("fErr"); if (f) f.textContent = "6 essences au plus par sous-parcelle (une colonne double par essence dans le classeur)"; bip(true); return; } E.choix.push(e); }
  var y = window.scrollY; dessiner(); window.scrollTo(0, y);
}
function creerSP() {
  var s = S(), n = $("fSP").value.trim();
  if (!n) { $("fErr").textContent = "Indiquez la sous-parcelle"; return; }
  if (s.sps.some(function (p) { return p.nom.toLowerCase() === n.toLowerCase(); })) { $("fErr").textContent = "La sous-parcelle " + n + " existe déjà dans cette séance : reprenez-la depuis le résultat"; return; }
  if (!E.choix.length) { $("fErr").textContent = "Choisissez au moins une essence"; return; }
  s.sps.push({ nom: n, essences: E.choix.slice(), courante: E.choix[0], arbres: [], hauteurs: {}, tarifs: {} });
  s.spi = s.sps.length - 1; E.ess = E.choix[0]; E.choix = []; E.nomSP = ""; E.filtre = ""; E.saisie = ""; E.hauteur = null; E.inconnus = [];
  message("Sous-parcelle " + n + " : prêt"); sauver(); aller("saisie");
}

/* saisie */
function bandeau(sp, act) {
  return '<div class="bandeau">' + sp.essences.map(function (e) {
    var n = sp.arbres.filter(function (a) { return a.e === e; }).length;
    return '<button class="ess' + (E.ess === e ? ' on' : '') + '" data-e="' + h(e) + '" onclick="' + act + '(this.dataset.e)">' + h(court(e)) + '<b>' + n + '</b></button>';
  }).join("") + (sp.essences.length < MAX_ESS_SP ? '<button class="ess" style="min-width:56px;font-size:24px" onclick="ajouterEssence()">＋</button>' : '') + '</div>';
}
/* ajouter une essence à la sous-parcelle en cours de saisie */
function ajouterEssence() {
  var sp = SP(); if (!sp) return;
  if (sp.essences.length >= MAX_ESS_SP) { alerteMsg("6 essences au plus par sous-parcelle"); return; }
  E.filtreAjout = "";
  ouvrir('<h3>Ajouter une essence à la SP ' + h(sp.nom) + '</h3><input type="text" id="fAjout" placeholder="Chercher une essence" oninput="E.filtreAjout=this.value;listeAjout()">' +
    '<div id="listeAjout" style="max-height:320px;overflow:auto"></div><button class="btn" onclick="fermer()">Annuler</button>');
  listeAjout();
}
function listeAjout() {
  var sp = SP(), f = sans(E.filtreAjout || ""), deja = {};
  S().sps.forEach(function (p) { p.essences.forEach(function (e) { deja[e] = 1; }); });
  $("listeAjout").innerHTML = ESSENCES.filter(function (e) { return sp.essences.indexOf(e) < 0 && (!f || sans(e).indexOf(f) >= 0); })
    .sort(function (a, b) { return (deja[b] || 0) - (deja[a] || 0) || a.localeCompare(b, "fr"); })
    .map(function (e) { return '<span class="puce" data-e="' + h(e) + '" onclick="ajouterEssenceOk(this.dataset.e)">' + h(e) + '</span>'; }).join("");
}
function ajouterEssenceOk(e) {
  var sp = SP(); if (sp.essences.indexOf(e) < 0 && sp.essences.length < MAX_ESS_SP) sp.essences.push(e);
  E.ess = e; sp.courante = e; sauver(); message("Essence ajoutée : " + e); fermer(); dessiner(); signal(e);
}
ECRANS.saisie = function () {
  var s = S(), sp = SP(); if (!sp) return ECRANS.accueil();
  if (!E.ess || sp.essences.indexOf(E.ess) < 0) E.ess = sp.courante || sp.essences[0];
  var der = sp.arbres[sp.arbres.length - 1], voix = D.prefs.mode === "voix";
  var haut = '<header><span class="t">SP ' + h(sp.nom) + '</span>' +
    '<button class="' + (voix ? 'on' : '') + '" onclick="changerMode(\'voix\')">Voix</button>' +
    '<button class="' + (!voix ? 'on' : '') + '" onclick="changerMode(\'clavier\')">Clavier</button>' +
    '<button onclick="aller(\'resultat\')">Résultat</button></header>';
  var corps = bandeau(sp, "choisirEssence") +
    '<div class="grand"><div class="aide">Dernier arbre' + (der ? ' · ' + h(der.e) : '') + '</div><div class="val">' + (der ? der.c : '·') + '</div>' +
    '<div class="msg' + (E.msgErr ? ' err' : '') + '">' + h(E.msg) + '</div></div>';
  if (voix) {
    corps += '<div class="entendu" id="entendu">' + (E.entendu ? '« ' + h(E.entendu) + ' »' : '') + '</div>' +
      '<button id="micro" class="micro" onclick="basculerEcoute()">' + ICO_MICRO + '<span>' + (E.ecoute ? "J'écoute…" : "Appuyer pour parler") + '</span></button>' +
      (E.inconnus.length ? '<div class="inconnus aide">Mots non compris (toucher pour les apprendre) :<br>' + E.inconnus.map(function (m, i) { return '<span class="puce" onclick="apprendre(' + i + ')">« ' + h(m) + ' »</span>'; }).join("") + '</div>' : '') +
      '<div class="aide" style="text-align:center">Dites une classe (« 35 »), une essence (« maritime »), « hauteur 18 » ou « annule »</div>';
  } else {
    corps += ecranClavier() + clavier("touche");
  }
  corps += '<div class="rang"><button class="btn" onclick="ouvrirHauteur()">Hauteur</button><button class="btn" onclick="annulerDernier()">↶ Annuler</button>' +
    '<button class="btn" onclick="aller(\'corriger\')">Corriger</button></div>' +
    '<button class="btn" onclick="finSP()">SP suivante / Terminer</button>';
  return haut + '<main>' + corps + '</main>';
};
function ecranClavier() {
  return '<div class="ecran" id="ecran">' + (E.saisie || '<span style="color:#aaa">—</span>') + '<small>classe (cm) · ' + h(E.ess || "") + ' · valider par OK</small></div>';
}
function clavier(fn) {
  var k = ["1", "2", "3", "4", "5", "6", "7", "8", "9"].map(function (c) { return '<button class="touche" onclick="' + fn + '(\'' + c + '\')">' + c + '</button>'; }).join("");
  return '<div class="clavier">' + k + '<button class="touche eff" onclick="' + fn + '(\'E\')">Effacer</button>' +
    '<button class="touche" onclick="' + fn + '(\'0\')">0</button><button class="touche ok" onclick="' + fn + '(\'OK\')">OK</button></div>';
}
function touche(k) {
  if (k === "E") E.saisie = E.saisie.slice(0, -1);
  else if (k === "OK") {
    var v = parseInt(E.saisie, 10); E.saisie = "";
    if (!v) { message("Tapez une classe", true); bip(true); }
    else if (CLASSES.indexOf(v) < 0) { message(v + " n'est pas une classe (10 à 100, de 5 en 5)", true); bip(true); }
    else { ajouterArbre(v, true); signal(String(v)); }
    dessiner(); return;
  } else if (E.saisie.length < 3) E.saisie += k;
  var x = $("ecran"); if (x) x.outerHTML = ecranClavier();
}
function changerMode(m) { if (m === "clavier" && E.ecoute) arreterEcoute(); D.prefs.mode = m; sauver(); dessiner(); }
function basculerEcoute() {
  if (E.ecoute) { arreterEcoute(); message("Micro arrêté"); dessiner(); return; }
  E.ecoute = true; message("J'écoute"); dessiner(); ecouter();
}
function apprendre(i) {
  var mot = E.inconnus[i], sp = SP();
  ouvrir('<h3>« ' + h(mot) + ' » voulait dire…</h3><div>' + sp.essences.map(function (e) {
    return '<span class="puce" data-e="' + h(e) + '" onclick="apprendreOk(' + i + ',this.dataset.e)">' + h(e) + '</span>'; }).join("") +
    '</div><div class="aide">Le mot sera reconnu ensuite pour cette essence, dans toutes les séances.</div><div class="rang"><button class="btn" onclick="apprendreOk(' + i + ',null)">Rien (oublier ce mot)</button></div>');
}
function apprendreOk(i, e) {
  var mot = E.inconnus[i]; if (e) { D.appris[sans(mot)] = e; sauver(); message("Appris : « " + mot + " » = " + e); }
  E.inconnus.splice(i, 1); fermer(); dessiner();
}
/* hauteur au clavier (dans les deux modes) */
function ouvrirHauteur(classe) {
  var sp = SP(); if (!E.ess) return;
  var cl = classe; if (!cl) for (var i = sp.arbres.length - 1; i >= 0; i--) if (sp.arbres[i].e === E.ess) { cl = sp.arbres[i].c; break; }
  if (!cl) { message("Pas encore d'arbre en " + E.ess + " pour la hauteur", true); bip(true); dessiner(); return; }
  E.hauteur = { c: cl, v: "" };
  var cls = CLASSES.filter(function (c) { return sp.arbres.some(function (a) { return a.e === E.ess && a.c === c; }); });
  ouvrir('<h3>Hauteur de découpe · ' + h(E.ess) + '</h3><div>' + cls.map(function (c) {
    var hm = sp.hauteurs[E.ess + "|" + c];
    return '<span class="puce' + (c === cl ? ' on' : '') + '" onclick="ouvrirHauteur(' + c + ')">' + c + (hm ? ' · ' + nf(hm, hm % 1 ? 1 : 0) + ' m' : '') + '</span>'; }).join("") +
    '</div><div class="ecran" id="ecranH">' + ecranH() + '</div>' + clavier("toucheH") +
    '<div class="rang"><button class="btn rouge" onclick="effacerHauteur()">Retirer la hauteur</button><button class="btn" onclick="fermer()">Fermer</button></div>');
}
function ecranH() { var hm = SP().hauteurs[E.ess + "|" + E.hauteur.c];
  return (E.hauteur.v || '<span style="color:#aaa">' + (hm ? nf(hm, hm % 1 ? 1 : 0) : '—') + '</span>') + '<small>hauteur (m) de la classe ' + E.hauteur.c + '</small>'; }
function toucheH(k) {
  if (k === "E") E.hauteur.v = E.hauteur.v.slice(0, -1);
  else if (k === "OK") {
    var v = parseInt(E.hauteur.v, 10);
    if (poserHauteur(v, E.hauteur.c)) { signal("hauteur " + v); fermer(); dessiner(); return; }
    bip(true); E.hauteur.v = "";
  } else if (E.hauteur.v.length < 2) E.hauteur.v += k;
  $("ecranH").innerHTML = ecranH();
}
function effacerHauteur() { delete SP().hauteurs[E.ess + "|" + E.hauteur.c]; sauver(); message("Hauteur retirée · classe " + E.hauteur.c); fermer(); dessiner(); }
function finSP() {
  ouvrir('<h3>Sous-parcelle ' + h(SP().nom) + ' : ' + SP().arbres.length + ' arbres</h3>' +
    '<button class="btn plein" onclick="E.choix=[];aller(\'sp\')">＋ Sous-parcelle suivante</button>' +
    '<button class="btn" onclick="aller(\'resultat\')">Voir le résultat et terminer</button>' +
    '<button class="btn" onclick="fermer()">Continuer cette sous-parcelle</button>');
}

/* correction */
ECRANS.corriger = function () {
  var sp = SP(); if (!E.ess) E.ess = sp.essences[0];
  var lignes = CLASSES.map(function (c) {
    var n = sp.arbres.filter(function (a) { return a.e === E.ess && a.c === c; }).length;
    return '<tr><td>' + c + '</td><td><b>' + (n || '') + '</b></td><td><button class="pm" onclick="moinsUn(' + c + ')">−</button> <button class="pm" onclick="plusUn(' + c + ')">+</button></td></tr>';
  }).join("");
  var der = sp.arbres.map(function (a, i) { return [a, i]; }).slice(-30).reverse().map(function (x) {
    return '<div class="arbre" onclick="modifierArbre(' + x[1] + ')"><span>n° ' + (x[1] + 1) + ' · ' + h(x[0].e) + ' · <b>' + x[0].c + '</b></span><span class="aide">modifier</span></div>'; }).join("");
  return '<header><span class="t">Corriger · SP ' + h(sp.nom) + '</span><button onclick="aller(\'saisie\')">Reprendre</button></header><main>' +
    bandeau(sp, "choisirEssCorr") + '<div class="bloc"><table><tr><th>Classe</th><th>Tiges</th><th>Corriger</th></tr>' + lignes + '</table></div>' +
    '<div class="bloc"><h2>Derniers arbres saisis</h2>' + (der || '<div class="vide">Aucun arbre.</div>') + '</div>' +
    '<button class="btn plein" onclick="aller(\'saisie\')">Reprendre la saisie</button></main>';
};
function choisirEssCorr(e) { E.ess = e; SP().courante = e; sauver(); dessiner(); }
function plusUn(c) { var y = window.scrollY; SP().arbres.push({ e: E.ess, c: c, t: Date.now(), ajout: 1 }); sauver(); dessiner(); window.scrollTo(0, y); }
function moinsUn(c) {
  var sp = SP(), y = window.scrollY;
  for (var i = sp.arbres.length - 1; i >= 0; i--) if (sp.arbres[i].e === E.ess && sp.arbres[i].c === c) { sp.arbres.splice(i, 1); break; }
  sauver(); dessiner(); window.scrollTo(0, y);
}
function modifierArbre(i) {
  var sp = SP(), a = sp.arbres[i]; E.mod = { i: i, v: "" };
  ouvrir('<h3>Arbre n° ' + (i + 1) + ' · ' + h(a.e) + ' · ' + a.c + '</h3><div class="aide">Changer l\'essence :</div><div>' + sp.essences.map(function (e) {
    return '<span class="puce' + (e === a.e ? ' on' : '') + '" data-e="' + h(e) + '" onclick="modEss(this.dataset.e)">' + h(e) + '</span>'; }).join("") +
    '</div><div class="aide">Changer la classe :</div><div class="ecran" id="ecranM"><span style="color:#aaa">' + a.c + '</span><small>nouvelle classe, puis OK</small></div>' + clavier("toucheM") +
    '<div class="rang"><button class="btn rouge" onclick="supprArbre()">Supprimer l\'arbre</button><button class="btn" onclick="fermer()">Fermer</button></div>');
}
function modEss(e) { SP().arbres[E.mod.i].e = e; sauver(); fermer(); dessiner(); }
function toucheM(k) {
  if (k === "E") E.mod.v = E.mod.v.slice(0, -1);
  else if (k === "OK") {
    var v = parseInt(E.mod.v, 10);
    if (CLASSES.indexOf(v) >= 0) { SP().arbres[E.mod.i].c = v; sauver(); fermer(); dessiner(); return; }
    bip(true); E.mod.v = "";
  } else if (E.mod.v.length < 3) E.mod.v += k;
  $("ecranM").innerHTML = (E.mod.v || '—') + '<small>nouvelle classe, puis OK</small>';
}
function supprArbre() { SP().arbres.splice(E.mod.i, 1); sauver(); fermer(); dessiner(); }

/* résultat de la séance (à tout moment) */
ECRANS.resultat = function () {
  var s = S(); if (!s) return ECRANS.accueil();
  var tot = { n: 0, v: 0 }, corps = s.sps.map(function (sp, k) {
    var R = resultatSP(sp); tot.n += R.n; tot.v += R.v;
    return R.essences.map(function (x, j) {
      if (!x.n) return '';
      return '<tr class="lien" onclick="voirDetail(' + k + ',' + j + ')"><td>' + (j === R.essences.findIndex(function (z) { return z.n; }) ? '<b>' + h(sp.nom) + '</b>' : '') + '</td><td>' + h(court(x.e)) + '</td><td>' + x.tarif +
        '</td><td>' + x.n + '</td><td>' + (x.v ? nf(x.v, 1) : (x.n ? '<span class="est">' + (x.sansHauteur ? 'haut. ?' : '0') + '</span>' : '')) + '</td></tr>'; }).join("") +
      '<tr class="tot"><td></td><td>Total ' + h(sp.nom) + '</td><td></td><td>' + R.n + '</td><td>' + nf(R.v, 1) + '</td></tr>';
  }).join("");
  var sp = SP();
  return '<header><span class="t">' + h(s.massif) + ' · Résultat</span></header><main>' +
    '<div class="bloc"><table><tr><th>SP</th><th>Essence</th><th>Tarif</th><th>Tiges</th><th>m³</th></tr>' + corps +
    '<tr class="tot"><td>Tout</td><td></td><td></td><td>' + tot.n + '</td><td>' + nf(tot.v, 1) + '</td></tr></table>' +
    '<div class="aide" style="margin-top:6px">Toucher une ligne pour le détail par classe, le tarif de Chaudé et les hauteurs. Chaudé comme Sylva GF : mi-hauteur H/2 − 1,30, hauteur maximale par tarif, diamètres sous 15 cm non cubés.</div></div>' +
    (sp ? '<button class="btn plein" onclick="aller(\'saisie\')">▶ Reprendre la saisie (SP ' + h(sp.nom) + ')</button>' : '') +
    '<div class="rang">' + (s.sps.length > 1 ? '<button class="btn" onclick="choisirSP()">Reprendre une autre SP</button>' : '') +
    '<button class="btn" onclick="E.choix=[];aller(\'sp\')">＋ Nouvelle SP</button></div>' +
    '<button class="btn" onclick="exporter()">Créer le fichier Excel</button>' +
    '<button class="btn" onclick="aller(\'accueil\')">Accueil (la séance reste enregistrée)</button></main>';
};
function choisirSP() {
  var s = S();
  ouvrir('<h3>Reprendre la saisie de…</h3>' + s.sps.map(function (p, k) {
    return '<button class="btn' + (k === s.spi ? ' plein' : '') + '" onclick="reprendreSP(' + k + ')">SP ' + h(p.nom) + ' · ' + p.arbres.length + ' arbres</button>'; }).join(""));
}
function reprendreSP(k) { var s = S(); s.spi = k; E.ess = s.sps[k].courante || s.sps[k].essences[0]; E.inconnus = []; message("Reprise de la SP " + s.sps[k].nom); sauver(); aller("saisie"); }
function voirDetail(k, j) { E.detail = { k: k, j: j }; aller("detail"); }
ECRANS.detail = function () {
  var s = S(), sp = s.sps[E.detail.k], e = sp.essences[E.detail.j], x = resultatEssence(sp, e);
  var opts = []; for (var t = 1; t <= 20; t++) opts.push('<option' + (t === x.tarif ? ' selected' : '') + '>' + t + '</option>');
  var L = x.lignes.map(function (l) {
    return '<tr><td>' + l.c + '</td><td>' + (l.n || '') + '</td><td onclick="hauteurDetail(' + l.c + ')">' + (l.h === null ? '<span class="est">?</span>' : l.est ? '<span class="est">' + nf(l.h, 1) + '</span>' : '<span class="mes">' + nf(l.h, l.h % 1 ? 1 : 0) + '</span>') +
      ' ✎</td><td>' + (l.v !== null ? nf(l.v, 2) : (l.n && l.c < 15 ? '<span class="aide">non cubé</span>' : '')) + '</td></tr>'; }).join("");
  return '<header><span class="t">SP ' + h(sp.nom) + ' · ' + h(e) + '</span><button onclick="aller(\'resultat\')">Retour</button></header><main>' +
    '<div class="bloc"><div class="rang" style="align-items:center"><span>Tarif de Chaudé</span><select onchange="changerTarif(this.value)" style="max-width:110px">' + opts.join("") + '</select></div>' +
    '<table style="margin-top:8px"><tr><th>Classe</th><th>Tiges</th><th>Haut. (m)</th><th>m³</th></tr>' + L +
    '<tr class="tot"><td>Total</td><td>' + x.n + '</td><td></td><td>' + nf(x.v, 2) + '</td></tr></table>' +
    '<div class="aide" style="margin-top:6px">Hauteur en gras = mesurée · <span class="est">orange</span> = estimée entre les deux hauteurs mesurées voisines · toucher une hauteur pour la changer' +
    (x.sansHauteur ? '<br><span class="err">' + x.sansHauteur + ' tige(s) sans hauteur : donnez au moins une hauteur pour cette essence.</span>' : '') + '</div></div>' +
    '<div class="chiffres"><div><b>' + nf(x.vu, 3) + '</b><span>m³ arbre moyen</span></div><div><b>' + nf(x.dg, 1) + '</b><span>cm Dg</span></div><div><b>' + nf(x.g, 2) + '</b><span>m² G</span></div></div>' +
    '<button class="btn" onclick="aller(\'resultat\')">Retour au résultat</button></main>';
};
function changerTarif(t) { var sp = S().sps[E.detail.k]; sp.tarifs[sp.essences[E.detail.j]] = parseInt(t, 10); sauver(); dessiner(); }
function hauteurDetail(c) {
  var s = S(), ancienne = s.spi; s.spi = E.detail.k; E.ess = s.sps[E.detail.k].essences[E.detail.j];
  E.hauteur = { c: c, v: "" }; E.retourDetail = ancienne;
  ouvrir('<h3>Hauteur mesurée · ' + h(E.ess) + ' · classe ' + c + '</h3><div class="ecran" id="ecranH">' + ecranH() + '</div>' + clavier("toucheHD") +
    '<div class="rang"><button class="btn rouge" onclick="toucheHD(\'X\')">Retirer la hauteur</button><button class="btn" onclick="toucheHD(\'F\')">Fermer</button></div>');
}
function toucheHD(k) {
  var s = S(), fin = function () { s.spi = E.retourDetail; sauver(); fermer(); dessiner(); };
  if (k === "F") return fin();
  if (k === "X") { delete SP().hauteurs[E.ess + "|" + E.hauteur.c]; return fin(); }
  if (k === "E") E.hauteur.v = E.hauteur.v.slice(0, -1);
  else if (k === "OK") { var v = parseInt(E.hauteur.v, 10); if (v > 0 && v <= 60) { SP().hauteurs[E.ess + "|" + E.hauteur.c] = v; return fin(); } bip(true); E.hauteur.v = ""; }
  else if (E.hauteur.v.length < 2) E.hauteur.v += k;
  $("ecranH").innerHTML = ecranH();
}

/* export du classeur */
function nomFichier(s) {
  var base = ("Inventaire_" + s.massif + "_" + s.date.split("/").reverse().join("-") + "_" + s.operateur)
    .normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9._-]+/g, "_").replace(/_+/g, "_");
  return base.slice(0, 80) + ".xlsx";
}
function exporter() {
  var s = S();
  if (!s.sps.some(function (p) { return p.arbres.length; })) { alerteMsg("Aucun arbre à exporter"); aller("resultat"); return; }
  var octets = fabriquerClasseur(s), nom = nomFichier(s), b64 = "", i;
  for (i = 0; i < octets.length; i += 0x8000) b64 += String.fromCharCode.apply(null, octets.subarray(i, i + 0x8000));
  b64 = btoa(b64);
  if (NAT && NAT.enregistrer) {
    var uri = NAT.enregistrer(b64, nom);
    E.fichier = { nom: nom, uri: uri, ok: !!uri };
  } else {
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([octets], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
    a.download = nom; document.body.appendChild(a); a.click(); a.remove(); E.fichier = { nom: nom, uri: "", ok: true, octets: octets };
  }
  aller("export");
}
function partagerWeb() {
  var f = E.fichier, fic = new File([f.octets], f.nom, { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  if (navigator.canShare && navigator.canShare({ files: [fic] })) navigator.share({ files: [fic], title: "Inventaire " + f.nom }).catch(function () {});
  else alerteMsg("Envoi direct impossible : joignez le fichier depuis Téléchargements");
}
ECRANS.export = function () {
  var f = E.fichier || {};
  return '<header><span class="t">Fichier Excel</span></header><main><div class="bloc">' +
    (f.ok ? '<b>Fichier créé</b><div style="margin:6px 0;word-break:break-all">' + h(f.nom) + '</div><div class="aide">Rangé dans le dossier Téléchargements du téléphone. Branchez le téléphone au PC pour le récupérer, ou envoyez-le par mail.</div>'
      : '<b class="err">Le fichier n\'a pas pu être enregistré.</b>') + '</div>' +
    (f.ok && f.uri && NAT && NAT.partager ? '<button class="btn plein" onclick="NAT.partager(E.fichier.uri, E.fichier.nom)">Envoyer par mail…</button>' : '') +
    (f.ok && !NAT && navigator.share ? '<button class="btn plein" onclick="partagerWeb()">Envoyer par mail…</button>' : '') +
    '<button class="btn" onclick="aller(\'resultat\')">Retour au résultat</button><button class="btn" onclick="aller(\'accueil\')">Accueil</button></main>';
};

/* départ : reprendre la séance en cours */
(function () {
  if (D.cur && S()) { var sp = SP(); if (sp) { E.ess = sp.courante || sp.essences[0]; E.ecran = "resultat"; } }
  if (!NAT) { verifierLocal(); try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {} }
  dessiner();
})();
