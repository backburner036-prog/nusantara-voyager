// Staging screenshot: ?shot=cover|mining|catalog|late menyiapkan state permainan
// yang sama seperti dimainkan sungguhan, lalu melukisnya dan menandai window.__shotReady.
// Dipakai maker untuk mengambil 4 screenshot progresi yang berbeda.
import { addLog, addResource, discoverBody, findBody } from './state.js';

function seedLog(state, lines) {
  for (const line of lines) addLog(state, line);
}

/** Siapkan state awal: kapal di orbit Jawa, HUD lengkap, log berisi. */
export function stageCover(state) {
  state.screen = 'play';
  state.ship.x = 2100;
  state.ship.y = 1220;
  state.ship.angle = -Math.PI / 2;
  state.fuel = 82;
  addResource(state, 'Nikel', 12);
  addResource(state, 'Timah', 4);
  discoverBody(state, findBody('sumatra'));
  seedLog(state, [
    'Berangkat dari Pangkalan Jawa — Sistem Kepulauan menanti.',
    'Pindai: Sumatra 640 unit jauhnya — kaya Nikel.',
  ]);
}

/** State mining: kapal menambang Timah di Borneo, resource sudah naik. */
export function stageMining(state) {
  state.screen = 'play';
  state.ship.x = 3050;
  state.ship.y = 820;
  state.ship.angle = Math.PI / 2;
  state.ship.mining = 'borneo';
  state.ship.mineProgress = 0.6;
  state.fuel = 64;
  addResource(state, 'Nikel', 28);
  addResource(state, 'Timah', 11);
  addResource(state, 'Emas', 2);
  discoverBody(state, findBody('sumatra'));
  discoverBody(state, findBody('borneo'));
  discoverBody(state, findBody('karang'));
  seedLog(state, [
    'Mulai menambang Timah di Borneo.',
    'MISI SELESAI: Penambang Nikel — hadiah 10 Nikel, 6 Timah, 4 Emas.',
  ]);
  state.missionsDone.add('m1');
  state.missionsDone.add('m2');
}

/** State katalog: panel katalog terbuka, 4 planet ditemukan, 2 misi selesai. */
export function stageCatalog(state) {
  state.screen = 'play';
  state.ship.x = 2400;
  state.ship.y = 1500;
  state.ship.angle = 0;
  state.fuel = 71;
  addResource(state, 'Nikel', 34);
  addResource(state, 'Timah', 18);
  addResource(state, 'Emas', 7);
  addResource(state, 'Rempah', 12);
  discoverBody(state, findBody('sumatra'));
  discoverBody(state, findBody('borneo'));
  discoverBody(state, findBody('bali'));
  discoverBody(state, findBody('sulawesi'));
  discoverBody(state, findBody('karang'));
  seedLog(state, [
    'MISI SELESAI: Empat Pulau — hadiah 10 Nikel, 6 Timah, 4 Emas.',
    'Pindai: Sulawesi 480 unit jauhnya — kaya Kristal.',
  ]);
  state.missionsDone.add('m1');
  state.missionsDone.add('m2');
  state.missionsDone.add('m3');
}

/** State late-game: kapal upgrade penuh di orbit Papua, resource besar, anomali ditemukan. */
export function stageLate(state) {
  state.screen = 'play';
  state.ship.x = 3650;
  state.ship.y = 2250;
  state.ship.angle = -Math.PI / 3;
  state.fuelMax = 160;
  state.fuel = 148;
  state.upgradesOwned.add('tank');
  state.upgradesOwned.add('engine');
  state.upgradesOwned.add('drill');
  state.upgradesOwned.add('cargo');
  addResource(state, 'Nikel', 86);
  addResource(state, 'Timah', 64);
  addResource(state, 'Emas', 41);
  addResource(state, 'Rempah', 29);
  addResource(state, 'Kristal', 22);
  for (const body of ['sumatra', 'borneo', 'bali', 'sulawesi', 'papua', 'banda', 'karang']) {
    discoverBody(state, findBody(body));
  }
  seedLog(state, [
    'Upgrade terpasang: Kargo Rempah di Pangkalan Jawa.',
    'Upgrade terpasang: Bor Mk II di Pangkalan Jawa.',
    'MISI SELESAI: Anomali Purba — hadiah 10 Nikel, 6 Timah, 4 Emas.',
    'MISI SELESAI: Armada Nusantara — hadiah 10 Nikel, 6 Timah, 4 Emas.',
  ]);
  state.missionsDone.add('m1');
  state.missionsDone.add('m2');
  state.missionsDone.add('m3');
  state.missionsDone.add('m4');
  state.missionsDone.add('m5');
}

export const STAGES = { cover: stageCover, mining: stageMining, catalog: stageCatalog, late: stageLate };
