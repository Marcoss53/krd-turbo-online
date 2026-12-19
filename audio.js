// KRD Turbo Web Audio Synthesizer — Engine, Turbo, Blow-off, Screech, Makas, Horn
class KRDAudio {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem("krd_turbo_muted") === "1";
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.engineGain = null;
    this.engineFilter = null;
    this.turboOsc = null;
    this.turboGain = null;
    this.running = false;
    this.wasNitro = false;
    this.lastScreech = 0;
  }

  ensure() {
    if (this.muted) return false;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  toggleMute() {
    this.muted = !this.muted;
    localStorage.setItem("krd_turbo_muted", this.muted ? "1" : "0");
    if (this.muted) {
      this.stopEngine();
    }
    return this.muted;
  }

  startEngine() {
    if (!this.ensure() || this.running) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    this.engineFilter = ctx.createBiquadFilter();
    this.engineFilter.type = "lowpass";
    this.engineFilter.frequency.setValueAtTime(280, now);

    this.engineGain = ctx.createGain();
    this.engineGain.gain.setValueAtTime(0.001, now);
    this.engineGain.gain.linearRampToValueAtTime(0.055, now + 0.25);

    this.engineOsc1 = ctx.createOscillator();
    this.engineOsc1.type = "sawtooth";
    this.engineOsc1.frequency.setValueAtTime(58, now);

    this.engineOsc2 = ctx.createOscillator();
    this.engineOsc2.type = "triangle";
    this.engineOsc2.frequency.setValueAtTime(116, now);

    this.engineOsc1.connect(this.engineFilter);
    this.engineOsc2.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(ctx.destination);

    // Turbo spool whine
    this.turboOsc = ctx.createOscillator();
    this.turboOsc.type = "sine";
    this.turboOsc.frequency.setValueAtTime(900, now);
    this.turboGain = ctx.createGain();
    this.turboGain.gain.setValueAtTime(0.0001, now);
    this.turboOsc.connect(this.turboGain);
    this.turboGain.connect(ctx.destination);

    this.engineOsc1.start(now);
    this.engineOsc2.start(now);
    this.turboOsc.start(now);
    this.running = true;
  }

  updateEngine(kmh, nitroActive, slipstream) {
    if (this.muted || !this.running || !this.ctx) return;
    const now = this.ctx.currentTime;
    const ratio = Math.max(0, Math.min(1.5, kmh / 260));
    // Simulated 6-speed gear sawtooth RPM modulation
    const gearMod = ((kmh % 55) / 55) * 0.26;
    const baseFreq = 52 + ratio * 95 + gearMod * 42 + (nitroActive ? 28 : 0) + (slipstream ? 10 : 0);

    this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.05);
    this.engineOsc2.frequency.setTargetAtTime(baseFreq * 1.98, now, 0.05);
    this.engineFilter.frequency.setTargetAtTime(240 + ratio * 650 + (nitroActive ? 500 : 0), now, 0.06);
    this.engineGain.gain.setTargetAtTime(nitroActive ? 0.08 : 0.05, now, 0.08);

    const turboFreq = 900 + ratio * 1100 + (nitroActive ? 950 : 0);
    const turboVol = nitroActive ? 0.026 : Math.max(0.0001, (ratio - 0.5) * 0.01);
    this.turboOsc.frequency.setTargetAtTime(turboFreq, now, 0.06);
    this.turboGain.gain.setTargetAtTime(turboVol, now, 0.06);

    if (this.wasNitro && !nitroActive) {
      this.playBlowOff();
    }
    this.wasNitro = nitroActive;
  }

  stopEngine() {
    if (!this.running) return;
    try {
      this.engineOsc1?.stop();
      this.engineOsc2?.stop();
      this.turboOsc?.stop();
    } catch {}
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.turboOsc = null;
    this.engineGain = null;
    this.turboGain = null;
    this.running = false;
    this.wasNitro = false;
  }

  playBlowOff() {
    if (!this.ensure()) return;
    const ctx = this.ctx;
    const dur = 0.22;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const env = Math.pow(1 - i / data.length, 1.8);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(3400, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + dur);
    filter.Q.value = 3;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.09, ctx.currentTime);
    src.connect(filter).connect(g).connect(ctx.destination);
    src.start();
  }

  playScreech() {
    const t = performance.now();
    if (t - this.lastScreech < 420 || !this.ensure()) return;
    this.lastScreech = t;
    const ctx = this.ctx;
    const dur = 0.16;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const env = Math.sin((i / data.length) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(2100, ctx.currentTime);
    filter.Q.value = 8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.045, ctx.currentTime);
    src.connect(filter).connect(g).connect(ctx.destination);
    src.start();
  }

  playMakas(combo) {
    if (!this.ensure()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
    const freq = scale[Math.min(combo - 1, scale.length - 1)] || 523.25;
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + 0.12);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  playCoin() {
    if (!this.ensure()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(988, now);
    osc.frequency.setValueAtTime(1318.5, now + 0.055);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  playCrash(shielded) {
    if (!this.ensure()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dur = shielded ? 0.24 : 0.38;
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(shielded ? 220 : 140, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playCountdown(go) {
    if (!this.ensure()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = "square";
    osc.frequency.setValueAtTime(go ? 880 : 440, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (go ? 0.32 : 0.16));
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (go ? 0.34 : 0.18));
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
        filter.frequency.value = 1600;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.075, start);
        g.gain.setValueAtTime(0.075, start + dur - 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, start + dur);
        osc.connect(filter).connect(g).connect(ctx.destination);
        osc.start(start);
        osc.stop(start + dur + 0.01);
      });
    };
    beep(now, 0.11);
    beep(now + 0.15, 0.16);
  }

  playFinish(won) {
    if (!this.ensure()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const notes = won ? [523.25, 659.25, 783.99, 1046.5] : [440, 392, 349.23];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, now + idx * 0.11);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.1, now + idx * 0.11);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.25);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.26);
    });
  }
}

window.KRDAudio = KRDAudio;
