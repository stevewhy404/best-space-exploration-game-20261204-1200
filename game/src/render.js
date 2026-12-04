// Starlight Survey — canvas rendering.
// Draws the starfield, the systems and their bodies, the ship with its
// thrust flame, hazards, and the whole HUD: resource bars, the discovery
// log, the minimap, and the title / win / lose screens. All art is drawn
// from code — no images, no fonts from the network.

import { GAME_CONFIG as CFG, PALETTE as PAL } from './config.js';

// A fixed field of background stars, seeded once so it never flickers.
const starfield = [];
for (let i = 0; i < 420; i++) {
  starfield.push({
    x: Math.random() * CFG.worldWidth,
    y: Math.random() * CFG.worldHeight,
    r: 0.6 + Math.random() * 1.6,
    twinkle: Math.random() * Math.PI * 2,
    speed: 0.2 + Math.random() * 0.5,
  });
}

function drawBackground(ctx, cam, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, ctx.canvas.height);
  grad.addColorStop(0, PAL.spaceTop);
  grad.addColorStop(1, PAL.spaceBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  // Parallax starfield: distant stars drift slower than the camera.
  for (const star of starfield) {
    const sx = (star.x - cam.x * star.speed) % CFG.worldWidth;
    const sy = (star.y - cam.y * star.speed) % CFG.worldHeight;
    const px = sx < 0 ? sx + CFG.worldWidth : sx;
    const py = sy < 0 ? sy + CFG.worldHeight : sy;
    if (px < -10 || px > ctx.canvas.width + 10 || py < -10 || py > ctx.canvas.height + 10) continue;
    const alpha = 0.35 + 0.45 * Math.abs(Math.sin(time * 0.7 + star.twinkle));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#cfe0ff';
    ctx.beginPath();
    ctx.arc(px, py, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawStar(ctx, body, time) {
  const pulse = 1 + 0.03 * Math.sin(time * 1.4 + body.x);
  const glow = ctx.createRadialGradient(body.x, body.y, body.radius * 0.4, body.x, body.y, body.radius * 3.2);
  glow.addColorStop(0, body.colour);
  glow.addColorStop(0.35, body.colour + '55');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(body.x, body.y, body.radius * 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = body.colour;
  ctx.beginPath();
  ctx.arc(body.x, body.y, body.radius * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(body.x - body.radius * 0.25, body.y - body.radius * 0.25, body.radius * 0.45, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlanet(ctx, body) {
  ctx.fillStyle = body.colour;
  ctx.beginPath();
  ctx.arc(body.x, body.y, body.radius, 0, Math.PI * 2);
  ctx.fill();
  // Shading: a darker limb on the side away from its star.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.arc(body.x + body.radius * 0.22, body.y + body.radius * 0.18, body.radius * 0.82, 0, Math.PI * 2);
  ctx.fill();
  // Surface marks: a few darker patches so each world reads as a place.
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  for (let i = 0; i < 3; i++) {
    const a = (i * 2.1 + body.x * 0.01) % (Math.PI * 2);
    ctx.beginPath();
    ctx.arc(body.x + Math.cos(a) * body.radius * 0.45, body.y + Math.sin(a) * body.radius * 0.4, body.radius * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }
  if (body.kind === 'planet' && body.radius >= 30) {
    // A thin ring on the big worlds.
    ctx.strokeStyle = 'rgba(220,230,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(body.x, body.y, body.radius * 1.5, body.radius * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (body.kind === 'station') {
    ctx.strokeStyle = '#e8eef7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(body.x, body.y, body.radius + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#e8eef7';
    ctx.fillRect(body.x - 2, body.y - body.radius - 8, 4, 6);
  }
}

function drawAsteroids(ctx, belts) {
  ctx.fillStyle = '#8a7a68';
  for (const belt of belts) {
    for (const rock of belt.rocks) {
      ctx.save();
      ctx.translate(rock.x, rock.y);
      ctx.rotate(rock.spin);
      ctx.beginPath();
      ctx.moveTo(-rock.radius, -rock.radius * 0.4);
      ctx.lineTo(-rock.radius * 0.3, -rock.radius);
      ctx.lineTo(rock.radius * 0.8, -rock.radius * 0.5);
      ctx.lineTo(rock.radius, rock.radius * 0.5);
      ctx.lineTo(rock.radius * 0.2, rock.radius);
      ctx.lineTo(-rock.radius * 0.7, rock.radius * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
}

function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle + Math.PI / 2);
  if (ship.thrusting) {
    const flicker = 10 + Math.random() * 8;
    const flame = ctx.createLinearGradient(0, 12, 0, 12 + flicker + 14);
    flame.addColorStop(0, '#ffe9a8');
    flame.addColorStop(0.5, PAL.thrustFlame);
    flame.addColorStop(1, 'rgba(255,80,40,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(0, 12 + flicker + 14);
    ctx.lineTo(6, 12);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a slim survey-ship silhouette with a survey dish.
  ctx.fillStyle = PAL.shipHull;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(10, 10);
  ctx.lineTo(5, 14);
  ctx.lineTo(0, 10);
  ctx.lineTo(-5, 14);
  ctx.lineTo(-10, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PAL.shipAccent;
  ctx.beginPath();
  ctx.arc(0, -4, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PAL.shipAccent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(0, -24);
  ctx.stroke();
  ctx.restore();

  // Survey progress ring while a survey runs.
  if (ship.surveyTarget) {
    ctx.strokeStyle = PAL.scanRing;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ship.surveyProgress);
    ctx.stroke();
  }
}

function drawTargetLine(ctx, ship, target) {
  if (!target) return;
  ctx.strokeStyle = PAL.targetLine;
  ctx.setLineDash([8, 8]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.lineTo(target.x, target.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = PAL.hudAmber;
  ctx.beginPath();
  ctx.arc(target.x, target.y, target.radius + 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PAL.hudAmber;
  ctx.font = 'bold 13px monospace';
  ctx.fillText(`NAV → ${target.name}`, target.x + target.radius + 12, target.y - target.radius - 6);
}

function drawScanPulse(ctx, ship, scanPulse) {
  if (!ship || scanPulse <= 0) return;
  ctx.strokeStyle = `rgba(123,227,168,${Math.max(0, scanPulse)})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(ship.x, ship.y, CFG.scanRange * (1.1 - scanPulse * 0.5), 0, Math.PI * 2);
  ctx.stroke();
}

function drawFlareWarning(ctx, state) {
  if (state.flarePhase !== 'warning') return;
  ctx.fillStyle = 'rgba(255,122,110,0.9)';
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('⚠ SOLAR FLARE INCOMING — KEEP CLEAR OF STARS ⚠', ctx.canvas.width / 2, 34);
  ctx.textAlign = 'left';
}

function drawPanel(ctx, x, y, w, h) {
  ctx.fillStyle = PAL.hudPanel;
  ctx.strokeStyle = PAL.hudBorder;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

function drawBar(ctx, x, y, w, h, fraction, colour, label, valueText) {
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, fraction)), h);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = PAL.hudText;
  ctx.font = 'bold 12px monospace';
  ctx.fillText(label, x, y - 5);
  ctx.fillText(valueText, x + w + 8, y + h - 2);
}

function drawHud(ctx, state) {
  const { ship, log, world } = state;
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;

  // Top-left: resources.
  drawPanel(ctx, 12, 12, 300, 140);
  ctx.fillStyle = PAL.hudText;
  ctx.font = 'bold 15px monospace';
  ctx.fillText('STARLIGHT SURVEY', 24, 34);
  ctx.font = '12px monospace';
  ctx.fillStyle = PAL.hudDim;
  ctx.fillText(`MISSION: survey data ${ship.data} / ${CFG.dataTarget}`, 24, 54);
  drawBar(ctx, 24, 74, 180, 10, ship.fuel / CFG.fuelMax, ship.fuel < 25 ? PAL.hudRed : PAL.hudAmber, 'FUEL', `${Math.round(ship.fuel)}`);
  drawBar(ctx, 24, 104, 180, 10, ship.hull / CFG.hullMax, ship.hull < 30 ? PAL.hudRed : PAL.hudGreen, 'HULL', `${Math.round(ship.hull)}`);
  ctx.fillStyle = PAL.hudText;
  ctx.font = 'bold 13px monospace';
  ctx.fillText(`CREDITS ${Math.floor(ship.credits)}`, 24, 138);

  // Bottom-left: discovery log.
  const logEntries = log.entries.slice(-6);
  const logH = 30 + logEntries.length * 18 + 8;
  drawPanel(ctx, 12, h - logH - 12, 560, logH);
  ctx.fillStyle = PAL.hudAmber;
  ctx.font = 'bold 13px monospace';
  ctx.fillText('DISCOVERY LOG', 24, h - logH + 8);
  ctx.font = '12px monospace';
  logEntries.forEach((entry, i) => {
    ctx.fillStyle = entry.kind === 'find' ? PAL.hudGreen : entry.kind === 'danger' ? PAL.hudRed : PAL.hudText;
    let line = `[${entry.stamp}] ${entry.text}`;
    while (line.length > 2 && ctx.measureText(line + '…').width > 536) line = line.slice(0, -1);
    if (line.length < `[${entry.stamp}] ${entry.text}`.length) line += '…';
    ctx.fillText(line, 24, h - logH + 30 + i * 18);
  });

  // Bottom-right: nearest body + controls.
  const nearest = state.nearestBody;
  drawPanel(ctx, w - 352, h - 108, 340, 96);
  ctx.fillStyle = PAL.hudText;
  ctx.font = 'bold 13px monospace';
  if (nearest) {
    const dist = Math.round(Math.hypot(nearest.x - ship.x, nearest.y - ship.y));
    ctx.fillText(`${nearest.name} — ${dist}u away`, w - 340, h - 84);
    ctx.font = '12px monospace';
    ctx.fillStyle = PAL.hudDim;
    if (!nearest.scanned) ctx.fillText('Unscanned — press SPACE in range', w - 340, h - 64);
    else if (!nearest.surveyed) ctx.fillText('Scanned — hold E close by to survey', w - 340, h - 64);
    else ctx.fillText('Surveyed ✓', w - 340, h - 64);
    ctx.fillText('SPACE scan • E survey • R refuel • M mute', w - 340, h - 44);
  } else {
    ctx.fillText('No body in range', w - 340, h - 84);
    ctx.font = '12px monospace';
    ctx.fillStyle = PAL.hudDim;
    ctx.fillText('Click a body to set course • WASD thrust', w - 340, h - 64);
    ctx.fillText('SPACE scan • E survey • R refuel • M mute', w - 340, h - 44);
  }

  drawMinimap(ctx, state);
  drawFlareWarning(ctx, state);
}

function drawMinimap(ctx, state) {
  const { ship, world } = state;
  const size = CFG.minimapSize;
  const x0 = ctx.canvas.width - size - 12;
  const y0 = 12;
  const sx = size / CFG.worldWidth;
  const sy = size / CFG.worldHeight;
  drawPanel(ctx, x0 - 8, y0 - 8, size + 16, size + 30);
  ctx.fillStyle = 'rgba(2,5,12,0.9)';
  ctx.fillRect(x0, y0, size, size);
  ctx.strokeStyle = 'rgba(120,180,255,0.3)';
  ctx.strokeRect(x0, y0, size, size);
  for (const system of world.systems) {
    ctx.fillStyle = system.star.colour;
    ctx.beginPath();
    ctx.arc(x0 + system.x * sx, y0 + system.y * sy, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const body of world.bodies) {
    if (body.kind === 'star') continue;
    ctx.fillStyle = body.surveyed ? PAL.hudGreen : body.scanned ? PAL.hudAmber : body.colour;
    ctx.beginPath();
    ctx.arc(x0 + body.x * sx, y0 + body.y * sy, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Viewport box and ship marker.
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.strokeRect(x0 + state.cam.x * sx, y0 + state.cam.y * sy, ctx.canvas.width * sx, ctx.canvas.height * sy);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x0 + ship.x * sx, y0 + ship.y * sy, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PAL.hudDim;
  ctx.font = '11px monospace';
  const surveyedCount = world.systems.filter((s) => world.bodies.some((b) => b.system === s.name && b.surveyed)).length;
  ctx.fillText(`SECTOR MAP · ${surveyedCount}/${world.systems.length} surveyed`,
    x0, y0 + size + 14);
}

function drawTitle(ctx, state) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.fillStyle = 'rgba(3,6,16,0.72)';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = PAL.hudAmber;
  ctx.font = 'bold 52px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('STARLIGHT SURVEY', w / 2, h / 2 - 90);
  ctx.fillStyle = PAL.hudText;
  ctx.font = '18px monospace';
  ctx.fillText('Chart five systems. Survey every world. Bring the data home.', w / 2, h / 2 - 52);
  ctx.font = '15px monospace';
  ctx.fillStyle = PAL.hudDim;
  ctx.fillText('WASD / arrows — thrust    Click a planet — set course', w / 2, h / 2 - 8);
  ctx.fillText('SPACE — scan    E — survey (hold)    R — refuel at a station', w / 2, h / 2 + 20);
  ctx.fillText('Fuel is life: survey earns credits, stations sell fuel.', w / 2, h / 2 + 48);
  ctx.fillStyle = PAL.hudGreen;
  ctx.font = 'bold 18px monospace';
  ctx.fillText('— press ENTER or click to launch —', w / 2, h / 2 + 96);
  ctx.textAlign = 'left';
}

function drawEndScreen(ctx, state) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.fillStyle = 'rgba(3,6,16,0.78)';
  ctx.fillRect(0, 0, w, h);
  const won = state.phase === 'won';
  ctx.fillStyle = won ? PAL.hudGreen : PAL.hudRed;
  ctx.font = 'bold 44px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(won ? 'MISSION COMPLETE' : 'MISSION LOST', w / 2, h / 2 - 110);
  ctx.fillStyle = PAL.hudText;
  ctx.font = '18px monospace';
  ctx.fillText(won
    ? `The sector is charted. Survey data ${state.ship.data} / ${CFG.dataTarget} — the archive is full.`
    : state.loseReason || 'The survey ends here.', w / 2, h / 2 - 66);
  ctx.font = '16px monospace';
  ctx.fillText(`Score: ${state.score}   •   Systems surveyed: ${state.surveyedSystems} / ${state.world.systems.length}   •   Discoveries: ${state.log.entries.filter((e) => e.kind === 'find').length}`, w / 2, h / 2 - 30);
  ctx.fillStyle = PAL.hudDim;
  ctx.font = '14px monospace';
  ctx.fillText('Press ENTER to fly again.', w / 2, h / 2 + 12);
  ctx.textAlign = 'left';
}

export function render(ctx, state, time) {
  const cam = state.cam;
  ctx.save();
  drawBackground(ctx, cam, time);
  ctx.translate(-cam.x, -cam.y);
  drawAsteroids(ctx, state.world.belts);
  for (const body of state.world.bodies) {
    if (body.kind === 'star') drawStar(ctx, body, time);
    else drawPlanet(ctx, body);
  }
  drawTargetLine(ctx, state.ship, state.ship ? state.ship.target : null);
  drawScanPulse(ctx, state.ship, state.scanPulse);
  if (state.ship) drawShip(ctx, state.ship, time);
  ctx.restore();

  if (state.phase === 'title') drawTitle(ctx, state);
  else if (state.phase === 'won' || state.phase === 'lost') drawEndScreen(ctx, state);
  else drawHud(ctx, state);
}
