// Nusantara-I — konfigurasi dunia: sistem Kepulauan, planet bernama pulau Indonesia.
// Setiap planet punya posisi tetap di peta, warna, resource utama, dan catatan katalog.
// Jarak antar planet (dalam satuan peta) menentukan biaya bahan bakar perjalanan.
export const WORLD_WIDTH = 4200;
export const WORLD_HEIGHT = 2800;
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

export const FUEL_MAX_BASE = 100;
export const FUEL_THRUST_COST = 0.055;
export const FUEL_AUTOPILOT_COST = 0.045;
export const REFUEL_RATE_NIKEL_PER_20 = 1;
export const MINE_RANGE = 170;
export const DOCK_RANGE = 210;
export const SCAN_RANGE = 900;

export const RESOURCE_NAMES = ['Nikel', 'Timah', 'Emas', 'Rempah', 'Kristal'];
export const RESOURCE_COLORS = {
  Nikel: '#c8ccd4',
  Timah: '#9fb4c7',
  Emas: '#f2c14e',
  Rempah: '#e2725b',
  Kristal: '#7fe3d0',
};

export const PLANETS = [
  {
    id: 'jawa', name: 'Jawa', x: 2100, y: 1400, radius: 92, color: '#2e7d6b',
    band: '#f2c14e', resource: 'Nikel', yieldPerSecond: 0,
    blurb: 'Pangkalan Nusantara-I. Isi bahan bakar dan pasang upgrade di sini.',
    home: true,
  },
  {
    id: 'sumatra', name: 'Sumatra', x: 1250, y: 800, radius: 74, color: '#4d7c4f',
    band: '#8fce6e', resource: 'Nikel', yieldPerSecond: 3.2,
    blurb: 'Hutan hujan raksasa menutupi tambang nikel terbuka di khatulistiwa.',
  },
  {
    id: 'borneo', name: 'Borneo', x: 3050, y: 700, radius: 84, color: '#b0763a',
    band: '#e8b25a', resource: 'Timah', yieldPerSecond: 2.6,
    blurb: 'Kawah timah berkilau di bawah kabut oranye. Rover menemukan urat kaya.',
  },
  {
    id: 'bali', name: 'Bali', x: 1650, y: 2150, radius: 46, color: '#3fa7a0',
    band: '#f2e3c6', resource: 'Rempah', yieldPerSecond: 2.2,
    blurb: 'Pulau kecil beraroma cengkih dan pala; rempah tumbuh di lereng vulkanik.',
  },
  {
    id: 'sulawesi', name: 'Sulawesi', x: 3400, y: 1650, radius: 62, color: '#7a5fb0',
    band: '#b79df2', resource: 'Kristal', yieldPerSecond: 2.0,
    blurb: 'Teluk berbentuk huruf K menyembunyikan kristal yang bernyanyi saat dipindai.',
  },
  {
    id: 'papua', name: 'Papua', x: 3850, y: 2350, radius: 96, color: '#c2502e',
    band: '#f2c14e', resource: 'Emas', yieldPerSecond: 3.0,
    blurb: 'Pegunungan emas di ujung timur. Anomali Purba berdenyut di orbitnya.',
    anomaly: true,
  },
];

export const ASTEROIDS = [
  { id: 'banda', name: 'Anomali Laut Banda', x: 900, y: 1900, radius: 26, color: '#2a6f8f', band: '#7fe3d0', resource: 'Kristal', yieldPerSecond: 1.6, anomaly: true,
    blurb: 'Pusaran cahaya biru yang memutar kompas. Bukan bintang, bukan planet.' },
  { id: 'karang', name: 'Sabuk Karang', x: 2600, y: 1250, radius: 30, color: '#8a6d4b', band: '#f2c14e', resource: 'Emas', yieldPerSecond: 1.4,
    blurb: 'Pecahan karang angkasa kaya emas, sisa tabrakan purba.' },
];

export const UPGRADES = [
  { id: 'tank', name: 'Tangki Besar', desc: 'Bahan bakar maks +60', cost: { Nikel: 15 }, apply: 'tank' },
  { id: 'engine', name: 'Mesin Mk II', desc: 'Daya dorong +60%, hemat bahan bakar', cost: { Nikel: 20, Timah: 10 }, apply: 'engine' },
  { id: 'drill', name: 'Bor Mk II', desc: 'Kecepatan mining 2x lipat', cost: { Timah: 15, Emas: 5 }, apply: 'drill' },
  { id: 'cargo', name: 'Kargo Rempah', desc: 'Bonus +25% semua hasil mining', cost: { Rempah: 10, Kristal: 5 }, apply: 'cargo' },
];

export const MISSIONS = [
  { id: 'm1', name: 'Jelajah Pertama', desc: 'Kunjungi Sumatra untuk pertama kali', target: 'visit:sumatra' },
  { id: 'm2', name: 'Penambang Nikel', desc: 'Kumpulkan total 25 Nikel', target: 'collect:Nikel:25' },
  { id: 'm3', name: 'Empat Pulau', desc: 'Kunjungi 4 planet berbeda', target: 'visitCount:4' },
  { id: 'm4', name: 'Anomali Purba', desc: 'Temukan Anomali di orbit Papua', target: 'visit:papua' },
  { id: 'm5', name: 'Armada Nusantara', desc: 'Pasang 3 upgrade di Pangkalan Jawa', target: 'upgrades:3' },
];

export const MISSION_REWARD = { Nikel: 10, Timah: 6, Emas: 4 };

export const SHIP_NAME = 'Nusantara-I';
export const SYSTEM_NAME = 'Sistem Kepulauan';
export const START_FUEL = 100;
export const STEP = 1 / 60;
