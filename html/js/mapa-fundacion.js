/**
 * Mapa vivo — Fundación · paso Espera.
 * Mismo look que Público (Esri Street + Satélite + Galapa geojson).
 * Zoom: alejar = anillo % · acercar = pin de reparto (Coliseo).
 */
(function () {
  var PCT = 70;
  var COLOR_RECAUDA = "#E69F00";
  var COLOR_CAYENA = "#D94E28";

  /* Mismo punto que Público (Coliseo) */
  var ENTREGA = {
    lat: 10.90845,
    lng: -74.88469,
    label: "Entrega",
  };

  var ZOOM_ENTREGA = 14.5;

  var ESRI_STREET =
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}";
  var ESRI_LIGHT =
    "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}";
  var ESRI_SAT =
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";

  var POLY_STYLE = {
    color: COLOR_CAYENA,
    weight: 2.5,
    opacity: 0.95,
    fillColor: "#4A90D9",
    fillOpacity: 0.2,
    lineJoin: "round",
  };

  var POLY_STYLE_SAT = {
    color: "#FFFDF9",
    weight: 2.5,
    opacity: 0.95,
    fillColor: "#4A90D9",
    fillOpacity: 0.28,
    lineJoin: "round",
  };

  var map = null;
  var baseLayer = null;
  var satLayer = null;
  var galapaLayer = null;
  var statusMarker = null;
  var deliveryMarker = null;
  var usingSat = false;
  var didFit = false;
  var bound = false;
  var baseMeta = {
    label: "Esri · Street Map",
    filterClass: "is-street",
  };

  function mapEl() {
    return document.getElementById("mapa-fundacion");
  }

  function shellEl() {
    return document.querySelector('[data-farol-map="fundacion-espera"]');
  }

  function setAttrib(text) {
    var attrib = document.querySelector(
      '[data-farol-map="fundacion-espera"] .map-attrib'
    );
    if (attrib) attrib.textContent = text;
  }

  function setFilterClass(name) {
    var shell = shellEl();
    if (!shell) return;
    shell.classList.remove("is-voyager", "is-light", "is-street", "is-sat");
    if (name) shell.classList.add(name);
  }

  function syncToggleUi() {
    var btn = document.querySelector(
      '[data-farol-map="fundacion-espera"] [data-map-basemap]'
    );
    if (!btn) return;
    btn.setAttribute("aria-pressed", usingSat ? "true" : "false");
    btn.textContent = usingSat ? "Mapa" : "Satélite";
  }

  function progressPinHtml() {
    var radius = 19;
    var circumference = 2 * Math.PI * radius;
    var dashOffset = circumference * (1 - PCT / 100);
    return (
      '<div class="farol-pin" style="display:flex;flex-direction:column;align-items:center;gap:5px;transform:translate(-50%,-50%);">' +
      '<div style="position:relative;width:60px;height:60px;display:flex;align-items:center;justify-content:center;">' +
      '<div style="position:absolute;inset:0;border-radius:9999px;background:' +
      COLOR_RECAUDA +
      '26;"></div>' +
      '<svg width="48" height="48" viewBox="0 0 48 48" style="position:relative;" aria-hidden="true">' +
      '<circle cx="24" cy="24" r="23" fill="#FFFDF9" stroke="#E6DDD0" stroke-width="1"/>' +
      '<circle cx="24" cy="24" r="' +
      radius +
      '" fill="none" stroke="#ECE5D8" stroke-width="4"/>' +
      '<circle cx="24" cy="24" r="' +
      radius +
      '" fill="none" stroke="' +
      COLOR_RECAUDA +
      '" stroke-width="4" stroke-linecap="round" stroke-dasharray="' +
      circumference.toFixed(2) +
      '" stroke-dashoffset="' +
      dashOffset.toFixed(2) +
      '" transform="rotate(-90 24 24)"/>' +
      '<text x="24" y="28" text-anchor="middle" font-family="Instrument Sans, system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#1C1917">' +
      PCT +
      "%</text>" +
      "</svg></div>" +
      '<div style="padding:3px 8px;background:#1C1917;color:#FFFDF9;border:1px solid #1C1917;font-family:Instrument Sans, system-ui, sans-serif;font-size:11px;font-weight:700;white-space:nowrap;">Galapa · Recaudando</div></div>'
    );
  }

  function deliveryPinHtml() {
    return (
      '<div class="maps-pin" style="transform:translate(-50%,-100%);">' +
      '<svg width="36" height="48" viewBox="0 0 36 48" aria-hidden="true">' +
      '<path d="M18 0C8.6 0 1 7.6 1 17c0 12.4 17 31 17 31s17-18.6 17-31C35 7.6 27.4 0 18 0z" fill="' +
      COLOR_CAYENA +
      '"/>' +
      '<circle cx="18" cy="17" r="7" fill="#fff"/>' +
      "</svg>" +
      '<span class="maps-pin__label">' +
      ENTREGA.label +
      "</span></div>"
    );
  }

  function syncMarkersByZoom() {
    if (!map || !statusMarker || !deliveryMarker) return;
    var zoomedIn = map.getZoom() >= ZOOM_ENTREGA;
    if (zoomedIn) {
      if (map.hasLayer(statusMarker)) map.removeLayer(statusMarker);
      if (!map.hasLayer(deliveryMarker)) deliveryMarker.addTo(map);
    } else {
      if (map.hasLayer(deliveryMarker)) map.removeLayer(deliveryMarker);
      if (!map.hasLayer(statusMarker)) statusMarker.addTo(map);
    }
  }

  function fitDelivery(force) {
    if (!map) return;
    if (didFit && !force) return;
    if (galapaLayer) {
      try {
        var bounds = galapaLayer.getBounds();
        if (bounds && bounds.isValid()) {
          map.fitBounds(bounds, { padding: [24, 32], maxZoom: 14 });
          map.panTo([ENTREGA.lat, ENTREGA.lng], { animate: false });
          didFit = true;
          syncMarkersByZoom();
          return;
        }
      } catch (e) {}
    }
    map.setView([ENTREGA.lat, ENTREGA.lng], 13);
    didFit = true;
    syncMarkersByZoom();
  }

  function loadGalapaPolygon() {
    if (!map || galapaLayer) return;
    fetch("assets/geo/galapa.geojson")
      .then(function (res) {
        if (!res.ok) throw new Error("geojson " + res.status);
        return res.json();
      })
      .then(function (geo) {
        if (!map || galapaLayer) return;
        galapaLayer = L.geoJSON(geo, {
          style: function () {
            return usingSat ? POLY_STYLE_SAT : POLY_STYLE;
          },
          onEachFeature: function (feature, layer) {
            layer.bindTooltip("Municipio de Galapa", {
              sticky: true,
              direction: "top",
              className: "farol-poly-tip",
            });
          },
        });
        galapaLayer.addTo(map);
        fitDelivery(true);
      })
      .catch(function () {
        map.setView([ENTREGA.lat, ENTREGA.lng], 13);
        syncMarkersByZoom();
      });
  }

  function toggleSatelite() {
    if (!ensureMap()) return;
    if (!usingSat) {
      if (!satLayer) satLayer = L.tileLayer(ESRI_SAT, { maxZoom: 18 });
      map.removeLayer(baseLayer);
      satLayer.addTo(map);
      usingSat = true;
      setAttrib("Esri · World Imagery");
      setFilterClass("is-sat");
    } else {
      map.removeLayer(satLayer);
      baseLayer.addTo(map);
      usingSat = false;
      setAttrib(baseMeta.label);
      setFilterClass(baseMeta.filterClass);
    }
    if (galapaLayer) {
      galapaLayer.setStyle(usingSat ? POLY_STYLE_SAT : POLY_STYLE);
    }
    syncToggleUi();
  }

  function ensureMap() {
    if (map || typeof L === "undefined") return map;
    var el = mapEl();
    if (!el) return null;

    map = L.map(el, {
      center: [ENTREGA.lat, ENTREGA.lng],
      zoom: 13,
      zoomControl: true,
      attributionControl: false,
    });
    map.zoomControl.setPosition("bottomleft");
    map.on("zoomend", syncMarkersByZoom);

    baseLayer = L.tileLayer(ESRI_STREET, { maxZoom: 18 });
    var fellBack = false;
    baseLayer.on("tileerror", function () {
      if (fellBack || !map) return;
      fellBack = true;
      map.removeLayer(baseLayer);
      baseLayer = L.tileLayer(ESRI_LIGHT, { maxZoom: 16 });
      baseLayer.addTo(map);
      baseMeta = {
        label: "Esri · Light Gray Canvas",
        filterClass: "is-light",
      };
      if (!usingSat) {
        setAttrib(baseMeta.label);
        setFilterClass(baseMeta.filterClass);
      }
    });
    baseLayer.addTo(map);
    setAttrib(baseMeta.label);
    setFilterClass(baseMeta.filterClass);

    statusMarker = L.marker([ENTREGA.lat, ENTREGA.lng], {
      icon: L.divIcon({
        className: "farol-map-pin",
        html: progressPinHtml(),
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      }),
      zIndexOffset: 700,
      interactive: false,
    });

    deliveryMarker = L.marker([ENTREGA.lat, ENTREGA.lng], {
      icon: L.divIcon({
        className: "farol-map-pin maps-pin-wrap",
        html: deliveryPinHtml(),
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      }),
      zIndexOffset: 850,
      interactive: false,
    });

    syncMarkersByZoom();
    loadGalapaPolygon();
    syncToggleUi();
    return map;
  }

  function refreshMap() {
    var m = ensureMap();
    if (!m) return;
    requestAnimationFrame(function () {
      m.invalidateSize({ animate: false });
      fitDelivery(true);
    });
  }

  function isEsperaVisible() {
    var panel = document.querySelector('.step-panel[data-step="1"]');
    return panel && !panel.hidden;
  }

  function bind() {
    if (bound) return;
    bound = true;
    document.addEventListener("farol:step", function (ev) {
      if (ev.detail && String(ev.detail.step) === "1") refreshMap();
    });
    var btn = document.querySelector(
      '[data-farol-map="fundacion-espera"] [data-map-basemap]'
    );
    if (btn) {
      btn.addEventListener("click", function (ev) {
        ev.preventDefault();
        toggleSatelite();
      });
    }
  }

  window.FarolMapaFundacion = {
    refresh: refreshMap,
    ensure: ensureMap,
    toggleSatelite: toggleSatelite,
  };

  if (!window.FarolMapa) {
    window.FarolMapa = {
      refresh: refreshMap,
      ensure: ensureMap,
      toggleSatelite: toggleSatelite,
    };
  }

  function boot() {
    bind();
    if (isEsperaVisible()) refreshMap();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
