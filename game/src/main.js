// Starlight Survey — game entry point and loop.
// Owns the game state (title / playing / won / lost), the scan and
// survey rules, the hazards (asteroid hits, solar flares), and the
// win / lose checks. Rendering lives in render.js, the ship in ship.js.

import { GAME_CONFIG as CFG } from './config.js';
import { buildWorld, launchPoint, unlockHiddenSystem } from './worldgen.js';
import { createShip, refuelAtStation, updateShip } from './ship.js';
import { bindInput, createInput, endFrameInput, wasPressed } from './input.js';
import { addLog, createLog } from './discoverylog.js';
import { render } from './render.js';
import {
  ensureAudio,
  isMuted,
  playDiscovery,
  playHit,
  playLose,
  playScan,
  playSurveyTick,
  playWin,
  toggleMute,
} from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const state = {
  phase: 'title', // 'title' | 'playing' | 'won' | 'lost'
  world: buildWorld(),
  ship: null,
  log: createLog(),
  input: createInput(),
  cam: { x: 0, y: 0 },
  time: 0,
  scanPulse: 0,
  scanCooldown: 0,
  nearestBody: null,
  flareTimer: CFG.flarePeriodSeconds,
  flarePhase: 'calm', // 'calm' | 'warning' | 'active'
  flareTimeLeft: 0,
  score: 0,
  surveyedSystems: 0,
  loseReason: '',
  surveyTickTimer: 0,
  lastSurveyHint: null, // body the one-time "scan first" hint named
};

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();
bindInput(state.input, canvas);

function startMission() {
  state.world = buildWorld();
  state.ship = createShip(launchPoint());
  state.log = createLog();
  state.phase = 'playing';
  state.scanPulse = 0;
  state.scanCooldown = 0;
  state.flareTimer = CFG.flarePeriodSeconds;
  state.flarePhase = 'calm';
  state.score = 0;
  state.surveyedSystems = 0;
  state.loseReason = '';
  addLog(state.log, 'Launch from Hearth Station. Chart the sector.', 'info');
  addLog(state.log, 'Click a planet to set course, SPACE to scan it.', 'info');
  ensureAudio();
}

function nearestBodyToShip(maxDist) {
  let best = null;
  let bestDist = maxDist;
  for (const body of state.world.bodies) {
    const d = Math.hypot(body.x - state.ship.x, body.y - state.ship.y) - body.radius;
    if (d < bestDist) {
      bestDist = d;
      best = body;
    }
  }
  return best;
}

function scanNearest() {
  if (state.scanCooldown > 0) return;
  const body = nearestBodyToShip(CFG.scanRange);
  if (!body) {
    addLog(state.log, 'Scan: nothing in range.', 'info');
    state.scanCooldown = CFG.scanCooldownSeconds;
    return;
  }
  state.scanCooldown = CFG.scanCooldownSeconds;
  state.scanPulse = 1;
  playScan();
  if (body.scanned) {
    addLog(state.log, `Scan: ${body.name} already charted.`, 'info');
    return;
  }
  body.scanned = true;
  state.ship.data += CFG.scanDataReward;
  addLog(state.log, `Scanned ${body.name}: ${body.detail}`, 'find');
  if (body.anomaly === 'signal') {
    addLog(state.log, 'Anomaly: a repeating signal hides a sixth system!', 'find');
    playDiscovery();
    const added = unlockHiddenSystem(state.world);
    addLog(state.log, `New system charted: The Veil (${added.length} bodies). Fly far south-east.`, 'find');
    state.ship.credits += CFG.anomalyCreditReward;
  } else if (body.anomaly === 'relic') {
    addLog(state.log, 'Relic surveyed: alien ruins — the archive pays a bounty.', 'find');
    playDiscovery();
    state.ship.credits += CFG.anomalyCreditReward;
  }
  checkWin();
}

