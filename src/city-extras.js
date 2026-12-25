// Verified per-city gameplay & environment extras extracted directly from captured game.js
// (t6=simatupang, a6=kopo, n6=surabaya, l6=medan)

export const CITY_EXTRAS = {
  simatupang: {
    skyFile: 'langit.webp',
    fogColor: '#bba5a3',
    tilangLabel: 'Masuk tol',
    hasRiver: true,
    riverS: 2175,
    flyoverRanges: [[763, 979], [1787, 2000]],
    rightStructures: [[0, 740, 'elevated_toll'], [1000, 1755, 'elevated_toll']],
    extraLanes: [
      { i: 2, a: 0, b: 96, akhir: 'tol' },
      { i: 2, a: 548, b: 736, akhir: 'tol' },
      { i: 2, a: 1207, b: 1311, akhir: 'kanan' },
      { i: 2, a: 1441, b: 1485, akhir: 'kanan' },
      { i: 2, a: 1756, b: 1779, akhir: 'tol' },
      { i: 2, a: 2292, b: 2540, akhir: 'lurus' }
    ],
    speedZones: [[775, 965, 3.0], [1800, 1990, 3.0], [2200, 1e9, 2.6]],
    potholes: [
      [68, 5.2], [188, 1.4], [246, 4.6], [318, 5.9], [486, 2.2], [590, 4.1],
      [668, 7.4], [1078, 5.4], [1146, 2.0], [1250, 4.4], [1388, 5.6], [1560, 1.7],
      [1634, 4.9], [1712, 2.4], [2030, 5.3], [2100, 1.5], [2244, 4.7], [2288, 1.6]
    ],
    speedBumps: [408, 1288, 1462, 2300],
    excavations: [{ s: 1016, len: 44, side: 'left' }],
    damagedZones: [],
    ignoreSignalIds: [],
    branchStyles: { citos: 'jalan', hajidul: 'gang', kolong: 'kolong', nangka: 'gang' },
    branchRailways: { kolong: { relMainS: 1895, crossFrac: 0.51 } },
    mainRailwayPalang: null
  },

  kopo: {
    skyFile: 'langit-kopo.webp',
    fogColor: '#7c7982',
    tilangLabel: 'Masuk tol',
    hasRiver: false,
    flyoverRanges: [],
    rightStructures: [],
    extraLanes: [{ i: 2, a: 553, b: 605, akhir: 'kanan' }],
    speedZones: [[318, 430, 1.7], [960, 1120, 1.6], [1640, 1742, 1.7], [1862, 1958, 3.2], [2128, 2270, 2.7]],
    potholes: [
      [70, 5], [126, 1.6], [246, 4.6], [326, 5.6], [362, 1.8], [404, 4.2],
      [510, 2], [668, 5.4], [742, 1.7], [812, 5.6], [908, 4.8], [992, 1.9],
      [1040, 5.2], [1086, 4.4], [1322, 5.3], [1416, 1.6], [1508, 4.8], [1590, 2.1],
      [1676, 5.5], [1792, 4.6], [1972, 1.7], [2004, 5.1], [2044, 4], [2166, 2.2],
      [2238, 5], [2306, 1.8]
    ],
    speedBumps: [168, 1250, 1724, 2316],
    excavations: [{ s: 826, len: 40, side: 'left' }],
    damagedZones: [],
    ignoreSignalIds: [],
    branchStyles: { parasdi: 'gang', cirangrang: 'jalan', sukamenak: 'jalan', katapang: 'sawah' },
    branchRailways: {},
    mainRailwayPalang: null
  },

  surabaya: {
    skyFile: 'langit-surabaya.webp',
    fogColor: '#7b605e',
    tilangLabel: 'Naik layang',
    hasRiver: false,
    flyoverRanges: [],
    rightStructures: [],
    extraLanes: [
      { i: 2, a: 0, b: 738, akhir: 'kanan' },
      { i: 2, a: 1184, b: 1215, akhir: 'kanan' },
      { i: 2, a: 1258, b: 1359, akhir: 'kanan' },
      { i: 2, a: 1390, b: 1826, akhir: 'kanan' },
      { i: 2, a: 2220, b: 2540, akhir: 'lurus' }
    ],
    speedZones: [[336, 440, 1.8], [646, 742, 1.9], [770, 900, 1.8], [1772, 1850, 1.9], [1880, 2190, 2.3], [2220, 1e9, 2.5]],
    potholes: [
      [132, 1.6], [288, 7.4], [402, 4.9], [476, 1.9], [560, 5.4], [690, 4.8],
      [808, 5.1], [878, 1.7], [920, 4.9], [1004, 1.8], [1120, 5.2], [1300, 8.6],
      [1500, 5], [1660, 4.4], [1744, 7.6], [1926, 1.9], [2020, 4.9], [2110, 2.2]
    ],
    speedBumps: [182, 826, 1206, 1350, 2302],
    excavations: [{ s: 1606, len: 28, side: 'left' }],
    damagedZones: [],
    // Margorejo has tengah:true in game.js (boulevard center only, NOT frontage lane!)
    ignoreSignalIds: ['margorejo'],
    branchStyles: { jetis: 'jalan', sawunggaling: 'jalan', ciliwung: 'jalan', kaliasin: 'gang' },
    branchRailways: {},
    mainRailwayPalang: { s: 838, rel: 846, b: 852, picu: 772 }
  },

  medan: {
    skyFile: 'langit-medan.webp',
    fogColor: '#7e7470',
    tilangLabel: 'Masuk tol',
    hasRiver: false,
    flyoverRanges: [],
    rightStructures: [],
    extraLanes: [
      { i: 2, a: 0, b: 251, akhir: 'kanan' },
      { i: 2, a: 270, b: 747, akhir: 'kanan' },
      { i: 2, a: 1036, b: 1123, akhir: 'kanan' },
      { i: 2, a: 1588, b: 1871, akhir: 'kanan' }
    ],
    speedZones: [[1200, 1560, 2.5], [1868, 1908, 1.4], [2500, 1e9, 2.5]],
    potholes: [
      [286, 4.2], [331, 7.6], [352, 1.8], [612, 5.1], [668, 8.2], [708, 2.1],
      [806, 2.2], [838, 6.2], [884, 3.9], [962, 1.7], [1002, 5.6], [1056, 7.7],
      [1100, 3.7], [1149.4, 3.8, 1.5], [1154, 7.2, 2], [1159.5, 1.5, 1.5], [1166, 5, 2],
      [1173, 2.3, 1.5], [1180, 6.4, 1.5], [1189, 3.7], [1226, 1.6], [1270, 6.1],
      [1316, 3.9, 1.5], [1602, 5.2], [1636, 9.2], [1684, 1.8, 1.5], [1716, 7.3],
      [1744, 4.4, 1.5], [1782, 2], [1806, 6.9, 1.5], [1828, 3.7], [1846, 8.1, 1.5],
      [1858, 1.7, 1.5], [1870, 3.8, 1.5], [1874, 7.4, 2], [1877.5, 1.6, 1.5],
      [1880.5, 5.4, 2], [1884, 9, 1.5], [1886.5, 2.8, 2], [1890, 6.8, 1.5],
      [1893, 1.3, 1.5], [1895, 4.6, 2], [1899, 8.4, 1.5], [1903, 2.4, 1.5],
      [1912, 5.9, 1.5], [1926, 2, 1.5], [1938, 5.1], [1952, 1.6, 1.5], [1964, 6.2],
      [1976, 3.8, 1.5], [2040, 1.8, 1.5], [2058, 5.6], [2072, 3.7, 1.5], [2090, 6.7],
      [2146, 1.9, 1.5], [2164, 5.2, 1.5], [2176, 3.6], [2188, 6.3, 1.5], [2200, 1.6],
      [2212, 4.9, 1.5], [2226, 6.7, 1.5], [2240, 2.4], [2262, 5.3, 1.5], [2296, 3.8],
      [2318, 6.4, 1.5], [2336, 1.7], [2356, 4.8, 1.5], [2378, 2, 1.5], [2394, 6.2],
      [2412, 3.9, 1.5], [2440, 5.4], [2478, 2.2, 2], [2488, 5.6, 1.5], [2498, 3.7],
      [2510, 6.6, 1.5], [2526, 1.8, 1.5], [2542, 4.8, 2], [2553, 2.1], [2700, 5.4],
      [2746, 2.1], [2822, 5.9]
    ],
    speedBumps: [228, 1102, 1610, 2600],
    excavations: [{ s: 2104, len: 32, side: 'left' }],
    damagedZones: [{ a: 1868, b: 1908 }],
    ignoreSignalIds: [],
    branchStyles: { iskandar: 'jalan', sunggal: 'jalan', mesjid: 'gang', kompos: 'sawah' },
    branchRailways: {},
    mainRailwayPalang: null
  }
};
