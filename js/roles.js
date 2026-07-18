function defaultShuffle(arr) {
  var a = arr.slice();
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var tmp = a[i];
    a[i] = a[j];
    a[j] = tmp;
  }
  return a;
}

function assignRoles(names, mafiaCount, shuffle) {
  shuffle = shuffle || defaultShuffle;
  var civilianCount = names.length - mafiaCount - 2;
  var roles = [];
  var i;
  for (i = 0; i < mafiaCount; i++) roles.push('mafia');
  roles.push('doctor');
  roles.push('police');
  for (i = 0; i < civilianCount; i++) roles.push('civilian');
  roles = shuffle(roles);
  return names.map(function (name, index) {
    return { name: name, role: roles[index], alive: true };
  });
}

function checkWinner(players) {
  var aliveMafia = players.filter(function (p) { return p.alive && p.role === 'mafia'; }).length;
  var aliveOthers = players.filter(function (p) { return p.alive && p.role !== 'mafia'; }).length;
  if (aliveMafia === 0) return 'civilians';
  if (aliveMafia >= aliveOthers) return 'mafia';
  return null;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { assignRoles: assignRoles, checkWinner: checkWinner };
}
