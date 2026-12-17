/* ============================================================================
   Pass 6T.2 / R6S.22 / 6T.7e / 6T.7e.2 / 6T.15b / 6T.30.1 / 8.F10f / M7p.1 / M7p.39m.7:
   Starfield Backdrop Engine for starfield, holopad, and ship-hud Base Themes.
   Lazy-loaded via loadLazyScript("application/starfield.js"); precached in sw.js.

   Pass M7p.1 — 3-Layer Hardware-Independent Zero-Lag Architecture (zero OS/UA sniffing):
   1. Instant zero-lag pre-flight gating: throwaway 1x1 WebGL context probe with
      { failIfMajorPerformanceCaveat: true } (plus prefers-reduced-motion: reduce)
      starts directly in static-star mode on software/non-accelerated renderers
      without scheduling a single animation frame.
   2. Lower baseline draw cost: capped canvas devicePixelRatio (AMBIENT_DPR_CAP /
      HYPER_DPR_CAP), offscreen static-star canvas cache (single drawImage blit
      when static or idle), pre-baked 16x16 radial-gradient sprites (zero
      per-frame gradients or blur), and automatic requestAnimationFrame pause
      when idle (IDLE_PAUSE_MS) or document.hidden.
   3. Last-resort rolling FPS/frame-time safety net: ring-buffered frame-time
      monitor demotes sustained slow rendering to static-star mode and persists
      the hardware-specific auto-downgrade in device-local localStorage
      (intentionally excluded from registerAppStateBackupNamespace(), overridable
      in #preferencesModal Display tab so a machine never stutters again on reload).

   Zero external CDN dependencies.
   ============================================================================ */

