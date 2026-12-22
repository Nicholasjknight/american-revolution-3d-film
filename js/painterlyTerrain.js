/**
 * Painterly 18th-century regional 3D diorama terrain builder, custom GLSL coastal water
 * with flipY=false bathymetry & subtle shoreline foam, curved italic serif cartographic
 * water labels, and season-matched sky dome.
 */

import * as THREE from "three";
import { DIORAMA_SIZE } from "./theaters.js";
import { clamp, fbm2D, lerp, mulberry32, smoothstep } from "./mathNoise.js";

/** Create atmospheric gradient sky dome with subtle warm horizon haze & Yorktown night stars. */
export function createSkyDome() {
  const geo = new THREE.SphereGeometry(380, 32, 24);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color(0x628bb5) },
      uHorizonColor: { value: new THREE.Color(0xd8d3c2) },
      uSunDir: { value: new THREE.Vector3(-0.6, 0.5, -0.3).normalize() },
      uSunColor: { value: new THREE.Color(0xfff2d4) },
      uNight: { value: 0.0 },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uNight;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y * 1.45 + 0.06, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uTopColor, pow(h, 0.58));
        float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
        col += uSunColor * pow(sunAmt, 12.0) * mix(0.18, 0.04, uNight);
        if (uNight > 0.25 && dir.y > 0.06) {
          vec2 sg = floor(dir.xz * 260.0 + dir.y * 180.0);
          float r = fract(sin(dot(sg, vec2(12.9898, 78.233))) * 43758.5453);
          float star = smoothstep(0.9958, 0.9998, r);
          col += vec3(0.84, 0.90, 1.0) * star * uNight * smoothstep(0.06, 0.28, dir.y) * 0.9;
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

/**
 * Generate a rich hand-painted 1024x1024 18th-century colonial farmland / hedgerow /
 * dirt-road / sandy-shoreline ground albedo texture aligned pixel-for-pixel with the diorama mesh.
 */
function paintGroundAlbedo(theater, mood, maxAnisotropy = 8) {
  const S = 1024;
  const cvs = document.createElement("canvas");
  cvs.width = S;
  cvs.height = S;
  const ctx = cvs.getContext("2d");
  const rng = mulberry32(theater.seed ^ 0x5f3759df);

  const half = DIORAMA_SIZE * 0.5;
  const worldToPx = (wx, wz) => [
    ((wx + half) / DIORAMA_SIZE) * S,
    ((wz + half) / DIORAMA_SIZE) * S,
  ];

  // Sample heightfield onto a fast 256x256 grid
  const G = 256;
  const hGrid = new Float32Array(G * G);
  for (let gy = 0; gy < G; gy++) {
    const wz = (gy / (G - 1) - 0.5) * DIORAMA_SIZE;
    for (let gx = 0; gx < G; gx++) {
      const wx = (gx / (G - 1) - 0.5) * DIORAMA_SIZE;
      hGrid[gy * G + gx] = theater.heightAt(wx, wz);
    }
  }
  const sampleH = (px, py) => {
    const gx = clamp((px / (S - 1)) * (G - 1), 0, G - 1.001);
    const gy = clamp((py / (S - 1)) * (G - 1), 0, G - 1.001);
    const ix = Math.floor(gx);
    const iy = Math.floor(gy);
    const fx = gx - ix;
    const fy = gy - iy;
    const h00 = hGrid[iy * G + ix];
    const h10 = hGrid[iy * G + ix + 1];
    const h01 = hGrid[(iy + 1) * G + ix];
    const h11 = hGrid[(iy + 1) * G + ix + 1];
    return lerp(lerp(h00, h10, fx), lerp(h01, h11, fx), fy);
  };

  // Bright, luminous 18th-century painterly gouache palettes tuned to surpass claude_long_island_ref.jpg
  const season = mood.season;
  const palettes = {
    summer: {
      meadow: [148, 166, 94],
      high: [118, 138, 72],
      fields: ["#b4c26c", "#d5cf86", "#95ad5e", "#ddd48a", "#859c54", "#c5c378", "#a4b868", "#cbc97e"],
      hedge: "rgba(56, 78, 32, 0.72)",
      furrow: "rgba(74, 88, 38, 0.14)",
      sand: [216, 204, 166],
      road: "#dad0b0",
      roadEdge: "#aa9d7c",
    },
    spring: {
      meadow: [138, 162, 92],
      high: [110, 134, 72],
      fields: ["#a4bc66", "#c6c87c", "#8ea85c", "#d0cc84", "#7e9950", "#b8c074"],
      hedge: "rgba(50, 72, 30, 0.70)",
      furrow: "rgba(68, 86, 38, 0.14)",
      sand: [210, 198, 160],
      road: "#d2c7a6",
      roadEdge: "#a19474",
    },
    autumn: {
      meadow: [150, 146, 82],
      high: [158, 118, 60],
      fields: ["#c6b668", "#dbc06a", "#a5aa5e", "#cc9c54", "#989a56", "#d4c274"],
      hedge: "rgba(104, 58, 24, 0.68)",
      furrow: "rgba(96, 68, 30, 0.14)",
      sand: [208, 192, 152],
      road: "#d2c09a",
      roadEdge: "#9f8864",
    },
    piedmont: {
      meadow: [152, 158, 88],
      high: [136, 130, 74],
      fields: ["#babf6e", "#d2c57c", "#9fad62", "#d6ba78", "#94a25a", "#c6b874"],
      hedge: "rgba(68, 78, 36, 0.66)",
      furrow: "rgba(118, 76, 46, 0.15)",
      sand: [204, 184, 146],
      road: "#caa880",
      roadEdge: "#997654",
    },
    winter: {
      // Crisp cool-silver twilight snow with dark mud roads & hedgerow contrast (ZERO blowout!)
      meadow: [192, 204, 216],
      high: [174, 188, 204],
      fields: ["#c2d0de", "#b4c3d2", "#cad7e3", "#a9b9ca", "#bccad8", "#aebecd"],
      hedge: "rgba(66, 78, 92, 0.65)",
      furrow: "rgba(92, 108, 126, 0.16)",
      sand: [148, 156, 164],
      road: "#847c6e",
      roadEdge: "#625e58",
    },
    winter_patchy: {
      meadow: [184, 194, 204],
      high: [158, 168, 178],
      fields: ["#bcc8d4", "#adbac8", "#c6d0da", "#9eaab4", "#b2bec8", "#949ea4"],
      hedge: "rgba(74, 76, 68, 0.62)",
      furrow: "rgba(90, 94, 96, 0.16)",
      sand: [142, 146, 142],
      road: "#827664",
      roadEdge: "#605648",
    },
    night: {
      meadow: [86, 106, 80],
      high: [72, 90, 70],
      fields: ["#607658", "#6f7e5c", "#546b50", "#76805e", "#4e644e", "#667658"],
      hedge: "rgba(26, 38, 30, 0.72)",
      furrow: "rgba(32, 44, 34, 0.16)",
      sand: [138, 134, 116],
      road: "#9c947d",
      roadEdge: "#6d6654",
    },
    golden: {
      meadow: [154, 166, 92],
      high: [128, 140, 74],
      fields: ["#b8c26c", "#d8cd80", "#9db062", "#e0ca82", "#8fa458", "#c8c276"],
      hedge: "rgba(60, 78, 34, 0.68)",
      furrow: "rgba(82, 88, 38, 0.14)",
      sand: [222, 206, 162],
      road: "#dfd0a8",
      roadEdge: "#ad9a74",
    },
  };
  const pal = palettes[season] || palettes.summer;

  // PASS 1: Base elevation-shaded terrain & seabed pixel fill
  const img = ctx.createImageData(S, S);
  const d = img.data;
  for (let py = 0; py < S; py += 2) {
    const wz = (py / (S - 1) - 0.5) * DIORAMA_SIZE;
    for (let px = 0; px < S; px += 2) {
      const wx = (px / (S - 1) - 0.5) * DIORAMA_SIZE;
      const h = sampleH(px, py);
      const n1 = fbm2D(wx * 0.14 + theater.seed * 0.001, wz * 0.14, 3);
      const n2 = fbm2D(wx * 0.52 - 3.1, wz * 0.52 + 2.4, 2);

      let r, g, b;
      if (h < -0.05) {
        const depthT = smoothstep(-0.05, -1.6, h);
        r = lerp(pal.sand[0] * 0.86, 40, depthT);
        g = lerp(pal.sand[1] * 0.86, 60, depthT);
        b = lerp(pal.sand[2] * 0.86, 74, depthT);
      } else {
        const elevT = smoothstep(0.6, 3.6, h);
        r = lerp(pal.meadow[0], pal.high[0], elevT);
        g = lerp(pal.meadow[1], pal.high[1], elevT);
        b = lerp(pal.meadow[2], pal.high[2], elevT);

        const mottle = n1 * 15 + n2 * 8;
        r += mottle;
        g += mottle * 1.05;
        b += mottle * 0.72;

        // Smooth wide sandy/pebble colonial shoreline
        const beachT = 1.0 - smoothstep(0.05, 0.58, h + n2 * 0.09);
        r = lerp(r, pal.sand[0], beachT * 0.94);
        g = lerp(g, pal.sand[1], beachT * 0.94);
        b = lerp(b, pal.sand[2], beachT * 0.94);
      }

      r = clamp(Math.round(r), 0, 255);
      g = clamp(Math.round(g), 0, 255);
      b = clamp(Math.round(b), 0, 255);

      for (let oy = 0; oy < 2; oy++) {
        for (let ox = 0; ox < 2; ox++) {
          const idx = ((py + oy) * S + (px + ox)) * 4;
          d[idx] = r;
          d[idx + 1] = g;
          d[idx + 2] = b;
          d[idx + 3] = 255;
        }
      }
    }
  }
  ctx.putImageData(img, 0, 0);

  // PASS 2: Crisp Painterly Patchwork Colonial Farmlands + Plowed Furrows + Hedgerows!
  const fieldCvs = document.createElement("canvas");
  fieldCvs.width = S;
  fieldCvs.height = S;
  const fctx = fieldCvs.getContext("2d");

  const drawPatchworkLayer = (angleDeg, cellW, cellH, alpha) => {
    fctx.save();
    fctx.translate(S * 0.5, S * 0.5);
    fctx.rotate((angleDeg * Math.PI) / 180);
    fctx.globalAlpha = alpha;
    const span = S * 0.85;
    for (let y = -span; y < span; y += cellH) {
      let x = -span;
      while (x < span) {
        const w = cellW * (0.65 + rng() * 0.75);
        const h = cellH * (0.74 + rng() * 0.44);
        const col = pal.fields[Math.floor(rng() * pal.fields.length)];
        fctx.fillStyle = col;
        fctx.fillRect(x + 1.5, y + 1.5, w - 3, h - 3);

        // Plowed colonial furrow stripes
        if (rng() > 0.22) {
          fctx.strokeStyle = pal.furrow;
          fctx.lineWidth = 1.2;
          const horiz = rng() > 0.45;
          fctx.beginPath();
          if (horiz) {
            for (let fy = y + 5; fy < y + h - 4; fy += 5.0) {
              fctx.moveTo(x + 3, fy);
              fctx.lineTo(x + w - 3, fy);
            }
          } else {
            for (let fx = x + 5; fx < x + w - 4; fx += 5.0) {
              fctx.moveTo(fx, y + 3);
              fctx.lineTo(fx, y + h - 3);
            }
          }
          fctx.stroke();
        }

        // Distinct dark-olive hedgerow plot divider
        fctx.strokeStyle = pal.hedge;
        fctx.lineWidth = 3.0;
        fctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
        x += w;
      }
    }
    fctx.restore();
  };

  drawPatchworkLayer(-16 + (theater.id % 5) * 3, 56, 44, 0.94);
  drawPatchworkLayer(26 - (theater.id % 4) * 5, 68, 52, 0.22);

  // Mask fields cleanly onto inland farmland slopes
  const fImg = fctx.getImageData(0, 0, S, S);
  const fd = fImg.data;
  for (let py = 0; py < S; py += 2) {
    for (let px = 0; px < S; px += 2) {
      const h = sampleH(px, py);
      const mask = smoothstep(0.42, 0.92, h) * (1.0 - smoothstep(3.1, 4.6, h));
      const aMul = clamp(mask * 0.86, 0, 0.86);
      for (let oy = 0; oy < 2; oy++) {
        for (let ox = 0; ox < 2; ox++) {
          const idx = ((py + oy) * S + (px + ox)) * 4;
          fd[idx + 3] = Math.round(fd[idx + 3] * aMul);
        }
      }
    }
  }
  fctx.putImageData(fImg, 0, 0);
  ctx.drawImage(fieldCvs, 0, 0);

  // PASS 3: Soft painterly gouache lighting dapple
  for (let i = 0; i < 200; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const h = sampleH(x, y);
    if (h < 0.45) continue;
    const rad = 20 + rng() * 60;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, rad);
    const warm = rng() > 0.42;
    if (season === "winter" || season === "winter_patchy") {
      grad.addColorStop(0, warm ? "rgba(212, 224, 234, 0.16)" : "rgba(130, 148, 170, 0.14)");
    } else if (season === "autumn") {
      grad.addColorStop(0, warm ? "rgba(210, 142, 62, 0.16)" : "rgba(128, 134, 62, 0.14)");
    } else if (season === "night") {
      grad.addColorStop(0, warm ? "rgba(72, 92, 70, 0.15)" : "rgba(32, 46, 54, 0.18)");
    } else {
      grad.addColorStop(0, warm ? "rgba(214, 206, 128, 0.16)" : "rgba(86, 112, 52, 0.13)");
    }
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // PASS 4: Winding 18th-century Colonial Dirt Roads (subtle narrow country lanes!)
  const strokeRoad = (pts, widthPx, color) => {
    if (!pts || pts.length < 2) return;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = color;
    ctx.lineWidth = widthPx;
    ctx.beginPath();
    const p0 = worldToPx(pts[0][0], pts[0][1]);
    ctx.moveTo(p0[0], p0[1]);
    for (let i = 1; i < pts.length - 1; i++) {
      const pm = worldToPx(pts[i][0], pts[i][1]);
      const pn = worldToPx(pts[i + 1][0], pts[i + 1][1]);
      ctx.quadraticCurveTo(pm[0], pm[1], (pm[0] + pn[0]) * 0.5, (pm[1] + pn[1]) * 0.5);
    }
    const pLast = worldToPx(pts[pts.length - 1][0], pts[pts.length - 1][1]);
    ctx.lineTo(pLast[0], pLast[1]);
    ctx.stroke();
    ctx.restore();
  };

  for (const road of theater.roads || []) {
    strokeRoad(road, 10.5, pal.roadEdge);
    strokeRoad(road, 7.0, pal.road);
  }

  // PASS 5: Yorktown Siege Parallels & Charred Battle Scars
  for (const trench of theater.siegeParallels || []) {
    strokeRoad(trench, 12.0, "rgba(104, 80, 52, 0.88)");
    strokeRoad(trench, 5.5, "rgba(40, 30, 20, 0.90)");
  }
  for (const f of theater.fires || []) {
    const [fx, fy] = worldToPx(f.x, f.z);
    const rg = ctx.createRadialGradient(fx, fy, 4, fx, fy, 30 * f.scale);
    rg.addColorStop(0, "rgba(38, 28, 22, 0.52)");
    rg.addColorStop(1, "rgba(38, 28, 22, 0)");
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(fx, fy, 30 * f.scale, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(cvs);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;

  return { albedoTex: tex, hGrid, G };
}

/** Build the high-res 3D diorama terrain mesh + seamless outer edge falloff & coastal water. */
export function buildDioramaTerrain(theater, mood, maxAnisotropy = 8) {
  const group = new THREE.Group();
  const { albedoTex, hGrid, G } = paintGroundAlbedo(theater, mood, maxAnisotropy);

  const seg = 200;
  const geo = new THREE.PlaneGeometry(DIORAMA_SIZE, DIORAMA_SIZE, seg, seg);
  geo.rotateX(-Math.PI / 2);

  const half = DIORAMA_SIZE * 0.5;
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    let h = theater.heightAt(x, z);
    // Organic noise-modulated outer coast falloff so ZERO straight geometric box edges ever appear!
    const edgeJitter = fbm2D(x * 0.06 + 3.1, z * 0.06 - 2.7, 3) * 8.5;
    const edgeDist = Math.max(Math.abs(x), Math.abs(z)) + edgeJitter;
    if (edgeDist > half - 10.5 && h > -0.6) {
      const fade = smoothstep(half - 10.5, half - 1.5, edgeDist);
      h = lerp(h, -0.9, fade);
    }
    pos.setY(i, h);
  }
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: albedoTex,
    roughness: mood.season === "winter" || mood.season === "winter_patchy" ? 0.86 : 0.92,
    metalness: 0.02,
  });

  const terrainMesh = new THREE.Mesh(geo, mat);
  terrainMesh.receiveShadow = true;
  terrainMesh.castShadow = true;
  group.add(terrainMesh);

  // Bathymetry texture (flipY = false!) for exact shoreline foam & shallow tinting
  const bCvs = document.createElement("canvas");
  bCvs.width = G;
  bCvs.height = G;
  const bctx = bCvs.getContext("2d");
  const bImg = bctx.createImageData(G, G);
  for (let i = 0; i < G * G; i++) {
    const h = hGrid[i];
    const norm = clamp(Math.round(((h + 2.2) / 3.4) * 255), 0, 255);
    const idx = i * 4;
    bImg.data[idx] = norm;
    bImg.data[idx + 1] = h > 0.02 ? 255 : 0;
    bImg.data[idx + 2] = 0;
    bImg.data[idx + 3] = 255;
  }
  bctx.putImageData(bImg, 0, 0);
  const bathyTex = new THREE.CanvasTexture(bCvs);
  bathyTex.flipY = false; // Aligns canvas row 0 (North -Z) with uv.y=0!
  bathyTex.wrapS = THREE.ClampToEdgeWrapping;
  bathyTex.wrapT = THREE.ClampToEdgeWrapping;
  bathyTex.needsUpdate = true;

  const waterGeo = new THREE.PlaneGeometry(540, 540, 128, 128);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uBathy: { value: bathyTex },
      uSize: { value: DIORAMA_SIZE },
      uDeepColor: { value: new THREE.Color(mood.waterDeep) },
      uShallowColor: { value: new THREE.Color(mood.waterShallow) },
      uSunDir: { value: new THREE.Vector3(...mood.sunPos).normalize() },
      uSunColor: { value: new THREE.Color(mood.sunColor) },
      uFogColor: { value: new THREE.Color(mood.fogColor) },
      uFogNear: { value: mood.fogNear },
      uFogFar: { value: mood.fogFar },
      uNight: { value: mood.night || 0 },
    },
    vertexShader: `
      uniform float uTime;
      uniform float uSize;
      varying vec3 vWorldPos;
      varying vec2 vBathyUv;
      void main() {
        vec3 p = position;
        float w = sin(p.x * 0.28 + uTime * 1.1) * cos(p.z * 0.24 + uTime * 0.85) * 0.032
                + sin((p.x - p.z) * 0.52 - uTime * 1.5) * 0.014;
        p.y += w;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        vBathyUv = vec2(wp.x / uSize + 0.5, wp.z / uSize + 0.5);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform sampler2D uBathy;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uFogColor;
      uniform float uFogNear;
      uniform float uFogFar;
      uniform float uNight;
      varying vec3 vWorldPos;
      varying vec2 vBathyUv;

      float wave(vec2 p, float t) {
        return sin(p.x * 0.65 + t * 1.05) * cos(p.y * 0.58 - t * 0.8) * 0.45
             + sin(p.x * 1.4 - p.y * 1.1 + t * 1.6) * 0.25
             + sin(p.x * 2.7 + p.y * 2.2 - t * 2.1) * 0.12;
      }

      void main() {
        vec2 uv = clamp(vBathyUv, 0.002, 0.998);
        bool inBox = vBathyUv.x > 0.02 && vBathyUv.x < 0.98 && vBathyUv.y > 0.02 && vBathyUv.y < 0.98;
        vec4 b = inBox ? texture2D(uBathy, uv) : vec4(0.16, 0.0, 0.0, 1.0);
        float bathy = b.r;
        float isLand = b.g;

        vec2 wp = vWorldPos.xz;
        float e = 0.24;
        float h0 = wave(wp, uTime);
        float hx = wave(wp + vec2(e, 0.0), uTime);
        float hz = wave(wp + vec2(0.0, e), uTime);
        vec3 n = normalize(vec3((h0 - hx) * 0.58, 1.0, (h0 - hz) * 0.58));

        vec3 col = mix(uDeepColor, uShallowColor, smoothstep(0.18, 0.64, bathy));

        // Delicate shoreline foam right along coast edge
        float shoreBand = smoothstep(0.58, 0.635, bathy) * (1.0 - smoothstep(0.64, 0.675, bathy));
        float lap = sin(bathy * 92.0 - uTime * 2.1 + h0 * 2.2) * 0.5 + 0.5;
        float foam = shoreBand * (0.30 + lap * 0.44) * (1.0 - isLand * 0.75);
        vec3 foamCol = mix(vec3(0.86, 0.90, 0.92), vec3(0.36, 0.48, 0.62), uNight);
        col = mix(col, foamCol, clamp(foam * 0.6, 0.0, 0.6));

        vec3 vdir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(n, vdir), 0.0), 3.6);
        vec3 hvec = normalize(normalize(uSunDir) + vdir);
        float spec = pow(max(dot(n, hvec), 0.0), 75.0);
        col = mix(col, mix(uShallowColor * 1.18, uFogColor, 0.45), fresnel * 0.34);
        col += uSunColor * spec * mix(0.28, 0.16, uNight);

        float dist = length(cameraPosition - vWorldPos);
        float fogAmt = smoothstep(uFogNear, uFogFar, dist);
        col = mix(col, uFogColor, clamp(fogAmt, 0.0, 0.96));

        gl_FragColor = vec4(col, 0.95);
      }
    `,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = 0.0;
  waterMesh.receiveShadow = true;
  group.add(waterMesh);

  const labelsGroup = createCartographicWaterLabels(theater.waterLabels || [], mood);
  group.add(labelsGroup);

  return {
    group,
    terrainMesh,
    waterMesh,
    waterMat,
    dispose() {
      geo.dispose();
      mat.dispose();
      albedoTex.dispose();
      waterGeo.dispose();
      waterMat.dispose();
      bathyTex.dispose();
      labelsGroup.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          if (o.material.map) o.material.map.dispose();
          o.material.dispose();
        }
      });
    },
  };
}

