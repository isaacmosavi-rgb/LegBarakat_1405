var AdventureState = BarkatStorage.load();
var BarkatApp = (function () {
  var toastTimer = 0;
  var activeStudentId = "";
  var adminOnlySession = false;

  function escape(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (character) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character];
    });
  }

  function updateAudioButton(enabled) {
    var button = document.getElementById("audio-toggle");
    if (!button) return;
    button.textContent = enabled ? "🔊 صدا" : "🔇 صدا";
    button.setAttribute("aria-label", enabled ? "خاموش کردن صدای محیط" : "روشن کردن صدای محیط");
    button.setAttribute("aria-pressed", enabled ? "true" : "false");
  }

  function villageById(id) {
    return BarkatVillages.find(function (village) { return village.id === id; }) ||
      BarkatNorthernRoute.find(function (village) { return village.id === id; }) || null;
  }

  function previewFor(id) {
    var village = villageById(id) || {};
    var data = Object.assign({}, village, AdventureState.villageEdits[id] || {});
    var students = BarkatAuth.allStudents().filter(function (student) { return student.villageId === id; });
    var leader = students.find(function (student) { return student.isLeader === true; }) || students[0] || null;
    var details = [];
    if (data.feature && data.feature !== "در حال تکمیل") details.push(data.feature);
    if (data.crops && data.crops !== "در حال تکمیل") details.push("محصولات: " + data.crops);
    if (data.capacity && data.capacity !== "در حال تکمیل") details.push("ظرفیت: " + data.capacity);
    return {
      name: data.name || "ایستگاه روستایی",
      summary: data.description || details.join(" · ") || (data.isSchool ?
        "ایستگاه پایانی؛ آزمون دانش و مهارت کشاورزی." :
        "چالش محلی و آزمون کشاورزی در انتظارت است."),
      leaderName: leader ? leader.name : "سفیر روستا",
      leaderRole: leader ? "سردستهٔ هنرجویان · " + (leader.role || leader.field || "سفیر روستا") : "سردستهٔ هنرجویان",
      leaderPhoto: leader && leader.photo ? leader.photo : "assets/images/generated/student-leader-sample-v2.jpg",
      teaser: data.teaser || "فکر می‌کنی از پس چالش این روستا بربیایی؟ منتظرتیم!"
    };
  }

  function recordFor(id, state) {
    if (!state.stations[id]) {
      state.stations[id] = { localDone: false, educationalDone: false, completed: false, score: 0, badge: false };
    }
    return state.stations[id];
  }

  function stationStatus(id, state) {
    var override = state.statusOverrides[id];
    if (override === "active" || override === "locked" || override === "completed") return override;
    var record = state.stations[id];
    if (record && record.completed) return "completed";
    var mainIndex = BarkatVillages.findIndex(function (v) { return v.id === id; });
    if (mainIndex < 0) return "locked";
    if (mainIndex === 0) return "active";
    var previous = state.stations[BarkatVillages[mainIndex - 1].id];
    return previous && previous.completed ? "active" : "locked";
  }

  function persist() {
    if (activeStudentId) {
      AdventureState.studentProfiles[activeStudentId] = {
        score: AdventureState.score,
        stations: AdventureState.stations,
        awardEvents: AdventureState.awardEvents
      };
    }
    var saved = BarkatStorage.save(AdventureState);
    if (!saved) toast("ذخیره‌سازی در این مرورگر انجام نشد؛ یک نسخهٔ پشتیبان دریافت کن.");
    return saved;
  }

  function toast(message) {
    var element = document.getElementById("toast");
    if (!element) return;
    element.textContent = message;
    element.classList.add("visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { element.classList.remove("visible"); }, 3000);
  }

  function render() {
    var completed = BarkatVillages.filter(function (village) {
      return AdventureState.stations[village.id] && AdventureState.stations[village.id].completed;
    }).length;
    var percent = Math.round(completed / BarkatVillages.length * 100);
    var badges = BarkatScoring.earnedBadges(AdventureState);
    document.getElementById("player-name-label").textContent = AdventureState.playerName || "ماجراجو";
    document.getElementById("badge-count").textContent = faNumber(badges);
    document.getElementById("score-count").textContent = faNumber(AdventureState.score);
    document.getElementById("map-score").textContent = faNumber(AdventureState.score);
    document.getElementById("map-badges").textContent = faNumber(badges);
    document.getElementById("completed-count").textContent = faNumber(completed);
    document.getElementById("progress-value").textContent = faNumber(percent) + "٪";
    document.getElementById("progress-bar").style.width = percent + "%";
    document.getElementById("journal-percent").textContent = faNumber(percent) + "٪";
    document.getElementById("champion-card").hidden = completed !== BarkatVillages.length;
    BarkatMap.render(AdventureState);
    renderJournal();
    renderRankings();
  }

  function faNumber(value) {
    return Number(value || 0).toLocaleString("fa-IR");
  }

  function statusIcon(status, className) {
    var file = status === "locked" ? "icon-lock-96.png" :
      (status === "completed" ? "icon-completed-96.png" : "icon-unlocked-96.png");
    return '<img class="' + className + '" src="assets/images/ui/' + file +
      '" alt="" aria-hidden="true" loading="lazy" decoding="async">';
  }

  function renderJournal() {
    var activeRows = BarkatVillages.map(function (village) {
      var status = stationStatus(village.id, AdventureState);
      var record = AdventureState.stations[village.id] || {};
      return '<article class="journal-item ' + status + (status === "completed" ? " done" : "") + '"><span class="journal-icon">' +
        statusIcon(status, "status-icon") +
        "</span><span><b>" + escape(village.name) + '</b><small>' + (status === "completed" ? "دو مأموریت انجام شده" :
          status === "active" ? "ایستگاه بعدی تو" : "برای ادامهٔ مسیر قفل است") + "</small></span><span class=\"journal-points\">" +
        (record.score ? faNumber(record.score) + " امتیاز" : "—") + "</span></article>";
    }).join("");
    var northRows = BarkatNorthernRoute.map(function (village) {
      var status = stationStatus(village.id, AdventureState);
      return '<article class="journal-item ' + status + '"><span class="journal-icon">' + statusIcon(status, "status-icon") +
        '</span><span><b>' + escape(village.name) +
        '</b><small>مسیر شمال به جنوب' + (status === "locked" ? " · در نسخهٔ نخست قفل" : "") +
        '</small></span><span class="journal-points">—</span></article>';
    }).join("");
    document.getElementById("journal-list").innerHTML =
      '<h3 class="journal-group-title">مسیر فعال · جنوب به شمال</h3>' + activeRows +
      '<h3 class="journal-group-title">مسیر شمال به جنوب</h3>' + northRows;
  }

  function renderRankings() {
    var allVillages = BarkatNorthernRoute.concat(BarkatVillages);
    var rows = allVillages.map(function (village, index) {
      var record = AdventureState.stations[village.id] || {};
      var edits = AdventureState.challengeEdits[village.id] || {};
      var configured = (BarkatChallenges.local[village.id] || edits.local ? 1 : 0) +
        (BarkatChallenges.educational[village.id] || edits.educational ? 1 : 0);
      var studentCount = BarkatAuth.allStudents().filter(function (student) { return student.villageId === village.id; }).length;
      var participantCount = studentCount + ((record.localDone || record.educationalDone) ? 1 : 0);
      return {
        village: village,
        record: record,
        challenges: configured,
        participants: participantCount,
        order: village.order || index + 1
      };
    }).sort(function (a, b) { return (b.record.score || 0) - (a.record.score || 0) || a.order - b.order; });
    document.getElementById("ranking-body").innerHTML = rows.map(function (row, index) {
      return "<tr><td>" + faNumber(index + 1) + "</td><td>" + escape(row.village.name) + "</td><td>" +
        faNumber(row.challenges) + "</td><td>" + faNumber(row.participants) + "</td><td>" +
        faNumber(row.record.score || 0) + "</td><td>" + (row.record.badge ?
          '<img class="ranking-badge-icon" src="assets/images/ui/badge-village-128.png" alt="" loading="lazy" decoding="async"> نشان روستا' : "—") +
        "</td></tr>";
    }).join("");
  }

  function openStation(id) {
    var village = villageById(id);
    if (!village) return;
    var status = stationStatus(id, AdventureState);
    if (status === "locked") {
      toast("این ایستگاه هنوز قفل است؛ چالش‌های ایستگاه فعال را کامل کن.");
      return;
    }
    BarkatVillageUI.render(id, AdventureState);
    document.getElementById("village-modal").hidden = false;
    document.body.classList.add("modal-open");
    document.getElementById("close-village").focus();
  }

  function closeStation() {
    document.getElementById("village-modal").hidden = true;
    document.body.classList.remove("modal-open");
  }

  function openPanel(panelId) {
    BarkatAudio.play("click");
    document.querySelectorAll(".app-panel").forEach(function (panel) {
      panel.classList.toggle("active", panel.id === panelId);
    });
    document.querySelectorAll(".nav-tab").forEach(function (tab) {
      tab.classList.toggle("active", tab.dataset.panel === panelId);
    });
    if (panelId === "map-view") render();
  }

  function showGame() {
    document.getElementById("welcome").hidden = true;
    document.getElementById("game").hidden = false;
    render();
  }

  function start() {
    var studentId = document.getElementById("student-account").value;
    var passwordInput = document.getElementById("student-password");
    var button = document.getElementById("start-adventure");
    if (!studentId || !passwordInput.value) {
      toast("نام هنرجو و رمز اختصاصی را وارد کنید.");
      return;
    }
    button.disabled = true;
    BarkatAuth.authenticate(studentId, passwordInput.value).then(function (student) {
      passwordInput.value = "";
      if (!student) {
        toast("نام یا رمز درست نیست.");
        return;
      }
      activeStudentId = student.id;
      adminOnlySession = false;
      var profile = AdventureState.studentProfiles[activeStudentId] || {};
      AdventureState.playerName = student.name;
      AdventureState.score = profile.score || 0;
      AdventureState.stations = profile.stations || {};
      AdventureState.awardEvents = profile.awardEvents || [];
      persist();
      var audioEnabled = BarkatAudio.start();
      updateAudioButton(audioEnabled);
      showGame();
      if (!audioEnabled) toast("صدای محیط در این مرورگر فعال نشد؛ می‌توانی بدون صدا هم ادامه بدهی.");
    }).catch(function (error) {
      console.error("ورود هنرجو ناموفق بود:", error);
      toast(error.message || "بررسی رمز در این مرورگر ممکن نشد.");
    }).then(function () {
      button.disabled = false;
    });
  }

  function changePlayer() {
    if (activeStudentId) persist();
    activeStudentId = "";
    adminOnlySession = false;
    AdventureState.playerName = "";
    AdventureState.score = 0;
    AdventureState.stations = {};
    AdventureState.awardEvents = [];
    BarkatStorage.save(AdventureState);
    document.getElementById("student-password").value = "";
    document.getElementById("game").hidden = true;
    document.getElementById("welcome").hidden = false;
    BarkatAuth.renderStudentOptions(document.getElementById("student-account"));
  }

  function showAdmin() {
    adminOnlySession = true;
    activeStudentId = "";
    AdventureState.playerName = "مدیریت";
    AdventureState.score = 0;
    AdventureState.stations = {};
    AdventureState.awardEvents = [];
    showGame();
    document.getElementById("player-name-label").textContent = "مدیریت";
    document.getElementById("change-player").hidden = true;
    openPanel("backup-view");
  }

  function endAdminMode() {
    if (!adminOnlySession) return;
    adminOnlySession = false;
    AdventureState.playerName = "";
    AdventureState.score = 0;
    AdventureState.stations = {};
    AdventureState.awardEvents = [];
    BarkatStorage.save(AdventureState);
    document.getElementById("change-player").hidden = false;
    document.getElementById("game").hidden = true;
    document.getElementById("welcome").hidden = false;
    BarkatAuth.renderStudentOptions(document.getElementById("student-account"));
  }

  function exportBackup() {
    var payload = JSON.stringify({
      app: "ماجراجویی مسیر برکت",
      version: 1,
      exportedAt: new Date().toISOString(),
      state: AdventureState
    }, null, 2);
    var blob = new Blob([payload], { type: "application/json;charset=utf-8" });
    var link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "barakat-adventure-backup.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function () { URL.revokeObjectURL(link.href); }, 1000);
    toast("فایل پشتیبان آماده شد.");
  }

  function importBackup(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var imported = JSON.parse(String(reader.result || ""));
        var next = BarkatStorage.normalize(imported.state || imported);
        if (!BarkatStorage.save(next)) {
          toast("ذخیرهٔ پشتیبان در مرورگر ممکن نشد.");
          return;
        }
        AdventureState = next;
        render();
        showGame();
        toast("اطلاعات پشتیبان بازیابی شد.");
      } catch (error) {
        console.error("بازیابی پشتیبان ناموفق بود:", error);
        toast("فایل پشتیبان معتبر نیست یا خوانده نمی‌شود.");
      }
    };
    reader.onerror = function () {
      toast("خواندن فایل پشتیبان ناموفق بود.");
    };
    reader.readAsText(file);
  }

  function resetProgress() {
    if (!window.confirm("همهٔ نام، امتیازها و تغییرات محلی این دستگاه پاک شود؟ پیشنهاد می‌کنیم اول پشتیبان بگیرید.")) return;
    if (!BarkatStorage.reset()) {
      toast("بازنشانی انجام نشد؛ مرورگر اجازهٔ پاک‌سازی نداد.");
      return;
    }
    AdventureState = BarkatStorage.load();
    activeStudentId = "";
    render();
    document.getElementById("game").hidden = true;
    document.getElementById("welcome").hidden = false;
    BarkatAuth.renderStudentOptions(document.getElementById("student-account"));
    toast("اطلاعات آزمایشی بازنشانی شد.");
  }

  function bind() {
    document.getElementById("start-adventure").addEventListener("click", start);
    document.getElementById("student-password").addEventListener("keydown", function (event) {
      if (event.key === "Enter") start();
    });
    document.getElementById("change-player").addEventListener("click", changePlayer);
    document.getElementById("start-admin").addEventListener("click", function () { BarkatAdmin.login(true); });
    document.querySelectorAll(".nav-tab").forEach(function (tab) {
      tab.addEventListener("click", function () { openPanel(tab.dataset.panel); });
    });
    document.getElementById("close-village").addEventListener("click", closeStation);
    document.getElementById("village-modal").addEventListener("click", function (event) {
      if (event.target.id === "village-modal") closeStation();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeStation();
    });
    document.getElementById("export-data").addEventListener("click", exportBackup);
    document.getElementById("import-data-button").addEventListener("click", function () {
      document.getElementById("import-data-file").click();
    });
    document.getElementById("import-data-file").addEventListener("change", function (event) {
      importBackup(event.target.files[0]);
      event.target.value = "";
    });
    document.getElementById("reset-progress").addEventListener("click", resetProgress);
    document.getElementById("admin-login").addEventListener("click", BarkatAdmin.login);
    document.getElementById("audio-toggle").addEventListener("click", function () {
      var wasEnabled = BarkatAudio.enabled;
      var enabled = BarkatAudio.toggle();
      updateAudioButton(enabled);
      if (!wasEnabled && !enabled) toast("صدای محیط در این مرورگر فعال نشد.");
    });
    document.getElementById("continue-adventure").addEventListener("click", function () {
      var next = BarkatVillages.find(function (village) {
        return stationStatus(village.id, AdventureState) === "active";
      });
      if (!next) {
        toast("همهٔ ایستگاه‌های فعال این مرحله تکمیل شده‌اند.");
        return;
      }
      openStation(next.id);
    });
    var musicVolume = document.getElementById("music-volume");
    var sfxVolume = document.getElementById("sfx-volume");
    if (musicVolume) {
      musicVolume.value = AdventureState.audioSettings.musicVolume;
      musicVolume.addEventListener("input", function () {
        AdventureState.audioSettings.musicVolume = Number(musicVolume.value);
        BarkatAudio.setMusicVolume(AdventureState.audioSettings.musicVolume);
        persist();
      });
    }
    if (sfxVolume) {
      sfxVolume.value = AdventureState.audioSettings.sfxVolume;
      sfxVolume.addEventListener("input", function () {
        AdventureState.audioSettings.sfxVolume = Number(sfxVolume.value);
        BarkatAudio.setSfxVolume(AdventureState.audioSettings.sfxVolume);
        persist();
      });
    }
    BarkatMap.bind();
  }

  document.addEventListener("DOMContentLoaded", function () {
    bind();
    BarkatAuth.renderStudentOptions(document.getElementById("student-account"));
    render();
    if (!BarkatStorage.available()) toast("ذخیره‌سازی محلی در این مرورگر در دسترس نیست.");
  });

  return {
    get state() { return AdventureState; },
    get activeStudentId() { return activeStudentId; },
    villageById: villageById,
    previewFor: previewFor,
    stationStatus: stationStatus,
    statusIcon: statusIcon,
    persist: persist,
    render: render,
    openStation: openStation,
    toast: toast,
    escape: escape,
    showAdmin: showAdmin,
    endAdminMode: endAdminMode
  };
})();
