// Real OpenStreetMap TB Simatupang corridor (Lebak Bulus -> Pasar Rebo)
// with all 10 motorcycles + 3 heavy vehicles (dozer, excavator, mobil box),
// 4 real 3D shortcut branches, potholes, speed bumps, excavations, and 8 rare collectibles (TEMUAN).

import { OSM_SIMATUPANG } from './osm-simatupang-data.js';

export const BIKES = [
  {
    id: 'supra-fit', name: 'Adnoh Arpus Tif', desc: 'Motor bapak. Irit, bandel, warisan. (4 Gigi)',
    menuImg: 'aset/menu-supra-fit.webp', cockpitImg: 'aset/kokpit-supra-fit.webp', engineCue: 'mesin_bebek', hornCue: 'klakson_matic', gears: 4,
    topSpeedMs: 17.5, topSpeedKmh: 63, accel: 4.2, handling: 4.7, brake: 8.5, lebar: 0.34, panjang: 0.95, tahan: 0.75, eyeH: 1.57,
    stats: { speed: 6, accel: 5, agile: 8, dur: 8 }
  },
  {
    id: 'spacy', name: 'Adnoh Ycaps', desc: 'Sein kiri belok kanan, siapa takut. (CVT lincah)',
    menuImg: 'aset/menu-spacy.webp', cockpitImg: 'aset/kokpit-spacy.webp', engineCue: 'mesin_matic', hornCue: 'klakson_matic', gears: 0,
    topSpeedMs: 17.2, topSpeedKmh: 62, accel: 4.5, handling: 4.6, brake: 8.2, lebar: 0.35, panjang: 0.95, tahan: 0.8, eyeH: 1.57,
    stats: { speed: 5, accel: 7, agile: 9, dur: 8 }
  },
  {
    id: 'beat', name: 'Adnoh Taeb', desc: 'Motor sejuta umat. Celah sekecil apa pun masuk. (CVT)',
    menuImg: 'aset/menu-beat.webp', cockpitImg: 'aset/kokpit-beat.webp', engineCue: 'mesin_matic', hornCue: 'klakson_matic', gears: 0,
    topSpeedMs: 17.6, topSpeedKmh: 63, accel: 4.7, handling: 5.0, brake: 8.4, lebar: 0.33, panjang: 0.95, tahan: 0.55, eyeH: 1.57,
    stats: { speed: 6, accel: 7, agile: 10, dur: 6 }
  },
  {
    id: 'scoopy', name: 'Adnoh Ypoocs', desc: 'Imut di foto, galak di jalan. (CVT)',
    menuImg: 'aset/menu-scoopy.webp', cockpitImg: 'aset/kokpit-scoopy.webp', engineCue: 'mesin_matic', hornCue: 'klakson_matic', gears: 0,
    topSpeedMs: 17.0, topSpeedKmh: 61, accel: 4.6, handling: 4.9, brake: 8.3, lebar: 0.34, panjang: 0.95, tahan: 0.6, eyeH: 1.57,
    stats: { speed: 5, accel: 7, agile: 9, dur: 6 }
  },
  {
    id: 'vespa', name: 'Apsev Tnirps', desc: 'Santai aja, yang penting senja. (CVT)',
    menuImg: 'aset/menu-vespa.webp', cockpitImg: 'aset/kokpit-vespa.webp', engineCue: 'mesin_matic', hornCue: 'klakson_matic', gears: 0,
    topSpeedMs: 18.2, topSpeedKmh: 66, accel: 4.5, handling: 4.4, brake: 8.8, lebar: 0.36, panjang: 0.95, tahan: 0.7, eyeH: 1.57,
    stats: { speed: 6, accel: 6, agile: 8, dur: 7 }
  },
  {
    id: 'nmax', name: 'Ahamay XAMN', desc: 'Lebar, empuk, nyelipnya pakai doa. (CVT)',
    menuImg: 'aset/menu-nmax.webp', cockpitImg: 'aset/kokpit-nmax.webp', engineCue: 'mesin_matic', hornCue: 'klakson_keras', gears: 0,
    topSpeedMs: 20.0, topSpeedKmh: 72, accel: 5.0, handling: 4.1, brake: 9.2, lebar: 0.40, panjang: 0.95, tahan: 0.9, eyeH: 1.60,
    stats: { speed: 8, accel: 7, agile: 6, dur: 9 }
  },
  {
    id: 'klx', name: 'Ikasawak XLK 150', desc: 'Trotoar, galian, polisi tidur: mainannya. (5 Gigi)',
    menuImg: 'aset/menu-klx.webp', cockpitImg: 'aset/kokpit-klx.webp', engineCue: 'mesin_trail', hornCue: 'klakson_matic', gears: 5,
    topSpeedMs: 18.0, topSpeedKmh: 65, accel: 5.2, handling: 4.8, brake: 8.0, lebar: 0.37, panjang: 0.95, tahan: 0.95, eyeH: 1.72, potholeImmune: true,
    stats: { speed: 6, accel: 8, agile: 9, dur: 10 }
  },
  {
    id: 'rxking', name: 'Ahamay Gnik-XR', desc: 'Trentenggg! 2-tak, satu RW kebangun. (5 Gigi)',
    menuImg: 'aset/menu-rxking.webp', cockpitImg: 'aset/kokpit-rxking.webp', engineCue: 'mesin_2tak', hornCue: 'klakson_matic', gears: 5,
    topSpeedMs: 21.0, topSpeedKmh: 76, accel: 6.2, handling: 4.4, brake: 7.4, lebar: 0.35, panjang: 0.95, tahan: 0.65, eyeH: 1.60,
    stats: { speed: 8, accel: 9, agile: 8, dur: 6 }
  },
  {
    id: 'ninja', name: 'Ikasawak Ajnin 250R', desc: 'Ganteng dulu, urusan macet belakangan. (6 Gigi)',
    menuImg: 'aset/menu-ninja.webp', cockpitImg: 'aset/kokpit-ninja.webp', engineCue: 'mesin_250', hornCue: 'klakson_keras', gears: 6,
    topSpeedMs: 22.0, topSpeedKmh: 79, accel: 5.6, handling: 4.2, brake: 9.4, lebar: 0.37, panjang: 0.95, tahan: 0.6, eyeH: 1.49,
    stats: { speed: 9, accel: 9, agile: 6, dur: 6 }
  },
  {
    id: 'ducati', name: 'Itacud Elaginap V4', desc: 'Kenceng banget, sampai mentok bemper Aznava. (6 Gigi)',
    menuImg: 'aset/menu-ducati.webp', cockpitImg: 'aset/kokpit-ducati.webp', engineCue: 'mesin_v4', hornCue: 'klakson_keras', gears: 6,
    topSpeedMs: 25.0, topSpeedKmh: 90, accel: 7.2, handling: 3.9, brake: 10.5, lebar: 0.39, panjang: 0.95, tahan: 0.5, eyeH: 1.45,
    stats: { speed: 10, accel: 10, agile: 5, dur: 5 }
  },
  {
    id: 'dozer', name: 'Dozer', desc: 'Macet? Tinggal didorong ke pinggir! (3D Alat Berat)',
    menuImg: 'aset/menu-dozer.webp', cockpitImg: 'aset/naik-kabin-dozer.webp',
    binPath: 'aset/naik-dozer.bin', binTex: 'aset/naik-dozer.webp',
    engineCue: 'mesin_alat', hornCue: 'klakson_truk', gears: 3, heavy: 'dozer', canPush: true,
    topSpeedMs: 8.8, topSpeedKmh: 32, accel: 2.7, handling: 1.9, brake: 6.5, lebar: 1.2, panjang: 2.35, tahan: 1.0,
    stats: { speed: 3, accel: 4, agile: 3, dur: 10 }
  },
  {
    id: 'excavator', name: 'Excavator', desc: 'Klakson = ayun bucket sapu mobil! Kebal macet. (3D Alat Berat)',
    menuImg: 'aset/menu-excavator.webp', cockpitImg: 'aset/naik-kabin-excavator.webp',
    binPath: 'aset/naik-excavator.bin', binTex: 'aset/naik-excavator.webp',
    engineCue: 'mesin_alat', hornCue: 'klakson_truk', gears: 3, heavy: 'excavator', canPush: true,
    topSpeedMs: 8.4, topSpeedKmh: 30, accel: 2.5, handling: 1.9, brake: 6.2, lebar: 1.2, panjang: 2.45, tahan: 1.0,
    stats: { speed: 3, accel: 4, agile: 3, dur: 10 }
  },
  {
    id: 'box-insyntive', name: 'Mobil Box Insyntive', desc: 'Klakson = minta jalan sampai 34m! (3D Diesel 5 Gigi)',
    menuImg: 'aset/menu-box-insyntive.webp', cockpitImg: 'aset/naik-kabin-box.webp',
    binPath: 'aset/naik-box.bin', binTex: 'aset/naik-box-insyntive.webp',
    engineCue: 'mesin_diesel', hornCue: 'klakson_insyn', gears: 5, heavy: 'box', canPush: false,
    topSpeedMs: 15.0, topSpeedKmh: 54, accel: 3.5, handling: 2.8, brake: 8.4, lebar: 0.86, panjang: 2.08, tahan: 0.8,
    stats: { speed: 5, accel: 5, agile: 4, dur: 9 }
  },
  {
    id: 'box-kokodes', name: 'Mobil Box Kokodes', desc: 'Truk box edisi Kokodes (klakson ayam!). (3D Diesel 5 Gigi)',
    menuImg: 'aset/menu-box-kokodes.webp', cockpitImg: 'aset/naik-kabin-box.webp',
    binPath: 'aset/naik-box.bin', binTex: 'aset/naik-box-kokodes.webp',
    engineCue: 'mesin_diesel', hornCue: 'klakson_kokok', gears: 5, heavy: 'box', canPush: false,
    topSpeedMs: 14.6, topSpeedKmh: 53, accel: 3.3, handling: 2.5, brake: 8.0, lebar: 0.86, panjang: 2.08, tahan: 0.9,
    stats: { speed: 5, accel: 4, agile: 3, dur: 10 }
  },
  {
    id: 'box-mmbguy', name: 'Mobil Box MMBGuy', desc: 'Truk box paling kencang MMBGuy. (3D Diesel 5 Gigi)',
    menuImg: 'aset/menu-box-mmbguy.webp', cockpitImg: 'aset/naik-kabin-box.webp',
    binPath: 'aset/naik-box.bin', binTex: 'aset/naik-box-mmbguy.webp',
    engineCue: 'mesin_diesel', hornCue: 'klakson_kotak', gears: 5, heavy: 'box', canPush: false,
    topSpeedMs: 15.4, topSpeedKmh: 55, accel: 3.7, handling: 2.5, brake: 8.2, lebar: 0.86, panjang: 2.08, tahan: 0.7,
    stats: { speed: 6, accel: 6, agile: 3, dur: 8 }
  }
];

