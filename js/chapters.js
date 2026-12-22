/**
 * All 10 historical chapters (1775-1783) for the American Revolution 3D Campaign Film.
 * Camera positions use world coordinates (Y-up, -Z = North, +X = East).
 * Coordinates referenced via LOCATIONS or [lon, lat].
 */

import { LOCATIONS, project } from "./geoData.js";

function ll(lon, lat) {
  return project(lon, lat);
}

export const MOOD_PRESETS = {
  dawn: {
    skyTop: 0x16243d,
    skyBottom: 0xd98a5b,
    fogColor: 0x3b4860,
    fogDensity: 0.0052,
    sunColor: 0xffc78a,
    sunIntensity: 2.35,
    sunPos: [70, 32, -18],
    hemiSky: 0x8fb0db,
    hemiGround: 0x3a2d22,
    hemiIntensity: 0.9,
    snow: 0.0,
    autumn: 0.0,
    oceanDeep: 0x08233d,
    oceanShallow: 0x1f627e,
    exposure: 1.08,
  },
  dusk: {
    skyTop: 0x0d172c,
    skyBottom: 0xb65239,
    fogColor: 0x2c2e43,
    fogDensity: 0.0056,
    sunColor: 0xff8c52,
    sunIntensity: 2.2,
    sunPos: [-65, 22, 15],
    hemiSky: 0x6b7fa8,
    hemiGround: 0x3b221a,
    hemiIntensity: 0.8,
    snow: 0.08,
    autumn: 0.0,
    oceanDeep: 0x071a30,
    oceanShallow: 0x1b4b63,
    exposure: 1.06,
  },
  storm: {
    skyTop: 0x0f1826,
    skyBottom: 0x3f4e63,
    fogColor: 0x222c3c,
    fogDensity: 0.0064,
    sunColor: 0xc2d1e5,
    sunIntensity: 1.65,
    sunPos: [30, 58, 45],
    hemiSky: 0x6e85a3,
    hemiGround: 0x26292e,
    hemiIntensity: 0.95,
    snow: 0.0,
    autumn: 0.0,
    oceanDeep: 0x051424,
    oceanShallow: 0x15394c,
    exposure: 1.02,
  },
  winter: {
    skyTop: 0x0e192c,
    skyBottom: 0x4c6585,
    fogColor: 0x26354a,
    fogDensity: 0.0058,
    sunColor: 0xcfe2ff,
    sunIntensity: 1.55,
    sunPos: [-45, 34, 35],
    hemiSky: 0x7b98bf,
    hemiGround: 0x2d3847,
    hemiIntensity: 0.9,
    snow: 0.92,
    autumn: 0.0,
    oceanDeep: 0x06182c,
    oceanShallow: 0x16445d,
    exposure: 1.0,
  },
  autumn: {
    skyTop: 0x182b47,
    skyBottom: 0xd19b60,
    fogColor: 0x3d4859,
    fogDensity: 0.005,
    sunColor: 0xffd093,
    sunIntensity: 2.35,
    sunPos: [-30, 40, 48],
    hemiSky: 0x9eb4cc,
    hemiGround: 0x4d3420,
    hemiIntensity: 0.92,
    snow: 0.0,
    autumn: 0.85,
    oceanDeep: 0x09243d,
    oceanShallow: 0x215c73,
    exposure: 1.08,
  },
  strategic: {
    skyTop: 0x0e1d36,
    skyBottom: 0x4c7399,
    fogColor: 0x1f314a,
    fogDensity: 0.0038,
    sunColor: 0xffe4b8,
    sunIntensity: 2.3,
    sunPos: [82, 52, 26],
    hemiSky: 0x96bce8,
    hemiGround: 0x2e352d,
    hemiIntensity: 0.95,
    snow: 0.0,
    autumn: 0.15,
    oceanDeep: 0x07213b,
    oceanShallow: 0x1d6887,
    exposure: 1.1,
  },
  night_siege: {
    skyTop: 0x04070f,
    skyBottom: 0x14192b,
    fogColor: 0x090d1a,
    fogDensity: 0.0058,
    sunColor: 0x7693d1,
    sunIntensity: 0.72,
    sunPos: [25, 42, -28],
    hemiSky: 0x243658,
    hemiGround: 0x1c120d,
    hemiIntensity: 0.55,
    snow: 0.0,
    autumn: 0.12,
    oceanDeep: 0x030a17,
    oceanShallow: 0x0c243a,
    exposure: 1.04,
  },
  golden: {
    skyTop: 0x16294a,
    skyBottom: 0xf2b56b,
    fogColor: 0x475061,
    fogDensity: 0.004,
    sunColor: 0xffd58f,
    sunIntensity: 2.65,
    sunPos: [88, 34, 14],
    hemiSky: 0xaad0f5,
    hemiGround: 0x473926,
    hemiIntensity: 1.0,
    snow: 0.0,
    autumn: 0.25,
    oceanDeep: 0x092947,
    oceanShallow: 0x267999,
    exposure: 1.12,
  },
};

