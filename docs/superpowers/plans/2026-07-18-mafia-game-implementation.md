# Мафия — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a single-page, single-device browser game of «Мафия» (dashboard → role reveal → night/day loop → game over) matching the Figma screens in `Screens/`, with voice cues for night transitions.

**Architecture:** Plain HTML/CSS/JS, no build step, no framework. Pure game-logic modules (`roles.js`, `validation.js`, `game.js`) are unit-tested with Node's built-in test runner. Screen-rendering modules manipulate a single `#app` div directly and are verified by manual browser testing (there is no DOM-testing dependency in this project, per the "no build tooling" decision in the spec).

**Tech Stack:** Vanilla HTML/CSS/JS (ES5-style function declarations, no modules/bundler), Node.js ≥ 18 only for running unit tests during development (`node --test`), no npm packages.

## Global Constraints

- No build step, no bundler, no npm dependencies — the shipped game is `index.html` + plain `<script src="...">` tags.
- Node.js ≥ 18 is required only to run the unit tests in `tests/` during development; it is never required to play the game.
- Pure-logic files (`roles.js`, `validation.js`, `game.js`) must work both as browser globals (loaded via `<script>`) and as Node `require()`-able modules (for the test runner), via a trailing `if (typeof module !== 'undefined' && module.exports) { module.exports = {...}; }` guard.
- Minimum players validation: `playerCount >= mafiaCount + 3` (room for mafia + doctor + police + ≥1 civilian).
- Fixed emoji set per spec: 🔫 (logo/header), 😴 (city sleeps), 💉 (doctor wakes), 👮‍♂️ (police wakes), 💀 (night result), 👨‍⚕️ (doctor role icon in lists), ☀️ (city wakes, no file provided).
- Sound files already exist in `sounds/`: `night-sleep.m4a`, `night-doctor-wake.m4a`, `night-police-wake.m4a`, `city-wakes.m4a`. Do not rename them — reference these exact filenames from code.
- Design spec: `docs/superpowers/specs/2026-07-18-mafia-game-design.md` — consult it for anything not covered by a task below.

---

### Task 1: Game logic — roles.js (assignRoles, checkWinner)

**Files:**
- Create: `js/roles.js`
- Test: `tests/roles.test.js`

**Interfaces:**
- Produces: `assignRoles(names, mafiaCount, shuffle)` → `Array<{ name: string, role: 'mafia'|'doctor'|'police'|'civilian', alive: true }>`. `shuffle` is optional, defaults to an internal Fisher-Yates shuffle; when provided, it's a function `(array) => array` used to shuffle the *role* list (not the names), so tests can pass an identity shuffle for determinism.
- Produces: `checkWinner(players)` → `'mafia' | 'civilians' | null`, where `players` is `Array<{ role: string, alive: boolean }>`.

- [ ] **Step 1: Write the failing tests**

Create `tests/roles.test.js`:

```js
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test tests/roles.test.js`
Expected: FAIL — `Cannot find module '../js/roles.js'`

- [ ] **Step 3: Write the implementation**

Create `js/roles.js`:

```js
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
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test tests/roles.test.js`
Expected: PASS (5 tests)

- [ ] **Step 5: Commit**

```bash
git add js/roles.js tests/roles.test.js
git commit -m "feat: add role assignment and win-condition logic"
```

---

### Task 2: Game logic — validation.js (validateSetup)

**Files:**
- Create: `js/validation.js`
- Test: `tests/validation.test.js`

**Interfaces:**
- Consumes: nothing.
- Produces: `validateSetup({ playerCount: number, mafiaCount: number, names: string[] })` → `{ valid: boolean, errors: { playerCount?: string, mafiaCount?: string, names?: string } }`.

- [ ] **Step 1: Write the failing tests**

Create `tests/validation.test.js`:

```js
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test tests/validation.test.js`
Expected: FAIL — `Cannot find module '../js/validation.js'`

- [ ] **Step 3: Write the implementation**

Create `js/validation.js`:

