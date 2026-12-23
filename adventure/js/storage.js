var BarkatStorage = (function () {
  function emptyState() {
    return {
      version: 1,
      playerName: "",
      studentProfiles: {},
      studentAccounts: [],
      score: 0,
      stations: {},
      awardEvents: [],
      messages: [],
      studentQuestions: [],
      villageEdits: {},
      students: [],
      challengeEdits: {},
      statusOverrides: {},
      challengeProposals: [],
      villageChangeRequests: [],
      instructorMessages: [],
      challengeAttempts: {},
      teamLeague: null,
      audioSettings: { musicVolume: 38, sfxVolume: 60 }
    };
  }

  function normalizeState(value) {
    var clean = emptyState();
    if (!value || typeof value !== "object" || Array.isArray(value)) return clean;
    clean.playerName = typeof value.playerName === "string" ? value.playerName.slice(0, 40) : "";
    if (value.studentProfiles && typeof value.studentProfiles === "object" && !Array.isArray(value.studentProfiles)) {
      Object.keys(value.studentProfiles).forEach(function (id) {
        var profile = value.studentProfiles[id];
        if (!profile || typeof profile !== "object") return;
        var stations = {};
        if (profile.stations && typeof profile.stations === "object" && !Array.isArray(profile.stations)) {
          Object.keys(profile.stations).forEach(function (stationId) {
            var station = profile.stations[stationId];
            if (!station || typeof station !== "object") return;
            stations[stationId] = {
              localDone: station.localDone === true,
              educationalDone: station.educationalDone === true,
              completed: station.completed === true,
              score: Math.max(0, Math.floor(Number(station.score) || 0)),
              badge: station.badge === true
            };
          });
        }
        clean.studentProfiles[id.slice(0, 100)] = {
          score: Number.isFinite(Number(profile.score)) && Number(profile.score) >= 0 ? Math.floor(Number(profile.score)) : 0,
          stations: stations,
          awardEvents: Array.isArray(profile.awardEvents) ? profile.awardEvents.filter(function (event) {
            return typeof event === "string" && event.length < 160;
          }).slice(0, 3000) : []
        };
      });
    }
    clean.studentAccounts = Array.isArray(value.studentAccounts) ? value.studentAccounts.filter(function (account) {
      return account && typeof account.studentId === "string" &&
        typeof account.salt === "string" && typeof account.hash === "string";
    }).slice(0, 500).map(function (account) {
      return {
        studentId: account.studentId.slice(0, 100),
        salt: account.salt.slice(0, 100),
        hash: account.hash.slice(0, 100),
        iterations: Math.max(10000, Math.min(500000, Math.floor(Number(account.iterations) || 120000)))
      };
    }) : [];
    clean.score = Number.isFinite(Number(value.score)) && Number(value.score) >= 0 ? Math.floor(Number(value.score)) : 0;
    if (value.stations && typeof value.stations === "object" && !Array.isArray(value.stations)) {
      Object.keys(value.stations).forEach(function (id) {
        var station = value.stations[id];
        if (!station || typeof station !== "object") return;
        clean.stations[id] = {
          localDone: station.localDone === true,
          educationalDone: station.educationalDone === true,
          completed: station.completed === true,
          score: Math.max(0, Math.floor(Number(station.score) || 0)),
          badge: station.badge === true
        };
      });
    }
    clean.awardEvents = Array.isArray(value.awardEvents) ? value.awardEvents.filter(function (event) {
      return typeof event === "string" && event.length < 160;
    }).slice(0, 3000) : [];
    clean.messages = Array.isArray(value.messages) ? value.messages.filter(function (message) {
      return message && typeof message.villageId === "string" && typeof message.text === "string";
    }).slice(0, 500).map(function (message) {
      return {
        villageId: message.villageId.slice(0, 80),
        studentName: typeof message.studentName === "string" ? message.studentName.slice(0, 80) : "هنرجوی هنرستان",
        text: message.text.slice(0, 600),
        photo: typeof message.photo === "string" && message.photo.indexOf("data:image/") === 0 ? message.photo : ""
      };
    }) : [];
    clean.studentQuestions = Array.isArray(value.studentQuestions) ? value.studentQuestions.filter(function (question) {
      return question && typeof question.villageId === "string" && typeof question.text === "string";
    }).slice(0, 500).map(function (question) {
      return {
        villageId: question.villageId.slice(0, 80),
        studentName: typeof question.studentName === "string" ? question.studentName.slice(0, 80) : "هنرجوی هنرستان",
        text: question.text.slice(0, 800)
      };
    }) : [];
    clean.students = Array.isArray(value.students) ? value.students.filter(function (student) {
      return student && typeof student.name === "string" && typeof student.villageId === "string";
    }).slice(0, 300).map(function (student) {
      return {
        id: typeof student.id === "string" ? student.id.slice(0, 100) : "",
        name: student.name.slice(0, 80),
        villageId: student.villageId.slice(0, 80),
        field: typeof student.field === "string" ? student.field.slice(0, 120) : "",
        grade: typeof student.grade === "string" ? student.grade.slice(0, 40) : "",
        role: typeof student.role === "string" ? student.role.slice(0, 160) : "",
        isLeader: student.isLeader === true,
        welcome: typeof student.welcome === "string" ? student.welcome.slice(0, 600) : "",
        photo: typeof student.photo === "string" && student.photo.indexOf("data:image/") === 0 ? student.photo : ""
      };
    }) : [];
    if (value.villageEdits && typeof value.villageEdits === "object" && !Array.isArray(value.villageEdits)) {
      Object.keys(value.villageEdits).forEach(function (id) {
        var edit = value.villageEdits[id];
        if (!edit || typeof edit !== "object") return;
        clean.villageEdits[id] = {};
        ["capacity", "crops", "feature", "description"].forEach(function (key) {
          if (typeof edit[key] === "string") clean.villageEdits[id][key] = edit[key].slice(0, 600);
        });
      });
    }
    if (value.challengeEdits && typeof value.challengeEdits === "object" && !Array.isArray(value.challengeEdits)) {
      Object.keys(value.challengeEdits).forEach(function (id) {
        var edits = value.challengeEdits[id];
        if (!edits || typeof edits !== "object") return;
        ["local", "educational"].forEach(function (mission) {
          var challenge = edits[mission];
          if (!challenge || typeof challenge.question !== "string" || !Array.isArray(challenge.options)) return;
          var options = challenge.options.filter(function (option) { return typeof option === "string"; }).slice(0, 4);
          var answer = Number(challenge.answer);
          if (options.length < 2 || !Number.isInteger(answer) || answer < 0 || answer >= options.length) return;
          if (!clean.challengeEdits[id]) clean.challengeEdits[id] = {};
          clean.challengeEdits[id][mission] = {
            type: typeof challenge.type === "string" ? challenge.type.slice(0, 60) : "چهارگزینه‌ای",
            question: challenge.question.slice(0, 400),
            options: options.map(function (option) { return option.slice(0, 180); }),
            answer: answer,
            points: Number.isFinite(Number(challenge.points)) ? Math.max(0, Math.min(1000, Math.floor(Number(challenge.points)))) : null
          };
        });
      });
    }
    if (value.statusOverrides && typeof value.statusOverrides === "object" && !Array.isArray(value.statusOverrides)) {
      Object.keys(value.statusOverrides).forEach(function (id) {
        if (["active", "locked", "completed"].indexOf(value.statusOverrides[id]) !== -1) {
          clean.statusOverrides[id] = value.statusOverrides[id];
        }
      });
    }
    clean.challengeProposals = Array.isArray(value.challengeProposals) ? value.challengeProposals.filter(function (proposal) {
      return proposal && typeof proposal.villageId === "string" && typeof proposal.title === "string";
    }).slice(0, 200).map(function (proposal) {
      return {
        id: String(proposal.id || "").slice(0, 100),
        villageId: proposal.villageId.slice(0, 80),
        title: proposal.title.slice(0, 160),
        description: typeof proposal.description === "string" ? proposal.description.slice(0, 1200) : "",
        objective: typeof proposal.objective === "string" ? proposal.objective.slice(0, 600) : "",
        type: typeof proposal.type === "string" ? proposal.type.slice(0, 60) : "چهارگزینه‌ای",
        question: typeof proposal.question === "string" ? proposal.question.slice(0, 400) : "",
        options: Array.isArray(proposal.options) ? proposal.options.filter(function (option) { return typeof option === "string"; }).slice(0, 6).map(function (option) { return option.slice(0, 180); }) : [],
        answer: Math.max(0, Math.floor(Number(proposal.answer) || 0)),
        explanation: typeof proposal.explanation === "string" ? proposal.explanation.slice(0, 800) : "",
        points: Math.max(0, Math.min(1000, Math.floor(Number(proposal.points) || 20))),
        difficulty: typeof proposal.difficulty === "string" ? proposal.difficulty.slice(0, 40) : "متوسط",
        designers: typeof proposal.designers === "string" ? proposal.designers.slice(0, 300) : "",
        status: ["پیش‌نویس", "ارسال‌شده", "در حال بررسی", "نیازمند اصلاح", "تأییدشده", "منتشرشده", "غیرفعال"].indexOf(proposal.status) !== -1 ? proposal.status : "پیش‌نویس",
        createdAt: typeof proposal.createdAt === "string" ? proposal.createdAt.slice(0, 40) : ""
      };
    }) : [];
    clean.villageChangeRequests = Array.isArray(value.villageChangeRequests) ? value.villageChangeRequests.filter(function (request) {
      return request && typeof request.studentId === "string";
    }).slice(0, 200).map(function (request) {
      return {
        studentId: request.studentId.slice(0, 100),
        studentName: typeof request.studentName === "string" ? request.studentName.slice(0, 80) : "",
        fromVillageId: typeof request.fromVillageId === "string" ? request.fromVillageId.slice(0, 80) : "",
        toVillageId: typeof request.toVillageId === "string" ? request.toVillageId.slice(0, 80) : "",
        reason: typeof request.reason === "string" ? request.reason.slice(0, 800) : "",
        status: request.status === "تأییدشده" ? "تأییدشده" : (request.status === "ردشد" ? "ردشد" : "در انتظار بررسی")
      };
    }) : [];
    clean.instructorMessages = Array.isArray(value.instructorMessages) ? value.instructorMessages.filter(function (message) {
      return message && typeof message.text === "string";
    }).slice(0, 300).map(function (message) {
      return {
        villageId: typeof message.villageId === "string" ? message.villageId.slice(0, 80) : "",
        studentId: typeof message.studentId === "string" ? message.studentId.slice(0, 100) : "",
        text: message.text.slice(0, 800),
        createdAt: typeof message.createdAt === "string" ? message.createdAt.slice(0, 40) : ""
      };
    }) : [];
    clean.challengeAttempts = value.challengeAttempts && typeof value.challengeAttempts === "object" && !Array.isArray(value.challengeAttempts) ? value.challengeAttempts : {};
    clean.teamLeague = value.teamLeague && typeof value.teamLeague === "object" && !Array.isArray(value.teamLeague) ?
      BarkatTeamLeague.normalize(value.teamLeague) : null;
    if (value.audioSettings && typeof value.audioSettings === "object") {
      clean.audioSettings.musicVolume = Math.max(0, Math.min(100, Math.floor(Number(value.audioSettings.musicVolume) || 38)));
      clean.audioSettings.sfxVolume = Math.max(0, Math.min(100, Math.floor(Number(value.audioSettings.sfxVolume) || 60)));
    }
    clean.version = 1;
    return clean;
  }

  function load() {
    try {
      var raw = localStorage.getItem(BarkatSettings.storageKey);
      return raw ? normalizeState(JSON.parse(raw)) : emptyState();
    } catch (error) {
      console.error("پیشرفت محلی بارگذاری نشد:", error);
      return emptyState();
    }
  }

  function save(state) {
    try {
      localStorage.setItem(BarkatSettings.storageKey, JSON.stringify(state));
      return true;
    } catch (error) {
      console.error("ذخیرهٔ محلی انجام نشد:", error);
      return false;
    }
  }

  function reset() {
    try {
      localStorage.removeItem(BarkatSettings.storageKey);
      return true;
    } catch (error) {
      console.error("پاک‌سازی اطلاعات محلی انجام نشد:", error);
      return false;
    }
  }

  function available() {
    try {
      var testKey = BarkatSettings.storageKey + "-probe";
      localStorage.setItem(testKey, "1");
      localStorage.removeItem(testKey);
      return true;
    } catch (error) {
      return false;
    }
  }

  return { load: load, save: save, reset: reset, normalize: normalizeState, available: available };
})();
