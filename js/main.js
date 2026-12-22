/**
 * Master V2 Director for The American Revolution (1775–1783) 3D Campaign Film.
 * - Dramatic curved Earth / North Atlantic horizon Title Scene
 * - 10 bespoke hand-painted regional 3D dioramas with massive GPU-instanced armies,
 *   30-40+ tall-masted warships, colonial villages, tent camps, forts & 1,500+ soft trees
 * - Ultra-minimal cinema HUD (bare white serif Date+Weather, box-free subtitles,
 *   razor-thin 1775->1783 global timeline scrubber, chapter drawer)
 * - Smooth free-look OrbitControls blending gracefully back into cinematic camera splines
 * - Reuses all 10 normalized neural narration MP3 tracks (assets/audio/ch01..ch10.mp3)
 */

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

import { THEATERS, SEASON_MOODS, buildSubtitleChunks } from "./theaters.js";
import { createSkyDome, buildDioramaTerrain } from "./painterlyTerrain.js";
import { buildTheaterAssets } from "./dioramaAssets.js";
import { createTitleGlobeScene } from "./titleGlobe.js";
import { createVFXSystem } from "./vfxSystem.js";
import { AudioEngine } from "./audioEngine.js";

// Query parameters for deterministic testing / deep-linking
const params = new URLSearchParams(window.location.search);
const initChapterIdx = Math.max(
  0,
  Math.min(THEATERS.length - 1, (parseInt(params.get("chapter") || "1", 10) || 1) - 1)
);
const initT = params.get("t") !== null ? Math.max(0, Math.min(1, parseFloat(params.get("t")) || 0)) : 0;
const skipTitle = params.get("skipTitle") === "1";

const canvas = document.getElementById("scene");

// --- WebGL Renderer (Direct MSAA + ACES Filmic — ZERO blown-out bloom!) ---
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: "high-performance",
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const maxAniso = Math.min(16, renderer.capabilities.getMaxAnisotropy() || 4);

// --- Diorama Main Scene ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xc4cbc8);
scene.fog = new THREE.Fog(0xc4cbc8, 82, 218);

// 36 deg cinema telephoto lens creates museum miniature scale matching & beating reference!
const camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.5, 520);
camera.position.set(-6, 23, 44);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.minDistance = 12;
controls.maxDistance = 96;
controls.maxPolarAngle = Math.PI * 0.455;
controls.minPolarAngle = 0.24;
controls.target.set(2, 0.8, -2);
controls.update();

// Lighting (tightly fitted 2048x2048 directional shadow frustum for razor-sharp shadows!)
const hemiLight = new THREE.HemisphereLight(0xd0e2f2, 0x736f52, 1.05);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff2d4, 2.35);
sunLight.position.set(-56, 48, -28);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 10;
sunLight.shadow.camera.far = 210;
sunLight.shadow.camera.left = -76;
sunLight.shadow.camera.right = 76;
sunLight.shadow.camera.top = 76;
sunLight.shadow.camera.bottom = -76;
sunLight.shadow.bias = -0.0004;
sunLight.shadow.normalBias = 0.045;
scene.add(sunLight);

const skyDome = createSkyDome();
scene.add(skyDome);

const theaterRoot = new THREE.Group();
scene.add(theaterRoot);

// --- Subsystems ---
const titleGlobe = createTitleGlobeScene();
const audio = new AudioEngine();
const vfx = createVFXSystem(scene, audio);

// --- Playback & Camera State ---
let manifest = null;
let chapterDurations = THEATERS.map(() => 35.0);
let chapterOffsets = [];
let totalFilmDuration = 350.0;

let currentIdx = initChapterIdx;
let chapterProgress = initT; // 0..1 within active chapter
let chapterElapsedFallback = initT * 35;
let isPlaying = false;
let titleActive = !skipTitle;
let showCaptions = true;
let playbackSpeed = 1.0;

let activeDiorama = null; // { theater, terrain, assets, camPosCurve, camTgtCurve }
let subtitleCache = new Map();

// Free-look OrbitControls seamlessly blending back to chapter spline after idle
let userDragging = false;
let lastUserOrbitAt = -999;
const ORBIT_RESUME_DELAY_SEC = 5.5;