const totalGameM = OSM_SIMATUPANG.gameLengthM;
const finishS = Math.max(1800, totalGameM - 80);

const osmWidthPoints = OSM_SIMATUPANG.centerline
  .filter((_, idx) => idx % 4 === 0 || idx === OSM_SIMATUPANG.centerline.length - 1)
  .map((pt) => [
    Math.round(pt.realM * OSM_SIMATUPANG.scale),
    pt.lanes >= 3 ? 11.2 : 8.2
  ]);

export const SIMATUPANG_ROUTE = {
  id: 'simatupang',
  name: 'Jl. TB Simatupang (OpenStreetMap)',
  attribution: OSM_SIMATUPANG.attribution,
  realLengthKm: OSM_SIMATUPANG.realLengthKm,
  finishS,
  endS: totalGameM,
  polyline: OSM_SIMATUPANG.centerline,
  elevation: [
    [0, 0],
    [Math.round(finishS * 0.30), 0],
    [Math.round(finishS * 0.34), 5.6],
    [Math.round(finishS * 0.37), 5.6],
    [Math.round(finishS * 0.41), 0],
    [Math.round(finishS * 0.72), 0],
    [Math.round(finishS * 0.76), 6.2],
    [Math.round(finishS * 0.79), 6.2],
    [Math.round(finishS * 0.83), 0],
    [Math.round(finishS * 0.89), 0],
    [Math.round(finishS * 0.91), 1.1],
    [Math.round(finishS * 0.93), 1.1],
    [Math.round(finishS * 0.95), 0],
    [totalGameM, 0]
  ],
  width: osmWidthPoints,
  sidewalk: [
    [0, 2.4],
    [Math.round(finishS * 0.29), 2.4],
    [Math.round(finishS * 0.30), 0],
    [Math.round(finishS * 0.41), 0],
    [Math.round(finishS * 0.42), 2.0],
    [Math.round(finishS * 0.71), 2.0],
    [Math.round(finishS * 0.72), 0],
    [Math.round(finishS * 0.83), 0],
    [Math.round(finishS * 0.84), 2.0],
    [totalGameM, 2.0]
  ],
  landmarks: [
    { s: 0, name: 'Lebak Bulus', km: 0.0 },
    { s: Math.round(finishS * 0.08), name: 'Kartini', km: 0.7 },
    { s: Math.round(finishS * 0.17), name: 'Fatmawati', km: 1.4 },
    { s: Math.round(finishS * 0.24), name: 'Citos', km: 2.0 },
    { s: Math.round(finishS * 0.34), name: 'Flyover Antasari', km: 2.8 },
    { s: Math.round(finishS * 0.44), name: 'Ratu Prabu / 165', km: 3.6 },
    { s: Math.round(finishS * 0.52), name: 'Ampera', km: 4.3 },
    { s: Math.round(finishS * 0.61), name: 'Ragunan', km: 5.0 },
    { s: Math.round(finishS * 0.68), name: 'Jati Padang', km: 5.6 },
    { s: Math.round(finishS * 0.76), name: 'Flyover Tanjung Barat', km: 6.3 },
    { s: Math.round(finishS * 0.85), name: 'Lenteng Agung', km: 7.0 },
    { s: Math.round(finishS * 0.91), name: 'Kali Ciliwung', km: 7.5 },
    { s: Math.round(finishS * 0.96), name: 'Gedong', km: 7.9 },
    { s: finishS, name: 'Pasar Rebo', km: OSM_SIMATUPANG.realLengthKm }
  ],
  signals: OSM_SIMATUPANG.signals.map((sig, idx) => ({
    ...sig,
    name: idx === 0 ? 'Lampu Fatmawati' : idx === 1 ? 'Lampu Ampera' : 'Lampu Ragunan'
  })),
  rightStructures: [
    [0, Math.round(finishS * 0.29), 'elevated_toll'],
    [Math.round(finishS * 0.42), Math.round(finishS * 0.71), 'elevated_toll']
  ],
  // Road hazards: potholes (LUBANG), speed bumps (KEJUT), and excavation works (GALIAN)
  potholes: [
    { s: Math.round(finishS * 0.11), xFrac: 0.28, r: 1.2 },
    { s: Math.round(finishS * 0.27), xFrac: 0.62, r: 1.3 },
    { s: Math.round(finishS * 0.47), xFrac: 0.35, r: 1.25 },
    { s: Math.round(finishS * 0.64), xFrac: 0.72, r: 1.3 },
    { s: Math.round(finishS * 0.87), xFrac: 0.42, r: 1.2 }
  ],
  speedBumps: [
    Math.round(finishS * 0.16),
    Math.round(finishS * 0.54),
    Math.round(finishS * 0.66),
    Math.round(finishS * 0.95)
  ],
  excavations: [
    { s: Math.round(finishS * 0.43), len: 28, side: 'left' }
  ],
  // 8 rare collectibles (TEMUAN, +150 pts each!) across main road & shortcut branches
  collectibles: [
    { id: 'mural', route: 'utama', s: Math.round(finishS * 0.06), x: 1.0, r: 4.0, name: 'Mural "Sabar Ya"' },
    { id: 'silver', route: 'utama', s: Math.round(finishS * 0.175), x: 1.2, r: 3.5, name: 'Manusia Silver' },
    { id: 'esteh', route: 'utama', s: Math.round(finishS * 0.65), x: 1.1, r: 3.5, name: 'Es Teh Jumbo 3000' },
    { id: 'starling', route: 'citos', frac: 0.42, x: -1.0, r: 3.0, name: 'Starling Kopi Keliling' },
    { id: 'bakso', route: 'citos', frac: 0.72, x: 1.0, r: 3.0, name: 'Bakso Gerobak' },
    { id: 'ayam', route: 'hajidul', frac: 0.35, x: 0.4, r: 2.5, name: 'Ayam Kampung' },
    { id: 'gitaris', route: 'hajidul', frac: 0.68, x: -0.6, r: 2.5, name: 'Gitaris Gang' },
    { id: 'tahubulat', route: 'kolong', frac: 0.32, x: 0.8, r: 3.2, name: 'Mobil Tahu Bulat' }
  ],
  branches: [
    {
      id: 'citos',
      promptStartS: Math.round(finishS * 0.18),
      branchAtS: Math.round(finishS * 0.22),
      rejoinAtS: Math.round(finishS * 0.30),
      width: 4.6,
      surface: 'aspal',
      leftTitle: 'Belakang Citos',
      leftDesc: 'Jl. Pendidikan, sepi',
      straightTitle: 'Depan Citos',
      straightDesc: 'Macet, tapi lurus',
      waypoints: [
        [0.220, 1.2], [0.226, -4], [0.232, -24], [0.245, -42],
        [0.275, -42], [0.288, -24], [0.295, -4], [0.300, 1.2]
      ]
    },
    {
      id: 'hajidul',
      promptStartS: Math.round(finishS * 0.45),
      branchAtS: Math.round(finishS * 0.49),
      rejoinAtS: Math.round(finishS * 0.57),
      width: 2.9,
      surface: 'gang',
      leftTitle: 'Gang Haji Dul',
      leftDesc: 'Sempit, bebas lampu merah',
      straightTitle: 'Lampu Ampera',
      straightDesc: 'Lebar, tapi ngantre',
      waypoints: [
        [0.490, 1.0], [0.495, -4], [0.502, -22], [0.520, -30],
        [0.545, -26], [0.558, -18], [0.565, -4], [0.570, 1.0]
      ]
    },
    {
      id: 'kolong',
      promptStartS: Math.round(finishS * 0.68),
      branchAtS: Math.round(finishS * 0.715),
      rejoinAtS: Math.round(finishS * 0.835),
      width: 5.4,
      surface: 'aspal',
      leftTitle: 'Kolong Flyover',
      leftDesc: 'Awas kereta KRL lewat!',
      straightTitle: 'Flyover',
      straightDesc: 'Nanjak, macet di atas',
      waypoints: [
        [0.715, 1.2], [0.725, -4], [0.745, -10.5], [0.805, -10.5],
        [0.825, -4], [0.835, 1.2]
      ]
    },
    {
      id: 'nangka',
      promptStartS: Math.round(finishS * 0.825),
      branchAtS: Math.round(finishS * 0.855),
      rejoinAtS: Math.round(finishS * 0.915),
      width: 3.4,
      surface: 'gang',
      leftTitle: 'Jalan Nangka',
      leftDesc: 'Masuk kampung Muara',
      straightTitle: 'Jl. Utama',
      straightDesc: 'Macet sampai Ciliwung',
      waypoints: [
        [0.855, 1.0], [0.862, -5], [0.870, -24], [0.885, -34],
        [0.900, -24], [0.908, -5], [0.915, 1.0]
      ]
    }
  ]
};
