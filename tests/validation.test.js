const { test } = require('node:test');
const assert = require('node:assert');
const { validateSetup } = require('../js/validation.js');

test('validateSetup passes with valid input', () => {
  const result = validateSetup({ playerCount: 6, mafiaCount: 1, names: ['A', 'B', 'C', 'D', 'E', 'F'] });
  assert.strictEqual(result.valid, true);
  assert.deepStrictEqual(result.errors, {});
});

test('validateSetup fails when names count does not match playerCount', () => {
  const result = validateSetup({ playerCount: 6, mafiaCount: 1, names: ['A', 'B'] });
  assert.strictEqual(result.valid, false);
  assert.ok(result.errors.names);
});

test('validateSetup fails when a name is blank', () => {
  const result = validateSetup({ playerCount: 3, mafiaCount: 1, names: ['A', '  ', 'C'] });
  assert.strictEqual(result.valid, false);
  assert.ok(result.errors.names);
});

test('validateSetup fails when not enough players for mafiaCount', () => {
  const result = validateSetup({ playerCount: 4, mafiaCount: 2, names: ['A', 'B', 'C', 'D'] });
  assert.strictEqual(result.valid, false);
  assert.ok(result.errors.playerCount);
});

test('validateSetup fails when mafiaCount is zero', () => {
  const result = validateSetup({ playerCount: 6, mafiaCount: 0, names: ['A', 'B', 'C', 'D', 'E', 'F'] });
  assert.strictEqual(result.valid, false);
  assert.ok(result.errors.mafiaCount);
});