const elOrbitHint = document.getElementById("orbit-hint");
controls.addEventListener("start", () => {
  userDragging = true;
  lastUserOrbitAt = performance.now() / 1000;
  if (!titleActive) elOrbitHint.classList.add("visible");
});
controls.addEventListener("end", () => {
  userDragging = false;
  lastUserOrbitAt = performance.now() / 1000;
});

// --- DOM Elements ---
const elTitleOverlay = document.getElementById("title-overlay");
const elBtnPlaySound = document.getElementById("btn-play-sound");
const elBtnPlayMuted = document.getElementById("btn-play-muted");
const elCurtain = document.getElementById("scene-curtain");
const elHudDateWeather = document.getElementById("hud-date-weather");
const elHudDate = document.getElementById("hud-date");
const elHudWeatherIcon = document.getElementById("hud-weather-icon");
const elHudWeather = document.getElementById("hud-weather");
const elHudBottom = document.getElementById("hud-bottom");
const elSubtitleWrap = document.getElementById("subtitle-wrap");
const elSubtitleText = document.getElementById("subtitle-text");
const elBtnPlay = document.getElementById("btn-play");
const elTimelineTicks = document.getElementById("timeline-ticks");
const elTimelineTrack = document.getElementById("timeline-track");
const elTimelineFill = document.getElementById("timeline-fill");
const elTimelineDividers = document.getElementById("timeline-dividers");
const elTimelineThumb = document.getElementById("timeline-thumb");
const elBtnChapters = document.getElementById("btn-chapters");
const elBtnSpeed = document.getElementById("btn-speed");
const elBtnAudio = document.getElementById("btn-audio");
const elBtnInfo = document.getElementById("btn-info");
const elChapterDrawer = document.getElementById("chapter-drawer");
const elChapterList = document.getElementById("chapter-list");
const elCloseDrawer = document.getElementById("btn-close-drawer");
const elInfoPopover = document.getElementById("info-popover");
const elCloseInfo = document.getElementById("btn-close-info");
const elChkCaptions = document.getElementById("chk-captions");

const WEATHER_SVGS = {
  sun: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><line x1="12" y1="2" x2="12" y2="4.5"/><line x1="12" y1="19.5" x2="12" y2="22"/><line x1="4.93" y1="4.93" x2="6.7" y2="6.7"/><line x1="17.3" y1="17.3" x2="19.07" y2="19.07"/><line x1="2" y1="12" x2="4.5" y2="12"/><line x1="19.5" y1="12" x2="22" y2="12"/><line x1="4.93" y1="19.07" x2="6.7" y2="17.3"/><line x1="17.3" y1="6.7" x2="19.07" y2="4.93"/></svg>`,
  cloud: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>`,
  snow: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><line x1="12" y1="2" x2="12" y2="22"/><line x1="3.34" y1="7" x2="20.66" y2="17"/><line x1="20.66" y1="7" x2="3.34" y2="17"/></svg>`,
  leaf: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>`,
  moon: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
};

// --- Timeline Calculation ---
function recomputeTimelineMetrics() {
  chapterOffsets = [];
  let acc = 0;
  for (let i = 0; i < THEATERS.length; i++) {
    chapterOffsets.push(acc);
    acc += chapterDurations[i];
  }
  totalFilmDuration = acc || 350;
  buildTimelineMarkers();
}

function buildTimelineMarkers() {
  elTimelineTicks.innerHTML = "";
  elTimelineDividers.innerHTML = "";

  // Compact responsive tick labels matching the museum timeline aesthetic
  THEATERS.forEach((th, idx) => {
    const pct = (chapterOffsets[idx] / totalFilmDuration) * 100;
    if (idx > 0) {
      const div = document.createElement("div");
      div.className = "track-tick";
      div.style.left = `${pct}%`;
      elTimelineDividers.appendChild(div);
    }
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tick-label";
    if (idx === THEATERS.length - 1) btn.classList.add("last-tick");
    // On tablet/mobile hide intermediate crowded labels cleanly (zero overlap at 1024px & 390px!)
    if ([3, 6].includes(idx)) btn.dataset.hideMd = "1";
    if ([1, 2, 3, 4, 6, 7, 8].includes(idx)) btn.dataset.hideSm = "1";
    btn.style.left = idx === THEATERS.length - 1 ? "100%" : `${pct}%`;
    btn.textContent = th.tickLabel;
    btn.title = `${th.drawerYear} · ${th.drawerTitle}`;
    btn.addEventListener("click", () => jumpToChapter(idx, 0, isPlaying));
    elTimelineTicks.appendChild(btn);
  });

  // Populate Chapter Drawer list
  elChapterList.innerHTML = "";
  THEATERS.forEach((th, idx) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "chapter-item";
    item.innerHTML = `
      <span class="ch-num">${String(th.id).padStart(2, "0")}</span>
      <span class="ch-text">
        <span class="ch-name">${th.drawerTitle}</span>
        <span class="ch-date">${th.drawerYear}</span>
      </span>
    `;
    item.addEventListener("click", () => {
      closeDrawers();
      jumpToChapter(idx, 0, true);
    });
    elChapterList.appendChild(item);
  });
}