function surveyTick(dt) {
  const ship = state.ship;
  // Prefer the navigation target when it is in survey range; otherwise
  // take the nearest body. The survey only runs on a scanned body.
  let body = null;
  if (ship.target && ship.target.kind !== 'star') {
    const d = Math.hypot(ship.target.x - ship.x, ship.target.y - ship.y) - ship.target.radius;
    if (d < CFG.surveyRange) body = ship.target;
  }
  if (!body) body = nearestBodyToShip(CFG.surveyRange);
  if (!body || body.kind === 'star') {
    ship.surveyTarget = null;
    ship.surveyProgress = 0;
    state.lastSurveyHint = null;
    return;
  }
  if (!body.scanned) {
    // One hint per body, never a flood: the log keeps one line per
    // unscanned body the pilot tries to survey.
    if (state.lastSurveyHint !== body) {
      addLog(state.log, `Survey needs a scan first — scan ${body.name} with SPACE.`, 'info');
      state.lastSurveyHint = body;
    }
    ship.surveyTarget = null;
    ship.surveyProgress = 0;
    return;
  }
  state.lastSurveyHint = null;
  if (body.surveyed) {
    ship.surveyTarget = null;
    return;
  }
  ship.surveyTarget = body;
  ship.surveyProgress += dt / CFG.surveySeconds;
  // Station-keeping: surveying holds the ship on station instead of
  // letting residual drift carry it out of survey range.
  const damp = Math.exp(-2.2 * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  state.surveyTickTimer -= dt;
  if (state.surveyTickTimer <= 0) {
    playSurveyTick();
    state.surveyTickTimer = 0.5;
  }
  if (ship.surveyProgress >= 1) {
    body.surveyed = true;
    ship.surveyTarget = null;
    ship.surveyProgress = 0;
    ship.data += body.surveyValue;
    ship.credits += CFG.surveyCreditReward;
    ship.fuel = Math.max(0, ship.fuel - CFG.fuelSurveyCost);
    addLog(state.log, `Surveyed ${body.name}: +${body.surveyValue} data, +${CFG.surveyCreditReward} credits.`, 'find');
    playDiscovery();
    if (body.anomaly === 'signal') {
      const added = unlockHiddenSystem(state.world);
      addLog(state.log, `Signal decoded: The Veil system charted (${added.length} bodies).`, 'find');
      ship.credits += CFG.anomalyCreditReward;
    } else if (body.anomaly === 'relic') {
      addLog(state.log, 'Relic catalogued: alien ruins — archive bounty paid.', 'find');
      ship.credits += CFG.anomalyCreditReward;
    }
    updateSurveyedSystems();
    checkWin();
  }
}

function updateSurveyedSystems() {
  const done = new Set();
  for (const body of state.world.bodies) {
    if (body.surveyed && body.kind !== 'star') done.add(body.system);
  }
  state.surveyedSystems = done.size;
}

function checkWin() {
  if (state.phase !== 'playing') return;
  if (state.ship.data >= CFG.dataTarget) {
    finishMission(true, '');
  }
}

function finishMission(won, reason) {
  state.phase = won ? 'won' : 'lost';
  state.loseReason = reason;
  state.score = Math.round(
    state.ship.data * 10 +
    state.ship.credits * 2 +
    state.surveyedSystems * 50 +
    state.ship.hull +
    state.ship.fuel,
  );
  if (won) {
    addLog(state.log, `Mission complete! Final score ${state.score}.`, 'win');
    playWin();
  } else {
    addLog(state.log, `Mission lost: ${reason}`, 'danger');
    playLose();
  }
}

function updateHazards(dt) {
  const ship = state.ship;
  // Asteroid collisions.
  if (ship.invulnerableSeconds <= 0) {
    for (const belt of state.world.belts) {
      for (const rock of belt.rocks) {
        const d = Math.hypot(rock.x - ship.x, rock.y - ship.y);
        if (d < rock.radius + CFG.shipRadius) {
          ship.hull -= CFG.asteroidHitDamage;
          ship.invulnerableSeconds = 1.2;
          // Bounce the ship off the rock.
          const nx = (ship.x - rock.x) / (d || 1);
          const ny = (ship.y - rock.y) / (d || 1);
          ship.vx = nx * 140;
          ship.vy = ny * 140;
          addLog(state.log, `Asteroid strike! Hull -${CFG.asteroidHitDamage}.`, 'danger');
          playHit();
          break;
        }
      }
      if (ship.invulnerableSeconds > 0) break;
    }
  }
  // Solar flares: a warning, then damage near any star.
  state.flareTimer -= dt;
  if (state.flarePhase === 'calm' && state.flareTimer <= 0) {
    state.flarePhase = 'warning';
    state.flareTimeLeft = CFG.flareWarningSeconds;
    addLog(state.log, 'Warning: solar flare building — keep clear of stars.', 'danger');
  } else if (state.flarePhase === 'warning') {
    state.flareTimeLeft -= dt;
    if (state.flareTimeLeft <= 0) {
      state.flarePhase = 'active';
      state.flareTimeLeft = 5;
      addLog(state.log, 'Solar flare! Radiation near stars is burning the hull.', 'danger');
    }
  } else if (state.flarePhase === 'active') {
    state.flareTimeLeft -= dt;
    for (const body of state.world.bodies) {
      if (body.kind !== 'star') continue;
      const d = Math.hypot(body.x - ship.x, body.y - ship.y);
      if (d < body.radius + 260) {
        ship.hull -= CFG.flareDamagePerSecond * dt;
        break;
      }
    }
    if (state.flareTimeLeft <= 0) {
      state.flarePhase = 'calm';
      state.flareTimer = CFG.flarePeriodSeconds;
      addLog(state.log, 'Flare passed. The stars are quiet again.', 'info');
    }
  }
  // Rock spin for the visual.
  for (const belt of state.world.belts) {
    for (const rock of belt.rocks) rock.spin += rock.spinSpeed * dt;
  }
  // Bodies drift slowly along their orbits.
  for (const body of state.world.bodies) {
    if (!body.parent) continue;
    body.orbitAngle += body.orbitSpeed * dt * 0.05;
    body.x = body.parent.x + Math.cos(body.orbitAngle) * body.orbitRadius;
    body.y = body.parent.y + Math.sin(body.orbitAngle) * body.orbitRadius;
  }
}

function updatePlaying(dt) {
  const input = state.input;
  const ship = state.ship;

  // Click a body to set a navigation target; click empty space to cancel.
  if (input.mouse.clicked) {
    const wx = state.cam.x + input.mouse.x;
    const wy = state.cam.y + input.mouse.y;
    let clicked = null;
    let bestD = 60;
    for (const body of state.world.bodies) {
      const d = Math.hypot(body.x - wx, body.y - wy);
      if (d < body.radius + bestD) {
        bestD = d;
        clicked = body;
      }
    }
    if (clicked) {
      ship.target = clicked;
      addLog(state.log, `Course set: ${clicked.name}.`, 'info');
    } else {
      ship.target = null;
    }
  }

  if (wasPressed(input, 'Space')) scanNearest();
  if (wasPressed(input, 'KeyM')) {
    const muted = toggleMute();
    addLog(state.log, muted ? 'Sound muted.' : 'Sound on.', 'info');
  }
  if (wasPressed(input, 'KeyR')) {
    const station = nearestBodyToShip(220);
    if (station && station.kind === 'station') {
      const result = refuelAtStation(ship);
      if (result.bought > 0) {
        addLog(state.log, `Refuelled ${result.bought} fuel for ${result.spent} credits at ${station.name}.`, 'find');
        playDiscovery();
      } else {
        addLog(state.log, 'Refuel failed: tank full, or not enough credits.', 'info');
      }
    } else {
      addLog(state.log, 'Refuel needs a station nearby.', 'info');
    }
  }

  updateShip(ship, input.keys, dt);

  // Survey runs while E is held near a scanned body.
  const eHeld = input.pressed.has('KeyE') || state._eHeld;
  // Track E as a held key: keydown adds it to pressed, keyup must clear it.
  if (eHeld) surveyTick(dt);
  else {
    ship.surveyTarget = null;
    ship.surveyProgress = 0;
  }

  updateHazards(dt);
  if (state.scanCooldown > 0) state.scanCooldown -= dt;
  if (state.scanPulse > 0) state.scanPulse -= dt * 1.4;
  state.nearestBody = nearestBodyToShip(900);
  state.log.elapsed += dt;

  // Lose conditions.
  if (ship.hull <= 0) {
    finishMission(false, 'Hull destroyed. The survey ship is gone.');
  } else if (ship.fuel <= 0 && Math.hypot(ship.vx, ship.vy) < 8) {
    finishMission(false, 'Fuel exhausted, adrift between the stars.');
  }
}

// E is a held key, but `pressed` is cleared every frame; track it here.
window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyE') state._eHeld = true;
});
window.addEventListener('keyup', (event) => {
  if (event.code === 'KeyE') state._eHeld = false;
});

