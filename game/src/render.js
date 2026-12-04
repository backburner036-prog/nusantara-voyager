// Render: menggambar seluruh dunia di canvas — angkasa, planet, kapal Nusantara-I,
// efek dorong dan mining, plus minimap. Semua seni digambar dari kode (tanpa aset).
import { RESOURCE_COLORS, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { allBodies } from './state.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return { canvas, ctx };
}

/** Hitung sudut pandang kamera yang mengikuti kapal. */
export function cameraFor(state, worldW, worldH) {
  const x = Math.max(0, Math.min(worldW - VIEW_WIDTH, state.ship.x - VIEW_WIDTH / 2));
  const y = Math.max(0, Math.min(worldH - VIEW_HEIGHT, state.ship.y - VIEW_HEIGHT / 2));
  return { x, y };
}

function drawBackground(renderer, camera, stars, nebulae, time) {
  const { ctx } = renderer;
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  grad.addColorStop(0, '#070b1d');
  grad.addColorStop(0.55, '#0b1030');
  grad.addColorStop(1, '#12081f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  for (const neb of nebulae) {
    const nx = neb.x - camera.x * 0.3;
    const ny = neb.y - camera.y * 0.3;
    const g = ctx.createRadialGradient(nx, ny, 0, nx, ny, neb.r);
    g.addColorStop(0, neb.color + '55');
    g.addColorStop(1, neb.color + '00');
    ctx.fillStyle = g;
    ctx.fillRect(nx - neb.r, ny - neb.r, neb.r * 2, neb.r * 2);
  }

  for (const star of stars) {
    const sx = ((star.x - camera.x * 0.5) % VIEW_WIDTH + VIEW_WIDTH) % VIEW_WIDTH;
    const sy = ((star.y - camera.y * 0.5) % VIEW_HEIGHT + VIEW_HEIGHT) % VIEW_HEIGHT;
    const tw = 0.55 + 0.45 * Math.sin(time * 2 + star.twinkle);
    ctx.globalAlpha = tw;
    ctx.fillStyle = star.warm ? '#ffe9b8' : '#dfe8ff';
    ctx.beginPath();
    ctx.arc(sx, sy, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPlanet(renderer, camera, body, discovered, time) {
  const { ctx } = renderer;
  const x = body.x - camera.x;
  const y = body.y - camera.y;
  if (x < -220 || x > VIEW_WIDTH + 220 || y < -220 || y > VIEW_HEIGHT + 220) return;

  // Cincin orbit tipis — jangan gambar kalau pusat badan di bawah viewport:
  // busurnya bisa menyentuh zona footer/bar bawah.
  if (y <= VIEW_HEIGHT) {
    ctx.strokeStyle = 'rgba(242,193,78,0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, body.radius + 34, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Bayangan sisi gelap + permukaan.
  const grad = ctx.createRadialGradient(
    x - body.radius * 0.35, y - body.radius * 0.35, body.radius * 0.1,
    x, y, body.radius,
  );
  grad.addColorStop(0, lighten(body.color, 70));
  grad.addColorStop(0.6, body.color);
  grad.addColorStop(1, '#05070f');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, body.radius, 0, Math.PI * 2);
  ctx.fill();

  // Pita batik melengkung di permukaan planet.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, body.radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = body.band + 'aa';
  ctx.lineWidth = 7;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.arc(x, y + i * body.radius * 0.34, body.radius * 0.9, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
  // Kawah / bintik.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  const spots = [[-0.3, 0.2, 0.16], [0.35, -0.25, 0.11], [0.1, 0.45, 0.09]];
  for (const [sx, sy, sr] of spots) {
    ctx.beginPath();
    ctx.arc(x + sx * body.radius, y + sy * body.radius, sr * body.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Anomali berdenyut.
  if (body.anomaly) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 3);
    ctx.strokeStyle = `rgba(127,227,208,${0.35 + pulse * 0.4})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, body.radius + 12 + pulse * 8, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Label nama + resource (selalu terlihat: planet layak dicapai).
  // Label HANYA digambar bila seluruhnya di dalam jalur aman (di bawah header,
  // di atas bar tombol/footer, tidak terpotong tepi kiri/kanan, dan tidak
  // bersembunyi di balik panel samping Log/Misi): kalau tidak, label
  // disembunyikan seluruhnya — jangan digeser mengambang, jangan dibiarkan
  // menembus panel/footer DOM, dan jangan sampai nama hilang tapi sub-label
  // mengambang sendirian.
  const nameY = y - body.radius - 44;
  const subY = y - body.radius - 26;
  const inSidePanelZone = (ly) => ly < 372 && (x < 292 || x > 988);
  const labelsInBand = nameY >= 64 && subY <= 640 && x >= 80 && x <= VIEW_WIDTH - 80
    && !inSidePanelZone(nameY) && !inSidePanelZone(subY);
  ctx.textAlign = 'center';
  if (labelsInBand) {
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = discovered ? '#f2c14e' : '#8fa3c7';
    ctx.fillText(body.name.toUpperCase(), x, nameY);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = discovered ? RESOURCE_COLORS[body.resource] : '#5f7099';
    const label = discovered ? `◆ ${body.resource}` : '? Belum dipindai';
    ctx.fillText(label, x, subY);
  }
  if (body.home) {
    const homeY = y + body.radius + 22;
    if (homeY >= 64 && homeY <= 640 && x >= 80 && x <= VIEW_WIDTH - 80 && !inSidePanelZone(homeY)) {
      ctx.fillStyle = '#f2c14e';
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText('⌂ PANGKALAN', x, homeY);
    }
  }
}

function drawShip(renderer, camera, state) {
  const { ctx } = renderer;
  const ship = state.ship;
  const x = ship.x - camera.x;
  const y = ship.y - camera.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle + Math.PI / 2);

  // Api dorong saat thrust.
  if (ship.thrusting) {
    const flick = 14 + Math.random() * 10;
    const flame = ctx.createLinearGradient(0, 14, 0, 14 + flick);
    flame.addColorStop(0, '#ffd76a');
    flame.addColorStop(1, 'rgba(226,114,91,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(0, 12 + flick);
    ctx.lineTo(6, 12);
    ctx.closePath();
    ctx.fill();
  }

  // Badan kapal: segitiga emas-indigo khas Nusantara-I.
  ctx.fillStyle = '#1b2a6b';
  ctx.strokeStyle = '#f2c14e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(13, 12);
  ctx.lineTo(5, 8);
  ctx.lineTo(0, 12);
  ctx.lineTo(-5, 8);
  ctx.lineTo(-13, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Jendela kokpit + garis batik di sayap.
  ctx.fillStyle = '#7fe3d0';
  ctx.beginPath();
  ctx.arc(0, -6, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e2725b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-9, 6);
  ctx.lineTo(9, 6);
  ctx.stroke();
  ctx.restore();

  // Sinar mining ke target.
  if (ship.mining) {
    const target = allBodies().find((b) => b.id === ship.mining);
    if (target) {
      const tx = target.x - camera.x;
      const ty = target.y - camera.y;
      ctx.strokeStyle = 'rgba(242,193,78,0.75)';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
}

function drawParticles(renderer, camera, state) {
  const { ctx } = renderer;
  for (const p of state.particles) {
    const a = p.life / p.max;
    ctx.globalAlpha = a;
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.arc(p.x - camera.x, p.y - camera.y, p.size * a + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawScanPulse(renderer, camera, state) {
  if (state.scanPulse <= 0) return;
  const { ctx } = renderer;
  const r = (1 - state.scanPulse) * 700;
  ctx.strokeStyle = `rgba(127,227,208,${state.scanPulse * 0.8})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(state.ship.x - camera.x, state.ship.y - camera.y, r, 0, Math.PI * 2);
  ctx.stroke();
}

function drawAutopilotLine(renderer, camera, state) {
  const targetId = state.ship.autopilot;
  if (!targetId) return;
  const { ctx } = renderer;
  const target = allBodies().find((b) => b.id === targetId);
  if (!target) return;
  ctx.strokeStyle = 'rgba(127,227,208,0.5)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 8]);
  ctx.beginPath();
  ctx.moveTo(state.ship.x - camera.x, state.ship.y - camera.y);
  ctx.lineTo(target.x - camera.x, target.y - camera.y);
  ctx.stroke();
  ctx.setLineDash([]);
}

/** Minimap sudut kanan bawah: peta sistem + posisi kapal + target. */
function drawMinimap(renderer, state) {
  // Panel samping terbuka = minimap disembunyikan (panel menutupinya dan
  // judulnya bisa membayang tembus). Latar solid supaya label canvas di
  // belakangnya tidak tembus.
  if (state.panelOpen) return;
  const { ctx } = renderer;
  const w = 210;
  const h = 140;
  const x0 = VIEW_WIDTH - w - 14;
  const y0 = VIEW_HEIGHT - h - 14;
  const sx = w / 4200;
  const sy = h / 2800;
  ctx.fillStyle = '#070b1d';
  ctx.strokeStyle = '#f2c14e';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x0, y0, w, h, 6);
  ctx.fill();
  ctx.stroke();
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.fillStyle = '#f2c14e';
  ctx.textAlign = 'left';
  ctx.fillText('PETA KEPULAUAN', x0 + 8, y0 + 14);
  for (const body of allBodies()) {
    ctx.fillStyle = state.discovered.has(body.id) ? body.color : '#3a4a6b';
    ctx.beginPath();
    ctx.arc(x0 + body.x * sx, y0 + body.y * sy, body.home ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#f2c14e';
  ctx.beginPath();
  ctx.arc(x0 + state.ship.x * sx, y0 + state.ship.y * sy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function lighten(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, (n >> 16) + amount);
  const g = Math.min(255, ((n >> 8) & 0xff) + amount);
  const b = Math.min(255, (n & 0xff) + amount);
  return `rgb(${r},${g},${b})`;
}

/** Gambar satu frame lengkap dunia. */
export function drawWorld(renderer, state, stars, nebulae, time) {
  const camera = cameraFor(state, 4200, 2800);
  drawBackground(renderer, camera, stars, nebulae, time);
  const bodies = allBodies();
  for (const body of bodies) drawPlanet(renderer, camera, body, state.discovered.has(body.id), time);
  drawAutopilotLine(renderer, camera, state);
  drawParticles(renderer, camera, state);
  drawScanPulse(renderer, camera, state);
  drawShip(renderer, camera, state);
  drawMinimap(renderer, state);
  return camera;
}