// --- Load & Mount Bespoke 3D Diorama Theater ---
function mountTheater(idx, instant = false) {
  const th = THEATERS[idx];
  const mood = SEASON_MOODS[th.mood] || SEASON_MOODS.summer_bright;

  if (activeDiorama && activeDiorama.theater.id === th.id) {
    return;
  }

  // Dispose previous diorama cleanly so GPU memory never grows
  if (activeDiorama) {
    theaterRoot.remove(activeDiorama.terrain.group);
    theaterRoot.remove(activeDiorama.assets.root);
    activeDiorama.terrain.dispose();
    activeDiorama.assets.dispose();
    activeDiorama = null;
  }

  const terrain = buildDioramaTerrain(th, mood, maxAniso);
  const assets = buildTheaterAssets(th, mood);
  theaterRoot.add(terrain.group);
  theaterRoot.add(assets.root);

  const camPosCurve = new THREE.CatmullRomCurve3(th.camera.pos.map((p) => new THREE.Vector3(...p)));
  const camTgtCurve = new THREE.CatmullRomCurve3(th.camera.target.map((p) => new THREE.Vector3(...p)));

  activeDiorama = { theater: th, mood, terrain, assets, camPosCurve, camTgtCurve };

  // Apply lighting & sky mood immediately on theater swap
  scene.background.setHex(mood.fogColor);
  scene.fog.color.setHex(mood.fogColor);
  scene.fog.near = mood.fogNear;
  scene.fog.far = mood.fogFar;

  sunLight.color.setHex(mood.sunColor);
  sunLight.intensity = mood.sunIntensity;
  sunLight.position.set(...mood.sunPos);

  hemiLight.color.setHex(mood.hemiSky);
  hemiLight.groundColor.setHex(mood.hemiGround);
  hemiLight.intensity = mood.hemiIntensity;

  renderer.toneMappingExposure = mood.exposure;

  const sunDir = new THREE.Vector3(...mood.sunPos).normalize();
  skyDome.material.uniforms.uTopColor.value.setHex(mood.skyTop);
  skyDome.material.uniforms.uHorizonColor.value.setHex(mood.skyHorizon);
  skyDome.material.uniforms.uSunDir.value.copy(sunDir);
  skyDome.material.uniforms.uSunColor.value.setHex(mood.sunColor);
  skyDome.material.uniforms.uNight.value = mood.night || 0;

  if (!instant && !titleActive) {
    elCurtain.classList.add("active");
    setTimeout(() => elCurtain.classList.remove("active"), 180);
  }
}

function applyCameraSplineInstant(t) {
  if (!activeDiorama) return;
  const u = THREE.MathUtils.clamp(t, 0, 1);
  camera.position.copy(activeDiorama.camPosCurve.getPointAt(u));
  controls.target.copy(activeDiorama.camTgtCurve.getPointAt(u));
  controls.update();
}

function getChapterMeta(idx) {
  if (!manifest || !manifest.chapters) return null;
  return manifest.chapters.find((c) => c.id === THEATERS[idx].id) || null;
}

function getSubtitles(idx) {
  const dur = chapterDurations[idx] || 35;
  const key = `${idx}:${Math.round(dur * 10)}`;
  if (!subtitleCache.has(key)) {
    subtitleCache.set(key, buildSubtitleChunks(THEATERS[idx].narration, dur));
  }
  return subtitleCache.get(key);
}

