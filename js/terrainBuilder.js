/**
 * Sculpted 3D Eastern North America relief terrain, instanced 18th-century forest canopy,
 * custom GLSL animated Atlantic Ocean (with properly oriented bathymetry & shoreline foam),
 * gilded nautical rhumb lines & 3D compass rose, rivers that hug relief, miniature cities/forts,
 * and collision-free 2D-projected HTML map markers.
 */

import * as THREE from "three";
import {
  LOCATIONS,
  RIVERS_WORLD,
  WORLD,
  fbm,
  project,
  sampleTerrainHeight,
  smoothNoise,
} from "./geoData.js";

function createSkyDome() {
  const geo = new THREE.SphereGeometry(340, 32, 24);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color(0x16243d) },
      uBottomColor: { value: new THREE.Color(0xd98a5b) },
      uSunDir: { value: new THREE.Vector3(0.7, 0.35, -0.2).normalize() },
      uSunColor: { value: new THREE.Color(0xffd28f) },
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
      uniform vec3 uBottomColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uNight;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y * 1.15 + 0.08, 0.0, 1.0);
        vec3 col = mix(uBottomColor, uTopColor, pow(h, 0.62));
        float sunAmt = max(dot(dir, uSunDir), 0.0);
        col += uSunColor * pow(sunAmt, 14.0) * (0.38 - uNight * 0.25);
        col += uSunColor * pow(sunAmt, 96.0) * (0.45 - uNight * 0.35);
        if (uNight > 0.1 && dir.y > 0.05) {
          float s = fract(sin(dot(floor(dir.xz * 260.0 + dir.y * 190.0), vec2(12.9898,78.233))) * 43758.5453);
          float twinkle = step(0.9962, s) * (s - 0.9962) * 260.0;
          col += vec3(0.88, 0.94, 1.0) * twinkle * uNight * smoothstep(0.05, 0.32, dir.y);
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

function createTerrainMesh() {
  const segX = 220;
  const segZ = 206;
  const spanX = WORLD.width * 1.45;
  const spanZ = WORLD.depth * 1.45;
  const geo = new THREE.PlaneGeometry(spanX, spanZ, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const baseHeights = new Float32Array(pos.count);
  const forestFactor = new Float32Array(pos.count);
  const latArr = new Float32Array(pos.count);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = sampleTerrainHeight(x, z);
    pos.setY(i, h);
    baseHeights[i] = h;
    forestFactor[i] = smoothNoise(x * 0.22 + 5.1, z * 0.22 - 3.7) * 0.65 + (fbm(x * 0.55, z * 0.55, 2) + 0.5) * 0.35;
    latArr[i] = -z / 60.0;
  }
  geo.computeVertexNormals();
  geo.setAttribute("aBaseHeight", new THREE.BufferAttribute(baseHeights, 1));
  geo.setAttribute("aForest", new THREE.BufferAttribute(forestFactor, 1));
  geo.setAttribute("aLat", new THREE.BufferAttribute(latArr, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uSnow: { value: 0.0 },
      uAutumn: { value: 0.0 },
      uSunDir: { value: new THREE.Vector3(0.6, 0.55, 0.2).normalize() },
      uSunColor: { value: new THREE.Color(0xffcf94) },
      uAmbientColor: { value: new THREE.Color(0x46556e) },
      uFogColor: { value: new THREE.Color(0x3b4860) },
      uFogDensity: { value: 0.0052 },
      uNight: { value: 0.0 },
      uTime: { value: 0.0 },
    },
    vertexShader: `
      attribute float aBaseHeight;
      attribute float aForest;
      attribute float aLat;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      varying float vHeight;
      varying float vForest;
      varying float vLat;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vHeight = aBaseHeight;
        vForest = aForest;
        vLat = aLat;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uSnow;
      uniform float uAutumn;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uAmbientColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform float uNight;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      varying float vHeight;
      varying float vForest;
      varying float vLat;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        vec3 n = normalize(vNormalW);
        float slope = 1.0 - max(n.y, 0.0);

        if (vHeight < 0.02) {
          vec3 bed = mix(vec3(0.32, 0.30, 0.22), vec3(0.02, 0.08, 0.14), smoothstep(0.02, -1.6, vHeight));
          gl_FragColor = vec4(bed, 1.0);
          return;
        }

        // Fine procedural relief grain so terrain feels rich & painted instead of smooth plastic
        float grain = vnoise(vWorldPos.xz * 1.45) * 0.55 + vnoise(vWorldPos.xz * 3.8) * 0.45;
        float fine = (grain - 0.5) * 0.12;

        // Lush 18th-century Colonial North America palette
        vec3 coastSand = vec3(0.57, 0.51, 0.36);
        vec3 meadow = vec3(0.24, 0.34, 0.19);
        vec3 deepForest = vec3(0.11, 0.21, 0.12);
        vec3 ridgeOchre = vec3(0.38, 0.31, 0.22);
        vec3 rockSlate = vec3(0.30, 0.28, 0.27);
        vec3 peakSnow = vec3(0.76, 0.81, 0.88);

        vec3 base = mix(coastSand, meadow, smoothstep(0.18, 0.48, vHeight));
        base = mix(base, deepForest, smoothstep(0.28, 0.82, vForest) * smoothstep(0.32, 1.15, vHeight));
        base += fine * vec3(0.18, 0.22, 0.14);

        // Warm New England / Hudson Valley autumn foliage
        float autMask = uAutumn * smoothstep(0.35, 1.9, vHeight) * smoothstep(-0.45, 0.3, vLat + 0.15);
        vec3 autCol = mix(vec3(0.56, 0.24, 0.08), vec3(0.76, 0.46, 0.12), grain);
        base = mix(base, autCol, clamp(autMask * (0.48 + vForest * 0.52), 0.0, 0.88));

        // Appalachian ridges & rocky outcrops
        base = mix(base, ridgeOchre, smoothstep(1.85, 3.55, vHeight));
        base = mix(base, rockSlate, smoothstep(0.20, 0.52, slope));
        base = mix(base, peakSnow, smoothstep(4.55, 5.85, vHeight) * (1.0 - slope * 0.55));

        // Subtle antique cartographic contour lines
        float contour = abs(fract(vHeight * 1.15) - 0.5);
        float cLine = smoothstep(0.045, 0.0, contour) * smoothstep(0.45, 1.0, vHeight) * 0.18;
        base = mix(base, vec3(0.08, 0.07, 0.05), cLine);

        // Controlled winter snow cover (kept below bloom threshold so shadows remain crisp blue-slate!)
        float latSnow = smoothstep(-0.55, 0.55, vLat + 0.35);
        float snowNoise = grain * 0.18 - 0.09;
        float snowCover = clamp(uSnow * (0.6 + 0.5 * latSnow + 0.28 * smoothstep(0.85, 2.7, vHeight)) + snowNoise - slope * 0.42, 0.0, 0.88);
        vec3 snowTint = mix(vec3(0.58, 0.65, 0.74), vec3(0.75, 0.81, 0.88), grain);
        base = mix(base, snowTint, snowCover);

        // Crisp dark shoreline rim for clean map readability
        float rim = smoothstep(0.18, 0.28, vHeight) * (1.0 - smoothstep(0.28, 0.42, vHeight));
        base *= 1.0 - rim * 0.22;

        // Lighting — deep moody indigo shadows during night siege!
        vec3 sd = normalize(uSunDir);
        float ndl = max(dot(n, sd), 0.0);
        float wrap = max((dot(n, sd) + 0.24) / 1.24, 0.0);
        float ambScale = mix(0.68, 0.26, uNight);
        float sunScale = mix(0.95, 0.34, uNight);
        vec3 lit = base * (uAmbientColor * ambScale + uSunColor * (ndl * 0.72 + wrap * 0.28) * sunScale);

        // Rim backlight sheen on mountain silhouettes
        vec3 vdir = normalize(cameraPosition - vWorldPos);
        float rimL = pow(1.0 - max(dot(n, vdir), 0.0), 3.0);
        lit += uSunColor * rimL * mix(0.11, 0.06, uNight) * smoothstep(1.2, 4.0, vHeight);

        // Soft edge fade near distant map border
        float edgeDist = max(abs(vWorldPos.x) / 100.0, abs(vWorldPos.z) / 92.0);
        float dist = length(cameraPosition - vWorldPos);
        float fogAmt = max(1.0 - exp(-pow(dist * uFogDensity, 2.0)), smoothstep(0.84, 1.05, edgeDist));
        lit = mix(lit, uFogColor, clamp(fogAmt, 0.0, 0.94));

        // Clamp max diffuse luminance cleanly so only glowing VFX bloom
        lit = min(lit, vec3(0.92, 0.92, 0.95));

        gl_FragColor = vec4(lit, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return mesh;
}

/** Instanced miniature 18th-century Colonial forest trees across ridges & inland plains */
function createForestClusters() {
  const count = 950;
  const coneGeo = new THREE.ConeGeometry(0.32, 0.95, 5);
  coneGeo.translate(0, 0.45, 0);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.02,
    flatShading: true,
  });
  const inst = new THREE.InstancedMesh(coneGeo, mat, count);
  inst.castShadow = false;
  inst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const baseColors = [];
  const tempCol = new THREE.Color();
  const locPts = Object.values(LOCATIONS);

  let placed = 0;
  let attempts = 0;
  while (placed < count && attempts < 14000) {
    attempts++;
    const x = (Math.random() - 0.5) * WORLD.width * 1.15;
    const z = (Math.random() - 0.5) * WORLD.depth * 1.15;
    const h = sampleTerrainHeight(x, z);
    if (h < 0.55 || h > 4.25) continue;

    // Keep immediate city/fort centers clear so buildings & armies stay prominent
    let nearCity = false;
    for (let i = 0; i < locPts.length; i++) {
      const dx = x - locPts[i].x;
      const dz = z - locPts[i].z;
      if (dx * dx + dz * dz < 6.2) { nearCity = true; break; }
    }
    if (nearCity) continue;

    const s = 0.72 + Math.random() * 0.65;
    dummy.position.set(x, h - 0.06, z);
    dummy.rotation.y = Math.random() * Math.PI * 2;
    dummy.scale.set(s, s * (0.85 + Math.random() * 0.45), s);
    dummy.updateMatrix();
    inst.setMatrixAt(placed, dummy.matrix);

    // Subtle forest color variation stored for seasonal tinting
    const hue = 0.28 + Math.random() * 0.06;
    const sat = 0.34 + Math.random() * 0.14;
    const lig = 0.20 + Math.random() * 0.09;
    tempCol.setHSL(hue, sat, lig);
    inst.setColorAt(placed, tempCol);
    baseColors.push({ r: tempCol.r, g: tempCol.g, b: tempCol.b, z, seed: Math.random() });
    placed++;
  }
  inst.count = placed;
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;

  const autPalette = [new THREE.Color(0x9a4218), new THREE.Color(0xbe7a22), new THREE.Color(0x7c2d12)];
  const snowCol = new THREE.Color(0x9db0c7);

  let lastMode = "";
  return {
    mesh: inst,
    updateSeason(snowAmt, autumnAmt, nightAmt) {
      const mode = `${Math.round(snowAmt * 10)}:${Math.round(autumnAmt * 10)}:${Math.round(nightAmt * 10)}`;
      if (mode === lastMode) return;
      lastMode = mode;
      const c = new THREE.Color();
      for (let i = 0; i < placed; i++) {
        const bc = baseColors[i];
        c.setRGB(bc.r, bc.g, bc.b);
        if (autumnAmt > 0.05) {
          const ac = autPalette[Math.floor(bc.seed * autPalette.length)];
          c.lerp(ac, autumnAmt * (0.45 + bc.seed * 0.45));
        }
        if (snowAmt > 0.05) {
          c.lerp(snowCol, snowAmt * 0.65);
        }
        if (nightAmt > 0.05) {
          c.multiplyScalar(1.0 - nightAmt * 0.58);
        }
        inst.setColorAt(i, c);
      }
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    },
  };
}

function createOceanMesh() {
  const geo = new THREE.PlaneGeometry(520, 520, 140, 140);
  geo.rotateX(-Math.PI / 2);

  // Sample exact coastline proximity into a DataTexture-safe CanvasTexture with flipY = false
  // so v=0 maps directly to wz = -spanZ/2 (North) and matches world XZ perfectly!
  const size = 256;
  const cvs = document.createElement("canvas");
  cvs.width = size;
  cvs.height = size;
  const ctx = cvs.getContext("2d");
  const img = ctx.createImageData(size, size);
  const spanX = WORLD.width * 1.45;
  const spanZ = WORLD.depth * 1.45;
  for (let py = 0; py < size; py++) {
    const wz = ((py / (size - 1)) - 0.5) * spanZ;
    for (let px = 0; px < size; px++) {
      const wx = ((px / (size - 1)) - 0.5) * spanX;
      const h = sampleTerrainHeight(wx, wz);
      const norm = Math.max(0, Math.min(255, Math.round(((h + 2.8) / 4.2) * 255)));
      const idx = (py * size + px) * 4;
      img.data[idx] = norm;
      img.data[idx + 1] = h > 0.02 ? 255 : 0;
      img.data[idx + 2] = 0;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const bathyTex = new THREE.CanvasTexture(cvs);
  bathyTex.flipY = false; // CRITICAL FIX: aligns canvas row 0 (North) with v=0 (-spanZ/2)!
  bathyTex.wrapS = THREE.ClampToEdgeWrapping;
  bathyTex.wrapT = THREE.ClampToEdgeWrapping;
  bathyTex.needsUpdate = true;

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uBathy: { value: bathyTex },
      uSpan: { value: new THREE.Vector2(spanX, spanZ) },
      uDeepColor: { value: new THREE.Color(0x08233d) },
      uShallowColor: { value: new THREE.Color(0x1f627e) },
      uSunDir: { value: new THREE.Vector3(0.6, 0.5, 0.2).normalize() },
      uSunColor: { value: new THREE.Color(0xffd28f) },
      uFogColor: { value: new THREE.Color(0x3b4860) },
      uFogDensity: { value: 0.0052 },
      uNight: { value: 0.0 },
    },
    vertexShader: `
      uniform float uTime;
      uniform vec2 uSpan;
      varying vec3 vWorldPos;
      varying vec2 vUvMap;
      void main() {
        vec3 p = position;
        float w1 = sin(p.x * 0.22 + uTime * 1.15) * cos(p.z * 0.19 + uTime * 0.9) * 0.06;
        float w2 = sin((p.x + p.z) * 0.45 - uTime * 1.7) * 0.025;
        p.y += w1 + w2;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        vUvMap = vec2(wp.x / uSpan.x + 0.5, wp.z / uSpan.y + 0.5);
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
      uniform float uFogDensity;
      uniform float uNight;
      varying vec3 vWorldPos;
      varying vec2 vUvMap;

      float wave(vec2 p, float t) {
        return sin(p.x * 0.55 + t * 1.1) * cos(p.y * 0.48 - t * 0.85) * 0.5
             + sin(p.x * 1.15 - p.y * 0.82 + t * 1.7) * 0.25
             + sin(p.x * 2.1 + p.y * 1.7 - t * 2.3) * 0.12;
      }

      void main() {
        vec2 uv = clamp(vUvMap, 0.002, 0.998);
        vec4 b = texture2D(uBathy, uv);
        float bathy = b.r;
        float isLand = b.g;

        // Animated water normal perturbation
        vec2 wp = vWorldPos.xz;
        float e = 0.28;
        float h0 = wave(wp, uTime);
        float hx = wave(wp + vec2(e, 0.0), uTime);
        float hz = wave(wp + vec2(0.0, e), uTime);
        vec3 n = normalize(vec3((h0 - hx) * 0.65, 1.0, (h0 - hz) * 0.65));

        vec3 col = mix(uDeepColor, uShallowColor, smoothstep(0.20, 0.66, bathy));

        // Delicate shoreline foam strictly just outside the coast edge
        float shoreDist = smoothstep(0.56, 0.66, bathy) * (1.0 - smoothstep(0.66, 0.72, bathy));
        float ripple = sin(bathy * 75.0 - uTime * 2.4 + h0 * 2.5) * 0.5 + 0.5;
        float foam = shoreDist * (0.28 + ripple * 0.48) * (1.0 - isLand * 0.7);
        col = mix(col, vec3(0.76, 0.84, 0.92), clamp(foam * 0.55, 0.0, 0.55));

        // Antique nautical chart grid (subtle gilded lines)
        float gx = abs(fract(wp.x / 20.0 + 0.5) - 0.5);
        float gz = abs(fract(wp.y / 20.0 + 0.5) - 0.5);
        float grid = (smoothstep(0.008, 0.0, gx) + smoothstep(0.008, 0.0, gz)) * 0.12;
        col = mix(col, vec3(0.78, 0.64, 0.34), clamp(grid, 0.0, 0.14));

        // Subtle Fresnel + tasteful sunlight glints (clamped below bloom threshold)
        vec3 vdir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(n, vdir), 0.0), 4.0);
        vec3 hvec = normalize(normalize(uSunDir) + vdir);
        float spec = pow(max(dot(n, hvec), 0.0), 120.0);
        col += mix(vec3(0.10, 0.22, 0.36), uSunColor, 0.25) * fresnel * 0.38;
        col += uSunColor * spec * mix(0.65, 0.28, uNight);

        // Fog melts horizon seamlessly into sky dome
        float dist = length(cameraPosition - vWorldPos);
        float fogAmt = 1.0 - exp(-pow(dist * uFogDensity * 1.08, 2.0));
        col = mix(col, uFogColor, clamp(fogAmt, 0.0, 0.97));
        col = min(col, vec3(0.85, 0.88, 0.94));

        gl_FragColor = vec4(col, 0.96);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.2;
  return mesh;
}

function createCompassRose() {
  const group = new THREE.Group();
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const cx = 256, cy = 256;

  ctx.clearRect(0, 0, 512, 512);
  ctx.strokeStyle = "rgba(218, 179, 102, 0.56)";
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, 185, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(cx, cy, 165, 0, Math.PI * 2); ctx.stroke();

  for (let i = 0; i < 36; i++) {
    const a = (i * Math.PI) / 18;
    const r0 = i % 3 === 0 ? 152 : 168;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * 185, cy + Math.sin(a) * 185);
    ctx.stroke();
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const len = i % 2 === 0 ? 150 : 96;
    const w = i % 2 === 0 ? 22 : 14;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.fillStyle = "rgba(225, 186, 104, 0.65)";
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, 0); ctx.lineTo(0, -w); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(120, 92, 46, 0.6)";
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, 0); ctx.lineTo(0, w); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.font = "bold 36px Georgia, serif";
  ctx.fillStyle = "rgba(242, 208, 134, 0.88)";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("N", cx, cy - 212);
  ctx.fillText("S", cx, cy + 214);
  ctx.fillText("E", cx + 216, cy);
  ctx.fillText("W", cx - 216, cy);

  const tex = new THREE.CanvasTexture(canvas);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
  );
  mesh.rotation.x = -Math.PI / 2;
  const pos = project(-67.2, 33.4);
  group.position.set(pos.x, 0.28, pos.z);
  group.add(mesh);
  return group;
}

