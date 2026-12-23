
const firebaseConfig = {
  apiKey: "AIzaSyCVCpDnQAnDfQdOCeWbPDNcM1okTe-ZWFM",
  authDomain: "baitulbaqi-jaidad.firebaseapp.com",
  projectId: "baitulbaqi-jaidad",
  storageBucket: "baitulbaqi-jaidad.firebasestorage.app",
  messagingSenderId: "144646131417",
  appId: "1:144646131417:web:d9831c235349d20dc0b8c8"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const docRef = db.collection("schluessel").doc("aktuell");


/* Schlüsselverwaltung – Logik. Speicherung: localStorage im Browser. */
var STORAGE_KEY = "schluesselverwaltung-v1";

// Türen = Spalten in "Schlüssel Nummer". Hier Türen ergänzen, umbenennen oder löschen.
// Achtung: Reihenfolge nicht ändern, wenn schon X gesetzt sind (gespeichert wird die Position).
var DOORS = ["Hinten Tür Männer Rot","Hinten Männer Grün","Haupteingang Männer Glas","Frauen Grün","Frauen Rot","Werkzeug Raum","Büro Murabbi","Büro Amir Sahib","Schieb Tür innen Flur","Tür Oben Glas Tür","Küche"];

// Spalten in "Berechtigte": [Feldname, Überschrift, CSS-Klasse]
var PF = [["name","Name","nm"],["art","Schlüsselart",""],["nr","Schlüsselnummer","nr"],["nr2","Schlüsselkennzeichen","nr"],["anz","Anzahl","sm"],["zugang","Zugang für",""],["verant","Verantwortung",""],["bem","Bemerkung",""],["sig","Unterschrift",""]];

var S; // aktueller Stand: {meta, people[], keys[]}
var $ = function (i) { return document.getElementById(i); };
function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function status(t, err) { var s = $("st"); s.textContent = t; s.className = "status" + (err ? " err" : ""); }

/* ---------- Speichern / Laden ---------- */
function fromSeed() {
  var s = JSON.parse(JSON.stringify(window.STARTDATEN));
  s.people.forEach(function (p) { p.id = uid(); });
  return s;
}
function load() {
  try { var t = localStorage.getItem(STORAGE_KEY); if (t) return JSON.parse(t); } catch (e) {}
  return fromSeed();
}
function save() {
  docRef.set(S).catch(function(e) {
    console.error("Fehler beim Speichern:", e);
  });
}

/* ---------- Gemeinsames ---------- */
function delBtn(onGo) {
  var b = el("button", "del", "Löschen"), t;
  b.onclick = function () {
    if (b.classList.contains("sure")) { clearTimeout(t); onGo(); return; }
    b.classList.add("sure"); b.textContent = "Sicher?";
    t = setTimeout(function () { b.classList.remove("sure"); b.textContent = "Löschen"; }, 3000);
  };
  return b;
}

/* ---------- Berechtigte ---------- */
PF.forEach(function (f) { $("phead").appendChild(el("th", "", f[1])); }); $("phead").appendChild(el("th"));
function renderPeople(focusLast) {
  var body = $("pbody"); body.textContent = "";
  S.people.forEach(function (p) {
    var tr = el("tr");
    PF.forEach(function (f) {
      var td = el("td", f[2]), i = el("input");
      i.value = p[f[0]] || ""; i.setAttribute("aria-label", f[1]);
      i.onchange = function () { p[f[0]] = i.value; save(); door(); };
      i.oninput = filter; td.appendChild(i); tr.appendChild(td);
    });
    var td = el("td");
    td.appendChild(delBtn(function () { S.people = S.people.filter(function (x) { return x !== p; }); save(); renderPeople(); door(); }));
    tr.appendChild(td); body.appendChild(tr);
  });
  if (focusLast && body.lastChild) body.lastChild.querySelector("input").focus();
  filter();
}
function filter() {
  var t = $("q").value.toLowerCase();
  [].forEach.call($("pbody").children, function (tr) {
    var txt = [].map.call(tr.querySelectorAll("input"), function (i) { return i.value; }).join(" ").toLowerCase();
    tr.hidden = !!t && txt.indexOf(t) < 0;
  });
}
$("q").oninput = filter;
$("addp").onclick = function () {
  var p = { id: uid() }; PF.forEach(function (f) { p[f[0]] = ""; });
  S.people.push(p); save(); renderPeople(true);
  $("pbody").lastChild.scrollIntoView({ block: "nearest" });
};
$("m_stand").onchange = function () { S.meta.stand = this.value; save(); };
$("m_ers").onchange = function () { S.meta.ersatz = this.value; save(); };

/* ------- Schlüssel Nummer ------- */
var dragIdx = null;

function getExtraCols() {
  if (!S.extraCols) S.extraCols = [];
  return S.extraCols;
}



$("addcol").onclick = function () {
  var name = prompt("Name der neuen Spalte (z. B. Bemerkung oder Standort):");
  if (!name || !name.trim()) return;
  getExtraCols().push({ id: "col_" + uid(), name: name.trim() });
  save();function renderKeyHead() {
  var h = $("khead");
  h.textContent = "";
  h.appendChild(el("th", "sm", "Sort."));
  h.appendChild(el("th", "", "#"));
  h.appendChild(el("th", "", "Anzahl verfügbar"));
  DOORS.forEach(function (d) {
    h.appendChild(el("th", "c", d));
  });
  getExtraCols().forEach(function (col, cIdx) {
    var th = el("th", "c", col.name + " ");
    var delC = el("button", "del", "×");
    delC.type = "button";
    delC.title = "Spalte löschen";
    delC.onclick = function () {
      if (!confirm("Spalte \"" + col.name + "\" wirklich löschen?")) return;
      S.extraCols.splice(cIdx, 1);
      save();
      renderKeys();
    };
    th.appendChild(delC);
    h.appendChild(th);
  });
  h.appendChild(el("th", "", ""));
}

function moveKey(from, to) {
  if (to < 0 || to >= S.keys.length || from === to) return;
  var item = S.keys.splice(from, 1)[0];
  S.keys.splice(to, 0, item);
  save();
  renderKeys();
}

function renderKeys(focusLast) {
  renderKeyHead();
  var body = $("kbody");
  body.textContent = "";
  var extraCols = getExtraCols();

  S.keys.forEach(function (k, idx) {
    var tr = el("tr");
    tr.draggable = true;
    tr.ondragstart = function () { dragIdx = idx; tr.style.opacity = "0.5"; };
    tr.ondragend = function () { dragIdx = null; tr.style.opacity = ""; };
    tr.ondragover = function (ev) { ev.preventDefault(); };
    tr.ondrop = function (ev) {
      ev.preventDefault();
      if (dragIdx !== null && dragIdx !== idx) moveKey(dragIdx, idx);
    };

    var tdMove = el("td", "sm");
    tdMove.style.whiteSpace = "nowrap";
    var bUp = el("button", "btn alt", "↑");
    bUp.type = "button";
    bUp.style.padding = "2px 6px";
    bUp.disabled = idx === 0;
    bUp.onclick = function () { moveKey(idx, idx - 1); };

    var bDn = el("button", "btn alt", "↓");
    bDn.type = "button";
    bDn.style.padding = "2px 6px";
    bDn.style.marginLeft = "3px";
    bDn.disabled = idx === S.keys.length - 1;
    bDn.onclick = function () { moveKey(idx, idx + 1); };
    tdMove.appendChild(bUp);
    tdMove.appendChild(bDn);
    tr.appendChild(tdMove);

    var td = el("td", "nr"), i = el("input");
    i.value = k.nr || "";
    i.placeholder = "Nummer";
    i.setAttribute("aria-label", "Schlüsselnummer");
    i.onchange = function () { k.nr = i.value; save(); refreshNums(); door(); };
    td.appendChild(i);
    tr.appendChild(td);

    var ta = el("td", "sm"), ia = el("input");
    ia.value = k.anz || "";
    ia.setAttribute("aria-label", "Anzahl verfügbar");
    ia.onchange = function () { k.anz = ia.value; save(); door(); };
    ta.appendChild(ia);
    tr.appendChild(ta);

    DOORS.forEach(function (d, n) {
      var c = el("td", "c"), b = el("button", "tg");
      b.setAttribute("aria-label", d);
      function paint() {
        var on = !!k["d" + n];
        b.setAttribute("aria-pressed", on ? "true" : "false");
        b.textContent = on ? "✓" : "";
      }
      b.onclick = function () { k["d" + n] = !k["d" + n]; save(); paint(); door(); };
      paint();
      c.appendChild(b);
      tr.appendChild(c);
    });

    extraCols.forEach(function (col) {
      var cEx = el("td", "c"), bEx = el("button", "tg");
      bEx.setAttribute("aria-label", col.name);
      if (!k.extra) k.extra = {};
      function paintEx() {
        var on = !!k.extra[col.id];
        bEx.setAttribute("aria-pressed", on ? "true" : "false");
        bEx.textContent = on ? "✓" : "";
      }
      bEx.onclick = function () {
        if (!k.extra) k.extra = {};
        k.extra[col.id] = !k.extra[col.id];
        save();
        paintEx();
      };
      paintEx();
      cEx.appendChild(bEx);
      tr.appendChild(cEx);
    });

    var e = el("td");
    e.appendChild(delBtn(function () {
      S.keys = S.keys.filter(function (x) { return x.id !== k.id; });
      save();
      renderKeys();
      refreshNums();
      door();
    }));
    tr.appendChild(e);
    body.appendChild(tr);
  });

  $("kempty").hidden = S.keys.length > 0;
  refreshNums();
  if (focusLast && body.lastChild) {
    var nrInput = body.lastChild.querySelector(".nr input");
    if (nrInput) nrInput.focus();
  }
}

$("addk").onclick = function () {
  S.keys.push({ id: uid(), nr: "", extra: {} });
  save();
  renderKeys(true);
};

$("addcol").onclick = function () {
  var name = prompt("Name der neuen Spalte (z. B. Keller oder Lager):");
  if (!name || !name.trim()) return;
  getExtraCols().push({ id: "col_" + uid(), name: name.trim() });
  save();
  renderKeys();
};

  renderKeys();
};


/* ---------- Tür finden ---------- */
var cur = null;
DOORS.forEach(function (d) {
  var b = el("button", "chip", d); b.setAttribute("aria-pressed", "false");
  b.onclick = function () {
    cur = cur === d ? null : d;
    [].forEach.call($("doorchips").children, function (c) { c.setAttribute("aria-pressed", c.textContent === cur ? "true" : "false"); });
    door();
  };
  $("doorchips").appendChild(b);
});
// Eine Nummer-Spalte kann mehrere Nummern enthalten, getrennt mit + , ; oder Zeilenumbruch.
function tokens(x) { return String(x || "").split(/[+,;\n]+/).map(function (t) { return t.trim().toLowerCase(); }).filter(Boolean); }
function holders(nr) {
  var t = String(nr || "").trim().toLowerCase(); if (!t) return [];
  return S.people.filter(function (p) { return p.name && tokens(p.nr).concat(tokens(p.nr2)).indexOf(t) >= 0; });
}
function refreshNums() {
  var sel = $("nrsel"), old = sel.value, seen = {}, nums = [];
  S.keys.forEach(function (k) { var n = String(k.nr || "").trim(); if (n && !seen[n]) { seen[n] = 1; nums.push(n); } });
  sel.textContent = "";
  var all = el("option", "", "Alle Nummern"); all.value = ""; sel.appendChild(all);
  nums.forEach(function (n) { var o = el("option", "", n); o.value = n; sel.appendChild(o); });
  sel.value = nums.indexOf(old) >= 0 ? old : "";
}
$("nrsel").onchange = function () { door(); };
function door() {
  var r = $("doorres"); r.textContent = "";
  var nr = $("nrsel").value;
  if (!cur && !nr) { r.appendChild(el("p", "empty", "Noch keine Tür und keine Nummer gewählt.")); return; }
  var n = cur ? DOORS.indexOf(cur) : -1;
  var ks = S.keys.filter(function (k) { return (n < 0 || k["d" + n]) && (!nr || String(k.nr || "").trim() === nr); });
  if (!ks.length) { r.appendChild(el("p", "empty", "Dazu ist noch kein Schlüssel eingetragen.")); return; }
  ks.forEach(function (k) {
    var knr = String(k.nr || "").trim(), c = el("div", "card");
    c.appendChild(el("b", "", knr ? "Schlüssel " + knr : "Schlüssel ohne Nummer"));
    if (k.anz) c.appendChild(el("p", "", "Verfügbar: " + k.anz + " Stück"));
    var opens = DOORS.filter(function (d, i) { return k["d" + i]; });
    c.appendChild(el("p", "", "Öffnet: " + (opens.length ? opens.join(", ") : "noch keine Tür eingetragen")));
    var hs = holders(knr);
    c.appendChild(el("p", "", hs.length
      ? "Berechtigte (" + hs.length + "): " + hs.map(function (p) {
          return p.name + (p.verant ? " – " + p.verant : "") + (p.anz && String(p.anz).trim() !== "1" ? " (" + p.anz + " Stk.)" : "");
        }).join("; ")
      : "Keine Berechtigten mit dieser Nummer eingetragen."));
    r.appendChild(c);
  });
}

/* ---------- Datensicherung ---------- */
$("exp").onclick = function () {
  var a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 1)], { type: "application/json" }));
  a.download = "schluessel-sicherung-" + new Date().toISOString().slice(0, 10) + ".json";
  document.body.appendChild(a); a.click(); a.remove();
  status("Sicherung wurde heruntergeladen.");
};
$("impb").onclick = function () { $("imp").click(); };
$("imp").onchange = function () {
  var f = this.files[0]; if (!f) return;
  var r = new FileReader();
  r.onload = function () {
    try {
      var d = JSON.parse(r.result);
      if (!d.people || !d.keys || !d.meta) throw 0;
      S = d; save(); show(); status("Sicherung geladen.");
    } catch (e) { status("Diese Datei ist keine gültige Sicherung.", true); }
  };
  r.readAsText(f); this.value = "";
};
$("reset").onclick = function () {
  if (!confirm("Alle Änderungen verwerfen und die Startdaten laden?")) return;
  S = fromSeed(); save(); show(); status("Startdaten geladen.");
};

