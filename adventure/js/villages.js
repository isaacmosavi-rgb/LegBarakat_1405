var BarkatVillageUI = {
  villageOptions: function (currentId) {
    return BarkatNorthernRoute.concat(BarkatVillages).map(function (village) {
      return '<option value="' + village.id + '"' + (village.id === currentId ? " selected" : "") + ">" +
        BarkatApp.escape(village.name) + "</option>";
    }).join("");
  },
  render: function (id, state) {
    var village = BarkatApp.villageById(id);
    if (!village) return;
    var record = state.stations[id] || {};
    var data = Object.assign({}, village, state.villageEdits[id] || {});
    var status = BarkatApp.stationStatus(id, state);
    var students = BarkatAuth.allStudents().filter(function (student) { return student.villageId === id; });
    var messages = state.messages.filter(function (message) { return message.villageId === id; });
    var studentQuestions = state.studentQuestions.filter(function (question) { return question.villageId === id; });
    var studentCards = students.length ? students.map(function (student) {
      return '<article class="student-card"><img src="' + BarkatApp.escape(student.photo || "assets/images/student-default.png") +
        '" alt="" onerror="this.src=\'assets/images/student-default.png\'"><span><b>' + BarkatApp.escape(student.name) +
        '</b><small>' + BarkatApp.escape(student.field || "در حال تکمیل") + " · پایهٔ " + BarkatApp.escape(student.grade || "در حال تکمیل") +
        " · " + BarkatApp.escape(student.role || "در حال تکمیل") + "</small></span></article>";
    }).join("") : '<p class="empty-note">اطلاعات هنرجویان این ایستگاه هنوز وارد نشده است؛ از پنل مدیریت آزمایشی می‌توان اطلاعات محلی افزود.</p>';
    var messageCards = messages.length ? messages.map(function (message) {
      return '<article class="message-card"><img src="' + BarkatApp.escape(message.photo || "assets/images/student-default.png") +
        '" alt="" onerror="this.src=\'assets/images/student-default.png\'"><span><b>' + BarkatApp.escape(message.studentName) +
        '</b><p>' + BarkatApp.escape(message.text) + "</p></span></article>";
    }).join("") : '<p class="empty-note">پیام خوشامدگویی هنوز ثبت نشده است.</p>';
    var questionCards = studentQuestions.length ? studentQuestions.map(function (question) {
      return '<article class="student-question"><b>' + BarkatApp.escape(question.studentName) +
        '</b><p>' + BarkatApp.escape(question.text) + "</p></article>";
    }).join("") : '<p class="empty-note">هنوز پرسشی برای این روستا ثبت نشده است.</p>';
    var statusText = status === "completed" ? "تکمیل‌شده" : (status === "active" ? "آمادهٔ ماجراجویی" : "قفل‌شده");
    var badgeIcon = '<img class="station-badge-icon' + (record.badge ? "" : " pending") +
      '" src="assets/images/ui/badge-village-128.png" alt="" aria-hidden="true" loading="lazy" decoding="async">';
    var tasks = [
      { key: "local", title: "چالش ویژهٔ روستای " + data.name, done: record.localDone },
      { key: "educational", title: "آزمون دانش و مهارت کشاورزی", done: record.educationalDone }
    ];
    var taskMarkup = tasks.map(function (task) {
      return '<button class="mission-tile ' + (task.done ? "done" : "") + '" type="button" data-mission="' + task.key + '"' +
        (status === "locked" ? " disabled" : "") + '><span class="mission-type">' +
        (task.key === "local" ? "مأموریت محلی" : "چالش آموزشی") + "</span><b>" + BarkatApp.escape(task.title) +
        '</b><small>' + (task.done ? "✓ تکمیل‌شده · برای مرور باز کن" : "برای شروع، اینجا را انتخاب کن") + "</small></button>";
    }).join("");
    var ownStudent = BarkatAuth.allStudents().find(function (student) { return student.id === BarkatApp.activeStudentId; });
    var ownVillageId = ownStudent ? ownStudent.villageId : "";
    var canAccessWorkshop = ownVillageId === id;
    var proposals = (state.challengeProposals || []).filter(function (proposal) { return proposal.villageId === id; });
    var proposalCards = proposals.length ? proposals.map(function (proposal) {
      return '<article class="proposal-card"><div><b>' + BarkatApp.escape(proposal.title) +
        '</b><span>' + BarkatApp.escape(proposal.status) + '</span></div><p>' + BarkatApp.escape(proposal.description) +
        '</p><small>' + BarkatApp.escape(proposal.type) + " · " + BarkatApp.escape(proposal.difficulty) + " · " + Number(proposal.points || 0).toLocaleString("fa-IR") + " امتیاز</small></article>";
    }).join("") : '<p class="empty-note">هنوز پیشنهادی برای این کارگاه ثبت نشده است.</p>';
    var memberCount = students.length;
    var leader = students.find(function (student) { return student.isLeader; }) || students[0];
    var groupMarkup =
      '<section class="village-section group-section"><h3>گروه روستای ' + BarkatApp.escape(data.name) + '</h3>' +
      '<div class="group-summary"><span><small>تعداد اعضا</small><b>' + memberCount + '</b></span><span><small>سربازگروه</small><b>' + BarkatApp.escape(leader ? leader.name : "تعیین‌نشده") +
      '</b></span><span><small>وضعیت گروه</small><b>' + (memberCount ? "فعال در ماجراجویی" : "منتظر عضو") + '</b></span></div>' +
      '<form id="village-change-form" class="village-change-form"><label>درخواست اصلاح روستا<select name="village">' + BarkatVillageUI.villageOptions(id) +
      '</select></label><label>علت درخواست<textarea name="reason" maxlength="800" required></textarea></label>' +
      '<button class="button button-secondary" type="submit"' + (ownStudent ? "" : " disabled") + '>ثبت درخواست برای هنرآموز</button></form></section>';
    var workshopMarkup = '<section class="village-section workshop-section"><h3>کارگاه طراحی چالش روستا</h3>' +
      proposalCards + (canAccessWorkshop ?
      '<form id="proposal-form" class="proposal-form">' +
      '<label>عنوان چالش<input name="title" maxlength="160" required></label>' +
      '<label>نوع چالش<select name="type"><option>چهارگزینه‌ای</option><option>صحیح و غلط</option><option>چندمرحله‌ای</option><option>تشخیص تصویری</option><option>مسئله عملی کشاورزی</option><option>عیب‌یابی ماشین‌آلات</option><option>چالش گروهی</option></select></label>' +
      '<label class="full">توضیحات<textarea name="description" maxlength="1200" required></textarea></label>' +
      '<label class="full">هدف آموزشی<input name="objective" maxlength="600"></label>' +
      '<label class="full">سؤال<input name="question" maxlength="400" required></label>' +
      '<div class="proposal-options full">' +
      '<label>پاسخ ۱<input name="option0" maxlength="180" required></label><label>پاسخ ۲<input name="option1" maxlength="180" required></label>' +
      '<label>پاسخ ۳<input name="option2" maxlength="180"></label><label>پاسخ ۴<input name="option3" maxlength="180"></label>' +
      '</div><label>پاسخ صحیح<select name="answer"><option value="0">پاسخ ۱</option><option value="1">پاسخ ۲</option><option value="2">پاسخ ۳</option><option value="3">پاسخ ۴</option></select></label>' +
      '<label>امتیاز پیشنهادی<input name="points" type="number" min="0" max="1000" value="20"></label>' +
      '<label>دشواری<select name="difficulty"><option>آسان</option><option selected>متوسط</option><option>سخت</option></select></label>' +
      '<label class="full">توضیح پاسخ<textarea name="explanation" maxlength="800"></textarea></label>' +
      '<label class="full">نام طراحان و مشارکت‌کنندگان<input name="designers" maxlength="300"></label>' +
      '<div class="proposal-actions full"><button class="button button-secondary" name="draft" type="submit">ذخیره پیش‌نویس</button><button class="button button-primary" name="submit" type="submit">ارسال برای هنرآموز</button></div>' +
      '</form>' : '<p class="empty-note">ثبت پیشنهاد فقط برای هنرجویان عضو همین روستا فعال است.</p>') +
      '</section>';

    document.getElementById("village-content").innerHTML =
      '<div class="village-hero" style="background-image:url(\'' + BarkatApp.escape(data.image || "assets/images/adventure-bg.png") + '\')">' +
      '<div class="village-hero-copy"><small>ایستگاه ' + data.order + " · " + statusText + "</small><h2 id=\"village-title\">" +
      BarkatApp.escape(data.name) + "</h2><p>" + (data.isSchool ? "مقصد ماجراجویی" : "سفری برای شناخت دانش و ظرفیت‌های محلی") +
      '</p></div></div><div class="village-body"><div class="station-scoreboard"><span>وضعیت: ' + statusText +
      '</span><span>⭐ ' + (record.score || 0) + " امتیاز</span><span class=\"station-badge-state\">" + badgeIcon +
      (record.badge ? "نشان دریافت شد" : "نشان پیش‌رو") +
      '</span></div><section class="village-section"><h3>دربارهٔ این ایستگاه</h3><p>' +
      BarkatApp.escape(data.description || "اطلاعات معرفی این روستا در حال تکمیل است.") +
      '</p><div class="station-description"><div class="description-chip"><small>ظرفیت کشاورزی</small><b>' +
      BarkatApp.escape(data.capacity || "در حال تکمیل") + '</b></div><div class="description-chip"><small>محصولات شاخص</small><b>' +
      BarkatApp.escape(data.crops || "در حال تکمیل") + '</b></div><div class="description-chip"><small>ویژگی محلی</small><b>' +
      BarkatApp.escape(data.feature || "در حال تکمیل") + '</b></div></div></section><section class="village-section"><h3>هنرجویان این ایستگاه</h3><div class="student-list">' +
      studentCards + '</div></section><section class="village-section"><h3>پیام هنرجویان</h3><div class="message-list">' +
      messageCards + '</div></section><section class="village-section"><h3>پرسش‌های هنرجویان این روستا</h3><div class="student-question-list">' +
      questionCards +       '</div></section>' + groupMarkup + workshopMarkup +
      '<section class="village-section"><h3>دو مأموریت برای ادامهٔ مسیر</h3><div class="mission-grid">' +
      taskMarkup + '</div></section><div id="mission-content"></div></div>';

    document.querySelectorAll(".mission-tile").forEach(function (button) {
      button.addEventListener("click", function () {
        BarkatChallengesUI.open(id, button.dataset.mission, state);
      });
    });
    var changeForm = document.getElementById("village-change-form");
    if (changeForm) {
      changeForm.addEventListener("submit", function (event) {
        event.preventDefault();
        var student = BarkatAuth.allStudents().find(function (item) { return item.id === BarkatApp.activeStudentId; });
        if (!student) {
          BarkatApp.toast("ابتدا با حساب هنرجو وارد شوید.");
          return;
        }
        var values = new FormData(changeForm);
        var reason = String(values.get("reason") || "").trim();
        if (!reason) {
          BarkatApp.toast("علت درخواست را بنویسید.");
          return;
        }
        state.villageChangeRequests.push({
          studentId: student.id,
          studentName: student.name,
          fromVillageId: student.villageId,
          toVillageId: String(values.get("village") || ""),
          reason: reason,
          status: "در انتظار بررسی"
        });
        BarkatApp.persist();
        changeForm.reset();
        BarkatApp.toast("درخواست اصلاح روستا برای هنرآموز ثبت شد.");
      });
    }
    var proposalForm = document.getElementById("proposal-form");
    if (proposalForm) {
      proposalForm.addEventListener("submit", function (event) {
        event.preventDefault();
        var submitter = event.submitter;
        var student = BarkatAuth.allStudents().find(function (item) { return item.id === BarkatApp.activeStudentId; });
        if (!student || student.villageId !== id) {
          BarkatApp.toast("فقط هنرجوی عضو این روستا می‌تواند پیشنهاد ثبت کند.");
          return;
        }
        var values = new FormData(proposalForm);
        var title = String(values.get("title") || "").trim();
        var description = String(values.get("description") || "").trim();
        var question = String(values.get("question") || "").trim();
        var options = [values.get("option0"), values.get("option1"), values.get("option2"), values.get("option3")]
          .map(function (option) { return String(option || "").trim(); })
          .filter(function (option) { return option; });
        if (!title || !description || !question || options.length < 2) {
          BarkatApp.toast("عنوان، توضیحات، سؤال و حداقل دو پاسخ را کامل کنید.");
          return;
        }
        var answer = Math.max(0, Math.min(options.length - 1, Number(values.get("answer") || 0)));
        state.challengeProposals.push({
          id: "proposal-" + Date.now().toString(36),
          villageId: id,
          title: title,
          description: description,
          objective: String(values.get("objective") || "").trim(),
          type: String(values.get("type") || "چهارگزینه‌ای"),
          question: question,
          options: options,
          answer: answer,
          explanation: String(values.get("explanation") || "").trim(),
          points: Math.max(0, Math.min(1000, Math.floor(Number(values.get("points") || 20)))),
          difficulty: String(values.get("difficulty") || "متوسط"),
          designers: String(values.get("designers") || student.name),
          status: submitter && submitter.name === "submit" ? "ارسال‌شده" : "پیش‌نویس",
          createdAt: new Date().toISOString()
        });
        BarkatApp.persist();
        BarkatVillageUI.render(id, state);
        BarkatApp.toast(submitter && submitter.name === "submit" ? "پیشنهاد برای بررسی هنرآموز ارسال شد." : "پیش‌نویس چالش ذخیره شد.");
        if (window.BarkatAudio) BarkatAudio.play("message");
      });
    }
  }
};
