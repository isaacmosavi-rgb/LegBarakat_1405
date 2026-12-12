var BarkatScoring = {
  award: function (state, eventId, points) {
    if (!eventId || state.awardEvents.indexOf(eventId) !== -1) return false;
    var value = Math.max(0, Math.floor(Number(points) || 0));
    state.awardEvents.push(eventId);
    state.score += value;
    return true;
  },
  earnedBadges: function (state) {
    return Object.keys(state.stations).filter(function (id) {
      return state.stations[id] && state.stations[id].badge === true;
    }).length;
  }
};
