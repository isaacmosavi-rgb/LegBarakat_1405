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

  function teamLabel(data, id) {
    return '<span class="team-label" data-team-id="' + escape(id) +
      '"><span class="team-color-mark" aria-hidden="true"></span>' +
      escape(BarkatTeamLeague.teamName(data, id)) + "</span>";
  }

  function captainPhotoPath(captain) {
    return captain ? "../images/" + captain.name + ".png" : "../images/student-default.png";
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
    renderTeamLeague();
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

  function currentTeamLeague() {
    return BarkatTeamLeague.normalize(AdventureState.teamLeague || BarkatTeamLeagueData);
  }

  function renderTeamLeague() {
    var target = document.getElementById("team-league");
    if (!target) return;
    var data = currentTeamLeague();
    var standings = BarkatTeamLeague.standings(data);
    var reserve = data.reserve;
    var teamRows = standings.map(function (row, index) {
      var captain = row.team.members.find(function (member) { return member.id === row.team.captainId; });
      var difference = row.scoreFor - row.scoreAgainst;
      var recent = row.recent.slice(-5).map(function (result) {
        var className = result === "برد" ? "win" : (result === "باخت" ? "loss" : "draw");
        return '<span class="form-result ' + className + '">' + escape(result) + "</span>";
      }).join("");
      return '<tr data-team-id="' + escape(row.team.id) + '"><td>' + faNumber(index + 1) + "</td><td>" +
        teamLabel(data, row.team.id) +
        "<small>" + (captain ? "سرگروه: " + escape(captain.name) : "سرگروه تعیین نشده") + "</small></td><td>" +
        faNumber(row.played) + "</td><td>" + faNumber(row.wins) + " / " + faNumber(row.draws) + " / " +
        faNumber(row.losses) + "</td><td class=\"league-points\">" + faNumber(row.leaguePoints) + "</td><td>" +
        faNumber(row.scoreFor) + " / " + faNumber(row.scoreMaximum) + "</td><td>" +
        (difference > 0 ? "+" : "") + faNumber(difference) + "</td><td>" +
        (recent || '<span class="muted-copy">—</span>') + "</td></tr>";
    }).join("");
    var homeRows = standings.map(function (row, index) {
      return '<tr data-team-id="' + escape(row.team.id) + '"><td>' + faNumber(index + 1) + "</td><td>" +
        teamLabel(data, row.team.id) + "</td><td>" +
        faNumber(row.played) + "</td><td class=\"league-points\">" + faNumber(row.leaguePoints) + "</td><td>" +
        faNumber(row.scoreFor) + " / " + faNumber(row.scoreMaximum) + "</td></tr>";
    }).join("");
    document.getElementById("home-team-standings").innerHTML = homeRows;

    var rosters = data.teams.map(function (team) {
      var captain = team.members.find(function (member) { return member.id === team.captainId; });
      var teamTotal = team.members.reduce(function (sum, member) { return sum + member.week8Score; }, 0);
      var members = team.members.map(function (member) {
        return "<li><span>" + escape(member.name) + "</span><small>رتبهٔ " + faNumber(member.rank) +
          " · " + faNumber(member.week8Score) + " امتیاز</small></li>";
      }).join("");
      var assignedStations = team.stationIds.map(function (stationId) {
        return BarkatTeamLeague.stationById(stationId);
      }).filter(Boolean).map(function (station) {
        return '<span class="station-chip">' + escape(station.name) + " · " +
          escape(BarkatTeamLeague.stationRoute(station.id)) + "</span>";
      }).join("");
      var photo = captainPhotoPath(captain);
      return '<details class="team-roster" data-team-id="' + escape(team.id) + '"><summary><img class="team-roster-captain" src="' +
        escape(photo) + '" alt="' + escape(captain ? "تصویر سرگروه " + captain.name : "تصویر سرگروه تیم") +
        '" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=\'../images/student-default.png\'"><b>' +
        '<span class="team-color-mark" aria-hidden="true"></span>' + escape(team.name) + "</b><span>" +
        (captain ? "سرگروه: " + escape(captain.name) : "سرگروه تعیین نشده") + "</span><span>جمع اولیه: " +
        faNumber(teamTotal) + "</span></summary><div class=\"team-station-list\"><b>پایگاه‌های تیم</b>" +
        assignedStations + "</div><ul>" + members + "</ul></details>";
    }).join("");

    var nextRoundNumber = BarkatTeamLeague.nextRound(data);
    var nextFixtures = nextRoundNumber ? BarkatTeamLeague.roundFixtures(nextRoundNumber).map(function (fixture) {
      var recorded = data.results.find(function (result) { return result.id === fixture.id; });
      var station = BarkatTeamLeague.stationById(recorded ? recorded.villageId :
        BarkatTeamLeague.suggestedStation(fixture, data));
      var score = recorded ? faNumber(recorded.homeScore) + " - " + faNumber(recorded.awayScore) :
        "در انتظار ثبت";
      return "<tr><td>" + escape(faNumber(fixture.week) + " · نوبت " +
        (fixture.round % 2 === 1 ? "اول" : "دوم")) + "</td><td>" +
        teamLabel(data, fixture.homeTeamId) + " × " +
        teamLabel(data, fixture.awayTeamId) + "</td><td>" +
        escape(station ? station.name : "روستای میزبان") + "</td><td>" + score + "</td></tr>";
    }).join("") : "";

    var matchHistory = data.results.slice().sort(function (left, right) {
      return right.round - left.round || right.id.localeCompare(left.id);
    }).map(function (result) {
      var station = BarkatTeamLeague.stationById(result.villageId);
      var reserveNote = result.reserveForTeamId ?
        " · ذخیره برای " + escape(BarkatTeamLeague.teamName(data, result.reserveForTeamId)) + " وارد شد" : "";
      return "<tr><td>" + faNumber(result.week) + " / " + faNumber(result.round) + "</td><td>" +
        teamLabel(data, result.homeTeamId) + " <b>" + faNumber(result.homeScore) +
        "</b> - <b>" + faNumber(result.awayScore) + "</b> " +
        teamLabel(data, result.awayTeamId) + "</td><td>" +
        faNumber(result.maxPoints) + "</td><td>" + escape(station ? station.name : result.villageId) +
        " · " + escape(BarkatTeamLeague.stationRoute(result.villageId)) + reserveNote + "</td></tr>";
    }).join("");

    var finalResult = data.finalResult;
    var finalPanel;
    if (finalResult) {
      var finalWinner = finalResult.scoreA === finalResult.scoreB ? null :
        (finalResult.scoreA > finalResult.scoreB ? finalResult.teamAId : finalResult.teamBId);
      var pairedVillage = BarkatTeamLeague.stationById(finalResult.pairedVillageId);
      finalPanel = '<section class="league-final"><p class="eyebrow">چالش پایانی · هنرستان کشاورزی برکت</p><h3>' +
        (finalWinner ? "قهرمان لیگ: " + teamLabel(data, finalWinner) :
          "فینال مساوی شد؛ چالش تکمیلی لازم است") + "</h3><p>" +
        escape(finalResult.challengeTitle || "چالش نهایی هنرآموز") + " · " +
        teamLabel(data, finalResult.teamAId) + " " + faNumber(finalResult.scoreA) +
        " - " + faNumber(finalResult.scoreB) + " " +
        teamLabel(data, finalResult.teamBId) + " از " +
        faNumber(finalResult.maxPoints) + " امتیاز" + (pairedVillage ?
          " · هنرستان و ایستگاه " + escape(pairedVillage.name) : "") + "</p></section>";
    } else if (data.results.length === BarkatTeamLeague.regularRounds * 3) {
      finalPanel = '<section class="league-final"><p class="eyebrow">مرحلهٔ پایانی</p><h3>دو تیم برتر به هنرستان می‌روند</h3>' +
        "<p>" + teamLabel(data, standings[0].team.id) + " و " + teamLabel(data, standings[1].team.id) +
        " در هنرستان و ایستگاه روستایی پیوندی، چالش پایانی هنرآموز را انجام می‌دهند.</p></section>";
    } else {
      finalPanel = '<section class="league-final pending"><p class="eyebrow">مرحلهٔ پایانی · هنرستان</p><h3>چالش نهایی پس از ۱۰ نوبت</h3>' +
        "<p>پس از ثبت ۳۰ بازی رفت‌وبرگشت، دو تیم بالای جدول در هنرستان و یک ایستگاه روستایی پیوندی با چالش هنرآموز برای قهرمانی رقابت می‌کنند.</p></section>";
    }

    var reserveAppearances = BarkatTeamLeague.reserveAppearances(data).map(function (item) {
      return escape(BarkatTeamLeague.teamName(data, item.teamId)) + ": " + faNumber(item.count);
    }).join(" · ");
    target.innerHTML =
      '<div class="league-summary"><span>۶ تیم · ۱۰ نوبت رفت‌وبرگشت</span><span>هر هفته ۲ نوبت · هر نوبت ۳ بازی</span>' +
      '<span>برد ۳ · مساوی ۱ · باخت ۰</span><span>رتبه‌بندی: امتیاز لیگ، تفاضل، امتیاز کسب‌شده</span></div>' +
      '<div class="table-wrap"><table class="ranking-table team-standing-table"><thead><tr><th>رتبه</th><th>تیم و سرگروه</th>' +
      "<th>بازی</th><th>برد / مساوی / باخت</th><th>امتیاز لیگ</th><th>کسب‌شده / حداکثر</th><th>تفاضل</th><th>فرم ۵ بازی</th></tr></thead><tbody>" +
      teamRows + "</tbody></table></div>" +
      '<p class="league-note">هر ۱۰ روستای شمالی و ۴ روستای جنوبی به‌عنوان پایگاه تیم‌ها تقسیم شده‌اند؛ سیره مزبان ایستگاه مشترک است. بازی خانگی در یکی از پایگاه‌های تیم میزبان برگزار می‌شود؛ فینال در هنرستان و یک ایستگاه روستایی پیوندی است.</p>' +
      '<section class="league-subsection"><h3>ترکیب و سرگروه تیم‌ها</h3><p class="muted-copy">تقسیم‌بندی اولیه با روش مارپیچی از رتبه و امتیاز هفتهٔ هشتم انجام شده است.</p>' +
      '<div class="team-roster-grid">' + rosters + '</div></section>' +
      '<section class="reserve-card"><b>ذخیرهٔ گردشی: ' + escape(reserve.name) + "</b><span>رتبهٔ " +
      faNumber(reserve.rank) + " هفتهٔ هشتم · در ثبت هر بازی می‌توان او را جایگزین یک عضو کرد و نوبت حضورش را میان تیم‌ها چرخاند.</span>" +
      '<small>تعداد جایگزینی ثبت‌شده: ' + reserveAppearances + "</small></section>" +
      finalPanel +
      '<section class="league-subsection"><h3>' + (nextRoundNumber ? "برنامهٔ نوبت بعد" : "فصل عادی تکمیل شد") +
      "</h3>" + (nextFixtures ? '<div class="table-wrap"><table class="ranking-table league-detail-table"><thead><tr><th>هفته / نوبت</th>' +
      "<th>بازی</th><th>ایستگاه پیشنهادی / ثبت‌شده</th><th>نتیجه</th></tr></thead><tbody>" + nextFixtures +
      "</tbody></table></div>" : '<p class="muted-copy">همهٔ بازی‌های فصل عادی ثبت شده‌اند.</p>') + "</section>" +
      '<section class="league-subsection"><h3>نتایج ثبت‌شدهٔ فصل</h3>' +
      (matchHistory ? '<div class="table-wrap"><table class="ranking-table league-detail-table"><thead><tr><th>هفته / نوبت</th>' +
      "<th>حریفان و امتیاز</th><th>حداکثر</th><th>روستا و توضیح</th></tr></thead><tbody>" + matchHistory +
      "</tbody></table></div>" : '<p class="muted-copy">هنوز نتیجه‌ای منتشر نشده است. پس از ثبت گزارش‌ها، حریف، امتیاز دو تیم و روستای رقابت در اینجا دیده می‌شود.</p>') +
      "</section>";
  }

  function renderPublicTeamLeague() {
    var standingsTarget = document.getElementById("public-team-standings");
    var teamsTarget = document.getElementById("public-team-cards");
    var reserveTarget = document.getElementById("public-reserve-note");
    var scheduleTarget = document.getElementById("public-league-rounds");
    var finalTarget = document.getElementById("public-final-path");
    if (!standingsTarget || !teamsTarget || !reserveTarget || !scheduleTarget || !finalTarget) return;

    var data = BarkatTeamLeague.normalize(BarkatTeamLeagueData);
    var standings = BarkatTeamLeague.standings(data);
    standingsTarget.innerHTML =
      '<table class="ranking-table public-standings-table"><thead><tr><th>رتبه</th><th>تیم</th>' +
      "<th>بازی</th><th>امتیاز لیگ</th><th>کسب‌شده / حداکثر</th></tr></thead><tbody>" +
      standings.map(function (row, index) {
        return '<tr data-team-id="' + escape(row.team.id) + '"><td>' + faNumber(index + 1) + "</td><td>" +
          teamLabel(data, row.team.id) + "</td><td>" +
          faNumber(row.played) + "</td><td class=\"league-points\">" + faNumber(row.leaguePoints) +
          "</td><td>" + faNumber(row.scoreFor) + " / " + faNumber(row.scoreMaximum) + "</td></tr>";
      }).join("") + "</tbody></table>";

    teamsTarget.innerHTML = data.teams.map(function (team, index) {
      var captain = team.members.find(function (member) { return member.id === team.captainId; });
      var standing = standings.find(function (row) { return row.team.id === team.id; });
      var total = team.members.reduce(function (sum, member) { return sum + member.week8Score; }, 0);
      var members = team.members.map(function (member) {
        return "<li>" + escape(member.name) + " <small>· رتبهٔ " + faNumber(member.rank) + "</small></li>";
      }).join("");
      var bases = team.stationIds.map(function (stationId) {
        var station = BarkatTeamLeague.stationById(stationId);
        return station ? station.name : "";
      }).filter(Boolean).map(escape).join("، ");
      var photo = captainPhotoPath(captain);
      return '<article class="public-team-card" data-team-id="' + escape(team.id) + '"><header><img class="public-captain-photo" data-team-id="' +
        escape(team.id) + '" src="' + escape(photo) + '" alt="' +
        escape(captain ? "تصویر سرگروه " + captain.name : "تصویر سرگروه تیم") +
        '" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=\'../images/student-default.png\'">' +
        '<div><h3><span class="public-team-mark" data-team-id="' + escape(team.id) + '" aria-hidden="true">' +
        faNumber(index + 1) + "</span>" + escape(team.name) + "</h3><span class=\"public-captain-label\">" +
        (captain ? "سرگروه: " + escape(captain.name) : "سرگروه تعیین نشده") + "</span></div></header>" +
        '<ul class="public-member-list">' + members + "</ul><div class=\"public-team-meta\"><span>پایگاه: " +
        escape(bases || "در انتظار تعیین") + "</span><span>جمع اولیه: " + faNumber(total) +
        "</span><span>امتیاز لیگ: " + faNumber(standing ? standing.leaguePoints : 0) + "</span></div></article>";
    }).join("");
    reserveTarget.textContent = "ذخیرهٔ گردشی لیگ: " + data.reserve.name +
      " · جدول و نتایج این بخش از فایل منتشرشده خوانده می‌شود.";

    var weekSelect = document.getElementById("public-league-week");
    var week = weekSelect ? Number(weekSelect.value) : 1;
    if (!Number.isInteger(week) || week < 1 || week > 5) week = 1;
    scheduleTarget.innerHTML = [week * 2 - 1, week * 2].map(function (roundNumber) {
      var fixtures = BarkatTeamLeague.roundFixtures(roundNumber).map(function (fixture) {
        var result = data.results.find(function (item) { return item.id === fixture.id; });
        var stationId = result ? result.villageId : BarkatTeamLeague.suggestedStation(fixture, data);
        var station = BarkatTeamLeague.stationById(stationId);
        var pairedRoundNumber = fixture.round <= 5 ? fixture.round + 5 : fixture.round - 5;
        var pairedFixture = BarkatTeamLeague.roundFixtures(pairedRoundNumber).find(function (item) {
          return item.fixture === fixture.fixture;
        });
        var pairedResult = pairedFixture && data.results.find(function (item) { return item.id === pairedFixture.id; });
        var pairedStation = pairedFixture && BarkatTeamLeague.stationById(pairedResult ? pairedResult.villageId :
          BarkatTeamLeague.suggestedStation(pairedFixture, data));
        var pairedLabel = fixture.round <= 5 ? "برگشت" : "رفت";
        var pairedVenue = pairedStation ? pairedStation.name : "پایگاه تیم میزبان";
        var score = result ? faNumber(result.homeScore) + " - " + faNumber(result.awayScore) :
          "در انتظار رقابت";
        var scoreClass = result ? "" : " pending";
        return '<article class="public-fixture-card" data-team-id="' + escape(fixture.homeTeamId) +
          '"><div class="public-fixture-teams">' + teamLabel(data, fixture.homeTeamId) + "<b>میزبان</b></div>" +
          '<div class="public-fixture-teams">' + teamLabel(data, fixture.awayTeamId) +
          "<b>میهمان</b></div><div class=\"public-fixture-score" + scoreClass + '">' + score + "</div>" +
          '<small class="public-fixture-venue"><b>میزبانی این بازی:</b> ' +
          escape(station ? station.name + " · مسیر " + BarkatTeamLeague.stationRoute(station.id) : "در انتظار تعیین") +
          '</small><small class="public-fixture-return"><b>بازی ' + pairedLabel + " · هفتهٔ " +
          faNumber(pairedFixture ? pairedFixture.week : Math.ceil(pairedRoundNumber / 2)) + " · نوبت " +
          faNumber(pairedFixture ? pairedFixture.round : pairedRoundNumber) + ":</b> " +
          (pairedFixture ? teamLabel(data, pairedFixture.homeTeamId) : "تیم حریف") +
          " میزبان در " + escape(pairedVenue) + "</small></article>";
      }).join("");
      var leg = roundNumber <= 5 ? "رفت" : "برگشت";
      var matchday = roundNumber % 2 === 1 ? "نوبت اول" : "نوبت دوم";
      return '<section class="public-round"><h4>هفتهٔ ' + faNumber(week) + " · " +
        matchday + " · بازی‌های " + leg + '</h4><div class="public-fixture-grid">' + fixtures + "</div></section>";
    }).join("");

    var complete = data.results.length === BarkatTeamLeague.regularRounds * 3;
    var started = data.results.length > 0;
    var firstSlot = complete ? standings[0].team.name : (started ? standings[0].team.name : "رتبهٔ اول جدول");
    var secondSlot = complete ? standings[1].team.name : (started ? standings[1].team.name : "رتبهٔ دوم جدول");
    var slotLabel = complete ? "فینالیست" : (started ? "صدرنشین فعلی · موقت" : "پس از پایان فصل");
    var firstSlotTeamId = started ? standings[0].team.id : "";
    var secondSlotTeamId = started ? standings[1].team.id : "";
    var finalResult = data.finalResult;
    var finalDetails = finalResult ?
      '<p class="public-final-result">نتیجهٔ فینال: ' + teamLabel(data, finalResult.teamAId) +
        " " + faNumber(finalResult.scoreA) + " - " + faNumber(finalResult.scoreB) + " " +
        teamLabel(data, finalResult.teamBId) + " · قهرمان: " +
        (finalResult.scoreA === finalResult.scoreB ? "نیازمند چالش تکمیلی" :
          teamLabel(data, finalResult.scoreA > finalResult.scoreB ? finalResult.teamAId : finalResult.teamBId)) +
        "</p>" : "";
    var pairedVillage = finalResult && BarkatTeamLeague.stationById(finalResult.pairedVillageId);
    finalTarget.innerHTML =
      '<h3 id="public-final-title">مسیر رسیدن به فینال</h3><p class="public-schedule-note">' +
      (complete ? "فصل رفت‌وبرگشت کامل شده است؛ دو تیم بالای جدول به فینال می‌رسند." :
        "پس از ۳۰ بازی رفت‌وبرگشت، دو تیم بالای جدول به چالش نهایی می‌رسند.") + "</p>" +
      '<div class="public-final-flow"><div class="public-final-qualifiers">' +
      '<article class="public-final-slot"' + (firstSlotTeamId ? ' data-team-id="' + escape(firstSlotTeamId) + '"' : "") +
      '><small>' + slotLabel + "</small><b>" + escape(firstSlot) + "</b></article>" +
      '<article class="public-final-slot"' + (secondSlotTeamId ? ' data-team-id="' + escape(secondSlotTeamId) + '"' : "") +
      '><small>' + slotLabel + "</small><b>" + escape(secondSlot) + "</b></article></div>" +
      '<span class="public-flow-arrow" aria-hidden="true">←</span><article class="public-school-final">' +
      "<small>مرحلهٔ پایانی</small><b>چالش هنرآموز · هنرستان برکت</b><small>" +
      (pairedVillage ? "ایستگاه پیوندی: " + escape(pairedVillage.name) : "هنرستان و یک ایستگاه روستایی پیوندی") +
      "</small></article></div>" + finalDetails;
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
    var publicWeekSelect = document.getElementById("public-league-week");
    if (publicWeekSelect) publicWeekSelect.addEventListener("change", renderPublicTeamLeague);
    document.getElementById("student-password").addEventListener("keydown", function (event) {
      if (event.key === "Enter") start();
    });
    document.getElementById("change-player").addEventListener("click", changePlayer);
    document.getElementById("start-admin").addEventListener("click", function () { BarkatAdmin.login(true); });
    document.querySelectorAll(".nav-tab").forEach(function (tab) {
      tab.addEventListener("click", function () { openPanel(tab.dataset.panel); });
    });
    document.getElementById("open-team-league").addEventListener("click", function () {
      openPanel("rank-view");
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
    renderPublicTeamLeague();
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
