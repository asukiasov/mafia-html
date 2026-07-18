function renderNightSleep() {
  playSound('night-sleep.m4a');
  App.root.innerHTML =
    '<div class="logo">🔫</div>' +
    '<div class="transition-screen">' +
      '<div class="transition-emoji">😴</div>' +
      '<div class="transition-text">Город засыпает,<br>просыпается Мафия</div>' +
    '</div>' +
    '<button class="btn-primary" id="nextBtn" type="button">Далее</button>';

  document.getElementById('nextBtn').addEventListener('click', function () {
    goTo('night-mafia');
  });
}

function renderNightMafia() {
  var s = App.state;
  var candidates = s.players
    .map(function (p, i) { return { player: p, index: i }; })
    .filter(function (item) { return item.player.alive && item.player.role !== 'mafia'; });

  var itemsHtml = candidates.map(function (item) {
    return '<div class="list-item" data-index="' + item.index + '">' + item.player.name + '</div>';
  }).join('');

  App.root.innerHTML =
    '<div class="card">' +
      '<div class="field-label" style="text-align:center;margin-bottom:16px;">Мафия выбирает кого убить</div>' +
      itemsHtml +
    '</div>' +
    '<button class="btn-primary" id="saveBtn" type="button">Сохранить</button>';

  var selectedIndex = null;
  document.querySelectorAll('#app .list-item').forEach(function (el) {
    el.addEventListener('click', function () {
      document.querySelectorAll('#app .list-item').forEach(function (e) { e.classList.remove('selected'); });
      el.classList.add('selected');
      selectedIndex = Number(el.dataset.index);
    });
  });

  document.getElementById('saveBtn').addEventListener('click', function () {
    s.night.victimIndex = selectedIndex;
    goTo('night-doctor-wake');
  });
}

function renderNightDoctorWake() {
  var s = App.state;
  var doctor = s.players.filter(function (p) { return p.role === 'doctor'; })[0];
  if (!doctor.alive) {
    goTo('night-police-wake');
    return;
  }
  playSound('night-doctor-wake.m4a');
  App.root.innerHTML =
    '<div class="logo">🔫</div>' +
    '<div class="transition-screen">' +
      '<div class="transition-emoji">💉</div>' +
      '<div class="transition-text">Просыпается Доктор</div>' +
    '</div>' +
    '<button class="btn-primary" id="nextBtn" type="button">Далее</button>';

  document.getElementById('nextBtn').addEventListener('click', function () {
    goTo('night-doctor');
  });
}

function renderNightDoctor() {
  var s = App.state;
  var candidates = s.players
    .map(function (p, i) { return { player: p, index: i }; })
    .filter(function (item) { return item.player.alive; });

  var itemsHtml = candidates.map(function (item) {
    return '<div class="list-item" data-index="' + item.index + '">' + item.player.name + '</div>';
  }).join('');

  App.root.innerHTML =
    '<div class="card">' +
      '<div class="field-label" style="text-align:center;margin-bottom:16px;">Доктор выбирает кого вылечить</div>' +
      itemsHtml +
    '</div>' +
    '<button class="btn-primary" id="saveBtn" type="button">Сохранить</button>';

  var selectedIndex = null;
  document.querySelectorAll('#app .list-item').forEach(function (el) {
    el.addEventListener('click', function () {
      document.querySelectorAll('#app .list-item').forEach(function (e) { e.classList.remove('selected'); });
      el.classList.add('selected');
      selectedIndex = Number(el.dataset.index);
    });
  });

  document.getElementById('saveBtn').addEventListener('click', function () {
    s.night.healedIndex = selectedIndex;
    goTo('night-police-wake');
  });
}

function renderNightPoliceWake() {
  var s = App.state;
  var police = s.players.filter(function (p) { return p.role === 'police'; })[0];
  if (!police.alive) {
    goTo('city-wakes');
    return;
  }
  playSound('night-police-wake.m4a');
  App.root.innerHTML =
    '<div class="logo">🔫</div>' +
    '<div class="transition-screen">' +
      '<div class="transition-emoji">👮‍♂️</div>' +
      '<div class="transition-text">Просыпается Полиция</div>' +
    '</div>' +
    '<button class="btn-primary" id="nextBtn" type="button">Далее</button>';

  document.getElementById('nextBtn').addEventListener('click', function () {
    goTo('night-police');
  });
}

function renderNightPolice() {
  var s = App.state;
  var policeIndex = s.players.findIndex(function (p) { return p.role === 'police'; });
  var candidates = s.players
    .map(function (p, i) { return { player: p, index: i }; })
    .filter(function (item) { return item.player.alive && item.index !== policeIndex; });

  var itemsHtml = candidates.map(function (item) {
    return '<div class="list-item" data-index="' + item.index + '">' + item.player.name + '</div>';
  }).join('');

  App.root.innerHTML =
    '<div class="card">' +
      '<div class="field-label" style="text-align:center;margin-bottom:16px;">Комиссар выбирает кого проверить</div>' +
      itemsHtml +
    '</div>' +
    '<button class="btn-primary" id="saveBtn" type="button">Сохранить</button>';

  var selectedIndex = null;
  document.querySelectorAll('#app .list-item').forEach(function (el) {
    el.addEventListener('click', function () {
      document.querySelectorAll('#app .list-item').forEach(function (e) { e.classList.remove('selected'); });
      el.classList.add('selected');
      selectedIndex = Number(el.dataset.index);
    });
  });

  document.getElementById('saveBtn').addEventListener('click', function () {
    s.night.checkedIndex = selectedIndex;
    goTo('night-police-result');
  });
}

function renderNightPoliceResult() {
  var s = App.state;
  var checked = s.players[s.night.checkedIndex];
  var resultText = checked.name + ' — ' + (checked.role === 'mafia' ? 'Мафия' : 'не Мафия');

  App.root.innerHTML =
    '<div class="logo">🔫</div>' +
    '<div class="reveal-card" id="resultCard">' +
      '<div class="reveal-name">' + resultText + '</div>' +
      '<div class="reveal-hint">Нажмите чтоб передать другому игроку</div>' +
    '</div>';

  document.getElementById('resultCard').addEventListener('click', function () {
    goTo('city-wakes');
  });
}

function renderCityWakes() {
  playSound('city-wakes.m4a');
  App.root.innerHTML =
    '<div class="logo">🔫</div>' +
    '<div class="transition-screen">' +
      '<div class="transition-emoji">☀️</div>' +
      '<div class="transition-text">Город просыпается</div>' +
    '</div>' +
    '<button class="btn-primary" id="nextBtn" type="button">Далее</button>';

  document.getElementById('nextBtn').addEventListener('click', function () {
    goTo('night-result');
  });
}

function renderNightResult() {
  var s = App.state;
  var result = resolveNight(s);
  var text = result.victimName
    ? 'Этой ночью погиб(ла) ' + result.victimName
    : 'Этой ночью никто не погиб';
  if (result.healedName) {
    text += '<br>Доктор лечил(а) ' + result.healedName;
  }

  App.root.innerHTML =
    '<div class="logo">🔫</div>' +
    '<div class="transition-screen">' +
      '<div class="transition-emoji">💀</div>' +
      '<div class="transition-text">' + text + '</div>' +
    '</div>' +
    '<button class="btn-primary" id="nextBtn" type="button">Далее</button>';

  document.getElementById('nextBtn').addEventListener('click', function () {
    var winner = checkWinner(s.players);
    if (winner) {
      s.winner = winner;
      goTo('gameover');
    } else {
      goTo('day-vote');
    }
  });
}
