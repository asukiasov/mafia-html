function renderDashboard() {
  var s = App.state;
  var namesPreview = s.names.length ? s.names.join(', ') : '';

  App.root.innerHTML =
    '<div class="logo">🔫</div>' +
    '<div class="field">' +
      '<span class="field-label">Количество игроков</span>' +
      '<div class="stepper">' +
        '<button id="playerCountMinus" type="button">−</button>' +
        '<span class="field-value" id="playerCountValue">' + s.playerCount + '</span>' +
        '<button id="playerCountPlus" type="button">+</button>' +
      '</div>' +
    '</div>' +
    '<div class="field">' +
      '<span class="field-label">Количество мафии</span>' +
      '<div class="stepper">' +
        '<button id="mafiaCountMinus" type="button">−</button>' +
        '<span class="field-value" id="mafiaCountValue">' + s.mafiaCount + '</span>' +
        '<button id="mafiaCountPlus" type="button">+</button>' +
      '</div>' +
    '</div>' +
    '<div id="errorBox"></div>' +
    '<div class="field" id="namesField">' +
      '<div>' +
        '<div class="field-label">Имена игроков</div>' +
        '<div class="field-hint">' + namesPreview + '</div>' +
      '</div>' +
    '</div>' +
    '<button class="btn-primary" id="startBtn" type="button">Начать</button>' +
    '<div class="version-tag">ver. ' + APP_VERSION + '</div>';

  document.getElementById('playerCountMinus').addEventListener('click', function () {
    if (s.playerCount > 1) { s.playerCount--; renderDashboard(); }
  });
  document.getElementById('playerCountPlus').addEventListener('click', function () {
    s.playerCount++; renderDashboard();
  });
  document.getElementById('mafiaCountMinus').addEventListener('click', function () {
    if (s.mafiaCount > 1) { s.mafiaCount--; renderDashboard(); }
  });
  document.getElementById('mafiaCountPlus').addEventListener('click', function () {
    s.mafiaCount++; renderDashboard();
  });
  document.getElementById('namesField').addEventListener('click', function () {
    goTo('names');
  });
  document.getElementById('startBtn').addEventListener('click', function () {
    var validation = validateSetup({
      playerCount: s.playerCount,
      mafiaCount: s.mafiaCount,
      names: s.names
    });
    if (!validation.valid) {
      var messages = Object.keys(validation.errors).map(function (key) {
        return validation.errors[key];
      });
      document.getElementById('errorBox').innerHTML = messages
        .map(function (m) { return '<div class="error-text">' + m + '</div>'; })
        .join('');
      return;
    }
    s.players = assignRoles(s.names, s.mafiaCount);
    s.revealIndex = 0;
    goTo('reveal');
  });
}
