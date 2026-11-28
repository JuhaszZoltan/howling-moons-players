/* Utazási térkép (Leaflet, CRS.Simple). A koordináták egy 2453×1215-ös térképkép képpontjai: [y, x]. */
(function () {
  var el = document.getElementById("hm-map");
  if (!el || typeof L === "undefined") return;

  var W = 2453, H = 1215;
  var STOPS = [
    { id: "west", pos: [420, 40], name: "A Kardpart felől", date: "kb. egy hónapja", text: "A csapat egy része Phandalin környékén csatlakozott a karavánhoz; innen indult az út kelet felé.", kind: "done" },
    { id: "camp", pos: [375, 500], name: "Sivatagi karavántábor", date: "Mirtul 10.", text: "A phaerimm támadása a táborra.", link: "../kampanynaplo/#1-session", kind: "done" },
    { id: "farm", pos: [362, 530], name: "Agávéfarm", date: "Mirtul 10., napközben", text: "Megálló a Black Road mentén.", link: "../kampanynaplo/#2-session", kind: "done" },
    { id: "vuerthyl", pos: [350, 560], name: "Vuerthyl Oasis", date: "Mirtul 10–11.", text: "Zhentarim oázis a Black Roadon. Este érkezés, másnap dél körül indulás.", link: "../kampanynaplo/#2-session", kind: "done" },
    { id: "cave", pos: [345, 640], name: "Lakatlan barlang", date: "Mirtul 11–12., éjszaka", text: "Az időugrás utáni éjszakai tábor; a kazetta rúnákat vetít a falra.", link: "../kampanynaplo/#3-session", kind: "done" },
    { id: "ruins", pos: [340, 665], name: "Az illúzió-szikla alatti romok", date: "Mirtul 12.", text: "Egy hatalmas illúzió-szikla mögött mélyre vezető létra.", link: "../kampanynaplo/#4-session", kind: "here" },
    { id: "bhaerlith", pos: [322, 950], name: "Bhaerlith", date: "a következő cél", text: "A karaván következő úti célja a Black Roadon.", kind: "next" },
    { id: "keep", pos: [400, 2265], name: "Zhentil Keep", date: "végcél", text: "Ide kell eljuttatni a fekete adamantiumkazettát.", kind: "goal" }
  ];
  var LABELS = [
    { pos: [170, 900], text: "A N A U R O C H" },
    { pos: [470, 60], text: "← Kardpart" }
  ];

  var map = L.map(el, { crs: L.CRS.Simple, minZoom: -2, maxZoom: 1, zoomSnap: 0.25, attributionControl: false });
  var bounds = [[-H, 0], [0, W]];
  function ll(p) { return [-p[0], p[1]]; }

  if (el.dataset.image) { L.imageOverlay(el.dataset.image, bounds).addTo(map); }
  else { L.rectangle(bounds, { stroke: false, fillOpacity: 0, interactive: false }).addTo(map); }

  var css = getComputedStyle(document.body);
  var gold = css.getPropertyValue("--hm-accent").trim() || "#E0B463";
  var silver = css.getPropertyValue("--hm-primary").trim() || "#9BB8E8";

  var done = STOPS.filter(function (s) { return s.kind === "done" || s.kind === "here"; }).map(function (s) { return ll(s.pos); });
  L.polyline(done, { color: gold, weight: 3, opacity: 0.9 }).addTo(map);
  L.polyline([ll(STOPS[5].pos), ll(STOPS[6].pos)], { color: silver, weight: 2, dashArray: "6 8", opacity: 0.8 }).addTo(map);

  STOPS.forEach(function (s) {
    var icon = L.divIcon({ className: "hm-marker hm-marker--" + s.kind, iconSize: [18, 18], iconAnchor: [9, 9] });
    var html = "<strong>" + s.name + "</strong><br><span class=\"hm-map-date\">" + s.date + "</span><p>" + s.text + "</p>" +
      (s.link ? "<a href=\"" + s.link + "\">A naplóban →</a>" : "");
    L.marker(ll(s.pos), { icon: icon, title: s.name }).addTo(map).bindPopup(html);
  });
  LABELS.forEach(function (l) {
    L.marker(ll(l.pos), { icon: L.divIcon({ className: "hm-map-label", html: l.text, iconSize: null }), interactive: false }).addTo(map);
  });

  map.fitBounds([[-500, 0], [-150, 1100]]);
})();
