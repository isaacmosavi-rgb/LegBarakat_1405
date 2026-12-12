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
