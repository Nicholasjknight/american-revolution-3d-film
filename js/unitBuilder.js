/**
 * 3D miniature armies (ranked soldiers + cannon + waving regimental flags),
 * Ships-of-the-Line naval squadrons, and animated glowing campaign route ribbons.
 */

import * as THREE from "three";
import { sampleTerrainHeight } from "./geoData.js";

const FACTION_STYLE = {
  patriot: { coat: 0x1d4ed8, trim: 0xfef3c7, flag: 0x2563eb, ribbon: 0x3b82f6, sail: 0xf8f0dc },
  british: { coat: 0xb91c1c, trim: 0xf8fafc, flag: 0xdc2626, ribbon: 0xef4444, sail: 0xefe2c6 },
  french:  { coat: 0xf1f5f9, trim: 0xd4a442, flag: 0xf5c86b, ribbon: 0xf5c86b, sail: 0xfff8e7 },
};

function createArmyFormation(faction, unitCount = 6) {
  const st = FACTION_STYLE[faction] || FACTION_STYLE.patriot;
  const g = new THREE.Group();

  const coatMat = new THREE.MeshStandardMaterial({ color: st.coat, roughness: 0.6 });
  const trimMat = new THREE.MeshStandardMaterial({ color: st.trim, roughness: 0.7 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a442, metalness: 0.75, roughness: 0.35 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.85 });

  // Ground base plaque for clear readability against terrain
  const baseMat = new THREE.MeshStandardMaterial({
    color: st.ribbon,
    roughness: 0.6,
    metalness: 0.25,
    emissive: st.ribbon,
    emissiveIntensity: 0.25,
  });
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 1.45), baseMat);
  base.position.y = 0.07;
  base.castShadow = true;
  g.add(base);

  // Miniature soldiers arranged in tight tactical ranks
  const soldiers = [];
  const cols = 3;
  const rows = Math.max(2, Math.ceil(unitCount / cols));
  let placed = 0;
  for (let r = 0; r < rows && placed < unitCount; r++) {
    for (let c = 0; c < cols && placed < unitCount; c++) {
      const s = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.42, 7), coatMat);
      body.position.y = 0.29;
      const sash = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.18), trimMat);
      sash.position.y = 0.34;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.095, 7, 6), trimMat);
      head.position.y = 0.56;
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.12, 3), hatMat);
      hat.position.y = 0.67;
      s.add(body, sash, head, hat);
      s.position.set((c - 1) * 0.42, 0.08, (r - (rows - 1) * 0.5) * 0.42);
      s.castShadow = true;
      g.add(s);
      soldiers.push(s);
      placed++;
    }
  }

  // Miniature brass field cannon at front
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.068, 0.48, 8), brassMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0.45, 0.28, 0.62);
  const carriage = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.26), woodMat);
  carriage.position.set(0.45, 0.2, 0.56);
  g.add(barrel, carriage);

  // Regimental waving flag
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.85, 6), woodMat);
  pole.position.set(-0.55, 0.96, 0.1);
  const flagGeo = new THREE.PlaneGeometry(0.95, 0.58, 6, 3);
  flagGeo.translate(0.475, 0, 0);
  const flagMat = new THREE.MeshStandardMaterial({
    color: st.flag,
    emissive: st.flag,
    emissiveIntensity: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.7,
  });
  const flag = new THREE.Mesh(flagGeo, flagMat);
  flag.position.set(-0.55, 1.56, 0.1);
  g.add(pole, flag);

  // Small gold tip / chevron stripe on flag for faction distinction
  g.userData = { soldiers, flag, baseFlagPos: flagGeo.attributes.position.array.slice() };
  g.scale.setScalar(1.08);
  return g;
}

