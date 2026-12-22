/**
 * Massive GPU-instanced (THREE.InstancedMesh) museum-grade 18th-century diorama assets:
 *  - 1,400–2,000+ finely scaled soft-shaded organic canopy trees casting crisp shadows
 *  - Colonial gabled villages with painted window/door plaster facades, terracotta/slate roofs,
 *    brick chimneys & church steeples + Valley Forge dark timber winter log cabins
 *  - White A-frame military tent camps
 *  - Sculpted grounded earthen fortifications, redoubts, star forts & brass cannons
 *  - Floating 3D jagged Delaware River ice floes (Chapter 4)
 *  - 1,000+ crisp 3D miniature soldiers (Redcoats, Hessians, Continentals, French) strictly
 *    bound to dry terrain with animated stride, firing-rank leveling & painted regimental flags
 *  - 30–40+ tall-masted 3D warships (dark oak hull, ochre gun-deck stripe, 3 masts, billowing sails,
 *    bowsprit/jib, naval ensigns, night lanterns) & side-by-side beached landing boats
 *  - Smooth translucent grounded 3D curved tactical campaign arrows hugging terrain & water
 */

import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { DIORAMA_SIZE } from "./theaters.js";
import { clamp, distToPolyline, evalPolyline2D, lerp, mulberry32 } from "./mathNoise.js";

const shared = {
  ready: false,
  canopyGeo: null,
  trunkGeo: null,
  tentGeo: null,
  houseWallGeo: null,
  houseWallTex: null,
  houseRoofGeo: null,
  chimneyGeo: null,
  cabinWallGeo: null,
  cabinRoofGeo: null,
  soldierLegsGeo: null,
  soldierCoatGeo: null,
  soldierHeadGeo: null,
  soldierHatGeo: null,
  soldierMusketGeo: null,
  shipHullGeo: null,
  shipStripeGeo: null,
  shipMastsGeo: null,
  shipSailsGeo: null,
  shipEnsignGeo: null,
  boatGeo: null,
  flagTextures: {},
};

/** Crisp colonial plaster facade texture with subtle dark mullioned windows & doorway! */
function createHouseFacadeTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");

  // Warm off-white plaster base (tinted per-instance by wallPalette!)
  ctx.fillStyle = "#f4efe4";
  ctx.fillRect(0, 0, 128, 128);

  // Subtle weathered stucco horizontal wash
  ctx.fillStyle = "rgba(110, 96, 78, 0.08)";
  ctx.fillRect(0, 108, 128, 20);

  // Two rows of crisp dark colonial windows with delicate cream mullions
  const drawWin = (x, y, w, h) => {
    ctx.fillStyle = "#2b313a";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "#dfd8c8";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    ctx.beginPath();
    ctx.moveTo(x + w * 0.5, y); ctx.lineTo(x + w * 0.5, y + h);
    ctx.moveTo(x, y + h * 0.5); ctx.lineTo(x + w, y + h * 0.5);
    ctx.stroke();
  };
  drawWin(16, 20, 22, 28);
  drawWin(53, 20, 22, 28);
  drawWin(90, 20, 22, 28);
  drawWin(16, 68, 22, 30);
  drawWin(90, 68, 22, 30);

  // Colonial timber center door
  ctx.fillStyle = "#4d3828";
  ctx.fillRect(54, 72, 20, 56);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFlagTexture(faction) {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 80;
  const ctx = c.getContext("2d");

  if (faction === "british") {
    ctx.fillStyle = "#b82020";
    ctx.fillRect(0, 0, 128, 80);
    ctx.fillStyle = "#183366";
    ctx.fillRect(0, 0, 62, 42);
    ctx.strokeStyle = "#f4f2eb";
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(62, 42); ctx.moveTo(62, 0); ctx.lineTo(0, 42); ctx.stroke();
    ctx.fillStyle = "#f4f2eb";
    ctx.fillRect(25, 0, 12, 42);
    ctx.fillRect(0, 15, 62, 12);
    ctx.fillStyle = "#c82323";
    ctx.fillRect(28, 0, 6, 42);
    ctx.fillRect(0, 18, 62, 6);
  } else if (faction === "hessian") {
    ctx.fillStyle = "#1d3d6e";
    ctx.fillRect(0, 0, 128, 80);
    ctx.fillStyle = "#d8ad42";
    ctx.fillRect(0, 32, 128, 16);
    ctx.fillRect(56, 0, 16, 80);
    ctx.fillStyle = "#f4f0e4";
    ctx.beginPath(); ctx.arc(64, 40, 14, 0, Math.PI * 2); ctx.fill();
  } else if (faction === "french") {
    ctx.fillStyle = "#f4f1e6";
    ctx.fillRect(0, 0, 128, 80);
    ctx.strokeStyle = "#cfa03b";
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 120, 72);
    ctx.fillStyle = "#d4a438";
    [[44, 28], [84, 28], [64, 54]].forEach(([x, y]) => {
      ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
    });
  } else {
    for (let i = 0; i < 13; i++) {
      ctx.fillStyle = i % 2 === 0 ? "#b82828" : "#f4f0e4";
      ctx.fillRect(0, (i * 80) / 13, 128, 80 / 13 + 0.5);
    }
    ctx.fillStyle = "#1c3b73";
    ctx.fillRect(0, 0, 56, 44);
    ctx.fillStyle = "#f8f5ec";
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(28 + Math.cos(a) * 14, 22 + Math.sin(a) * 12, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildOrganicCanopyGeo() {
  const lobes = [
    { x: 0.0, y: 1.05, z: 0.0, r: 0.48 },
    { x: 0.25, y: 0.90, z: 0.14, r: 0.34 },
    { x: -0.24, y: 0.93, z: -0.12, r: 0.35 },
    { x: 0.04, y: 1.32, z: -0.04, r: 0.31 },
  ];
  const parts = [];
  for (const lb of lobes) {
    const g = new THREE.IcosahedronGeometry(lb.r, 1);
    const nonIdx = g.index ? g.toNonIndexed() : g;
    nonIdx.translate(lb.x, lb.y, lb.z);
    const p = nonIdx.attributes.position;
    const cols = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const py = p.getY(i);
      const shade = clamp(0.68 + ((py - 0.58) / 1.02) * 0.44, 0.64, 1.14);
      cols[i * 3] = shade;
      cols[i * 3 + 1] = shade;
      cols[i * 3 + 2] = shade * 0.96;
    }
    nonIdx.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    parts.push(nonIdx);
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  return merged;
}

function buildGableRoofGeo(w, h, d) {
  const shape = new THREE.Shape();
  shape.moveTo(-w * 0.55, 0);
  shape.lineTo(0, h);
  shape.lineTo(w * 0.55, 0);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: d * 1.06, bevelEnabled: false });
  geo.translate(0, 0, -d * 0.53);
  geo.computeVertexNormals();
  return geo;
}

function buildTentGeo() {
  const shape = new THREE.Shape();
  shape.moveTo(-0.34, 0);
  shape.lineTo(0, 0.56);
  shape.lineTo(0.34, 0);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.80, bevelEnabled: false });
  geo.translate(0, 0, -0.40);
  geo.computeVertexNormals();
  return geo;
}

