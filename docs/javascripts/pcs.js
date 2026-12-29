/* A sync_player_site.py generálja; kézzel ne szerkeszd. */
/* A bal oldali menüben a karakterek neve elé kis portré kerül, a név a karakter színét kapja.
   Telefonon csak a menü első kinyitásakor, addig egyik portré sem töltődik le. */
(function () {
  var pcs = ["Eligor", "Fenni", "Kara", "Kaya", "Nero"];
  var small = ["Eligor", "Kara", "Nero"];
  var logo = document.querySelector("a.md-header__button.md-logo");
  if (!logo) return;
  var root = logo.getAttribute("href").replace(/\/?$/, "/");
  function add() {
  document.querySelectorAll(".md-nav--primary .md-nav__link").forEach(function (a) {
    var t = a.textContent.trim();
    if (pcs.indexOf(t) < 0 || a.querySelector(".hm-nav-pc__img")) return;
    a.classList.add("hm-nav-pc");
    a.setAttribute("data-pc", t.toLowerCase());
    var img = document.createElement("img");
    img.className = "hm-nav-pc__img";
    img.alt = "";
    img.width = img.height = 30; img.loading = "lazy";
    img.src = root + "assets/pcs/" + (small.indexOf(t) < 0 ? "" : "small/") + t.toLowerCase() + ".webp";
    a.insertBefore(img, a.firstChild);
  });
  }
  var drawer = document.getElementById("__drawer");
  if (!drawer || matchMedia("(min-width: 76.25em)").matches) add();
  else drawer.addEventListener("change", add, { once: true });
})();
