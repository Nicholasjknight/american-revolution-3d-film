/**
 * Real-time Three.js battle VFX engine:
 * - Parabolic arcing glowing cannonballs & Yorktown siege mortars with impact shockwaves
 * - Volumetric soft musket smoke puffs & golden muzzle flashes
 * - Burning city / campfire embers & rising dark smoke plumes
 * - Dynamic 3D winter snow particle field
 */

import * as THREE from "three";
import { sampleTerrainHeight } from "./geoData.js";

function createSoftCircleTexture(inner = "rgba(255,255,255,1)", mid = "rgba(255,255,255,0.45)") {
  const c = document.createElement("canvas");
  c.width = 64; c.height = 64;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, inner);
  g.addColorStop(0.45, mid);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function createVFXEngine(scene, audioEngine) {
  const root = new THREE.Group();
  scene.add(root);

  const smokeTex = createSoftCircleTexture("rgba(220,218,210,0.92)", "rgba(145,142,135,0.42)");
  const glowTex = createSoftCircleTexture("rgba(255,235,175,1)", "rgba(255,115,35,0.55)");
  const snowTex = createSoftCircleTexture("rgba(245,250,255,0.95)", "rgba(210,228,255,0.45)");

  // Dynamic sprite pool for smoke / flashes / embers
  const particles = [];
  const projectiles = [];
  const shockwaves = [];
  const fireLights = [];

  // 3D falling snow cloud
  const snowCount = 1600;
  const snowGeo = new THREE.BufferGeometry();
  const snowPos = new Float32Array(snowCount * 3);
  const snowVel = new Float32Array(snowCount);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 120;
    snowPos[i * 3 + 1] = Math.random() * 26;
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * 110;
    snowVel[i] = 1.8 + Math.random() * 2.2;
  }
  snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPos, 3));
  const snowMat = new THREE.PointsMaterial({
    map: snowTex,
    size: 0.58,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    color: 0xeef5ff,
  });
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  root.add(snowPoints);

  let currentChapterId = -1;
  let firePoints = [];

  function setChapter(chapter) {
    if (chapter.id === currentChapterId) return;
    currentChapterId = chapter.id;

    // Remove old fire point lights
    while (fireLights.length) {
      const fl = fireLights.pop();
      root.remove(fl);
    }
    firePoints = (chapter.fires || []).map((f) => {
      const y = Math.max(0.4, sampleTerrainHeight(f.at.x, f.at.z)) + 0.85;
      const light = new THREE.PointLight(0xff7722, 6.5 * f.scale, 16 * f.scale, 1.5);
      light.position.set(f.at.x, y, f.at.z);
      root.add(light);
      fireLights.push(light);
      return { ...f, y };
    });
  }

  function spawnSmoke(x, y, z, scale = 1.2, dark = false) {
    if (particles.length > 260) return;
    const mat = new THREE.SpriteMaterial({
      map: smokeTex,
      color: dark ? 0x3b3532 : 0xd8d3c8,
      transparent: true,
      opacity: dark ? 0.58 : 0.65,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    sp.position.set(x, y, z);
    sp.scale.setScalar(scale * 0.55);
    root.add(sp);
    particles.push({
      sprite: sp,
      vx: (Math.random() - 0.5) * 0.55 + 0.25,
      vy: 0.85 + Math.random() * 0.65,
      vz: (Math.random() - 0.5) * 0.55,
      life: 0,
      maxLife: 2.2 + Math.random() * 1.6,
      grow: scale * 0.72,
      startOpacity: mat.opacity,
    });
  }

  function spawnFlash(x, y, z, scale = 1.0, color = 0xffbd59) {
    if (particles.length > 280) return;
    const mat = new THREE.SpriteMaterial({
      map: glowTex,
      color,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sp = new THREE.Sprite(mat);
    sp.position.set(x, y, z);
    sp.scale.setScalar(scale * 0.9);
    root.add(sp);
    particles.push({
      sprite: sp,
      vx: 0, vy: 0.2, vz: 0,
      life: 0,
      maxLife: 0.28 + Math.random() * 0.14,
      grow: scale * 1.5,
      startOpacity: 0.95,
    });
  }

  function spawnEmber(x, y, z) {
    if (particles.length > 260) return;
    const mat = new THREE.SpriteMaterial({
      map: glowTex,
      color: Math.random() > 0.4 ? 0xff7b29 : 0xffcf5a,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sp = new THREE.Sprite(mat);
    sp.position.set(x, y, z);
    sp.scale.setScalar(0.32 + Math.random() * 0.25);
    root.add(sp);
    particles.push({
      sprite: sp,
      vx: (Math.random() - 0.5) * 1.1,
      vy: 1.4 + Math.random() * 1.6,
      vz: (Math.random() - 0.5) * 1.1,
      life: 0,
      maxLife: 0.9 + Math.random() * 0.9,
      grow: -0.1,
      startOpacity: 0.9,
    });
  }

  function spawnProjectile(from, to, arcHeight = 4.2, nightBright = false) {
    const mat = new THREE.SpriteMaterial({
      map: glowTex,
      color: nightBright ? 0xffcf70 : 0xff9238,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const head = new THREE.Sprite(mat);
    head.scale.setScalar(nightBright ? 0.95 : 0.65);
    root.add(head);

    // Glowing arc trail line
    const trailPts = [];
    for (let i = 0; i <= 18; i++) {
      const t = i / 18;
      trailPts.push(new THREE.Vector3(
        THREE.MathUtils.lerp(from.x, to.x, t),
        THREE.MathUtils.lerp(from.y, to.y, t) + Math.sin(t * Math.PI) * arcHeight,
        THREE.MathUtils.lerp(from.z, to.z, t)
      ));
    }
    const lineGeo = new THREE.BufferGeometry().setFromPoints(trailPts);
    const lineMat = new THREE.LineBasicMaterial({
      color: nightBright ? 0xffaa44 : 0xff7722,
      transparent: true,
      opacity: nightBright ? 0.68 : 0.42,
      blending: THREE.AdditiveBlending,
    });
    const line = new THREE.Line(lineGeo, lineMat);
    root.add(line);

    projectiles.push({
      from: from.clone(),
      to: to.clone(),
      arcHeight,
      head,
      line,
      t: 0,
      speed: 0.85 + Math.random() * 0.45,
      nightBright,
    });
  }

  function spawnShockwave(x, y, z, color = 0xff9f45) {
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.36, 20), mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, y + 0.14, z);
    root.add(ring);
    shockwaves.push({ ring, life: 0, maxLife: 0.65 });
  }

  /** Seeds instant dramatic action frames (great on jump/scrub or initial load). */
  function seedBurst(chapter, chapterProgress) {
    for (const b of chapter.battles || []) {
      if (chapterProgress < b.tStart || chapterProgress > b.tEnd) continue;
      const by = Math.max(0.4, sampleTerrainHeight(b.at.x, b.at.z));
      for (let i = 0; i < 6; i++) {
        const ang = Math.random() * Math.PI * 2;
        const rad = b.radius * (0.4 + Math.random() * 0.7);
        spawnSmoke(b.at.x + Math.cos(ang) * rad, by + 0.35, b.at.z + Math.sin(ang) * rad, 1.35, b.type === "night_siege");
      }
      if (b.type === "night_siege" || b.type === "siege" || b.type === "cannon") {
        for (let i = 0; i < (b.type === "night_siege" ? 5 : 2); i++) {
          const ang = Math.random() * Math.PI * 2;
          const dist = b.radius * (1.2 + Math.random() * 0.8);
          const from = new THREE.Vector3(b.at.x + Math.cos(ang) * dist, by + 0.4, b.at.z + Math.sin(ang) * dist);
          const to = new THREE.Vector3(b.at.x + (Math.random() - 0.5) * 1.2, by + 0.35, b.at.z + (Math.random() - 0.5) * 1.2);
          spawnProjectile(from, to, b.type === "night_siege" ? 5.2 : 3.2, b.type === "night_siege");
          spawnFlash(to.x, to.y + 0.2, to.z, 1.4, 0xffaa44);
        }
      }
    }
    for (const fp of firePoints) {
      for (let i = 0; i < 4; i++) {
        spawnEmber(fp.at.x + (Math.random() - 0.5) * 0.8, fp.y - 0.3, fp.at.z + (Math.random() - 0.5) * 0.8);
        spawnSmoke(fp.at.x + (Math.random() - 0.5) * 0.7, fp.y - 0.2, fp.at.z + (Math.random() - 0.5) * 0.7, fp.scale * 1.2, true);
      }
    }
  }

  function update(dt, timeSec, chapter, chapterProgress, cameraTarget, isPlaying) {
    setChapter(chapter);

    // Snowfall intensity & camera-centered wrap
    const targetSnow = chapter.snowIntensity || 0;
    snowMat.opacity = THREE.MathUtils.lerp(snowMat.opacity, targetSnow * 0.82, 0.05);
    if (snowMat.opacity > 0.01) {
      const sp = snowGeo.attributes.position;
      const cx = cameraTarget.x;
      const cz = cameraTarget.z;
      for (let i = 0; i < snowCount; i++) {
        let sx = sp.getX(i) + Math.sin(timeSec * 0.8 + i) * 0.8 * dt + 1.4 * dt * targetSnow;
        let sy = sp.getY(i) - snowVel[i] * dt;
        let sz = sp.getZ(i) + Math.cos(timeSec * 0.6 + i) * 0.5 * dt;
        if (sy < 0) sy = 25;
        if (sx < cx - 55) sx += 110;
        if (sx > cx + 55) sx -= 110;
        if (sz < cz - 50) sz += 100;
        if (sz > cz + 50) sz -= 100;
        sp.setXYZ(i, sx, sy, sz);
      }
      sp.needsUpdate = true;
    }

    // Flicker burning city / campfire lights
    fireLights.forEach((fl, i) => {
      const base = 6.5 * (firePoints[i]?.scale || 1);
      fl.intensity = base * (0.82 + Math.sin(timeSec * 9.5 + i * 2.3) * 0.18 + Math.random() * 0.12);
    });

    // Spawn fire embers & smoke plumes
    for (const fp of firePoints) {
      if (Math.random() < dt * 7 * fp.scale) {
        spawnEmber(fp.at.x + (Math.random() - 0.5) * 0.9, fp.y - 0.35, fp.at.z + (Math.random() - 0.5) * 0.9);
      }
      if (Math.random() < dt * 3.5 * fp.scale) {
        spawnSmoke(fp.at.x + (Math.random() - 0.5) * 0.6, fp.y - 0.2, fp.at.z + (Math.random() - 0.5) * 0.6, fp.scale * 1.15, true);
      }
    }

    // Active battle spawns
    for (const b of chapter.battles || []) {
      if (chapterProgress < b.tStart || chapterProgress > b.tEnd) continue;
      const by = Math.max(0.4, sampleTerrainHeight(b.at.x, b.at.z));
      const rateScale = isPlaying ? 1.0 : 0.45;

      // Musket volleys & smoke
      if (Math.random() < dt * 3.4 * b.intensity * rateScale) {
        const ang = Math.random() * Math.PI * 2;
        const r = b.radius * Math.random();
        const px = b.at.x + Math.cos(ang) * r;
        const pz = b.at.z + Math.sin(ang) * r;
        spawnFlash(px, by + 0.38, pz, 0.72, 0xffd27a);
        spawnSmoke(px, by + 0.32, pz, 1.15, false);
        if (isPlaying && Math.random() < 0.22) audioEngine?.triggerMusket(Math.cos(ang) * 0.6);
      }

      // Cannonballs & glowing siege mortars
      if ((b.type === "siege" || b.type === "cannon" || b.type === "night_siege") && Math.random() < dt * (b.type === "night_siege" ? 2.4 : 0.95) * b.intensity * rateScale) {
        const ang = Math.random() * Math.PI * 2;
        const dist = b.radius * (1.25 + Math.random() * 0.95);
        const from = new THREE.Vector3(b.at.x + Math.cos(ang) * dist, by + 0.4, b.at.z + Math.sin(ang) * dist);
        const to = new THREE.Vector3(b.at.x + (Math.random() - 0.5) * 1.35, by + 0.32, b.at.z + (Math.random() - 0.5) * 1.35);
        spawnProjectile(from, to, b.type === "night_siege" ? 5.6 : 3.1, b.type === "night_siege");
        spawnSmoke(from.x, from.y, from.z, 1.0, false);
        if (isPlaying) audioEngine?.triggerCannon(Math.cos(ang) * 0.55);
      }
    }

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        root.remove(p.sprite);
        p.sprite.material.dispose();
        particles.splice(i, 1);
        continue;
      }
      const k = p.life / p.maxLife;
      p.sprite.position.x += p.vx * dt;
      p.sprite.position.y += p.vy * dt;
      p.sprite.position.z += p.vz * dt;
      p.sprite.scale.setScalar(Math.max(0.05, p.sprite.scale.x + p.grow * dt));
      p.sprite.material.opacity = p.startOpacity * (1 - k);
    }

    // Update arcing projectiles
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const pr = projectiles[i];
      pr.t += dt * pr.speed;
      if (pr.t >= 1) {
        root.remove(pr.head, pr.line);
        pr.head.material.dispose();
        pr.line.geometry.dispose();
        pr.line.material.dispose();
        spawnFlash(pr.to.x, pr.to.y + 0.25, pr.to.z, pr.nightBright ? 2.1 : 1.35, 0xffaa33);
        spawnShockwave(pr.to.x, pr.to.y, pr.to.z, pr.nightBright ? 0xffbb55 : 0xff7722);
        spawnSmoke(pr.to.x, pr.to.y + 0.25, pr.to.z, 1.45, true);
        for (let e = 0; e < 4; e++) spawnEmber(pr.to.x, pr.to.y + 0.3, pr.to.z);
        projectiles.splice(i, 1);
        continue;
      }
      const pos = new THREE.Vector3().lerpVectors(pr.from, pr.to, pr.t);
      pos.y += Math.sin(pr.t * Math.PI) * pr.arcHeight;
      pr.head.position.copy(pos);
      pr.line.material.opacity = (pr.nightBright ? 0.65 : 0.38) * (1 - pr.t * 0.65);
    }

    // Update impact shockwaves
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.life += dt;
      if (sw.life >= sw.maxLife) {
        root.remove(sw.ring);
        sw.ring.geometry.dispose();
        sw.ring.material.dispose();
        shockwaves.splice(i, 1);
        continue;
      }
      const k = sw.life / sw.maxLife;
      sw.ring.scale.setScalar(1 + k * 4.5);
      sw.ring.material.opacity = 0.8 * (1 - k);
    }
  }

  return { update, seedBurst };
}