/** Smooth rivers hugging terrain height without flattening Y coordinates to zero */
function createRivers() {
  const group = new THREE.Group();
  const riverMat = new THREE.MeshBasicMaterial({
    color: 0x3a94bf,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });

  for (const pts of Object.values(RIVERS_WORLD)) {
    const vecs = pts.map((p) => {
      const h = Math.max(0.28, sampleTerrainHeight(p.x, p.z) + 0.08);
      return new THREE.Vector3(p.x, h, p.z);
    });
    const curve = new THREE.CatmullRomCurve3(vecs);
    const tube = new THREE.TubeGeometry(curve, 44, 0.22, 6, false);
    const mesh = new THREE.Mesh(tube, riverMat);
    group.add(mesh);
  }
  return group;
}

function createCityMarker(loc) {
  const g = new THREE.Group();
  const y = Math.max(0.32, sampleTerrainHeight(loc.x, loc.z));
  g.position.set(loc.x, y, loc.z);

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a442, roughness: 0.4, metalness: 0.7,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xc8bca6, roughness: 0.85,
  });

  if (loc.type === "fort") {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.74, 0.30, 6), stoneMat);
    base.position.y = 0.15;
    const inner = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.46), stoneMat);
    inner.position.y = 0.36;
    g.add(base, inner);
  } else if (loc.type === "city" || loc.type === "port") {
    const offsets = [[-0.26, 0, -0.15], [0.22, 0, -0.12], [0, 0, 0.22], [-0.08, 0, 0.04]];
    offsets.forEach(([ox, oy, oz], idx) => {
      const h = idx === 3 ? 0.58 : 0.26 + (idx % 2) * 0.12;
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.24, h, 0.22), stoneMat);
      b.position.set(ox, h * 0.5, oz);
      b.rotation.y = idx * 0.6;
      g.add(b);
    });
    if (loc.type === "port") {
      const lh = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.72, 8), stoneMat);
      lh.position.set(0.38, 0.36, 0.2);
      g.add(lh);
    }
  } else if (loc.type === "camp") {
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.4;
      const tent = new THREE.Mesh(
        new THREE.ConeGeometry(0.16, 0.28, 4),
        new THREE.MeshStandardMaterial({ color: 0xebe1cc, roughness: 0.9 })
      );
      tent.position.set(Math.cos(a) * 0.34, 0.14, Math.sin(a) * 0.34);
      g.add(tent);
    }
  } else {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.055, 8, 20), brassMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.08;
    g.add(ring);
  }

  const haloMat = new THREE.MeshBasicMaterial({
    color: 0x3b82f6,
    transparent: true,
    opacity: 0.6,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.56, 1.0, 28), haloMat);
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.09;
  g.add(halo);

  const beaconMat = new THREE.MeshBasicMaterial({
    color: 0x60a5fa,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.07, 1.35, 8), beaconMat);
  beacon.position.y = 0.72;
  g.add(beacon);

  return { group: g, halo, haloMat, beacon, beaconMat, baseY: y };
}

