var BarkatTeamLeague = (function () {
  var regularRounds = 10;
  var base = window.BarkatTeamLeagueData;
  var stations = BarkatNorthernRoute.concat(BarkatVillages.filter(function (village) {
    return village.id !== "school" && (village.route === "south" || village.route === "shared");
  }));

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function teamById(data, id) {
    return data.teams.find(function (team) { return team.id === id; }) || null;
  }

  function roundFixtures(round) {
    var number = Math.floor(Number(round));
    if (!Number.isInteger(number) || number < 1 || number > regularRounds) return [];
    var teams = base.teams.map(function (team) { return team.id; });
    var cycleRound = ((number - 1) % 5) + 1;
    for (var index = 1; index < cycleRound; index += 1) {
      teams.splice(1, 0, teams.pop());
    }
    return [0, 1, 2].map(function (index) {
      var home = teams[index];
      var away = teams[teams.length - 1 - index];
      if (number > 5) {
        var swap = home;
        home = away;
        away = swap;
      }
      return {
        id: "round-" + number + "-match-" + (index + 1),
        round: number,
        week: Math.ceil(number / 2),
        fixture: index + 1,
        homeTeamId: home,
        awayTeamId: away
      };
    });
  }

  function validScore(value, maximum) {
    var score = Number(value);
    return Number.isFinite(score) && score >= 0 && score <= maximum ? Math.round(score * 100) / 100 : null;
  }

  function validStation(id, includeSchool) {
    return stations.some(function (station) { return station.id === id; }) ||
      (includeSchool === true && id === "school");
  }

  function normalize(value) {
    var clean = clone(base);
    if (!value || typeof value !== "object" || Array.isArray(value)) return clean;

    if (Array.isArray(value.teams)) {
      var usedBaseStations = {};
      clean.teams = clean.teams.map(function (team) {
        var stored = value.teams.find(function (item) { return item && item.id === team.id; });
        if (!stored) {
          team.stationIds.forEach(function (id) { usedBaseStations[id] = true; });
          return team;
        }
        if (typeof stored.name === "string" && stored.name.trim()) team.name = stored.name.trim().slice(0, 36);
        if (team.members.some(function (member) { return member.id === stored.captainId; })) {
          team.captainId = stored.captainId;
        }
        if (Array.isArray(stored.stationIds)) {
          var assigned = [];
          stored.stationIds.forEach(function (id) {
            var station = stations.find(function (item) { return item.id === id && item.route !== "shared"; });
            if (station && !usedBaseStations[id] && assigned.indexOf(id) === -1 && assigned.length < 3) {
              assigned.push(id);
              usedBaseStations[id] = true;
            }
          });
          if (assigned.length) team.stationIds = assigned;
          else {
            team.stationIds = team.stationIds.filter(function (id) {
              if (usedBaseStations[id]) return false;
              usedBaseStations[id] = true;
              return true;
            });
          }
        } else {
          team.stationIds = team.stationIds.filter(function (id) {
            if (usedBaseStations[id]) return false;
            usedBaseStations[id] = true;
            return true;
          });
        }
        return team;
      });
    }

    var usedFixtures = {};
    var usedTeams = {};
    var usedReserveRounds = {};
    clean.results = Array.isArray(value.results) ? value.results.slice(0, 60).sort(function (left, right) {
      return Number(left && left.round) - Number(right && right.round) ||
        String(left && left.id || "").localeCompare(String(right && right.id || ""));
    }).reduce(function (results, result) {
      if (!result || typeof result !== "object") return results;
      var round = Math.floor(Number(result.round));
      var fixture = roundFixtures(round).find(function (item) { return item.id === result.id; });
      if (!fixture || fixture.homeTeamId !== result.homeTeamId || fixture.awayTeamId !== result.awayTeamId) return results;
      var maximum = Number(result.maxPoints);
      if (!Number.isFinite(maximum) || maximum <= 0 || maximum > 10000) return results;
      var homeScore = validScore(result.homeScore, maximum);
      var awayScore = validScore(result.awayScore, maximum);
      if (homeScore === null || awayScore === null || !validStation(result.villageId, false)) return results;
      var fixtureKey = fixture.id;
      var roundKey = String(round);
      if (usedFixtures[fixtureKey] || usedTeams[roundKey + ":" + fixture.homeTeamId] ||
          usedTeams[roundKey + ":" + fixture.awayTeamId]) return results;

      var reserveForTeamId = result.reserveForTeamId === fixture.homeTeamId ||
        result.reserveForTeamId === fixture.awayTeamId ? result.reserveForTeamId : "";
      var reserveReplacedStudentId = "";
      if (reserveForTeamId) {
        var replacedTeam = teamById(clean, reserveForTeamId);
        var isMember = replacedTeam && replacedTeam.members.some(function (member) {
          return member.id === result.reserveReplacedStudentId;
        });
        if (!isMember || usedReserveRounds[roundKey]) reserveForTeamId = "";
        else {
          reserveReplacedStudentId = result.reserveReplacedStudentId;
          usedReserveRounds[roundKey] = true;
        }
      }

      usedFixtures[fixtureKey] = true;
      usedTeams[roundKey + ":" + fixture.homeTeamId] = true;
      usedTeams[roundKey + ":" + fixture.awayTeamId] = true;
      results.push({
        id: fixture.id,
        round: round,
        week: fixture.week,
        homeTeamId: fixture.homeTeamId,
        awayTeamId: fixture.awayTeamId,
        villageId: result.villageId,
        homeScore: homeScore,
        awayScore: awayScore,
        maxPoints: Math.round(maximum * 100) / 100,
        reserveForTeamId: reserveForTeamId,
        reserveReplacedStudentId: reserveReplacedStudentId,
        createdAt: typeof result.createdAt === "string" ? result.createdAt.slice(0, 40) : ""
      });
      return results;
    }, []) : [];

    clean.finalResult = normalizeFinal(value.finalResult, clean);
    return clean;
  }

  function normalizeFinal(value, data) {
    if (!value || typeof value !== "object" || data.results.length !== regularRounds * 3) return null;
    var ordered = standings(data);
    var firstTeam = ordered[0] && ordered[0].team;
    var secondTeam = ordered[1] && ordered[1].team;
    if (!firstTeam || !secondTeam || value.teamAId !== firstTeam.id || value.teamBId !== secondTeam.id) return null;
    var maximum = Number(value.maxPoints);
    if (!Number.isFinite(maximum) || maximum <= 0 || maximum > 10000 ||
        validScore(value.scoreA, maximum) === null || validScore(value.scoreB, maximum) === null ||
        !validStation(value.pairedVillageId, false)) return null;
    return {
      teamAId: firstTeam.id,
      teamBId: secondTeam.id,
      scoreA: validScore(value.scoreA, maximum),
      scoreB: validScore(value.scoreB, maximum),
      maxPoints: Math.round(maximum * 100) / 100,
      pairedVillageId: value.pairedVillageId,
      challengeTitle: typeof value.challengeTitle === "string" ? value.challengeTitle.trim().slice(0, 120) : "",
      createdAt: typeof value.createdAt === "string" ? value.createdAt.slice(0, 40) : ""
    };
  }

  function standings(data) {
    var rows = data.teams.map(function (team) {
      return {
        team: team,
        played: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        leaguePoints: 0,
        scoreFor: 0,
        scoreAgainst: 0,
        scoreMaximum: 0,
        reserveAppearances: 0,
        recent: []
      };
    });
    data.results.slice().sort(function (left, right) {
      return left.round - right.round || left.id.localeCompare(right.id);
    }).forEach(function (result) {
      var home = rows.find(function (row) { return row.team.id === result.homeTeamId; });
      var away = rows.find(function (row) { return row.team.id === result.awayTeamId; });
      if (!home || !away) return;
      home.played += 1;
      away.played += 1;
      home.scoreFor += result.homeScore;
      home.scoreAgainst += result.awayScore;
      away.scoreFor += result.awayScore;
      away.scoreAgainst += result.homeScore;
      home.scoreMaximum += result.maxPoints;
      away.scoreMaximum += result.maxPoints;
      if (result.reserveForTeamId === home.team.id) home.reserveAppearances += 1;
      if (result.reserveForTeamId === away.team.id) away.reserveAppearances += 1;
      if (result.homeScore > result.awayScore) {
        home.wins += 1;
        away.losses += 1;
        home.leaguePoints += 3;
        home.recent.push("برد");
        away.recent.push("باخت");
      } else if (result.homeScore < result.awayScore) {
        away.wins += 1;
        home.losses += 1;
        away.leaguePoints += 3;
        home.recent.push("باخت");
        away.recent.push("برد");
      } else {
        home.draws += 1;
        away.draws += 1;
        home.leaguePoints += 1;
        away.leaguePoints += 1;
        home.recent.push("مساوی");
        away.recent.push("مساوی");
      }
    });
    return rows.sort(function (left, right) {
      return right.leaguePoints - left.leaguePoints ||
        (right.scoreFor - right.scoreAgainst) - (left.scoreFor - left.scoreAgainst) ||
        right.scoreFor - left.scoreFor ||
        left.scoreAgainst - right.scoreAgainst ||
        left.team.id.localeCompare(right.team.id);
    });
  }

  function nextRound(data) {
    for (var round = 1; round <= regularRounds; round += 1) {
      var matches = roundFixtures(round);
      if (matches.some(function (match) {
        return !data.results.some(function (result) { return result.id === match.id; });
      })) return round;
    }
    return null;
  }

  function teamName(data, id) {
    var team = teamById(data, id);
    return team ? team.name : "تیم";
  }

  function suggestedStation(fixture, data) {
    var team = teamById(data || base, fixture.homeTeamId);
    var assignedStations = team && team.stationIds || [];
    return assignedStations.length ?
      assignedStations[(fixture.round - 1) % assignedStations.length] :
      stations[((fixture.round - 1) * 3 + fixture.fixture - 1) % stations.length].id;
  }

  function stationAvailable(teamId, stationId, data) {
    if (stationId === "sireh") return true;
    var team = teamById(data || base, teamId);
    return Boolean(team && team.stationIds.indexOf(stationId) !== -1);
  }

  function stationById(id) {
    return stations.find(function (station) { return station.id === id; }) ||
      (id === "school" ? BarkatVillages.find(function (station) { return station.id === id; }) : null);
  }

  function stationRoute(id) {
    if (BarkatNorthernRoute.some(function (station) { return station.id === id; })) return "شمال";
    var station = stationById(id);
    return station && station.route === "south" ? "جنوب" :
      (station && station.route === "shared" ? "مشترک" : "هنرستان");
  }

  function reserveAppearances(data) {
    return data.teams.map(function (team) {
      return {
        teamId: team.id,
        count: data.results.filter(function (result) { return result.reserveForTeamId === team.id; }).length
      };
    });
  }

  return {
    normalize: normalize,
    roundFixtures: roundFixtures,
    standings: standings,
    nextRound: nextRound,
    teamById: teamById,
    teamName: teamName,
    suggestedStation: suggestedStation,
    stationAvailable: stationAvailable,
    stationById: stationById,
    stationRoute: stationRoute,
    stations: stations,
    reserveAppearances: reserveAppearances,
    regularRounds: regularRounds
  };
})();
