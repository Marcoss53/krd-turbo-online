// KRD Drift Online — Top-Down 2.5D Matte Drift Game (Solo + 2P Online via MQTT-WSS)
// Eye-friendly twilight palette, ZERO blur, 3x DPR crisp vector rendering.

(() => {
  "use strict";

  // ===================== CONFIG =====================
  const CARS = [
    {
      id: "doblo",
      name: "Doblo Turbo Drift",
      tag: "Dengeli · Kolay Kontrol",
      maxSpeed: 500,
      accel: 430,
      steerRate: 3.15,
      driftGrip: 1.75,
      nitroBoost: 150,
      length: 50,
      width: 26,
    },
    {
      id: "r34",
      name: "Skyline R34",
      tag: "Geniş Açı · Akıcı Drift",
      maxSpeed: 535,
      accel: 465,
      steerRate: 3.35,
      driftGrip: 1.55,
      nitroBoost: 165,
      length: 52,
      width: 25,
    },
    {
      id: "gt3",
      name: "911 GT3 RS",
      tag: "Keskin Viraj · Hızlı İvme",
      maxSpeed: 550,
      accel: 495,
      steerRate: 3.5,
      driftGrip: 1.65,
      nitroBoost: 170,
      length: 50,
      width: 26,
    },
    {
      id: "f1",
      name: "KRD Proto F1",
      tag: "Yüksek Hız · Güçlü Nitro",
      maxSpeed: 575,
      accel: 520,
      steerRate: 3.45,
      driftGrip: 1.6,
      nitroBoost: 195,
      length: 56,
      width: 26,
    },
  ];

  const COLORS = [
    { id: "slateBlue", name: "Gece Mavisi", hex: "#4a7ba7", accent: "#8cb6dc" },
    { id: "terracotta", name: "Mat Terrakota", hex: "#c46252", accent: "#e89c8f" },
    { id: "sage", name: "Adaçayı Yeşili", hex: "#4e8f78", accent: "#8ecbb5" },
    { id: "sandGold", name: "Kum Altını", hex: "#c99c4c", accent: "#e8c888" },
    { id: "pearl", name: "İnci Beyazı", hex: "#d6dce5", accent: "#ffffff" },
    { id: "graphite", name: "Grafit Gri", hex: "#6c7685", accent: "#a8b3c2" },
  ];

  const TRACK_DEFS = [
    {
      id: "krd",
      name: "KRD Pist",
      short: "KRD PİST",
      desc: "Akıcı S-virajlar",
      halfWidth: 128,
      points: [
        [-650, -480],
        [150, -500],
        [780, -440],
        [980, -140],
        [760, 170],
        [300, 130],
        [20, 310],
        [360, 560],
        [120, 760],
        [-580, 680],
        [-920, 360],
        [-880, -120],
      ],
    },
    {
      id: "ist",
      name: "İstanbul Park",
      short: "İST PARK",
      desc: "Uzun 8. viraj",
      halfWidth: 126,
      points: [
        [-720, -540],
        [280, -560],
        [920, -460],
        [1040, -60],
        [680, 260],
        [220, 80],
        [-140, 220],
        [-40, 620],
        [-420, 820],
        [-940, 640],
        [-1060, 180],
        [-820, -160],
      ],
    },
    {
      id: "bogaz",
      name: "Boğaz Dağ Yolu",
      short: "BOĞAZ DAĞ",
      desc: "Sert firketeler",
      halfWidth: 118,
      points: [
        [-620, -620],
        [200, -660],
        [860, -500],
        [920, -100],
        [440, -20],
        [340, 220],
        [820, 420],
        [660, 760],
        [-120, 720],
        [-380, 380],
        [-860, 460],
        [-980, 40],
        [-760, -280],
      ],
    },
  ];

  // ===================== SPLINE TRACK BUILDER =====================
  function buildTrack(def) {
    const pts = def.points;
    const n = pts.length;
    const samplesPerSeg = 26;
    const raw = [];

    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n];
      const p1 = pts[i];
      const p2 = pts[(i + 1) % n];
      const p3 = pts[(i + 2) % n];
      for (let s = 0; s < samplesPerSeg; s++) {
        const t = s / samplesPerSeg;
        const t2 = t * t;
        const t3 = t2 * t;
        const x =
          0.5 *
          (2 * p1[0] +
            (-p0[0] + p2[0]) * t +
            (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
            (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
        const y =
          0.5 *
          (2 * p1[1] +
            (-p0[1] + p2[1]) * t +
            (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
            (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
        raw.push({ x, y });
      }
    }

    const total = raw.length;
    const nodes = [];
    let cumLen = 0;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;

    for (let i = 0; i < total; i++) {
      const prev = raw[(i - 1 + total) % total];
      const curr = raw[i];
      const next = raw[(i + 1) % total];
      if (i > 0) {
        cumLen += Math.hypot(curr.x - prev.x, curr.y - prev.y);
      }
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      const len = Math.hypot(dx, dy) || 1;
      const tx = dx / len;
      const ty = dy / len;
      const nx = -ty;
      const ny = tx;

      // Signed curvature estimate
      const v1x = curr.x - prev.x;
      const v1y = curr.y - prev.y;
      const v2x = next.x - curr.x;
      const v2y = next.y - curr.y;
      const cross = v1x * v2y - v1y * v2x;
      const denom = (Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y)) || 1;
      const curv = cross / denom;

      if (curr.x < minX) minX = curr.x;
      if (curr.x > maxX) maxX = curr.x;
      if (curr.y < minY) minY = curr.y;
      if (curr.y > maxY) maxY = curr.y;

      nodes.push({ x: curr.x, y: curr.y, tx, ty, nx, ny, s: cumLen, curv });
    }
    const lastDist = Math.hypot(raw[0].x - raw[total - 1].x, raw[0].y - raw[total - 1].y);
    const totalLength = cumLen + lastDist;

    // Identify corner apexes (local peaks of |curvature|)
    const apexes = [];
    let lastApexIdx = -30;
    for (let i = 0; i < total; i++) {
      const c = Math.abs(nodes[i].curv);
      if (c > 0.045 && i - lastApexIdx > 22) {
        let peakIdx = i;
        let peakVal = c;
        for (let k = 1; k < 14; k++) {
          const idx = (i + k) % total;
          const ck = Math.abs(nodes[idx].curv);
          if (ck > peakVal) {
            peakVal = ck;
            peakIdx = idx;
          }
        }
        const nd = nodes[peakIdx];
        const side = nd.curv > 0 ? 1 : -1;
        apexes.push({
          idx: peakIdx,
          x: nd.x + nd.nx * side * (def.halfWidth * 0.72),
          y: nd.y + nd.ny * side * (def.halfWidth * 0.72),
          side,
          cooldown: 0,
        });
        lastApexIdx = peakIdx;
      }
    }

    // Trackside warm matte lamps spaced calmly around the circuit
    const lamps = [];
    for (let i = 0; i < total; i += 18) {
      const nd = nodes[i];
      const side = (Math.floor(i / 18) % 2 === 0) ? 1 : -1;
      lamps.push({
        x: nd.x + nd.nx * side * (def.halfWidth + 46),
        y: nd.y + nd.ny * side * (def.halfWidth + 46),
      });
    }

    // Outer corner tire barriers
    const barriers = [];
    for (let i = 0; i < total; i += 4) {
      const nd = nodes[i];
      if (Math.abs(nd.curv) > 0.036) {
        const outSide = nd.curv > 0 ? -1 : 1;
        barriers.push({
          x: nd.x + nd.nx * outSide * (def.halfWidth + 28),
          y: nd.y + nd.ny * outSide * (def.halfWidth + 28),
        });
      }
    }

    return {
      def,
      halfWidth: def.halfWidth,
      nodes,
      totalLength,
      apexes,
      lamps,
      barriers,
      bounds: { minX, maxX, minY, maxY },
    };
  }

  const TRACKS = {};
  TRACK_DEFS.forEach((d) => {
    TRACKS[d.id] = buildTrack(d);
  });

  function findClosestNode(track, x, y, hintIdx) {
    const nodes = track.nodes;
    const n = nodes.length;
    let bestIdx = 0;
    let bestD2 = Infinity;

    if (hintIdx != null && hintIdx >= 0) {
      for (let off = -28; off <= 28; off++) {
        const idx = (hintIdx + off + n) % n;
        const dx = x - nodes[idx].x;
        const dy = y - nodes[idx].y;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestD2) {
          bestD2 = d2;
          bestIdx = idx;
        }
      }
      if (bestD2 < (track.halfWidth + 130) * (track.halfWidth + 130)) {
        return { idx: bestIdx, dist: Math.sqrt(bestD2), node: nodes[bestIdx] };
      }
    }

    for (let i = 0; i < n; i++) {
      const dx = x - nodes[i].x;
      const dy = y - nodes[i].y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestIdx = i;
      }
    }
    return { idx: bestIdx, dist: Math.sqrt(bestD2), node: nodes[bestIdx] };
  }

  function normAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function lerpAngle(a, b, t) {
    return a + normAngle(b - a) * t;
  }

  // ===================== DOM REFERENCES =====================
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d", { alpha: false });

  const hud = document.getElementById("hud");
  const hudSpeed = document.getElementById("hudSpeed");
  const hudTrack = document.getElementById("hudTrack");
  const hudTimerLabel = document.getElementById("hudTimerLabel");
  const hudTimer = document.getElementById("hudTimer");
  const hudScore = document.getElementById("hudScore");
  const hudDriftLive = document.getElementById("hudDriftLive");
  const hudDriftPts = document.getElementById("hudDriftPts");
  const hudDriftMult = document.getElementById("hudDriftMult");
  const hudOppBar = document.getElementById("hudOppBar");
  const hudOppText = document.getElementById("hudOppText");
  const nitroBarFill = document.getElementById("nitroBarFill");

  const btnHudMute = document.getElementById("btnHudMute");
  const btnHudExit = document.getElementById("btnHudExit");
  const btnSteerLeft = document.getElementById("btnSteerLeft");
  const btnSteerRight = document.getElementById("btnSteerRight");
  const steerCluster = document.getElementById("steerCluster");
  const btnDrift = document.getElementById("btnDrift");
  const btnNitro = document.getElementById("btnNitro");
  const btnHorn = document.getElementById("btnHorn");
  const emoteBar = document.getElementById("emoteBar");

  const countdownOverlay = document.getElementById("countdownOverlay");
  const countdownNum = document.getElementById("countdownNum");
  const countdownSub = document.getElementById("countdownSub");

  const menuOverlay = document.getElementById("menuOverlay");
  const playerNameInput = document.getElementById("playerNameInput");
  const trackGrid = document.getElementById("trackGrid");
  const soloModeToggle = document.getElementById("soloModeToggle");
  const carGrid = document.getElementById("carGrid");
  const colorGrid = document.getElementById("colorGrid");
  const btnPlaySolo = document.getElementById("btnPlaySolo");
  const btnOpenOnline = document.getElementById("btnOpenOnline");

  const lobbyOverlay = document.getElementById("lobbyOverlay");
  const btnCloseLobby = document.getElementById("btnCloseLobby");
  const lobbyChoice = document.getElementById("lobbyChoice");
  const lobbyRoom = document.getElementById("lobbyRoom");
  const btnCreateRoom = document.getElementById("btnCreateRoom");
  const joinCodeInput = document.getElementById("joinCodeInput");
  const btnJoinRoom = document.getElementById("btnJoinRoom");
  const roomCodeDisplay = document.getElementById("roomCodeDisplay");
  const netStatusDot = document.getElementById("netStatusDot");
  const netStatusText = document.getElementById("netStatusText");
  const btnShareLink = document.getElementById("btnShareLink");
  const btnCopyLink = document.getElementById("btnCopyLink");
  const meCardName = document.getElementById("meCardName");
  const meCardCar = document.getElementById("meCardCar");
  const oppCardName = document.getElementById("oppCardName");
  const oppCardCar = document.getElementById("oppCardCar");
  const hostSettings = document.getElementById("hostSettings");
  const roomModeToggle = document.getElementById("roomModeToggle");
  const roomTrackToggle = document.getElementById("roomTrackToggle");
  const guestSettingsInfo = document.getElementById("guestSettingsInfo");
  const guestRoomSummary = document.getElementById("guestRoomSummary");
  const btnStartOnline = document.getElementById("btnStartOnline");
  const btnLeaveRoom = document.getElementById("btnLeaveRoom");

  const videoOverlay = document.getElementById("videoOverlay");
  const gameoverVideo = document.getElementById("gameoverVideo");
  const videoProgressFill = document.getElementById("videoProgressFill");
  const btnSkipVideo = document.getElementById("btnSkipVideo");
  const btnUnmuteVideo = document.getElementById("btnUnmuteVideo");

  const resultOverlay = document.getElementById("resultOverlay");
  const resultBadge = document.getElementById("resultBadge");
  const resultTitle = document.getElementById("resultTitle");
  const resultSub = document.getElementById("resultSub");
  const resultStats = document.getElementById("resultStats");
  const btnRematch = document.getElementById("btnRematch");
  const btnBackMenu = document.getElementById("btnBackMenu");
  const toastEl = document.getElementById("toast");

  // ===================== STATE =====================
  const audio = new window.KRDAudio();
  let viewW = window.innerWidth;
  let viewH = window.innerHeight;
  let dpr = 1;

  const savedName = localStorage.getItem("krd_drift_name") || "Batuhan";
  let selectedCarId = localStorage.getItem("krd_drift_car") || "r34";
  let selectedColorId = localStorage.getItem("krd_drift_color") || "slateBlue";
  let selectedTrackId = localStorage.getItem("krd_drift_track") || "krd";
  let selectedMode = "timed"; // "timed" (60s) | "laps" (3 laps)

  let isOnline = false;
  let phase = "menu"; // "menu" | "lobby" | "countdown" | "playing" | "video" | "result"
  let currentTrack = TRACKS[selectedTrackId];
  let raceMode = "timed";
  let raceTimer = 60;
  let raceElapsed = 0;
  const TARGET_LAPS = 3;

  // Player & Opponent cars
  let player = null;
  let opp = null;
  let oppTarget = null;
  let lastNetSend = 0;

  // Camera
  const cam = { x: 0, y: 0, zoom: 1 };
  let menuCamAngle = 0;

  // Particles & Skid marks & Callouts
  const skidMarks = []; // ring buffer up to 440
  const smokePuffs = [];
  const callouts = [];
  const hornWaves = [];

  // Input state
  const input = {
    left: false,
    right: false,
    drift: false,
    nitro: false,
    brake: false,
    dragSteer: 0,
  };

  // Video end-screen control
  let videoSafetyTimer = null;
  let videoRafId = null;
  let pendingResultPayload = null;

  // ===================== HELPERS =====================
  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add("hidden"), 2300);
  }

  function getCarSpec(id) {
    return CARS.find((c) => c.id === id) || CARS[0];
  }

  function getColorSpec(id) {
    return COLORS.find((c) => c.id === id) || COLORS[0];
  }

  function getTrackDef(id) {
    return TRACK_DEFS.find((t) => t.id === id) || TRACK_DEFS[0];
  }

  function getPlayerName() {
    const raw = (playerNameInput.value || "").trim();
    return raw || "Sürücü";
  }

  function formatScore(n) {
    return Math.round(n || 0).toLocaleString("tr-TR");
  }

  function resize() {
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  // ===================== MENU UI BUILD =====================
  playerNameInput.value = savedName;
  playerNameInput.addEventListener("input", () => {
    localStorage.setItem("krd_drift_name", playerNameInput.value.trim());
    if (net && net.connected) {
      net.updatePresence({ name: getPlayerName() });
      refreshLobbyUI();
    }
  });

  function renderMenuSelections() {
    // Tracks
    trackGrid.innerHTML = "";
    TRACK_DEFS.forEach((t) => {
      const el = document.createElement("div");
      el.className = "track-card" + (t.id === selectedTrackId ? " selected" : "");
      el.innerHTML =
        '<div class="track-card-name">' + t.name + '</div>' +
        '<div class="track-card-desc">' + t.desc + '</div>';
      el.addEventListener("click", () => {
        selectedTrackId = t.id;
        currentTrack = TRACKS[t.id];
        localStorage.setItem("krd_drift_track", t.id);
        renderMenuSelections();
      });
      trackGrid.appendChild(el);
    });

    // Cars
    carGrid.innerHTML = "";
    CARS.forEach((c) => {
      const el = document.createElement("div");
      el.className = "car-card" + (c.id === selectedCarId ? " selected" : "");
      el.innerHTML =
        '<div class="car-card-name">' + c.name + '</div>' +
        '<div class="car-card-tag">' + c.tag + '</div>';
      el.addEventListener("click", () => {
        selectedCarId = c.id;
        localStorage.setItem("krd_drift_car", c.id);
        renderMenuSelections();
        if (net && net.connected) {
          net.updatePresence({ car: selectedCarId });
          refreshLobbyUI();
        }
      });
      carGrid.appendChild(el);
    });

    // Colors
    colorGrid.innerHTML = "";
    COLORS.forEach((col) => {
      const el = document.createElement("button");
      el.className = "color-swatch" + (col.id === selectedColorId ? " selected" : "");
      el.style.background = col.hex;
      el.title = col.name;
      el.addEventListener("click", () => {
        selectedColorId = col.id;
        localStorage.setItem("krd_drift_color", col.id);
        renderMenuSelections();
        if (net && net.connected) {
          net.updatePresence({ color: selectedColorId });
          refreshLobbyUI();
        }
      });
      colorGrid.appendChild(el);
    });
  }

  soloModeToggle.querySelectorAll(".mode-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedMode = btn.dataset.mode;
      soloModeToggle.querySelectorAll(".mode-btn").forEach((b) =>
        b.classList.toggle("active", b.dataset.mode === selectedMode)
      );
    });
  });

  // Room track toggle
  function buildRoomTrackToggle() {
    roomTrackToggle.innerHTML = "";
    TRACK_DEFS.forEach((t) => {
      const btn = document.createElement("button");
      btn.className = "mode-btn" + (t.id === selectedTrackId ? " active" : "");
      btn.dataset.track = t.id;
      btn.textContent = t.name;
      btn.addEventListener("click", () => {
        if (!net.isHost) return;
        selectedTrackId = t.id;
        currentTrack = TRACKS[t.id];
        buildRoomTrackToggle();
        net.updatePresence({ track: selectedTrackId });
        net.sendEvent("settings", { mode: selectedMode, track: selectedTrackId });
      });
      roomTrackToggle.appendChild(btn);
    });
  }

  roomModeToggle.querySelectorAll(".mode-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!net.isHost) return;
      selectedMode = btn.dataset.mode;
      roomModeToggle.querySelectorAll(".mode-btn").forEach((b) =>
        b.classList.toggle("active", b.dataset.mode === selectedMode)
      );
      net.updatePresence({ mode: selectedMode });
      net.sendEvent("settings", { mode: selectedMode, track: selectedTrackId });
    });
  });

  renderMenuSelections();
  buildRoomTrackToggle();

  // ===================== NETWORKING (MQTT-WSS) =====================
  const net = new window.KRDNet({
    onStatus(status, text) {
      netStatusText.textContent = text;
      netStatusDot.className = "status-dot " + (status === "online" ? "online" : status === "error" ? "error" : "");
    },
    onOpponentChange(opponent, isNew) {
      if (opponent && isNew) {
        showToast((opponent.name || "Kardeşin") + " odaya katıldı!");
        if (net.isHost) {
          net.sendEvent("settings", { mode: selectedMode, track: selectedTrackId });
        }
      } else if (!opponent && (phase === "lobby" || phase === "playing")) {
        showToast("Rakip odadan ayrıldı.");
      }
      if (opponent && !net.isHost) {
        if (opponent.mode) selectedMode = opponent.mode;
        if (opponent.track && TRACKS[opponent.track]) {
          selectedTrackId = opponent.track;
          currentTrack = TRACKS[selectedTrackId];
        }
      }
      refreshLobbyUI();
    },
    onEvent(ev) {
      if (ev.type === "settings" && !net.isHost) {
        if (ev.mode) selectedMode = ev.mode;
        if (ev.track && TRACKS[ev.track]) {
          selectedTrackId = ev.track;
          currentTrack = TRACKS[selectedTrackId];
        }
        refreshLobbyUI();
      } else if (ev.type === "start") {
        selectedMode = ev.mode || selectedMode;
        if (ev.track && TRACKS[ev.track]) {
          selectedTrackId = ev.track;
          currentTrack = TRACKS[selectedTrackId];
        }
        startRace(true);
      } else if (ev.type === "horn") {
        audio.playHorn();
        if (opp) {
          hornWaves.push({ x: opp.x, y: opp.y, r: 16, alpha: 0.9 });
          addCallout(opp.x, opp.y - 34, "BEEP!", "#e0a44f");
        }
      } else if (ev.type === "emote") {
        if (opp && ev.emote) {
          addCallout(opp.x, opp.y - 42, ev.emote, "#ffffff", 24);
        }
      } else if (ev.type === "finish") {
        if (opp) {
          opp.finished = true;
          opp.totalScore = ev.score ?? opp.totalScore;
          opp.bestDrift = ev.bestDrift ?? opp.bestDrift;
          opp.finishTime = ev.time ?? raceElapsed;
        }
      } else if (ev.type === "rematch") {
        if (phase === "result" || phase === "video") {
          hideVideoOverlay(false);
          startRace(true);
        }
      }
    },
    onState(st) {
      if (!opp) {
        opp = createCarState(st.car || "r34", st.col || "terracotta", st.name || "Kardeşin", false);
      }
      oppTarget = {
        x: st.x,
        y: st.y,
        angle: st.a,
        vx: st.vx || 0,
        vy: st.vy || 0,
        drifting: !!st.dr,
        nitroActive: !!st.ni,
        totalScore: st.sc || 0,
        activeDrift: st.ad || 0,
        combo: st.co || 1,
        lap: st.lap || 1,
        finished: !!st.fin,
        carId: st.car || opp.carId,
        colorId: st.col || opp.colorId,
        name: st.name || opp.name,
      };
    },
  });

  function getRoomUrl() {
    const u = new URL(window.location.href);
    u.searchParams.set("oda", net.roomCode);
    return u.toString();
  }

  function refreshLobbyUI() {
    meCardName.textContent = getPlayerName();
    meCardCar.textContent = getCarSpec(selectedCarId).name;

    const o = net.opponent;
    if (o) {
      oppCardName.textContent = o.name || "Kardeşin";
      oppCardName.classList.remove("waiting");
      oppCardCar.textContent = getCarSpec(o.car).name;
    } else {
      oppCardName.textContent = "Bekleniyor...";
      oppCardName.classList.add("waiting");
      oppCardCar.textContent = "Linki at, katılsın";
    }

    if (net.isHost) {
      hostSettings.classList.remove("hidden");
      guestSettingsInfo.classList.add("hidden");
      roomModeToggle.querySelectorAll(".mode-btn").forEach((b) =>
        b.classList.toggle("active", b.dataset.mode === selectedMode)
      );
      buildRoomTrackToggle();
      btnStartOnline.disabled = !o;
      btnStartOnline.textContent = o ? "Yarışı Başlat!" : "Kardeşin Bekleniyor...";
    } else {
      hostSettings.classList.add("hidden");
      guestSettingsInfo.classList.remove("hidden");
      const modeTxt = selectedMode === "timed" ? "60sn Drift Kapışması" : "3 Tur Drift Yarışı";
      guestRoomSummary.textContent = getTrackDef(selectedTrackId).name + " · " + modeTxt;
      btnStartOnline.disabled = true;
      btnStartOnline.textContent = o ? "Oda Sahibinin Başlatması Bekleniyor..." : "Odaya Bağlanıyor...";
    }
  }

  function openRoom(code, asHost) {
    phase = "lobby";
    menuOverlay.classList.add("hidden");
    lobbyOverlay.classList.remove("hidden");
    lobbyChoice.classList.add("hidden");
    lobbyRoom.classList.remove("hidden");
    roomCodeDisplay.textContent = code;

    net.join(code, asHost, {
      name: getPlayerName(),
      car: selectedCarId,
      color: selectedColorId,
      mode: selectedMode,
      track: selectedTrackId,
    });
    refreshLobbyUI();
  }

  // ===================== BUTTON EVENTS =====================
  btnPlaySolo.addEventListener("click", () => {
    audio.ensure();
    startRace(false);
  });

  btnOpenOnline.addEventListener("click", () => {
    audio.ensure();
    phase = "lobby";
    menuOverlay.classList.add("hidden");
    lobbyOverlay.classList.remove("hidden");
    lobbyChoice.classList.remove("hidden");
    lobbyRoom.classList.add("hidden");
  });

  btnCloseLobby.addEventListener("click", () => {
    net.leave();
    lobbyOverlay.classList.add("hidden");
    menuOverlay.classList.remove("hidden");
    phase = "menu";
  });

  btnCreateRoom.addEventListener("click", () => {
    const code = window.KRDNet.generateCode();
    openRoom(code, true);
  });

  btnJoinRoom.addEventListener("click", () => {
    const code = window.KRDNet.normalizeCode(joinCodeInput.value);
    if (code.length < 3) {
      showToast("Geçerli bir oda kodu gir.");
      return;
    }
    openRoom(code, false);
  });

  btnLeaveRoom.addEventListener("click", () => {
    net.leave();
    lobbyRoom.classList.add("hidden");
    lobbyChoice.classList.remove("hidden");
  });

  btnCopyLink.addEventListener("click", async () => {
    const link = getRoomUrl();
    try {
      await navigator.clipboard.writeText(link);
      showToast("Oda linki kopyalandı!");
    } catch {
      showToast("Oda Kodu: " + net.roomCode);
    }
  });

  btnShareLink.addEventListener("click", async () => {
    const link = getRoomUrl();
    if (navigator.share) {
      try {
        await navigator.share({
          title: "KRD Drift Online — Kapışalım!",
          text: "Gel aynı pistte yan yana drift atalım! Oda kodu: " + net.roomCode,
          url: link,
        });
        return;
      } catch {}
    }
    try {
      await navigator.clipboard.writeText(link);
      showToast("Link kopyalandı, WhatsApp'tan yapıştır!");
    } catch {
      showToast("Oda Kodu: " + net.roomCode);
    }
  });

  btnStartOnline.addEventListener("click", () => {
    if (!net.isHost || !net.opponent) return;
    audio.ensure();
    net.sendEvent("start", { mode: selectedMode, track: selectedTrackId });
    startRace(true);
  });

  btnHudMute.addEventListener("click", () => {
    audio.setMuted(!audio.muted);
    btnHudMute.textContent = audio.muted ? "🔇" : "🔊";
    if (!audio.muted && phase === "playing") {
      audio.startEngine();
    }
  });

  btnHudExit.addEventListener("click", () => {
    stopRaceToMenu();
  });

  btnHorn.addEventListener("click", () => {
    audio.playHorn();
    if (player) {
      hornWaves.push({ x: player.x, y: player.y, r: 16, alpha: 0.9 });
      addCallout(player.x, player.y - 34, "BEEP!", "#e0a44f");
    }
    if (isOnline) net.sendEvent("horn");
  });

  emoteBar.querySelectorAll(".emote-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const em = btn.dataset.emote;
      if (player) addCallout(player.x, player.y - 42, em, "#ffffff", 24);
      if (isOnline) net.sendEvent("emote", { emote: em });
    });
  });

  btnRematch.addEventListener("click", () => {
    resultOverlay.classList.add("hidden");
    if (isOnline) {
      net.sendEvent("rematch");
      startRace(true);
    } else {
      startRace(false);
    }
  });

  btnBackMenu.addEventListener("click", () => {
    stopRaceToMenu();
  });

  // ===================== TOUCH & KEYBOARD CONTROLS =====================
  // Slide-friendly steering cluster for portrait thumb control
  let steerPointerId = null;
  function updateSteerFromPoint(clientX) {
    const rectL = btnSteerLeft.getBoundingClientRect();
    const rectR = btnSteerRight.getBoundingClientRect();
    const mid = (rectL.right + rectR.left) / 2;
    const isLeft = clientX < mid;
    input.left = isLeft;
    input.right = !isLeft;
    btnSteerLeft.classList.toggle("pressed", input.left);
    btnSteerRight.classList.toggle("pressed", input.right);
  }

  steerCluster.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    steerPointerId = e.pointerId;
    steerCluster.setPointerCapture?.(e.pointerId);
    updateSteerFromPoint(e.clientX);
  });
  steerCluster.addEventListener("pointermove", (e) => {
    if (e.pointerId !== steerPointerId) return;
    updateSteerFromPoint(e.clientX);
  });
  function clearSteer(e) {
    if (e.pointerId !== steerPointerId) return;
    steerPointerId = null;
    input.left = false;
    input.right = false;
    btnSteerLeft.classList.remove("pressed");
    btnSteerRight.classList.remove("pressed");
  }
  steerCluster.addEventListener("pointerup", clearSteer);
  steerCluster.addEventListener("pointercancel", clearSteer);

  function bindHoldBtn(el, key) {
    el.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      input[key] = true;
      el.classList.add("pressed");
      el.setPointerCapture?.(e.pointerId);
    });
    const up = () => {
      input[key] = false;
      el.classList.remove("pressed");
    };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("lostpointercapture", up);
  }
  bindHoldBtn(btnDrift, "drift");
  bindHoldBtn(btnNitro, "nitro");

  // Optional gentle drag-steer on upper canvas
  let dragId = null;
  let dragStartX = 0;
  canvas.addEventListener("pointerdown", (e) => {
    if (phase !== "playing") return;
    if (e.clientY > viewH - 130) return;
    dragId = e.pointerId;
    dragStartX = e.clientX;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerId !== dragId) return;
    const dx = e.clientX - dragStartX;
    input.dragSteer = Math.max(-1, Math.min(1, dx / 70));
  });
  const endDrag = (e) => {
    if (e.pointerId !== dragId) return;
    dragId = null;
    input.dragSteer = 0;
  };
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);

  window.addEventListener("keydown", (e) => {
    if (document.activeElement && document.activeElement.tagName === "INPUT") return;
    if (e.code === "ArrowLeft" || e.code === "KeyA") input.left = true;
    if (e.code === "ArrowRight" || e.code === "KeyD") input.right = true;
    if (e.code === "Space") {
      input.drift = true;
      if (phase === "playing") e.preventDefault();
    }
    if (e.code === "ArrowDown" || e.code === "KeyS") input.brake = true;
    if (e.code === "ShiftLeft" || e.code === "ShiftRight") input.nitro = true;
    if (e.code === "KeyH" && phase === "playing") btnHorn.click();
  });

  window.addEventListener("keyup", (e) => {
    if (e.code === "ArrowLeft" || e.code === "KeyA") input.left = false;
    if (e.code === "ArrowRight" || e.code === "KeyD") input.right = false;
    if (e.code === "Space") input.drift = false;
    if (e.code === "ArrowDown" || e.code === "KeyS") input.brake = false;
    if (e.code === "ShiftLeft" || e.code === "ShiftRight") input.nitro = false;
  });

  // ===================== CAR STATE & PHYSICS =====================
  function createCarState(carId, colorId, name, isMe, laneOffset = 0) {
    const startNode = currentTrack.nodes[0];
    const startAngle = Math.atan2(startNode.ty, startNode.tx);
    return {
      carId,
      colorId,
      name,
      isMe,
      x: startNode.x + startNode.nx * laneOffset,
      y: startNode.y + startNode.ny * laneOffset,
      vx: 0,
      vy: 0,
      angle: startAngle,
      steerAngle: 0,
      speed: 0,
      slipAngle: 0,
      drifting: false,
      driftTime: 0,
      driftGrace: 0,
      activeDrift: 0,
      combo: 1,
      totalScore: 0,
      bestDrift: 0,
      apexCount: 0,
      nitro: 100,
      nitroActive: false,
      nodeIdx: 0,
      lap: 1,
      furthestIdx: 0,
      finished: false,
      finishTime: 0,
      prevRearL: null,
      prevRearR: null,
      bumpCooldown: 0,
    };
  }

  function addCallout(x, y, text, color = "#e0a44f", size = 15) {
    callouts.push({ x, y, text, color, size, life: 1.0 });
  }

  function emitSmoke(x, y, vx, vy, count = 1) {
    for (let i = 0; i < count; i++) {
      if (smokePuffs.length > 160) smokePuffs.shift();
      smokePuffs.push({
        x: x + (Math.random() - 0.5) * 8,
        y: y + (Math.random() - 0.5) * 8,
        vx: vx * 0.15 + (Math.random() - 0.5) * 24,
        vy: vy * 0.15 + (Math.random() - 0.5) * 24,
        r: 6 + Math.random() * 6,
        alpha: 0.42,
      });
    }
  }

  function addSkid(x1, y1, x2, y2) {
    if (skidMarks.length >= 440) skidMarks.shift();
    skidMarks.push({ x1, y1, x2, y2, alpha: 0.45 });
  }

  function getRearTirePositions(car) {
    const spec = getCarSpec(car.carId);
    const cos = Math.cos(car.angle);
    const sin = Math.sin(car.angle);
    const back = -spec.length * 0.34;
    const halfW = spec.width * 0.42;
    return {
      l: {
        x: car.x + cos * back - sin * halfW,
        y: car.y + sin * back + cos * halfW,
      },
      r: {
        x: car.x + cos * back + sin * halfW,
        y: car.y + sin * back - cos * halfW,
      },
    };
  }

  function updateCarPhysics(car, dt) {
    const spec = getCarSpec(car.carId);
    const steerRaw = (input.right ? 1 : 0) - (input.left ? 1 : 0) + input.dragSteer;
    const steer = Math.max(-1, Math.min(1, steerRaw));
    car.steerAngle += (steer * 0.55 - car.steerAngle) * Math.min(1, dt * 14);

    // Nitro
    car.nitroActive = input.nitro && car.nitro > 4 && !input.brake;
    if (car.nitroActive) {
      car.nitro = Math.max(0, car.nitro - dt * 36);
    } else {
      car.nitro = Math.min(100, car.nitro + dt * (car.drifting ? 15 : 5));
    }

    const fx = Math.cos(car.angle);
    const fy = Math.sin(car.angle);
    const rx = -fy;
    const ry = fx;

    let vFwd = car.vx * fx + car.vy * fy;
    let vLat = car.vx * rx + car.vy * ry;

    // Auto-throttle unless holding brake
    const maxSpd = spec.maxSpeed + (car.nitroActive ? spec.nitroBoost : 0);
    if (input.brake) {
      vFwd -= spec.accel * 1.1 * dt;
      if (vFwd < -90) vFwd = -90;
    } else {
      const accelBoost = car.nitroActive ? 1.55 : 1.0;
      const driftDrag = input.drift ? 0.88 : 1.0;
      if (vFwd < maxSpd * driftDrag) {
        vFwd += spec.accel * accelBoost * dt;
      } else {
        vFwd += (maxSpd * driftDrag - vFwd) * Math.min(1, dt * 3.0);
      }
    }

    // Steering yaw rate — extra snappy when initiating/holding drift
    const speedFactor = Math.min(1, Math.abs(vFwd) / 140);
    const driftYawMult = input.drift ? 1.32 : (car.drifting ? 1.12 : 1.0);
    const dirSign = vFwd >= -5 ? 1 : -1;
    let yawDelta = steer * spec.steerRate * driftYawMult * speedFactor * dirSign * dt;

    // Gentle counter-steer assist to prevent frustrating spin-outs while holding long drifts
    const slipNow = Math.atan2(vLat, Math.max(60, Math.abs(vFwd)));
    if (Math.abs(slipNow) > 0.72) {
      yawDelta += (slipNow > 0 ? 1 : -1) * 1.4 * dt;
    }
    car.angle = normAngle(car.angle + yawDelta);

    // Recompute basis after yaw for smooth velocity transfer into lateral slide
    const nfx = Math.cos(car.angle);
    const nfy = Math.sin(car.angle);
    const nrx = -nfy;
    const nry = nfx;

    // Blend existing world velocity into new heading
    const worldVx = fx * vFwd + rx * vLat;
    const worldVy = fy * vFwd + ry * vLat;
    let newFwd = worldVx * nfx + worldVy * nfy;
    let newLat = worldVx * nrx + worldVy * nry;

    // Lateral grip: loose during handbrake or active slide, planted on straights
    let latGrip = 6.0;
    if (input.drift) {
      latGrip = spec.driftGrip;
      // Subtle kick-out when pressing drift while turning
      if (Math.abs(steer) > 0.15 && Math.abs(newFwd) > 130) {
        newLat -= steer * 135 * dt;
      }
    } else if (Math.abs(newLat) > 65) {
      latGrip = spec.driftGrip + 1.15;
    }

    newLat *= Math.exp(-latGrip * dt);
    newFwd *= Math.exp(-0.22 * dt);

    car.vx = nfx * newFwd + nrx * newLat;
    car.vy = nfy * newFwd + nry * newLat;
    car.x += car.vx * dt;
    car.y += car.vy * dt;
    car.speed = Math.hypot(car.vx, car.vy);

    // Slip angle
    if (car.speed > 55) {
      const velAng = Math.atan2(car.vy, car.vx);
      car.slipAngle = normAngle(car.angle - velAng);
    } else {
      car.slipAngle = 0;
    }

    // Track boundary & lap tracking
    if (car.bumpCooldown > 0) car.bumpCooldown -= dt;
    const closest = findClosestNode(currentTrack, car.x, car.y, car.nodeIdx);
    const prevIdx = car.nodeIdx;
    car.nodeIdx = closest.idx;

    const totalNodes = currentTrack.nodes.length;
    if (closest.idx > car.furthestIdx && closest.idx - car.furthestIdx < totalNodes * 0.45) {
      car.furthestIdx = closest.idx;
    }
    // Detect lap completion (crossing from last 15% to first 15%)
    if (prevIdx > totalNodes * 0.85 && closest.idx < totalNodes * 0.15 && car.furthestIdx > totalNodes * 0.75) {
      car.lap++;
      car.furthestIdx = closest.idx;
      audio.playLap();
      addCallout(car.x, car.y - 38, "TUR " + car.lap + "!", "#4eb89e", 18);
      if (raceMode === "laps" && car.lap > TARGET_LAPS) {
        car.finished = true;
        car.finishTime = raceElapsed;
      }
    }

    const hw = currentTrack.halfWidth;
    if (closest.dist > hw) {
      // Soft curb drag
      car.vx *= Math.exp(-1.5 * dt);
      car.vy *= Math.exp(-1.5 * dt);
    }
    const maxDist = hw + 22;
    if (closest.dist > maxDist) {
      // Gentle elastic barrier bounce back onto track
      const nd = closest.node;
      const toCarX = car.x - nd.x;
      const toCarY = car.y - nd.y;
      const d = Math.hypot(toCarX, toCarY) || 1;
      const ux = toCarX / d;
      const uy = toCarY / d;
      car.x = nd.x + ux * maxDist;
      car.y = nd.y + uy * maxDist;

      const outVel = car.vx * ux + car.vy * uy;
      if (outVel > 0) {
        car.vx -= ux * outVel * 1.35;
        car.vy -= uy * outVel * 1.35;
        car.vx *= 0.78;
        car.vy *= 0.78;

        if (outVel > 95 && car.bumpCooldown <= 0) {
          car.bumpCooldown = 0.55;
          audio.playBump();
          if (car.activeDrift > 70) {
            car.activeDrift = 0;
            car.combo = 1;
            car.driftTime = 0;
            addCallout(car.x, car.y - 30, "BARİYER", "#d46a5a", 14);
          }
        }
      }
    }

    // Drift scoring & combos
    const absSlip = Math.abs(car.slipAngle);
    const isSliding = car.speed > 115 && absSlip > 0.27;
    if (isSliding) {
      car.drifting = true;
      car.driftGrace = 0.68;
      car.driftTime += dt;
      const ptsGain = absSlip * car.speed * 0.16 * dt;
      car.activeDrift += ptsGain;
      if (car.driftTime > 8.2) car.combo = 5;
      else if (car.driftTime > 5.5) car.combo = 4;
      else if (car.driftTime > 3.2) car.combo = 3;
      else if (car.driftTime > 1.4) car.combo = 2;
      else car.combo = 1;

      // Apex clipping bonus
      for (const ap of currentTrack.apexes) {
        if (ap.cooldown > 0) continue;
        if (Math.hypot(car.x - ap.x, car.y - ap.y) < 58) {
          ap.cooldown = 5.0;
          car.activeDrift += 150;
          car.apexCount++;
          audio.playApex();
          addCallout(ap.x, ap.y - 24, "+APEX! +150", "#4eb89e", 15);
        }
      }
    } else {
      car.drifting = false;
      if (car.driftGrace > 0) {
        car.driftGrace -= dt;
      } else if (car.activeDrift > 0) {
        const banked = Math.round(car.activeDrift * car.combo);
        if (banked >= 25) {
          car.totalScore += banked;
          if (banked > car.bestDrift) car.bestDrift = banked;
          car.nitro = Math.min(100, car.nitro + Math.min(28, banked / 45));
          audio.playBank(car.combo);
          addCallout(car.x, car.y - 36, "+" + formatScore(banked), "#e0a44f", 17);
        }
        car.activeDrift = 0;
        car.combo = 1;
        car.driftTime = 0;
      }
    }

    // Skid marks & tire smoke
    const rear = getRearTirePositions(car);
    if (car.drifting || (input.drift && car.speed > 100)) {
      if (car.prevRearL && car.prevRearR) {
        addSkid(car.prevRearL.x, car.prevRearL.y, rear.l.x, rear.l.y);
        addSkid(car.prevRearR.x, car.prevRearR.y, rear.r.x, rear.r.y);
      }
      if (Math.random() < 0.72) {
        emitSmoke(rear.l.x, rear.l.y, car.vx, car.vy, 1);
        emitSmoke(rear.r.x, rear.r.y, car.vx, car.vy, 1);
      }
    }
    car.prevRearL = rear.l;
    car.prevRearR = rear.r;

    // Engine + tire screech audio
    const driftInt = isSliding ? Math.min(1, (absSlip - 0.22) / 0.75) : 0;
    audio.updateEngine(car.speed / spec.maxSpeed, driftInt, car.nitroActive);
  }

  function updateOpponentInterpolation(dt) {
    if (!opp || !oppTarget) return;
    const t = Math.min(1, dt * 13);
    opp.x += (oppTarget.x - opp.x) * t;
    opp.y += (oppTarget.y - opp.y) * t;
    opp.angle = lerpAngle(opp.angle, oppTarget.angle, t);
    opp.vx = oppTarget.vx;
    opp.vy = oppTarget.vy;
    opp.drifting = oppTarget.drifting;
    opp.nitroActive = oppTarget.nitroActive;
    opp.totalScore = oppTarget.totalScore;
    opp.activeDrift = oppTarget.activeDrift;
    opp.combo = oppTarget.combo;
    opp.lap = oppTarget.lap;
    opp.finished = oppTarget.finished;
    opp.carId = oppTarget.carId;
    opp.colorId = oppTarget.colorId;
    opp.name = oppTarget.name;

    const rear = getRearTirePositions(opp);
    if (opp.drifting) {
      if (opp.prevRearL && opp.prevRearR) {
        addSkid(opp.prevRearL.x, opp.prevRearL.y, rear.l.x, rear.l.y);
        addSkid(opp.prevRearR.x, opp.prevRearR.y, rear.r.x, rear.r.y);
      }
      if (Math.random() < 0.55) {
        emitSmoke(rear.l.x, rear.l.y, opp.vx, opp.vy, 1);
        emitSmoke(rear.r.x, rear.r.y, opp.vx, opp.vy, 1);
      }
    }
    opp.prevRearL = rear.l;
    opp.prevRearR = rear.r;
  }

  // ===================== RACE LIFECYCLE =====================
  let countdownTimer = null;

  function startRace(onlineMode) {
    isOnline = !!onlineMode;
    raceMode = selectedMode;
    currentTrack = TRACKS[selectedTrackId];
    currentTrack.apexes.forEach((a) => (a.cooldown = 0));

    skidMarks.length = 0;
    smokePuffs.length = 0;
    callouts.length = 0;
    hornWaves.length = 0;
    raceTimer = 60.0;
    raceElapsed = 0;
    oppTarget = null;

    const myLane = isOnline ? (net.isHost ? -28 : 28) : 0;
    player = createCarState(selectedCarId, selectedColorId, getPlayerName(), true, myLane);

    if (isOnline && net.opponent) {
      const oppLane = net.isHost ? 28 : -28;
      opp = createCarState(
        net.opponent.car || "r34",
        net.opponent.color || "terracotta",
        net.opponent.name || "Kardeşin",
        false,
        oppLane
      );
    } else {
      opp = null;
    }

    cam.x = player.x;
    cam.y = player.y;

    menuOverlay.classList.add("hidden");
    lobbyOverlay.classList.add("hidden");
    resultOverlay.classList.add("hidden");
    hideVideoOverlay(false);
    hud.classList.remove("hidden");

    hudTrack.textContent = currentTrack.def.short;
    hudTimerLabel.textContent = raceMode === "timed" ? "SÜRE" : "TUR";
    btnHorn.classList.toggle("hidden", !isOnline);
    emoteBar.classList.toggle("hidden", !isOnline);
    hudOppBar.classList.toggle("hidden", !isOnline);

    // 3-2-1 Countdown
    phase = "countdown";
    countdownOverlay.classList.remove("hidden");
    let step = 3;
    countdownNum.textContent = "3";
    countdownSub.textContent = currentTrack.def.name.toUpperCase();
    audio.playCountdown(false);

    clearInterval(countdownTimer);
    countdownTimer = setInterval(() => {
      step--;
      if (step > 0) {
        countdownNum.textContent = String(step);
        audio.playCountdown(false);
      } else if (step === 0) {
        countdownNum.textContent = "BAŞLA!";
        countdownSub.textContent = "DRİFT ZAMANI";
        audio.playCountdown(true);
        phase = "playing";
        if (!audio.muted) audio.startEngine();
      } else {
        clearInterval(countdownTimer);
        countdownOverlay.classList.add("hidden");
      }
    }, 780);
  }

  function finishRace() {
    if (phase === "video" || phase === "result") return;
    // Bank any remaining active drift
    if (player && player.activeDrift > 0) {
      const banked = Math.round(player.activeDrift * player.combo);
      player.totalScore += banked;
      if (banked > player.bestDrift) player.bestDrift = banked;
      player.activeDrift = 0;
    }

    // Silence engine & tire audio immediately
    audio.stopEngine();

    if (isOnline) {
      net.sendEvent("finish", {
        score: Math.round(player.totalScore),
        bestDrift: Math.round(player.bestDrift),
        time: raceElapsed,
      });
    }

    // Save personal best in solo
    const pbKey = "krd_drift_pb_" + selectedTrackId + "_" + raceMode;
    const prevPb = Number(localStorage.getItem(pbKey) || 0);
    const isNewRecord = player.totalScore > prevPb;
    if (isNewRecord) {
      localStorage.setItem(pbKey, String(Math.round(player.totalScore)));
    }

    pendingResultPayload = {
      isOnline,
      myScore: Math.round(player.totalScore),
      myBest: Math.round(player.bestDrift),
      myApex: player.apexCount,
      myTime: raceElapsed,
      oppScore: opp ? Math.round(opp.totalScore) : 0,
      oppName: opp ? opp.name : "Kardeşin",
      isNewRecord,
      pb: Math.max(prevPb, Math.round(player.totalScore)),
    };

    hud.classList.add("hidden");
    showEndVideoOverlay();
  }

  // ===================== END-SCREEN VIDEO OVERLAY =====================
  function showEndVideoOverlay() {
    phase = "video";
    videoOverlay.classList.remove("hidden");
    btnUnmuteVideo.classList.add("hidden");
    videoProgressFill.style.width = "0%";

    gameoverVideo.pause();
    gameoverVideo.currentTime = 0;
    gameoverVideo.muted = false;

    const finishVideo = () => {
      if (phase !== "video") return;
      hideVideoOverlay(true);
    };

    gameoverVideo.onended = finishVideo;

    clearTimeout(videoSafetyTimer);
    videoSafetyTimer = setTimeout(finishVideo, 6200);

    const p = gameoverVideo.play();
    if (p && typeof p.catch === "function") {
      p.catch(() => {
        // Mobile autoplay blocked unmuted play -> fallback to muted + "Sesi Aç" button
        gameoverVideo.muted = true;
        btnUnmuteVideo.classList.remove("hidden");
        gameoverVideo.play().catch(() => {});
      });
    }

    const tickProgress = () => {
      if (phase !== "video") return;
      const dur = gameoverVideo.duration || 5.5;
      const pct = Math.min(100, (gameoverVideo.currentTime / dur) * 100);
      videoProgressFill.style.width = pct.toFixed(1) + "%";
      videoRafId = requestAnimationFrame(tickProgress);
    };
    cancelAnimationFrame(videoRafId);
    videoRafId = requestAnimationFrame(tickProgress);
  }

  function hideVideoOverlay(revealResult) {
    clearTimeout(videoSafetyTimer);
    cancelAnimationFrame(videoRafId);
    gameoverVideo.onended = null;
    try {
      gameoverVideo.pause();
    } catch {}
    videoOverlay.classList.add("hidden");
    if (revealResult && pendingResultPayload) {
      showResultScreen(pendingResultPayload);
    }
  }

  btnSkipVideo.addEventListener("click", () => {
    hideVideoOverlay(true);
  });

  btnUnmuteVideo.addEventListener("click", () => {
    gameoverVideo.muted = false;
    btnUnmuteVideo.classList.add("hidden");
    gameoverVideo.play().catch(() => {});
  });

  function showResultScreen(r) {
    phase = "result";
    resultOverlay.classList.remove("hidden");

    if (r.isOnline) {
      const won = r.myScore >= r.oppScore;
      resultBadge.textContent = won ? "KAZANDIN!" : "RÖVANŞ ZAMANI";
      resultTitle.textContent = won ? "Pist Senin!" : r.oppName + " Önde Bitirdi";
      resultSub.textContent =
        getPlayerName() + " " + formatScore(r.myScore) + " — " + formatScore(r.oppScore) + " " + r.oppName;
      btnRematch.textContent = "Tekrar Kapış";
      resultStats.innerHTML =
        '<div class="stat-box"><div class="stat-box-label">SENİN SKORUN</div><div class="stat-box-val">' + formatScore(r.myScore) + '</div></div>' +
        '<div class="stat-box"><div class="stat-box-label">' + r.oppName.toUpperCase() + '</div><div class="stat-box-val">' + formatScore(r.oppScore) + '</div></div>' +
        '<div class="stat-box"><div class="stat-box-label">EN İYİ DRİFT</div><div class="stat-box-val">' + formatScore(r.myBest) + '</div></div>' +
        '<div class="stat-box"><div class="stat-box-label">APEX VURUŞU</div><div class="stat-box-val">' + r.myApex + '</div></div>';
    } else {
      resultBadge.textContent = r.isNewRecord ? "YENİ REKOR!" : "DRİFT TAMAMLANDI";
      resultTitle.textContent = formatScore(r.myScore) + " Puan";
      resultSub.textContent = currentTrack.def.name + " · En iyi rekorun: " + formatScore(r.pb);
      btnRematch.textContent = "Tekrar Drift At";
      resultStats.innerHTML =
        '<div class="stat-box"><div class="stat-box-label">TOPLAM SKOR</div><div class="stat-box-val">' + formatScore(r.myScore) + '</div></div>' +
        '<div class="stat-box"><div class="stat-box-label">EN İYİ DRİFT</div><div class="stat-box-val">' + formatScore(r.myBest) + '</div></div>' +
        '<div class="stat-box"><div class="stat-box-label">APEX BONUSU</div><div class="stat-box-val">' + r.myApex + '</div></div>' +
        '<div class="stat-box"><div class="stat-box-label">SÜRE</div><div class="stat-box-val">' + r.myTime.toFixed(1) + 's</div></div>';
    }
  }

  function stopRaceToMenu() {
    clearInterval(countdownTimer);
    audio.stopEngine();
    hideVideoOverlay(false);
    hud.classList.add("hidden");
    countdownOverlay.classList.add("hidden");
    resultOverlay.classList.add("hidden");
    if (isOnline) {
      lobbyOverlay.classList.remove("hidden");
      phase = "lobby";
    } else {
      menuOverlay.classList.remove("hidden");
      phase = "menu";
    }
  }

  // ===================== RENDERING (CALM MATTE, ZERO BLUR) =====================
  function drawBackgroundGrid() {
    ctx.fillStyle = "#1d2624"; // Calm muted sage-slate infield
    ctx.fillRect(0, 0, viewW, viewH);

    // Subtle matte contour grid
    const step = 120;
    const startX = -((cam.x * cam.zoom) % (step * cam.zoom));
    const startY = -((cam.y * cam.zoom) % (step * cam.zoom));
    ctx.strokeStyle = "#222d2a";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = startX - step; x < viewW + step; x += step * cam.zoom) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, viewH);
    }
    for (let y = startY - step; y < viewH + step; y += step * cam.zoom) {
      ctx.moveTo(0, y);
      ctx.lineTo(viewW, y);
    }
    ctx.stroke();
  }

  function drawTrackWorld(track) {
    const nodes = track.nodes;
    const hw = track.halfWidth;

    // 1. Gravel runoff shoulder
    ctx.beginPath();
    nodes.forEach((n, i) => (i === 0 ? ctx.moveTo(n.x, n.y) : ctx.lineTo(n.x, n.y)));
    ctx.closePath();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.strokeStyle = "#2c3136";
    ctx.lineWidth = (hw + 24) * 2;
    ctx.stroke();

    // 2. Matte slate asphalt
    ctx.strokeStyle = "#262b34";
    ctx.lineWidth = hw * 2;
    ctx.stroke();

    // 3. Subtle darker racing line wear
    ctx.strokeStyle = "#222730";
    ctx.lineWidth = hw * 1.15;
    ctx.stroke();

    // 4. Calm dashed centerline
    ctx.save();
    ctx.setLineDash([22, 26]);
    ctx.strokeStyle = "#3c4554";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();

    // 5. Matte terracotta & off-white apex curbs on curves
    for (let i = 0; i < nodes.length; i += 2) {
      const n1 = nodes[i];
      const n2 = nodes[(i + 2) % nodes.length];
      if (Math.abs(n1.curv) < 0.025) continue;
      const side = n1.curv > 0 ? 1 : -1;
      const isRed = Math.floor(i / 2) % 2 === 0;
      ctx.strokeStyle = isRed ? "#b85c4f" : "#d5d9e0";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(n1.x + n1.nx * side * (hw - 2), n1.y + n1.ny * side * (hw - 2));
      ctx.lineTo(n2.x + n2.nx * side * (hw - 2), n2.y + n2.ny * side * (hw - 2));
      ctx.stroke();
    }

    // 6. Apex target markers
    for (const ap of track.apexes) {
      ctx.beginPath();
      ctx.arc(ap.x, ap.y, 13, 0, Math.PI * 2);
      ctx.fillStyle = ap.cooldown > 0 ? "rgba(78, 184, 158, 0.2)" : "rgba(224, 164, 79, 0.22)";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = ap.cooldown > 0 ? "#4eb89e" : "#e0a44f";
      ctx.stroke();
    }

    // 7. Start / Finish line (crisp checkered band)
    const s0 = nodes[0];
    ctx.save();
    ctx.translate(s0.x, s0.y);
    ctx.rotate(Math.atan2(s0.ty, s0.tx));
    const sq = 16;
    const rows = Math.floor((hw * 2) / sq);
    for (let r = 0; r < rows; r++) {
      const y = -hw + r * sq;
      ctx.fillStyle = r % 2 === 0 ? "#dce0e8" : "#222730";
      ctx.fillRect(-sq, y, sq, sq);
      ctx.fillStyle = r % 2 === 1 ? "#dce0e8" : "#222730";
      ctx.fillRect(0, y, sq, sq);
    }
    // Subtle BYC painted mark on start straight
    ctx.fillStyle = "rgba(220, 224, 232, 0.22)";
    ctx.font = "800 18px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("KRD DRİFT · BY BYC", -95, 6);
    ctx.restore();

    // 8. Outer tire barriers
    ctx.fillStyle = "#191d23";
    ctx.strokeStyle = "#3a424f";
    ctx.lineWidth = 2;
    for (const b of track.barriers) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 9. Warm soft matte trackside lamps (zero blur!)
    for (const l of track.lamps) {
      ctx.beginPath();
      ctx.arc(l.x, l.y, 38, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(226, 184, 118, 0.06)";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(l.x, l.y, 16, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(226, 184, 118, 0.12)";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(l.x, l.y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = "#e8c88e";
      ctx.fill();
    }
  }

  function drawSkidMarks() {
    ctx.lineWidth = 4.2;
    ctx.lineCap = "round";
    for (const s of skidMarks) {
      ctx.strokeStyle = "rgba(14, 17, 22, " + s.alpha.toFixed(3) + ")";
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
      ctx.stroke();
    }
  }

  function drawSmoke() {
    for (const p of smokePuffs) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(216, 222, 232, " + p.alpha.toFixed(3) + ")";
      ctx.fill();
    }
  }

  function roundRectPath(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawCar(car) {
    const spec = getCarSpec(car.carId);
    const col = getColorSpec(car.colorId);
    const L = spec.length;
    const W = spec.width;

    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.angle);

    // 1. Soft offset ground shadow (clean matte shadow)
    ctx.fillStyle = "rgba(10, 12, 16, 0.42)";
    roundRectPath(-L / 2 + 4, -W / 2 + 5, L, W, 7);
    ctx.fill();

    // 2. Warm headlight cones
    ctx.fillStyle = "rgba(236, 214, 166, 0.11)";
    ctx.beginPath();
    ctx.moveTo(L / 2 - 2, -W * 0.34);
    ctx.lineTo(L / 2 + 88, -W * 1.15);
    ctx.lineTo(L / 2 + 88, W * 1.15);
    ctx.lineTo(L / 2 - 2, W * 0.34);
    ctx.closePath();
    ctx.fill();

    // 3. Nitro exhaust flame
    if (car.nitroActive) {
      ctx.fillStyle = "#4eb89e";
      ctx.beginPath();
      ctx.moveTo(-L / 2, -6);
      ctx.lineTo(-L / 2 - 24 - Math.random() * 10, 0);
      ctx.lineTo(-L / 2, 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#e8c888";
      ctx.beginPath();
      ctx.moveTo(-L / 2, -3);
      ctx.lineTo(-L / 2 - 13, 0);
      ctx.lineTo(-L / 2, 3);
      ctx.closePath();
      ctx.fill();
    }

    // 4. Wheels (front wheels steer!)
    ctx.fillStyle = "#14171c";
    const wheelL = 11, wheelW = 5;
    // Rear wheels
    ctx.fillRect(-L * 0.36, -W / 2 - 2, wheelL, wheelW);
    ctx.fillRect(-L * 0.36, W / 2 - 3, wheelL, wheelW);
    // Front wheels
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(L * 0.28, side * (W / 2 - 0.5));
      ctx.rotate(car.steerAngle || 0);
      ctx.fillRect(-wheelL / 2, -wheelW / 2, wheelL, wheelW);
      ctx.restore();
    });

    // 5. Car body
    ctx.fillStyle = col.hex;
    ctx.strokeStyle = "#181d24";
    ctx.lineWidth = 1.6;
    if (car.carId === "f1") {
      // Proto F1 silhouette
      roundRectPath(-L / 2 + 4, -W * 0.34, L - 8, W * 0.68, 6);
      ctx.fill();
      ctx.stroke();
      // Front & rear wings
      ctx.fillStyle = col.accent;
      ctx.fillRect(L / 2 - 6, -W * 0.52, 6, W * 1.04);
      ctx.fillRect(-L / 2, -W * 0.52, 7, W * 1.04);
      // Cockpit
      ctx.fillStyle = "#1b212b";
      roundRectPath(-8, -5.5, 16, 11, 5);
      ctx.fill();
    } else {
      roundRectPath(-L / 2, -W / 2, L, W, car.carId === "doblo" ? 5 : 8);
      ctx.fill();
      ctx.stroke();

      // Cabin / Windshield
      ctx.fillStyle = "#1c232e";
      if (car.carId === "doblo") {
        roundRectPath(-L * 0.4, -W * 0.38, L * 0.68, W * 0.76, 4);
      } else {
        roundRectPath(-L * 0.26, -W * 0.36, L * 0.48, W * 0.72, 5);
      }
      ctx.fill();

      // Roof highlight
      ctx.fillStyle = col.accent;
      if (car.carId === "doblo") {
        roundRectPath(-L * 0.36, -W * 0.3, L * 0.46, W * 0.6, 3);
      } else {
        roundRectPath(-L * 0.18, -W * 0.27, L * 0.28, W * 0.54, 3);
      }
      ctx.fill();

      // Rear wing for R34 / GT3
      if (car.carId === "r34" || car.carId === "gt3") {
        ctx.fillStyle = "#1a1f28";
        ctx.fillRect(-L / 2 + 1, -W * 0.46, 5, W * 0.92);
      }
    }

    // Headlights & Taillights
    ctx.fillStyle = "#f2dfb8";
    ctx.fillRect(L / 2 - 3, -W * 0.36, 3, 5);
    ctx.fillRect(L / 2 - 3, W * 0.36 - 5, 3, 5);
    ctx.fillStyle = car.drifting ? "#e06454" : "#8f3c33";
    ctx.fillRect(-L / 2, -W * 0.36, 2.5, 5);
    ctx.fillRect(-L / 2, W * 0.36 - 5, 2.5, 5);

    ctx.restore();

    // Opponent name tag & live drift badge
    if (!car.isMe) {
      ctx.save();
      ctx.font = "700 12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(24, 28, 34, 0.85)";
      const label = car.name + (car.drifting ? " 💨" : "");
      const tw = ctx.measureText(label).width + 12;
      roundRectPath(car.x - tw / 2, car.y - 38, tw, 20, 6);
      ctx.fill();
      ctx.fillStyle = "#eef1f6";
      ctx.fillText(label, car.x, car.y - 24);
      ctx.restore();
    }
  }

  function drawMinimap() {
    if (phase !== "playing" && phase !== "countdown") return;
    const size = Math.min(108, viewW * 0.25);
    const pad = 12;
    const mx = viewW - size - pad;
    const my = viewH - size - 104;

    ctx.save();
    ctx.fillStyle = "rgba(22, 27, 34, 0.88)";
    ctx.strokeStyle = "#333d4b";
    ctx.lineWidth = 1.2;
    roundRectPath(mx, my, size, size, 12);
    ctx.fill();
    ctx.stroke();

    const b = currentTrack.bounds;
    const spanX = (b.maxX - b.minX) || 1;
    const spanY = (b.maxY - b.minY) || 1;
    const scale = (size - 20) / Math.max(spanX, spanY);
    const cx = mx + size / 2;
    const cy = my + size / 2;
    const midX = (b.minX + b.maxX) / 2;
    const midY = (b.minY + b.maxY) / 2;

    ctx.beginPath();
    currentTrack.nodes.forEach((n, i) => {
      const px = cx + (n.x - midX) * scale;
      const py = cy + (n.y - midY) * scale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.strokeStyle = "#5c687a";
    ctx.lineWidth = 4;
    ctx.stroke();

    if (opp) {
      ctx.beginPath();
      ctx.arc(cx + (opp.x - midX) * scale, cy + (opp.y - midY) * scale, 4, 0, Math.PI * 2);
      ctx.fillStyle = "#d46a5a";
      ctx.fill();
    }
    if (player) {
      ctx.beginPath();
      ctx.arc(cx + (player.x - midX) * scale, cy + (player.y - midY) * scale, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = "#e0a44f";
      ctx.fill();
    }
    ctx.restore();
  }

  // ===================== MAIN LOOP =====================
  let lastTime = performance.now();

  function frame(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    // Update apex cooldowns & particles
    for (const ap of currentTrack.apexes) {
      if (ap.cooldown > 0) ap.cooldown = Math.max(0, ap.cooldown - dt);
    }
    for (let i = skidMarks.length - 1; i >= 0; i--) {
      skidMarks[i].alpha -= dt * 0.055;
      if (skidMarks[i].alpha <= 0.01) skidMarks.splice(i, 1);
    }
    for (let i = smokePuffs.length - 1; i >= 0; i--) {
      const p = smokePuffs[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.r += dt * 15;
      p.alpha -= dt * 0.48;
      if (p.alpha <= 0.01) smokePuffs.splice(i, 1);
    }
    for (let i = callouts.length - 1; i >= 0; i--) {
      callouts[i].y -= dt * 34;
      callouts[i].life -= dt * 0.95;
      if (callouts[i].life <= 0) callouts.splice(i, 1);
    }
    for (let i = hornWaves.length - 1; i >= 0; i--) {
      hornWaves[i].r += dt * 130;
      hornWaves[i].alpha -= dt * 1.3;
      if (hornWaves[i].alpha <= 0) hornWaves.splice(i, 1);
    }

    if (phase === "playing" && player) {
      raceElapsed += dt;
      updateCarPhysics(player, dt);
      if (isOnline) {
        updateOpponentInterpolation(dt);
        if (now - lastNetSend >= 55) {
          lastNetSend = now;
          net.sendState({
            x: Math.round(player.x * 10) / 10,
            y: Math.round(player.y * 10) / 10,
            a: Math.round(player.angle * 1000) / 1000,
            vx: Math.round(player.vx),
            vy: Math.round(player.vy),
            dr: player.drifting ? 1 : 0,
            ni: player.nitroActive ? 1 : 0,
            sc: Math.round(player.totalScore),
            ad: Math.round(player.activeDrift),
            co: player.combo,
            lap: player.lap,
            fin: player.finished ? 1 : 0,
            car: player.carId,
            col: player.colorId,
            name: player.name,
          });
        }
      }

      // Check race end
      if (raceMode === "timed") {
        raceTimer = Math.max(0, raceTimer - dt);
        if (raceTimer <= 0) {
          finishRace();
        }
      } else if (player.finished) {
        finishRace();
      }

      // Smooth damped camera with subtle look-ahead
      const lookX = player.x + player.vx * 0.22;
      const lookY = player.y + player.vy * 0.22;
      cam.x += (lookX - cam.x) * Math.min(1, dt * 5.5);
      cam.y += (lookY - cam.y) * Math.min(1, dt * 5.5);
      const baseZoom = Math.min(viewW, viewH) < 520 ? 0.82 : 0.96;
      const targetZoom = baseZoom - Math.min(0.1, (player.speed / 650) * 0.08);
      cam.zoom += (targetZoom - cam.zoom) * Math.min(1, dt * 3.5);

      // Update HUD
      hudSpeed.textContent = String(Math.round(player.speed * 0.36));
      hudScore.textContent = formatScore(player.totalScore);
      hudTimer.textContent =
        raceMode === "timed"
          ? raceTimer.toFixed(1)
          : Math.min(player.lap, TARGET_LAPS) + "/" + TARGET_LAPS;
      nitroBarFill.style.width = Math.round(player.nitro) + "%";

      if (player.activeDrift >= 12) {
        hudDriftLive.classList.remove("hidden");
        hudDriftPts.textContent = "+" + formatScore(player.activeDrift);
        hudDriftMult.textContent = "×" + player.combo;
      } else {
        hudDriftLive.classList.add("hidden");
      }

      if (isOnline && opp) {
        hudOppText.textContent =
          (opp.name || "KARDEŞ").toUpperCase() + ": " + formatScore(opp.totalScore);
      }
    } else if (phase === "countdown" && player) {
      cam.x += (player.x - cam.x) * Math.min(1, dt * 6);
      cam.y += (player.y - cam.y) * Math.min(1, dt * 6);
      cam.zoom = Math.min(viewW, viewH) < 520 ? 0.84 : 0.98;
    } else {
      // Calm scenic track pan in menu / lobby
      menuCamAngle += dt * 0.14;
      const idx = Math.floor(((menuCamAngle % 1) * currentTrack.nodes.length + currentTrack.nodes.length) % currentTrack.nodes.length);
      const nd = currentTrack.nodes[idx];
      cam.x += (nd.x - cam.x) * Math.min(1, dt * 1.4);
      cam.y += (nd.y - cam.y) * Math.min(1, dt * 1.4);
      cam.zoom = 0.65;
    }

    // Draw world
    drawBackgroundGrid();
    ctx.save();
    ctx.translate(viewW / 2, viewH / 2);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.x, -cam.y);

    drawTrackWorld(currentTrack);
    drawSkidMarks();
    drawSmoke();

    if (opp && (phase === "playing" || phase === "countdown")) {
      drawCar(opp);
    }
    if (player && (phase === "playing" || phase === "countdown")) {
      drawCar(player);
    }

    // Horn waves
    for (const w of hornWaves) {
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(224, 164, 79, " + w.alpha.toFixed(2) + ")";
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // Floating callouts
    for (const c of callouts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, c.life));
      ctx.font = "800 " + c.size + "px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, c.x, c.y);
      ctx.restore();
    }

    ctx.restore();
    drawMinimap();

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ===================== AUTO-JOIN FROM ?oda=XXXX =====================
  const urlParams = new URLSearchParams(window.location.search);
  const autoRoom = window.KRDNet.normalizeCode(urlParams.get("oda"));
  if (autoRoom.length >= 3) {
    openRoom(autoRoom, false);
  }
})();