function updateCamera(dt) {
  if (!state.ship) return;
  const targetX = state.ship.x - canvas.width / 2;
  const targetY = state.ship.y - canvas.height / 2;
  const k = 1 - Math.exp(-5 * dt);
  state.cam.x += (targetX - state.cam.x) * k;
  state.cam.y += (targetY - state.cam.y) * k;
  state.cam.x = Math.max(0, Math.min(CFG.worldWidth - canvas.width, state.cam.x));
  state.cam.y = Math.max(0, Math.min(CFG.worldHeight - canvas.height, state.cam.y));
}

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  state.time += dt;

  if (state.phase === 'title') {
    if (wasPressed(state.input, 'Enter') || state.input.mouse.clicked) {
      startMission();
    }
    // Idle drift behind the title: the camera pans the home system.
    state.cam.x = 900 - canvas.width / 2 + Math.sin(state.time * 0.08) * 200;
    state.cam.y = 2300 - canvas.height / 2 + Math.cos(state.time * 0.06) * 120;
  } else if (state.phase === 'playing') {
    updatePlaying(dt);
    updateCamera(dt);
  } else if (wasPressed(state.input, 'Enter')) {
    startMission();
  }

  render(ctx, state, state.time);
  endFrameInput(state.input);
  requestAnimationFrame(frame);
}

// Test hook: play-tests and screenshots drive the game through this.
window.__starlight = {
  state,
  startMission,
  scanNearest,
  get status() {
    return {
      phase: state.phase,
      data: state.ship ? state.ship.data : 0,
      fuel: state.ship ? Math.round(state.ship.fuel) : 0,
      hull: state.ship ? Math.round(state.ship.hull) : 0,
      credits: state.ship ? Math.floor(state.ship.credits) : 0,
      logCount: state.log.entries.length,
      systems: state.world.systems.length,
      hiddenUnlocked: state.world.hiddenUnlocked,
    };
  },
};

requestAnimationFrame(frame);
