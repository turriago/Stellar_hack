(function () {
  var root = document.querySelector("[data-actor-flow]");
  if (!root) return;

  var steps = root.querySelectorAll(".actor-steps button");
  var panels = root.querySelectorAll(".step-panel");
  var mission = document.getElementById("mission-text");
  var UNIT_TOY = 30000;
  var MIN_CUSTOM = 2000;
  var APORTE_KEY = "farolAporte";
  var LEAD_PLATA =
    "Elige tus juguetes y confirma. El dinero entra a la caja segura en dos toques.";
  var LEAD_FISICO =
    "¿Ya tienes el juguete? Regístralo y llévalo al punto de entrega. Sin pago.";
  var HINT_DEFAULT =
    "Escribe cuánto quieres aportar (mín. $2.000). Los chips de arriba son atajos.";
  var HINT_FISICO =
    "Si llevas más de 3, escribe cuántos. Sin pago.";
  var MIN_FISICO_CUSTOM = 4;

  function money(n) {
    return "$" + Number(n).toLocaleString("es-CO");
  }

  function parseMoneyInput(raw) {
    if (!raw) return 0;
    var digits = String(raw).replace(/[^\d]/g, "");
    return digits ? Number(digits) : 0;
  }

  function formatMoneyInput(n) {
    if (!n) return "";
    return Number(n).toLocaleString("es-CO");
  }

  function customInput() {
    return root.querySelector("[data-aporte-custom]");
  }

  function customHint() {
    return document.getElementById("aporte-custom-hint");
  }

  function clearPlataChips() {
    root.querySelectorAll('[data-chip-group="plata"] .chip').forEach(function (c) {
      c.classList.remove("is-on");
    });
  }

  function clearCustomAmount() {
    var input = customInput();
    if (input) input.value = "";
    var hint = customHint();
    if (hint) hint.textContent = HINT_DEFAULT;
  }

  function fisicoCustomInput() {
    return root.querySelector("[data-fisico-custom]");
  }

  function fisicoHint() {
    return document.getElementById("aporte-fisico-hint");
  }

  function clearFisicoChips() {
    root.querySelectorAll('[data-chip-group="fisico"] .chip').forEach(function (c) {
      c.classList.remove("is-on");
    });
  }

  function clearFisicoCustom() {
    var input = fisicoCustomInput();
    if (input) input.value = "";
    var hint = fisicoHint();
    if (hint) hint.textContent = HINT_FISICO;
  }

  function toyEquivLabel(amount) {
    var eq = amount / UNIT_TOY;
    if (eq <= 0) return "";
    if (eq < 0.05) return "Menos de un juguete · suma a la meta";
    if (Math.abs(eq - 1) < 0.01) return "Equivale a 1 juguete";
    if (eq < 1) {
      return "Equivale a ~" + eq.toFixed(2).replace(".", ",") + " de un juguete";
    }
    var rounded = Math.round(eq * 100) / 100;
    var text = String(rounded).replace(".", ",");
    return "Equivale a ~" + text + " juguetes";
  }

  function aporteSection() {
    return root.querySelector('.step-panel[data-step="4"]');
  }

  function currentMode() {
    var section = aporteSection();
    return (section && section.getAttribute("data-aporte-mode")) || "plata";
  }

  function setMode(mode) {
    var section = aporteSection();
    if (!section) return;
    mode = mode === "fisico" ? "fisico" : "plata";
    section.setAttribute("data-aporte-mode", mode);

    section.querySelectorAll("[data-aporte-mode-btn]").forEach(function (btn) {
      var on = btn.getAttribute("data-aporte-mode-btn") === mode;
      btn.classList.toggle("is-on", on);
      btn.setAttribute("aria-selected", on ? "true" : "false");
    });

    section.querySelectorAll("[data-aporte-panel]").forEach(function (panel) {
      var on = panel.getAttribute("data-aporte-panel") === mode;
      panel.hidden = !on;
    });

    var lead = section.querySelector("[data-aporte-lead]");
    if (lead) lead.textContent = mode === "fisico" ? LEAD_FISICO : LEAD_PLATA;

    var confirmLabel = root.querySelector("[data-confirm-label]");
    if (confirmLabel && !root.querySelector("[data-confirm-aporte].is-loading")) {
      confirmLabel.textContent =
        mode === "fisico" ? "Registrar juguete" : "Confirmar aporte";
    }

    updateAporteUi();
  }

  function selectedChip(mode) {
    mode = mode || currentMode();
    return root.querySelector(
      '[data-chip-group="' + mode + '"] .chip.is-on'
    );
  }

  function tipOn() {
    var tip = root.querySelector("[data-tip-toggle]");
    return !!(tip && tip.classList.contains("is-on"));
  }

  function tipAmountInput() {
    return root.querySelector("[data-tip-amount]");
  }

  function syncTipFields() {
    var fields = document.getElementById("aporte-tip-fields");
    var on = tipOn();
    if (fields) fields.hidden = !on;
  }

  function readTipAmount() {
    if (!tipOn()) return 0;
    var input = tipAmountInput();
    return input ? parseMoneyInput(input.value) : 0;
  }

  function readAporte() {
    var mode = currentMode();
    var chip = selectedChip(mode);
    var toys = chip ? Number(chip.getAttribute("data-toys") || 0) : 0;
    if (mode === "fisico") {
      var tipF = readTipAmount();
      var tipActiveF = tipOn();
      var fisicoInput = fisicoCustomInput();
      var customToys = fisicoInput ? parseMoneyInput(fisicoInput.value) : 0;
      if (customToys > 0) {
        var hint = fisicoHint();
        var ok = customToys >= MIN_FISICO_CUSTOM;
        if (hint) {
          hint.textContent = ok
            ? customToys +
              (customToys === 1 ? " juguete" : " juguetes") +
              " · sin pago"
            : "Escribe 4 o más (para 1–3 usa los atajos de arriba)";
        }
        return {
          mode: "fisico",
          custom: true,
          toys: customToys,
          amount: 0,
          tip: tipF,
          tipOn: tipActiveF,
          total: tipF,
          valid: ok,
        };
      }
      return {
        mode: "fisico",
        custom: false,
        toys: toys,
        amount: 0,
        tip: tipF,
        tipOn: tipActiveF,
        total: tipF,
        valid: toys > 0,
      };
    }

    var input = customInput();
    var customAmount = input ? parseMoneyInput(input.value) : 0;
    var tip = readTipAmount();
    var tipActive = tipOn();

    if (customAmount > 0) {
      var ok = customAmount >= MIN_CUSTOM;
      var hint = customHint();
      if (hint) {
        hint.textContent = ok
          ? toyEquivLabel(customAmount)
          : "Mínimo $" + MIN_CUSTOM.toLocaleString("es-CO");
      }
      return {
        mode: "plata",
        custom: true,
        toys: Math.round((customAmount / UNIT_TOY) * 100) / 100,
        amount: customAmount,
        tip: tip,
        tipOn: tipActive,
        total: customAmount + tip,
        valid: ok,
      };
    }

    var amount = chip ? Number(chip.getAttribute("data-amount") || 0) : 0;
    return {
      mode: "plata",
      custom: false,
      toys: toys,
      amount: amount,
      tip: tip,
      tipOn: tipActive,
      total: amount + tip,
      valid: amount > 0,
    };
  }

  function updateAporteUi() {
    var data = readAporte();
    var totalEl = document.getElementById("aporte-total");
    var unit = data.toys === 1 ? "juguete" : "juguetes";

    if (totalEl) {
      if (data.mode === "fisico") {
        if (!data.valid && data.custom) {
          totalEl.textContent = "Escribe 4 o más juguetes";
        } else if (data.tip > 0) {
          totalEl.textContent =
            data.toys +
            " " +
            unit +
            " sin pago · propina " +
            money(data.tip);
        } else {
          totalEl.textContent =
            data.toys + " " + unit + " · sin pago";
        }
      } else if (data.custom && !data.valid) {
        totalEl.textContent =
          "Monto mínimo $" + MIN_CUSTOM.toLocaleString("es-CO");
      } else if (data.tip > 0) {
        totalEl.textContent =
          money(data.total) +
          " · caja " +
          money(data.amount) +
          " + propina " +
          money(data.tip);
      } else {
        totalEl.textContent = money(data.total) + " · Caja segura";
      }
    }

    var resumenEl = document.getElementById("aporte-resumen");
    if (resumenEl) {
      if (data.mode === "fisico") {
        resumenEl.textContent =
          data.toys + " " + unit + " físico · sin pago";
      } else if (data.custom) {
        resumenEl.textContent = "Aporte libre · " + money(data.amount);
      } else {
        resumenEl.textContent =
          data.toys + " " + unit + " · " + money(data.amount);
      }
    }
    return data;
  }

  function makeRegistroId() {
    var n = 40 + Math.floor(Math.random() * 50);
    var a = String.fromCharCode(65 + Math.floor(Math.random() * 26));
    var seq = String(Math.floor(Math.random() * 90) + 10);
    return "GAL-" + n + "-" + a + seq;
  }

  function formatReciboFecha(iso) {
    var d = iso ? new Date(iso) : new Date();
    if (isNaN(d.getTime())) d = new Date();
    return d.toLocaleString("es-CO", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function defaultAporteDemo() {
    return {
      mode: "plata",
      custom: false,
      toys: 2,
      amount: 60000,
      tip: 0,
      tipOn: false,
      total: 60000,
      status: "resguardo",
      id: "GAL-042-A07",
      when: new Date().toISOString(),
    };
  }

  function readStoredAporte() {
    try {
      var raw = sessionStorage.getItem(APORTE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (err) {
      return null;
    }
  }

  function writeStoredAporte(data) {
    try {
      sessionStorage.setItem(APORTE_KEY, JSON.stringify(data));
    } catch (err) {
      /* ignore */
    }
  }

  function initialStatus(mode) {
    return mode === "fisico" ? "pendiente" : "resguardo";
  }

  function normalizeStatus(data) {
    if (!data) return "resguardo";
    if (data.status === "completado" || data.status === "completo") {
      return "completado";
    }
    if (data.status === "pendiente" || data.status === "resguardo") {
      return data.status;
    }
    return data.mode === "fisico" ? "pendiente" : "resguardo";
  }

  function estadoMeta(data) {
    var status = normalizeStatus(data);
    if (status === "completado") {
      return {
        status: "completado",
        label: "Completado",
        html:
          '<span class="status-dot status-dot--ok"></span>Completado',
        stamp: "Completado",
        stampOk: true,
      };
    }
    if (data.mode === "fisico") {
      return {
        status: "pendiente",
        label: "Pendiente de recepción",
        html:
          '<span class="status-dot status-dot--recauda"></span>Pendiente de recepción',
        stamp: "Pendiente",
        stampOk: false,
      };
    }
    return {
      status: "resguardo",
      label: "En resguardo",
      html:
        '<span class="status-dot status-dot--resguardo"></span>En resguardo',
      stamp: "En resguardo",
      stampOk: false,
    };
  }

  function persistAporte(data) {
    writeStoredAporte({
      mode: data.mode,
      custom: !!data.custom,
      toys: data.toys,
      amount: data.amount,
      tip: data.tip,
      tipOn: data.tipOn,
      total: data.total,
      status: initialStatus(data.mode),
      id: makeRegistroId(),
      when: new Date().toISOString(),
    });
  }

  function setTipRow(tip) {
    var tipRow = root.querySelector("[data-recibo-propina]");
    var tipCell = document.getElementById("aporte-propina-recibo");
    if (!tipRow || !tipCell) return;
    if (tip > 0) {
      tipRow.hidden = false;
      tipCell.textContent = money(tip) + " · no va a juguetes";
    } else {
      tipRow.hidden = true;
      tipCell.textContent = "—";
    }
  }

  function setReciboStamp(meta) {
    var stamp = root.querySelector("[data-recibo-stamp]");
    var stampText = root.querySelector("[data-recibo-stamp-text]");
    if (stamp) {
      stamp.classList.toggle("stamp--ok", !!meta.stampOk);
      stamp.classList.toggle("stamp--resguardo", !meta.stampOk);
    }
    if (stampText) stampText.textContent = meta.stamp;
  }

  function setReciboNext(mode) {
    root.querySelectorAll("[data-recibo-next]").forEach(function (el) {
      el.hidden = el.getAttribute("data-recibo-next") !== mode;
    });
  }

  function syncCompletarBtn(data, meta) {
    var btn = root.querySelector("[data-recibo-completar]");
    if (!btn) return;
    var done = meta.status === "completado";
    btn.hidden = done;
    if (done) return;
    btn.textContent =
      data.mode === "fisico"
        ? "Confirmar recepción"
        : "Marcar como completado";
  }

  function completeAporteStatus() {
    var data = readStoredAporte();
    if (!data || (!data.toys && !data.amount && !data.total)) {
      data = defaultAporteDemo();
    }
    if (normalizeStatus(data) === "completado") return;
    data.status = "completado";
    data.completedAt = new Date().toISOString();
    writeStoredAporte(data);
    restoreAporteResumen();
  }

  function restoreAporteResumen() {
    var resumenEl = document.getElementById("aporte-resumen");
    var destinoEl = document.getElementById("aporte-destino");
    var estadoEl = document.getElementById("aporte-estado");
    if (!resumenEl) return;

    var data = readStoredAporte();
    if (!data || (!data.toys && !data.amount && !data.total)) {
      data = defaultAporteDemo();
    }
    data.status = normalizeStatus(data);

    var fisico = data.mode === "fisico";
    var unit = Number(data.toys) === 1 ? "juguete" : "juguetes";
    var base = data.amount || 0;
    if (!fisico && !base && data.total) {
      base = data.total - (data.tip || 0);
    }

    var destino = fisico
      ? "Coliseo Municipal · Cra. 26 #13-122"
      : "Caja segura · Galapa";
    var meta = estadoMeta(data);

    if (fisico) {
      resumenEl.textContent =
        data.toys + " " + unit + " físico · sin pago en línea";
    } else if (data.custom) {
      resumenEl.textContent = "Aporte libre · " + money(base);
    } else {
      resumenEl.textContent =
        data.toys + " " + unit + " · " + money(base);
    }

    if (destinoEl) destinoEl.textContent = destino;
    if (estadoEl) estadoEl.innerHTML = meta.html;
    setTipRow(Number(data.tip) || 0);
    setReciboStamp(meta);
    setReciboNext(fisico ? "fisico" : "plata");
    syncCompletarBtn(data, meta);

    var idEl = document.getElementById("recibo-id");
    var fechaEl = document.getElementById("recibo-fecha");
    var tipoEl = document.getElementById("recibo-tipo");
    var destCert = document.getElementById("recibo-destino");
    var estCert = document.getElementById("recibo-estado");
    if (idEl) idEl.textContent = data.id || makeRegistroId();
    if (fechaEl) fechaEl.textContent = formatReciboFecha(data.when);
    if (tipoEl) {
      tipoEl.textContent = fisico
        ? "Juguete físico · sin pago en línea"
        : data.custom
          ? "Con plata · monto libre"
          : "Con plata";
    }
    if (destCert) destCert.textContent = destino;
    if (estCert) estCert.textContent = meta.label;
  }

  function certOverlay() {
    return document.getElementById("cert-overlay");
  }

  function fillCertificate() {
    var data = null;
    try {
      var raw = sessionStorage.getItem(APORTE_KEY);
      if (raw) data = JSON.parse(raw);
    } catch (err) {
      data = null;
    }
    if (!data || (!data.toys && !data.amount && !data.total)) {
      data = defaultAporteDemo();
    }

    var fisico = data.mode === "fisico";
    var unit = Number(data.toys) === 1 ? "juguete" : "juguetes";
    var base = data.amount || 0;
    if (!fisico && !base && data.total) {
      base = data.total - (data.tip || 0);
    }
    var aporteText = fisico
      ? data.toys + " " + unit + " físico · sin pago en línea"
      : data.custom
        ? "Aporte libre · " + money(base)
        : data.toys + " " + unit + " · " + money(base);
    var destino = fisico
      ? "Coliseo Municipal · Cra. 26 #13-122"
      : "Caja segura · Galapa";
    var meta = estadoMeta(data);
    var tipo = fisico
      ? "Juguete físico"
      : data.custom
        ? "Con plata · monto libre"
        : "Con plata";

    var set = function (sel, text) {
      var el = root.querySelector(sel) || document.querySelector(sel);
      if (el) el.textContent = text;
    };

    set("[data-cert-id]", data.id || makeRegistroId());
    set("[data-cert-fecha]", formatReciboFecha(data.when));
    set("[data-cert-aporte]", aporteText);
    set("[data-cert-tipo]", tipo);
    set("[data-cert-destino]", destino);
    set("[data-cert-estado]", meta.label);

    var tipRow = document.querySelector("[data-cert-propina-row]");
    var tipEl = document.querySelector("[data-cert-propina]");
    if (tipRow && tipEl) {
      if (data.tip > 0) {
        tipRow.hidden = false;
        tipEl.textContent = money(data.tip) + " · no va a juguetes";
      } else {
        tipRow.hidden = true;
        tipEl.textContent = "—";
      }
    }

  }

  function openCertificate() {
    restoreAporteResumen();
    fillCertificate();
    var overlay = certOverlay();
    if (!overlay) return;
    overlay.hidden = false;
    overlay.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-cert-open");
  }

  function closeCertificate() {
    var overlay = certOverlay();
    if (!overlay) return;
    overlay.hidden = true;
    overlay.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-cert-open");
  }

  function showStep(id) {
    var matched = false;
    for (var i = 0; i < panels.length; i++) {
      var panel = panels[i];
      var on = panel.getAttribute("data-step") === id;
      panel.hidden = !on;
      if (on) matched = true;
    }
    if (!matched && panels.length) {
      id = panels[0].getAttribute("data-step") || "1";
      panels[0].hidden = false;
    }
    for (var j = 0; j < steps.length; j++) {
      var btn = steps[j];
      var active = btn.getAttribute("data-step") === id;
      btn.setAttribute("aria-pressed", active ? "true" : "false");
      if (active && mission) {
        var tip = btn.getAttribute("data-mission");
        if (tip) mission.textContent = tip;
      }
    }
    var exactAll = root.hasAttribute("data-exact-all");
    var panel = root.querySelector('.step-panel[data-step="' + id + '"]');
    var isExact =
      exactAll || (panel && panel.classList.contains("exact-gate"));
    root.classList.toggle("is-exact", !!isExact);
    var url = new URL(window.location.href);
    url.searchParams.set("paso", id);
    window.history.replaceState({}, "", url);
    window.scrollTo({ top: 0, behavior: "smooth" });
    root.dispatchEvent(
      new CustomEvent("farol:step", {
        bubbles: true,
        detail: { step: String(id) },
      })
    );
    if (
      (String(id) === "1" || String(id) === "2") &&
      window.FarolMapa &&
      window.FarolMapa.refresh
    ) {
      window.FarolMapa.refresh();
    }
    if (String(id) === "5") restoreAporteResumen();
    if (String(id) === "6") bindWhatsAppInvite();
  }

  window.FarolActor = { showStep: showStep };

  for (var i = 0; i < steps.length; i++) {
    steps[i].addEventListener("click", function () {
      if (this.disabled || this.getAttribute("aria-disabled") === "true") return;
      showStep(this.getAttribute("data-step"));
    });
  }

  root.querySelectorAll("[data-goto]").forEach(function (el) {
    el.addEventListener("click", function () {
      if (this.disabled || this.getAttribute("aria-disabled") === "true") return;
      showStep(this.getAttribute("data-goto"));
    });
  });

  /* Fundación · Cotiza: solicitud → revisión → luego 40% (mock) */
  (function bindCotizaFlow() {
    var panel = root.querySelector('.step-panel[data-step="3"].scene--cotiza');
    var input = root.querySelector("[data-cotiza-file]");
    var primary = root.querySelector("[data-cotiza-primary]");
    if (!panel || !input || !primary) return;

    var primaryLabel = root.querySelector("[data-cotiza-primary-label]");
    var changeBtn = root.querySelector("[data-cotiza-change]");
    var approveBtn = root.querySelector("[data-cotiza-approve]");
    var uploadLabel = root.querySelector("[data-cotiza-upload-label]");
    var fileStatus = root.querySelector("[data-cotiza-file-status]");
    var reviewStatus = root.querySelector("[data-cotiza-review-status]");
    var anticipoStatus = root.querySelector("[data-cotiza-anticipo-status]");
    var empty = root.querySelector("[data-cotiza-empty]");
    var img = root.querySelector("[data-cotiza-img]");
    var pdfBox = root.querySelector("[data-cotiza-pdf]");
    var pdfName = root.querySelector("[data-cotiza-name]");

    var state = "sin_archivo";
    var currentFile = null;
    var previewUrl = null;

    function isReadableFile(file) {
      if (!file) return false;
      var type = String(file.type || "").toLowerCase();
      var name = String(file.name || "").toLowerCase();
      if (type.indexOf("image/") === 0) return true;
      if (type === "application/pdf") return true;
      if (/\.(pdf|jpe?g|png|gif|webp|heic)$/i.test(name)) return true;
      return false;
    }

    function clearPreview() {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        previewUrl = null;
      }
      if (img) {
        img.hidden = true;
        img.removeAttribute("src");
      }
      if (pdfBox) pdfBox.hidden = true;
      if (empty) {
        empty.hidden = false;
        empty.textContent = "Aún no hay archivo. Sube un PDF o una foto legible.";
      }
    }

    function renderPreview(file) {
      clearPreview();
      if (!file) return;
      if (empty) empty.hidden = true;
      var type = String(file.type || "").toLowerCase();
      var isPdf =
        type === "application/pdf" || /\.pdf$/i.test(String(file.name || ""));
      if (isPdf) {
        if (pdfBox) pdfBox.hidden = false;
        if (pdfName) pdfName.textContent = file.name || "cotizacion.pdf";
        return;
      }
      previewUrl = URL.createObjectURL(file);
      if (img) {
        img.hidden = false;
        img.src = previewUrl;
      }
    }

    function setPrimary(text, enabled, gotoStep) {
      if (primaryLabel) primaryLabel.textContent = text;
      else primary.textContent = text;
      primary.disabled = !enabled;
      primary.setAttribute("aria-disabled", enabled ? "false" : "true");
      if (gotoStep) primary.setAttribute("data-goto", gotoStep);
      else primary.removeAttribute("data-goto");
    }

    function applyState(next) {
      state = next;
      panel.setAttribute("data-cotiza-state", state);

      if (fileStatus) {
        fileStatus.textContent =
          state === "sin_archivo"
            ? "○ Pendiente"
            : "✓ Listo" +
              (currentFile && currentFile.name ? " · " + currentFile.name : "");
      }
      if (reviewStatus) {
        if (state === "sin_archivo" || state === "archivo_listo") {
          reviewStatus.textContent = "○ Pendiente";
        } else if (state === "en_revision") {
          reviewStatus.textContent = "… En revisión";
        } else {
          reviewStatus.textContent = "✓ Aprobada";
        }
      }
      if (anticipoStatus) {
        anticipoStatus.textContent =
          state === "aprobada"
            ? "○ Listo para pedir liberación"
            : "○ Bloqueado hasta revisión aprobada";
      }

      if (uploadLabel) {
        uploadLabel.textContent = currentFile
          ? "Cambiar archivo · " + currentFile.name
          : "Elegir PDF o foto";
      }

      if (changeBtn) {
        changeBtn.hidden = !(
          state === "en_revision" || state === "aprobada"
        );
      }
      if (approveBtn) {
        approveBtn.hidden = state !== "en_revision";
      }

      if (state === "sin_archivo") {
        setPrimary("Adjunta la cotización", false, null);
      } else if (state === "archivo_listo") {
        setPrimary("Enviar a revisión", true, null);
      } else if (state === "en_revision") {
        setPrimary("En revisión…", false, null);
      } else if (state === "aprobada") {
        setPrimary("Pedir liberación 40%", true, "4");
        var cotizaRef = root.querySelector("[data-anticipo-cotiza]");
        if (cotizaRef) {
          cotizaRef.textContent = currentFile && currentFile.name
            ? currentFile.name + " · revisión OK"
            : "Revisión OK";
        }
      }
    }

    function acceptFile(file) {
      if (!file) {
        currentFile = null;
        clearPreview();
        applyState("sin_archivo");
        return;
      }
      if (!isReadableFile(file)) {
        currentFile = null;
        clearPreview();
        if (empty) {
          empty.hidden = false;
          empty.textContent = "Formato no válido. Sube un PDF o una imagen.";
        }
        if (fileStatus) fileStatus.textContent = "○ No legible · usa PDF o foto";
        applyState("sin_archivo");
        return;
      }
      currentFile = file;
      renderPreview(file);
      applyState("archivo_listo");
    }

    input.addEventListener("change", function () {
      acceptFile((input.files && input.files[0]) || null);
    });

    primary.addEventListener("click", function (ev) {
      if (primary.disabled) {
        ev.preventDefault();
        return;
      }
      if (state === "archivo_listo") {
        ev.preventDefault();
        ev.stopPropagation();
        applyState("en_revision");
        return;
      }
      if (state === "aprobada") {
        var step = primary.getAttribute("data-goto");
        if (step) showStep(step);
      }
    });

    if (changeBtn) {
      changeBtn.addEventListener("click", function () {
        input.click();
      });
    }

    if (approveBtn) {
      approveBtn.addEventListener("click", function () {
        if (state !== "en_revision") return;
        applyState("aprobada");
      });
    }

    applyState("sin_archivo");
  })();

  root.querySelectorAll("[data-aporte-mode-btn]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      setMode(btn.getAttribute("data-aporte-mode-btn"));
    });
  });

  root.querySelectorAll("[data-chip-group]").forEach(function (row) {
    row.addEventListener("click", function (ev) {
      var chip = ev.target.closest(".chip");
      if (!chip || !row.contains(chip)) return;
      var chips = row.querySelectorAll(".chip");
      for (var c = 0; c < chips.length; c++) chips[c].classList.remove("is-on");
      chip.classList.add("is-on");
      if (row.getAttribute("data-chip-group") === "plata") {
        clearCustomAmount();
      }
      if (row.getAttribute("data-chip-group") === "fisico") {
        clearFisicoCustom();
      }
      updateAporteUi();
    });
  });

  var customEl = customInput();
  if (customEl) {
    customEl.addEventListener("input", function () {
      var n = parseMoneyInput(customEl.value);
      if (n > 0) {
        customEl.value = formatMoneyInput(n);
        clearPlataChips();
      } else {
        customEl.value = "";
        var hint = customHint();
        if (hint) hint.textContent = HINT_DEFAULT;
        var chip2 = root.querySelector(
          '[data-chip-group="plata"] .chip[data-toys="2"]'
        );
        if (chip2 && !selectedChip("plata")) {
          chip2.classList.add("is-on");
        }
      }
      updateAporteUi();
    });
    customEl.addEventListener("focus", function () {
      clearPlataChips();
    });
  }

  var fisicoEl = fisicoCustomInput();
  if (fisicoEl) {
    fisicoEl.addEventListener("input", function () {
      var n = parseMoneyInput(fisicoEl.value);
      if (n > 0) {
        fisicoEl.value = String(n);
        clearFisicoChips();
      } else {
        fisicoEl.value = "";
        var hint = fisicoHint();
        if (hint) hint.textContent = HINT_FISICO;
        var chip1 = root.querySelector(
          '[data-chip-group="fisico"] .chip[data-toys="1"]'
        );
        if (chip1 && !selectedChip("fisico")) {
          chip1.classList.add("is-on");
        }
      }
      updateAporteUi();
    });
    fisicoEl.addEventListener("focus", function () {
      clearFisicoChips();
    });
  }

  var tipToggle = root.querySelector("[data-tip-toggle]");
  if (tipToggle) {
    tipToggle.addEventListener("click", function () {
      var on = !tipToggle.classList.contains("is-on");
      tipToggle.classList.toggle("is-on", on);
      tipToggle.setAttribute("aria-pressed", on ? "true" : "false");
      syncTipFields();
      if (on) {
        var tipInput = tipAmountInput();
        if (tipInput) tipInput.focus();
      }
      updateAporteUi();
    });
  }

  var tipAmountEl = tipAmountInput();
  if (tipAmountEl) {
    tipAmountEl.addEventListener("input", function () {
      var n = parseMoneyInput(tipAmountEl.value);
      tipAmountEl.value = n > 0 ? formatMoneyInput(n) : "";
      if (!tipOn() && n > 0 && tipToggle) {
        tipToggle.classList.add("is-on");
        tipToggle.setAttribute("aria-pressed", "true");
        syncTipFields();
      }
      updateAporteUi();
    });
  }

  syncTipFields();

  var META_TOTAL = 60;
  var META_AVANCE = 42;

  function campanaUrl() {
    var url = new URL(window.location.href);
    url.searchParams.set("paso", "3");
    url.hash = "";
    return url.toString();
  }

  function buildWhatsAppInvite() {
    var faltan = Math.max(0, META_TOTAL - META_AVANCE);
    var metaEl = root.querySelector("[data-barrio-meta]");
    if (metaEl) {
      metaEl.textContent =
        "Faltan " + faltan + " juguetes para los " + META_TOTAL;
    }
    var msg =
      "Vecino: estamos juntando " +
      META_TOTAL +
      " juguetes para la novena en Villa Olímpica. Ya van " +
      META_AVANCE +
      ". ¿Sumas uno? " +
      campanaUrl();
    return "https://wa.me/?text=" + encodeURIComponent(msg);
  }

  function bindWhatsAppInvite() {
    var link = root.querySelector("[data-invitar-wa]");
    if (!link) return;
    var href = buildWhatsAppInvite();
    link.setAttribute("href", href);
  }

  bindWhatsAppInvite();

  var completarBtn = root.querySelector("[data-recibo-completar]");
  if (completarBtn) {
    completarBtn.addEventListener("click", function (ev) {
      ev.preventDefault();
      completeAporteStatus();
    });
  }

  var checkBtn = root.querySelector("[data-recibo-check]");
  if (checkBtn) {
    checkBtn.addEventListener("click", function (ev) {
      ev.preventDefault();
      openCertificate();
    });
  }

  var certBox = certOverlay();
  if (certBox) {
    var certClose = certBox.querySelector("[data-cert-close]");
    if (certClose) {
      certClose.addEventListener("click", function (ev) {
        ev.preventDefault();
        closeCertificate();
      });
    }
    certBox.addEventListener("click", function (ev) {
      if (ev.target === certBox) closeCertificate();
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && !certBox.hidden) closeCertificate();
    });
  }

  var confirmBtn = root.querySelector("[data-confirm-aporte]");
  if (confirmBtn) {
    var confirmLabel = confirmBtn.querySelector("[data-confirm-label]");
    confirmBtn.addEventListener("click", function () {
      if (confirmBtn.disabled) return;
      var data = updateAporteUi();
      if (!data.valid) {
        if (data.mode === "plata" && data.custom) {
          var hint = customHint();
          if (hint) {
            hint.textContent =
              "Mínimo $" + MIN_CUSTOM.toLocaleString("es-CO");
          }
          var input = customInput();
          if (input) input.focus();
        }
        if (data.mode === "fisico" && data.custom) {
          var fHint = fisicoHint();
          if (fHint) {
            fHint.textContent =
              "Escribe 4 o más (para 1–3 usa los atajos de arriba)";
          }
          var fInput = fisicoCustomInput();
          if (fInput) fInput.focus();
        }
        return;
      }
      persistAporte(data);
      confirmBtn.disabled = true;
      confirmBtn.classList.add("is-loading");
      var loadingText =
        data.mode === "fisico" ? "Registrando…" : "Confirmando…";
      var doneText =
        data.mode === "fisico" ? "Registrar juguete" : "Confirmar aporte";
      if (confirmLabel) confirmLabel.textContent = loadingText;
      window.setTimeout(function () {
        confirmBtn.disabled = false;
        confirmBtn.classList.remove("is-loading");
        if (confirmLabel) confirmLabel.textContent = doneText;
        showStep("5");
      }, 600);
    });
  }

  /* Veedor: Acta = trabajo; Liberar/Retener = desenlaces (no pasos libres) */
  (function bindVeedorFlow() {
    if (root.getAttribute("data-actor") !== "veedor") return;

    var confirmBtn = root.querySelector("[data-veedor-confirm]");
    var inconsistenciaBtn = root.querySelector("[data-veedor-inconsistencia]");
    var retenerBtn = root.querySelector("[data-veedor-retener]");
    var motivo = root.querySelector("[data-veedor-motivo]");
    var retenStatus = root.querySelector("[data-veedor-reten-status]");
    var retenDone = root.querySelectorAll("[data-veedor-reten-done]");
    var liberarTab = root.querySelector('[data-veedor-outcome="liberar"]');
    var retenerTab = root.querySelector('[data-veedor-outcome="retener"]');

    function unlockTab(tab) {
      if (!tab) return;
      tab.disabled = false;
      tab.removeAttribute("aria-disabled");
    }

    function syncRetenerCta() {
      if (!retenerBtn || !motivo) return;
      var ok = String(motivo.value || "").trim().length >= 8;
      retenerBtn.disabled = !ok;
      retenerBtn.setAttribute("aria-disabled", ok ? "false" : "true");
      if (retenStatus && !retenerBtn.classList.contains("is-done")) {
        retenStatus.textContent = ok
          ? "○ Listo para registrar"
          : "○ Motivo pendiente";
      }
    }

    if (confirmBtn) {
      confirmBtn.addEventListener("click", function () {
        unlockTab(liberarTab);
        showStep("2");
      });
    }

    if (inconsistenciaBtn) {
      inconsistenciaBtn.addEventListener("click", function () {
        unlockTab(retenerTab);
        showStep("3");
      });
    }

    if (motivo) {
      motivo.addEventListener("input", syncRetenerCta);
      syncRetenerCta();
    }

    if (retenerBtn) {
      retenerBtn.addEventListener("click", function () {
        if (retenerBtn.disabled) return;
        var text = String(motivo && motivo.value ? motivo.value : "").trim();
        if (text.length < 8) return;
        retenerBtn.classList.add("is-done");
        retenerBtn.disabled = true;
        retenerBtn.setAttribute("aria-disabled", "true");
        if (retenStatus) {
          retenStatus.textContent = "✓ Liberación retenida";
        }
        for (var d = 0; d < retenDone.length; d++) {
          retenDone[d].hidden = false;
        }
        if (motivo) motivo.readOnly = true;
      });
    }

    /* Si entran por ?paso=2|3 sin decisión, volver a Acta */
    var initialPaso = new URLSearchParams(window.location.search).get("paso");
    if (
      (initialPaso === "2" && liberarTab && liberarTab.disabled) ||
      (initialPaso === "3" && retenerTab && retenerTab.disabled)
    ) {
      window.setTimeout(function () {
        showStep("1");
      }, 0);
    }
  })();

  /* Fundación · Entrega: foto + factura → veedor (no libera 60%) */
  (function bindEntregaFlow() {
    var fotoInput = root.querySelector("[data-entrega-foto]");
    var facturaInput = root.querySelector("[data-entrega-factura]");
    var submit = root.querySelector("[data-entrega-submit]");
    if (!fotoInput || !facturaInput || !submit) return;

    var fotoLabel = root.querySelector("[data-entrega-foto-label]");
    var facturaLabel = root.querySelector("[data-entrega-factura-label]");
    var fotoStatus = root.querySelector("[data-entrega-foto-status]");
    var facturaStatus = root.querySelector("[data-entrega-factura-status]");
    var fotoEmpty = root.querySelector("[data-entrega-foto-empty]");
    var fotoImg = root.querySelector("[data-entrega-foto-img]");
    var facturaEmpty = root.querySelector("[data-entrega-factura-empty]");
    var facturaImg = root.querySelector("[data-entrega-factura-img]");
    var facturaPdf = root.querySelector("[data-entrega-factura-pdf]");
    var facturaName = root.querySelector("[data-entrega-factura-name]");

    var fotoFile = null;
    var facturaFile = null;
    var fotoUrl = null;
    var facturaUrl = null;

    function isImage(file) {
      if (!file) return false;
      var type = String(file.type || "").toLowerCase();
      var name = String(file.name || "").toLowerCase();
      return type.indexOf("image/") === 0 || /\.(jpe?g|png|gif|webp|heic)$/i.test(name);
    }

    function isReadableDoc(file) {
      if (!file) return false;
      var type = String(file.type || "").toLowerCase();
      var name = String(file.name || "").toLowerCase();
      if (isImage(file)) return true;
      if (type === "application/pdf" || /\.pdf$/i.test(name)) return true;
      return false;
    }

    function revoke(url) {
      if (url) URL.revokeObjectURL(url);
    }

    function syncCta() {
      var ready = !!(fotoFile && facturaFile);
      submit.disabled = !ready;
      submit.setAttribute("aria-disabled", ready ? "false" : "true");
    }

    function setFoto(file) {
      revoke(fotoUrl);
      fotoUrl = null;
      fotoFile = null;
      if (fotoImg) {
        fotoImg.hidden = true;
        fotoImg.removeAttribute("src");
      }
      if (fotoEmpty) {
        fotoEmpty.hidden = false;
        fotoEmpty.textContent = "Aún no hay foto.";
      }

      if (!file) {
        if (fotoStatus) fotoStatus.textContent = "○ Pendiente";
        if (fotoLabel) fotoLabel.textContent = "Foto de entrega";
        syncCta();
        return;
      }
      if (!isImage(file)) {
        if (fotoStatus) fotoStatus.textContent = "○ Usa una foto (imagen)";
        if (fotoEmpty) fotoEmpty.textContent = "Formato no válido. Sube una imagen.";
        if (fotoLabel) fotoLabel.textContent = "Foto de entrega";
        syncCta();
        return;
      }

      fotoFile = file;
      fotoUrl = URL.createObjectURL(file);
      if (fotoEmpty) fotoEmpty.hidden = true;
      if (fotoImg) {
        fotoImg.hidden = false;
        fotoImg.src = fotoUrl;
      }
      if (fotoStatus) fotoStatus.textContent = "✓ Listo · " + file.name;
      if (fotoLabel) fotoLabel.textContent = "Cambiar foto · " + file.name;
      syncCta();
    }

    function setFactura(file) {
      revoke(facturaUrl);
      facturaUrl = null;
      facturaFile = null;
      if (facturaImg) {
        facturaImg.hidden = true;
        facturaImg.removeAttribute("src");
      }
      if (facturaPdf) facturaPdf.hidden = true;
      if (facturaEmpty) {
        facturaEmpty.hidden = false;
        facturaEmpty.textContent = "Aún no hay factura.";
      }

      if (!file) {
        if (facturaStatus) facturaStatus.textContent = "○ Pendiente";
        if (facturaLabel) facturaLabel.textContent = "Factura";
        syncCta();
        return;
      }
      if (!isReadableDoc(file)) {
        if (facturaStatus) facturaStatus.textContent = "○ PDF o foto legible";
        if (facturaEmpty) {
          facturaEmpty.textContent = "Formato no válido. Sube PDF o imagen.";
        }
        if (facturaLabel) facturaLabel.textContent = "Factura";
        syncCta();
        return;
      }

      facturaFile = file;
      var type = String(file.type || "").toLowerCase();
      var isPdf = type === "application/pdf" || /\.pdf$/i.test(String(file.name || ""));
      if (facturaEmpty) facturaEmpty.hidden = true;
      if (isPdf) {
        if (facturaPdf) facturaPdf.hidden = false;
        if (facturaName) facturaName.textContent = file.name || "factura.pdf";
      } else {
        facturaUrl = URL.createObjectURL(file);
        if (facturaImg) {
          facturaImg.hidden = false;
          facturaImg.src = facturaUrl;
        }
      }
      if (facturaStatus) facturaStatus.textContent = "✓ Listo · " + file.name;
      if (facturaLabel) facturaLabel.textContent = "Cambiar factura · " + file.name;
      syncCta();
    }

    fotoInput.addEventListener("change", function () {
      setFoto((fotoInput.files && fotoInput.files[0]) || null);
    });
    facturaInput.addEventListener("change", function () {
      setFactura((facturaInput.files && facturaInput.files[0]) || null);
    });

    syncCta();
  })();

  setMode("plata");

  var initial =
    new URLSearchParams(window.location.search).get("paso") ||
    (steps[0] && steps[0].getAttribute("data-step")) ||
    "1";
  showStep(initial);
})();
