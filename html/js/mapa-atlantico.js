(function () {
  var PCT = 70;
  var COLOR_RECAUDA = "#E69F00";
  var COLOR_CAYENA = "#D94E28";

  var ESRI_STREET =
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}";
  var ESRI_LIGHT =
    "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}";
  var ESRI_SAT =
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";

  /* Solo el punto de entrega (Coliseo). Fotos reales del sector. */
  var ENTREGA = {
    id: "coliseo",
    lat: 10.90845,
    lng: -74.88469,
    title: "Coliseo Municipal de Galapa",
    kicker: "Punto de entrega",
    meta: "Polideportivo · 4.0 ★ · 5 opiniones",
    addr: "Cra. 26 #13-122 · Barrio La Esperanza, Galapa",
    note: "Aquí se repartirán los juguetes de la novena cuando se cumpla la meta.",
    delivery: true,
    photos: [
      {
        src: "assets/sector/poli-court-1.jpg",
        label: "Polideportivo · cancha cubierta",
      },
      {
        src: "assets/sector/poli-court-2.jpg",
        label: "Polideportivo · graderías",
      },
      {
        src: "assets/sector/poli-court-3.jpg",
        label: "Coliseo · espacio de entrega",
      },
    ],
    placeQuery: "Coliseo Municipal de Galapa Atlántico",
  };

  /* Zoom alto (maximizar) = pin entrega; zoom bajo (minimizar) = círculo %. */
  var ZOOM_ENTREGA = 14.5;

  var map = null;
  var baseLayer = null;
  var satLayer = null;
  var galapaLayer = null;
  var circleMarker = null;
  var pinMarker = null;
  var usingSat = false;
  var didFitTerritory = false;
  var baseMeta = { label: "Esri · Street Map", filterClass: "is-street" };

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

  function readKey(name) {
    try {
      return (
        (window[name] ||
          (typeof localStorage !== "undefined" && localStorage.getItem(name)) ||
          "") + ""
      );
    } catch (e) {
      return "";
    }
  }

  function resolveBase() {
    var mapbox = readKey("FAROL_MAPBOX_TOKEN");
    if (mapbox) {
      return {
        url:
          "https://api.mapbox.com/styles/v1/mapbox/streets-v12/tiles/{z}/{x}/{y}?access_token=" +
          encodeURIComponent(mapbox),
        options: { tileSize: 512, zoomOffset: -1, maxZoom: 18 },
        label: "Mapbox · Streets",
        filterClass: "is-street",
      };
    }
    var cartoKey = readKey("FAROL_CARTO_KEY");
    if (cartoKey) {
      return {
        url:
          "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?apikey=" +
          encodeURIComponent(cartoKey),
        options: { maxZoom: 20, subdomains: "abcd" },
        label: "CARTO · Voyager",
        filterClass: "is-voyager",
      };
    }
    return {
      url: ESRI_STREET,
      options: { maxZoom: 18 },
      label: "Esri · Street Map",
      filterClass: "is-street",
      fallbackUrl: ESRI_LIGHT,
      fallbackLabel: "Esri · Light Gray Canvas",
    };
  }

  function progressPinHtml(pct) {
    var radius = 19;
    var circumference = 2 * Math.PI * radius;
    var dashOffset = circumference * (1 - pct / 100);
    return (
      '<div class="farol-pin" style="display:flex;flex-direction:column;align-items:center;gap:5px;transform:translate(-50%,-50%);cursor:pointer;">' +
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
      pct +
      "%</text>" +
      "</svg></div>" +
      '<div style="padding:3px 8px;background:#1C1917;color:#FFFDF9;border:1px solid #1C1917;font-family:Instrument Sans, system-ui, sans-serif;font-size:11px;font-weight:700;white-space:nowrap;">' +
      "Galapa · " +
      pct +
      "%</div></div>"
    );
  }

  function deliveryPinHtml() {
    return (
      '<div class="maps-pin" style="transform:translate(-50%,-100%);cursor:pointer;">' +
      '<svg width="36" height="48" viewBox="0 0 36 48" aria-hidden="true">' +
      '<path d="M18 0C8.6 0 1 7.6 1 17c0 12.4 17 31 17 31s17-18.6 17-31C35 7.6 27.4 0 18 0z" fill="' +
      COLOR_CAYENA +
      '"/>' +
      '<circle cx="18" cy="17" r="7" fill="#fff"/>' +
      "</svg>" +
      '<span class="maps-pin__label">Entrega</span></div>'
    );
  }

  function setAttrib(text) {
    var attrib = document.querySelector(".carto--leaflet .map-attrib");
    if (attrib) attrib.textContent = text;
  }

  function setFilterClass(name) {
    var shell = document.querySelector(".carto--leaflet");
    if (!shell) return;
    shell.classList.remove("is-voyager", "is-light", "is-street", "is-sat");
    if (name) shell.classList.add(name);
  }

  function syncToggleUi() {
    var btn = document.querySelector("[data-map-basemap]");
    if (!btn) return;
    btn.setAttribute("aria-pressed", usingSat ? "true" : "false");
    btn.textContent = usingSat ? "Mapa" : "Satélite";
  }

  function placeCardEl() {
    return document.getElementById("map-place");
  }

  function showPlace(place) {
    place = place || ENTREGA;
    var card = placeCardEl();
    if (!card) return;
    card.hidden = false;
    card.classList.add("is-delivery");
    var photos = card.querySelector("[data-place-photos]");
    if (!photos) return;
    if (photos.childElementCount && photos._farolPlace === place.id) return;
    photos._farolPlace = place.id;
    photos.innerHTML = "";
    (place.photos || []).slice(0, 3).forEach(function (item, i) {
      var src = typeof item === "string" ? item : item.src;
      var label =
        typeof item === "string"
          ? "Polideportivo · foto " + (i + 1)
          : item.label || place.title;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className =
        "map-place__shot" + (i === 0 ? " map-place__shot--hero" : "");
      btn.setAttribute("aria-label", "Maximizar: " + label);
      var img = document.createElement("img");
      img.src = src;
      img.alt = label;
      img.loading = "lazy";
      var zoomHint = document.createElement("span");
      zoomHint.className = "map-place__shot-zoom";
      zoomHint.setAttribute("aria-hidden", "true");
      zoomHint.textContent = "⤢";
      btn.appendChild(img);
      btn.appendChild(zoomHint);
      btn.addEventListener("click", function () {
        openLightbox(src, label, place.photos, i);
      });
      photos.appendChild(btn);
    });
  }

  function lightboxEl() {
    return document.getElementById("map-lightbox");
  }

  function openLightbox(src, label, gallery, index) {
    var box = lightboxEl();
    if (!box) return;
    box.hidden = false;
    box.setAttribute("aria-hidden", "false");
    var img = box.querySelector("[data-lightbox-img]");
    var cap = box.querySelector("[data-lightbox-cap]");
    if (img) {
      img.src = src;
      img.alt = label || "";
    }
    if (cap) cap.textContent = label || "";
    box._gallery = gallery || [];
    box._index = typeof index === "number" ? index : 0;
    document.body.classList.add("is-lightbox-open");
  }

  function closeLightbox() {
    var box = lightboxEl();
    if (!box) return;
    box.hidden = true;
    box.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-lightbox-open");
  }

  function stepLightbox(delta) {
    var box = lightboxEl();
    if (!box || !box._gallery || !box._gallery.length) return;
    var next =
      (box._index + delta + box._gallery.length) % box._gallery.length;
    var item = box._gallery[next];
    var src = typeof item === "string" ? item : item.src;
    var label =
      typeof item === "string" ? "Polideportivo" : item.label || "";
    box._index = next;
    openLightbox(src, label, box._gallery, next);
  }

  function goFicha() {
    if (window.FarolActor && typeof window.FarolActor.showStep === "function") {
      window.FarolActor.showStep("3");
      return;
    }
    var btn = document.querySelector(
      '.step-panel[data-step="2"] [data-goto="3"]'
    );
    if (btn) btn.click();
  }

  function onMarkerClick() {
    showPlace(ENTREGA);
    map.panTo([ENTREGA.lat, ENTREGA.lng], { animate: true });
  }

  function renderMarkers() {
    if (!map) return;

    if (!circleMarker) {
      circleMarker = L.marker([ENTREGA.lat, ENTREGA.lng], {
        icon: L.divIcon({
          className: "farol-map-pin",
          html: progressPinHtml(PCT),
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        }),
        zIndexOffset: 700,
      });
      circleMarker.on("click", onMarkerClick);
    }

    if (!pinMarker) {
      pinMarker = L.marker([ENTREGA.lat, ENTREGA.lng], {
        icon: L.divIcon({
          className: "farol-map-pin maps-pin-wrap",
          html: deliveryPinHtml(),
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        }),
        zIndexOffset: 800,
      });
      pinMarker.on("click", onMarkerClick);
    }

    syncMarkersByZoom();
  }

  function syncMarkersByZoom() {
    if (!map || !circleMarker || !pinMarker) return;
    var zoomedIn = map.getZoom() >= ZOOM_ENTREGA;
    /* Maximizar (acercar): solo pin de entrega. Minimizar (alejar): círculo %. */
    if (zoomedIn) {
      if (map.hasLayer(circleMarker)) map.removeLayer(circleMarker);
      if (!map.hasLayer(pinMarker)) pinMarker.addTo(map);
    } else {
      if (map.hasLayer(pinMarker)) map.removeLayer(pinMarker);
      if (!map.hasLayer(circleMarker)) circleMarker.addTo(map);
    }
  }

  function ensureMap() {
    if (map || typeof L === "undefined") return map;
    var el = document.getElementById("mapa");
    if (!el) return null;

    map = L.map(el, {
      center: [ENTREGA.lat, ENTREGA.lng],
      zoom: 13,
      zoomControl: true,
      attributionControl: false,
    });
    map.zoomControl.setPosition("bottomleft");
    map.on("zoomend", syncMarkersByZoom);

    var resolved = resolveBase();
    baseMeta = resolved;
    baseLayer = L.tileLayer(resolved.url, resolved.options || { maxZoom: 18 });

    if (resolved.fallbackUrl) {
      var fellBack = false;
      baseLayer.on("tileerror", function () {
        if (fellBack || !map) return;
        fellBack = true;
        map.removeLayer(baseLayer);
        baseLayer = L.tileLayer(resolved.fallbackUrl, { maxZoom: 16 });
        baseLayer.addTo(map);
        baseMeta = {
          label: resolved.fallbackLabel || "Esri · Light Gray Canvas",
          filterClass: "is-light",
        };
        if (!usingSat) {
          setAttrib(baseMeta.label);
          setFilterClass(baseMeta.filterClass);
        }
      });
    }

    baseLayer.addTo(map);
    setAttrib(resolved.label);
    setFilterClass(resolved.filterClass);

    loadGalapaPolygon();
    renderMarkers();
    showPlace(ENTREGA);
    syncToggleUi();
    return map;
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
            layer.on("click", function () {
              showPlace(ENTREGA);
            });
          },
        });
        galapaLayer.addTo(map);
        fitDelivery(true);
      })
      .catch(function () {
        map.setView([ENTREGA.lat, ENTREGA.lng], 15);
      });
  }

  function fitDelivery(force) {
    if (!map) return;
    if (didFitTerritory && !force) return;
    if (galapaLayer) {
      try {
        var bounds = galapaLayer.getBounds();
        if (bounds && bounds.isValid()) {
          map.fitBounds(bounds, { padding: [24, 32], maxZoom: 14 });
          map.panTo([ENTREGA.lat, ENTREGA.lng], { animate: false });
          didFitTerritory = true;
          return;
        }
      } catch (e) {}
    }
    map.setView([ENTREGA.lat, ENTREGA.lng], 15);
    didFitTerritory = true;
  }

  function refreshMap() {
    ensureMap();
    if (!map) return;
    requestAnimationFrame(function () {
      map.invalidateSize({ animate: false });
      fitDelivery(true);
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

  /* Opcional: enriquecer con Google Places si hay API key (sin key = mock). */
  function enrichPlaceWithGoogle(place) {
    var key = readKey("FAROL_GOOGLE_MAPS_KEY");
    if (!key || !place || !place.placeQuery) return;
    var url =
      "https://maps.googleapis.com/maps/api/place/findplacefromtext/json?input=" +
      encodeURIComponent(place.placeQuery) +
      "&inputtype=textquery&fields=place_id,name,formatted_address,rating,user_ratings_total,photos&key=" +
      encodeURIComponent(key);
    /* Nota: Places REST desde el browser suele bloquearse por CORS.
       Si falla, la ficha mock sigue visible. Para producción usar proxy. */
    fetch(url)
      .then(function (r) {
        return r.json();
      })
      .then(function (data) {
        var cand = data && data.candidates && data.candidates[0];
        if (!cand || place.id !== ENTREGA.id) return;
        var card = placeCardEl();
        if (!card || card.hidden) return;
        if (cand.name) {
          var t = card.querySelector("[data-place-title]");
          if (t) t.textContent = cand.name;
        }
        if (cand.formatted_address) {
          var a = card.querySelector("[data-place-addr]");
          if (a) a.textContent = cand.formatted_address;
        }
        if (cand.rating != null) {
          var m = card.querySelector("[data-place-meta]");
          if (m) {
            m.textContent =
              (place.delivery ? "Polideportivo · " : "") +
              cand.rating +
              " ★" +
              (cand.user_ratings_total
                ? " · " + cand.user_ratings_total + " opiniones"
                : "");
          }
        }
        if (cand.photos && cand.photos[0] && cand.photos[0].photo_reference) {
          var photoUrl =
            "https://maps.googleapis.com/maps/api/place/photo?maxwidth=800&photo_reference=" +
            encodeURIComponent(cand.photos[0].photo_reference) +
            "&key=" +
            encodeURIComponent(key);
          var photos = card.querySelector("[data-place-photos]");
          if (photos) {
            photos.innerHTML =
              '<figure class="map-place__shot"><img src="' +
              photoUrl +
              '" alt="' +
              (cand.name || place.title) +
              '"/></figure>';
          }
        }
      })
      .catch(function () {});
  }

  function bindUi() {
    var btn = document.querySelector("[data-map-basemap]");
    if (btn && !btn._farolBound) {
      btn._farolBound = true;
      btn.addEventListener("click", function (ev) {
        ev.preventDefault();
        toggleSatelite();
      });
    }
    var box = lightboxEl();
    if (box && !box._farolBound) {
      box._farolBound = true;
      var dismiss = box.querySelector("[data-lightbox-close]");
      var prev = box.querySelector("[data-lightbox-prev]");
      var next = box.querySelector("[data-lightbox-next]");
      if (dismiss) {
        dismiss.addEventListener("click", function (ev) {
          ev.preventDefault();
          closeLightbox();
        });
      }
      if (prev) {
        prev.addEventListener("click", function (ev) {
          ev.preventDefault();
          stepLightbox(-1);
        });
      }
      if (next) {
        next.addEventListener("click", function (ev) {
          ev.preventDefault();
          stepLightbox(1);
        });
      }
      box.addEventListener("click", function (ev) {
        if (ev.target === box) closeLightbox();
      });
      document.addEventListener("keydown", function (ev) {
        if (box.hidden) return;
        if (ev.key === "Escape") closeLightbox();
        if (ev.key === "ArrowLeft") stepLightbox(-1);
        if (ev.key === "ArrowRight") stepLightbox(1);
      });
    }
  }

  window.FarolMapa = {
    refresh: refreshMap,
    ensure: ensureMap,
    toggleSatelite: toggleSatelite,
    showPlace: function () {
      showPlace(ENTREGA);
    },
  };

  document.addEventListener("farol:step", function (ev) {
    if (ev.detail && String(ev.detail.step) === "2") {
      bindUi();
      refreshMap();
    }
  });

  function boot() {
    bindUi();
    if (document.querySelector('.step-panel[data-step="2"]:not([hidden])')) {
      refreshMap();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
