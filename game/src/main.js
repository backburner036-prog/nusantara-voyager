// Boot dan loop utama Nusantara-I: baca input tiap frame, majukan dunia dalam langkah
// tetap 1/60 detik, lalu lukis. Layar: title, play, paused, victory, stranded.
// ?seed=N menetapkan seed dunia; ?shot=cover|mining|catalog|late menyiapkan adegan
// screenshot lalu melukisnya dan menandai window.__shotReady.
import { ASTEROIDS, PLANETS, SHIP_NAME, STEP, SYSTEM_NAME } from './config.js';
import { buildNebulae, buildStarfield, createRandom } from './random.js';
import { addLog, checkMissions, createGameState, discoverBody, findBody, refuel } from './state.js';
import { applyThrust, scan, stepParticles, stepShip, updateAutopilot } from './navigation.js';
import { stepMining, toggleMining } from './mining.js';
import { createRenderer, drawWorld } from './render.js';
import { ACTION_CATALOG, ACTION_MINE, ACTION_MISSIONS, ACTION_PAUSE, ACTION_REFUEL, ACTION_SCAN, ACTION_UPGRADES, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createUI } from './ui.js';
import { STAGES } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const state = createGameState(seed);
const random = createRandom(seed);
const stars = buildStarfield(random, 4200, 2800, 420);
const nebulae = buildNebulae(random, 4200, 2800);
const bodies = [...PLANETS, ...ASTEROIDS];
const renderer = createRenderer(canvas);
const audio = createAudio();

const ui = createUI(state, {
  onScan: () => doScan(),
  onMine: () => doMine(),
  onUpgrade: () => audio.mission(),
  onUiClick: () => audio.enable(),
});

function doScan() {
  if (state.screen !== 'play') return;
  scan(state, bodies);
  audio.discover();
  ui.showToast(state.scanFound?.name
    ? `Pindai: ${state.scanFound.name} — kaya ${state.scanFound.resource}.`
    : 'Pindai: tidak ada situs dalam jangkauan.');
}

function doMine() {
  if (state.screen !== 'play') return;
  ui.showToast(toggleMining(state, bodies));
  audio.mine();
}

function startGame() {
  state.screen = 'play';
  ui.hideOverlay();
  audio.enable();
  addLog(state, `${SHIP_NAME} berangkat dari Pangkalan Jawa — ${SYSTEM_NAME} menanti.`);
  statusEl.textContent = `${SHIP_NAME} berangkat. Terbang dengan WASD, pindai dengan Q, tambang dengan E.`;
}

function showTitle() {
  ui.showOverlay(
    `${SHIP_NAME} — ${SYSTEM_NAME}`,
    `<p>Kapal penjelajah <b>${SHIP_NAME}</b> siap berangkat dari Pangkalan Jawa. ` +
    `Jelajahi enam pulau angkasa — Sumatra, Borneo, Bali, Sulawesi, Papua — ` +
    `tambang Nikel, Timah, Emas, Rempah, dan Kristal, pasang upgrade, dan selesaikan 5 misi.</p>` +
    `<p><b>WASD / panah</b> dorong &nbsp;·&nbsp; <b>klik planet</b> autopilot &nbsp;·&nbsp; ` +
    `<b>E</b> tambang &nbsp;·&nbsp; <b>Q</b> pindai &nbsp;·&nbsp; <b>R</b> isi bahan bakar di Jawa &nbsp;·&nbsp; ` +
    `<b>U</b> upgrade &nbsp;·&nbsp; <b>C</b> katalog &nbsp;·&nbsp; <b>M</b> misi</p>` +
    `<p class="note">Bahan bakar terbatas — rencanakan rutenya. Kehabisan bahan bakar jauh dari Jawa berarti terdampar.</p>`,
    'Berangkat ▶',
    startGame,
  );
}

function showEndOverlay() {
  if (state.screen === 'victory') {
    audio.mission();
    ui.showOverlay(
      'Penjelajah Nusantara!',
      `<p>Semua 5 misi selesai. <b>${SHIP_NAME}</b> telah memetakan ${SYSTEM_NAME}: ` +
      `${state.visited.size} situs ditemukan, ${state.stats.mined} resource ditambang, ` +
      `${Math.round(state.stats.distance)} unit ditempuh dalam ${state.sol} Sol.</p>` +
      `<p>Kapal kembali ke Jawa disambut gamelan dan bendera batik emas.</p>`,
      'Jelajah Lagi',
      () => location.reload(),
    );
  } else if (state.screen === 'stranded') {
    ui.showOverlay(
      'Kapal Terdampar',
      `<p>Bahan bakar habis di tengah angkasa. ${SHIP_NAME} melayang tanpa daya, ` +
      `jauh dari Pangkalan Jawa. Misi berakhir di Sol ${state.sol}.</p>`,
      'Coba Lagi',
      () => location.reload(),
    );
  }
}

