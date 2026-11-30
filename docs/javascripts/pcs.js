/* A sync-player-site.py generálja; kézzel ne szerkeszd. */
/* A bal oldali menüben a karakterek neve elé kis portré kerül, a név a karakter színét kapja. */
(function () {
  var pcs = ["Eligor", "Fenni", "Kara", "Kaya", "Nero"];
  var logo = document.querySelector("a.md-header__button.md-logo");
  if (!logo) return;
  var root = logo.getAttribute("href").replace(/\/?$/, "/");
  document.querySelectorAll(".md-nav--primary .md-nav__link").forEach(function (a) {
    var t = a.textContent.trim();
    if (pcs.indexOf(t) < 0 || a.querySelector(".hm-nav-pc__img")) return;
    a.classList.add("hm-nav-pc");
    a.setAttribute("data-pc", t.toLowerCase());
    var img = document.createElement("img");
    img.className = "hm-nav-pc__img";
    img.src = root + "assets/pcs/" + t.toLowerCase() + ".webp";
    img.alt = "";
    a.insertBefore(img, a.firstChild);
  });
})();
