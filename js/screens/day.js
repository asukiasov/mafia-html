function renderDayVote() {
  var s = App.state;
  var candidates = s.players
    .map(function (p, i) { return { player: p, index: i }; })
    .filter(function (item) { return item.player.alive; });

  var itemsHtml = candidates.map(function (item) {
    return '<div class="list-item" data-index="' + item.index + '">' + item.player.name + '</div>';
  }).join('');

  App.root.innerHTML =
    '<div class="card">' +
      '<div class="field-label" style="text-align:center;margin-bottom:16px;">Кто выбывает?</div>' +
      itemsHtml +
      '<div class="list-item" data-index="none">Никто</div>' +
    '</div>' +
    '<button class="btn-primary" id="saveBtn" type="button">Сохранить</button>';

  var selected = null;
  document.querySelectorAll('#app .list-item').forEach(function (el) {
    el.addEventListener('click', function () {
      document.querySelectorAll('#app .list-item').forEach(function (e) { e.classList.remove('selected'); });
      el.classList.add('selected');
      selected = el.dataset.index === 'none' ? null : Number(el.dataset.index);
    });
  });

  document.getElementById('saveBtn').addEventListener('click', function () {
    s.pendingElimination = selected;
    goTo('day-result');
  });
}

function renderDayResult() {
  var s = App.state;
  var result = resolveDay(s, s.pendingElimination);
  s.pendingElimination = null;
  var text = result.eliminatedName
    ? 'Изгнан(а) ' + result.eliminatedName
    : 'Никто не изгнан';

  App.root.innerHTML =
    '<div class="logo">🔫</div>' +
    '<div class="transition-screen">' +
      '<div class="transition-text">' + text + '</div>' +
    '</div>' +
    '<button class="btn-primary" id="nextBtn" type="button">Далее</button>';

  document.getElementById('nextBtn').addEventListener('click', function () {
    var winner = checkWinner(s.players);
    if (winner) {
      s.winner = winner;
      goTo('gameover');
    } else {
      goTo('night-sleep');
    }
  });
}