(function () {
  const STAR_COUNT_MIN = 960;
  const STAR_COUNT_MAX = 2400;
  const DUST_LAYER_RATIO = 0.60;
  const POINTER_SIGMA = 80;
  const POINTER_RADIUS = 220;
  const POINTER_RADIUS_SQ = POINTER_RADIUS * POINTER_RADIUS;
  const HYPERSPACE_MS = 520;
  const Z_DEPTH_NEAR = 0.14;
  const Z_MAX = 1.0;
  const BASE_Z_SPEED = 0.0000015;
  const HYPER_Z_BOOST = 0.00145;
  const EDGE_MARGIN = 24;
  const MIN_FRUSTUM_R = 0.014;
  const SPRITE_SIZE = 16;
  const MAX_CORE_RADIUS_PX = 1.75;
  const HALO_SCALE = 2.15;
  const MAX_DRAW_RADIUS_PX = Number((MAX_CORE_RADIUS_PX * HALO_SCALE).toFixed(2));
  const COLOR_BUCKETS = 4;
  const AMBIENT_DPR_CAP = 2;
  const HYPER_DPR_CAP = AMBIENT_DPR_CAP; // Pass M7p.39m.7: keep native DPR (<= 2) during hyperspace — zero canvas backing-store resize thrash
  const HYPER_MAX_STREAKS = STAR_COUNT_MAX; // Pass M7p.39m.7: full high-particle hyperspace streaks (foreground + deep-space dust)
  const HYPER_MAX_TAIL_PX = 220;
  const HYPER_MAX_HEAD_PX = 520;

  // Layer 2: idle rAF pause threshold (ms without interaction or hyperspace)
  const IDLE_PAUSE_MS = 4500;

  // Layer 3: last-resort rolling FPS / frame-time safety net (device-local only)
  const STARFIELD_PERF_STORAGE_KEY = "sw5e.starfield.perf.v1";
  const VALID_MOTION_OVERRIDES = ["auto", "static", "animated"];
  const FPS_WARMUP_FRAMES = 6;
  const FPS_WINDOW_SIZE = 24;
  const FPS_SLOW_FRAME_MS = 42;       // ~23.8 FPS threshold
  const FPS_DOWNGRADE_AVG_MS = 42;    // sustained rolling average >= 42ms triggers downgrade
  const FPS_DOWNGRADE_SLOW_COUNT = 18; // >= 75% of window slow frames triggers downgrade
  const FPS_MAX_VALID_DT_MS = 250;    // ignore single >250ms tab-blur/background spikes

  const BASE_PALETTE = [
    [204, 232, 255], // 0: cool starlight blue-white
    [242, 248, 255], // 1: pure starlight white
    [255, 240, 210]  // 2: warm pale gold
  ];

  // Flat typed-array star pool (zero per-star heap objects, zero hot-loop GC)
  const nxArr = new Float32Array(STAR_COUNT_MAX);
  const nyArr = new Float32Array(STAR_COUNT_MAX);
  const zArr = new Float32Array(STAR_COUNT_MAX);
  const sizeMulArr = new Float32Array(STAR_COUNT_MAX);
  const brightArr = new Float32Array(STAR_COUNT_MAX);
  const speedMulArr = new Float32Array(STAR_COUNT_MAX);
  const phaseArr = new Float32Array(STAR_COUNT_MAX);
  const twinkleArr = new Float32Array(STAR_COUNT_MAX);
  const spriteIdxArr = new Uint8Array(STAR_COUNT_MAX);
  const layerArr = new Uint8Array(STAR_COUNT_MAX); // 0 = deep-space star dust, 1 = foreground crisp star

  // Pre-allocated scratch buffers for batched hyperspace stroke passes
  const x0Arr = new Float32Array(STAR_COUNT_MAX);
  const y0Arr = new Float32Array(STAR_COUNT_MAX);
  const x1Arr = new Float32Array(STAR_COUNT_MAX);
  const y1Arr = new Float32Array(STAR_COUNT_MAX);
  // Pre-allocated per-bucket index lists for O(activeStreaks) batched hyperspace stroke passes
  const IndexArrayCtor = typeof Uint16Array === "function" ? Uint16Array : Float32Array;
  const fgBucketIndices = Array.from({ length: COLOR_BUCKETS }, () => new IndexArrayCtor(STAR_COUNT_MAX));
  const fgBucketCounts = new Float32Array(COLOR_BUCKETS);
  const allBucketIndices = Array.from({ length: COLOR_BUCKETS }, () => new IndexArrayCtor(STAR_COUNT_MAX));
  const allBucketCounts = new Float32Array(COLOR_BUCKETS);

  // Pre-allocated ring buffer for Layer 3 rolling frame-time monitor
  const fpsWindowBuf = new Float32Array(FPS_WINDOW_SIZE);
  let fpsWarmupRemaining = FPS_WARMUP_FRAMES;
  let fpsWindowPos = 0;
  let fpsWindowCount = 0;
  let fpsWindowAvgMs = 0;
  let fpsSlowFrameCount = 0;

  let canvas = null;
  let ctx = null;
  let staticCacheCanvas = null;
  let staticCacheCtx = null;
  let staticCacheDirty = true;
  let staticCacheRebuilds = 0;
  let staticBlitCount = 0;

  let starCount = 0;
  let sprites = [];
  let streakCoreColors = [];
  let streakGlowColors = [];
  let rafId = 0;
  let rafFrameCount = 0;
  let running = false;
  let active = false;
  let idlePaused = false;
  let lastInteractionTs = 0;
  let themeMode = "starfield";
  let width = 0;
  let height = 0;
  let halfW = 0;
  let halfH = 0;
  let focal = 1;
  let aspectX = 0.8;
  let aspectY = 0.6;
  let dpr = 1;
  let activeDpr = 1;
  let lastFrameTs = 0;
  let pointerX = -9999;
  let pointerY = -9999;
  let pointerGlowStarCount = 0;
  let maxPointerGlow = 0;
  let hyperspaceUntil = 0;
  let hyperspacePending = false;
  let hyperspaceDelayFrames = 0;
  let hyperspaceBodyActive = false;
  let accentRgb = [118, 193, 248];
  let accentKey = "";
  let listenersBound = false;
  let inViewDespawns = 0;
  let totalRecycles = 0;
  let lastHyperspaceStrokeCalls = 0;
  let lastHyperspaceStreakCount = 0;
  let hyperspaceCanvasResizes = 0;
  let observedMaxCoreRadiusPx = 0;

  // Layer 1 hardware probe cache (null = not yet probed)
  let hardwareAccelCache = null;
  let hardwareProbeTestOverride = null;

  // Layer 3 persisted device-local state
  let perfState = {
    mode: "auto",
    autoDowngraded: false,
    downgradedAt: 0,
    avgFrameMs: 0
  };
  let perfStateLoaded = false;

  const reducedMotionQuery = typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;

  function isSystemReducedMotion() {
    return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
  }

  function isUserReduceAnimations() {
    return Boolean(
      typeof document !== "undefined" &&
      document.documentElement &&
      document.documentElement.getAttribute("data-reduce-motion") === "true"
    );
  }

  function isReducedMotion() {
    return isSystemReducedMotion() || isUserReduceAnimations();
  }

  function normalizeMotionOverride(raw) {
    const s = String(raw || "").trim().toLowerCase();
    return VALID_MOTION_OVERRIDES.includes(s) ? s : "auto";
  }

  function readPerfState() {
    if (perfStateLoaded) return perfState;
    perfStateLoaded = true;
    try {
      const raw = typeof localStorage !== "undefined" && localStorage
        ? localStorage.getItem(STARFIELD_PERF_STORAGE_KEY)
        : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          perfState = {
            mode: normalizeMotionOverride(parsed.mode),
            autoDowngraded: Boolean(parsed.autoDowngraded),
            downgradedAt: Number.isFinite(Number(parsed.downgradedAt)) ? Math.max(0, Number(parsed.downgradedAt)) : 0,
            avgFrameMs: Number.isFinite(Number(parsed.avgFrameMs)) ? Math.max(0, Math.round(Number(parsed.avgFrameMs))) : 0
          };
        }
      }
    } catch (_) {
      // ignore unavailable or malformed localStorage
    }
    return perfState;
  }

  function writePerfState() {
    try {
      if (typeof localStorage !== "undefined" && localStorage) {
        localStorage.setItem(STARFIELD_PERF_STORAGE_KEY, JSON.stringify({
          mode: perfState.mode,
          autoDowngraded: Boolean(perfState.autoDowngraded),
          downgradedAt: perfState.downgradedAt || 0,
          avgFrameMs: perfState.avgFrameMs || 0
        }));
      }
    } catch (_) {
      // ignore storage quota / private mode failures
    }
  }

  function notifyPerfChange() {
    try {
      if (typeof window !== "undefined" && typeof window.dispatchEvent === "function" && typeof CustomEvent === "function") {
        window.dispatchEvent(new CustomEvent("sw5e:starfield-perf-change", { detail: getPerfSummary() }));
      }
    } catch (_) {
      // ignore event dispatch errors in restricted contexts
    }
  }

  // Layer 1: Instant zero-lag hardware acceleration pre-flight probe (zero OS/UA sniffing)
  function probeHardwareAcceleration() {
    if (typeof hardwareProbeTestOverride === "boolean") return hardwareProbeTestOverride;
    if (hardwareAccelCache !== null) return hardwareAccelCache;
    try {
      const probe = document.createElement("canvas");
      probe.width = 1;
      probe.height = 1;
      const glOpts = {
        failIfMajorPerformanceCaveat: true,
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        preserveDrawingBuffer: false
      };
      const gl = probe.getContext("webgl2", glOpts)
        || probe.getContext("webgl", glOpts)
        || probe.getContext("experimental-webgl", glOpts);
      if (gl) {
        try {
          const ext = typeof gl.getExtension === "function" ? gl.getExtension("WEBGL_lose_context") : null;
          if (ext && typeof ext.loseContext === "function") ext.loseContext();
        } catch (_) {
          // ignore loseContext errors
        }
        hardwareAccelCache = true;
      } else {
        hardwareAccelCache = false;
      }
    } catch (_) {
      hardwareAccelCache = false;
    }
    return hardwareAccelCache;
  }

  function resolveStaticReason() {
    readPerfState();
    if (isReducedMotion()) return "reduced-motion";
    if (perfState.mode === "static") return "user-static";
    if (perfState.mode === "animated") return "none";
    // mode === "auto"
    if (perfState.autoDowngraded) return "fps-downgrade";
    if (!probeHardwareAcceleration()) return "software-renderer";
    return "none";
  }

  function isStaticOnlyMode() {
    return resolveStaticReason() !== "none";
  }

  function getPerfSummary() {
    readPerfState();
    const hw = probeHardwareAcceleration();
    const sysRm = isSystemReducedMotion();
    const userRm = isUserReduceAnimations();
    const rm = sysRm || userRm;
    const reason = resolveStaticReason();
    return {
      mode: perfState.mode,
      autoDowngraded: Boolean(perfState.autoDowngraded),
      downgradedAt: perfState.downgradedAt || 0,
      avgFrameMs: perfState.avgFrameMs || 0,
      hardwareAccelerated: hw,
      reducedMotion: rm,
      systemReducedMotion: sysRm,
      userReduceAnimations: userRm,
      effectiveMode: reason === "none" ? "animated" : "static",
      staticReason: reason,
      idlePaused: Boolean(idlePaused),
      storageKey: STARFIELD_PERF_STORAGE_KEY
    };
  }

  function resetFpsMonitor() {
    fpsWarmupRemaining = FPS_WARMUP_FRAMES;
    fpsWindowPos = 0;
    fpsWindowCount = 0;
    fpsWindowAvgMs = 0;
    fpsSlowFrameCount = 0;
  }

  function recordFrameDelta(dtMs) {
    readPerfState();
    // Safety net runs only in "auto" mode when not already downgraded
    if (perfState.mode !== "auto" || perfState.autoDowngraded) return false;
    if (!Number.isFinite(dtMs) || dtMs <= 0 || dtMs > FPS_MAX_VALID_DT_MS) return false;
    if (fpsWarmupRemaining > 0) {
      fpsWarmupRemaining--;
      return false;
    }
    fpsWindowBuf[fpsWindowPos] = dtMs;
    fpsWindowPos = (fpsWindowPos + 1) % FPS_WINDOW_SIZE;
    if (fpsWindowCount < FPS_WINDOW_SIZE) fpsWindowCount++;
    if (fpsWindowCount < FPS_WINDOW_SIZE) return false;

    let sum = 0;
    let slow = 0;
    for (let i = 0; i < FPS_WINDOW_SIZE; i++) {
      const v = fpsWindowBuf[i];
      sum += v;
      if (v >= FPS_SLOW_FRAME_MS) slow++;
    }
    const avg = sum / FPS_WINDOW_SIZE;
    fpsWindowAvgMs = Number(avg.toFixed(1));
    fpsSlowFrameCount = slow;

    if (avg >= FPS_DOWNGRADE_AVG_MS || slow >= FPS_DOWNGRADE_SLOW_COUNT) {
      perfState.autoDowngraded = true;
      perfState.downgradedAt = Date.now();
      perfState.avgFrameMs = Math.round(avg);
      writePerfState();
      cancelHyperspace();
      stopLoop();
      idlePaused = false;
      staticCacheDirty = true;
      paintFromStaticCache();
      notifyPerfChange();
      return true;
    }
    return false;
  }

  function parseCssColorToRgb(raw) {
    const s = String(raw || "").trim();
    if (!s) return null;
    if (s[0] === "#") {
      const hex = s.slice(1);
      if (hex.length === 3) {
        return [
          parseInt(hex[0] + hex[0], 16),
          parseInt(hex[1] + hex[1], 16),
          parseInt(hex[2] + hex[2], 16)
        ];
      }
      if (hex.length >= 6) {
        return [
          parseInt(hex.slice(0, 2), 16),
          parseInt(hex.slice(2, 4), 16),
          parseInt(hex.slice(4, 6), 16)
        ];
      }
    }
    const m = s.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
    return null;
  }

  function createGlowSprite(rgb) {
    const off = document.createElement("canvas");
    off.width = SPRITE_SIZE;
    off.height = SPRITE_SIZE;
    const octx = off.getContext("2d");
    if (!octx) return off;
    const half = SPRITE_SIZE * 0.5;
    const r = rgb[0], g = rgb[1], b = rgb[2];
    const grad = octx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0.0, "rgba(255, 255, 255, 1)");
    grad.addColorStop(0.30, "rgba(255, 255, 255, 0.92)");
    grad.addColorStop(0.48, `rgba(${r}, ${g}, ${b}, 0.42)`);
    grad.addColorStop(0.76, `rgba(${r}, ${g}, ${b}, 0.10)`);
    grad.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0)`);
    octx.fillStyle = grad;
    octx.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
    return off;
  }

  function ensureSprites() {
    if (sprites.length === COLOR_BUCKETS) return;
    sprites = [
      createGlowSprite(BASE_PALETTE[0]),
      createGlowSprite(BASE_PALETTE[1]),
      createGlowSprite(BASE_PALETTE[2]),
      createGlowSprite(accentRgb)
    ];
    streakCoreColors = [
      `rgb(${BASE_PALETTE[0][0]}, ${BASE_PALETTE[0][1]}, ${BASE_PALETTE[0][2]})`,
      `rgb(${BASE_PALETTE[1][0]}, ${BASE_PALETTE[1][1]}, ${BASE_PALETTE[1][2]})`,
      `rgb(${BASE_PALETTE[2][0]}, ${BASE_PALETTE[2][1]}, ${BASE_PALETTE[2][2]})`,
      `rgb(${accentRgb[0]}, ${accentRgb[1]}, ${accentRgb[2]})`
    ];
    streakGlowColors = [
      `rgba(${BASE_PALETTE[0][0]}, ${BASE_PALETTE[0][1]}, ${BASE_PALETTE[0][2]}, 0.36)`,
      `rgba(${BASE_PALETTE[1][0]}, ${BASE_PALETTE[1][1]}, ${BASE_PALETTE[1][2]}, 0.36)`,
      `rgba(${BASE_PALETTE[2][0]}, ${BASE_PALETTE[2][1]}, ${BASE_PALETTE[2][2]}, 0.34)`,
      `rgba(${accentRgb[0]}, ${accentRgb[1]}, ${accentRgb[2]}, 0.42)`
    ];
    accentKey = accentRgb.join(",");
  }

  function refreshAccentRgb() {
    try {
      const style = getComputedStyle(document.documentElement);
      const parsed = parseCssColorToRgb(style.getPropertyValue("--blue"));
      if (parsed && parsed.every(Number.isFinite)) {
        accentRgb = parsed;
      }
    } catch (_) {
      // keep default cool starlight-blue accent
    }
    const nextKey = accentRgb.join(",");
    ensureSprites();
    if (nextKey !== accentKey) {
      accentKey = nextKey;
      sprites[3] = createGlowSprite(accentRgb);
      streakCoreColors[3] = `rgb(${accentRgb[0]}, ${accentRgb[1]}, ${accentRgb[2]})`;
      streakGlowColors[3] = `rgba(${accentRgb[0]}, ${accentRgb[1]}, ${accentRgb[2]}, 0.42)`;
      staticCacheDirty = true;
    }
  }

  function ensureCanvas() {
    if (canvas && canvas.isConnected) return canvas;
    canvas = document.getElementById("starfieldCanvas");
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.id = "starfieldCanvas";
      canvas.className = "starfieldCanvas";
      canvas.setAttribute("aria-hidden", "true");
      document.body.prepend(canvas);
    }
    ctx = canvas.getContext("2d");
    return canvas;
  }

  function ensureStaticCacheCanvas() {
    if (!staticCacheCanvas) {
      staticCacheCanvas = document.createElement("canvas");
      staticCacheCtx = staticCacheCanvas.getContext("2d");
    }
    const targetW = Math.max(1, Math.round(width * dpr));
    const targetH = Math.max(1, Math.round(height * dpr));
    if (staticCacheCanvas.width !== targetW || staticCacheCanvas.height !== targetH) {
      staticCacheCanvas.width = targetW;
      staticCacheCanvas.height = targetH;
      staticCacheDirty = true;
    }
    return staticCacheCanvas;
  }

  function rebuildStaticCache() {
    if (!width || !height) return;
    ensureSprites();
    ensureStaticCacheCanvas();
    if (!staticCacheCtx) return;
    staticCacheCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    staticCacheCtx.clearRect(0, 0, width, height);
    const zSpanInv = 1 / (Z_MAX - Z_DEPTH_NEAR);
    for (let i = 0; i < starCount; i++) {
      const invZ = 1 / zArr[i];
      const sx = halfW + nxArr[i] * invZ * focal;
      const sy = halfH + nyArr[i] * invZ * focal;
      if (sx < -EDGE_MARGIN || sx > width + EDGE_MARGIN || sy < -EDGE_MARGIN || sy > height + EDGE_MARGIN) continue;
      const rawDepth = 1 - (zArr[i] - Z_DEPTH_NEAR) * zSpanInv;
      const depthFactor = rawDepth < 0 ? 0 : rawDepth > 1 ? 1 : rawDepth;
      const spawnFade = zArr[i] > 0.86 ? (Z_MAX - zArr[i]) / 0.14 : 1;
      const isDust = layerArr[i] === 0;
      const depthAlpha = isDust ? (0.18 + depthFactor * 0.46) : (0.28 + depthFactor * 0.68);
      const alpha = Math.min(1, depthAlpha * brightArr[i] * spawnFade);
      const coreRadius = Math.min(MAX_CORE_RADIUS_PX, (0.55 + depthFactor * 0.95) * sizeMulArr[i]);
      if (coreRadius > observedMaxCoreRadiusPx) observedMaxCoreRadiusPx = coreRadius;
      const drawRadius = coreRadius * HALO_SCALE;
      const diameter = drawRadius * 2;
      staticCacheCtx.globalAlpha = alpha;
      staticCacheCtx.drawImage(sprites[spriteIdxArr[i]], sx - drawRadius, sy - drawRadius, diameter, diameter);
    }
    staticCacheCtx.globalAlpha = 1;
    staticCacheDirty = false;
    staticCacheRebuilds++;
  }

  function paintFromStaticCache() {
    if (!ctx || !canvas || !width || !height) return;
    syncCanvasBackingDpr(false);
    if (staticCacheDirty || !staticCacheCanvas) {
      rebuildStaticCache();
    }
    if (!staticCacheCanvas) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = 1;
    ctx.drawImage(staticCacheCanvas, 0, 0, canvas.width, canvas.height);
    staticBlitCount++;
  }

  function computeTargetStarCount(w, h) {
    const area = Math.max(1, w * h);
    return Math.max(STAR_COUNT_MIN, Math.min(STAR_COUNT_MAX, Math.round(area / 640)));
  }

  function assignStarAppearance(i) {
    const isDust = Math.random() < DUST_LAYER_RATIO;
    layerArr[i] = isDust ? 0 : 1;

    const tempRoll = Math.random();
    if (tempRoll < 0.28) spriteIdxArr[i] = 0;
    else if (tempRoll > 0.86) spriteIdxArr[i] = 2;
    else spriteIdxArr[i] = 1;

    if (isDust) {
      // Deep-space star dust: subtle, fainter, ultra-fine distant pinpoints
      sizeMulArr[i] = 0.40 + Math.pow(Math.random(), 1.8) * 0.34;
      brightArr[i] = 0.24 + Math.random() * 0.34;
      speedMulArr[i] = 0.55 + Math.random() * 0.35;
      twinkleArr[i] = 0.30 + Math.random() * 0.65;
    } else {
      // Foreground crisp tiny stars: power-law bias so most remain delicate pinpoints
      sizeMulArr[i] = 0.62 + Math.pow(Math.random(), 1.6) * 0.53;
      brightArr[i] = 0.56 + Math.random() * 0.44;
      speedMulArr[i] = 0.80 + Math.random() * 0.40;
      twinkleArr[i] = 0.45 + Math.random() * 0.95;
    }
    phaseArr[i] = Math.random() * Math.PI * 2;
  }

  function resetStar(i, randomDepth) {
    let z;
    let nx;
    let ny;
    if (randomDepth) {
      z = Z_DEPTH_NEAR + Math.pow(Math.random(), 0.78) * (Z_MAX - Z_DEPTH_NEAR);
      nx = (Math.random() * 2 - 1) * aspectX * z * 1.03;
      ny = (Math.random() * 2 - 1) * aspectY * z * 1.03;
    } else {
      // Smooth deep-space spawn that fades in gently and travels monotonically past edges
      z = 0.84 + Math.random() * (Z_MAX - 0.84);
      const spread = 0.14 + Math.pow(Math.random(), 1.2) * 0.84;
      nx = (Math.random() * 2 - 1) * aspectX * z * spread;
      ny = (Math.random() * 2 - 1) * aspectY * z * spread;
    }
    // Keep trajectories strictly outside the dead-center singularity so every
    // star is mathematically guaranteed to exit past EDGE_MARGIN without stalling.
    const minR = MIN_FRUSTUM_R * z;
    const r = Math.hypot(nx, ny);
    if (r < minR) {
      const ang = r > 1e-6 ? Math.atan2(ny, nx) : Math.random() * Math.PI * 2;
      nx = Math.cos(ang) * minR;
      ny = Math.sin(ang) * minR;
    }
    nxArr[i] = nx;
    nyArr[i] = ny;
    zArr[i] = z;
    assignStarAppearance(i);
  }

  function syncCanvasBackingDpr(forHyperspace) {
    if (!canvas || !width || !height) return;
    const targetDpr = forHyperspace ? Math.min(dpr, HYPER_DPR_CAP) : dpr;
    const targetW = Math.round(width * targetDpr);
    const targetH = Math.round(height * targetDpr);
    if (targetDpr === activeDpr && canvas.width === targetW && canvas.height === targetH) return;
    if (forHyperspace || hyperspaceBodyActive) hyperspaceCanvasResizes++;
    activeDpr = targetDpr;
    canvas.width = targetW;
    canvas.height = targetH;
  }

  function setHyperspaceBodyClass(on) {
    const next = Boolean(on);
    if (next === hyperspaceBodyActive) return;
    hyperspaceBodyActive = next;
    if (document.body && document.body.classList) {
      document.body.classList.toggle("is-hyperspace", next);
    }
    syncCanvasBackingDpr(next);
  }

  function cancelHyperspace() {
    hyperspacePending = false;
    hyperspaceDelayFrames = 0;
    hyperspaceUntil = 0;
    setHyperspaceBodyClass(false);
  }

  function resizeCanvas() {
    if (!canvas) return;
    const prevAspectX = aspectX;
    const prevAspectY = aspectY;
    const hadDims = width > 0 && height > 0;

    dpr = Math.min(window.devicePixelRatio || 1, AMBIENT_DPR_CAP);
    width = Math.max(1, window.innerWidth || document.documentElement.clientWidth || 1280);
    height = Math.max(1, window.innerHeight || document.documentElement.clientHeight || 720);
    halfW = width * 0.5;
    halfH = height * 0.5;
    focal = Math.max(1, Math.hypot(halfW, halfH));
    aspectX = halfW / focal;
    aspectY = halfH / focal;

    activeDpr = hyperspaceBodyActive ? Math.min(dpr, HYPER_DPR_CAP) : dpr;
    canvas.width = Math.round(width * activeDpr);
    canvas.height = Math.round(height * activeDpr);
    staticCacheDirty = true;

    const target = computeTargetStarCount(width, height);
    if (starCount === 0) {
      starCount = target;
      for (let i = 0; i < starCount; i++) resetStar(i, true);
      return;
    }

    // Re-normalize existing stars proportionally so coverage never clips or bunches
    if (hadDims && prevAspectX > 0 && prevAspectY > 0) {
      const scaleX = aspectX / prevAspectX;
      const scaleY = aspectY / prevAspectY;
      for (let i = 0; i < starCount; i++) {
        nxArr[i] *= scaleX;
        nyArr[i] *= scaleY;
        const invZ = 1 / zArr[i];
        const sx = halfW + nxArr[i] * invZ * focal;
        const sy = halfH + nyArr[i] * invZ * focal;
        if (sx < -EDGE_MARGIN || sx > width + EDGE_MARGIN || sy < -EDGE_MARGIN || sy > height + EDGE_MARGIN) {
          resetStar(i, true);
        }
      }
    }

    if (starCount < target) {
      for (let i = starCount; i < target; i++) resetStar(i, true);
    }
    starCount = target;
  }

  function drawFrame(now, animate) {
    if (!ctx || !canvas) return;
    ensureSprites();
    const rawDt = lastFrameTs ? Math.max(0, now - lastFrameTs) : 16;
    const dt = Math.min(64, rawDt);
    lastFrameTs = now;

    if (animate && hyperspacePending) {
      if (hyperspaceDelayFrames > 0) {
        hyperspaceDelayFrames--;
      } else {
        hyperspacePending = false;
        hyperspaceUntil = now + HYPERSPACE_MS;
      }
    }

    const hyperRemaining = animate && hyperspaceUntil > now ? (hyperspaceUntil - now) / HYPERSPACE_MS : 0;
    const hyperStrength = hyperRemaining > 0 ? Math.sin(hyperRemaining * Math.PI) : 0;
    const isHyper = hyperStrength > 0.015;
    if (!isHyper && hyperspaceUntil > 0 && now >= hyperspaceUntil) {
      hyperspaceUntil = 0;
    }
    setHyperspaceBodyClass(isHyper);

    ctx.setTransform(activeDpr, 0, 0, activeDpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const hasPointer = !isHyper
      && pointerX >= -POINTER_RADIUS && pointerX <= width + POINTER_RADIUS
      && pointerY >= -POINTER_RADIUS && pointerY <= height + POINTER_RADIUS;
    const zRate = BASE_Z_SPEED + hyperStrength * HYPER_Z_BOOST;
    const zSpanInv = 1 / (Z_MAX - Z_DEPTH_NEAR);
    const maxDim = width > height ? width : height;

    pointerGlowStarCount = 0;
    maxPointerGlow = 0;

    if (isHyper) {
      // Pass M7p.39m.7: High-particle full-field hyperspace (foreground glow+core + deep-space dust core)
      // bucketed into pre-allocated Uint16Arrays so rendering stays O(activeStreaks) & <= 8 ctx.stroke() calls
      fgBucketCounts.fill(0);
      allBucketCounts.fill(0);
      let streakCount = 0;
      const radialInv = 1 / (focal * 0.42);

      for (let i = 0; i < starCount; i++) {
        if (animate) {
          zArr[i] *= Math.exp(-zRate * dt * speedMulArr[i]);
        }
        let invZ = 1 / zArr[i];
        let sx = halfW + nxArr[i] * invZ * focal;
        let sy = halfH + nyArr[i] * invZ * focal;

        // Strict off-screen-only recycle: NEVER despawn while inside [0, width] x [0, height]
        if (sx < -EDGE_MARGIN || sx > width + EDGE_MARGIN || sy < -EDGE_MARGIN || sy > height + EDGE_MARGIN) {
          if (sx >= 0 && sx <= width && sy >= 0 && sy <= height) inViewDespawns++;
          totalRecycles++;
          resetStar(i, false);
          invZ = 1 / zArr[i];
          sx = halfW + nxArr[i] * invZ * focal;
          sy = halfH + nyArr[i] * invZ * focal;
        }

        if (streakCount >= HYPER_MAX_STREAKS) {
          continue;
        }

        const dx = sx - halfW;
        const dy = sy - halfH;
        const dist = Math.hypot(dx, dy);
        if (dist < 1) {
          continue;
        }
        const rawDepth = 1 - (zArr[i] - Z_DEPTH_NEAR) * zSpanInv;
        const depthFactor = rawDepth < 0 ? 0 : rawDepth > 1 ? 1 : rawDepth;
        const isForeground = layerArr[i] === 1;
        const layerLenMul = isForeground ? 1.0 : 0.68;
        const ux = dx / dist;
        const uy = dy / dist;
        const radialRatio = Math.min(1.35, dist * radialInv);
        const tailLen = Math.min(HYPER_MAX_TAIL_PX, dist * 0.92, (48 + depthFactor * 155) * hyperStrength * layerLenMul);
        const headLen = Math.min(HYPER_MAX_HEAD_PX, (64 + depthFactor * maxDim * 0.46) * hyperStrength * (0.38 + 0.62 * radialRatio) * layerLenMul);
        x0Arr[i] = sx - ux * tailLen;
        y0Arr[i] = sy - uy * tailLen;
        x1Arr[i] = sx + ux * headLen;
        y1Arr[i] = sy + uy * headLen;
        const bucket = (isForeground && depthFactor > 0.58) ? 3 : spriteIdxArr[i];
        allBucketIndices[bucket][allBucketCounts[bucket]++] = i;
        if (isForeground) {
          fgBucketIndices[bucket][fgBucketCounts[bucket]++] = i;
        }
        streakCount++;
      }

      // Batched 2-pass hyperspace rendering: at most 4 color buckets x 2 passes = 8 ctx.stroke() calls
      ctx.lineCap = "butt";
      let strokeCalls = 0;

      // Pass 1: Soft outer glow (foreground stars only — dramatic luminance without dust overdraw)
      ctx.lineWidth = 2.6;
      ctx.globalAlpha = Math.min(0.68, 0.48 * hyperStrength + 0.12);
      for (let b = 0; b < COLOR_BUCKETS; b++) {
        const count = fgBucketCounts[b];
        if (count === 0) continue;
        const indices = fgBucketIndices[b];
        ctx.beginPath();
        for (let k = 0; k < count; k++) {
          const idx = indices[k];
          ctx.moveTo(x0Arr[idx], y0Arr[idx]);
          ctx.lineTo(x1Arr[idx], y1Arr[idx]);
        }
        ctx.strokeStyle = streakGlowColors[b];
        ctx.stroke();
        strokeCalls++;
      }

      // Pass 2: Crisp bright core (all active foreground + deep-space dust streaks)
      ctx.lineWidth = 1.15;
      ctx.globalAlpha = Math.min(0.96, 0.80 * hyperStrength + 0.16);
      for (let b = 0; b < COLOR_BUCKETS; b++) {
        const count = allBucketCounts[b];
        if (count === 0) continue;
        const indices = allBucketIndices[b];
        ctx.beginPath();
        for (let k = 0; k < count; k++) {
          const idx = indices[k];
          ctx.moveTo(x0Arr[idx], y0Arr[idx]);
          ctx.lineTo(x1Arr[idx], y1Arr[idx]);
        }
        ctx.strokeStyle = streakCoreColors[b];
        ctx.stroke();
        strokeCalls++;
      }

      lastHyperspaceStrokeCalls = strokeCalls;
      lastHyperspaceStreakCount = streakCount;
      ctx.globalAlpha = 1;
      return;
    }

    for (let i = 0; i < starCount; i++) {
      if (animate) {
        zArr[i] *= Math.exp(-zRate * dt * speedMulArr[i]);
      }

      let invZ = 1 / zArr[i];
      let sx = halfW + nxArr[i] * invZ * focal;
      let sy = halfH + nyArr[i] * invZ * focal;

      // Strict off-screen-only recycle: NEVER despawn while inside [0, width] x [0, height]
      if (sx < -EDGE_MARGIN || sx > width + EDGE_MARGIN || sy < -EDGE_MARGIN || sy > height + EDGE_MARGIN) {
        if (sx >= 0 && sx <= width && sy >= 0 && sy <= height) inViewDespawns++;
        totalRecycles++;
        resetStar(i, false);
        invZ = 1 / zArr[i];
        sx = halfW + nxArr[i] * invZ * focal;
        sy = halfH + nyArr[i] * invZ * focal;
      }

      const rawDepth = 1 - (zArr[i] - Z_DEPTH_NEAR) * zSpanInv;
      const depthFactor = rawDepth < 0 ? 0 : rawDepth > 1 ? 1 : rawDepth;
      const spawnFade = zArr[i] > 0.86 ? (Z_MAX - zArr[i]) / 0.14 : 1;
      const twinkle = animate
        ? 0.84 + 0.16 * Math.sin(now * 0.0009 * twinkleArr[i] + phaseArr[i])
        : 1;
      const isDust = layerArr[i] === 0;
      const depthAlpha = isDust ? (0.18 + depthFactor * 0.46) : (0.28 + depthFactor * 0.68);
      const alpha = Math.min(1, depthAlpha * brightArr[i] * spawnFade * twinkle);

      const coreRadius = Math.min(MAX_CORE_RADIUS_PX, (0.55 + depthFactor * 0.95) * sizeMulArr[i]);
      if (coreRadius > observedMaxCoreRadiusPx) observedMaxCoreRadiusPx = coreRadius;
      const drawRadius = coreRadius * HALO_SCALE;
      const diameter = drawRadius * 2;

      let glow = 0;
      if (hasPointer) {
        const pdx = sx - pointerX;
        const pdy = sy - pointerY;
        const distSq = pdx * pdx + pdy * pdy;
        if (distSq < POINTER_RADIUS_SQ) {
          // Compact true Gaussian falloff (σ = 80px, cutoff 220px ≈ 2.75σ, zero hard ring)
          glow = Math.exp(-distSq / (2 * POINTER_SIGMA * POINTER_SIGMA));
          pointerGlowStarCount++;
          if (glow > maxPointerGlow) maxPointerGlow = glow;
        }
      }

      ctx.globalAlpha = glow > 0 ? Math.min(1, alpha + glow * (isDust ? 0.22 : 0.28) * (1 - alpha)) : alpha;
      ctx.drawImage(sprites[spriteIdxArr[i]], sx - drawRadius, sy - drawRadius, diameter, diameter);

      if (glow > 0) {
        const boosted = drawRadius * (1 + glow * (isDust ? 0.42 : 0.55));
        const boostedDiam = boosted * 2;
        ctx.globalAlpha = Math.min(0.95, glow * ((isDust ? 0.34 : 0.58) + 0.34 * brightArr[i]));
        ctx.drawImage(sprites[3], sx - boosted, sy - boosted, boostedDiam, boostedDiam);
      }
    }

    ctx.globalAlpha = 1;
  }

  function enterIdlePause() {
    if (!active || isStaticOnlyMode()) return;
    stopLoop();
    idlePaused = true;
    staticCacheDirty = true;
    paintFromStaticCache();
  }

  function markInteraction() {
    lastInteractionTs = performance.now();
    if (active && idlePaused && !document.hidden && !isStaticOnlyMode()) {
      idlePaused = false;
      startLoop();
    }
  }

  function loop(now) {
    if (!running || !active || document.hidden || isStaticOnlyMode()) {
      running = false;
      rafId = 0;
      return;
    }
    const prevTs = lastFrameTs;
    const isHyperNow = Boolean(hyperspacePending || hyperspaceUntil > now);
    drawFrame(now, true);
    rafFrameCount++;

    // Layer 3: last-resort rolling FPS / frame-time monitor (ambient frames only)
    if (prevTs > 0 && !isHyperNow) {
      const downgraded = recordFrameDelta(now - prevTs);
      if (downgraded) return;
    }

    // Layer 2: pause rAF when idle (no interaction and no active hyperspace)
    if (!isHyperNow && lastInteractionTs > 0 && (now - lastInteractionTs) >= IDLE_PAUSE_MS) {
      enterIdlePause();
      return;
    }

    rafId = requestAnimationFrame(loop);
  }

  function startLoop() {
    if (!active || document.hidden) return;
    refreshAccentRgb();
    if (isStaticOnlyMode()) {
      cancelHyperspace();
      stopLoop();
      idlePaused = false;
      paintFromStaticCache();
      return;
    }
    if (running) return;
    idlePaused = false;
    lastInteractionTs = performance.now();
    resetFpsMonitor();
    running = true;
    lastFrameTs = 0;
    rafId = requestAnimationFrame(loop);
  }

  function stopLoop() {
    running = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function onPointerMove(ev) {
    if (!active || isStaticOnlyMode()) return;
    pointerX = ev.clientX;
    pointerY = ev.clientY;
    markInteraction();
  }

  function onPointerLeave() {
    pointerX = -9999;
    pointerY = -9999;
  }

  function onUserActivity() {
    if (!active || isStaticOnlyMode()) return;
    markInteraction();
  }

  function onVisibilityChange() {
    if (!active) return;
    if (document.hidden) {
      cancelHyperspace();
      stopLoop();
    } else {
      startLoop();
    }
  }

  function onResize() {
    if (!active) return;
    resizeCanvas();
    if (isStaticOnlyMode() || idlePaused) {
      paintFromStaticCache();
    }
  }

  function onReducedMotionChange() {
    if (!active) return;
    if (isStaticOnlyMode()) {
      cancelHyperspace();
      pointerX = -9999;
      pointerY = -9999;
      stopLoop();
      idlePaused = false;
      paintFromStaticCache();
    } else {
      startLoop();
    }
    notifyPerfChange();
  }

  function bindListeners() {
    if (listenersBound) return;
    listenersBound = true;
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onUserActivity, { passive: true });
    window.addEventListener("wheel", onUserActivity, { passive: true });
    window.addEventListener("touchstart", onUserActivity, { passive: true });
    window.addEventListener("keydown", onUserActivity, { passive: true });
    window.addEventListener("blur", onPointerLeave);
    document.addEventListener("pointerleave", onPointerLeave);
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("resize", onResize, { passive: true });
    if (reducedMotionQuery && typeof reducedMotionQuery.addEventListener === "function") {
      reducedMotionQuery.addEventListener("change", onReducedMotionChange);
    }
  }

  function computeDebugCoverage() {
    const quadrants = [0, 0, 0, 0];
    let outerEdgeCount = 0;
    let dustCount = 0;
    let foregroundCount = 0;
    let avgZ = 0;
    if (!starCount || !width || !height) {
      return { quadrants, outerEdgeCount, dustCount, foregroundCount, avgZ };
    }
    const edgeX = width * 0.2;
    const edgeY = height * 0.2;
    for (let i = 0; i < starCount; i++) {
      avgZ += zArr[i];
      if (layerArr[i] === 0) dustCount++;
      else foregroundCount++;
      const invZ = 1 / zArr[i];
      const sx = halfW + nxArr[i] * invZ * focal;
      const sy = halfH + nyArr[i] * invZ * focal;
      if (sx >= 0 && sx <= width && sy >= 0 && sy <= height) {
        const q = (sx >= halfW ? 1 : 0) + (sy >= halfH ? 2 : 0);
        quadrants[q]++;
        if (sx <= edgeX || sx >= width - edgeX || sy <= edgeY || sy >= height - edgeY) {
          outerEdgeCount++;
        }
      }
    }
    return { quadrants, outerEdgeCount, dustCount, foregroundCount, avgZ: avgZ / starCount };
  }

  window.getStarfieldPerfState = function getStarfieldPerfState() {
    return getPerfSummary();
  };

  window.setStarfieldMotionOverride = function setStarfieldMotionOverride(mode) {
    readPerfState();
    const nextMode = normalizeMotionOverride(mode);
    perfState.mode = nextMode;
    // Explicitly choosing Auto or Animated clears any prior FPS auto-downgrade so the user can retry/override
    if (nextMode === "auto" || nextMode === "animated") {
      perfState.autoDowngraded = false;
      perfState.downgradedAt = 0;
      perfState.avgFrameMs = 0;
    }
    writePerfState();
    resetFpsMonitor();
    if (active) {
      if (isStaticOnlyMode()) {
        cancelHyperspace();
        stopLoop();
        idlePaused = false;
        paintFromStaticCache();
      } else {
        startLoop();
      }
    }
    notifyPerfChange();
    return getPerfSummary();
  };

  window.syncStarfieldTheme = function syncStarfieldTheme(shouldBeActive, opts) {
    readPerfState();
    active = Boolean(shouldBeActive);
    if (opts && typeof opts.theme === "string" && opts.theme) {
      themeMode = opts.theme;
    } else if (active) {
      themeMode = document.documentElement.getAttribute("data-theme") || "starfield";
    }
    if (!active) {
      cancelHyperspace();
      stopLoop();
      idlePaused = false;
      return;
    }
    ensureCanvas();
    bindListeners();
    refreshAccentRgb();
    resizeCanvas();
    startLoop();
    notifyPerfChange();
  };

  window.triggerStarfieldHyperspace = function triggerStarfieldHyperspace(opts) {
    if (!active || isStaticOnlyMode() || document.hidden) {
      cancelHyperspace();
      return;
    }
    const now = performance.now();
    lastInteractionTs = now;
    if (lastFrameTs > now) lastFrameTs = now;
    idlePaused = false;
    const deferFrames = opts && Number.isFinite(Number(opts.deferFrames))
      ? Math.max(0, Math.min(4, Math.floor(Number(opts.deferFrames))))
      : 0;
    if (deferFrames > 0) {
      hyperspacePending = true;
      hyperspaceDelayFrames = deferFrames;
      hyperspaceUntil = 0;
      setHyperspaceBodyClass(false);
    } else {
      hyperspacePending = false;
      hyperspaceDelayFrames = 0;
      hyperspaceUntil = now + HYPERSPACE_MS;
      setHyperspaceBodyClass(true);
    }
    startLoop();
  };

  window.__starfieldStepForTest = function __starfieldStepForTest(frames, dtMs) {
    if (!active || !ctx || !canvas) return;
    const n = Math.max(0, Math.min(2000, Math.floor(Number(frames) || 0)));
    const step = Math.max(1, Math.min(64, Number(dtMs) || 16));
    let ts = lastFrameTs || performance.now();
    for (let k = 0; k < n; k++) {
      ts += step;
      drawFrame(ts, true);
    }
  };

  window.__starfieldSetHardwareProbeForTest = function __starfieldSetHardwareProbeForTest(val) {
    hardwareProbeTestOverride = typeof val === "boolean" ? val : null;
    hardwareAccelCache = null;
    if (active) {
      if (isStaticOnlyMode()) {
        cancelHyperspace();
        stopLoop();
        idlePaused = false;
        paintFromStaticCache();
      } else {
        startLoop();
      }
    }
    notifyPerfChange();
    return getPerfSummary();
  };

  window.__starfieldForceIdleForTest = function __starfieldForceIdleForTest() {
    if (!active || isStaticOnlyMode()) return false;
    enterIdlePause();
    return idlePaused;
  };

  window.__starfieldFeedFrameTimesForTest = function __starfieldFeedFrameTimesForTest(deltas) {
    if (!Array.isArray(deltas)) return getPerfSummary();
    for (let i = 0; i < deltas.length; i++) {
      if (recordFrameDelta(Number(deltas[i]))) break;
    }
    return getPerfSummary();
  };

  window.__starfieldDebugState = function __starfieldDebugState() {
    const cov = computeDebugCoverage();
    const perf = getPerfSummary();
    return {
      active,
      running,
      themeMode,
      reducedMotion: perf.reducedMotion,
      hidden: Boolean(document.hidden),
      starCount,
      dustStarCount: cov.dustCount,
      foregroundStarCount: cov.foregroundCount,
      hyperspacePending,
      hyperspaceRunning: hyperspaceUntil > performance.now(),
      hyperspaceActive: Boolean(hyperspacePending || hyperspaceUntil > performance.now()),
      hyperspaceBodyClass: Boolean(document.body && document.body.classList && document.body.classList.contains("is-hyperspace")),
      hyperspaceMs: HYPERSPACE_MS,
      ambientDprCap: AMBIENT_DPR_CAP,
      hyperspaceDprCap: HYPER_DPR_CAP,
      activeCanvasDpr: activeDpr,
      hyperspaceMaxStreaks: HYPER_MAX_STREAKS,
      hyperspaceMaxTailPx: HYPER_MAX_TAIL_PX,
      hyperspaceMaxHeadPx: HYPER_MAX_HEAD_PX,
      hyperspaceCanvasResizes,
      lastHyperspaceStreakCount,
      baseZSpeed: BASE_Z_SPEED,
      pointerKernel: "gaussian",
      pointerSigma: POINTER_SIGMA,
      pointerRadius: POINTER_RADIUS,
      pointerGlowStarCount,
      maxPointerGlow: Number(maxPointerGlow.toFixed(3)),
      hasAmbientCenterGradient: false,
      width,
      height,
      dpr,
      projection: "3d-radial",
      poolLayout: "typed-array",
      usesShadowBlur: false,
      spriteSize: SPRITE_SIZE,
      spriteCount: sprites.length,
      maxCoreRadiusPx: MAX_CORE_RADIUS_PX,
      observedMaxCoreRadiusPx: Number(observedMaxCoreRadiusPx.toFixed(3)),
      maxDrawRadiusPx: MAX_DRAW_RADIUS_PX,
      inViewDespawns,
      totalRecycles,
      lastHyperspaceStrokeCalls,
      quadrantCounts: cov.quadrants,
      outerEdgeCount: cov.outerEdgeCount,
      avgZ: cov.avgZ,
      // Pass M7p.1 3-layer zero-lag telemetry
      hardwareAccelerated: perf.hardwareAccelerated,
      motionOverride: perf.mode,
      autoDowngraded: perf.autoDowngraded,
      effectiveMode: perf.effectiveMode,
      staticReason: perf.staticReason,
      staticCacheReady: Boolean(staticCacheCanvas && !staticCacheDirty && staticCacheRebuilds > 0),
      staticCacheRebuilds,
      staticBlitCount,
      idlePaused,
      idlePauseMs: IDLE_PAUSE_MS,
      rafFrameCount,
      fpsWindowAvgMs,
      fpsSlowFrameCount,
      perfStorageKey: STARFIELD_PERF_STORAGE_KEY
    };
  };
})();
