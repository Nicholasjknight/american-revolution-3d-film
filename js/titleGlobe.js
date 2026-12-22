/**
 * Dramatic curved atmospheric Earth / North Atlantic horizon scene for the Title Overlay.
 * Frames sunlit Eastern North America (13 Colonies), the Atlantic Ocean, and Western Europe
 * cleanly across the glowing blue atmospheric limb with golden campaign beacons & arcs.
 */

import * as THREE from "three";

function latLonToVec3(latDeg, lonDeg, radius) {
  const phi = THREE.MathUtils.degToRad(90 - latDeg);
  const theta = THREE.MathUtils.degToRad(lonDeg + 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

function createEarthTexture() {
  const w = 2048;
  const h = 1024;
  const cvs = document.createElement("canvas");
  cvs.width = w;
  cvs.height = h;
  const ctx = cvs.getContext("2d");

  // Rich luminous North Atlantic deep marine gradient
  const og = ctx.createLinearGradient(0, 0, 0, h);
  og.addColorStop(0.0, "#122b47");
  og.addColorStop(0.28, "#10355a");
  og.addColorStop(0.5, "#0e3b63");
  og.addColorStop(0.75, "#103152");
  og.addColorStop(1.0, "#11243a");
  ctx.fillStyle = og;
  ctx.fillRect(0, 0, w, h);

  // Delicate antique cartographic graticule across the Atlantic
  ctx.strokeStyle = "rgba(186, 214, 240, 0.085)";
  ctx.lineWidth = 1;
  for (let lat = -75; lat <= 75; lat += 15) {
    const y = ((90 - lat) / 180) * h;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }
  for (let lon = -165; lon <= 180; lon += 15) {
    const x = ((lon + 180) / 360) * w;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
  }

  function poly(coords, fill, stroke = "rgba(232, 216, 174, 0.45)") {
    if (coords.length < 3) return;
    const pts = coords.map(([lon, lat]) => [((lon + 180) / 360) * w, ((90 - lat) / 180) * h]);
    ctx.beginPath();
    const n = pts.length;
    const startMidX = (pts[n - 1][0] + pts[0][0]) * 0.5;
    const startMidY = (pts[n - 1][1] + pts[0][1]) * 0.5;
    ctx.moveTo(startMidX, startMidY);
    for (let i = 0; i < n; i++) {
      const curr = pts[i];
      const next = pts[(i + 1) % n];
      ctx.quadraticCurveTo(curr[0], curr[1], (curr[0] + next[0]) * 0.5, (curr[1] + next[1]) * 0.5);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
  }

  // Sunlit painterly North America
  const naGrad = ctx.createLinearGradient(0, h * 0.14, 0, h * 0.55);
  naGrad.addColorStop(0, "#56704b");
  naGrad.addColorStop(0.42, "#6c8452");
  naGrad.addColorStop(0.76, "#838e56");
  naGrad.addColorStop(1, "#9a9060");

  poly([
    [-130, 56], [-115, 62], [-95, 63], [-80, 62], [-64, 60], [-56, 52],
    [-60, 47], [-66, 44], [-67, 45], [-70.2, 43.2], [-70.8, 42.3], [-70.0, 41.8],
    [-71.3, 41.4], [-73.9, 40.6], [-74.8, 39.0], [-75.8, 37.1], [-75.6, 35.4],
    [-77.9, 33.9], [-79.9, 32.7], [-81.3, 30.7], [-80.2, 25.4], [-82.5, 27.5],
    [-84.5, 30.0], [-89.5, 29.2], [-97.2, 26.0], [-97.8, 22.0], [-90.5, 21.0],
    [-87.2, 21.2], [-88.5, 16.0], [-83.5, 14.5], [-84.0, 9.5], [-79.0, 8.8],
    [-85.0, 10.5], [-93.0, 15.0], [-105.0, 20.0], [-110.5, 24.5], [-117.0, 32.5],
    [-124.2, 40.5], [-125.0, 49.0]
  ], naGrad);

  // Subtle Greenland, Newfoundland, Caribbean, South America
  poly([[-50, 61], [-42, 61], [-24, 70], [-24, 79], [-48, 81], [-62, 75], [-54, 68]], "#6e8696", "rgba(195,216,232,0.28)");
  poly([[-59, 48], [-53, 47], [-55, 51], [-59, 50]], "#60774c");
  poly([[-84.8, 22.0], [-81.0, 23.1], [-74.2, 20.1], [-77.5, 19.9], [-82.5, 21.6]], "#758852");
  poly([[-74.2, 19.8], [-68.4, 18.6], [-71.5, 17.9], [-74.3, 18.3]], "#758852");
  poly([[-79, 9], [-72, 12], [-62, 10.5], [-50, 1], [-35, -6], [-40, -22], [-58, -36], [-68, -54], [-74, -46], [-71, -18], [-81, -5]], "#63784a");

  // Western Europe, Britain, Ireland, France, Iberia, North Africa
  poly([
    [-9.5, 37.0], [-9.2, 43.0], [-1.8, 43.4], [-4.5, 48.4], [1.6, 51.0], [8.5, 54.0],
    [10.5, 57.5], [14.0, 54.0], [22.0, 55.0], [28.0, 60.0], [32.0, 69.0], [50.0, 68.0],
    [55.0, 48.0], [42.0, 42.0], [28.0, 41.0], [23.0, 37.5], [16.0, 38.0], [12.5, 42.0],
    [7.5, 43.8], [3.2, 42.4], [-0.5, 38.5], [-5.5, 36.0]
  ], "#6a7f52");
  poly([[-5.5, 50.1], [1.4, 51.3], [1.7, 52.8], [-1.5, 55.5], [-3.2, 58.6], [-5.8, 57.8], [-4.9, 54.5], [-5.1, 51.8]], "#677c50");
  poly([[-10.2, 51.6], [-6.1, 52.2], [-5.8, 55.2], [-9.8, 54.3]], "#62784c");
  poly([[5, 59], [10, 59], [18, 60], [22, 66], [30, 70], [18, 69], [10, 64]], "#5d7252");
  poly([[-17, 15], [-16, 21], [-10, 30], [-5.5, 35.8], [10.5, 37.2], [25, 31.5], [33, 31.2], [43, 12], [35, -10], [12, -16], [10, 4], [-8, 5]], "#968864");

  // Warm golden colonial theater glow along the 13 Colonies
  const cx13 = ((-74.5 + 180) / 360) * w;
  const cy13 = ((90 - 38.8) / 180) * h;
  const colGlow = ctx.createRadialGradient(cx13, cy13, 8, cx13, cy13, 130);
  colGlow.addColorStop(0, "rgba(255, 214, 120, 0.52)");
  colGlow.addColorStop(0.5, "rgba(228, 178, 88, 0.22)");
  colGlow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = colGlow;
  ctx.fillRect(0, 0, w, h);

  // Subtle North Atlantic cloud wisps
  for (let i = 0; i < 70; i++) {
    const cx = Math.random() * w;
    const cy = h * (0.16 + Math.random() * 0.44);
    const rx = 26 + Math.random() * 88;
    const ry = 7 + Math.random() * 18;
    const cg = ctx.createRadialGradient(cx, cy, 2, cx, cy, rx);
    cg.addColorStop(0, "rgba(232, 242, 252, 0.16)");
    cg.addColorStop(1, "rgba(232, 242, 252, 0)");
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(cvs);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createTitleGlobeScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x040914);

  const camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.5, 600);

  // Crisp starfield
  const starCount = 1800;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const u = Math.random();
    const v = Math.random();
    const theta = 2 * Math.PI * u;
    const phi = Math.acos(2 * v - 1);
    const r = 180 + Math.random() * 90;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    const tint = 0.78 + Math.random() * 0.22;
    starCol[i * 3] = tint;
    starCol[i * 3 + 1] = tint * 0.96;
    starCol[i * 3 + 2] = Math.min(1, tint * 1.08);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute("color", new THREE.BufferAttribute(starCol, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ size: 0.72, vertexColors: true, transparent: true, opacity: 0.85 })
  );
  scene.add(stars);

  // Place curved Earth sphere slightly lower so the glowing horizon arches heroically under the title
  const globeGroup = new THREE.Group();
  const R = 36;
  globeGroup.position.set(0, -29.5, -16);
  scene.add(globeGroup);

  const earthTex = createEarthTexture();
  const earthMat = new THREE.MeshStandardMaterial({
    map: earthTex,
    roughness: 0.72,
    metalness: 0.06,
  });
  const earth = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), earthMat);
  globeGroup.add(earth);

  // Luminous sunlit atmospheric horizon limb
  const atmoMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    uniforms: {
      uSunDir: { value: new THREE.Vector3(-0.35, 0.65, 0.65).normalize() },
    },
    vertexShader: `
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      void main() {
        vec3 vdir = normalize(cameraPosition - vWorldPos);
        float rim = pow(clamp(1.0 + dot(vNormalW, vdir), 0.0, 1.0), 3.0);
        float sunSide = smoothstep(-0.35, 0.75, dot(-vNormalW, uSunDir));
        vec3 col = mix(vec3(0.36, 0.68, 1.0), vec3(0.95, 0.78, 0.48), sunSide * 0.22);
        gl_FragColor = vec4(col * rim * (0.75 + sunSide * 0.85), rim * 0.95);
      }
    `,
  });
  globeGroup.add(new THREE.Mesh(new THREE.SphereGeometry(R * 1.042, 72, 48), atmoMat));

  const innerAtmoMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      void main() {
        vec3 vdir = normalize(cameraPosition - vWorldPos);
        float fres = pow(1.0 - max(dot(vNormalW, vdir), 0.0), 3.4);
        gl_FragColor = vec4(vec3(0.42, 0.70, 1.0) * fres * 0.65, fres * 0.7);
      }
    `,
  });
  globeGroup.add(new THREE.Mesh(new THREE.SphereGeometry(R * 1.005, 64, 48), innerAtmoMat));

  // Exact alignment: place the mid-Atlantic (lat 37N, lon -50W) pointing directly toward the upper-front camera!
  // Compute quaternion mapping unit vector of (37N, -50W) onto (0, 0.82, 0.57) while keeping North pointing UP.
  const targetSurface = latLonToVec3(35, -52, 1).normalize();
  const desiredDir = new THREE.Vector3(0, 0.76, 0.65).normalize();
  const baseQuat = new THREE.Quaternion().setFromUnitVectors(targetSurface, desiredDir);
  // Correct roll so North Pole projects cleanly upward (+Y)
  const northNow = new THREE.Vector3(0, 1, 0).applyQuaternion(baseQuat);
  const upProj = new THREE.Vector3(northNow.x, northNow.y, 0);
  if (upProj.lengthSq() > 1e-4) {
    const rollAngle = Math.atan2(upProj.x, upProj.y);
    const rollQuat = new THREE.Quaternion().setFromAxisAngle(desiredDir, rollAngle);
    baseQuat.premultiply(rollQuat);
  }
  globeGroup.quaternion.copy(baseQuat);

  // Glowing 13 Colonies + France + London campaign beacons
  const beacons = [
    { lat: 42.36, lon: -71.06, col: 0xffd97d, s: 1.55 }, // Boston
    { lat: 40.71, lon: -74.01, col: 0xffd97d, s: 1.75 }, // New York
    { lat: 39.95, lon: -75.16, col: 0xffd97d, s: 1.65 }, // Philadelphia
    { lat: 37.24, lon: -76.51, col: 0xffc65c, s: 1.70 }, // Yorktown
    { lat: 32.78, lon: -79.93, col: 0xffd97d, s: 1.45 }, // Charleston
    { lat: 48.86, lon: 2.35,   col: 0xaad4ff, s: 1.65 }, // Paris
    { lat: 51.51, lon: -0.13,  col: 0xf47a7a, s: 1.55 }, // London
  ];
  const glowCanvas = document.createElement("canvas");
  glowCanvas.width = 64; glowCanvas.height = 64;
  const gctx = glowCanvas.getContext("2d");
  const gg = gctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  gg.addColorStop(0, "rgba(255,252,235,1)");
  gg.addColorStop(0.35, "rgba(250,202,98,0.65)");
  gg.addColorStop(1, "rgba(0,0,0,0)");
  gctx.fillStyle = gg;
  gctx.fillRect(0, 0, 64, 64);
  const beaconTex = new THREE.CanvasTexture(glowCanvas);

  const beaconSprites = [];
  for (const b of beacons) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: beaconTex,
        color: b.col,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    sp.position.copy(latLonToVec3(b.lat, b.lon, R * 1.008));
    sp.scale.setScalar(b.s);
    globeGroup.add(sp);
    beaconSprites.push({ sp, base: b.s, phase: Math.random() * Math.PI * 2 });
  }

  // Glowing transatlantic maritime arcs (France -> Newport & Yorktown, Britain -> New York)
  function addArc(lat1, lon1, lat2, lon2, color, lift = 3.8) {
    const p1 = latLonToVec3(lat1, lon1, R * 1.005);
    const p2 = latLonToVec3(lat2, lon2, R * 1.005);
    const pts = [];
    for (let i = 0; i <= 54; i++) {
      const t = i / 54;
      const v = p1.clone().lerp(p2, t).normalize();
      pts.push(v.multiplyScalar(R * 1.005 + Math.sin(t * Math.PI) * lift));
    }
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending })
    );
    globeGroup.add(line);
    return line;
  }

  const arcs = [
    addArc(48.39, -4.49, 41.49, -71.31, 0xf6cf74, 4.0), // France -> Newport
    addArc(48.39, -4.49, 37.05, -76.05, 0xf0be54, 4.6), // France -> Chesapeake
    addArc(50.80, -1.09, 40.60, -74.05, 0xe86464, 3.6), // Britain -> New York
  ];

  // Warm sunlit daylight illuminating the curved Atlantic horizon
  const sun = new THREE.DirectionalLight(0xfff0d4, 2.85);
  sun.position.set(-28, 52, 58);
  scene.add(sun);

  const fill = new THREE.HemisphereLight(0x88b4e6, 0x0f1c32, 0.85);
  scene.add(fill);

  camera.position.set(0, 7.6, 25.5);
  camera.lookAt(0, 0.8, -16);

  const spinAxis = new THREE.Vector3(0, 1, 0);
  const driftQuat = new THREE.Quaternion();

  return {
    scene,
    camera,
    resize(w, h) {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    },
    update(timeSec) {
      driftQuat.setFromAxisAngle(spinAxis, Math.sin(timeSec * 0.08) * 0.055);
      globeGroup.quaternion.copy(baseQuat).premultiply(driftQuat);
      stars.rotation.y = timeSec * 0.004;
      for (const b of beaconSprites) {
        b.sp.scale.setScalar(b.base * (0.9 + Math.sin(timeSec * 2.4 + b.phase) * 0.18));
      }
      arcs.forEach((a, i) => {
        a.material.opacity = 0.5 + Math.sin(timeSec * 1.4 + i * 1.7) * 0.24;
      });
    },
  };
}
