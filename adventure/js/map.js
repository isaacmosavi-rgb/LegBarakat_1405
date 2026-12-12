var BarkatMap = (function () {
  var zoom = 1;
  var offsetX = 0;
  var offsetY = 0;
  var dragStart = null;
  var stationPositions = {};
  var previewTimer = 0;
  var touchPreviewId = "";
  var lastPointerType = "";
  var previewButton = null;

  function allPositions() {
    var positions = {};
    BarkatNorthernRoute.forEach(function (station) { positions[station.id] = station; });
    BarkatVillages.forEach(function (station) { positions[station.id] = station; });
    return positions;
  }

  function applyTransform() {
    var canvas = document.getElementById("map-canvas");
    if (canvas) canvas.style.transform = "translate(" + offsetX + "px," + offsetY + "px) scale(" + zoom + ")";
  }

  function render(state) {
    stationPositions = allPositions();
    var container = document.getElementById("map-stations");
    if (!container) return;
    hidePreview();
    var html = "";
    BarkatNorthernRoute.forEach(function (station) {
      html += stationButton(station, BarkatApp.stationStatus(station.id, state), true, state);
    });
    BarkatVillages.forEach(function (station) {
      html += stationButton(station, BarkatApp.stationStatus(station.id, state), false, state);
    });
    container.innerHTML = html;
    container.querySelectorAll(".station").forEach(function (button) {
      button.addEventListener("pointerenter", function (event) {
        if (event.pointerType !== "touch") showPreview(button);
      });
      button.addEventListener("pointerleave", function (event) {
        if (event.pointerType !== "touch") schedulePreviewHide();
      });
      button.addEventListener("focus", function () { showPreview(button); });
      button.addEventListener("blur", schedulePreviewHide);
      button.addEventListener("pointerdown", function (event) {
        lastPointerType = event.pointerType;
      });
      button.addEventListener("click", function (event) {
        if (eventIsTouchClick(event)) {
          if (touchPreviewId === button.dataset.station) {
            touchPreviewId = "";
            hidePreview();
            playSound("enter");
            BarkatApp.openStation(button.dataset.station);
          } else {
            touchPreviewId = button.dataset.station;
            showPreview(button);
            playSound("preview");
          }
          return;
        }
        hidePreview();
        playSound("enter");
        BarkatApp.openStation(button.dataset.station);
      });
    });
    applyTransform();
  }

  function eventIsTouchClick(event) {
    return event.detail > 0 && lastPointerType === "touch";
  }

  function playSound(effect) {
    if (window.BarkatAudio) BarkatAudio.play(effect);
  }

  function showPreview(button) {
    window.clearTimeout(previewTimer);
    var panel = document.getElementById("station-preview");
    if (!panel) return;
    var data = BarkatApp.previewFor(button.dataset.station);
    var status = button.classList.contains("status-locked") ? "قفل‌شده" :
      (button.classList.contains("status-completed") ? "تکمیل‌شده" : "آمادهٔ ماجراجویی");
    panel.innerHTML =
      '<div class="station-preview-heading"><div><small>' + status + '</small><b>' + BarkatApp.escape(data.name) +
      '</b></div></div><p class="station-preview-summary">' + BarkatApp.escape(data.summary) +
      '</p><div class="station-preview-leader"><img src="' + BarkatApp.escape(data.leaderPhoto) +
      '" alt="" aria-hidden="true"><span><b>' + BarkatApp.escape(data.leaderName) +
      '</b><small>' + BarkatApp.escape(data.leaderRole) + '</small></span></div><blockquote>«' +
      BarkatApp.escape(data.teaser) + '»</blockquote><small class="station-preview-hint">برای ورود، همین نشان را دوباره لمس کنید</small>';
    panel.setAttribute("aria-hidden", "false");
    panel.classList.add("visible");
    previewButton = button;
    positionPreview(button, panel);
    var leaderImage = panel.querySelector(".station-preview-leader img");
    leaderImage.addEventListener("error", function () {
      leaderImage.src = "assets/images/ui/student-default-96.png";
    }, { once: true });
  }

  function positionPreview(button, panel) {
    var rect = button.getBoundingClientRect();
    var panelWidth = panel.getBoundingClientRect().width;
    var left = Math.max(12, Math.min(window.innerWidth - panelWidth - 12, rect.left + rect.width / 2 - panelWidth / 2));
    panel.style.left = Math.round(left) + "px";
    panel.style.top = Math.round(rect.bottom + 10) + "px";
    var panelRect = panel.getBoundingClientRect();
    if (panelRect.bottom > window.innerHeight - 12) {
      panel.style.top = Math.max(12, Math.round(rect.top - panelRect.height - 10)) + "px";
    }
  }

  function repositionPreview() {
    var panel = document.getElementById("station-preview");
    if (previewButton && panel && panel.classList.contains("visible")) {
      positionPreview(previewButton, panel);
    }
  }

  function hidePreview() {
    window.clearTimeout(previewTimer);
    var panel = document.getElementById("station-preview");
    if (!panel) return;
    panel.classList.remove("visible");
    panel.setAttribute("aria-hidden", "true");
    previewButton = null;
  }

  function schedulePreviewHide() {
    window.clearTimeout(previewTimer);
    previewTimer = window.setTimeout(hidePreview, 600);
  }

  function stationButton(station, status, northern, state) {
    var record = state.stations[station.id];
    var markerImage = station.markerImage ? '<img class="station-village-art" src="' + BarkatApp.escape(station.markerImage) +
      '" alt="" aria-hidden="true" loading="lazy" decoding="async">' : "";
    var icon = status === "active" && station.isSchool ? "🏫" : BarkatApp.statusIcon(status, "station-state-icon");
    var environmentalBadge = station.feature && station.feature !== "محل پیوند دو مسیر" ?
      '<span class="station-feature">' + BarkatApp.escape(station.feature) + "</span>" : "";
    var score = record && record.score ? '<span class="station-score">' + record.score + " امتیاز</span>" : "";
    var label = status === "locked" ? "قفل‌شده" : (status === "completed" ? "تکمیل‌شده" : "فعال");
    return '<button class="station status-' + status + (northern ? " is-north" : "") + (station.isSchool ? " is-school" : "") +
      '" type="button" data-station="' + station.id + '" style="left:' + station.x + "%;top:" + station.y +
      '%" aria-label="' + BarkatApp.escape(station.name) + "، " + label +
      '" aria-describedby="station-preview"><span class="station-marker"><span>' + icon +
      '</span>' + markerImage + '</span><span class="station-label">' + BarkatApp.escape(station.name) + "</span>" +
      environmentalBadge + score + "</button>";
  }

  function setZoom(next) {
    zoom = Math.max(.82, Math.min(1.8, next));
    applyTransform();
  }

  function bind() {
    document.getElementById("zoom-in").addEventListener("click", function () { setZoom(zoom + .15); });
    document.getElementById("zoom-out").addEventListener("click", function () { setZoom(zoom - .15); });
    document.getElementById("reset-map").addEventListener("click", function () {
      zoom = 1; offsetX = 0; offsetY = 0; applyTransform();
    });
    var viewport = document.getElementById("map-viewport");
    window.addEventListener("scroll", repositionPreview, true);
    window.addEventListener("resize", repositionPreview);
    viewport.addEventListener("pointerdown", function (event) {
      if (event.target.closest(".station, .map-controls")) return;
      dragStart = { x: event.clientX, y: event.clientY, offsetX: offsetX, offsetY: offsetY };
      viewport.classList.add("dragging");
      viewport.setPointerCapture(event.pointerId);
    });
    viewport.addEventListener("pointermove", function (event) {
      if (!dragStart) return;
      offsetX = dragStart.offsetX + event.clientX - dragStart.x;
      offsetY = dragStart.offsetY + event.clientY - dragStart.y;
      applyTransform();
    });
    function stopDrag() {
      dragStart = null;
      viewport.classList.remove("dragging");
    }
    viewport.addEventListener("pointerup", stopDrag);
    viewport.addEventListener("pointercancel", stopDrag);
    viewport.addEventListener("wheel", function (event) {
      event.preventDefault();
      setZoom(zoom + (event.deltaY < 0 ? .08 : -.08));
    }, { passive: false });
  }

  function getPositions() { return stationPositions; }
  return { render: render, bind: bind, positions: getPositions };
})();