/* ------- Start & Login ------- */
const auth = firebase.auth();
let unsubSnap = null;

function show() {
  if (!S) return;
  $("m_stand").value = S.meta.stand || "";
  $("m_ers").value = S.meta.ersatz || "";
  renderPeople();
  renderKeys();
  door();
}

$("btn_login").onclick = function() {
  $("auth_msg").textContent = "";
  auth.signInWithEmailAndPassword($("auth_email").value.trim(), $("auth_pass").value)
    .catch(function(e) { $("auth_msg").textContent = "Fehler: " + e.message; });
};

$("btn_reg").onclick = function() {
  $("auth_msg").textContent = "";
  auth.createUserWithEmailAndPassword($("auth_email").value.trim(), $("auth_pass").value)
    .catch(function(e) { $("auth_msg").textContent = "Fehler: " + e.message; });
};

$("btn_google").onclick = function() {
  $("auth_msg").textContent = "";
  const provider = new firebase.auth.GoogleAuthProvider();
  auth.signInWithPopup(provider)
    .catch(function(e) { $("auth_msg").textContent = "Fehler: " + e.message; });
};

$("btn_logout").onclick = function() {
  auth.signOut();
};

auth.onAuthStateChanged(function(user) {
  if (user) {
    $("auth_box").hidden = true;
    $("app_wrap").hidden = false;
    $("user_info").textContent = "Angemeldet als: " + (user.email || user.displayName);

    S = fromSeed();
    show();

    if (unsubSnap) unsubSnap();
    unsubSnap = docRef.onSnapshot(function(snap) {
      if (snap.exists) {
        S = snap.data();
        show();
      } else {
        save();
      }
    });
  } else {
    if (unsubSnap) { unsubSnap(); unsubSnap = null; }
    $("auth_box").hidden = false;
    $("app_wrap").hidden = true;
  }
});

/* ---------- Tabs ---------- */
var V = ["tuer", "personen", "nummer", "daten"], tabs = document.querySelectorAll("nav button");
function go() {
  var v = location.hash.slice(1); if (V.indexOf(v) < 0) v = "tuer";
  V.forEach(function (x) { $(x).hidden = x !== v; });
  [].forEach.call(tabs, function (b) { b.setAttribute("aria-selected", b.dataset.v === v ? "true" : "false"); });
}
[].forEach.call(tabs, function (b) { b.onclick = function () { location.hash = b.dataset.v; }; });
window.addEventListener("hashchange", go); go();
