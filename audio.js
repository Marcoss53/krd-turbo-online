// KRD Drift Online — Calm WebAudio Engine + Drift Tire Screech + Chimes
// Warm, non-fatiguing soundscape; cleanly silences during end-screen video.

class KRDAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineRunning = false;
    this.masterGain = null;
    this.engOsc1 = null;
    this.engOsc2 = null;
    this.engGain = null;
    this.engFilter = null;
    this.tireSrc = null;
    this.tireFilter = null;
    this.tireGain = null;
  }

  ensure() {
    if (this.muted) return false;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  setMuted(m) {
    this.muted = !!m;
    if (this.muted) {
      this.stopEngine();
    }
  }

  startEngine() {
    if (!this.ensure() || this.engineRunning) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Warm low-passed dual oscillator engine
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = "triangle";
    osc2.type = "sawtooth";
    osc1.frequency.setValueAtTime(62, now);
    osc2.frequency.setValueAtTime(124, now);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(240, now);
    filter.Q.value = 1.1;

    const engGain = ctx.createGain();
    engGain.gain.setValueAtTime(0.001, now);
    engGain.gain.linearRampToValueAtTime(0.042, now + 0.25);

    const subMix = ctx.createGain();
    subMix.gain.value = 0.35;

    osc1.connect(filter);
    osc2.connect(subMix).connect(filter);
    filter.connect(engGain).connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);

    // Filtered white-noise tire screech for drifting
    const bufLen = ctx.sampleRate * 2;
    const noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const tireSrc = ctx.createBufferSource();
    tireSrc.buffer = noiseBuf;
    tireSrc.loop = true;

    const tireFilter = ctx.createBiquadFilter();
    tireFilter.type = "bandpass";
    tireFilter.frequency.setValueAtTime(1050, now);
    tireFilter.Q.value = 3.8;

    const tireGain = ctx.createGain();
    tireGain.gain.setValueAtTime(0.0001, now);

    tireSrc.connect(tireFilter).connect(tireGain).connect(this.masterGain);
    tireSrc.start(now);

    this.engOsc1 = osc1;
    this.engOsc2 = osc2;
    this.engFilter = filter;
    this.engGain = engGain;
    this.tireSrc = tireSrc;
    this.tireFilter = tireFilter;
    this.tireGain = tireGain;
    this.engineRunning = true;
  }

  updateEngine(speedRatio, driftIntensity, nitroActive) {
    if (!this.engineRunning || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const s = Math.max(0, Math.min(1.4, speedRatio || 0));
    const d = Math.max(0, Math.min(1, driftIntensity || 0));

    const baseFreq = 58 + s * 98 + (nitroActive ? 28 : 0) + d * 14;
    this.engOsc1.frequency.setTargetAtTime(baseFreq, now, 0.06);
    this.engOsc2.frequency.setTargetAtTime(baseFreq * 1.99, now, 0.06);
    this.engFilter.frequency.setTargetAtTime(220 + s * 360 + (nitroActive ? 240 : 0), now, 0.07);
    this.engGain.gain.setTargetAtTime(0.032 + s * 0.022 + (nitroActive ? 0.015 : 0), now, 0.08);

    // Smooth tire screech proportional to drift slip angle
    const targetTireGain = d > 0.08 ? 0.004 + d * 0.038 : 0.0001;
    const targetTireFreq = 920 + d * 480 + s * 180;
    this.tireGain.gain.setTargetAtTime(targetTireGain, now, 0.05);
    this.tireFilter.frequency.setTargetAtTime(targetTireFreq, now, 0.06);
  }

  stopEngine() {
    if (!this.engineRunning) return;
    try {
      const now = this.ctx ? this.ctx.currentTime : 0;
      if (this.engGain && this.ctx) {
        this.engGain.gain.cancelScheduledValues(now);
        this.engGain.gain.setValueAtTime(0.0001, now);
      }
      if (this.tireGain && this.ctx) {
        this.tireGain.gain.cancelScheduledValues(now);
        this.tireGain.gain.setValueAtTime(0.0001, now);
      }
      this.engOsc1?.stop();
      this.engOsc2?.stop();
      this.tireSrc?.stop();
    } catch {}
    this.engOsc1 = null;
    this.engOsc2 = null;
    this.engFilter = null;
    this.engGain = null;
    this.tireSrc = null;
    this.tireFilter = null;
    this.tireGain = null;
    this.engineRunning = false;
  }

  playBank(combo) {
    if (!this.ensure()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const base = 440 + Math.min(combo || 1, 5) * 65;
    [base, base * 1.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + i * 0.065);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.06, now + i * 0.065);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.16);
      osc.connect(g).connect(this.masterGain);
      osc.start(now + i * 0.065);
      osc.stop(now + i * 0.065 + 0.18);
    });
  }

  playApex() {
    if (!this.ensure()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.11);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.055, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  playBump() {
    if (!this.ensure()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.14);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  playCountdown(go) {
    if (!this.ensure()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(go ? 784 : 440, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.075, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (go ? 0.28 : 0.15));
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + (go ? 0.3 : 0.17));
  }

  playHorn() {
    if (!this.ensure()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const beep = (start, dur) => {
      [415, 523].forEach((f) => {
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(f, start);
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 1350;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.055, start);
        g.gain.setValueAtTime(0.055, start + dur - 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, start + dur);
        osc.connect(filter).connect(g).connect(this.masterGain);
        osc.start(start);
        osc.stop(start + dur + 0.01);
      });
    };
    beep(now, 0.11);
    beep(now + 0.15, 0.15);
  }

  playLap() {
    if (!this.ensure()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, now + idx * 0.08);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.065, now + idx * 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.18);
      osc.connect(g).connect(this.masterGain);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.2);
    });
  }

  playCone() {
    if (!this.ensure()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(195, now);
    osc.frequency.exponentialRampToValueAtTime(82, now + 0.09);
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 620;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.065, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(filter).connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  playAchievement() {
    if (!this.ensure()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    [587.33, 880].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, now + idx * 0.09);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.06, now + idx * 0.09);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.24);
      osc.connect(g).connect(this.masterGain);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.26);
    });
  }
}

window.KRDAudio = KRDAudio;
