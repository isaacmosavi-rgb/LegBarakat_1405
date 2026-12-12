var BarkatChallengesUI = {
  open: function (villageId, mission, state) {
    var village = BarkatApp.villageById(villageId);
    if (!village || BarkatApp.stationStatus(villageId, state) === "locked") return;
    var question = (state.challengeEdits[villageId] && state.challengeEdits[villageId][mission]) ||
      BarkatChallenges[mission][villageId];
    if (!question) {
      BarkatApp.toast("برای این ایستگاه هنوز چالشی ثبت نشده است.");
      return;
    }
    var holder = document.getElementById("mission-content");
    var record = state.stations[villageId] || {};
    var completed = mission === "local" ? record.localDone : record.educationalDone;
    var questionImage = '<div class="quiz-image-frame"><img class="quiz-image" src="' +
      BarkatApp.escape(question.image || "../images/frame-question-image.png") +
      '" alt="' + BarkatApp.escape(question.imageAlt || "قاب آموزشی مأموریت") + '" loading="lazy" decoding="async"></div>';
    holder.innerHTML = '<section class="quiz-card"><h3>' + (mission === "local" ?
      "چالش ویژهٔ روستای " + BarkatApp.escape(village.name) : "آزمون دانش و مهارت کشاورزی") +
      '</h3><span class="mission-type">' + BarkatApp.escape(question.type || "چهارگزینه‌ای") +
      '</span>' + questionImage + '<p class="quiz-question">' + BarkatApp.escape(question.question) +
      '</p><div class="quiz-options">' + question.options.map(function (option, index) {
        return '<button class="quiz-option" type="button" data-answer="' + index + '"' +
          (completed ? " disabled" : "") + ">" + BarkatApp.escape(option) + "</button>";
      }).join("") + '</div><div id="quiz-feedback" aria-live="polite"></div><div class="quiz-actions"><button class="button button-secondary" type="button" id="close-quiz">بازگشت به ایستگاه</button></div></section>';
    if (completed) {
      var correctOption = holder.querySelector('.quiz-option[data-answer="' + Number(question.answer) + '"]');
      if (correctOption) correctOption.classList.add("correct");
      var reviewNote = document.getElementById("quiz-feedback");
      reviewNote.className = "quiz-feedback success";
      reviewNote.textContent = "این چالش قبلاً تکمیل شده است؛ مرور دوباره امتیاز جدیدی ثبت نمی‌کند.";
    }
    holder.scrollIntoView({ behavior: "smooth", block: "nearest" });
    document.getElementById("close-quiz").addEventListener("click", function () {
      holder.innerHTML = "";
    });
    holder.querySelectorAll(".quiz-option").forEach(function (button) {
      button.addEventListener("click", function () {
        var chosen = Number(button.dataset.answer);
        var correct = chosen === Number(question.answer);
        BarkatAudio.play(correct ? "correct" : "incorrect");
        var feedback = document.getElementById("quiz-feedback");
        if (completed) {
          button.classList.add(correct ? "correct" : "incorrect");
          feedback.className = "quiz-feedback " + (correct ? "success" : "error");
          feedback.textContent = correct ? "پاسخ درست؛ این چالش قبلاً ثبت شده و امتیاز دوباره تعلق نمی‌گیرد." : "این گزینه پاسخ درست نیست؛ مرور ادامه دارد و امتیازی ثبت نمی‌شود.";
          return;
        }
        if (!correct) {
          button.classList.add("incorrect");
          feedback.className = "quiz-feedback error";
          var attemptKey = villageId + ":" + mission;
          state.challengeAttempts[attemptKey] = Math.max(0, Math.floor(Number(state.challengeAttempts[attemptKey]) || 0)) + 1;
          BarkatApp.persist();
          var attemptsLeft = Math.max(0, BarkatSettings.localChallenge.maxAttempts - state.challengeAttempts[attemptKey]);
          feedback.innerHTML = attemptsLeft > 0 ?
            '<div class="quiz-result-panel failed"><img src="../images/panel-answer-incorrect.png" alt="" aria-hidden="true"><h4>پاسخ این بار درست نبود</h4><p>راهنمایی: گزینه‌ها را با هدف آموزشی مأموریت مقایسه کن.</p><small>' + attemptsLeft + ' تلاش دیگر باقی است.</small></div>' :
            '<div class="quiz-result-panel failed"><img src="../images/panel-mission-failed.png" alt="" aria-hidden="true"><h4>این مأموریت کامل نشد</h4><p>امتیاز دوباره از دست نرفت؛ اکنون مفاهیم را مرور کن و برای تلاش جدید دوباره وارد شو.</p><button class="button button-secondary" type="button" data-retry="true">تلاش مجدد</button></div>';
          var retryButton = feedback.querySelector("[data-retry]");
          if (retryButton) retryButton.addEventListener("click", function () {
            state.challengeAttempts[attemptKey] = 0;
            BarkatApp.persist();
            holder.querySelectorAll(".quiz-option").forEach(function (option) {
              option.disabled = false;
              option.classList.remove("incorrect", "correct");
            });
            feedback.innerHTML = "";
            BarkatAudio.play("retry");
          });
          return;
        }
        button.classList.add("correct");
        holder.querySelectorAll(".quiz-option").forEach(function (option) { option.disabled = true; });
        var current = state.stations[villageId] || (state.stations[villageId] = {
          localDone: false, educationalDone: false, completed: false, score: 0, badge: false
        });
        if (mission === "local") current.localDone = true;
        else current.educationalDone = true;
        var answerEvent = "answer:" + villageId + ":" + mission;
        var answerPoints = Number.isFinite(Number(question.points)) ?
          Math.max(0, Math.min(1000, Math.floor(Number(question.points)))) : BarkatSettings.points.correctAnswer;
        if (BarkatScoring.award(state, answerEvent, answerPoints)) {
          current.score += answerPoints;
        }
        var nowCompleted = current.localDone && current.educationalDone;
        var newlyCompleted = nowCompleted && !current.completed;
        if (nowCompleted) {
          current.completed = true;
          current.badge = true;
          if (BarkatScoring.award(state, "station:" + villageId, BarkatSettings.points.specialMission)) {
            current.score += BarkatSettings.points.specialMission;
          }
          if (newlyCompleted) BarkatAudio.play("unlock");
        }
        var saved = BarkatApp.persist();
        feedback.className = "quiz-feedback success";
        if (saved) {
          feedback.innerHTML = newlyCompleted ?
            '<div class="quiz-result-panel completed"><img class="result-achievement" src="../images/panel-mission-completed.png" alt="" aria-hidden="true"><img class="result-burst" src="../images/golden-achievement-burst.png" alt="" aria-hidden="true"><img class="result-reward" src="../images/panel-reward-treasure.png" alt="" aria-hidden="true"><h4>مأموریت کامل شد!</h4><p>' + answerPoints +
            ' امتیاز پاسخ و ' + BarkatSettings.points.specialMission + ' امتیاز تکمیل گرفت؛ نشان این ایستگاه فعال شد.</p><small>درصد عملکرد شما در این سؤال: 100٪</small></div>' :
            '<div class="quiz-result-panel completed"><h4>پاسخ درستان ثبت شد</h4><p>' + answerPoints + ' امتیاز گرفت؛ مأموریت دیگر را هم کامل کن تا مسیر باز شود.</p></div>';
        } else {
          feedback.innerHTML = '<div class="quiz-result-panel failed"><h4>پاسخ درست بود اما ذخیره نشد</h4><p>فوراً پشتیبان بگیرید تا پیشرفت از دست نرود.</p></div>';
        }
        BarkatApp.render();
        if (newlyCompleted) BarkatApp.toast("ایستگاه بعدی باز شد؛ نشان " + village.name + " را گرفتی!");
        window.setTimeout(function () {
          BarkatVillageUI.render(villageId, state);
          BarkatChallengesUI.open(villageId, mission, state);
        }, 1300);
      });
    });
  }
};
