var BarkatAdmin = (function () {
  var authenticated = false;
  var openedFromWelcome = false;
  var lastIssuedCredential = null;

  function login(fromWelcome) {
    var password = window.prompt("رمز آزمایشی پنل را وارد کنید:");
    if (password === null) return;
    if (password !== BarkatSettings.adminPassword) {
      BarkatApp.toast("رمز پنل درست نیست.");
      return;
    }
    authenticated = true;
    openedFromWelcome = fromWelcome === true;
    render();
    if (openedFromWelcome) BarkatApp.showAdmin();
    BarkatApp.toast("پنل آزمایشی باز شد. این رمز امنیت سروری ایجاد نمی‌کند.");
  }

  function render() {
    var panel = document.getElementById("admin-panel");
    if (!authenticated) {
      panel.hidden = true;
      return;
    }
    panel.hidden = false;
    panel.innerHTML =
      '<p class="admin-note">تغییرات مدیریتی ابتدا فقط در این مرورگر ذخیره می‌شوند. برای تصاویر هنرجو، تصویر محلی را انتخاب کن؛ برای انتشار نام‌ها و حساب‌ها از خروجی فهرست استفاده کن.</p>' +
      '<section class="admin-section"><h4>ویرایش معرفی روستا</h4><form id="village-edit-form" class="admin-form">' +
      '<label>روستا<select name="village">' + BarkatVillages.map(function (v) { return '<option value="' + v.id + '">' + BarkatApp.escape(v.name) + "</option>"; }).join("") +
      '</select></label><label>ظرفیت کشاورزی<input name="capacity" maxlength="160" placeholder="در حال تکمیل"></label><label>محصولات شاخص<input name="crops" maxlength="160" placeholder="در حال تکمیل"></label>' +
      '<label>ویژگی محلی<input name="feature" maxlength="160" placeholder="در حال تکمیل"></label><label class="full">توضیحات<textarea name="description" maxlength="600" placeholder="معرفی کوتاه"></textarea></label>' +
      '<button class="button button-primary full" type="submit">ذخیرهٔ معرفی</button></form></section>' +
      '<section class="admin-section"><h4>افزودن هنرجو</h4><form id="student-add-form" class="admin-form">' +
      '<label>نام و نام خانوادگی<input name="name" required maxlength="80"></label><label>روستا<select name="village">' + villageOptions() + '</select></label>' +
      '<label>رشته<input name="field" maxlength="120" placeholder="در حال تکمیل"></label><label>پایه<input name="grade" maxlength="40" placeholder="در حال تکمیل"></label>' +
      '<label>عنوان مشارکت<input name="role" maxlength="160" placeholder="در حال تکمیل"></label><label>عکس محلی<input name="photo" type="file" accept="image/*"></label>' +
      '<label class="full admin-leader-option"><input name="isLeader" type="checkbox"> سردستهٔ هنرجویان این روستا</label>' +
      '<label class="full">پیام خوشامدگویی<textarea name="welcome" maxlength="600"></textarea></label><button class="button button-primary full" type="submit">افزودن هنرجو</button></form></section>' +
      studentCredentialsSection() +
      '<section class="admin-section"><h4>افزودن پیام هنرجو</h4><form id="message-add-form" class="admin-form">' +
      '<label>روستا<select name="village">' + villageOptions() + '</select></label><label>نام هنرجو<input name="studentName" required maxlength="80"></label>' +
      '<label class="full">پیام<textarea name="text" required maxlength="600"></textarea></label><button class="button button-primary full" type="submit">ذخیرهٔ پیام</button></form></section>' +
      messageEditor() +
      '<section class="admin-section"><h4>ثبت پرسش هنرجویان روستاها</h4><form id="student-question-add-form" class="admin-form">' +
      '<label>روستا<select name="village">' + villageOptions() + '</select></label><label>نام هنرجو<input name="studentName" required maxlength="80"></label>' +
      '<label class="full">متن پرسش<textarea name="questionText" required maxlength="800"></textarea></label>' +
      '<button class="button button-primary full" type="submit">ثبت پرسش در روستا</button></form></section>' +
      studentQuestionEditor() +
      '<section class="admin-section"><h4>افزودن یا جایگزینی چالش</h4><form id="challenge-edit-form" class="admin-form">' +
      '<label>روستا<select name="village">' + villageOptions() + '</select></label><label>بخش چالش<select name="mission"><option value="local">محلی</option><option value="educational">آموزشی</option></select></label>' +
      '<label class="full">پرسش<input name="question" required maxlength="400"></label>' +
      '<label>گزینهٔ ۱<input name="option0" required maxlength="180"></label><label>گزینهٔ ۲<input name="option1" required maxlength="180"></label>' +
      '<label>گزینهٔ ۳<input name="option2" required maxlength="180"></label><label>گزینهٔ ۴<input name="option3" required maxlength="180"></label>' +
      '<label>شمارهٔ پاسخ درست<select name="answer"><option value="0">گزینهٔ ۱</option><option value="1">گزینهٔ ۲</option><option value="2">گزینهٔ ۳</option><option value="3">گزینهٔ ۴</option></select></label>' +
      '<label>نوع چالش<select name="type"><option>چهارگزینه‌ای</option><option>صحیح و غلط</option><option>تشخیص تصویر</option><option>معمای فنی</option><option>پاسخ کوتاه</option><option>مأموریت محلی</option></select></label>' +
      '<label>امتیاز پاسخ صحیح<input name="points" type="number" min="0" max="1000" value="' + BarkatSettings.points.correctAnswer + '"></label>' +
      '<button class="button button-primary full" type="submit">ذخیرهٔ چالش</button></form></section>' +
      proposalReviewSection() +
      villageRequestSection() +
      teamLeagueSection() +
      '<section class="admin-section"><h4>تنظیم وضعیت نمایشی ایستگاه</h4><form id="status-edit-form" class="admin-form">' +
      '<label>ایستگاه<select name="station">' + allStationOptions() + '</select></label><label>وضعیت<select name="status"><option value="default">وضعیت خودکار بازی</option><option value="active">فعال</option><option value="locked">قفل‌شده</option><option value="completed">تکمیل‌شده</option></select></label>' +
      '<button class="button button-primary full" type="submit">اعمال وضعیت</button></form></section>' +
      '<section class="admin-section"><h4>پیش‌نمایش افکت‌های صدا</h4><p class="admin-note">برای شنیدن نمونه‌ها، ابتدا صدای بازی را از دکمهٔ بالای صفحه روشن کن.</p>' +
      '<form id="sound-preview-form" class="admin-form"><label class="full">انتخاب افکت<select name="effect">' +
      '<option value="click">کلیک و جابه‌جایی بخش‌ها</option><option value="preview">پیش‌نمایش روستا</option>' +
      '<option value="enter">ورود به روستا</option><option value="correct">پاسخ درست</option>' +
      '<option value="incorrect">پاسخ نادرست</option><option value="message">ثبت پرسش یا پیام</option>' +
      '<option value="unlock">تکمیل مسیر و دریافت نشان</option></select></label>' +
      '<button class="button button-secondary full" type="submit">پخش افکت انتخاب‌شده</button></form></section>' +
      '<button id="admin-logout" class="button button-secondary" type="button">خروج از پنل</button>';
    bindForms(panel);
  }

  function villageOptions() {
    return BarkatNorthernRoute.concat(BarkatVillages).map(function (v) {
      return '<option value="' + v.id + '">' + BarkatApp.escape(v.name) + "</option>";
    }).join("");
  }

  function currentTeamLeague() {
    return BarkatTeamLeague.normalize(BarkatApp.state.teamLeague || BarkatTeamLeagueData);
  }

  function leagueTeamOptions(data) {
    return data.teams.map(function (team) {
      return '<option value="' + BarkatApp.escape(team.id) + '">' + BarkatApp.escape(team.name) + "</option>";
    }).join("");
  }

  function leagueStationOptions(selectedId) {
    return BarkatTeamLeague.stations.map(function (station) {
      var selected = station.id === selectedId ? " selected" : "";
      return '<option value="' + BarkatApp.escape(station.id) + '"' + selected + ">" +
        BarkatApp.escape(station.name + " · مسیر " + BarkatTeamLeague.stationRoute(station.id)) + "</option>";
    }).join("");
  }

  function fixtureOptions(round, data, selectedId) {
    return BarkatTeamLeague.roundFixtures(round).map(function (fixture) {
      var result = data.results.find(function (item) { return item.id === fixture.id; });
      var selected = fixture.id === selectedId ? " selected" : "";
      var status = result ? " · ثبت‌شده " + result.homeScore + "-" + result.awayScore : " · ثبت‌نشده";
      return '<option value="' + BarkatApp.escape(fixture.id) + '"' + selected + ">" +
        BarkatApp.escape(BarkatTeamLeague.teamName(data, fixture.homeTeamId) + " × " +
          BarkatTeamLeague.teamName(data, fixture.awayTeamId) + status) + "</option>";
    }).join("");
  }

  function leagueBaseStationOptions(team) {
    return BarkatTeamLeague.stations.filter(function (station) { return station.route !== "shared"; }).map(function (station) {
      var checked = team.stationIds.indexOf(station.id) !== -1 ? " checked" : "";
      return '<label><input type="checkbox" name="stationIds" value="' + BarkatApp.escape(station.id) + '"' +
        checked + ">" + BarkatApp.escape(station.name + " · " + BarkatTeamLeague.stationRoute(station.id)) + "</label>";
    }).join("");
  }

  function teamLeagueSection() {
    var data = currentTeamLeague();
    var standings = BarkatTeamLeague.standings(data);
    var nextRound = BarkatTeamLeague.nextRound(data) || BarkatTeamLeague.regularRounds;
    var fixture = BarkatTeamLeague.roundFixtures(nextRound)[0];
    var selectedResult = fixture && data.results.find(function (result) { return result.id === fixture.id; });
    var firstTeam = standings[0] && standings[0].team;
    var secondTeam = standings[1] && standings[1].team;
    var finalResult = data.finalResult;
    var finalForm = data.results.length === BarkatTeamLeague.regularRounds * 3 && firstTeam && secondTeam ?
      '<section class="admin-section"><h4>ثبت چالش پایانی در هنرستان</h4><p class="admin-note">دو تیم بالای جدول با چالش هنرآموز رقابت می‌کنند؛ مدرسه مقصد و ایستگاه روستایی پیوندی را انتخاب کنید.</p>' +
      '<form id="team-final-form" class="admin-form"><label class="full">چالش هنرآموز<input name="challengeTitle" maxlength="120" value="' +
      BarkatApp.escape(finalResult ? finalResult.challengeTitle : "چالش نهایی هنرآموز") + '"></label>' +
      '<label class="full">روستای پیوندی با هنرستان<select name="pairedVillageId">' +
      leagueStationOptions(finalResult ? finalResult.pairedVillageId : "sireh") + "</select></label>" +
      '<label>' + BarkatApp.escape(firstTeam.name) + '<input name="scoreA" type="number" min="0" max="10000" step="0.01" required value="' +
      (finalResult ? finalResult.scoreA : "0") + '"></label><label>' + BarkatApp.escape(secondTeam.name) +
      '<input name="scoreB" type="number" min="0" max="10000" step="0.01" required value="' +
      (finalResult ? finalResult.scoreB : "0") + '"></label>' +
      '<label class="full">حداکثر امتیاز چالش<input name="maxPoints" type="number" min="0.01" max="10000" step="0.01" required value="' +
      (finalResult ? finalResult.maxPoints : "100") + '"></label>' +
      '<button class="button button-primary full" type="submit">' + (finalResult ? "به‌روزرسانی فینال" : "ثبت نتیجهٔ فینال") + "</button></form></section>" :
      '<section class="admin-section"><h4>فینال هنرستان</h4><p class="admin-note">فرم فینال پس از ثبت هر ۳۰ بازی فصل عادی فعال می‌شود.</p></section>';

    return '<section class="admin-section team-league-admin"><h4>مدیریت لیگ تیمی مسیر برکت</h4>' +
      '<p class="admin-note">تقسیم ۶ تیمی و سرگروه‌های پیشنهادی از رتبه‌های هفتهٔ هشتم آمده‌اند. هر فصل ۱۰ نوبت رفت‌وبرگشت دارد؛ هفته‌ای دو نوبت و در هر نوبت سه بازی.</p>' +
      '<form id="team-edit-form" class="admin-form"><label>تیم<select name="teamId">' + leagueTeamOptions(data) +
      '</select></label><label>نام تیم<input name="name" required maxlength="36"></label>' +
      '<label class="full">سرگروه<select name="captainId"></select></label>' +
      '<fieldset class="full team-station-editor"><legend>پایگاه‌های روستایی میزبان (۱ تا ۳)</legend><div class="admin-station-options">' +
      leagueBaseStationOptions(data.teams[0]) + '</div><small>هر روستای مسیر شمالی یا جنوبی فقط به یک تیم اختصاص می‌یابد؛ سیره مزبان مشترک می‌ماند.</small></fieldset>' +
      '<button class="button button-secondary full" type="submit">ذخیرهٔ نام و سرگروه</button></form>' +
      '<form id="team-match-form" class="admin-form"><label>هفته و نوبت<select name="round" id="team-match-round">' +
      Array.from({ length: BarkatTeamLeague.regularRounds }, function (_, index) {
        var round = index + 1;
        var selected = round === nextRound ? " selected" : "";
        return '<option value="' + round + '"' + selected + ">هفتهٔ " + Math.ceil(round / 2) +
          " · نوبت " + (round % 2 === 1 ? "اول" : "دوم") + "</option>";
      }).join("") + '</select></label><label>بازی<select name="matchId" id="team-match-fixture">' +
      fixtureOptions(nextRound, data, selectedResult ? selectedResult.id : (fixture ? fixture.id : "")) +
      '</select></label><label class="full">روستای محل رقابت<select name="villageId">' +
      leagueStationOptions(selectedResult ? selectedResult.villageId :
        (fixture ? BarkatTeamLeague.suggestedStation(fixture, data) : "")) +
      "</select></label>" +
      '<label>امتیاز تیم میزبان<input name="homeScore" type="number" min="0" max="10000" step="0.01" required value="' +
      (selectedResult ? selectedResult.homeScore : "0") + '"></label>' +
      '<label>امتیاز تیم میهمان<input name="awayScore" type="number" min="0" max="10000" step="0.01" required value="' +
      (selectedResult ? selectedResult.awayScore : "0") + '"></label>' +
      '<label class="full">حداکثر امتیاز این رقابت<input name="maxPoints" type="number" min="0.01" max="10000" step="0.01" required value="' +
      (selectedResult ? selectedResult.maxPoints : "100") + '"></label>' +
      '<label class="full">ورود ذخیره به‌جای عضو<select name="reserveForTeamId" id="reserve-team-select"><option value="">بدون ورود ذخیره</option>' +
      (fixture ? ['<option value="' + fixture.homeTeamId + '">' +
        BarkatApp.escape(BarkatTeamLeague.teamName(data, fixture.homeTeamId)) + "</option>",
        '<option value="' + fixture.awayTeamId + '">' +
        BarkatApp.escape(BarkatTeamLeague.teamName(data, fixture.awayTeamId)) + "</option>"].join("") : "") +
      '</select></label><label class="full">عضوی که استراحت می‌کند<select name="reserveReplacedStudentId" id="reserve-member-select"></select></label>' +
      '<button class="button button-primary full" type="submit">ثبت یا اصلاح نتیجهٔ بازی</button></form>' +
      '<p class="admin-note">ایستگاه پیشنهادی هر بازی از پایگاه تیم میزبان تعیین می‌شود؛ برای ثبت بازی جدید باید همان پایگاه یا سیره مزبان را انتخاب کنید. امتیاز بیشتر = برد (۳)، مساوی = ۱ و باخت = صفر. ذخیره در هر نوبت فقط می‌تواند در یک بازی جای یک عضو را بگیرد تا هم‌زمان در چند روستا ثبت نشود.</p>' +
      finalForm +
      '<p class="admin-note">برای انتشار عمومی، «دریافت فایل لیگ» را بزنید، فایل را جایگزین <code>adventure/data/team-league.js</code> کنید و سایت را دوباره منتشر کنید. ذخیرهٔ این پنل به‌تنهایی فقط روی همین مرورگر است.</p>' +
      '<button id="export-team-league" class="button button-secondary" type="button">دریافت فایل لیگ برای انتشار</button></section>';
  }

  function studentCredentialsSection() {
    var students = BarkatAuth.allStudents();
    var options = students.map(function (student) {
      var village = BarkatApp.villageById(student.villageId);
      return '<option value="' + BarkatApp.escape(student.id) + '">' + BarkatApp.escape(student.name) +
        (village ? " · " + BarkatApp.escape(village.name) : "") + "</option>";
    }).join("");
    var result = lastIssuedCredential ?
      '<p class="issued-credential" role="status">رمز اختصاصی هنرجوی <b>' +
        BarkatApp.escape(lastIssuedCredential.name) + '</b>: <code>' +
        BarkatApp.escape(lastIssuedCredential.password) + '</code><br>این رمز فقط همین بار نمایش داده می‌شود؛ در صورت گم‌شدن، رمز را بازنشانی کنید.</p>' : "";
    return '<section class="admin-section"><h4>ساخت یا بازنشانی رمز اختصاصی</h4>' +
      '<p class="admin-note">رمز را جداگانه به همان هنرجو تحویل دهید. پس از ثبت فهرست و صدور رمز، فایل خروجی را جایگزین adventure/data/students.js کنید و سایت را دوباره منتشر کنید.</p>' +
      '<form id="student-account-form" class="admin-form"><label class="full">هنرجو<select name="studentId" required>' +
      (options || '<option value="">ابتدا هنرجو را اضافه کنید</option>') +
      '</select></label><button class="button button-primary full" type="submit"' + (students.length ? "" : " disabled") +
      '>ساخت رمز تازه</button></form>' + result +
      '<button id="export-student-pack" class="button button-secondary" type="button">دریافت فایل فهرست و رمزها برای انتشار</button>' +
      '<p class="admin-note">این نسخه ورود را فقط در مرورگر کنترل می‌کند؛ هنرجوی فنی می‌تواند آن را دور بزند. پیشرفت‌ها بین دستگاه‌ها همگام نمی‌شوند. رمزها در فایل به‌شکل هش ذخیره می‌شوند، اما فهرست عمومی است.</p></section>';
  }

  function messageEditor() {
    var messages = BarkatApp.state.messages;
    if (!messages.length) {
      return '<section class="admin-section"><h4>ویرایش پیام‌های ثبت‌شده</h4><p class="admin-note">هنوز پیامی برای ویرایش وجود ندارد.</p></section>';
    }
    return '<section class="admin-section"><h4>ویرایش پیام‌های ثبت‌شده</h4><form id="message-edit-form" class="admin-form">' +
      '<label class="full">پیام<select name="messageIndex">' + messages.map(function (message, index) {
        return '<option value="' + index + '">' + BarkatApp.escape(message.studentName + " · " + message.text.slice(0, 45)) + "</option>";
      }).join("") + '</select></label><label class="full">متن پیام<textarea name="text" required maxlength="600"></textarea></label>' +
      '<button class="button button-primary full" type="submit">ذخیرهٔ ویرایش</button></form></section>';
  }

  function studentQuestionEditor() {
    var questions = BarkatApp.state.studentQuestions;
    if (!questions.length) {
      return '<section class="admin-section"><h4>ویرایش پرسش‌های ثبت‌شده</h4><p class="admin-note">هنوز پرسشی ثبت نشده است.</p></section>';
    }
    return '<section class="admin-section"><h4>ویرایش یا حذف پرسش‌های ثبت‌شده</h4><form id="student-question-edit-form" class="admin-form">' +
      '<label class="full">پرسش<select name="questionIndex">' + questions.map(function (question, index) {
        var village = BarkatApp.villageById(question.villageId);
        var label = (village ? village.name : question.villageId) + " · " + question.studentName + " · " + question.text.slice(0, 40);
        return '<option value="' + index + '">' + BarkatApp.escape(label) + "</option>";
      }).join("") + '</select></label><label class="full">متن پرسش<textarea name="questionText" required maxlength="800"></textarea></label>' +
      '<button class="button button-primary full" type="submit">ذخیرهٔ ویرایش</button>' +
      '<button class="button button-secondary full" name="deleteQuestion" type="button">حذف پرسش انتخاب‌شده</button></form></section>';
  }

  function proposalReviewSection() {
    var proposals = BarkatApp.state.challengeProposals || [];
    if (!proposals.length) return '<section class="admin-section"><h4>بررسی پیشنهادهای هنرجویان</h4><p class="admin-note">پیشنهاد چالشی ثبت نشده است.</p></section>';
    var options = proposals.map(function (proposal, index) {
      var village = BarkatApp.villageById(proposal.villageId);
      return '<option value="' + index + '">' + BarkatApp.escape((village ? village.name : proposal.villageId) + " · " + proposal.title + " · " + proposal.status) + '</option>';
    }).join("");
    return '<section class="admin-section"><h4>بررسی پیشنهادهای هنرجویان</h4><form id="proposal-review-form" class="admin-form">' +
      '<label class="full">پیشنهاد<select name="proposalIndex">' + options + '</select></label>' +
      '<label class="full">اقدام<select name="action"><option value="در حال بررسی">در حال بررسی</option><option value="نیازمند اصلاح">نیازمند اصلاح</option><option value="تأییدشده">تأییدشده</option><option value="منتشرشده">منتشرشده</option><option value="غیرفعال">غیرفعال</option></select></label>' +
      '<button class="button button-primary full" type="submit">ثبت وضعیت پیشنهاد</button></form></section>';
  }

  function villageRequestSection() {
    var requests = BarkatApp.state.villageChangeRequests || [];
    if (!requests.length) return '<section class="admin-section"><h4>درخواست‌های اصلاح روستا</h4><p class="admin-note">درخواست عضویت یا انتقالی ثبت نشده است.</p></section>';
    var options = requests.map(function (request, index) {
      var fromVillage = BarkatApp.villageById(request.fromVillageId);
      var toVillage = BarkatApp.villageById(request.toVillageId);
      return '<option value="' + index + '">' + BarkatApp.escape(request.studentName + " · " + (fromVillage ? fromVillage.name : request.fromVillageId) + " → " + (toVillage ? toVillage.name : request.toVillageId)) + '</option>';
    }).join("");
    return '<section class="admin-section"><h4>درخواست‌های اصلاح روستا</h4><form id="village-request-form" class="admin-form">' +
      '<label class="full">درخواست<select name="requestIndex">' + options + '</select></label>' +
      '<label class="full">نتیجه<select name="action"><option value="در انتظار بررسی">در انتظار بررسی</option><option value="تأییدشده">تأییدشده</option><option value="ردشد">ردشد</option></select></label>' +
      '<button class="button button-primary full" type="submit">اعمال نتیجه</button></form></section>';
  }

  function allStationOptions() {
    return BarkatNorthernRoute.map(function (v) { return '<option value="' + v.id + '">' + BarkatApp.escape(v.name) + " · شمالی</option>"; }).join("") +
      villageOptions();
  }

  function formValues(form) {
    var values = {};
    new FormData(form).forEach(function (value, key) { values[key] = value; });
    return values;
  }

  function bindForms(panel) {
    panel.querySelector("#village-edit-form").addEventListener("submit", function (event) {
      event.preventDefault();
      var values = formValues(event.currentTarget);
      var edits = BarkatApp.state.villageEdits[values.village] || {};
      ["capacity", "crops", "feature", "description"].forEach(function (key) {
        if (values[key]) edits[key] = values[key];
      });
      BarkatApp.state.villageEdits[values.village] = edits;
      saveAndRender("معرفی ایستگاه ذخیره شد.");
    });
    panel.querySelector("#student-add-form").addEventListener("submit", function (event) {
      event.preventDefault();
      var form = event.currentTarget;
      var values = formValues(form);
      var file = form.elements.photo.files[0];
      if (file && !/^image\//.test(file.type)) {
        BarkatApp.toast("فقط فایل تصویر انتخاب کنید.");
        return;
      }
      var studentId;
      try {
        studentId = BarkatAuth.createStudentId();
      } catch (error) {
        BarkatApp.toast(error.message || "ساخت شناسهٔ هنرجو در این مرورگر ممکن نشد.");
        return;
      }
      readImage(file).then(function (photo) {
        BarkatApp.state.students.push({
          id: studentId,
          name: values.name.trim(), villageId: values.village, field: values.field, grade: values.grade,
          role: values.role, isLeader: form.elements.isLeader.checked, welcome: values.welcome, photo: photo
        });
        if (values.welcome.trim()) {
          BarkatApp.state.messages.push({
            villageId: values.village, studentName: values.name.trim(), text: values.welcome.trim(), photo: photo
          });
        }
        saveAndRender("اطلاعات هنرجو به داده‌های محلی افزوده شد.");
      }).catch(function (error) {
        console.error("خواندن تصویر هنرجو ناموفق بود:", error);
        BarkatApp.toast("تصویر خوانده نشد؛ اندازه یا قالب فایل را بررسی کنید.");
      });
    });
    panel.querySelector("#student-account-form").addEventListener("submit", function (event) {
      event.preventDefault();
      var studentId = event.currentTarget.elements.studentId.value;
      var student = BarkatAuth.allStudents().find(function (item) { return item.id === studentId; });
      if (!student) {
        BarkatApp.toast("هنرجوی انتخاب‌شده پیدا نشد.");
        return;
      }
      var password;
      try {
        password = BarkatAuth.generatePassword();
      } catch (error) {
        BarkatApp.toast(error.message || "ساخت رمز در این مرورگر ممکن نشد.");
        return;
      }
      BarkatAuth.issue(studentId, password).then(function () {
        lastIssuedCredential = { name: student.name, password: password };
        saveAndRender("رمز اختصاصی ساخته شد؛ آن را جداگانه به هنرجو تحویل دهید.");
        BarkatAuth.renderStudentOptions(document.getElementById("student-account"));
      }).catch(function (error) {
        console.error("ساخت رمز هنرجو ناموفق بود:", error);
        BarkatApp.toast(error.message || "ساخت رمز ناموفق بود.");
      });
    });
    panel.querySelector("#export-student-pack").addEventListener("click", function () {
      try {
        var result = BarkatAuth.exportStudentPack();
        BarkatApp.toast("فایل آماده شد: " + result.students + " هنرجو و " + result.accounts + " حساب.");
      } catch (error) {
        console.error("خروجی فهرست هنرجویان ناموفق بود:", error);
        BarkatApp.toast("ساخت فایل فهرست ناموفق بود.");
      }
    });
    panel.querySelector("#message-add-form").addEventListener("submit", function (event) {
      event.preventDefault();
      var values = formValues(event.currentTarget);
      BarkatApp.state.messages.push({
        villageId: values.village, studentName: values.studentName.trim(), text: values.text.trim(), photo: ""
      });
      saveAndRender("پیام هنرجو ذخیره شد.");
    });
    panel.querySelector("#student-question-add-form").addEventListener("submit", function (event) {
      event.preventDefault();
      var values = formValues(event.currentTarget);
      var studentName = values.studentName.trim();
      var text = values.questionText.trim();
      if (!studentName || !text) {
        BarkatApp.toast("نام هنرجو و متن پرسش را وارد کنید.");
        return;
      }
      if (BarkatApp.state.studentQuestions.length >= 500) {
        BarkatApp.toast("حداکثر ۵۰۰ پرسش در این دستگاه قابل ذخیره است.");
        return;
      }
      BarkatApp.state.studentQuestions.push({
        villageId: values.village,
        studentName: studentName,
        text: text
      });
      saveAndRender("پرسش هنرجو در صفحهٔ روستای مربوط ثبت شد.", "message");
    });
    var messageEditForm = panel.querySelector("#message-edit-form");
    if (messageEditForm) {
      var selectedMessage = function () {
        return BarkatApp.state.messages[Number(messageEditForm.elements.messageIndex.value)];
      };
      messageEditForm.elements.messageIndex.addEventListener("change", function () {
        var message = selectedMessage();
        messageEditForm.elements.text.value = message ? message.text : "";
      });
      messageEditForm.elements.text.value = selectedMessage().text;
      messageEditForm.addEventListener("submit", function (event) {
        event.preventDefault();
        var message = selectedMessage();
        if (!message) return;
        message.text = messageEditForm.elements.text.value.trim();
        saveAndRender("پیام ویرایش شد.");
      });
    }
    var questionEditForm = panel.querySelector("#student-question-edit-form");
    if (questionEditForm) {
      var selectedQuestion = function () {
        var index = Number(questionEditForm.elements.questionIndex.value);
        return Number.isInteger(index) ? BarkatApp.state.studentQuestions[index] : null;
      };
      questionEditForm.elements.questionIndex.addEventListener("change", function () {
        var question = selectedQuestion();
        questionEditForm.elements.questionText.value = question ? question.text : "";
      });
      questionEditForm.elements.questionText.value = selectedQuestion().text;
      questionEditForm.addEventListener("submit", function (event) {
        event.preventDefault();
        var question = selectedQuestion();
        var text = questionEditForm.elements.questionText.value.trim();
        if (!question || !text) {
          BarkatApp.toast("پرسش معتبر را انتخاب و متن آن را وارد کنید.");
          return;
        }
        question.text = text;
        saveAndRender("متن پرسش ویرایش شد.", "message");
      });
      questionEditForm.elements.deleteQuestion.addEventListener("click", function () {
        var index = Number(questionEditForm.elements.questionIndex.value);
        if (!Number.isInteger(index) || !BarkatApp.state.studentQuestions[index]) {
          BarkatApp.toast("پرسش انتخاب‌شده پیدا نشد.");
          return;
        }
        if (!window.confirm("پرسش انتخاب‌شده حذف شود؟")) return;
        BarkatApp.state.studentQuestions.splice(index, 1);
        saveAndRender("پرسش حذف شد.", "click");
      });
    }
    panel.querySelector("#challenge-edit-form").addEventListener("submit", function (event) {
      event.preventDefault();
      var values = formValues(event.currentTarget);
      var options = [values.option0, values.option1, values.option2, values.option3].map(function (value) { return value.trim(); });
      if (options.some(function (value) { return !value; })) {
        BarkatApp.toast("هر چهار گزینهٔ چالش را وارد کنید.");
        return;
      }
      if (!BarkatApp.state.challengeEdits[values.village]) BarkatApp.state.challengeEdits[values.village] = {};
      BarkatApp.state.challengeEdits[values.village][values.mission] = {
        type: values.type || "چهارگزینه‌ای",
        question: values.question.trim(),
        options: options,
        answer: Number(values.answer),
        points: Math.max(0, Math.min(1000, Math.floor(Number(values.points) || 0)))
      };
      saveAndRender("چالش محلی ذخیره شد.");
    });
    var proposalReviewForm = panel.querySelector("#proposal-review-form");
    if (proposalReviewForm) {
      proposalReviewForm.addEventListener("submit", function (event) {
        event.preventDefault();
        var values = formValues(event.currentTarget);
        var proposal = BarkatApp.state.challengeProposals[Number(values.proposalIndex)];
        if (!proposal) return;
        proposal.status = values.action;
        if (values.action === "منتشرشده") {
          if (!BarkatApp.state.challengeEdits[proposal.villageId]) BarkatApp.state.challengeEdits[proposal.villageId] = {};
          BarkatApp.state.challengeEdits[proposal.villageId].local = {
            type: proposal.type,
            question: proposal.question,
            options: proposal.options,
            answer: proposal.answer,
            points: proposal.points
          };
          var awardEvent = "approved-challenge:" + proposal.id;
          BarkatScoring.award(BarkatApp.state, awardEvent, BarkatSettings.points.approvedChallenge);
        }
        saveAndRender("وضعیت پیشنهاد به‌روزرسانی شد.");
      });
    }
    var villageRequestForm = panel.querySelector("#village-request-form");
    if (villageRequestForm) {
      villageRequestForm.addEventListener("submit", function (event) {
        event.preventDefault();
        var values = formValues(event.currentTarget);
        var request = BarkatApp.state.villageChangeRequests[Number(values.requestIndex)];
        if (!request) return;
        request.status = values.action;
        if (values.action === "تأییدشده") {
          var localStudent = BarkatApp.state.students.find(function (student) { return student.id === request.studentId; });
          if (localStudent) localStudent.villageId = request.toVillageId;
        }
        saveAndRender("نتیجهٔ درخواست اصلاح روستا ثبت شد.");
      });
    }
    panel.querySelector("#status-edit-form").addEventListener("submit", function (event) {
      event.preventDefault();
      var values = formValues(event.currentTarget);
      if (values.status === "default") delete BarkatApp.state.statusOverrides[values.station];
      else BarkatApp.state.statusOverrides[values.station] = values.status;
      saveAndRender("وضعیت نمایشی ایستگاه به‌روزرسانی شد.");
    });
    bindTeamLeagueForms(panel);
    panel.querySelector("#sound-preview-form").addEventListener("submit", function (event) {
      event.preventDefault();
      if (!BarkatAudio.enabled) {
        BarkatApp.toast("برای شنیدن افکت‌ها، ابتدا صدای بازی را روشن کنید.");
        return;
      }
      BarkatAudio.play(event.currentTarget.elements.effect.value);
    });
    panel.querySelector("#admin-logout").addEventListener("click", function () {
      authenticated = false;
      lastIssuedCredential = null;
      render();
      if (openedFromWelcome) BarkatApp.endAdminMode();
      openedFromWelcome = false;
      BarkatApp.toast("از پنل مدیریت خارج شدید.");
    });
  }

  function readImage(file) {
    if (!file) return Promise.resolve("");
    if (file.size > 10 * 1024 * 1024) {
      return Promise.reject(new Error("Image exceeds the 10 MB limit"));
    }
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var image = new Image();
        image.onload = function () {
          var scale = Math.min(1, 800 / Math.max(image.naturalWidth, image.naturalHeight));
          var canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
          var context = canvas.getContext("2d");
          if (!context) {
            reject(new Error("Canvas is unavailable"));
            return;
          }
          context.fillStyle = "#fff";
          context.fillRect(0, 0, canvas.width, canvas.height);
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          try {
            resolve(canvas.toDataURL("image/jpeg", 0.82));
          } catch (error) {
            reject(error);
          }
        };
        image.onerror = function () { reject(new Error("Image could not be decoded")); };
        image.src = String(reader.result || "");
      };
      reader.onerror = function () { reject(reader.error || new Error("File could not be read")); };
      reader.readAsDataURL(file);
    });
  }

  function bindTeamLeagueForms(panel) {
    var teamForm = panel.querySelector("#team-edit-form");
    var matchForm = panel.querySelector("#team-match-form");
    var finalForm = panel.querySelector("#team-final-form");
    var exportButton = panel.querySelector("#export-team-league");
    var teamLeague = currentTeamLeague();

    function updateCaptainOptions() {
      var team = BarkatTeamLeague.teamById(teamLeague, teamForm.elements.teamId.value);
      if (!team) return;
      teamForm.elements.name.value = team.name;
      teamForm.elements.captainId.innerHTML = team.members.map(function (member) {
        return '<option value="' + BarkatApp.escape(member.id) + '">' +
          BarkatApp.escape(member.name + " · رتبهٔ " + member.rank) + "</option>";
      }).join("");
      teamForm.elements.captainId.value = team.captainId;
      Array.prototype.forEach.call(teamForm.querySelectorAll('input[name="stationIds"]'), function (input) {
        input.checked = team.stationIds.indexOf(input.value) !== -1;
      });
    }

    function updateReserveOptions() {
      var fixtureId = matchForm.elements.matchId.value;
      var round = Number(matchForm.elements.round.value);
      var fixture = BarkatTeamLeague.roundFixtures(round).find(function (item) { return item.id === fixtureId; });
      var replaced = matchForm.elements.reserveReplacedStudentId.value;
      var selectedTeam = matchForm.elements.reserveForTeamId.value;
      var existing = teamLeague.results.find(function (result) { return result.id === fixtureId; });
      var teams = fixture ? [fixture.homeTeamId, fixture.awayTeamId] : [];
      matchForm.elements.reserveForTeamId.innerHTML = '<option value="">بدون ورود ذخیره</option>' +
        teams.map(function (teamId) {
          return '<option value="' + BarkatApp.escape(teamId) + '">' +
            BarkatApp.escape(BarkatTeamLeague.teamName(teamLeague, teamId)) + "</option>";
        }).join("");
      if (existing && existing.reserveForTeamId) selectedTeam = existing.reserveForTeamId;
      matchForm.elements.reserveForTeamId.value = selectedTeam;
      var reserveTeam = BarkatTeamLeague.teamById(teamLeague, selectedTeam);
      matchForm.elements.reserveReplacedStudentId.innerHTML = '<option value="">بدون جایگزینی</option>' +
        (reserveTeam ? reserveTeam.members.map(function (member) {
          return '<option value="' + BarkatApp.escape(member.id) + '">' +
            BarkatApp.escape(member.name) + "</option>";
        }).join("") : "");
      if (existing && existing.reserveReplacedStudentId) replaced = existing.reserveReplacedStudentId;
      matchForm.elements.reserveReplacedStudentId.value = replaced;
    }

    function loadMatch() {
      var round = Number(matchForm.elements.round.value);
      var fixtureId = matchForm.elements.matchId.value;
      var fixture = BarkatTeamLeague.roundFixtures(round).find(function (item) { return item.id === fixtureId; });
      var result = teamLeague.results.find(function (item) { return item.id === fixtureId; });
      if (!fixture) return;
      matchForm.elements.villageId.value = result ? result.villageId :
        BarkatTeamLeague.suggestedStation(fixture, teamLeague);
      matchForm.elements.homeScore.value = result ? result.homeScore : "0";
      matchForm.elements.awayScore.value = result ? result.awayScore : "0";
      matchForm.elements.maxPoints.value = result ? result.maxPoints : "100";
      matchForm.elements.reserveForTeamId.value = "";
      matchForm.elements.reserveReplacedStudentId.value = "";
      updateReserveOptions();
    }

    updateCaptainOptions();
    teamForm.elements.teamId.addEventListener("change", updateCaptainOptions);
    teamForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var values = formValues(teamForm);
      var team = BarkatTeamLeague.teamById(teamLeague, values.teamId);
      var stationIds = Array.prototype.map.call(
        teamForm.querySelectorAll('input[name="stationIds"]:checked'),
        function (input) { return input.value; }
      );
      if (!team || !values.name.trim() ||
          !team.members.some(function (member) { return member.id === values.captainId; }) ||
          stationIds.length < 1 || stationIds.length > 3) {
        BarkatApp.toast("نام، سرگروه و یک تا سه پایگاه روستایی معتبر انتخاب کنید.");
        return;
      }
      var assignedElsewhere = teamLeague.teams.some(function (other) {
        return other.id !== team.id && stationIds.some(function (id) { return other.stationIds.indexOf(id) !== -1; });
      });
      if (assignedElsewhere) {
        BarkatApp.toast("هر روستا فقط می‌تواند پایگاه یک تیم باشد.");
        return;
      }
      team.name = values.name.trim().slice(0, 36);
      team.captainId = values.captainId;
      team.stationIds = stationIds;
      BarkatApp.state.teamLeague = teamLeague;
      saveAndRender("نام و سرگروه تیم ذخیره شد.");
    });

    function populateFixtures() {
      var round = Number(matchForm.elements.round.value);
      var fixtures = BarkatTeamLeague.roundFixtures(round);
      var options = fixtureOptions(round, teamLeague, fixtures[0] ? fixtures[0].id : "");
      matchForm.elements.matchId.innerHTML = options;
      loadMatch();
    }
    matchForm.elements.round.addEventListener("change", populateFixtures);
    matchForm.elements.matchId.addEventListener("change", loadMatch);
    matchForm.elements.reserveForTeamId.addEventListener("change", function () {
      matchForm.elements.reserveReplacedStudentId.value = "";
      updateReserveOptions();
    });
    loadMatch();

    matchForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var values = formValues(matchForm);
      var fixture = BarkatTeamLeague.roundFixtures(Number(values.round)).find(function (item) {
        return item.id === values.matchId;
      });
      var maximum = Number(values.maxPoints);
      var homeScore = Number(values.homeScore);
      var awayScore = Number(values.awayScore);
      if (!fixture || !BarkatTeamLeague.stations.some(function (station) { return station.id === values.villageId; })) {
        BarkatApp.toast("نوبت، بازی و ایستگاه معتبر را انتخاب کنید.");
        return;
      }
      if (!Number.isFinite(maximum) || maximum <= 0 || maximum > 10000 ||
          !Number.isFinite(homeScore) || !Number.isFinite(awayScore) ||
          homeScore < 0 || awayScore < 0 || homeScore > maximum || awayScore > maximum) {
        BarkatApp.toast("امتیاز هر تیم باید بین صفر و حداکثر امتیاز رقابت باشد.");
        return;
      }
      var reserveForTeamId = values.reserveForTeamId || "";
      var reserveReplacedStudentId = values.reserveReplacedStudentId || "";
      var replacementTeam = BarkatTeamLeague.teamById(teamLeague, reserveForTeamId);
      if (reserveForTeamId && [fixture.homeTeamId, fixture.awayTeamId].indexOf(reserveForTeamId) === -1) {
        BarkatApp.toast("ذخیره فقط می‌تواند جایگزین عضوی از یکی از دو تیم این بازی شود.");
        return;
      }
      if (reserveForTeamId && (!reserveReplacedStudentId || !replacementTeam.members.some(function (member) {
        return member.id === reserveReplacedStudentId;
      }))) {
        BarkatApp.toast("عضوی را که ذخیره جایگزین او می‌شود مشخص کنید.");
        return;
      }
      if (reserveForTeamId && teamLeague.results.some(function (item) {
        return item.round === fixture.round && item.id !== fixture.id && item.reserveForTeamId;
      })) {
        BarkatApp.toast("ذخیره در این نوبت قبلاً در یک بازی جایگزین شده است؛ نوبت دیگری را انتخاب کنید.");
        return;
      }
      var existingResult = teamLeague.results.find(function (item) { return item.id === fixture.id; });
      if (!existingResult && !BarkatTeamLeague.stationAvailable(fixture.homeTeamId, values.villageId, teamLeague)) {
        BarkatApp.toast("این بازی باید در پایگاه تیم میزبان یا ایستگاه مشترک سیره مزبان برگزار شود.");
        return;
      }
      var result = {
        id: fixture.id,
        round: fixture.round,
        week: fixture.week,
        homeTeamId: fixture.homeTeamId,
        awayTeamId: fixture.awayTeamId,
        villageId: values.villageId,
        homeScore: Math.round(homeScore * 100) / 100,
        awayScore: Math.round(awayScore * 100) / 100,
        maxPoints: Math.round(maximum * 100) / 100,
        reserveForTeamId: reserveForTeamId,
        reserveReplacedStudentId: reserveReplacedStudentId,
        createdAt: new Date().toISOString()
      };
      var resultIndex = teamLeague.results.findIndex(function (item) { return item.id === result.id; });
      if (resultIndex < 0) teamLeague.results.push(result);
      else teamLeague.results[resultIndex] = result;
      BarkatApp.state.teamLeague = teamLeague;
      saveAndRender(resultIndex < 0 ? "نتیجهٔ بازی در این مرورگر ثبت شد." :
        "نتیجهٔ بازی در این مرورگر اصلاح شد.");
    });

    if (finalForm) {
      finalForm.addEventListener("submit", function (event) {
        event.preventDefault();
        var values = formValues(finalForm);
        var ordered = BarkatTeamLeague.standings(teamLeague);
        var maximum = Number(values.maxPoints);
        var scoreA = Number(values.scoreA);
        var scoreB = Number(values.scoreB);
        if (teamLeague.results.length !== BarkatTeamLeague.regularRounds * 3 ||
            !ordered[0] || !ordered[1] ||
            !BarkatTeamLeague.stations.some(function (station) { return station.id === values.pairedVillageId; })) {
          BarkatApp.toast("برای ثبت فینال، فصل عادی و ایستگاه روستایی معتبر لازم است.");
          return;
        }
        if (!Number.isFinite(maximum) || maximum <= 0 || maximum > 10000 ||
            !Number.isFinite(scoreA) || !Number.isFinite(scoreB) ||
            scoreA < 0 || scoreB < 0 || scoreA > maximum || scoreB > maximum) {
          BarkatApp.toast("امتیازهای فینال باید در بازهٔ صفر تا حداکثر امتیاز باشند.");
          return;
        }
        if (scoreA === scoreB) {
          BarkatApp.toast("فینال مساوی است؛ چالش تکمیلی را برگزار و امتیاز نهایی قهرمانی را ثبت کنید.");
          return;
        }
        teamLeague.finalResult = {
          teamAId: ordered[0].team.id,
          teamBId: ordered[1].team.id,
          scoreA: Math.round(scoreA * 100) / 100,
          scoreB: Math.round(scoreB * 100) / 100,
          maxPoints: Math.round(maximum * 100) / 100,
          pairedVillageId: values.pairedVillageId,
          challengeTitle: values.challengeTitle.trim().slice(0, 120),
          createdAt: new Date().toISOString()
        };
        BarkatApp.state.teamLeague = teamLeague;
        saveAndRender("نتیجهٔ چالش پایانی در این مرورگر ثبت شد.");
      });
    }

    exportButton.addEventListener("click", function () {
      try {
        var source = "var BarkatTeamLeagueData = " +
          JSON.stringify(BarkatTeamLeague.normalize(BarkatApp.state.teamLeague || teamLeague), null, 2) + ";\n";
        var blob = new Blob([source], { type: "text/javascript;charset=utf-8" });
        var url = window.URL.createObjectURL(blob);
        var link = document.createElement("a");
        link.href = url;
        link.download = "team-league.js";
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(function () { window.URL.revokeObjectURL(url); }, 1000);
        BarkatApp.toast("فایل team-league.js آمادهٔ جایگزینی و انتشار است.");
      } catch (error) {
        console.error("ساخت فایل لیگ تیمی ناموفق بود:", error);
        BarkatApp.toast("ساخت فایل لیگ ناموفق بود؛ دوباره تلاش کنید.");
      }
    });
  }

  function saveAndRender(message, effect) {
    var saved = BarkatApp.persist();
    BarkatApp.render();
    render();
    if (saved) {
      BarkatApp.toast(message);
      if (effect) BarkatAudio.play(effect);
    }
  }

  return { login: login, render: render };
})();
