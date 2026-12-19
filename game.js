// KRD Turbo: Gece Otoyolu — Upgraded Online 2-Player Arcade Racer (by BYC)
// ZERO BLUR: Crisp 3x DPR vector rendering, deterministic synced traffic, 4 İstanbul zones.

(() => {
  "use strict";

  // ===================== CONSTANTS =====================
  const RACE_DIST_M = 3000; // 3 KM Kapışma
  const PX_PER_METER = 14.5; // Visual scale for opponent & road scrolling
  const LANE_COUNT = 4;

  const CARS = [
    {
      id: "doblo",
      name: "Doblo Turbo",
      tag: "KRD Servis Özel · Dengeli",
      price: 0,
      defaultColor: "white",
      speedBonus: 0,
      agilityBonus: 0,
      nitroBonus: 0,
      startShield: false,
      w: 44,
      h: 84,
    },
    {
      id: "r34",
      name: "Skyline R34",
      tag: "JDM Efsanesi · Keskin Makas",
      price: 350,
      defaultColor: "blue",
      speedBonus: 0.07,
      agilityBonus: 0.16,
      nitroBonus: 0.1,
      startShield: false,
      w: 42,
      h: 82,
    },
    {
      id: "gt3",
      name: "911 GT3 RS",
      tag: "Pist Canavarı · Yüksek Nitro",
      price: 800,
      defaultColor: "orange",
      speedBonus: 0.13,
      agilityBonus: 0.22,
      nitroBonus: 0.24,
      startShield: false,
      w: 44,
      h: 80,
    },
    {
      id: "proto",
      name: "KRD Proto F1",
      tag: "Prototip · Kalkanla Başlar",
      price: 1500,
      defaultColor: "crimson",
      speedBonus: 0.18,
      agilityBonus: 0.28,
      nitroBonus: 0.32,
      startShield: true,
      w: 42,
      h: 88,
    },
  ];

  const LIVERIES = [
    { id: "white", name: "KRD Beyaz", light: "#f8fafc", mid: "#cbd5e1", dark: "#64748b", accent: "#0ea5e9" },
    { id: "blue", name: "Gece Mavisi", light: "#60a5fa", mid: "#2563eb", dark: "#1e3a8a", accent: "#e0f2fe" },
    { id: "orange", name: "GT Turuncu", light: "#fdba74", mid: "#f97316", dark: "#9a3412", accent: "#18181b" },
    { id: "crimson", name: "Kızıl F1", light: "#fb7185", mid: "#e11d48", dark: "#881337", accent: "#22d3ee" },
    { id: "emerald", name: "Zümrüt Neon", light: "#6ee7b7", mid: "#10b981", dark: "#065f46", accent: "#fef08a" },
    { id: "gold", name: "Altın Karbon", light: "#fde047", mid: "#eab308", dark: "#854d0e", accent: "#0f172a" },
  ];

  const UPGRADES = [
    { id: "engine", name: "Motor & Turbo", desc: "+Hız ve mesafe puanı", baseCost: 120, maxLevel: 5 },
    { id: "tires", name: "Performans Lastik", desc: "Daha keskin şerit tepkisi", baseCost: 110, maxLevel: 5 },
    { id: "nitro", name: "Nitro Tankı", desc: "Daha uzun nitro ve hızlı dolum", baseCost: 140, maxLevel: 5 },
    { id: "bumper", name: "Çelik Tampon", desc: "Kalkanla başla & +can", baseCost: 180, maxLevel: 4 },
  ];

  const MISSIONS = [
    { id: "m_makas5", label: "Tek sürüşte 5 makas at", reward: 120, check: (r) => r.nearMisses >= 5 },
    { id: "m_dist1500", label: "1.500 m mesafeye ulaş", reward: 160, check: (r) => r.dist >= 1500 },
    { id: "m_combo4", label: "4× makas kombosu yakala", reward: 200, check: (r) => r.maxCombo >= 4 },
    { id: "m_coins25", label: "Tek sürüşte 25 altın topla", reward: 180, check: (r) => r.coins >= 25 },
    { id: "m_zone3", label: "Neon Tünel bölgesine gir", reward: 260, check: (r) => r.zoneReached >= 2 },
  ];

  const ZONES = [
    {
      name: "E-5 Gece",
      soloDist: 0,
      onlineDist: 0,
      road: [21, 26, 36],
      shoulder: [11, 15, 24],
      rail: [56, 189, 248],
      lamp: [251, 191, 36],
      sky: [8, 12, 22],
      type: "e5",
    },
    {
      name: "Yağmurlu Köprü",
      soloDist: 900,
      onlineDist: 750,
      road: [16, 26, 40],
      shoulder: [8, 16, 28],
      rail: [45, 212, 191],
      lamp: [103, 232, 249],
      sky: [7, 18, 30],
      type: "bridge",
    },
    {
      name: "Neon Tünel",
      soloDist: 1900,
      onlineDist: 1500,
      road: [25, 18, 42],
      shoulder: [14, 10, 27],
      rail: [232, 121, 249],
      lamp: [244, 114, 182],
      sky: [16, 9, 28],
      type: "tunnel",
    },
    {
      name: "Şafak Virajı",
      soloDist: 3000,
      onlineDist: 2250,
      road: [34, 22, 30],
      shoulder: [20, 12, 20],
      rail: [251, 146, 60],
      lamp: [253, 224, 71],
      sky: [44, 20, 32],
      type: "dawn",
    },
  ];

  const GANTRY_SIGNS = [
    { top: "E-5 · İSTANBUL", sub: "BAHÇELİEVLER · KRD", bg: "#065f46", border: "#34d399" },
    { top: "15 TEMMUZ KÖPRÜSÜ", sub: "ASYA ◀   ▶ AVRUPA", bg: "#1e3a8a", border: "#60a5fa" },
    { top: "TEM · ANKARA", sub: "DİKKAT · HIZLI ŞERİT", bg: "#065f46", border: "#34d399" },
    { top: "KRD TURBO", sub: "by BYC · GECE OTOYOLU", bg: "#312e81", border: "#a78bfa" },
  ];

  const HORN_EMOTES = ["💨", "🔥", "😎", "👋", "⚡"];

  // ===================== DETERMINISTIC PRNG =====================
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ===================== SAVE DATA =====================
  const SAVE_KEY = "krd_turbo_online_save_v1";
  function loadSave() {
    const def = {
      name: "Batuhan",
      coins: 120,
      bestScore: 0,
      bestDist: 0,
      ownedCars: ["doblo"],
      selectedCar: "doblo",
      selectedColor: "white",
      upgrades: { engine: 0, tires: 0, nitro: 0, bumper: 0 },
      completedMissions: [],
    };
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return def;
      const p = JSON.parse(raw);
      return {
        ...def,
        ...p,
        ownedCars: Array.isArray(p.ownedCars) && p.ownedCars.length ? p.ownedCars : ["doblo"],
        upgrades: { ...def.upgrades, ...(p.upgrades || {}) },
        completedMissions: Array.isArray(p.completedMissions) ? p.completedMissions : [],
      };
    } catch {
      return def;
    }
  }

  function persistSave() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch {}
  }

  function upgradeCost(spec, lv) {
    return Math.round(spec.baseCost * Math.pow(1.62, lv));
  }

  function getCar(id) {
    return CARS.find((c) => c.id === id) || CARS[0];
  }

  function getLivery(id) {
    return LIVERIES.find((l) => l.id === id) || LIVERIES[0];
  }

  // ===================== DOM REFS =====================
  const $ = (id) => document.getElementById(id);
  const canvas = $("gameCanvas");
  const ctx = canvas.getContext("2d", { alpha: false });

  const hud = $("hud");
  const menuOverlay = $("menuOverlay");
  const onlineOverlay = $("onlineOverlay");
  const garageOverlay = $("garageOverlay");
  const resultOverlay = $("resultOverlay");
  const countdownOverlay = $("countdownOverlay");
  const countdownText = $("countdownText");
  const toastEl = $("toast");

  // ===================== STATE =====================
  let save = loadSave();
  const audio = new window.KRDAudio();

  // Online lobby state
  let onlineMode = "race"; // "race" | "survival"
  let onlineCar = save.selectedCar;
  let onlineColor = save.selectedColor;
  let onlineReady = false;
  let hornEmoteIdx = 0;
  let currentRoomCode = null;

  // Game runtime state
  let screenMode = "menu"; // "menu" | "online" | "garage" | "playing" | "result"
  let gameType = "solo"; // "solo" | "online"
  let viewW = window.innerWidth;
  let viewH = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 3);

  // Road geometry (computed on resize)
  let roadX = 0;
  let roadW = 360;
  let laneW = 90;

  let toastTimer = null;
  function showToast(msg, ms = 2200) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add("hidden"), ms);
  }

  function vibrate(pattern) {
    try {
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch {}
  }

  // Active run state
  const g = {
    active: false,
    paused: false,
    countdown: 0,
    startTime: 0,
    elapsed: 0,
    rng: mulberry32(1337),
    seed: 1337,

    // Player physics
    xNorm: 0.375, // 0..1 across road width
    vxNorm: 0,
    steerAngle: 0,
    dist: 0, // meters
    speedKmh: 120,
    maxSpeedKmh: 120,
    nitro: 60,
    nitroActive: false,
    slipstream: false,
    slipTimer: 0,
    score: 0,
    coins: 0,
    lives: 3,
    shields: 0,
    invuln: 0,
    crashedFlash: 0,
    nearMisses: 0,
    combo: 0,
    maxCombo: 0,
    comboTimer: 0,
    zoneIdx: 0,
    zoneReached: 0,
    finished: false,
    finishTime: 0,
    hitStop: 0,
    shake: 0,
    hornTimer: 0,
    hornEmote: "",

    // Road visual interpolation
    roadRgb: [...ZONES[0].road],
    shoulderRgb: [...ZONES[0].shoulder],
    railRgb: [...ZONES[0].rail],
    lampRgb: [...ZONES[0].lamp],
    skyRgb: [...ZONES[0].sky],

    // World entities
    nextSpawnDist: 45,
    nextCoinDist: 60,
    nextGantryDist: 180,
    gantryIdx: 0,
    traffic: [],
    coinsList: [],
    gantries: [],
    particles: [],
    shockwaves: [],
    floatTexts: [],
    rainDrops: [],
    skidMarks: [],

    // Opponent (online)
    opp: {
      active: false,
      name: "Rakip",
      car: "r34",
      color: "blue",
      xNorm: 0.625,
      targetXNorm: 0.625,
      dist: 0,
      targetDist: 0,
      speedKmh: 0,
      nitroActive: false,
      score: 0,
      lives: 3,
      crashed: false,
      finished: false,
      finishTime: 0,
      maxSpeedKmh: 0,
      nearMisses: 0,
      hornTimer: 0,
      hornEmote: "",
    },
    lastNetSend: 0,
    waitResultTimer: 0,
  };

  // Input state
  const keys = { left: false, right: false, nitro: false };
  const touch = { active: false, id: null, lastX: 0 };
  let nitroBtnHeld = false;

  // ===================== NETWORKING (KRDNet) =====================
  const net = new window.KRDNet({
    onStatus(state, label) {
      const badge = $("netStatusBadge");
      badge.textContent = label;
      badge.className = "net-badge " + (state === "online" ? "online" : state === "connecting" ? "connecting" : "offline");
    },
    onOpponentChange(opp, isNew) {
      renderLobby();
      if (isNew && opp) {
        showToast(opp.name + " odaya katıldı!");
        audio.playCoin();
        if (net.isHost) {
          net.sendEvent("MODE", { mode: onlineMode });
        }
      } else if (!opp && screenMode === "online") {
        showToast("Rakip odadan ayrıldı");
      }
    },
    onEvent(ev) {
      if (!ev || !ev.type) return;
      if (ev.type === "MODE" && !net.isHost) {
        onlineMode = ev.mode === "survival" ? "survival" : "race";
        renderLobby();
      } else if (ev.type === "START") {
        onlineMode = ev.mode === "survival" ? "survival" : "race";
        startOnlineMatch(ev.seed || 4242, ev.startAt || Date.now() + 300);
      } else if (ev.type === "HORN") {
        g.opp.hornTimer = 1.4;
        g.opp.hornEmote = ev.emote || "💨";
        if (screenMode === "playing" && gameType === "online") {
          audio.playHorn();
        }
      } else if (ev.type === "FINISH") {
        g.opp.finished = true;
        g.opp.finishTime = ev.finishTime || g.elapsed;
        g.opp.dist = Math.max(g.opp.dist, ev.dist || 0);
        g.opp.score = Math.max(g.opp.score, ev.score || 0);
        g.opp.maxSpeedKmh = Math.max(g.opp.maxSpeedKmh, ev.maxSpeedKmh || 0);
        g.opp.nearMisses = Math.max(g.opp.nearMisses, ev.nearMisses || 0);
        g.opp.lives = ev.lives ?? g.opp.lives;
        checkOnlineMatchEnd();
      } else if (ev.type === "REMATCH") {
        if (screenMode === "result" && gameType === "online") {
          returnToOnlineLobby();
          showToast("Rakip rövanş için lobiye döndü!");
        }
      }
    },
    onState(st) {
      if (!st) return;
      g.opp.active = true;
      g.opp.targetXNorm = typeof st.x === "number" ? st.x : g.opp.targetXNorm;
      g.opp.targetDist = typeof st.d === "number" ? st.d : g.opp.targetDist;
      g.opp.speedKmh = st.s || 0;
      g.opp.nitroActive = !!st.n;
      g.opp.score = st.sc || 0;
      g.opp.lives = typeof st.l === "number" ? st.l : g.opp.lives;
      g.opp.crashed = !!st.c;
      g.opp.maxSpeedKmh = Math.max(g.opp.maxSpeedKmh, st.ms || 0);
      g.opp.nearMisses = Math.max(g.opp.nearMisses, st.nm || 0);
      if (st.car) g.opp.car = st.car;
      if (st.col) g.opp.color = st.col;
      if (st.fin && !g.opp.finished) {
        g.opp.finished = true;
        g.opp.finishTime = st.ft || g.elapsed;
        checkOnlineMatchEnd();
      }
    },
  });

  // ===================== RESIZE =====================
  function resize() {
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.floor(viewW * dpr);
    canvas.height = Math.floor(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Responsive road width: crisp & comfortable on narrow phones and wide desktops
    roadW = Math.min(Math.max(viewW * 0.84, 290), 460);
    roadX = (viewW - roadW) * 0.5;
    laneW = roadW / LANE_COUNT;
  }
  window.addEventListener("resize", resize);
  resize();

  // ===================== UI MANAGEMENT =====================
  function updateMuteButtons() {
    const icon = audio.muted ? "🔇" : "🔊";
    $("btnMenuMute").textContent = icon;
    $("btnHudMute").textContent = icon;
  }

  function refreshMenu() {
    $("playerNameInput").value = save.name;
    $("menuBestScore").textContent = save.bestScore.toLocaleString("tr-TR");
    $("menuCoins").textContent = save.coins.toLocaleString("tr-TR");
    $("menuCarName").textContent = getCar(save.selectedCar).name;

    const nextM = MISSIONS.find((m) => !save.completedMissions.includes(m.id));
    $("menuMission").innerHTML = nextM
      ? "Aktif Görev: <strong>" + nextM.label + "</strong> (+" + nextM.reward + " altın)"
      : "<strong>Tüm görevler tamamlandı!</strong> 🏆";
    updateMuteButtons();
  }

  function showScreen(name) {
    screenMode = name;
    menuOverlay.classList.toggle("hidden", name !== "menu");
    onlineOverlay.classList.toggle("hidden", name !== "online");
    garageOverlay.classList.toggle("hidden", name !== "garage");
    resultOverlay.classList.toggle("hidden", name !== "result");
    hud.classList.toggle("hidden", name !== "playing");
    if (name !== "playing") {
      countdownOverlay.classList.add("hidden");
      audio.stopEngine();
    }
    if (name === "menu") refreshMenu();
    if (name === "garage") renderGarage();
    if (name === "online") renderLobby();
  }

  // ===================== GARAGE UI =====================
  function renderColorPicker(containerId, activeColorId, onPick) {
    const wrap = $(containerId);
    wrap.innerHTML = "";
    LIVERIES.forEach((liv) => {
      const btn = document.createElement("button");
      btn.className = "color-dot" + (liv.id === activeColorId ? " active" : "");
      btn.style.background = "linear-gradient(135deg, " + liv.light + " 0%, " + liv.mid + " 60%, " + liv.dark + " 100%)";
      btn.title = liv.name;
      btn.onclick = () => onPick(liv.id);
      wrap.appendChild(btn);
    });
  }

  function renderGarage() {
    $("garageCoins").textContent = save.coins.toLocaleString("tr-TR");
    renderColorPicker("garageColorPicker", save.selectedColor, (colId) => {
      save.selectedColor = colId;
      onlineColor = colId;
      persistSave();
      renderGarage();
    });

    const carWrap = $("garageCarsList");
    carWrap.innerHTML = "";
    CARS.forEach((car) => {
      const owned = save.ownedCars.includes(car.id);
      const selected = save.selectedCar === car.id;
      const card = document.createElement("div");
      card.className = "g-card" + (selected ? " selected" : "");
      card.innerHTML =
        '<div><div class="g-title">' + car.name + '</div><div class="g-sub">' + car.tag + "</div></div>";
      const btn = document.createElement("button");
      if (selected) {
        btn.className = "g-btn active-tag";
        btn.textContent = "✓ Seçili";
      } else if (owned) {
        btn.className = "g-btn";
        btn.textContent = "Seç";
        btn.onclick = () => {
          save.selectedCar = car.id;
          onlineCar = car.id;
          persistSave();
          renderGarage();
        };
      } else {
        btn.className = "g-btn buy";
        btn.textContent = "🪙 " + car.price + " Al";
        btn.disabled = save.coins < car.price;
        btn.onclick = () => {
          if (save.coins < car.price) return;
          save.coins -= car.price;
          save.ownedCars.push(car.id);
          save.selectedCar = car.id;
          onlineCar = car.id;
          audio.playCoin();
          persistSave();
          renderGarage();
        };
      }
      card.appendChild(btn);
      carWrap.appendChild(card);
    });

    const upWrap = $("garageUpgradesList");
    upWrap.innerHTML = "";
    UPGRADES.forEach((u) => {
      const lv = save.upgrades[u.id] || 0;
      const maxed = lv >= u.maxLevel;
      const cost = upgradeCost(u, lv);
      const card = document.createElement("div");
      card.className = "g-card";
      card.innerHTML =
        '<div><div class="g-title">' + u.name + " (Sv." + lv + "/" + u.maxLevel + ')</div><div class="g-sub">' + u.desc + "</div></div>";
      const btn = document.createElement("button");
      if (maxed) {
        btn.className = "g-btn active-tag";
        btn.textContent = "MAKS";
        btn.disabled = true;
      } else {
        btn.className = "g-btn buy";
        btn.textContent = "🪙 " + cost + " Yükselt";
        btn.disabled = save.coins < cost;
        btn.onclick = () => {
          if (save.coins < cost) return;
          save.coins -= cost;
          save.upgrades[u.id] = lv + 1;
          audio.playCoin();
          persistSave();
          renderGarage();
        };
      }
      card.appendChild(btn);
      upWrap.appendChild(card);
    });

    const mWrap = $("garageMissionsList");
    mWrap.innerHTML = "";
    MISSIONS.forEach((m) => {
      const done = save.completedMissions.includes(m.id);
      const row = document.createElement("div");
      row.className = "mission-item" + (done ? " done" : "");
      row.innerHTML = "<span>" + (done ? "✅ " : "○ ") + m.label + "</span><strong>+" + m.reward + " 🪙</strong>";
      mWrap.appendChild(row);
    });
  }

  // ===================== ONLINE LOBBY UI =====================
  function getInviteUrl() {
    const base = window.location.origin + window.location.pathname;
    return base + "?oda=" + encodeURIComponent(currentRoomCode || "");
  }

  function enterOnlineRoom(code, isHost) {
    currentRoomCode = KRDNet.normalizeCode(code);
    if (currentRoomCode.length < 3) {
      const err = $("onlineError");
      err.textContent = "Geçerli bir oda kodu gir (en az 3 karakter).";
      err.classList.remove("hidden");
      return;
    }
    $("onlineError").classList.add("hidden");
    onlineReady = false;
    onlineCar = save.selectedCar;
    onlineColor = save.selectedColor;

    net.join(currentRoomCode, isHost, {
      name: save.name || "Sürücü",
      car: onlineCar,
      color: onlineColor,
      ready: false,
    });

    $("onlineEntry").classList.add("hidden");
    $("onlineLobby").classList.remove("hidden");
    renderLobby();
  }

  function renderLobby() {
    const inRoom = !!currentRoomCode;
    $("onlineEntry").classList.toggle("hidden", inRoom);
    $("onlineLobby").classList.toggle("hidden", !inRoom);
    if (!inRoom) return;

    $("lobbyRoomCode").textContent = currentRoomCode;

    // Mode buttons
    $("btnModeRace").classList.toggle("active", onlineMode === "race");
    $("btnModeSurvival").classList.toggle("active", onlineMode === "survival");
    $("btnModeRace").disabled = !net.isHost;
    $("btnModeSurvival").disabled = !net.isHost;

    // My card
    $("pNameMe").textContent = (save.name || "Sürücü") + (net.isHost ? " 👑" : "");
    $("pCarMe").textContent = getCar(onlineCar).name + " · " + getLivery(onlineColor).name;
    $("pReadyMe").textContent = onlineReady ? "HAZIR ✓" : "BEKLİYOR";
    $("pCardMe").classList.toggle("ready", onlineReady);

    // Opponent card
    const opp = net.opponent;
    if (opp) {
      $("pCardOpp").classList.remove("waiting");
      $("pCardOpp").classList.toggle("ready", !!opp.ready);
      $("pNameOpp").textContent = (opp.name || "Rakip") + (opp.isHost ? " 👑" : "");
      $("pCarOpp").textContent = getCar(opp.car).name + " · " + getLivery(opp.color).name;
      $("pReadyOpp").textContent = opp.ready ? "HAZIR ✓" : "SEÇİM YAPIYOR";
    } else {
      $("pCardOpp").classList.add("waiting");
      $("pCardOpp").classList.remove("ready");
      $("pNameOpp").textContent = "Bekleniyor...";
      $("pCarOpp").textContent = "Linki kardeşine at";
      $("pReadyOpp").textContent = "BAĞLANMADI";
    }

    // Lobby car picker (all 4 unlocked!)
    const cPick = $("lobbyCarPicker");
    cPick.innerHTML = "";
    CARS.forEach((car) => {
      const b = document.createElement("button");
      b.className = "car-mini-btn" + (car.id === onlineCar ? " active" : "");
      b.textContent = car.name;
      b.onclick = () => {
        onlineCar = car.id;
        net.updatePresence({ car: onlineCar });
        renderLobby();
      };
      cPick.appendChild(b);
    });

    renderColorPicker("lobbyColorPicker", onlineColor, (colId) => {
      onlineColor = colId;
      save.selectedColor = colId;
      persistSave();
      net.updatePresence({ color: onlineColor });
      renderLobby();
    });

    // Ready & Start buttons
    const btnReady = $("btnToggleReady");
    btnReady.textContent = onlineReady ? "✓ Hazırsın (İptal)" : "✓ Hazırım";
    btnReady.className = "btn " + (onlineReady ? "btn-ready-on" : "btn-secondary");

    const btnStart = $("btnStartOnline");
    btnStart.classList.toggle("hidden", !net.isHost);
    btnStart.disabled = !opp;

    const hint = $("lobbyWaitHint");
    if (!opp) {
      hint.textContent = "Kardeşinin davet linkine tıklaması bekleniyor...";
    } else if (net.isHost) {
      hint.textContent = opp.ready ? "İkiniz de hazırsınız! Yarışı başlatabilirsin." : "Rakip bağlandı, istersen hemen başlatabilirsin.";
    } else {
      hint.textContent = "Oda kurucusunun yarışı başlatması bekleniyor...";
    }
  }

  function returnToOnlineLobby() {
    g.active = false;
    onlineReady = false;
    net.updatePresence({ ready: false });
    showScreen("online");
    renderLobby();
  }

  // ===================== MATCH START & RESET =====================
  function resetRunState(isOnline, seed) {
    const carId = isOnline ? onlineCar : save.selectedCar;
    const car = getCar(carId);
    const up = isOnline ? { engine: 1, tires: 1, nitro: 1, bumper: 0 } : save.upgrades;

    g.active = true;
    g.paused = false;
    g.seed = seed;
    g.rng = mulberry32(seed);
    g.countdown = isOnline ? 3.2 : 0;
    g.startTime = performance.now();
    g.elapsed = 0;

    g.xNorm = isOnline ? (net.isHost ? 0.375 : 0.625) : 0.5;
    g.vxNorm = 0;
    g.steerAngle = 0;
    g.dist = 0;
    g.speedKmh = isOnline ? 0 : 135;
    g.maxSpeedKmh = g.speedKmh;
    g.nitro = 55 + up.nitro * 8;
    g.nitroActive = false;
    g.slipstream = false;
    g.slipTimer = 0;
    g.score = 0;
    g.coins = 0;
    g.lives = isOnline ? (onlineMode === "survival" ? 3 : 99) : 3;
    g.shields = isOnline ? 0 : (car.startShield ? 1 : 0) + (up.bumper >= 1 ? 1 : 0);
    g.invuln = 0;
    g.crashedFlash = 0;
    g.nearMisses = 0;
    g.combo = 0;
    g.maxCombo = 0;
    g.comboTimer = 0;
    g.zoneIdx = 0;
    g.zoneReached = 0;
    g.finished = false;
    g.finishTime = 0;
    g.hitStop = 0;
    g.shake = 0;
    g.hornTimer = 0;
    g.hornEmote = "";

    g.roadRgb = [...ZONES[0].road];
    g.shoulderRgb = [...ZONES[0].shoulder];
    g.railRgb = [...ZONES[0].rail];
    g.lampRgb = [...ZONES[0].lamp];
    g.skyRgb = [...ZONES[0].sky];

    g.nextSpawnDist = 48;
    g.nextCoinDist = 70;
    g.nextGantryDist = 160;
    g.gantryIdx = 0;
    g.traffic = [];
    g.coinsList = [];
    g.gantries = [];
    g.particles = [];
    g.shockwaves = [];
    g.floatTexts = [];
    g.skidMarks = [];

    if (g.rainDrops.length === 0) {
      for (let i = 0; i < 65; i++) {
        g.rainDrops.push({ x: Math.random() * 600, y: Math.random() * 900, l: 14 + Math.random() * 14, s: 650 + Math.random() * 250 });
      }
    }

    // Reset opponent
    const oppInfo = net.opponent;
    g.opp = {
      active: isOnline && !!oppInfo,
      name: oppInfo?.name || "Rakip",
      car: oppInfo?.car || "r34",
      color: oppInfo?.color || "blue",
      xNorm: net.isHost ? 0.625 : 0.375,
      targetXNorm: net.isHost ? 0.625 : 0.375,
      dist: 0,
      targetDist: 0,
      speedKmh: 0,
      nitroActive: false,
      score: 0,
      lives: onlineMode === "survival" ? 3 : 99,
      crashed: false,
      finished: false,
      finishTime: 0,
      maxSpeedKmh: 0,
      nearMisses: 0,
      hornTimer: 0,
      hornEmote: "",
    };
    g.lastNetSend = 0;
    g.waitResultTimer = 0;

    // HUD setup
    $("btnHorn").classList.toggle("hidden", !isOnline);
    $("raceBar").classList.toggle("hidden", !isOnline || onlineMode !== "race");
    $("hudOppDelta").classList.add("hidden");
    $("hudCombo").classList.add("hidden");
    $("hudSlipstream").classList.add("hidden");
    $("steerHint").classList.remove("hidden");
    setTimeout(() => $("steerHint").classList.add("hidden"), 4500);
  }

  function startSolo() {
    gameType = "solo";
    resetRunState(false, Math.floor(Math.random() * 999999) + 1);
    showScreen("playing");
    audio.startEngine();
  }

  function startOnlineMatch(seed) {
    gameType = "online";
    resetRunState(true, seed);
    showScreen("playing");
    countdownOverlay.classList.remove("hidden");
    countdownText.textContent = "3";
    audio.playCountdown(false);
    audio.startEngine();
  }

  // ===================== TRAFFIC & WORLD SPAWNING =====================
  function getZoneForDist(distM) {
    let idx = 0;
    for (let i = 0; i < ZONES.length; i++) {
      const thresh = gameType === "online" ? ZONES[i].onlineDist : ZONES[i].soloDist;
      if (distM >= thresh) idx = i;
    }
    return idx;
  }

  function spawnTrafficAt(spawnDistM) {
    const r = g.rng;
    const lane = Math.floor(r() * LANE_COUNT);
    // Avoid blocking all 4 lanes at the same distance band
    const nearCars = g.traffic.filter((t) => Math.abs(t.dist - spawnDistM) < 28);
    const usedLanes = new Set(nearCars.map((t) => t.lane));
    if (usedLanes.size >= LANE_COUNT - 1) return;
    let chosenLane = lane;
    if (usedLanes.has(chosenLane)) {
      const free = [0, 1, 2, 3].filter((l) => !usedLanes.has(l));
      chosenLane = free[Math.floor(r() * free.length)];
    }

    const roll = r();
    let type = "sedan";
    let w = 40, h = 76, spd = 92 + r() * 34;
    let color = ["#94a3b8", "#334155", "#dc2626", "#1d4ed8", "#15803d", "#7c3aed", "#e2e8f0"][Math.floor(r() * 7)];

    if (roll < 0.22) {
      type = "taxi";
      w = 40; h = 76; spd = 100 + r() * 30; color = "#facc15";
    } else if (roll < 0.37) {
      type = "dolmus";
      w = 44; h = 92; spd = 85 + r() * 22; color = "#f8fafc";
    } else if (roll < 0.50) {
      type = "tir";
      w = 48; h = 138; spd = 72 + r() * 18; color = "#e2e8f0";
    } else if (roll < 0.58) {
      type = "police";
      w = 41; h = 78; spd = 115 + r() * 25; color = "#ffffff";
    }

    // Some traffic cars plan a turn-signaled lane change!
    const willChange = type !== "tir" && r() < 0.34;
    let targetLane = chosenLane;
    if (willChange) {
      const dirs = [];
      if (chosenLane > 0) dirs.push(chosenLane - 1);
      if (chosenLane < LANE_COUNT - 1) dirs.push(chosenLane + 1);
      targetLane = dirs[Math.floor(r() * dirs.length)];
    }

    g.traffic.push({
      type,
      lane: chosenLane,
      xNorm: (chosenLane + 0.5) / LANE_COUNT,
      targetLane,
      signalState: willChange ? "armed" : "none", // armed -> blinking -> moving -> done
      signalTimer: 0,
      triggerDistDelta: 24 + r() * 14, // starts blinking when player is this far behind
      dist: spawnDistM,
      speedKmh: spd,
      w,
      h,
      color,
      passed: false,
      nearMissed: false,
    });
  }

  function spawnCoinLine(spawnDistM) {
    if (gameType === "online") return;
    const lane = Math.floor(g.rng() * LANE_COUNT);
    const count = 3 + Math.floor(g.rng() * 3);
    for (let i = 0; i < count; i++) {
      g.coinsList.push({
        xNorm: (lane + 0.5) / LANE_COUNT,
        dist: spawnDistM + i * 7.5,
        taken: false,
      });
    }
  }

  function addFloatText(text, x, y, color, big = false) {
    g.floatTexts.push({ text, x, y, color, life: 1.0, maxLife: 1.0, big });
  }

  function addShockwave(x, y, color, maxR = 72) {
    g.shockwaves.push({ x, y, r: 10, maxR, color, life: 1.0 });
  }

  function addSparks(x, y, color, count = 14) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 70 + Math.random() * 210;
      g.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.4 + Math.random() * 0.35,
        maxLife: 0.75,
        size: 2.5 + Math.random() * 2.5,
        color,
      });
    }
  }

  // ===================== UPDATE LOOP =====================
  let lastFrame = performance.now();
  let lastCountdownStep = 4;

  function update(dt) {
    if (screenMode !== "playing" || !g.active) {
      // Gentle attract scrolling behind menu/lobby
      g.dist += dt * 26;
      return;
    }

    if (g.hitStop > 0) {
      g.hitStop -= dt;
      return;
    }

    // Online countdown phase
    if (g.countdown > 0) {
      g.countdown -= dt;
      const step = Math.ceil(g.countdown);
      if (step !== lastCountdownStep) {
        lastCountdownStep = step;
        if (step >= 1 && step <= 3) {
          countdownText.textContent = String(step);
          audio.playCountdown(false);
        } else if (step <= 0) {
          countdownText.textContent = "BAŞLA!";
          audio.playCountdown(true);
          setTimeout(() => countdownOverlay.classList.add("hidden"), 550);
          g.speedKmh = 125;
        }
      }
      if (g.countdown > 0) return;
    }

    g.elapsed += dt;
    const car = getCar(gameType === "online" ? onlineCar : save.selectedCar);
    const up = gameType === "online" ? { engine: 1, tires: 1, nitro: 1, bumper: 0 } : save.upgrades;

    // Speed & Nitro
    const wantsNitro = (keys.nitro || nitroBtnHeld) && g.nitro > 4 && !g.finished;
    g.nitroActive = wantsNitro;
    if (g.nitroActive) {
      g.nitro = Math.max(0, g.nitro - dt * (26 / (1 + car.nitroBonus + up.nitro * 0.1)));
    } else {
      const rechargeRate = (g.slipstream ? 16 : 6.5) * (1 + up.nitro * 0.12);
      g.nitro = Math.min(100, g.nitro + dt * rechargeRate);
    }

    const baseMax = (225 + Math.min(g.dist * 0.018, 45)) * (1 + car.speedBonus + up.engine * 0.04);
    const targetSpeed = g.finished
      ? 90
      : baseMax * (g.nitroActive ? 1.34 : 1.0) * (g.slipstream ? 1.12 : 1.0);

    const accel = g.nitroActive ? 190 : 88;
    if (g.speedKmh < targetSpeed) {
      g.speedKmh = Math.min(targetSpeed, g.speedKmh + accel * dt);
    } else {
      g.speedKmh = Math.max(targetSpeed, g.speedKmh - 135 * dt);
    }
    if (g.speedKmh > g.maxSpeedKmh) g.maxSpeedKmh = g.speedKmh;

    // Advance distance (meters)
    const metersPerSec = g.speedKmh / 3.6;
    g.dist += metersPerSec * dt;

    // Steering
    const agility = 1.65 * (1 + car.agilityBonus + up.tires * 0.08);
    let steerInput = 0;
    if (keys.left) steerInput -= 1;
    if (keys.right) steerInput += 1;

    if (steerInput !== 0) {
      g.vxNorm += steerInput * agility * 7.5 * dt;
    } else {
      g.vxNorm *= Math.pow(0.0005, dt);
    }
    g.vxNorm = Math.max(-agility, Math.min(agility, g.vxNorm));
    g.xNorm += g.vxNorm * dt;
    const margin = (car.w * 0.55) / roadW;
    if (g.xNorm < margin) { g.xNorm = margin; g.vxNorm = 0; }
    if (g.xNorm > 1 - margin) { g.xNorm = 1 - margin; g.vxNorm = 0; }

    g.steerAngle = g.steerAngle * 0.8 + (g.vxNorm * 0.16) * 0.2;
    if (Math.abs(g.vxNorm) > 1.15 && g.speedKmh > 190) {
      audio.playScreech();
      const px = roadX + g.xNorm * roadW;
      const py = viewH * 0.77;
      g.skidMarks.push({ x: px - 12, y: py + 24, life: 0.45 });
      g.skidMarks.push({ x: px + 12, y: py + 24, life: 0.45 });
    }

    // Score
    if (!g.finished) {
      g.score += metersPerSec * dt * (g.nitroActive ? 2.4 : 1.5) * (1 + g.combo * 0.15);
    }

    // Zone progression & smooth color transition
    const nextZ = getZoneForDist(g.dist);
    if (nextZ !== g.zoneIdx) {
      g.zoneIdx = nextZ;
      if (nextZ > g.zoneReached) g.zoneReached = nextZ;
      addFloatText(ZONES[nextZ].name.toUpperCase(), viewW * 0.5, viewH * 0.34, "rgb(" + ZONES[nextZ].rail.join(",") + ")", true);
    }
    const zTarget = ZONES[g.zoneIdx];
    const blend = Math.min(1, dt * 1.8);
    for (let i = 0; i < 3; i++) {
      g.roadRgb[i] += (zTarget.road[i] - g.roadRgb[i]) * blend;
      g.shoulderRgb[i] += (zTarget.shoulder[i] - g.shoulderRgb[i]) * blend;
      g.railRgb[i] += (zTarget.rail[i] - g.railRgb[i]) * blend;
      g.lampRgb[i] += (zTarget.lamp[i] - g.lampRgb[i]) * blend;
      g.skyRgb[i] += (zTarget.sky[i] - g.skyRgb[i]) * blend;
    }

    // Timers
    if (g.invuln > 0) g.invuln = Math.max(0, g.invuln - dt);
    if (g.crashedFlash > 0) g.crashedFlash = Math.max(0, g.crashedFlash - dt);
    if (g.shake > 0) g.shake = Math.max(0, g.shake - dt * 28);
    if (g.hornTimer > 0) g.hornTimer = Math.max(0, g.hornTimer - dt);
    if (g.opp.hornTimer > 0) g.opp.hornTimer = Math.max(0, g.opp.hornTimer - dt);
    if (g.comboTimer > 0) {
      g.comboTimer -= dt;
      if (g.comboTimer <= 0) g.combo = 0;
    }

    // Deterministic distance-based spawning (so both brothers see the exact same highway!)
    const lookAhead = 105;
    while (g.nextSpawnDist < g.dist + lookAhead) {
      spawnTrafficAt(g.nextSpawnDist);
      const spacing = Math.max(21, 36 - Math.min(g.dist * 0.004, 14));
      g.nextSpawnDist += spacing * (0.78 + g.rng() * 0.55);
    }
    while (g.nextCoinDist < g.dist + lookAhead) {
      spawnCoinLine(g.nextCoinDist);
      g.nextCoinDist += 75 + g.rng() * 55;
    }
    while (g.nextGantryDist < g.dist + lookAhead) {
      const sign = GANTRY_SIGNS[g.gantryIdx % GANTRY_SIGNS.length];
      g.gantries.push({ dist: g.nextGantryDist, sign });
      g.gantryIdx++;
      g.nextGantryDist += 260;
    }

    // Player screen rect
    const playerY = viewH * 0.77;
    const playerX = roadX + g.xNorm * roadW;

    // Update traffic, slipstream, makas, collisions
    let draftingNow = false;
    for (let i = g.traffic.length - 1; i >= 0; i--) {
      const t = g.traffic[i];
      t.dist += (t.speedKmh / 3.6) * dt;
      const dDelta = t.dist - g.dist; // positive = ahead of player

      // Turn signal -> lane change logic
      if (t.signalState === "armed" && dDelta < t.triggerDistDelta && dDelta > 6) {
        // Verify target lane is clear
        const blocked = g.traffic.some((o) => o !== t && o.lane === t.targetLane && Math.abs(o.dist - t.dist) < 20);
        if (!blocked) {
          t.signalState = "blinking";
          t.signalTimer = 1.05; // 1.05s clear amber blink BEFORE moving
        } else {
          t.signalState = "done";
        }
      } else if (t.signalState === "blinking") {
        t.signalTimer -= dt;
        if (t.signalTimer <= 0) {
          t.signalState = "moving";
          t.lane = t.targetLane;
        }
      } else if (t.signalState === "moving") {
        const targetX = (t.targetLane + 0.5) / LANE_COUNT;
        const diff = targetX - t.xNorm;
        const step = Math.sign(diff) * Math.min(Math.abs(diff), dt * 0.42);
        t.xNorm += step;
        if (Math.abs(targetX - t.xNorm) < 0.004) {
          t.xNorm = targetX;
          t.signalState = "done";
        }
      }

      const tx = roadX + t.xNorm * roadW;
      const ty = playerY - dDelta * PX_PER_METER;

      // Slipstream check behind traffic
      if (dDelta > 4.5 && dDelta < 18 && Math.abs(tx - playerX) < (car.w + t.w) * 0.45) {
        draftingNow = true;
      }

      // Collision check (tight fair hitbox)
      const hitX = Math.abs(tx - playerX) < (car.w + t.w) * 0.39;
      const hitY = Math.abs(ty - playerY) < (car.h + t.h) * 0.41;
      if (hitX && hitY && g.invuln <= 0 && !g.finished) {
        handleCrash(playerX, playerY);
        t.dist -= 8; // push away slightly
      }

      // Makas (Near-miss) check when passing closely
      if (!t.nearMissed && dDelta < 0.5 && dDelta > -8 && !hitX) {
        const gapX = Math.abs(tx - playerX) - (car.w + t.w) * 0.5;
        if (gapX < 34) {
          t.nearMissed = true;
          g.nearMisses++;
          g.combo++;
          if (g.combo > g.maxCombo) g.maxCombo = g.combo;
          g.comboTimer = 3.2;
          const superMakas = gapX < 13;
          const pts = (superMakas ? 220 : 120) * g.combo;
          g.score += pts;
          g.nitro = Math.min(100, g.nitro + (superMakas ? 14 : 9));
          audio.playMakas(g.combo);
          vibrate(superMakas ? [25, 20, 30] : 20);
          addShockwave(playerX, playerY, superMakas ? "#f97316" : "#38bdf8", superMakas ? 82 : 58);
          addSparks((playerX + tx) * 0.5, playerY - 10, superMakas ? "#fb923c" : "#38bdf8", 10);
          addFloatText(
            (superMakas ? "SÜPER MAKAS! " : "MAKAS! ") + "×" + g.combo + " +" + pts,
            playerX,
            playerY - 56,
            superMakas ? "#fb923c" : "#38bdf8",
            superMakas
          );
          if (superMakas && g.combo >= 3) {
            g.hitStop = 0.03;
            g.shake = 5;
          }
        }
      }

      // Despawn far behind
      if (dDelta < -32) {
        g.traffic.splice(i, 1);
      }
    }

    // Opponent interpolation & slipstream behind opponent
    if (gameType === "online" && g.opp.active) {
      const lerpF = Math.min(1, dt * 11);
      g.opp.xNorm += (g.opp.targetXNorm - g.opp.xNorm) * lerpF;
      g.opp.dist += (g.opp.targetDist - g.opp.dist) * lerpF;
      const oppDelta = g.opp.dist - g.dist;
      const oppX = roadX + g.opp.xNorm * roadW;
      if (oppDelta > 4.5 && oppDelta < 20 && Math.abs(oppX - playerX) < car.w * 0.95) {
        draftingNow = true;
      }
    }

    if (draftingNow && !g.finished) {
      g.slipTimer += dt;
      if (g.slipTimer > 0.25 && !g.slipstream) {
        g.slipstream = true;
        addFloatText("RÜZGAR TÜNELİ!", playerX, playerY - 72, "#38bdf8", false);
      }
    } else {
      g.slipTimer = 0;
      g.slipstream = false;
    }

    // Coins (Solo)
    for (let i = g.coinsList.length - 1; i >= 0; i--) {
      const c = g.coinsList[i];
      const dDelta = c.dist - g.dist;
      if (!c.taken) {
        const cx = roadX + c.xNorm * roadW;
        const cy = playerY - dDelta * PX_PER_METER;
        if (Math.abs(cx - playerX) < 34 && Math.abs(cy - playerY) < 48) {
          c.taken = true;
          g.coins++;
          g.score += 50;
          audio.playCoin();
          addSparks(cx, cy, "#facc15", 6);
        }
      }
      if (dDelta < -20 || c.taken) g.coinsList.splice(i, 1);
    }

    // Gantries cleanup
    for (let i = g.gantries.length - 1; i >= 0; i--) {
      if (g.gantries[i].dist - g.dist < -25) g.gantries.splice(i, 1);
    }

    // Particles, shockwaves, floatTexts, skidMarks
    for (let i = g.particles.length - 1; i >= 0; i--) {
      const p = g.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) g.particles.splice(i, 1);
    }
    for (let i = g.shockwaves.length - 1; i >= 0; i--) {
      const s = g.shockwaves[i];
      s.life -= dt * 2.6;
      s.r = s.maxR * (1 - Math.max(0, s.life));
      if (s.life <= 0) g.shockwaves.splice(i, 1);
    }
    for (let i = g.floatTexts.length - 1; i >= 0; i--) {
      const f = g.floatTexts[i];
      f.y -= dt * 52;
      f.life -= dt * 1.15;
      if (f.life <= 0) g.floatTexts.splice(i, 1);
    }
    for (let i = g.skidMarks.length - 1; i >= 0; i--) {
      const sk = g.skidMarks[i];
      sk.y += metersPerSec * PX_PER_METER * dt;
      sk.life -= dt;
      if (sk.life <= 0) g.skidMarks.splice(i, 1);
    }

    // Rain update
    if (ZONES[g.zoneIdx].type === "bridge") {
      for (const rd of g.rainDrops) {
        rd.x -= dt * 110;
        rd.y += dt * rd.s;
        if (rd.y > viewH) { rd.y = -20; rd.x = Math.random() * (viewW + 140); }
        if (rd.x < -30) rd.x = viewW + 30;
      }
    }

    // Check 3 KM Race Finish in Online mode
    if (gameType === "online" && onlineMode === "race" && !g.finished && g.dist >= RACE_DIST_M) {
      g.finished = true;
      g.finishTime = g.elapsed;
      audio.playFinish(true);
      vibrate([40, 30, 80]);
      net.sendEvent("FINISH", {
        finishTime: g.finishTime,
        dist: g.dist,
        score: Math.round(g.score),
        maxSpeedKmh: Math.round(g.maxSpeedKmh),
        nearMisses: g.nearMisses,
        lives: g.lives,
      });
      checkOnlineMatchEnd();
    }

    // Broadcast online state ~18 Hz
    const now = performance.now();
    if (gameType === "online" && now - g.lastNetSend > 55) {
      g.lastNetSend = now;
      net.sendState({
        x: Math.round(g.xNorm * 1000) / 1000,
        d: Math.round(g.dist * 10) / 10,
        s: Math.round(g.speedKmh),
        n: g.nitroActive ? 1 : 0,
        sc: Math.round(g.score),
        l: g.lives,
        c: g.invuln > 0 ? 1 : 0,
        fin: g.finished ? 1 : 0,
        ft: Math.round(g.finishTime * 100) / 100,
        ms: Math.round(g.maxSpeedKmh),
        nm: g.nearMisses,
        car: onlineCar,
        col: onlineColor,
      });
    }

    // If finished in online race and waiting for opponent, auto-finish after 8s
    if (gameType === "online" && g.finished && !g.opp.finished) {
      g.waitResultTimer += dt;
      if (g.waitResultTimer > 8) {
        finishOnlineShowResult();
      }
    }

    audio.updateEngine(g.speedKmh, g.nitroActive, g.slipstream);
    updateHud();
  }

  function handleCrash(px, py) {
    g.combo = 0;
    g.shake = 14;
    g.crashedFlash = 0.35;
    addSparks(px, py, "#ef4444", 22);
    addShockwave(px, py, "#ef4444", 90);
    vibrate([60, 40, 80]);

    if (g.shields > 0) {
      g.shields--;
      g.invuln = 1.6;
      g.speedKmh = Math.max(115, g.speedKmh * 0.72);
      audio.playCrash(true);
      addFloatText("KALKAN KORUDU!", px, py - 50, "#38bdf8", true);
      return;
    }

    audio.playCrash(false);

    if (gameType === "online" && onlineMode === "race") {
      // In 3 KM Kapışma, crashes cause speed drop + 1.4s blink (NO instant death!)
      g.invuln = 1.45;
      g.speedKmh = Math.max(85, g.speedKmh * 0.52);
      addFloatText("ÇARPTIN! HIZ DÜŞTÜ", px, py - 50, "#f87171", true);
      return;
    }

    // Survival or Solo
    g.lives--;
    g.invuln = 1.65;
    g.speedKmh = Math.max(95, g.speedKmh * 0.58);
    addFloatText("CAN KALDI: " + Math.max(0, g.lives), px, py - 50, "#f87171", true);

    if (g.lives <= 0) {
      if (gameType === "solo") {
        finishSolo();
      } else {
        g.finished = true;
        g.finishTime = g.elapsed;
        net.sendEvent("FINISH", {
          finishTime: g.finishTime,
          dist: g.dist,
          score: Math.round(g.score),
          maxSpeedKmh: Math.round(g.maxSpeedKmh),
          nearMisses: g.nearMisses,
          lives: 0,
        });
        checkOnlineMatchEnd();
      }
    }
  }

  function checkOnlineMatchEnd() {
    if (gameType !== "online" || screenMode !== "playing") return;
    if (onlineMode === "race") {
      // End as soon as both finish OR someone finishes and 3s grace / immediate if both done
      if (g.finished && g.opp.finished) {
        finishOnlineShowResult();
      } else if (g.finished) {
        showToast("Bitiş çizgisini geçtin! Rakip bekleniyor...", 2500);
      } else if (g.opp.finished) {
        showToast(g.opp.name + " bitişi geçti! Son sprint!", 2500);
      }
    } else {
      // Survival: ends when both out of lives
      if (g.finished && g.opp.finished) {
        finishOnlineShowResult();
      } else if (g.finished) {
        showToast("Elendin! Rakibin sürüşü bekleniyor...", 2500);
      } else if (g.opp.finished) {
        showToast(g.opp.name + " elendi! Sen kazandın!", 2500);
        g.finished = true;
        g.finishTime = g.elapsed;
        finishOnlineShowResult();
      }
    }
  }

  function finishSolo() {
    g.active = false;
    audio.playFinish(false);
    const run = {
      score: Math.round(g.score),
      dist: Math.round(g.dist),
      maxSpeed: Math.round(g.maxSpeedKmh),
      nearMisses: g.nearMisses,
      maxCombo: g.maxCombo,
      coins: g.coins,
      zoneReached: g.zoneReached,
    };

    const distBonusCoins = Math.floor(run.dist / 80);
    let totalCoins = run.coins + distBonusCoins;
    const newlyDone = [];
    MISSIONS.forEach((m) => {
      if (!save.completedMissions.includes(m.id) && m.check(run)) {
        save.completedMissions.push(m.id);
        totalCoins += m.reward;
        newlyDone.push(m);
      }
    });

    save.coins += totalCoins;
    if (run.score > save.bestScore) save.bestScore = run.score;
    if (run.dist > save.bestDist) save.bestDist = run.dist;
    persistSave();

    $("resultBadge").textContent = "TEK KİŞİLİK SÜRÜŞ";
    $("resultTitle").textContent = run.score >= save.bestScore ? "🏆 YENİ REKOR!" : "SÜRÜŞ TAMAMLANDI";
    $("resultSubtitle").textContent = getCar(save.selectedCar).name + " · " + ZONES[run.zoneReached].name;

    $("soloResultGrid").classList.remove("hidden");
    $("onlineResultGrid").classList.add("hidden");
    $("resScore").textContent = run.score.toLocaleString("tr-TR");
    $("resDist").textContent = run.dist.toLocaleString("tr-TR") + " m";
    $("resMaxSpd").textContent = run.maxSpeed + " km/s";
    $("resMakas").textContent = String(run.nearMisses);
    $("resZone").textContent = ZONES[run.zoneReached].name;
    $("resCoins").textContent = "+" + totalCoins;

    const mBox = $("resMissionsBox");
    if (newlyDone.length > 0) {
      mBox.innerHTML = "<strong>Tamamlanan Görevler:</strong><br>" + newlyDone.map((m) => "✅ " + m.label + " (+" + m.reward + " 🪙)").join("<br>");
      mBox.classList.remove("hidden");
    } else {
      mBox.classList.add("hidden");
    }

    $("btnResultPrimary").textContent = "🔁 Tekrar Sür";
    $("btnResultSecondary").textContent = "🔧 Garaj";
    $("btnResultSecondary").classList.remove("hidden");
    showScreen("result");
  }

  function finishOnlineShowResult() {
    g.active = false;
    let meWon = false;
    let tie = false;
    if (onlineMode === "race") {
      const myT = g.finished ? g.finishTime : 9999;
      const oppT = g.opp.finished ? g.opp.finishTime : 9999;
      if (Math.abs(myT - oppT) < 0.05) tie = true;
      else meWon = myT < oppT;
    } else {
      if (g.lives !== g.opp.lives) meWon = g.lives > g.opp.lives;
      else if (Math.round(g.score) === Math.round(g.opp.score)) tie = true;
      else meWon = g.score > g.opp.score;
    }

    audio.playFinish(meWon);

    // Give small coin reward for playing online
    save.coins += meWon ? 120 : 60;
    persistSave();

    $("resultBadge").textContent = onlineMode === "race" ? "3 KM KAPIŞMA SONUCU" : "HAYATTA KALMA DÜELLOSU";
    $("resultTitle").textContent = tie ? "🤝 BERABERE!" : meWon ? "🏆 KAZANDIN!" : "🥈 " + (g.opp.name || "RAKİP") + " KAZANDI!";
    $("resultSubtitle").textContent = meWon ? "+120 altın kazandın · Harika kapışma!" : "+60 altın kazandın · Rövanşa hazır mısın?";

    $("soloResultGrid").classList.add("hidden");
    $("resMissionsBox").classList.add("hidden");
    $("onlineResultGrid").classList.remove("hidden");

    $("podMe").classList.toggle("winner", meWon && !tie);
    $("podOpp").classList.toggle("winner", !meWon && !tie);

    $("podNameMe").textContent = (save.name || "Sen") + (meWon && !tie ? " 🏆" : "");
    $("podCarMe").textContent = getCar(onlineCar).name;
    $("podMainMe").textContent = onlineMode === "race"
      ? (g.finished ? g.finishTime.toFixed(2) + " sn" : Math.round(g.dist) + " m")
      : Math.round(g.dist) + " m";
    $("podSpdMe").textContent = Math.round(g.maxSpeedKmh) + " km/s";
    $("podMakasMe").textContent = String(g.nearMisses);
    $("podScoreMe").textContent = Math.round(g.score).toLocaleString("tr-TR");

    $("podNameOpp").textContent = (g.opp.name || "Rakip") + (!meWon && !tie ? " 🏆" : "");
    $("podCarOpp").textContent = getCar(g.opp.car).name;
    $("podMainOpp").textContent = onlineMode === "race"
      ? (g.opp.finished ? g.opp.finishTime.toFixed(2) + " sn" : Math.round(g.opp.dist) + " m")
      : Math.round(g.opp.dist) + " m";
    $("podSpdOpp").textContent = Math.round(g.opp.maxSpeedKmh) + " km/s";
    $("podMakasOpp").textContent = String(g.opp.nearMisses);
    $("podScoreOpp").textContent = Math.round(g.opp.score).toLocaleString("tr-TR");

    $("btnResultPrimary").textContent = "🔁 Tekrar Kapış (Aynı Oda)";
    $("btnResultSecondary").classList.add("hidden");
    showScreen("result");
  }

  // ===================== HUD UPDATE =====================
  function updateHud() {
    $("hudSpeed").textContent = String(Math.round(g.speedKmh));
    $("hudZone").textContent = ZONES[g.zoneIdx].name.toUpperCase();
    $("hudScore").textContent = Math.round(g.score).toLocaleString("tr-TR");

    if (gameType === "online" && onlineMode === "race") {
      $("hudDistLabel").textContent = "FİNİŞ";
      $("hudDist").textContent = Math.min(RACE_DIST_M, Math.round(g.dist)) + " / 3000m";
      const myPct = Math.min(100, (g.dist / RACE_DIST_M) * 100);
      const oppPct = Math.min(100, (g.opp.dist / RACE_DIST_M) * 100);
      $("raceMarkerMe").style.bottom = "calc(" + myPct + "% - 4px)";
      $("raceMarkerOpp").style.bottom = "calc(" + oppPct + "% - 4px)";
    } else {
      $("hudDistLabel").textContent = "MESAFE";
      $("hudDist").textContent = Math.round(g.dist).toLocaleString("tr-TR") + " m";
    }

    // Lives / Shields
    const livesEl = $("hudLives");
    if (gameType === "online" && onlineMode === "race") {
      livesEl.textContent = "🏁";
    } else {
      livesEl.textContent = "❤️".repeat(Math.max(0, g.lives)) + "🛡️".repeat(Math.max(0, g.shields));
    }

    // Combo & Slipstream
    const cEl = $("hudCombo");
    if (g.combo >= 2) {
      cEl.textContent = "×" + g.combo + " MAKAS KOMBOSU";
      cEl.classList.remove("hidden");
    } else {
      cEl.classList.add("hidden");
    }
    $("hudSlipstream").classList.toggle("hidden", !g.slipstream);

    // Nitro fill
    $("nitroFill").style.height = Math.round(g.nitro) + "%";
    $("btnNitro").classList.toggle("firing", g.nitroActive);

    // Off-screen opponent delta badge
    const oppBadge = $("hudOppDelta");
    if (gameType === "online" && g.opp.active) {
      const diffM = Math.round(g.opp.dist - g.dist);
      if (Math.abs(diffM) > 28) {
        oppBadge.classList.remove("hidden");
        const oppLabel = (g.opp.name || "RAKİP").toUpperCase();
        if (diffM > 0) {
          oppBadge.textContent = oppLabel + " +" + diffM + "m ÖNDE ▲";
          oppBadge.classList.remove("behind");
        } else {
          oppBadge.textContent = oppLabel + " " + diffM + "m GERİDE ▼";
          oppBadge.classList.add("behind");
        }
      } else {
        oppBadge.classList.add("hidden");
      }
    } else {
      oppBadge.classList.add("hidden");
    }
  }

  // ===================== CRISP ZERO-BLUR RENDERING =====================
  function rgb(arr, alpha = 1) {
    const r = Math.round(arr[0]), gr = Math.round(arr[1]), b = Math.round(arr[2]);
    return alpha < 1 ? "rgba(" + r + "," + gr + "," + b + "," + alpha + ")" : "rgb(" + r + "," + gr + "," + b + ")";
  }

  function rrect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function drawBackgroundAndRoad() {
    const zType = ZONES[g.zoneIdx].type;
    const scrollPx = g.dist * PX_PER_METER;

    // Sky / outer shoulder fill
    ctx.fillStyle = rgb(g.shoulderRgb);
    ctx.fillRect(0, 0, viewW, viewH);

    // Dawn warm horizon band in Şafak Virajı
    if (zType === "dawn") {
      const grad = ctx.createLinearGradient(0, 0, 0, viewH * 0.45);
      grad.addColorStop(0, "#431407");
      grad.addColorStop(0.55, "#7c2d12");
      grad.addColorStop(1, rgb(g.shoulderRgb));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, viewW, viewH * 0.45);
    }

    // Side city skyline / bridge cables / tunnel walls
    drawSideScenery(zType, scrollPx);

    // Main asphalt
    ctx.fillStyle = rgb(g.roadRgb);
    ctx.fillRect(roadX, 0, roadW, viewH);

    // Crisp subtle tire-track polish lanes
    ctx.fillStyle = "rgba(255,255,255,0.025)";
    for (let i = 0; i < LANE_COUNT; i++) {
      ctx.fillRect(roadX + i * laneW + laneW * 0.22, 0, laneW * 0.56, viewH);
    }

    // Rain road reflections (crisp vertical highlights, ZERO blur)
    if (zType === "bridge") {
      ctx.fillStyle = "rgba(103,232,249,0.07)";
      const reflOff = scrollPx % 140;
      for (let y = -140 + reflOff; y < viewH; y += 140) {
        ctx.fillRect(roadX + 18, y, 16, 65);
        ctx.fillRect(roadX + roadW - 34, y + 40, 16, 65);
      }
    }

    // Red-white rumble strips on both borders
    const rumbleH = 26;
    const rumbleOff = scrollPx % (rumbleH * 2);
    for (let y = -rumbleH * 2 + rumbleOff; y < viewH + rumbleH; y += rumbleH) {
      const isRed = Math.floor((y - rumbleOff) / rumbleH) % 2 === 0;
      ctx.fillStyle = isRed ? "#dc2626" : "#f8fafc";
      ctx.fillRect(roadX - 9, y, 9, rumbleH);
      ctx.fillRect(roadX + roadW, y, 9, rumbleH);
    }

    // Crisp neon side guardrails
    ctx.fillStyle = rgb(g.railRgb);
    ctx.fillRect(roadX - 12, 0, 3, viewH);
    ctx.fillRect(roadX + roadW + 9, 0, 3, viewH);

    // Dashed lane markings + cat's-eye road studs
    const dashStep = 76;
    const dashOff = scrollPx % dashStep;
    for (let i = 1; i < LANE_COUNT; i++) {
      const lx = roadX + i * laneW;
      ctx.fillStyle = "rgba(248,250,252,0.52)";
      for (let y = -dashStep + dashOff; y < viewH + dashStep; y += dashStep) {
        ctx.fillRect(lx - 2, y, 4, 34);
        // Cat's eye stud
        ctx.fillStyle = zType === "tunnel" ? "#e879f9" : "#38bdf8";
        ctx.fillRect(lx - 3, y + 48, 6, 6);
        ctx.fillStyle = "rgba(248,250,252,0.52)";
      }
    }

    // 3 KM Checkered Finish Line in Online Race mode
    if (gameType === "online" && onlineMode === "race") {
      const finishDelta = RACE_DIST_M - g.dist;
      const fy = viewH * 0.77 - finishDelta * PX_PER_METER;
      if (fy > -60 && fy < viewH + 60) {
        const sq = 16;
        const cols = Math.ceil(roadW / sq);
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < cols; c++) {
            ctx.fillStyle = (r + c) % 2 === 0 ? "#ffffff" : "#090d16";
            ctx.fillRect(roadX + c * sq, fy + r * sq, sq, sq);
          }
        }
        ctx.fillStyle = "#facc15";
        ctx.font = "900 14px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("🏁 3 KM FİNİŞ 🏁", roadX + roadW * 0.5, fy - 8);
      }
    }

    // Skid marks
    for (const sk of g.skidMarks) {
      ctx.fillStyle = "rgba(0,0,0," + (sk.life * 0.7).toFixed(2) + ")";
      ctx.fillRect(sk.x, sk.y, 4, 18);
    }
  }

  function drawSideScenery(zType, scrollPx) {
    const leftW = roadX - 14;
    const rightX = roadX + roadW + 14;
    const rightW = viewW - rightX;

    // Roadside streetlight poles + crisp light pools
    const poleStep = 210;
    const poleOff = scrollPx % poleStep;
    for (let y = -poleStep + poleOff; y < viewH + poleStep; y += poleStep) {
      // Left lamp
      ctx.fillStyle = "#475569";
      ctx.fillRect(roadX - 24, y - 2, 14, 4);
      ctx.fillStyle = rgb(g.lampRgb);
      ctx.fillRect(roadX - 14, y - 3, 6, 6);
      // Right lamp
      ctx.fillStyle = "#475569";
      ctx.fillRect(roadX + roadW + 10, y - 2, 14, 4);
      ctx.fillStyle = rgb(g.lampRgb);
      ctx.fillRect(roadX + roadW + 8, y - 3, 6, 6);

      // Crisp geometric light cone on asphalt edge (zero blur)
      ctx.fillStyle = rgb(g.lampRgb, 0.08);
      ctx.beginPath();
      ctx.moveTo(roadX, y - 8);
      ctx.lineTo(roadX + 54, y - 34);
      ctx.lineTo(roadX + 54, y + 34);
      ctx.lineTo(roadX, y + 8);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(roadX + roadW, y - 8);
      ctx.lineTo(roadX + roadW - 54, y - 34);
      ctx.lineTo(roadX + roadW - 54, y + 34);
      ctx.lineTo(roadX + roadW, y + 8);
      ctx.closePath();
      ctx.fill();
    }

    if (leftW > 14) {
      if (zType === "bridge") {
        // 15 Temmuz Şehitler Köprüsü suspension cables & towers on margins
        const towerStep = 420;
        const tOff = (scrollPx * 0.55) % towerStep;
        for (let y = -towerStep + tOff; y < viewH + towerStep; y += towerStep) {
          ctx.fillStyle = "#1e293b";
          ctx.fillRect(roadX - 38, y - 16, 20, 32);
          ctx.fillRect(roadX + roadW + 18, y - 16, 20, 32);
          ctx.strokeStyle = "#38bdf8";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(roadX - 28, y);
          ctx.lineTo(roadX - 28, y + towerStep);
          ctx.moveTo(roadX + roadW + 28, y);
          ctx.lineTo(roadX + roadW + 28, y + towerStep);
          ctx.stroke();
        }
      } else {
        // City skyline buildings with lit windows (parallax)
        const bStep = 130;
        const bOff = (scrollPx * 0.45) % bStep;
        let idx = Math.floor((scrollPx * 0.45) / bStep);
        for (let y = -bStep + bOff; y < viewH + bStep; y += bStep) {
          const bw = Math.min(leftW - 10, 36 + ((idx * 37) % 38));
          const bh = 74 + ((idx * 23) % 34);
          ctx.fillStyle = zType === "dawn" ? "#2e1624" : "#0b1220";
          ctx.fillRect(roadX - 18 - bw, y, bw, bh);
          ctx.fillRect(rightX + 4, y + 20, Math.min(rightW - 10, bw), bh);
          // Crisp lit windows
          ctx.fillStyle = zType === "dawn" ? "#fdba74" : "#38bdf8";
          for (let wy = y + 10; wy < y + bh - 12; wy += 16) {
            if ((idx + wy) % 3 !== 0) ctx.fillRect(roadX - 28, wy, 5, 6);
            if ((idx + wy) % 2 === 0 && rightW > 24) ctx.fillRect(rightX + 12, wy + 20, 5, 6);
          }
          idx++;
        }
      }
    }
  }

  function drawOverheadElements() {
    const zType = ZONES[g.zoneIdx].type;
    const scrollPx = g.dist * PX_PER_METER;
    const playerY = viewH * 0.77;

    // Tunnel overhead arch ribs
    if (zType === "tunnel") {
      const archStep = 175;
      const archOff = scrollPx % archStep;
      for (let y = -archStep + archOff; y < viewH + archStep; y += archStep) {
        ctx.fillStyle = "rgba(15, 8, 30, 0.78)";
        ctx.fillRect(roadX - 14, y, roadW + 28, 16);
        ctx.fillStyle = "#e879f9";
        ctx.fillRect(roadX + 12, y + 5, roadW - 24, 4);
      }
    }

    // Highway overhead gantry signs
    for (const ga of g.gantries) {
      const dDelta = ga.dist - g.dist;
      const gy = playerY - dDelta * PX_PER_METER;
      if (gy < -60 || gy > viewH + 60) continue;

      // Steel truss bar
      ctx.fillStyle = "#334155";
      ctx.fillRect(roadX - 18, gy - 4, roadW + 36, 8);
      ctx.fillStyle = "#64748b";
      ctx.fillRect(roadX - 18, gy - 4, roadW + 36, 2);

      // Signboard
      const sw = Math.min(roadW * 0.72, 240);
      const sh = 38;
      const sx = roadX + (roadW - sw) * 0.5;
      const sy = gy - sh * 0.5;
      ctx.fillStyle = ga.sign.bg;
      ctx.strokeStyle = ga.sign.border;
      ctx.lineWidth = 2;
      rrect(sx, sy, sw, sh, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.font = "900 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(ga.sign.top, roadX + roadW * 0.5, sy + 16);
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "700 10px system-ui, sans-serif";
      ctx.fillText(ga.sign.sub, roadX + roadW * 0.5, sy + 30);
    }

    // Rain streaks in Yağmurlu Köprü
    if (zType === "bridge") {
      ctx.strokeStyle = "rgba(186, 230, 253, 0.42)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (const rd of g.rainDrops) {
        ctx.moveTo(rd.x, rd.y);
        ctx.lineTo(rd.x - 4, rd.y + rd.l);
      }
      ctx.stroke();
    }
  }

  function drawHeadlightCone(x, y, w, len, color = "rgba(254, 249, 195, 0.14)") {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.34, y);
    ctx.lineTo(x - w * 1.15, y - len);
    ctx.lineTo(x + w * 1.15, y - len);
    ctx.lineTo(x + w * 0.34, y);
    ctx.closePath();
    ctx.fill();
  }

  // ===================== TRAFFIC VEHICLE RENDERING =====================
  function drawTrafficCar(t, x, y) {
    const w = t.w, h = t.h;
    const hw = w * 0.5, hh = h * 0.5;

    // Headlight cone
    drawHeadlightCone(x, y - hh + 2, w, 72, "rgba(254, 243, 199, 0.09)");

    ctx.save();
    ctx.translate(x, y);

    // Crisp drop offset shadow (no blur)
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    rrect(-hw + 3, -hh + 5, w, h, 8);
    ctx.fill();

    if (t.type === "tir") {
      // Articulated TIR: trailer + cab
      const cabH = 34;
      const trailerH = h - cabH - 4;
      // Trailer
      ctx.fillStyle = "#e2e8f0";
      rrect(-hw, -hh + cabH + 4, w, trailerH, 5);
      ctx.fill();
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Roof ribs
      ctx.fillStyle = "#cbd5e1";
      for (let ry = -hh + cabH + 14; ry < hh - 12; ry += 16) {
        ctx.fillRect(-hw + 4, ry, w - 8, 3);
      }
      // Rear red-white chevrons
      ctx.fillStyle = "#dc2626";
      ctx.fillRect(-hw + 3, hh - 7, w - 6, 4);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-hw + 12, hh - 7, 8, 4);
      ctx.fillRect(hw - 20, hh - 7, 8, 4);
      // Cab
      ctx.fillStyle = "#1e3a8a";
      rrect(-hw + 2, -hh, w - 4, cabH, 6);
      ctx.fill();
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(-hw + 6, -hh + 6, w - 12, 11);
    } else {
      // Body
      ctx.fillStyle = t.color;
      rrect(-hw, -hh, w, h, t.type === "dolmus" ? 7 : 10);
      ctx.fill();
      ctx.strokeStyle = "rgba(15,23,42,0.7)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Windshield & rear glass
      ctx.fillStyle = "#0f172a";
      rrect(-hw + 5, -hh + 13, w - 10, 15, 3);
      ctx.fill();
      rrect(-hw + 6, hh - 22, w - 12, 11, 3);
      ctx.fill();

      // Type-specific Turkish details
      if (t.type === "taxi") {
        // Checkered side stripe & roof TAKSİ sign
        ctx.fillStyle = "#18181b";
        ctx.fillRect(-hw + 2, -4, 4, 8);
        ctx.fillRect(hw - 6, -4, 4, 8);
        ctx.fillStyle = "#fef08a";
        ctx.strokeStyle = "#18181b";
        ctx.lineWidth = 1.5;
        rrect(-10, -7, 20, 10, 2);
        ctx.fill();
        ctx.stroke();
      } else if (t.type === "dolmus") {
        // Blue İstanbul minibüs stripe & roof vent
        ctx.fillStyle = "#0284c7";
        ctx.fillRect(-hw + 1, -hh + 30, w - 2, 6);
        ctx.fillStyle = "#cbd5e1";
        ctx.fillRect(-8, -4, 16, 12);
      } else if (t.type === "police") {
        // Blue hood/trunk stripes + flashing crisp red/blue roof lightbar
        ctx.fillStyle = "#1d4ed8";
        ctx.fillRect(-hw + 2, -hh + 2, w - 4, 10);
        ctx.fillRect(-hw + 2, hh - 10, w - 4, 8);
        const flash = Math.floor(performance.now() / 130) % 2 === 0;
        ctx.fillStyle = flash ? "#ef4444" : "#3b82f6";
        ctx.fillRect(-13, -5, 12, 6);
        ctx.fillStyle = flash ? "#3b82f6" : "#ef4444";
        ctx.fillRect(1, -5, 12, 6);
      }
    }

    // Taillights
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(-hw + 3, hh - 4, 9, 4);
    ctx.fillRect(hw - 12, hh - 4, 9, 4);

    // Blinking amber turn signal BEFORE lane change!
    if (t.signalState === "blinking" || t.signalState === "moving") {
      const blinkOn = Math.floor(performance.now() / 150) % 2 === 0;
      if (blinkOn) {
        const goLeft = t.targetLane < t.lane;
        const sx = goLeft ? -hw - 2 : hw - 7;
        ctx.fillStyle = "#fbbf24";
        ctx.fillRect(sx, hh - 8, 9, 7);
        ctx.fillRect(sx, -hh + 2, 9, 7);
      }
    }

    ctx.restore();
  }

  // ===================== PLAYER & OPPONENT CAR RENDERING =====================
  function drawPlayerCar(carId, colorId, x, y, steerAngle, nitroActive, invulnBlink, label, emote) {
    const car = getCar(carId);
    const liv = getLivery(colorId);
    const w = car.w, h = car.h;
    const hw = w * 0.5, hh = h * 0.5;

    if (invulnBlink && Math.floor(performance.now() / 80) % 2 === 0) {
      ctx.save();
      ctx.globalAlpha = 0.45;
    } else {
      ctx.save();
    }

    // Headlight cone
    drawHeadlightCone(x, y - hh + 4, w, nitroActive ? 170 : 135, nitroActive ? "rgba(56, 189, 248, 0.18)" : "rgba(254, 249, 195, 0.15)");

    ctx.translate(x, y);
    ctx.rotate(steerAngle);

    // Dual Nitro flames (crisp polygons, ZERO blur)
    if (nitroActive) {
      const fl = 24 + Math.random() * 20;
      [-9, 9].forEach((ex) => {
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        ctx.moveTo(ex - 5, hh - 1);
        ctx.lineTo(ex, hh + fl);
        ctx.lineTo(ex + 5, hh - 1);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.moveTo(ex - 2.5, hh - 1);
        ctx.lineTo(ex, hh + fl * 0.55);
        ctx.lineTo(ex + 2.5, hh - 1);
        ctx.closePath();
        ctx.fill();
      });
    }

    // Hard offset shadow
    ctx.fillStyle = "rgba(0,0,0,0.52)";
    rrect(-hw + 3, -hh + 6, w, h, 10);
    ctx.fill();

    // Turning front wheels
    const wheelAng = steerAngle * 1.6;
    [
      [-hw - 2, -hh + 16, true],
      [hw - 4, -hh + 16, true],
      [-hw - 2, hh - 22, false],
      [hw - 4, hh - 22, false],
    ].forEach(([wx, wy, isFront]) => {
      ctx.save();
      ctx.translate(wx + 3, wy + 7);
      if (isFront) ctx.rotate(wheelAng);
      ctx.fillStyle = "#090d16";
      ctx.fillRect(-3.5, -7.5, 7, 15);
      ctx.restore();
    });

    // Metallic body gradient
    const bodyGrad = ctx.createLinearGradient(-hw, 0, hw, 0);
    bodyGrad.addColorStop(0, liv.dark);
    bodyGrad.addColorStop(0.28, liv.mid);
    bodyGrad.addColorStop(0.5, liv.light);
    bodyGrad.addColorStop(0.72, liv.mid);
    bodyGrad.addColorStop(1, liv.dark);

    if (car.id === "proto") {
      // Open-wheel F1 Proto
      // Front aero wing
      ctx.fillStyle = liv.accent;
      ctx.fillRect(-hw - 3, -hh, w + 6, 8);
      // Suspension arms
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-hw, -hh + 20); ctx.lineTo(hw, -hh + 20);
      ctx.moveTo(-hw, hh - 16); ctx.lineTo(hw, hh - 16);
      ctx.stroke();
      // Tapered nose & sidepods
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(0, -hh + 2);
      ctx.lineTo(hw * 0.55, -hh + 24);
      ctx.lineTo(hw * 0.92, -4);
      ctx.lineTo(hw * 0.78, hh - 10);
      ctx.lineTo(-hw * 0.78, hh - 10);
      ctx.lineTo(-hw * 0.92, -4);
      ctx.lineTo(-hw * 0.55, -hh + 24);
      ctx.closePath();
      ctx.fill();
      // Cockpit + Halo
      ctx.fillStyle = "#090d16";
      rrect(-6, -12, 12, 24, 5);
      ctx.fill();
      ctx.strokeStyle = liv.accent;
      ctx.lineWidth = 2;
      ctx.stroke();
      // Rear aero wing + flashing rain light
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(-hw - 1, hh - 11, w + 2, 9);
      ctx.fillStyle = Math.floor(performance.now() / 160) % 2 === 0 ? "#ef4444" : "#7f1d1d";
      ctx.fillRect(-2.5, hh - 3, 5, 4);
    } else {
      // Main chassis (Doblo, R34, GT3)
      const rad = car.id === "doblo" ? 8 : 11;
      ctx.fillStyle = bodyGrad;
      rrect(-hw, -hh, w, h, rad);
      ctx.fill();
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Windshield with crisp diagonal reflection
      ctx.fillStyle = "#0b1324";
      rrect(-hw + 5, -hh + 15, w - 10, 16, 4);
      ctx.fill();
      ctx.fillStyle = "rgba(186,230,253,0.28)";
      ctx.beginPath();
      ctx.moveTo(-hw + 8, -hh + 16);
      ctx.lineTo(-hw + 16, -hh + 16);
      ctx.lineTo(-hw + 10, -hh + 30);
      ctx.lineTo(-hw + 6, -hh + 30);
      ctx.closePath();
      ctx.fill();

      // Rear window
      ctx.fillStyle = "#0b1324";
      rrect(-hw + 6, hh - 24, w - 12, 11, 3);
      ctx.fill();

      if (car.id === "doblo") {
        // KRD Doblo Turbo: roof rack rails + hood intercooler scoop
        ctx.fillStyle = "#334155";
        ctx.fillRect(-hw + 6, -hh + 35, 3, 24);
        ctx.fillRect(hw - 9, -hh + 35, 3, 24);
        ctx.fillRect(-hw + 6, -hh + 40, w - 12, 2.5);
        ctx.fillRect(-hw + 6, -hh + 52, w - 12, 2.5);
        // Turbo scoop
        ctx.fillStyle = liv.accent;
        ctx.fillRect(-7, -hh + 6, 14, 5);
        // Vertical van taillights
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(-hw + 2, hh - 10, 5, 9);
        ctx.fillRect(hw - 7, hh - 10, 5, 9);
      } else if (car.id === "r34") {
        // Skyline R34: hood vents + rear wing + iconic quad round taillights
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(-10, -hh + 6, 6, 6);
        ctx.fillRect(4, -hh + 6, 6, 6);
        // Rear wing
        ctx.fillStyle = liv.dark;
        ctx.fillRect(-hw + 1, hh - 11, w - 2, 5);
        // Iconic 4 round taillights
        ctx.fillStyle = "#ef4444";
        [-13, -6, 6, 13].forEach((lx) => {
          ctx.beginPath();
          ctx.arc(lx, hh - 3, 2.8, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (car.id === "gt3") {
        // 911 GT3 RS: racing stripe + swan-neck wing + full-width LED lightbar
        ctx.fillStyle = liv.accent;
        ctx.fillRect(-4, -hh + 2, 8, h - 4);
        // Swan-neck wing
        ctx.fillStyle = "#090d16";
        ctx.fillRect(-hw - 2, hh - 12, w + 4, 6);
        // Full-width red LED bar
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(-hw + 3, hh - 4, w - 6, 3.5);
      }
    }

    // Crisp headlights
    ctx.fillStyle = "#fef9c3";
    ctx.fillRect(-hw + 4, -hh + 1, 7, 3.5);
    ctx.fillRect(hw - 11, -hh + 1, 7, 3.5);

    ctx.restore();

    // Name badge & Horn Emote (non-rotated)
    if (label) {
      ctx.save();
      ctx.font = "900 11px system-ui, sans-serif";
      const tw = ctx.measureText(label).width + 14;
      ctx.fillStyle = "rgba(9, 13, 22, 0.9)";
      ctx.strokeStyle = "#f97316";
      ctx.lineWidth = 1.5;
      rrect(x - tw * 0.5, y - hh - 26, tw, 18, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.fillText(label, x, y - hh - 13);
      ctx.restore();
    }

    if (emote) {
      ctx.save();
      ctx.font = "22px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(emote, x, y - hh - 34);
      ctx.restore();
    }
  }

  // ===================== MAIN RENDER =====================
  function render() {
    ctx.save();
    if (g.shake > 0.5) {
      ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);
    }

    drawBackgroundAndRoad();

    const playerY = viewH * 0.77;
    const playerX = roadX + g.xNorm * roadW;

    if (screenMode === "playing") {
      // Coins
      for (const c of g.coinsList) {
        if (c.taken) continue;
        const cx = roadX + c.xNorm * roadW;
        const cy = playerY - (c.dist - g.dist) * PX_PER_METER;
        if (cy < -20 || cy > viewH + 20) continue;
        ctx.fillStyle = "#facc15";
        ctx.strokeStyle = "#854d0e";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fef9c3";
        ctx.fillRect(cx - 2, cy - 4, 4, 8);
      }

      // Traffic cars
      for (const t of g.traffic) {
        const tx = roadX + t.xNorm * roadW;
        const ty = playerY - (t.dist - g.dist) * PX_PER_METER;
        if (ty < -160 || ty > viewH + 160) continue;
        drawTrafficCar(t, tx, ty);
      }

      // Opponent car (if within visible highway range)
      if (gameType === "online" && g.opp.active) {
        const oppDelta = g.opp.dist - g.dist;
        const oppY = playerY - oppDelta * PX_PER_METER;
        if (oppY > -140 && oppY < viewH + 140) {
          const oppX = roadX + g.opp.xNorm * roadW;
          drawPlayerCar(
            g.opp.car,
            g.opp.color,
            oppX,
            oppY,
            0,
            g.opp.nitroActive,
            g.opp.crashed,
            g.opp.name || "Rakip",
            g.opp.hornTimer > 0 ? g.opp.hornEmote : ""
          );
        }
      }

      // Slipstream crisp wind lines around player
      if (g.slipstream) {
        ctx.strokeStyle = "rgba(56, 189, 248, 0.72)";
        ctx.lineWidth = 2;
        const tNow = (performance.now() * 0.4) % 40;
        [-28, -20, 20, 28].forEach((ox) => {
          ctx.beginPath();
          ctx.moveTo(playerX + ox, playerY - 60 + tNow);
          ctx.lineTo(playerX + ox, playerY - 22 + tNow);
          ctx.stroke();
        });
      }

      // Shockwaves
      for (const s of g.shockwaves) {
        ctx.strokeStyle = s.color;
        ctx.globalAlpha = Math.max(0, s.life);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Player car
      const myCarId = gameType === "online" ? onlineCar : save.selectedCar;
      const myColorId = gameType === "online" ? onlineColor : save.selectedColor;
      drawPlayerCar(
        myCarId,
        myColorId,
        playerX,
        playerY,
        g.steerAngle,
        g.nitroActive,
        g.invuln > 0,
        null,
        g.hornTimer > 0 ? g.hornEmote : ""
      );

      // Shield ring around player
      if (g.shields > 0) {
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(playerX, playerY, 32, 52, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Sparks / particles
      for (const p of g.particles) {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
      }
      ctx.globalAlpha = 1;

      // Overhead arches, gantry signs, rain
      drawOverheadElements();

      // Nitro speed lines at screen edges
      if (g.nitroActive) {
        ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
        ctx.lineWidth = 2;
        for (let i = 0; i < 8; i++) {
          const sx = i < 4 ? 10 + i * 16 : viewW - 10 - (i - 4) * 16;
          const sy = ((performance.now() * 1.4 + i * 130) % (viewH + 120)) - 60;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx, sy + 55);
          ctx.stroke();
        }
      }

      // Floating callout texts
      for (const f of g.floatTexts) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, f.life);
        ctx.font = (f.big ? "900 18px" : "900 14px") + " system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#090d16";
        ctx.fillText(f.text, f.x + 1.5, f.y + 1.5);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
        ctx.restore();
      }

      // Crash red border flash
      if (g.crashedFlash > 0) {
        ctx.strokeStyle = "rgba(239, 68, 68, " + (g.crashedFlash * 2).toFixed(2) + ")";
        ctx.lineWidth = 14;
        ctx.strokeRect(0, 0, viewW, viewH);
      }
    } else {
      // Demo car cruising smoothly behind menus
      drawPlayerCar(save.selectedCar, save.selectedColor, roadX + roadW * 0.5, playerY, 0, false, false, null, "");
    }

    ctx.restore();
  }

  function loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
    lastFrame = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // ===================== CONTROLS =====================
  function triggerHorn() {
    if (screenMode !== "playing" || gameType !== "online") return;
    const emote = HORN_EMOTES[hornEmoteIdx % HORN_EMOTES.length];
    hornEmoteIdx++;
    g.hornTimer = 1.4;
    g.hornEmote = emote;
    audio.playHorn();
    vibrate(20);
    net.sendEvent("HORN", { emote });
  }

  window.addEventListener("keydown", (e) => {
    if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = true;
    if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = true;
    if (e.code === "Space" || e.code === "ShiftLeft" || e.code === "ShiftRight") keys.nitro = true;
    if (e.code === "KeyH") triggerHorn();
  });
  window.addEventListener("keyup", (e) => {
    if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = false;
    if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = false;
    if (e.code === "Space" || e.code === "ShiftLeft" || e.code === "ShiftRight") keys.nitro = false;
  });

  // Silky-smooth mobile touch-drag steering anywhere on canvas
  canvas.addEventListener("pointerdown", (e) => {
    if (screenMode !== "playing") return;
    audio.ensure();
    touch.active = true;
    touch.id = e.pointerId;
    touch.lastX = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!touch.active || e.pointerId !== touch.id || screenMode !== "playing") return;
    const dx = e.clientX - touch.lastX;
    touch.lastX = e.clientX;
    const deltaNorm = (dx / roadW) * 1.28;
    g.xNorm += deltaNorm;
    g.vxNorm = Math.max(-1.6, Math.min(1.6, deltaNorm * 28));
  });
  function endTouch(e) {
    if (e.pointerId === touch.id) {
      touch.active = false;
      touch.id = null;
    }
  }
  canvas.addEventListener("pointerup", endTouch);
  canvas.addEventListener("pointercancel", endTouch);

  // Nitro button hold
  const btnNitro = $("btnNitro");
  btnNitro.addEventListener("pointerdown", (e) => { e.stopPropagation(); audio.ensure(); nitroBtnHeld = true; btnNitro.classList.add("active"); });
  btnNitro.addEventListener("pointerup", (e) => { e.stopPropagation(); nitroBtnHeld = false; btnNitro.classList.remove("active"); });
  btnNitro.addEventListener("pointerleave", () => { nitroBtnHeld = false; btnNitro.classList.remove("active"); });
  btnNitro.addEventListener("pointercancel", () => { nitroBtnHeld = false; btnNitro.classList.remove("active"); });

  // Horn button
  $("btnHorn").addEventListener("pointerdown", (e) => { e.stopPropagation(); triggerHorn(); });

  // ===================== BUTTON WIRING =====================
  $("playerNameInput").addEventListener("input", (e) => {
    save.name = e.target.value.trim().slice(0, 14) || "Sürücü";
    persistSave();
  });

  $("btnMenuMute").onclick = () => { audio.toggleMute(); updateMuteButtons(); };
  $("btnHudMute").onclick = () => { audio.toggleMute(); updateMuteButtons(); };

  $("btnPlaySolo").onclick = () => { audio.ensure(); startSolo(); };
  $("btnOpenGarage").onclick = () => showScreen("garage");
  $("btnGarageBack").onclick = () => showScreen("menu");

  $("btnPlayOnline").onclick = () => {
    audio.ensure();
    showScreen("online");
  };

  $("btnOnlineBack").onclick = () => {
    net.leave();
    currentRoomCode = null;
    showScreen("menu");
  };

  $("btnCreateRoom").onclick = () => {
    enterOnlineRoom(KRDNet.generateCode(), true);
  };

  $("btnJoinRoom").onclick = () => {
    enterOnlineRoom($("roomCodeInput").value, false);
  };

  $("roomCodeInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") enterOnlineRoom($("roomCodeInput").value, false);
  });

  $("btnModeRace").onclick = () => {
    if (!net.isHost) return;
    onlineMode = "race";
    net.sendEvent("MODE", { mode: onlineMode });
    renderLobby();
  };
  $("btnModeSurvival").onclick = () => {
    if (!net.isHost) return;
    onlineMode = "survival";
    net.sendEvent("MODE", { mode: onlineMode });
    renderLobby();
  };

  $("btnToggleReady").onclick = () => {
    onlineReady = !onlineReady;
    net.updatePresence({ ready: onlineReady });
    renderLobby();
  };

  $("btnStartOnline").onclick = () => {
    if (!net.isHost || !net.opponent) return;
    const seed = Math.floor(Math.random() * 900000) + 100000;
    net.sendEvent("START", { seed, mode: onlineMode, startAt: Date.now() + 250 });
    startOnlineMatch(seed);
  };

  $("btnCopyLink").onclick = async () => {
    const url = getInviteUrl();
    try {
      await navigator.clipboard.writeText(url);
      showToast("Davet linki kopyalandı!");
    } catch {
      prompt("Linki kopyala:", url);
    }
  };

  $("btnShareLink").onclick = async () => {
    const url = getInviteUrl();
    const shareData = {
      title: "KRD Turbo: Gece Otoyolu",
      text: "Gel otoyolda kapışalım! Oda kodu: " + currentRoomCode,
      url,
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch {}
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast("Davet linki kopyalandı! WhatsApp'tan atabilirsin.");
    } catch {
      prompt("Linki kopyala:", url);
    }
  };

  $("btnHudExit").onclick = () => {
    g.active = false;
    if (gameType === "online") {
      returnToOnlineLobby();
    } else {
      showScreen("menu");
    }
  };

  $("btnResultPrimary").onclick = () => {
    if (gameType === "online") {
      net.sendEvent("REMATCH", {});
      returnToOnlineLobby();
    } else {
      startSolo();
    }
  };

  $("btnResultSecondary").onclick = () => showScreen("garage");
  $("btnResultMenu").onclick = () => {
    if (gameType === "online") {
      net.leave();
      currentRoomCode = null;
    }
    showScreen("menu");
  };

  // ===================== AUTO-JOIN FROM ?oda=XXXX =====================
  refreshMenu();
  const params = new URLSearchParams(window.location.search);
  const invitedCode = KRDNet.normalizeCode(params.get("oda") || params.get("room") || "");
  if (invitedCode.length >= 3) {
    $("roomCodeInput").value = invitedCode;
    showScreen("online");
    enterOnlineRoom(invitedCode, false);
  } else {
    showScreen("menu");
  }

  requestAnimationFrame(loop);
})();
