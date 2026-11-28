/* Legördülő almenük a felső fülekhez: a fülek sorrendje egyezik a fő navigáció első szintjével. */
(function () {
  var tabs = document.querySelectorAll(".md-tabs__item");
  var top = document.querySelectorAll(".md-nav--primary > .md-nav__list > .md-nav__item");
  if (!tabs.length || tabs.length !== top.length) return;
  tabs.forEach(function (tab, i) {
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
