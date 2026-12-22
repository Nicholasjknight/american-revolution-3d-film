/**
 * All 10 bespoke regional 3D diorama theaters for The American Revolution (1775–1783) V2.
 * Expanded 160x160 world span with zero visible edge cutoffs, panoramic museum framing,
 * broadside warships, compact land-bound formations, and exact audio-matched narration.
 */

import {
  clamp,
  channelSignedDist,
  fbm2D,
  hill,
  polygonSignedDist,
  smoothstep,
} from "./mathNoise.js";

export const DIORAMA_SIZE = 160; // world units: [-80, +80] on X and Z — zero visible straight edges!

export const SEASON_MOODS = {
  spring_dawn: {
    skyTop: 0x5c85b0,
    skyHorizon: 0xdcd2be,
    fogColor: 0xc8cecf,
    fogNear: 78,
    fogFar: 200,
    sunColor: 0xfff1d4,
    sunIntensity: 2.35,
    sunPos: [-52, 44, -26],
    hemiSky: 0xd0e4f5,
    hemiGround: 0x767054,
    hemiIntensity: 1.10,
    waterDeep: 0x48667d,
    waterShallow: 0x678598,
    exposure: 1.04,
    season: "spring",
    night: 0.0,
    snow: 0.0,
  },
  summer_haze: {
    skyTop: 0x5f85ab,
    skyHorizon: 0xdad0bc,
    fogColor: 0xc4cbcd,
    fogNear: 74,
    fogFar: 195,
    sunColor: 0xffecc6,
    sunIntensity: 2.32,
    sunPos: [-56, 48, -24],
    hemiSky: 0xd0e2f2,
    hemiGround: 0x787054,
    hemiIntensity: 1.08,
    waterDeep: 0x4b677b,
    waterShallow: 0x6b8798,
    exposure: 1.03,
    season: "summer",
    night: 0.0,
    snow: 0.0,
  },
  summer_bright: {
    // Luminous warm sunlit afternoon surpassing claude_long_island_ref.jpg!
    skyTop: 0x658eb8,
    skyHorizon: 0xddd8c6,
    fogColor: 0xcad0cc,
    fogNear: 68,
    fogFar: 158,
    sunColor: 0xfff4d8,
    sunIntensity: 2.48,
    sunPos: [-60, 50, -28],
    hemiSky: 0xd6e8f6,
    hemiGround: 0x7d7858,
    hemiIntensity: 1.14,
    waterDeep: 0x4f6d82,
    waterShallow: 0x708ea1,
    exposure: 1.05,
    season: "summer",
    night: 0.0,
    snow: 0.0,
  },
  winter_dusk: {
    // Crisp blue-silver twilight snow + warm amber lantern contrast — ZERO blowout!
    skyTop: 0x263c58,
    skyHorizon: 0x7489a4,
    fogColor: 0x546982,
    fogNear: 68,
    fogFar: 180,
    sunColor: 0xd8e8fa,
    sunIntensity: 1.48,
    sunPos: [-48, 32, -32],
    hemiSky: 0x8da9c9,
    hemiGround: 0x465568,
    hemiIntensity: 1.02,
    waterDeep: 0x20364a,
    waterShallow: 0x345168,
    exposure: 0.94,
    season: "winter",
    night: 0.22,
    snow: 0.95,
  },
  autumn_gold: {
    skyTop: 0x567da6,
    skyHorizon: 0xe0c8a4,
    fogColor: 0xc8c0ae,
    fogNear: 76,
    fogFar: 196,
    sunColor: 0xffe4b6,
    sunIntensity: 2.38,
    sunPos: [-58, 40, -22],
    hemiSky: 0xd8e4f0,
    hemiGround: 0x846542,
    hemiIntensity: 1.08,
    waterDeep: 0x436278,
    waterShallow: 0x608094,
    exposure: 1.04,
    season: "autumn",
    night: 0.0,
    snow: 0.0,
  },
  winter_valley: {
    skyTop: 0x3e5978,
    skyHorizon: 0xa0b0c2,
    fogColor: 0x8092a6,
    fogNear: 72,
    fogFar: 190,
    sunColor: 0xf8e2c6,
    sunIntensity: 1.62,
    sunPos: [-56, 26, -20],
    hemiSky: 0xa6bdd4,
    hemiGround: 0x555b64,
    hemiIntensity: 1.0,
    waterDeep: 0x2c4458,
    waterShallow: 0x426076,
    exposure: 0.94,
    season: "winter_patchy",
    night: 0.08,
    snow: 0.82,
  },
  atlantic_breeze: {
    skyTop: 0x5384b4,
    skyHorizon: 0xd8dfe4,
    fogColor: 0xc0d0da,
    fogNear: 82,
    fogFar: 215,
    sunColor: 0xfff4da,
    sunIntensity: 2.45,
    sunPos: [-46, 52, -30],
    hemiSky: 0xd8e9f8,
    hemiGround: 0x6a7860,
    hemiIntensity: 1.12,
    waterDeep: 0x41647e,
    waterShallow: 0x648ca4,
    exposure: 1.04,
    season: "summer",
    night: 0.0,
    snow: 0.0,
  },
  piedmont_morning: {
    skyTop: 0x5e86b0,
    skyHorizon: 0xe0d4bc,
    fogColor: 0xcac9bd,
    fogNear: 78,
    fogFar: 205,
    sunColor: 0xffefce,
    sunIntensity: 2.38,
    sunPos: [54, 44, -26],
    hemiSky: 0xd4e6f4,
    hemiGround: 0x826e52,
    hemiIntensity: 1.1,
    waterDeep: 0x4b6a7d,
    waterShallow: 0x6a8999,
    exposure: 1.04,
    season: "piedmont",
    night: 0.0,
    snow: 0.0,
  },
  night_siege: {
    // Crisp luminous moonlight night + blazing tapered Yorktown mortar comets!
    skyTop: 0x0b172c,
    skyHorizon: 0x233856,
    fogColor: 0x182842,
    fogNear: 68,
    fogFar: 185,
    sunColor: 0x9cc0f0,
    sunIntensity: 1.18,
    sunPos: [-44, 48, -24],
    hemiSky: 0x4a6c9c,
    hemiGround: 0x2e2820,
    hemiIntensity: 0.88,
    waterDeep: 0x132842,
    waterShallow: 0x22415f,
    exposure: 1.10,
    season: "night",
    night: 1.0,
    snow: 0.0,
  },
  golden_dawn: {
    skyTop: 0x547eab,
    skyHorizon: 0xf0cc9c,
    fogColor: 0xdac4a6,
    fogNear: 78,
    fogFar: 205,
    sunColor: 0xffdca4,
    sunIntensity: 2.52,
    sunPos: [60, 30, -18],
    hemiSky: 0xd8e6f4,
    hemiGround: 0x826e4e,
    hemiIntensity: 1.12,
    waterDeep: 0x4a6b82,
    waterShallow: 0x6e92a6,
    exposure: 1.05,
    season: "golden",
    night: 0.0,
    snow: 0.0,
  },
};

function coastToElev(sd, baseLand = 0.85, shoreSlope = 3.2) {
  if (sd <= 0) return -clamp(-sd * 0.24, 0, 2.2);
  return smoothstep(0, shoreSlope, sd) * baseLand;
}

// ============================================================================
// 10 BESPOKE REGIONAL HEIGHTFIELDS (EXTENDED TO ±86 FOR ZERO STRAIGHT EDGES!)
// ============================================================================

const SUD_RIVER = [[-30, -86, 3.0], [-27, -30, 2.8], [-25, -4, 2.6], [-28, 26, 2.9], [-34, 86, 3.2]];
const CH1_CHARLES = [[44, -86, 5.5], [40, -18, 6.2], [44, 16, 7.2], [52, 86, 9.0]];
function heightCh1(x, z) {
  const n = fbm2D(x * 0.045 + 1.2, z * 0.045 - 0.8, 4);
  const sd = Math.min(channelSignedDist(x, z, SUD_RIVER), channelSignedDist(x, z, CH1_CHARLES));
  let h = coastToElev(sd, 1.05, 3.0);
  if (sd > 0) {
    const m = smoothstep(0, 5, sd);
    h += (n * 0.65 + 0.35) * m;
    h += hill(x, z, -10, -20, 18, 13, 2.4, 0.25) * m;
    h += hill(x, z, 18, 22, 16, 14, 1.8, -0.3) * m;
    h += hill(x, z, -46, 12, 18, 24, 2.2, 0.1) * m;
  }
  return h;
}

const CHARLESTOWN_POLY = [
  [-26, -16], [-10, -26], [6, -24], [16, -11], [12, 5], [-4, 7], [-18, 3], [-28, -6],
];
const BOSTON_POLY = [
  [-20, 18], [5, 16], [17, 25], [15, 40], [2, 48], [-20, 46], [-28, 30],
];
const DORCHESTER_POLY = [
  [12, 34], [32, 30], [42, 44], [34, 78], [8, 78],
];
const CAMBRIDGE_MAINLAND = [
  [-86, -86], [-20, -86], [-18, -32], [-26, -14], [-28, 10], [-24, 26], [-24, 86], [-86, 86],
];
const NOODLE_ISLAND = [
  [26, -14], [42, -18], [46, -4], [32, 2],
];
function heightCh2(x, z) {
  const n = fbm2D(x * 0.052 + 3.4, z * 0.052 + 1.1, 4);
  const sd = Math.max(
    polygonSignedDist(x, z, CHARLESTOWN_POLY),
    polygonSignedDist(x, z, BOSTON_POLY),
    polygonSignedDist(x, z, DORCHESTER_POLY),
    polygonSignedDist(x, z, CAMBRIDGE_MAINLAND),
    polygonSignedDist(x, z, NOODLE_ISLAND)
  );
  let h = coastToElev(sd, 0.92, 2.8);
  if (sd > 0) {
    const m = smoothstep(0, 3.5, sd);
    h += n * 0.45 * m;
    h += hill(x, z, 2, -10, 9.5, 7.5, 3.6, 0.2);    // Breed's Hill
    h += hill(x, z, -10, -16, 9.0, 7.5, 4.2, -0.15); // Bunker Hill
    h += hill(x, z, 26, 44, 11, 9.0, 3.8, 0.3);      // Dorchester Heights
    h += hill(x, z, -2, 29, 9, 8, 2.2, 0.0);         // Beacon Hill
    h += hill(x, z, -48, -28, 20, 22, 2.5, 0.2);
  }
  return h;
}