function updateHUD() {
  const th = THEATERS[currentIdx];
  elHudDate.textContent = th.dateHUD;
  elHudWeatherIcon.innerHTML = WEATHER_SVGS[th.weatherIcon] || WEATHER_SVGS.sun;
  elHudWeather.textContent = th.weatherHUD;

  [...elTimelineTicks.children].forEach((el, i) => {
    el.classList.toggle("active", i === currentIdx);
  });
  [...elChapterList.children].forEach((el, i) => {
    el.classList.toggle("active", i === currentIdx);
  });

  const dur = chapterDurations[currentIdx] || 35;
  const elapsed = chapterProgress * dur;
  const globalPct = ((chapterOffsets[currentIdx] + elapsed) / totalFilmDuration) * 100;
  elTimelineFill.style.width = `${globalPct}%`;
  elTimelineThumb.style.left = `${globalPct}%`;
  elTimelineTrack.setAttribute("aria-valuenow", String(Math.round(globalPct)));

  // Active documentary subtitle line
  const subs = getSubtitles(currentIdx);
  let activeSub = subs[0]?.text || "";
  for (const s of subs) {
    if (elapsed >= s.tStart && elapsed <= s.tEnd + 0.25) {
      activeSub = s.text;
      break;
    }
  }
  elSubtitleText.textContent = activeSub;
  elSubtitleWrap.classList.toggle("hidden-cap", !showCaptions || titleActive);
}

function updatePlayIcon() {
  elBtnPlay.innerHTML = isPlaying
    ? `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>`
    : `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>`;
  elBtnPlay.setAttribute("aria-label", isPlaying ? "Pause" : "Play");
}

