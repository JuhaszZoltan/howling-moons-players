/* Legördülő almenük a felső fülekhez: a fülek sorrendje egyezik a fő navigáció első szintjével.
   Saját nyitóoldalú szakasz (pl. Játékos karakterek, kártyákkal) nem kap legördülőt. */
(function () {
  var tabs = document.querySelectorAll(".md-tabs__item");
  var top = document.querySelectorAll(".md-nav--primary > .md-nav__list > .md-nav__item");
  if (!tabs.length || tabs.length !== top.length) return;
  tabs.forEach(function (tab, i) {
    if (!top[i].classList.contains("md-nav__item--nested")) return;
    if (top[i].querySelector(":scope > .md-nav__container")) return;
    var links = top[i].querySelectorAll(":scope > nav > .md-nav__list > .md-nav__item > a.md-nav__link[href]");
    if (links.length < 2) return;
    var ul = document.createElement("ul");
    ul.className = "hm-dropdown";
    links.forEach(function (a) {
      var li = document.createElement("li");
      var b = document.createElement("a");
      b.href = a.getAttribute("href");
      b.textContent = a.textContent.trim();
      li.appendChild(b);
      ul.appendChild(li);
    });
    tab.classList.add("hm-has-dropdown");
    tab.appendChild(ul);
  });

  /* Érintőképernyőn (tablet) az első bökés csak kinyitja a legördülőt, a második visz az oldalra. */
  var touch = false;
  document.addEventListener("pointerdown", function (e) { touch = e.pointerType === "touch" || e.pointerType === "pen"; }, true);
  document.querySelectorAll(".md-tabs__item.hm-has-dropdown > .md-tabs__link").forEach(function (a) {
    a.setAttribute("aria-haspopup", "true");
    a.setAttribute("aria-expanded", "false");
    a.addEventListener("click", function (e) {
      var item = a.parentElement;
      if (!touch || item.classList.contains("hm-open")) return;
      e.preventDefault();
      document.querySelectorAll(".md-tabs__item.hm-open").forEach(function (o) {
        o.classList.remove("hm-open");
        o.querySelector(".md-tabs__link").setAttribute("aria-expanded", "false");
      });
      item.classList.add("hm-open");
      a.setAttribute("aria-expanded", "true");
    });
  });
  document.addEventListener("click", function (e) {
    if (e.target.closest(".md-tabs__item.hm-has-dropdown")) return;
    document.querySelectorAll(".md-tabs__item.hm-open").forEach(function (o) {
      o.classList.remove("hm-open");
      o.querySelector(".md-tabs__link").setAttribute("aria-expanded", "false");
    });
  });
})();

/* A még nem elérhető menüpont (The Wonderbringer) billentyűzettel se legyen elérhető. */
(function () {
  document.querySelectorAll('a[href$="hajo/"]').forEach(function (a) {
    if (!a.closest(".md-tabs, .md-nav")) return;
    a.setAttribute("tabindex", "-1");
    a.setAttribute("aria-disabled", "true");
    a.addEventListener("click", function (e) { e.preventDefault(); });
  });
})();

/* A fejléc címe (Howling Moons) is a kezdőlapra visz, mint a logó; külön Kezdőlap menüpont nincs. */
(function () {
  var logo = document.querySelector("a.md-header__button.md-logo");
  var title = document.querySelector(".md-header__title .md-header__topic:first-child .md-ellipsis");
  if (!logo || !title || title.closest("a")) return;
  var a = document.createElement("a");
  a.href = logo.getAttribute("href");
  a.className = "hm-brand-link";
  a.textContent = title.textContent.trim();
  title.textContent = "";
  title.appendChild(a);
})();

/* Kampánynapló: ha a cím egy sessionre mutat (pl. a térképről), az a session nyitva legyen. */
(function () {
  function openTarget() {
    if (!location.hash) return;
    var el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    var d = el && el.closest("details");
    if (d && !d.open) { d.open = true; el.scrollIntoView(); }
  }
  openTarget();
  window.addEventListener("hashchange", openTarget);
})();

/* Vízszintesen görgethető táblázat billentyűzettel is elérhető. A csukott blokkban lévő csak kinyitáskor mérhető. */
window.addEventListener("load", function () {
  function measure(w) {
    var wide = w.clientWidth > 0 && w.scrollWidth > w.clientWidth + 1;
    w.classList.toggle("hm-scrolls", wide);
    if (wide) w.tabIndex = 0; else w.removeAttribute("tabindex");
  }
  document.querySelectorAll(".md-typeset__scrollwrap").forEach(function (w) {
    w.addEventListener("scroll", function () { w.classList.toggle("is-end", w.scrollLeft + w.clientWidth >= w.scrollWidth - 2); });
    var d = w.closest("details");
    if (d) d.addEventListener("toggle", function () { measure(w); });
    if (!d || d.open) measure(w);
  });
});

/* Bestiárium: a kinyitott kártya új sorba kerül, ezért a képernyő követi; Escape bezárja. */
(function () {
  var cards = document.querySelectorAll("details.hx-beast");
  if (!cards.length) return;
  function follow(d) {
    var r = d.getBoundingClientRect(), top = 110;
    if (r.top >= top - 5 && (r.bottom <= innerHeight || r.top <= top + 5)) return;
    var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    scrollTo({ top: scrollY + r.top - top, behavior: calm ? "auto" : "smooth" });
  }
  cards.forEach(function (d) {
    var s = d.querySelector("summary");
    s.addEventListener("click", function () { requestAnimationFrame(function () { requestAnimationFrame(function () { follow(d); }); }); });
    d.addEventListener("keydown", function (e) {
      if (e.key !== "Escape" || !d.open) return;
      d.open = false; s.focus(); follow(d);
    });
  });
})();
