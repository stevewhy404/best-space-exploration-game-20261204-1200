// Starlight Survey — the survey ship.
// Holds the ship's position, velocity and facing, applies thrust with
// drag and drift, and runs the click-to-target autopilot. Fuel is spent
// by thrust; the ship coasts for free once it is moving.

import { GAME_CONFIG as CFG } from './config.js';

export function createShip(start) {
  return {
    x: start.x,
    y: start.y,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2, // nose up at launch
    fuel: CFG.fuelMax,
    hull: CFG.hullMax,
    credits: CFG.creditsStart,
    data: 0,
    thrusting: false,
    target: null, // body the autopilot is steering toward, or null
    surveyProgress: 0,
    surveyTarget: null,
    invulnerableSeconds: 0,
  };
}

// Steer toward a point and return the thrust vector for this frame.
function autopilotSteer(ship, tx, ty, dt) {
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 30) return { ax: 0, ay: 0, arrived: true };
  const desiredAngle = Math.atan2(dy, dx);
  let diff = desiredAngle - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  ship.angle += Math.max(-3.2 * dt, Math.min(3.2 * dt, diff));
  // Thrust only while roughly facing the target; brake when close.
  const facing = Math.abs(diff) < 0.6;
  const speed = Math.hypot(ship.vx, ship.vy);
  const braking = dist < 220 && speed > 60;
  if (!facing) return { ax: 0, ay: 0, arrived: false };
  const power = braking ? -CFG.shipThrust * 0.7 : CFG.shipThrust;
  return { ax: Math.cos(ship.angle) * power, ay: Math.sin(ship.angle) * power, arrived: false };
}

export function updateShip(ship, keys, dt) {
  let ax = 0;
  let ay = 0;
  let thrusting = false;

  if (ship.target) {
    const steer = autopilotSteer(ship, ship.target.x, ship.target.y, dt);
    ax = steer.ax;
    ay = steer.ay;
    thrusting = ax !== 0 || ay !== 0;
    if (steer.arrived) ship.target = null;
  } else {
    // Manual thrust: WASD / arrows push along the ship's facing and
    // sideways; the ship turns toward the thrust direction.
    let tx = 0;
    let ty = 0;
    if (keys.up) ty -= 1;
    if (keys.down) ty += 1;
    if (keys.left) tx -= 1;
    if (keys.right) tx += 1;
    if (tx !== 0 || ty !== 0) {
      const len = Math.hypot(tx, ty);
      tx /= len;
      ty /= len;
      const desiredAngle = Math.atan2(ty, tx);
      let diff = desiredAngle - ship.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      ship.angle += Math.max(-4.5 * dt, Math.min(4.5 * dt, diff));
      ax = Math.cos(ship.angle) * CFG.shipThrust;
      ay = Math.sin(ship.angle) * CFG.shipThrust;
      thrusting = true;
    }
  }

  if (thrusting && ship.fuel > 0) {
    ship.vx += ax * dt;
    ship.vy += ay * dt;
    ship.fuel = Math.max(0, ship.fuel - CFG.fuelBurnPerSecond * dt);
  }
  ship.thrusting = thrusting && ship.fuel > 0;

  // Drag and speed cap keep the drift readable, never endless.
  const drag = Math.exp(-CFG.shipDrag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > CFG.shipMaxSpeed) {
    ship.vx = (ship.vx / speed) * CFG.shipMaxSpeed;
    ship.vy = (ship.vy / speed) * CFG.shipMaxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // Stay inside the star map.
  ship.x = Math.max(40, Math.min(CFG.worldWidth - 40, ship.x));
  ship.y = Math.max(40, Math.min(CFG.worldHeight - 40, ship.y));

  if (ship.invulnerableSeconds > 0) ship.invulnerableSeconds -= dt;
}

// Refuel at a station: spend credits, fill the tank.
export function refuelAtStation(ship) {
  const missing = CFG.fuelMax - ship.fuel;
  if (missing <= 0.5) return { bought: 0, spent: 0 };
  const affordable = Math.floor(ship.credits / CFG.fuelPricePerUnit);
  const bought = Math.min(missing, affordable);
  if (bought <= 0) return { bought: 0, spent: 0 };
  const spent = bought * CFG.fuelPricePerUnit;
  ship.fuel += bought;
  ship.credits = Math.max(0, ship.credits - spent);
  return { bought: Math.round(bought), spent: Math.round(spent * 10) / 10 };
}
