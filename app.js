(() => {
  "use strict";

  // =========================================================================
  // 1. EDITABLE COLOR CONFIG (`THEME`) & CSS CUSTOM PROPERTY SYNC
  //    Every color in the aquarium and UI lives here for rapid tuning.
  // =========================================================================
  const THEME = {
    // Deep Ocean Water (HSL Base — midnight navy-violet in Work, +10% L in Rest)
    waterWorkTop: { h: 245, s: 58, l: 8 },
    waterWorkBottom: { h: 252, s: 52, l: 12 },
    waterRestLightnessBoost: 10,

    // Submerged LED Clock (No Box, No Border)
    ledWorkCore: "#FF2A42",
    ledWorkRadiate: "rgba(255, 30, 58, 0.52)",
    ledWorkRadiateOuter: "rgba(255, 24, 58, 0.24)",
    ledRestCore: "#8BE2FF",
    ledRestRadiate: "rgba(110, 210, 255, 0.52)",
    ledRestRadiateOuter: "rgba(85, 195, 255, 0.24)",
    ledOffSegment: "rgba(130, 165, 225, 0.05)",

    // Sovereign ("Evey") — Crimson-Rose Bioluminescence
    eveyBellFill: "rgba(255, 58, 122, 0.24)",
    eveyBellRimFill: "rgba(255, 168, 206, 0.30)",
    eveyHalo: "rgba(255, 48, 108, 0.16)",
    eveyCoreInner: "#FFD6E8",
    eveyCoreOuter: "#FF3B6B",
    eveySpeckleBright: "#FFD6E8",
    eveySpeckleMid: "#FF3B6B",
    eveyRibStroke: "rgba(255, 120, 168, 0.22)",
    eveyRimStroke: "#FF2A4B",
    eveyRimTip: "#FFE3F0",
    eveyOralMembrane: "rgba(255, 48, 105, 0.26)",
    eveyOralEdge: "#FF2A4B",
    eveyOralTip: "#FFE3F0",
    eveyTentacle: "rgba(255, 160, 200, 0.44)",
    eveyPulseRing: "rgba(255, 90, 145, 0.22)",

    // 4 Companion Jellyfish — Ice-Blue Bioluminescence (matching ref.jpg)
    compBellFill: "rgba(120, 205, 255, 0.24)",
    compBellRimFill: "rgba(205, 238, 255, 0.32)",
    compHalo: "rgba(90, 185, 255, 0.15)",
    compCoreInner: "#E6F7FF",
    compCoreOuter: "#7ACFFF",
    compSpeckleBright: "#E6F7FF",
    compSpeckleMid: "#7ACFFF",
    compRibStroke: "rgba(165, 225, 255, 0.24)",
    compRimStroke: "#9BE0FF",
    compRimTip: "#EBF9FF",
    compOralMembrane: "rgba(80, 175, 255, 0.26)",
    compOralEdge: "#D8F4FF",
    compTentacle: "rgba(150, 220, 255, 0.42)",
    // Subtle per-companion hue shifts around ice blue so each bell feels alive
    compHueOffsets: [-8, 0, 7, -3],

    // Bioluminescent Bokeh Dots (barely noticeable in Work, luminous in Rest; blue/ice-blue ONLY)
    restDotColors: ["#3A8BFF", "#68B8FF", "#A8DCFF", "#1E66E6"],
    workDotsOpacity: 0.08,

    // Right-Click Shining Blue Star Bait
    starCore: "#E8F8FF",
    starRays: "#5CC4FF",
    starHalo: "rgba(65, 170, 255, 0.32)",

    // Realistic Dark-Water Refraction Ripple (no neon rings)
    rippleDarkTrough: "rgba(2, 4, 14, 0.52)",
    rippleSpecularCrest: "rgba(155, 215, 255, 0.14)",

    // Underwater Atmosphere Overlay
    lightShaftWorkAlpha: 0.035,
    lightShaftRestAlpha: 0.06,
    lightShaftMinFactor: 0.16,
    vignetteEdge: "rgba(3, 5, 16, 0.36)",

    // Toolbar & Debug Overlay
    toolbarBg: "rgba(8, 12, 28, 0.72)",
    toolbarBorder: "rgba(130, 165, 225, 0.24)",
    toolbarText: "#D6E6FF",
    toolbarMuted: "#8AA6D6",
    debugWall: "rgba(139, 226, 255, 0.38)",
    debugClockSdf: "rgba(255, 102, 138, 0.85)",
    debugClockMargin: "rgba(255, 102, 138, 0.32)",
    debugFollow: "rgba(139, 226, 255, 0.26)",
    debugHeading: "#8BE2FF",
    debugVelocity: "#FF6B92",
  };

  function syncBaseThemeToCss() {
    const root = document.documentElement.style;
    root.setProperty("--led-off", THEME.ledOffSegment);
    root.setProperty("--toolbar-bg", THEME.toolbarBg);
    root.setProperty("--toolbar-border", THEME.toolbarBorder);
    root.setProperty("--toolbar-text", THEME.toolbarText);
    root.setProperty("--toolbar-muted", THEME.toolbarMuted);
    root.setProperty("--accent-ice", THEME.ledRestCore);
  }

  // =========================================================================
  // 2. PHYSICS CONSTANTS & PURE MATH UTILITIES (`MATH.md` v4)
  // =========================================================================
  const PHYSICS = {
    FIXED_DT: 1 / 60,
    MAX_FRAME_DT: 0.05,
    TAU_P: 0.30,
    K_THRUST: 140,
    DEFAULT_DRAG: 0.04,
    GRAVITY: 12,
    WALL_MARGIN: 80,
    CLOCK_MARGIN: 42,
    CLOCK_BX: 128,         // 256 x 84 px tight floating-clock SDF
    CLOCK_BY: 42,
    CLOCK_RC: 14,
    CLOCK_Y_OFFSET: -16,   // Centered at (W/2, H/2 - 16)
    NODE_CLOCK_CLEARANCE: 4,
    SEP_MULT: 1.85,
    D_FOLLOW: 340,
    W_WALL: 2.2,
    W_CLOCK: 2.5,
    W_SEP: 1.3,
    W_FOLLOW: 0.25,
    W_STAR: 1.6,
    K_TURN: 2.1,
    WANDER_AMP: 0.32,
    WANDER_OMEGA: 0.37,
    VERLET_DAMPING: 0.94,
    VERLET_PASSES: 4,
    SWAY_TENTACLE: 20,
    GRAV_TENTACLE: 35,
    SWAY_ORAL_ARM: 34,
    GRAV_ORAL_ARM: 26,
    RIPPLE_C0: 16 / (3 * Math.sqrt(3)), // ~3.0792014
    CLICK_I_MAX: 165,
    CLICK_R0: 90,
    CLOCK_I_MAX: 80,
    CLOCK_R0: 135,
  };

  function mod1(x) {
    return ((x % 1) + 1) % 1;
  }

  function hexToRgb(hex) {
    const clean = hex.replace("#", "").trim();
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16),
    };
  }

  function hslToRgbaString(h, s, l, a = 1) {
    return `hsla(${h.toFixed(1)}, ${s.toFixed(1)}%, ${l.toFixed(1)}%, ${a.toFixed(3)})`;
  }

  function contractionAndRate(phase, freq) {
    const tau = mod1(phase);
    const tp = PHYSICS.TAU_P;
    if (tau < tp) {
      const angle = Math.PI * (tau / tp);
      return {
        c: 0.5 * (1 - Math.cos(angle)),
        dcDt: freq * (Math.PI / (2 * tp)) * Math.sin(angle),
      };
    }
    const span = 1 - tp;
    const angle = Math.PI * ((tau - tp) / span);
    return {
      c: 0.5 * (1 + Math.cos(angle)),
      dcDt: -freq * (Math.PI / (2 * span)) * Math.sin(angle),
    };
  }

  function shortestAngleDelta(current, target) {
    const diff = target - current;
    return Math.atan2(Math.sin(diff), Math.cos(diff));
  }

  function evalCubicBezier(p0x, p0y, p1x, p1y, p2x, p2y, p3x, p3y, t) {
    const u = 1 - t;
    const uu = u * u;
    const tt = t * t;
    const b0 = uu * u;
    const b1 = 3 * uu * t;
    const b2 = 3 * u * tt;
    const b3 = tt * t;
    return {
      x: b0 * p0x + b1 * p1x + b2 * p2x + b3 * p3x,
      y: b0 * p0y + b1 * p1y + b2 * p2y + b3 * p3y,
    };
  }

  /**
   * Tight rounded-rectangle SDF and outward unit normal for the borderless
   * floating `MM:SS` digits at (W/2, H/2 - 16), size 256 x 84 px (`MATH.md` Sec 3).
   */
  function clockSdfAndNormal(x, y, viewW, viewH) {
    const xc = viewW * 0.5;
    const yc = viewH * 0.5 + PHYSICS.CLOCK_Y_OFFSET;
    const bx = PHYSICS.CLOCK_BX;
    const by = PHYSICS.CLOCK_BY;
    const rc = PHYSICS.CLOCK_RC;

    const dx = x - xc;
    const dy = y - yc;
    const qx = Math.abs(dx) - (bx - rc);
    const qy = Math.abs(dy) - (by - rc);

    const ox = Math.max(qx, 0);
    const oy = Math.max(qy, 0);
    const outLen = Math.hypot(ox, oy);
    const d = outLen + Math.min(Math.max(qx, qy), 0) - rc;

    let nx = 0;
    let ny = -1;
    if (qx > 0 || qy > 0) {
      const sx = dx >= 0 ? 1 : -1;
      const sy = dy >= 0 ? 1 : -1;
      if (outLen > 1e-6) {
        nx = (sx * ox) / outLen;
        ny = (sy * oy) / outLen;
      }
    } else {
      if (qx > qy) {
        nx = dx >= 0 ? 1 : -1;
        ny = 0;
      } else {
        nx = 0;
        ny = dy > 0 ? 1 : -1;
      }
    }
    return { d, nx, ny };
  }

  // =========================================================================
  // 3. FIXED-SLOT 7-SEGMENT VECTOR LED CLOCK (`SPEC.md` Section 4)
  // =========================================================================
  const SVG_NS = "http://www.w3.org/2000/svg";
  const DIGIT_SEGMENTS = {
    0: [1, 1, 1, 1, 1, 1, 0],
    1: [0, 1, 1, 0, 0, 0, 0],
    2: [1, 1, 0, 1, 1, 0, 1],
    3: [1, 1, 1, 1, 0, 0, 1],
    4: [0, 1, 1, 0, 0, 1, 1],
    5: [1, 0, 1, 1, 0, 1, 1],
    6: [1, 0, 1, 1, 1, 1, 1],
    7: [1, 1, 1, 0, 0, 0, 0],
    8: [1, 1, 1, 1, 1, 1, 1],
    9: [1, 1, 1, 1, 0, 1, 1],
  };

  const SEGMENT_POLYGONS = [
    "7,2 37,2 33,7 11,7",                   // a: top
    "38,4 42,8 42,28 38,31 35,28 35,8",     // b: top-right
    "38,33 42,36 42,56 38,60 35,56 35,36",  // c: bottom-right
    "11,57 33,57 37,62 7,62",               // d: bottom
    "6,33 9,36 9,56 6,60 2,56 2,36",        // e: bottom-left
    "6,4 9,8 9,28 6,31 2,28 2,8",           // f: top-left
    "9,29 35,29 38,32 35,35 9,35 6,32",     // g: middle
  ];

  const ledSvg = document.getElementById("led-display");
  const ledDigitElements = [];
  const ledColonDots = [];

  function buildSevenSegmentDisplay() {
    ledSvg.innerHTML = "";
    const slotX = [4, 56, 144, 196]; // Fixed non-shifting slots for M1, M2, S1, S2
    for (let slot = 0; slot < 4; slot++) {
      const g = document.createElementNS(SVG_NS, "g");
      g.setAttribute("transform", `translate(${slotX[slot]}, 0)`);
      const segEls = [];
      for (let s = 0; s < 7; s++) {
        const poly = document.createElementNS(SVG_NS, "polygon");
        poly.setAttribute("points", SEGMENT_POLYGONS[s]);
        poly.setAttribute("class", "led-seg");
        g.appendChild(poly);
        segEls.push(poly);
      }
      ledSvg.appendChild(g);
      ledDigitElements.push(segEls);
    }

    for (const cy of [21, 43]) {
      const dot = document.createElementNS(SVG_NS, "circle");
      dot.setAttribute("cx", "122");
      dot.setAttribute("cy", String(cy));
      dot.setAttribute("r", "3.5");
      dot.setAttribute("class", "led-dot");
      ledSvg.appendChild(dot);
      ledColonDots.push(dot);
    }
  }

  let lastRenderedMMSS = "";
  function renderLedDigits(totalSecondsCeil, isRunning, nowMs) {
    const clamped = Math.max(0, Math.min(99 * 60 + 59, Math.floor(totalSecondsCeil)));
    const mins = Math.floor(clamped / 60);
    const secs = clamped % 60;
    const digits = [
      Math.floor(mins / 10),
      mins % 10,
      Math.floor(secs / 10),
      secs % 10,
    ];
    const key = digits.join("");
    if (key !== lastRenderedMMSS) {
      lastRenderedMMSS = key;
      for (let i = 0; i < 4; i++) {
        const mask = DIGIT_SEGMENTS[digits[i]];
        const segs = ledDigitElements[i];
        for (let s = 0; s < 7; s++) {
          segs[s].classList.toggle("on", mask[s] === 1);
        }
      }
    }
    const dim = isRunning && Math.floor(nowMs / 500) % 2 === 1;
    for (const dot of ledColonDots) {
      dot.classList.toggle("dim", dim);
    }
  }

  // =========================================================================
  // 4. SIMULATION STATE & SCENE ENTITIES
  // =========================================================================
  const canvas = document.getElementById("aquarium-canvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const clockModeLabelEl = document.getElementById("clock-mode-label");
  const clockToggleBtn = document.getElementById("clock-toggle-btn");
  const toolbarEl = document.getElementById("top-toolbar");

  let viewW = window.innerWidth;
  let viewH = window.innerHeight;
  let dpr = window.devicePixelRatio || 1;

  const pomodoro = {
    mode: "work",            // "work" | "rest"
    workMinutes: 25,
    restMinutes: 5,
    running: false,
    remainingMs: 25 * 60 * 1000,
    endTimestamp: 0,
    restWaterBlend: 0,       // Smoothly tracks 0 (Work) -> 1 (Rest)
    restDotsOpacity: THEME.workDotsOpacity, // Ultra-dim during Work, smoothly fades up to 1.0 in Rest
  };

  const controls = {
    pulseSpeed: 1.0,
    waterDrag: PHYSICS.DEFAULT_DRAG,
    debugOverlay: false,
  };

  const pointer = {
    starActive: false,
    x: 0,
    y: 0,
  };

  let simTime = 0;
  let accumulator = 0;
  let lastFrameTs = performance.now();
  let smoothedFps = 60;

  const ripples = [];
  const pulseRings = [];
  let restDots = [];
  let jellies = [];

  function resizeCanvas() {
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(viewW * dpr));
    canvas.height = Math.max(1, Math.round(viewH * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // -------------------------------------------------------------------------
  // 55 Rest-Only Blue / Ice-Blue Bokeh Dots (`SPEC.md` Section 5)
  // -------------------------------------------------------------------------
  function spawnRestDots() {
    const palette = THEME.restDotColors.map(hexToRgb);
    restDots = [];
    for (let i = 0; i < 55; i++) {
      const rgb = palette[i % palette.length];
      const depth = Math.random(); // 0 = distant soft bokeh, 1 = crisp foreground speck
      restDots.push({
        x: Math.random() * viewW,
        y: Math.random() * viewH,
        vx: 0,
        vy: -(6 + depth * 11),
        baseVy: -(6 + depth * 11),
        radius: 1.5 + Math.pow(Math.random(), 1.35) * 4.5, // 1.5 .. 6.0 px
        depth,
        rgb,
        swayPhase: Math.random() * Math.PI * 2,
        swayFreq: 0.4 + Math.random() * 0.6,
        swayAmp: 6 + Math.random() * 14,
        twinklePhase: Math.random() * Math.PI * 2,
      });
    }
  }

  // -------------------------------------------------------------------------
  // Pre-generated Bell Speckles (38 per bell in normalized local space)
  // Denser near the crown, sparser toward the scalloped rim (ref.jpg).
  // -------------------------------------------------------------------------
  function generateBellSpeckles(count = 38) {
    const speckles = [];
    for (let i = 0; i < count; i++) {
      // Bias radial elevation `v` toward upper crown [0.22..0.95]
      const uRand = Math.random();
      const v = 0.20 + Math.pow(uRand, 0.58) * 0.76; // 0 = rim, 1 = apex
      // Available half-width inside dome narrows cleanly near apex
      const maxHoriz = Math.sqrt(Math.max(0.02, 1 - Math.pow((v - 0.12) / 0.90, 2)));
      const u = (Math.random() * 2 - 1) * maxHoriz * 0.92;
      speckles.push({
        u,
        v,
        size: 0.75 + Math.random() * 1.35,
        bright: Math.random() > 0.35,
        twinklePhase: Math.random() * Math.PI * 2,
      });
    }
    return speckles;
  }

  // -------------------------------------------------------------------------
  // Verlet Chains (Outer Hair-Like Tentacles & Ruffled Central Oral Arms)
  // -------------------------------------------------------------------------
  function createVerletChain(rootX, rootY, ux, uy, nodeCount, restLen, rimOffset, isOralArm, baseHalfW, rufflePhase) {
    const nodes = [];
    const prev = [];
    for (let m = 0; m < nodeCount; m++) {
      const nx = rootX - ux * (m * restLen);
      const ny = rootY - uy * (m * restLen);
      nodes.push({ x: nx, y: ny });
      prev.push({ x: nx, y: ny });
    }
    return {
      nodes,
      prev,
      restLen,
      rimOffset,
      isOralArm,
      baseHalfW,
      rufflePhase,
    };
  }

  function computeChainAnchor(jelly, rimOffset, isOralArm) {
    const halfW = jelly.baseRadius * (1 - 0.30 * jelly.contraction);
    const ux = Math.cos(jelly.theta);
    const uy = Math.sin(jelly.theta);
    const nx = -uy;
    const ny = ux;
    const spread = isOralArm ? 0.30 : 0.84;
    const backOffset = isOralArm
      ? 0.08 * jelly.baseRadius * (1 + 0.14 * jelly.contraction)
      : 0.24 * jelly.baseRadius * (1 + 0.18 * jelly.contraction);

    let ax = jelly.x + nx * (spread * rimOffset * halfW) - ux * backOffset;
    let ay = jelly.y + ny * (spread * rimOffset * halfW) - uy * backOffset;

    const sdf = clockSdfAndNormal(ax, ay, viewW, viewH);
    if (sdf.d < PHYSICS.NODE_CLOCK_CLEARANCE) {
      ax += (PHYSICS.NODE_CLOCK_CLEARANCE - sdf.d) * sdf.nx;
      ay += (PHYSICS.NODE_CLOCK_CLEARANCE - sdf.d) * sdf.ny;
    }
    return { x: ax, y: ay };
  }

  function pickRandomCompanionPosition(r0, placed) {
    const padX = Math.max(r0 + 36, viewW * 0.08);
    const padY = Math.max(r0 + 36, viewH * 0.10);
    const minClockDist = r0 + 32;

    for (let attempt = 0; attempt < 80; attempt++) {
      const rx = padX + Math.random() * Math.max(10, viewW - padX * 2);
      const ry = padY + Math.random() * Math.max(10, viewH - padY * 2);

      // Keep clear of the floating clock SDF
      if (clockSdfAndNormal(rx, ry, viewW, viewH).d < minClockDist) continue;

      // Keep comfortable spacing from already-placed jellyfish
      let overlaps = false;
      for (const other of placed) {
        const minSep = 1.75 * (r0 + other.r0);
        if (Math.hypot(rx - other.x, ry - other.y) < minSep) {
          overlaps = true;
          break;
        }
      }
      if (!overlaps) return { x: rx, y: ry };
    }

    // Safe fallback if viewport is very small
    let fx = padX + Math.random() * Math.max(10, viewW - padX * 2);
    let fy = padY + Math.random() * Math.max(10, viewH - padY * 2);
    const sdf = clockSdfAndNormal(fx, fy, viewW, viewH);
    if (sdf.d < minClockDist) {
      fx += (minClockDist - sdf.d) * sdf.nx;
      fy += (minClockDist - sdf.d) * sdf.ny;
    }
    return {
      x: Math.max(r0 + 18, Math.min(viewW - r0 - 18, fx)),
      y: Math.max(r0 + 18, Math.min(viewH - r0 - 18, fy)),
    };
  }

  function spawnPopulation() {
    const eveySpec = {
      kind: "sovereign",
      x: viewW * 0.50,
      y: Math.min(viewH * 0.20, viewH * 0.5 + PHYSICS.CLOCK_Y_OFFSET - PHYSICS.CLOCK_BY - 66),
      r0: 48,
      phi0: 0.00,
      freq: 0.48,
      theta: -Math.PI * 0.5 - 0.16,
      compIdx: -1,
    };

    const placed = [{ x: eveySpec.x, y: eveySpec.y, r0: eveySpec.r0 }];
    const companionPresets = [
      { r0: 31, phi0: 0.20, freq: 0.55, compIdx: 0 },
      { r0: 28, phi0: 0.42, freq: 0.61, compIdx: 1 },
      { r0: 33, phi0: 0.65, freq: 0.52, compIdx: 2 },
      { r0: 29, phi0: 0.85, freq: 0.58, compIdx: 3 },
    ];

    const specs = [eveySpec];
    for (const cp of companionPresets) {
      const pos = pickRandomCompanionPosition(cp.r0, placed);
      placed.push({ x: pos.x, y: pos.y, r0: cp.r0 });
      specs.push({
        kind: "companion",
        x: pos.x,
        y: pos.y,
        r0: cp.r0,
        phi0: cp.phi0,
        freq: cp.freq,
        theta: Math.random() * Math.PI * 2,
        compIdx: cp.compIdx,
      });
    }

    jellies = specs.map((sp, idx) => {
      const { c } = contractionAndRate(sp.phi0, sp.freq);
      let sx = Math.max(sp.r0 + 18, Math.min(viewW - sp.r0 - 18, sp.x));
      let sy = Math.max(sp.r0 + 18, Math.min(viewH - sp.r0 - 18, sp.y));
      const sdf = clockSdfAndNormal(sx, sy, viewW, viewH);
      if (sdf.d < sp.r0 + 16) {
        sx += (sp.r0 + 16 - sdf.d) * sdf.nx;
        sy += (sp.r0 + 16 - sdf.d) * sdf.ny;
      }

      const jelly = {
        id: idx,
        kind: sp.kind,
        compIdx: sp.compIdx,
        x: sx,
        y: sy,
        vx: 0,
        vy: 0,
        theta: sp.theta,
        baseRadius: sp.r0,
        freq: sp.freq,
        phase: sp.phi0,
        contraction: c,
        wanderPhase: idx * 1.97 + 0.4,
        speckles: generateBellSpeckles(38),
        oralArms: [],
        tentacles: [],
      };

      const ux = Math.cos(jelly.theta);
      const uy = Math.sin(jelly.theta);

      if (sp.kind === "sovereign") {
        // Evey: 4 ruffled oral arms (14 nodes, L = 11.5, w_0 = 11) + 14 hair-like tentacles (15 nodes, L = 10.5)
        const numArms = 4;
        for (let k = 0; k < numArms; k++) {
          const sk = (2 * k) / (numArms - 1) - 1;
          const anchor = computeChainAnchor(jelly, sk, true);
          jelly.oralArms.push(
            createVerletChain(anchor.x, anchor.y, ux, uy, 14, 11.5, sk, true, 11.0, k * 1.55)
          );
        }
        const numTent = 14;
        for (let k = 0; k < numTent; k++) {
          const sk = (2 * k) / (numTent - 1) - 1;
          const anchor = computeChainAnchor(jelly, sk, false);
          jelly.tentacles.push(
            createVerletChain(anchor.x, anchor.y, ux, uy, 15, 10.5, sk, false, 0, k * 0.7)
          );
        }
      } else {
        // Companions: 3 ruffled oral arms (12 nodes, L = 8.5, w_0 = 7.5) + 10 hair-like tentacles (13 nodes, L = 8.0)
        const numArms = 3;
        for (let k = 0; k < numArms; k++) {
          const sk = (2 * k) / (numArms - 1) - 1;
          const anchor = computeChainAnchor(jelly, sk, true);
          jelly.oralArms.push(
            createVerletChain(anchor.x, anchor.y, ux, uy, 12, 8.5, sk, true, 7.5, k * 2.05 + idx)
          );
        }
        const numTent = 10;
        for (let k = 0; k < numTent; k++) {
          const sk = (2 * k) / (numTent - 1) - 1;
          const anchor = computeChainAnchor(jelly, sk, false);
          jelly.tentacles.push(
            createVerletChain(anchor.x, anchor.y, ux, uy, 13, 8.0, sk, false, 0, k * 0.9)
          );
        }
      }

      return jelly;
    });
  }

  // -------------------------------------------------------------------------
  // Realistic Dark-Water Ripple Impulse (`MATH.md` Section 5 & `SPEC.md` Sec 6)
  // -------------------------------------------------------------------------
  function emitWaterRipple(srcX, srcY, iMax, r0, isClockRipple = false) {
    const r0Cubed = r0 * r0 * r0;
    const r0Sq = r0 * r0;

    for (const jelly of jellies) {
      const dx = jelly.x - srcX;
      const dy = jelly.y - srcY;
      const distSq = dx * dx + dy * dy;
      const denom = (distSq + r0Sq) * (distSq + r0Sq);
      const factor = iMax * ((PHYSICS.RIPPLE_C0 * r0Cubed) / denom);
      const dvx = dx * factor;
      const dvy = dy * factor;

      jelly.vx += dvx;
      jelly.vy += dvy;

      const shiftX = 0.35 * dvx * PHYSICS.FIXED_DT;
      const shiftY = 0.35 * dvy * PHYSICS.FIXED_DT;
      for (const chain of jelly.oralArms) {
        for (let m = 1; m < chain.prev.length; m++) {
          chain.prev[m].x -= shiftX;
          chain.prev[m].y -= shiftY;
        }
      }
      for (const chain of jelly.tentacles) {
        for (let m = 1; m < chain.prev.length; m++) {
          chain.prev[m].x -= shiftX;
          chain.prev[m].y -= shiftY;
        }
      }
    }

    // Primary & subtle trailing secondary dark-water refraction wave rings
    ripples.push({
      x: srcX,
      y: srcY,
      radius: isClockRipple ? 16 : 6,
      maxRadius: isClockRipple ? 240 : 190,
      speed: isClockRipple ? 155 : 185,
      troughWidth: isClockRipple ? 6.8 : 6.0,
      strength: isClockRipple ? 0.88 : 1.0,
    });
    ripples.push({
      x: srcX,
      y: srcY,
      radius: isClockRipple ? 5 : 1,
      maxRadius: isClockRipple ? 185 : 140,
      speed: isClockRipple ? 120 : 140,
      troughWidth: 3.6,
      strength: 0.55,
    });
  }

  // =========================================================================
  // 5. FIXED-TIMESTEP PHYSICS STEP (`MATH.md` v4)
  // =========================================================================
  function stepVerletChain(chain, pinPos, wanderPhase, dt) {
    const nodes = chain.nodes;
    const prev = chain.prev;
    const dtSq = dt * dt;
    const swayAmp = chain.isOralArm ? PHYSICS.SWAY_ORAL_ARM : PHYSICS.SWAY_TENTACLE;
    const gravY = chain.isOralArm ? PHYSICS.GRAV_ORAL_ARM : PHYSICS.GRAV_TENTACLE;

    nodes[0].x = pinPos.x;
    nodes[0].y = pinPos.y;
    prev[0].x = pinPos.x;
    prev[0].y = pinPos.y;

    for (let m = 1; m < nodes.length; m++) {
      const curX = nodes[m].x;
      const curY = nodes[m].y;
      const vx = (curX - prev[m].x) * PHYSICS.VERLET_DAMPING;
      const vy = (curY - prev[m].y) * PHYSICS.VERLET_DAMPING;

      const ax = swayAmp * Math.sin(2.4 * simTime + 0.55 * m + wanderPhase + chain.rufflePhase * 0.35);
      const ay = gravY;

      prev[m].x = curX;
      prev[m].y = curY;
      nodes[m].x = curX + vx + ax * dtSq;
      nodes[m].y = curY + vy + ay * dtSq;
    }

    const restLen = chain.restLen;
    for (let pass = 0; pass < PHYSICS.VERLET_PASSES; pass++) {
      for (let m = 1; m < nodes.length; m++) {
        const pA = nodes[m - 1];
        const pB = nodes[m];
        const dx = pB.x - pA.x;
        const dy = pB.y - pA.y;
        const dist = Math.hypot(dx, dy);

        if (dist > 1e-6) {
          const diff = (dist - restLen) / dist;
          const corrX = dx * diff;
          const corrY = dy * diff;
          if (m === 1) {
            pB.x -= corrX;
            pB.y -= corrY;
          } else {
            pA.x += corrX * 0.5;
            pA.y += corrY * 0.5;
            pB.x -= corrX * 0.5;
            pB.y -= corrY * 0.5;
          }
        }

        // Hard surface projection against tight floating clock SDF (clearance = 4 px)
        const sdf = clockSdfAndNormal(pB.x, pB.y, viewW, viewH);
        if (sdf.d < PHYSICS.NODE_CLOCK_CLEARANCE) {
          const push = PHYSICS.NODE_CLOCK_CLEARANCE - sdf.d;
          pB.x += push * sdf.nx;
          pB.y += push * sdf.ny;
        }
      }
    }
  }

  function stepPhysics(dt) {
    simTime += dt;

    const snapshot = jellies.map((j) => ({ x: j.x, y: j.y, r0: j.baseRadius }));
    const eveyPos = snapshot[0];

    let starValid = false;
    if (pointer.starActive) {
      const sdf = clockSdfAndNormal(pointer.x, pointer.y, viewW, viewH);
      starValid = sdf.d > 0;
    }

    for (let i = 0; i < jellies.length; i++) {
      const jelly = jellies[i];
      const r0 = jelly.baseRadius;

      // 1. Outer tank glass avoidance (margin M = 80 px)
      let rWallX = 0;
      let rWallY = 0;
      if (jelly.x < PHYSICS.WALL_MARGIN) {
        rWallX += (PHYSICS.WALL_MARGIN - jelly.x) / PHYSICS.WALL_MARGIN;
      } else if (jelly.x > viewW - PHYSICS.WALL_MARGIN) {
        rWallX -= (jelly.x - (viewW - PHYSICS.WALL_MARGIN)) / PHYSICS.WALL_MARGIN;
      }
      if (jelly.y < PHYSICS.WALL_MARGIN) {
        rWallY += (PHYSICS.WALL_MARGIN - jelly.y) / PHYSICS.WALL_MARGIN;
      } else if (jelly.y > viewH - PHYSICS.WALL_MARGIN) {
        rWallY -= (jelly.y - (viewH - PHYSICS.WALL_MARGIN)) / PHYSICS.WALL_MARGIN;
      }

      // 2. Tight floating-clock soft avoidance (M_clock = 42 px outside R_0)
      const clockSdf = clockSdfAndNormal(jelly.x, jelly.y, viewW, viewH);
      let rClockX = 0;
      let rClockY = 0;
      const softLimit = r0 + PHYSICS.CLOCK_MARGIN;
      if (clockSdf.d < softLimit) {
        const strength = (softLimit - clockSdf.d) / PHYSICS.CLOCK_MARGIN;
        rClockX = strength * clockSdf.nx;
        rClockY = strength * clockSdf.ny;
      }

      // 3. Radius-scaled pairwise separation: d_sep = 1.85 * (R_0i + R_0j)
      let rSepX = 0;
      let rSepY = 0;
      for (let j = 0; j < snapshot.length; j++) {
        if (j === i) continue;
        const dx = jelly.x - snapshot[j].x;
        const dy = jelly.y - snapshot[j].y;
        const d = Math.hypot(dx, dy);
        const dSep = PHYSICS.SEP_MULT * (r0 + snapshot[j].r0);
        if (d < dSep && d > 1e-4) {
          const weight = (dSep - d) / (dSep * d);
          rSepX += dx * weight;
          rSepY += dy * weight;
        }
      }

      // 4. Wide, gentle Evey influence (d_follow = 340 px, w_follow = 0.25)
      let rFollowX = 0;
      let rFollowY = 0;
      if (i > 0) {
        const dx = eveyPos.x - jelly.x;
        const dy = eveyPos.y - jelly.y;
        const d = Math.hypot(dx, dy);
        if (d > PHYSICS.D_FOLLOW) {
          const strength = Math.min(1, (d - PHYSICS.D_FOLLOW) / 240);
          rFollowX = (dx / d) * strength;
          rFollowY = (dy / d) * strength;
        }
      }

      // 5. Right-click shining blue star bait steering
      let rStarX = 0;
      let rStarY = 0;
      if (starValid) {
        const dx = pointer.x - jelly.x;
        const dy = pointer.y - jelly.y;
        const dL = Math.hypot(dx, dy);
        const stopDist = r0 + 28;
        if (dL > stopDist) {
          const strength = Math.min(1, (dL - stopDist) / 150);
          rStarX = (dx / dL) * strength;
          rStarY = (dy / dL) * strength;
        }
      }

      // 6. Combined turn rate
      const sx =
        PHYSICS.W_WALL * rWallX +
        PHYSICS.W_CLOCK * rClockX +
        PHYSICS.W_SEP * rSepX +
        PHYSICS.W_FOLLOW * rFollowX +
        PHYSICS.W_STAR * rStarX;
      const sy =
        PHYSICS.W_WALL * rWallY +
        PHYSICS.W_CLOCK * rClockY +
        PHYSICS.W_SEP * rSepY +
        PHYSICS.W_FOLLOW * rFollowY +
        PHYSICS.W_STAR * rStarY;
      const sMag = Math.hypot(sx, sy);

      let turnRate = 0;
      if (sMag > 1e-4) {
        const targetTheta = Math.atan2(sy, sx);
        const dTheta = shortestAngleDelta(jelly.theta, targetTheta);
        turnRate = PHYSICS.K_TURN * Math.min(1, sMag) * dTheta;
      }
      const wanderRate =
        PHYSICS.WANDER_AMP * Math.sin(PHYSICS.WANDER_OMEGA * simTime + jelly.wanderPhase);
      jelly.theta += (wanderRate + turnRate) * dt;

      // 7. Asymmetric C1 contraction & subtle Evey pulse ring (alpha = 0.22 over 1.2 s)
      const effectiveFreq = jelly.freq * controls.pulseSpeed;
      const prevPhase = jelly.phase;
      const nextUnwrapped = prevPhase + effectiveFreq * dt;
      jelly.phase = mod1(nextUnwrapped);

      if (i === 0 && prevPhase < PHYSICS.TAU_P && nextUnwrapped >= PHYSICS.TAU_P) {
        pulseRings.push({
          x: jelly.x,
          y: jelly.y,
          age: 0,
          duration: 1.2,
          startRadius: jelly.baseRadius * 0.78,
          endRadius: jelly.baseRadius * 2.25,
        });
      }

      const { c, dcDt } = contractionAndRate(jelly.phase, effectiveFreq);
      jelly.contraction = c;

      // 8. Semi-implicit Euler: Thrust + Quadratic Drag + Gravity
      const ux = Math.cos(jelly.theta);
      const uy = Math.sin(jelly.theta);
      const speed = Math.hypot(jelly.vx, jelly.vy);
      const thrustMag = PHYSICS.K_THRUST * Math.max(0, dcDt);

      const ax = thrustMag * ux - controls.waterDrag * speed * jelly.vx;
      const ay = thrustMag * uy - controls.waterDrag * speed * jelly.vy + PHYSICS.GRAVITY;

      jelly.vx += ax * dt;
      jelly.vy += ay * dt;
      jelly.x += jelly.vx * dt;
      jelly.y += jelly.vy * dt;

      // 9. Hard Surface Projection against tight floating clock SDF
      const postSdf = clockSdfAndNormal(jelly.x, jelly.y, viewW, viewH);
      if (postSdf.d < r0) {
        const push = r0 - postSdf.d;
        jelly.x += push * postSdf.nx;
        jelly.y += push * postSdf.ny;
        const vn = jelly.vx * postSdf.nx + jelly.vy * postSdf.ny;
        if (vn < 0) {
          jelly.vx -= vn * postSdf.nx;
          jelly.vy -= vn * postSdf.ny;
        }
      }

      // Hard outer tank wall safety net
      if (jelly.x < r0) {
        jelly.x = r0;
        if (jelly.vx < 0) jelly.vx = 0;
      } else if (jelly.x > viewW - r0) {
        jelly.x = viewW - r0;
        if (jelly.vx > 0) jelly.vx = 0;
      }
      if (jelly.y < r0) {
        jelly.y = r0;
        if (jelly.vy < 0) jelly.vy = 0;
      } else if (jelly.y > viewH - r0) {
        jelly.y = viewH - r0;
        if (jelly.vy > 0) jelly.vy = 0;
      }

      // 10. Update ruffled oral arms & ultra-fine marginal tentacles
      for (const arm of jelly.oralArms) {
        const pin = computeChainAnchor(jelly, arm.rimOffset, true);
        stepVerletChain(arm, pin, jelly.wanderPhase, dt);
      }
      for (const tent of jelly.tentacles) {
        const pin = computeChainAnchor(jelly, tent.rimOffset, false);
        stepVerletChain(tent, pin, jelly.wanderPhase + 0.8, dt);
      }
    }

    // Blue bokeh dots: barely noticeable in Work (`workDotsOpacity`), bloom smoothly to 1.0 in Rest
    const targetDotsOpacity = pomodoro.mode === "rest" ? 1 : THEME.workDotsOpacity;
    const fadeStep = dt / 2.5;
    if (pomodoro.restDotsOpacity < targetDotsOpacity) {
      pomodoro.restDotsOpacity = Math.min(targetDotsOpacity, pomodoro.restDotsOpacity + fadeStep);
    } else if (pomodoro.restDotsOpacity > targetDotsOpacity) {
      pomodoro.restDotsOpacity = Math.max(targetDotsOpacity, pomodoro.restDotsOpacity - fadeStep);
    }

    if (pomodoro.restDotsOpacity > 0.001) {
      for (const dot of restDots) {
        // Subtle sway aside in nearby jellyfish wakes
        for (const j of jellies) {
          const dx = dot.x - j.x;
          const dy = dot.y - j.y;
          const dist = Math.hypot(dx, dy);
          const wakeR = j.baseRadius * 2.5;
          if (dist < wakeR && dist > 1) {
            const push = ((wakeR - dist) / wakeR) * 28 * dt;
            dot.vx += (dx / dist) * push + j.vx * 0.08 * dt;
            dot.vy += (dy / dist) * push + j.vy * 0.08 * dt;
          }
        }
        dot.vx *= 0.96;
        dot.vy = dot.vy * 0.96 + dot.baseVy * 0.04;
        dot.x += dot.vx * dt;
        dot.y += dot.vy * dt;

        if (dot.y < -14) {
          dot.y = viewH + 14;
          dot.x = Math.random() * viewW;
        }
        if (dot.x < -14) dot.x = viewW + 14;
        if (dot.x > viewW + 14) dot.x = -14;
      }
    }

    // Advance water ripples & Evey beat pulse rings
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      r.radius += r.speed * dt;
      if (r.radius >= r.maxRadius) ripples.splice(i, 1);
    }
    for (let i = pulseRings.length - 1; i >= 0; i--) {
      const pr = pulseRings[i];
      pr.age += dt;
      if (pr.age >= pr.duration) pulseRings.splice(i, 1);
    }

    // Smoothly transition ocean rest blend for instant mode toggles
    const targetWaterBlend = pomodoro.mode === "rest" ? 1 : 0;
    pomodoro.restWaterBlend += (targetWaterBlend - pomodoro.restWaterBlend) * Math.min(1, dt * 3.0);
  }

  // =========================================================================
  // 6. FINAL-60-SECOND LIGHTING STATE (`MATH.md` Section 7)
  // =========================================================================
  function computeLightingState() {
    const remSec = Math.max(0, Math.min(60, pomodoro.remainingMs / 1000));
    let finalMinuteP = 0;
    if (pomodoro.mode === "work" && pomodoro.remainingMs / 1000 <= 60) {
      finalMinuteP = (60 - remSec) / 60; // 0 at 01:00 -> 1 at 00:00
    }

    // Ocean lightness boost:
    // Work (>60s): 0%, Work (final 60s): +0.16%/s (+9.6% at 00:00), Rest: +10%
    const workBoost = 0.16 * (60 - remSec) * (pomodoro.mode === "work" && pomodoro.remainingMs / 1000 <= 60 ? 1 : 0);
    const restBoost = THEME.waterRestLightnessBoost * pomodoro.restWaterBlend;
    const deltaL = Math.max(workBoost, restBoost);

    // Clock radiated glow hue:
    // Work: 353 deg -> smoothly ramps down to 202 deg across final 60 s; Rest: 202 deg
    const glowProgress = pomodoro.mode === "rest" ? 1 : finalMinuteP;
    const clockHue = 353 - 151 * glowProgress; // 353 (crimson) -> 202 (ice blue)

    return { finalMinuteP, deltaL, glowProgress, clockHue };
  }

  let lastCssClockHue = -999;
  function syncDynamicClockCss(lighting) {
    if (Math.abs(lighting.clockHue - lastCssClockHue) < 0.25) return;
    lastCssClockHue = lighting.clockHue;

    const root = document.documentElement.style;
    const p = lighting.glowProgress;

    let coreColor;
    let glowColor;
    let btnBorder;
    let btnText;
    let btnHoverBg;
    let btnHoverBorder;

    if (p <= 0.001) {
      coreColor = THEME.ledWorkCore;
      glowColor = "rgba(255, 30, 58, 0.56)";
      btnBorder = "rgba(255, 96, 124, 0.30)";
      btnText = "#FFD7DF";
      btnHoverBg = "rgba(255, 42, 66, 0.16)";
      btnHoverBorder = "rgba(255, 118, 144, 0.56)";
    } else if (p >= 0.999) {
      coreColor = THEME.ledRestCore;
      glowColor = "rgba(110, 210, 255, 0.56)";
      btnBorder = "rgba(139, 226, 255, 0.30)";
      btnText = "#E2F7FF";
      btnHoverBg = "rgba(110, 210, 255, 0.15)";
      btnHoverBorder = "rgba(155, 232, 255, 0.58)";
    } else {
      // Smooth hue transition across the final 60 seconds of Work
      const h = lighting.clockHue;
      const sat = 100 - 4 * p;
      const lit = 58 + 19 * p;
      coreColor = `hsl(${h.toFixed(1)}, ${sat.toFixed(0)}%, ${lit.toFixed(0)}%)`;
      glowColor = `hsla(${h.toFixed(1)}, 95%, 62%, 0.54)`;
      btnBorder = `hsla(${h.toFixed(1)}, 88%, 74%, 0.32)`;
      btnText = `hsl(${h.toFixed(1)}, 90%, 92%)`;
      btnHoverBg = `hsla(${h.toFixed(1)}, 85%, 60%, 0.16)`;
      btnHoverBorder = `hsla(${h.toFixed(1)}, 90%, 78%, 0.56)`;
    }

    root.setProperty("--led-core", coreColor);
    root.setProperty("--led-glow", glowColor);
    root.setProperty("--btn-border", btnBorder);
    root.setProperty("--btn-text", btnText);
    root.setProperty("--btn-hover-bg", btnHoverBg);
    root.setProperty("--btn-hover-border", btnHoverBorder);
  }

  // =========================================================================
  // 7. SUBMERGED CANVAS RENDERING (`SPEC.md` Sections 2-6, inspired by ref.jpg)
  // =========================================================================
  function drawOceanBackground(lighting) {
    const top = THEME.waterWorkTop;
    const bot = THEME.waterWorkBottom;

    const grad = ctx.createLinearGradient(0, 0, 0, viewH);
    grad.addColorStop(0, `hsl(${top.h}, ${top.s}%, ${(top.l + lighting.deltaL).toFixed(2)}%)`);
    grad.addColorStop(1, `hsl(${bot.h}, ${bot.s}%, ${(bot.l + lighting.deltaL).toFixed(2)}%)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, viewW, viewH);

    // Subtle deep-water zenith light falloff
    const zenith = ctx.createRadialGradient(
      viewW * 0.5,
      -viewH * 0.1,
      40,
      viewW * 0.5,
      viewH * 0.35,
      Math.max(viewW, viewH) * 0.78
    );
    zenith.addColorStop(0, `rgba(72, 130, 235, ${(0.04 + 0.04 * pomodoro.restWaterBlend).toFixed(3)})`);
    zenith.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = zenith;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  /**
   * Draws a rich dual-layer additive radial light bloom radiating from the borderless
   * floating LED clock into the surrounding ocean water according to its current color
   * (crimson in Work, smooth hue transition in final 60 s, luminous ice blue in Rest).
   */
  function drawSubmergedClockBloom(lighting) {
    const cx = viewW * 0.5;
    const cy = viewH * 0.5 + PHYSICS.CLOCK_Y_OFFSET;
    const p = lighting.glowProgress;

    ctx.save();
    ctx.globalAlpha = 0.56; 
    ctx.globalCompositeOperation = "lighter";
    ctx.translate(cx, cy);
    ctx.scale(1.18, 0.84);

    // 1. Wide atmospheric outer ocean wash (`radius ~ 380 px`)
    const outerR = 100;
    const outerGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, outerR-50);
    if (p <= 0.001) {
      outerGrad.addColorStop(0.0, THEME.ledWorkRadiateOuter);
      outerGrad.addColorStop(0.45, "rgba(255, 22, 56, 0.095)");
      outerGrad.addColorStop(1.0, "rgba(255, 18, 48, 0)");
    } else if (p >= 0.999) {
      outerGrad.addColorStop(0.0, THEME.ledRestRadiateOuter);
      outerGrad.addColorStop(0.45, "rgba(85, 195, 255, 0.095)");
      outerGrad.addColorStop(1.0, "rgba(65, 175, 255, 0)");
    } else {
      const h = lighting.clockHue;
      outerGrad.addColorStop(0.0, hslToRgbaString(h, 94, 58, 0.24));
      outerGrad.addColorStop(0.45, hslToRgbaString(h, 90, 56, 0.095));
      outerGrad.addColorStop(1.0, hslToRgbaString(h, 88, 52, 0));
    }
    ctx.beginPath();
    ctx.arc(0, 0, outerR, 0, Math.PI * 2);
    ctx.fillStyle = outerGrad;
    ctx.fill();

    // 2. Intense luminous inner core radiance directly around the floating digits
    const innerR = 200;
    const innerGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, innerR);
    if (p <= 0.001) {
      innerGrad.addColorStop(0.0, THEME.ledWorkRadiate);
      innerGrad.addColorStop(0.46, "rgba(255, 32, 64, 0.20)");
      innerGrad.addColorStop(1.0, "rgba(255, 20, 50, 0)");
    } else if (p >= 0.999) {
      innerGrad.addColorStop(0.0, THEME.ledRestRadiate);
      innerGrad.addColorStop(0.46, "rgba(115, 215, 255, 0.20)");
      innerGrad.addColorStop(1.0, "rgba(80, 180, 255, 0)");
    } else {
      const h = lighting.clockHue;
      innerGrad.addColorStop(0.0, hslToRgbaString(h, 96, 62, 0.52));
      innerGrad.addColorStop(0.46, hslToRgbaString(h, 92, 60, 0.20));
      innerGrad.addColorStop(1.0, hslToRgbaString(h, 90, 55, 0));
    }
    ctx.beginPath();
    ctx.arc(0, 0, innerR, 0, Math.PI * 2);
    ctx.fillStyle = innerGrad;
    ctx.fill();

    ctx.restore();
  }

  /**
   * Renders the 55 Rest-only soft blue / ice-blue bokeh dots (completely hidden in Work).
   */
  function drawRestBokehDots() {
    const globalFade = pomodoro.restDotsOpacity;
    if (globalFade <= 0.002) return;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    for (const dot of restDots) {
      const px = dot.x + Math.sin(simTime * dot.swayFreq + dot.swayPhase) * dot.swayAmp;
      const py = dot.y;
      const twinkle = 0.72 + 0.28 * Math.sin(simTime * 1.6 + dot.twinklePhase);
      const alpha = globalFade * twinkle;
      const { r, g, b } = dot.rgb;

      // Wide soft bokeh bloom
      const outerR = dot.radius * (2.6 + (1 - dot.depth) * 1.4);
      const grad = ctx.createRadialGradient(px, py, 0, px, py, outerR);
      grad.addColorStop(0.0, `rgba(${r}, ${g}, ${b}, ${(0.42 * alpha).toFixed(3)})`);
      grad.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, ${(0.14 * alpha).toFixed(3)})`);
      grad.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.beginPath();
      ctx.arc(px, py, outerR, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      // Crisp luminous bokeh disc for sharper foreground specks
      if (dot.depth > 0.35) {
        ctx.beginPath();
        ctx.arc(px, py, dot.radius * 0.58, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${Math.min(255, r + 55)}, ${Math.min(255, g + 45)}, 255, ${(0.62 * alpha).toFixed(3)})`;
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /**
   * Renders realistic dark-water refraction ripples (darker ocean trough + whisper-thin
   * specular crest — NO bright neon rings) and Evey's faint beat pulse ring.
   */
  function drawRipplesAndPulseRings() {
    // Subtle Evey beat pulse ring (`alpha = 0.22` fading over `1.2` s)
    for (const pr of pulseRings) {
      const t = Math.min(1, pr.age / pr.duration);
      const radius = pr.startRadius + (pr.endRadius - pr.startRadius) * t;
      const fade = (1 - t) * (1 - t);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, radius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255, 90, 145, ${(0.22 * fade).toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    // Realistic dark-water refraction ripples
    for (const r of ripples) {
      const t = Math.min(1, r.radius / r.maxRadius);
      const fade = Math.pow(1 - t, 1.55) * r.strength;
      if (fade <= 0.01) continue;

      // Darker ocean-colored shadow trough ring
      ctx.save();
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(2, 4, 14, ${(0.52 * fade).toFixed(3)})`;
      ctx.lineWidth = r.troughWidth * (1 + 0.35 * t);
      ctx.stroke();

      // Soft outer falloff of the water trough
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius + 1.5, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(2, 4, 14, ${(0.22 * fade).toFixed(3)})`;
      ctx.lineWidth = r.troughWidth * 2.1;
      ctx.stroke();

      // Whisper-thin faint specular refraction crest just inside the dark trough
      if (r.radius > 4) {
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius - r.troughWidth * 0.45, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(155, 215, 255, ${(0.14 * fade).toFixed(3)})`;
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  /**
   * Renders the right-click slowly rotating shining blue 4-point star radiating
   * soft blue light (`radius ~ 110 px`) into the water (`SPEC.md` Section 6).
   */
  function drawShiningBlueStar() {
    if (!pointer.starActive) return;
    const sdf = clockSdfAndNormal(pointer.x, pointer.y, viewW, viewH);
    if (sdf.d <= 0) return;

    const cx = pointer.x;
    const cy = pointer.y;
    const rot = simTime * 0.72;
    const shimmer = 0.88 + 0.12 * Math.sin(simTime * 5.2);

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    // 1. Soft blue radial glow radiating into the surrounding water (radius ~110 px)
    const haloR = 112 * shimmer;
    const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, haloR);
    halo.addColorStop(0.0, THEME.starHalo);
    halo.addColorStop(0.38, "rgba(65, 170, 255, 0.12)");
    halo.addColorStop(1.0, "rgba(40, 130, 255, 0)");
    ctx.beginPath();
    ctx.arc(cx, cy, haloR, 0, Math.PI * 2);
    ctx.fillStyle = halo;
    ctx.fill();

    // 2. Outer rotating diagonal secondary rays
    drawStarShape(cx, cy, 14 * shimmer, 2.2, rot + Math.PI * 0.25, "rgba(92, 196, 255, 0.42)");
    // 3. Primary 4-point shining blue star rays
    drawStarShape(cx, cy, 24 * shimmer, 3.4, rot, THEME.starRays);
    // 4. Incandescent ice-white star core
    drawStarShape(cx, cy, 11 * shimmer, 2.0, rot, THEME.starCore);

    ctx.beginPath();
    ctx.arc(cx, cy, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = THEME.starCore;
    ctx.fill();

    ctx.restore();
  }

  function drawStarShape(cx, cy, rOuter, rInner, rot, fillStyle) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? rOuter : rInner;
      const a = (i * Math.PI) / 4;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // Detailed Jellyfish Renderer (`SPEC.md` Section 3 & `MATH.md` Section 6)
  // Modeled closely after `ref.jpg`
  // -------------------------------------------------------------------------
  function drawHairTentacles(jelly, colorStr, maxW, minW) {
    ctx.lineCap = "round";
    for (const chain of jelly.tentacles) {
      const nodes = chain.nodes;
      const segCount = nodes.length - 1;
      for (let m = 0; m < segCount; m++) {
        const t = m / Math.max(1, segCount - 1);
        const width = maxW + (minW - maxW) * t;
        const alpha = (1 - 0.72 * t) * (1 - 0.15 * Math.abs(chain.rimOffset));
        ctx.globalAlpha = Math.max(0.08, alpha);
        ctx.beginPath();
        ctx.moveTo(nodes[m].x, nodes[m].y);
        ctx.lineTo(nodes[m + 1].x, nodes[m + 1].y);
        ctx.strokeStyle = colorStr;
        ctx.lineWidth = width;
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  /**
   * Renders ruffled central oral arms using exact travelling-wave edge offsets
   * `e_m+` and `e_m-` from `MATH.md` Section 6.
   */
  function drawRuffledOralArms(jelly, isEvey) {
    const membraneColor = isEvey ? THEME.eveyOralMembrane : THEME.compOralMembrane;
    const edgeColor = isEvey ? THEME.eveyOralEdge : THEME.compOralEdge;
    const tipColor = isEvey ? THEME.eveyOralTip : THEME.compSpeckleBright;

    for (const arm of jelly.oralArms) {
      const nodes = arm.nodes;
      const count = nodes.length;
      const rightPts = [];
      const leftPts = [];

      for (let m = 0; m < count; m++) {
        // Compute local spine tangent unit vector t_m from adjacent nodes
        const prevNode = nodes[Math.max(0, m - 1)];
        const nextNode = nodes[Math.min(count - 1, m + 1)];
        let tx = nextNode.x - prevNode.x;
        let ty = nextNode.y - prevNode.y;
        const tLen = Math.hypot(tx, ty);
        if (tLen > 1e-5) {
          tx /= tLen;
          ty /= tLen;
        } else {
          tx = 0;
          ty = 1;
        }
        // Perpendicular unit normal p_m = (-t_y, t_x)
        const px = -ty;
        const py = tx;

        // Exact MATH.md Sec 6 ruffled half-width equation
        const frac = m / (count - 1);
        const wArm =
          arm.baseHalfW *
          (1 - 0.72 * frac) *
          (1 + 0.45 * Math.sin(1.4 * m - 4.2 * simTime + arm.rufflePhase));

        rightPts.push({ x: nodes[m].x + px * wArm, y: nodes[m].y + py * wArm });
        leftPts.push({ x: nodes[m].x - px * wArm, y: nodes[m].y - py * wArm });
      }

      // 1. Fill translucent ruffled oral-arm membrane polygon
      ctx.beginPath();
      ctx.moveTo(rightPts[0].x, rightPts[0].y);
      for (let m = 1; m < count; m++) {
        const midX = (rightPts[m - 1].x + rightPts[m].x) * 0.5;
        const midY = (rightPts[m - 1].y + rightPts[m].y) * 0.5;
        ctx.quadraticCurveTo(rightPts[m - 1].x, rightPts[m - 1].y, midX, midY);
      }
      ctx.lineTo(rightPts[count - 1].x, rightPts[count - 1].y);
      ctx.lineTo(leftPts[count - 1].x, leftPts[count - 1].y);
      for (let m = count - 2; m >= 0; m--) {
        const midX = (leftPts[m + 1].x + leftPts[m].x) * 0.5;
        const midY = (leftPts[m + 1].y + leftPts[m].y) * 0.5;
        ctx.quadraticCurveTo(leftPts[m + 1].x, leftPts[m + 1].y, midX, midY);
      }
      ctx.closePath();
      ctx.fillStyle = membraneColor;
      ctx.fill();

      // 2. Soft glowing inner spine vein
      ctx.beginPath();
      ctx.moveTo(nodes[0].x, nodes[0].y);
      for (let m = 1; m < count; m++) {
        ctx.lineTo(nodes[m].x, nodes[m].y);
      }
      ctx.strokeStyle = isEvey ? "rgba(255, 165, 204, 0.34)" : "rgba(195, 240, 255, 0.36)";
      ctx.lineWidth = isEvey ? 2.2 : 1.5;
      ctx.stroke();

      // 3. Crisp luminous frilled left & right borders (key visual hallmark of ref.jpg!)
      for (const edgePts of [rightPts, leftPts]) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.lineCap = "round";

        // Soft edge glow pass
        ctx.beginPath();
        ctx.moveTo(edgePts[0].x, edgePts[0].y);
        for (let m = 1; m < count; m++) {
          const midX = (edgePts[m - 1].x + edgePts[m].x) * 0.5;
          const midY = (edgePts[m - 1].y + edgePts[m].y) * 0.5;
          ctx.quadraticCurveTo(edgePts[m - 1].x, edgePts[m - 1].y, midX, midY);
        }
        ctx.lineTo(edgePts[count - 1].x, edgePts[count - 1].y);
        ctx.strokeStyle = edgeColor;
        ctx.globalAlpha = 0.32;
        ctx.lineWidth = isEvey ? 3.2 : 2.6;
        ctx.stroke();

        // Razor-crisp bright frilled edge line
        ctx.strokeStyle = tipColor;
        ctx.globalAlpha = 0.85;
        ctx.lineWidth = isEvey ? 1.15 : 1.0;
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function drawDetailedJellyfish(jelly) {
    const isEvey = jelly.kind === "sovereign";
    const r0 = jelly.baseRadius;
    const c = jelly.contraction;
    const w = r0 * (1 - 0.30 * c);
    const h = r0 * (0.75 + 0.20 * c);
    const rimY = -0.22 * r0 * (1 + 0.18 * c);

    const ux = Math.cos(jelly.theta);
    const uy = Math.sin(jelly.theta);
    const nx = -uy;
    const ny = ux;
    const toWorld = (lx, ly) => ({
      x: jelly.x + nx * lx + ux * ly,
      y: jelly.y + ny * lx + uy * ly,
    });

    // 1. Radiated bioluminescent ambient light halo (`radius ~ 2.4 * R_0`, additive)
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const haloR = r0 * 2.45;
    const haloGrad = ctx.createRadialGradient(jelly.x, jelly.y, r0 * 0.12, jelly.x, jelly.y, haloR);
    if (isEvey) {
      haloGrad.addColorStop(0.0, THEME.eveyHalo);
      haloGrad.addColorStop(0.48, "rgba(255, 42, 96, 0.065)");
      haloGrad.addColorStop(1.0, "rgba(255, 30, 80, 0)");
    } else {
      const hueShift = THEME.compHueOffsets[jelly.compIdx] || 0;
      haloGrad.addColorStop(0.0, THEME.compHalo);
      haloGrad.addColorStop(0.48, hslToRgbaString(204 + hueShift, 92, 66, 0.06));
      haloGrad.addColorStop(1.0, "rgba(60, 165, 255, 0)");
    }
    ctx.beginPath();
    ctx.arc(jelly.x, jelly.y, haloR, 0, Math.PI * 2);
    ctx.fillStyle = haloGrad;
    ctx.fill();
    ctx.restore();

    // 2. Hair-like outer marginal tentacles & ruffled central oral arms behind bell
    drawHairTentacles(
      jelly,
      isEvey ? THEME.eveyTentacle : THEME.compTentacle,
      isEvey ? 1.1 : 0.9,
      isEvey ? 0.35 : 0.3
    );
    drawRuffledOralArms(jelly, isEvey);

    // 3. Build cubic-Bezier upper dome + scalloped lappet rim (6-8 soft arches)
    const lappets = isEvey ? 8 : 6;
    const domePts = [];
    const halfSteps = 14;
    for (let i = 0; i < halfSteps; i++) {
      const t = i / halfSteps;
      const p = evalCubicBezier(
        -w, rimY,
        -w * 1.10, rimY + (h - rimY) * 0.68,
        -w * 0.56, h * 1.03,
        0, h,
        t
      );
      domePts.push(toWorld(p.x, p.y));
    }
    for (let i = 0; i <= halfSteps; i++) {
      const t = i / halfSteps;
      const p = evalCubicBezier(
        0, h,
        w * 0.56, h * 1.03,
        w * 1.10, rimY + (h - rimY) * 0.68,
        w, rimY,
        t
      );
      domePts.push(toWorld(p.x, p.y));
    }

    const rimSteps = lappets * 6;
    const scallopAmp = 0.11 * r0;
    const rimPts = [];
    for (let i = 0; i <= rimSteps; i++) {
      const frac = i / rimSteps;
      const lx = w * (1 - 2 * frac);
      const arch = Math.abs(Math.sin(frac * Math.PI * lappets));
      const ly = rimY - scallopAmp * arch;
      const wp = toWorld(lx, ly);
      rimPts.push(wp);
      if (i > 0 && i < rimSteps) domePts.push(wp);
    }

    // Fill translucent dome body with vertical crown-to-rim gradient
    const topWorld = toWorld(0, h);
    const botWorld = toWorld(0, rimY - scallopAmp);
    const bellGrad = ctx.createLinearGradient(topWorld.x, topWorld.y, botWorld.x, botWorld.y);
    if (isEvey) {
      bellGrad.addColorStop(0.0, "rgba(255, 42, 108, 0.34)");
      bellGrad.addColorStop(0.55, THEME.eveyBellFill);
      bellGrad.addColorStop(1.0, THEME.eveyBellRimFill);
    } else {
      const hueShift = THEME.compHueOffsets[jelly.compIdx] || 0;
      bellGrad.addColorStop(0.0, hslToRgbaString(208 + hueShift, 96, 62, 0.34));
      bellGrad.addColorStop(0.58, THEME.compBellFill);
      bellGrad.addColorStop(1.0, THEME.compBellRimFill);
    }

    ctx.beginPath();
    ctx.moveTo(domePts[0].x, domePts[0].y);
    for (let i = 1; i < domePts.length; i++) {
      ctx.lineTo(domePts[i].x, domePts[i].y);
    }
    ctx.closePath();
    ctx.fillStyle = bellGrad;
    ctx.fill();

    // 4. Luminous inner core (manubrium glow inside upper-center of bell)
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const coreWorld = toWorld(0, rimY + (h - rimY) * 0.44);
    const coreR = r0 * 0.48;
    const coreGrad = ctx.createRadialGradient(coreWorld.x, coreWorld.y, 1, coreWorld.x, coreWorld.y, coreR);
    if (isEvey) {
      coreGrad.addColorStop(0.0, "rgba(255, 214, 232, 0.68)");
      coreGrad.addColorStop(0.45, "rgba(255, 59, 107, 0.32)");
      coreGrad.addColorStop(1.0, "rgba(255, 42, 75, 0)");
    } else {
      coreGrad.addColorStop(0.0, "rgba(230, 247, 255, 0.72)");
      coreGrad.addColorStop(0.48, "rgba(122, 207, 255, 0.30)");
      coreGrad.addColorStop(1.0, "rgba(80, 175, 255, 0)");
    }
    ctx.beginPath();
    ctx.arc(coreWorld.x, coreWorld.y, coreR, 0, Math.PI * 2);
    ctx.fillStyle = coreGrad;
    ctx.fill();
    ctx.restore();

    // 5. Subtle vertical radial ribs connecting upper dome to scalloped lappet notches
    ctx.strokeStyle = isEvey ? THEME.eveyRibStroke : THEME.compRibStroke;
    ctx.lineWidth = 1.0;
    for (let r = 1; r < lappets; r++) {
      const frac = r / lappets;
      const endX = w * (1 - 2 * frac);
      const startX = endX * 0.24;
      const p0 = toWorld(startX, h * 0.86);
      const pCtrl = toWorld(endX * 0.86, rimY + (h - rimY) * 0.56);
      const pEnd = toWorld(endX, rimY);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.quadraticCurveTo(pCtrl.x, pCtrl.y, pEnd.x, pEnd.y);
      ctx.stroke();
    }

    // 6. Pre-generated 38 luminous dome speckles projected dynamically onto w(t), h(t)
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const sp of jelly.speckles) {
      const lx = sp.u * w * 0.94;
      const ly = rimY + (h - rimY) * sp.v;
      const wp = toWorld(lx, ly);
      const twinkle = 0.72 + 0.28 * Math.sin(simTime * 2.6 + sp.twinklePhase);

      ctx.globalAlpha = (sp.bright ? 0.88 : 0.56) * twinkle;
      ctx.fillStyle = isEvey
        ? (sp.bright ? THEME.eveySpeckleBright : THEME.eveySpeckleMid)
        : (sp.bright ? THEME.compSpeckleBright : THEME.compSpeckleMid);
      ctx.beginPath();
      ctx.arc(wp.x, wp.y, sp.size * (isEvey ? 1.08 : 0.88), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 7. Outer luminous bell rim & crisp scalloped lappet margin highlight
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.beginPath();
    ctx.moveTo(domePts[0].x, domePts[0].y);
    for (let i = 1; i < domePts.length; i++) {
      ctx.lineTo(domePts[i].x, domePts[i].y);
    }
    ctx.closePath();
    ctx.strokeStyle = isEvey ? "rgba(255, 42, 75, 0.34)" : "rgba(122, 207, 255, 0.34)";
    ctx.lineWidth = 4.2;
    ctx.stroke();

    ctx.strokeStyle = isEvey ? THEME.eveyRimStroke : THEME.compRimStroke;
    ctx.lineWidth = 1.35;
    ctx.stroke();

    // Highlight the scalloped bottom rim arches brightly like ref.jpg
    ctx.beginPath();
    ctx.moveTo(rimPts[0].x, rimPts[0].y);
    for (let i = 1; i < rimPts.length; i++) {
      ctx.lineTo(rimPts[i].x, rimPts[i].y);
    }
    ctx.strokeStyle = isEvey ? THEME.eveyRimTip : THEME.compRimTip;
    ctx.globalAlpha = 0.78;
    ctx.lineWidth = 1.45;
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Underwater atmosphere overlay rendered OVER jellyfish & bokeh dots:
   * 4 faint diagonal top-surface light shafts + deep ocean radial edge vignette.
   */
  function drawUnderwaterOverlay() {
    // 1. Four slow-swaying diagonal underwater light shafts with dynamic breathing opacity
    //    (each shaft smoothly modulates from dim up to its current active alpha)
    const maxShaftAlpha =
      THEME.lightShaftWorkAlpha +
      (THEME.lightShaftRestAlpha - THEME.lightShaftWorkAlpha) * pomodoro.restWaterBlend;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const shaftPositions = [0.16, 0.39, 0.64, 0.85];
    for (let i = 0; i < shaftPositions.length; i++) {
      const sway = Math.sin(simTime * (0.22 + i * 0.05) + i * 1.7) * 38;
      const breath = 0.5 + 0.5 * Math.sin(simTime * (0.42 + i * 0.14) + i * 2.15);
      const shaftAlpha =
        maxShaftAlpha * (THEME.lightShaftMinFactor + (1 - THEME.lightShaftMinFactor) * breath);

      const topX = viewW * shaftPositions[i] + sway;
      const topW = 55 + (i % 2) * 28;
      const botX = topX + viewH * 0.24 + sway * 0.4;
      const botW = topW * 2.5;

      const grad = ctx.createLinearGradient(topX, 0, botX, viewH * 0.82);
      grad.addColorStop(0.0, `rgba(140, 210, 255, ${shaftAlpha.toFixed(4)})`);
      grad.addColorStop(0.55, `rgba(90, 165, 255, ${(shaftAlpha * 0.38).toFixed(4)})`);
      grad.addColorStop(1.0, "rgba(70, 140, 255, 0)");

      ctx.beginPath();
      ctx.moveTo(topX - topW * 0.5, 0);
      ctx.lineTo(topX + topW * 0.5, 0);
      ctx.lineTo(botX + botW * 0.5, viewH * 0.86);
      ctx.lineTo(botX - botW * 0.5, viewH * 0.86);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
    }
    ctx.restore();

    // 2. Subtle deep-ocean depth gradient & gentle radial edge vignette
    const vigR = Math.hypot(viewW * 0.5, viewH * 0.5);
    const vig = ctx.createRadialGradient(
      viewW * 0.5,
      viewH * 0.48,
      vigR * 0.42,
      viewW * 0.5,
      viewH * 0.5,
      vigR * 1.04
    );
    vig.addColorStop(0.0, "rgba(3, 5, 16, 0)");
    vig.addColorStop(1.0, THEME.vignetteEdge);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  function drawArrow(x1, y1, x2, y2, color, width = 1.6) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 2) return;
    const ux = dx / len;
    const uy = dy / len;
    const head = Math.min(8, len * 0.35);

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - ux * head - uy * 4, y2 - uy * head + ux * 4);
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - ux * head + uy * 4, y2 - uy * head - ux * 4);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function drawDebugOverlay(lighting) {
    // 1. Outer 80 px wall margin box
    ctx.save();
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = THEME.debugWall;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(
      PHYSICS.WALL_MARGIN,
      PHYSICS.WALL_MARGIN,
      viewW - PHYSICS.WALL_MARGIN * 2,
      viewH - PHYSICS.WALL_MARGIN * 2
    );
    ctx.restore();

    // 2. Tight invisible floating-clock SDF outline (256 x 84 px, rc = 14) + soft margin
    const cx = viewW * 0.5;
    const cy = viewH * 0.5 + PHYSICS.CLOCK_Y_OFFSET;

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(
      cx - PHYSICS.CLOCK_BX,
      cy - PHYSICS.CLOCK_BY,
      PHYSICS.CLOCK_BX * 2,
      PHYSICS.CLOCK_BY * 2,
      PHYSICS.CLOCK_RC
    );
    ctx.strokeStyle = THEME.debugClockSdf;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.roundRect(
      cx - (PHYSICS.CLOCK_BX + PHYSICS.CLOCK_MARGIN),
      cy - (PHYSICS.CLOCK_BY + PHYSICS.CLOCK_MARGIN),
      (PHYSICS.CLOCK_BX + PHYSICS.CLOCK_MARGIN) * 2,
      (PHYSICS.CLOCK_BY + PHYSICS.CLOCK_MARGIN) * 2,
      PHYSICS.CLOCK_RC + PHYSICS.CLOCK_MARGIN * 0.5
    );
    ctx.strokeStyle = THEME.debugClockMargin;
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();

    // 3. Evey wide free-wandering radius (340 px) & loose companion tethers
    const evey = jellies[0];
    ctx.save();
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(evey.x, evey.y, PHYSICS.D_FOLLOW, 0, Math.PI * 2);
    ctx.strokeStyle = THEME.debugFollow;
    ctx.lineWidth = 1.0;
    ctx.stroke();

    for (let i = 1; i < jellies.length; i++) {
      ctx.beginPath();
      ctx.moveTo(evey.x, evey.y);
      ctx.lineTo(jellies[i].x, jellies[i].y);
      ctx.stroke();
    }
    ctx.restore();

    // 4. Heading & velocity vectors
    for (const j of jellies) {
      const ux = Math.cos(j.theta);
      const uy = Math.sin(j.theta);
      drawArrow(j.x, j.y, j.x + ux * (j.baseRadius + 16), j.y + uy * (j.baseRadius + 16), THEME.debugHeading, 1.4);
      drawArrow(j.x, j.y, j.x + j.vx * 0.85, j.y + j.vy * 0.85, THEME.debugVelocity, 1.8);
    }

    // 5. Debug telemetry readout
    ctx.fillStyle = "rgba(214, 230, 255, 0.84)";
    ctx.font = "12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
    ctx.fillText(
      `DEBUG | FPS: ${Math.round(smoothedFps)} | Mode: ${pomodoro.mode.toUpperCase()} | Water +L: ${lighting.deltaL.toFixed(1)}% | Clock Hue: ${lighting.clockHue.toFixed(0)} deg | Rest Dots Opacity: ${pomodoro.restDotsOpacity.toFixed(2)}`,
      16,
      viewH - 16
    );
  }

  function renderScene() {
    const lighting = computeLightingState();
    syncDynamicClockCss(lighting);

    drawOceanBackground(lighting);
    drawSubmergedClockBloom(lighting);
    drawRestBokehDots();
    drawRipplesAndPulseRings();
    drawShiningBlueStar();

    // Draw the 4 ice-blue companions, then Sovereign Evey
    for (let i = 1; i < jellies.length; i++) {
      drawDetailedJellyfish(jellies[i]);
    }
    drawDetailedJellyfish(jellies[0]);

    // Underwater atmosphere overlay rendered over jellyfish & bokeh dots
    drawUnderwaterOverlay();

    if (controls.debugOverlay) {
      drawDebugOverlay(lighting);
    }
  }

  // =========================================================================
  // 8. POMODORO TIMER LOGIC (Drift-Free `performance.now()`)
  // =========================================================================
  function updatePomodoroUi(nowMs) {
    clockModeLabelEl.textContent = pomodoro.mode === "rest" ? "REST" : "WORK";
    clockToggleBtn.textContent = pomodoro.running ? "Pause" : "Start";
    renderLedDigits(Math.ceil(pomodoro.remainingMs / 1000), pomodoro.running, nowMs);
    lastCssClockHue = -999; // Force CSS refresh immediately on mode changes
  }

  function setPomodoroMode(newMode, resetTime = true) {
    pomodoro.mode = newMode === "rest" || newMode === "break" ? "rest" : "work";
    if (resetTime) {
      const mins = pomodoro.mode === "rest" ? pomodoro.restMinutes : pomodoro.workMinutes;
      pomodoro.remainingMs = mins * 60 * 1000;
      if (pomodoro.running) {
        pomodoro.endTimestamp = performance.now() + pomodoro.remainingMs;
      }
    }
    updatePomodoroUi(performance.now());
  }

  function toggleStartPause() {
    const now = performance.now();
    if (pomodoro.running) {
      pomodoro.remainingMs = Math.max(0, pomodoro.endTimestamp - now);
      pomodoro.running = false;
    } else {
      if (pomodoro.remainingMs <= 0) {
        const mins = pomodoro.mode === "rest" ? pomodoro.restMinutes : pomodoro.workMinutes;
        pomodoro.remainingMs = mins * 60 * 1000;
      }
      pomodoro.endTimestamp = now + pomodoro.remainingMs;
      pomodoro.running = true;
    }
    updatePomodoroUi(now);

    // Emit subtle dark-water ripple centered on the Start / Pause button itself
    const btnRect = clockToggleBtn.getBoundingClientRect();
    const btnCenterX = btnRect.left + btnRect.width * 0.5;
    const btnCenterY = btnRect.top + btnRect.height * 0.5;
    emitWaterRipple(btnCenterX, btnCenterY, PHYSICS.CLOCK_I_MAX, PHYSICS.CLOCK_R0, true);
  }

  function stepPomodoroClock(nowMs) {
    if (pomodoro.running) {
      pomodoro.remainingMs = Math.max(0, pomodoro.endTimestamp - nowMs);
      if (pomodoro.remainingMs <= 0) {
        const nextMode = pomodoro.mode === "work" ? "rest" : "work";
        setPomodoroMode(nextMode, true);
        pomodoro.endTimestamp = nowMs + pomodoro.remainingMs;
      }
    }
    renderLedDigits(Math.ceil(pomodoro.remainingMs / 1000), pomodoro.running, nowMs);
  }

  function resetAll() {
    pomodoro.running = false;
    pomodoro.mode = "work";
    pomodoro.remainingMs = pomodoro.workMinutes * 60 * 1000;
    pomodoro.restWaterBlend = 0;
    pomodoro.restDotsOpacity = THEME.workDotsOpacity;
    simTime = 0;
    accumulator = 0;
    ripples.length = 0;
    pulseRings.length = 0;
    spawnRestDots();
    spawnPopulation();
    updatePomodoroUi(performance.now());
  }

  // =========================================================================
  // 9. MOUSE CONTROLS & AUTO-HIDING TOOLBAR (2.0 s Inactivity)
  // =========================================================================
  let toolbarHideTimer = null;
  let toolbarHovered = false;

  function wakeToolbar() {
    toolbarEl.classList.remove("hidden");
    if (toolbarHideTimer !== null) clearTimeout(toolbarHideTimer);
    toolbarHideTimer = window.setTimeout(() => {
      if (!toolbarHovered) toolbarEl.classList.add("hidden");
    }, 2000);
  }

  toolbarEl.addEventListener("mouseenter", () => {
    toolbarHovered = true;
    toolbarEl.classList.remove("hidden");
    if (toolbarHideTimer !== null) clearTimeout(toolbarHideTimer);
  });
  toolbarEl.addEventListener("mouseleave", () => {
    toolbarHovered = false;
    wakeToolbar();
  });

  window.addEventListener("mousemove", (e) => {
    wakeToolbar();
    pointer.x = e.clientX;
    pointer.y = e.clientY;
  });

  function isOverUi(target) {
    return !!(
      target &&
      (toolbarEl.contains(target) ||
        clockToggleBtn.contains(target) ||
        clockModeLabelEl.contains(target))
    );
  }

  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  canvas.addEventListener("mousedown", (e) => {
    wakeToolbar();
    if (isOverUi(e.target)) return;

    const x = e.clientX;
    const y = e.clientY;

    if (e.button === 0) {
      // Realistic dark-water refraction ripple + radial push (`I_max = 165`, `r_0 = 90`)
      emitWaterRipple(x, y, PHYSICS.CLICK_I_MAX, PHYSICS.CLICK_R0, false);
    } else if (e.button === 2) {
      // Right-click hold: shining blue 4-point star bait
      pointer.starActive = true;
      pointer.x = x;
      pointer.y = y;
    }
  });

  window.addEventListener("mouseup", (e) => {
    if (e.button === 2) pointer.starActive = false;
  });
  window.addEventListener("blur", () => {
    pointer.starActive = false;
  });

  clockToggleBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    toggleStartPause();
  });

  clockModeLabelEl.addEventListener("click", (e) => {
    e.stopPropagation();
    setPomodoroMode(pomodoro.mode === "work" ? "rest" : "work", true);
  });

  const btnPreset25 = document.getElementById("btn-preset-25");
  const btnPreset40 = document.getElementById("btn-preset-40");
  const btnReset = document.getElementById("btn-reset");
  const sliderPulse = document.getElementById("slider-pulse");
  const valPulse = document.getElementById("val-pulse");
  const sliderDrag = document.getElementById("slider-drag");
  const valDrag = document.getElementById("val-drag");
  const chkDebug = document.getElementById("chk-debug");

  function applyPreset(workMin, restMin, activeBtn, inactiveBtn) {
    pomodoro.workMinutes = workMin;
    pomodoro.restMinutes = restMin;
    pomodoro.running = false;
    pomodoro.mode = "work";
    pomodoro.remainingMs = workMin * 60 * 1000;
    activeBtn.classList.add("active");
    inactiveBtn.classList.remove("active");
    updatePomodoroUi(performance.now());
  }

  btnPreset25.addEventListener("click", () => applyPreset(25, 5, btnPreset25, btnPreset40));
  btnPreset40.addEventListener("click", () => applyPreset(40, 5, btnPreset40, btnPreset25));
  btnReset.addEventListener("click", resetAll);

  sliderPulse.addEventListener("input", () => {
    controls.pulseSpeed = parseFloat(sliderPulse.value);
    valPulse.textContent = controls.pulseSpeed.toFixed(2);
  });

  sliderDrag.addEventListener("input", () => {
    controls.waterDrag = parseFloat(sliderDrag.value);
    valDrag.textContent = controls.waterDrag.toFixed(3);
  });

  chkDebug.addEventListener("change", () => {
    controls.debugOverlay = chkDebug.checked;
  });

  window.addEventListener("resize", resizeCanvas);

  // =========================================================================
  // 10. ANIMATION LOOP & VERIFICATION HOOK
  // =========================================================================
  function frame(nowMs) {
    const rawDt = Math.max(0, (nowMs - lastFrameTs) / 1000);
    lastFrameTs = nowMs;
    if (rawDt > 0) {
      smoothedFps = smoothedFps * 0.92 + Math.min(240, 1 / rawDt) * 0.08;
    }

    accumulator += Math.min(rawDt, PHYSICS.MAX_FRAME_DT);
    while (accumulator >= PHYSICS.FIXED_DT) {
      stepPhysics(PHYSICS.FIXED_DT);
      accumulator -= PHYSICS.FIXED_DT;
    }

    stepPomodoroClock(nowMs);
    renderScene();
    window.requestAnimationFrame(frame);
  }

  window.__AQUARIUM__ = {
    THEME,
    setMode(mode, instant = false) {
      setPomodoroMode(mode, true);
      if (instant) {
        const isRest = pomodoro.mode === "rest";
        pomodoro.restWaterBlend = isRest ? 1 : 0;
        pomodoro.restDotsOpacity = isRest ? 1 : THEME.workDotsOpacity;
        lastCssClockHue = -999;
      }
    },
    setRemainingSeconds(sec) {
      pomodoro.remainingMs = Math.max(0, sec * 1000);
      if (pomodoro.running) {
        pomodoro.endTimestamp = performance.now() + pomodoro.remainingMs;
      }
      renderLedDigits(Math.ceil(pomodoro.remainingMs / 1000), pomodoro.running, performance.now());
    },
    setDebug(enabled) {
      controls.debugOverlay = !!enabled;
      chkDebug.checked = controls.debugOverlay;
    },
    inspect() {
      let nanCount = 0;
      let minBellClockClearance = Infinity;
      let minNodeClockClearance = Infinity;
      for (const j of jellies) {
        if (!Number.isFinite(j.x) || !Number.isFinite(j.y) || !Number.isFinite(j.vx) || !Number.isFinite(j.vy)) {
          nanCount++;
        }
        const bClear = clockSdfAndNormal(j.x, j.y, viewW, viewH).d - j.baseRadius;
        if (bClear < minBellClockClearance) minBellClockClearance = bClear;

        for (const chain of [...j.oralArms, ...j.tentacles]) {
          for (const n of chain.nodes) {
            if (!Number.isFinite(n.x) || !Number.isFinite(n.y)) nanCount++;
            const nClear = clockSdfAndNormal(n.x, n.y, viewW, viewH).d;
            if (nClear < minNodeClockClearance) minNodeClockClearance = nClear;
          }
        }
      }
      const lighting = computeLightingState();
      return {
        mode: pomodoro.mode,
        running: pomodoro.running,
        remainingSec: Number((pomodoro.remainingMs / 1000).toFixed(2)),
        waterLightnessBoost: Number(lighting.deltaL.toFixed(2)),
        clockHue: Number(lighting.clockHue.toFixed(1)),
        restDotsOpacity: Number(pomodoro.restDotsOpacity.toFixed(3)),
        restDotCount: restDots.length,
        jellyCount: jellies.length,
        rippleCount: ripples.length,
        nanCount,
        minBellClockClearance: Number(minBellClockClearance.toFixed(2)),
        minNodeClockClearance: Number(minNodeClockClearance.toFixed(2)),
        toolbarHidden: toolbarEl.classList.contains("hidden"),
        fps: Math.round(smoothedFps),
        viewW,
        viewH,
        dpr,
      };
    },
  };

  // Boot sequence
  resizeCanvas();
  syncBaseThemeToCss();
  buildSevenSegmentDisplay();
  spawnRestDots();
  spawnPopulation();
  updatePomodoroUi(performance.now());
  wakeToolbar();
  window.requestAnimationFrame(frame);
})();