/** CH 3: New York / Staten Island / The Narrows / Long Island (HERO DIORAMA!) */
const STATEN_ISLAND_POLY = [
  [-86, -86], [-24, -86], [-20, -34], [-22, -10], [-29, 10], [-40, 24], [-86, 28],
];
const LONG_ISLAND_POLY = [
  [-8, -28], [18, -34], [86, -42], [86, 86], [-6, 86], [-12, 44],
  [-10, 24], [-14, 10], [-14, -4], [-10, -18],
];
const MANHATTAN_POLY = [
  [12, -86], [48, -86], [42, -46], [22, -42], [14, -48],
];
const NJ_SHORE_POLY = [
  [-86, -86], [-32, -86], [-34, -48], [-86, -40],
];
function heightCh3(x, z) {
  const n = fbm2D(x * 0.045 - 2.1, z * 0.045 + 4.3, 4);
  const coveCut = hill(x, z, -13, 18, 5.5, 7.5, 4.0, 0.15);
  const sd = Math.max(
    polygonSignedDist(x, z, STATEN_ISLAND_POLY),
    polygonSignedDist(x, z, LONG_ISLAND_POLY) - coveCut * 0.52,
    polygonSignedDist(x, z, MANHATTAN_POLY),
    polygonSignedDist(x, z, NJ_SHORE_POLY)
  );
  let h = coastToElev(sd, 0.88, 3.4);
  if (sd > 0) {
    const m = smoothstep(0, 4.5, sd);
    h += (n * 0.50 + 0.18) * m;
    h += hill(x, z, -38, -12, 16, 16, 2.9, 0.3) * m; // Staten Island hills
    h += hill(x, z, -50, 8, 16, 14, 2.3, -0.2) * m;
    h += hill(x, z, 10, -8, 18, 9, 2.4, -0.25) * m;  // Guan Heights
    h += hill(x, z, 34, -16, 16, 9, 2.3, -0.2) * m;
    h += hill(x, z, 28, -28, 13, 8, 2.7, 0.1) * m;   // Brooklyn Heights
    h += hill(x, z, 20, 18, 24, 18, 1.0, 0.15) * m;
  }
  return h;
}

const DELAWARE_RIVER = [
  [-24, -86, 6.2], [-18, -32, 5.8], [-14, 0, 5.6], [-10, 30, 6.2], [-4, 86, 7.2],
];
const ASSUNPINK_CREEK = [
  [-8, 18, 1.8], [10, 16, 1.6], [34, 14, 1.5], [86, 10, 1.6],
];
function heightCh4(x, z) {
  const n = fbm2D(x * 0.048 + 7.2, z * 0.048 - 3.1, 4);
  const sd = Math.min(channelSignedDist(x, z, DELAWARE_RIVER), channelSignedDist(x, z, ASSUNPINK_CREEK));
  let h = coastToElev(sd, 1.02, 2.8);
  if (sd > 0) {
    const m = smoothstep(0, 4.5, sd);
    h += (n * 0.55 + 0.25) * m;
    h += hill(x, z, -44, -6, 18, 28, 2.6, 0.1) * m;
    h += hill(x, z, 20, -26, 22, 18, 2.2, 0.25) * m;
    h += hill(x, z, 30, 34, 20, 16, 1.8, -0.2) * m;
  }
  return h;
}

const HUDSON_RIVER = [
  [32, -86, 5.8], [28, -28, 5.4], [30, 10, 5.6], [26, 44, 6.0], [22, 86, 6.4],
];
function heightCh5(x, z) {
  const n = fbm2D(x * 0.046 + 9.5, z * 0.046 + 2.2, 4);
  const sd = channelSignedDist(x, z, HUDSON_RIVER);
  let h = coastToElev(sd, 1.15, 3.0);
  if (sd > 0) {
    const m = smoothstep(0, 4.5, sd);
    h += (n * 0.8 + 0.35) * m;
    h += hill(x, z, 10, 14, 14, 10, 3.6, -0.15) * m;
    h += hill(x, z, -8, -14, 15, 11, 2.6, 0.2) * m;
    h += hill(x, z, -40, -10, 24, 34, 3.9, 0.1) * m;
    h += hill(x, z, 54, -14, 18, 36, 2.8, 0.0) * m;
  }
  return h;
}

const SCHUYLKILL_RIVER = [
  [-86, -22, 4.4], [-22, -26, 4.6], [14, -24, 4.8], [86, -32, 5.4],
];
const VALLEY_CREEK = [
  [-32, 86, 1.8], [-28, 16, 1.6], [-22, -24, 2.0],
];
function heightCh6(x, z) {
  const n = fbm2D(x * 0.046 - 4.1, z * 0.046 + 5.7, 4);
  const sd = Math.min(channelSignedDist(x, z, SCHUYLKILL_RIVER), channelSignedDist(x, z, VALLEY_CREEK));
  let h = coastToElev(sd, 0.95, 3.0);
  if (sd > 0) {
    const m = smoothstep(0, 4.5, sd);
    h += (n * 0.5 + 0.25) * m;
    h += hill(x, z, -8, 6, 16, 13, 3.2, 0.15) * m;
    h += hill(x, z, 18, 2, 18, 14, 2.4, -0.1) * m;
    h += hill(x, z, -48, 14, 18, 22, 3.0, 0.2) * m;
    h += hill(x, z, 6, -50, 32, 16, 2.4, 0.0) * m;
  }
  return h;
}

const AQUIDNECK_ISLAND = [
  [-4, -86], [34, -86], [34, -16], [24, 8], [10, 12], [-2, 4], [-6, -24],
];
const CONANICUT_ISLAND = [
  [-30, -68], [-16, -64], [-14, -10], [-20, 6], [-32, 2], [-34, -28],
];
const RI_WEST_SHORE = [
  [-86, -86], [-44, -86], [-42, -12], [-48, 18], [-86, 26],
];
function heightCh7(x, z) {
  const n = fbm2D(x * 0.05 + 1.8, z * 0.05 - 4.2, 4);
  const sd = Math.max(
    polygonSignedDist(x, z, AQUIDNECK_ISLAND),
    polygonSignedDist(x, z, CONANICUT_ISLAND),
    polygonSignedDist(x, z, RI_WEST_SHORE)
  );
  let h = coastToElev(sd, 0.9, 3.2);
  if (sd > 0) {
    const m = smoothstep(0, 4.0, sd);
    h += (n * 0.48 + 0.2) * m;
    h += hill(x, z, 14, -22, 12, 16, 2.5, 0.1) * m;
    h += hill(x, z, -24, -24, 7, 14, 1.9, 0.0) * m;
    h += hill(x, z, -60, -26, 14, 26, 2.2, 0.1) * m;
  }
  return h;
}

const BROAD_RIVER = [
  [-86, -36, 4.2], [-26, -34, 4.0], [8, -42, 4.4], [86, -50, 4.8],
];
function heightCh8(x, z) {
  const n = fbm2D(x * 0.042 + 6.4, z * 0.042 - 1.9, 4);
  const sd = channelSignedDist(x, z, BROAD_RIVER);
  let h = coastToElev(sd, 1.0, 3.0);
  if (sd > 0) {
    const m = smoothstep(0, 4.5, sd);
    h += (n * 0.65 + 0.3) * m;
    h += hill(x, z, 2, -8, 16, 11, 2.3, 0.1) * m;
    h += hill(x, z, -30, 14, 20, 18, 2.5, -0.2) * m;
    h += hill(x, z, 36, 6, 20, 18, 2.8, 0.3) * m;
    h += hill(x, z, 0, 34, 26, 14, 1.3, 0.0) * m;
  }
  return h;
}

const YORKTOWN_PENINSULA = [
  [-86, -12], [-20, -10], [6, -6], [18, 4], [24, 24], [22, 86], [-86, 86],
];
const GLOUCESTER_POINT = [
  [-86, -86], [34, -86], [20, -38], [2, -26], [-18, -28], [-86, -32],
];
function heightCh9(x, z) {
  const n = fbm2D(x * 0.048 - 3.3, z * 0.048 + 2.8, 4);
  const sd = Math.max(
    polygonSignedDist(x, z, YORKTOWN_PENINSULA),
    polygonSignedDist(x, z, GLOUCESTER_POINT)
  );
  let h = coastToElev(sd, 0.95, 2.8);
  if (sd > 0) {
    const m = smoothstep(0, 3.8, sd);
    h += (n * 0.45 + 0.18) * m;
    h += hill(x, z, -4, -1, 13, 8, 2.2, -0.1) * m;
    h += hill(x, z, -38, 24, 22, 20, 1.9, 0.2) * m;
    h += hill(x, z, -12, -50, 28, 16, 2.0, 0.0) * m;
  }
  return h;
}

