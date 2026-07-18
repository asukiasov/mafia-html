function renderPlayerNames() {
  var s = App.state;
  var fields = '';
  for (var i = 0; i < s.playerCount; i++) {
    var value = s.names[i] || '';
    fields +=
      '<input class="input" type="text" data-index="' + i + '" ' +
      'placeholder="Введите имя игрока" value="' + value.replace(/"/g, '&quot;') + '">';
  }

  App.root.innerHTML =
    '<div class="card">' +
      '<div class="field-label" style="text-align:center;margin-bottom:16px;">Имена игроков</div>' +
      fields +
    '</div>' +
    '<div id="errorBox"></div>' +
    '<button class="btn-primary" id="saveNamesBtn" type="button">Сохранить</button>';

  document.getElementById('saveNamesBtn').addEventListener('click', function () {
    var inputs = document.querySelectorAll('#app input[data-index]');
    var names = [];
    inputs.forEach(function (input) {
      names[Number(input.dataset.index)] = input.value.trim();
    });
    if (names.some(function (name) { return !name; })) {
      document.getElementById('errorBox').innerHTML =
        '<div class="error-text">Введите имена всех игроков</div>';
      return;
    }
    s.names = names;
    goTo('dashboard');
  });
}
