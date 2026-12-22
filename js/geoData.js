/**
 * Geographic projection and Eastern North America vector geometry
 * for the 1775-1783 American Revolution 3D Campaign Film.
 *
 * Coordinate convention (right-handed Three.js Y-up):
 *   +X = East  (longitude increases east)
 *   -Z = North (latitude increases north, so north is UP on screen)
 *   +Z = South (toward viewer)
 *   +Y = Elevation above sea level
 */

export const BOUNDS = {
  lonMin: -85.5,
  lonMax: -64.0,
  latMin: 29.0,
  latMax: 47.6,
};

export const WORLD = {
  width: 148,
  depth: 138,
};

const CENTER_LON = (BOUNDS.lonMin + BOUNDS.lonMax) * 0.5;
const CENTER_LAT = (BOUNDS.latMin + BOUNDS.latMax) * 0.5;
const COS_MID_LAT = Math.cos(((CENTER_LAT * Math.PI) / 180));

export function project(lon, lat) {
  const x = (lon - CENTER_LON) * COS_MID_LAT * 7.6;
  const z = -(lat - CENTER_LAT) * 7.6;
  return { x, z };
}

export function unproject(x, z) {
  return {
    lon: x / (COS_MID_LAT * 7.6) + CENTER_LON,
    lat: -z / 7.6 + CENTER_LAT,
  };
}

/**
 * Simplified yet unmistakable Eastern North America mainland polygon (lon, lat).
 * Follows western interior border -> Great Lakes / St. Lawrence -> Gaspe / Maine ->
 * New England -> Cape Cod -> NJ/Delmarva/Chesapeake -> Outer Banks -> GA -> FL coast ->
 * Gulf interior close.
 */
export const MAINLAND_POLY_LL = [
  [-86.0, 47.9],
  [-82.0, 46.8],
  [-79.8, 45.8],
  [-76.5, 44.3],
  [-75.0, 45.0],
  [-73.6, 45.5],
  [-72.2, 46.3],
  [-71.2, 46.85],
  [-69.8, 47.5],
  [-68.0, 48.2],
  [-66.4, 48.6],
  [-64.5, 47.8],
  [-63.5, 46.3],
  [-64.2, 45.6],
  [-65.4, 45.2],
  [-66.6, 45.1],
  [-67.1, 44.6],
  [-68.1, 44.35],
  [-69.1, 43.95],
  [-70.1, 43.6],
  [-70.7, 43.05],
  [-70.6, 42.65],
  [-71.02, 42.36], // Boston Harbor
  [-70.68, 42.08],
  [-70.05, 42.04], // Cape Cod tip
  [-69.96, 41.68],
  [-70.6, 41.58],
  [-71.28, 41.48], // Narragansett / Newport
  [-71.88, 41.32],
  [-72.65, 41.26],
  [-73.6, 41.0],
  [-74.02, 40.7],  // NY Harbor
  [-74.16, 40.48], // Sandy Hook
  [-74.02, 40.0],
  [-74.36, 39.42],
  [-74.82, 38.94], // Cape May
  [-75.38, 39.15], // Delaware Bay west
  [-75.08, 38.68], // Delmarva outer
  [-75.25, 38.2],
  [-75.6, 37.6],
  [-75.95, 37.14], // Cape Charles
  [-76.22, 37.3],  // Chesapeake east shore inner
  [-76.15, 38.15],
  [-76.28, 38.85],
  [-76.12, 39.48], // Head of Chesapeake
  [-76.48, 39.28], // Baltimore
  [-76.54, 38.55],
  [-76.35, 38.05],
  [-76.42, 37.45],
  [-76.52, 37.22], // Yorktown peninsula
  [-76.3, 36.93],  // Hampton Roads / Norfolk
  [-75.88, 36.55],
  [-75.56, 35.85], // Outer Banks / Hatteras curve
  [-75.5, 35.22],
  [-76.35, 34.72],
  [-77.22, 34.55],
  [-77.9, 33.9],   // Cape Fear / Wilmington
  [-78.55, 33.82],
  [-79.15, 33.3],
  [-79.88, 32.78], // Charleston
  [-80.42, 32.42],
  [-80.85, 32.02], // Savannah
  [-81.28, 31.42],
  [-81.44, 30.68],
  [-81.32, 29.85],
  [-81.05, 29.0],
  [-81.4, 28.4],
  [-82.8, 28.4],
  [-83.5, 29.4],
  [-84.6, 29.8],
  [-86.0, 29.8],
  [-86.2, 38.0],
];