const CONTROL_COLORS = {
  patriot: 0x3b82f6,
  british: 0xef4444,
  french: 0xf5c86b,
  contested: 0xff8a33,
};

export function buildWorld(scene, labelLayer) {
  const sky = createSkyDome();
  scene.add(sky);

  const terrain = createTerrainMesh();
  scene.add(terrain);

  const forest = createForestClusters();
  scene.add(forest.mesh);

  const ocean = createOceanMesh();
  scene.add(ocean);

  const compass = createCompassRose();
  scene.add(compass);

  const rivers = createRivers();
  scene.add(rivers);

  const cityMarkers = {};
  const labelEls = {};
  const cityGroup = new THREE.Group();
  scene.add(cityGroup);

  for (const [id, loc] of Object.entries(LOCATIONS)) {
    const marker = createCityMarker(loc);
    cityGroup.add(marker.group);
    cityMarkers[id] = marker;

    const el = document.createElement("div");
    el.className = `map-label map-label-${loc.type}`;
    el.innerHTML = `<span class="map-dot"></span><span class="map-name">${loc.name}</span>`;
    labelLayer.appendChild(el);
    labelEls[id] = el;
  }

  return {
    sky,
    terrain,
    forest,
    ocean,
    rivers,
    compass,
    cityMarkers,
    labelEls,
    updateAtmosphere(preset, nightAmt, timeSec) {
      ocean.material.uniforms.uTime.value = timeSec;
      const sunDir = new THREE.Vector3(...preset.sunPos).normalize();
      sky.material.uniforms.uTopColor.value.setHex(preset.skyTop);
      sky.material.uniforms.uBottomColor.value.setHex(preset.skyBottom);
      sky.material.uniforms.uSunDir.value.copy(sunDir);
      sky.material.uniforms.uSunColor.value.setHex(preset.sunColor);
      sky.material.uniforms.uNight.value = nightAmt;

      terrain.material.uniforms.uSnow.value = THREE.MathUtils.lerp(terrain.material.uniforms.uSnow.value, preset.snow, 0.14);
      terrain.material.uniforms.uAutumn.value = THREE.MathUtils.lerp(terrain.material.uniforms.uAutumn.value, preset.autumn, 0.14);
      terrain.material.uniforms.uSunDir.value.copy(sunDir);
      terrain.material.uniforms.uSunColor.value.setHex(preset.sunColor);
      terrain.material.uniforms.uAmbientColor.value.setHex(preset.hemiSky).multiplyScalar(0.62);
      terrain.material.uniforms.uFogColor.value.setHex(preset.fogColor);
      terrain.material.uniforms.uFogDensity.value = preset.fogDensity;
      terrain.material.uniforms.uNight.value = nightAmt;

      forest.updateSeason(terrain.material.uniforms.uSnow.value, terrain.material.uniforms.uAutumn.value, nightAmt);

      ocean.material.uniforms.uDeepColor.value.setHex(preset.oceanDeep);
      ocean.material.uniforms.uShallowColor.value.setHex(preset.oceanShallow);
      ocean.material.uniforms.uSunDir.value.copy(sunDir);
      ocean.material.uniforms.uSunColor.value.setHex(preset.sunColor);
      ocean.material.uniforms.uFogColor.value.setHex(preset.fogColor);
      ocean.material.uniforms.uFogDensity.value = preset.fogDensity;
      ocean.material.uniforms.uNight.value = nightAmt;
    },
    updateCities(chapter, showLabels, camera, width, height, timeSec) {
      const activeSet = new Set(chapter.activeLocations || []);
      const projectedBoxes = [];

      // Process active locations first so they always win screen placement
      const entries = Object.entries(LOCATIONS).sort((a, b) => {
        const aa = activeSet.has(a[0]) ? 0 : 1;
        const bb = activeSet.has(b[0]) ? 0 : 1;
        if (aa !== bb) return aa - bb;
        return a[1].labelPriority - b[1].labelPriority;
      });

      for (const [id, loc] of entries) {
        const m = cityMarkers[id];
        const control = (chapter.controlOverrides && chapter.controlOverrides[id]) || loc.initialControl;
        const hex = CONTROL_COLORS[control] || 0x3b82f6;
        const isActive = activeSet.has(id);

        m.haloMat.color.setHex(hex);
        m.beaconMat.color.setHex(hex);
        const pulse = isActive ? 1.0 + Math.sin(timeSec * 4.2 + loc.x) * 0.22 : 0.72;
        m.halo.scale.setScalar(pulse);
        m.haloMat.opacity = isActive ? 0.85 : 0.34;
        m.beaconMat.opacity = isActive ? 0.62 : 0.14;
        m.beacon.scale.y = isActive ? 1.35 + Math.sin(timeSec * 3 + loc.z) * 0.12 : 0.75;

        const el = labelEls[id];
        if (!showLabels || (!isActive && loc.labelPriority > 1)) {
          el.style.opacity = "0";
          continue;
        }

        const v = new THREE.Vector3(loc.x, m.baseY + (isActive ? 1.65 : 1.15), loc.z);
        v.project(camera);
        if (v.z > 1 || v.z < -1) {
          el.style.opacity = "0";
          continue;
        }
        let sx = (v.x * 0.5 + 0.5) * width;
        let sy = (-v.y * 0.5 + 0.5) * height;
        if (sx < 48 || sx > width - 48 || sy < 86 || sy > height - 135) {
          el.style.opacity = "0";
          continue;
        }

        const bw = loc.name.length * 7.2 + 28;
        const bh = 25;
        let box = { x1: sx - bw / 2, y1: sy - bh, x2: sx + bw / 2, y2: sy };

        // Nudge active overlapping labels cleanly upward so none ever cover each other
        let collides = projectedBoxes.some(
          (b) => !(box.x2 < b.x1 || box.x1 > b.x2 || box.y2 < b.y1 || box.y1 > b.y2)
        );
        if (collides && isActive) {
          for (let tries = 0; tries < 3 && collides; tries++) {
            sy -= 27;
            box = { x1: sx - bw / 2, y1: sy - bh, x2: sx + bw / 2, y2: sy };
            collides = projectedBoxes.some(
              (b) => !(box.x2 < b.x1 || box.x1 > b.x2 || box.y2 < b.y1 || box.y1 > b.y2)
            );
          }
        }
        if (collides && !isActive) {
          el.style.opacity = "0";
          continue;
        }
        projectedBoxes.push(box);

        el.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -100%)`;
        el.style.opacity = isActive ? "1" : "0.62";
        el.dataset.control = control;
        el.classList.toggle("active", isActive);
      }
    },
  };
}
