// Mining: menambang resource dari planet/situs yang dekat, dengan laju bor
// dan bonus kargo. Mining adalah mesin ekonomi: hasilnya membayar bahan bakar
// dan upgrade, yang membuka planet yang lebih jauh dan lebih kaya.
import { MINE_RANGE } from './config.js';
import { addLog, addResource, checkMissions } from './state.js';

/** Badan langit terdekat dalam jangkauan mining (atau null). */
export function miningTarget(state, bodies) {
  let best = null;
  let bestDist = Infinity;
  for (const body of bodies) {
    if (body.home) continue;
    const dist = Math.hypot(body.x - state.ship.x, body.y - state.ship.y);
    const reach = body.radius + MINE_RANGE;
    if (dist < reach && dist < bestDist) { bestDist = dist; best = body; }
  }
  return best;
}

/** Satu langkah mining: isi progress; tiap 1 detik penuh, resource masuk. */
export function stepMining(state, dt, bodies) {
  const ship = state.ship;
  const target = miningTarget(state, bodies);
  if (!target || !ship.mining) {
    ship.mining = null;
    ship.mineProgress = 0;
    return;
  }
  ship.mining = target.id;
  const drillBoost = state.upgradesOwned.has('drill') ? 2 : 1;
  const cargoBoost = state.upgradesOwned.has('cargo') ? 1.25 : 1;
  ship.mineProgress += dt * target.yieldPerSecond * drillBoost;
  if (ship.mineProgress >= 1) {
    const whole = Math.floor(ship.mineProgress);
    ship.mineProgress -= whole;
    const gained = addResource(state, target.resource, whole * cargoBoost);
    if (gained > 0) checkMissions(state);
  }
  // Percikan debu tambang di antara kapal dan permukaan.
  if (Math.random() < dt * 14) {
    const t = 0.3 + Math.random() * 0.6;
    state.particles.push({
      x: state.ship.x + (target.x - state.ship.x) * t,
      y: state.ship.y + (target.y - state.ship.y) * t,
      vx: (Math.random() - 0.5) * 40,
      vy: (Math.random() - 0.5) * 40,
      life: 0.6, max: 0.6, size: 2.5,
    });
  }
}

/** Mulai/berhenti mining; mengembalikan pesan untuk toast HUD. */
export function toggleMining(state, bodies) {
  const target = miningTarget(state, bodies);
  if (!target) {
    addLog(state, 'Tidak ada situs tambang dalam jangkauan. Mendekat ke planet dulu.');
    return 'Tidak ada situs tambang dalam jangkauan.';
  }
  if (state.ship.mining) {
    state.ship.mining = null;
    state.ship.mineProgress = 0;
    return `Berhenti menambang ${target.name}.`;
  }
  state.ship.mining = target.id;
  addLog(state, `Mulai menambang ${target.resource} di ${target.name}.`);
  return `Menambang ${target.resource} di ${target.name}…`;
}