function createShipOfLine(faction) {
  const st = FACTION_STYLE[faction] || FACTION_STYLE.british;
  const g = new THREE.Group();

  const hullMat = new THREE.MeshStandardMaterial({ color: 0x4b2e1b, roughness: 0.8 });
  const trimMat = new THREE.MeshStandardMaterial({ color: st.ribbon, roughness: 0.6, emissive: st.ribbon, emissiveIntensity: 0.2 });
  const sailMat = new THREE.MeshStandardMaterial({
    color: st.sail,
    side: THREE.DoubleSide,
    roughness: 0.78,
    emissive: 0x3b3324,
    emissiveIntensity: 0.45,
  });
  const mastMat = new THREE.MeshStandardMaterial({ color: 0x6b472a, roughness: 0.9 });

  // Tapered hull
  const hull = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.32, 1.65), hullMat);
  hull.position.y = 0.16;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 1.48), trimMat);
  stripe.position.y = 0.22;
  const bow = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.55, 4), hullMat);
  bow.rotation.x = Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.position.set(0, 0.18, 1.05);
  g.add(hull, stripe, bow);

  // 3 masts + billowing square sails
  [0.42, 0.0, -0.45].forEach((mz, idx) => {
    const h = idx === 1 ? 1.55 : idx === 0 ? 1.25 : 1.05;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, h, 6), mastMat);
    mast.position.set(0, h * 0.5 + 0.25, mz);
    g.add(mast);

    const sailW = idx === 1 ? 0.95 : 0.72;
    const sailH = idx === 1 ? 0.68 : 0.52;
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(sailW, sailH, 4, 2), sailMat);
    // Curve sail forward gently like catching wind
    const sp = sail.geometry.attributes.position;
    for (let i = 0; i < sp.count; i++) {
      const sy = sp.getY(i) / (sailH * 0.5);
      const sx = sp.getX(i) / (sailW * 0.5);
      sp.setZ(i, (1 - sx * sx * 0.4) * (1 - sy * sy * 0.65) * 0.18);
    }
    sail.geometry.computeVertexNormals();
    sail.position.set(0, h * 0.52 + 0.28, mz + 0.06);
    g.add(sail);
  });

  // Top pennant
  const pennant = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.16),
    new THREE.MeshBasicMaterial({ color: st.flag, side: THREE.DoubleSide })
  );
  pennant.position.set(0.21, 1.72, 0);
  g.add(pennant);

  // Warm stern lantern glow so ships read crisply during the Yorktown night siege
  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0xffd27a })
  );
  lantern.position.set(0, 0.42, -0.82);
  g.add(lantern);

  // Flat horizontal V-shaped ocean wake behind stern (fixes vertical-cone rotation bug)
  const wakeCvs = document.createElement("canvas");
  wakeCvs.width = 64;
  wakeCvs.height = 128;
  const wctx = wakeCvs.getContext("2d");
  const wg = wctx.createLinearGradient(0, 0, 0, 128);
  wg.addColorStop(0, "rgba(215, 238, 255, 0.62)");
  wg.addColorStop(1, "rgba(215, 238, 255, 0.0)");
  wctx.fillStyle = wg;
  wctx.beginPath();
  wctx.moveTo(28, 0);
  wctx.lineTo(36, 0);
  wctx.lineTo(62, 128);
  wctx.lineTo(2, 128);
  wctx.closePath();
  wctx.fill();
  const wakeTex = new THREE.CanvasTexture(wakeCvs);
  const wakeMat = new THREE.MeshBasicMaterial({
    map: wakeTex,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 2.35), wakeMat);
  wake.rotation.x = -Math.PI / 2;
  wake.position.set(0, 0.04, -1.85);
  g.add(wake);

  g.scale.setScalar(1.05);
  return g;
}

