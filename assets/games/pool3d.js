/* The Drunken Masterpiece — True 3D Pub 8-Ball Pool Pro (Three.js, self-hosted)
 * 100% client-side: ZERO sign-ins, ZERO external servers, ZERO timeouts, ZERO ads.
 * Supports 2 Players (Local Pass & Play) AND vs Pub Bot. Keeps jukebox playing live.
 */
(function () {
  "use strict";

  const TABLE_W = 2.24;
  const TABLE_H = 1.12;
  const HALF_W = TABLE_W / 2;
  const HALF_H = TABLE_H / 2;
  const BALL_R = 0.032;
  const CORNER_POCKET_R = 0.072;
  const SIDE_POCKET_R = 0.068;
  const MAX_SHOT_SPEED = 4.55;
  const FRICTION_PER_SEC = 0.72;
  const RAIL_RESTITUTION = 0.80;
  const BALL_RESTITUTION = 0.94;
  const SUBSTEPS = 5;

  const POCKETS = [
    { x: -HALF_W + 0.015, z: -HALF_H + 0.015, r: CORNER_POCKET_R },
    { x: 0,               z: -HALF_H - 0.022, r: SIDE_POCKET_R },
    { x:  HALF_W - 0.015, z: -HALF_H + 0.015, r: CORNER_POCKET_R },
    { x: -HALF_W + 0.015, z:  HALF_H - 0.015, r: CORNER_POCKET_R },
    { x: 0,               z:  HALF_H + 0.022, r: SIDE_POCKET_R },
    { x:  HALF_W - 0.015, z:  HALF_H - 0.015, r: CORNER_POCKET_R }
  ];

  const BALL_COLORS = {
    0: "#f8f4e8",
    1: "#f5c400", 2: "#1652d4", 3: "#d92424", 4: "#6c24a8",
    5: "#ee6b12", 6: "#0f7a3d", 7: "#8c1e2a", 8: "#141418",
    9: "#f5c400", 10: "#1652d4", 11: "#d92424", 12: "#6c24a8",
    13: "#ee6b12", 14: "#0f7a3d", 15: "#8c1e2a"
  };

  function ballGroup(id) {
    if (id === 0) return "cue";
    if (id === 8) return "eight";
    return id < 8 ? "solids" : "stripes";
  }

  // Synthesized realistic Web Audio SFX (zero files, zero timeouts)
  let audioCtx = null;
  function getAudio() {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
    } catch {}
    return audioCtx;
  }
  function sfxCueStrike(power) {
    const ctx = getAudio(); if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(190 + power * 210, t);
    osc.frequency.exponentialRampToValueAtTime(52, t + 0.085);
    g.gain.setValueAtTime(0.08 + power * 0.28, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    osc.connect(g).connect(ctx.destination);
    osc.start(t); osc.stop(t + 0.12);
    // Crisp tip click
    const bufLen = Math.floor(ctx.sampleRate * 0.028);
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufLen, 3);
    const ns = ctx.createBufferSource(); ns.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 1800 + power * 1400; f.Q.value = 1.4;
    const ng = ctx.createGain(); ng.gain.value = 0.08 + power * 0.2;
    ns.connect(f).connect(ng).connect(ctx.destination);
    ns.start(t);
  }
  function sfxBallClack(speed) {
    const ctx = getAudio(); if (!ctx) return;
    const vol = Math.min(0.28, Math.max(0.015, speed * 0.085));
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(1450 + Math.random() * 350, t);
    osc.frequency.exponentialRampToValueAtTime(620, t + 0.045);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.052);
    osc.connect(g).connect(ctx.destination);
    osc.start(t); osc.stop(t + 0.055);
  }
  function sfxRailThump(speed) {
    const ctx = getAudio(); if (!ctx) return;
    const vol = Math.min(0.2, Math.max(0.015, speed * 0.055));
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(125, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.075);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
    osc.connect(g).connect(ctx.destination);
    osc.start(t); osc.stop(t + 0.09);
  }
  function sfxPocketDrop() {
    const ctx = getAudio(); if (!ctx) return;
    const t = ctx.currentTime;
    [220, 148, 108].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      const s = t + idx * 0.065;
      osc.frequency.setValueAtTime(freq, s);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.6, s + 0.08);
      g.gain.setValueAtTime(0.16 - idx * 0.03, s);
      g.gain.exponentialRampToValueAtTime(0.001, s + 0.09);
      osc.connect(g).connect(ctx.destination);
      osc.start(s); osc.stop(s + 0.095);
    });
  }
  function sfxWinCheer() {
    const ctx = getAudio(); if (!ctx) return;
    const t = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      const s = t + i * 0.09;
      osc.frequency.setValueAtTime(freq, s);
      g.gain.setValueAtTime(0.13, s);
      g.gain.exponentialRampToValueAtTime(0.001, s + 0.36);
      osc.connect(g).connect(ctx.destination);
      osc.start(s); osc.stop(s + 0.38);
    });
  }

  // Procedural CanvasTextures
  function makeFeltTexture() {
    const c = document.createElement("canvas");
    c.width = 1024; c.height = 512;
    const ctx = c.getContext("2d");
    const grad = ctx.createRadialGradient(512, 256, 30, 512, 256, 600);
    grad.addColorStop(0, "#0b6639");
    grad.addColorStop(0.5, "#064726");
    grad.addColorStop(1, "#032714");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);
    // Fine wool weave grain
    for (let i = 0; i < 20000; i++) {
      const x = Math.random() * 1024;
      const y = Math.random() * 512;
      ctx.fillStyle = Math.random() > 0.5 ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.06)";
      ctx.fillRect(x, y, 2, 1);
    }
    // Crisp championship baulk line & D
    ctx.strokeStyle = "rgba(240,253,244,0.34)";
    ctx.lineWidth = 2.5;
    const baulkX = 1024 * 0.25;
    ctx.beginPath(); ctx.moveTo(baulkX, 14); ctx.lineTo(baulkX, 498); ctx.stroke();
    ctx.beginPath(); ctx.arc(baulkX, 256, 86, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
    // Foot spot & center watermark
    ctx.fillStyle = "rgba(240,253,244,0.5)";
    ctx.beginPath(); ctx.arc(1024 * 0.75, 256, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(baulkX, 256, 4, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.fillStyle = "rgba(254,243,199,0.065)";
    ctx.font = "900 34px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("THE DRUNKEN MASTERPIECE", 512, 256);
    ctx.restore();
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 8;
    return tex;
  }

  function makeWoodTexture() {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 128;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, "#3d1b0a");
    g.addColorStop(0.5, "#260f04");
    g.addColorStop(1, "#160702");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 128);
    for (let y = 0; y < 128; y += 2) {
      ctx.strokeStyle = `rgba(18,6,2,${0.08 + Math.random() * 0.14})`;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 512; x += 32) {
        ctx.lineTo(x, y + Math.sin(x * 0.02 + y * 0.15) * 2.2);
      }
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function makeBallTexture(id) {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 128;
    const ctx = c.getContext("2d");
    const col = BALL_COLORS[id];
    if (id === 0) {
      ctx.fillStyle = "#faf6ec";
      ctx.fillRect(0, 0, 256, 128);
      // Red pro measle dots so spin is visibly satisfying!
      ctx.fillStyle = "#dc2626";
      [[64, 64], [192, 64], [128, 22], [128, 106]].forEach(([x, y]) => {
        ctx.beginPath(); ctx.arc(x, y, 5.5, 0, Math.PI * 2); ctx.fill();
      });
    } else if (id >= 9) {
      // Striped ball: ivory base + bright center color band
      ctx.fillStyle = "#f9f6ee";
      ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = col;
      ctx.fillRect(0, 32, 256, 64);
    } else {
      ctx.fillStyle = col;
      ctx.fillRect(0, 0, 256, 128);
    }
    if (id > 0) {
      [64, 192].forEach((cx) => {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(cx, 64, 21, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#111827";
        ctx.font = "900 24px Arial, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(id), cx, 65.5);
      });
    }
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }

  let state = null;

  function initOrMount(containerEl, opts) {
    if (!window.THREE) throw new Error("Three.js not loaded");
    if (state) unmount();

    const width = Math.max(320, containerEl.clientWidth || 900);
    const height = Math.round(Math.min(540, Math.max(260, width * 0.56)));

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance", alpha: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.domElement.style.cssText = "width:100%;height:auto;display:block;border-radius:12px;touch-action:none;cursor:crosshair;background:radial-gradient(ellipse at 50% 42%, rgba(38,24,12,0.55) 0%, rgba(10,6,3,0.92) 78%), url('./assets/bgs/fireplace.webp') center/cover no-repeat;";
    containerEl.innerHTML = "";
    containerEl.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.05, 25);

    // Rich warm British pub lighting (deep shadows, glowing emerald baize, shiny phenolic balls!)
    const hemi = new THREE.HemisphereLight(0xffe7bc, 0x0f172a, 0.52);
    scene.add(hemi);
    const keyLight = new THREE.SpotLight(0xfff0cc, 1.55, 8.5, Math.PI * 0.44, 0.58, 1.2);
    keyLight.position.set(0, 2.45, 0.08);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);
    const rimLeft = new THREE.PointLight(0x38bdf8, 0.28, 6);
    rimLeft.position.set(-2.3, 1.5, -1.2);
    scene.add(rimLeft);
    const rimRight = new THREE.PointLight(0xf59e0b, 0.42, 6);
    rimRight.position.set(2.3, 1.5, 1.2);
    scene.add(rimRight);

    // Build table geometry
    const feltTex = makeFeltTexture();
    const woodTex = makeWoodTexture();
    const feltMat = new THREE.MeshStandardMaterial({ map: feltTex, roughness: 0.94, metalness: 0.02 });
    const cushionMat = new THREE.MeshStandardMaterial({ color: 0x043d20, roughness: 0.88, metalness: 0.03 });
    const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.28, metalness: 0.12 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xc9962c, roughness: 0.22, metalness: 0.92 });
    const leatherMat = new THREE.MeshStandardMaterial({ color: 0x1c120d, roughness: 0.65, metalness: 0.08 });
    const pocketWellMat = new THREE.MeshBasicMaterial({ color: 0x020203 });
    const pearlMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.2, metalness: 0.25 });

    // Felt surface
    const bed = new THREE.Mesh(new THREE.BoxGeometry(TABLE_W + 0.08, 0.08, TABLE_H + 0.08), feltMat);
    bed.position.y = -0.04;
    bed.receiveShadow = true;
    scene.add(bed);

    // Carved lower skirt apron under the table (gives real weighty 3D silhouette!)
    const skirt = new THREE.Mesh(
      new THREE.BoxGeometry(TABLE_W + 0.30, 0.18, TABLE_H + 0.30),
      new THREE.MeshStandardMaterial({ color: 0x1d0b04, roughness: 0.48, metalness: 0.1 })
    );
    skirt.position.y = -0.145;
    scene.add(skirt);

    // Solid mahogany outer frame rails
    const rw = 0.14, rh = 0.078;
    const railDefs = [
      { w: TABLE_W + rw * 2 + 0.06, d: rw, x: 0, z: -(HALF_H + rw / 2 + 0.02) },
      { w: TABLE_W + rw * 2 + 0.06, d: rw, x: 0, z:  (HALF_H + rw / 2 + 0.02) },
      { w: rw, d: TABLE_H + 0.04, x: -(HALF_W + rw / 2 + 0.02), z: 0 },
      { w: rw, d: TABLE_H + 0.04, x:  (HALF_W + rw / 2 + 0.02), z: 0 }
    ];
    railDefs.forEach((r) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(r.w, rh, r.d), woodMat);
      m.position.set(r.x, rh / 2 - 0.008, r.z);
      m.castShadow = true; m.receiveShadow = true;
      scene.add(m);
    });

    // Emerald cushioned inner bumpers (split cleanly around pockets!)
    const segs = [
      { w: HALF_W - 0.14, d: 0.042, x: -HALF_W / 2 - 0.008, z: -HALF_H - 0.005 },
      { w: HALF_W - 0.14, d: 0.042, x:  HALF_W / 2 + 0.008, z: -HALF_H - 0.005 },
      { w: HALF_W - 0.14, d: 0.042, x: -HALF_W / 2 - 0.008, z:  HALF_H + 0.005 },
      { w: HALF_W - 0.14, d: 0.042, x:  HALF_W / 2 + 0.008, z:  HALF_H + 0.005 },
      { w: 0.042, d: TABLE_H - 0.14, x: -HALF_W - 0.005, z: 0 },
      { w: 0.042, d: TABLE_H - 0.14, x:  HALF_W + 0.005, z: 0 }
    ];
    segs.forEach((s) => {
      const bm = new THREE.Mesh(new THREE.BoxGeometry(s.w, 0.056, s.d), cushionMat);
      bm.position.set(s.x, 0.028, s.z);
      bm.receiveShadow = true;
      scene.add(bm);
    });

    // Outer dark leather pocket jaws + brass accent corners (never block the pocket hole!)
    POCKETS.forEach((p, idx) => {
      const isCorner = idx !== 1 && idx !== 4;
      // Open black drop well sitting cleanly in the pocket opening
      const well = new THREE.Mesh(new THREE.CylinderGeometry(p.r * 1.02, p.r * 0.88, 0.09, 24), pocketWellMat);
      well.position.set(p.x, -0.02, p.z);
      scene.add(well);
      // Outer horseshoe leather rim wrapped cleanly around the outer back edge of each pocket
      const leatherRing = new THREE.Mesh(
        new THREE.TorusGeometry(p.r + 0.012, 0.018, 10, 24, isCorner ? Math.PI * 1.25 : Math.PI),
        leatherMat
      );
      // In XY plane rotated +90deg around X: angle 0 = +X, PI/2 = +Z (front), PI = -X, 3PI/2 = -Z (back)
      leatherRing.rotation.x = Math.PI / 2;
      if (idx === 0) leatherRing.rotation.z = Math.PI * 0.875;      // top-left: wraps -X & -Z
      else if (idx === 2) leatherRing.rotation.z = Math.PI * 1.375; // top-right: wraps +X & -Z
      else if (idx === 3) leatherRing.rotation.z = Math.PI * 0.375; // bottom-left: wraps -X & +Z
      else if (idx === 5) leatherRing.rotation.z = -Math.PI * 0.125; // bottom-right: wraps +X & +Z
      else if (idx === 1) leatherRing.rotation.z = Math.PI;           // top-side: wraps -Z
      else if (idx === 4) leatherRing.rotation.z = 0;                 // bottom-side: wraps +Z
      leatherRing.position.set(p.x, 0.048, p.z);
      scene.add(leatherRing);
      // Thin shiny brass outer collar accent
      const brassTrim = new THREE.Mesh(
        new THREE.TorusGeometry(p.r + 0.026, 0.008, 8, 24, isCorner ? Math.PI * 1.3 : Math.PI),
        brassMat
      );
      brassTrim.rotation.x = Math.PI / 2;
      brassTrim.rotation.z = leatherRing.rotation.z;
      brassTrim.position.set(p.x, 0.056, p.z);
      scene.add(brassTrim);
    });

    // Inlaid diamond rail sights
    const sightGeo = new THREE.OctahedronGeometry(0.011, 0);
    for (let i = 1; i <= 3; i++) {
      [-1, 1].forEach((side) => {
        const lx = -HALF_W + (HALF_W * i) / 4;
        const rx = (HALF_W * i) / 4;
        [lx, rx].forEach((x) => {
          const dm = new THREE.Mesh(sightGeo, pearlMat);
          dm.scale.set(1.2, 0.35, 1.2);
          dm.position.set(x, 0.072, side * (HALF_H + 0.09));
          scene.add(dm);
        });
      });
    }
    for (let i = 1; i <= 3; i++) {
      const z = -HALF_H + (TABLE_H * i) / 4;
      [-1, 1].forEach((side) => {
        const dm = new THREE.Mesh(sightGeo, pearlMat);
        dm.scale.set(1.2, 0.35, 1.2);
        dm.position.set(side * (HALF_W + 0.09), 0.072, z);
        scene.add(dm);
      });
    }

    // Balls
    const ballGeo = new THREE.SphereGeometry(BALL_R, 28, 22);
    const balls = [];
    for (let id = 0; id <= 15; id++) {
      const mat = new THREE.MeshStandardMaterial({
        map: makeBallTexture(id),
        roughness: id === 0 ? 0.1 : 0.13,
        metalness: 0.05
      });
      const mesh = new THREE.Mesh(ballGeo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
      balls.push({
        id, mesh,
        x: 0, y: BALL_R, z: 0,
        vx: 0, vz: 0,
        potted: false, dropping: false, dropT: 0, dropPocket: null,
        rollQ: new THREE.Quaternion()
      });
    }

    // Realistic 3D Cue Stick (maple shaft + chalk tip + walnut butt)
    const cueGroup = new THREE.Group();
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0065, 0.012, 1.05, 14),
      new THREE.MeshStandardMaterial({ color: 0xedd3a2, roughness: 0.35 })
    );
    shaft.rotation.z = Math.PI / 2;
    shaft.position.x = -0.58;
    cueGroup.add(shaft);
    const butt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.0165, 0.42, 14),
      new THREE.MeshStandardMaterial({ color: 0x3b180b, roughness: 0.25 })
    );
    butt.rotation.z = Math.PI / 2;
    butt.position.x = -1.31;
    cueGroup.add(butt);
    const tip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0066, 0.0066, 0.022, 12),
      new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.9 })
    );
    tip.rotation.z = Math.PI / 2;
    tip.position.x = -0.052;
    cueGroup.add(tip);
    scene.add(cueGroup);

    // Crisp 3D Laser Aiming Guide (always razor-sharp across every GPU — never thin GL lines!)
    const aimDots = [];
    const aimDotGeo = new THREE.SphereGeometry(0.0075, 8, 6);
    const aimDotMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.9 });
    for (let i = 0; i < 24; i++) {
      const dm = new THREE.Mesh(aimDotGeo, aimDotMat);
      dm.visible = false;
      scene.add(dm);
      aimDots.push(dm);
    }

    const ghostRing = new THREE.Mesh(
      new THREE.RingGeometry(BALL_R * 0.88, BALL_R * 1.18, 28),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
    );
    ghostRing.rotation.x = -Math.PI / 2;
    ghostRing.visible = false;
    scene.add(ghostRing);

    const targetDots = [];
    const targetDotMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.92 });
    for (let i = 0; i < 8; i++) {
      const tm = new THREE.Mesh(aimDotGeo, targetDotMat);
      tm.visible = false;
      scene.add(tm);
      targetDots.push(tm);
    }

    // Game State
    state = {
      containerEl, renderer, scene, camera, opts: opts || {},
      balls, cueGroup, aimDots, ghostRing, targetDots,
      aimAngle: 0,
      pullPower: 0,
      cueStrikeAnim: 0,
      spinX: 0, spinY: 0,
      mode: "bot", // "bot" | "2p"
      sipRules: true,
      easyAim: false,
      camMode: "3d", // "3d" | "top"
      turn: 0, // 0 = P1, 1 = P2 / Bot
      suits: [null, null], // "solids" | "stripes"
      moving: false,
      ballInHand: false,
      gameOver: false,
      isBreakShot: true,
      shotFirstHit: null,
      shotPotted: [],
      shotHitRail: false,
      pendingTurnEval: false,
      botTimer: null,
      rafId: 0,
      lastT: performance.now(),
      raycaster: new THREE.Raycaster(),
      groundPlane: new THREE.Plane(new THREE.Vector3(0, 1, 0), -BALL_R),
      draggingTable: false,
      draggingBIH: false,
      p1Name: "Player 1",
      p2Name: "Pub Bot"
    };

    function applyCamera() {
      const s = state; if (!s) return;
      if (s.camMode === "top") {
        s.camera.position.set(0, 2.38, 0.001);
        s.camera.lookAt(0, 0, 0);
      } else {
        s.camera.position.set(0, 1.56, 1.78);
        s.camera.lookAt(0, -0.02, 0.06);
      }
    }
    applyCamera();

    function rackBalls() {
      const s = state; if (!s) return;
      if (s.botTimer) { clearTimeout(s.botTimer); s.botTimer = null; }
      s.suits = [null, null];
      s.turn = 0;
      s.moving = false;
      s.ballInHand = false;
      s.gameOver = false;
      s.isBreakShot = true;
      s.pendingTurnEval = false;
      s.pullPower = 0;
      s.aimAngle = 0;
      // Cue ball at head spot
      const cue = s.balls[0];
      cue.potted = false; cue.dropping = false; cue.dropT = 0;
      cue.x = -HALF_W * 0.52; cue.y = BALL_R; cue.z = 0;
      cue.vx = 0; cue.vz = 0;
      cue.mesh.visible = true; cue.mesh.position.set(cue.x, cue.y, cue.z);
      // Rack 15 balls with 8-ball dead center + mixed solids/stripes corners
      const order = [1, 9, 2, 10, 8, 3, 4, 11, 12, 5, 13, 6, 14, 7, 15];
      const footX = HALF_W * 0.48;
      const dx = BALL_R * Math.sqrt(3) * 1.03;
      const dz = BALL_R * 2.04;
      let idx = 0;
      for (let row = 0; row < 5; row++) {
        for (let col = 0; col <= row; col++) {
          const b = s.balls[order[idx++]];
          b.potted = false; b.dropping = false; b.dropT = 0;
          b.x = footX + row * dx;
          b.y = BALL_R;
          b.z = (col - row / 2) * dz;
          b.vx = 0; b.vz = 0;
          b.rollQ.identity();
          b.mesh.quaternion.identity();
          b.mesh.visible = true;
          b.mesh.position.set(b.x, b.y, b.z);
        }
      }
      updateHUD("🎱 Break shot! Drag on table to aim, pull cue slider to smash!");
    }

    function updateHUD(msg) {
      const s = state; if (!s) return;
      const callout = document.getElementById("poolCallout");
      if (callout && msg) callout.textContent = msg;
      const p1Card = document.getElementById("poolP1Card");
      const p2Card = document.getElementById("poolP2Card");
      const p2Label = document.getElementById("poolP2Label");
      if (p2Label) p2Label.textContent = s.mode === "2p" ? "🎱 Player 2" : "🤖 Pub Bot";
      if (p1Card) p1Card.className = `md:col-span-4 p-3 rounded-xl flex items-center justify-between gap-2 ${s.turn === 0 ? "bg-amber-500/25 border-2 border-amber-400 shadow-[0_0_18px_rgba(251,191,36,0.3)]" : "bg-slate-900/80 border border-slate-700"}`;
      if (p2Card) p2Card.className = `md:col-span-4 p-3 rounded-xl flex items-center justify-between gap-2 ${s.turn === 1 ? "bg-cyan-500/25 border-2 border-cyan-400 shadow-[0_0_18px_rgba(34,211,238,0.3)]" : "bg-slate-900/80 border border-slate-700"}`;
      const suitLabel = (st) => st === "solids" ? "Solids (1–7)" : st === "stripes" ? "Stripes (9–15)" : "Open Table";
      const s1 = document.getElementById("poolP1Suit");
      const s2 = document.getElementById("poolP2Suit");
      if (s1) s1.textContent = suitLabel(s.suits[0]);
      if (s2) s2.textContent = suitLabel(s.suits[1]);
      // Remaining ball dots
      const renderDots = (elId, suit) => {
        const el = document.getElementById(elId); if (!el) return;
        if (!suit) { el.innerHTML = ""; return; }
        const ids = suit === "solids" ? [1,2,3,4,5,6,7] : [9,10,11,12,13,14,15];
        el.innerHTML = ids.map((id) => {
          const alive = !s.balls[id].potted;
          return `<span class="w-4 h-4 rounded-full inline-flex items-center justify-center text-[8px] font-black border ${alive ? "border-white/80 text-white" : "border-slate-700 opacity-25 text-slate-500"}" style="background:${BALL_COLORS[id]}">${id}</span>`;
        }).join("");
      };
      renderDots("poolP1Dots", s.suits[0]);
      renderDots("poolP2Dots", s.suits[1]);
      // Potted tray
      const tray = document.getElementById("poolBallTray");
      if (tray) {
        const potted = s.balls.filter((b) => b.id > 0 && b.potted);
        tray.innerHTML = potted.length
          ? potted.map((b) => `<span class="w-6 h-6 rounded-full inline-flex items-center justify-center text-[10px] font-black border border-white/80 text-white shadow" style="background:${BALL_COLORS[b.id]}">${b.id}</span>`).join("")
          : `<span class="text-[11px] italic text-slate-400">No balls potted yet — smash the break!</span>`;
      }
    }

    function shoot(power01) {
      const s = state; if (!s || s.moving || s.gameOver) return;
      const p = Math.max(0.14, Math.min(1, power01));
      const cue = s.balls[0];
      if (cue.potted) return;
      s.shotFirstHit = null;
      s.shotPotted = [];
      s.shotHitRail = false;
      s.pendingTurnEval = true;
      s.moving = true;
      s.ballInHand = false;
      const spd = p * MAX_SHOT_SPEED;
      cue.vx = Math.cos(s.aimAngle) * spd;
      cue.vz = Math.sin(s.aimAngle) * spd;
      s.cueStrikeAnim = 0.16;
      s.pullPower = 0;
      sfxCueStrike(p);
      // Reset slider bar
      const bar = document.getElementById("poolPowerBar");
      const thumb = document.getElementById("poolCueThumb");
      const pct = document.getElementById("poolPowerPct");
      if (bar) bar.style.width = "0%";
      if (thumb) thumb.style.left = "4px";
      if (pct) pct.textContent = "Rolling…";
    }

    function evaluateTurn() {
      const s = state; if (!s) return;
      s.pendingTurnEval = false;
      const me = s.turn;
      const opp = 1 - me;
      const who = me === 0 ? "Player 1" : (s.mode === "2p" ? "Player 2" : "Pub Bot");
      const nextWho = opp === 0 ? "Player 1" : (s.mode === "2p" ? "Player 2" : "Pub Bot");
      const scratched = s.shotPotted.includes(0);
      const potted8 = s.shotPotted.includes(8);
      const mySuit = s.suits[me];
      const remainingMySuit = mySuit ? s.balls.filter((b) => ballGroup(b.id) === mySuit && !b.potted).length : 7;

      // 8-ball potted?
      if (potted8) {
        s.gameOver = true;
        if (mySuit && remainingMySuit === 0 && !scratched) {
          sfxWinCheer();
          updateHUD(`🏆 ${who} sinks the 8-Ball and WINS!${s.sipRules ? ` ${nextWho} takes a victory sip!` : ""}`);
        } else {
          sfxWinCheer();
          updateHUD(`💀 Early 8-Ball / scratch! ${nextWho} WINS the frame!${s.sipRules ? ` ${who} drinks!` : ""}`);
        }
        return;
      }

      // Check fouls
      let foul = null;
      if (scratched) foul = "Scratch — cue ball potted!";
      else if (s.shotFirstHit === null) foul = "Missed every ball!";
      else if (mySuit) {
        const hitGrp = ballGroup(s.shotFirstHit);
        if (remainingMySuit === 0) {
          if (hitGrp !== "eight") foul = "Must hit the 8-Ball first!";
        } else if (hitGrp !== mySuit) {
          foul = `Hit wrong ball first (you're ${mySuit})!`;
        }
      }
      if (!foul && s.shotPotted.length === 0 && !s.shotHitRail && !s.isBreakShot) {
        foul = "No ball touched a rail!";
      }

      // Assign suits on first legal non-break color pot
      const colorPotted = s.shotPotted.filter((id) => id > 0 && id !== 8);
      let keepTurn = false;
      if (!foul && colorPotted.length > 0) {
        if (!s.suits[0] && !s.isBreakShot) {
          const firstSuit = ballGroup(colorPotted[0]);
          s.suits[me] = firstSuit;
          s.suits[opp] = firstSuit === "solids" ? "stripes" : "solids";
          keepTurn = true;
        } else if (!mySuit) {
          keepTurn = true;
        } else {
          keepTurn = colorPotted.some((id) => ballGroup(id) === mySuit);
        }
      }
      s.isBreakShot = false;

      if (scratched) {
        const cue = s.balls[0];
        cue.potted = false; cue.dropping = false; cue.dropT = 0;
        cue.x = -HALF_W * 0.52; cue.y = BALL_R; cue.z = 0;
        cue.vx = 0; cue.vz = 0;
        cue.mesh.visible = true; cue.mesh.position.set(cue.x, cue.y, cue.z);
      }

      if (foul) {
        s.turn = opp;
        s.ballInHand = true;
        updateHUD(`⚠️ Foul (${foul}) — ${nextWho} gets Ball in Hand!${s.sipRules ? ` ${who} takes a sip!` : ""}`);
      } else if (keepTurn) {
        updateHUD(`🔥 ${who} potted ${colorPotted.length}! Go again!${s.sipRules ? ` ${nextWho} sips!` : ""}`);
      } else {
        s.turn = opp;
        updateHUD(`🎱 ${nextWho}'s turn! Aim on the 3D table & pull cue.`);
      }

      const pct = document.getElementById("poolPowerPct");
      if (pct) pct.textContent = "Drag slider right → release!";

      if (s.mode === "bot" && s.turn === 1 && !s.gameOver) {
        scheduleBotShot();
      }
    }

    function scheduleBotShot() {
      const s = state; if (!s) return;
      updateHUD("🤖 Pub Bot is lining up a shot…");
      s.botTimer = setTimeout(() => {
        if (!state || state.gameOver || state.turn !== 1 || state.moving) return;
        const cue = state.balls[0];
        const mySuit = state.suits[1];
        const targets = state.balls.filter((b) => {
          if (b.id === 0 || b.potted) return false;
          if (!mySuit) return b.id !== 8;
          const rem = state.balls.filter((x) => ballGroup(x.id) === mySuit && !x.potted).length;
          return rem === 0 ? b.id === 8 : ballGroup(b.id) === mySuit;
        });
        if (!targets.length) return;
        // Pick best aligned target->pocket angle
        let bestAngle = 0, bestScore = 1e9;
        targets.forEach((tb) => {
          POCKETS.forEach((pk) => {
            const dx = pk.x - tb.x, dz = pk.z - tb.z;
            const pd = Math.hypot(dx, dz) || 1;
            const gx = tb.x - (dx / pd) * (BALL_R * 2.02);
            const gz = tb.z - (dz / pd) * (BALL_R * 2.02);
            const cx = gx - cue.x, cz = gz - cue.z;
            const cd = Math.hypot(cx, cz) || 1;
            const dot = (cx / cd) * (dx / pd) + (cz / cd) * (dz / pd);
            if (dot < 0.25) return;
            const score = cd + pd - dot * 1.4;
            if (score < bestScore) {
              bestScore = score;
              bestAngle = Math.atan2(cz, cx);
            }
          });
        });
        if (bestScore > 1e8) {
          const tb = targets[0];
          bestAngle = Math.atan2(tb.z - cue.z, tb.x - cue.x);
        }
        // Pub-level human-feeling slight variance
        state.aimAngle = bestAngle + (Math.random() - 0.5) * 0.065;
        state.pullPower = 0.62;
        setTimeout(() => {
          if (state && !state.gameOver && state.turn === 1 && !state.moving) shoot(0.55 + Math.random() * 0.35);
        }, 420);
      }, 850);
    }

    function stepPhysics(dt) {
      const s = state; if (!s) return;
      const h = dt / SUBSTEPS;
      let anyMoving = false;

      for (let step = 0; step < SUBSTEPS; step++) {
        for (const b of s.balls) {
          if (b.potted) continue;
          if (b.dropping) {
            b.dropT += h * 3.4;
            b.y = Math.max(-0.18, BALL_R - b.dropT * 0.22);
            b.x += (b.dropPocket.x - b.x) * Math.min(1, h * 9);
            b.z += (b.dropPocket.z - b.z) * Math.min(1, h * 9);
            if (b.dropT >= 1) {
              b.potted = true; b.dropping = false; b.mesh.visible = false;
            }
            anyMoving = true;
            continue;
          }
          const speed = Math.hypot(b.vx, b.vz);
          if (speed > 0.002) {
            b.x += b.vx * h;
            b.z += b.vz * h;
            // Realistic quaternion rolling
            const axis = new THREE.Vector3(b.vz, 0, -b.vx).normalize();
            const dq = new THREE.Quaternion().setFromAxisAngle(axis, (speed * h) / BALL_R);
            b.rollQ.premultiply(dq);
            // Felt friction
            const drop = FRICTION_PER_SEC * h;
            const ns = Math.max(0, speed - drop * (speed > 0.9 ? 1.15 : 0.85));
            const ratio = ns / speed;
            b.vx *= ratio; b.vz *= ratio;
            anyMoving = true;
          } else {
            b.vx = 0; b.vz = 0;
          }

          // Pocket capture check
          let caught = null;
          for (const pk of POCKETS) {
            if (Math.hypot(b.x - pk.x, b.z - pk.z) < pk.r) { caught = pk; break; }
          }
          if (caught) {
            b.dropping = true; b.dropT = 0; b.dropPocket = caught;
            b.vx = 0; b.vz = 0;
            if (!s.shotPotted.includes(b.id)) s.shotPotted.push(b.id);
            sfxPocketDrop();
            continue;
          }

          // Cushion bounce with slight English side-spin curve!
          const maxX = HALF_W - BALL_R, maxZ = HALF_H - BALL_R;
          if (b.x < -maxX) { b.x = -maxX; b.vx = Math.abs(b.vx) * RAIL_RESTITUTION; if (b.id === 0) b.vz += s.spinX * 0.25; s.shotHitRail = true; if (Math.abs(b.vx) > 0.2) sfxRailThump(Math.abs(b.vx)); }
          if (b.x >  maxX) { b.x =  maxX; b.vx = -Math.abs(b.vx) * RAIL_RESTITUTION; if (b.id === 0) b.vz -= s.spinX * 0.25; s.shotHitRail = true; if (Math.abs(b.vx) > 0.2) sfxRailThump(Math.abs(b.vx)); }
          if (b.z < -maxZ) { b.z = -maxZ; b.vz = Math.abs(b.vz) * RAIL_RESTITUTION; if (b.id === 0) b.vx -= s.spinX * 0.25; s.shotHitRail = true; if (Math.abs(b.vz) > 0.2) sfxRailThump(Math.abs(b.vz)); }
          if (b.z >  maxZ) { b.z =  maxZ; b.vz = -Math.abs(b.vz) * RAIL_RESTITUTION; if (b.id === 0) b.vx += s.spinX * 0.25; s.shotHitRail = true; if (Math.abs(b.vz) > 0.2) sfxRailThump(Math.abs(b.vz)); }
        }

        // Elastic ball-to-ball collisions
        for (let i = 0; i < s.balls.length; i++) {
          const a = s.balls[i]; if (a.potted || a.dropping) continue;
          for (let j = i + 1; j < s.balls.length; j++) {
            const b = s.balls[j]; if (b.potted || b.dropping) continue;
            const dx = b.x - a.x, dz = b.z - a.z;
            const dist = Math.hypot(dx, dz);
            const minD = BALL_R * 2;
            if (dist < minD && dist > 1e-6) {
              const nx = dx / dist, nz = dz / dist;
              const overlap = (minD - dist) * 0.505;
              a.x -= nx * overlap; a.z -= nz * overlap;
              b.x += nx * overlap; b.z += nz * overlap;
              const rvx = b.vx - a.vx, rvz = b.vz - a.vz;
              const vn = rvx * nx + rvz * nz;
              if (vn < 0) {
                const imp = -(1 + BALL_RESTITUTION) * vn * 0.5;
                a.vx -= imp * nx; a.vz -= imp * nz;
                b.vx += imp * nx; b.vz += imp * nz;
                if (s.shotFirstHit === null && (a.id === 0 || b.id === 0)) {
                  s.shotFirstHit = a.id === 0 ? b.id : a.id;
                  // Apply topspin / backspin follow-through on first impact!
                  const cue = a.id === 0 ? a : b;
                  const follow = s.spinY * 0.72 * Math.abs(imp);
                  cue.vx += nx * follow;
                  cue.vz += nz * follow;
                }
                if (Math.abs(vn) > 0.14) sfxBallClack(Math.abs(vn));
              }
            }
          }
        }
      }

      // Sync meshes
      for (const b of s.balls) {
        if (b.potted) continue;
        b.mesh.position.set(b.x, b.y, b.z);
        b.mesh.quaternion.copy(b.rollQ);
      }

      s.moving = anyMoving;
      if (!anyMoving && s.pendingTurnEval) evaluateTurn();
    }

    function updateAimAndCue(dt) {
      const s = state; if (!s) return;
      const cue = s.balls[0];
      const showCue = !s.moving && !s.gameOver && !cue.potted && (s.mode === "2p" || s.turn === 0 || s.pullPower > 0);
      s.cueGroup.visible = showCue || s.cueStrikeAnim > 0;
      if (s.cueStrikeAnim > 0) s.cueStrikeAnim = Math.max(0, s.cueStrikeAnim - dt);

      if (showCue || s.cueStrikeAnim > 0) {
        const pull = s.cueStrikeAnim > 0 ? -0.025 : s.pullPower * 0.28;
        s.cueGroup.position.set(
          cue.x - Math.cos(s.aimAngle) * (BALL_R + 0.012 + pull),
          BALL_R + 0.055,
          cue.z - Math.sin(s.aimAngle) * (BALL_R + 0.012 + pull)
        );
        s.cueGroup.rotation.set(0, -s.aimAngle, -0.095);
      }

      // Ghost-ball aiming raycast
      if (!showCue || (s.mode === "bot" && s.turn === 1)) {
        s.aimDots.forEach((d) => { d.visible = false; });
        s.ghostRing.visible = false;
        s.targetDots.forEach((d) => { d.visible = false; });
        return;
      }
      const dx = Math.cos(s.aimAngle), dz = Math.sin(s.aimAngle);
      let bestT = 2.6, hitBall = null;
      for (const b of s.balls) {
        if (b.id === 0 || b.potted || b.dropping) continue;
        const fx = b.x - cue.x, fz = b.z - cue.z;
        const proj = fx * dx + fz * dz;
        if (proj <= 0) continue;
        const perp2 = fx * fx + fz * fz - proj * proj;
        const rSum = BALL_R * 2;
        if (perp2 < rSum * rSum) {
          const hitT = proj - Math.sqrt(rSum * rSum - perp2);
          if (hitT > 0 && hitT < bestT) { bestT = hitT; hitBall = b; }
        }
      }
      // Clamp to table rails
      if (!hitBall) {
        if (dx > 0) bestT = Math.min(bestT, (HALF_W - BALL_R - cue.x) / dx);
        if (dx < 0) bestT = Math.min(bestT, (-HALF_W + BALL_R - cue.x) / dx);
        if (dz > 0) bestT = Math.min(bestT, (HALF_H - BALL_R - cue.z) / dz);
        if (dz < 0) bestT = Math.min(bestT, (-HALF_H + BALL_R - cue.z) / dz);
      }
      const ex = cue.x + dx * bestT, ez = cue.z + dz * bestT;
      const numDots = s.aimDots.length;
      for (let i = 0; i < numDots; i++) {
        const frac = (i + 1) / (numDots + 1);
        const dotDist = frac * bestT;
        if (dotDist < BALL_R * 1.4) { s.aimDots[i].visible = false; continue; }
        s.aimDots[i].visible = true;
        s.aimDots[i].position.set(cue.x + dx * dotDist, 0.012, cue.z + dz * dotDist);
      }

      if (hitBall) {
        s.ghostRing.visible = true;
        s.ghostRing.position.set(ex, 0.009, ez);
        const nx = hitBall.x - ex, nz = hitBall.z - ez;
        const nd = Math.hypot(nx, nz) || 1;
        const guideLen = s.easyAim ? 0.56 : 0.28;
        s.targetDots.forEach((td, i) => {
          const frac = (i + 1) / s.targetDots.length;
          td.visible = true;
          td.position.set(hitBall.x + (nx / nd) * guideLen * frac, 0.013, hitBall.z + (nz / nd) * guideLen * frac);
        });
      } else {
        s.ghostRing.visible = false;
        s.targetDots.forEach((td) => { td.visible = false; });
      }
    }

    // Pointer aim & Ball-in-Hand on 3D table
    function getTablePoint(clientX, clientY) {
      const s = state; if (!s) return null;
      const rect = s.renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      s.raycaster.setFromCamera(ndc, s.camera);
      const hit = new THREE.Vector3();
      return s.raycaster.ray.intersectPlane(s.groundPlane, hit) ? hit : null;
    }

    function onTablePointerDown(e) {
      const s = state; if (!s || s.moving || s.gameOver) return;
      if (s.mode === "bot" && s.turn === 1) return;
      const pt = getTablePoint(e.clientX, e.clientY); if (!pt) return;
      const cue = s.balls[0];
      if (s.ballInHand && Math.hypot(pt.x - cue.x, pt.z - cue.z) < 0.14) {
        s.draggingBIH = true;
      } else {
        s.draggingTable = true;
        s.aimAngle = Math.atan2(pt.z - cue.z, pt.x - cue.x);
      }
      e.preventDefault();
    }
    function onTablePointerMove(e) {
      const s = state; if (!s || (!s.draggingTable && !s.draggingBIH)) return;
      const pt = getTablePoint(e.clientX, e.clientY); if (!pt) return;
      const cue = s.balls[0];
      if (s.draggingBIH) {
        cue.x = Math.max(-HALF_W + BALL_R + 0.01, Math.min(HALF_W - BALL_R - 0.01, pt.x));
        cue.z = Math.max(-HALF_H + BALL_R + 0.01, Math.min(HALF_H - BALL_R - 0.01, pt.z));
        cue.mesh.position.set(cue.x, BALL_R, cue.z);
      } else {
        s.aimAngle = Math.atan2(pt.z - cue.z, pt.x - cue.x);
      }
    }
    function onTablePointerUp() {
      if (!state) return;
      state.draggingTable = false;
      state.draggingBIH = false;
    }
    renderer.domElement.addEventListener("pointerdown", onTablePointerDown);
    window.addEventListener("pointermove", onTablePointerMove);
    window.addEventListener("pointerup", onTablePointerUp);

    function onResize() {
      const s = state; if (!s) return;
      const w = Math.max(320, s.containerEl.clientWidth || 900);
      const h = Math.round(Math.min(540, Math.max(260, w * 0.56)));
      s.camera.aspect = w / h;
      s.camera.updateProjectionMatrix();
      s.renderer.setSize(w, h);
    }
    window.addEventListener("resize", onResize);

    // Wire existing Pro Cue Bar DOM controls cleanly
    const cueTrack = document.getElementById("poolCueTrack");
    const powerBar = document.getElementById("poolPowerBar");
    const cueThumb = document.getElementById("poolCueThumb");
    const powerPct = document.getElementById("poolPowerPct");
    let pullingSlider = false;
    const setSlider = (clientX) => {
      if (!cueTrack || !state || state.moving || state.gameOver) return;
      const rect = cueTrack.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      state.pullPower = ratio;
      if (powerBar) powerBar.style.width = `${(ratio * 100).toFixed(1)}%`;
      if (cueThumb) cueThumb.style.left = `${Math.max(4, ratio * (rect.width - (cueThumb.offsetWidth || 120) - 4))}px`;
      if (powerPct) powerPct.textContent = ratio < 0.08 ? "Cancel (release here)" : `Power: ${Math.round(ratio * 100)}% — release to shoot!`;
    };
    const onCueDown = (e) => {
      if (!state || state.moving || state.gameOver || (state.mode === "bot" && state.turn === 1)) return;
      pullingSlider = true;
      setSlider(e.clientX);
      e.preventDefault();
    };
    const onCueMove = (e) => { if (pullingSlider) setSlider(e.clientX); };
    const onCueUp = () => {
      if (!pullingSlider) return;
      pullingSlider = false;
      if (state && state.pullPower >= 0.09) shoot(state.pullPower);
      else if (state) {
        state.pullPower = 0;
        if (powerBar) powerBar.style.width = "0%";
        if (cueThumb) cueThumb.style.left = "4px";
        if (powerPct) powerPct.textContent = "Drag slider right → release!";
      }
    };
    if (cueTrack) {
      cueTrack.addEventListener("pointerdown", onCueDown);
      window.addEventListener("pointermove", onCueMove);
      window.addEventListener("pointerup", onCueUp);
    }

    state.cleanupFns = [
      () => renderer.domElement.removeEventListener("pointerdown", onTablePointerDown),
      () => window.removeEventListener("pointermove", onTablePointerMove),
      () => window.removeEventListener("pointerup", onTablePointerUp),
      () => window.removeEventListener("resize", onResize),
      () => cueTrack?.removeEventListener("pointerdown", onCueDown),
      () => window.removeEventListener("pointermove", onCueMove),
      () => window.removeEventListener("pointerup", onCueUp)
    ];

    state.rackBalls = rackBalls;
    state.shoot = shoot;
    state.applyCamera = applyCamera;
    state.updateHUD = updateHUD;

    rackBalls();

    function loop(now) {
      if (!state) return;
      const dt = Math.min(0.035, (now - state.lastT) / 1000);
      state.lastT = now;
      stepPhysics(dt);
      updateAimAndCue(dt);
      state.renderer.render(state.scene, state.camera);
      state.rafId = requestAnimationFrame(loop);
    }
    state.rafId = requestAnimationFrame(loop);
  }

  function unmount() {
    if (!state) return;
    cancelAnimationFrame(state.rafId);
    if (state.botTimer) clearTimeout(state.botTimer);
    (state.cleanupFns || []).forEach((fn) => { try { fn(); } catch {} });
    try { state.renderer.dispose(); } catch {}
    state.containerEl.innerHTML = "";
    state = null;
  }

  window.DM_POOL_3D = {
    mount: initOrMount,
    unmount,
    isMounted: () => !!state,
    reset: () => state?.rackBalls(),
    setMode: (mode) => {
      if (!state) return;
      state.mode = mode === "2p" ? "2p" : "bot";
      state.rackBalls();
    },
    toggleSip: () => {
      if (!state) return false;
      state.sipRules = !state.sipRules;
      return state.sipRules;
    },
    toggleAim: () => {
      if (!state) return false;
      state.easyAim = !state.easyAim;
      return state.easyAim;
    },
    toggleCamera: () => {
      if (!state) return "3d";
      state.camMode = state.camMode === "3d" ? "top" : "3d";
      state.applyCamera();
      return state.camMode;
    },
    setSpin: (sx, sy) => { if (state) { state.spinX = sx; state.spinY = sy; } },
    nudgeAim: (delta) => { if (state && !state.moving) state.aimAngle += delta; },
    smashBreak: () => {
      if (!state || state.moving || state.gameOver) return;
      if (state.mode === "bot" && state.turn === 1) return;
      state.shoot(0.95);
    }
  };
})();
