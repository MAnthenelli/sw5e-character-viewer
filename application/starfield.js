/* ============================================================================
   Pass 6T.2 / R6S.22 / 6T.7e / 6T.7e.2 / 6T.15b / 6T.30.1: Base Theme 1 — Default / Starfield (data-theme="starfield")
   Lazy-loaded via loadLazyScript("application/starfield.js"); precached in sw.js.
   Lightweight flat typed-array 2D HTML5 <canvas> 3D radial starfield:
   - High-density layered star pool (960–2400 stars, ~1,800 at 1280x900) combining
     deep-space star dust (subtle fainter distant pinpoints) + foreground crisp
     tiny stars (<= 1.75px core radius) with restrained subtle halo using
     pre-baked 16x16 offscreen radial-gradient sprites (zero ctx.shadowBlur,
     zero hot-loop allocations)
   - Truly calm exponential z-decay deep-space drift (BASE_Z_SPEED = 0.0000015,
     no quadratic 1/z^2 near-camera rush)
   - Zero ambient center circular radial gradient painted on the canvas
   - Compact true Gaussian cursor-distance star-glow kernel (POINTER_SIGMA = 80px,
     cutoff POINTER_RADIUS = 220px, Math.exp(-distSq / (2 * POINTER_SIGMA * POINTER_SIGMA))
     modulating star alpha & subtle halo scale toward active --blue without painting any circle on the canvas)
   - Strict zero in-view despawning: stars NEVER recycle while projected inside
     the viewport bounds [0, width] x [0, height]; every trajectory exits past
     EDGE_MARGIN before recycling
   - Batched 60fps hyperspace jump streaks (4 color buckets x 2 passes <= 8
     ctx.stroke() calls/frame) on character switch
   - DPR-aware viewport resize re-normalization preserving full-edge coverage
   - Automatic pause when document.hidden; static fallback under prefers-reduced-motion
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
  const colorIdxArr = new Uint8Array(STAR_COUNT_MAX);
  const activeStreakArr = new Uint8Array(STAR_COUNT_MAX);

  let canvas = null;
  let ctx = null;
  let starCount = 0;
  let sprites = [];
  let streakCoreColors = [];
  let streakGlowColors = [];
  let rafId = 0;
  let running = false;
  let active = false;
  let themeMode = "starfield";
  let width = 0;
  let height = 0;
  let halfW = 0;
  let halfH = 0;
  let focal = 1;
  let aspectX = 0.8;
  let aspectY = 0.6;
  let dpr = 1;
  let lastFrameTs = 0;
  let pointerX = -9999;
  let pointerY = -9999;
  let pointerGlowStarCount = 0;
  let maxPointerGlow = 0;
  let hyperspaceUntil = 0;
  let accentRgb = [118, 193, 248];
  let accentKey = "";
  let listenersBound = false;
  let inViewDespawns = 0;
  let totalRecycles = 0;
  let lastHyperspaceStrokeCalls = 0;
  let observedMaxCoreRadiusPx = 0;

  const reducedMotionQuery = typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;

  function isReducedMotion() {
    return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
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

  function resizeCanvas() {
    if (!canvas) return;
    const prevAspectX = aspectX;
    const prevAspectY = aspectY;
    const hadDims = width > 0 && height > 0;

    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, window.innerWidth || document.documentElement.clientWidth || 1280);
    height = Math.max(1, window.innerHeight || document.documentElement.clientHeight || 720);
    halfW = width * 0.5;
    halfH = height * 0.5;
    focal = Math.max(1, Math.hypot(halfW, halfH));
    aspectX = halfW / focal;
    aspectY = halfH / focal;

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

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
    const dt = lastFrameTs ? Math.min(64, Math.max(0, now - lastFrameTs)) : 16;
    lastFrameTs = now;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const hyperRemaining = animate && hyperspaceUntil > now ? (hyperspaceUntil - now) / HYPERSPACE_MS : 0;
    const hyperStrength = hyperRemaining > 0 ? Math.sin(hyperRemaining * Math.PI) : 0;
    const isHyper = hyperStrength > 0.015;
    const hasPointer = !isHyper
      && pointerX >= -POINTER_RADIUS && pointerX <= width + POINTER_RADIUS
      && pointerY >= -POINTER_RADIUS && pointerY <= height + POINTER_RADIUS;
    const zRate = BASE_Z_SPEED + hyperStrength * HYPER_Z_BOOST;
    const zSpanInv = 1 / (Z_MAX - Z_DEPTH_NEAR);
    const maxDim = width > height ? width : height;

    pointerGlowStarCount = 0;
    maxPointerGlow = 0;

    if (isHyper) {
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

        const dx = sx - halfW;
        const dy = sy - halfH;
        const dist = Math.hypot(dx, dy);
        if (dist < 1) {
          activeStreakArr[i] = 0;
          continue;
        }
        const rawDepth = 1 - (zArr[i] - Z_DEPTH_NEAR) * zSpanInv;
        const depthFactor = rawDepth < 0 ? 0 : rawDepth > 1 ? 1 : rawDepth;
        const layerLenScale = layerArr[i] === 0 ? 0.62 : 1.0;
        const ux = dx / dist;
        const uy = dy / dist;
        const radialRatio = Math.min(1.25, dist / (focal * 0.42));
        const tailLen = Math.min(dist * 0.9, (40 + depthFactor * 140) * hyperStrength * layerLenScale);
        const headLen = (52 + depthFactor * maxDim * 0.42) * hyperStrength * (0.35 + 0.65 * radialRatio) * layerLenScale;
        x0Arr[i] = sx - ux * tailLen;
        y0Arr[i] = sy - uy * tailLen;
        x1Arr[i] = sx + ux * headLen;
        y1Arr[i] = sy + uy * headLen;
        colorIdxArr[i] = (layerArr[i] === 1 && depthFactor > 0.62) ? 3 : spriteIdxArr[i];
        activeStreakArr[i] = 1;
      }

      // Batched 2-pass hyperspace rendering: at most 4 color buckets x 2 passes = 8 ctx.stroke() calls
      ctx.lineCap = "butt";
      let strokeCalls = 0;

      // Pass 1: Soft outer glow
      ctx.lineWidth = 2.4;
      ctx.globalAlpha = Math.min(0.68, 0.48 * hyperStrength + 0.10);
      for (let b = 0; b < COLOR_BUCKETS; b++) {
        let count = 0;
        ctx.beginPath();
        for (let i = 0; i < starCount; i++) {
          if (activeStreakArr[i] && colorIdxArr[i] === b) {
            ctx.moveTo(x0Arr[i], y0Arr[i]);
            ctx.lineTo(x1Arr[i], y1Arr[i]);
            count++;
          }
        }
        if (count > 0) {
          ctx.strokeStyle = streakGlowColors[b];
          ctx.stroke();
          strokeCalls++;
        }
      }

      // Pass 2: Crisp bright core
      ctx.lineWidth = 1.05;
      ctx.globalAlpha = Math.min(0.95, 0.78 * hyperStrength + 0.16);
      for (let b = 0; b < COLOR_BUCKETS; b++) {
        let count = 0;
        ctx.beginPath();
        for (let i = 0; i < starCount; i++) {
          if (activeStreakArr[i] && colorIdxArr[i] === b) {
            ctx.moveTo(x0Arr[i], y0Arr[i]);
            ctx.lineTo(x1Arr[i], y1Arr[i]);
            count++;
          }
        }
        if (count > 0) {
          ctx.strokeStyle = streakCoreColors[b];
          ctx.stroke();
          strokeCalls++;
        }
      }

      lastHyperspaceStrokeCalls = strokeCalls;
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

  function loop(now) {
    if (!running || !active || document.hidden || isReducedMotion()) {
      running = false;
      rafId = 0;
      return;
    }
    drawFrame(now, true);
    rafId = requestAnimationFrame(loop);
  }

  function startLoop() {
    if (!active || document.hidden) return;
    refreshAccentRgb();
    if (isReducedMotion()) {
      hyperspaceUntil = 0;
      stopLoop();
      drawFrame(performance.now(), false);
      return;
    }
    if (running) return;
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
    if (!active || isReducedMotion()) return;
    pointerX = ev.clientX;
    pointerY = ev.clientY;
  }

  function onPointerLeave() {
    pointerX = -9999;
    pointerY = -9999;
  }

  function onVisibilityChange() {
    if (!active) return;
    if (document.hidden) stopLoop();
    else startLoop();
  }

  function onResize() {
    if (!active) return;
    resizeCanvas();
    if (isReducedMotion()) drawFrame(performance.now(), false);
  }

  function onReducedMotionChange() {
    if (!active) return;
    if (isReducedMotion()) {
      hyperspaceUntil = 0;
      pointerX = -9999;
      pointerY = -9999;
      stopLoop();
      drawFrame(performance.now(), false);
    } else {
      startLoop();
    }
  }

  function bindListeners() {
    if (listenersBound) return;
    listenersBound = true;
    window.addEventListener("pointermove", onPointerMove, { passive: true });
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

  window.syncStarfieldTheme = function syncStarfieldTheme(shouldBeActive, opts) {
    active = Boolean(shouldBeActive);
    if (opts && typeof opts.theme === "string" && opts.theme) {
      themeMode = opts.theme;
    } else if (active) {
      themeMode = document.documentElement.getAttribute("data-theme") || "starfield";
    }
    if (!active) {
      hyperspaceUntil = 0;
      stopLoop();
      return;
    }
    ensureCanvas();
    bindListeners();
    refreshAccentRgb();
    resizeCanvas();
    startLoop();
  };

  window.triggerStarfieldHyperspace = function triggerStarfieldHyperspace() {
    if (!active || isReducedMotion() || document.hidden) return;
    hyperspaceUntil = performance.now() + HYPERSPACE_MS;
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

  window.__starfieldDebugState = function __starfieldDebugState() {
    const cov = computeDebugCoverage();
    return {
      active,
      running,
      themeMode,
      reducedMotion: isReducedMotion(),
      hidden: Boolean(document.hidden),
      starCount,
      dustStarCount: cov.dustCount,
      foregroundStarCount: cov.foregroundCount,
      hyperspaceActive: hyperspaceUntil > performance.now(),
      hyperspaceMs: HYPERSPACE_MS,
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
      avgZ: cov.avgZ
    };
  };
})();