```js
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
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test tests/validation.test.js`
Expected: PASS (5 tests)

- [ ] **Step 5: Commit**

```bash
git add js/validation.js tests/validation.test.js
git commit -m "feat: add dashboard setup validation"
```

---

### Task 3: Game logic — game.js (resolveNight, resolveDay)

**Files:**
- Create: `js/game.js`
- Test: `tests/game.test.js`

**Interfaces:**
- Consumes: nothing directly, but operates on the state shape produced by later tasks: `state.players: Array<{name, role, alive}>`, `state.night: { victimIndex: number|null, healedIndex: number|null, checkedIndex: number|null }`.
- Produces: `resolveNight(state)` → `{ victimName: string|null }`, mutates `state.players[victimIndex].alive` to `false` when the victim wasn't healed, and resets `state.night` fields to `null`.
- Produces: `resolveDay(state, eliminatedIndex)` → `{ eliminatedName: string|null }`, mutates `state.players[eliminatedIndex].alive` to `false` when `eliminatedIndex` is not `null`/`undefined`.

- [ ] **Step 1: Write the failing tests**

Create `tests/game.test.js`:

```js
const { test } = require('node:test');
const assert = require('node:assert');
const { resolveNight, resolveDay } = require('../js/game.js');

test('resolveNight kills the victim when not healed', () => {
  const state = {
    players: [{ name: 'A', alive: true }, { name: 'B', alive: true }],
    night: { victimIndex: 1, healedIndex: null, checkedIndex: null }
  };
  const result = resolveNight(state);
  assert.strictEqual(result.victimName, 'B');
  assert.strictEqual(state.players[1].alive, false);
  assert.strictEqual(state.night.victimIndex, null);
  assert.strictEqual(state.night.healedIndex, null);
  assert.strictEqual(state.night.checkedIndex, null);
});

test('resolveNight saves the victim when healed', () => {
  const state = {
    players: [{ name: 'A', alive: true }, { name: 'B', alive: true }],
    night: { victimIndex: 1, healedIndex: 1, checkedIndex: null }
  };
  const result = resolveNight(state);
  assert.strictEqual(result.victimName, null);
  assert.strictEqual(state.players[1].alive, true);
});

test('resolveNight handles no victim chosen', () => {
  const state = {
    players: [{ name: 'A', alive: true }],
    night: { victimIndex: null, healedIndex: null, checkedIndex: null }
  };
  const result = resolveNight(state);
  assert.strictEqual(result.victimName, null);
  assert.strictEqual(state.players[0].alive, true);
});

test('resolveDay eliminates the chosen player', () => {
  const state = { players: [{ name: 'A', alive: true }, { name: 'B', alive: true }] };
  const result = resolveDay(state, 0);
  assert.strictEqual(result.eliminatedName, 'A');
  assert.strictEqual(state.players[0].alive, false);
});

test('resolveDay handles no elimination', () => {
  const state = { players: [{ name: 'A', alive: true }] };
  const result = resolveDay(state, null);
  assert.strictEqual(result.eliminatedName, null);
  assert.strictEqual(state.players[0].alive, true);
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test tests/game.test.js`
Expected: FAIL — `Cannot find module '../js/game.js'`

- [ ] **Step 3: Write the implementation**

Create `js/game.js`:

```js
function resolveNight(state) {
  var victimIndex = state.night.victimIndex;
  var healedIndex = state.night.healedIndex;
  var result = { victimName: null };

  if (victimIndex !== null && victimIndex !== healedIndex) {
    state.players[victimIndex].alive = false;
    result.victimName = state.players[victimIndex].name;
  }

  state.night.victimIndex = null;
  state.night.healedIndex = null;
  state.night.checkedIndex = null;
  return result;
}

function resolveDay(state, eliminatedIndex) {
  var result = { eliminatedName: null };
  if (eliminatedIndex !== null && eliminatedIndex !== undefined) {
    state.players[eliminatedIndex].alive = false;
    result.eliminatedName = state.players[eliminatedIndex].name;
  }
  return result;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { resolveNight: resolveNight, resolveDay: resolveDay };
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test tests/game.test.js`
Expected: PASS (5 tests)

