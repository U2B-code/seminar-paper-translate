(function () {
  "use strict";
  var P = window.PAPER, R = window.REGIONS || {};
  var PW = P.w, PH = P.h;
  var doc = document.getElementById("doc");
  var pop = document.getElementById("pop");
  // token record fields
  var X0 = 0, Y0 = 1, X1 = 2, Y1 = 3, BASE = 4, SZ = 5, F = 6, TXT = 7, ENT = 8, SEN = 9, UNI = 10, PHR = 11, KEY = 12, LEM = 13;

  var FONT = {
    r: "", b: "700 ", i: "italic ", bi: "italic 700 ", m: "italic ", tt: ""
  };
  var serif = getComputedStyle(document.documentElement).getPropertyValue("--serif").trim() || "serif";
  var mono = '"Latin Modern Mono", "Courier New", monospace';

  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  // ---- baseline offset of the serif font (line-height:1): distance from box top to baseline, in em
  function baselineEm(fontCss) {
    var d = document.createElement("div");
    d.style.cssText = "position:absolute;left:0;top:0;visibility:hidden;white-space:nowrap;font:" + fontCss + " 100px/1 " + serif;
    d.innerHTML = 'Hxg<span style="display:inline-block;width:1px;height:0;vertical-align:baseline"></span>';
    document.body.appendChild(d);
    var m = d.lastChild.getBoundingClientRect().top - d.getBoundingClientRect().top;
    document.body.removeChild(d);
    m = m / 100;
    return m > 0.5 && m < 1.2 ? m : 0.84;
  }

  // ---- measure text widths with canvas (to fit each word to its PDF width)
  var cv = document.createElement("canvas").getContext("2d");
  function measure(t, f, sz) {
    cv.font = FONT[f] + sz + "px " + (f === "tt" ? mono : serif);
    return cv.measureText(t).width;
  }

  // ---- lookup tables built while rendering
  var sentEls = [], phrEls = [], unitTsEls = {}, tokEl = [];
  var ctxEntry = P.gloss.map(function (e) { return !!e.alt; });

  function render() {
    var bEm = baselineEm("");
    var frag = document.createDocumentFragment();
    for (var p = 0; p < P.n; p++) {
      var sheet = document.createElement("section");
      sheet.className = "sheet";
      sheet.setAttribute("aria-label", "หน้า " + (p + 1));
      var page = document.createElement("div");
      page.className = "page";
      var img = document.createElement("img");
      img.className = "bg"; img.alt = ""; img.decoding = "async"; img.loading = p < 2 ? "eager" : "lazy";
      img.src = "pages/p" + String(p + 1).padStart(2, "0") + ".png";
      page.appendChild(img);

      var en = document.createElement("div");
      en.className = "en-layer";
      var html = [];
      var toks = P.pages[p];
      for (var j = 0; j < toks.length; j++) {
        var t = toks[j];
        var sz = t[SZ], w = t[X1] - t[X0];
        var big = t[TXT] === "∑"; // display-size summation sign: size it from its bbox
        if (big) sz = (t[Y1] - t[Y0]) * 0.95;
        var mw = measure(t[TXT], t[F], sz);
        var k = mw > 0 ? w / mw : 1;
        if (!(k > 0.55 && k < 1.8)) k = 1;
        var top = big ? t[Y0] - sz * 0.16 : t[BASE] - bEm * sz;
        var u = P.units[t[UNI]];
        var cls = "w " + t[F] + (u && u.th != null ? " tu" : "") + (t[ENT] >= 0 && ctxEntry[t[ENT]] ? " cx" : "");
        for (var q = 0; q < t[PHR].length; q++) if (ctxEntry[P.phr[t[PHR][q]]]) { cls += " cx"; break; }
        html.push('<span class="' + cls + '" data-p="' + p + '" data-j="' + j + '" style="left:' + t[X0].toFixed(2) +
          'px;top:' + top.toFixed(2) + 'px;font-size:' + sz + 'px;transform:scaleX(' + k.toFixed(4) + ')">' + esc(t[TXT]) + "</span>");
      }
      en.innerHTML = html.join("");
      page.appendChild(en);

      var th = document.createElement("div");
      th.className = "th-layer";
      page.appendChild(th);
      var ov = document.createElement("div");
      ov.className = "ov-layer";
      page.appendChild(ov);

      var no = document.createElement("div");
      no.className = "pno"; no.textContent = "หน้า " + (p + 1) + " / " + P.n;
      sheet.appendChild(no);
      sheet.appendChild(page);
      frag.appendChild(sheet);
    }
    doc.appendChild(frag);

    // index elements
    var all = doc.querySelectorAll(".w");
    for (var a = 0; a < all.length; a++) {
      var el = all[a], pp = +el.dataset.p, jj = +el.dataset.j, rec = P.pages[pp][jj];
      (tokEl[pp] || (tokEl[pp] = []))[jj] = el;
      if (rec[SEN] >= 0) (sentEls[rec[SEN]] || (sentEls[rec[SEN]] = [])).push(el);
      for (var z = 0; z < rec[PHR].length; z++) (phrEls[rec[PHR][z]] || (phrEls[rec[PHR][z]] = [])).push(el);
    }
    buildThai();
    buildRegions();
    layout();
  }

  // ---- Thai layer
  function buildThai() {
    var layers = doc.querySelectorAll(".th-layer");
    P.units.forEach(function (u, ui) {
      if (u.th == null) return;
      var d = document.createElement("div");
      var isHead = u.f === "b" || u.f === "bi";
      d.className = "u" + (isHead && u.k !== "cap" ? " head" : "") + (u.k === "cap" ? " cap" : "");
      var b = u.b;
      d.style.left = b[0] + "px"; d.style.top = (b[1] - 0.5) + "px";
      d.style.width = (b[2] - b[0]) + "px"; d.style.height = (b[3] - b[1] + 1.5) + "px";
      d.dataset.sz = u.sz;
      if (u.th === "…") {
        d.innerHTML = '<span class="frag">…</span>';
      } else {
        d.innerHTML = u.o.map(function (si) {
          var s = P.sents[si];
          if (!s.th) return "";
          var t = esc(s.th);
          if (s.k === "head" && /^(Fig|Table)/.test(s.en)) t = '<span class="lab">' + t + "</span>";
          return '<span class="ts" data-s="' + si + '">' + t + "</span>";
        }).join(" ");
        unitTsEls[ui] = d.querySelectorAll(".ts");
      }
      layers[u.p].appendChild(d);
    });
  }

  var thaiFitted = false;
  function fitThai() {
    var boxes = doc.querySelectorAll(".u");
    for (var i = 0; i < boxes.length; i++) {
      var d = boxes[i], base = +d.dataset.sz, fs = base * 0.98;
      var head = d.classList.contains("head");
      d.style.fontSize = fs + "px";
      if (head) {
        // single-line headings: shrink until it fits the width (allow 15% overflow)
        var maxW = d.clientWidth * 1.15;
        while (d.scrollWidth > maxW && fs > base * 0.5) { fs -= 0.25; d.style.fontSize = fs + "px"; }
        continue;
      }
      var guard = 0;
      while (d.scrollHeight > d.clientHeight + 0.5 && fs > base * 0.42 && guard++ < 200) {
        fs -= 0.2; d.style.fontSize = fs + "px";
        d.style.lineHeight = fs < base * 0.75 ? "1.22" : "1.32";
      }
    }
    thaiFitted = true;
  }

  // ---- overlays for image-only content and figure badges
  function buildRegions() {
    var ovs = doc.querySelectorAll(".ov-layer");
    (R.figures || []).forEach(function (f, fi) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "badge"; b.textContent = "อธิบาย";
      b.style.left = (f.r[2] - 2) + "px"; b.style.top = (f.r[1] + 2) + "px";
      b.dataset.fig = fi;
      b.setAttribute("aria-label", "อธิบาย " + f.title);
      ovs[f.p].appendChild(b);
    });
    function rows(spec, kind) {
      if (!spec) return;
      var list = spec.rows || spec.lines;
      list.forEach(function (r, ri) {
        var d = document.createElement("div");
        d.className = "rg"; d.dataset.kind = kind; d.dataset.i = ri;
        d.style.left = spec.x0 + "px"; d.style.width = (spec.x1 - spec.x0) + "px";
        d.style.top = (r[0] - 0.8) + "px"; d.style.height = (r[1] - r[0] + 1.6) + "px";
        ovs[spec.p].appendChild(d);
      });
    }
    rows(R.table1, "table1");
    rows(R.fig3, "fig3");
  }

  // ---- scale pages to the available width
  function layout() {
    var sheets = doc.querySelectorAll(".sheet");
    var w = Math.min(900, doc.clientWidth - 32);
    var s = w / PW;
    for (var i = 0; i < sheets.length; i++) {
      sheets[i].style.height = (PH * s) + "px";
      sheets[i].style.width = w + "px";
      sheets[i].lastChild.style.transform = "scale(" + s + ")";
    }
  }
  var rt;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { layout(); if (!pop.hidden) closePop(); }, 80); });

  // ---- highlight helpers
  var lit = [];
  function clearLit() { lit.forEach(function (x) { x[0].classList.remove(x[1]); }); lit = []; }
  function light(els, c) { (els || []).forEach(function (e) { e.classList.add(c); lit.push([e, c]); }); }

  // ---- popover
  var anchorEl = null;
  function openPop(html, target) {
    pop.innerHTML = '<span class="caret"></span><button class="x" type="button" aria-label="ปิด">×</button><div class="body">' + html + "</div>";
    pop.hidden = false;
    anchorEl = target;
    place(target);
    pop.querySelector(".x").addEventListener("click", closePop);
  }
  function place(target) {
    if (window.innerWidth <= 640) { pop.classList.remove("above"); return; }
    var r = target.getBoundingClientRect();
    var sx = window.scrollX, sy = window.scrollY;
    var pw = pop.offsetWidth, ph = pop.offsetHeight;
    var cx = r.left + r.width / 2;
    var left = Math.max(16, Math.min(cx - pw / 2, window.innerWidth - pw - 16));
    var below = r.bottom + 12;
    var bar = document.querySelector(".bar").offsetHeight;
    var above = window.innerHeight - below < ph + 12 && r.top - ph - 12 > bar + 4;
    pop.classList.toggle("above", above);
    pop.style.left = (left + sx) + "px";
    pop.style.top = ((above ? r.top - ph - 12 : below) + sy) + "px";
    var caret = pop.querySelector(".caret");
    caret.style.left = Math.max(18, Math.min(cx - left - 8, pw - 34)) + "px";
  }
  function closePop() {
    pop.hidden = true; clearLit(); anchorEl = null;
    doc.querySelectorAll(".rg.on").forEach(function (e) { e.classList.remove("on"); });
  }

  var KIND_NOTE = { ref: "รายการเอกสารอ้างอิง — ไม่แปลทั้งประโยค (ชื่อผู้แต่ง/ชื่อบทความ/วารสาร)" };

  function entryBlock(e, key, isLemma) {
    var h = '<div class="mean">' + esc(e.th) + "</div>";
    if (isLemma && key.toLowerCase() !== e.h) h += '<div class="sub">รูปคำของ “' + esc(e.h) + '”</div>';
    if (e.alt) h += '<div class="sub">ความหมายทั่วไป: ' + esc(e.alt) + "</div>";
    if (e.note) h += '<div class="note"><b>ในบริบทนี้:</b> ' + esc(e.note) + "</div>";
    return h;
  }

  function sentenceBlock(si) {
    if (si < 0) return "";
    var s = P.sents[si];
    if (!s.th) return '<div class="row"><div class="lab">ประโยค</div><div class="sub">' + esc(KIND_NOTE[s.k] || "ไม่มีคำแปลประโยค") + "</div></div>";
    return '<div class="row"><div class="lab">แปลทั้งประโยค</div><div class="sent">' + esc(s.th) + "</div></div>";
  }

  function showWord(el) {
    var p = +el.dataset.p, j = +el.dataset.j, t = P.pages[p][j];
    clearLit();
    var phrSpan = t[PHR].length ? t[PHR][0] : -1;
    var html = "";
    var key = t[KEY] || t[TXT];
    if (phrSpan >= 0) {
      var pe = P.gloss[P.phr[phrSpan]];
      var els = phrEls[phrSpan] || [el];
      var words = [], seen = {};
      els.forEach(function (x) {
        var rr = P.pages[+x.dataset.p][+x.dataset.j];
        var w = rr[KEY] || rr[TXT];
        if (seen[w + "|" + rr[SEN]]) return; seen[w + "|" + rr[SEN]] = 1;
        words.push('<span class="tok' + (w === key ? " me" : "") + '">' + esc(w) + "</span>");
      });
      html += '<div class="row head">' + words.join("") + (pe.pos ? '<span class="pos">' + esc(pe.pos) + "</span>" : "") + "</div>";
      html += '<div class="row">' + entryBlock(pe, "", 0) + "</div>";
      if (t[ENT] >= 0) {
        var we = P.gloss[t[ENT]];
        html += '<div class="row word2"><span class="k">' + esc(key) + "</span> (คำเดี่ยว): " + esc(we.th) +
          (we.note ? '<div class="sub">' + esc(we.note) + "</div>" : "") + "</div>";
      }
      light(els, "hp");
    } else {
      var e = t[ENT] >= 0 ? P.gloss[t[ENT]] : { th: "ไม่มีในอภิธานศัพท์", pos: "", alt: "", note: "" };
      html += '<div class="row head"><span class="tok me">' + esc(key) + "</span>" + (e.pos ? '<span class="pos">' + esc(e.pos) + "</span>" : "") + "</div>";
      html += '<div class="row">' + entryBlock(e, key, t[LEM]) + "</div>";
    }
    html += sentenceBlock(t[SEN]);
    if (t[SEN] >= 0) light(sentEls[t[SEN]], "hs");
    light([el], "sel");
    openPop(html, el);
  }

  function showThaiSentence(el) {
    var si = +el.dataset.s, s = P.sents[si];
    clearLit();
    light([el], "hs");
    var html = '<div class="row head"><span class="tok me">ต้นฉบับภาษาอังกฤษ</span></div>' +
      '<div class="row"><div class="en">' + esc(s.en) + "</div></div>" +
      '<div class="row"><div class="lab">คำแปล</div><div class="sent">' + esc(s.th) + "</div></div>";
    openPop(html, el);
  }

  function showFigure(btn) {
    var f = R.figures[+btn.dataset.fig];
    clearLit();
    var html = '<div class="row head"><span class="tok me">' + esc(f.title) + "</span></div>" +
      '<div class="row"><ul>' + f.body.map(function (b) { return "<li>" + b + "</li>"; }).join("") + "</ul></div>";
    openPop(html, btn);
  }

  function showRegion(el) {
    var spec = R[el.dataset.kind], list = spec.rows || spec.lines, r = list[+el.dataset.i];
    clearLit();
    doc.querySelectorAll(".rg.on").forEach(function (e) { e.classList.remove("on"); });
    el.classList.add("on");
    var title = el.dataset.kind === "table1" ? "ตารางที่ 1 · แถวนี้" : "รูปที่ 3 · บรรทัดนี้";
    var html = '<div class="row head"><span class="tok me">' + title + "</span></div>" +
      '<div class="row"><div class="en">' + esc(r[2]) + "</div></div>" +
      '<div class="row"><div class="lab">คำแปล / คำอธิบาย</div><div class="sent">' + r[3] + "</div></div>";
    openPop(html, el);
  }

  doc.addEventListener("click", function (ev) {
    var t = ev.target;
    if (t.classList.contains("w")) { if (anchorEl === t) return closePop(); return showWord(t); }
    if (t.classList.contains("ts")) { if (anchorEl === t) return closePop(); return showThaiSentence(t); }
    if (t.classList.contains("badge")) { if (anchorEl === t) return closePop(); return showFigure(t); }
    if (t.classList.contains("rg")) { if (anchorEl === t) return closePop(); return showRegion(t); }
    closePop();
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") closePop();
    if ((ev.key === "t" || ev.key === "T") && !ev.metaKey && !ev.ctrlKey && !/input|textarea/i.test(ev.target.tagName))
      setLang(document.body.classList.contains("lang-th") ? "en" : "th");
  });
  document.addEventListener("click", function (ev) {
    if (!pop.hidden && !pop.contains(ev.target) && !doc.contains(ev.target)) closePop();
  });

  // ---- language switch
  var segBtns = document.querySelectorAll(".seg button");
  function setLang(l) {
    closePop();
    document.body.classList.toggle("lang-th", l === "th");
    document.documentElement.lang = l === "th" ? "th" : "en";
    segBtns.forEach(function (b) { b.classList.toggle("on", b.dataset.lang === l); b.setAttribute("aria-pressed", b.dataset.lang === l); });
    if (l === "th" && !thaiFitted) fitThai();
    store("paperLang", l);
  }
  segBtns.forEach(function (b) { b.addEventListener("click", function () { setLang(b.dataset.lang); }); });

  var ctx = document.getElementById("ctxToggle");
  function setCtx(on) { document.body.classList.toggle("ctx", on); ctx.checked = on; store("paperCtx", on ? "1" : "0"); }
  ctx.addEventListener("change", function () { setCtx(ctx.checked); });

  // ---- step-by-step guide
  var helpBtn = document.getElementById("helpBtn");
  function showHelp() {
    clearLit();
    var steps = [
      "<b>คลิกคำไหนก็ได้</b> ในหน้า paper → การ์ดคำแปลจะเด้งขึ้นมา",
      "ในการ์ด: <b>ตัวหนาใหญ่</b> = ความหมายใน paper นี้ · <b>ความหมายทั่วไป</b> = ความหมายปกติในพจนานุกรม · <b>กล่องเหลือง “ในบริบทนี้”</b> = คำอธิบายเพิ่มว่าทำไมแปลแบบนี้",
      "ถ้าคำนั้นเป็นส่วนของวลีเฉพาะ (เช่น <i>Random Forest</i>) การ์ดจะแปลทั้งวลี และไฮไลต์ทุกคำในวลีให้",
      "ด้านล่างของการ์ด <b>แปลทั้งประโยค</b> = คำแปลประโยคที่คำนั้นอยู่ (ประโยคจะถูกไฮไลต์สีเหลืองบนหน้า)",
      "<b>คำที่มีเส้นประใต้</b> = คำที่ความหมายใน paper ต่างจากความหมายทั่วไป ควรคลิกดู (ปิด/เปิดได้ที่ช่อง “คำเฉพาะบริบท”)",
      "กดปุ่ม <b>ไทย</b> มุมขวาบน (หรือกด <kbd>T</kbd>) → ทั้ง paper เป็นภาษาไทยในเลย์เอาต์เดิม · คลิกประโยคไทยเพื่อดูต้นฉบับอังกฤษ · กด <b>EN</b> เพื่อกลับ",
      "ปุ่ม <b>อธิบาย</b> สีดำบนมุมรูป/ตาราง = คำอธิบายรูปเป็นภาษาไทย · ตารางที่ 1 และ pseudocode รูปที่ 3 <b>คลิกทีละแถว/บรรทัด</b> ได้",
      "ปิดการ์ด: กด <b>×</b>, กด <kbd>Esc</kbd> หรือคลิกที่ว่าง · บนมือถือการ์ดจะขึ้นด้านล่าง ซูมหน้าด้วยสองนิ้ว"
    ];
    var html = '<div class="row head"><span class="tok me">วิธีใช้ทีละขั้น</span></div>' +
      '<div class="row"><ol class="steps">' + steps.map(function (s) { return "<li>" + s + "</li>"; }).join("") + "</ol></div>" +
      '<div class="row"><div class="sub">เคล็ดลับ: อ่านรอบแรกเป็นภาษาไทยให้เข้าใจภาพรวม แล้วสลับเป็น EN อ่านต้นฉบับ คลิกเฉพาะคำที่ไม่แน่ใจ</div></div>';
    openPop(html, helpBtn);
  }
  helpBtn.addEventListener("click", function (ev) { ev.stopPropagation(); if (anchorEl === helpBtn) return closePop(); showHelp(); });

  render();
  setCtx(store("paperCtx") !== "0");
  var saved = store("paperLang"), firstVisit = store("paperHelpSeen") !== "1";
  function start() {
    setLang(saved === "th" ? "th" : "en");
    if (firstVisit) { store("paperHelpSeen", "1"); showHelp(); }
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(start); else start();
})();
