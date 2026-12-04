// Starlight Survey — world generation.
// Builds the star map: five charted systems around a home star, one
// hidden system the surveyor must unlock, asteroid belts between them,
// and the bodies each system holds. Every body carries its own survey
// value, flavour text, and (for a few) a secret that changes the map.

function makeBody(kind, name, x, y, radius, colour, detail) {
  return {
    kind, // 'star' | 'planet' | 'moon' | 'station'
    name,
    x,
    y,
    radius,
    colour,
    detail: detail || '',
    scanned: false,
    surveyed: false,
    surveyValue: 0,
    anomaly: null, // set on the bodies that hide a discovery
    orbitAngle: Math.random() * Math.PI * 2,
    orbitSpeed: 0.02 + Math.random() * 0.03,
    orbitRadius: 0,
    parent: null,
  };
}

export function buildWorld() {
  const systems = [];
  const bodies = [];
  const belts = [];

  const addSystem = (name, x, y, starColour, starRadius, planets) => {
    const star = makeBody('star', name + ' Star', x, y, starRadius, starColour);
    star.system = name;
    systems.push({ name, x, y, star });
    bodies.push(star);
    for (const p of planets) {
      const body = makeBody(p.kind, p.name, x + p.dx, y + p.dy, p.radius, p.colour, p.detail);
      body.system = name;
      body.surveyValue = p.value;
      body.anomaly = p.anomaly || null;
      body.parent = star;
      body.orbitRadius = Math.hypot(p.dx, p.dy);
      body.orbitAngle = Math.atan2(p.dy, p.dx);
      bodies.push(body);
    }
    return star;
  };

  // Home system — the surveyor launches from Hearth Station here.
  addSystem('Hearth', 900, 2300, '#ffd27a', 46, [
    { kind: 'planet', name: 'Emberfall', dx: 260, dy: -140, radius: 30, colour: '#c96b3a', value: 12, detail: 'A rust-red desert world. Old riverbeds wind across its equator.' },
    { kind: 'moon', name: 'Pale Watch', dx: 330, dy: -110, radius: 12, colour: '#b8c4d4', value: 6, detail: 'A cratered moon that never turns its far side to Emberfall.' },
    { kind: 'station', name: 'Hearth Station', dx: -180, dy: 120, radius: 16, colour: '#7be3a8', value: 4, detail: 'Home port. Refuel here — fuel is sold by the unit.' },
  ]);

  // Verdant system — lush world, first real survey target.
  addSystem('Verdant', 2600, 1100, '#ffe9a8', 40, [
    { kind: 'planet', name: 'Thalassa', dx: 300, dy: 90, radius: 36, colour: '#3f8f6b', value: 14, detail: 'Ocean world. Something glints beneath the shallows.' },
    { kind: 'planet', name: 'Mire', dx: -260, dy: 220, radius: 24, colour: '#7a8a4a', value: 10, detail: 'Swamp planet, thick with low cloud and slow rivers.' },
    { kind: 'moon', name: 'Lantern', dx: 360, dy: 130, radius: 11, colour: '#d8c98a', value: 6, detail: 'A small bright moon, rich in reflective crystal.' },
  ]);

  // Cinder system — a hot giant and a scorched rock.
  addSystem('Cinder', 4300, 2600, '#ff9a5a', 52, [
    { kind: 'planet', name: 'Forge', dx: 320, dy: -160, radius: 42, colour: '#e07840', value: 14, detail: 'A furnace world of lava lakes and black glass plains.' },
    { kind: 'planet', name: 'Ashen', dx: -300, dy: -80, radius: 22, colour: '#8a7a72', value: 10, detail: 'Scorched rock, stripped bare by its star long ago.' },
    { kind: 'station', name: 'Cinder Depot', dx: 120, dy: 260, radius: 15, colour: '#7be3a8', value: 4, detail: 'A fuel depot run by quiet prospectors. Refuel here.' },
  ]);

  // Pale system — far out, cold, and hiding the anomaly.
  addSystem('Pale', 5900, 1300, '#a8c8ff', 38, [
    { kind: 'planet', name: 'Glacier', dx: 280, dy: 140, radius: 34, colour: '#9fc4e8', value: 14, detail: 'Ice world. Deep radar shows hollow chambers below the ice.' },
    { kind: 'moon', name: 'Whisper', dx: 350, dy: 180, radius: 13, colour: '#c9d6ea', value: 8, detail: 'A silent moon. Its ice hums at a frequency no one can place.', anomaly: 'signal' },
    { kind: 'planet', name: 'Drift', dx: -280, dy: -180, radius: 20, colour: '#6a7a96', value: 10, detail: 'A rogue-cold rock drifting at the edge of the system.' },
  ]);

  // The Veil — hidden until the Whisper signal is surveyed. It is added
  // to the map by unlockHiddenSystem(), never at build time.
  const hiddenSystem = {
    name: 'The Veil',
    x: 6100,
    y: 3600,
    starColour: '#c9a8ff',
    starRadius: 34,
    planets: [
      { kind: 'planet', name: 'Aurora Prime', dx: 300, dy: -100, radius: 38, colour: '#b06ad8', value: 22, detail: 'A violet world wrapped in auroras. The richest survey in the sector.' },
      { kind: 'planet', name: 'Relic', dx: -260, dy: 160, radius: 26, colour: '#d8b06a', value: 18, detail: 'A dead world with the ruins of something that was never human.', anomaly: 'relic' },
      { kind: 'moon', name: 'Shard', dx: 370, dy: -60, radius: 12, colour: '#e8d8f8', value: 10, detail: 'A splinter of crystal, still warm after a million years.' },
    ],
  };

  // Asteroid belts strung between the systems — shortcuts with teeth.
  const beltDefs = [
    { cx: 1750, cy: 1700, rx: 420, ry: 150 },
    { cx: 3500, cy: 1900, rx: 460, ry: 140 },
    { cx: 5200, cy: 2100, rx: 430, ry: 150 },
  ];
  for (const belt of beltDefs) {
    const rocks = [];
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.55 + Math.random() * 0.45;
      rocks.push({
        x: belt.cx + Math.cos(a) * belt.rx * r,
        y: belt.cy + Math.sin(a) * belt.ry * r,
        radius: 7 + Math.random() * 13,
        spin: Math.random() * Math.PI * 2,
        spinSpeed: (Math.random() - 0.5) * 0.6,
      });
    }
    belts.push({ ...belt, rocks });
  }

  return { systems, bodies, belts, hiddenSystem, hiddenUnlocked: false };
}

// Reveal the hidden Veil system after the Whisper signal is surveyed.
export function unlockHiddenSystem(world) {
  if (world.hiddenUnlocked) return [];
  const h = world.hiddenSystem;
  const star = makeBody('star', h.name + ' Star', h.x, h.y, h.starRadius, h.starColour);
  star.system = h.name;
  world.systems.push({ name: h.name, x: h.x, y: h.y, star });
  world.bodies.push(star);
  const added = [star];
  for (const p of h.planets) {
    const body = makeBody(p.kind, p.name, h.x + p.dx, h.y + p.dy, p.radius, p.colour, p.detail);
    body.system = h.name;
    body.surveyValue = p.value;
    body.anomaly = p.anomaly || null;
    body.parent = star;
    body.orbitRadius = Math.hypot(p.dx, p.dy);
    body.orbitAngle = Math.atan2(p.dy, p.dx);
    world.bodies.push(body);
    added.push(body);
  }
  world.hiddenUnlocked = true;
  return added;
}

// The ship's launch point: just off Hearth Station.
export function launchPoint() {
  return { x: 720, y: 2420 };
}
