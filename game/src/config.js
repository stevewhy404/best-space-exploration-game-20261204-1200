// Starlight Survey — tuning constants for the whole game.
// One place holds every number that shapes how the game feels: ship
// thrust, fuel burn, scan and survey ranges, hazards, and the win target.

export const GAME_CONFIG = {
  // World: one big star map, measured in world units.
  worldWidth: 7200,
  worldHeight: 4600,

  // Ship handling.
  shipThrust: 260,
  shipMaxSpeed: 320,
  shipDrag: 0.35,
  shipRadius: 14,

  // Fuel: thrust burns it, surveying sips it, stations sell it.
  fuelMax: 100,
  fuelBurnPerSecond: 2.4,
  fuelSurveyCost: 1.5,
  fuelPricePerUnit: 0.6, // credits per unit of fuel at a station

  // Hull: asteroid hits and solar flares wear it down.
  hullMax: 100,
  asteroidHitDamage: 9,
  flareDamagePerSecond: 12,

  // Scan and survey.
  scanRange: 420,
  scanCooldownSeconds: 1.2,
  surveyRange: 150,
  surveySeconds: 3.0,

  // Economy and scoring.
  creditsStart: 40,
  dataTarget: 100, // survey data needed to complete the mission
  scanDataReward: 2,
  surveyCreditReward: 18,
  anomalyCreditReward: 60,

  // Hazards.
  asteroidBeltCount: 3,
  asteroidsPerBelt: 26,
  flarePeriodSeconds: 26,
  flareWarningSeconds: 4,

  // Camera and view.
  viewZoom: 1,
  minimapSize: 190,
};

// Colours used across the renderer, kept here so the palette stays one
// coherent fiction: deep space, warm starlight, amber instruments.
export const PALETTE = {
  spaceTop: '#050914',
  spaceBottom: '#0b1030',
  hudPanel: 'rgba(6, 12, 26, 0.78)',
  hudBorder: 'rgba(120, 180, 255, 0.45)',
  hudText: '#d7e6ff',
  hudDim: '#8fa8cc',
  hudAmber: '#ffcf6e',
  hudGreen: '#7be3a8',
  hudRed: '#ff7a6e',
  shipHull: '#e8eef7',
  shipAccent: '#ffb347',
  thrustFlame: '#ff9a3c',
  targetLine: 'rgba(255, 207, 110, 0.7)',
  scanRing: 'rgba(123, 227, 168, 0.85)',
};