- [ ] **Step 5: Commit**

```bash
git add js/game.js tests/game.test.js
git commit -m "feat: add night/day resolution logic"
```

---

### Task 4: Scaffold + Dashboard screen

**Files:**
- Create: `index.html`
- Create: `css/style.css`
- Create: `js/sound.js`
- Create: `js/app.js`
- Create: `js/screens/dashboard.js`

**Interfaces:**
- Consumes: `assignRoles` (Task 1), `validateSetup` (Task 2).
- Produces: global `App` object `{ state: object, root: HTMLElement }`; global `goTo(screen)` function that clears `#app` and dispatches to `renderX()` functions by screen name via an `if`-chain (so referencing a not-yet-created renderer never throws for *other* screens — each branch only looks up its function when that exact screen is requested); global `createInitialState()`; global `playSound(fileName)`; global `renderDashboard()`.
- State shape: `{ playerCount, mafiaCount, names: string[], players: [], phase, revealIndex, night: { victimIndex, healedIndex, checkedIndex }, pendingElimination, winner }`.

- [ ] **Step 1: Create the HTML shell**

Create `index.html`:

```html
<!doctype html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Мафия</title>
  <link rel="stylesheet" href="css/style.css">
</head>
<body>
  <div id="app"></div>
  <script src="js/roles.js"></script>
  <script src="js/validation.js"></script>
  <script src="js/game.js"></script>
  <script src="js/sound.js"></script>
  <script src="js/screens/dashboard.js"></script>
  <script src="js/app.js"></script>
</body>
</html>
```

- [ ] **Step 2: Create the stylesheet**

Create `css/style.css`:

```css
:root {
  --bg: #0f1724;
  --card-bg: #1c2532;
  --card-bg-light: #2a3444;
  --text: #ffffff;
  --text-muted: #9aa5b1;
  --accent: #1dbf73;
  --radius: 16px;
}

* { box-sizing: border-box; }

body {
  margin: 0;
  background: var(--bg);
  color: var(--text);
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
}

#app {
  max-width: 420px;
  margin: 0 auto;
  min-height: 100vh;
  padding: 24px 20px;
  display: flex;
  flex-direction: column;
}

.logo {
  font-size: 32px;
  text-align: center;
  margin-bottom: 24px;
}

.card {
  background: var(--card-bg);
  border-radius: var(--radius);
  padding: 20px;
  margin-bottom: 16px;
}

.field {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: var(--card-bg);
  border-radius: var(--radius);
  padding: 20px;
  margin-bottom: 16px;
  cursor: pointer;
}

.field-label { font-size: 16px; }
.field-value { font-size: 20px; font-weight: bold; }
.field-hint { font-size: 15px; font-weight: bold; margin-top: 6px; }

.stepper { display: flex; align-items: center; gap: 16px; }
.stepper button {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: none;
  background: var(--card-bg-light);
  color: var(--text);
  font-size: 18px;
  cursor: pointer;
}

.input {
  width: 100%;
  background: var(--card-bg-light);
  border: none;
  border-radius: var(--radius);
  padding: 18px 16px;
  color: var(--text);
  font-size: 16px;
  margin-bottom: 12px;
}
.input::placeholder { color: var(--text-muted); }

.list-item {
  background: var(--card-bg-light);
  border-radius: var(--radius);
  padding: 18px 16px;
  margin-bottom: 12px;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.list-item.selected { outline: 2px solid var(--accent); }

.btn-primary {
  background: var(--accent);
  color: #ffffff;
  border: none;
  border-radius: var(--radius);
  padding: 18px;
  font-size: 16px;
  font-weight: bold;
  cursor: pointer;
  margin-top: auto;
}

.error-text { color: #ff5c5c; font-size: 13px; margin: -8px 0 12px; }

.transition-screen {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 16px;
}
.transition-emoji { font-size: 48px; }
.transition-text { font-size: 20px; }

.reveal-card {
  flex: 1;
  background: var(--card-bg);
  border-radius: var(--radius);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 24px;
  gap: 16px;
}
.reveal-name { font-size: 22px; }
.reveal-hint { font-size: 13px; color: var(--text-muted); margin-top: auto; }
```

