/* The Flow (Leaflet, CRS.Simple): a phlogiston-térkép két összevont képe. A koordináták képpontok a bal felső saroktól.
   A SPHERES tömb szférái kattinthatók; a szféra saját térképe ugyanabban a keretben nyílik, a gomb visszavisz. */
(function () {
  var box = document.getElementById("hm-flow");
  if (!box || typeof L === "undefined") return;

  var BASE = box.dataset.assets || "../assets/flow/";
  var FLOW = { src: BASE + "the-flow.webp", w: 4240, h: 2972 };
  var SPHERES = [
    { name: "Realmspace", x: 1537, y: 1636, r: 70, chart: { src: BASE + "realmspace-chart.webp", w: 2400, h: 2400 } }
  ];

  function ll(x, y) { return L.latLng(-y, x); }
  function imgMap(el, img) {
    var b = L.latLngBounds(ll(0, img.h), ll(img.w, 0));
    var m = L.map(el, { crs: L.CRS.Simple, minZoom: -6, maxZoom: 1, zoomSnap: 0, attributionControl: false,
                        maxBounds: b.pad(0.15), maxBoundsViscosity: 0.8 });
    m.zoomControl.setPosition("bottomright");  // bal felül a térkép címe, bal alul a jelmagyarázat van
    L.imageOverlay(img.src, b).addTo(m);
    m.fitBounds(b);
    m.setMinZoom(m.getZoom());
    return m;
  }

  var flow = imgMap(document.getElementById("hm-flow-map"), FLOW);
  // telefonon a teljes kép olvashatatlanul kicsi volna: a kezdő nézet a bejárt szféra környéke
  if (box.clientWidth < 600) flow.fitBounds(L.latLngBounds(ll(SPHERES[0].x - 520, SPHERES[0].y + 700), ll(SPHERES[0].x + 520, SPHERES[0].y - 700)));
  var chartBox = document.getElementById("hm-flow-chartbox");
  var chart = null;

  function openChart(s) {
    chartBox.hidden = false;
    if (chart) chart.remove();
    chart = imgMap(document.getElementById("hm-flow-chart"), s.chart);
    chartBox.querySelector(".hm-flow__back").focus();
  }
  function closeChart() { chartBox.hidden = true; }

  SPHERES.forEach(function (s) {
    L.circle(ll(s.x, s.y), { radius: s.r, stroke: false, fillOpacity: 0, className: "hm-flow__sphere" })
      .bindTooltip(s.name + " – kattints a térképért", { className: "hm-flow__tip", direction: "top", offset: [0, -8] })
      .on("click", function () { openChart(s); })
      .addTo(flow);
  });
  chartBox.querySelector(".hm-flow__back").addEventListener("click", closeChart);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !chartBox.hidden) closeChart(); });
})();
