function renderGameOver() {
  var s = App.state;
  var winnerText = s.winner === 'mafia' ? 'Мафия победила' : 'Мирные жители победили';
  var roleLabels = {
    mafia: 'Мафия',
    doctor: 'Доктор',
    police: 'Комиссар',
    civilian: 'Мирный'
  };

  var rows = s.players.map(function (p) {
    return '<div class="list-item"><span>' + p.name + '</span><span>' + roleLabels[p.role] + '</span></div>';
  }).join('');

  App.root.innerHTML =
    '<div class="logo">🔫</div>' +
    '<div class="card">' +
      '<div class="field-label" style="text-align:center;margin-bottom:16px;">' + winnerText + '</div>' +
      rows +
    '</div>' +
    '<button class="btn-primary" id="restartBtn" type="button">Играть снова</button>';

  document.getElementById('restartBtn').addEventListener('click', function () {
    s.players = [];
    s.revealIndex = 0;
    s.night = { victimIndex: null, healedIndex: null, checkedIndex: null };
    s.pendingElimination = null;
    s.winner = null;
    goTo('dashboard');
  });
}
