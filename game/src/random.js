// Seeded RNG (mulberry32) — bintang, nebula, dan asteroid selalu sama tiap run
// dengan seed yang sama, jadi screenshot bisa direproduksi persis.
export function createRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Bangun daftar bintang latar dari seed: posisi, ukuran, kecerahan. */
export function buildStarfield(random, width, height, count) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: random() * width,
      y: random() * height,
      r: 0.6 + random() * 1.8,
      twinkle: random() * Math.PI * 2,
      warm: random() < 0.22,
    });
  }
  return stars;
}

/** Nebula lembut: gumpalan warna besar yang digambar sekali per frame. */
export function buildNebulae(random, width, height) {
  const palette = ['#1b2a6b', '#4b1e5e', '#0d3b4c', '#5e2a1e'];
  const nebulae = [];
  for (let i = 0; i < 9; i++) {
    nebulae.push({
      x: random() * width,
      y: random() * height,
      r: 260 + random() * 320,
      color: palette[i % palette.length],
    });
  }
  return nebulae;
}
