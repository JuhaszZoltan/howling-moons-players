/* Utazási térkép (Leaflet, CRS.Simple) a Sword Coast-térkép kivágatán (2800×1250 px). A koordináták képpontok: [y, x]. */
(function () {
  var el = document.getElementById("hm-map");
  if (!el || typeof L === "undefined") return;

  var W = 2800, H = 1250;
  var IMAGE = el.dataset.image || "../../assets/sword-coast-map.webp";
  var STOPS = [
    { pos: [148, 152], name: "Phandalin környéke", date: "kb. egy hónapja", text: "A csapat egy része itt, a Kardparton csatlakozott a karavánhoz. Az odáig vezető út a térképen csak jelzés.", kind: "start" },
    { pos: [820, 1520], name: "Sivatagi karavántábor", date: "Mirtul 10.", text: "A phaerimm támadása a táborra.", link: "../kampanynaplo/#1-session", kind: "done" },
    { pos: [811, 1530], name: "Agávéfarm", date: "Mirtul 10., napközben", text: "Megálló a Black Road mentén.", link: "../kampanynaplo/#2-session", kind: "done" },
    { pos: [803, 1541], name: "Vuerthyl Oasis", date: "Mirtul 10–11.", text: "Zhentarim oázis a Black Roadon. Este érkezés, másnap dél körül indulás.", link: "../kampanynaplo/#2-session", kind: "done" },
    { pos: [805, 1570], name: "Lakatlan barlang", date: "Mirtul 11–12., éjszaka", text: "Az időugrás utáni éjszakai tábor; a kazetta rúnákat vetít a falra.", link: "../kampanynaplo/#3-session", kind: "done" },
    { pos: [806, 1582], name: "Az illúzió-szikla alatti romok", date: "Mirtul 12.", text: "Egy hatalmas illúzió-szikla mögött mélyre vezető létra.", link: "../kampanynaplo/#4-session", kind: "here" },
    { pos: [828, 1695], name: "Bhaerlith", date: "a következő cél", text: "A karaván következő úti célja a Black Roadon.", kind: "next" },
    { pos: [870, 2617], name: "Zhentil Keep", date: "végcél", text: "Ide kell eljuttatni a fekete adamantiumkazettát.", kind: "goal" }
  ];

  var map = L.map(el, { crs: L.CRS.Simple, minZoom: -2, maxZoom: 1, zoomSnap: 0.25, attributionControl: false });
  var bounds = [[-H, 0], [0, W]];
  function ll(p) { return [-p[0], p[1]]; }
  L.imageOverlay(IMAGE, bounds).addTo(map);
  map.setMaxBounds([[-H - 200, -200], [200, W + 200]]);

  var css = getComputedStyle(document.body);
  var gold = css.getPropertyValue("--hm-accent").trim() || "#E0B463";
  var ink = "#1A2238";

  // az odavezető út csak jelzés
  L.polyline([ll(STOPS[0].pos), ll(STOPS[1].pos)], { color: ink, weight: 2, dashArray: "2 8", opacity: 0.6 }).addTo(map);
  var done = STOPS.slice(1, 6).map(function (s) { return ll(s.pos); });
  L.polyline(done, { color: ink, weight: 6, opacity: 0.5 }).addTo(map);
  L.polyline(done, { color: gold, weight: 3, opacity: 1 }).addTo(map);
  L.polyline([ll(STOPS[5].pos), ll(STOPS[6].pos)], { color: ink, weight: 2.5, dashArray: "6 8", opacity: 0.85 }).addTo(map);

  STOPS.forEach(function (s) {
    var icon = L.divIcon({ className: "hm-marker hm-marker--" + s.kind, iconSize: [16, 16], iconAnchor: [8, 8] });
    var html = "<strong>" + s.name + "</strong><br><span class=\"hm-map-date\">" + s.date + "</span><p>" + s.text + "</p>" +
      (s.link ? "<a href=\"" + s.link + "\">A naplóban →</a>" : "");
    L.marker(ll(s.pos), { icon: icon, title: s.name }).addTo(map).bindPopup(html);
  });

  map.fitBounds([[-1050, 1350], [-600, 2750]]);
})();