function updateAudioIcon() {
  elBtnAudio.classList.toggle("muted", audio.muted);
  elBtnAudio.innerHTML = audio.muted
    ? `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`
    : `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;
}

function jumpToChapter(idx, progress = 0, autoPlay = false, instant = false) {
  currentIdx = Math.max(0, Math.min(THEATERS.length - 1, idx));
  chapterProgress = Math.max(0, Math.min(1, progress));
  const dur = chapterDurations[currentIdx] || 35;
  chapterElapsedFallback = chapterProgress * dur;

  const th = THEATERS[currentIdx];
  mountTheater(currentIdx, instant);
  audio.loadChapter(getChapterMeta(currentIdx), th);

  // Immediately evaluate unit & VFX state so first frame is 100% populated
  if (activeDiorama) {
    activeDiorama.assets.update(chapterProgress, clockSec);
  }
  vfx.seedBurst(th, chapterProgress);

  lastUserOrbitAt = -999;
  elOrbitHint.classList.remove("visible");
  applyCameraSplineInstant(chapterProgress);

  if (autoPlay) {
    isPlaying = true;
    audio.play(chapterProgress * dur);
  } else if (isPlaying) {
    audio.play(chapterProgress * dur);
  } else {
    audio.seek(chapterProgress * dur);
  }
  updatePlayIcon();
  updateHUD();
}

function seekGlobalFraction(frac) {
  const targetSec = THREE.MathUtils.clamp(frac, 0, 0.9999) * totalFilmDuration;
  let targetIdx = THEATERS.length - 1;
  for (let i = 0; i < THEATERS.length; i++) {
    if (targetSec < chapterOffsets[i] + chapterDurations[i]) {
      targetIdx = i;
      break;
    }
  }
  const localProg = (targetSec - chapterOffsets[targetIdx]) / (chapterDurations[targetIdx] || 35);
  jumpToChapter(targetIdx, localProg, isPlaying, true);
}

function startFilm(muted) {
  titleActive = false;
  elTitleOverlay.classList.add("fade-out");
  elHudDateWeather.classList.remove("hud-hidden");
  elHudBottom.classList.remove("hud-hidden");

  audio.unlock();
  audio.setMasterMuted(muted);
  updateAudioIcon();
  jumpToChapter(currentIdx, chapterProgress, true, true);
}

// --- Auto-Advance When Narration Track Ends ---
audio.el.addEventListener("ended", () => {
  if (!isPlaying || titleActive) return;
  if (currentIdx < THEATERS.length - 1) {
    jumpToChapter(currentIdx + 1, 0, true);
  } else {
    isPlaying = false;
    chapterProgress = 1;
    updatePlayIcon();
    updateHUD();
  }
});

// --- UI Event Wiring ---
elBtnPlaySound.addEventListener("click", () => startFilm(false));
elBtnPlayMuted.addEventListener("click", () => startFilm(true));

elBtnPlay.addEventListener("click", () => {
  if (titleActive) {
    startFilm(false);
    return;
  }
  audio.unlock();
  isPlaying = !isPlaying;
  if (isPlaying) {
    if (currentIdx === THEATERS.length - 1 && chapterProgress >= 0.99) {
      jumpToChapter(0, 0, true);
      return;
    }
    audio.play(chapterProgress * (chapterDurations[currentIdx] || 35));
  } else {
    audio.pause();
  }
  updatePlayIcon();
});

const SPEEDS = [1, 1.5, 2];
elBtnSpeed.addEventListener("click", () => {
  const next = (SPEEDS.indexOf(playbackSpeed) + 1) % SPEEDS.length;
  playbackSpeed = SPEEDS[next];
  audio.setPlaybackRate(playbackSpeed);
  elBtnSpeed.textContent = `${playbackSpeed}×`;
});

elBtnAudio.addEventListener("click", () => {
  audio.unlock();
  audio.setMasterMuted(!audio.muted);
  updateAudioIcon();
});

function closeDrawers() {
  elChapterDrawer.classList.remove("open");
  elChapterDrawer.setAttribute("aria-hidden", "true");
  elInfoPopover.classList.remove("open");
  elInfoPopover.setAttribute("aria-hidden", "true");
}

elBtnChapters.addEventListener("click", (e) => {
  e.stopPropagation();
  const willOpen = !elChapterDrawer.classList.contains("open");
  closeDrawers();
  if (willOpen) {
    elChapterDrawer.classList.add("open");
    elChapterDrawer.setAttribute("aria-hidden", "false");
  }
});
elBtnInfo.addEventListener("click", (e) => {
  e.stopPropagation();
  const willOpen = !elInfoPopover.classList.contains("open");
  closeDrawers();
  if (willOpen) {
    elInfoPopover.classList.add("open");
    elInfoPopover.setAttribute("aria-hidden", "false");
  }
});
elCloseDrawer.addEventListener("click", closeDrawers);
elCloseInfo.addEventListener("click", closeDrawers);
document.addEventListener("click", (e) => {
  if (!elChapterDrawer.contains(e.target) && !elInfoPopover.contains(e.target)) {
    closeDrawers();
  }
});

// Razor-thin timeline click & drag scrubbing
let scrubbing = false;
function handleScrubPointer(clientX) {
  const rect = elTimelineTrack.getBoundingClientRect();
  const frac = (clientX - rect.left) / (rect.width || 1);
  seekGlobalFraction(frac);
}
elTimelineTrack.addEventListener("pointerdown", (e) => {
  scrubbing = true;
  elTimelineTrack.setPointerCapture(e.pointerId);
  handleScrubPointer(e.clientX);
});
elTimelineTrack.addEventListener("pointermove", (e) => {
  if (scrubbing) handleScrubPointer(e.clientX);
});
elTimelineTrack.addEventListener("pointerup", () => {
  scrubbing = false;
});

// Audio mixer sliders inside Info popover
["narrator", "sfx", "music"].forEach((ch) => {
  const sl = document.getElementById(`vol-${ch}`);
  sl?.addEventListener("input", () => {
    audio.unlock();
    audio.setVolume(ch, Number(sl.value) / 100);
  });
});
elChkCaptions.addEventListener("change", () => {
  showCaptions = elChkCaptions.checked;
  updateHUD();
});

// Keyboard shortcuts
window.addEventListener("keydown", (e) => {
  if (e.target.tagName === "INPUT") return;
  if (e.code === "Space") {
    e.preventDefault();
    elBtnPlay.click();
  } else if (e.code === "ArrowRight") {
    jumpToChapter(Math.min(THEATERS.length - 1, currentIdx + 1), 0, isPlaying);
  } else if (e.code === "ArrowLeft") {
    jumpToChapter(Math.max(0, currentIdx - 1), 0, isPlaying);
  } else if (e.key === "m" || e.key === "M") {
    elBtnAudio.click();
  } else if (e.key === "Escape") {
    closeDrawers();
  }
});

// Responsive resize
window.addEventListener("resize", () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  titleGlobe.resize(w, h);
  renderer.setSize(w, h);
});

// --- Load Audio Manifest (Reusing all 10 normalized MP3 tracks!) ---
async function init() {
  try {
    const res = await fetch("assets/audio/manifest.json", { cache: "no-store" });
    if (res.ok) {
      manifest = await res.json();
      chapterDurations = THEATERS.map((th) => {
        const m = manifest.chapters?.find((c) => c.id === th.id);
        return m?.duration || 35.0;
      });
    }
  } catch (err) {
    console.warn("Manifest load warning:", err);
  }
  recomputeTimelineMetrics();

  if (skipTitle) {
    elTitleOverlay.style.display = "none";
    elHudDateWeather.classList.remove("hud-hidden");
    elHudBottom.classList.remove("hud-hidden");
    jumpToChapter(initChapterIdx, initT, false, true);
  } else {
    // Pre-mount chapter 1 silently underneath so transition on Play is instant
    mountTheater(initChapterIdx, true);
    updateHUD();
  }
  updatePlayIcon();
  updateAudioIcon();
}

// Expose clean diagnostic/inspection API for Playwright Visual Triage Gate
window.__REV3D = {
  jumpToChapter: (chNumber, t = 0.35) => {
    titleActive = false;
    elTitleOverlay.style.display = "none";
    elHudDateWeather.classList.remove("hud-hidden");
    elHudBottom.classList.remove("hud-hidden");
    jumpToChapter(chNumber - 1, t, false, true);
  },
  showTitle: () => {
    titleActive = true;
    elTitleOverlay.style.display = "flex";
    elTitleOverlay.classList.remove("fade-out");
    elHudDateWeather.classList.add("hud-hidden");
    elHudBottom.classList.add("hud-hidden");
  },
  getStats: () => ({
    titleActive,
    chapterId: THEATERS[currentIdx]?.id,
    chapterCount: THEATERS.length,
    soldiers: activeDiorama?.assets.soldierCount || 0,
    ships: activeDiorama?.assets.shipCount || 0,
    trees: activeDiorama?.assets.treeCount || 0,
    totalFilmDuration,
  }),
};

// --- Main Animation Loop ---
let lastNow = performance.now();
let clockSec = 0;

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastNow) / 1000);
  lastNow = now;
  clockSec += dt;

  if (titleActive) {
    titleGlobe.update(clockSec);
    renderer.render(titleGlobe.scene, titleGlobe.camera);
    return;
  }

  const th = THEATERS[currentIdx];
  const dur = chapterDurations[currentIdx] || 35;

  // Advance timeline synchronized to narration MP3 (with smooth fallback if muted/paused audio)
  if (isPlaying && !scrubbing) {
    const audioPos = audio.getCurrentTime();
    if (!audio.el.paused && audioPos > 0.05) {
      chapterProgress = Math.min(1, audioPos / dur);
      chapterElapsedFallback = audioPos;
    } else {
      chapterElapsedFallback += dt * playbackSpeed;
      chapterProgress = Math.min(1, chapterElapsedFallback / dur);
      if (chapterProgress >= 1) {
        if (currentIdx < THEATERS.length - 1) {
          jumpToChapter(currentIdx + 1, 0, true);
        } else {
          isPlaying = false;
          updatePlayIcon();
        }
      }
    }
    updateHUD();
  }

  if (activeDiorama) {
    activeDiorama.terrain.waterMat.uniforms.uTime.value = clockSec;
    activeDiorama.assets.update(chapterProgress, clockSec);

    // Smooth camera spline playback blending gracefully back after user drags OrbitControls
    const idleSinceOrbit = now / 1000 - lastUserOrbitAt;
    if (!userDragging && idleSinceOrbit > ORBIT_RESUME_DELAY_SEC) {
      elOrbitHint.classList.remove("visible");
      if (isPlaying) {
        const u = THREE.MathUtils.clamp(chapterProgress, 0, 1);
        const goalPos = activeDiorama.camPosCurve.getPointAt(u);
        const goalTgt = activeDiorama.camTgtCurve.getPointAt(u);
        const blend = idleSinceOrbit < ORBIT_RESUME_DELAY_SEC + 2.5 ? 0.025 : 0.045;
        camera.position.lerp(goalPos, blend);
        controls.target.lerp(goalTgt, blend);
      }
    }
  }

  controls.update();
  audio.updateAmbience(th.wind, th.ocean, (th.snowIntensity || 0) > 0.3);
  vfx.update(dt, clockSec, th, chapterProgress, controls.target, isPlaying);

  renderer.render(scene, camera);
}

init();
requestAnimationFrame(animate);