export const CHAPTERS = [
  {
    id: 1,
    date: "April 1775",
    shortTitle: "Lexington",
    title: "The Spark at Lexington & Concord",
    theater: "Massachusetts Bay · Dawn",
    mood: "dawn",
    musicMood: "march_tense",
    wind: 0.15,
    ocean: 0.28,
    snowIntensity: 0,
    strength: { patriot: 14000, british: 4000, french: 0, momentum: 0.42 },
    activeLocations: ["boston", "lexington", "bunkerHill", "ticonderoga"],
    controlOverrides: {
      boston: "british", lexington: "patriot", bunkerHill: "patriot", newYork: "patriot",
    },
    camera: {
      start: { pos: [41, 20, -12], target: [26.5, 0.8, -32.5] },
      end: { pos: [33, 14, -18], target: [25.5, 0.8, -33.2] },
    },
    armies: [
      {
        id: "ch1-brit",
        faction: "british",
        label: "British Column",
        route: [ll(-71.06, 42.36), ll(-71.22, 42.44), ll(-71.36, 42.47), ll(-71.22, 42.42), ll(-71.06, 42.36)],
        tStart: 0.06, tEnd: 0.94, units: 6,
      },
      {
        id: "ch1-pat",
        faction: "patriot",
        label: "Minutemen",
        route: [ll(-71.65, 42.55), ll(-71.40, 42.47), ll(-71.24, 42.44)],
        tStart: 0.18, tEnd: 0.88, units: 7,
      },
    ],
    fleets: [
      {
        id: "ch1-rn",
        faction: "british",
        route: [ll(-69.5, 42.1), ll(-70.4, 42.32), ll(-70.82, 42.36)],
        tStart: 0.0, tEnd: 0.85, ships: 2,
      },
    ],
    battles: [
      { at: ll(-71.35, 42.47), intensity: 0.9, radius: 1.8, tStart: 0.34, tEnd: 0.78, type: "musket" },
      { at: ll(-71.22, 42.44), intensity: 0.65, radius: 2.0, tStart: 0.56, tEnd: 0.92, type: "musket" },
    ],
    fires: [],
    sfxCues: { musketRate: 0.55, cannonRate: 0.08 },
    narration:
      "April, 1775. Across Massachusetts Bay, a decade of taxation and rising anger finally strikes a spark. Before dawn, British regulars march west from Boston to seize Patriot powder stores at Concord. Riders gallop through the dark to warn the countryside. On Lexington Green, a single shot shatters the silence—heard round the world. Driven back under fierce militia fire along Battle Road, the Crown retreats into Boston, and thirteen colonies cross the point of no return.",
  },
  {
    id: 2,
    date: "June 1775 – March 1776",
    shortTitle: "Boston",
    title: "Bunker Hill & The Siege of Boston",
    theater: "New England · Winter",
    mood: "dusk",
    musicMood: "march_solemn",
    wind: 0.3,
    ocean: 0.35,
    snowIntensity: 0.35,
    strength: { patriot: 18500, british: 11000, french: 0, momentum: 0.50 },
    activeLocations: ["boston", "bunkerHill", "ticonderoga", "lexington"],
    controlOverrides: {
      boston: "patriot", bunkerHill: "british", ticonderoga: "patriot",
    },
    camera: {
      start: { pos: [34, 18, -14], target: [25, 1.0, -34] },
      end: { pos: [40, 24, -10], target: [20, 1.0, -36] },
    },
    armies: [
      {
        id: "ch2-knox",
        faction: "patriot",
        label: "Knox Artillery Train",
        route: [ll(-73.39, 43.84), ll(-73.25, 42.95), ll(-72.45, 42.45), ll(-71.55, 42.32), ll(-71.08, 42.32)],
        tStart: 0.32, tEnd: 0.85, units: 5,
      },
      {
        id: "ch2-brit",
        faction: "british",
        label: "British Regulars",
        route: [ll(-71.05, 42.35), ll(-71.06, 42.41)],
        tStart: 0.05, tEnd: 0.48, units: 6,
      },
    ],
    fleets: [
      {
        id: "ch2-evac",
        faction: "british",
        route: [ll(-70.85, 42.35), ll(-69.5, 42.6), ll(-67.2, 43.4), ll(-65.0, 44.1)],
        tStart: 0.72, tEnd: 1.0, ships: 5,
      },
    ],
    battles: [
      { at: ll(-71.06, 42.41), intensity: 1.0, radius: 2.0, tStart: 0.06, tEnd: 0.50, type: "siege" },
      { at: ll(-71.06, 42.35), intensity: 0.65, radius: 2.2, tStart: 0.68, tEnd: 0.88, type: "cannon" },
    ],
    fires: [
      { at: ll(-71.05, 42.39), scale: 1.25 },
    ],
    sfxCues: { musketRate: 0.65, cannonRate: 0.45 },
    narration:
      "By June, colonial militiamen fortify the heights above Boston. On Breed's and Bunker Hill, twice the Redcoats charge into blazing musket volleys and twice they break. Charlestown burns beneath a pall of black smoke. The British win the ground, but at a shattering price of over a thousand casualties. That winter, Henry Knox drags sixty tons of captured cannon from Fort Ticonderoga across frozen rivers. When those guns crown Dorchester Heights in March, the Royal Navy sails out of Boston Harbor.",
  },
  {
    id: 3,
    date: "July – November 1776",
    shortTitle: "New York",
    title: "The Empire Strikes: New York & Retreat",
    theater: "Mid-Atlantic · Storm",
    mood: "storm",
    musicMood: "ominous",
    wind: 0.38,
    ocean: 0.55,
    snowIntensity: 0,
    strength: { patriot: 19000, british: 32000, french: 0, momentum: 0.24 },
    activeLocations: ["newYork", "philadelphia", "trenton", "newport"],
    controlOverrides: {
      newYork: "british", trenton: "british", newport: "british", philadelphia: "patriot",
    },
    camera: {
      start: { pos: [34, 24, 14], target: [8, 0.8, -19] },
      end: { pos: [20, 26, 18], target: [4, 0.8, -14] },
    },
    armies: [
      {
        id: "ch3-brit",
        faction: "british",
        label: "Howe's Army",
        route: [ll(-74.08, 40.60), ll(-73.92, 40.68), ll(-74.0, 40.76), ll(-74.35, 40.52), ll(-74.76, 40.22)],
        tStart: 0.22, tEnd: 0.94, units: 9,
      },
      {
        id: "ch3-wash",
        faction: "patriot",
        label: "Washington Retreats",
        route: [ll(-73.97, 40.72), ll(-73.85, 41.05), ll(-74.18, 40.82), ll(-74.55, 40.42), ll(-75.05, 40.15)],
        tStart: 0.3, tEnd: 0.98, units: 6,
      },
    ],
    fleets: [
      {
        id: "ch3-armada1",
        faction: "british",
        route: [ll(-69.0, 39.4), ll(-71.8, 39.95), ll(-73.75, 40.48)],
        tStart: 0.0, tEnd: 0.58, ships: 6,
      },
      {
        id: "ch3-armada2",
        faction: "british",
        route: [ll(-69.6, 40.2), ll(-72.0, 40.3), ll(-73.95, 40.56)],
        tStart: 0.05, tEnd: 0.65, ships: 4,
      },
    ],
    battles: [
      { at: ll(-73.96, 40.68), intensity: 1.0, radius: 2.5, tStart: 0.28, tEnd: 0.72, type: "siege" },
      { at: ll(-73.82, 41.02), intensity: 0.6, radius: 2.0, tStart: 0.55, tEnd: 0.85, type: "musket" },
    ],
    fires: [
      { at: ll(-74.01, 40.70), scale: 1.05 },
    ],
    sfxCues: { musketRate: 0.55, cannonRate: 0.65 },
    narration:
      "As Philadelphia declares independence in July 1776, the greatest invasion force ever sent to North America arrives off Staten Island—hundreds of British warships and thirty-two thousand troops, bolstered by Hessian mercenaries. Outflanked at Long Island, battered at Kips Bay and White Plains, George Washington's young Continental Army narrowly escapes annihilation. Stripped of forts and running low on boots and powder, the ragged survivors retreat south across New Jersey into the bitter shadow of defeat.",
  },
  {
    id: 4,
    date: "Dec 1776 – Jan 1777",
    shortTitle: "Trenton",
    title: "Crossing the Delaware: Trenton & Princeton",
    theater: "New Jersey · Blizzard",
    mood: "winter",
    musicMood: "resolve",
    wind: 0.65,
    ocean: 0.3,
    snowIntensity: 1.0,
    strength: { patriot: 6500, british: 28000, french: 0, momentum: 0.44 },
    activeLocations: ["trenton", "princeton", "philadelphia", "newYork"],
    controlOverrides: {
      trenton: "patriot", princeton: "patriot", newYork: "british", philadelphia: "patriot",
    },
    camera: {
      start: { pos: [14, 15, 2], target: [2.2, 0.8, -16.5] },
      end: { pos: [10, 12.5, -2], target: [3.2, 0.8, -17.6] },
    },
    armies: [
      {
        id: "ch4-wash",
        faction: "patriot",
        label: "Washington's Strike",
        route: [ll(-75.02, 40.28), ll(-74.87, 40.30), ll(-74.76, 40.22), ll(-74.66, 40.35), ll(-74.52, 40.68)],
        tStart: 0.14, tEnd: 0.94, units: 7,
      },
      {
        id: "ch4-corn",
        faction: "british",
        label: "Hessians / Cornwallis",
        route: [ll(-74.40, 40.48), ll(-74.66, 40.35), ll(-74.74, 40.22)],
        tStart: 0.38, tEnd: 0.82, units: 5,
      },
    ],
    fleets: [],
    battles: [
      { at: ll(-74.76, 40.22), intensity: 1.0, radius: 1.8, tStart: 0.36, tEnd: 0.68, type: "siege" },
      { at: ll(-74.66, 40.35), intensity: 0.85, radius: 1.8, tStart: 0.68, tEnd: 0.95, type: "musket" },
    ],
    fires: [
      { at: ll(-74.88, 40.30), scale: 0.8 }, // Crossing lanterns
      { at: ll(-74.75, 40.21), scale: 0.95 },
    ],
    sfxCues: { musketRate: 0.6, cannonRate: 0.5 },
    narration:
      "Christmas night, 1776. With enlistments expiring in days, the Revolution hangs by a thread. Through howling sleet and churning ice, Washington ferries twenty-four hundred soldiers across the dark Delaware River. Nine miles of frozen road lead to Trenton, where a Hessian garrison wakes to thunderous cannon fire and bayonet charges. Days later, slipping past Cornwallis's campfires by night, the Continentals strike again at Princeton. In ten winter days, the cause is reborn.",
  },
  {
    id: 5,
    date: "June – October 1777",
    shortTitle: "Saratoga",
    title: "Saratoga: The Turning Point",
    theater: "Hudson Valley · Autumn",
    mood: "autumn",
    musicMood: "march_bright",
    wind: 0.25,
    ocean: 0.22,
    snowIntensity: 0,
    strength: { patriot: 16500, british: 12000, french: 0, momentum: 0.58 },
    activeLocations: ["saratoga", "ticonderoga", "quebec", "newYork"],
    controlOverrides: {
      saratoga: "patriot", ticonderoga: "british", newYork: "british", philadelphia: "british",
    },
    camera: {
      start: { pos: [26, 26, -15], target: [8.5, 1.4, -39.0] },
      end: { pos: [21, 18, -22], target: [10.0, 1.2, -37.2] },
    },
    armies: [
      {
        id: "ch5-burg",
        faction: "british",
        label: "Burgoyne's Advance",
        route: [ll(-73.32, 45.0), ll(-73.39, 43.84), ll(-73.55, 43.45), ll(-73.63, 43.00)],
        tStart: 0.06, tEnd: 0.62, units: 7,
      },
      {
        id: "ch5-gates",
        faction: "patriot",
        label: "Gates & Arnold",
        route: [ll(-73.78, 42.65), ll(-73.68, 42.88), ll(-73.63, 43.00)],
        tStart: 0.18, tEnd: 0.72, units: 8,
      },
      {
        id: "ch5-morgan",
        faction: "patriot",
        label: "Flank Encirclement",
        route: [ll(-74.15, 42.95), ll(-73.82, 43.08), ll(-73.62, 43.04)],
        tStart: 0.35, tEnd: 0.85, units: 5,
      },
    ],
    fleets: [],
    battles: [
      { at: ll(-73.63, 43.00), intensity: 1.0, radius: 2.3, tStart: 0.42, tEnd: 0.88, type: "siege" },
    ],
    fires: [
      { at: ll(-73.63, 43.01), scale: 0.9 },
    ],
    sfxCues: { musketRate: 0.75, cannonRate: 0.45 },
    narration:
      "In 1777, London launches a grand strategy to sever New England along the Hudson. General John Burgoyne drives south from Canada, seizing Fort Ticonderoga—only to bleed time and supplies inside the deep autumn forests of New York. At Freeman's Farm and Bemis Heights, Continental regulars and riflemen break the British advance. Surrounded near Saratoga in October, Burgoyne surrenders an entire army of nearly six thousand men. Across the Atlantic, Versailles finally sees that America can win.",
  },
  {
    id: 6,
    date: "Dec 1777 – June 1778",
    shortTitle: "Valley Forge",
    title: "Valley Forge & The Forge of an Army",
    theater: "Pennsylvania · Winter→Spring",
    mood: "winter",
    musicMood: "march_solemn",
    wind: 0.55,
    ocean: 0.25,
    snowIntensity: 0.75,
    strength: { patriot: 12000, british: 18000, french: 0, momentum: 0.54 },
    activeLocations: ["valleyForge", "philadelphia", "monmouth", "newYork"],
    controlOverrides: {
      valleyForge: "patriot", philadelphia: "patriot", monmouth: "patriot", newYork: "british",
    },
    camera: {
      start: { pos: [10, 14, 1], target: [-1.2, 1.0, -15.5] },
      end: { pos: [16, 15, 0], target: [2.5, 0.9, -15.5] },
    },
    armies: [
      {
        id: "ch6-pat",
        faction: "patriot",
        label: "Reborn Continentals",
        route: [ll(-75.45, 40.10), ll(-75.15, 40.15), ll(-74.68, 40.25), ll(-74.29, 40.26)],
        tStart: 0.55, tEnd: 0.96, units: 7,
      },
      {
        id: "ch6-brit",
        faction: "british",
        label: "Clinton Evacuates",
        route: [ll(-75.16, 39.95), ll(-74.75, 40.06), ll(-74.29, 40.26), ll(-74.01, 40.66)],
        tStart: 0.50, tEnd: 0.96, units: 7,
      },
    ],
    fleets: [],
    battles: [
      { at: ll(-74.29, 40.26), intensity: 0.85, radius: 2.0, tStart: 0.70, tEnd: 0.98, type: "musket" },
    ],
    fires: [
      { at: ll(-75.45, 40.10), scale: 1.2 },
      { at: ll(-75.38, 40.05), scale: 0.75 },
      { at: ll(-75.52, 40.14), scale: 0.7 },
    ],
    sfxCues: { musketRate: 0.35, cannonRate: 0.25 },
    narration:
      "While British officers winter in occupied Philadelphia, Washington leads eleven thousand exhausted troops onto the wind-swept plateau of Valley Forge. Hunger, frostbite, and disease claim two thousand lives beside glowing campfires. Yet from that crucible emerges a disciplined fighting force. Baron von Steuben drills the ranks through mud and snow into coordinated bayonet battalions. When Britain evacuates Philadelphia in June, the reborn army catches them in blistering heat at Monmouth Court House and holds the field.",
  },
  {
    id: 7,
    date: "1778 – 1780",
    shortTitle: "France",
    title: "France Enters & The Global War",
    theater: "Atlantic Theater · Strategic",
    mood: "strategic",
    musicMood: "french_fanfare",
    wind: 0.22,
    ocean: 0.45,
    snowIntensity: 0,
    strength: { patriot: 18000, british: 34000, french: 12000, momentum: 0.60 },
    activeLocations: ["newport", "boston", "newYork", "charleston", "savannah"],
    controlOverrides: {
      newport: "french", newYork: "british", boston: "patriot", savannah: "british",
    },
    camera: {
      start: { pos: [70, 56, 40], target: [8, 0.0, -8] },
      end: { pos: [52, 40, 20], target: [16, 0.5, -20] },
    },
    armies: [
      {
        id: "ch7-fr",
        faction: "french",
        label: "Rochambeau's Corps",
        route: [ll(-71.31, 41.49), ll(-71.85, 41.35), ll(-72.8, 41.28)],
        tStart: 0.62, tEnd: 0.96, units: 6,
      },
    ],
    fleets: [
      {
        id: "ch7-fr-fleet1",
        faction: "french",
        route: [ll(-63.5, 36.8), ll(-67.2, 38.6), ll(-70.2, 40.3), ll(-71.31, 41.49)],
        tStart: 0.06, tEnd: 0.72, ships: 6,
      },
      {
        id: "ch7-fr-fleet2",
        faction: "french",
        route: [ll(-63.0, 34.2), ll(-68.0, 34.8), ll(-74.0, 35.8), ll(-75.2, 37.8)],
        tStart: 0.25, tEnd: 0.95, ships: 4,
      },
      {
        id: "ch7-uk-fleet",
        faction: "british",
        route: [ll(-73.7, 40.5), ll(-70.5, 38.5), ll(-67.8, 35.5), ll(-66.0, 32.2)],
        tStart: 0.35, tEnd: 0.98, ships: 4,
      },
    ],
    battles: [
      { at: ll(-71.31, 41.49), intensity: 0.45, radius: 1.8, tStart: 0.45, tEnd: 0.75, type: "cannon" },
    ],
    fires: [],
    sfxCues: { musketRate: 0.12, cannonRate: 0.28 },
    narration:
      "News of Saratoga transforms a colonial rebellion into a world war. In February 1778, France signs a formal treaty of alliance—soon joined by Spain and the Dutch Republic. French gold, muskets, gunpowder, and towering ships-of-the-line surge westward across the Atlantic. No longer can the Royal Navy blockade America unchallenged. When General Rochambeau lands an expeditionary army at Newport in 1780, London is forced to scatter its fleet across the globe, setting the board for a decisive blow.",
  },
  {
    id: 8,
    date: "May 1780 – March 1781",
    shortTitle: "South",
    title: "War in the South: Cowpens & Guilford",
    theater: "The Carolinas · Campaign",
    mood: "dawn",
    musicMood: "march_tense",
    wind: 0.22,
    ocean: 0.32,
    snowIntensity: 0,
    strength: { patriot: 14500, british: 19000, french: 8000, momentum: 0.62 },
    activeLocations: ["savannah", "charleston", "camden", "kingsMountain", "cowpens", "guilford"],
    controlOverrides: {
      savannah: "british", charleston: "british", camden: "british",
      kingsMountain: "patriot", cowpens: "patriot", guilford: "patriot",
    },
    camera: {
      start: { pos: [-8, 34, 62], target: [-30, 1.0, 29] },
      end: { pos: [-16, 28, 42], target: [-29, 1.4, 17] },
    },
    armies: [
      {
        id: "ch8-corn",
        faction: "british",
        label: "Cornwallis Northward",
        route: [ll(-79.93, 32.78), ll(-80.61, 34.25), ll(-80.95, 35.10), ll(-79.84, 36.13), ll(-77.8, 36.5), ll(-76.51, 37.24)],
        tStart: 0.14, tEnd: 0.96, units: 7,
      },
      {
        id: "ch8-greene",
        faction: "patriot",
        label: "Morgan & Greene",
        route: [ll(-81.81, 35.14), ll(-81.2, 35.4), ll(-80.3, 35.85), ll(-79.84, 36.13)],
        tStart: 0.42, tEnd: 0.95, units: 7,
      },
    ],
    fleets: [
      {
        id: "ch8-rn",
        faction: "british",
        route: [ll(-76.0, 31.8), ll(-78.5, 32.2), ll(-79.85, 32.72)],
        tStart: 0.0, tEnd: 0.45, ships: 3,
      },
    ],
    battles: [
      { at: ll(-79.93, 32.78), intensity: 0.75, radius: 2.0, tStart: 0.08, tEnd: 0.34, type: "siege" },
      { at: ll(-81.39, 35.14), intensity: 0.65, radius: 1.6, tStart: 0.36, tEnd: 0.60, type: "musket" },
      { at: ll(-81.81, 35.14), intensity: 0.95, radius: 1.8, tStart: 0.50, tEnd: 0.78, type: "musket" },
      { at: ll(-79.84, 36.13), intensity: 0.95, radius: 2.1, tStart: 0.74, tEnd: 1.0, type: "siege" },
    ],
    fires: [
      { at: ll(-79.93, 32.78), scale: 0.85 },
    ],
    sfxCues: { musketRate: 0.68, cannonRate: 0.36 },
    narration:
      "Seeking loyalist support, Britain shifts its main offensive south. Savannah and Charleston fall in devastating succession, and Gates is shattered at Camden. But the Carolina backcountry erupts in fierce partisan war. Frontiersmen crush a loyalist force at Kings Mountain. At Cowpens, Daniel Morgan springs a textbook double envelopment that annihilates Tarleton's elite legion. Then Nathanael Greene leads Cornwallis on an exhausting chase across North Carolina, bleeding the British army dry at Guilford Court House.",
  },
  {
    id: 9,
    date: "August – October 1781",
    shortTitle: "Yorktown",
    title: "The Trap at Yorktown",
    theater: "Virginia · Night Siege",
    mood: "night_siege",
    musicMood: "siege_epic",
    wind: 0.28,
    ocean: 0.36,
    snowIntensity: 0,
    strength: { patriot: 11000, british: 9000, french: 8000, momentum: 0.84 },
    activeLocations: ["yorktown", "newYork", "philadelphia"],
    controlOverrides: {
      yorktown: "contested", newYork: "british", philadelphia: "patriot",
    },
    camera: {
      start: { pos: [18, 28, 22], target: [-4.5, 0.8, 3.2] },
      end: { pos: [11, 18.5, 22], target: [-4.5, 0.8, 6.2] },
    },
    armies: [
      {
        id: "ch9-wash",
        faction: "patriot",
        label: "Washington",
        route: [ll(-73.95, 40.95), ll(-74.66, 40.35), ll(-75.16, 39.95), ll(-76.12, 39.48), ll(-76.62, 37.38), ll(-76.51, 37.24)],
        tStart: 0.04, tEnd: 0.56, units: 7,
      },
      {
        id: "ch9-fr",
        faction: "french",
        label: "Rochambeau",
        route: [ll(-73.65, 41.02), ll(-74.3, 40.5), ll(-75.10, 39.85), ll(-76.48, 39.28), ll(-76.72, 37.26), ll(-76.53, 37.23)],
        tStart: 0.06, tEnd: 0.58, units: 7,
      },
    ],
    fleets: [
      {
        id: "ch9-degrasse",
        faction: "french",
        route: [ll(-70.5, 32.8), ll(-73.2, 35.2), ll(-75.4, 36.85), ll(-76.05, 37.05)],
        tStart: 0.14, tEnd: 0.65, ships: 7,
      },
      {
        id: "ch9-rn-repulsed",
        faction: "british",
        route: [ll(-73.7, 40.5), ll(-74.3, 38.4), ll(-75.05, 37.1), ll(-74.0, 36.6)],
        tStart: 0.25, tEnd: 0.85, ships: 4,
      },
    ],
    battles: [
      { at: ll(-76.51, 37.24), intensity: 1.4, radius: 2.8, tStart: 0.42, tEnd: 1.0, type: "night_siege" },
      { at: ll(-75.55, 36.98), intensity: 0.8, radius: 2.0, tStart: 0.42, tEnd: 0.72, type: "cannon" },
    ],
    fires: [
      { at: ll(-76.51, 37.24), scale: 1.55 },
      { at: ll(-76.47, 37.22), scale: 1.05 },
    ],
    sfxCues: { musketRate: 0.7, cannonRate: 1.05 },
    narration:
      "Summer 1781. Cornwallis fortifies the Virginia tobacco port of Yorktown, waiting for the Royal Navy. Instead, the jaws of a continental trap snap shut. Washington and Rochambeau steal away from New York on a breathtaking four-hundred-mile march south. At sea, Admiral de Grasse's French fleet drives off the British at the Battle of the Capes, sealing the Chesapeake Bay. For twenty nights, allied mortar shells arch across the dark sky until Redoubt Ten falls—and Cornwallis asks for terms.",
  },
  {
    id: 10,
    date: "1782 – September 1783",
    shortTitle: "Paris",
    title: "Independence Won: Treaty of Paris",
    theater: "Thirteen United States · Dawn",
    mood: "golden",
    musicMood: "finale",
    wind: 0.14,
    ocean: 0.28,
    snowIntensity: 0,
    strength: { patriot: 24000, british: 0, french: 8000, momentum: 1.0 },
    activeLocations: ["boston", "newYork", "philadelphia", "saratoga", "yorktown", "charleston", "savannah"],
    controlOverrides: {
      boston: "patriot", newYork: "patriot", philadelphia: "patriot", saratoga: "patriot",
      yorktown: "patriot", charleston: "patriot", savannah: "patriot", newport: "patriot",
      ticonderoga: "patriot", trenton: "patriot", princeton: "patriot",
      camden: "patriot", kingsMountain: "patriot", cowpens: "patriot", guilford: "patriot",
    },
    camera: {
      start: { pos: [34, 40, 44], target: [-6, 1.0, -4] },
      end: { pos: [52, 48, 52], target: [-4, 1.0, -8] },
    },
    armies: [],
    fleets: [
      {
        id: "ch10-depart",
        faction: "british",
        route: [ll(-73.95, 40.55), ll(-71.2, 40.2), ll(-67.2, 39.8), ll(-63.5, 39.5)],
        tStart: 0.25, tEnd: 0.98, ships: 5,
      },
    ],
    battles: [],
    fires: [
      { at: ll(-74.01, 40.71), scale: 0.6 },
      { at: ll(-71.06, 42.36), scale: 0.6 },
      { at: ll(-75.16, 39.95), scale: 0.6 },
      { at: ll(-79.93, 32.78), scale: 0.6 },
    ],
    sfxCues: { musketRate: 0, cannonRate: 0.06 },
    narration:
      "The guns fall silent along the York River, and the will of Parliament breaks. Across the thirteen states, war-weary towns wait as diplomats bargain through 1782 and into the following year. On September third, 1783, the Treaty of Paris is signed—recognizing the United States as a free, sovereign nation stretching to the Mississippi River. That November, the last British transports slip away from New York Harbor. Eight brutal years of sacrifice give way to the dawn of a new republic.",
  },
];

/** Splits narration into crisp documentary subtitle chunks evenly weighted by character length. */
export function buildSubtitleChunks(text, durationSec) {
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const totalChars = sentences.reduce((a, s) => a + s.length, 0) || 1;
  let elapsed = 0;
  return sentences.map((s) => {
    const start = elapsed;
    const share = (s.length / totalChars) * durationSec;
    elapsed += share;
    return { tStart: start, tEnd: elapsed, text: s };
  });
}

export function getLocationWorld(id) {
  return LOCATIONS[id] || null;
}
