/* The Drunken Masterpiece — True 3D Pub Beer Pong Pro (Three.js, self-hosted)
 * 100% client-side: ZERO sign-ins, ZERO external servers, ZERO timeouts, ZERO ads.
 * Supports 2P / 3P / 4P Pass & Play AND vs Pub Bot. Keeps jukebox playing live.
 */
(function () {
  "use strict";

  const TABLE_W = 1.68;
  const TABLE_L = 3.85;
  const HALF_W = TABLE_W / 2;
  const HALF_L = TABLE_L / 2;
  const CUP_TOP_R = 0.095;
  const CUP_BOT_R = 0.062;
  const CUP_H = 0.245;
  const BALL_R = 0.044;
  const GRAVITY = -9.8;
  const SUBSTEPS = 4;

  // Synthesized realistic Web Audio SFX
  let audioCtx = null;
  function getAudio() {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
    } catch {}
    return audioCtx;
  }
  function sfxThrow() {
    const ctx = getAudio(); if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(520, t + 0.07);
    g.gain.setValueAtTime(0.06, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    osc.connect(g).connect(ctx.destination);
    osc.start(t); osc.stop(t + 0.09);
  }
  function sfxTableBounce(vy) {
    const ctx = getAudio(); if (!ctx) return;
    const vol = Math.min(0.24, Math.max(0.04, Math.abs(vy) * 0.055));
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(1150 + Math.random() * 200, t);
    osc.frequency.exponentialRampToValueAtTime(580, t + 0.042);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    osc.connect(g).connect(ctx.destination);
    osc.start(t); osc.stop(t + 0.055);
  }
  function sfxRimClink() {
    const ctx = getAudio(); if (!ctx) return;
    const t = ctx.currentTime;
    [980, 1420].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f + Math.random() * 90, t + i * 0.015);
      osc.frequency.exponentialRampToValueAtTime(f * 0.72, t + 0.06 + i * 0.015);
      g.gain.setValueAtTime(0.11, t + i * 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.075 + i * 0.015);
      osc.connect(g).connect(ctx.destination);
      osc.start(t + i * 0.015); osc.stop(t + 0.085 + i * 0.015);
    });
  }
  function sfxBeerSplash(isBounce) {
    const ctx = getAudio(); if (!ctx) return;
    const t = ctx.currentTime;
    // Deep plonk
    const pl = ctx.createOscillator();
    const pg = ctx.createGain();
    pl.type = "sine";
    pl.frequency.setValueAtTime(240, t);
    pl.frequency.exponentialRampToValueAtTime(480, t + 0.09);
    pg.gain.setValueAtTime(0.24, t);
    pg.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    pl.connect(pg).connect(ctx.destination);
    pl.start(t); pl.stop(t + 0.15);
    // Frothy splash noise
    const bufLen = Math.floor(ctx.sampleRate * 0.28);
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufLen, 1.8);
    const ns = ctx.createBufferSource(); ns.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 1100; f.Q.value = 0.75;
    const ng = ctx.createGain(); ng.gain.value = isBounce ? 0.34 : 0.24;
    ns.connect(f).connect(ng).connect(ctx.destination);
    ns.start(t);
    // Victory chime on bounce-in
    if (isBounce) {
      [523.25, 659.25, 783.99].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.value = freq;
        const s = t + 0.08 + i * 0.06;
        g.gain.setValueAtTime(0.14, s);
        g.gain.exponentialRampToValueAtTime(0.001, s + 0.26);
        osc.connect(g).connect(ctx.destination);
        osc.start(s); osc.stop(s + 0.28);
      });
    }
  }
  function sfxWinCheer() {
    const ctx = getAudio(); if (!ctx) return;
    const t = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      const s = t + i * 0.095;
      osc.frequency.setValueAtTime(freq, s);
      g.gain.setValueAtTime(0.14, s);
      g.gain.exponentialRampToValueAtTime(0.001, s + 0.38);
      osc.connect(g).connect(ctx.destination);
      osc.start(s); osc.stop(s + 0.4);
    });
  }

  function makeOakTableTexture() {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 1024;
    const ctx = c.getContext("2d");
    const plankCount = 8;
    const pw = 512 / plankCount;
    for (let i = 0; i < plankCount; i++) {
      const base = 78 + (i % 3) * 14 + Math.floor(Math.random() * 10);
      const g = ctx.createLinearGradient(i * pw, 0, (i + 1) * pw, 0);
      g.addColorStop(0, `rgb(${base - 18},${Math.round(base * 0.56)},${Math.round(base * 0.28)})`);
      g.addColorStop(0.5, `rgb(${base + 14},${Math.round(base * 0.72)},${Math.round(base * 0.36)})`);
      g.addColorStop(1, `rgb(${base - 20},${Math.round(base * 0.52)},${Math.round(base * 0.26)})`);
      ctx.fillStyle = g;
      ctx.fillRect(i * pw, 0, pw, 1024);
      // Wood grain streaks
      for (let s = 0; s < 14; s++) {
        ctx.strokeStyle = `rgba(30,12,4,${0.08 + Math.random() * 0.14})`;
        ctx.lineWidth = 1 + Math.random() * 1.5;
        const x = i * pw + Math.random() * pw;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.bezierCurveTo(x + Math.random() * 8 - 4, 340, x + Math.random() * 8 - 4, 680, x, 1024);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(18,8,2,0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(i * pw, 0); ctx.lineTo(i * pw, 1024); ctx.stroke();
    }
    // Painted tournament court lines + center emblem
    ctx.strokeStyle = "rgba(253,224,71,0.55)";
    ctx.lineWidth = 8;
    ctx.strokeRect(18, 18, 476, 988);
    ctx.beginPath(); ctx.moveTo(18, 512); ctx.lineTo(494, 512); ctx.stroke();
    ctx.beginPath(); ctx.arc(256, 512, 82, 0, Math.PI * 2); ctx.stroke();
    ctx.save();
    ctx.fillStyle = "rgba(254,243,199,0.22)";
    ctx.font = "900 32px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("DRUNKEN", 256, 502);
    ctx.fillText("MASTERPIECE", 256, 536);
    ctx.restore();
    // Subtle dark vignette edges
    const vg = ctx.createRadialGradient(256, 512, 120, 256, 512, 590);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,0,0,0.45)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, 512, 1024);

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 8;
    return tex;
  }

  function makeSoloCupGroup() {
    const g = new THREE.Group();
    // Outer red glossy cup
    const outerGeo = new THREE.CylinderGeometry(CUP_TOP_R, CUP_BOT_R, CUP_H, 28, 1, true);
    const outerMat = new THREE.MeshStandardMaterial({
      color: 0xdc1e2a, roughness: 0.24, metalness: 0.08, side: THREE.FrontSide
    });
    const outer = new THREE.Mesh(outerGeo, outerMat);
    outer.position.y = CUP_H / 2;
    outer.castShadow = true;
    outer.receiveShadow = true;
    g.add(outer);

    // Classic horizontal cup grip ridges
    [0.09, 0.13, 0.195].forEach((ry) => {
      const t = ry / CUP_H;
      const rr = CUP_BOT_R + (CUP_TOP_R - CUP_BOT_R) * t + 0.0025;
      const rib = new THREE.Mesh(
        new THREE.TorusGeometry(rr, 0.0038, 6, 28),
        outerMat
      );
      rib.rotation.x = Math.PI / 2;
      rib.position.y = ry;
      g.add(rib);
    });

    // Crisp white inner wall + rolled white lip
    const innerGeo = new THREE.CylinderGeometry(CUP_TOP_R * 0.985, CUP_BOT_R * 0.97, CUP_H * 0.99, 28, 1, true);
    const inner = new THREE.Mesh(innerGeo, new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4, side: THREE.BackSide }));
    inner.position.y = CUP_H / 2;
    g.add(inner);

    const lip = new THREE.Mesh(
      new THREE.TorusGeometry(CUP_TOP_R, 0.008, 10, 28),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.28 })
    );
    lip.rotation.x = Math.PI / 2;
    lip.position.y = CUP_H;
    g.add(lip);

    // Golden amber beer surface + frothy foam ring inside cup
    const beerLevel = CUP_H * 0.62;
    const beerR = CUP_BOT_R + (CUP_TOP_R - CUP_BOT_R) * 0.61;
    const beer = new THREE.Mesh(
      new THREE.CircleGeometry(beerR, 24),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.14, metalness: 0.1 })
    );
    beer.rotation.x = -Math.PI / 2;
    beer.position.y = beerLevel;
    g.add(beer);
    const foam = new THREE.Mesh(
      new THREE.RingGeometry(beerR * 0.68, beerR * 0.98, 24),
      new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.8 })
    );
    foam.rotation.x = -Math.PI / 2;
    foam.position.y = beerLevel + 0.002;
    g.add(foam);

    return g;
  }

  let state = null;

  function makeCupPositions(count) {
    const rows = count === 10 ? 4 : 3;
    const spacingX = CUP_TOP_R * 2.18;
    const spacingZ = CUP_TOP_R * 1.92;
    const baseZ = -HALF_L + 0.36;
    const arr = [];
    for (let r = 0; r < rows; r++) {
      const z = baseZ + (rows - 1 - r) * spacingZ;
      for (let c = 0; c <= r; c++) {
        const x = (c - r / 2) * spacingX;
        arr.push({ x, z });
      }
    }
    return arr;
  }

  function initOrMount(containerEl, opts) {
    if (!window.THREE) throw new Error("Three.js not loaded");
    if (state) unmount();

    const width = Math.max(300, containerEl.clientWidth || 560);
    const height = Math.round(Math.min(500, Math.max(290, width * 0.78)));

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance", alpha: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.style.cssText = "width:100%;height:auto;display:block;border-radius:14px;touch-action:none;cursor:grab;background:linear-gradient(180deg, rgba(16,8,4,0.45) 0%, rgba(10,5,2,0.78) 65%, rgba(6,3,1,0.92) 100%), url('./assets/bgs/irish.webp') center/cover no-repeat;";
    containerEl.innerHTML = "";
    containerEl.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.05, 25);

    // Cozy British pub overhead Edison lighting
    scene.add(new THREE.HemisphereLight(0xffe7bc, 0x1a1026, 0.48));
    const lamp = new THREE.SpotLight(0xfff0c8, 1.85, 12, Math.PI * 0.5, 0.55, 1.1);
    lamp.position.set(0, 3.0, -0.35);
    lamp.castShadow = true;
    lamp.shadow.mapSize.set(1024, 1024);
    lamp.shadow.bias = -0.0005;
    scene.add(lamp);
    const neonL = new THREE.PointLight(0xf59e0b, 0.9, 8);
    neonL.position.set(-2.2, 1.7, -2.5);
    scene.add(neonL);
    const neonR = new THREE.PointLight(0xa855f7, 0.8, 8);
    neonR.position.set(2.2, 1.7, -2.5);
    scene.add(neonR);

    // Oak Beer Pong table
    const tableTex = makeOakTableTexture();
    const tableTop = new THREE.Mesh(
      new THREE.BoxGeometry(TABLE_W, 0.10, TABLE_L),
      new THREE.MeshStandardMaterial({ map: tableTex, roughness: 0.28, metalness: 0.06 })
    );
    tableTop.position.y = -0.05;
    tableTop.receiveShadow = true;
    tableTop.castShadow = true;
    scene.add(tableTop);

    // Warm dark wooden pub rim & apron
    const apronMat = new THREE.MeshStandardMaterial({ color: 0x3b1b0a, roughness: 0.45 });
    const apron = new THREE.Mesh(new THREE.BoxGeometry(TABLE_W + 0.08, 0.14, TABLE_L + 0.08), apronMat);
    apron.position.y = -0.095;
    scene.add(apron);

    // Glowing overhead hanging lamp shade lowered slightly into frame for real pub atmosphere!
    const shade = new THREE.Mesh(
      new THREE.ConeGeometry(0.46, 0.24, 24, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x0c4a2e, roughness: 0.26, metalness: 0.7, side: THREE.DoubleSide })
    );
    shade.position.set(0, 1.62, -1.1);
    scene.add(shade);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 14, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff3b0 })
    );
    bulb.position.set(0, 1.50, -1.1);
    scene.add(bulb);

    // Ping-pong ball
    const ballMesh = new THREE.Mesh(
      new THREE.SphereGeometry(BALL_R, 24, 18),
      new THREE.MeshStandardMaterial({ color: 0xffedd5, emissive: 0xf97316, emissiveIntensity: 0.18, roughness: 0.22, metalness: 0.05 })
    );
    ballMesh.castShadow = true;
    scene.add(ballMesh);

    // Glowing 3D parabolic dotted trajectory preview
    const arcDots = [];
    const arcGeo = new THREE.SphereGeometry(0.016, 10, 8);
    for (let i = 0; i < 20; i++) {
      const m = new THREE.Mesh(
        arcGeo,
        new THREE.MeshBasicMaterial({ color: i > 14 ? 0xfbbf24 : 0x38bdf8, transparent: true, opacity: 0.82 - i * 0.032 })
      );
      m.visible = false;
      scene.add(m);
      arcDots.push(m);
    }

    // Target landing ring on cup plane
    const landRing = new THREE.Mesh(
      new THREE.RingGeometry(0.05, 0.085, 22),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
    );
    landRing.rotation.x = -Math.PI / 2;
    landRing.position.y = CUP_H + 0.008;
    landRing.visible = false;
    scene.add(landRing);

    // Beer splash droplet particles
    const splashParticles = [];
    const dropGeo = new THREE.SphereGeometry(0.015, 7, 6);
    for (let i = 0; i < 26; i++) {
      const pm = new THREE.Mesh(
        dropGeo,
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfbbf24 : 0xfffbeb, transparent: true, opacity: 0.95 })
      );
      pm.visible = false;
      scene.add(pm);
      splashParticles.push({ mesh: pm, vx: 0, vy: 0, vz: 0, life: 0 });
    }

    const cupGroupRoot = new THREE.Group();
    scene.add(cupGroupRoot);

    const PLAYERS_DEF = [
      { label: "Player 1", emoji: "🍺", color: "#fbbf24" },
      { label: "Player 2", emoji: "🥃", color: "#38bdf8" },
      { label: "Player 3", emoji: "🍹", color: "#f472b6" },
      { label: "Player 4", emoji: "🍷", color: "#4ade80" }
    ];

    state = {
      containerEl, renderer, scene, camera, opts: opts || {},
      tableTop, ballMesh, arcDots, landRing, splashParticles, cupGroupRoot,
      playerCount: 2, // 2 | 3 | 4
      vsBot: false,
      cupCount: 6, // 6 | 10
      camHigh: false,
      players: [],
      turn: 0,
      phase: "aim", // "aim" | "flight" | "wait" | "over"
      ball: { x: 0, y: 0.34, z: HALF_L - 0.35, vx: 0, vy: 0, vz: 0, bounced: false },
      aimYaw: 0, // left-right angle
      aimPower: 0.72, // 0..1
      aimArc: 0.52, // arc loft
      dragging: false,
      dragStartX: 0, dragStartY: 0,
      dragCurX: 0, dragCurY: 0,
      camPos: new THREE.Vector3(0, 1.32, HALF_L + 1.05),
      camLook: new THREE.Vector3(0, 0.16, -0.55),
      camTargetPos: new THREE.Vector3(0, 1.32, HALF_L + 1.05),
      camTargetLook: new THREE.Vector3(0, 0.16, -0.55),
      botTimer: null,
      waitTimer: null,
      rafId: 0,
      lastT: performance.now(),
      PLAYERS_DEF
    };

    function clearCupsForRack(cups) {
      while (state.cupGroupRoot.children.length) state.cupGroupRoot.remove(state.cupGroupRoot.children[0]);
      cups.forEach((cup) => {
        if (cup.alive) {
          cup.mesh.visible = true;
          cup.mesh.position.set(cup.x, 0, cup.z);
          cup.mesh.rotation.set(0, 0, 0);
          state.cupGroupRoot.add(cup.mesh);
        }
      });
    }

    function createPlayers() {
      const s = state; if (!s) return;
      s.players = [];
      for (let i = 0; i < s.playerCount; i++) {
        const isBot = s.vsBot && i === 1 && s.playerCount === 2;
        const custom = s.customNames && s.customNames[i];
        const pos = makeCupPositions(s.cupCount);
        const cups = pos.map((p, idx) => ({
          id: idx, x: p.x, z: p.z, alive: true, wobble: 0, sinkT: 0, mesh: makeSoloCupGroup()
        }));
        s.players.push({
          name: isBot ? "Pub Bot" : (custom?.name || PLAYERS_DEF[i].label),
          emoji: isBot ? "🤖" : (custom?.emoji || PLAYERS_DEF[i].emoji),
          color: PLAYERS_DEF[i].color,
          isBot,
          cups,
          drinks: 0,
          streak: 0,
          shots: 0,
          sunk: 0
        });
      }
      s.turn = 0;
      s.phase = "aim";
      showOpponentRack();
      resetBall();
      updateUI(`🏓 ${s.players[0].emoji} ${s.players[0].name}'s Throw — Drag back from the ball & lob!`);
    }

    function targetPlayerIndex() {
      const s = state;
      return (s.turn + 1) % s.players.length;
    }

    function showOpponentRack() {
      const s = state; if (!s) return;
      const tgt = s.players[targetPlayerIndex()];
      if (tgt) clearCupsForRack(tgt.cups);
    }

    function resetBall() {
      const s = state; if (!s) return;
      s.ball.x = 0;
      s.ball.y = 0.36;
      s.ball.z = HALF_L - 0.34;
      s.ball.vx = 0; s.ball.vy = 0; s.ball.vz = 0;
      s.ball.bounced = false;
      s.ballMesh.visible = true;
      s.ballMesh.position.set(s.ball.x, s.ball.y, s.ball.z);
      s.aimYaw = 0;
      s.aimPower = 0.72;
      s.camTargetPos.set(0, s.camHigh ? 1.85 : 1.08, HALF_L + (s.camHigh ? 1.05 : 0.88));
      s.camTargetLook.set(0, 0.16, -0.82);
    }

    function computeLaunchVel(yaw, power, loft) {
      const speed = 3.25 + power * 3.15;
      const pitch = 0.42 + loft * 0.42;
      const horiz = Math.cos(pitch) * speed;
      return {
        vx: Math.sin(yaw) * horiz,
        vy: Math.sin(pitch) * speed,
        vz: -Math.cos(yaw) * horiz
      };
    }

    function spawnSplash(x, z) {
      state.splashParticles.forEach((p, i) => {
        const ang = (Math.PI * 2 * i) / state.splashParticles.length + Math.random() * 0.3;
        const spd = 0.8 + Math.random() * 1.45;
        p.mesh.visible = true;
        p.mesh.position.set(x, CUP_H + 0.02, z);
        p.vx = Math.cos(ang) * spd;
        p.vy = 1.9 + Math.random() * 2.1;
        p.vz = Math.sin(ang) * spd;
        p.life = 0.72;
      });
    }

    function launchShot(yaw, power, loft) {
      const s = state; if (!s || s.phase !== "aim") return;
      const vel = computeLaunchVel(yaw, power, loft);
      s.ball.vx = vel.vx; s.ball.vy = vel.vy; s.ball.vz = vel.vz;
      s.ball.bounced = false;
      s.phase = "flight";
      s.players[s.turn].shots++;
      s.arcDots.forEach((d) => { d.visible = false; });
      s.landRing.visible = false;
      s.camTargetPos.set(vel.vx * 0.18, s.camHigh ? 2.15 : 1.18, 0.95);
      s.camTargetLook.set(vel.vx * 0.25, 0.15, -HALF_L + 0.65);
      sfxThrow();
    }

    function updateUI(msg) {
      const s = state; if (!s) return;
      const callout = document.getElementById("pongCallout");
      if (callout && msg) callout.textContent = msg;
      const grid = document.getElementById("pongScoreGrid");
      if (grid) {
        grid.innerHTML = s.players.map((p, idx) => {
          const left = p.cups.filter((c) => c.alive).length;
          const active = idx === s.turn && s.phase !== "over";
          return `
            <div class="p-2.5 rounded-xl border ${active ? "bg-amber-500/25 border-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.35)]" : "bg-black/60 border-amber-400/25"} text-xs space-y-0.5">
              <div class="flex items-center justify-between gap-1 font-black" style="color:${p.color}">
                <span class="truncate">${p.emoji} ${p.name}</span>
                ${p.streak >= 2 ? `<span class="text-[10px]">🔥${p.streak}</span>` : ""}
              </div>
              <div class="flex items-center justify-between text-[11px] text-amber-100/85">
                <span>Cups: <strong>${left}/${s.cupCount}</strong></span>
                <span>Drinks: <strong>${p.drinks}</strong></span>
              </div>
            </div>
          `;
        }).join("");
      }
      // Update cup toggle / bot button styling
      const botBtn = document.getElementById("pong3dBotBtn");
      if (botBtn) {
        botBtn.textContent = s.vsBot ? "🤖 vs Bot: ON" : "👥 Pass & Play";
        botBtn.className = s.vsBot
          ? "min-h-[38px] px-3 py-1 rounded-xl bg-cyan-500 text-slate-950 font-black text-xs cursor-pointer"
          : "min-h-[38px] px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 border border-cyan-400/45 text-cyan-200 font-bold text-xs cursor-pointer";
      }
    }

    function finishShot(result, cupHit) {
      const s = state; if (!s) return;
      s.phase = "wait";
      const shooter = s.players[s.turn];
      const targetIdx = targetPlayerIndex();
      const target = s.players[targetIdx];

      if (result === "sink" && cupHit) {
        const penalty = s.ball.bounced ? 2 : 1;
        cupHit.alive = false;
        cupHit.sinkT = 0.01;
        shooter.sunk++;
        shooter.streak++;
        target.drinks += penalty;
        spawnSplash(cupHit.x, cupHit.z);
        sfxBeerSplash(s.ball.bounced);

        const left = target.cups.filter((c) => c.alive).length;
        if (left === 0) {
          s.phase = "over";
          sfxWinCheer();
          updateUI(`🏆 ${shooter.emoji} ${shooter.name} CLEARS THE TABLE & WINS! ${target.name} finishes their pint!`);
          return;
        }
        const fire = shooter.streak >= 3 ? " 🔥 ON FIRE — ROLL BACK!" : shooter.streak === 2 ? " 🔥 Heating up!" : "";
        updateUI(s.ball.bounced
          ? `💥 BOUNCE-IN!! ${target.name} DRINKS ${penalty}!!${fire}`
          : `🎯 SPLASH! ${shooter.name} sinks a cup — ${target.name} drinks ${penalty}!${fire}`);
      } else {
        shooter.streak = 0;
        updateUI(result === "rim"
          ? `😬 Ooooh, RIMMED OUT! ${target.emoji} ${target.name}'s turn next!`
          : `💨 Missed! Pass to ${target.emoji} ${target.name}!`);
      }

      s.waitTimer = setTimeout(() => {
        if (!state || state.phase === "over") return;
        // Keep turn on Heating Up / On Fire (3-streak), else pass to next player!
        if (!(result === "sink" && shooter.streak >= 3)) {
          state.turn = targetIdx;
        }
        showOpponentRack();
        resetBall();
        state.phase = "aim";
        const cur = state.players[state.turn];
        updateUI(`🏓 ${cur.emoji} ${cur.name}'s Throw — Drag back from ball & lob!`);
        if (cur.isBot) scheduleBotThrow();
      }, 1400);
    }

    function scheduleBotThrow() {
      const s = state; if (!s) return;
      s.botTimer = setTimeout(() => {
        if (!state || state.phase !== "aim") return;
        const tgt = state.players[targetPlayerIndex()];
        const alive = tgt.cups.filter((c) => c.alive);
        if (!alive.length) return;
        const cup = alive[Math.floor(Math.random() * alive.length)];
        const aimYaw = Math.atan2(cup.x, HALF_L - 0.34 - cup.z) + (Math.random() - 0.5) * 0.085;
        const dist = Math.hypot(cup.x, HALF_L - 0.34 - cup.z);
        const estPower = Math.max(0.45, Math.min(0.95, (dist - 1.55) / 2.25 + (Math.random() - 0.5) * 0.14));
        launchShot(aimYaw, estPower, 0.50);
      }, 950);
    }

    function stepPhysics(dt) {
      const s = state; if (!s) return;
      // Smooth camera interpolation
      s.camPos.lerp(s.camTargetPos, Math.min(1, dt * 4.5));
      s.camLook.lerp(s.camTargetLook, Math.min(1, dt * 5.2));
      s.camera.position.copy(s.camPos);
      s.camera.lookAt(s.camLook);

      // Update cup wobble & sinking animation
      const tgt = s.players[targetPlayerIndex()];
      if (tgt) {
        tgt.cups.forEach((cup) => {
          if (cup.wobble > 0) {
            cup.wobble = Math.max(0, cup.wobble - dt * 3.2);
            cup.mesh.rotation.z = Math.sin(cup.wobble * 24) * cup.wobble * 0.14;
          }
          if (!cup.alive && cup.sinkT > 0 && cup.sinkT < 1) {
            cup.sinkT = Math.min(1, cup.sinkT + dt * 2.1);
            cup.mesh.position.y = cup.sinkT * 0.35;
            cup.mesh.rotation.x = cup.sinkT * 0.9;
            cup.mesh.scale.setScalar(Math.max(0.01, 1 - cup.sinkT));
            if (cup.sinkT >= 1) cup.mesh.visible = false;
          }
        });
      }

      // Splash particles
      s.splashParticles.forEach((p) => {
        if (p.life <= 0) return;
        p.life -= dt;
        p.vy += GRAVITY * dt * 0.72;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.material.opacity = Math.max(0, p.life / 0.72);
        if (p.life <= 0) p.mesh.visible = false;
      });

      if (s.phase === "aim") {
        // Gentle floating hover on idle ball
        s.ballMesh.position.set(s.ball.x, s.ball.y + Math.sin(performance.now() * 0.005) * 0.014, s.ball.z);
        return;
      }
      if (s.phase !== "flight") return;

      const h = dt / SUBSTEPS;
      let hitRimThisShot = false;
      for (let k = 0; k < SUBSTEPS; k++) {
        const b = s.ball;
        b.vy += GRAVITY * h;
        b.x += b.vx * h;
        b.y += b.vy * h;
        b.z += b.vz * h;

        // Table surface bounce!
        if (b.y <= BALL_R && b.y >= -0.05 && Math.abs(b.x) <= HALF_W && Math.abs(b.z) <= HALF_L && b.vy < 0) {
          b.y = BALL_R;
          b.vy = -b.vy * 0.72;
          b.vx *= 0.94;
          b.vz *= 0.94;
          b.bounced = true;
          sfxTableBounce(b.vy);
        }

        // Cup collisions (rim bounce + clean sink!)
        if (tgt) {
          for (const cup of tgt.cups) {
            if (!cup.alive) continue;
            const dx = b.x - cup.x;
            const dz = b.z - cup.z;
            const dist = Math.hypot(dx, dz);
            // Sink into open top mouth!
            if (b.vy < 0 && b.y <= CUP_H + 0.01 && b.y >= CUP_H - 0.14 && dist < CUP_TOP_R - BALL_R * 0.36) {
              s.ballMesh.visible = false;
              finishShot("sink", cup);
              return;
            }
            // Rim bounce!
            if (b.y <= CUP_H + BALL_R * 0.95 && b.y >= CUP_H - BALL_R * 0.65 && dist >= CUP_TOP_R - BALL_R * 0.36 && dist <= CUP_TOP_R + BALL_R * 0.9) {
              const nx = dx / (dist || 1), nz = dz / (dist || 1);
              b.vx = b.vx * 0.35 + nx * 1.45;
              b.vz = b.vz * 0.35 + nz * 1.45;
              b.vy = Math.abs(b.vy) * 0.62 + 1.2;
              b.x = cup.x + nx * (CUP_TOP_R + BALL_R * 0.92);
              b.z = cup.z + nz * (CUP_TOP_R + BALL_R * 0.92);
              cup.wobble = 1;
              hitRimThisShot = true;
              sfxRimClink();
            }
            // Cup side body bounce
            if (b.y < CUP_H - 0.04 && b.y > 0 && dist < CUP_TOP_R + BALL_R * 0.8) {
              const nx = dx / (dist || 1), nz = dz / (dist || 1);
              b.vx = nx * Math.max(0.8, Math.hypot(b.vx, b.vz) * 0.55);
              b.vz = nz * Math.max(0.8, Math.hypot(b.vx, b.vz) * 0.55);
              b.x = cup.x + nx * (CUP_TOP_R + BALL_R * 0.84);
              b.z = cup.z + nz * (CUP_TOP_R + BALL_R * 0.84);
              cup.wobble = 0.7;
              hitRimThisShot = true;
              sfxRimClink();
            }
          }
        }

        // Out of bounds / end flight
        if (b.y < -0.55 || b.z < -HALF_L - 1.1 || b.z > HALF_L + 1.0 || Math.abs(b.x) > HALF_W + 1.2) {
          finishShot(hitRimThisShot ? "rim" : "miss", null);
          return;
        }
      }
      s.ballMesh.position.set(s.ball.x, s.ball.y, s.ball.z);
    }

    function updateArcPreview() {
      const s = state; if (!s) return;
      if (!s.dragging || s.phase !== "aim") {
        s.arcDots.forEach((d) => { d.visible = false; });
        s.landRing.visible = false;
        return;
      }
      const vel = computeLaunchVel(s.aimYaw, s.aimPower, s.aimArc);
      let landX = 0, landZ = -1.2;
      let foundLand = false;
      for (let i = 0; i < s.arcDots.length; i++) {
        const t = (i + 1) * 0.052;
        const px = s.ball.x + vel.vx * t;
        const py = s.ball.y + vel.vy * t + 0.5 * GRAVITY * t * t;
        const pz = s.ball.z + vel.vz * t;
        const dot = s.arcDots[i];
        if (py > 0.02) {
          dot.visible = true;
          dot.position.set(px, py, pz);
          if (!foundLand && py <= CUP_H + 0.08 && t > 0.25) {
            foundLand = true; landX = px; landZ = pz;
          }
        } else {
          dot.visible = false;
        }
      }
      s.landRing.visible = foundLand;
      s.landRing.position.set(landX, CUP_H + 0.008, landZ);
    }

    // Pull-back drag aiming (super intuitive on phone & PC!)
    function onDown(e) {
      const s = state; if (!s || s.phase !== "aim" || s.players[s.turn]?.isBot) return;
      s.dragging = true;
      s.dragStartX = e.clientX;
      s.dragStartY = e.clientY;
      s.dragCurX = e.clientX;
      s.dragCurY = e.clientY;
      renderer.domElement.style.cursor = "grabbing";
      e.preventDefault();
    }
    function onMove(e) {
      const s = state; if (!s || !s.dragging) return;
      s.dragCurX = e.clientX;
      s.dragCurY = e.clientY;
      const dx = s.dragStartX - s.dragCurX; // pull left -> aim right
      const dy = s.dragCurY - s.dragStartY; // pull down -> more power!
      s.aimYaw = Math.max(-0.48, Math.min(0.48, dx * 0.0032));
      s.aimPower = Math.max(0.18, Math.min(1.0, dy / 175));
      updateArcPreview();
    }
    function onUp() {
      const s = state; if (!s || !s.dragging) return;
      s.dragging = false;
      renderer.domElement.style.cursor = "grab";
      const dy = s.dragCurY - s.dragStartY;
      s.arcDots.forEach((d) => { d.visible = false; });
      s.landRing.visible = false;
      if (dy > 26) launchShot(s.aimYaw, s.aimPower, s.aimArc);
    }
    renderer.domElement.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);

    function onResize() {
      const s = state; if (!s) return;
      const w = Math.max(300, s.containerEl.clientWidth || 560);
      const h = Math.round(Math.min(500, Math.max(290, w * 0.78)));
      s.camera.aspect = w / h;
      s.camera.updateProjectionMatrix();
      s.renderer.setSize(w, h);
    }
    window.addEventListener("resize", onResize);

    state.cleanupFns = [
      () => renderer.domElement.removeEventListener("pointerdown", onDown),
      () => window.removeEventListener("pointermove", onMove),
      () => window.removeEventListener("pointerup", onUp),
      () => window.removeEventListener("resize", onResize)
    ];
    state.createPlayers = createPlayers;
    state.resetBall = resetBall;
    state.updateUI = updateUI;

    createPlayers();

    function loop(now) {
      if (!state) return;
      const dt = Math.min(0.035, (now - state.lastT) / 1000);
      state.lastT = now;
      stepPhysics(dt);
      state.renderer.render(state.scene, state.camera);
      state.rafId = requestAnimationFrame(loop);
    }
    state.rafId = requestAnimationFrame(loop);
  }

  function unmount() {
    if (!state) return;
    cancelAnimationFrame(state.rafId);
    if (state.botTimer) clearTimeout(state.botTimer);
    if (state.waitTimer) clearTimeout(state.waitTimer);
    (state.cleanupFns || []).forEach((fn) => { try { fn(); } catch {} });
    try { state.renderer.dispose(); } catch {}
    state.containerEl.innerHTML = "";
    state = null;
  }

  window.DM_PONG_3D = {
    mount: initOrMount,
    unmount,
    isMounted: () => !!state,
    reset: () => state?.createPlayers(),
    setPlayers: (n) => {
      if (!state) return;
      state.playerCount = Math.max(2, Math.min(4, Number(n) || 2));
      if (state.playerCount > 2) state.vsBot = false;
      state.createPlayers();
    },
    setCups: (c) => {
      if (!state) return;
      state.cupCount = c === 10 ? 10 : 6;
      state.createPlayers();
    },
    toggleBot: () => {
      if (!state) return false;
      state.vsBot = !state.vsBot;
      if (state.vsBot) state.playerCount = 2;
      state.createPlayers();
      return state.vsBot;
    },
    toggleCamera: () => {
      if (!state) return false;
      state.camHigh = !state.camHigh;
      state.camTargetPos.set(0, state.camHigh ? 1.85 : 1.08, HALF_L + (state.camHigh ? 1.05 : 0.88));
      return state.camHigh;
    },
    setPlayerNames: (arr) => {
      if (!state || !Array.isArray(arr)) return;
      state.customNames = arr;
      state.players.forEach((p, i) => {
        if (p.isBot) return;
        if (arr[i]?.name) p.name = arr[i].name;
        if (arr[i]?.emoji) p.emoji = arr[i].emoji;
      });
      const cur = state.players[state.turn];
      const msg = (state.phase === "aim" && cur) ? `🏓 ${cur.emoji} ${cur.name}'s Throw — Drag back from the ball & lob!` : undefined;
      state.updateUI(msg);
    }
  };
})();
