/**
 * Season-matched atmospheric & battle VFX engine (ZERO blown-out bloom):
 *  - Soft drifting musket smoke wisps & crisp warm muzzle flashes
 *  - Cinema-grade ballistic mortar & cannon shells with glowing tapered comet ember trails
 *    (replaces 1px wireframe arcs with true volumetric ember sparks & tapered light tails!)
 *  - Warm flickering campfire & Charlestown blaze point lights + rising embers & dark smoke
 *  - Gentle 3D falling winter snow particles for Trenton (Ch 4) & Valley Forge (Ch 6)
 */

import * as THREE from "three";

function makeRadialTex(stops) {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  for (const [pos, col] of stops) g.addColorStop(pos, col);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function createVFXSystem(scene, audioEngine) {
  const root = new THREE.Group();
  scene.add(root);

  const smokeTex = makeRadialTex([
    [0, "rgba(232,230,224,0.82)"],
    [0.5, "rgba(176,174,168,0.34)"],
    [1, "rgba(150,150,148,0)"],
  ]);
  const glowTex = makeRadialTex([
    [0, "rgba(255,250,224,1)"],
    [0.24, "rgba(255,182,72,0.82)"],
    [0.62, "rgba(255,96,24,0.28)"],
    [1, "rgba(255,60,10,0)"],
  ]);
  const snowTex = makeRadialTex([
    [0, "rgba(232,240,248,0.9)"],
    [0.55, "rgba(204,218,234,0.38)"],
    [1, "rgba(204,218,234,0)"],
  ]);

  const particles = [];
  const projectiles = [];
  const shockwaves = [];
  const fireLights = [];
  let activeTheater = null;
  let firePoints = [];

  // 3D falling winter snow cloud
  const snowCount = 1500;
  const snowGeo = new THREE.BufferGeometry();
  const snowPos = new Float32Array(snowCount * 3);
  const snowVel = new Float32Array(snowCount);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 120;
    snowPos[i * 3 + 1] = Math.random() * 28;
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * 120;
    snowVel[i] = 1.6 + Math.random() * 2.0;
  }
  snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPos, 3));
  const snowMat = new THREE.PointsMaterial({
    map: snowTex,
    size: 0.44,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    color: 0xe2eef8,
  });
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  root.add(snowPoints);

  function clear() {
    while (particles.length) {
      const p = particles.pop();
      root.remove(p.sprite);
      p.sprite.material.dispose();
    }
    while (projectiles.length) {
      const pr = projectiles.pop();
      root.remove(pr.head, pr.tailMesh);
      pr.head.material.dispose();
      pr.tailMesh.geometry.dispose();
      pr.tailMesh.material.dispose();
    }
    while (shockwaves.length) {
      const sw = shockwaves.pop();
      root.remove(sw.ring);
      sw.ring.geometry.dispose();
      sw.ring.material.dispose();
    }
    while (fireLights.length) {
      root.remove(fireLights.pop());
    }
    firePoints = [];
  }

  function setTheater(theater) {
    if (activeTheater === theater) return;
    activeTheater = theater;
    clear();

    const isNight = theater.mood === "night_siege";
    const isWinter = theater.mood === "winter_dusk" || theater.mood === "winter_valley";
    firePoints = (theater.fires || []).map((f) => {
      const y = Math.max(0.4, theater.heightAt(f.x, f.z)) + 0.85;
      const intensity = (isNight ? 20 : isWinter ? 14 : 10) * (f.scale || 1);
      const dist = (isNight ? 26 : 20) * (f.scale || 1);
      const light = new THREE.PointLight(0xff8e36, intensity, dist, 1.45);
      light.position.set(f.x, y, f.z);
      root.add(light);
      fireLights.push(light);
      return { ...f, y };
    });
  }

  function spawnSmoke(x, y, z, scale = 1.1, dark = false) {
    if (particles.length > 260) return;
    const mat = new THREE.SpriteMaterial({
      map: smokeTex,
      color: dark ? 0x3b3532 : 0xe4e2dc,
      transparent: true,
      opacity: dark ? 0.54 : 0.48,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    sp.position.set(x, y, z);
    sp.scale.setScalar(scale * 0.56);
    root.add(sp);
    particles.push({
      sprite: sp,
      vx: (Math.random() - 0.5) * 0.45 + 0.22,
      vy: 0.7 + Math.random() * 0.55,
      vz: (Math.random() - 0.5) * 0.45,
      life: 0,
      maxLife: 2.2 + Math.random() * 1.5,
      grow: scale * 0.72,
      startOpacity: mat.opacity,
    });
  }

  function spawnFlash(x, y, z, scale = 1.0, color = 0xffc66b) {
    if (particles.length > 280) return;
    const mat = new THREE.SpriteMaterial({
      map: glowTex,
      color,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sp = new THREE.Sprite(mat);
    sp.position.set(x, y, z);
    sp.scale.setScalar(scale * 0.78);
    root.add(sp);
    particles.push({
      sprite: sp,
      vx: 0, vy: 0.14, vz: 0,
      life: 0,
      maxLife: 0.25 + Math.random() * 0.14,
      grow: scale * 1.25,
      startOpacity: 0.92,
    });
  }

  function spawnEmber(x, y, z, scale = 0.42) {
    if (particles.length > 260) return;
    const mat = new THREE.SpriteMaterial({
      map: glowTex,
      color: Math.random() > 0.35 ? 0xff8c2e : 0xffd668,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sp = new THREE.Sprite(mat);
    sp.position.set(x, y, z);
    sp.scale.setScalar(scale + Math.random() * 0.24);
    root.add(sp);
    particles.push({
      sprite: sp,
      vx: (Math.random() - 0.5) * 0.75,
      vy: 1.15 + Math.random() * 1.25,
      vz: (Math.random() - 0.5) * 0.75,
      life: 0,
      maxLife: 0.9 + Math.random() * 0.85,
      grow: -0.1,
      startOpacity: 0.9,
    });
  }

  /** Build a smooth tapered glowing ballistic comet arc behind the shell (zero 1px wireframes!). */
  function spawnProjectile(from, to, arcHeight = 6.5, nightBright = false, initialT = 0) {
    const mat = new THREE.SpriteMaterial({
      map: glowTex,
      color: nightBright ? 0xffe08a : 0xffaa44,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const head = new THREE.Sprite(mat);
    head.scale.setScalar(nightBright ? 1.05 : 0.72);
    root.add(head);

    // Precompute full parabolic curve for tapered comet tube
    const pts = [];
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      pts.push(
        new THREE.Vector3(
          THREE.MathUtils.lerp(from.x, to.x, t),
          THREE.MathUtils.lerp(from.y, to.y, t) + Math.sin(t * Math.PI) * arcHeight,
          THREE.MathUtils.lerp(from.z, to.z, t)
        )
      );
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = new THREE.TubeGeometry(curve, 32, nightBright ? 0.09 : 0.055, 5, false);
    const tailMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uHeadT: { value: initialT },
        uColor: { value: new THREE.Color(nightBright ? 0xffa638 : 0xff842a) },
        uTipColor: { value: new THREE.Color(0xfff1b8) },
        uOpacity: { value: nightBright ? 0.92 : 0.48 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uHeadT;
        uniform vec3 uColor;
        uniform vec3 uTipColor;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          // Only render glowing comet tail strictly behind the flying shell (length ~0.38 of arc)!
          float behind = uHeadT - vUv.x;
          if (behind < 0.0 || behind > 0.44) discard;
          float fade = pow(1.0 - behind / 0.44, 1.9);
          vec3 col = mix(uColor, uTipColor, pow(fade, 2.2));
          gl_FragColor = vec4(col, fade * uOpacity);
        }
      `,
    });
    const tailMesh = new THREE.Mesh(tubeGeo, tailMat);
    root.add(tailMesh);

    const p = new THREE.Vector3().lerpVectors(from, to, initialT);
    p.y += Math.sin(initialT * Math.PI) * arcHeight;
    head.position.copy(p);

    projectiles.push({
      from: from.clone(),
      to: to.clone(),
      arcHeight,
      head,
      tailMesh,
      t: initialT,
      speed: 0.46 + Math.random() * 0.24,
      nightBright,
    });
  }

  function spawnShockwave(x, y, z, color = 0xffa848) {
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.46, 20), mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, y + 0.16, z);
    root.add(ring);
    shockwaves.push({ ring, life: 0, maxLife: 0.65 });
  }

  function seedBurst(theater, chapterProgress) {
    setTheater(theater);
    for (const b of theater.battles || []) {
      if (chapterProgress < b.tStart || chapterProgress > b.tEnd) continue;
      const by = Math.max(0.4, theater.heightAt(b.x, b.z));
      for (let i = 0; i < 8; i++) {
        const ang = Math.random() * Math.PI * 2;
        const rad = b.r * (0.2 + Math.random() * 0.7);
        spawnSmoke(b.x + Math.cos(ang) * rad, by + 0.45, b.z + Math.sin(ang) * rad, 1.35, b.type === "night_siege");
      }
      if (b.type === "night_siege" || b.type === "siege" || b.type === "cannon") {
        const count = b.type === "night_siege" ? 8 : 2;
        for (let i = 0; i < count; i++) {
          let from;
          if (b.from && b.from.length) {
            const src = b.from[i % b.from.length];
            from = new THREE.Vector3(src.x, Math.max(0.5, theater.heightAt(src.x, src.z)) + 0.6, src.z);
          } else {
            const ang = Math.random() * Math.PI * 2;
            const dist = b.r * (1.2 + Math.random() * 0.7);
            from = new THREE.Vector3(b.x + Math.cos(ang) * dist, by + 0.5, b.z + Math.sin(ang) * dist);
          }
          const to = new THREE.Vector3(b.x + (Math.random() - 0.5) * b.r * 0.8, by + 0.45, b.z + (Math.random() - 0.5) * b.r * 0.8);
          spawnProjectile(from, to, b.type === "night_siege" ? 8.0 + Math.random() * 3.4 : 4.2, b.type === "night_siege", 0.28 + (i / count) * 0.62);
          if (b.type === "night_siege") {
            spawnFlash(to.x, to.y + 0.35, to.z, 1.6, 0xffb852);
          }
        }
      }
    }
    for (const fp of firePoints) {
      for (let i = 0; i < 4; i++) {
        spawnEmber(fp.x + (Math.random() - 0.5) * 0.9, fp.y - 0.3, fp.z + (Math.random() - 0.5) * 0.9, 0.52 * (fp.scale || 1));
        spawnSmoke(fp.x + (Math.random() - 0.5) * 0.8, fp.y - 0.1, fp.z + (Math.random() - 0.5) * 0.8, (fp.scale || 1) * 1.4, true);
      }
    }
  }

  function update(dt, timeSec, theater, chapterProgress, cameraTarget, isPlaying) {
    setTheater(theater);

    const targetSnow = theater.snowIntensity || 0;
    snowMat.opacity = THREE.MathUtils.lerp(snowMat.opacity, targetSnow * 0.72, 0.08);
    if (snowMat.opacity > 0.01) {
      const sp = snowGeo.attributes.position;
      const cx = cameraTarget.x;
      const cz = cameraTarget.z;
      for (let i = 0; i < snowCount; i++) {
        let sx = sp.getX(i) + Math.sin(timeSec * 0.9 + i) * 0.7 * dt + 1.5 * dt * targetSnow;
        let sy = sp.getY(i) - snowVel[i] * dt;
        let sz = sp.getZ(i) + Math.cos(timeSec * 0.7 + i) * 0.45 * dt;
        if (sy < 0) sy = 28;
        if (sx < cx - 60) sx += 120;
        if (sx > cx + 60) sx -= 120;
        if (sz < cz - 60) sz += 120;
        if (sz > cz + 60) sz -= 120;
        sp.setXYZ(i, sx, sy, sz);
      }
      sp.needsUpdate = true;
    }

    const isNight = theater.mood === "night_siege";
    const isWinter = theater.mood === "winter_dusk" || theater.mood === "winter_valley";
    fireLights.forEach((fl, i) => {
      const base = (isNight ? 20 : isWinter ? 14 : 10) * (firePoints[i]?.scale || 1);
      fl.intensity = base * (0.85 + Math.sin(timeSec * 8.8 + i * 2.1) * 0.15);
    });

    for (const fp of firePoints) {
      if (Math.random() < dt * 6 * (fp.scale || 1)) {
        spawnEmber(fp.x + (Math.random() - 0.5) * 1.1, fp.y - 0.35, fp.z + (Math.random() - 0.5) * 1.1, 0.5 * (fp.scale || 1));
      }
      if (Math.random() < dt * 3.5 * (fp.scale || 1)) {
        spawnSmoke(fp.x + (Math.random() - 0.5) * 0.8, fp.y - 0.1, fp.z + (Math.random() - 0.5) * 0.8, (fp.scale || 1) * 1.35, true);
      }
    }

    for (const b of theater.battles || []) {
      if (chapterProgress < b.tStart || chapterProgress > b.tEnd) continue;
      const by = Math.max(0.4, theater.heightAt(b.x, b.z));
      const rateScale = isPlaying ? 1.0 : 0.55;

      if (Math.random() < dt * 3.2 * rateScale) {
        const ang = Math.random() * Math.PI * 2;
        const r = b.r * Math.random();
        const px = b.x + Math.cos(ang) * r;
        const pz = b.z + Math.sin(ang) * r;
        const py = Math.max(0.4, theater.heightAt(px, pz));
        spawnFlash(px, py + 0.42, pz, 0.72, 0xffd27a);
        spawnSmoke(px, py + 0.36, pz, 1.15, false);
        if (isPlaying && Math.random() < 0.22) audioEngine?.triggerMusket(Math.cos(ang) * 0.6);
      }

      if ((b.type === "night_siege" || b.type === "siege" || b.type === "cannon") &&
          Math.random() < dt * (b.type === "night_siege" ? 2.8 : 0.85) * rateScale) {
        let from;
        if (b.from && b.from.length) {
          const src = b.from[Math.floor(Math.random() * b.from.length)];
          from = new THREE.Vector3(src.x, Math.max(0.5, theater.heightAt(src.x, src.z)) + 0.6, src.z);
        } else {
          const ang = Math.random() * Math.PI * 2;
          const dist = b.r * (1.2 + Math.random() * 0.8);
          from = new THREE.Vector3(b.x + Math.cos(ang) * dist, by + 0.5, b.z + Math.sin(ang) * dist);
        }
        const to = new THREE.Vector3(b.x + (Math.random() - 0.5) * b.r * 0.8, by + 0.45, b.z + (Math.random() - 0.5) * b.r * 0.8);
        spawnProjectile(from, to, b.type === "night_siege" ? 8.2 + Math.random() * 3.4 : 4.2, b.type === "night_siege");
        spawnSmoke(from.x, from.y, from.z, 1.05, false);
        if (isPlaying) audioEngine?.triggerCannon((to.x - from.x) * 0.04, b.type === "night_siege" ? 1.0 : 0.72);
      }
    }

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
      p.sprite.scale.setScalar(Math.max(0.06, p.sprite.scale.x + p.grow * dt));
      p.sprite.material.opacity = p.startOpacity * (1 - k);
    }

    for (let i = projectiles.length - 1; i >= 0; i--) {
      const pr = projectiles[i];
      pr.t += dt * pr.speed;
      if (pr.t >= 1) {
        root.remove(pr.head, pr.tailMesh);
        pr.head.material.dispose();
        pr.tailMesh.geometry.dispose();
        pr.tailMesh.material.dispose();
        spawnFlash(pr.to.x, pr.to.y + 0.35, pr.to.z, pr.nightBright ? 2.2 : 1.35, 0xffaa38);
        spawnShockwave(pr.to.x, pr.to.y, pr.to.z, pr.nightBright ? 0xffbb52 : 0xff7c24);
        spawnSmoke(pr.to.x, pr.to.y + 0.35, pr.to.z, 1.5, true);
        for (let e = 0; e < 5; e++) spawnEmber(pr.to.x, pr.to.y + 0.4, pr.to.z, 0.5);
        projectiles.splice(i, 1);
        continue;
      }
      const pos = new THREE.Vector3().lerpVectors(pr.from, pr.to, pr.t);
      pos.y += Math.sin(pr.t * Math.PI) * pr.arcHeight;
      pr.head.position.copy(pos);
      pr.tailMesh.material.uniforms.uHeadT.value = pr.t;
    }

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
      sw.ring.material.opacity = 0.78 * (1 - k);
    }
  }

  return { update, seedBurst, clear };
}
