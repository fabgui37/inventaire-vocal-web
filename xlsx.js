"use strict";
/* Fabrication du classeur de saisie d'inventaire Sylva GF (.xlsx) sans bibliothèque : XML + zip sans compression */

var CRC_T = (function () { var t = [], c, n, k; for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = CRC_T[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function utf8(s) { return new TextEncoder().encode(s); }
function zip(fichiers) {                       // [{nom, texte}] → Uint8Array
  var parts = [], central = [], off = 0;
  function u16(v) { return [v & 255, (v >>> 8) & 255]; }
  function u32(v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; }
  fichiers.forEach(function (f) {
    var nom = utf8(f.nom), d = utf8(f.texte), crc = crc32(d);
    var loc = [].concat(u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(d.length), u32(d.length), u16(nom.length), u16(0));
    parts.push(new Uint8Array(loc), nom, d);
    central.push([].concat(u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(d.length), u32(d.length),
      u16(nom.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off)), nom);
    off += loc.length + nom.length + d.length;
  });
  var cd = [], cdLen = 0;
  for (var i = 0; i < central.length; i += 2) { var h = new Uint8Array(central[i]); cd.push(h, central[i + 1]); cdLen += h.length + central[i + 1].length; }
  var fin = new Uint8Array([].concat(u32(0x06054b50), u16(0), u16(0), u16(fichiers.length), u16(fichiers.length), u32(cdLen), u32(off), u16(0)));
  var tout = parts.concat(cd, [fin]), total = tout.reduce(function (s, p) { return s + p.length; }, 0), out = new Uint8Array(total), pos = 0;
  tout.forEach(function (p) { out.set(p, pos); pos += p.length; });
  return out;
}

function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
function col(n) { var s = ""; n++; while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }

/* Styles : 0 normal · 1 gras · 2 titre · 3 case jaune · 4 en-tête vert · 5 nombre 0,0 · 6 nombre 0,00 · 7 total gras
   8 hauteur estimée (orange) · 9 case jaune nombre · 10 nombre 0,000 · 11 gras nombre 0,00 · 12 case jaune 0,0 */
var STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
  '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
  '<numFmts count="3"><numFmt numFmtId="164" formatCode="0.0"/><numFmt numFmtId="165" formatCode="0.00"/><numFmt numFmtId="166" formatCode="0.000"/></numFmts>' +
  '<fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font>' +
  '<font><b/><sz val="14"/><color rgb="FF245E51"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts>' +
  '<fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
  '<fill><patternFill patternType="solid"><fgColor rgb="FFFFF4C2"/></patternFill></fill>' +
  '<fill><patternFill patternType="solid"><fgColor rgb="FF245E51"/></patternFill></fill>' +
  '<fill><patternFill patternType="solid"><fgColor rgb="FFFAEEDA"/></patternFill></fill></fills>' +
  '<borders count="2"><border/><border><left style="thin"><color rgb="FFB8C4B0"/></left><right style="thin"><color rgb="FFB8C4B0"/></right>' +
  '<top style="thin"><color rgb="FFB8C4B0"/></top><bottom style="thin"><color rgb="FFB8C4B0"/></bottom></border></borders>' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="13">' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>' +
  '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" applyFont="1"/>' +
  '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" applyFont="1"/>' +
  '<xf numFmtId="0" fontId="0" fillId="2" borderId="1" applyFill="1" applyBorder="1"/>' +
  '<xf numFmtId="0" fontId="3" fillId="3" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" wrapText="1"/></xf>' +
  '<xf numFmtId="164" fontId="0" fillId="0" borderId="1" applyNumberFormat="1" applyBorder="1"/>' +
  '<xf numFmtId="165" fontId="0" fillId="0" borderId="1" applyNumberFormat="1" applyBorder="1"/>' +
  '<xf numFmtId="0" fontId="1" fillId="0" borderId="1" applyFont="1" applyBorder="1"/>' +
  '<xf numFmtId="164" fontId="0" fillId="4" borderId="1" applyNumberFormat="1" applyFill="1" applyBorder="1"/>' +
  '<xf numFmtId="0" fontId="0" fillId="2" borderId="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf>' +
  '<xf numFmtId="166" fontId="0" fillId="0" borderId="1" applyNumberFormat="1" applyBorder="1"/>' +
  '<xf numFmtId="165" fontId="1" fillId="0" borderId="1" applyNumberFormat="1" applyFont="1" applyBorder="1"/>' +
  '<xf numFmtId="164" fontId="0" fillId="2" borderId="1" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf>' +
  '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

/* une feuille : cellules {r (1..), c (0..), v, s, f} */
function Feuille(nom) { this.nom = nom; this.cel = {}; this.larg = {}; this.fus = []; this.valid = []; this.cache = false; }
Feuille.prototype.set = function (r, c, v, s) { this.cel[r + "|" + c] = { r: r, c: c, v: v, s: s || 0 }; };
Feuille.prototype.formule = function (r, c, f, s) { this.cel[r + "|" + c] = { r: r, c: c, f: f, s: s || 0 }; };
Feuille.prototype.xml = function () {
  var lignes = {}, self = this;
  Object.keys(this.cel).forEach(function (k) { var x = self.cel[k]; (lignes[x.r] = lignes[x.r] || []).push(x); });
  var rows = Object.keys(lignes).map(Number).sort(function (a, b) { return a - b; }).map(function (r) {
    return '<row r="' + r + '">' + lignes[r].sort(function (a, b) { return a.c - b.c; }).map(function (x) {
      var ref = col(x.c) + r, st = x.s ? ' s="' + x.s + '"' : "";
      if (x.f) return '<c r="' + ref + '"' + st + '><f>' + esc(x.f) + '</f></c>';
      if (x.v === null || x.v === undefined || x.v === "") return '<c r="' + ref + '"' + st + '/>';
      if (typeof x.v === "number") return '<c r="' + ref + '"' + st + '><v>' + (Math.round(x.v * 1e6) / 1e6) + '</v></c>';
      return '<c r="' + ref + '"' + st + ' t="inlineStr"><is><t xml:space="preserve">' + esc(x.v) + '</t></is></c>';
    }).join("") + '</row>';
  }).join("");
  var cols = Object.keys(this.larg).map(Number).sort(function (a, b) { return a - b; }).map(function (c) {
    return '<col min="' + (c + 1) + '" max="' + (c + 1) + '" width="' + self.larg[c] + '" customWidth="1"/>'; }).join("");
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
    'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetViews><sheetView workbookViewId="0" showGridLines="0" showRowColHeaders="0"/></sheetViews>' +
    (cols ? '<cols>' + cols + '</cols>' : '') + '<sheetData>' + rows + '</sheetData>' +
    (this.fus.length ? '<mergeCells count="' + this.fus.length + '">' + this.fus.map(function (m) { return '<mergeCell ref="' + m + '"/>'; }).join("") + '</mergeCells>' : '') +
    (this.valid.length ? '<dataValidations count="' + this.valid.length + '">' + this.valid.map(function (v) {
      return '<dataValidation type="list" allowBlank="1" showErrorMessage="1" sqref="' + v[0] + '"><formula1>' + esc(v[1]) + '</formula1></dataValidation>'; }).join("") + '</dataValidations>' : '') +
    '<pageMargins left="0.4" right="0.4" top="0.4" bottom="0.4" header="0.2" footer="0.2"/></worksheet>';
};
function classeur(feuilles) {
  var f = [], n = feuilles.length;
  f.push({ nom: "[Content_Types].xml", texte: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
    feuilles.map(function (_, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join("") + '</Types>' });
  f.push({ nom: "_rels/.rels", texte: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' });
  f.push({ nom: "xl/workbook.xml", texte: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
    'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets>' +
    feuilles.map(function (s, i) { return '<sheet name="' + esc(s.nom) + '" sheetId="' + (i + 1) + '"' + (s.cache ? ' state="hidden"' : '') + ' r:id="rId' + (i + 1) + '"/>'; }).join("") +
    '</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>' });
  f.push({ nom: "xl/_rels/workbook.xml.rels", texte: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    feuilles.map(function (_, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join("") +
    '<Relationship Id="rId' + (n + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' });
  f.push({ nom: "xl/styles.xml", texte: STYLES });
  feuilles.forEach(function (s, i) { f.push({ nom: "xl/worksheets/sheet" + (i + 1) + ".xml", texte: s.xml() }); });
  return zip(f);
}

/* ---------- le classeur de saisie (forme figée du 29/11/2026) + onglet Résultats ---------- */
var LISEZ_MOI = ["Sylva GF – Classeur de saisie d'inventaire (créé par l'appli Inventaire vocal)", "",
  "Un onglet par sous-parcelle (nom de l'onglet = libellé de la sous-parcelle : 2a, 1415ef…). Copier l'onglet « Modèle » pour en ajouter.",
  "Cases jaunes seulement. Aucun calcul ici : densité, volumes de Chaudé et arbre moyen sont calculés dans Sylva GF à l'import.",
  "En-tête : massif, sous-parcelle, date, opérateur, type (Statistique = échantillon de diamètres ; Pied-à-pied = comptage complet), n° de liste du compas.",
  "Essences : une colonne double par essence (nombre de tiges, hauteur en m), jusqu'à 6 essences ; choisir l'essence dans la liste (référentiel).",
  "Nombres : tiges comptées par classe de 5 cm. Hauteur : hauteur de découpe par classe, seulement celles mesurées sur le terrain.",
  "Tarif de Chaudé : celui choisi dans l'appli à la fin de l'inventaire.",
  "L'onglet « Résultats » donne les volumes calculés par l'appli (hauteurs manquantes estimées) : il n'est pas à importer."];
function ongletSP(nom, ent, sp) {
  var f = new Feuille(nom), i, r;
  f.larg[0] = 26; for (i = 1; i <= 12; i++) f.larg[i] = 11;
  f.set(1, 0, "Inventaire de sous-parcelle", 2);
  var tete = [["Massif (code)", ent.massif], ["Sous-parcelle", sp ? sp.nom : null], ["Date", ent.date], ["Opérateur", ent.operateur],
    ["Type", sp ? "Pied-à-pied" : null], ["N° de liste du compas", null], ["Commentaire", sp ? (sp.commentaire || null) : null]];
  tete.forEach(function (t, k) {
    r = 3 + k; f.set(r, 0, t[0], 1); f.set(r, 1, sp || k === 0 || k === 2 || k === 3 ? (sp ? t[1] : null) : null, 3);
    for (i = 2; i <= 4; i++) f.set(r, i, null, 3); f.fus.push("B" + r + ":E" + r);
  });
  f.valid.push(["B7", "Listes!$C$2:$C$3"]);
  f.set(11, 0, "Essence", 1); f.set(12, 0, "Tarif de Chaudé (facultatif)", 1); f.set(13, 0, "Classe (cm)", 4);
  for (var k2 = 0; k2 < 6; k2++) {
    var c = 1 + 2 * k2, e = sp && sp.essences[k2];
    f.set(11, c, e || null, 9); f.set(11, c + 1, null, 9); f.fus.push(col(c) + "11:" + col(c + 1) + "11");
    f.set(12, c, e && sp.tarifs && sp.tarifs[e] ? sp.tarifs[e] : null, 9); f.set(12, c + 1, null, 9); f.fus.push(col(c) + "12:" + col(c + 1) + "12");
    f.set(13, c, "Nombre", 4); f.set(13, c + 1, "Hauteur (m)", 4);
    CLASSES.forEach(function (cl, j) {
      var n = e ? sp.arbres.filter(function (a) { return a.e === e && a.c === cl; }).length : 0;
      var h = e && sp.hauteurs ? sp.hauteurs[e + "|" + cl] : null;
      f.set(14 + j, c, n || null, 9); f.set(14 + j, c + 1, h > 0 ? h : null, 12);
    });
    f.formule(33, c, "SUM(" + col(c) + "14:" + col(c) + "32)", 7);
  }
  CLASSES.forEach(function (cl, j) { f.set(14 + j, 0, cl, 7); });
  f.set(33, 0, "Total (contrôle)", 7);
  f.valid.push(["B11 D11 F11 H11 J11 L11", "Listes!$A$2:$A$" + (ESSENCES.length + 1)]);
  return f;
}
function nomOnglet(s, pris) {
  var n = String(s || "SP").replace(/[\[\]:*?\/\\]/g, "-").slice(0, 31) || "SP", base = n, k = 2;
  while (pris[n.toLowerCase()] || /^(lisez-moi|modèle|listes|résultats)$/i.test(n)) { n = (base.slice(0, 28) + " (" + k + ")"); k++; }
  pris[n.toLowerCase()] = 1; return n;
}
function ongletResultats(ent, seance) {
  var f = new Feuille("Résultats"), r = 1;
  [24, 22, 9, 9, 12, 12, 11, 11].forEach(function (w, i) { f.larg[i] = w; });
  f.set(r, 0, "Résultats de l'inventaire (calculés par l'appli, non importés)", 2); r += 2;
  [["Massif", ent.massif], ["Date", ent.date], ["Opérateur", ent.operateur]].forEach(function (t) { f.set(r, 0, t[0], 1); f.set(r, 1, t[1] || ""); r++; });
  f.set(r, 0, "Chaudé : mi-hauteur H/2 − 1,30, table du tarif, hauteur maximale par tarif, bille de 12 cm au-delà ; diamètres sous 15 cm non cubés."); r += 2;
  var tete = ["Sous-parcelle", "Essence", "Tarif", "Tiges", "Volume (m³)", "Vol. unitaire (m³)", "Dg (cm)", "G (m²)"];
  tete.forEach(function (t, i) { f.set(r, i, t, 4); }); r++;
  var tot = { n: 0, v: 0 }, RS = seance.sps.map(resultatSP);
  RS.forEach(function (R) {
    R.essences.forEach(function (x) {
      if (!x.n) return;
      f.set(r, 0, R.sp.nom); f.set(r, 1, x.e); f.set(r, 2, x.tarif); f.set(r, 3, x.n); f.set(r, 4, x.v, 6); f.set(r, 5, x.vu, 10);
      f.set(r, 6, x.dg, 5); f.set(r, 7, x.g, 6); r++;
    });
    f.set(r, 0, "Total " + R.sp.nom, 7); f.set(r, 3, R.n, 7); f.set(r, 4, R.v, 11); r++;
    tot.n += R.n; tot.v += R.v;
  });
  f.set(r, 0, "Total de l'inventaire", 7); f.set(r, 3, tot.n, 7); f.set(r, 4, tot.v, 11); r += 2;
  RS.forEach(function (R) {
    R.essences.forEach(function (x) {
      if (!x.n) return;
      f.set(r, 0, R.sp.nom + " · " + x.e + " · tarif " + x.tarif, 1); r++;
      ["Classe (cm)", "Tiges", "Hauteur (m)", "Hauteur", "Volume (m³)"].forEach(function (t, i) { f.set(r, i, t, 4); }); r++;
      x.lignes.forEach(function (l) {
        if (!l.n) return;
        f.set(r, 0, l.c); f.set(r, 1, l.n); f.set(r, 2, l.h, l.est ? 8 : 5); f.set(r, 3, l.h === null ? "manquante" : l.est ? "estimée" : "mesurée");
        f.set(r, 4, l.v, 6); r++;
      });
      f.set(r, 0, "Total", 7); f.set(r, 1, x.n, 7); f.set(r, 4, x.v, 11); r++;
      if (x.sansHauteur) { f.set(r, 0, x.sansHauteur + " tige(s) sans hauteur connue : non cubées"); r++; }
      r++;
    });
  });
  return f;
}
/* seance : {massif, operateur, date, sps:[{nom, essences, arbres, hauteurs, tarifs, commentaire}]} → Uint8Array */
function fabriquerClasseur(seance) {
  var ent = { massif: seance.massif || "", date: seance.date || "", operateur: seance.operateur || "" };
  var lm = new Feuille("Lisez-moi"); lm.larg[0] = 140;
  LISEZ_MOI.forEach(function (t, i) { lm.set(i + 1, 0, t, i === 0 ? 2 : 0); });
  var F = [lm, ongletSP("Modèle", ent, null)], pris = {};
  seance.sps.forEach(function (sp) { if (sp.arbres.length) F.push(ongletSP(nomOnglet(sp.nom, pris), ent, sp)); });
  F.push(ongletResultats(ent, seance));
  var ls = new Feuille("Listes"); ls.cache = true;
  ls.set(1, 0, "Essences"); ESSENCES.forEach(function (e, i) { ls.set(i + 2, 0, e); });
  ls.set(1, 2, "Types"); ls.set(2, 2, "Statistique"); ls.set(3, 2, "Pied-à-pied");
  F.push(ls);
  return classeur(F);
}
if (typeof module !== "undefined") module.exports = { fabriquerClasseur: fabriquerClasseur };