// Long Island (gives NY Harbor an iconic realistic look)
export const LONG_ISLAND_POLY_LL = [
  [-74.0, 40.66],
  [-73.5, 40.91],
  [-72.85, 40.96],
  [-72.1, 41.09],
  [-71.88, 41.06],
  [-72.35, 40.82],
  [-73.15, 40.66],
  [-73.85, 40.58],
];

// Nova Scotia / Cape Breton silhouette for Atlantic framing
export const NOVA_SCOTIA_POLY_LL = [
  [-66.35, 43.95],
  [-65.45, 44.65],
  [-64.35, 45.28],
  [-63.05, 45.55],
  [-61.55, 45.75],
  [-60.85, 45.85],
  [-61.2, 45.2],
  [-62.45, 44.8],
  [-63.58, 44.5], // Halifax
  [-64.55, 44.0],
  [-65.55, 43.55],
  [-66.15, 43.7],
];

export const LAND_POLYGONS_WORLD = [
  MAINLAND_POLY_LL,
  LONG_ISLAND_POLY_LL,
  NOVA_SCOTIA_POLY_LL,
].map((poly) => poly.map(([lon, lat]) => project(lon, lat)));

/** Appalachian Mountain ridges for sculpted 3D relief: [lon, lat, height, radiusDeg] */
export const MOUNTAIN_RIDGES = [
  // White Mountains & Maine Highlands
  [-71.3, 44.27, 4.4, 1.55],
  [-70.1, 45.2, 3.8, 1.5],
  [-68.9, 45.9, 3.5, 1.3],
  // Green Mountains & Adirondacks
  [-72.9, 43.8, 4.0, 1.35],
  [-74.0, 44.1, 4.8, 1.45],
  [-74.6, 43.3, 3.3, 1.2],
  // Catskills & Poconos
  [-74.5, 42.1, 3.6, 1.25],
  [-75.5, 41.3, 3.1, 1.3],
  // Alleghenies (PA / MD / WV)
  [-77.2, 40.9, 4.1, 1.75],
  [-78.4, 40.2, 4.6, 1.9],
  [-79.2, 39.2, 5.1, 1.95],
  [-79.9, 38.2, 5.3, 2.0],
  // Blue Ridge & Shenandoah (VA / NC)
  [-78.6, 38.3, 4.8, 1.5],
  [-79.6, 37.3, 5.2, 1.65],
  [-80.8, 36.4, 5.5, 1.8],
  [-82.1, 35.8, 5.9, 1.85],
  [-83.2, 35.2, 5.4, 1.8],
  [-84.0, 34.6, 4.0, 1.6],
  // Laurentians (North of St. Lawrence)
  [-73.5, 46.8, 3.6, 1.9],
  [-71.2, 47.4, 4.1, 1.9],
  // Western interior plateaus
  [-82.5, 38.5, 3.2, 2.8],
  [-81.8, 41.2, 2.5, 2.6],
  [-84.2, 36.8, 2.9, 2.4],
];

/** Major rivers rendered as glowing ribbons and gently carved into terrain */
export const RIVERS_LL = {
  stLawrence: [
    [-76.2, 44.3], [-75.0, 44.9], [-73.6, 45.5], [-72.3, 46.2],
    [-71.22, 46.82], [-69.6, 47.7], [-67.8, 48.6],
  ],
  champlainHudson: [
    [-73.32, 45.05], [-73.35, 44.45], [-73.42, 43.82], [-73.65, 43.0],
    [-73.75, 42.65], [-73.92, 41.8], [-73.96, 41.1], [-74.01, 40.7],
  ],
  delaware: [
    [-75.25, 41.9], [-74.9, 41.2], [-75.15, 40.6], [-74.76, 40.22],
    [-75.15, 39.95], [-75.48, 39.55], [-75.25, 39.1],
  ],
  potomac: [
    [-78.8, 39.5], [-77.9, 39.4], [-77.45, 39.15], [-77.04, 38.89],
    [-76.95, 38.4], [-76.35, 38.05],
  ],
  james: [
    [-79.6, 37.7], [-78.5, 37.55], [-77.44, 37.54], [-76.7, 37.24],
    [-76.35, 36.96],
  ],
  savannah: [
    [-82.8, 34.4], [-82.2, 33.85], [-81.96, 33.47], [-81.35, 32.7],
    [-80.9, 32.06],
  ],
};

