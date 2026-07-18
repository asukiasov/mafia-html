const { test } = require('node:test');
const assert = require('node:assert');
const { assignRoles, checkWinner } = require('../js/roles.js');

function identityShuffle(arr) {
  return arr.slice();
}

test('assignRoles preserves name order and assigns roles in mafia,doctor,police,civilian order with identity shuffle', () => {
  const names = ['A', 'B', 'C', 'D', 'E', 'F'];
  const players = assignRoles(names, 1, identityShuffle);
  assert.strictEqual(players.length, 6);
  assert.deepStrictEqual(players.map((p) => p.name), names);
  assert.strictEqual(players[0].role, 'mafia');
  assert.strictEqual(players[1].role, 'doctor');
  assert.strictEqual(players[2].role, 'police');
  assert.deepStrictEqual(players.slice(3).map((p) => p.role), ['civilian', 'civilian', 'civilian']);
  players.forEach((p) => assert.strictEqual(p.alive, true));
});

test('assignRoles produces correct role counts with default shuffle', () => {
  const names = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
  const players = assignRoles(names, 2);
  const counts = players.reduce((acc, p) => {
    acc[p.role] = (acc[p.role] || 0) + 1;
    return acc;
  }, {});
  assert.strictEqual(counts.mafia, 2);
  assert.strictEqual(counts.doctor, 1);
  assert.strictEqual(counts.police, 1);
  assert.strictEqual(counts.civilian, 3);
});

test('checkWinner returns civilians when no mafia alive', () => {
  const players = [
    { role: 'civilian', alive: true },
    { role: 'doctor', alive: true },
    { role: 'mafia', alive: false }
  ];
  assert.strictEqual(checkWinner(players), 'civilians');
});

test('checkWinner returns mafia when alive mafia count >= alive others', () => {
  const players = [
    { role: 'mafia', alive: true },
    { role: 'mafia', alive: true },
    { role: 'civilian', alive: true }
  ];
  assert.strictEqual(checkWinner(players), 'mafia');
});

test('checkWinner returns null when game continues', () => {
  const players = [
    { role: 'mafia', alive: true },
    { role: 'civilian', alive: true },
    { role: 'civilian', alive: true }
  ];
  assert.strictEqual(checkWinner(players), null);
});
