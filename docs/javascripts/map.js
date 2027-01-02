/* Utazási térkép (Leaflet, CRS.Simple) David Bishop „Faerûn 1372 DR” térképén (4096×3072 px). A koordináták képpontok: [y, x].
   Vuerthyl, Bhaerlith és az Oasis of Vipers a térkép három név nélküli oázisjelölőjén van, Phandalin a Neverwinter melletti jelölőn. */
(function () {
  var el = document.getElementById("hm-map");
  if (!el || typeof L === "undefined") return;

  var W = 4096, H = 3072;
  var IMAGE = el.dataset.image || "../../assets/faerun.webp";
  var IMAGE_SMALL = "../../assets/faerun-m.webp";  // telefonra, 2048 px; nagyításkor a teljes kép váltja
  var STOPS = [
    { pos: [435, 537], name: "Phandalin", date: "kb. másfél hónapja", text: "A csapat nagy része itt, a Kardparton csatlakozott a karavánhoz. Fenni, Niemeth, Harold és Barat ekkor már majdnem egy éve úton volt. Az odáig vezető út a térképen csak jelzés.", kind: "start" },
    { pos: [497, 1506], name: "Sivatagi karavántábor", date: "Mirtul 10.", text: "A phaerimm támadása a táborra.", link: "../kampanynaplo/#1-session", kind: "done" },
    { pos: [496, 1514], name: "Agávéfarm", date: "Mirtul 10., napközben", text: "Megálló a Black Road mentén.", link: "../kampanynaplo/#2-session", kind: "done" },
    { pos: [495, 1522], name: "Vuerthyl Oasis", date: "Mirtul 10–11. és 14.", text: "Zhentarim oázis a Black Roadon. Mirtul 14-én Rashidért tértetek vissza, és itt hangzott el Purmezoth jóslata.", link: "../kampanynaplo/#2-session", kind: "done" },
    { pos: [493, 1544], name: "Lakatlan barlang", date: "Mirtul 11–12., éjszaka", text: "Az időugrás utáni éjszakai tábor; a kazetta rúnákat vetít a falra.", link: "../kampanynaplo/#3-session", kind: "done" },
    { pos: [492, 1553], name: "Az illúzió-szikla alatti romok", date: "Mirtul 12–13.", text: "Egy hatalmas illúzió-szikla mögött mélyre vezető létra.", link: "../kampanynaplo/#6-session", kind: "done" },
    { pos: [502, 1549], name: "A Qahtan törzs tábora", date: "Mirtul 13–14.", text: "A bedinek befogadtak benneteket. Harold, Barat és a kazetta itt maradt.", link: "../kampanynaplo/#7-session", kind: "done" },
    { pos: [484, 1639], name: "Bhaerlith", date: "Mirtul 19., virradat", text: "A Medve Oázisa. Öt nap erőltetett menet után értetek ide.", link: "../kampanynaplo/#7-session", kind: "here" },
    { pos: [445, 1807], name: "Oasis of Vipers", date: "a Black Roadon", text: "Oázis a Black Road keleti szakaszán.", kind: "later" },
    { pos: [415, 2227], name: "Zhentil Keep", date: "végcél", text: "Ide kell eljuttatni a fekete adamantiumkazettát.", kind: "goal" }
  ];

  var map = L.map(el, { crs: L.CRS.Simple, minZoom: -3, maxZoom: 1, zoomSnap: 0.25, attributionControl: false });
  var bounds = [[-H, 0], [0, W]];
  function ll(p) { return [-p[0], p[1]]; }
  var phone = el.clientWidth < 600;
  var layer = L.imageOverlay(phone ? IMAGE_SMALL : IMAGE, bounds).addTo(map);
  map.setMaxBounds([[-H - 200, -200], [200, W + 200]]);

  var css = getComputedStyle(document.body);
  var gold = css.getPropertyValue("--hm-accent").trim() || "#E0B463";
  var ink = "#1A2238";

  // az odavezető út csak jelzés
  L.polyline([ll(STOPS[0].pos), ll(STOPS[1].pos)], { color: ink, weight: 2, dashArray: "2 8", opacity: 0.6 }).addTo(map);
  // a megtett út: a törzs táborából vissza Vuerthylbe, onnan Bhaerlithbe
  var done = [1, 2, 3, 4, 5, 6, 3, 7].map(function (i) { return ll(STOPS[i].pos); });
  L.polyline(done, { color: ink, weight: 6, opacity: 0.5 }).addTo(map);
  L.polyline(done, { color: gold, weight: 3, opacity: 1 }).addTo(map);
  L.polyline(STOPS.slice(7).map(function (s) { return ll(s.pos); }), { color: ink, weight: 2.5, dashArray: "6 8", opacity: 0.85 }).addTo(map);

  STOPS.forEach(function (s) {
    var icon = L.divIcon({ className: "hm-marker hm-marker--" + s.kind, iconSize: [16, 16], iconAnchor: [8, 8] });
    var html = "<strong>" + s.name + "</strong><br><span class=\"hm-map-date\">" + s.date + "</span><p>" + s.text + "</p>" +
      (s.link ? "<a href=\"" + s.link + "\">A naplóban →</a>" : "");
    L.marker(ll(s.pos), { icon: icon, title: s.name }).addTo(map).bindPopup(html);
  });

  // telefonon szűkebb kezdő nézet: Vuerthyltől Bhaerlithig
  if (phone) {
    map.fitBounds([[-545, 1470], [-430, 1670]]);
    var start = map.getZoom();
    map.on("zoomend", function full() {
      if (map.getZoom() <= start) return;
      map.off("zoomend", full);
      var img = new Image();  // a kis kép marad látható, amíg a nagy letöltődik
      img.onload = function () { layer.setUrl(IMAGE); };
      img.src = IMAGE;
    });
  } else map.fitBounds([[-640, 1380], [-320, 2320]]);
})();