function buildShipGeometries() {
  const hullShape = new THREE.Shape();
  hullShape.moveTo(0, 1.68);
  hullShape.quadraticCurveTo(0.46, 0.95, 0.44, -0.2);
  hullShape.lineTo(0.36, -1.38);
  hullShape.lineTo(-0.36, -1.38);
  hullShape.lineTo(-0.44, -0.2);
  hullShape.quadraticCurveTo(-0.46, 0.95, 0, 1.68);

  const hullRaw = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.46,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  hullRaw.rotateX(Math.PI / 2);
  hullRaw.translate(0, 0.50, 0);
  const hullMain = hullRaw.index ? hullRaw.toNonIndexed() : hullRaw;

  const stern = new THREE.BoxGeometry(0.66, 0.24, 0.68).toNonIndexed();
  stern.translate(0, 0.60, -0.96);
  const hullMerged = mergeGeometries([hullMain, stern], false);
  hullMain.dispose();
  stern.dispose();
  hullMerged.computeVertexNormals();

  // Prominent warm ochre gun-deck stripe along hull sides
  const stripe = new THREE.BoxGeometry(0.90, 0.14, 2.24).toNonIndexed();
  stripe.translate(0, 0.36, -0.05);

  // 3 tapered masts + yards + bowsprit
  const mastParts = [];
  const mastDefs = [
    { z: 0.64, h: 2.30 },
    { z: -0.04, h: 2.90 },
    { z: -0.78, h: 2.00 },
  ];
  for (const m of mastDefs) {
    const pole = new THREE.CylinderGeometry(0.025, 0.040, m.h, 6).toNonIndexed();
    pole.translate(0, 0.44 + m.h * 0.5, m.z);
    mastParts.push(pole);

    const y1 = new THREE.CylinderGeometry(0.018, 0.018, m.h * 0.54, 5).toNonIndexed();
    y1.rotateZ(Math.PI / 2);
    y1.translate(0, 0.44 + m.h * 0.42, m.z + 0.04);
    mastParts.push(y1);

    const y2 = new THREE.CylinderGeometry(0.015, 0.015, m.h * 0.38, 5).toNonIndexed();
    y2.rotateZ(Math.PI / 2);
    y2.translate(0, 0.44 + m.h * 0.74, m.z + 0.04);
    mastParts.push(y2);
  }
  const bowsprit = new THREE.CylinderGeometry(0.02, 0.036, 1.38, 5).toNonIndexed();
  bowsprit.rotateX(Math.PI / 2 - 0.34);
  bowsprit.translate(0, 0.74, 1.94);
  mastParts.push(bowsprit);

  const mastsMerged = mergeGeometries(mastParts, false);
  mastParts.forEach((p) => p.dispose());

  // Curved billowing off-white square sails + fore jib (angled slightly to catch side light!)
  const sailParts = [];
  const makeBillowSail = (w, h, y, z) => {
    const sg = new THREE.PlaneGeometry(w, h, 4, 3);
    const sp = sg.attributes.position;
    for (let i = 0; i < sp.count; i++) {
      const nx = sp.getX(i) / (w * 0.5);
      const ny = sp.getY(i) / (h * 0.5);
      const belly = (1 - nx * nx * 0.42) * (1 - ny * ny * 0.55) * 0.28;
      sp.setZ(i, belly);
    }
    sg.rotateY(0.24); // slight tack angle so sails look sculptural from every angle!
    sg.computeVertexNormals();
    const ni = sg.toNonIndexed();
    ni.translate(0, y, z);
    sg.dispose();
    return ni;
  };

  for (const m of mastDefs) {
    sailParts.push(makeBillowSail(m.h * 0.52, m.h * 0.30, 0.44 + m.h * 0.34, m.z + 0.08));
    sailParts.push(makeBillowSail(m.h * 0.38, m.h * 0.24, 0.44 + m.h * 0.66, m.z + 0.08));
  }
  const jibShape = new THREE.Shape();
  jibShape.moveTo(0, 0);
  jibShape.lineTo(1.18, 0.25);
  jibShape.lineTo(0.06, 1.50);
  jibShape.closePath();
  const jib = new THREE.ShapeGeometry(jibShape).toNonIndexed();
  jib.rotateY(-Math.PI / 2);
  jib.translate(0.02, 0.66, 0.72);
  sailParts.push(jib);

  const sailsMerged = mergeGeometries(sailParts, false);
  sailParts.forEach((p) => p.dispose());
  sailsMerged.computeVertexNormals();

  const ensign = new THREE.PlaneGeometry(0.58, 0.34).toNonIndexed();
  ensign.rotateY(Math.PI / 2);
  ensign.translate(0.02, 1.18, -1.52);

  return { hullMerged, stripe, mastsMerged, sailsMerged, ensign };
}

function buildBoatGeo() {
  const s = new THREE.Shape();
  s.moveTo(0, 0.82);
  s.quadraticCurveTo(0.28, 0.40, 0.24, -0.72);
  s.lineTo(-0.24, -0.72);
  s.quadraticCurveTo(-0.28, 0.40, 0, 0.82);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: false });
  g.rotateX(Math.PI / 2);
  g.translate(0, 0.18, 0);
  g.computeVertexNormals();
  return g;
}

function ensureSharedAssets() {
  if (shared.ready) return;
  shared.ready = true;

  shared.canopyGeo = buildOrganicCanopyGeo();
  shared.trunkGeo = new THREE.CylinderGeometry(0.05, 0.085, 0.80, 5);
  shared.trunkGeo.translate(0, 0.38, 0);

  shared.tentGeo = buildTentGeo();

  // Finely scaled colonial gabled houses with painted window facades!
  shared.houseWallTex = createHouseFacadeTexture();
  shared.houseWallGeo = new THREE.BoxGeometry(0.78, 0.62, 1.10);
  shared.houseWallGeo.translate(0, 0.31, 0);
  shared.houseRoofGeo = buildGableRoofGeo(0.82, 0.44, 1.12);
  shared.houseRoofGeo.translate(0, 0.61, 0);
  shared.chimneyGeo = new THREE.BoxGeometry(0.14, 0.44, 0.14);
  shared.chimneyGeo.translate(0.18, 0.90, -0.26);

  shared.cabinWallGeo = new THREE.BoxGeometry(0.82, 0.48, 1.08);
  shared.cabinWallGeo.translate(0, 0.24, 0);
  shared.cabinRoofGeo = buildGableRoofGeo(0.88, 0.36, 1.12);
  shared.cabinRoofGeo.translate(0, 0.47, 0);

  // Finely proportioned crisp 3D miniature soldiers (0.56 tall)
  shared.soldierLegsGeo = new THREE.CylinderGeometry(0.068, 0.078, 0.23, 6);
  shared.soldierLegsGeo.translate(0, 0.115, 0);
  shared.soldierCoatGeo = new THREE.CylinderGeometry(0.084, 0.098, 0.23, 6);
  shared.soldierCoatGeo.translate(0, 0.31, 0);
  shared.soldierHeadGeo = new THREE.SphereGeometry(0.060, 6, 5);
  shared.soldierHeadGeo.translate(0, 0.47, 0);
  shared.soldierHatGeo = new THREE.ConeGeometry(0.082, 0.10, 3);
  shared.soldierHatGeo.translate(0, 0.55, 0);
  shared.soldierMusketGeo = new THREE.CylinderGeometry(0.013, 0.016, 0.48, 4);
  shared.soldierMusketGeo.rotateX(0.32);
  shared.soldierMusketGeo.translate(0.08, 0.37, 0.07);

  const ship = buildShipGeometries();
  shared.shipHullGeo = ship.hullMerged;
  shared.shipStripeGeo = ship.stripe;
  shared.shipMastsGeo = ship.mastsMerged;
  shared.shipSailsGeo = ship.sailsMerged;
  shared.shipEnsignGeo = ship.ensign;

  shared.boatGeo = buildBoatGeo();

  shared.flagTextures = {
    british: createFlagTexture("british"),
    hessian: createFlagTexture("hessian"),
    patriot: createFlagTexture("patriot"),
    french: createFlagTexture("french"),
  };
}