// CH 10: Organic curved New York Harbor islands & distant mainland (ZERO straight edge cuts!)
const CH10_MANHATTAN = [
  [-12, -74], [14, -74], [12, -24], [2, -10], [-10, -16], [-15, -42],
];
const CH10_GOVERNORS = [
  [-4, 0], [5, 1], [4, 7], [-5, 6],
];
const CH10_BROOKLYN = [
  [20, -34], [52, -46], [84, -36], [84, 84], [14, 84], [12, 34], [18, 6],
];
const CH10_STATEN_NJ = [
  [-84, -34], [-44, -44], [-26, -18], [-22, 18], [-16, 48], [-28, 84], [-84, 84],
];
function heightCh10(x, z) {
  const n = fbm2D(x * 0.046 + 5.1, z * 0.046 - 2.4, 4);
  const sd = Math.max(
    polygonSignedDist(x, z, CH10_MANHATTAN),
    polygonSignedDist(x, z, CH10_GOVERNORS),
    polygonSignedDist(x, z, CH10_BROOKLYN),
    polygonSignedDist(x, z, CH10_STATEN_NJ)
  );
  let h = coastToElev(sd, 0.88, 3.0);
  if (sd > 0) {
    const m = smoothstep(0, 4.0, sd);
    h += (n * 0.45 + 0.18) * m;
    h += hill(x, z, 34, -8, 18, 16, 2.7, 0.1) * m;
    h += hill(x, z, -40, 34, 20, 18, 2.8, -0.2) * m;
    h += hill(x, z, 0, -40, 10, 18, 1.4, 0.0) * m;
  }
  return h;
}

// ============================================================================
// ALL 10 CHAPTER DIORAMAS
// ============================================================================

