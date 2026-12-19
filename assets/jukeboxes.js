/* The Drunken Masterpiece — 10 Real Interactive Photoreal Jukebox Machines
 * Includes your original 3-Wing Touch Jukebox + all 9 approved standalone photoreal machines!
 * Every machine keeps live animated hardware overlays + dead-simple 1-tap controls.
 * Switching machines NEVER pauses your playing song.
 */
(function () {
  "use strict";

  const MACHINES = [
    {
      id: "nsm-3wing", era: "2026", name: "Modern 3-Wing Touch",
      desc: "Your full-width 3-screen club jukebox with visualizer",
      thumb: "./assets/frames/emerald_thumb.webp", accent: "#38bdf8", glow: "rgba(56,189,248,0.38)"
    },
    {
      id: "wurlitzer", era: "1946", name: "Wurlitzer 1015 Bubbler",
      desc: "Arched dome, rising rainbow bubble tubes & vinyl carousel",
      img: "./assets/machines/wurlitzer.webp", thumb: "./assets/machines/wurlitzer_thumb.webp",
      accent: "#f59e0b", glow: "rgba(245,158,11,0.45)", text: "#1c1917",
      consoleBg: "linear-gradient(180deg,#450a0a,#1a0606)",
      stripStyle: "background:linear-gradient(180deg,#fef3c7,#fde68a);color:#7f1d1d;border:1.5px solid #b45309;",
      codeStyle: "background:#991b1b;color:#fef3c7;"
    },
    {
      id: "gramophone", era: "1925", name: "Brass Horn Gramophone",
      desc: "Carved mahogany, giant golden horn & spinning 78rpm disc",
      img: "./assets/machines/gramophone.webp", thumb: "./assets/machines/gramophone_thumb.webp",
      accent: "#eab308", glow: "rgba(234,179,8,0.42)", text: "#1c1917",
      consoleBg: "linear-gradient(180deg,#3b1d08,#140902)",
      stripStyle: "background:#fef3c7;color:#451a03;border:1.5px solid #92400e;",
      codeStyle: "background:#78350f;color:#fef3c7;"
    },
    {
      id: "seeburg", era: "1958", name: "Seeburg Diner Wallbox",
      desc: "Chrome tabletop box with flipping song-title pages & keypad",
      img: "./assets/machines/seeburg.webp", thumb: "./assets/machines/seeburg_thumb.webp",
      accent: "#f43f5e", glow: "rgba(244,63,94,0.38)", text: "#ffffff",
      consoleBg: "linear-gradient(180deg,#334155,#0f172a)",
      stripStyle: "background:linear-gradient(180deg,#fffbeb,#fef3c7);color:#0f172a;border:1.5px solid #dc2626;",
      codeStyle: "background:#0f172a;color:#fbbf24;",
      flipPages: true
    },
    {
      id: "boombox", era: "1984", name: "Street Cassette Boombox",
      desc: "Twin bass woofers, spinning cassette reels, VU meters & EQ",
      img: "./assets/machines/boombox.webp", thumb: "./assets/machines/boombox_thumb.webp",
      accent: "#22d3ee", glow: "rgba(34,211,238,0.4)", text: "#020617",
      consoleBg: "linear-gradient(180deg,#1e293b,#090d16)",
      stripStyle: "background:rgba(15,23,42,0.94);color:#e0f2fe;border:1px solid rgba(56,189,248,0.45);",
      codeStyle: "background:#0ea5e9;color:#020617;"
    },
    {
      id: "cdtower", era: "1995", name: "5-Disc Glass CD Tower",
      desc: "5 stacked iridescent spinning CDs & cyan dot-matrix display",
      img: "./assets/machines/cdtower.webp", thumb: "./assets/machines/cdtower_thumb.webp",
      accent: "#38bdf8", glow: "rgba(56,189,248,0.45)", text: "#020617",
      consoleBg: "linear-gradient(180deg,#082f49,#020617)",
      stripStyle: "background:rgba(8,47,73,0.9);color:#cffafe;border:1px solid rgba(34,211,238,0.45);",
      codeStyle: "background:#22d3ee;color:#020617;"
    },
    {
      id: "djrig", era: "1998", name: "Twin-Turntable DJ Rig",
      desc: "Dual direct-drive spinning vinyl platters & club mixer pads",
      img: "./assets/machines/djrig.webp", thumb: "./assets/machines/djrig_thumb.webp",
      accent: "#c084fc", glow: "rgba(192,132,252,0.46)", text: "#09090b",
      consoleBg: "linear-gradient(180deg,#1e1b4b,#09090b)",
      stripStyle: "background:rgba(30,27,75,0.9);color:#f3e8ff;border:1px solid rgba(192,132,252,0.48);",
      codeStyle: "background:#a855f7;color:#ffffff;"
    },
    {
      id: "steampunk", era: "1899", name: "Steampunk Clockwork",
      desc: "Brass gears, glowing amber steam pipes & orange Nixie tubes",
      img: "./assets/machines/steampunk.webp", thumb: "./assets/machines/steampunk_thumb.webp",
      accent: "#f59e0b", glow: "rgba(245,158,11,0.48)", text: "#1c1917",
      consoleBg: "linear-gradient(180deg,#29150a,#0e0703)",
      stripStyle: "background:rgba(69,26,3,0.9);color:#fde68a;border:1px solid #d97706;",
      codeStyle: "background:#d97706;color:#1c1917;"
    },
    {
      id: "holoorb", era: "2088", name: "Holographic Floating Orb",
      desc: "Levitating crystal sphere with 3 rotating holo-rings",
      img: "./assets/machines/holoorb.webp", thumb: "./assets/machines/holoorb_thumb.webp",
      accent: "#22d3ee", glow: "rgba(34,211,238,0.52)", text: "#020617",
      consoleBg: "linear-gradient(180deg,#0c2240,#020617)",
      stripStyle: "background:rgba(8,47,73,0.72);color:#e0f2fe;border:1px solid rgba(103,232,249,0.52);",
      codeStyle: "background:#22d3ee;color:#020617;"
    },
    {
      id: "masterpiece", era: "2300", name: "Futuristic Masterpiece",
      desc: "Carbon fiber, titanium, copper, warp core & holo carousel",
      img: "./assets/machines/masterpiece.webp", thumb: "./assets/machines/masterpiece_thumb.webp",
      accent: "#38bdf8", glow: "rgba(56,189,248,0.55)", text: "#020617",
      consoleBg: "linear-gradient(180deg,#0f172a,#020617)",
      stripStyle: "background:rgba(15,23,42,0.88);color:#e0f2fe;border:1px solid rgba(56,189,248,0.55);",
      codeStyle: "background:#38bdf8;color:#020617;"
    },
    {
      id: "ami1961", era: "1961", name: "Ami Continental Radar",
      desc: "Space-age turquoise radar dome, chrome fins & vinyl canopy",
      img: "./assets/machines/ami1961.webp", thumb: "./assets/machines/ami1961_thumb.webp",
      accent: "#2dd4bf", glow: "rgba(45,212,191,0.48)", text: "#042f2e",
      consoleBg: "linear-gradient(180deg,#083344,#04151f)",
      stripStyle: "background:rgba(17,94,89,0.82);color:#ccfbf1;border:1px solid rgba(94,234,212,0.55);",
      codeStyle: "background:#2dd4bf;color:#042f2e;"
    },
    {
      id: "rockola1962", era: "1962", name: "Rock-Ola Tempo Stereo",
      desc: "Wide chrome grille with twin red/blue neon pilasters",
      img: "./assets/machines/rockola1962.webp", thumb: "./assets/machines/rockola1962_thumb.webp",
      accent: "#fb7185", glow: "rgba(251,113,133,0.48)", text: "#09090b",
      consoleBg: "linear-gradient(180deg,#1e1b4b,#09090b)",
      stripStyle: "background:rgba(30,27,75,0.88);color:#ffe4e6;border:1px solid rgba(251,113,133,0.55);",
      codeStyle: "background:#f43f5e;color:#ffffff;"
    },
    {
      id: "arcade1987", era: "1987", name: "Neon Synth Arcade",
      desc: "Retro CRT cabinet, pink/cyan neon trim & arcade joystick",
      img: "./assets/machines/arcade1987.webp", thumb: "./assets/machines/arcade1987_thumb.webp",
      accent: "#f472b6", glow: "rgba(244,114,182,0.52)", text: "#09090b",
      consoleBg: "linear-gradient(180deg,#3b0764,#09090b)",
      stripStyle: "background:rgba(59,7,100,0.85);color:#fce7f3;border:1px solid rgba(244,114,182,0.58);",
      codeStyle: "background:#ec4899;color:#ffffff;"
    },
    {
      id: "minidisc2001", era: "2001", name: "Y2K Ice-Blue MiniDisc",
      desc: "Frosted translucent chrome deck, spinning MiniDisc & amber LCD",
      img: "./assets/machines/minidisc2001.webp", thumb: "./assets/machines/minidisc2001_thumb.webp",
      accent: "#7dd3fc", glow: "rgba(125,211,252,0.52)", text: "#020617",
      consoleBg: "linear-gradient(180deg,#1e293b,#020617)",
      stripStyle: "background:rgba(30,41,59,0.9);color:#e0f2fe;border:1px solid rgba(125,211,252,0.6);",
      codeStyle: "background:#38bdf8;color:#020617;"
    },
    {
      id: "synthpiano", era: "2020", name: "Studio Grand Synth",
      desc: "Glossy black & walnut console with backlit cyan keys & screen",
      img: "./assets/machines/synthpiano.webp", thumb: "./assets/machines/synthpiano_thumb.webp",
      accent: "#38bdf8", glow: "rgba(56,189,248,0.46)", text: "#020617",
      consoleBg: "linear-gradient(180deg,#18181b,#020617)",
      stripStyle: "background:rgba(24,24,27,0.92);color:#e0f2fe;border:1px solid rgba(56,189,248,0.5);",
      codeStyle: "background:#0ea5e9;color:#020617;"
    },
    {
      id: "cathedral", era: "1840", name: "Gothic Cathedral Organ",
      desc: "Carved dark stone, crimson stained-glass rose & brass pipes",
      img: "./assets/machines/cathedral.webp", thumb: "./assets/machines/cathedral_thumb.webp",
      accent: "#fb7185", glow: "rgba(225,29,72,0.48)", text: "#ffffff",
      consoleBg: "linear-gradient(180deg,#2d0812,#09090b)",
      stripStyle: "background:rgba(76,5,25,0.86);color:#ffe4e6;border:1px solid rgba(251,113,133,0.5);",
      codeStyle: "background:#e11d48;color:#ffffff;"
    },
    {
      id: "tiki1968", era: "1968", name: "Tropical Bamboo Tiki",
      desc: "Bamboo canopy, carved totems, amber lanterns & vinyl window",
      img: "./assets/machines/tiki1968.webp", thumb: "./assets/machines/tiki1968_thumb.webp",
      accent: "#fbbf24", glow: "rgba(251,191,36,0.48)", text: "#1c1917",
      consoleBg: "linear-gradient(180deg,#451a03,#062a1f)",
      stripStyle: "background:rgba(69,26,3,0.9);color:#fef3c7;border:1px solid #f59e0b;",
      codeStyle: "background:#f59e0b;color:#1c1917;"
    },
    {
      id: "pirate1720", era: "1720", name: "Pirate Ship's Wheel",
      desc: "Oak sea chest, gleaming brass wheel & compass rose",
      img: "./assets/machines/pirate1720.webp", thumb: "./assets/machines/pirate1720_thumb.webp",
      accent: "#f59e0b", glow: "rgba(245,158,11,0.46)", text: "#1c1917",
      consoleBg: "linear-gradient(180deg,#292524,#0c0a09)",
      stripStyle: "background:rgba(41,37,36,0.92);color:#fde68a;border:1px solid #d97706;",
      codeStyle: "background:#d97706;color:#1c1917;"
    },
    {
      id: "lavaforge", era: "2035", name: "Molten Obsidian Forge",
      desc: "Volcanic basalt monolith with levitating fiery plasma orb",
      img: "./assets/machines/lavaforge.webp", thumb: "./assets/machines/lavaforge_thumb.webp",
      accent: "#fb923c", glow: "rgba(249,115,22,0.58)", text: "#09090b",
      consoleBg: "linear-gradient(180deg,#431407,#09090b)",
      stripStyle: "background:rgba(67,20,7,0.9);color:#ffedd5;border:1px solid #f97316;",
      codeStyle: "background:#ea580c;color:#ffffff;"
    },
    {
      id: "cyberdeck", era: "2077", name: "Cyberpunk Cyberdeck",
      desc: "Gunmetal hacker rig, neon conduits & floating hex radar",
      img: "./assets/machines/cyberdeck.webp", thumb: "./assets/machines/cyberdeck_thumb.webp",
      accent: "#22d3ee", glow: "rgba(236,72,153,0.54)", text: "#020617",
      consoleBg: "linear-gradient(180deg,#1e1b4b,#020617)",
      stripStyle: "background:rgba(15,23,42,0.92);color:#cffafe;border:1px solid rgba(236,72,153,0.58);",
      codeStyle: "background:#ec4899;color:#ffffff;"
    }
  ];

  let curMachine = "nsm-3wing";
  let searchTerm = "";
  let flipPage = 0;
  let eraFilter = "all"; // all | vintage | retro | future

  function getEraGroup(era) {
    const y = Number(era) || 2026;
    if (y <= 1968) return "vintage";
    if (y <= 2001) return "retro";
    return "future";
  }

  try {
    const saved = localStorage.getItem("dm_machine");
    if (saved && MACHINES.some((m) => m.id === saved)) curMachine = saved;
  } catch {}

  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function getTracks() {
    return (typeof TRACKS !== "undefined" && Array.isArray(TRACKS)) ? TRACKS : [];
  }
  function getCur() {
    return (typeof currentTrack !== "undefined" && currentTrack) ? currentTrack : getTracks()[0] || { id: 0, title: "Select a song", thumb: "", tag: "Pub" };
  }
  function getPlaying() {
    return (typeof isPlaying !== "undefined") ? !!isPlaying : false;
  }
  function songCode(i) {
    const letters = "ABCDEFGHJKLMNPRSTUVWXYZ";
    return letters[Math.floor(i / 8) % letters.length] + ((i % 8) + 1);
  }

  function makeBubbles(leftPct, topPct, color) {
    let b = "";
    for (let i = 0; i < 6; i++) {
      b += `<span class="dmj-ov-bubble dmj-anim" style="animation-delay:${(i * 0.42).toFixed(2)}s;box-shadow:0 0 8px ${color};"></span>`;
    }
    return `<div class="dmj-ov-tube" style="left:${leftPct}%;top:${topPct}%;">${b}</div>`;
  }

  function makeHardwareOverlays(id, cur) {
    if (id === "wurlitzer") {
      return `
        ${makeBubbles(41.2, 24, "#ef4444")}
        ${makeBubbles(56.6, 24, "#22d3ee")}
        <div class="dmj-ov-beam dmj-anim" style="left:41%;top:10%;width:18%;height:18%;background:radial-gradient(circle,rgba(251,191,36,0.55),transparent 70%);"></div>
        <div class="dmj-ov-vinyl dmj-anim" style="left:50%;top:34%;width:9.5%;aspect-ratio:1;">
          <img class="dmj-anim" src="${esc(cur.thumb)}" alt="" />
        </div>`;
    }
    if (id === "gramophone") {
      return `
        <div class="dmj-ov-beam dmj-anim" style="left:33%;top:10%;width:26%;height:32%;background:radial-gradient(circle,rgba(251,191,36,0.52),transparent 68%);"></div>
        <div class="dmj-ov-vinyl dmj-anim" style="left:49%;top:55%;width:9.5%;aspect-ratio:1;">
          <img class="dmj-anim" src="${esc(cur.thumb)}" alt="" />
        </div>`;
    }
    if (id === "seeburg") {
      return `<div class="dmj-ov-beam dmj-anim" style="left:40%;top:28%;width:20%;height:36%;background:radial-gradient(circle,rgba(251,191,36,0.48),transparent 70%);"></div>`;
    }
    if (id === "boombox") {
      const bars = Array.from({ length: 14 }, (_, i) =>
        `<span class="dmj-anim" style="background:linear-gradient(180deg,#ef4444,#fde047,#22c55e);animation-delay:${(i * 0.08).toFixed(2)}s;animation-duration:${(0.42 + (i % 4) * 0.14).toFixed(2)}s;"></span>`
      ).join("");
      return `
        <div class="dmj-ov-ring dmj-anim" style="left:21%;top:56%;width:18%;aspect-ratio:1;border-color:rgba(56,189,248,0.65);"></div>
        <div class="dmj-ov-ring dmj-anim" style="left:69.5%;top:56%;width:18%;aspect-ratio:1;border-color:rgba(56,189,248,0.65);animation-delay:0.2s;"></div>
        <div class="dmj-ov-reel dmj-anim" style="left:39%;top:59%;width:4.4%;aspect-ratio:1;"></div>
        <div class="dmj-ov-reel dmj-anim" style="left:52%;top:59%;width:4.4%;aspect-ratio:1;"></div>
        <div class="dmj-ov-eq" style="left:45.5%;top:35%;width:26%;height:8%;">${bars}</div>`;
    }
    if (id === "cdtower") {
      return [24, 34, 44, 54, 64].map((y, i) =>
        `<div class="dmj-ov-beam dmj-anim" style="left:44%;top:${y}%;width:12%;height:7%;background:radial-gradient(circle,rgba(56,189,248,0.52),transparent 70%);animation-delay:${(i * 0.25).toFixed(2)}s;"></div>`
      ).join("");
    }
    if (id === "djrig") {
      return `
        <div class="dmj-ov-vinyl dmj-anim" style="left:29%;top:43%;width:10.5%;aspect-ratio:1;">
          <img class="dmj-anim" src="${esc(cur.thumb)}" alt="" />
        </div>
        <div class="dmj-ov-vinyl dmj-anim" style="left:68%;top:44%;width:10.5%;aspect-ratio:1;">
          <img class="dmj-anim" src="${esc(cur.thumb)}" alt="" style="animation-direction:reverse;" />
        </div>
        <div class="dmj-ov-beam dmj-anim" style="left:43%;top:34%;width:16%;height:18%;background:radial-gradient(circle,rgba(192,132,252,0.55),transparent 70%);"></div>`;
    }
    if (id === "steampunk") {
      return `
        <div class="dmj-ov-beam dmj-anim" style="left:43%;top:22%;width:14%;height:34%;background:radial-gradient(circle,rgba(245,158,11,0.55),transparent 70%);"></div>
        <div class="dmj-ov-reel dmj-anim" style="left:42%;top:36%;width:6%;aspect-ratio:1;border-color:rgba(251,191,36,0.75);"></div>`;
    }
    if (id === "holoorb") {
      return `
        <div class="dmj-ov-orb dmj-anim" style="left:50%;top:26%;width:11%;aspect-ratio:1;">
          <img src="${esc(cur.thumb)}" alt="" />
        </div>
        <div class="dmj-ov-ring dmj-anim" style="left:50%;top:26%;width:19%;aspect-ratio:1;border-color:rgba(34,211,238,0.85);"></div>`;
    }
    if (id === "masterpiece") {
      return `
        <div class="dmj-ov-beam dmj-anim" style="left:44%;top:26%;width:12%;height:50%;background:radial-gradient(ellipse,rgba(56,189,248,0.62),transparent 70%);"></div>
        <div class="dmj-ov-orb dmj-anim" style="left:50%;top:24%;width:10%;aspect-ratio:1;border-color:#7dd3fc;">
          <img src="${esc(cur.thumb)}" alt="" />
        </div>`;
    }
    if (id === "ami1961") {
      return `
        <div class="dmj-ov-beam dmj-anim" style="left:41%;top:12%;width:18%;height:26%;background:radial-gradient(circle,rgba(45,212,191,0.52),transparent 70%);"></div>
        <div class="dmj-ov-vinyl dmj-anim" style="left:49.5%;top:29%;width:8.5%;aspect-ratio:1;">
          <img class="dmj-anim" src="${esc(cur.thumb)}" alt="" />
        </div>`;
    }
    if (id === "rockola1962") {
      return `
        <div class="dmj-ov-beam dmj-anim" style="left:36%;top:36%;width:6%;height:42%;background:linear-gradient(180deg,rgba(244,63,94,0.72),rgba(244,63,94,0.18));"></div>
        <div class="dmj-ov-beam dmj-anim" style="left:58%;top:36%;width:6%;height:42%;background:linear-gradient(180deg,rgba(56,189,248,0.72),rgba(56,189,248,0.18));animation-delay:0.4s;"></div>`;
    }
    if (id === "arcade1987") {
      const bars = Array.from({ length: 10 }, (_, i) =>
        `<span class="dmj-anim" style="background:linear-gradient(180deg,#f472b6,#38bdf8);animation-delay:${(i * 0.09).toFixed(2)}s;"></span>`
      ).join("");
      return `<div class="dmj-ov-eq" style="left:50%;top:32%;width:16%;height:10%;">${bars}</div>`;
    }
    if (id === "minidisc2001") {
      return `
        <div class="dmj-ov-vinyl dmj-anim" style="left:36%;top:43%;width:11%;aspect-ratio:1;border-color:rgba(125,211,252,0.9);">
          <img class="dmj-anim" src="${esc(cur.thumb)}" alt="" />
        </div>
        <div class="dmj-ov-beam dmj-anim" style="left:50%;top:30%;width:24%;height:10%;background:radial-gradient(ellipse,rgba(251,191,36,0.58),transparent 72%);"></div>`;
    }
    if (id === "synthpiano") {
      const bars = Array.from({ length: 12 }, (_, i) =>
        `<span class="dmj-anim" style="background:linear-gradient(180deg,#38bdf8,#fde047);animation-delay:${(i * 0.08).toFixed(2)}s;"></span>`
      ).join("");
      return `<div class="dmj-ov-eq" style="left:50%;top:28%;width:24%;height:9%;">${bars}</div>`;
    }
    if (id === "cathedral") {
      return `
        <div class="dmj-ov-ring dmj-anim" style="left:50%;top:42%;width:13%;aspect-ratio:1;border-color:rgba(251,113,133,0.75);"></div>
        <div class="dmj-ov-beam dmj-anim" style="left:41%;top:26%;width:18%;height:32%;background:radial-gradient(circle,rgba(225,29,72,0.52),transparent 70%);"></div>`;
    }
    if (id === "tiki1968") {
      return `
        <div class="dmj-ov-vinyl dmj-anim" style="left:50%;top:38%;width:9.5%;aspect-ratio:1;">
          <img class="dmj-anim" src="${esc(cur.thumb)}" alt="" />
        </div>
        <div class="dmj-ov-beam dmj-anim" style="left:36%;top:24%;width:28%;height:18%;background:radial-gradient(ellipse,rgba(251,191,36,0.45),transparent 72%);"></div>`;
    }
    if (id === "pirate1720") {
      return `
        <div class="dmj-ov-reel dmj-anim" style="left:50%;top:36%;width:13%;aspect-ratio:1;border-color:rgba(251,191,36,0.85);"></div>
        <div class="dmj-ov-beam dmj-anim" style="left:42%;top:28%;width:16%;height:18%;background:radial-gradient(circle,rgba(245,158,11,0.55),transparent 70%);"></div>`;
    }
    if (id === "lavaforge") {
      return `
        <div class="dmj-ov-orb dmj-anim" style="left:50%;top:37%;width:9.5%;aspect-ratio:1;border-color:#fb923c;box-shadow:0 0 42px rgba(249,115,22,0.9);">
          <img src="${esc(cur.thumb)}" alt="" />
        </div>
        <div class="dmj-ov-beam dmj-anim" style="left:40%;top:22%;width:20%;height:42%;background:radial-gradient(circle,rgba(234,88,12,0.58),transparent 70%);"></div>`;
    }
    if (id === "cyberdeck") {
      const bars = Array.from({ length: 12 }, (_, i) =>
        `<span class="dmj-anim" style="background:linear-gradient(180deg,#ec4899,#22d3ee);animation-delay:${(i * 0.07).toFixed(2)}s;"></span>`
      ).join("");
      return `
        <div class="dmj-ov-eq" style="left:50%;top:22%;width:22%;height:9%;">${bars}</div>
        <div class="dmj-ov-ring dmj-anim" style="left:52%;top:22%;width:14%;aspect-ratio:1;border-color:rgba(236,72,153,0.75);"></div>`;
    }
    return "";
  }

  function renderCurrentMachine() {
    const jbWall = document.getElementById("jbWallWrap");
    const stage = document.getElementById("dmMachineStage");
    if (!jbWall || !stage) return;
    if (curMachine === "nsm-3wing") {
      stage.classList.add("hidden");
      stage.innerHTML = "";
      jbWall.classList.remove("hidden");
      return;
    }
    const m = MACHINES.find((x) => x.id === curMachine) || MACHINES[1];
    const cur = getCur();
    const playing = getPlaying();
    const all = getTracks();
    const q = searchTerm.trim().toLowerCase();
    const filtered = q ? all.filter((t) => `${t.title} ${t.tag || ""}`.toLowerCase().includes(q)) : all;

    let songSlice = filtered;
    let flipHtml = "";
    if (m.flipPages && !q) {
      const totalPages = Math.max(1, Math.ceil(filtered.length / 12));
      if (flipPage >= totalPages) flipPage = 0;
      songSlice = filtered.slice(flipPage * 12, flipPage * 12 + 12);
      flipHtml = `
        <div class="flex items-center gap-1.5">
          <button type="button" data-dmj-flip="-1" class="dmj-btn bg-slate-900 border border-slate-400 text-white" style="min-height:36px;">◀ Page</button>
          <span class="px-2 py-1 rounded bg-black/70 font-mono text-[11px] font-black text-amber-300">${flipPage + 1}/${totalPages}</span>
          <button type="button" data-dmj-flip="1" class="dmj-btn bg-slate-900 border border-slate-400 text-white" style="min-height:36px;">Page ▶</button>
        </div>`;
    }

    jbWall.classList.add("hidden");
    stage.classList.remove("hidden");
    stage.innerHTML = `
      <div class="dmj-card ${playing ? "dmj-playing" : "dmj-paused"}" style="--dmj-accent:${m.accent};--dmj-glow:${m.glow};--dmj-console-bg:${m.consoleBg};">
        <div class="dmj-photo-stage" data-dmj-tap="play" title="Tap machine to Play / Pause">
          <img src="${m.img}" alt="${esc(m.name)}" class="dmj-photo-img" />
          ${makeHardwareOverlays(m.id, cur)}
          <div class="dmj-photo-vignette"></div>
          <span class="dmj-badge">${m.era} • ${esc(m.name)}</span>
          <button type="button" data-dmj-act="switch" class="dmj-switch-pill">🎰 Change Jukebox</button>
          <div class="dmj-photo-hud" onclick="event.stopPropagation()">
            <img src="${esc(cur.thumb)}" alt="" class="dmj-hud-cover" />
            <div class="min-w-0 flex-1 space-y-1">
              <div class="text-[10px] font-black uppercase tracking-wider" style="color:${m.accent};">${playing ? "● Playing Live" : "Paused"} · ${esc(cur.tag || "Pub Anthem")}</div>
              <div class="text-sm sm:text-lg font-black text-white truncate">${esc(cur.title)}</div>
              <div class="dmj-prog-wrap"><div id="dmjProgFill" class="dmj-prog-fill" style="background:linear-gradient(90deg,${m.accent},#fde047);"></div></div>
            </div>
          </div>
        </div>

        <div class="dmj-console">
          <div class="dmj-toolbar">
            <button type="button" data-dmj-act="prev" class="dmj-btn bg-slate-900 border border-white/25 text-white" aria-label="Previous">⏮</button>
            <button type="button" data-dmj-act="play" class="dmj-btn px-5" style="background:${m.accent};color:${m.text};box-shadow:0 0 18px ${m.glow};">${playing ? "⏸ Pause" : "▶ Play Song"}</button>
            <button type="button" data-dmj-act="next" class="dmj-btn bg-slate-900 border border-white/25 text-white" aria-label="Next">⏭</button>
            <button type="button" data-dmj-act="random" class="dmj-btn bg-amber-400 text-stone-950">🎲 Random</button>
            <button type="button" data-dmj-act="queue" class="dmj-btn bg-slate-900 border border-cyan-400/50 text-cyan-200">+ Queue</button>
            <button type="button" data-dmj-act="karaoke" class="dmj-btn bg-emerald-950 border border-emerald-400 text-emerald-200">🎤 Karaoke</button>
            <button type="button" data-dmj-act="playlist" class="dmj-btn bg-sky-950 border border-cyan-300/70 text-cyan-100">📋 Playlist</button>
            <button type="button" data-dmj-act="share" class="dmj-btn bg-slate-900 border border-amber-400/45 text-amber-200">🔗 Share</button>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-[10px] font-black uppercase tracking-wider text-amber-200">${m.flipPages ? "Diner Flip Pages (Click to Play)" : `Pick Any Song (${filtered.length})`}</span>
              ${flipHtml}
            </div>
            <input type="search" data-dmj-search value="${esc(searchTerm)}" placeholder="🔍 Search ${all.length} songs…" class="dmj-search" style="background:rgba(0,0,0,0.72);border:1px solid ${m.accent};color:#f8fafc;" />
          </div>

          <div class="dmj-song-list">
            ${songSlice.map((t) => {
              const idx = all.indexOf(t);
              const on = t.id === cur.id;
              return `
                <button type="button" data-dmj-tid="${t.id}" class="dmj-song-item" style="${m.stripStyle}${on ? "outline:2px solid #fde047;" : ""}">
                  <span class="dmj-song-code" style="${m.codeStyle}">${songCode(idx)}</span>
                  <span class="dmj-song-title">${on ? "▶ " : ""}${esc(t.title)}</span>
                </button>`;
            }).join("") || `<div class="col-span-full text-center py-4 text-xs text-slate-300">No matching tracks — try clearing search!</div>`}
          </div>
        </div>
      </div>
    `;

    // Wire events
    stage.querySelector("[data-dmj-tap='play']")?.addEventListener("click", (e) => {
      if (e.target.closest("[data-dmj-act]")) return;
      if (getPlaying()) setPlaying(false); else selectTrack(getCur(), true);
      setTimeout(renderCurrentMachine, 90);
    });
    stage.querySelectorAll("[data-dmj-act]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const a = btn.dataset.dmjAct;
        if (a === "prev") { if (typeof playPrevTrack === "function") playPrevTrack(); }
        else if (a === "next") { if (typeof playNextInQueueOrCatalog === "function") playNextInQueueOrCatalog(); }
        else if (a === "play") { if (getPlaying()) setPlaying(false); else selectTrack(getCur(), true); }
        else if (a === "random") document.getElementById("jbRandomBtn")?.click();
        else if (a === "queue") document.getElementById("addToQueueBtn")?.click();
        else if (a === "karaoke") document.getElementById("jbKaraokeQuickBtn")?.click();
        else if (a === "playlist") document.getElementById("openFullPlaylistBtn")?.click();
        else if (a === "share") document.getElementById("shareSongBtn")?.click();
        else if (a === "switch") openPicker();
        setTimeout(renderCurrentMachine, 90);
      });
    });
    stage.querySelectorAll("[data-dmj-tid]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const t = getTracks().find((x) => x.id === Number(btn.dataset.dmjTid));
        if (t && typeof selectTrack === "function") {
          if (typeof coinBeep === "function") coinBeep();
          selectTrack(t, true);
          setTimeout(renderCurrentMachine, 90);
        }
      });
    });
    stage.querySelectorAll("[data-dmj-flip]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const totalPages = Math.max(1, Math.ceil(all.length / 12));
        flipPage = (flipPage + Number(btn.dataset.dmjFlip) + totalPages) % totalPages;
        renderCurrentMachine();
      });
    });
    const sr = stage.querySelector("[data-dmj-search]");
    if (sr) {
      sr.addEventListener("input", () => {
        searchTerm = sr.value;
        const pos = sr.selectionStart;
        renderCurrentMachine();
        const sr2 = stage.querySelector("[data-dmj-search]");
        if (sr2) { sr2.focus(); try { sr2.setSelectionRange(pos, pos); } catch {} }
      });
    }
  }

  function renderPicker() {
    const grid = document.getElementById("dmMachinesGrid");
    if (!grid) return;
    const filtered = eraFilter === "all" ? MACHINES : MACHINES.filter((m) => getEraGroup(m.era) === eraFilter);
    const filterBar = document.getElementById("dmMachinesEraBar");
    if (filterBar) {
      filterBar.innerHTML = [
        ["all", "All (20)"],
        ["vintage", "🕰️ Vintage"],
        ["retro", "📻 Retro 80s–00s"],
        ["future", "🚀 Futuristic"]
      ].map(([id, lbl]) => {
        const on = eraFilter === id;
        return `<button type="button" data-era-pick="${id}" class="shrink-0 min-h-[34px] px-3 py-1 rounded-full text-[11px] font-black transition cursor-pointer ${on ? "bg-amber-400 text-stone-950" : "bg-slate-900 border border-white/15 text-amber-100 hover:border-amber-300"}">${lbl}</button>`;
      }).join("");
      filterBar.querySelectorAll("[data-era-pick]").forEach((b) => {
        b.addEventListener("click", () => { eraFilter = b.dataset.eraPick; renderPicker(); });
      });
    }
    grid.innerHTML = filtered.map((m) => {
      const on = m.id === curMachine;
      return `
        <button type="button" data-pick-machine="${m.id}" class="group block w-full rounded-2xl overflow-hidden border-2 ${on ? "border-amber-400 shadow-[0_0_24px_rgba(251,191,36,0.55)]" : "border-white/15 hover:border-cyan-300"} bg-slate-950 text-left transition cursor-pointer" style="align-self:start;">
          <div class="relative w-full aspect-video bg-black overflow-hidden">
            <img src="${m.thumb}" alt="${esc(m.name)}" loading="lazy" decoding="async" class="w-full h-full object-cover block group-hover:scale-105 transition duration-300" />
            <span class="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/80 border border-white/20 text-[9px] font-mono font-black text-amber-200">${m.era}</span>
            ${on ? `<span class="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-amber-400 text-stone-950 text-[9px] font-black">ON</span>` : ""}
          </div>
          <div class="p-2.5 bg-slate-950 border-t border-white/10 space-y-0.5">
            <div class="text-xs font-black text-white leading-tight">${esc(m.name)}</div>
            <div class="text-[10px] text-slate-300 leading-snug">${esc(m.desc)}</div>
          </div>
        </button>
      `;
    }).join("");
    grid.querySelectorAll("[data-pick-machine]").forEach((b) => {
      b.addEventListener("click", () => {
        select(b.dataset.pickMachine, true);
        if (typeof beepTouch === "function") beepTouch();
        document.getElementById("dmThemesModal")?.classList.add("hidden");
        document.body.style.overflow = "";
      });
    });
  }

  function select(id, save) {
    if (!MACHINES.some((m) => m.id === id)) id = "nsm-3wing";
    curMachine = id;
    searchTerm = "";
    if (save) try { localStorage.setItem("dm_machine", id); } catch {}
    renderCurrentMachine();
    renderPicker();
  }

  function openPicker() {
    renderPicker();
    const modal = document.getElementById("dmThemesModal");
    if (modal) {
      modal.classList.remove("hidden");
      document.body.style.overflow = "hidden";
      document.querySelector('[data-theme-tab="machines"]')?.click();
    }
  }

  let lastTrackId = null, lastPlay = null;
  setInterval(() => {
    if (curMachine === "nsm-3wing") return;
    const cur = getCur(), pl = getPlaying();
    const fill = document.getElementById("dmjProgFill");
    if (fill && typeof ytPlayer !== "undefined" && ytPlayer?.getDuration) {
      try {
        const d = ytPlayer.getDuration() || 0, c = ytPlayer.getCurrentTime() || 0;
        if (d > 0) fill.style.width = `${Math.min(100, (c / d) * 100).toFixed(1)}%`;
      } catch {}
    }
    if (cur.id !== lastTrackId || pl !== lastPlay) {
      lastTrackId = cur.id; lastPlay = pl;
      if (document.activeElement?.dataset?.dmjSearch === undefined) renderCurrentMachine();
    }
  }, 450);

  window.DM_JUKEBOXES = {
    list: MACHINES,
    select,
    current: () => curMachine,
    openPicker,
    renderPicker
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => { renderPicker(); renderCurrentMachine(); });
  } else {
    renderPicker();
    renderCurrentMachine();
  }
})();