export function buildTheaterAssets(theater, mood) {
  ensureSharedAssets();
  const root = new THREE.Group();
  const rng = mulberry32(theater.seed);
  const disposables = [];
  const half = DIORAMA_SIZE * 0.5 - 6;

  const isNearRoadOrBuilding = (x, z, clearance = 2.2) => {
    for (const r of theater.roads || []) {
      if (distToPolyline(x, z, r) < clearance) return true;
    }
    for (const v of theater.villages || []) {
      if (Math.hypot(x - v.cx, z - v.cz) < v.spread * 0.8) return true;
    }
    for (const c of theater.camps || []) {
      if (Math.hypot(x - c.cx, z - c.cz) < 7.0) return true;
    }
    for (const f of theater.forts || []) {
      if (Math.hypot(x - f.x, z - f.z) < f.radius + 2.4) return true;
    }
    return false;
  };

  // --------------------------------------------------------------------------
  // 1. FINELY SCALED SOFT-SHADED ORGANIC TREES (1,200–2,000+ casting shadows!)
  // --------------------------------------------------------------------------
  const treeMatrices = [];
  const treeColors = [];
  const season = mood.season;

  const canopyPalettes = {
    summer: [0x608238, 0x52722f, 0x739442, 0x456327, 0x809e4b, 0x587834],
    spring: [0x62873a, 0x769a44, 0x4f702e, 0x86a850, 0x597936],
    autumn: [0xc2501e, 0xdc8826, 0xa23818, 0xd0a430, 0x67742f, 0xb25f1e, 0xe07028],
    piedmont: [0x607c3a, 0x738c42, 0x4e692e, 0x869044, 0x587234],
    winter: [0x50625a, 0x697a82, 0x43554d, 0x80929d, 0x5d6e6e],
    winter_patchy: [0x546658, 0x6b7b82, 0x4a5a4d, 0x829098, 0x616e63],
    night: [0x2e4434, 0x26392c, 0x364f3a, 0x22332a],
    golden: [0x66843a, 0x7f9a46, 0x526e30, 0x90a24c, 0x5e7834],
  };
  const cPal = canopyPalettes[season] || canopyPalettes.summer;
  const dummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();

  const groveTargets = [
    ...(theater.forests || []),
    { cx: 0, cz: 0, rx: 68, rz: 68, count: 240 }, // scattered hedgerow & pasture trees
  ];

  for (const g of groveTargets) {
    let placed = 0;
    let tries = 0;
    const maxTries = g.count * 7;
    while (placed < g.count && tries < maxTries) {
      tries++;
      const a = rng() * Math.PI * 2;
      const r = Math.sqrt(-2 * Math.log(Math.max(0.001, rng()))) * 0.45;
      const x = g.cx + Math.cos(a) * g.rx * r;
      const z = g.cz + Math.sin(a) * g.rz * r;
      if (Math.abs(x) > half || Math.abs(z) > half) continue;
      const h = theater.heightAt(x, z);
      if (h < 0.48) continue;
      if (isNearRoadOrBuilding(x, z, 2.2)) continue;

      // Finer miniature scale matching claude_long_island_ref.jpg so farmland plots shine through!
      const s = 0.48 + rng() * 0.54;
      dummy.position.set(x, h - 0.06, z);
      dummy.rotation.set((rng() - 0.5) * 0.08, rng() * Math.PI * 2, (rng() - 0.5) * 0.08);
      dummy.scale.set(s * (0.9 + rng() * 0.24), s * (0.86 + rng() * 0.34), s * (0.9 + rng() * 0.24));
      dummy.updateMatrix();
      treeMatrices.push(dummy.matrix.clone());

      tmpCol.setHex(cPal[Math.floor(rng() * cPal.length)]);
      tmpCol.offsetHSL((rng() - 0.5) * 0.02, (rng() - 0.5) * 0.06, (rng() - 0.5) * 0.05);
      treeColors.push(tmpCol.clone());
      placed++;
    }
  }

  if (treeMatrices.length > 0) {
    const canopyMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.0,
    });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b3624, roughness: 0.95 });
    const canopyInst = new THREE.InstancedMesh(shared.canopyGeo, canopyMat, treeMatrices.length);
    const trunkInst = new THREE.InstancedMesh(shared.trunkGeo, trunkMat, treeMatrices.length);
    canopyInst.castShadow = true;
    canopyInst.receiveShadow = true;
    trunkInst.castShadow = false;
    trunkInst.receiveShadow = true;

    for (let i = 0; i < treeMatrices.length; i++) {
      canopyInst.setMatrixAt(i, treeMatrices[i]);
      trunkInst.setMatrixAt(i, treeMatrices[i]);
      canopyInst.setColorAt(i, treeColors[i]);
    }
    canopyInst.instanceMatrix.needsUpdate = true;
    trunkInst.instanceMatrix.needsUpdate = true;
    canopyInst.instanceColor.needsUpdate = true;
    root.add(canopyInst, trunkInst);
    disposables.push(canopyMat, trunkMat);
  }

  // --------------------------------------------------------------------------
  // 2. COLONIAL GABLED VILLAGES (WINDOW-TEXTURED) & VALLEY FORGE LOG CABINS
  // --------------------------------------------------------------------------
  const colonialHouses = [];
  const logCabins = [];
  const steeples = [];
  const isSnow = (mood.snow || 0) > 0.5;
  const roofPalette = isSnow
    ? [0xb4c0cd, 0xa2b0be, 0xc0ccd8, 0x94a2ae]
    : [0xab553e, 0x944a38, 0x556270, 0x705646, 0xa45f46, 0x4c5866];
  const wallPalette = [0xf2ead9, 0xe8dec9, 0xe2d7c0, 0xd4c6ae, 0xc49576];

  for (const v of theater.villages || []) {
    if (v.style === "loghut") {
      const cols = Math.ceil(Math.sqrt(v.count * 1.4));
      const rows = Math.ceil(v.count / cols);
      let idx = 0;
      for (let r = 0; r < rows && idx < v.count; r++) {
        for (let c = 0; c < cols && idx < v.count; c++) {
          const x = v.cx + (c - (cols - 1) * 0.5) * 1.85 + (rng() - 0.5) * 0.22;
          const z = v.cz + (r - (rows - 1) * 0.5) * 2.15 + (rng() - 0.5) * 0.22;
          const h = theater.heightAt(x, z);
          if (h < 0.35) continue;
          logCabins.push({ x, y: h - 0.05, z, rot: (rng() - 0.5) * 0.14, scale: 0.90 + rng() * 0.18 });
          idx++;
        }
      }
      continue;
    }

    const cols = Math.max(2, Math.ceil(Math.sqrt(v.count * 1.3)));
    const rows = Math.ceil(v.count / cols);
    let idx = 0;
    const baseAng = v.rot !== undefined ? v.rot : (rng() - 0.5) * 0.65;
    for (let r = 0; r < rows && idx < v.count; r++) {
      for (let c = 0; c < cols && idx < v.count; c++) {
        const lx = (c - (cols - 1) * 0.5) * (v.spread / Math.max(1.9, cols * 0.6)) + (rng() - 0.5) * 0.38;
        const lz = (r - (rows - 1) * 0.5) * 1.65 + (rng() - 0.5) * 0.34;
        const x = v.cx + lx * Math.cos(baseAng) - lz * Math.sin(baseAng);
        const z = v.cz + lx * Math.sin(baseAng) + lz * Math.cos(baseAng);
        const h = theater.heightAt(x, z);
        if (h < 0.34) continue;
        colonialHouses.push({
          x,
          y: h - 0.05,
          z,
          rot: baseAng + (rng() > 0.80 ? Math.PI * 0.5 : 0) + (rng() - 0.5) * 0.08,
          sx: 0.88 + rng() * 0.30,
          sy: 0.88 + rng() * 0.32,
          sz: 0.88 + rng() * 0.30,
          wallCol: v.charred && rng() > 0.35 ? 0x5e524a : wallPalette[Math.floor(rng() * wallPalette.length)],
          roofCol: v.charred && rng() > 0.35 ? 0x3b322e : roofPalette[Math.floor(rng() * roofPalette.length)],
        });
        idx++;
      }
    }
    if (v.steeple) {
      const sh = theater.heightAt(v.cx, v.cz);
      if (sh > 0.32) steeples.push({ x: v.cx, y: sh, z: v.cz });
    }
  }

  if (colonialHouses.length > 0) {
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: shared.houseWallTex,
      roughness: 0.88,
      emissive: mood.night > 0.5 ? new THREE.Color(0x523618) : new THREE.Color(0x000000),
      emissiveIntensity: mood.night > 0.5 ? 0.38 : 0,
    });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
    const chimMat = new THREE.MeshStandardMaterial({ color: 0x7c4a3a, roughness: 0.92 });

    const wallInst = new THREE.InstancedMesh(shared.houseWallGeo, wallMat, colonialHouses.length);
    const roofInst = new THREE.InstancedMesh(shared.houseRoofGeo, roofMat, colonialHouses.length);
    const chimInst = new THREE.InstancedMesh(shared.chimneyGeo, chimMat, colonialHouses.length);
    wallInst.castShadow = true; wallInst.receiveShadow = true;
    roofInst.castShadow = true; roofInst.receiveShadow = true;

    colonialHouses.forEach((h, i) => {
      dummy.position.set(h.x, h.y, h.z);
      dummy.rotation.set(0, h.rot, 0);
      dummy.scale.set(h.sx, h.sy, h.sz);
      dummy.updateMatrix();
      wallInst.setMatrixAt(i, dummy.matrix);
      roofInst.setMatrixAt(i, dummy.matrix);
      chimInst.setMatrixAt(i, dummy.matrix);
      wallInst.setColorAt(i, tmpCol.setHex(h.wallCol));
      roofInst.setColorAt(i, tmpCol.setHex(h.roofCol));
    });
    wallInst.instanceMatrix.needsUpdate = true;
    roofInst.instanceMatrix.needsUpdate = true;
    chimInst.instanceMatrix.needsUpdate = true;
    wallInst.instanceColor.needsUpdate = true;
    roofInst.instanceColor.needsUpdate = true;
    root.add(wallInst, roofInst, chimInst);
    disposables.push(wallMat, roofMat, chimMat);
  }

  for (const st of steeples) {
    const sg = new THREE.Group();
    const baseMat = new THREE.MeshStandardMaterial({ color: 0xefe8d8, roughness: 0.82 });
    const spireMat = new THREE.MeshStandardMaterial({ color: 0xded5c6, roughness: 0.8 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.1, 1.1), baseMat);
    b.position.y = 0.55;
    b.castShadow = true;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.82, 0.36), baseMat);
    tower.position.set(0, 1.42, 0.22);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.20, 1.15, 6), spireMat);
    spire.position.set(0, 2.38, 0.22);
    spire.castShadow = true;
    sg.add(b, tower, spire);
    sg.position.set(st.x, st.y - 0.04, st.z);
    root.add(sg);
    disposables.push(baseMat, spireMat, b.geometry, tower.geometry, spire.geometry);
  }

  if (logCabins.length > 0) {
    const cWallMat = new THREE.MeshStandardMaterial({ color: 0x634832, roughness: 0.95 });
    const cRoofMat = new THREE.MeshStandardMaterial({ color: 0xb8c4d0, roughness: 0.88 });
    const cWallInst = new THREE.InstancedMesh(shared.cabinWallGeo, cWallMat, logCabins.length);
    const cRoofInst = new THREE.InstancedMesh(shared.cabinRoofGeo, cRoofMat, logCabins.length);
    cWallInst.castShadow = true; cWallInst.receiveShadow = true;
    cRoofInst.castShadow = true; cRoofInst.receiveShadow = true;
    logCabins.forEach((h, i) => {
      dummy.position.set(h.x, h.y, h.z);
      dummy.rotation.set(0, h.rot, 0);
      dummy.scale.setScalar(h.scale);
      dummy.updateMatrix();
      cWallInst.setMatrixAt(i, dummy.matrix);
      cRoofInst.setMatrixAt(i, dummy.matrix);
    });
    cWallInst.instanceMatrix.needsUpdate = true;
    cRoofInst.instanceMatrix.needsUpdate = true;
    root.add(cWallInst, cRoofInst);
    disposables.push(cWallMat, cRoofMat);
  }

  // --------------------------------------------------------------------------
  // 3. WHITE A-FRAME MILITARY TENT CAMPS
  // --------------------------------------------------------------------------
  const tents = [];
  for (const cp of theater.camps || []) {
    const cos = Math.cos(cp.rot || 0);
    const sin = Math.sin(cp.rot || 0);
    for (let r = 0; r < cp.rows; r++) {
      for (let c = 0; c < cp.cols; c++) {
        const lx = (c - (cp.cols - 1) * 0.5) * 1.45 + (rng() - 0.5) * 0.2;
        const lz = (r - (cp.rows - 1) * 0.5) * 1.65 + (rng() - 0.5) * 0.2;
        const x = cp.cx + lx * cos - lz * sin;
        const z = cp.cz + lx * sin + lz * cos;
        const h = theater.heightAt(x, z);
        if (h < 0.35) continue;
        tents.push({ x, y: h - 0.04, z, rot: (cp.rot || 0) + (rng() - 0.5) * 0.1, s: 0.90 + rng() * 0.18 });
      }
    }
  }
  if (tents.length > 0) {
    const tentMat = new THREE.MeshStandardMaterial({
      color: isSnow ? 0xd4dae0 : 0xf4efe4,
      roughness: 0.88,
      emissive: mood.night > 0.5 ? new THREE.Color(0x423018) : new THREE.Color(0x000000),
      emissiveIntensity: mood.night > 0.5 ? 0.38 : 0,
    });
    const tentInst = new THREE.InstancedMesh(shared.tentGeo, tentMat, tents.length);
    tentInst.castShadow = true;
    tentInst.receiveShadow = true;
    tents.forEach((t, i) => {
      dummy.position.set(t.x, t.y, t.z);
      dummy.rotation.set(0, t.rot, 0);
      dummy.scale.setScalar(t.s);
      dummy.updateMatrix();
      tentInst.setMatrixAt(i, dummy.matrix);
    });
    tentInst.instanceMatrix.needsUpdate = true;
    root.add(tentInst);
    disposables.push(tentMat);
  }

  // --------------------------------------------------------------------------
  // 4. GROUNDED EARTHEN FORTIFICATIONS, REDOUBTS & STAR FORTS
  // --------------------------------------------------------------------------
  const earthMat = new THREE.MeshStandardMaterial({
    color: isSnow ? 0x8a847a : mood.night > 0.5 ? 0x62523f : 0xa38762,
    roughness: 0.96,
  });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc99c3c, metalness: 0.65, roughness: 0.38 });
  disposables.push(earthMat, brassMat);

  for (const ft of theater.forts || []) {
    const fg = new THREE.Group();
    const y = Math.max(0.4, theater.heightAt(ft.x, ft.z));
    fg.position.set(ft.x, y - 0.38, ft.z); // deep skirt embedded smoothly into hill!

    const sides = ft.type === "starfort" ? 5 : 4;
    const r = ft.radius;
    const rampGeo = new THREE.CylinderGeometry(r * 0.82, r * 1.24, 1.02, sides, 1, true);
    const ramp = new THREE.Mesh(rampGeo, earthMat);
    ramp.position.y = 0.48;
    ramp.castShadow = true;
    ramp.receiveShadow = true;
    fg.add(ramp);
    disposables.push(rampGeo);

    const rimGeo = new THREE.TorusGeometry(r * 0.82, 0.22, 6, sides);
    rimGeo.rotateX(Math.PI / 2);
    const rim = new THREE.Mesh(rimGeo, earthMat);
    rim.position.y = 0.96;
    rim.castShadow = true;
    fg.add(rim);
    disposables.push(rimGeo);

    if (ft.type === "starfort") {
      for (let b = 0; b < sides; b++) {
        const ang = (b / sides) * Math.PI * 2;
        const bGeo = new THREE.CylinderGeometry(0.50, 1.05, 0.96, 4);
        const bast = new THREE.Mesh(bGeo, earthMat);
        bast.position.set(Math.cos(ang) * r * 0.96, 0.46, Math.sin(ang) * r * 0.96);
        bast.rotation.y = -ang;
        bast.castShadow = true;
        fg.add(bast);
        disposables.push(bGeo);
      }
    }

    const canCount = ft.cannons || 4;
    for (let c = 0; c < canCount; c++) {
      const ang = (c / canCount) * Math.PI * 2 + 0.3;
      const bGeo = new THREE.CylinderGeometry(0.045, 0.075, 0.58, 6);
      bGeo.rotateZ(Math.PI / 2);
      const barrel = new THREE.Mesh(bGeo, brassMat);
      barrel.position.set(Math.cos(ang) * r * 0.84, 1.08, Math.sin(ang) * r * 0.84);
      barrel.rotation.y = -ang;
      fg.add(barrel);
      disposables.push(bGeo);
    }
    root.add(fg);
  }

  // --------------------------------------------------------------------------
  // 5. FLOATING 3D DELAWARE RIVER ICE FLOES (CHAPTER 4!)
  // --------------------------------------------------------------------------
  let iceState = null;
  if (theater.iceRiver) {
    const iceCount = 175;
    const iceGeo = new THREE.CylinderGeometry(0.62, 0.72, 0.14, 6);
    const iceMat = new THREE.MeshStandardMaterial({
      color: 0xcbd9e6,
      roughness: 0.74,
      metalness: 0.04,
    });
    const iceInst = new THREE.InstancedMesh(iceGeo, iceMat, iceCount);
    iceInst.frustumCulled = false;
    iceInst.receiveShadow = true;
    const floes = [];
    for (let i = 0; i < iceCount; i++) {
      const u = rng();
      const lat = (rng() - 0.5) * 9.0;
      floes.push({
        u,
        lat,
        speed: 0.008 + rng() * 0.008,
        sx: 0.45 + rng() * 1.15,
        sz: 0.45 + rng() * 1.1,
        rot: rng() * Math.PI * 2,
        spin: (rng() - 0.5) * 0.18,
      });
    }
    root.add(iceInst);
    disposables.push(iceGeo, iceMat);
    iceState = { inst: iceInst, floes, river: theater.iceRiver.map((p) => [p[0], p[1]]) };
  }

  // --------------------------------------------------------------------------
  // 6. MASSIVE GPU-INSTANCED ARMIES (LAND-CLAMPED, ORGANIC FORMATIONS + FLAGS)
  // --------------------------------------------------------------------------
  const FACTION_COAT = {
    british: 0xc82424,
    hessian: 0x1f4070,
    patriot: 0x265494,
    french:  0xf0eee6,
  };
  const FACTION_HAT = {
    british: 0x1a1c20,
    hessian: 0xdcb03e,
    patriot: 0x1e2024,
    french:  0x1c1e22,
  };

  const soldierSlots = [];
  const regimentalFlags = [];

  for (const a of theater.armies || []) {
    const n = a.soldiers || 120;
    const ranks = a.ranks || 3;
    const cols = Math.ceil(n / ranks);
    // Automatically bound line width cleanly so formations never spill off peninsulas into water!
    const maxLineSpan = a.maxSpan || Math.min(22, cols * 0.34);
    const colSpacing = cols > 1 ? Math.min(0.36, maxLineSpan / (cols - 1)) : 0.34;
    const rowSpacing = a.rowSpacing || 0.42;
    const scatter = a.scatter || 0.14;

    for (let i = 0; i < n; i++) {
      const r = Math.floor(i / cols);
      const c = i % cols;
      soldierSlots.push({
        army: a,
        row: r,
        col: c,
        cols,
        ranks,
        colSpacing,
        rowSpacing,
        jitterX: (rng() - 0.5) * scatter,
        jitterZ: (rng() - 0.5) * scatter,
        phase: rng() * Math.PI * 2,
      });
    }

    const fCount = a.flags || 2;
    for (let fi = 0; fi < fCount; fi++) {
      const fg = new THREE.Group();
      const poleGeo = new THREE.CylinderGeometry(0.020, 0.026, 1.55, 5);
      const poleMat = new THREE.MeshStandardMaterial({ color: 0x5c3e24, roughness: 0.9 });
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.y = 0.77;
      const clothGeo = new THREE.PlaneGeometry(0.88, 0.58, 6, 2);
      clothGeo.translate(0.44, 0, 0);
      const clothMat = new THREE.MeshStandardMaterial({
        map: shared.flagTextures[a.faction] || shared.flagTextures.patriot,
        side: THREE.DoubleSide,
        roughness: 0.72,
      });
      const cloth = new THREE.Mesh(clothGeo, clothMat);
      cloth.position.set(0, 1.28, 0);
      fg.add(pole, cloth);
      root.add(fg);
      disposables.push(poleGeo, poleMat, clothGeo, clothMat);
      regimentalFlags.push({
        group: fg,
        cloth,
        basePos: clothGeo.attributes.position.array.slice(),
        army: a,
        maxLineSpan,
        slotFraction: (fi + 0.5) / fCount,
        phase: rng() * Math.PI * 2,
      });
    }
  }

  let soldierMeshes = null;
  if (soldierSlots.length > 0) {
    const count = soldierSlots.length;
    const legsMat = new THREE.MeshStandardMaterial({ color: 0xeee8da, roughness: 0.85 });
    const coatMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 });
    const headMat = new THREE.MeshStandardMaterial({ color: 0xe3bc98, roughness: 0.8 });
    const hatMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 });
    const musketMat = new THREE.MeshStandardMaterial({ color: 0x38322c, metalness: 0.35, roughness: 0.6 });

    const legs = new THREE.InstancedMesh(shared.soldierLegsGeo, legsMat, count);
    const coats = new THREE.InstancedMesh(shared.soldierCoatGeo, coatMat, count);
    const heads = new THREE.InstancedMesh(shared.soldierHeadGeo, headMat, count);
    const hats = new THREE.InstancedMesh(shared.soldierHatGeo, hatMat, count);
    const muskets = new THREE.InstancedMesh(shared.soldierMusketGeo, musketMat, count);

    [legs, coats, heads, hats, muskets].forEach((m) => {
      m.frustumCulled = false;
      m.castShadow = m === coats || m === legs;
      m.receiveShadow = true;
      root.add(m);
    });

    soldierSlots.forEach((sl, i) => {
      const f = sl.army.faction;
      tmpCol.setHex(FACTION_COAT[f] || 0x265494);
      if (f === "patriot" && i % 5 === 0) tmpCol.setHex(0x6b5c46);
      tmpCol.offsetHSL(0, (rng() - 0.5) * 0.04, (rng() - 0.5) * 0.04);
      coats.setColorAt(i, tmpCol);
      hats.setColorAt(i, tmpCol.setHex(FACTION_HAT[f] || 0x1a1c20));
    });
    coats.instanceColor.needsUpdate = true;
    hats.instanceColor.needsUpdate = true;
    disposables.push(legsMat, coatMat, headMat, hatMat, musketMat);
    soldierMeshes = { legs, coats, heads, hats, muskets };
  }

  // --------------------------------------------------------------------------
  // 7. 30–40+ TALL-MASTED 3D WARSHIPS (BROADSIDE ANGLES!) & LANDING BOATS
  // --------------------------------------------------------------------------
  const shipSlots = [];
  for (const fl of theater.fleets || []) {
    const count = fl.count || 10;
    for (let i = 0; i < count; i++) {
      if (fl.mode === "moored") {
        let placed = false;
        for (let tries = 0; tries < 42; tries++) {
          const x = fl.area.cx + (rng() - 0.5) * fl.area.rx * 2;
          const z = fl.area.cz + (rng() - 0.5) * fl.area.rz * 2;
          if (theater.heightAt(x, z) < -0.22) {
            const tooClose = shipSlots.some((s) => Math.hypot(s.x0 - x, s.z0 - z) < 3.4);
            if (!tooClose) {
              shipSlots.push({
                fleet: fl,
                mode: "moored",
                faction: fl.faction,
                x0: x,
                z0: z,
                heading: (fl.area.heading ?? 0.9) + (rng() - 0.5) * 0.28,
                scale: 0.82 + rng() * 0.24,
                phase: rng() * Math.PI * 2,
              });
              placed = true;
              break;
            }
          }
        }
        if (!placed) {
          shipSlots.push({
            fleet: fl,
            mode: "moored",
            faction: fl.faction,
            x0: fl.area.cx + (rng() - 0.5) * fl.area.rx,
            z0: fl.area.cz + (rng() - 0.5) * fl.area.rz,
            heading: fl.area.heading ?? 0.9,
            scale: 0.84,
            phase: rng() * Math.PI * 2,
          });
        }
      } else {
        const lag = (i / Math.max(1, count)) * 0.72;
        const lat = (((i % 5) - 2) / 2.0) * (fl.spread || 12) * 0.52 + (rng() - 0.5) * 2.4;
        shipSlots.push({
          fleet: fl,
          mode: "sailing",
          faction: fl.faction,
          lag,
          lat,
          x0: 0,
          z0: 0,
          heading: fl.headingOverride ?? null,
          scale: 0.82 + rng() * 0.24,
          phase: rng() * Math.PI * 2,
        });
      }
    }
  }

  let shipMeshes = null;
  if (shipSlots.length > 0) {
    const count = shipSlots.length;
    const hullMat = new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.82 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xe6c37a, roughness: 0.72 });
    const mastMat = new THREE.MeshStandardMaterial({ color: 0x5c3e24, roughness: 0.88 });
    const sailMat = new THREE.MeshStandardMaterial({
      color: mood.night > 0.5 ? 0xb0bed0 : 0xf6f2e6,
      side: THREE.DoubleSide,
      roughness: 0.74,
    });
    const ensignMat = new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, roughness: 0.7 });

    const hulls = new THREE.InstancedMesh(shared.shipHullGeo, hullMat, count);
    const stripes = new THREE.InstancedMesh(shared.shipStripeGeo, stripeMat, count);
    const masts = new THREE.InstancedMesh(shared.shipMastsGeo, mastMat, count);
    const sails = new THREE.InstancedMesh(shared.shipSailsGeo, sailMat, count);
    const ensigns = new THREE.InstancedMesh(shared.shipEnsignGeo, ensignMat, count);

    [hulls, stripes, masts, sails, ensigns].forEach((m) => {
      m.frustumCulled = false;
      m.castShadow = m === hulls || m === sails;
      m.receiveShadow = true;
      root.add(m);
    });

    shipSlots.forEach((s, i) => {
      ensigns.setColorAt(i, tmpCol.setHex(s.faction === "french" ? 0xf5ecd2 : 0xcc2626));
    });
    ensigns.instanceColor.needsUpdate = true;

    let lanterns = null;
    if (mood.night > 0.5) {
      const lGeo = new THREE.SphereGeometry(0.18, 6, 6);
      lGeo.translate(0, 0.72, -1.35);
      const lMat = new THREE.MeshBasicMaterial({ color: 0xffd274 });
      lanterns = new THREE.InstancedMesh(lGeo, lMat, count);
      lanterns.frustumCulled = false;
      root.add(lanterns);
      disposables.push(lGeo, lMat);
    }

    disposables.push(hullMat, stripeMat, mastMat, sailMat, ensignMat);
    shipMeshes = { hulls, stripes, masts, sails, ensigns, lanterns };
  }

  // Shore Landing Boats & Delaware Ferries — placed side-by-side nose-in along the shoreline!
  const boatList = [];
  for (const bg of theater.boats || []) {
    const lineAng = bg.lineAngle !== undefined ? bg.lineAngle : bg.rot + Math.PI * 0.5;
    for (let i = 0; i < bg.count; i++) {
      const u = bg.count > 1 ? i / (bg.count - 1) - 0.5 : 0;
      const spread = bg.spread || 4.0;
      const bx = bg.cx + Math.cos(lineAng) * u * spread * 2 + (rng() - 0.5) * 0.35;
      const bz = bg.cz + Math.sin(lineAng) * u * spread * 2 + (rng() - 0.5) * 0.35;
      const by = bg.inWater ? 0.04 : Math.max(0.05, theater.heightAt(bx, bz) + 0.03);
      boatList.push({
        x: bx,
        y: by,
        z: bz,
        rot: bg.rot + (rng() - 0.5) * 0.14,
        inWater: !!bg.inWater,
        phase: rng() * Math.PI * 2,
      });
    }
  }
  let boatInst = null;
  if (boatList.length > 0) {
    const bMat = new THREE.MeshStandardMaterial({ color: 0x7a5636, roughness: 0.88 });
    boatInst = new THREE.InstancedMesh(shared.boatGeo, bMat, boatList.length);
    boatInst.castShadow = true;
    boatInst.receiveShadow = true;
    boatInst.frustumCulled = false;
    boatList.forEach((b, i) => {
      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(0, b.rot, 0);
      dummy.scale.setScalar(1.0);
      dummy.updateMatrix();
      boatInst.setMatrixAt(i, dummy.matrix);
    });
    boatInst.instanceMatrix.needsUpdate = true;
    root.add(boatInst);
    disposables.push(bMat);
  }

  // --------------------------------------------------------------------------
  // 8. GROUNDED TRANSLUCENT 3D CURVED TACTICAL CAMPAIGN ARROWS
  // --------------------------------------------------------------------------
  const arrowObjs = [];
  for (const ar of theater.arrows || []) {
    const obj = createGroundedArrow(ar, theater.heightAt);
    root.add(obj.mesh);
    arrowObjs.push(obj);
    disposables.push(obj.mesh.geometry, obj.mesh.material);
  }

  const firingDummy = new THREE.Object3D();

  function update(chapterProgress, timeSec) {
    if (soldierMeshes) {
      const { legs, coats, heads, hats, muskets } = soldierMeshes;
      for (let i = 0; i < soldierSlots.length; i++) {
        const sl = soldierSlots[i];
        const a = sl.army;
        let wx, wz, heading, isMoving = false, isFiring = false;

        if (a.type === "column" && a.route) {
          const span = Math.max(0.01, (a.tEnd ?? 1) - (a.tStart ?? 0));
          const uHead = clamp((chapterProgress - (a.tStart ?? 0)) / span, 0, 1);
          const tailSpan = a.tailSpan || 0.24;
          const colFrac = (sl.col / Math.max(1, sl.cols)) * tailSpan;
          const su = clamp(uHead - colFrac, 0, 1);
          const ev = evalPolyline2D(a.route, su);
          const perpX = -ev.dz;
          const perpZ = ev.dx;
          const lateral = (sl.row - (sl.ranks - 1) * 0.5) * sl.rowSpacing + sl.jitterX;
          wx = ev.x + perpX * lateral + ev.dx * sl.jitterZ;
          wz = ev.z + perpZ * lateral + ev.dz * sl.jitterZ;
          heading = Math.atan2(ev.dx, ev.dz);
          isMoving = uHead > 0.01 && uHead < 0.99;
        } else {
          const cos = Math.cos(a.rot || 0);
          const sin = Math.sin(a.rot || 0);
          const lx = (sl.col - (sl.cols - 1) * 0.5) * sl.colSpacing + sl.jitterX;
          const lz = (sl.row - (sl.ranks - 1) * 0.5) * sl.rowSpacing + sl.jitterZ;
          wx = a.x + lx * cos - lz * sin;
          wz = a.z + lx * sin + lz * cos;
          heading = a.rot || 0;
        }

        if (a.firing && chapterProgress >= a.firing.tStart && chapterProgress <= a.firing.tEnd) {
          isFiring = true;
        }

        const rawH = theater.heightAt(wx, wz);
        // Hide any edge soldier that would accidentally step into deep water (zero water-walking!)
        if (rawH < 0.10 && !a.allowWater) {
          dummy.position.set(0, -20, 0);
          dummy.scale.setScalar(0.001);
          dummy.updateMatrix();
          legs.setMatrixAt(i, dummy.matrix);
          coats.setMatrixAt(i, dummy.matrix);
          heads.setMatrixAt(i, dummy.matrix);
          hats.setMatrixAt(i, dummy.matrix);
          muskets.setMatrixAt(i, dummy.matrix);
          continue;
        }

        const gy = Math.max(0.10, rawH);
        const bob = isMoving ? Math.abs(Math.sin(timeSec * 7.8 + sl.phase)) * 0.07 : 0;

        dummy.position.set(wx, gy + bob, wz);
        dummy.rotation.set(0, heading, isMoving ? Math.sin(timeSec * 7.8 + sl.phase) * 0.05 : 0);
        dummy.scale.setScalar(1.0);
        dummy.updateMatrix();

        legs.setMatrixAt(i, dummy.matrix);
        coats.setMatrixAt(i, dummy.matrix);
        heads.setMatrixAt(i, dummy.matrix);
        hats.setMatrixAt(i, dummy.matrix);

        if (isFiring) {
          const volleyWave = Math.sin(timeSec * 2.4 + sl.row * 1.4) > 0.15;
          firingDummy.position.set(wx, gy + bob, wz);
          firingDummy.rotation.set(volleyWave ? 0.95 : 0.12, heading, 0);
          firingDummy.scale.setScalar(1.0);
          firingDummy.updateMatrix();
          muskets.setMatrixAt(i, firingDummy.matrix);
        } else {
          muskets.setMatrixAt(i, dummy.matrix);
        }
      }
      legs.instanceMatrix.needsUpdate = true;
      coats.instanceMatrix.needsUpdate = true;
      heads.instanceMatrix.needsUpdate = true;
      hats.instanceMatrix.needsUpdate = true;
      muskets.instanceMatrix.needsUpdate = true;
    }

    for (const fl of regimentalFlags) {
      const a = fl.army;
      let fx, fz;
      if (a.type === "column" && a.route) {
        const span = Math.max(0.01, (a.tEnd ?? 1) - (a.tStart ?? 0));
        const uHead = clamp((chapterProgress - (a.tStart ?? 0)) / span, 0, 1);
        const su = clamp(uHead - fl.slotFraction * (a.tailSpan || 0.20), 0, 1);
        const ev = evalPolyline2D(a.route, su);
        fx = ev.x;
        fz = ev.z;
      } else {
        const cos = Math.cos(a.rot || 0);
        const sin = Math.sin(a.rot || 0);
        const lx = (fl.slotFraction - 0.5) * fl.maxLineSpan * 0.72;
        fx = a.x + lx * cos;
        fz = a.z + lx * sin;
      }
      fl.group.position.set(fx, Math.max(0.14, theater.heightAt(fx, fz)), fz);
      fl.group.rotation.y = 0.55 + Math.sin(timeSec * 0.9 + fl.phase) * 0.18;

      const posAttr = fl.cloth.geometry.attributes.position;
      for (let k = 0; k < posAttr.count; k++) {
        const bx = fl.basePos[k * 3];
        const by = fl.basePos[k * 3 + 1];
        posAttr.setZ(k, Math.sin(timeSec * 6.8 - bx * 4.5 + by * 1.4 + fl.phase) * 0.12 * bx);
      }
      posAttr.needsUpdate = true;
    }

    if (shipMeshes) {
      const { hulls, stripes, masts, sails, ensigns, lanterns } = shipMeshes;
      for (let i = 0; i < shipSlots.length; i++) {
        const s = shipSlots[i];
        let sx = s.x0;
        let sz = s.z0;
        let heading = s.heading;

        if (s.mode === "sailing") {
          const fl = s.fleet;
          const span = Math.max(0.01, (fl.tEnd ?? 1) - (fl.tStart ?? 0));
          const u = clamp((chapterProgress - (fl.tStart ?? 0)) / span, 0, 1);
          const su = clamp(u * 0.85 + 0.15 - s.lag * 0.72, 0.0, 1.0);
          const ev = evalPolyline2D(fl.route, su);
          const perpX = -ev.dz;
          const perpZ = ev.dx;
          sx = ev.x + perpX * s.lat;
          sz = ev.z + perpZ * s.lat;
          heading = s.heading !== null ? s.heading : Math.atan2(ev.dx, ev.dz);
        }

        const bob = Math.sin(timeSec * 1.65 + s.phase) * 0.05;
        const roll = Math.sin(timeSec * 1.35 + s.phase) * 0.045;
        const pitch = Math.cos(timeSec * 1.1 + s.phase * 1.3) * 0.03;

        dummy.position.set(sx, 0.02 + bob, sz);
        dummy.rotation.set(pitch, heading, roll);
        dummy.scale.setScalar(s.scale);
        dummy.updateMatrix();

        hulls.setMatrixAt(i, dummy.matrix);
        stripes.setMatrixAt(i, dummy.matrix);
        masts.setMatrixAt(i, dummy.matrix);
        sails.setMatrixAt(i, dummy.matrix);
        ensigns.setMatrixAt(i, dummy.matrix);
        if (lanterns) lanterns.setMatrixAt(i, dummy.matrix);
      }
      hulls.instanceMatrix.needsUpdate = true;
      stripes.instanceMatrix.needsUpdate = true;
      masts.instanceMatrix.needsUpdate = true;
      sails.instanceMatrix.needsUpdate = true;
      ensigns.instanceMatrix.needsUpdate = true;
      if (lanterns) lanterns.instanceMatrix.needsUpdate = true;
    }

    if (boatInst) {
      boatList.forEach((b, i) => {
        const bob = b.inWater ? Math.sin(timeSec * 2.1 + b.phase) * 0.04 : 0;
        const sway = b.inWater ? Math.sin(timeSec * 1.5 + b.phase) * 0.06 : 0;
        dummy.position.set(b.x + (b.inWater ? Math.sin(timeSec * 0.4 + b.phase) * 0.35 : 0), b.y + bob, b.z);
        dummy.rotation.set(0, b.rot, sway);
        dummy.scale.setScalar(1.0);
        dummy.updateMatrix();
        boatInst.setMatrixAt(i, dummy.matrix);
      });
      boatInst.instanceMatrix.needsUpdate = true;
    }

    if (iceState) {
      const { inst, floes, river } = iceState;
      for (let i = 0; i < floes.length; i++) {
        const f = floes[i];
        const u = (f.u + timeSec * f.speed) % 1.0;
        const ev = evalPolyline2D(river, u);
        const perpX = -ev.dz;
        const perpZ = ev.dx;
        dummy.position.set(ev.x + perpX * f.lat, 0.03, ev.z + perpZ * f.lat);
        dummy.rotation.set(0, f.rot + timeSec * f.spin, 0);
        dummy.scale.set(f.sx, 1, f.sz);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
    }

    for (const ar of arrowObjs) {
      ar.update(chapterProgress, timeSec);
    }
  }

  return {
    root,
    soldierCount: soldierSlots.length,
    shipCount: shipSlots.length,
    treeCount: treeMatrices.length,
    update,
    dispose() {
      disposables.forEach((d) => d?.dispose?.());
    },
  };
}

