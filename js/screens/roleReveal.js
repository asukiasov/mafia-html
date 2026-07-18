function renderRoleReveal() {
  var s = App.state;
  var player = s.players[s.revealIndex];
  var roleLabels = {
    mafia: 'Мафия',
    doctor: 'Доктор',
    police: 'Комиссар',
    civilian: 'Мирный'
  };

  App.root.innerHTML =
    '<div class="logo">🔫</div>' +
    '<div class="reveal-card" id="revealCard">' +
      '<div class="reveal-name" id="revealText">' + player.name + '</div>' +
      '<div class="reveal-hint" id="revealHint">Нажмите чтоб посмотреть свою роль</div>' +
    '</div>';

  var revealed = false;
  document.getElementById('revealCard').addEventListener('click', function () {
    if (!revealed) {
      revealed = true;
      document.getElementById('revealText').textContent = roleLabels[player.role];
      document.getElementById('revealHint').textContent = 'Нажмите чтоб передать другому игроку';
      return;
    }
    s.revealIndex++;
    if (s.revealIndex >= s.players.length) {
      goTo('night-sleep');
    } else {
      renderRoleReveal();
    }
  });
}
