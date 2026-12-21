/* ===================================================================== step 6: compare (read only)
   Three tools that only READ what the page has already calculated (window.sessState()):
   1. pick samples and see which can be called different (the numbers and the rule of step 5, unchanged);
   2. pick lanes of the same sample at different dilutions, on one gel or on several, and check that they agree
      (the rule of the dilution check of step 4; across gels it uses each gel's total scatter, the same scatter
      step 5 uses for samples on different gels);
   3. overlay standard curves (recta patro runs, the pooled recta patro, the curve each gel used) with their points.
   Nothing here changes a lane, a curve or a result. Everything shown is a number or passes through esc(). */
(function () {
  "use strict";
  var d = document;
  if (!window.sessState) return;
  var T = function (e, c) { return window.i18n && window.i18n.lang === "ca" ? c : e; };
  var E = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var F = function (v, n) { return typeof fmtN === "function" ? fmtN(v, n) : (isFinite(v) ? String(+(+v).toPrecision(n || 3)) : "n/a"); };
  var KEY = function (n) { return String(n == null ? "" : n).trim().replace(/\s+/g, " ").toLowerCase(); };
  var BASE = function (r) { return String(r.name0 != null ? r.name0 : r.name).trim(); };
  var LOAD = function (r) { return (r.ul > 0 ? r.ul : NaN) / (r.dil >= 1 ? r.dil : 1); };
  var Q = function (k) { return typeof rangeQ === "function" ? rangeQ(k) : NaN; };
  var ZW = function (z) { return typeof zoneWord === "function" ? zoneWord(z) : z; };
  var COL = ["#06038E", "#B24A00", "#0A6C8A", "#3A43C8", "#7A5C00", "#2E7D5B", "#8F3B00", "#5F6B7A"];
  var SEL = { s: {}, l: {}, c: {}, ref: "" };
  var mean = function (a) { var t = 0; a.forEach(function (v) { t += v; }); return t / a.length; };

  /* ------------------------------------------------------------------ section in the page and in the step menu */
  var main = d.querySelector("main"); if (!main) return;
  var sec = d.createElement("section"); sec.id = "compare";
  main.appendChild(sec);
  var nav = d.querySelector(".stepnav");
  var navLi = null;
  if (nav) { navLi = d.createElement("li"); nav.appendChild(navLi); }

  function frame() {
    if (navLi) navLi.innerHTML = '<a href="#compare"><span class="k">06</span><span class="t">' + T("Compare", "Compara") + "</span></a>";
    sec.innerHTML = '<div class="sec-head"><p class="eyebrow dark">' + T("Step 6", "Pas 6") + "</p><h2>" + T("Compare", "Compara") + '</h2><span class="line" aria-hidden="true"></span></div>' +
      '<p class="why">' + T("Choose what to put side by side. These tools only <b>read</b> the results above: they never change a lane, a curve or a number. Every value shown here is the same value as in steps 3 to 5.",
                            "Tria què vols posar costat a costat. Aquestes eines només <b>llegeixen</b> els resultats de dalt: mai canvien un carril, una corba o un número. Cada valor que es mostra aquí és el mateix que als passos 3 a 5.") + "</p>" +
      box("cmpS", T("Samples you choose", "Les mostres que triïs"), T("Tick the samples to compare. The verdicts are those of step 5.", "Marca les mostres per comparar. Els veredictes són els del pas 5.")) +
      box("cmpD", T("Same sample, different dilutions (one gel or several)", "La mateixa mostra, dilucions diferents (un gel o diversos)"), T("Tick the lanes that hold the same sample. If the readings are linear, every dilution gives the same mg/L once multiplied back.", "Marca els carrils que porten la mateixa mostra. Si la lectura és lineal, cada dilució dona els mateixos mg/L un cop multiplicada.")) +
      box("cmpC", T("Standard curves side by side", "Rectes patró costat a costat"), T("Tick the curves to draw together, with the control bands they were fitted on.", "Marca les corbes per dibuixar-les juntes, amb les bandes control amb què es van ajustar."));
  }
  function box(id, title, sub) {
    return '<details class="cmp-box" id="' + id + 'Box" open><summary>' + title + '</summary><p class="legend" style="margin-top:4px">' + sub + '</p><div id="' + id + '"></div></details>';
  }

  /* ------------------------------------------------------------------ small helpers: download, svg axes */
  function save(name, text, type) {
    var a = d.createElement("a"), u = URL.createObjectURL(new Blob([text], { type: type || "text/csv;charset=utf-8" }));
    a.href = u; a.download = name; d.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 500);
  }
  function cell(v) { var s = String(v == null ? "" : v); if (window.csvSafe) s = window.csvSafe(s); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  function csv(rows) { return "\ufeff" + rows.map(function (r) { return r.map(cell).join(","); }).join("\n") + "\n"; }
  function svgSave(host, name) {
    var s = host.querySelector("svg"); if (!s) return;
    var t = new XMLSerializer().serializeToString(s); if (t.indexOf("xmlns=") < 0) t = t.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
    save(name, '<?xml version="1.0" encoding="UTF-8"?>\n' + t, "image/svg+xml");
  }
  function logTicks(a, b) {
    var out = [], e0 = Math.floor(Math.log10(a)), e1 = Math.ceil(Math.log10(b));
    for (var e = e0; e <= e1; e++) [1, 2, 5].forEach(function (m) { var v = m * Math.pow(10, e); if (v >= a * 0.999 && v <= b * 1.001) out.push(v); });
    if (out.length > 9) out = out.filter(function (v) { return Math.abs(Math.log10(v) % 1) < 1e-9; });
    return out;
  }
  function tick(v) { return v >= 1e6 ? (v / 1e6) + "M" : v >= 1e3 ? (v / 1e3) + "k" : String(+v.toPrecision(3)); }
  var SVGF = ' style="font:11px Verdana,Geneva,sans-serif;fill:#3F4854;width:100%;height:auto;max-width:820px"';

  /* ------------------------------------------------------------------ the same comparison, read more than once */
  /* "new 1:1 (1:5)" -> condition "new 1:1" read at dilution "1:5". The dilution suffix is the one step 5 adds. */
  function condOf(b) {
    var t = String(b == null ? "" : b), m = /^(.*?)\s*\(1:\s*([0-9.]+)\s*\)\s*$/.exec(t);
    return m ? { c: m[1].trim(), d: "1:" + m[2] } : { c: t.trim(), d: "" };
  }
  /* Two samples compared more than once (another dilution, another gel) are one family.
     Each reading k gives a fold r_k and a bar thr_k = 10^(2 s_k), so s_k = log10(thr_k)/2.
     The mean of the logs has s = sqrt(sum s_k^2)/n, hence a bar of 10^(2 s) that shrinks with n.
     Only like for like readings are pooled: both lanes of a reading at the same dilution.
     These are readings of the same material, not independent replicates: pooling cuts the noise of
     measuring a band, and says nothing about another well or another transfection. */
  function families(items, pairs) {
    var fam = {}, ord = [];
    pairs.forEach(function (p) {
      var a = condOf(items[p.i].base != null ? items[p.i].base : items[p.i].name);
      var b = condOf(items[p.j].base != null ? items[p.j].base : items[p.j].name);
      if (a.d !== b.d || !a.c || !b.c || KEY(a.c) === KEY(b.c)) return;
      var up = KEY(a.c) < KEY(b.c), A = up ? a.c : b.c, B = up ? b.c : a.c, k = KEY(A) + "\u0000" + KEY(B);
      if (!fam[k]) { fam[k] = { a: A, b: B, list: [] }; ord.push(k); }
      fam[k].list.push({ p: p, r: up ? p.ratio : 1 / p.ratio, at: a.d, cross: p.cross });
    });
    return ord.map(function (k) { return fam[k]; }).filter(function (f) { return f.list.length > 1; }).map(function (f) {
      var n = f.list.length, sum = 0, s2 = 0, up = 0;
      f.list.forEach(function (q) { var L = Math.log10(q.r); sum += L; s2 += Math.pow(Math.log10(q.p.thr) / 2, 2); if (L > 0) up++; });
      var L = sum / n, thr = Math.pow(10, 2 * Math.sqrt(s2) / n), one = (up === n || up === 0);
      /* every reading written in the direction of the combined result, so one that points the other way reads below 1 */
      f.list.forEach(function (q) { q.v = L >= 0 ? q.r : 1 / q.r; });
      return {
        hi: L >= 0 ? f.a : f.b, lo: L >= 0 ? f.b : f.a, list: f.list, n: n,
        ratio: Math.pow(10, Math.abs(L)), thr: thr, agree: Math.max(up, n - up), oneWay: one,
        different: one && Math.abs(L) > Math.log10(thr)
      };
    });
  }

  /* ------------------------------------------------------------------ 1. samples you choose (step 5 numbers) */
  function itemKey(it) { return it.tag + "|" + it.name; }
  function renderSamples(st) {
    var host = d.getElementById("cmpS"); if (!host) return;
    var G = st.global;
    if (!G || !G.items || !G.items.length) { host.innerHTML = '<p class="empty">' + T("No sample is ranked yet. Add a sample gel (step 5 lists them).", "Encara no hi ha cap mostra classificada. Afegeix un gel de mostres (el pas 5 les llista).") + "</p>"; return; }
    var items = G.items, lab = function (it) { return G.multi ? it.name + " (" + it.tag + ")" : it.name; };
    var tags = []; items.forEach(function (it) { if (tags.indexOf(it.tag) < 0) tags.push(it.tag); });
    var col = function (it) { return COL[tags.indexOf(it.tag) % COL.length]; };
    var on = items.map(function (it) { return !!SEL.s[itemKey(it)]; });
    var h = '<div class="cmp-tools"><button type="button" class="btn ghost" data-act="sAll">' + T("Select all", "Selecciona-ho tot") + '</button><button type="button" class="btn ghost" data-act="sNone">' + T("Clear", "Neteja") + "</button>" +
      (G.multi ? tags.map(function (t) { return '<button type="button" class="btn ghost" data-act="sTag" data-tag="' + E(t) + '">' + T("Only ", "Només ") + E(t) + "</button>"; }).join("") : "") + "</div>";
    h += '<div class="cmp-pick">' + items.map(function (it, i) {
      return '<label class="cmp-chip"><input type="checkbox" data-s="' + i + '"' + (on[i] ? " checked" : "") + '><i style="background:' + col(it) + '"></i>' + E(lab(it)) + " <b>" + F(it.mgL) + "</b> <small>mg/L</small>" + (it.above ? " †" : "") + "</label>";
    }).join("") + "</div>";
    var idx = []; on.forEach(function (v, i) { if (v) idx.push(i); });
    if (idx.length < 2) { host.innerHTML = h + '<p class="legend">' + T("Tick at least two samples.", "Marca almenys dues mostres.") + "</p>"; return; }
    /* chart: value and 95 % range of each chosen sample, log scale */
    var sel = idx.map(function (i) { return items[i]; });
    var lo = Math.min.apply(null, sel.map(function (x) { return x.lo > 0 ? x.lo : x.mgL; })) * 0.85, hi = Math.max.apply(null, sel.map(function (x) { return x.hi > 0 ? x.hi : x.mgL; })) * 1.15;
    var W = 760, rowH = 26, P = { l: 210, r: 20, t: 10, b: 38 }, H = P.t + P.b + rowH * sel.length;
    var X = function (v) { return P.l + (Math.log10(v) - Math.log10(lo)) / (Math.log10(hi) - Math.log10(lo)) * (W - P.l - P.r); };
    var g = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + T("chosen samples, mg/L with 95 % range", "mostres triades, mg/L amb interval del 95 %") + '"' + SVGF + ">";
    logTicks(lo, hi).forEach(function (v) { g += '<line x1="' + X(v) + '" x2="' + X(v) + '" y1="' + P.t + '" y2="' + (H - P.b) + '" stroke="#DDE2E9"/><text x="' + X(v) + '" y="' + (H - P.b + 15) + '" text-anchor="middle">' + tick(v) + "</text>"; });
    g += '<text x="' + ((P.l + W - P.r) / 2) + '" y="' + (H - 6) + '" text-anchor="middle">mg/L ' + T("(log scale)", "(escala log)") + "</text>";
    sel.forEach(function (it, k) {
      var y = P.t + rowH * (k + 0.5), c = col(it);
      if (it.lo > 0 && it.hi > 0) g += '<line x1="' + X(it.lo) + '" x2="' + X(it.hi) + '" y1="' + y + '" y2="' + y + '" stroke="' + c + '" stroke-width="2.4"/><line x1="' + X(it.lo) + '" x2="' + X(it.lo) + '" y1="' + (y - 5) + '" y2="' + (y + 5) + '" stroke="' + c + '" stroke-width="2"/><line x1="' + X(it.hi) + '" x2="' + X(it.hi) + '" y1="' + (y - 5) + '" y2="' + (y + 5) + '" stroke="' + c + '" stroke-width="2"/>';
      g += '<circle cx="' + X(it.mgL) + '" cy="' + y + '" r="5.2" fill="' + c + '"><title>' + E(lab(it)) + ": " + F(it.mgL) + " mg/L (" + F(it.lo) + T(" to ", " a ") + F(it.hi) + ")</title></circle>";
      g += '<text x="' + (P.l - 8) + '" y="' + (y + 4) + '" text-anchor="end">' + E(lab(it).length > 30 ? lab(it).slice(0, 29) + "…" : lab(it)) + "</text>";
    });
    g += "</svg>";
    /* pairs: exactly the pairs, folds and limits of step 5 */
    var pr = G.pairs.filter(function (p) { return on[p.i] && on[p.j]; });
    var t = '<div style="overflow-x:auto"><table class="res cmp-tab"><tr><th class="l">' + T("higher", "més alta") + '</th><th class="l">' + T("lower", "més baixa") + "</th><th>" + T("fold", "vegades") + "</th><th>" + T("must exceed", "ha de superar") + '</th><th class="l">' + T("where", "on") + '</th><th class="l">' + T("verdict", "veredicte") + "</th></tr>";
    pr.forEach(function (p) {
      t += '<tr><td class="l">' + E(lab(items[p.i])) + '</td><td class="l">' + E(lab(items[p.j])) + "</td><td>" + p.ratio.toFixed(3) + "×</td><td>" + p.thr.toFixed(3) + "×</td><td class=\"l\">" + (p.cross ? T("across gels", "entre gels") : T("same gel", "mateix gel")) + '</td><td class="l">' + (p.different ? "<b>" + T("different", "diferents") + "</b>" : '<span class="nd">' + T("not distinguishable", "no es poden distingir") + "</span>") + "</td></tr>";
    });
    t += "</table></div>";
    var nd = pr.filter(function (p) { return p.different; }).length;
    /* the same two samples compared more than once: one verdict over all those readings */
    var fam = families(items, pr), ft = "";
    if (fam.length) {
      ft = '<h4 class="cmp-h4">' + T("The same comparison, read more than once", "La mateixa comparació, llegida més d'un cop") + "</h4>" +
        '<p class="legend">' + T("When the same two samples are compared more than once, at another dilution or on another gel, those readings are put together: the folds are averaged on the log scale and the bar to clear comes down. Careful, these are extra readings of the same material, not independent replicates. Pooling them cuts the noise of measuring a band and nothing else: it says the gap on this gel is solid, not that it would come out again in another well or another transfection, which needs real replicates. A gap too small to call in any single pair can be called here, as long as every reading points the same way; each one is written in the direction of the combined result, so one pointing the other way reads below 1. Only readings whose two lanes were at the same dilution are pooled.", "Quan les mateixes dues mostres es comparen més d'un cop, a una altra dilució o en un altre gel, aquestes lectures es posen juntes: les vegades es fan mitjana en escala log i el llindar a superar baixa. Compte, són lectures extra del mateix material, no rèpliques independents. Ajuntar-les redueix el soroll de mesurar una banda i res més: diu que la diferència en aquest gel és sòlida, no que tornaria a sortir en un altre pou o una altra transfecció, cosa que demana rèpliques de debò. Una diferència massa petita per cridar-la en una sola parella es pot cridar aquí, sempre que totes les lectures apuntin en la mateixa direcció; cadascuna s'escriu en la direcció del resultat combinat, així que una que apunti al revés queda per sota d'1. Només s'ajunten lectures amb els dos carrils a la mateixa dilució.") + "</p>" +
        '<div style="overflow-x:auto"><table class="res cmp-tab"><tr><th class="l">' + T("higher", "més alta") + '</th><th class="l">' + T("lower", "més baixa") + "</th><th>" + T("readings", "lectures") + '</th><th class="l">' + T("each fold", "cada vegada") + "</th><th>" + T("combined fold", "vegades combinades") + "</th><th>" + T("must exceed", "ha de superar") + '</th><th class="l">' + T("verdict", "veredicte") + "</th></tr>";
      fam.forEach(function (f) {
        var each = f.list.map(function (q) { return q.v.toFixed(2) + "×" + (q.at ? " (" + q.at + ")" : "") + (q.cross ? " ‡" : ""); }).join(", ");
        var v = !f.oneWay
          ? '<span class="nd">' + T("the readings disagree", "les lectures es contradiuen") + "</span>"
          : f.different
            ? "<b>" + T("different", "diferents") + "</b> (" + f.agree + T(" of ", " de ") + f.n + T(" agree)", " coincideixen)")
            : '<span class="nd">' + T("not distinguishable", "no es poden distingir") + "</span>";
        ft += '<tr><td class="l">' + E(f.hi) + '</td><td class="l">' + E(f.lo) + "</td><td>" + f.n + '</td><td class="l">' + E(each) + "</td><td>" + f.ratio.toFixed(3) + "×</td><td>" + f.thr.toFixed(3) + "×</td><td class=\"l\">" + v + "</td></tr>";
      });
      ft += "</table></div>" + (fam.some(function (f) { return f.list.some(function (q) { return q.cross; }); }) ? '<p class="legend">' + T("‡ that reading compares two gels, so it carries the uncertainty of both scales.", "‡ aquesta lectura compara dos gels, així que porta la incertesa de les dues escales.") + "</p>" : "");
    }
    host.innerHTML = h + '<div class="cmp-fig" id="cmpSFig">' + g + "</div>" +
      '<p class="legend">' + T("Dot = mg/L, bar = 95 % range. Colour = gel. ", "Punt = mg/L, barra = interval del 95 %. Color = gel. ") + (sel.some(function (x) { return x.above; }) ? T("† above the working range. ", "† per sobre del rang de treball. ") : "") + "</p>" +
      '<p class="cmp-sum">' + nd + T(" of ", " de ") + pr.length + T(" pairs can be called different. ", " parelles es poden dir diferents. ") + T("Two samples on different gels must differ more, because each gel carries the uncertainty of its own scale (same rule as step 5).", "Dues mostres de gels diferents han de diferir més, perquè cada gel porta la incertesa de la seva pròpia escala (la mateixa regla que el pas 5).") + "</p>" + t + ft +
      '<div class="actions"><button type="button" class="btn ghost" data-act="sCsv">' + T("Download this comparison (CSV)", "Baixa aquesta comparació (CSV)") + '</button><button type="button" class="btn ghost" data-act="sSvg">' + T("Download the plot (SVG)", "Baixa el gràfic (SVG)") + "</button></div>";
    host._csv = function () {
      var rows = [[T("sample", "mostra"), T("gel", "gel"), "mg/L", T("range95_low", "interval95_baix"), T("range95_high", "interval95_alt")]];
      sel.forEach(function (it) { rows.push([it.name, it.gel ? it.gel.name : it.tag, +it.mgL.toPrecision(6), +(+it.lo).toPrecision(6), +(+it.hi).toPrecision(6)]); });
      rows.push([]); rows.push([T("sample_a", "mostra_a"), T("sample_b", "mostra_b"), T("fold_a_over_b", "vegades_a_sobre_b"), T("must_exceed", "ha_de_superar"), T("where", "on"), T("called", "veredicte")]);
      pr.forEach(function (p) { rows.push([lab(items[p.i]), lab(items[p.j]), p.ratio.toFixed(3), p.thr.toFixed(3), p.cross ? "across gels" : "same gel", p.different ? "different" : "not distinguishable"]); });
      if (fam.length) {
        rows.push([]); rows.push([T("higher", "més alta"), T("lower", "més baixa"), T("readings", "lectures"), T("each_fold", "cada_vegada"), T("combined_fold", "vegades_combinades"), T("must_exceed", "ha_de_superar"), T("called", "veredicte")]);
        fam.forEach(function (f) {
          rows.push([f.hi, f.lo, f.n, f.list.map(function (q) { return q.v.toFixed(3) + (q.at ? " " + q.at : ""); }).join(" | "), f.ratio.toFixed(3), f.thr.toFixed(3),
            !f.oneWay ? "readings disagree" : f.different ? "different" : "not distinguishable"]);
        });
      }
      return csv(rows);
    };
  }

  /* ------------------------------------------------------------------ 2. same sample, different dilutions */
  function lanePool(st) {
    var tagOf = {}; if (st.global && st.global.used) st.global.used.forEach(function (u) { tagOf[u.g.id] = u.tag; });
    var pool = [], gi = 0;
    st.gels.forEach(function (g) {
      if (g.kind !== "sample") return; gi++;
      var S = st.cache[g.id]; if (!S || S.mode === "ERR" || !S.curve || !S.L) return;
      S.L.forEach(function (r) {
        if (r.type !== "sample" || !(r.ul > 0) || !(r.dil >= 1)) return;
        pool.push({ key: g.id + "|" + r.lane, gel: g, tag: tagOf[g.id] || ("#" + gi), lane: r.lane, base: BASE(r), name: r.name, dil: r.dil, dilRaw: r.dilRaw, ul: r.ul, load: LOAD(r),
                    mgL: r.mgL, lo: r.lo, hi: r.hi, ngRead: r.ngRead, zone: r.zone, bandSd: S.curve.bandSd, sdTot: S.curve.sdTot });
      });
    });
    return pool;
  }
  function seriesOf(sel) {
    var ok = sel.filter(function (r) { return r.zone === "ok" && r.mgL > 0; }).sort(function (a, b) { return b.load - a.load || a.lane - b.lane; });
    var gels = {}; sel.forEach(function (r) { gels[r.gel.id] = 1; });
    var nG = Object.keys(gels).length, k = ok.length, loads = {}; sel.forEach(function (r) { loads[+r.load.toPrecision(6)] = 1; });
    var o = { ok: ok, k: k, nGels: nG, nLoads: Object.keys(loads).length, spread: null, thr: null, linear: null, trend: null, slope: null, sd: null, mgL: null };
    if (k >= 1) o.mgL = mean(ok.map(function (r) { return r.mgL; }));
    if (k >= 2) {
      /* one gel: the lane to lane scatter of that gel (the rule of the dilution check in step 4).
         several gels: each lane also carries its gel's scale, so the total scatter of those gels is used (as step 5 does). */
      o.sd = nG === 1 ? ok[0].bandSd : Math.sqrt(mean(ok.map(function (r) { return r.sdTot * r.sdTot; })));
      var vals = ok.map(function (r) { return r.mgL; });
      o.spread = Math.max.apply(null, vals) / Math.min.apply(null, vals); o.thr = Math.pow(10, Q(k) * o.sd); o.linear = o.spread <= o.thr;
      o.trend = ok[k - 1].mgL / ok[0].mgL;
      var x = ok.map(function (r) { return Math.log(r.load); }), y = ok.map(function (r) { return Math.log(r.ngRead); }), mx = mean(x), my = mean(y), sxx = 0, sxy = 0;
      x.forEach(function (xi, i) { sxx += (xi - mx) * (xi - mx); sxy += (xi - mx) * (y[i] - my); });
      if (sxx > 0) o.slope = sxy / sxx;
    }
    return o;
  }
  function dilTxt(r) { return r.dil > 1 ? "1:" + F(r.dil) : T("undiluted", "sense diluir"); }
  function renderDil(st) {
    var host = d.getElementById("cmpD"); if (!host) return;
    var pool = lanePool(st);
    if (!pool.length) { host.innerHTML = '<p class="empty">' + T("No sample lane to compare yet. Add a sample gel, with the µL loaded and the dilution of each lane (step 2).", "Encara no hi ha cap carril de mostra. Afegeix un gel de mostres, amb els µL carregats i la dilució de cada carril (pas 2).") + "</p>"; return; }
    var groups = {}, order = [];
    pool.forEach(function (r) { var k = KEY(r.base) || ("lane" + r.key); if (!groups[k]) { groups[k] = []; order.push(k); } groups[k].push(r); });
    var multiGel = {}; pool.forEach(function (r) { multiGel[r.gel.id] = 1; }); var gelIds = Object.keys(multiGel);
    var col = function (r) { return COL[gelIds.indexOf(r.gel.id) % COL.length]; };
    var h = '<div class="cmp-tools"><button type="button" class="btn ghost" data-act="dNone">' + T("Clear", "Neteja") + "</button><span class=\"legend\" style=\"margin:0 0 0 6px\">" +
      T("Tip: tick a name to take all its lanes; lanes with another name can be added by hand if they hold the same sample.", "Consell: marca un nom per agafar tots els seus carrils; carrils amb un altre nom es poden afegir a mà si porten la mateixa mostra.") + "</span></div>";
    h += '<div class="cmp-groups">' + order.map(function (k) {
      var gL = groups[k], nG = {}; gL.forEach(function (r) { nG[r.gel.id] = 1; });
      var all = gL.every(function (r) { return SEL.l[r.key]; });
      return '<div class="cmp-group"><label class="cmp-ghead"><input type="checkbox" data-g="' + E(k) + '"' + (all ? " checked" : "") + "><b>" + E(gL[0].base) + "</b> <small>" + gL.length + T(" lanes", " carrils") + ", " + Object.keys(nG).length + T(" gel", " gel") + (Object.keys(nG).length > 1 ? "s" : "") + "</small></label>" +
        gL.map(function (r) { return '<label class="cmp-chip"><input type="checkbox" data-l="' + E(r.key) + '"' + (SEL.l[r.key] ? " checked" : "") + '><i style="background:' + col(r) + '"></i>' + E(r.tag) + " · " + T("lane ", "carril ") + r.lane + " · " + dilTxt(r) + " · <b>" + (r.mgL > 0 ? F(r.mgL) : E(ZW(r.zone))) + "</b>" + (r.zone !== "ok" ? " †" : "") + "</label>"; }).join("") + "</div>";
    }).join("") + "</div>";
    var sel = pool.filter(function (r) { return SEL.l[r.key]; });
    host._groups = groups;
    if (sel.length < 2) { host.innerHTML = h + '<p class="legend">' + T("Tick at least two lanes of the same sample.", "Marca almenys dos carrils de la mateixa mostra.") + "</p>"; return; }
    var s = seriesOf(sel), names = {}; sel.forEach(function (r) { names[KEY(r.base)] = r.base; });
    var nNames = Object.keys(names).length, v = "";
    if (s.nLoads < 2) v = '<div class="note warn">' + T("All the chosen lanes carry the same amount of sample, so they test repeatability, not linearity. Choose lanes with different dilutions or volumes.", "Tots els carrils triats porten la mateixa quantitat de mostra: proven la repetibilitat, no la linealitat. Tria carrils amb dilucions o volums diferents.") + "</div>";
    else if (s.k < 2) v = '<div class="note warn">' + T("Fewer than two of the chosen lanes are inside the working range, so linearity cannot be judged. Lanes marked † are left out.", "Menys de dos dels carrils triats són dins del rang de treball, i la linealitat no es pot jutjar. Els carrils marcats † queden fora.") + "</div>";
    else {
      var dir = s.trend > 1 ? T("the more diluted lanes read higher", "els carrils més diluïts llegeixen més alt") : T("the more diluted lanes read lower", "els carrils més diluïts llegeixen més baix");
      v = '<div class="note ' + (s.linear ? "" : "warn") + '"><b>' + (s.linear ? T("Linear: ", "Lineal: ") : T("Not linear: ", "No lineal: ")) + "</b>" +
        T("the ", "els ") + s.k + T(" lanes inside the working range spread ", " carrils dins del rang de treball tenen una dispersió de ") + s.spread.toFixed(2) + "× " + (s.linear ? "≤ " : "&gt; ") + s.thr.toFixed(2) + "× " +
        T("(the most the scatter allows for ", "(el màxim que permet la dispersió per a ") + s.k + T(" lanes", " carrils") + (s.nGels > 1 ? T(", on " + s.nGels + " gels", ", en " + s.nGels + " gels") : "") + "). " +
        T("Ratio most diluted to least diluted: ", "Relació més diluït a menys diluït: ") + s.trend.toFixed(2) + "× (" + dir + "). " +
        (s.slope != null ? T("Amount read against amount loaded rises with a slope of ", "La quantitat llegida respecte a la carregada puja amb un pendent de ") + s.slope.toFixed(2) + T(" (1 = proportional).", " (1 = proporcional).") : "") +
        (s.linear ? " " + T("Mean of these lanes: ", "Mitjana d'aquests carrils: ") + "<b>" + F(s.mgL) + " mg/L</b>." : "") + "</div>";
      if (s.nGels > 1) v += '<p class="legend">' + T("Lanes from different gels: the allowed spread uses the total scatter of those gels (lane to lane plus the scale of each gel), the same scatter step 5 uses for samples on different gels. This is wider than the scatter inside one gel.",
                                                         "Carrils de gels diferents: la dispersió permesa fa servir la dispersió total d'aquests gels (entre carrils més l'escala de cada gel), la mateixa que fa servir el pas 5 per a mostres de gels diferents. És més ample que la dispersió dins d'un gel.") + "</p>";
      if (nNames > 1) v += '<p class="legend">' + T("You mixed lanes with different names: ", "Has barrejat carrils amb noms diferents: ") + Object.keys(names).map(function (k) { return "<b>" + E(names[k]) + "</b>"; }).join(", ") + T(". Make sure they hold the same sample.", ". Assegura't que porten la mateixa mostra.") + "</p>";
    }
    /* chart: mg/L (multiplied back) against the amount of sample in the lane, log scales; band = the allowed spread around the mean */
    var pts = sel.filter(function (r) { return r.mgL > 0; });
    var g = "";
    if (pts.length >= 2) {
      var xs = pts.map(function (r) { return r.load; }), ys = []; pts.forEach(function (r) { ys.push(r.lo > 0 ? r.lo : r.mgL, r.hi > 0 ? r.hi : r.mgL); });
      if (s.k >= 2) { ys.push(s.mgL / Math.sqrt(s.thr), s.mgL * Math.sqrt(s.thr)); }
      var x0 = Math.min.apply(null, xs) / 1.5, x1 = Math.max.apply(null, xs) * 1.5, y0 = Math.min.apply(null, ys) * 0.85, y1 = Math.max.apply(null, ys) * 1.15;
      var W = 760, H = 320, P = { l: 70, r: 20, t: 14, b: 46 };
      var X = function (q) { return P.l + (Math.log10(q) - Math.log10(x0)) / (Math.log10(x1) - Math.log10(x0)) * (W - P.l - P.r); };
      var Y = function (q) { return H - P.b - (Math.log10(q) - Math.log10(y0)) / (Math.log10(y1) - Math.log10(y0)) * (H - P.t - P.b); };
      g = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + T("dilution series across gels", "sèrie de dilucions entre gels") + '"' + SVGF + ">";
      if (s.k >= 2) g += '<rect x="' + P.l + '" y="' + Y(s.mgL * Math.sqrt(s.thr)) + '" width="' + (W - P.l - P.r) + '" height="' + (Y(s.mgL / Math.sqrt(s.thr)) - Y(s.mgL * Math.sqrt(s.thr))) + '" fill="' + (s.linear ? "#E8EBFA" : "#FBEFE6") + '"/><line x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + Y(s.mgL) + '" y2="' + Y(s.mgL) + '" stroke="#9DB0F2" stroke-dasharray="5 4"/>';
      logTicks(x0, x1).forEach(function (q) { g += '<line x1="' + X(q) + '" x2="' + X(q) + '" y1="' + P.t + '" y2="' + (H - P.b) + '" stroke="#DDE2E9" opacity=".7"/><text x="' + X(q) + '" y="' + (H - P.b + 15) + '" text-anchor="middle">' + tick(q) + "</text>"; });
      logTicks(y0, y1).forEach(function (q) { g += '<line x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + Y(q) + '" y2="' + Y(q) + '" stroke="#DDE2E9" opacity=".7"/><text x="' + (P.l - 6) + '" y="' + (Y(q) + 4) + '" text-anchor="end">' + tick(q) + "</text>"; });
      g += '<text x="' + ((P.l + W - P.r) / 2) + '" y="' + (H - 8) + '" text-anchor="middle">' + T("µL of original sample in the lane (µL loaded ÷ dilution, log)", "µL de mostra original al carril (µL carregats ÷ dilució, log)") + '</text><text transform="translate(16 ' + ((P.t + H - P.b) / 2) + ') rotate(-90)" text-anchor="middle">mg/L ' + T("multiplied back (log)", "multiplicats (log)") + "</text>";
      pts.forEach(function (r) {
        var c = col(r), x = X(r.load), out = r.zone !== "ok";
        if (r.lo > 0 && r.hi > 0) g += '<line x1="' + x + '" x2="' + x + '" y1="' + Y(r.lo) + '" y2="' + Y(r.hi) + '" stroke="' + c + '" stroke-width="2" opacity=".55"/>';
        g += '<circle cx="' + x + '" cy="' + Y(r.mgL) + '" r="6" fill="' + (out ? "#fff" : c) + '" stroke="' + c + '" stroke-width="2"><title>' + E(r.tag + " · " + T("lane ", "carril ") + r.lane + " · " + r.name + " · " + dilTxt(r) + ": " + F(r.mgL) + " mg/L" + (out ? " (" + ZW(r.zone) + ")" : "")) + "</title></circle>";
      });
      g += "</svg>";
    }
    var gelsShown = []; pts.forEach(function (r) { if (gelsShown.indexOf(r.gel) < 0) gelsShown.push(r.gel); });
    var key = gelsShown.map(function (gl) { var r = pts.filter(function (q) { return q.gel === gl; })[0]; return '<span class="cmp-key"><i style="background:' + col(r) + '"></i>' + E(r.tag) + " " + E(gl.name) + "</span>"; }).join("");
    var t = '<div style="overflow-x:auto"><table class="res cmp-tab"><tr><th class="l">' + T("gel", "gel") + "</th><th>" + T("lane", "carril") + '</th><th class="l">' + T("name", "nom") + "</th><th>" + T("dilution", "dilució") + "</th><th>" + T("µL loaded", "µL carregats") + "</th><th>" + T("µL of sample", "µL de mostra") + "</th><th>" + T("ng read", "ng llegits") + "</th><th>mg/L</th><th>" + T("range 95 %", "interval 95 %") + '</th><th class="l">' + T("zone", "zona") + "</th></tr>";
    sel.slice().sort(function (a, b) { return b.load - a.load; }).forEach(function (r) {
      t += '<tr><td class="l">' + E(r.tag) + "</td><td>" + r.lane + '</td><td class="l">' + E(r.name) + "</td><td>" + dilTxt(r) + "</td><td>" + F(r.ul) + "</td><td>" + F(r.load) + "</td><td>" + (r.ngRead > 0 ? F(r.ngRead) : "n/a") + "</td><td>" + (r.mgL > 0 ? "<b>" + F(r.mgL) + "</b>" : "n/a") + "</td><td>" + (r.lo > 0 ? F(r.lo) + T(" to ", " a ") + F(r.hi) : "") + '</td><td class="l">' + E(ZW(r.zone)) + (r.zone !== "ok" ? " †" : "") + "</td></tr>";
    });
    t += "</table></div>";
    host.innerHTML = h + v + (g ? '<div class="cmp-fig" id="cmpDFig">' + g + '</div><p class="legend">' + key + "<br>" + T("Filled dot = inside the working range (used for the verdict); open dot † = outside it. Vertical bar = 95 % range of that lane. Shaded band = how far apart the lanes may be and still count as linear. If readings are linear the dots lie on a flat line.", "Punt ple = dins del rang de treball (s'usa per al veredicte); punt buit † = fora. Barra vertical = interval del 95 % del carril. Franja ombrejada = com de separats poden estar els carrils i comptar com a lineals. Si la lectura és lineal els punts queden en una línia plana.") + "</p>" : "") + t +
      '<div class="actions"><button type="button" class="btn ghost" data-act="dCsv">' + T("Download this check (CSV)", "Baixa aquesta comprovació (CSV)") + "</button>" + (g ? '<button type="button" class="btn ghost" data-act="dSvg">' + T("Download the plot (SVG)", "Baixa el gràfic (SVG)") + "</button>" : "") + "</div>";
    host._csv = function () {
      var rows = [["gel_file", "gel_tag", "lane", "name", "dilution", "uL_loaded", "uL_of_sample", "ng_read", "mg_per_L", "range95_low", "range95_high", "zone"]];
      sel.forEach(function (r) { rows.push([r.gel.name, r.tag, r.lane, r.name, r.dil, r.ul, +r.load.toPrecision(6), r.ngRead > 0 ? +r.ngRead.toPrecision(6) : "", r.mgL > 0 ? +r.mgL.toPrecision(6) : "", r.lo > 0 ? +r.lo.toPrecision(6) : "", r.hi > 0 ? +r.hi.toPrecision(6) : "", r.zone]); });
      rows.push([]);
      rows.push(["lanes_in_range", "gels", "spread_fold", "allowed_fold", "verdict", "most_over_least_diluted", "slope_read_vs_loaded"]);
      rows.push([s.k, s.nGels, s.spread != null ? s.spread.toFixed(3) : "", s.thr != null ? s.thr.toFixed(3) : "", s.linear == null ? "cannot judge" : s.linear ? "linear" : "not linear", s.trend != null ? s.trend.toFixed(3) : "", s.slope != null ? s.slope.toFixed(3) : ""]);
      return csv(rows);
    };
  }

  /* ------------------------------------------------------------------ 3. standard curves side by side */
  function curvePool(st) {
    var out = [], lib = st.lib || { runs: [] };
    try { if (typeof activeCurve === "function") { var A = activeCurve(); if (A) out.push({ key: "pool", name: T("Recta patró in use", "Recta patró en ús") + " (" + A.nRuns + (A.nRuns > 1 ? T(" control gels averaged)", " gels control fets mitjana)") : T(" control gel)", " gel control)")), kind: T("recta patró", "recta patró"), A: A.A, b: A.b, rangeNg: A.rangeNg, pts: null, date: A.date || "" }); } } catch (e) {}
    (lib.runs || []).forEach(function (r, i) { out.push({ key: "run:" + i + ":" + r.name, name: r.name, kind: T("control gel (saved)", "gel control (desat)"), A: r.A, b: r.b, rangeNg: r.rangeNg, pts: (r.pts || []).map(function (p) { return [p[0], p[1]]; }), date: r.date || "" }); });
    st.gels.forEach(function (g) {
      var S = st.cache[g.id]; if (!S || S.mode === "ERR" || !S.curve) return;
      var pts = (S.L || []).filter(function (r) { return r.type === "control" && r.ng > 0 && r.vol > 0; }).map(function (r) { return [r.ng, r.vol]; });
      out.push({ key: "gel:" + g.id, name: g.name, kind: (g.kind === "control" ? T("control gel", "gel control") : T("sample gel", "gel de mostres")) + T(": curve it used", ": corba que fa servir"), A: S.curve.A, b: S.curve.b, rangeNg: S.curve.rangeNg, pts: pts, date: g.date || "", src: S.curve.source, prov: !!S.curve.provisional });
    });
    return out;
  }
  var fwd = function (c, ng) { return c.A * Math.pow(ng, c.b); }, inv = function (c, v) { return Math.pow(v / c.A, 1 / c.b); };
  function renderCurves(st) {
    var host = d.getElementById("cmpC"); if (!host) return;
    var pool = curvePool(st);
    if (!pool.length) { host.innerHTML = '<p class="empty">' + T("No curve yet. Load a control gel or import a results file.", "Encara no hi ha cap corba. Carrega un gel control o importa un fitxer de resultats.") + "</p>"; return; }
    var col = function (i) { return COL[i % COL.length]; };
    var h = '<div class="cmp-pick">' + pool.map(function (c, i) {
      return '<label class="cmp-chip"><input type="checkbox" data-c="' + E(c.key) + '"' + (SEL.c[c.key] ? " checked" : "") + '><i style="background:' + col(i) + '"></i>' + E(c.name) + " <small>" + E(c.kind) + (c.prov ? T(", provisional", ", provisional") : "") + "</small></label>";
    }).join("") + "</div>";
    var sel = pool.map(function (c, i) { return { c: c, col: col(i) }; }).filter(function (o) { return SEL.c[o.c.key]; });
    if (!sel.length) { host.innerHTML = h + '<p class="legend">' + T("Tick one curve or more.", "Marca una corba o més.") + "</p>"; return; }
    /* overlay, log log: each line drawn solid inside its working range, dotted outside it */
    var xs = [], ys = [];
    sel.forEach(function (o) { var c = o.c; if (c.rangeNg) xs.push(c.rangeNg[0], c.rangeNg[1]); (c.pts || []).forEach(function (p) { xs.push(p[0]); ys.push(p[1]); }); });
    var x0 = Math.min.apply(null, xs) / 1.4, x1 = Math.max.apply(null, xs) * 1.4;
    sel.forEach(function (o) { ys.push(fwd(o.c, x0), fwd(o.c, x1)); });
    var y0 = Math.min.apply(null, ys) / 1.2, y1 = Math.max.apply(null, ys) * 1.2;
    var W = 760, H = 380, P = { l: 74, r: 20, t: 14, b: 46 };
    var X = function (q) { return P.l + (Math.log10(q) - Math.log10(x0)) / (Math.log10(x1) - Math.log10(x0)) * (W - P.l - P.r); };
    var Y = function (q) { return H - P.b - (Math.log10(q) - Math.log10(y0)) / (Math.log10(y1) - Math.log10(y0)) * (H - P.t - P.b); };
    var g = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + T("standard curves overlaid", "rectes patró superposades") + '"' + SVGF + ">";
    logTicks(x0, x1).forEach(function (q) { g += '<line x1="' + X(q) + '" x2="' + X(q) + '" y1="' + P.t + '" y2="' + (H - P.b) + '" stroke="#DDE2E9" opacity=".7"/><text x="' + X(q) + '" y="' + (H - P.b + 15) + '" text-anchor="middle">' + tick(q) + "</text>"; });
    logTicks(y0, y1).forEach(function (q) { g += '<line x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + Y(q) + '" y2="' + Y(q) + '" stroke="#DDE2E9" opacity=".7"/><text x="' + (P.l - 6) + '" y="' + (Y(q) + 4) + '" text-anchor="end">' + tick(q) + "</text>"; });
    g += '<text x="' + ((P.l + W - P.r) / 2) + '" y="' + (H - 8) + '" text-anchor="middle">' + T("ng loaded (log)", "ng carregats (log)") + '</text><text transform="translate(16 ' + ((P.t + H - P.b) / 2) + ') rotate(-90)" text-anchor="middle">' + T("band volume (log)", "volum de banda (log)") + "</text>";
    var MK = ["circle", "square", "diamond", "triangle"];
    sel.forEach(function (o, k) {
      var c = o.c, seg = function (a, b, dash) { var p = ""; for (var i = 0; i <= 24; i++) { var q = a * Math.pow(b / a, i / 24); p += (i ? "L" : "M") + X(q).toFixed(1) + " " + Y(fwd(c, q)).toFixed(1); } return '<path d="' + p + '" fill="none" stroke="' + o.col + '" stroke-width="' + (dash ? 1.4 : 2.4) + '"' + (dash ? ' stroke-dasharray="2 4"' : "") + "/>"; };
      var r0 = c.rangeNg ? c.rangeNg[0] : x0, r1 = c.rangeNg ? c.rangeNg[1] : x1;
      if (r0 > x0) g += seg(x0, r0, true); g += seg(Math.max(r0, x0), Math.min(r1, x1), false); if (r1 < x1) g += seg(r1, x1, true);
      (c.pts || []).forEach(function (p) {
        var x = X(p[0]), y = Y(p[1]), m = MK[k % MK.length], tt = "<title>" + E(c.name) + ": " + F(p[0]) + " ng, " + T("volume ", "volum ") + Math.round(p[1]).toLocaleString("en-US") + "</title>";
        if (m === "circle") g += '<circle cx="' + x + '" cy="' + y + '" r="5" fill="' + o.col + '">' + tt + "</circle>";
        else if (m === "square") g += '<rect x="' + (x - 4.5) + '" y="' + (y - 4.5) + '" width="9" height="9" fill="' + o.col + '">' + tt + "</rect>";
        else if (m === "diamond") g += '<path d="M' + x + " " + (y - 6) + "L" + (x + 6) + " " + y + "L" + x + " " + (y + 6) + "L" + (x - 6) + " " + y + 'Z" fill="' + o.col + '">' + tt + "</path>";
        else g += '<path d="M' + x + " " + (y - 6) + "L" + (x + 6) + " " + (y + 5) + "L" + (x - 6) + " " + (y + 5) + 'Z" fill="' + o.col + '">' + tt + "</path>";
      });
    });
    g += "</svg>";
    var key = sel.map(function (o) { return '<span class="cmp-key"><i style="background:' + o.col + '"></i>' + E(o.c.name) + "</span>"; }).join("");
    var t = '<div style="overflow-x:auto"><table class="res cmp-tab"><tr><th class="l">' + T("curve", "corba") + '</th><th class="l">' + T("what it is", "què és") + "</th><th>A</th><th>b</th><th>" + T("working range (ng)", "rang de treball (ng)") + "</th><th>" + T("control bands", "bandes control") + '</th><th class="l">' + T("date", "data") + "</th></tr>";
    sel.forEach(function (o) { var c = o.c; t += '<tr><td class="l"><i class="cmp-sw" style="background:' + o.col + '"></i>' + E(c.name) + '</td><td class="l">' + E(c.kind) + (c.src ? "<br><small>" + E(c.src) + "</small>" : "") + "</td><td>" + F(c.A, 5) + "</td><td>" + F(c.b, 4) + "</td><td>" + (c.rangeNg ? F(c.rangeNg[0]) + T(" to ", " a ") + F(c.rangeNg[1]) : "") + "</td><td>" + (c.pts ? c.pts.length : T("none shown", "cap")) + '</td><td class="l">' + E(String(c.date).slice(0, 10)) + "</td></tr>"; });
    t += "</table></div>";
    /* the same band read by two curves: how many times the amounts differ, at the edges and middle of the range they share */
    var agree = "";
    if (sel.length >= 2) {
      agree = '<h4 class="cmp-h4">' + T("Would the curves read the same band the same way?", "Les corbes llegirien igual la mateixa banda?") + '</h4><div style="overflow-x:auto"><table class="res cmp-tab"><tr><th class="l">' + T("curve 1", "corba 1") + '</th><th class="l">' + T("curve 2", "corba 2") + "</th><th>" + T("shared range (ng)", "rang compartit (ng)") + "</th><th>" + T("at the low end", "a l'extrem baix") + "</th><th>" + T("in the middle", "al mig") + "</th><th>" + T("at the high end", "a l'extrem alt") + "</th></tr>";
      for (var i = 0; i < sel.length; i++) for (var j = i + 1; j < sel.length; j++) {
        var a = sel[i].c, b = sel[j].c, lo = Math.max(a.rangeNg[0], b.rangeNg[0]), hi = Math.min(a.rangeNg[1], b.rangeNg[1]);
        var r = function (ng) { return inv(b, fwd(a, ng)) / ng; }, f = function (q) { return q.toFixed(2) + "×"; };
        agree += '<tr><td class="l">' + E(a.name) + '</td><td class="l">' + E(b.name) + "</td>" + (hi > lo ? "<td>" + F(lo) + T(" to ", " a ") + F(hi) + "</td><td>" + f(r(lo)) + "</td><td>" + f(r(Math.sqrt(lo * hi))) + "</td><td>" + f(r(hi)) + "</td>" : '<td colspan="4" class="l">' + T("their working ranges do not overlap", "els rangs de treball no se solapen") + "</td>") + "</tr>";
      }
      agree += '</table></div><p class="legend">' + T("For a band that curve 1 reads as a given amount, the number is how many times that amount curve 2 would read. 1.00× = the curves agree. This is a reading aid, not a statistical test.", "Per a una banda que la corba 1 llegeix com una quantitat, el número diu quantes vegades aquesta quantitat llegiria la corba 2. 1,00× = les corbes coincideixen. És una ajuda de lectura, no una prova estadística.") + "</p>";
    }
    /* control bands against one curve chosen as the reference */
    var withPts = sel.filter(function (o) { return o.c.pts && o.c.pts.length; });
    if (!SEL.ref || !sel.some(function (o) { return o.c.key === SEL.ref; })) SEL.ref = sel[0].c.key;
    var ref = sel.filter(function (o) { return o.c.key === SEL.ref; })[0].c, fit = "";
    if (withPts.length) {
      fit = '<h4 class="cmp-h4">' + T("Control bands against one curve", "Bandes control respecte a una corba") + '</h4><label class="legend">' + T("Reference curve: ", "Corba de referència: ") + '<select id="cmpRef">' + sel.map(function (o) { return '<option value="' + E(o.c.key) + '"' + (o.c.key === SEL.ref ? " selected" : "") + ">" + E(o.c.name) + "</option>"; }).join("") + "</select></label>" +
        '<div style="overflow-x:auto"><table class="res cmp-tab"><tr><th class="l">' + T("bands of", "bandes de") + "</th><th>ng</th><th>" + T("volume", "volum") + "</th><th>" + T("the reference predicts", "la referència prediu") + "</th><th>" + T("measured ÷ predicted", "mesurat ÷ predit") + '</th><th class="l">' + T("inside its range?", "dins del seu rang?") + "</th></tr>";
      withPts.forEach(function (o) { o.c.pts.slice().sort(function (p, q) { return p[0] - q[0]; }).forEach(function (p) {
        var pr = fwd(ref, p[0]), inR = p[0] >= ref.rangeNg[0] * 0.999 && p[0] <= ref.rangeNg[1] * 1.001;
        fit += '<tr><td class="l"><i class="cmp-sw" style="background:' + o.col + '"></i>' + E(o.c.name) + "</td><td>" + F(p[0]) + "</td><td>" + Math.round(p[1]).toLocaleString("en-US") + "</td><td>" + Math.round(pr).toLocaleString("en-US") + "</td><td><b>" + (p[1] / pr).toFixed(2) + '</b></td><td class="l">' + (inR ? T("yes", "sí") : T("no, outside", "no, fora")) + "</td></tr>";
      }); });
      fit += '</table></div><p class="legend">' + T("1.00 = the band sits exactly on the reference line. A curve compared with itself shows how well its own bands fit it.", "1,00 = la banda queda just sobre la recta de referència. Una corba comparada amb ella mateixa mostra com d'ajustades estan les seves bandes.") + "</p>";
    }
    host.innerHTML = h + '<div class="cmp-fig" id="cmpCFig">' + g + '</div><p class="legend">' + key + "<br>" + T("Solid line = inside the working range of that curve; dotted = outside it (extrapolation). Marks = the control bands each curve was fitted on (a curve that is an average of several gels has no marks of its own).", "Línia contínua = dins del rang de treball de la corba; puntejada = fora (extrapolació). Marques = les bandes control amb què es va ajustar cada corba (una corba que és mitjana de diversos gels no té marques pròpies).") + "</p>" + t + agree + fit +
      '<div class="actions"><button type="button" class="btn ghost" data-act="cCsv">' + T("Download these curves (CSV)", "Baixa aquestes corbes (CSV)") + '</button><button type="button" class="btn ghost" data-act="cSvg">' + T("Download the plot (SVG)", "Baixa el gràfic (SVG)") + "</button></div>";
    host._csv = function () {
      var rows = [["curve", "what_it_is", "A", "b", "range_low_ng", "range_high_ng", "date"]];
      sel.forEach(function (o) { var c = o.c; rows.push([c.name, c.kind, c.A, c.b, c.rangeNg ? c.rangeNg[0] : "", c.rangeNg ? c.rangeNg[1] : "", c.date]); });
      rows.push([]); rows.push(["curve", "ng", "band_volume"]);
      sel.forEach(function (o) { (o.c.pts || []).forEach(function (p) { rows.push([o.c.name, p[0], p[1]]); }); });
      return csv(rows);
    };
  }

  /* ------------------------------------------------------------------ wiring */
  var busy = false;
  function render() {
    if (busy) return; busy = true;
    try {
      var st = window.sessState();
      renderSamples(st); renderDil(st); renderCurves(st);
    } catch (e) { if (window.console) console.warn("compare panel:", e); }
    finally { busy = false; }
  }
  sec.addEventListener("change", function (e) {
    var t = e.target, ds = t.dataset;
    if (ds.s != null) { var st = window.sessState(), it = st.global && st.global.items[+ds.s]; if (it) SEL.s[itemKey(it)] = t.checked; }
    else if (ds.l != null) SEL.l[ds.l] = t.checked;
    else if (ds.g != null) { var gr = (d.getElementById("cmpD")._groups || {})[ds.g] || []; gr.forEach(function (r) { SEL.l[r.key] = t.checked; }); }
    else if (ds.c != null) SEL.c[ds.c] = t.checked;
    else if (t.id === "cmpRef") SEL.ref = t.value;
    render();
  });
  sec.addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]"); if (!b) return;
    var a = b.dataset.act, st;
    if (a === "sAll" || a === "sNone" || a === "sTag") {
      st = window.sessState(); (st.global ? st.global.items : []).forEach(function (it) { SEL.s[itemKey(it)] = a === "sAll" || (a === "sTag" && it.tag === b.dataset.tag); }); render();
    } else if (a === "dNone") { SEL.l = {}; render(); }
    else if (a === "sCsv" || a === "dCsv" || a === "cCsv") { var host = d.getElementById(a === "sCsv" ? "cmpS" : a === "dCsv" ? "cmpD" : "cmpC"); if (host && host._csv) save(a === "sCsv" ? "compare_samples.csv" : a === "dCsv" ? "dilution_linearity.csv" : "standard_curves.csv", host._csv()); }
    else if (a === "sSvg") svgSave(d.getElementById("cmpSFig"), "compare_samples.svg");
    else if (a === "dSvg") svgSave(d.getElementById("cmpDFig"), "dilution_linearity.svg");
    else if (a === "cSvg") svgSave(d.getElementById("cmpCFig"), "standard_curves.svg");
  });
  /* redraw whenever step 5 redraws (that happens after every analysis) and when the language changes */
  var gw = d.getElementById("globalWrap"), tm = null, soon = function () { clearTimeout(tm); tm = setTimeout(render, 60); };
  if (gw && window.MutationObserver) new MutationObserver(soon).observe(gw, { childList: true });
  if (window.MutationObserver) new MutationObserver(function () { frame(); render(); }).observe(d.documentElement, { attributes: true, attributeFilter: ["lang"] });
  frame(); render();
  window.cmpState = function () { return { sel: SEL }; };   /* for testing */
})();