- [ ] **Step 3: Create the sound helper**

Create `js/sound.js`:

```js
function playSound(fileName) {
  var audio = new Audio('sounds/' + fileName);
  audio.play().catch(function () {});
}
```

- [ ] **Step 4: Create the app router and state**

Create `js/app.js`:

```js
var App = {
  state: null,
  root: null
};

function createInitialState() {
  return {
    playerCount: 6,
    mafiaCount: 1,
    names: [],
    players: [],
    phase: 'dashboard',
    revealIndex: 0,
    night: { victimIndex: null, healedIndex: null, checkedIndex: null },
    pendingElimination: null,
    winner: null
  };
}

function goTo(screen) {
  App.state.phase = screen;
  App.root.innerHTML = '';
  if (screen === 'dashboard') return renderDashboard();
  throw new Error('Unknown screen: ' + screen);
}

document.addEventListener('DOMContentLoaded', function () {
  App.root = document.getElementById('app');
  App.state = createInitialState();
  goTo('dashboard');
});
```

- [ ] **Step 5: Create the dashboard screen**

Create `js/screens/dashboard.js`:

```js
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
    '<button class="btn-primary" id="startBtn" type="button">Начать</button>';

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
```

- [ ] **Step 6: Manual test**

Run: `python3 -m http.server 8080` from the project root, then open `http://localhost:8080` in a browser.

Expected:
- Dark background, 🔫 logo, "Количество игроков" = 6, "Количество мафии" = 1, empty "Имена игроков" hint.
- `+`/`−` buttons change the displayed numbers (minus stops at 1).
- Clicking "Начать" with no names shows a red error message under the names field (from `validateSetup`) and does not navigate anywhere.
- Clicking the "Имена игроков" field calls `goTo('names')`, which currently throws `Error: Unknown screen: names` in the browser console — this is expected until Task 5 adds that screen. Do not treat this as a bug.

- [ ] **Step 7: Commit**

```bash
git add index.html css/style.css js/sound.js js/app.js js/screens/dashboard.js
git commit -m "feat: scaffold app shell and dashboard screen"
```

---

### Task 5: Player names screen

**Files:**
- Create: `js/screens/playerNames.js`
- Modify: `index.html` (add script tag)
- Modify: `js/app.js` (add `names` branch to `goTo`)

**Interfaces:**
- Consumes: `App.state.playerCount`, `App.state.names` (Task 4).
- Produces: global `renderPlayerNames()`.

- [ ] **Step 1: Create the player names screen**

Create `js/screens/playerNames.js`:

```js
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
    '<button class="btn-primary" id="saveNamesBtn" type="button">Сохранить</button>';

  document.getElementById('saveNamesBtn').addEventListener('click', function () {
    var inputs = document.querySelectorAll('#app input[data-index]');
    var names = [];
    inputs.forEach(function (input) {
      names[Number(input.dataset.index)] = input.value.trim();
    });
    s.names = names;
    goTo('dashboard');
  });
}
```

- [ ] **Step 2: Wire it into the app**

In `index.html`, add before `js/app.js`:

```html
<script src="js/screens/playerNames.js"></script>
```

In `js/app.js`, add a branch to `goTo` (after the `dashboard` branch):

```js
  if (screen === 'names') return renderPlayerNames();
```

- [ ] **Step 3: Manual test**

Run: `python3 -m http.server 8080`, open `http://localhost:8080`.

Expected:
- Click "Имена игроков" on the dashboard → names screen shows 6 empty inputs with placeholder "Введите имя игрока".
- Type names into all 6 fields, click "Сохранить" → back on dashboard, "Имена игроков" hint shows the names comma-separated.
- Change "Количество игроков" to 4, open names screen again → exactly 4 inputs shown (previously entered names for indices 0–3 preserved).
- Click "Начать" with all 6 original names and default mafia count → no error, `goTo('reveal')` throws `Unknown screen: reveal` in console — expected until Task 6.

