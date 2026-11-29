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