function createGroundedArrow(def, heightAt) {
  const segs = 56;
  const baseWidth = def.width || 2.4;
  const headLenFrac = 0.24;

  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const ev = evalPolyline2D(def.pts, u);
    const perpX = -ev.dz;
    const perpZ = ev.dx;

    let hw;
    if (u < 1 - headLenFrac) {
      const su = u / (1 - headLenFrac);
      hw = baseWidth * lerp(0.32, 0.56, su);
    } else {
      const hu = (u - (1 - headLenFrac)) / headLenFrac;
      hw = baseWidth * lerp(1.18, 0.03, hu);
    }

    const lx = ev.x + perpX * hw;
    const lz = ev.z + perpZ * hw;
    const rx = ev.x - perpX * hw;
    const rz = ev.z - perpZ * hw;

    const lift = 0.24 + Math.sin(u * Math.PI) * 0.22;
    const ly = Math.max(0.14, heightAt(lx, lz) + lift);
    const ry = Math.max(0.14, heightAt(rx, rz) + lift);

    positions.push(lx, ly, lz, rx, ry, rz);
    uvs.push(u, 0, u, 1);

    if (i < segs) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const colors = {
    british: new THREE.Color(0xc82b2b),
    patriot: new THREE.Color(0x2762c4),
    french:  new THREE.Color(0xd9a634),
  };
  const rimColors = {
    british: new THREE.Color(0xf27a68),
    patriot: new THREE.Color(0x7fb4ff),
    french:  new THREE.Color(0xffe296),
  };

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    uniforms: {
      uColor: { value: colors[def.faction] || colors.patriot },
      uRim: { value: rimColors[def.faction] || rimColors.patriot },
      uReveal: { value: 1.0 },
      uTime: { value: 0.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform vec3 uRim;
      uniform float uReveal;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        if (vUv.x > uReveal) discard;
        float tailFade = smoothstep(0.0, 0.22, vUv.x);
        float tipSoft = 1.0 - smoothstep(max(0.01, uReveal - 0.04), uReveal, vUv.x) * 0.14;
        float edge = smoothstep(0.36, 0.50, abs(vUv.y - 0.5));
        float sheen = 0.08 * sin(vUv.x * 16.0 - uTime * 2.8);
        vec3 col = mix(uColor, uRim, edge * 0.58 + max(0.0, sheen));
        float alpha = (0.72 + edge * 0.18) * tailFade * tipSoft;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 4;

  return {
    mesh,
    update(chapterProgress, timeSec) {
      const t0 = def.tStart ?? 0;
      const t1 = def.tEnd ?? 1;
      const span = Math.max(0.01, t1 - t0);
      const u = clamp((chapterProgress - t0) / span, 0, 1);
      const reveal = t0 <= 0.01 ? Math.max(0.95, u) : u;
      mesh.visible = chapterProgress >= t0 - 0.02 && reveal > 0.02;
      mat.uniforms.uReveal.value = reveal;
      mat.uniforms.uTime.value = timeSec;
    },
  };
}
