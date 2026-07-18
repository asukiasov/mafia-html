var APP_VERSION = '1.0.3';

var App = {
  state: null,
  root: null
};

function createInitialState() {
  return {
    playerCount: 4,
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
  if (screen === 'names') return renderPlayerNames();
  if (screen === 'reveal') return renderRoleReveal();
  if (screen === 'night-sleep') return renderNightSleep();
  if (screen === 'night-mafia') return renderNightMafia();
  if (screen === 'night-doctor-wake') return renderNightDoctorWake();
  if (screen === 'night-doctor') return renderNightDoctor();
  if (screen === 'night-police-wake') return renderNightPoliceWake();
  if (screen === 'night-police') return renderNightPolice();
  if (screen === 'night-police-result') return renderNightPoliceResult();
  if (screen === 'city-wakes') return renderCityWakes();
  if (screen === 'night-result') return renderNightResult();
  if (screen === 'day-vote') return renderDayVote();
  if (screen === 'day-result') return renderDayResult();
  if (screen === 'gameover') return renderGameOver();
  throw new Error('Unknown screen: ' + screen);
}

document.addEventListener('DOMContentLoaded', function () {
  App.root = document.getElementById('app');
  App.state = createInitialState();
  goTo('dashboard');
});