function createRouteRibbon(points, faction, isNaval = false) {
  const st = FACTION_STYLE[faction] || FACTION_STYLE.patriot;
  const vecs = points.map((p) => {
    const y = isNaval ? 0.28 : Math.max(0.36, sampleTerrainHeight(p.x, p.z) + 0.22);
    return new THREE.Vector3(p.x, y, p.z);
  });
  const curve = new THREE.CatmullRomCurve3(vecs);
  const geo = new THREE.TubeGeometry(curve, 64, isNaval ? 0.11 : 0.15, 6, false);
  const mat = new THREE.MeshBasicMaterial({
    color: st.ribbon,
    transparent: true,
    opacity: isNaval ? 0.58 : 0.78,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  return { curve, mesh, mat, isNaval };
}

export function createUnitDirector(scene) {
  const root = new THREE.Group();
  scene.add(root);

  let activeChapterId = -1;
  let activeArmies = [];
  let activeFleets = [];

  function clear() {
    while (root.children.length > 0) {
      const child = root.children.pop();
      child.traverse?.((obj) => {
        if (obj.geometry) obj.geometry.dispose?.();
      });
    }
    activeArmies = [];
    activeFleets = [];
  }

  function loadChapter(chapter) {
    if (chapter.id === activeChapterId) return;
    activeChapterId = chapter.id;
    clear();

    for (const def of chapter.armies || []) {
      const ribbon = createRouteRibbon(def.route, def.faction, false);
      root.add(ribbon.mesh);
      const token = createArmyFormation(def.faction, def.units || 6);
      root.add(token);
      activeArmies.push({ def, ribbon, token });
    }

    for (const def of chapter.fleets || []) {
      const ribbon = createRouteRibbon(def.route, def.faction, true);
      root.add(ribbon.mesh);
      const ships = [];
      const count = def.ships || 3;
      for (let i = 0; i < count; i++) {
        const ship = createShipOfLine(def.faction);
        root.add(ship);
        ships.push(ship);
      }
      activeFleets.push({ def, ribbon, ships });
    }
  }

  function update(chapterProgress, timeSec) {
    for (const a of activeArmies) {
      const { def, ribbon, token } = a;
      const span = Math.max(0.01, def.tEnd - def.tStart);
      const u = THREE.MathUtils.clamp((chapterProgress - def.tStart) / span, 0, 1);

      // Reveal campaign ribbon smoothly as army marches
      const totalIdx = ribbon.mesh.geometry.index ? ribbon.mesh.geometry.index.count : 0;
      if (totalIdx) {
        ribbon.mesh.geometry.setDrawRange(0, Math.floor(totalIdx * Math.max(0.05, u)));
      }

      const pt = ribbon.curve.getPointAt(u);
      const tan = ribbon.curve.getTangentAt(Math.min(0.995, u));
      token.position.set(pt.x, Math.max(0.32, sampleTerrainHeight(pt.x, pt.z) + 0.08), pt.z);
      token.rotation.y = Math.atan2(tan.x, tan.z);
      token.visible = chapterProgress >= Math.max(0, def.tStart - 0.08);

      // Marching soldier bob + waving regimental flag
      const { soldiers, flag, baseFlagPos } = token.userData;
      const moving = u > 0.01 && u < 0.99;
      soldiers.forEach((s, i) => {
        s.position.y = 0.08 + (moving ? Math.abs(Math.sin(timeSec * 8.5 + i * 1.1)) * 0.09 : 0);
      });
      const fp = flag.geometry.attributes.position;
      for (let i = 0; i < fp.count; i++) {
        const bx = baseFlagPos[i * 3];
        const by = baseFlagPos[i * 3 + 1];
        fp.setZ(i, Math.sin(timeSec * 6.5 - bx * 4.2 + by * 1.5) * 0.14 * bx);
      }
      fp.needsUpdate = true;
    }

    for (const f of activeFleets) {
      const { def, ribbon, ships } = f;
      const span = Math.max(0.01, def.tEnd - def.tStart);
      const u = THREE.MathUtils.clamp((chapterProgress - def.tStart) / span, 0, 1);

      const totalIdx = ribbon.mesh.geometry.index ? ribbon.mesh.geometry.index.count : 0;
      if (totalIdx) {
        ribbon.mesh.geometry.setDrawRange(0, Math.floor(totalIdx * Math.max(0.06, u)));
      }

      ships.forEach((ship, i) => {
        const lag = i * 0.055;
        const su = THREE.MathUtils.clamp(u - lag, 0, 1);
        const pt = ribbon.curve.getPointAt(su);
        const tan = ribbon.curve.getTangentAt(Math.min(0.995, su));
        // Slight squadron lateral spread
        const perpX = -tan.z;
        const perpZ = tan.x;
        const sideOffset = ((i % 3) - 1) * 1.15;
        ship.position.set(
          pt.x + perpX * sideOffset,
          0.22 + Math.sin(timeSec * 2.1 + i * 1.7) * 0.05,
          pt.z + perpZ * sideOffset
        );
        ship.rotation.y = Math.atan2(tan.x, tan.z);
        ship.rotation.z = Math.sin(timeSec * 1.8 + i) * 0.06;
        ship.visible = chapterProgress >= Math.max(0, def.tStart - 0.08);
      });
    }
  }

  return { loadChapter, update, clear };
}
