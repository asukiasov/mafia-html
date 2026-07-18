function validateSetup(input) {
  var errors = {};

  var namesInvalid =
    input.names.length !== input.playerCount ||
    input.names.some(function (n) { return !n || !n.trim(); });
  if (namesInvalid) {
    errors.names = 'Введите имена всех игроков';
  }

  if (input.mafiaCount < 1) {
    errors.mafiaCount = 'Должен быть хотя бы 1 мафия';
  }

  if (input.playerCount < input.mafiaCount + 3) {
    errors.playerCount = 'Игроков должно быть минимум мафия + 3';
  }

  return { valid: Object.keys(errors).length === 0, errors: errors };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { validateSetup: validateSetup };
}
