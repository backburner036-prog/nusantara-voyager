// Navigasi: dorongan manual (keyboard), autopilot ke planet yang diklik,
// konsumsi bahan bakar, tabrakan lembut dengan planet, dan kehabisan bahan bakar.
import { FUEL_AUTOPILOT_COST, FUEL_THRUST_COST, WORLD_HEIGHT, WORLD_WIDTH } from './config.js';
import { addLog, checkMissions, discoverBody, findBody } from './state.js';

const THRUST = 260;
const DRAG = 0.35;
const MAX_SPEED = 320;

/** Dorong kapal ke arah `angle` selama `dt` detik; bahan bakar habis = tidak ada dorongan. */
export function applyThrust(state, angle, dt, power = 1) {
  if (state.fuel <= 0) return;
  const engineBoost = state.upgradesOwned.has('engine') ? 1.6 : 1;
  const cost = FUEL_THRUST_COST * dt * 60 * power * (state.upgradesOwned.has('engine') ? 0.7 : 1);
  state.fuel = Math.max(0, state.fuel - cost);
  state.ship.vx += Math.cos(angle) * THRUST * engineBoost * power * dt;
  state.ship.vy += Math.sin(angle) * THRUST * engineBoost * power * dt;
  state.ship.angle = angle;
  state.ship.thrusting = true;
  spawnExhaust(state);
  if (state.fuel <= 0) strandShip(state);
}

/** Autopilot: arahkan kapal ke target, rem otomatis saat dekat. */
export function updateAutopilot(state, dt) {
  const target = state.ship.autopilot;
  if (!target) return;
  const body = findBody(target);
  if (!body) { state.ship.autopilot = null; return; }
  const dx = body.x - state.ship.x;
  const dy = body.y - state.ship.y;
  const dist = Math.hypot(dx, dy);
  const arrive = body.radius + 130;
  if (dist < arrive) {
    state.ship.autopilot = null;
    state.ship.vx *= 0.4;
    state.ship.vy *= 0.4;
    return;
  }
  const desired = Math.atan2(dy, dx);
  const speed = Math.hypot(state.ship.vx, state.ship.vy);
  const want = Math.min(MAX_SPEED, dist * 0.9);
  if (speed < want) applyThrust(state, desired, dt, 0.9);
  else state.ship.angle = desired;
  state.fuel = Math.max(0, state.fuel - FUEL_AUTOPILOT_COST * dt * 30);
  if (state.fuel <= 0) strandShip(state);
}

/** Gerakkan kapal satu langkah: gesekan, batas peta, tabrakan planet, penemuan. */
export function stepShip(state, dt, bodies) {
  const ship = state.ship;
  ship.thrusting = false;
  ship.vx *= Math.exp(-DRAG * dt);
  ship.vy *= Math.exp(-DRAG * dt);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > MAX_SPEED) {
    ship.vx = (ship.vx / speed) * MAX_SPEED;
    ship.vy = (ship.vy / speed) * MAX_SPEED;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(40, Math.min(WORLD_WIDTH - 40, ship.x));
  ship.y = Math.max(40, Math.min(WORLD_HEIGHT - 40, ship.y));
  state.stats.distance += speed * dt;

  for (const body of bodies) {
    const dx = ship.x - body.x;
    const dy = ship.y - body.y;
    const dist = Math.hypot(dx, dy);
    const minDist = body.radius + 26;
    if (dist < minDist) {
      // Pantulkan kapal menjauh dari permukaan planet.
      const nx = dx / (dist || 1);
      const ny = dy / (dist || 1);
      ship.x = body.x + nx * minDist;
      ship.y = body.y + ny * minDist;
      const dot = ship.vx * nx + ship.vy * ny;
      if (dot < 0) { ship.vx -= dot * nx * 1.6; ship.vy -= dot * ny * 1.6; }
    }
    if (dist < body.radius + 260 && discoverBody(state, body)) {
      checkMissions(state);
    }
  }
  if (state.scanPulse > 0) state.scanPulse = Math.max(0, state.scanPulse - dt * 1.4);
}

/** Pindai sekitar: ungkap resource badan langit terdekat yang belum ditemukan. */
export function scan(state, bodies) {
  if (state.scanPulse > 0) return;
  state.stats.scans += 1;
  state.scanPulse = 1;
  let best = null;
  let bestDist = Infinity;
  for (const body of bodies) {
    const dist = Math.hypot(body.x - state.ship.x, body.y - state.ship.y);
    if (dist < bestDist) { bestDist = dist; best = body; }
  }
  if (best && bestDist < 1400) {
    state.scanFound = { name: best.name, resource: best.resource, dist: Math.round(bestDist) };
    discoverBody(state, best);
    addLog(state, `Pindai: ${best.name} ${Math.round(bestDist)} unit jauhnya — kaya ${best.resource}.`);
    checkMissions(state);
  } else {
    state.scanFound = { name: null, resource: null, dist: 0 };
    addLog(state, 'Pindai: tidak ada situs dalam jangkauan. Terbang lebih jauh.');
  }
}

function spawnExhaust(state) {
  const ship = state.ship;
  const back = ship.angle + Math.PI;
  state.particles.push({
    x: ship.x + Math.cos(back) * 22,
    y: ship.y + Math.sin(back) * 22,
    vx: Math.cos(back) * 60 + (Math.random() - 0.5) * 30,
    vy: Math.sin(back) * 60 + (Math.random() - 0.5) * 30,
    life: 0.5, max: 0.5, size: 3.5,
  });
  if (state.particles.length > 220) state.particles.splice(0, state.particles.length - 220);
}

/** Bahan bakar habis di tengah antah berantah: kapal terdampar, game over. */
export function strandShip(state) {
  if (state.screen !== 'play') return;
  const nearJawa = Math.hypot(state.ship.x - 2100, state.ship.y - 1400) < 320;
  if (nearJawa) return; // Di pangkalan, bahan bakar 0 bukan masalah.
  state.ship.autopilot = null;
  state.screen = 'stranded';
  addLog(state, 'Bahan bakar habis — Nusantara-I terdampar di antariksa. Tekan R untuk memulai lagi.');
}

/** Perbarui partikel buangan mesin. */
export function stepParticles(state, dt) {
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
}
