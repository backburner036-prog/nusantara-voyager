// State permainan: kapal, resource, katalog penemuan, misi, dan log.
// Semua angka progresi (resource naik, planet ter-unlock, log bertambah) tinggal di sini,
// jadi HUD, screenshot, dan save-state membaca satu sumber kebenaran yang sama.
import {
  ASTEROIDS, FUEL_MAX_BASE, MISSIONS, MISSION_REWARD, PLANETS, RESOURCE_NAMES,
  START_FUEL, UPGRADES,
} from './config.js';

export function createGameState(seed) {
  const resources = {};
  for (const name of RESOURCE_NAMES) resources[name] = 0;
  return {
    seed,
    screen: 'title', // title | play | paused | victory | stranded
    sol: 1,
    time: 0,
    fuel: START_FUEL,
    fuelMax: FUEL_MAX_BASE,
    resources,
    minedTotal: {},
    visited: new Set(['jawa']),
    discovered: new Set(['jawa']),
    log: [],
    missionsDone: new Set(),
    upgradesOwned: new Set(),
    ship: {
      x: 2100, y: 1180, vx: 0, vy: 0, angle: -Math.PI / 2,
      thrusting: false, autopilot: null, mining: null, mineProgress: 0,
    },
    scanPulse: 0,
    scanFound: null,
    particles: [],
    toast: '',
    toastUntil: 0,
    stats: { distance: 0, mined: 0, scans: 0 },
  };
}

export function allBodies() {
  return [...PLANETS, ...ASTEROIDS];
}

export function findBody(id) {
  return allBodies().find((b) => b.id === id);
}

/** Tambah baris ke log penemuan (paling baru di atas, maks 40 baris). */
export function addLog(state, text) {
  state.log.unshift({ sol: state.sol, text });
  if (state.log.length > 40) state.log.length = 40;
}

/** Tandai planet/situs ditemukan: masuk katalog + log + cek misi. */
export function discoverBody(state, body) {
  if (state.discovered.has(body.id)) return false;
  state.discovered.add(body.id);
  state.visited.add(body.id);
  addLog(state, `Ditemukan ${body.name} — ${body.blurb}`);
  return true;
}

/** Tambah resource dan catat total yang pernah ditambang (untuk misi). */
export function addResource(state, name, amount) {
  const gained = Math.max(0, Math.floor(amount));
  if (gained <= 0) return 0;
  state.resources[name] += gained;
  state.minedTotal[name] = (state.minedTotal[name] ?? 0) + gained;
  state.stats.mined += gained;
  return gained;
}

export function hasCost(state, cost) {
  return Object.entries(cost).every(([name, amount]) => state.resources[name] >= amount);
}

export function payCost(state, cost) {
  for (const [name, amount] of Object.entries(cost)) state.resources[name] -= amount;
}

/** Beli upgrade di Pangkalan Jawa; efeknya diterapkan ke kapal. */
export function buyUpgrade(state, id) {
  const upgrade = UPGRADES.find((u) => u.id === id);
  if (!upgrade || state.upgradesOwned.has(id)) return false;
  if (!hasCost(state, upgrade.cost)) return false;
  const nearJawa = Math.hypot(state.ship.x - 2100, state.ship.y - 1400) < 320;
  if (!nearJawa) return false;
  payCost(state, upgrade.cost);
  state.upgradesOwned.add(id);
  if (upgrade.apply === 'tank') {
    state.fuelMax += 60;
    state.fuel = state.fuelMax;
  }
  addLog(state, `Upgrade terpasang: ${upgrade.name} di Pangkalan Jawa.`);
  checkMissions(state);
  return true;
}

/** Isi bahan bakar di Jawa: 1 Nikel = 20 bahan bakar. */
export function refuel(state) {
  const nearJawa = Math.hypot(state.ship.x - 2100, state.ship.y - 1400) < 320;
  if (!nearJawa) return 0;
  const missing = state.fuelMax - state.fuel;
  if (missing < 1) return 0;
  const affordable = Math.min(state.resources.Nikel, Math.ceil(missing / 20));
  if (affordable <= 0) return 0;
  state.resources.Nikel -= affordable;
  state.fuel = Math.min(state.fuelMax, state.fuel + affordable * 20);
  addLog(state, `Tangki diisi ${affordable * 20} bahan bakar (${affordable} Nikel) di Jawa.`);
  return affordable * 20;
}

function missionSatisfied(state, mission) {
  const [kind, a, b] = mission.target.split(':');
  if (kind === 'visit') return state.visited.has(a);
  if (kind === 'visitCount') return state.visited.size >= Number(a);
  if (kind === 'collect') return (state.minedTotal[a] ?? 0) >= Number(b);
  if (kind === 'upgrades') return state.upgradesOwned.size >= Number(a);
  return false;
}

/** Cek semua misi; yang baru selesai memberi hadiah + log, dan bisa memicu kemenangan. */
export function checkMissions(state) {
  for (const mission of MISSIONS) {
    if (state.missionsDone.has(mission.id)) continue;
    if (!missionSatisfied(state, mission)) continue;
    state.missionsDone.add(mission.id);
    for (const [name, amount] of Object.entries(MISSION_REWARD)) addResource(state, name, amount);
    addLog(state, `MISI SELESAI: ${mission.name} — hadiah ${MISSION_REWARD.Nikel} Nikel, ${MISSION_REWARD.Timah} Timah, ${MISSION_REWARD.Emas} Emas.`);
    if (state.missionsDone.size === MISSIONS.length && state.screen === 'play') {
      state.screen = 'victory';
      addLog(state, 'Nusantara-I resmi dinobatkan Penjelajah Nusantara. Sistem Kepulauan telah dipetakan!');
    }
  }
}

/** Kembalikan daftar misi dengan status selesai/belum untuk HUD. */
export function missionList(state) {
  return MISSIONS.map((m) => ({ ...m, done: state.missionsDone.has(m.id) }));
}

/** Kembalikan katalog: semua badan langit, mana yang sudah ditemukan. */
export function catalogList(state) {
  return allBodies().map((b) => ({
    ...b,
    found: state.discovered.has(b.id),
  }));
}
