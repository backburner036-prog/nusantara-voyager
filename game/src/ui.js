// UI: HUD DOM di atas canvas — bar resource, bahan bakar, log penemuan bermotif batik,
// panel misi, katalog, dan upgrade. HUD ditulis sebagai DOM agar angka terbaca tajam
// di screenshot (bukan teks kecil di canvas).
import { RESOURCE_COLORS, RESOURCE_NAMES, SHIP_NAME, UPGRADES } from './config.js';
import { buyUpgrade, catalogList, missionList, refuel } from './state.js';

export function createUI(state, hooks) {
  const $ = (id) => document.getElementById(id);
  const els = {
    fuelFill: $('fuel-fill'), fuelText: $('fuel-text'),
    sol: $('hud-sol'), score: $('hud-score'),
    resources: $('hud-resources'),
    logList: $('log-list'),
    missionList: $('mission-list'),
    toast: $('toast'),
    overlay: $('overlay'),
    overlayTitle: $('overlay-title'),
    overlayBody: $('overlay-body'),
    overlayButton: $('overlay-button'),
    panel: $('panel'),
    panelTitle: $('panel-title'),
    panelBody: $('panel-body'),
    panelClose: $('panel-close'),
    catalogBtn: $('btn-catalog'),
    missionsBtn: $('btn-missions'),
    upgradesBtn: $('btn-upgrades'),
    scanBtn: $('btn-scan'),
    mineBtn: $('btn-mine'),
    refuelBtn: $('btn-refuel'),
  };

  let lastLogLength = -1;
  let lastMissionDone = -1;

  function renderResources() {
    els.resources.innerHTML = RESOURCE_NAMES.map((name) => {
      const amount = state.resources[name];
      return `<span class="res" title="${name}"><i class="dot" style="background:${RESOURCE_COLORS[name]}"></i>${name} <b>${amount}</b></span>`;
    }).join('');
  }

  function renderFuel() {
    const pct = Math.max(0, Math.min(100, (state.fuel / state.fuelMax) * 100));
    els.fuelFill.style.width = `${pct}%`;
    els.fuelFill.classList.toggle('low', pct < 25);
    els.fuelText.textContent = `Bahan Bakar ${Math.ceil(state.fuel)} / ${state.fuelMax}`;
  }

  function renderLog() {
    if (state.log.length === lastLogLength) return;
    lastLogLength = state.log.length;
    els.logList.innerHTML = state.log.slice(0, 9).map((entry) =>
      `<li><span class="sol">Sol ${entry.sol}</span> ${escapeHtml(entry.text)}</li>`,
    ).join('') || '<li>Belum ada temuan. Terbang dan pindai angkasa!</li>';
  }

  function renderMissions() {
    const missions = missionList(state);
    if (state.missionsDone.size === lastMissionDone) return;
    lastMissionDone = state.missionsDone.size;
    els.missionList.innerHTML = missions.map((m) =>
      `<li class="${m.done ? 'done' : ''}">${m.done ? '✓' : '○'} <b>${escapeHtml(m.name)}</b> — ${escapeHtml(m.desc)}</li>`,
    ).join('');
    els.score.textContent = `Misi ${state.missionsDone.size}/${missions.length}`;
  }

  function showToast(text, ms = 2600) {
    els.toast.textContent = text;
    els.toast.classList.add('show');
    window.clearTimeout(showToast._t);
    showToast._t = window.setTimeout(() => els.toast.classList.remove('show'), ms);
  }

  function showOverlay(title, bodyHtml, buttonText, onButton) {
    els.overlayTitle.textContent = title;
    els.overlayBody.innerHTML = bodyHtml;
    els.overlayButton.textContent = buttonText;
    els.overlay.classList.remove('hidden');
    els.overlayButton.onclick = () => {
      els.overlay.classList.add('hidden');
      onButton?.();
    };
  }

  function hideOverlay() {
    els.overlay.classList.add('hidden');
  }

  function showPanel(title, bodyHtml) {
    els.panelTitle.textContent = title;
    els.panelBody.innerHTML = bodyHtml;
    els.panel.classList.remove('hidden');
    state.panelOpen = true;
    document.getElementById('hud-missions').classList.add('hidden');
  }

  function hidePanel() {
    els.panel.classList.add('hidden');
    state.panelOpen = false;
    document.getElementById('hud-missions').classList.remove('hidden');
  }

  function renderCatalogPanel() {
    const rows = catalogList(state).map((b) => {
      if (!b.found) return `<li class="unknown"><b>???</b> — belum ditemukan. Pindai angkasa untuk mengungkapnya.</li>`;
      return `<li><b style="color:${b.color}">${escapeHtml(b.name)}</b> — ◆ ${escapeHtml(b.resource)}<br><span class="blurb">${escapeHtml(b.blurb)}</span></li>`;
    }).join('');
    showPanel('Katalog Penemuan', `<ul class="catalog">${rows}</ul>`);
  }

  function renderUpgradesPanel() {
    const nearJawa = Math.hypot(state.ship.x - 2100, state.ship.y - 1400) < 320;
    const rows = UPGRADES.map((u) => {
      const owned = state.upgradesOwned.has(u.id);
      const costText = Object.entries(u.cost).map(([n, a]) => `${a} ${n}`).join(' + ');
      const afford = Object.entries(u.cost).every(([n, a]) => state.resources[n] >= a);
      const disabled = owned || !afford || !nearJawa;
      return `<li><b>${escapeHtml(u.name)}</b> — ${escapeHtml(u.desc)}<br>` +
        `<span class="cost">${costText}</span> ` +
        `<button data-upgrade="${u.id}" ${disabled ? 'disabled' : ''}>${owned ? 'Terpasang ✓' : 'Pasang'}</button></li>`;
    }).join('');
    const note = nearJawa
      ? 'Kamu sedang di Pangkalan Jawa — upgrade bisa dipasang.'
      : 'Terbang ke Pangkalan Jawa untuk memasang upgrade.';
    showPanel('Upgrade Kapal — Pangkalan Jawa', `<p class="note">${note}</p><ul class="upgrades">${rows}</ul>`);
    els.panelBody.querySelectorAll('[data-upgrade]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (buyUpgrade(state, btn.dataset.upgrade)) {
          hooks.onUpgrade?.();
          renderUpgradesPanel();
          showToast('Upgrade terpasang!');
        } else {
          showToast('Gagal: resource kurang atau jauh dari Jawa.');
        }
      });
    });
  }

  function renderMissionsPanel() {
    const rows = missionList(state).map((m) =>
      `<li class="${m.done ? 'done' : ''}">${m.done ? '✓' : '○'} <b>${escapeHtml(m.name)}</b> — ${escapeHtml(m.desc)}</li>`,
    ).join('');
    showPanel('Misi Penjelajah', `<ul class="missions">${rows}</ul><p class="note">Selesaikan semua misi untuk dinobatkan Penjelajah Nusantara.</p>`);
  }

  els.catalogBtn.addEventListener('click', () => { renderCatalogPanel(); hooks.onUiClick?.(); });
  els.missionsBtn.addEventListener('click', () => { renderMissionsPanel(); hooks.onUiClick?.(); });
  els.upgradesBtn.addEventListener('click', () => { renderUpgradesPanel(); hooks.onUiClick?.(); });
  els.scanBtn.addEventListener('click', () => hooks.onScan?.());
  els.mineBtn.addEventListener('click', () => hooks.onMine?.());
  els.refuelBtn.addEventListener('click', () => {
    const added = refuel(state);
    showToast(added > 0 ? `Tangki diisi ${added} bahan bakar.` : 'Tidak bisa isi bahan bakar di sini (butuh Jawa + Nikel).');
  });
  els.panelClose.addEventListener('click', hidePanel);

  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  return {
    render() {
      renderResources();
      renderFuel();
      renderLog();
      renderMissions();
      els.sol.textContent = `Sol ${state.sol}`;
    },
    showToast,
    showOverlay,
    hideOverlay,
    showPanel,
    hidePanel,
    renderCatalogPanel,
    renderUpgradesPanel,
    renderMissionsPanel,
    shipName: SHIP_NAME,
  };
}
