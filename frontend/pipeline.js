"use strict";
// The live RAG architecture diagram shown beside the chat (design draft).
// Two lanes, both left to right: "before you ask" (sources -> chunks -> embeddings -> pgvector)
// and "when you ask" (query -> embed -> search -> model -> output -> evals).
// It is a picture of the design, not live data: nothing here comes from a real request or from other users.
(function () {
  var NS = "http://www.w3.org/2000/svg";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var host, svg, timers = [], busy = false, running = false, queryText = "";
  var IDLE = ["Can I work on F-1 after I graduate?", "How much money do I need to show?", "Does OPT need an employer?"];
  var idleIdx = 0;

  function $(id) { return svg.querySelector("#" + id); }
  function el(tag, attrs, text) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  }
  function hash(str) { var h = 7; for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0; return h; }
  function rnd(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function shade(w) { var a = [233, 242, 252], b = [23, 105, 209]; return 'rgb(' + a.map(function (x, i) { return Math.round(x + (b[i] - x) * w); }).join(',') + ')'; }
  function fmt(v) { return (v < 0 ? "−" : "") + Math.abs(v).toFixed(2); }

  function build() {
    var h = '<svg viewBox="0 0 1000 575" role="img" aria-label="How DISHAA answers: official sources are split into chunks, turned into number vectors and stored in a pgvector database. Your question is turned into numbers, matched against the database, and a language model writes a cited answer that is checked by evals.">' +
      '<defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M1 1L9 5L1 9z" fill="#0b2a4a"/></marker></defs>' +
      '<text class="lane" x="20" y="30">BEFORE YOU ASK · BUILD THE KNOWLEDGE BASE</text>' +
      '<text class="lane" x="20" y="312">WHEN YOU ASK · ANSWER WITH CITATIONS</text>';
    function box(id, x, y, w, hgt, title, sub, dashed) {
      return '<g class="bx" id="' + id + '"><rect class="frame" x="' + x + '" y="' + y + '" width="' + w + '" height="' + hgt + '" rx="12"' + (dashed ? ' stroke-dasharray="6 5"' : "") + '/>' +
        '<text class="bt" x="' + (x + 12) + '" y="' + (y + 26) + '">' + title + '</text>' +
        '<text class="bs" x="' + (x + 12) + '" y="' + (y + 44) + '">' + sub + '</text></g>';
    }
    function arrow(id, d, both) { return '<path class="ar" id="' + id + '" d="' + d + '" marker-end="url(#ah)"' + (both ? ' marker-start="url(#ah)"' : "") + '/>'; }

    // ----- lane A: ingestion -----
    var AY = 50, AH = 200;
    h += box("bA1", 20, AY, 140, AH, "Sources", "official pages") +
         box("bA2", 188, AY, 140, AH, "Chunks", "split by heading") +
         box("bA3", 356, AY, 140, AH, "Embeddings", "text to numbers") +
         box("bA4", 524, AY, 140, AH, "pgvector", "vector database");
    h += arrow("aA1", "M160 150H186") + arrow("aA2", "M328 150H354") + arrow("aA3", "M496 150H522");
    // sources: three document cards
    [["USCIS", 114], ["ICE", 152], ["University", 190]].forEach(function (s) {
      h += '<rect x="36" y="' + s[1] + '" width="108" height="30" rx="6" fill="#fff" stroke="#0b2a4a" stroke-width="1.2"/><text class="sm" x="46" y="' + (s[1] + 20) + '">' + s[0] + '</text><path d="M118 ' + (s[1] + 10) + 'h18M118 ' + (s[1] + 18) + 'h12" stroke="#0b2a4a" stroke-width="1.2"/>';
    });
    // chunks: a page cut into four chunks, one highlighted at a time
    h += '<rect x="206" y="112" width="104" height="128" rx="6" fill="#fff" stroke="#0b2a4a" stroke-width="1.2"/>';
    for (var i = 0; i < 4; i++) {
      h += '<g class="chunk" id="ch' + i + '"><rect x="214" y="' + (120 + i * 29) + '" width="88" height="23" rx="4"/><path d="M222 ' + (128 + i * 29) + 'h58M222 ' + (134 + i * 29) + 'h40"/></g>';
    }
    // embeddings: eight numbers with bars
    for (var r = 0; r < 7; r++) {
      h += '<text class="num" id="en' + r + '" x="372" y="' + (126 + r * 15.5) + '">0.00</text><rect class="bar" id="eb' + r + '" x="420" y="' + (118 + r * 15.5) + '" width="10" height="8" rx="2"/>';
    }
    h += '<text class="sm" x="372" y="238" fill="#4f6b8a">1,024 numbers</text>';
    // pgvector: a cylinder full of points
    h += '<path d="M539 122V228C539 238 566 244 594 244S649 238 649 228V122" fill="#fff" stroke="#0b2a4a" stroke-width="1.5"/><ellipse cx="594" cy="122" rx="55" ry="12" fill="#fff" stroke="#0b2a4a" stroke-width="1.5"/>';
    var rr = rnd(42);
    for (var d = 0; d < 28; d++) {
      h += '<circle class="pt" id="pt' + d + '" cx="' + (552 + rr() * 84).toFixed(1) + '" cy="' + (132 + rr() * 96).toFixed(1) + '" r="2.6"/>';
    }
    h += '<text class="sm" x="544" y="262" fill="#4f6b8a" style="display:none">points</text>';
    // freshness note
    h += '<rect x="692" y="50" width="308" height="200" rx="12" fill="none" stroke="#0b2a4a" stroke-width="1.2" stroke-dasharray="3 5" opacity="0.7"/>' +
      '<text class="bt" x="708" y="76">Freshness job</text>' +
      '<text class="bs" x="708" y="100">re-fetch each source on a schedule</text>' +
      '<text class="bs" x="708" y="120">spot a changed page (content hash)</text>' +
      '<text class="bs" x="708" y="140">human review, then re-embed</text>' +
      '<text class="bs" x="708" y="160">run the evals before it goes live</text>' +
      '<g transform="translate(92,0)"><path d="M860 200a26 26 0 1 1 8 -19" fill="none" stroke="#0b2a4a" stroke-width="1.5"/><path d="M872 172l-4 9 -9 -3" fill="none" stroke="#0b2a4a" stroke-width="1.5"/></g>';

    // ----- lane B: answering -----
    var BY = 330, BH = 210, bx = [20, 188, 356, 524, 692, 860];
    h += box("bB1", bx[0], BY, 140, BH, "Query", "what you type") +
         box("bB2", bx[1], BY, 140, BH, "Embed", "words to numbers") +
         box("bB3", bx[2], BY, 140, BH, "Search", "nearest chunks") +
         box("bB4", bx[3], BY, 140, BH, "Model", "reads and writes") +
         box("bB5", bx[4], BY, 140, BH, "Output", "answer + citations") +
         box("bB6", bx[5], BY, 140, BH, "Evals", "before release", true);
    for (var a = 0; a < 5; a++) h += arrow("aB" + (a + 1), "M" + (bx[a] + 140) + " 435H" + (bx[a + 1] - 2));
    h += arrow("aBD", "M426 328V284H590V252", true);
    // query text lines
    for (var q = 0; q < 4; q++) h += '<text class="qt" id="qt' + q + '" x="34" y="' + (410 + q * 22) + '"></text>';
    h += '<rect class="caret" id="caret" x="34" y="498" width="8" height="2"/>';
    // tokens
    for (var t = 0; t < 4; t++) {
      var cx = 198 + (t % 2) * 64, cy = 394 + Math.floor(t / 2) * 26;
      h += '<g class="tok" id="tk' + t + '"><rect x="' + cx + '" y="' + cy + '" width="58" height="21" rx="5"/><text x="' + (cx + 29) + '" y="' + (cy + 15) + '" text-anchor="middle"></text></g>';
    }
    for (var v = 0; v < 4; v++) {
      h += '<text class="num" id="vn' + v + '" x="200" y="' + (472 + v * 15) + '"></text><rect class="bar" id="vb' + v + '" x="262" y="' + (464 + v * 15) + '" width="0" height="8" rx="2"/>';
    }
    // search results
    var names = ["USCIS · F-1", "ICE · OPT", "University"];
    for (var s = 0; s < 3; s++) {
      h += '<g class="res" id="rs' + s + '"><rect x="366" y="' + (394 + s * 42) + '" width="120" height="36" rx="6"/><text class="sm" x="374" y="' + (410 + s * 42) + '">' + names[s] + '</text><text class="num" id="rsn' + s + '" x="374" y="' + (424 + s * 42) + '"></text></g>';
    }
    h += '<text class="sm" x="368" y="526" fill="#4f6b8a">top 3 by similarity</text>';
    // attention-style matrix
    for (var m = 0; m < 36; m++) {
      h += '<rect class="cell" id="mc' + m + '" x="' + (546 + (m % 6) * 16.5) + '" y="' + (400 + Math.floor(m / 6) * 16.5) + '" width="14" height="14" rx="2"/>';
    }
    h += '<text class="sm" x="530" y="516" fill="#4f6b8a">reads 3 chunks</text>';
    // output lines
    var ow = [100, 108, 96, 70];
    for (var o = 0; o < 4; o++) h += '<rect class="ol" id="ol' + o + '" x="704" y="' + (402 + o * 20) + '" width="0" height="9" rx="4" data-w="' + ow[o] + '"/>';
    h += '<g class="cite" id="ct0"><rect x="704" y="492" width="30" height="20" rx="5"/><text x="719" y="506" text-anchor="middle">[1]</text></g><g class="cite" id="ct1"><rect x="740" y="492" width="30" height="20" rx="5"/><text x="755" y="506" text-anchor="middle">[2]</text></g>';
    // evals
    var ev = ["Cited", "Exceptions", "In scope"];
    for (var e = 0; e < 3; e++) {
      h += '<g class="chk" id="ck' + e + '"><rect x="874" y="' + (398 + e * 34) + '" width="18" height="18" rx="4"/><path d="M878 ' + (407 + e * 34) + 'l4 4 7 -8"/><text class="sm" x="898" y="' + (411 + e * 34) + '">' + ev[e] + '</text><text class="sm" x="874" y="' + (432 + e * 34 - 2) + '" style="display:none"></text></g>';
    }
    h += '</svg>';
    host.innerHTML = h;
    svg = host.querySelector("svg");
  }

  // ---------- small helpers for the animation ----------
  function setOn(id, on) { var g = $(id); if (g) g.classList.toggle("on", !!on); }
  function setAr(id, on) { var g = $(id); if (g) g.classList.toggle("on", !!on); }
  function randVec(seed, n) { var r = rnd(seed), out = []; for (var i = 0; i < n; i++) out.push(r() * 2 - 1); return out; }

  // ----- lane A loop (always running, same speed) -----
  var aStep = 0;
  function laneA() {
    ["bA1", "bA2", "bA3", "bA4"].forEach(function (id, i) { setOn(id, i === aStep); });
    ["aA1", "aA2", "aA3"].forEach(function (id, i) { setAr(id, i === aStep - 1); });
    var c = (aStep + Math.floor(Math.random() * 3)) % 4;
    for (var i = 0; i < 4; i++) $("ch" + i).classList.toggle("hl", aStep >= 1 && i === c);
    if (aStep >= 2) {
      var v = randVec(hash("a" + c + Date.now()), 7);
      for (var k = 0; k < 7; k++) { $("en" + k).textContent = fmt(v[k]); $("eb" + k).setAttribute("width", (6 + Math.abs(v[k]) * 62).toFixed(1)); }
    }
    if (aStep === 3) {
      for (var p = 0; p < 28; p++) $("pt" + p).classList.remove("hi");
      for (var j = 0; j < 4; j++) $("pt" + Math.floor(Math.random() * 28)).classList.add("hi");
    }
    aStep = (aStep + 1) % 5;
    if (aStep === 4) aStep = 0;
  }

  // ----- lane B loop (faster while a question is being answered) -----
  var bStep = 0;
  function dur(kind) { return busy ? (kind === "type" ? 1300 : 750) : (kind === "type" ? 2800 : 1800); }
  function resetB() {
    for (var q = 0; q < 4; q++) $("qt" + q).textContent = "";
    for (var t = 0; t < 4; t++) { $("tk" + t).classList.remove("show"); }
    for (var v = 0; v < 4; v++) { $("vn" + v).textContent = ""; $("vb" + v).setAttribute("width", 0); }
    for (var s = 0; s < 3; s++) { $("rs" + s).classList.remove("show"); $("rsn" + s).textContent = ""; }
    for (var o = 0; o < 4; o++) $("ol" + o).setAttribute("width", 0);
    $("ct0").classList.remove("show"); $("ct1").classList.remove("show");
    for (var e = 0; e < 3; e++) $("ck" + e).classList.remove("show");
    for (var p = 0; p < 28; p++) $("pt" + p).classList.remove("top");
  }
  function currentText() {
    if (busy && queryText) return queryText;
    return IDLE[idleIdx % IDLE.length];
  }
  function wrap(text) {
    var words = text.split(/\s+/), lines = [""], i = 0;
    words.forEach(function (w) {
      if ((lines[i] + " " + w).trim().length > 15 && lines[i]) { if (i < 3) { lines.push(w); i++; } else lines[i] = (lines[i] + " " + w).trim(); }
      else lines[i] = (lines[i] + " " + w).trim();
    });
    return lines.slice(0, 4).map(function (l) { return l.length > 17 ? l.slice(0, 16) + "…" : l; });
  }
  function stepB(i, instant) {
    var ids = ["bB1", "bB2", "bB3", "bB4", "bB5", "bB6"];
    ids.forEach(function (id, k) { setOn(id, k === i); });
    for (var a = 1; a <= 5; a++) setAr("aB" + a, a === i);
    setAr("aBD", i === 2);
    var text = currentText(), lines = wrap(text), words = text.replace(/[?.,]/g, "").split(/\s+/).slice(0, 4);
    var seed = hash(text);
    if (i === 0) {
      resetB();
      var full = lines.join("\n"), n = 0, total = text.length, per = instant ? 0 : dur("type") / Math.max(total, 1);
      var typeNext = function () {
        n++;
        var shown = text.slice(0, n), ls = wrap(shown);
        for (var q = 0; q < 4; q++) $("qt" + q).textContent = ls[q] || "";
        var last = ls.length - 1;
        $("caret").setAttribute("x", 34 + Math.min((ls[last] || "").length, 16) * 7.6);
        $("caret").setAttribute("y", 414 + last * 22);
        if (n < total) later(typeNext, per);
      };
      if (instant) { for (var q = 0; q < 4; q++) $("qt" + q).textContent = lines[q] || ""; $("caret").setAttribute("y", 414 + (lines.length - 1) * 22); }
      else typeNext();
    }
    if (i >= 1) { for (var q2 = 0; q2 < 4; q2++) $("qt" + q2).textContent = lines[q2] || ""; $("caret").setAttribute("y", -20); }
    if (i === 1) {
      for (var t = 0; t < 4; t++) {
        (function (t) {
          var g = $("tk" + t), w = words[t];
          if (!w) { g.classList.remove("show"); return; }
          var tx = g.querySelector("text");
          tx.textContent = w.length > 7 ? w.slice(0, 6) + "…" : w;
          later(function () { g.classList.add("show"); }, instant ? 0 : t * 90);
          later(function () { tx.textContent = String(1000 + (hash(w) % 9000)); }, instant ? 0 : dur("step") * 0.45 + t * 60);
        })(t);
      }
      var vec = randVec(seed, 4);
      for (var v = 0; v < 4; v++) {
        (function (v) {
          later(function () { $("vn" + v).textContent = fmt(vec[v]); $("vb" + v).setAttribute("width", (8 + Math.abs(vec[v]) * 44).toFixed(1)); }, instant ? 0 : dur("step") * 0.55 + v * 80);
        })(v);
      }
    }
    if (i >= 2 && i !== 1) {
      for (var t2 = 0; t2 < 4; t2++) { var gg = $("tk" + t2); if (words[t2]) { gg.classList.add("show"); gg.querySelector("text").textContent = String(1000 + (hash(words[t2]) % 9000)); } }
      var vec2 = randVec(seed, 4);
      for (var v2 = 0; v2 < 4; v2++) { $("vn" + v2).textContent = fmt(vec2[v2]); $("vb" + v2).setAttribute("width", (8 + Math.abs(vec2[v2]) * 44).toFixed(1)); }
    }
    if (i === 2) {
      for (var p = 0; p < 28; p++) $("pt" + p).classList.remove("top");
      var r = rnd(seed);
      for (var k = 0; k < 3; k++) $("pt" + Math.floor(r() * 28)).classList.add("top");
      for (var s = 0; s < 3; s++) {
        (function (s) { later(function () { $("rs" + s).classList.add("show"); $("rsn" + s).textContent = (0.93 - s * 0.06).toFixed(2) + " match"; }, instant ? 0 : 250 + s * 180); })(s);
      }
    }
    if (i >= 3) { for (var s2 = 0; s2 < 3; s2++) { $("rs" + s2).classList.add("show"); $("rsn" + s2).textContent = (0.93 - s2 * 0.06).toFixed(2) + " match"; } }
    if (i === 3) {
      var tick = function () {
        for (var m = 0; m < 36; m++) { $("mc" + m).style.fill = shade(Math.random() * Math.random()); }
      };
      tick();
      if (!instant) { var n2 = 0; var loop = function () { tick(); if (++n2 < dur("step") / 180) later(loop, 180); }; later(loop, 180); }
    }
    if (i === 4) {
      for (var o = 0; o < 4; o++) {
        (function (o) { var w = +$("ol" + o).getAttribute("data-w"); later(function () { $("ol" + o).setAttribute("width", w); }, instant ? 0 : o * 160); })(o);
      }
      later(function () { $("ct0").classList.add("show"); $("ct1").classList.add("show"); }, instant ? 0 : 650);
    }
    if (i === 5) {
      for (var o2 = 0; o2 < 4; o2++) $("ol" + o2).setAttribute("width", $("ol" + o2).getAttribute("data-w"));
      $("ct0").classList.add("show"); $("ct1").classList.add("show");
      for (var e = 0; e < 3; e++) { (function (e) { later(function () { $("ck" + e).classList.add("show"); }, instant ? 0 : e * 220); })(e); }
    }
  }
  function loopB() {
    if (!running) return;
    if (bStep === 0 && !busy) idleIdx++;
    stepB(bStep, false);
    var wait = bStep === 0 ? dur("type") + 300 : dur("step");
    var wasLast = bStep === 5;
    bStep = (bStep + 1) % 6;
    later(loopB, wasLast ? wait + 900 : wait);
  }

  function finalState() {
    laneAStatic();
    stepB(5, true); stepB(4, true); stepB(3, true); stepB(2, true); stepB(1, true);
    clearTimers();
    // settle on the finished picture: nothing highlighted
    ["bA1", "bA2", "bA3", "bA4", "bB1", "bB2", "bB3", "bB4", "bB5", "bB6"].forEach(function (id) { setOn(id, false); });
    document.querySelectorAll("#diagram .ar").forEach(function (a) { a.classList.remove("on"); });
    stepBFinishedStatic();
  }
  function stepBFinishedStatic() {
    var text = IDLE[0], lines = wrap(text), seed = hash(text);
    for (var q = 0; q < 4; q++) $("qt" + q).textContent = lines[q] || "";
    $("caret").setAttribute("y", -20);
    var words = text.replace(/[?.,]/g, "").split(/\s+/).slice(0, 4);
    for (var t = 0; t < 4; t++) { var g = $("tk" + t); g.classList.add("show"); g.querySelector("text").textContent = String(1000 + (hash(words[t]) % 9000)); }
    var vec = randVec(seed, 4);
    for (var v = 0; v < 4; v++) { $("vn" + v).textContent = fmt(vec[v]); $("vb" + v).setAttribute("width", 8 + Math.abs(vec[v]) * 44); }
    for (var s = 0; s < 3; s++) { $("rs" + s).classList.add("show"); $("rsn" + s).textContent = (0.93 - s * 0.06).toFixed(2) + " match"; }
    for (var m = 0; m < 36; m++) { $("mc" + m).style.fill = shade(Math.random() * Math.random()); }
    for (var o = 0; o < 4; o++) $("ol" + o).setAttribute("width", $("ol" + o).getAttribute("data-w"));
    $("ct0").classList.add("show"); $("ct1").classList.add("show");
    for (var e = 0; e < 3; e++) $("ck" + e).classList.add("show");
  }
  function laneAStatic() {
    for (var i = 0; i < 4; i++) $("ch" + i).classList.toggle("hl", i === 1);
    var v = randVec(5, 7);
    for (var k = 0; k < 7; k++) { $("en" + k).textContent = fmt(v[k]); $("eb" + k).setAttribute("width", 6 + Math.abs(v[k]) * 62); }
    for (var j = 0; j < 4; j++) $("pt" + (j * 6 + 2)).classList.add("hi");
  }

  var aTimer;
  window.DishaaPipeline = {
    init: function (container) {
      host = container;
      if (!svg) build();
      if (reduced) finalState();
    },
    start: function () {
      if (!svg || running || reduced) return;
      running = true; bStep = 0; aStep = 0;
      laneA(); aTimer = setInterval(laneA, 1500);
      loopB();
    },
    stop: function () { running = false; clearInterval(aTimer); clearTimers(); },
    setBusy: function (b, text) {
      busy = b;
      if (text) queryText = text;
      if (b && running) { clearTimers(); bStep = 0; loopB(); }
    }
  };
})();