- [ ] **Step 4: Commit**

```bash
git add index.html js/app.js js/screens/playerNames.js
git commit -m "feat: add player names screen"
```

---

### Task 6: Role reveal screen

**Files:**
- Create: `js/screens/roleReveal.js`
- Modify: `index.html` (add script tag)
- Modify: `js/app.js` (add `reveal` branch to `goTo`)

**Interfaces:**
- Consumes: `App.state.players` (from `assignRoles`, Task 1/4), `App.state.revealIndex`.
- Produces: global `renderRoleReveal()`. On completion of the cycle, calls `goTo('night-sleep')`.

- [ ] **Step 1: Create the role reveal screen**

Create `js/screens/roleReveal.js`:

```js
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
```

- [ ] **Step 2: Wire it into the app**

In `index.html`, add before `js/app.js`:

```html
<script src="js/screens/roleReveal.js"></script>
```

In `js/app.js`, add a branch to `goTo`:

```js
  if (screen === 'reveal') return renderRoleReveal();
```

- [ ] **Step 3: Manual test**

Run: `python3 -m http.server 8080`, open `http://localhost:8080`.

Expected:
- Enter 6 names, click "Начать" → reveal screen shows the first player's name and "Нажмите чтоб посмотреть свою роль".
- Tap once → shows the role name (Мафия/Доктор/Комиссар/Мирный) and "Нажмите чтоб передать другому игроку".
- Tap again → advances to the next player's name-first state; `revealed` resets for each player (verify by checking the hint text resets to "посмотреть свою роль" each time).
- After the 6th player's second tap → `goTo('night-sleep')` throws `Unknown screen: night-sleep` in console — expected until Task 7.
- Refresh and repeat once more; confirm exactly one of the 6 players shows "Мафия" and no two players show the same role assignment pattern inconsistent with 1 mafia / 1 doctor / 1 police / 3 civilian.

- [ ] **Step 4: Commit**

```bash
git add index.html js/app.js js/screens/roleReveal.js
git commit -m "feat: add role reveal screen"
```

---

### Task 7: Night — city sleeps + mafia choose

**Files:**
- Create: `js/screens/night.js`
- Modify: `index.html` (add script tag)
- Modify: `js/app.js` (add `night-sleep` and `night-mafia` branches to `goTo`)

**Interfaces:**
- Consumes: `App.state.players`, `playSound` (Task 4).
- Produces: global `renderNightSleep()`, `renderNightMafia()`. Sets `App.state.night.victimIndex`. Calls `goTo('night-doctor-wake')` when the mafia's choice is saved (built in Task 8).

- [ ] **Step 1: Create the night-sleep and mafia-choice screens**

Create `js/screens/night.js`:

```js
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
```

- [ ] **Step 2: Wire it into the app**

In `index.html`, add before `js/app.js`:

```html
<script src="js/screens/night.js"></script>
```

In `js/app.js`, add branches to `goTo`:

```js
  if (screen === 'night-sleep') return renderNightSleep();
  if (screen === 'night-mafia') return renderNightMafia();
```

- [ ] **Step 3: Manual test**

Run: `python3 -m http.server 8080`, open `http://localhost:8080`, keep browser tab audible (unmuted).

Expected:
- Complete the reveal cycle → 😴 "Город засыпает, просыпается Мафия" screen appears and `night-sleep.m4a` plays automatically.
- Click "Далее" → "Мафия выбирает кого убить" list appears, showing only living non-mafia players (the mafia player(s) themselves are excluded).
- Click a name → it highlights (green outline); click "Сохранить" → `goTo('night-doctor-wake')` throws `Unknown screen: night-doctor-wake` in console — expected until Task 8.

- [ ] **Step 4: Commit**

