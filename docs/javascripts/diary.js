/* Lapozható napló (Fenni naplója): a .hm-diary bejegyzéseiből könyvet épít.
   Széles kijelzőn kétoldalas (szöveg és kép szemközt), keskenyen egyoldalas; JavaScript nélkül a sima szöveg látszik. */
(function () {
  "use strict";
  var root = document.querySelector(".hm-diary");
  if (!root) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var title = root.getAttribute("data-title") || "";

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  var units = Array.prototype.map.call(root.querySelectorAll(".hm-diary__entry"), function (sec) {
    return {
      side: sec.getAttribute("data-img") === "left" ? "left" : "right",
      paras: Array.prototype.map.call(sec.querySelectorAll(".hm-diary__text p"), function (p) {
        return p.textContent.replace(/\s+/g, " ").trim();
      }).filter(Boolean),
      figs: Array.prototype.map.call(sec.querySelectorAll("img"), function (img) {
        return { src: img.getAttribute("src"), alt: img.getAttribute("alt") || "", style: img.getAttribute("style") || "",
                 small: img.getAttribute("data-small") || "", w: img.getAttribute("width"), h: img.getAttribute("height") };
      })
    };
  });

  var wrap = el("div", "hm-book-wrap");
  var book = el("div", "hm-book");
  var stage = el("div", "hm-book__stage");
  var slotL = el("div", "hm-book__slot hm-board hm-board--l");
  var slotR = el("div", "hm-book__slot hm-board hm-board--r");
  stage.appendChild(slotL);
  stage.appendChild(slotR);
  book.appendChild(stage);
  var nav = el("div", "hm-book__nav");
  var btnPrev = el("button", "hm-book__btn", "‹");
  var btnNext = el("button", "hm-book__btn", "›");
  var counter = el("span", "hm-book__count");
  btnPrev.type = btnNext.type = "button";
  btnPrev.setAttribute("aria-label", "Előző oldal");
  btnNext.setAttribute("aria-label", "Következő oldal");
  counter.setAttribute("aria-live", "polite");
  nav.appendChild(btnPrev);
  nav.appendChild(counter);
  nav.appendChild(btnNext);
  wrap.appendChild(book);
  wrap.appendChild(nav);
  wrap.appendChild(el("p", "hm-book__hint", "Lapozz a nyilakkal, a lap szélére kattintva, a billentyűzet nyilaival vagy húzással."));
  root.parentNode.insertBefore(wrap, root.nextSibling);
  root.classList.add("hm-diary--js");

  var mode = "", spreads = [], idx = 0, busy = false, size = "";

  /* ---- oldalak ---- */
  function fig(f) {
    var w = el("span", "hm-fig");
    w.setAttribute("style", f.style);
    var img = el("img");
    img.src = f.src;
    img.alt = f.alt;
    if (f.w) img.width = f.w;
    if (f.h) img.height = f.h;
    w.appendChild(img);
    return w;
  }
  function page(spec) {
    var p = el("div", "hm-page hm-page--" + spec.type);
    if (spec.type === "cover") {
      p.innerHTML = '<div class="hm-cover__label"><span>' + esc(title) + "</span></div>";
    } else if (spec.type === "flyleaf") {
      p.innerHTML = '<div class="hm-page__title">' + esc(title) + '</div><svg class="hm-page__flourish" viewBox="0 0 200 24" aria-hidden="true"><path d="M4 14 C 40 4, 70 22, 100 12 S 160 6, 196 14"/></svg>';
    } else if (spec.type === "text") {
      var t = el("div", "hm-page__text" + (spec.fig ? " has-fig fig-" + spec.fig.small : ""), '<div class="hm-page__words">' + spec.html + "</div>");
      if (spec.fig) {
        var fw = el("div", "hm-page__fig");
        fw.appendChild(fig(spec.fig));
        t.appendChild(fw);
      }
      p.appendChild(t);
    } else if (spec.type === "img") {
      var box = el("div", "hm-page__imgs");
      box.appendChild(fig(spec.fig));
      p.appendChild(box);
    }
    if (spec.num) p.appendChild(el("span", "hm-page__num", String(spec.num)));
    return p;
  }
  function isBoard(spec) { return !!spec && (spec.type === "cover" || spec.type === "back"); }
  function fill(slot, spec) {
    slot.innerHTML = "";
    slot.classList.toggle("is-empty", !spec);
    slot.classList.toggle("is-cover", isBoard(spec));
    if (spec) slot.appendChild(page(spec));
  }

  /* ---- tördelés: a szöveg annyi lapra, amennyire kell ---- */
  var meas = null, box = null;
  function measureStart() {
    meas = el("div", "hm-book__slot hm-board hm-board--r hm-book__measure");
    meas.appendChild(page({ type: "text", html: "" }));
    stage.appendChild(meas);
    box = meas.querySelector(".hm-page__words");
  }
  function usedRatio(html) {
    box.innerHTML = html;
    var last = box.lastElementChild;
    return last ? (last.offsetTop + last.offsetHeight) / box.parentNode.clientHeight : 0;
  }
  function paginate(paras) {
    function fits() { return box.parentNode.scrollHeight <= box.parentNode.clientHeight + 1; }
    var pages = [], cur = "";
    paras.forEach(function (para) {
      var words = para.split(" "), start = 0, cont = false;
      while (start < words.length) {
        var at = start, c = cont;
        var tryN = function (n) {
          box.innerHTML = cur + "<p" + (c ? ' class="cont"' : "") + ">" + esc(words.slice(at, at + n).join(" ")) + "</p>";
          return fits();
        };
        if (tryN(words.length - start)) { cur = box.innerHTML; break; }
        var lo = 0, hi = words.length - start - 1;
        while (lo < hi) {
          var mid = (lo + hi + 1) >> 1;
          if (tryN(mid)) lo = mid; else hi = mid - 1;
        }
        if (lo === 0 && cur) { pages.push(cur); cur = ""; continue; }
        if (lo === 0) lo = 1;
        // ha lehet, mondat végén vágjuk el (legfeljebb 30 szóval visszább)
        for (var k = lo; k > Math.max(0, lo - 30); k--) {
          if (/[.!?…]$/.test(words[at + k - 1])) { lo = k; break; }
        }
        tryN(lo);
        pages.push(box.innerHTML);
        cur = "";
        start += lo;
        cont = true;
      }
    });
    if (cur) pages.push(cur);
    return pages;
  }

  /* ---- a könyv felépítése: bejegyzésenként egy (vagy több) kétoldalas nyitás ---- */
  function build() {
    var spr = [], pending = null;
    measureStart();
    units.forEach(function (u) {
      var texts = paginate(u.paras).map(function (h) { return { type: "text", html: h }; });
      // egy lapon legfeljebb egy kép; a kisebben is jó rajz a legfeljebb fél lapnyi szöveg alá vagy fölé kerül
      var big = u.figs.filter(function (f) { return !f.small; });
      u.figs.filter(function (f) { return f.small; }).forEach(function (f) {
        var last = texts[texts.length - 1];
        if (last && !last.fig && usedRatio(last.html) <= 0.65) last.fig = f;
        else big.push(f);
      });
      var imgs = big.map(function (f) { return { type: "img", fig: f }; });
      if (mode !== "double") {  // egyoldalas nézetben a szöveg egyben, a kép előtte vagy utána
        (u.side === "left" ? imgs.concat(texts) : texts.concat(imgs)).forEach(function (p) { spr.push({ l: null, r: p }); });
        return;
      }
      // két egymás utáni, egylapos bejegyzés egy nyitásra kerül, hogy ne maradjon üres lap
      if (pending && texts.length + imgs.length === 1) { spr.push({ l: pending, r: texts[0] || imgs[0] }); pending = null; return; }
      if (pending) { spr.push({ l: pending, r: { type: "blank" } }); pending = null; }
      if (texts.length + imgs.length === 1) { pending = texts[0] || imgs[0]; return; }
      var n = Math.min(texts.length, imgs.length);
      for (var j = 0; j < n; j++) {
        var left = (j % 2 === 0) === (u.side === "left");
        spr.push(left ? { l: imgs[j], r: texts[j] } : { l: texts[j], r: imgs[j] });
      }
      var rest = texts.slice(n).concat(imgs.slice(n));
      for (var i = 0; i < rest.length; i += 2) spr.push({ l: rest[i], r: rest[i + 1] || { type: "blank" } });
    });
    if (pending) spr.push({ l: pending, r: { type: "blank" } });
    stage.removeChild(meas);
    var n = 0;
    spr.forEach(function (s) { [s.l, s.r].forEach(function (p) { if (p && p.type !== "blank") p.num = ++n; }); });
    // ha a könyv végén üres lap maradna, az a hátsó előzék lesz, mint elöl a címlap előtt
    var last = spr[spr.length - 1];
    if (last && last.r && last.r.type === "blank") last.r = { type: "endpaper" };
    var all = [{ l: null, r: { type: "cover" } }, { l: { type: "endpaper" }, r: { type: "flyleaf" } }]
      .concat(spr, [{ l: { type: "back" }, r: null }]);
    if (mode === "double") return all;
    return [{ l: null, r: { type: "cover" } }, { l: null, r: { type: "flyleaf" } }].concat(spr, [{ l: null, r: { type: "back" } }]);
  }

  function firstNum(s) {
    if (!s) return 0;
    return (s.l && s.l.num) || (s.r && s.r.num) || 0;
  }
  function layout() {
    var avail = wrap.clientWidth;
    var m = avail >= 720 ? "double" : "single";
    var pad = m === "double" ? 14 : 10;
    var pw = Math.min(460, Math.floor((avail - (m === "double" ? 2 * pad : 2 * pad)) / (m === "double" ? 2 : 1)));
    var ph = Math.round(pw * 1.38);
    var maxH = window.innerHeight - 200;
    if (ph > maxH && maxH >= 420) { ph = maxH; pw = Math.round(ph / 1.38); }
    var key = m + pw + "x" + ph;
    if (key === size) return;
    var keep = firstNum(spreads[idx]), wasEnd = spreads.length && idx === spreads.length - 1;
    size = key;
    mode = m;
    book.classList.toggle("is-single", m === "single");
    book.style.setProperty("--pw", pw + "px");
    book.style.setProperty("--ph", ph + "px");
    book.style.setProperty("--pad", pad + "px");
    book.style.setProperty("--fs", Math.max(18, pw * 0.05).toFixed(1) + "px");
    spreads = build();
    idx = 0;
    if (wasEnd) idx = spreads.length - 1;
    else if (keep) {
      for (var i = 0; i < spreads.length; i++) {
        var s = spreads[i];
        if ((s.l && s.l.num === keep) || (s.r && s.r.num === keep) || (s.l && s.l.num > keep) || (s.r && s.r.num > keep)) { idx = i; break; }
      }
    }
    render();
  }

  function state(s) {
    if (mode !== "double") return "open";
    return !s.l ? "closed-front" : !s.r ? "closed-back" : "open";
  }
  function render() {
    var s = spreads[idx];
    fill(slotL, mode === "double" ? s.l : null);
    fill(slotR, s.r);
    stage.setAttribute("data-state", state(s));
    btnPrev.disabled = idx === 0;
    btnNext.disabled = idx === spreads.length - 1;
    var nums = [s.l, s.r].filter(function (p) { return p && p.num; }).map(function (p) { return p.num; });
    var txt = idx === 0 ? "Borító" : idx === spreads.length - 1 ? "Hátsó borító" : nums.length ? nums.join("–") + ". oldal" : "Előzék";
    counter.textContent = txt;
  }

  /* ---- lapozás ---- */
  function rectOf(node) {
    var a = node.getBoundingClientRect(), b = stage.getBoundingClientRect();
    return { left: a.left - b.left, top: a.top - b.top, width: a.width, height: a.height };
  }
  function face(spec, side, boardLeaf, cls) {
    var f = el("div", "hm-leaf__face " + cls);
    if (boardLeaf) {
      f.className += " hm-board hm-board--" + side;
      if (!spec) f.classList.add("is-empty");
      if (isBoard(spec)) f.classList.add("is-cover");
      if (spec) f.appendChild(page(spec));
    } else {
      f.appendChild(page(spec || { type: "verso" }));
    }
    return f;
  }
  function flip(dir) {
    var to = idx + dir;
    if (busy || to < 0 || to >= spreads.length) return;
    var a = spreads[idx], b = spreads[to];
    if (reduce) { idx = to; render(); return; }
    busy = true;
    var single = mode !== "double", leaf, boardLeaf, fromRight = dir > 0 || single;
    var frontSpec = single ? (dir > 0 ? a.r : b.r) : (dir > 0 ? a.r : a.l);
    var backSpec = single ? (dir > 0 ? (a.r && a.r.type === "cover" ? { type: "endpaper" } : null) : (b.r && b.r.type === "cover" ? { type: "endpaper" } : null))
                          : (dir > 0 ? b.l : b.r);
    boardLeaf = isBoard(frontSpec) || isBoard(backSpec);
    var ref = fromRight ? slotR : slotL;
    var r = rectOf(boardLeaf || !ref.firstChild ? ref : ref.firstChild);
    leaf = el("div", "hm-leaf hm-leaf--" + (fromRight ? "r" : "l"));
    leaf.style.left = r.left + "px";
    leaf.style.top = r.top + "px";
    leaf.style.width = r.width + "px";
    leaf.style.height = r.height + "px";
    leaf.appendChild(face(frontSpec, fromRight ? "r" : "l", boardLeaf, "hm-leaf__front"));
    leaf.appendChild(face(backSpec, fromRight ? "l" : "r", boardLeaf, "hm-leaf__back"));
    if (single && dir < 0) leaf.classList.add("is-turned");
    stage.appendChild(leaf);
    // a lap alatt már a következő nyitás látszik
    if (single) { if (dir > 0) fill(slotR, b.r); }
    else if (dir > 0) fill(slotR, b.r);
    else fill(slotL, b.l);
    stage.setAttribute("data-state", state(b));
    void leaf.offsetWidth;
    var done = false;
    function end() {
      if (done) return;
      done = true;
      idx = to;
      render();
      leaf.remove();
      busy = false;
    }
    leaf.addEventListener("transitionend", function (e) { if (e.target === leaf) end(); });
    setTimeout(end, 1300);
    requestAnimationFrame(function () {
      if (single && dir < 0) leaf.classList.remove("is-turned");
      else leaf.classList.add("is-turning");
    });
  }

  btnPrev.addEventListener("click", function () { flip(-1); });
  btnNext.addEventListener("click", function () { flip(1); });
  stage.addEventListener("click", function (e) {
    if (e.target.closest("a")) return;
    var b = stage.getBoundingClientRect();
    flip(e.clientX - b.left < b.width / 2 ? -1 : 1);
  });
  document.addEventListener("keydown", function (e) {
    var t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (e.key === "ArrowRight") { flip(1); e.preventDefault(); }
    else if (e.key === "ArrowLeft") { flip(-1); e.preventDefault(); }
  });
  var tx = null, ty = 0;
  stage.addEventListener("touchstart", function (e) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  stage.addEventListener("touchend", function (e) {
    if (tx == null) return;
    var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    tx = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { flip(dx < 0 ? 1 : -1); }
  }, { passive: true });
  var rt;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { if (!busy) layout(); }, 150); });

  var ready = document.fonts && document.fonts.load ? document.fonts.load('400 20px "Caveat"').then(function () { return document.fonts.ready; }) : Promise.resolve();
  ready.then(layout, layout);
})();
