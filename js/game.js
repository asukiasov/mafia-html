function resolveNight(state) {
  var victimIndex = state.night.victimIndex;
  var healedIndex = state.night.healedIndex;
  var result = {
    victimName: null,
    healedName: healedIndex !== null && healedIndex !== undefined ? state.players[healedIndex].name : null
  };

  if (victimIndex !== null && victimIndex !== healedIndex) {
    state.players[victimIndex].alive = false;
    result.victimName = state.players[victimIndex].name;
  }

  state.night.victimIndex = null;
  state.night.healedIndex = null;
  state.night.checkedIndex = null;
  return result;
}

function resolveDay(state, eliminatedIndex) {
  var result = { eliminatedName: null };
  if (eliminatedIndex !== null && eliminatedIndex !== undefined) {
    state.players[eliminatedIndex].alive = false;
    result.eliminatedName = state.players[eliminatedIndex].name;
  }
  return result;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { resolveNight: resolveNight, resolveDay: resolveDay };
}