function createCartographicWaterLabels(labels, mood) {
  const g = new THREE.Group();
  const isNight = (mood.night || 0) > 0.5;
  const ink = isNight ? "rgba(196, 218, 240, 0.56)" : "rgba(244, 246, 242, 0.64)";
  const shadow = isNight ? "rgba(6, 12, 24, 0.65)" : "rgba(24, 42, 56, 0.42)";

  for (const lbl of labels) {
    const cvs = document.createElement("canvas");
    cvs.width = 768;
    cvs.height = 192;
    const ctx = cvs.getContext("2d");
    ctx.clearRect(0, 0, cvs.width, cvs.height);

    ctx.font = 'italic 400 58px "Palatino Linotype", "Book Antiqua", Georgia, serif';
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = shadow;
    ctx.shadowBlur = 7;

    const chars = [...lbl.text];
    const spacing = 38;
    const totalW = (chars.length - 1) * spacing;
    const curve = lbl.curve || 0;

    chars.forEach((ch, i) => {
      const u = chars.length > 1 ? i / (chars.length - 1) - 0.5 : 0;
      const cx = cvs.width * 0.5 + u * totalW;
      const cy = cvs.height * 0.5 + curve * (u * u * 340 - 28);
      const slopeAngle = curve * u * 1.45;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(slopeAngle);
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    });

    const tex = new THREE.CanvasTexture(cvs);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;

    const w = lbl.width || 18;
    const h = w * (cvs.height / cvs.width);
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = lbl.rot || 0;
    mesh.position.set(lbl.x, 0.09, lbl.z);
    g.add(mesh);
  }
  return g;
}