export const RIVERS_WORLD = Object.fromEntries(
  Object.entries(RIVERS_LL).map(([name, pts]) => [
    name,
    pts.map(([lon, lat]) => project(lon, lat)),
  ])
);

/** Key historical cities, forts, ports & battlefields */
export const LOCATIONS = {
  boston: {
    name: "Boston",
    lon: -71.06, lat: 42.36, type: "port", labelPriority: 1,
    initialControl: "british",
  },
  lexington: {
    name: "Lexington & Concord",
    lon: -71.35, lat: 42.47, type: "battle", labelPriority: 2,
    initialControl: "patriot",
  },
  bunkerHill: {
    name: "Bunker Hill",
    lon: -71.06, lat: 42.41, type: "battle", labelPriority: 2,
    initialControl: "contested",
  },
  ticonderoga: {
    name: "Fort Ticonderoga",
    lon: -73.39, lat: 43.84, type: "fort", labelPriority: 2,
    initialControl: "british",
  },
  quebec: {
    name: "Quebec",
    lon: -71.21, lat: 46.81, type: "city", labelPriority: 1,
    initialControl: "british",
  },
  newport: {
    name: "Newport",
    lon: -71.31, lat: 41.49, type: "port", labelPriority: 2,
    initialControl: "british",
  },
  newYork: {
    name: "New York",
    lon: -74.01, lat: 40.71, type: "port", labelPriority: 1,
    initialControl: "patriot",
  },
  trenton: {
    name: "Trenton",
    lon: -74.76, lat: 40.22, type: "battle", labelPriority: 2,
    initialControl: "british",
  },
  princeton: {
    name: "Princeton",
    lon: -74.66, lat: 40.35, type: "battle", labelPriority: 2,
    initialControl: "british",
  },
  monmouth: {
    name: "Monmouth",
    lon: -74.29, lat: 40.26, type: "battle", labelPriority: 2,
    initialControl: "contested",
  },
  philadelphia: {
    name: "Philadelphia",
    lon: -75.16, lat: 39.95, type: "city", labelPriority: 1,
    initialControl: "patriot",
  },
  valleyForge: {
    name: "Valley Forge",
    lon: -75.45, lat: 40.10, type: "camp", labelPriority: 2,
    initialControl: "patriot",
  },
  saratoga: {
    name: "Saratoga",
    lon: -73.63, lat: 43.00, type: "battle", labelPriority: 1,
    initialControl: "patriot",
  },
  yorktown: {
    name: "Yorktown",
    lon: -76.51, lat: 37.24, type: "fort", labelPriority: 1,
    initialControl: "contested",
  },
  guilford: {
    name: "Guilford C.H.",
    lon: -79.84, lat: 36.13, type: "battle", labelPriority: 2,
    initialControl: "contested",
  },
  cowpens: {
    name: "Cowpens",
    lon: -81.81, lat: 35.14, type: "battle", labelPriority: 2,
    initialControl: "patriot",
  },
  kingsMountain: {
    name: "Kings Mountain",
    lon: -81.39, lat: 35.14, type: "battle", labelPriority: 2,
    initialControl: "british",
  },
  camden: {
    name: "Camden",
    lon: -80.61, lat: 34.25, type: "battle", labelPriority: 2,
    initialControl: "british",
  },
  charleston: {
    name: "Charleston",
    lon: -79.93, lat: 32.78, type: "port", labelPriority: 1,
    initialControl: "patriot",
  },
  savannah: {
    name: "Savannah",
    lon: -81.09, lat: 32.08, type: "port", labelPriority: 1,
    initialControl: "patriot",
  },
};

// Pre-compute world x/z on locations
Object.values(LOCATIONS).forEach((loc) => {
  const p = project(loc.lon, loc.lat);
  loc.x = p.x;
  loc.z = p.z;
});