```bash
git add index.html js/app.js js/screens/night.js
git commit -m "feat: add night-sleep transition and mafia kill-choice screens"
```

---

### Task 8: Night — doctor wake + choose (skip if dead)

**Files:**
- Modify: `js/screens/night.js` (append doctor screens)
- Modify: `js/app.js` (add `night-doctor-wake` and `night-doctor` branches to `goTo`)

**Interfaces:**
- Consumes: `App.state.players` (to find the doctor and check `alive`), `playSound`.
- Produces: global `renderNightDoctorWake()`, `renderNightDoctor()`. Sets `App.state.night.healedIndex`. Calls `goTo('night-police-wake')` (built in Task 9).

- [ ] **Step 1: Append the doctor screens**

In `js/screens/night.js`, add at the end of the file:

```js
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
```

- [ ] **Step 2: Wire it into the app**

In `js/app.js`, add branches to `goTo`:

```js
  if (screen === 'night-doctor-wake') return renderNightDoctorWake();
  if (screen === 'night-doctor') return renderNightDoctor();
```

- [ ] **Step 3: Manual test**

Run: `python3 -m http.server 8080`, open `http://localhost:8080`.

Expected — doctor alive path:
- After saving the mafia's victim → 💉 "Просыпается Доктор" appears and `night-doctor-wake.m4a` plays.
- Click "Далее" → "Доктор выбирает кого вылечить" list shows all living players (including the doctor). Select one, click "Сохранить" → `goTo('night-police-wake')` throws `Unknown screen: night-police-wake` in console — expected until Task 9.

