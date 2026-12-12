var BarkatAuth = (function () {
  var iterations = 120000;

  function simpleHash(value) {
    var hash = 2166136261;
    for (var index = 0; index < value.length; index += 1) {
      hash ^= value.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(36);
  }

  function ensureIds(students, prefix) {
    students.forEach(function (student, index) {
      if (!student || typeof student.name !== "string" || typeof student.villageId !== "string") return;
      if (!student.id) {
        student.id = prefix + "-" + simpleHash(student.name + "|" + student.villageId + "|" + index);
      }
    });
  }

  function allStudents() {
    ensureIds(BarkatStudents, "roster");
    ensureIds(AdventureState.students, "local");
    var byId = Object.create(null);
    BarkatStudents.concat(AdventureState.students).forEach(function (student) {
      if (!student || !student.id || !student.name) return;
      byId[student.id] = Object.assign({}, byId[student.id] || {}, student);
    });
    return Object.keys(byId).map(function (id) { return byId[id]; });
  }

  function allAccounts() {
    return (Array.isArray(BarkatAccounts) ? BarkatAccounts : [])
      .concat(AdventureState.studentAccounts || []);
  }

  function availableStudents() {
    var accountIds = Object.create(null);
    allAccounts().forEach(function (account) {
      if (account && account.studentId && account.salt && account.hash) accountIds[account.studentId] = true;
    });
    return allStudents().filter(function (student) { return accountIds[student.id] === true; });
  }

  function renderStudentOptions(select) {
    select.replaceChildren();
    var placeholder = document.createElement("option");
    placeholder.value = "";
    var students = availableStudents();
    placeholder.textContent = students.length ? "نام خود را انتخاب کنید" : "هنوز حسابی برای هنرجویان منتشر نشده است";
    select.appendChild(placeholder);
    students.forEach(function (student) {
      var option = document.createElement("option");
      option.value = student.id;
      option.textContent = student.name;
      select.appendChild(option);
    });
  }

  function hasCrypto() {
    return window.crypto && window.crypto.subtle && window.crypto.getRandomValues && window.TextEncoder;
  }

  function randomBytes(length) {
    if (!hasCrypto()) throw new Error("مرورگر امن برای ساخت یا بررسی رمز در دسترس نیست.");
    var bytes = new Uint8Array(length);
    window.crypto.getRandomValues(bytes);
    return bytes;
  }

  function toBase64(bytes) {
    var binary = "";
    bytes.forEach(function (byte) { binary += String.fromCharCode(byte); });
    return window.btoa(binary);
  }

  function fromBase64(value) {
    var binary = window.atob(value);
    var bytes = new Uint8Array(binary.length);
    for (var index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return bytes;
  }

  function derive(password, salt, count) {
    var material = new TextEncoder().encode(password);
    return window.crypto.subtle.importKey("raw", material, "PBKDF2", false, ["deriveBits"])
      .then(function (key) {
        return window.crypto.subtle.deriveBits({
          name: "PBKDF2",
          salt: salt,
          iterations: count,
          hash: "SHA-256"
        }, key, 256);
      })
      .then(function (bits) { return new Uint8Array(bits); });
  }

  function sameBytes(left, right) {
    if (left.length !== right.length) return false;
    var difference = 0;
    for (var index = 0; index < left.length; index += 1) difference |= left[index] ^ right[index];
    return difference === 0;
  }

  function createStudentId() {
    return "student-" + toBase64(randomBytes(12)).replace(/[+/=]/g, "").slice(0, 16);
  }

  function generatePassword() {
    var alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
    var bytes = randomBytes(12);
    var password = "";
    for (var index = 0; index < 10; index += 1) password += alphabet[bytes[index] % alphabet.length];
    return password;
  }

  function issue(studentId, password) {
    if (!studentId || !password) return Promise.reject(new Error("هنرجو یا رمز معتبر نیست."));
    var salt = randomBytes(16);
    return derive(password, salt, iterations).then(function (hash) {
      var account = {
        studentId: studentId,
        salt: toBase64(salt),
        hash: toBase64(hash),
        iterations: iterations
      };
      AdventureState.studentAccounts = AdventureState.studentAccounts || [];
      var existing = AdventureState.studentAccounts.findIndex(function (item) {
        return item.studentId === studentId;
      });
      if (existing < 0) AdventureState.studentAccounts.push(account);
      else AdventureState.studentAccounts[existing] = account;
      return account;
    });
  }

  function authenticate(studentId, password) {
    if (!studentId || !password) return Promise.resolve(null);
    var student = allStudents().find(function (item) { return item.id === studentId; });
    var account = allAccounts().filter(function (item) {
      return item && item.studentId === studentId && item.salt && item.hash;
    }).pop();
    if (!student || !account) return Promise.resolve(null);
    return derive(password, fromBase64(account.salt), account.iterations || iterations)
      .then(function (hash) {
        return sameBytes(hash, fromBase64(account.hash)) ? student : null;
      });
  }

  function exportStudentPack() {
    ensureIds(BarkatStudents, "roster");
    ensureIds(AdventureState.students, "local");
    var studentsById = Object.create(null);
    BarkatStudents.concat(AdventureState.students).forEach(function (student) {
      if (student && student.id) studentsById[student.id] = Object.assign({}, studentsById[student.id] || {}, student);
    });
    var accountsById = Object.create(null);
    allAccounts().forEach(function (account) {
      if (account && account.studentId && account.salt && account.hash) accountsById[account.studentId] = account;
    });
    var students = Object.keys(studentsById).map(function (id) { return studentsById[id]; });
    var accounts = Object.keys(accountsById).map(function (id) { return accountsById[id]; });
    var content = "var BarkatStudents = " + JSON.stringify(students, null, 2) + ";\n" +
      "var BarkatAccounts = " + JSON.stringify(accounts, null, 2) + ";\n";
    var blob = new Blob([content], { type: "text/javascript;charset=utf-8" });
    var link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "students.js";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function () { URL.revokeObjectURL(link.href); }, 1000);
    return { students: students.length, accounts: accounts.length };
  }

  return {
    allStudents: allStudents,
    availableStudents: availableStudents,
    renderStudentOptions: renderStudentOptions,
    createStudentId: createStudentId,
    generatePassword: generatePassword,
    issue: issue,
    authenticate: authenticate,
    exportStudentPack: exportStudentPack,
    hasCrypto: hasCrypto
  };
})();