/** Point-in-polygon ray casting */
function pointInPoly(lon, lat, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    const intersect =
      yi > lat !== yj > lat &&
      lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function distToSegmentSq(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy;
  if (l2 === 0) return (px - ax) * (px - ax) + (py - ay) * (py - ay);
  let t = ((px - ax) * dx + (py - ay) * dy) / l2;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  return (px - cx) * (px - cx) + (py - cy) * (py - cy);
}

function minDistToPolyEdge(lon, lat, poly) {
  let minSq = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const d = distToSegmentSq(lon, lat, poly[j][0], poly[j][1], poly[i][0], poly[i][1]);
    if (d < minSq) minSq = d;
  }
  return Math.sqrt(minSq);
}

function minDistToRiver(lon, lat) {
  let minSq = Infinity;
  for (const pts of Object.values(RIVERS_LL)) {
    for (let i = 0; i < pts.length - 1; i++) {
      const d = distToSegmentSq(lon, lat, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      if (d < minSq) minSq = d;
    }
  }
  return Math.sqrt(minSq);
}

/** Deterministic smooth value noise for natural terrain micro-detail */
function hash2(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

export function smoothNoise(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export function fbm(x, y, octaves = 4) {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    val += amp * (smoothNoise(x * freq, y * freq) - 0.5);
    freq *= 2.08;
    amp *= 0.48;
  }
  return val;
}

/**
 * Computes exact terrain height (Y) at world coordinate (x, z).
 * Returns negative values for ocean floor bathymetry.
 */
export function sampleTerrainHeight(x, z) {
  const { lon, lat } = unproject(x, z);
  const inMain = pointInPoly(lon, lat, MAINLAND_POLY_LL);
  const inLI = pointInPoly(lon, lat, LONG_ISLAND_POLY_LL);
  const inNS = pointInPoly(lon, lat, NOVA_SCOTIA_POLY_LL);
  const onLand = inMain || inLI || inNS;

  let edgeDist = minDistToPolyEdge(lon, lat, MAINLAND_POLY_LL);
  if (inLI) edgeDist = Math.min(edgeDist, minDistToPolyEdge(lon, lat, LONG_ISLAND_POLY_LL));
  if (inNS) edgeDist = Math.min(edgeDist, minDistToPolyEdge(lon, lat, NOVA_SCOTIA_POLY_LL));

  if (!onLand) {
    // Ocean shelf sloping smoothly to deep Atlantic basin
    const dLI = minDistToPolyEdge(lon, lat, LONG_ISLAND_POLY_LL);
    const dNS = minDistToPolyEdge(lon, lat, NOVA_SCOTIA_POLY_LL);
    const dCoast = Math.min(edgeDist, dLI, dNS);
    return -0.22 - Math.min(2.6, dCoast * 0.65);
  }

  // Coastal ramp (low plains rising inland)
  const coastMask = Math.min(1, edgeDist / 0.55);
  const smoothCoast = coastMask * coastMask * (3 - 2 * coastMask);
  let h = 0.28 + smoothCoast * 0.72;

  // Add Appalachian mountain ridges
  let mtn = 0;
  for (const [rlon, rlat, rh, rad] of MOUNTAIN_RIDGES) {
    const dl = lon - rlon;
    const da = lat - rlat;
    const d2 = (dl * dl + da * da) / (rad * rad);
    if (d2 < 3.6) {
      const g = Math.exp(-d2 * 1.45);
      mtn = Math.max(mtn, rh * g) + rh * g * 0.14;
    }
  }
  const ridgeDetail = fbm(lon * 1.9, lat * 1.9, 4) * (0.45 + mtn * 0.36);
  const micro = fbm(lon * 4.2, lat * 4.2, 2) * 0.22;

  h += mtn * smoothCoast * 0.92 + ridgeDetail * smoothCoast + micro * smoothCoast;

  // Gently carve major river valleys so water sits naturally inside channels
  const rDist = minDistToRiver(lon, lat);
  if (rDist < 0.28) {
    const k = 1 - rDist / 0.28;
    h -= k * k * 0.78;
    h = Math.max(0.24, h);
  }

  return Math.max(0.18, h);
}