const input = createInput(canvas, {
  onAction(action) {
    audio.enable();
    if (state.screen === 'title' && action === 'confirm') { startGame(); return; }
    if (state.screen === 'play') {
      if (action === ACTION_MINE) doMine();
      else if (action === ACTION_SCAN) doScan();
      else if (action === ACTION_REFUEL) {
        const added = refuel(state);
        ui.showToast(added > 0 ? `Tangki diisi ${added} bahan bakar.` : 'Isi bahan bakar hanya di Pangkalan Jawa (butuh Nikel).');
      } else if (action === ACTION_UPGRADES) ui.renderUpgradesPanel();
      else if (action === ACTION_CATALOG) ui.renderCatalogPanel();
      else if (action === ACTION_MISSIONS) ui.renderMissionsPanel();
      else if (action === ACTION_PAUSE) { state.screen = 'paused'; showPaused(); }
    } else if (state.screen === 'paused' && action === ACTION_PAUSE) {
      state.screen = 'play';
      ui.hideOverlay();
    } else if ((state.screen === 'victory' || state.screen === 'stranded') && action === 'confirm') {
      location.reload();
    }
  },
  onClick(x, y) {
    audio.enable();
    if (state.screen !== 'play') return;
    const { camera } = lastFrame;
    const wx = x + camera.x;
    const wy = y + camera.y;
    let best = null;
    let bestDist = Infinity;
    for (const body of bodies) {
      const dist = Math.hypot(wx - body.x, wy - body.y);
      if (dist < body.radius + 30 && dist < bestDist) { bestDist = dist; best = body; }
    }
    if (best) {
      state.ship.autopilot = best.id;
      state.ship.mining = null;
      discoverBody(state, best);
      checkMissions(state);
      ui.showToast(`Autopilot: menuju ${best.name}.`);
    } else {
      // Klik angkasa kosong: terbang ke titik itu (target semu).
      state.ship.autopilot = null;
      state.ship.flyTo = { x: wx, y: wy };
      ui.showToast('Menuju titik yang diklik.');
    }
  },
});

function showPaused() {
  ui.showOverlay(
    'Jeda — Nusantara-I',
    `<p>Kapal melayang tenang. Bahan bakar ${Math.ceil(state.fuel)} / ${state.fuelMax}. ` +
    `Misi selesai ${state.missionsDone.size} dari 5.</p>`,
    'Lanjutkan',
    () => { state.screen = 'play'; },
  );
}

let lastFrame = { camera: { x: 0, y: 0 } };
let lastTime = performance.now();
let accumulator = 0;
let hudTimer = 0;
let prevMissions = 0;
let prevDiscovered = 1;

function step(dt) {
  state.time += dt;
  state.sol = 1 + Math.floor(state.time / 45);
  if (state.screen !== 'play') return;

  const dir = input.thrustDirection();
  if (dir !== null) {
    state.ship.autopilot = null;
    state.ship.flyTo = null;
    applyThrust(state, dir, dt);
    if (Math.random() < dt * 8) audio.thrust();
  } else if (state.ship.autopilot) {
    updateAutopilot(state, dt);
  } else if (state.ship.flyTo) {
    const dx = state.ship.flyTo.x - state.ship.x;
    const dy = state.ship.flyTo.y - state.ship.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 40) {
      state.ship.flyTo = null;
    } else {
      applyThrust(state, Math.atan2(dy, dx), dt, 0.7);
    }
  }

  stepShip(state, dt, bodies);
  stepMining(state, dt, bodies);
  stepParticles(state, dt);
  checkMissions(state);

  if (state.missionsDone.size > prevMissions) {
    prevMissions = state.missionsDone.size;
    audio.mission();
  }
  if (state.discovered.size > prevDiscovered) {
    prevDiscovered = state.discovered.size;
    audio.discover();
  }
  if (state.screen === 'victory' || state.screen === 'stranded') showEndOverlay();
}

function frame(now) {
  const elapsed = Math.min(MAX_FRAME, (now - lastTime) / 1000);
  lastTime = now;
  accumulator += elapsed;
  while (accumulator >= STEP) {
    step(STEP);
    accumulator -= STEP;
  }
  lastFrame.camera = drawWorld(renderer, state, stars, nebulae, state.time);
  hudTimer += elapsed;
  if (hudTimer > 0.12) {
    hudTimer = 0;
    ui.render();
  }
  requestAnimationFrame(frame);
}

if (shot && STAGES[shot]) {
  STAGES[shot](state);
  prevMissions = state.missionsDone.size;
  prevDiscovered = state.discovered.size;
  if (shot === 'catalog') ui.renderCatalogPanel();
  drawWorld(renderer, state, stars, nebulae, state.time);
  ui.render();
  window.__shotReady = true;
  statusEl.textContent = `Nusantara-I — adegan ${shot} siap difoto.`;
} else {
  showTitle();
  requestAnimationFrame(frame);
}
