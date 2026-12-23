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

  const RIMS = [
    { id: "classic", name: "Klasik 5-Kol", short: "5-Kol", color: "#cfd6e0", hub: "#232a34" },
    { id: "bbs", name: "Mesh BBS", short: "Mesh BBS", color: "#d9b566", hub: "#2a241a" },
    { id: "jdm", name: "JDM 6-Kol", short: "JDM 6-Kol", color: "#9da8b8", hub: "#b85c4f" },
  ];

  const ACHIEVEMENTS = [
    { id: "first_smoke", title: "İlk Duman", desc: "İlk driftini tamamla" },
    { id: "apex_hunter", title: "Apex Avcısı", desc: "Bir koşuda 5 apex al" },
    { id: "king_angle", title: "Kral Açı", desc: "Tek seferde 3.000+ puan bankala" },
    { id: "otopark_master", title: "Otopark Ustası", desc: "KRD Otopark'ta 5.000+ puan" },
    { id: "tandem_bros", title: "Tandem Kardeşler", desc: "Online'da Tandem drift yap" },
    { id: "record_breaker", title: "Rekortmen", desc: "Kendi hayalet rekorunu kır" },
  ];

  const TRACK_DEFS = [
    {
      id: "krd",
      name: "KRD Pist",
      short: "KRD PİST",
      desc: "Akıcı S-virajlar",
      halfWidth: 128,
      hasCones: false,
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
      hasCones: false,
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
      hasCones: false,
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
    {
      id: "otopark",
      name: "KRD Otopark",
      short: "KRD OTOPARK",
      desc: "Gymkhana · Dubalar",
      halfWidth: 132,
      hasCones: true,
      points: [
        [-580, -540],
        [140, -540],
        [720, -480],
        [900, -120],
        [620, 120],
        [180, -40],
        [40, 280],
        [640, 440],
        [520, 800],
        [-140, 780],
        [-740, 620],
        [-920, 180],
        [-560, -40],
        [-840, -300],
      ],
    },
  ];

  // ===================== STORAGE HELPERS (SAFE) =====================
  const PB_STORAGE_KEY = "krd_drift_pb_v2";
  const ACH_STORAGE_KEY = "krd_drift_ach_v1";

  function safeGetItem(key, fallback = "") {
    try {
      const v = localStorage.getItem(key);
      return v == null ? fallback : v;
    } catch {
      return fallback;
    }
  }

  function safeSetItem(key, value) {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  }

  function loadPbStore() {
    let store = {};
    try {
      const raw = localStorage.getItem(PB_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") store = parsed;
      }
    } catch {
      store = {};
    }
    // Migrate legacy numeric personal bests if not yet in v2 store
    for (const t of TRACK_DEFS) {
      for (const m of ["timed", "laps"]) {
        const k = t.id + "_" + m;
        if (!store[k]) {
          const oldVal = Number(safeGetItem("krd_drift_pb_" + k, "0"));
          if (oldVal > 0) {
            store[k] = { score: Math.round(oldVal), bestDrift: 0, time: 0, ghost: [] };
          }
        }
      }
    }
    return store;
  }

  let pbStore = loadPbStore();

  function savePbStore() {
    try {
      localStorage.setItem(PB_STORAGE_KEY, JSON.stringify(pbStore));
    } catch {
      // If quota exceeded, strip oldest ghosts except current and retry once
      try {
        const slim = {};
        for (const [k, v] of Object.entries(pbStore)) {
          slim[k] = { score: v.score || 0, bestDrift: v.bestDrift || 0, time: v.time || 0, ghost: [] };
        }
        localStorage.setItem(PB_STORAGE_KEY, JSON.stringify(slim));
      } catch {}
    }
  }

  function getTrackPb(trackId, mode) {
    const rec = pbStore[trackId + "_" + mode];
    return rec && typeof rec.score === "number" ? rec.score : 0;
  }

  function getTrackGhost(trackId, mode) {
    const rec = pbStore[trackId + "_" + mode];
    return rec && Array.isArray(rec.ghost) && rec.ghost.length >= 2 ? rec.ghost : null;
  }

  function loadAchievements() {
    try {
      const raw = localStorage.getItem(ACH_STORAGE_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch {
      return new Set();
    }
  }

  const unlockedAch = loadAchievements();

  function saveAchievements() {
    safeSetItem(ACH_STORAGE_KEY, JSON.stringify(Array.from(unlockedAch)));
  }

  function normalizePlate(raw) {
    const cleaned = String(raw || "")
      .toUpperCase()
      .replace(/[^A-Z0-9ÇĞİÖŞÜ ]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 10);
    return cleaned || "34 BYC 53";
  }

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

    function isClearOfAsphalt(px, py, margin) {
      const minD = def.halfWidth + margin;
      const minD2 = minD * minD;
      for (let i = 0; i < total; i += 2) {
        const dx = px - nodes[i].x;
        const dy = py - nodes[i].y;
        if (dx * dx + dy * dy < minD2) return false;
      }
      return true;
    }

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

    // Painted corner numbers (V1, V2, V3...) on the outside runoff near apexes
    const cornerLabels = [];
    apexes.forEach((ap, idx) => {
      const nd = nodes[ap.idx];
      const outSide = -ap.side;
      cornerLabels.push({
        label: "V" + (idx + 1),
        x: nd.x + nd.nx * outSide * (def.halfWidth + 46),
        y: nd.y + nd.ny * outSide * (def.halfWidth + 46),
        angle: Math.atan2(nd.ty, nd.tx),
      });
    });

    // Trackside warm matte lamps spaced calmly around the circuit
    const lamps = [];
    for (let i = 0; i < total; i += 18) {
      const nd = nodes[i];
      const side = Math.floor(i / 18) % 2 === 0 ? 1 : -1;
      const lx = nd.x + nd.nx * side * (def.halfWidth + 46);
      const ly = nd.y + nd.ny * side * (def.halfWidth + 46);
      if (isClearOfAsphalt(lx, ly, 24)) {
        lamps.push({ x: lx, y: ly });
      }
    }

    // Outer corner tire barriers
    const barriers = [];
    for (let i = 0; i < total; i += 4) {
      const nd = nodes[i];
      if (Math.abs(nd.curv) > 0.036) {
        const outSide = nd.curv > 0 ? -1 : 1;
        const bx = nd.x + nd.nx * outSide * (def.halfWidth + 28);
        const by = nd.y + nd.ny * outSide * (def.halfWidth + 28);
        if (isClearOfAsphalt(bx, by, 14)) {
          barriers.push({ x: bx, y: by });
        }
      }
    }

    // Pit Garage ("KRD OTOMOTİV") & Grandstand on start/finish straight
    const s0 = nodes[0];
    const startAngle = Math.atan2(s0.ty, s0.tx);
    // Pick whichever side of start straight has more clearance for pit garage
    const pitSideCandidates = [-1, 1];
    let pitSide = -1;
    for (const side of pitSideCandidates) {
      const testX = s0.x + s0.nx * side * (def.halfWidth + 95);
      const testY = s0.y + s0.ny * side * (def.halfWidth + 95);
      if (isClearOfAsphalt(testX, testY, 40)) {
        pitSide = side;
        break;
      }
    }
    const pitGarage = {
      x: s0.x - s0.tx * 70 + s0.nx * pitSide * (def.halfWidth + 86),
      y: s0.y - s0.ty * 70 + s0.ny * pitSide * (def.halfWidth + 86),
      angle: startAngle,
      side: pitSide,
      wallX: s0.x - s0.tx * 70 + s0.nx * pitSide * (def.halfWidth + 32),
      wallY: s0.y - s0.ty * 70 + s0.ny * pitSide * (def.halfWidth + 32),
    };

    const standSide = -pitSide;
    const standX = s0.x - s0.tx * 55 + s0.nx * standSide * (def.halfWidth + 82);
    const standY = s0.y - s0.ty * 55 + s0.ny * standSide * (def.halfWidth + 82);
    const grandstand = isClearOfAsphalt(standX, standY, 34)
      ? { x: standX, y: standY, angle: startAngle, side: standSide }
      : null;

    // Subtle muted twilight trees / shrubs outside track
    const trees = [];
    let seed = def.id.charCodeAt(0) * 131 + def.id.charCodeAt(1) * 17;
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < total; i += 9) {
      const nd = nodes[i];
      const side = nextRand() > 0.5 ? 1 : -1;
      const distOff = def.halfWidth + 85 + nextRand() * 140;
      const tx = nd.x + nd.nx * side * distOff;
      const ty = nd.y + nd.ny * side * distOff;
      if (
        isClearOfAsphalt(tx, ty, 54) &&
        Math.hypot(tx - pitGarage.x, ty - pitGarage.y) > 150 &&
        (!grandstand || Math.hypot(tx - grandstand.x, ty - grandstand.y) > 140)
      ) {
        trees.push({
          x: tx,
          y: ty,
          r: 14 + nextRand() * 12,
          shade: nextRand() > 0.5 ? "#24332e" : "#202d2a",
        });
      }
    }

    // Gymkhana Drift Cones (for KRD Otopark)
    const coneHomes = [];
    if (def.hasCones) {
      // Place 3-cone clipping clusters near each apex + gentle chicane markers on straights
      apexes.forEach((ap) => {
        const nd = nodes[ap.idx];
        const offsets = [-3, 0, 3];
        offsets.forEach((off) => {
          const n2 = nodes[(ap.idx + off + total) % total];
          const cx = n2.x + n2.nx * ap.side * (def.halfWidth * 0.84);
          const cy = n2.y + n2.ny * ap.side * (def.halfWidth * 0.84);
          coneHomes.push({ x: cx, y: cy });
        });
      });
      // Also add a few outer-edge gymkhana markers along sweeping corners
      for (let i = 16; i < total; i += 28) {
        const nd = nodes[i];
        if (Math.abs(nd.curv) > 0.024) {
          const outSide = nd.curv > 0 ? -1 : 1;
          coneHomes.push({
            x: nd.x + nd.nx * outSide * (def.halfWidth * 0.86),
            y: nd.y + nd.ny * outSide * (def.halfWidth * 0.86),
          });
        }
      }
    }

    return {
      def,
      halfWidth: def.halfWidth,
      nodes,
      totalLength,
      apexes,
      cornerLabels,
      lamps,
      barriers,
      pitGarage,
      grandstand,
      trees,
      coneHomes,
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
  const ctx = canvas.getContext("2d");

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
  const emoteBar = document.getElementById("emoteBar");
  const btnHudMute = document.getElementById("btnHudMute");
  const btnHudExit = document.getElementById("btnHudExit");
  const steerCluster = document.getElementById("steerCluster");
  const btnSteerLeft = document.getElementById("btnSteerLeft");
  const btnSteerRight = document.getElementById("btnSteerRight");
  const btnDrift = document.getElementById("btnDrift");
  const btnNitro = document.getElementById("btnNitro");
  const btnHorn = document.getElementById("btnHorn");
  const nitroBarFill = document.getElementById("nitroBarFill");

  const countdownOverlay = document.getElementById("countdownOverlay");
  const countdownNum = document.getElementById("countdownNum");
  const countdownSub = document.getElementById("countdownSub");

  const menuOverlay = document.getElementById("menuOverlay");
  const playerNameInput = document.getElementById("playerNameInput");
  const trackGrid = document.getElementById("trackGrid");
  const soloModeToggle = document.getElementById("soloModeToggle");
  const carGrid = document.getElementById("carGrid");
  const colorGrid = document.getElementById("colorGrid");
  const carPreviewCanvas = document.getElementById("carPreviewCanvas");
  const previewCtx = carPreviewCanvas ? carPreviewCanvas.getContext("2d") : null;
  const rimGrid = document.getElementById("rimGrid");
  const playerPlateInput = document.getElementById("playerPlateInput");
  const platePreviewText = document.getElementById("platePreviewText");
  const btnToggleAch = document.getElementById("btnToggleAch");
  const achCountBadge = document.getElementById("achCountBadge");
  const achGrid = document.getElementById("achGrid");
  const btnPlaySolo = document.getElementById("btnPlaySolo");
  const btnOpenOnline = document.getElementById("btnOpenOnline");

  const lobbyOverlay = document.getElementById("lobbyOverlay");
  const lobbyChoice = document.getElementById("lobbyChoice");
  const lobbyRoom = document.getElementById("lobbyRoom");
  const btnCloseLobby = document.getElementById("btnCloseLobby");
  const btnCreateRoom = document.getElementById("btnCreateRoom");
  const btnJoinRoom = document.getElementById("btnJoinRoom");
  const joinCodeInput = document.getElementById("joinCodeInput");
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
  const btnSkipVideo = document.getElementById("btnSkipVideo");
  const btnUnmuteVideo = document.getElementById("btnUnmuteVideo");
  const videoProgressFill = document.getElementById("videoProgressFill");

  const resultOverlay = document.getElementById("resultOverlay");
  const resultBadge = document.getElementById("resultBadge");
  const resultTitle = document.getElementById("resultTitle");
  const resultSub = document.getElementById("resultSub");
  const resultStats = document.getElementById("resultStats");
  const btnRematch = document.getElementById("btnRematch");
  const btnBackMenu = document.getElementById("btnBackMenu");

  const achToastEl = document.getElementById("achToast");
  const toastEl = document.getElementById("toast");

  // ===================== STATE =====================
  const audio = new window.KRDAudio();
  let viewW = window.innerWidth;
  let viewH = window.innerHeight;
  let dpr = 1;

  const savedName = safeGetItem("krd_drift_name", "Batuhan") || "Batuhan";
  let selectedCarId = safeGetItem("krd_drift_car", "r34") || "r34";
  let selectedColorId = safeGetItem("krd_drift_color", "slateBlue") || "slateBlue";
  let selectedRimId = safeGetItem("krd_drift_rim", "classic") || "classic";
  let playerPlate = normalizePlate(safeGetItem("krd_drift_plate", "34 BYC 53"));
  let selectedTrackId = safeGetItem("krd_drift_track", "krd") || "krd";
  if (!TRACKS[selectedTrackId]) selectedTrackId = "krd";
  let selectedMode = "timed"; // "timed" (60s) | "laps" (3 laps)

  let isOnline = false;
  let phase = "menu"; // "menu" | "lobby" | "countdown" | "playing" | "video" | "result"
  let currentTrack = TRACKS[selectedTrackId];
  let raceMode = "timed";
  let raceTimer = 60;
  let raceElapsed = 0;
  const TARGET_LAPS = 3;

  // Countdown gantry light state: -1 off, 3/2/1 red lights, 0 green GO
  let gantryState = -1;
  let gantryGoFade = 0;

  // Player & Opponent cars
  let player = null;
  let opp = null;
  let oppTarget = null;
  let lastNetSend = 0;

  // Tandem Drift state (Online)
  let tandemActive = false;
  let tandemMult = 1.0;

  // Ghost Replay state (Solo)
  let activeGhostSamples = null;
  let currentGhostPos = null;
  let ghostRecording = [];
  let ghostRecordAccum = 0;

  // Active gymkhana cones (KRD Otopark)
  let activeCones = [];

  // Camera
  const cam = { x: 0, y: 0, zoom: 1 };
  let menuCamAngle = 0;

  // Particles & Skid marks & Callouts
  const skidMarks = [];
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

  let achToastTimer = null;
  const achToastQueue = [];
  function showAchToast(title) {
    achToastQueue.push(title);
    if (achToastQueue.length === 1) flushAchToast();
  }
  function flushAchToast() {
    if (achToastQueue.length === 0) return;
    const title = achToastQueue[0];
    achToastEl.textContent = "🏆 Başarım Açıldı: " + title;
    achToastEl.classList.remove("hidden");
    clearTimeout(achToastTimer);
    achToastTimer = setTimeout(() => {
      achToastEl.classList.add("hidden");
      achToastQueue.shift();
      if (achToastQueue.length > 0) setTimeout(flushAchToast, 220);
    }, 2600);
  }

  function unlockAchievement(id) {
    if (unlockedAch.has(id)) return;
    const spec = ACHIEVEMENTS.find((a) => a.id === id);
    if (!spec) return;
    unlockedAch.add(id);
    saveAchievements();
    audio.playAchievement();
    showAchToast(spec.title);
    renderAchievementsUI();
  }

  function getCarSpec(id) {
    return CARS.find((c) => c.id === id) || CARS[0];
  }

  function getColorSpec(id) {
    return COLORS.find((c) => c.id === id) || COLORS[0];
  }

  function getRimSpec(id) {
    return RIMS.find((r) => r.id === id) || RIMS[0];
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

  // ===================== VECTOR WHEEL & GARAGE PREVIEW =====================
  function drawWheelWithRim(c, wheelL, wheelW, rimId) {
    const rim = getRimSpec(rimId);
    // Tire rubber
    c.fillStyle = "#12151a";
    c.fillRect(-wheelL / 2, -wheelW / 2, wheelL, wheelW);

    // Outer metallic rim strip visible on wheel side
    c.fillStyle = rim.color;
    if (rim.id === "classic") {
      // 5-spoke bright alloy accent bars
      c.fillRect(-wheelL * 0.32, -wheelW / 2, wheelL * 0.64, 1.4);
      c.fillRect(-wheelL * 0.32, wheelW / 2 - 1.4, wheelL * 0.64, 1.4);
      c.fillStyle = rim.hub;
      c.fillRect(-1.2, -wheelW / 2 + 0.5, 2.4, wheelW - 1);
    } else if (rim.id === "bbs") {
      // Gold mesh BBS stepped lip
      c.fillRect(-wheelL * 0.38, -wheelW / 2, wheelL * 0.76, 1.6);
      c.fillRect(-wheelL * 0.38, wheelW / 2 - 1.6, wheelL * 0.76, 1.6);
      c.fillStyle = "#f0d692";
      c.fillRect(-wheelL * 0.14, -wheelW / 2, wheelL * 0.28, wheelW);
    } else {
      // JDM 6-spoke gunmetal with terracotta center cap
      c.fillRect(-wheelL * 0.34, -wheelW / 2, wheelL * 0.68, 1.4);
      c.fillRect(-wheelL * 0.34, wheelW / 2 - 1.4, wheelL * 0.68, 1.4);
      c.fillStyle = rim.hub;
      c.fillRect(-1.5, -wheelW / 2, 3, wheelW);
    }
  }

  function drawRimCloseUp(c, cx, cy, radius, rimId) {
    const rim = getRimSpec(rimId);
    c.save();
    c.translate(cx, cy);
    // Tire
    c.beginPath();
    c.arc(0, 0, radius, 0, Math.PI * 2);
    c.fillStyle = "#12151a";
    c.fill();
    c.lineWidth = 1.5;
    c.strokeStyle = "#333d4b";
    c.stroke();
    // Rim barrel
    c.beginPath();
    c.arc(0, 0, radius * 0.72, 0, Math.PI * 2);
    c.fillStyle = "#1d222a";
    c.fill();
    c.lineWidth = 1.6;
    c.strokeStyle = rim.color;
    c.stroke();

    // Spokes
    c.strokeStyle = rim.color;
    if (rim.id === "classic") {
      c.lineWidth = 2.0;
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(Math.cos(a) * radius * 0.68, Math.sin(a) * radius * 0.68);
        c.stroke();
      }
    } else if (rim.id === "bbs") {
      c.lineWidth = 1.1;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8;
        c.beginPath();
        c.moveTo(Math.cos(a) * radius * 0.2, Math.sin(a) * radius * 0.2);
        c.lineTo(Math.cos(a + 0.35) * radius * 0.68, Math.sin(a + 0.35) * radius * 0.68);
        c.moveTo(Math.cos(a) * radius * 0.2, Math.sin(a) * radius * 0.2);
        c.lineTo(Math.cos(a - 0.35) * radius * 0.68, Math.sin(a - 0.35) * radius * 0.68);
        c.stroke();
      }
    } else {
      c.lineWidth = 1.7;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(Math.cos(a) * radius * 0.68, Math.sin(a) * radius * 0.68);
        c.stroke();
      }
    }
    // Center hub
    c.beginPath();
    c.arc(0, 0, radius * 0.22, 0, Math.PI * 2);
    c.fillStyle = rim.hub;
    c.fill();
    c.restore();
  }

  function renderGaragePreview() {
    if (!previewCtx || !carPreviewCanvas) return;
    const pDpr = Math.min(window.devicePixelRatio || 1, 3);
    const pw = 136;
    const ph = 72;
    if (carPreviewCanvas.width !== Math.round(pw * pDpr)) {
      carPreviewCanvas.width = Math.round(pw * pDpr);
      carPreviewCanvas.height = Math.round(ph * pDpr);
    }
    previewCtx.setTransform(pDpr, 0, 0, pDpr, 0, 0);
    previewCtx.fillStyle = "#1b2228";
    previewCtx.fillRect(0, 0, pw, ph);

    // Subtle matte grid line
    previewCtx.strokeStyle = "#242e38";
    previewCtx.lineWidth = 1;
    previewCtx.beginPath();
    previewCtx.moveTo(0, ph * 0.5);
    previewCtx.lineTo(pw, ph * 0.5);
    previewCtx.stroke();

    // Draw top-down car preview on left
    const fakeCar = {
      x: 48,
      y: 36,
      angle: -0.18,
      steerAngle: 0.35,
      carId: selectedCarId,
      colorId: selectedColorId,
      rimId: selectedRimId,
      plate: playerPlate,
      drifting: false,
      nitroActive: false,
      isMe: true,
    };
    previewCtx.save();
    previewCtx.translate(fakeCar.x, fakeCar.y);
    previewCtx.scale(1.18, 1.18);
    previewCtx.translate(-fakeCar.x, -fakeCar.y);
    drawCarBodyOnContext(previewCtx, fakeCar, false);
    previewCtx.restore();

    // Draw crisp close-up wheel/rim badge on right
    drawRimCloseUp(previewCtx, 108, 36, 18, selectedRimId);
  }

  // ===================== MENU UI BUILD =====================
  playerNameInput.value = savedName;
  playerNameInput.addEventListener("input", () => {
    safeSetItem("krd_drift_name", playerNameInput.value.trim());
    if (net && net.connected) {
      net.updatePresence({ name: getPlayerName() });
      refreshLobbyUI();
    }
  });

  if (playerPlateInput) {
    playerPlateInput.value = playerPlate;
    platePreviewText.textContent = playerPlate;
    playerPlateInput.addEventListener("input", () => {
      playerPlate = normalizePlate(playerPlateInput.value);
      platePreviewText.textContent = playerPlate;
      safeSetItem("krd_drift_plate", playerPlate);
      if (net && net.connected) {
        net.updatePresence({ plate: playerPlate });
      }
    });
  }

  function renderAchievementsUI() {
    if (!achGrid || !achCountBadge) return;
    achCountBadge.textContent = unlockedAch.size + "/" + ACHIEVEMENTS.length;
    achGrid.innerHTML = "";
    ACHIEVEMENTS.forEach((a) => {
      const has = unlockedAch.has(a.id);
      const el = document.createElement("div");
      el.className = "ach-card" + (has ? " unlocked" : "");
      el.innerHTML =
        '<div class="ach-card-title">' + (has ? "✓ " : "○ ") + a.title + "</div>" +
        '<div class="ach-card-desc">' + a.desc + "</div>";
      achGrid.appendChild(el);
    });
  }

  if (btnToggleAch) {
    btnToggleAch.addEventListener("click", () => {
      achGrid.classList.toggle("hidden");
    });
  }

  function renderMenuSelections() {
    // Tracks (with Personal Best display!)
    trackGrid.innerHTML = "";
    TRACK_DEFS.forEach((t) => {
      const pb = getTrackPb(t.id, selectedMode);
      const el = document.createElement("div");
      el.className = "track-card" + (t.id === selectedTrackId ? " selected" : "");
      el.innerHTML =
        '<div class="track-card-name">' + t.name + "</div>" +
        '<div class="track-card-desc">' + t.desc + "</div>" +
        '<div class="track-card-pb' + (pb > 0 ? "" : " empty") + '">' +
        (pb > 0 ? "Rekor: " + formatScore(pb) : "Henüz rekor yok") +
        "</div>";
      el.addEventListener("click", () => {
        selectedTrackId = t.id;
        currentTrack = TRACKS[t.id];
        safeSetItem("krd_drift_track", t.id);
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
        '<div class="car-card-name">' + c.name + "</div>" +
        '<div class="car-card-tag">' + c.tag + "</div>";
      el.addEventListener("click", () => {
        selectedCarId = c.id;
        safeSetItem("krd_drift_car", c.id);
        renderMenuSelections();
      });
      carGrid.appendChild(el);
    });

    // Colors
    colorGrid.innerHTML = "";
    COLORS.forEach((col) => {
      const el = document.createElement("div");
      el.className = "color-swatch" + (col.id === selectedColorId ? " selected" : "");
      el.style.background = col.hex;
      el.title = col.name;
      el.addEventListener("click", () => {
        selectedColorId = col.id;
        safeSetItem("krd_drift_color", col.id);
        renderMenuSelections();
      });
      colorGrid.appendChild(el);
    });

    // Rims
    if (rimGrid) {
      rimGrid.innerHTML = "";
      RIMS.forEach((r) => {
        const el = document.createElement("button");
        el.type = "button";
        el.className = "rim-btn" + (r.id === selectedRimId ? " selected" : "");
        el.textContent = r.short;
        el.title = r.name;
        el.addEventListener("click", () => {
          selectedRimId = r.id;
          safeSetItem("krd_drift_rim", r.id);
          renderMenuSelections();
        });
        rimGrid.appendChild(el);
      });
    }

    renderGaragePreview();
    renderAchievementsUI();
  }

  function buildRoomTrackToggle() {
    roomTrackToggle.innerHTML = "";
    TRACK_DEFS.forEach((t) => {
      const btn = document.createElement("button");
      btn.className = "mode-btn" + (t.id === selectedTrackId ? " active" : "");
      btn.textContent = t.name;
      btn.addEventListener("click", () => {
        if (!net.isHost) return;
        selectedTrackId = t.id;
        currentTrack = TRACKS[t.id];
        safeSetItem("krd_drift_track", t.id);
        net.updatePresence({ track: t.id });
        net.sendEvent("settings", { mode: selectedMode, track: selectedTrackId });
        buildRoomTrackToggle();
        renderMenuSelections();
      });
      roomTrackToggle.appendChild(btn);
    });
  }

  soloModeToggle.querySelectorAll(".mode-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedMode = btn.dataset.mode;
      soloModeToggle.querySelectorAll(".mode-btn").forEach((b) =>
        b.classList.toggle("active", b.dataset.mode === selectedMode)
      );
      renderMenuSelections();
    });
  });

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
        opp = createCarState(
          st.car || "r34",
          st.col || "terracotta",
          st.name || "Kardeşin",
          false,
          0,
          st.rim || "classic",
          st.pl || ""
        );
      }
      oppTarget = {
        x: st.x,
        y: st.y,
        angle: st.a,
        vx: st.vx || 0,
        vy: st.vy || 0,
        steerAngle: typeof st.st === "number" ? st.st : 0,
        drifting: !!st.dr,
        nitroActive: !!st.ni,
        totalScore: st.sc || 0,
        activeDrift: st.ad || 0,
        combo: st.co || 1,
        lap: st.lap || 1,
        finished: !!st.fin,
        carId: st.car || opp.carId,
        colorId: st.col || opp.colorId,
        rimId: st.rim || opp.rimId || "classic",
        plate: st.pl || opp.plate || "",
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
    meCardCar.textContent = getCarSpec(selectedCarId).name + " · " + playerPlate;

    const o = net.opponent;
    if (o) {
      oppCardName.textContent = o.name || "Kardeşin";
      oppCardName.classList.remove("waiting");
      oppCardCar.textContent = getCarSpec(o.car).name + (o.plate ? " · " + o.plate : "");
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
      rim: selectedRimId,
      plate: playerPlate,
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

  // ===================== MULTI-TOUCH & KEYBOARD CONTROLS =====================
  // Track independent pointer IDs so SOL/SAĞ + DRİFT + NİTRO work simultaneously with zero stuck keys
  const activePointers = {
    steer: new Map(), // pointerId -> "left" | "right"
    drift: new Set(),
    nitro: new Set(),
  };

  function syncSteerFromPointers() {
    let l = false;
    let r = false;
    activePointers.steer.forEach((dir) => {
      if (dir === "left") l = true;
      if (dir === "right") r = true;
    });
    input.left = l;
    input.right = r;
    btnSteerLeft.classList.toggle("pressed", l);
    btnSteerRight.classList.toggle("pressed", r);
  }

  function getSteerDirFromX(clientX) {
    const rectL = btnSteerLeft.getBoundingClientRect();
    const rectR = btnSteerRight.getBoundingClientRect();
    const mid = (rectL.right + rectR.left) / 2;
    return clientX < mid ? "left" : "right";
  }

  steerCluster.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    activePointers.steer.set(e.pointerId, getSteerDirFromX(e.clientX));
    try { steerCluster.setPointerCapture(e.pointerId); } catch {}
    syncSteerFromPointers();
  });
  steerCluster.addEventListener("pointermove", (e) => {
    if (!activePointers.steer.has(e.pointerId)) return;
    activePointers.steer.set(e.pointerId, getSteerDirFromX(e.clientX));
    syncSteerFromPointers();
  });
  function clearSteerPointer(e) {
    if (!activePointers.steer.has(e.pointerId)) return;
    activePointers.steer.delete(e.pointerId);
    syncSteerFromPointers();
  }
  steerCluster.addEventListener("pointerup", clearSteerPointer);
  steerCluster.addEventListener("pointercancel", clearSteerPointer);
  steerCluster.addEventListener("lostpointercapture", clearSteerPointer);

  function bindHoldBtn(el, key) {
    const set = activePointers[key];
    el.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      set.add(e.pointerId);
      input[key] = true;
      el.classList.add("pressed");
      try { el.setPointerCapture(e.pointerId); } catch {}
    });
    const up = (e) => {
      set.delete(e.pointerId);
      const stillHeld = set.size > 0;
      input[key] = stillHeld;
      el.classList.toggle("pressed", stillHeld);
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

  function resetAllInputs() {
    activePointers.steer.clear();
    activePointers.drift.clear();
    activePointers.nitro.clear();
    dragId = null;
    input.left = false;
    input.right = false;
    input.drift = false;
    input.nitro = false;
    input.brake = false;
    input.dragSteer = 0;
    btnSteerLeft.classList.remove("pressed");
    btnSteerRight.classList.remove("pressed");
    btnDrift.classList.remove("pressed");
    btnNitro.classList.remove("pressed");
  }

  window.addEventListener("blur", resetAllInputs);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) resetAllInputs();
  });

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
  function createCarState(carId, colorId, name, isMe, laneOffset = 0, rimId = "classic", plate = "") {
    const startNode = currentTrack.nodes[0];
    const startAngle = Math.atan2(startNode.ty, startNode.tx);
    return {
      carId,
      colorId,
      rimId,
      plate,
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
      tandemTime: 0,
      tandemPoints: 0,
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

  function initConesForTrack(track) {
    activeCones = (track.coneHomes || []).map((h) => ({
      homeX: h.x,
      homeY: h.y,
      x: h.x,
      y: h.y,
      vx: 0,
      vy: 0,
      rot: 0,
      vrot: 0,
      hitCooldown: 0,
    }));
  }

  function updateCones(dt) {
    if (!activeCones.length) return;
    for (const c of activeCones) {
      if (c.hitCooldown > 0) c.hitCooldown = Math.max(0, c.hitCooldown - dt);
      if (Math.abs(c.vx) > 0.5 || Math.abs(c.vy) > 0.5) {
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.vx *= Math.exp(-3.6 * dt);
        c.vy *= Math.exp(-3.6 * dt);
        c.rot += c.vrot * dt;
        c.vrot *= Math.exp(-3.2 * dt);
      }
      // Check gentle bump with player
      if (player && phase === "playing" && c.hitCooldown <= 0) {
        const dx = c.x - player.x;
        const dy = c.y - player.y;
        const d = Math.hypot(dx, dy);
        if (d < 26) {
          c.hitCooldown = 0.65;
          const nx = d > 0.1 ? dx / d : Math.cos(player.angle);
          const ny = d > 0.1 ? dy / d : Math.sin(player.angle);
          const impulse = Math.max(120, player.speed * 0.62);
          c.vx = player.vx * 0.35 + nx * impulse;
          c.vy = player.vy * 0.35 + ny * impulse;
          c.vrot = (Math.random() > 0.5 ? 1 : -1) * (5 + Math.random() * 5);
          audio.playCone();
          if (player.drifting) {
            player.activeDrift += 25;
            addCallout(c.x, c.y - 16, "+25 KONİ", "#e0a44f", 12);
          }
        }
      }
    }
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

  function getRearBumperCenter(car) {
    const spec = getCarSpec(car.carId);
    const back = -spec.length * 0.48;
    return {
      x: car.x + Math.cos(car.angle) * back,
      y: car.y + Math.sin(car.angle) * back,
    };
  }

  function sampleGhost(tDs) {
    if (!activeGhostSamples || activeGhostSamples.length < 2) return null;
    const arr = activeGhostSamples;
    if (tDs <= arr[0][0]) {
      return { x: arr[0][1], y: arr[0][2], angle: arr[0][3] / 100, drifting: !!arr[0][4] };
    }
    const last = arr[arr.length - 1];
    if (tDs >= last[0]) {
      return { x: last[1], y: last[2], angle: last[3] / 100, drifting: !!last[4] };
    }
    // Binary search for bracketing samples
    let lo = 0;
    let hi = arr.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (arr[mid][0] <= tDs) lo = mid;
      else hi = mid;
    }
    const a = arr[lo];
    const b = arr[hi];
    const span = b[0] - a[0] || 1;
    const u = Math.max(0, Math.min(1, (tDs - a[0]) / span));
    return {
      x: a[1] + (b[1] - a[1]) * u,
      y: a[2] + (b[2] - a[2]) * u,
      angle: lerpAngle(a[3] / 100, b[3] / 100, u),
      drifting: !!(u < 0.5 ? a[4] : b[4]),
    };
  }

  function compressGhostSamples(samples, maxLen = 650) {
    if (samples.length <= maxLen) return samples;
    const out = [];
    const step = (samples.length - 1) / (maxLen - 1);
    for (let i = 0; i < maxLen; i++) {
      out.push(samples[Math.round(i * step)]);
    }
    return out;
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

    const speedFactor = Math.min(1, Math.abs(vFwd) / 140);
    const driftYawMult = input.drift ? 1.32 : car.drifting ? 1.12 : 1.0;
    const dirSign = vFwd >= -5 ? 1 : -1;
    let yawDelta = steer * spec.steerRate * driftYawMult * speedFactor * dirSign * dt;

    const slipNow = Math.atan2(vLat, Math.max(60, Math.abs(vFwd)));
    if (Math.abs(slipNow) > 0.72) {
      yawDelta += (slipNow > 0 ? 1 : -1) * 1.4 * dt;
    }
    car.angle = normAngle(car.angle + yawDelta);

    const nfx = Math.cos(car.angle);
    const nfy = Math.sin(car.angle);
    const nrx = -nfy;
    const nry = nfx;

    const worldVx = fx * vFwd + rx * vLat;
    const worldVy = fy * vFwd + ry * vLat;
    let newFwd = worldVx * nfx + worldVy * nfy;
    let newLat = worldVx * nrx + worldVy * nry;

    let latGrip = 6.0;
    if (input.drift) {
      latGrip = spec.driftGrip;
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
      car.vx *= Math.exp(-1.5 * dt);
      car.vy *= Math.exp(-1.5 * dt);
    }
    const maxDist = hw + 22;
    if (closest.dist > maxDist) {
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

    // Drift scoring, Tandem bonus & combos
    const absSlip = Math.abs(car.slipAngle);
    const isSliding = car.speed > 115 && absSlip > 0.27;

    tandemActive = false;
    tandemMult = 1.0;

    if (isSliding) {
      car.drifting = true;
      car.driftGrace = 0.68;
      car.driftTime += dt;

      let baseGain = absSlip * car.speed * 0.16 * dt;

      // Online Tandem Drift proximity check
      if (isOnline && opp && opp.drifting) {
        const distOpp = Math.hypot(car.x - opp.x, car.y - opp.y);
        if (distOpp < 165) {
          tandemActive = true;
          const prox = Math.max(0, Math.min(1, 1 - distOpp / 165));
          tandemMult = 1.6 + prox * 0.4; // x1.6 to x2.0
          const bonusPts = baseGain * (tandemMult - 1);
          baseGain *= tandemMult;
          car.tandemTime += dt;
          car.tandemPoints += bonusPts * car.combo;
          car.nitro = Math.min(100, car.nitro + dt * 10);
          if (car.tandemTime >= 1.5) {
            unlockAchievement("tandem_bros");
          }
        }
      }

      car.activeDrift += baseGain;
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
          if (car.apexCount >= 5) unlockAchievement("apex_hunter");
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
          unlockAchievement("first_smoke");
          if (banked >= 3000) unlockAchievement("king_angle");
          if (selectedTrackId === "otopark" && car.totalScore >= 5000) {
            unlockAchievement("otopark_master");
          }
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

    const driftInt = isSliding ? Math.min(1, (absSlip - 0.22) / 0.75) : 0;
    audio.updateEngine(car.speed / spec.maxSpeed, driftInt, car.nitroActive);
  }

  function updateOpponentInterpolation(dt) {
    if (!opp || !oppTarget) return;
    const t = Math.min(1, dt * 13);
    opp.x += (oppTarget.x - opp.x) * t;
    opp.y += (oppTarget.y - opp.y) * t;
    opp.angle = lerpAngle(opp.angle, oppTarget.angle, t);
    opp.steerAngle += ((oppTarget.steerAngle || 0) - opp.steerAngle) * t;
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
    opp.rimId = oppTarget.rimId || "classic";
    opp.plate = oppTarget.plate || "";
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
    resetAllInputs();
    isOnline = !!onlineMode;
    raceMode = selectedMode;
    currentTrack = TRACKS[selectedTrackId];
    currentTrack.apexes.forEach((a) => (a.cooldown = 0));
    initConesForTrack(currentTrack);

    skidMarks.length = 0;
    smokePuffs.length = 0;
    callouts.length = 0;
    hornWaves.length = 0;
    raceTimer = 60.0;
    raceElapsed = 0;
    oppTarget = null;
    tandemActive = false;
    tandemMult = 1.0;

    // Ghost replay setup (Solo only)
    activeGhostSamples = !isOnline ? getTrackGhost(selectedTrackId, raceMode) : null;
    currentGhostPos = null;
    ghostRecording = [];
    ghostRecordAccum = 0;

    const myLane = isOnline ? (net.isHost ? -28 : 28) : 0;
    player = createCarState(
      selectedCarId,
      selectedColorId,
      getPlayerName(),
      true,
      myLane,
      selectedRimId,
      playerPlate
    );

    if (isOnline && net.opponent) {
      const oppLane = net.isHost ? 28 : -28;
      opp = createCarState(
        net.opponent.car || "r34",
        net.opponent.color || "terracotta",
        net.opponent.name || "Kardeşin",
        false,
        oppLane,
        net.opponent.rim || "classic",
        net.opponent.plate || ""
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

    // 3-2-1 Countdown synced with Starting Gantry 5-light sequence
    phase = "countdown";
    gantryState = 3;
    gantryGoFade = 0;
    countdownOverlay.classList.remove("hidden");
    let step = 3;
    countdownNum.textContent = "3";
    countdownSub.textContent = currentTrack.def.name.toUpperCase();
    audio.playCountdown(false);

    clearInterval(countdownTimer);
    countdownTimer = setInterval(() => {
      step--;
      gantryState = step;
      if (step > 0) {
        countdownNum.textContent = String(step);
        audio.playCountdown(false);
      } else if (step === 0) {
        countdownNum.textContent = "BAŞLA!";
        countdownSub.textContent = "DRİFT ZAMANI";
        gantryGoFade = 1.8;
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
    resetAllInputs();
    if (player && player.activeDrift > 0) {
      const banked = Math.round(player.activeDrift * player.combo);
      if (banked >= 25) {
        player.totalScore += banked;
        if (banked > player.bestDrift) player.bestDrift = banked;
        unlockAchievement("first_smoke");
        if (banked >= 3000) unlockAchievement("king_angle");
      }
      player.activeDrift = 0;
    }

    if (selectedTrackId === "otopark" && player.totalScore >= 5000) {
      unlockAchievement("otopark_master");
    }

    audio.stopEngine();

    if (isOnline) {
      net.sendEvent("finish", {
        score: Math.round(player.totalScore),
        bestDrift: Math.round(player.bestDrift),
        time: raceElapsed,
      });
    }

    // Save Personal Best + Ghost Replay in Solo
    const pbKey = selectedTrackId + "_" + raceMode;
    const prevPb = getTrackPb(selectedTrackId, raceMode);
    const finalScore = Math.round(player.totalScore);
    const isNewRecord = !isOnline && finalScore > prevPb && finalScore > 0;
    if (isNewRecord) {
      if (prevPb > 0) unlockAchievement("record_breaker");
      pbStore[pbKey] = {
        score: finalScore,
        bestDrift: Math.round(player.bestDrift),
        time: Math.round(raceElapsed * 10) / 10,
        ghost: compressGhostSamples(ghostRecording, 650),
      };
      savePbStore();
      renderMenuSelections();
    }

    pendingResultPayload = {
      isOnline,
      myScore: finalScore,
      myBest: Math.round(player.bestDrift),
      myApex: player.apexCount,
      myTime: raceElapsed,
      myPlate: player.plate,
      tandemTime: player.tandemTime,
      tandemPoints: Math.round(player.tandemPoints),
      oppScore: opp ? Math.round(opp.totalScore) : 0,
      oppName: opp ? opp.name : "Kardeşin",
      isNewRecord,
      pb: Math.max(prevPb, finalScore),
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
    resultBadge.classList.toggle("record", !!r.isNewRecord);

    const plateHtml =
      '<div class="result-plate-row"><div class="tr-plate-preview"><span class="tr-plate-blue">TR</span><span class="tr-plate-text">' +
      (r.myPlate || playerPlate) +
      "</span></div></div>";

    if (r.isOnline) {
      const won = r.myScore >= r.oppScore;
      resultBadge.textContent = won ? "KAZANDIN!" : "RÖVANŞ ZAMANI";
      resultTitle.textContent = won ? "Pistin Kralı Sensin!" : r.oppName + " Önde Bitirdi";
      resultSub.textContent =
        currentTrack.def.name +
        " · " +
        (r.tandemTime >= 0.5
          ? "Tandem Drift: " + r.tandemTime.toFixed(1) + "sn (+" + formatScore(r.tandemPoints) + ")"
          : "Yan yana harika kapışma");
      btnRematch.textContent = "Rövanş At";
      resultStats.innerHTML =
        '<div class="stat-box"><div class="stat-box-label">SENİN SKORUN</div><div class="stat-box-val">' + formatScore(r.myScore) + "</div></div>" +
        '<div class="stat-box"><div class="stat-box-label">' + r.oppName.toUpperCase() + '</div><div class="stat-box-val">' + formatScore(r.oppScore) + "</div></div>" +
        '<div class="stat-box"><div class="stat-box-label">TANDEM DRİFT</div><div class="stat-box-val">' + r.tandemTime.toFixed(1) + "s</div></div>" +
        '<div class="stat-box"><div class="stat-box-label">EN İYİ DRİFT</div><div class="stat-box-val">' + formatScore(r.myBest) + "</div></div>";
    } else {
      resultBadge.textContent = r.isNewRecord ? "YENİ REKOR!" : "DRİFT TAMAMLANDI";
      resultTitle.textContent = formatScore(r.myScore) + " Puan";
      resultSub.innerHTML =
        currentTrack.def.name +
        " · En iyi rekorun: " +
        formatScore(r.pb) +
        (r.isNewRecord ? " · Hayalet kaydedildi!" : "") +
        plateHtml;
      btnRematch.textContent = "Tekrar Drift At";
      resultStats.innerHTML =
        '<div class="stat-box"><div class="stat-box-label">TOPLAM SKOR</div><div class="stat-box-val">' + formatScore(r.myScore) + "</div></div>" +
        '<div class="stat-box"><div class="stat-box-label">EN İYİ DRİFT</div><div class="stat-box-val">' + formatScore(r.myBest) + "</div></div>" +
        '<div class="stat-box"><div class="stat-box-label">APEX BONUSU</div><div class="stat-box-val">' + r.myApex + "</div></div>" +
        '<div class="stat-box"><div class="stat-box-label">SÜRE</div><div class="stat-box-val">' + r.myTime.toFixed(1) + "s</div></div>";
    }
  }

  function stopRaceToMenu() {
    clearInterval(countdownTimer);
    resetAllInputs();
    gantryState = -1;
    audio.stopEngine();
    hideVideoOverlay(false);
    hud.classList.add("hidden");
    countdownOverlay.classList.add("hidden");
    resultOverlay.classList.add("hidden");
    renderMenuSelections();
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
    ctx.fillStyle = "#1d2624";
    ctx.fillRect(0, 0, viewW, viewH);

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

    // 0. Subtle muted sage-slate twilight trees & shrubs
    for (const tr of track.trees) {
      ctx.beginPath();
      ctx.arc(tr.x + 4, tr.y + 5, tr.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(12, 16, 15, 0.38)";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, tr.r, 0, Math.PI * 2);
      ctx.fillStyle = tr.shade;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "#2f423c";
      ctx.stroke();
    }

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

    // 6. Painted crisp corner numbers (V1, V2, V3...) on runoff
    ctx.save();
    ctx.font = "800 15px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const cl of track.cornerLabels) {
      ctx.fillStyle = "rgba(213, 217, 224, 0.34)";
      ctx.fillText(cl.label, cl.x, cl.y);
    }
    ctx.restore();

    // 7. Apex target markers
    for (const ap of track.apexes) {
      ctx.beginPath();
      ctx.arc(ap.x, ap.y, 13, 0, Math.PI * 2);
      ctx.fillStyle = ap.cooldown > 0 ? "rgba(78, 184, 158, 0.2)" : "rgba(224, 164, 79, 0.22)";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = ap.cooldown > 0 ? "#4eb89e" : "#e0a44f";
      ctx.stroke();
    }

    // 8. KRD OTOMOTİV Pit Garage & Pit Wall
    const pg = track.pitGarage;
    if (pg) {
      ctx.save();
      ctx.translate(pg.x, pg.y);
      ctx.rotate(pg.angle);
      // Ground shadow
      ctx.fillStyle = "rgba(10, 12, 16, 0.4)";
      roundRectPath(-116, -24, 240, 56, 6);
      ctx.fill();
      // Matte garage roof
      ctx.fillStyle = "#242b35";
      ctx.strokeStyle = "#3a4556";
      ctx.lineWidth = 2;
      roundRectPath(-120, -28, 240, 54, 6);
      ctx.fill();
      ctx.stroke();
      // Roof bays & subtle accent stripe
      ctx.fillStyle = "#b85c4f";
      ctx.fillRect(-116, pg.side > 0 ? -28 : 21, 232, 5);
      ctx.fillStyle = "#d8dde6";
      ctx.font = "800 13px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("KRD OTOMOTİV · PİT", 0, 0);
      ctx.restore();

      // Subtle Pit Wall
      ctx.save();
      ctx.translate(pg.wallX, pg.wallY);
      ctx.rotate(pg.angle);
      ctx.fillStyle = "#313946";
      ctx.fillRect(-110, -4, 220, 8);
      ctx.fillStyle = "#e0a44f";
      ctx.fillRect(-100, -1, 200, 2);
      ctx.restore();
    }

    // 9. Low matte spectator grandstand roof
    const gs = track.grandstand;
    if (gs) {
      ctx.save();
      ctx.translate(gs.x, gs.y);
      ctx.rotate(gs.angle);
      ctx.fillStyle = "rgba(10, 12, 16, 0.35)";
      roundRectPath(-86, -18, 180, 44, 5);
      ctx.fill();
      ctx.fillStyle = "#232a33";
      ctx.strokeStyle = "#384252";
      ctx.lineWidth = 1.6;
      roundRectPath(-90, -22, 180, 42, 5);
      ctx.fill();
      ctx.stroke();
      // Tiered roof ribs
      ctx.strokeStyle = "#313b4a";
      ctx.lineWidth = 1.2;
      for (let rx = -70; rx <= 70; rx += 28) {
        ctx.beginPath();
        ctx.moveTo(rx, -20);
        ctx.lineTo(rx, 18);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 10. Start / Finish line (crisp checkered band)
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
    ctx.fillStyle = "rgba(220, 224, 232, 0.22)";
    ctx.font = "800 18px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("KRD DRİFT · BY BYC", -105, 6);
    ctx.restore();

    // 11. Outer tire barriers
    ctx.fillStyle = "#191d23";
    ctx.strokeStyle = "#3a424f";
    ctx.lineWidth = 2;
    for (const b of track.barriers) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 12. Warm soft matte trackside lamps (zero blur!)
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
      ctx.arc(l.x, l.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = "#e6c48a";
      ctx.fill();
    }
  }

  function drawStartingGantry(track) {
    const s0 = track.nodes[0];
    const hw = track.halfWidth;
    ctx.save();
    ctx.translate(s0.x, s0.y);
    ctx.rotate(Math.atan2(s0.ty, s0.tx));

    // Side trusses
    ctx.fillStyle = "#2b3340";
    ctx.fillRect(-10, -hw - 20, 20, 14);
    ctx.fillRect(-10, hw + 6, 20, 14);

    // Overhead beam
    ctx.fillStyle = "#1d232c";
    ctx.strokeStyle = "#3e4a5c";
    ctx.lineWidth = 1.6;
    roundRectPath(-7, -hw - 10, 14, (hw + 10) * 2, 4);
    ctx.fill();
    ctx.stroke();

    // 5-light sequence synced with 3-2-1-BAŞLA
    const lightSpacing = 22;
    const isGo = gantryState === 0 && gantryGoFade > 0;
    const litCount =
      gantryState === 3 ? 2 :
      gantryState === 2 ? 3 :
      gantryState === 1 ? 5 :
      isGo ? 5 : 0;

    for (let i = 0; i < 5; i++) {
      const ly = (i - 2) * lightSpacing;
      ctx.beginPath();
      ctx.arc(0, ly, 5.2, 0, Math.PI * 2);
      if (isGo) {
        ctx.fillStyle = "#4eb89e";
      } else if (i < litCount) {
        ctx.fillStyle = "#d46a5a";
      } else {
        ctx.fillStyle = "#2f3845";
      }
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = "#14181e";
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCones() {
    if (!activeCones.length) return;
    for (const c of activeCones) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      // Soft matte base
      ctx.fillStyle = "#b85c4f";
      ctx.strokeStyle = "#181d24";
      ctx.lineWidth = 1.2;
      roundRectPath(-6.5, -6.5, 13, 13, 3);
      ctx.fill();
      ctx.stroke();
      // White reflective stripe ring
      ctx.beginPath();
      ctx.arc(0, 0, 4.3, 0, Math.PI * 2);
      ctx.fillStyle = "#e6ebf2";
      ctx.fill();
      // Inner terracotta tip
      ctx.beginPath();
      ctx.arc(0, 0, 2.1, 0, Math.PI * 2);
      ctx.fillStyle = "#c46252";
      ctx.fill();
      ctx.restore();
    }
  }

  function drawSkidMarks() {
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    for (const s of skidMarks) {
      ctx.strokeStyle = "rgba(12, 14, 18, " + s.alpha.toFixed(2) + ")";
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
      ctx.fillStyle = "rgba(216, 222, 232, " + p.alpha.toFixed(2) + ")";
      ctx.fill();
    }
  }

  function roundRectPath(x, y, w, h, r, targetCtx = ctx) {
    targetCtx.beginPath();
    targetCtx.moveTo(x + r, y);
    targetCtx.lineTo(x + w - r, y);
    targetCtx.quadraticCurveTo(x + w, y, x + w, y + r);
    targetCtx.lineTo(x + w, y + h - r);
    targetCtx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    targetCtx.lineTo(x + r, y + h);
    targetCtx.quadraticCurveTo(x, y + h, x, y + h - r);
    targetCtx.lineTo(x, y + r);
    targetCtx.quadraticCurveTo(x, y, x + r, y);
    targetCtx.closePath();
  }

  function drawCarBodyOnContext(c, car, includeLights = true) {
    const spec = getCarSpec(car.carId);
    const col = getColorSpec(car.colorId);
    const L = spec.length;
    const W = spec.width;

    c.save();
    c.translate(car.x, car.y);
    c.rotate(car.angle);

    // 1. Soft offset ground shadow (zero blur!)
    c.fillStyle = "rgba(10, 12, 16, 0.42)";
    roundRectPath(-L / 2 + 4, -W / 2 + 5, L, W, 7, c);
    c.fill();

    // 2. Warm headlight cones
    if (includeLights) {
      c.fillStyle = "rgba(236, 214, 166, 0.11)";
      c.beginPath();
      c.moveTo(L / 2 - 2, -W * 0.34);
      c.lineTo(L / 2 + 88, -W * 1.15);
      c.lineTo(L / 2 + 88, W * 1.15);
      c.lineTo(L / 2 - 2, W * 0.34);
      c.closePath();
      c.fill();
    }

    // 3. Nitro exhaust flame
    if (car.nitroActive) {
      c.fillStyle = "#4eb89e";
      c.beginPath();
      c.moveTo(-L / 2, -6);
      c.lineTo(-L / 2 - 24 - Math.random() * 10, 0);
      c.lineTo(-L / 2, 6);
      c.closePath();
      c.fill();
      c.fillStyle = "#e8c888";
      c.beginPath();
      c.moveTo(-L / 2, -3);
      c.lineTo(-L / 2 - 13, 0);
      c.lineTo(-L / 2, 3);
      c.closePath();
      c.fill();
    }

    // 4. Wheels with distinct vector Rim styles (front wheels steer!)
    const wheelL = 11.5;
    const wheelW = 5.4;
    const rimId = car.rimId || "classic";
    // Rear wheels
    [-1, 1].forEach((side) => {
      c.save();
      c.translate(-L * 0.31, side * (W / 2 - 0.3));
      drawWheelWithRim(c, wheelL, wheelW, rimId);
      c.restore();
    });
    // Front wheels
    [-1, 1].forEach((side) => {
      c.save();
      c.translate(L * 0.28, side * (W / 2 - 0.3));
      c.rotate(car.steerAngle || 0);
      drawWheelWithRim(c, wheelL, wheelW, rimId);
      c.restore();
    });

    // 5. Car body
    c.fillStyle = col.hex;
    c.strokeStyle = "#181d24";
    c.lineWidth = 1.6;
    if (car.carId === "f1") {
      roundRectPath(-L / 2 + 4, -W * 0.34, L - 8, W * 0.68, 6, c);
      c.fill();
      c.stroke();
      c.fillStyle = col.accent;
      c.fillRect(L / 2 - 6, -W * 0.52, 6, W * 1.04);
      c.fillRect(-L / 2, -W * 0.52, 7, W * 1.04);
      c.fillStyle = "#1b212b";
      roundRectPath(-8, -5.5, 16, 11, 5, c);
      c.fill();
    } else {
      roundRectPath(-L / 2, -W / 2, L, W, car.carId === "doblo" ? 5 : 8, c);
      c.fill();
      c.stroke();

      c.fillStyle = "#1c232e";
      if (car.carId === "doblo") {
        roundRectPath(-L * 0.4, -W * 0.38, L * 0.68, W * 0.76, 4, c);
      } else {
        roundRectPath(-L * 0.26, -W * 0.36, L * 0.48, W * 0.72, 5, c);
      }
      c.fill();

      c.fillStyle = col.accent;
      if (car.carId === "doblo") {
        roundRectPath(-L * 0.36, -W * 0.3, L * 0.46, W * 0.6, 3, c);
      } else {
        roundRectPath(-L * 0.18, -W * 0.27, L * 0.28, W * 0.54, 3, c);
      }
      c.fill();

      if (car.carId === "r34" || car.carId === "gt3") {
        c.fillStyle = "#1a1f28";
        c.fillRect(-L / 2 + 1, -W * 0.46, 5, W * 0.92);
      }
    }

    // Subtle miniature white rear plate strip
    c.fillStyle = "#e6ebf2";
    c.fillRect(-L / 2, -4.5, 2, 9);
    c.fillStyle = "#2f5e9e";
    c.fillRect(-L / 2, -4.5, 2, 2);

    // Headlights & Taillights
    c.fillStyle = "#f2dfb8";
    c.fillRect(L / 2 - 3, -W * 0.36, 3, 5);
    c.fillRect(L / 2 - 3, W * 0.36 - 5, 3, 5);
    c.fillStyle = car.drifting ? "#e06454" : "#8f3c33";
    c.fillRect(-L / 2, -W * 0.36, 2.5, 5);
    c.fillRect(-L / 2, W * 0.36 - 5, 2.5, 5);

    c.restore();
  }

  function drawCar(car) {
    drawCarBodyOnContext(ctx, car, true);

    // Opponent name + plate tag
    if (!car.isMe) {
      ctx.save();
      ctx.font = "700 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(24, 28, 34, 0.88)";
      const plateSuffix = car.plate ? " · " + car.plate : "";
      const label = car.name + plateSuffix + (car.drifting ? " 💨" : "");
      const tw = ctx.measureText(label).width + 12;
      roundRectPath(car.x - tw / 2, car.y - 40, tw, 20, 6);
      ctx.fill();
      ctx.strokeStyle = "#333d4b";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = "#eef1f6";
      ctx.fillText(label, car.x, car.y - 26);
      ctx.restore();
    }
  }

  function drawGhostCar(g) {
    if (!g || !player) return;
    const spec = getCarSpec(player.carId);
    const L = spec.length;
    const W = spec.width;

    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.rotate(g.angle);

    // Crisp translucent mint-slate silhouette with dashed outline (ZERO blur)
    ctx.fillStyle = "rgba(78, 184, 158, 0.16)";
    ctx.strokeStyle = "rgba(126, 214, 192, 0.85)";
    ctx.lineWidth = 1.8;
    ctx.setLineDash([5, 4]);
    roundRectPath(-L / 2, -W / 2, L, W, 7);
    ctx.fill();
    ctx.stroke();

    // Inner windshield outline
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(78, 184, 158, 0.22)";
    roundRectPath(-L * 0.24, -W * 0.34, L * 0.44, W * 0.68, 4);
    ctx.fill();
    ctx.restore();

    // Crisp "REKOR" label
    ctx.save();
    ctx.font = "800 10px sans-serif";
    ctx.textAlign = "center";
    const tw = 46;
    ctx.fillStyle = "rgba(22, 34, 32, 0.88)";
    roundRectPath(g.x - tw / 2, g.y - 36, tw, 17, 5);
    ctx.fill();
    ctx.strokeStyle = "#4eb89e";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = "#7ed6c0";
    ctx.fillText("REKOR", g.x, g.y - 24);
    ctx.restore();
  }

  function drawTandemLink() {
    if (!tandemActive || !player || !opp) return;
    const b1 = getRearBumperCenter(player);
    const b2 = getRearBumperCenter(opp);
    ctx.save();
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = "#e0a44f";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(b1.x, b1.y);
    ctx.lineTo(b2.x, b2.y);
    ctx.stroke();
    ctx.setLineDash([]);

    const mx = (b1.x + b2.x) / 2;
    const my = (b1.y + b2.y) / 2 - 18;
    const txt = "TANDEM ×" + tandemMult.toFixed(1);
    ctx.font = "800 11px sans-serif";
    ctx.textAlign = "center";
    const tw = ctx.measureText(txt).width + 14;
    ctx.fillStyle = "rgba(31, 27, 20, 0.92)";
    roundRectPath(mx - tw / 2, my - 11, tw, 20, 6);
    ctx.fill();
    ctx.strokeStyle = "#e0a44f";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = "#f2c679";
    ctx.fillText(txt, mx, my + 3);
    ctx.restore();
  }

  function drawMinimap() {
    if (phase !== "playing" && phase !== "countdown") return;
    const size = Math.min(100, Math.max(84, Math.round(viewW * 0.23)));
    const mx = viewW - size - 12;
    const my = 64; // safely below top-right mute/exit buttons

    ctx.save();
    ctx.fillStyle = "rgba(22, 27, 34, 0.9)";
    ctx.strokeStyle = "#333d4b";
    ctx.lineWidth = 1.2;
    roundRectPath(mx, my, size, size, 12);
    ctx.fill();
    ctx.stroke();

    const b = currentTrack.bounds;
    const spanX = b.maxX - b.minX || 1;
    const spanY = b.maxY - b.minY || 1;
    const scale = (size - 20) / Math.max(spanX, spanY);
    const cx = mx + size / 2;
    const cy = my + size / 2;
    const midX = (b.minX + b.maxX) / 2;
    const midY = (b.minY + b.maxY) / 2;

    // Track centerline silhouette
    ctx.beginPath();
    currentTrack.nodes.forEach((n, i) => {
      const px = cx + (n.x - midX) * scale;
      const py = cy + (n.y - midY) * scale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.strokeStyle = "#556173";
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Start / Finish tick
    const s0 = currentTrack.nodes[0];
    const sx = cx + (s0.x - midX) * scale;
    const sy = cy + (s0.y - midY) * scale;
    ctx.strokeStyle = "#eef1f6";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx - s0.nx * 4.5, sy - s0.ny * 4.5);
    ctx.lineTo(sx + s0.nx * 4.5, sy + s0.ny * 4.5);
    ctx.stroke();

    // Subtle apex dots
    ctx.fillStyle = "rgba(224, 164, 79, 0.55)";
    for (const ap of currentTrack.apexes) {
      ctx.beginPath();
      ctx.arc(cx + (ap.x - midX) * scale, cy + (ap.y - midY) * scale, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ghost dot (Solo)
    if (!isOnline && currentGhostPos) {
      ctx.beginPath();
      ctx.arc(
        cx + (currentGhostPos.x - midX) * scale,
        cy + (currentGhostPos.y - midY) * scale,
        3.5,
        0,
        Math.PI * 2
      );
      ctx.fillStyle = "#4eb89e";
      ctx.fill();
    }

    // Opponent dot (Online)
    if (isOnline && opp) {
      ctx.beginPath();
      ctx.arc(cx + (opp.x - midX) * scale, cy + (opp.y - midY) * scale, 4, 0, Math.PI * 2);
      ctx.fillStyle = "#d46a5a";
      ctx.fill();
    }

    // Player dot in player's paint color with crisp white ring
    if (player) {
      const pCol = getColorSpec(player.colorId);
      ctx.beginPath();
      ctx.arc(cx + (player.x - midX) * scale, cy + (player.y - midY) * scale, 4.4, 0, Math.PI * 2);
      ctx.fillStyle = pCol.hex;
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = "#eef1f6";
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawOffscreenBrotherIndicator() {
    if (!isOnline || !opp || !player || phase !== "playing") return;
    const sx = viewW / 2 + (opp.x - cam.x) * cam.zoom;
    const sy = viewH / 2 + (opp.y - cam.y) * cam.zoom;
    const margin = 24;
    if (sx >= margin && sx <= viewW - margin && sy >= margin && sy <= viewH - margin) {
      return; // visible on screen
    }

    const dx = sx - viewW / 2;
    const dy = sy - viewH / 2;
    const ang = Math.atan2(dy, dx);
    const distMeters = Math.max(1, Math.round(Math.hypot(opp.x - player.x, opp.y - player.y) * 0.12));

    // Clamp pill safely away from top HUD & bottom controls
    const padX = 56;
    const padTop = 92;
    const padBot = 128;
    const halfW = viewW / 2 - padX;
    const halfHTop = viewH / 2 - padTop;
    const halfHBot = viewH / 2 - padBot;

    const cos = Math.cos(ang);
    const sin = Math.sin(ang);
    const tx = Math.abs(cos) > 0.001 ? halfW / Math.abs(cos) : Infinity;
    const ty = sin < 0
      ? (Math.abs(sin) > 0.001 ? halfHTop / Math.abs(sin) : Infinity)
      : (Math.abs(sin) > 0.001 ? halfHBot / Math.abs(sin) : Infinity);
    const t = Math.min(tx, ty);
    const ix = viewW / 2 + cos * t;
    const iy = viewH / 2 + sin * t;

    const arrow =
      ang > -Math.PI * 0.25 && ang <= Math.PI * 0.25 ? "→" :
      ang > Math.PI * 0.25 && ang <= Math.PI * 0.75 ? "↓" :
      ang < -Math.PI * 0.25 && ang >= -Math.PI * 0.75 ? "↑" : "←";
    const label = (opp.name || "KARDEŞ").slice(0, 8).toUpperCase() + " " + distMeters + "m " + arrow;

    ctx.save();
    ctx.font = "800 11px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const tw = ctx.measureText(label).width + 14;
    ctx.fillStyle = "rgba(25, 30, 38, 0.92)";
    roundRectPath(ix - tw / 2, iy - 12, tw, 24, 8);
    ctx.fill();
    ctx.strokeStyle = "#d46a5a";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = "#eef1f6";
    ctx.fillText(label, ix, iy);
    ctx.restore();
  }

  function drawSlipAngleGauge() {
    if (phase !== "playing" || !player) return;
    // Place cleanly at bottom-center between steer and action buttons
    if (viewW < 310) return;
    const cx = viewW / 2;
    const cy = viewH - 42;
    const r = 28;
    const deg = Math.min(75, Math.round((Math.abs(player.slipAngle) * 180) / Math.PI));
    const ratio = deg / 75;

    const startA = Math.PI * 0.85;
    const endA = Math.PI * 2.15;
    const sweep = endA - startA;

    const fillCol =
      deg > 55 ? "#d46a5a" :
      deg >= 22 ? "#e0a44f" : "#6c7685";

    ctx.save();
    // Subtle matte backing disc
    ctx.beginPath();
    ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(22, 27, 34, 0.86)";
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#333d4b";
    ctx.stroke();

    // Track arc
    ctx.beginPath();
    ctx.arc(cx, cy, r, startA, endA);
    ctx.strokeStyle = "#2b3442";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.stroke();

    // Ideal drift zone subtle tick (22°–55°)
    ctx.beginPath();
    ctx.arc(cx, cy, r, startA + sweep * (22 / 75), startA + sweep * (55 / 75));
    ctx.strokeStyle = "rgba(224, 164, 79, 0.25)";
    ctx.lineWidth = 5;
    ctx.stroke();

    // Active slip fill arc
    if (ratio > 0.02) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, startA, startA + sweep * ratio);
      ctx.strokeStyle = fillCol;
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.stroke();
    }

    // Crisp degree readout
    ctx.fillStyle = deg >= 22 ? "#eef1f6" : "#98a3b3";
    ctx.font = "800 13px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(deg + "°", cx, cy - 1);

    ctx.fillStyle = "#7e8a9c";
    ctx.font = "700 8px sans-serif";
    ctx.fillText("AÇI", cx, cy + 12);
    ctx.restore();
  }

  // ===================== MAIN LOOP =====================
  let lastTime = performance.now();

  function frame(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (gantryGoFade > 0) {
      gantryGoFade = Math.max(0, gantryGoFade - dt);
    }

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

    updateCones(dt);

    if (phase === "playing" && player) {
      raceElapsed += dt;
      updateCarPhysics(player, dt);

      // Solo ghost record (10 Hz) & playback interpolation
      if (!isOnline) {
        ghostRecordAccum += dt;
        if (ghostRecordAccum >= 0.1) {
          ghostRecordAccum -= 0.1;
          ghostRecording.push([
            Math.round(raceElapsed * 10),
            Math.round(player.x),
            Math.round(player.y),
            Math.round(player.angle * 100),
            player.drifting ? 1 : 0,
          ]);
        }
        currentGhostPos = sampleGhost(raceElapsed * 10);
      }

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
            st: Math.round(player.steerAngle * 100) / 100,
            dr: player.drifting ? 1 : 0,
            ni: player.nitroActive ? 1 : 0,
            sc: Math.round(player.totalScore),
            ad: Math.round(player.activeDrift),
            co: player.combo,
            lap: player.lap,
            fin: player.finished ? 1 : 0,
            car: player.carId,
            col: player.colorId,
            rim: player.rimId,
            pl: player.plate,
            name: player.name,
          });
        }
      }

      if (raceMode === "timed") {
        raceTimer = Math.max(0, raceTimer - dt);
        if (raceTimer <= 0) {
          finishRace();
        }
      } else if (player.finished) {
        finishRace();
      }

      const lookX = player.x + player.vx * 0.22;
      const lookY = player.y + player.vy * 0.22;
      cam.x += (lookX - cam.x) * Math.min(1, dt * 5.5);
      cam.y += (lookY - cam.y) * Math.min(1, dt * 5.5);
      const baseZoom = Math.min(viewW, viewH) < 520 ? 0.82 : 0.96;
      const targetZoom = baseZoom - Math.min(0.1, (player.speed / 650) * 0.08);
      cam.zoom += (targetZoom - cam.zoom) * Math.min(1, dt * 3.5);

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
        hudDriftMult.textContent = tandemActive ? "TANDEM ×" + player.combo : "×" + player.combo;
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
    drawCones();
    drawSmoke();

    if (!isOnline && currentGhostPos && phase === "playing") {
      drawGhostCar(currentGhostPos);
    }

    if (opp && (phase === "playing" || phase === "countdown")) {
      drawCar(opp);
    }
    if (player && (phase === "playing" || phase === "countdown")) {
      drawCar(player);
    }

    drawTandemLink();
    drawStartingGantry(currentTrack);

    for (const w of hornWaves) {
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(224, 164, 79, " + w.alpha.toFixed(2) + ")";
      ctx.lineWidth = 3;
      ctx.stroke();
    }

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
    drawOffscreenBrotherIndicator();
    drawSlipAngleGauge();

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