export const THEATERS = [
  // CH 1 — LEXINGTON & CONCORD
  {
    id: 1,
    slug: "lexington-concord",
    tickLabel: "1775",
    drawerTitle: "The Spark at Lexington & Concord",
    drawerYear: "April 1775",
    dateHUD: "April 19, 1775",
    weatherIcon: "sun",
    weatherHUD: "Crisp dawn, light mist",
    mood: "spring_dawn",
    musicMood: "march_tense",
    wind: 0.18,
    ocean: 0.12,
    snowIntensity: 0,
    seed: 17750419,
    heightAt: heightCh1,
    roads: [
      [[38, 6], [24, 6], [10, 4], [-6, 2], [-18, -2], [-25, -4], [-38, -8]],
      [[10, 4], [8, -16], [4, -44]],
      [[-18, -2], [-14, 22], [-10, 48]],
      [[24, 6], [28, 28], [34, 52]],
    ],
    waterLabels: [
      { text: "Sudbury River", x: -26, z: 12, rot: -1.42, curve: 0.12, width: 16 },
      { text: "Charles River", x: 43, z: -12, rot: -1.48, curve: -0.08, width: 18 },
    ],
    villages: [
      { cx: 10, cz: 2, count: 14, spread: 6.2, style: "colonial", steeple: true },
      { cx: -18, cz: -3, count: 16, spread: 6.8, style: "colonial", steeple: true },
      { cx: 28, cz: 10, count: 12, spread: 5.8, style: "colonial" },
      { cx: -4, cz: 18, count: 6, spread: 4.5, style: "farm" },
      { cx: -6, cz: -20, count: 5, spread: 4.2, style: "farm" },
    ],
    camps: [{ cx: 35, cz: 16, rows: 3, cols: 5, rot: 0.2 }],
    forts: [],
    forests: [
      { cx: -12, cz: -28, rx: 22, rz: 16, count: 320 },
      { cx: 18, cz: -32, rx: 20, rz: 16, count: 260 },
      { cx: -48, cz: 16, rx: 18, rz: 28, count: 340 },
      { cx: 6, cz: 36, rx: 26, rz: 18, count: 320 },
      { cx: 28, cz: 30, rx: 16, rz: 16, count: 180 },
    ],
    armies: [
      {
        id: "ch1-redcoats", faction: "british", type: "column", soldiers: 240, ranks: 4, flags: 3,
        route: [[36, 6], [12, 4], [-16, -2], [-21, -4], [-10, 0], [14, 5], [36, 7]],
        tStart: 0.04, tEnd: 0.96,
      },
      {
        id: "ch1-lex-militia", faction: "patriot", type: "line", soldiers: 110, ranks: 2, flags: 1,
        x: 7, z: -1.5, rot: 1.48, maxSpan: 11, firing: { tStart: 0.25, tEnd: 0.45 },
      },
      {
        id: "ch1-bridge-militia", faction: "patriot", type: "line", soldiers: 160, ranks: 3, flags: 2,
        x: -31, z: -5, rot: 1.52, maxSpan: 14, firing: { tStart: 0.36, tEnd: 0.62 },
      },
      {
        id: "ch1-flank-north", faction: "patriot", type: "column", soldiers: 160, ranks: 3, flags: 2,
        route: [[-10, -24], [-4, -8], [8, -4], [22, 0]],
        tStart: 0.42, tEnd: 0.94, firing: { tStart: 0.52, tEnd: 0.92 },
      },
      {
        id: "ch1-flank-south", faction: "patriot", type: "column", soldiers: 160, ranks: 3, flags: 2,
        route: [[-12, 24], [0, 12], [14, 11], [28, 12]],
        tStart: 0.46, tEnd: 0.96, firing: { tStart: 0.56, tEnd: 0.94 },
      },
      { id: "ch1-reserve", faction: "british", type: "line", soldiers: 130, ranks: 2, flags: 1, x: 33, z: 10, rot: -1.5, maxSpan: 12 },
    ],
    fleets: [
      { faction: "british", mode: "moored", count: 5, area: { cx: 47, cz: 22, rx: 4, rz: 14, heading: 0.7 } },
    ],
    boats: [],
    arrows: [
      { faction: "british", pts: [[34, 6], [14, 4], [-10, 0], [-21, -4]], width: 2.2, tStart: 0.05, tEnd: 0.48 },
      { faction: "british", pts: [[-18, 2], [2, 6], [22, 8], [35, 8]], width: 2.0, tStart: 0.55, tEnd: 0.95 },
      { faction: "patriot", pts: [[-8, -22], [0, -8], [16, -2]], width: 1.9, tStart: 0.44, tEnd: 0.90 },
      { faction: "patriot", pts: [[-10, 22], [6, 13], [22, 11]], width: 1.9, tStart: 0.48, tEnd: 0.92 },
    ],
    battles: [
      { x: 9, z: 1, r: 4.5, type: "musket", tStart: 0.25, tEnd: 0.48 },
      { x: -25, z: -4, r: 5.0, type: "musket", tStart: 0.36, tEnd: 0.65 },
      { x: 4, z: 4, r: 9.0, type: "musket", tStart: 0.56, tEnd: 0.95 },
    ],
    fires: [],
    camera: {
      pos: [[14, 24, 40], [2, 21, 34], [-6, 20, 30], [12, 23, 36]],
      target: [[4, 1.0, 2], [-6, 1.0, -2], [-14, 1.0, -3], [10, 1.0, 4]],
    },
    narration:
      "April, 1775. Across Massachusetts Bay, a decade of taxation and rising anger finally strikes a spark. Before dawn, British regulars march west from Boston to seize Patriot powder stores at Concord. Riders gallop through the dark to warn the countryside. On Lexington Green, a single shot shatters the silence—heard round the world. Driven back under fierce militia fire along Battle Road, the Crown retreats into Boston, and thirteen colonies cross the point of no return.",
  },

  // CH 2 — BUNKER HILL & THE SIEGE OF BOSTON
  {
    id: 2,
    slug: "bunker-hill-boston",
    tickLabel: "1775 Boston",
    drawerTitle: "Bunker Hill & The Siege of Boston",
    drawerYear: "June 1775 – March 1776",
    dateHUD: "June 17, 1775",
    weatherIcon: "cloud",
    weatherHUD: "Warm haze, smoke rising",
    mood: "summer_haze",
    musicMood: "march_solemn",
    wind: 0.24,
    ocean: 0.38,
    snowIntensity: 0,
    seed: 17750617,
    heightAt: heightCh2,
    roads: [
      [[-28, -14], [-10, -16], [2, -10], [8, -2]],
      [[-24, 24], [-4, 26], [8, 28], [24, 42]],
      [[-42, -26], [-26, -14], [-28, 12], [-26, 36]],
    ],
    waterLabels: [
      { text: "Boston Harbor", x: 30, z: 14, rot: 0.22, curve: -0.1, width: 22 },
      { text: "Charles River", x: -8, z: 12, rot: 0.14, curve: 0.08, width: 16 },
      { text: "Mystic River", x: 6, z: -31, rot: 0.16, curve: -0.06, width: 16 },
    ],
    villages: [
      { cx: 0, cz: 1, count: 16, spread: 5.4, style: "colonial", charred: true },
      { cx: -3, cz: 29, count: 28, spread: 9.5, style: "colonial", steeple: true },
      { cx: -36, cz: 10, count: 12, spread: 6.5, style: "colonial" },
    ],
    camps: [
      { cx: -38, cz: -14, rows: 4, cols: 7, rot: 0.2 },
      { cx: -6, cz: 37, rows: 3, cols: 5, rot: -0.15 },
    ],
    forts: [
      { x: 2, z: -10, radius: 4.0, type: "redoubt", cannons: 4 },
      { x: -10, z: -16, radius: 3.4, type: "redoubt", cannons: 3 },
      { x: 26, z: 44, radius: 4.5, type: "redoubt", cannons: 8 },
    ],
    forests: [
      { cx: -46, cz: -38, rx: 20, rz: 20, count: 320 },
      { cx: -50, cz: 26, rx: 18, rz: 28, count: 300 },
      { cx: 28, cz: 50, rx: 14, rz: 12, count: 160 },
      { cx: -15, cz: -18, rx: 8, rz: 6, count: 80 },
      { cx: 34, cz: -10, rx: 9, rz: 7, count: 90 },
    ],
    armies: [
      // Tight, land-bound Redcoat uphill charges on Breed's Hill (zero water-walking!)
      {
        id: "ch2-redcoat-charge1", faction: "british", type: "column", soldiers: 240, ranks: 5, flags: 3,
        tailSpan: 0.35, route: [[12, -5], [9.5, -7.5], [6.5, -9.5]],
        tStart: 0.04, tEnd: 0.56, firing: { tStart: 0.14, tEnd: 0.54 },
      },
      {
        id: "ch2-redcoat-charge2", faction: "british", type: "line", soldiers: 180, ranks: 3, flags: 2,
        x: 9.5, z: -14.5, rot: -1.45, maxSpan: 9.5, firing: { tStart: 0.10, tEnd: 0.56 },
      },
      // Compact Patriot defenders flanking Breed's Hill redoubt & rail fence — strictly on high ground!
      {
        id: "ch2-patriot-breeds", faction: "patriot", type: "line", soldiers: 200, ranks: 3, flags: 3,
        x: -2.0, z: -12.0, rot: 1.52, maxSpan: 11.5, firing: { tStart: 0.05, tEnd: 0.56 },
      },
      {
        id: "ch2-patriot-railfence", faction: "patriot", type: "line", soldiers: 150, ranks: 2, flags: 1,
        x: -1.5, z: -19.5, rot: 1.4, maxSpan: 10.5, firing: { tStart: 0.12, tEnd: 0.54 },
      },
      {
        id: "ch2-knox-train", faction: "patriot", type: "column", soldiers: 180, ranks: 3, flags: 2,
        route: [[-38, 22], [-18, 38], [6, 46], [24, 44]],
        tStart: 0.55, tEnd: 0.92,
      },
    ],
    fleets: [
      {
        faction: "british", mode: "sailing", count: 20, headingOverride: 0.95,
        route: [[24, 10], [34, 8], [48, 4], [62, 0]],
        spread: 15, tStart: 0.72, tEnd: 1.0,
      },
      {
        faction: "british", mode: "moored", count: 16,
        area: { cx: 26, cz: -26, rx: 14, rz: 10, heading: 0.85 },
      },
    ],
    boats: [
      // Neatly lined side-by-side nose-in along Moulton's Point shoreline!
      { cx: 13.8, cz: -5.2, count: 8, rot: -1.65, lineAngle: 1.4, spread: 2.8 },
    ],
    arrows: [
      { faction: "british", pts: [[16, 8], [16, -3], [7, -9]], width: 2.3, tStart: 0.04, tEnd: 0.52 },
      { faction: "patriot", pts: [[-30, 32], [-6, 44], [22, 44]], width: 2.2, tStart: 0.56, tEnd: 0.90 },
      { faction: "british", pts: [[24, 12], [40, 8], [58, 4]], width: 2.0, tStart: 0.76, tEnd: 0.99 },
    ],
    battles: [
      { x: 3, z: -10, r: 6.5, type: "siege", tStart: 0.04, tEnd: 0.58 },
      { x: 16, z: 4, r: 5.0, type: "cannon", tStart: 0.12, tEnd: 0.52 },
      { x: 26, z: 42, r: 4.0, type: "cannon", tStart: 0.74, tEnd: 0.95 },
    ],
    fires: [
      { x: 0, z: 1, scale: 1.4 },
      { x: 3.5, z: 2, scale: 1.05 },
      { x: -2.5, z: 0, scale: 0.95 },
    ],
    camera: {
      // Sweeping Boston Harbor diorama panorama showing peninsula, fleet, burning town & Breed's Hill!
      pos: [[26, 26, 38], [20, 23, 30], [24, 24, 38], [42, 30, 52]],
      target: [[2, 1.4, -6], [2, 1.6, -8], [8, 1.4, 8], [22, 1.4, 20]],
    },
    narration:
      "By June, colonial militiamen fortify the heights above Boston. On Breed's and Bunker Hill, twice the Redcoats charge into blazing musket volleys and twice they break. Charlestown burns beneath a pall of black smoke. The British win the ground, but at a shattering price of over a thousand casualties. That winter, Henry Knox drags sixty tons of captured cannon from Fort Ticonderoga across frozen rivers. When those guns crown Dorchester Heights in March, the Royal Navy sails out of Boston Harbor.",
  },

  // CH 3 — NEW YORK & LONG ISLAND (HERO BENCHMARK SURPASSING claude_long_island_ref.jpg!)
  {
    id: 3,
    slug: "new-york-retreat",
    tickLabel: "1776 New York",
    drawerTitle: "The Empire Strikes: New York & Retreat",
    drawerYear: "July – November 1776",
    dateHUD: "August 22, 1776",
    weatherIcon: "sun",
    weatherHUD: "Hot, light winds",
    mood: "summer_bright",
    musicMood: "ominous",
    wind: 0.16,
    ocean: 0.44,
    snowIntensity: 0,
    seed: 17760822,
    heightAt: heightCh3,
    roads: [
      [[-10, 12], [6, 10], [22, 4], [38, -2], [58, -8]],
      [[6, 10], [10, -4], [16, -18], [26, -28]],
      [[22, 4], [26, -12], [28, -28]],
      [[-8, 12], [2, 28], [14, 52]],
      [[-40, -16], [-30, -8], [-24, 4]],
    ],
    waterLabels: [
      { text: "The Narrows", x: -19, z: 3, rot: -1.36, curve: 0.18, width: 17 },
      { text: "Upper New York Bay", x: -4, z: -38, rot: -0.22, curve: -0.08, width: 22 },
    ],
    villages: [
      { cx: 5, cz: 7, count: 12, spread: 4.5, style: "colonial", rot: -0.4 },   // Gravesend / New Utrecht
      { cx: 36, cz: -4, count: 10, spread: 4.5, style: "colonial", rot: 0.1 },  // Flatbush
      { cx: 21, cz: -33, count: 22, spread: 7.2, style: "colonial", steeple: true }, // Brooklyn waterfront
      { cx: 14, cz: 28, count: 8, spread: 4.5, style: "colonial" },
      { cx: -27, cz: -7, count: 7, spread: 3.8, style: "colonial" },            // Staten Island cottages
      { cx: 26, cz: -52, count: 18, spread: 7.0, style: "colonial", steeple: true },
    ],
    camps: [
      { cx: -27, cz: -14, rows: 5, cols: 8, rot: 0.28 }, // Iconic Staten Island white A-frame tent camp in full view!
      { cx: -36, cz: -4, rows: 4, cols: 6, rot: 0.14 },
    ],
    forts: [
      { x: 28, z: -26, radius: 5.2, type: "starfort", cannons: 8 },
      { x: 16, z: -26, radius: 3.4, type: "redoubt", cannons: 4 },
    ],
    forests: [
      // Carefully balanced woodlands so bright patchwork colonial farmland shines across Long Island!
      { cx: -40, cz: -28, rx: 18, rz: 14, count: 280 },
      { cx: -48, cz: 10, rx: 14, rz: 14, count: 180 },
      { cx: 12, cz: -8, rx: 16, rz: 7, count: 190 },   // Guan Heights wooded crest (trimmed so farms show!)
      { cx: 38, cz: -15, rx: 14, rz: 8, count: 180 },
      { cx: 52, cz: 16, rx: 16, rz: 24, count: 240 },
      { cx: 26, cz: 42, rx: 18, rz: 16, count: 180 },
      { cx: -2, cz: 46, rx: 14, rz: 14, count: 130 },
    ],
    armies: [
      // Massive British & Hessian amphibious beachhead pouring off landing boats onto Long Island!
      {
        id: "ch3-landing-swarm", faction: "british", type: "column", soldiers: 340, ranks: 6, flags: 4,
        tailSpan: 0.44, scatter: 0.42, rowSpacing: 0.56,
        route: [[-11.5, 13.5], [-5, 13], [3, 13.5], [12, 12], [24, 6], [32, -4]],
        tStart: 0.0, tEnd: 0.92,
      },
      {
        id: "ch3-hessians", faction: "hessian", type: "column", soldiers: 210, ranks: 4, flags: 2,
        tailSpan: 0.42, scatter: 0.36, rowSpacing: 0.52,
        route: [[-10.5, 17], [-2, 16], [7, 15.5], [16, 10], [22, -4]],
        tStart: 0.04, tEnd: 0.90,
      },
      {
        id: "ch3-parade-line", faction: "british", type: "line", soldiers: 160, ranks: 2, flags: 2,
        x: -5.5, z: 5.0, rot: -0.24, maxSpan: 13.5,
      },
      {
        id: "ch3-beach-column", faction: "british", type: "line", soldiers: 120, ranks: 3, flags: 1,
        x: -9.5, z: 18.0, rot: 0.92, maxSpan: 9.5,
      },
      {
        id: "ch3-continentals-ridge", faction: "patriot", type: "line", soldiers: 240, ranks: 2, flags: 3,
        x: 34, z: -22, rot: -2.85, maxSpan: 20, firing: { tStart: 0.42, tEnd: 0.85 },
      },
      {
        id: "ch3-continentals-pass", faction: "patriot", type: "line", soldiers: 160, ranks: 2, flags: 2,
        x: 16, z: -21, rot: -3.0, maxSpan: 14, firing: { tStart: 0.36, tEnd: 0.78 },
      },
    ],
    fleets: [
      // 40 Broadside Royal Navy Warships filling Upper NY Bay & approaching The Narrows!
      {
        faction: "british", mode: "moored", count: 28,
        area: { cx: -6, cz: -28, rx: 17, rz: 15, heading: 0.95 },
      },
      {
        faction: "british", mode: "sailing", count: 12, headingOverride: 1.05,
        route: [[-30, 36], [-24, 24], [-20, 14]],
        spread: 14, tStart: 0.0, tEnd: 0.85,
      },
    ],
    boats: [
      // Wooden landing boats beached side-by-side nose-in right along Gravesend Bay!
      { cx: -12.6, cz: 6.2, count: 8, rot: 1.45, lineAngle: 1.55, spread: 2.6 },
      { cx: -11.4, cz: 15.2, count: 9, rot: 1.32, lineAngle: 1.42, spread: 3.4 },
    ],
    arrows: [
      // Iconic sweeping translucent crimson arrow crossing The Narrows onto Gravesend beach!
      { faction: "british", pts: [[-26, 6], [-20, 10], [-14, 13.5], [-6, 15]], width: 3.6, tStart: 0.0, tEnd: 0.32 },
      { faction: "british", pts: [[4, 12], [18, 6], [30, -8], [26, -22]], width: 2.4, tStart: 0.38, tEnd: 0.88 },
      { faction: "patriot", pts: [[24, -28], [22, -38], [24, -48]], width: 2.0, tStart: 0.68, tEnd: 0.98 },
    ],
    battles: [
      { x: 18, z: -18, r: 6.0, type: "musket", tStart: 0.42, tEnd: 0.82 },
      { x: 28, z: -24, r: 6.5, type: "siege", tStart: 0.55, tEnd: 0.90 },
    ],
    fires: [],
    camera: {
      // Iconic panoramic diorama framing: Staten Island tents top-left, 40 ships, The Narrows,
      // sweeping crimson arrow, landing beachhead, patchwork Long Island farms & Brooklyn forts top-right!
      pos: [[-22, 31, 56], [-15, 29, 50], [-2, 24, 38], [12, 24, 26]],
      target: [[-4, 0.6, -2], [-2, 0.8, -3], [8, 1.0, -10], [20, 1.2, -22]],
    },
    narration:
      "As Philadelphia declares independence in July 1776, the greatest invasion force ever sent to North America arrives off Staten Island—hundreds of British warships and thirty-two thousand troops, bolstered by Hessian mercenaries. Outflanked at Long Island, battered at Kips Bay and White Plains, George Washington's young Continental Army narrowly escapes annihilation. Stripped of forts and running low on boots and powder, the ragged survivors retreat south across New Jersey into the bitter shadow of defeat.",
  },

  // CH 4 — CROSSING THE DELAWARE: TRENTON & PRINCETON (WINTER SNOW DUSK)
  {
    id: 4,
    slug: "trenton-princeton",
    tickLabel: "1776 Trenton",
    drawerTitle: "Crossing the Delaware: Trenton & Princeton",
    drawerYear: "Dec 1776 – Jan 1777",
    dateHUD: "December 25, 1776",
    weatherIcon: "snow",
    weatherHUD: "Freezing sleet, drifting ice",
    mood: "winter_dusk",
    musicMood: "resolve",
    wind: 0.58,
    ocean: 0.16,
    snowIntensity: 0.95,
    seed: 17761225,
    heightAt: heightCh4,
    iceRiver: DELAWARE_RIVER,
    roads: [
      [[-42, -14], [-22, -10]],
      [[-8, -8], [0, -2], [8, 8], [12, 12]],
      [[-8, -8], [4, -10], [14, -2], [14, 10]],
      [[14, 12], [24, 4], [28, -12], [32, -28]],
    ],
    waterLabels: [
      { text: "Delaware River", x: -13, z: 12, rot: -1.42, curve: -0.06, width: 19 },
    ],
    villages: [
      { cx: 12, cz: 10, count: 22, spread: 6.8, style: "colonial", steeple: true },
      { cx: 32, cz: -28, count: 14, spread: 6.0, style: "colonial", steeple: true },
      { cx: -25, cz: -11, count: 5, spread: 3.2, style: "farm" },
    ],
    camps: [{ cx: 18, cz: 23, rows: 3, cols: 5, rot: 0.2 }],
    forts: [],
    forests: [
      { cx: -42, cz: -32, rx: 18, rz: 22, count: 280 },
      { cx: -36, cz: 22, rx: 18, rz: 26, count: 280 },
      { cx: 40, cz: 24, rx: 18, rz: 20, count: 240 },
      { cx: 8, cz: -34, rx: 20, rz: 16, count: 220 },
      { cx: 48, cz: -14, rx: 16, rz: 20, count: 200 },
    ],
    armies: [
      {
        id: "ch4-wash-river-rd", faction: "patriot", type: "column", soldiers: 260, ranks: 4, flags: 3,
        route: [[-32, -11], [-9, -8], [0, -2], [8, 8], [11, 10], [24, 4], [30, -24]],
        tStart: 0.08, tEnd: 0.94, firing: { tStart: 0.40, tEnd: 0.88 },
      },
      {
        id: "ch4-greene-col", faction: "patriot", type: "column", soldiers: 200, ranks: 4, flags: 2,
        route: [[-8, -8], [4, -9], [14, -2], [14, 7]],
        tStart: 0.16, tEnd: 0.65, firing: { tStart: 0.42, tEnd: 0.66 },
      },
      {
        id: "ch4-hessian-trenton", faction: "hessian", type: "line", soldiers: 210, ranks: 3, flags: 3,
        x: 13, z: 11, rot: -2.4, maxSpan: 13, firing: { tStart: 0.42, tEnd: 0.68 },
      },
      {
        id: "ch4-british-princeton", faction: "british", type: "line", soldiers: 160, ranks: 2, flags: 2,
        x: 31, z: -26, rot: 2.9, maxSpan: 12, firing: { tStart: 0.72, tEnd: 0.95 },
      },
      { id: "ch4-cornwallis-camp", faction: "british", type: "line", soldiers: 150, ranks: 2, flags: 1, x: 14, z: 23, rot: 0.0, maxSpan: 12 },
    ],
    fleets: [],
    boats: [
      // 14 Durham ferries crossing the ice-choked Delaware River side-by-side!
      { cx: -15.5, cz: -7.5, count: 14, rot: 1.42, lineAngle: 1.55, spread: 4.8, inWater: true },
    ],
    arrows: [
      { faction: "patriot", pts: [[-26, -10], [-15, -9], [-4, -5], [9, 8]], width: 2.8, tStart: 0.0, tEnd: 0.45 },
      { faction: "patriot", pts: [[14, 12], [26, 4], [30, -12], [31, -24]], width: 2.3, tStart: 0.64, tEnd: 0.95 },
    ],
    battles: [
      { x: 12, z: 10, r: 5.5, type: "siege", tStart: 0.38, tEnd: 0.68 },
      { x: 31, z: -26, r: 5.0, type: "musket", tStart: 0.72, tEnd: 0.96 },
    ],
    fires: [
      { x: -22, z: -10, scale: 1.0 },
      { x: -8, z: -8, scale: 0.95 },
      { x: 12, z: 10, scale: 1.1 },
      { x: 15, z: 22, scale: 1.0 },
    ],
    camera: {
      // Frames BOTH the ice-choked Delaware River ferries (left-center) AND glowing snowy Trenton (right)!
      pos: [[-22, 24, 34], [-14, 22, 34], [4, 21, 34], [24, 23, 14]],
      target: [[-6, 0.8, 0], [-2, 0.8, 2], [11, 1.0, 9], [28, 1.0, -22]],
    },
    narration:
      "Christmas night, 1776. With enlistments expiring in days, the Revolution hangs by a thread. Through howling sleet and churning ice, Washington ferries twenty-four hundred soldiers across the dark Delaware River. Nine miles of frozen road lead to Trenton, where a Hessian garrison wakes to thunderous cannon fire and bayonet charges. Days later, slipping past Cornwallis's campfires by night, the Continentals strike again at Princeton. In ten winter days, the cause is reborn.",
  },

  // CH 5 — SARATOGA: THE TURNING POINT (AUTUMN HUDSON VALLEY)
  {
    id: 5,
    slug: "saratoga",
    tickLabel: "1777 Saratoga",
    drawerTitle: "Saratoga: The Turning Point",
    drawerYear: "June – October 1777",
    dateHUD: "October 7, 1777",
    weatherIcon: "leaf",
    weatherHUD: "Crisp autumn, light breeze",
    mood: "autumn_gold",
    musicMood: "march_bright",
    wind: 0.26,
    ocean: 0.14,
    snowIntensity: 0,
    seed: 17771007,
    heightAt: heightCh5,
    roads: [
      [[20, -68], [18, -24], [16, 0], [16, 24], [14, 68]],
      [[18, -24], [2, -16], [-10, -10], [-18, 2], [-8, 16], [10, 14]],
    ],
    waterLabels: [
      { text: "Hudson River", x: 29, z: 6, rot: -1.52, curve: 0.08, width: 20 },
    ],
    villages: [
      { cx: -6, cz: -6, count: 6, spread: 4.5, style: "farm" },
      { cx: 16, cz: 32, count: 8, spread: 5.0, style: "colonial" },
      { cx: 16, cz: -42, count: 8, spread: 5.0, style: "colonial" },
    ],
    camps: [
      { cx: 8, cz: -28, rows: 4, cols: 7, rot: 0.1 },
      { cx: 4, cz: 24, rows: 4, cols: 8, rot: -0.15 },
    ],
    forts: [
      { x: 10, z: 14, radius: 4.8, type: "redoubt", cannons: 6 },
      { x: -10, z: -15, radius: 3.6, type: "redoubt", cannons: 4 },
      { x: -18, z: -10, radius: 3.0, type: "redoubt", cannons: 3 },
    ],
    forests: [
      { cx: -38, cz: -28, rx: 26, rz: 28, count: 500 },
      { cx: -38, cz: 24, rx: 26, rz: 28, count: 440 },
      { cx: -6, cz: -46, rx: 24, rz: 20, count: 360 },
      { cx: 50, cz: -14, rx: 18, rz: 44, count: 380 },
      { cx: 48, cz: 32, rx: 18, rz: 24, count: 220 },
      { cx: -16, cz: 4, rx: 10, rz: 10, count: 140 },
    ],
    armies: [
      {
        id: "ch5-burgoyne", faction: "british", type: "column", soldiers: 280, ranks: 4, flags: 3,
        route: [[12, -48], [8, -28], [-2, -16], [-6, -8]],
        tStart: 0.04, tEnd: 0.62, firing: { tStart: 0.35, tEnd: 0.84 },
      },
      {
        id: "ch5-hessians", faction: "hessian", type: "line", soldiers: 160, ranks: 3, flags: 2,
        x: -15, z: -12, rot: 2.9, maxSpan: 12, firing: { tStart: 0.42, tEnd: 0.84 },
      },
      {
        id: "ch5-gates-bemis", faction: "patriot", type: "line", soldiers: 240, ranks: 3, flags: 3,
        x: 6, z: 10, rot: -0.25, maxSpan: 16, firing: { tStart: 0.32, tEnd: 0.82 },
      },
      {
        id: "ch5-arnold-morgan", faction: "patriot", type: "column", soldiers: 240, ranks: 4, flags: 3,
        route: [[-6, 18], [-18, 6], [-22, -6], [-16, -14], [-4, -22]],
        tStart: 0.28, tEnd: 0.88, firing: { tStart: 0.42, tEnd: 0.86 },
      },
      {
        id: "ch5-east-envelop", faction: "patriot", type: "column", soldiers: 160, ranks: 3, flags: 2,
        route: [[16, 16], [16, -4], [14, -22]],
        tStart: 0.46, tEnd: 0.90,
      },
    ],
    fleets: [],
    boats: [{ cx: 23.5, cz: -32, count: 7, rot: 1.5, lineAngle: 1.55, spread: 4.0, inWater: true }],
    arrows: [
      { faction: "british", pts: [[12, -46], [6, -26], [-4, -10]], width: 2.5, tStart: 0.05, tEnd: 0.50 },
      { faction: "patriot", pts: [[-4, 16], [-20, 4], [-22, -12], [-8, -22]], width: 2.5, tStart: 0.35, tEnd: 0.88 },
      { faction: "patriot", pts: [[14, 16], [16, -6], [12, -24]], width: 2.1, tStart: 0.48, tEnd: 0.90 },
    ],
    battles: [
      { x: -8, z: -10, r: 7.0, type: "siege", tStart: 0.36, tEnd: 0.86 },
      { x: 2, z: 2, r: 5.5, type: "musket", tStart: 0.42, tEnd: 0.80 },
    ],
    fires: [{ x: -12, z: -14, scale: 0.85 }],
    camera: {
      pos: [[22, 24, 38], [16, 21, 30], [8, 20, 24], [20, 24, 32]],
      target: [[2, 1.5, -8], [-2, 1.5, -8], [-6, 1.4, -12], [2, 1.4, -14]],
    },
    narration:
      "In 1777, London launches a grand strategy to sever New England along the Hudson. General John Burgoyne drives south from Canada, seizing Fort Ticonderoga—only to bleed time and supplies inside the deep autumn forests of New York. At Freeman's Farm and Bemis Heights, Continental regulars and riflemen break the British advance. Surrounded near Saratoga in October, Burgoyne surrenders an entire army of nearly six thousand men. Across the Atlantic, Versailles finally sees that America can win.",
  },

  // CH 6 — VALLEY FORGE & THE FORGE OF AN ARMY
  {
    id: 6,
    slug: "valley-forge",
    tickLabel: "1778",
    drawerTitle: "Valley Forge & The Forge of an Army",
    drawerYear: "Dec 1777 – June 1778",
    dateHUD: "January 1778",
    weatherIcon: "snow",
    weatherHUD: "Bitter cold, biting wind",
    mood: "winter_valley",
    musicMood: "march_solemn",
    wind: 0.52,
    ocean: 0.1,
    snowIntensity: 0.65,
    seed: 17780115,
    heightAt: heightCh6,
    roads: [
      [[-24, -14], [-8, -6], [10, -2], [32, -4], [58, -8]],
      [[-8, -6], [-4, 14], [12, 20], [28, 12]],
    ],
    waterLabels: [
      { text: "Schuylkill River", x: 10, z: -25, rot: -0.05, curve: 0.06, width: 22 },
    ],
    villages: [
      { cx: 14, cz: 14, count: 28, spread: 9.0, style: "loghut" },
      { cx: -6, cz: 14, count: 24, spread: 8.2, style: "loghut" },
      { cx: 28, cz: 8, count: 18, spread: 7.2, style: "loghut" },
      { cx: -20, cz: -14, count: 6, spread: 4.0, style: "colonial" },
    ],
    camps: [{ cx: 4, cz: -10, rows: 3, cols: 6, rot: 0.1 }],
    forts: [
      { x: -10, z: 4, radius: 4.6, type: "redoubt", cannons: 6 },
      { x: 26, z: -12, radius: 3.8, type: "redoubt", cannons: 4 },
    ],
    forests: [
      { cx: -48, cz: 14, rx: 18, rz: 28, count: 320 },
      { cx: -32, cz: -50, rx: 28, rz: 18, count: 280 },
      { cx: 24, cz: -50, rx: 28, rz: 18, count: 300 },
      { cx: 52, cz: 18, rx: 16, rz: 26, count: 260 },
      { cx: -12, cz: 46, rx: 28, rz: 18, count: 280 },
    ],
    armies: [
      { id: "ch6-drill1", faction: "patriot", type: "line", soldiers: 160, ranks: 3, flags: 2, x: 10, z: 0, rot: -0.15, maxSpan: 11 },
      { id: "ch6-drill2", faction: "patriot", type: "line", soldiers: 160, ranks: 3, flags: 2, x: 20, z: -1, rot: -0.15, maxSpan: 11 },
      { id: "ch6-drill3", faction: "patriot", type: "line", soldiers: 140, ranks: 3, flags: 2, x: 15, z: -7, rot: 3.0, maxSpan: 10 },
      {
        id: "ch6-monmouth-march", faction: "patriot", type: "column", soldiers: 260, ranks: 4, flags: 3,
        route: [[12, 2], [24, 0], [38, -4], [52, -7]],
        tStart: 0.62, tEnd: 0.98, firing: { tStart: 0.80, tEnd: 0.98 },
      },
      {
        id: "ch6-british-monmouth", faction: "british", type: "line", soldiers: 160, ranks: 2, flags: 2,
        x: 52, z: -8, rot: -1.5, maxSpan: 12, firing: { tStart: 0.80, tEnd: 0.98 },
      },
    ],
    fleets: [],
    boats: [],
    arrows: [{ faction: "patriot", pts: [[14, 0], [30, -3], [48, -7]], width: 2.5, tStart: 0.64, tEnd: 0.96 }],
    battles: [{ x: 50, z: -7, r: 5.5, type: "musket", tStart: 0.78, tEnd: 0.98 }],
    fires: [
      { x: 10, z: 12, scale: 0.9 },
      { x: 18, z: 16, scale: 0.9 },
      { x: -4, z: 12, scale: 0.9 },
      { x: -10, z: 16, scale: 0.85 },
      { x: 26, z: 9, scale: 0.85 },
      { x: 4, z: 18, scale: 0.9 },
      { x: 14, z: 6, scale: 0.8 },
    ],
    camera: {
      pos: [[-10, 20, 38], [6, 18, 32], [18, 19, 28], [32, 22, 26]],
      target: [[8, 1.5, 6], [12, 1.5, 4], [16, 1.4, 0], [34, 1.2, -5]],
    },
    narration:
      "While British officers winter in occupied Philadelphia, Washington leads eleven thousand exhausted troops onto the wind-swept plateau of Valley Forge. Hunger, frostbite, and disease claim two thousand lives beside glowing campfires. Yet from that crucible emerges a disciplined fighting force. Baron von Steuben drills the ranks through mud and snow into coordinated bayonet battalions. When Britain evacuates Philadelphia in June, the reborn army catches them in blistering heat at Monmouth Court House and holds the field.",
  },

  // CH 7 — FRANCE ENTERS & THE GLOBAL WAR (NEWPORT & ATLANTIC)
  {
    id: 7,
    slug: "france-global-war",
    tickLabel: "1778 France",
    drawerTitle: "France Enters & The Global War",
    drawerYear: "1778 – 1780",
    dateHUD: "July 11, 1780",
    weatherIcon: "cloud",
    weatherHUD: "Fresh sea breeze, high swells",
    mood: "atlantic_breeze",
    musicMood: "french_fanfare",
    wind: 0.25,
    ocean: 0.56,
    snowIntensity: 0,
    seed: 17800711,
    heightAt: heightCh7,
    roads: [
      [[4, -8], [14, -14], [18, -32], [16, -60]],
      [[6, 2], [14, -4], [24, -12]],
    ],
    waterLabels: [
      { text: "Atlantic Ocean", x: 14, z: 36, rot: -0.14, curve: 0.1, width: 28 },
      { text: "Narragansett Bay", x: -10, z: -24, rot: -1.48, curve: -0.06, width: 20 },
    ],
    villages: [
      { cx: 5, cz: -14, count: 24, spread: 7.2, style: "colonial", steeple: true },
      { cx: -22, cz: -20, count: 8, spread: 4.5, style: "colonial" },
    ],
    camps: [{ cx: 14, cz: -2, rows: 5, cols: 8, rot: 0.18 }],
    forts: [{ x: 4, z: 3, radius: 4.2, type: "starfort", cannons: 6 }],
    forests: [
      { cx: 20, cz: -40, rx: 14, rz: 22, count: 280 },
      { cx: -24, cz: -38, rx: 7, rz: 18, count: 160 },
      { cx: -58, cz: -22, rx: 12, rz: 32, count: 260 },
      { cx: 22, cz: -8, rx: 9, rz: 10, count: 140 },
    ],
    armies: [
      {
        id: "ch7-rochambeau-march", faction: "french", type: "column", soldiers: 320, ranks: 4, flags: 4,
        route: [[0, -6], [6, -6], [12, -8], [18, -14], [18, -28]],
        tStart: 0.34, tEnd: 0.96,
      },
      { id: "ch7-french-parade", faction: "french", type: "line", soldiers: 200, ranks: 3, flags: 3, x: 11, z: 1, rot: -0.35, maxSpan: 13 },
      { id: "ch7-patriot-honor", faction: "patriot", type: "line", soldiers: 160, ranks: 2, flags: 2, x: 10, z: -18, rot: 2.6, maxSpan: 12 },
    ],
    fleets: [
      {
        faction: "french", mode: "sailing", count: 26, headingOverride: -0.82,
        route: [[42, 48], [18, 30], [-4, 10], [-8, -14]],
        spread: 18, tStart: 0.0, tEnd: 0.85,
      },
      {
        faction: "french", mode: "moored", count: 10,
        area: { cx: -7, cz: -14, rx: 6, rz: 12, heading: -0.75 },
      },
      {
        faction: "british", mode: "sailing", count: 8, headingOverride: -2.2,
        route: [[-34, 34], [-42, 44], [-52, 54]],
        spread: 10, tStart: 0.3, tEnd: 1.0,
      },
    ],
    boats: [{ cx: -1.5, cz: -6, count: 10, rot: 1.5, lineAngle: 1.55, spread: 3.4 }],
    arrows: [
      { faction: "french", pts: [[38, 42], [14, 24], [-4, 6], [-7, -12]], width: 3.4, tStart: 0.04, tEnd: 0.72 },
      { faction: "french", pts: [[2, -6], [14, -12], [18, -28]], width: 2.2, tStart: 0.56, tEnd: 0.96 },
    ],
    battles: [{ x: -16, z: 22, r: 6.0, type: "cannon", tStart: 0.48, tEnd: 0.72 }],
    fires: [],
    camera: {
      pos: [[-20, 26, 52], [-10, 22, 40], [-4, 20, 28], [4, 22, 20]],
      target: [[6, 0.8, 12], [4, 0.8, 2], [4, 1.0, -6], [8, 1.0, -14]],
    },
    narration:
      "News of Saratoga transforms a colonial rebellion into a world war. In February 1778, France signs a formal treaty of alliance—soon joined by Spain and the Dutch Republic. French gold, muskets, gunpowder, and towering ships-of-the-line surge westward across the Atlantic. No longer can the Royal Navy blockade America unchallenged. When General Rochambeau lands an expeditionary army at Newport in 1780, London is forced to scatter its fleet across the globe, setting the board for a decisive blow.",
  },

  // CH 8 — WAR IN THE SOUTH: COWPENS & GUILFORD
  {
    id: 8,
    slug: "war-in-the-south",
    tickLabel: "1780 South",
    drawerTitle: "War in the South: Cowpens & Guilford",
    drawerYear: "May 1780 – March 1781",
    dateHUD: "January 17, 1781",
    weatherIcon: "sun",
    weatherHUD: "Cool morning, rolling Piedmont",
    mood: "piedmont_morning",
    musicMood: "march_tense",
    wind: 0.2,
    ocean: 0.08,
    snowIntensity: 0,
    seed: 17810117,
    heightAt: heightCh8,
    roads: [
      [[0, 64], [1, 24], [2, 0], [0, -24], [-4, -64]],
      [[-52, 18], [-18, 6], [2, 0], [24, -6], [56, -16]],
    ],
    waterLabels: [
      { text: "Broad River", x: -16, z: -36, rot: -0.14, curve: 0.06, width: 20 },
    ],
    villages: [
      { cx: 18, cz: -14, count: 6, spread: 5.0, style: "farm" },
      { cx: -22, cz: 10, count: 6, spread: 5.0, style: "farm" },
      { cx: 30, cz: 14, count: 8, spread: 5.5, style: "colonial" },
    ],
    camps: [{ cx: -8, cz: -24, rows: 3, cols: 6, rot: 0.1 }],
    forts: [],
    forests: [
      { cx: -38, cz: -10, rx: 20, rz: 26, count: 380 },
      { cx: 40, cz: -8, rx: 20, rz: 26, count: 380 },
      { cx: -30, cz: 36, rx: 20, rz: 18, count: 280 },
      { cx: 34, cz: 38, rx: 20, rz: 18, count: 280 },
      { cx: 6, cz: -58, rx: 38, rz: 14, count: 300 },
    ],
    armies: [
      {
        id: "ch8-tarleton-center", faction: "british", type: "column", soldiers: 280, ranks: 5, flags: 3,
        route: [[0, 34], [1, 20], [1, 8], [1, -1]],
        tStart: 0.08, tEnd: 0.68, firing: { tStart: 0.24, tEnd: 0.85 },
      },
      {
        id: "ch8-british-flank", faction: "british", type: "line", soldiers: 140, ranks: 2, flags: 2,
        x: 9, z: 6, rot: 0.15, maxSpan: 11, firing: { tStart: 0.34, tEnd: 0.84 },
      },
      {
        id: "ch8-morgan-main", faction: "patriot", type: "line", soldiers: 240, ranks: 3, flags: 3,
        x: 1, z: -8, rot: 3.14, maxSpan: 16, firing: { tStart: 0.28, tEnd: 0.90 },
      },
      {
        id: "ch8-envelop-west", faction: "patriot", type: "column", soldiers: 190, ranks: 3, flags: 2,
        route: [[-10, -14], [-18, -4], [-15, 10], [-6, 14]],
        tStart: 0.42, tEnd: 0.90, firing: { tStart: 0.56, tEnd: 0.92 },
      },
      {
        id: "ch8-envelop-east", faction: "patriot", type: "column", soldiers: 190, ranks: 3, flags: 2,
        route: [[12, -14], [20, -4], [17, 10], [8, 14]],
        tStart: 0.44, tEnd: 0.92, firing: { tStart: 0.58, tEnd: 0.94 },
      },
    ],
    fleets: [],
    boats: [],
    arrows: [
      { faction: "british", pts: [[0, 32], [1, 14], [1, 0]], width: 2.5, tStart: 0.08, tEnd: 0.55 },
      { faction: "patriot", pts: [[-10, -12], [-20, 0], [-14, 14], [-4, 14]], width: 2.4, tStart: 0.45, tEnd: 0.92 },
      { faction: "patriot", pts: [[12, -12], [22, 0], [16, 14], [6, 14]], width: 2.4, tStart: 0.47, tEnd: 0.94 },
    ],
    battles: [
      { x: 1, z: 2, r: 8.5, type: "siege", tStart: 0.25, tEnd: 0.92 },
      { x: 10, z: 8, r: 5.5, type: "musket", tStart: 0.52, tEnd: 0.95 },
    ],
    fires: [],
    camera: {
      pos: [[-18, 25, 42], [-8, 22, 34], [8, 21, 32], [16, 24, 38]],
      target: [[0, 1.0, 4], [1, 1.0, 2], [1, 1.0, 0], [2, 1.0, 2]],
    },
    narration:
      "Seeking loyalist support, Britain shifts its main offensive south. Savannah and Charleston fall in devastating succession, and Gates is shattered at Camden. But the Carolina backcountry erupts in fierce partisan war. Frontiersmen crush a loyalist force at Kings Mountain. At Cowpens, Daniel Morgan springs a textbook double envelopment that annihilates Tarleton's elite legion. Then Nathanael Greene leads Cornwallis on an exhausting chase across North Carolina, bleeding the British army dry at Guilford Court House.",
  },

  // CH 9 — THE TRAP AT YORKTOWN (NIGHT SIEGE SHOWSTOPPER!)
  {
    id: 9,
    slug: "yorktown",
    tickLabel: "1781 Yorktown",
    drawerTitle: "The Trap at Yorktown",
    drawerYear: "August – October 1781",
    dateHUD: "October 14, 1781",
    weatherIcon: "moon",
    weatherHUD: "Clear night, heavy bombardment",
    mood: "night_siege",
    musicMood: "siege_epic",
    wind: 0.28,
    ocean: 0.36,
    snowIntensity: 0,
    seed: 17811014,
    heightAt: heightCh9,
    siegeParallels: [
      [[-24, 16], [-12, 20], [2, 20], [16, 14]],
      [[-14, 10], [-4, 12], [8, 10], [14, 4]],
    ],
    roads: [
      [[-58, 28], [-24, 16], [-6, 4]],
      [[-6, 4], [6, 14], [14, 38]],
    ],
    waterLabels: [
      { text: "York River", x: -4, z: -18, rot: 0.08, curve: -0.05, width: 20 },
      { text: "Chesapeake Bay", x: 38, z: -12, rot: -0.18, curve: 0.1, width: 24 },
    ],
    villages: [
      { cx: -6, cz: -3, count: 18, spread: 5.8, style: "colonial", litWindows: true },
      { cx: 0, cz: -31, count: 7, spread: 4.0, style: "colonial" },
    ],
    camps: [
      { cx: -22, cz: 30, rows: 5, cols: 7, rot: 0.25 },
      { cx: 8, cz: 30, rows: 5, cols: 7, rot: -0.2 },
    ],
    forts: [
      { x: -5, z: -1, radius: 5.8, type: "starfort", cannons: 10 },
      { x: 11, z: 3, radius: 2.8, type: "redoubt", cannons: 4 },
      { x: 6, z: 7, radius: 2.8, type: "redoubt", cannons: 4 },
      { x: -12, z: 18, radius: 3.4, type: "battery", cannons: 6 },
      { x: 6, z: 18, radius: 3.4, type: "battery", cannons: 6 },
    ],
    forests: [
      { cx: -50, cz: 4, rx: 18, rz: 20, count: 280 },
      { cx: -44, cz: 46, rx: 24, rz: 20, count: 320 },
      { cx: 4, cz: 52, rx: 24, rz: 16, count: 260 },
      { cx: -14, cz: -52, rx: 36, rz: 18, count: 360 },
    ],
    armies: [
      {
        id: "ch9-hamilton-assault", faction: "patriot", type: "column", soldiers: 240, ranks: 4, flags: 3,
        route: [[12, 22], [13, 14], [12, 7], [11, 3]],
        tStart: 0.35, tEnd: 0.94, firing: { tStart: 0.45, tEnd: 0.96 },
      },
      {
        id: "ch9-french-assault", faction: "french", type: "column", soldiers: 240, ranks: 4, flags: 3,
        route: [[-14, 24], [-6, 16], [2, 11], [6, 7]],
        tStart: 0.32, tEnd: 0.92, firing: { tStart: 0.44, tEnd: 0.96 },
      },
      {
        id: "ch9-allied-parallel", faction: "patriot", type: "line", soldiers: 180, ranks: 2, flags: 2,
        x: -6, z: 13, rot: -0.1, maxSpan: 15, firing: { tStart: 0.20, tEnd: 0.98 },
      },
      {
        id: "ch9-french-west", faction: "french", type: "line", soldiers: 160, ranks: 2, flags: 2,
        x: -18, z: 8, rot: 0.72, maxSpan: 13, firing: { tStart: 0.24, tEnd: 0.98 },
      },
      {
        id: "ch9-cornwallis", faction: "british", type: "line", soldiers: 220, ranks: 3, flags: 3,
        x: -4, z: 2.5, rot: 3.05, maxSpan: 16, firing: { tStart: 0.25, tEnd: 0.94 },
      },
    ],
    fleets: [
      {
        faction: "french", mode: "moored", count: 24,
        area: { cx: 34, cz: -12, rx: 14, rz: 18, heading: -0.95 },
      },
      {
        faction: "french", mode: "moored", count: 6,
        area: { cx: 14, cz: -17, rx: 7, rz: 4, heading: -1.1 },
      },
      {
        faction: "british", mode: "sailing", count: 6, headingOverride: 0.8,
        route: [[52, -32], [58, -24], [64, -10]],
        spread: 7, tStart: 0.22, tEnd: 0.85,
      },
    ],
    boats: [],
    arrows: [
      { faction: "patriot", pts: [[14, 28], [13, 16], [11, 5]], width: 2.4, tStart: 0.30, tEnd: 0.92 },
      { faction: "french", pts: [[-20, 26], [-10, 14], [4, 7]], width: 2.4, tStart: 0.28, tEnd: 0.90 },
      { faction: "french", pts: [[48, 20], [40, -6], [24, -18]], width: 3.0, tStart: 0.12, tEnd: 0.72 },
    ],
    battles: [
      { x: -5, z: -1, r: 8.0, type: "night_siege", from: [{ x: -12, z: 18 }, { x: 6, z: 18 }, { x: -18, z: 10 }, { x: 14, z: 12 }], tStart: 0.08, tEnd: 1.0 },
      { x: 10, z: 4, r: 4.5, type: "night_siege", from: [{ x: 12, z: 16 }, { x: 4, z: 16 }], tStart: 0.38, tEnd: 1.0 },
    ],
    fires: [
      { x: -5, z: -2, scale: 1.45 },
      { x: 11, z: 3, scale: 1.1 },
      { x: -12, z: 18, scale: 0.9 },
      { x: 6, z: 18, scale: 0.9 },
      { x: -20, z: 28, scale: 0.85 },
      { x: 8, z: 28, scale: 0.85 },
    ],
    camera: {
      pos: [[22, 25, 44], [14, 22, 38], [8, 20, 34], [26, 23, 36]],
      target: [[4, 1.2, 2], [2, 1.2, 2], [3, 1.2, 0], [10, 1.0, -4]],
    },
    narration:
      "Summer 1781. Cornwallis fortifies the Virginia tobacco port of Yorktown, waiting for the Royal Navy. Instead, the jaws of a continental trap snap shut. Washington and Rochambeau steal away from New York on a breathtaking four-hundred-mile march south. At sea, Admiral de Grasse's French fleet drives off the British at the Battle of the Capes, sealing the Chesapeake Bay. For twenty nights, allied mortar shells arch across the dark sky until Redoubt Ten falls—and Cornwallis asks for terms.",
  },

  // CH 10 — INDEPENDENCE WON: TREATY OF PARIS & EVACUATION DAY
  {
    id: 10,
    slug: "treaty-of-paris",
    tickLabel: "1783",
    drawerTitle: "Independence Won: Treaty of Paris",
    drawerYear: "1782 – September 1783",
    dateHUD: "November 25, 1783",
    weatherIcon: "sun",
    weatherHUD: "Crisp autumn dawn, clear skies",
    mood: "golden_dawn",
    musicMood: "finale",
    wind: 0.14,
    ocean: 0.34,
    snowIntensity: 0,
    seed: 17831125,
    heightAt: heightCh10,
    roads: [
      [[0, -68], [0, -34], [-1, -16]],
      [[24, -18], [36, -8], [56, -2]],
    ],
    waterLabels: [
      { text: "New York Harbor", x: -11, z: -2, rot: -0.18, curve: 0.06, width: 20 },
      { text: "The Narrows", x: -2, z: 42, rot: -1.45, curve: -0.06, width: 17 },
      { text: "East River", x: 14, z: -24, rot: -1.32, curve: 0.05, width: 16 },
    ],
    villages: [
      { cx: -1, cz: -22, count: 34, spread: 8.6, style: "colonial", steeple: true },
      { cx: 26, cz: -14, count: 16, spread: 6.5, style: "colonial" },
      { cx: -32, cz: 30, count: 10, spread: 5.5, style: "colonial" },
    ],
    camps: [],
    forts: [
      { x: -1, z: -13, radius: 3.5, type: "starfort", cannons: 6 },
      { x: 0, z: 3, radius: 2.5, type: "redoubt", cannons: 4 },
    ],
    forests: [
      { cx: 44, cz: 10, rx: 22, rz: 32, count: 380 },
      { cx: -46, cz: 26, rx: 22, rz: 28, count: 360 },
      { cx: -48, cz: -32, rx: 18, rz: 26, count: 280 },
      { cx: 42, cz: -38, rx: 20, rz: 20, count: 240 },
    ],
    armies: [
      {
        id: "ch10-victory-march", faction: "patriot", type: "column", soldiers: 360, ranks: 4, flags: 5,
        route: [[0, -56], [0, -34], [-1, -20], [-1, -15]],
        tStart: 0.04, tEnd: 0.85,
      },
      { id: "ch10-battery-parade", faction: "patriot", type: "line", soldiers: 180, ranks: 2, flags: 4, x: 25, z: -10, rot: -1.55, maxSpan: 14 },
    ],
    fleets: [
      // Grand British Evacuation Armada gliding out across New York Harbor & The Narrows in full view!
      {
        faction: "british", mode: "sailing", count: 22, headingOverride: -0.78,
        route: [[-14, 2], [-12, 18], [-6, 36], [-2, 54]],
        spread: 17, tStart: 0.0, tEnd: 1.0,
      },
      {
        faction: "british", mode: "moored", count: 10,
        area: { cx: -11, cz: 22, rx: 9, rz: 14, heading: -0.85 },
      },
    ],
    boats: [
      { cx: -8.2, cz: -14.5, count: 6, rot: -1.3, lineAngle: 1.35, spread: 2.2, inWater: true },
    ],
    arrows: [
      { faction: "patriot", pts: [[0, -50], [0, -28], [-1, -14]], width: 2.5, tStart: 0.08, tEnd: 0.72 },
      { faction: "british", pts: [[-11, 2], [-9, 20], [-4, 42]], width: 2.4, tStart: 0.14, tEnd: 0.96 },
    ],
    battles: [],
    fires: [],
    camera: {
      // Lower majestic sunrise perspective showcasing Manhattan, victorious Continentals & departing 32-ship armada!
      pos: [[-26, 22, 52], [-18, 21, 44], [-8, 19, 36], [8, 24, 46]],
      target: [[-2, 1.0, 2], [-3, 1.0, -4], [-2, 1.2, -10], [-2, 1.0, 6]],
    },
    narration:
      "The guns fall silent along the York River, and the will of Parliament breaks. Across the thirteen states, war-weary towns wait as diplomats bargain through 1782 and into the following year. On September third, 1783, the Treaty of Paris is signed—recognizing the United States as a free, sovereign nation stretching to the Mississippi River. That November, the last British transports slip away from New York Harbor. Eight brutal years of sacrifice give way to the dawn of a new republic.",
  },
];

export function buildSubtitleChunks(text, durationSec) {
  const raw = text.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
  const chunks = [];
  for (const s of raw) {
    if (s.length > 105 && s.includes("—")) {
      const parts = s.split("—");
      chunks.push(`${parts[0].trim()}—`);
      chunks.push(parts.slice(1).join("—").trim());
    } else if (s.length > 118) {
      const mid = s.lastIndexOf(",", Math.floor(s.length * 0.58));
      if (mid > 36 && mid < s.length - 30) {
        chunks.push(s.slice(0, mid + 1).trim());
        chunks.push(s.slice(mid + 1).trim());
      } else {
        chunks.push(s);
      }
    } else {
      chunks.push(s);
    }
  }
  const totalChars = chunks.reduce((a, s) => a + s.length, 0) || 1;
  let elapsed = 0;
  return chunks.map((s) => {
    const start = elapsed;
    const share = (s.length / totalChars) * durationSec;
    elapsed += share;
    return { tStart: start, tEnd: elapsed, text: s };
  });
}
