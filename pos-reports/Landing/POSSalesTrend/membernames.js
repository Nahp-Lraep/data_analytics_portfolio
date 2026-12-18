(function () {
  var LIST = [
    { id: "100101", short: "Member A", match: ["membera"] },
    { id: "100103", short: "Member C", match: ["memberc"] },
    { id: "100104", short: "Member D", match: ["memberd"] },
    { id: "100105", short: "Member E", match: ["membere"] },
    { id: "100106", short: "Member F", match: ["memberf"] },
    { id: "100107", short: "Member G", match: ["memberg"] },
    { id: "100114", short: "Member N", match: ["membern"] },
    { id: "100116", short: "Member P", match: ["memberp"] },
    { id: "100117", short: "Member Q", match: ["memberq"] },
    { id: "100120", short: "Member T", match: ["membert"] },
    { id: "100121", short: "Member U", match: ["memberu"] },
    { id: "100123", short: "Member W", match: ["memberw"] },
    { short: "Member R", match: ["memberr"] },
    { short: "Member Z", match: ["memberz"] },
    { short: "Member X", match: ["memberx"] },
    { short: "Member L", match: ["memberl"] },
    { short: "Member Y", match: ["membery"] },
    { short: "Member B", match: ["memberb"] }
  ];

  function squash(s) {
    return String(s == null ? "" : s).toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "");
  }

  var cache = {};

  function short(name, id) {
    if (id != null && String(id).trim() !== "") {
      var key = String(id).trim();
      for (var i = 0; i < LIST.length; i++) if (LIST[i].id === key) return LIST[i].short;
    }
    if (name == null || name === "") return name;
    var raw = String(name);
    if (raw in cache) return cache[raw];
    var s = squash(raw), out = raw;
    for (var j = 0; j < LIST.length && out === raw; j++) {
      for (var k = 0; k < LIST[j].match.length; k++) {
        if (s.indexOf(LIST[j].match[k]) === 0) { out = LIST[j].short; break; }
      }
    }
    cache[raw] = out;
    return out;
  }

  function matches(name, term) {
    term = String(term || "").toLowerCase();
    if (!term) return true;
    return String(short(name)).toLowerCase().indexOf(term) !== -1 || String(name).toLowerCase().indexOf(term) !== -1;
  }

  window.POSMemberNames = { short: short, matches: matches, list: LIST };
})();