Expected — doctor dead path (simulate via console since elimination isn't wired yet):
- Open the browser devtools console and run: `App.state.players.find(function(p){return p.role==='doctor';}).alive = false; goTo('night-doctor-wake');`
- Confirm the doctor-wake and doctor-choice screens are skipped entirely and the console immediately throws `Unknown screen: night-police-wake` (i.e., it jumped straight past the doctor step).

- [ ] **Step 4: Commit**

```bash
git add js/app.js js/screens/night.js
git commit -m "feat: add doctor night screens with skip-if-dead handling"
```

---

### Task 9: Night — police wake + choose + result (skip if dead)

**Files:**
- Modify: `js/screens/night.js` (append police screens)
- Modify: `js/app.js` (add `night-police-wake`, `night-police`, `night-police-result` branches to `goTo`)

**Interfaces:**
- Consumes: `App.state.players`, `playSound`.
- Produces: global `renderNightPoliceWake()`, `renderNightPolice()`, `renderNightPoliceResult()`. Sets `App.state.night.checkedIndex`. Calls `goTo('city-wakes')` (built in Task 10).

- [ ] **Step 1: Append the police screens**

In `js/screens/night.js`, add at the end of the file:

```js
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
```

- [ ] **Step 2: Wire it into the app**

In `js/app.js`, add branches to `goTo`:

```js
  if (screen === 'night-police-wake') return renderNightPoliceWake();
  if (screen === 'night-police') return renderNightPolice();
  if (screen === 'night-police-result') return renderNightPoliceResult();
```

- [ ] **Step 3: Manual test**

Run: `python3 -m http.server 8080`, open `http://localhost:8080`.

Expected — police alive path:
- After saving the doctor's choice → 👮‍♂️ "Просыпается Полиция" appears and `night-police-wake.m4a` plays.
- Click "Далее" → "Комиссар выбирает кого проверить" list shows all living players except the police player themself.
- Select a player, click "Сохранить" → result screen shows "Имя — Мафия" or "Имя — не Мафия" matching that player's actual role.
- Tap the result card → `goTo('city-wakes')` throws `Unknown screen: city-wakes` in console — expected until Task 10.

Expected — police dead path (simulate via console):
- Run: `App.state.players.find(function(p){return p.role==='police';}).alive = false; goTo('night-police-wake');`
- Confirm it jumps straight to `city-wakes` (throws `Unknown screen: city-wakes` immediately, skipping all police screens).

- [ ] **Step 4: Commit**

```bash
git add js/app.js js/screens/night.js
git commit -m "feat: add police night screens with skip-if-dead handling"
```

---

### Task 10: Night — city wakes + night result + win check

**Files:**
- Modify: `js/screens/night.js` (append city-wakes and night-result screens)
- Modify: `js/app.js` (add `city-wakes` and `night-result` branches to `goTo`)

**Interfaces:**
- Consumes: `resolveNight(state)` (Task 3), `checkWinner(players)` (Task 1), `playSound`.
- Produces: global `renderCityWakes()`, `renderNightResult()`. On "Далее" from the result screen, sets `App.state.winner` and calls `goTo('gameover')` (Task 12) if there's a winner, otherwise `goTo('day-vote')` (Task 11).

- [ ] **Step 1: Append the city-wakes and night-result screens**

In `js/screens/night.js`, add at the end of the file:

```js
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
```

- [ ] **Step 2: Wire it into the app**

In `js/app.js`, add branches to `goTo`:

```js
  if (screen === 'city-wakes') return renderCityWakes();
  if (screen === 'night-result') return renderNightResult();
```

- [ ] **Step 3: Manual test**

Run: `python3 -m http.server 8080`, open `http://localhost:8080`.

Expected:
- After the police step (or its skip) → ☀️ "Город просыпается" appears and `city-wakes.m4a` plays.
- Click "Далее" → 💀 result screen appears.
  - If the mafia's victim was **not** healed by the doctor: text reads "Этой ночью погиб(ла) <имя жертвы>", and that player is now dead (verify: run `App.state.players` in console, confirm `alive: false` for that player).
  - Replay from the start and have the doctor heal the same player the mafia targets: confirm text reads "Этой ночью никто не погиб" and no player's `alive` flips to `false`.
- Click "Далее" on the result screen: since mafia never reaches parity with a full 6-player, 1-mafia game after one kill, `checkWinner` returns `null` → `goTo('day-vote')` throws `Unknown screen: day-vote` — expected until Task 11.

- [ ] **Step 4: Commit**

```bash
git add js/app.js js/screens/night.js
git commit -m "feat: add city-wakes transition, night result, and win check"
```

---

### Task 11: Day — vote + result + win check

**Files:**
- Create: `js/screens/day.js`
- Modify: `index.html` (add script tag)
- Modify: `js/app.js` (add `day-vote` and `day-result` branches to `goTo`)

**Interfaces:**
- Consumes: `App.state.players`, `resolveDay(state, eliminatedIndex)` (Task 3), `checkWinner(players)` (Task 1).
- Produces: global `renderDayVote()`, `renderDayResult()`. Sets `App.state.pendingElimination`. On "Далее" from the result screen, sets `App.state.winner` and calls `goTo('gameover')` (Task 12) if there's a winner, otherwise loops back to `goTo('night-sleep')`.

- [ ] **Step 1: Create the day screens**

Create `js/screens/day.js`:

```js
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
```

- [ ] **Step 2: Wire it into the app**

In `index.html`, add before `js/app.js`:

```html
<script src="js/screens/day.js"></script>
```

In `js/app.js`, add branches to `goTo`:

```js
  if (screen === 'day-vote') return renderDayVote();
  if (screen === 'day-result') return renderDayResult();
```

- [ ] **Step 3: Manual test**

Run: `python3 -m http.server 8080`, open `http://localhost:8080`.

Expected:
- After the night result screen's "Далее" (with the game still ongoing) → "Кто выбывает?" list appears with all living players plus a "Никто" option.
- Select a player, click "Сохранить" → result screen shows "Изгнан(а) <имя>"; that player's `alive` becomes `false` (check via `App.state.players` in console).
- Click "Далее" → if mafia hasn't reached parity yet, loops back to `night-sleep` (😴 screen reappears with sound). Confirm the loop actually returns to night 2.
- Replay and select "Никто" instead → result screen shows "Никто не изгнан" and no player's `alive` flag changes.
- Force a mafia win by repeatedly eliminating civilians each day until alive mafia ≥ alive others: confirm `goTo('gameover')` throws `Unknown screen: gameover` — expected until Task 12.

- [ ] **Step 4: Commit**

```bash
git add index.html js/app.js js/screens/day.js
git commit -m "feat: add day vote, day result, and night/day loop"
```

---

### Task 12: Game over screen

**Files:**
- Create: `js/screens/gameOver.js`
- Modify: `index.html` (add script tag)
- Modify: `js/app.js` (add `gameover` branch to `goTo`)

**Interfaces:**
- Consumes: `App.state.winner`, `App.state.players`.
- Produces: global `renderGameOver()`. "Играть снова" resets `players`, `revealIndex`, `night`, `pendingElimination`, `winner` (keeping `playerCount`, `mafiaCount`, `names`) and calls `goTo('dashboard')`.

- [ ] **Step 1: Create the game over screen**

Create `js/screens/gameOver.js`:

```js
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
```

- [ ] **Step 2: Wire it into the app**

In `index.html`, add before `js/app.js`:

```html
<script src="js/screens/gameOver.js"></script>
```

In `js/app.js`, add a branch to `goTo`:

```js
  if (screen === 'gameover') return renderGameOver();
```

- [ ] **Step 3: Manual test**

Run: `python3 -m http.server 8080`, open `http://localhost:8080`.

Expected:
- Play until either side wins (eliminate all mafia via day votes for a civilian win, or let mafia reach parity for a mafia win).
- Game over screen shows the correct winner text and every player's name with their actual role (verify against what was shown during the reveal cycle).
- Click "Играть снова" → back on the dashboard, with the same "Количество игроков", "Количество мафии", and names preview as before (not reset to defaults).
- Start a new game from there → role reveal runs again and roles are freshly (re-)randomized.

- [ ] **Step 4: Commit**

```bash
git add index.html js/app.js js/screens/gameOver.js
git commit -m "feat: add game over screen with restart"
```

---

### Task 13: Full end-to-end playtest

**Files:** none (verification only).

- [ ] **Step 1: Run the full unit test suite**

Run: `node --test tests/`
Expected: all tests from Tasks 1–3 pass (15 tests total).

- [ ] **Step 2: Play a full game to a civilians win**

Run: `python3 -m http.server 8080`, open `http://localhost:8080`. Set up 6 players, 1 mafia. Play through: reveal → night (mafia kills, doctor heals someone else, police checks someone) → day (vote out the mafia player, identified via the police's check result). Confirm:
- Every transition screen (`night-sleep`, `night-doctor-wake`, `night-police-wake`, `city-wakes`) plays its sound audibly.
- The game over screen shows "Мирные жители победили" and the full role list is accurate.

- [ ] **Step 3: Play a full game to a mafia win**

Restart with "Играть снова", same 6 players, 1 mafia. This time vote out civilians each day until alive mafia ≥ alive others. Confirm the game over screen shows "Мафия победила" at the correct point (do the math for your player count to confirm it didn't trigger early or late).

- [ ] **Step 4: Verify skip-if-dead paths occur naturally**

Play a third game where the mafia's first kill target is the doctor (not healed). On the following night, confirm the "Просыпается Доктор" screen and doctor choice screen are skipped automatically — no console errors, straight from `night-mafia` save to `night-police-wake`. Repeat logic applies if the police player is killed instead.

- [ ] **Step 5: Verify reload behavior**

Mid-game, reload the browser tab. Confirm the game resets to the dashboard with default values (`playerCount: 6`, `mafiaCount: 1`, empty names) — this is expected per the spec (no `localStorage` persistence), not a bug.

- [ ] **Step 6: Commit (if any fixes were needed)**

If Steps 2–5 uncovered any bugs, fix them in the relevant screen/logic file, re-run the unit tests, re-verify manually, then:

```bash
git add -A
git commit -m "fix: address issues found in end-to-end playtest"
```

If no issues were found, skip this step — there is nothing to commit.
