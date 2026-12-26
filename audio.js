// ============================================================================
// WEB AUDIO SYNTHESIZER: Forest Wind, Thunder, Explosions, Cannons, Gunshots,
// Arrows, Sword Swings, Tree Cracks & Traditional Thai Song ("ลาวดวงเดือน")
// ============================================================================
export class GameAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.voiceEnabled = true;
    this.currentVoiceAudio = null;
    this.currentVoiceSource = null;
    this.currentVoiceKey = null;
    this.voiceBuffers = {};
    this.cosmicReverb = null;
    this.hallReverb = null;
    this.voiceQueue = [];
    this.voiceLastPlayed = {};
    this.windGain = null;
    this.songGain = null;
    this.noiseBuffer = null;
    this.songIndex = 0;
    this.lyricIndex = 0;
    this.onLyricChange = null;

    this.melody = [
      [440.0, 0.55], [493.9, 0.55], [587.3, 0.85], [493.9, 0.45],
      [440.0, 0.55], [370.0, 0.55], [329.6, 0.95], [0, 0.3],
      [370.0, 0.5],  [440.0, 0.5],  [493.9, 0.8],  [587.3, 0.55],
      [659.3, 0.65], [587.3, 0.55], [493.9, 0.95], [0, 0.35],
      [587.3, 0.55], [659.3, 0.55], [740.0, 0.85], [659.3, 0.5],
      [587.3, 0.55], [493.9, 0.55], [440.0, 1.0],  [0, 0.35],
      [493.9, 0.5],  [440.0, 0.5],  [370.0, 0.65], [329.6, 0.55],
      [293.7, 1.15], [0, 0.55],
    ];

    this.lyrics = [
      '♪ โอ้ละหนอ ดวงเดือนเอย พี่มาเว้า รักเจ้าสาวคำดวง... ♪',
      '♪ โอ้ดึกแล้วหนอ พี่ขอลาล่วง อกพี่เป็นห่วง รักเจ้าดวงเดือนเอย... ♪',
      '♪ ขอลาแล้ว เจ้าแก้วโกสุม พี่นี้รักเจ้าหนอ ขวัญตาเรียม... ♪',
      '♪ หอมกลิ่นเกสร เกสรดอกไม้ หอมกลิ่นคล้าย คล้ายเจ้าสูของเรียมเอย... ♪',
    ];
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();

    const bufSize = this.ctx.sampleRate * 2;
    this.noiseBuffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;

    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = this.noiseBuffer;
    windSrc.loop = true;
    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 280;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.07;
    windSrc.connect(windFilter);
    windFilter.connect(this.windGain);
    this.windGain.connect(this.ctx.destination);
    windSrc.start();

    this.songGain = this.ctx.createGain();
    this.songGain.gain.value = 0.22;
    this.songGain.connect(this.ctx.destination);

    // Build reusable stereo Convolution Reverb nodes for Gods (cosmic) & Palace Hall (hall)!
    try {
      this.cosmicReverb = this.ctx.createConvolver();
      this.cosmicReverb.buffer = this._createReverbIR(2.8, 2.2);
      this.hallReverb = this.ctx.createConvolver();
      this.hallReverb.buffer = this._createReverbIR(1.4, 3.0);
    } catch {}

    this._scheduleNextNote();
  }

  _createReverbIR(seconds = 2.0, decay = 2.5) {
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * seconds);
    const ir = this.ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return ir;
  }

  _getVoiceProfile(key) {
    // Distinct acoustic character profiles so Gods sound HUGE/booming/echoing, Kings resonant, Queens clear!
    if (/^(mahabharata|divine_wrath|hell_drag|narok_enter|yama_challenge|summon_deities|surya_chakra|tsunami)$/.test(key)) {
      return { rate: 0.78, bassGain: 9.0, bassFreq: 165, highGain: 1.5, reverb: 'cosmic', wet: 0.62, dry: 0.78, echo: true };
    }
    if (/^(king_challenge|king_surrender|king_defiant|king_spared|throne_seize)$/.test(key)) {
      return { rate: 0.89, bassGain: 4.5, bassFreq: 220, highGain: 0.5, reverb: 'hall', wet: 0.36, dry: 0.9, echo: false };
    }
    if (/^(sacred_rescue|shrine_blessing|heavens_victory|wrath_defeated|narok_escape|monk_chant)$/.test(key)) {
      return { rate: 0.94, bassGain: 2.0, bassFreq: 200, highGain: 3.0, reverb: 'cosmic', wet: 0.48, dry: 0.85, echo: false };
    }
    if (/^(purohit_revive|lightning)$/.test(key)) {
      return { rate: 0.91, bassGain: 3.2, bassFreq: 185, highGain: 1.0, reverb: 'hall', wet: 0.42, dry: 0.85, echo: true };
    }
    if (key === 'queen_coronation') {
      return { rate: 1.04, bassGain: 0, bassFreq: 250, highGain: 1.5, reverb: 'hall', wet: 0.24, dry: 0.95, echo: false };
    }
    return { rate: 1.0, bassGain: 1.0, bassFreq: 190, highGain: 0, reverb: null, wet: 0, dry: 1.0, echo: false };
  }

  _stopActiveVoice() {
    this.voiceQueue = [];
    if (this.currentVoiceSource) {
      try { this.currentVoiceSource.stop(); } catch {}
      this.currentVoiceSource = null;
    }
    if (this.currentVoiceAudio) {
      try { this.currentVoiceAudio.pause(); } catch {}
      this.currentVoiceAudio = null;
    }
    this.currentVoiceKey = null;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.windGain) this.windGain.gain.value = muted ? 0 : 0.07;
    if (this.songGain) this.songGain.gain.value = muted ? 0 : 0.22;
    if (muted) this._stopActiveVoice();
  }

  setVoiceEnabled(enabled) {
    this.voiceEnabled = !!enabled;
    if (!this.voiceEnabled) this._stopActiveVoice();
  }

  async _playNextQueuedVoice() {
    if (this.muted || !this.voiceEnabled || this.currentVoiceKey) return;
    const nextKey = this.voiceQueue.shift();
    if (!nextKey) return;
    this.currentVoiceKey = nextKey;

    const finish = () => {
      if (this.currentVoiceKey === nextKey) {
        this.currentVoiceSource = null;
        this.currentVoiceAudio = null;
        this.currentVoiceKey = null;
        setTimeout(() => this._playNextQueuedVoice(), 260);
      }
    };

    // Prefer Web Audio DSP pipeline (booming bass + cosmic/hall reverb + godly echo!)
    if (this.ctx && this.ctx.state === 'running') {
      try {
        if (!this.voiceBuffers[nextKey]) {
          const resp = await fetch(`./assets/voices/${nextKey}.mp3`);
          const arr = await resp.arrayBuffer();
          this.voiceBuffers[nextKey] = await this.ctx.decodeAudioData(arr);
        }
        if (this.muted || !this.voiceEnabled) { finish(); return; }
        const prof = this._getVoiceProfile(nextKey);
        const src = this.ctx.createBufferSource();
        src.buffer = this.voiceBuffers[nextKey];
        src.playbackRate.value = prof.rate;

        const lowShelf = this.ctx.createBiquadFilter();
        lowShelf.type = 'lowshelf';
        lowShelf.frequency.value = prof.bassFreq;
        lowShelf.gain.value = prof.bassGain;

        const highShelf = this.ctx.createBiquadFilter();
        highShelf.type = 'highshelf';
        highShelf.frequency.value = 3800;
        highShelf.gain.value = prof.highGain;

        const master = this.ctx.createGain();
        master.gain.value = 1.05;
        master.connect(this.ctx.destination);

        src.connect(lowShelf);
        lowShelf.connect(highShelf);

        const dryG = this.ctx.createGain();
        dryG.gain.value = prof.dry;
        highShelf.connect(dryG);
        dryG.connect(master);

        if (prof.reverb && (prof.reverb === 'cosmic' ? this.cosmicReverb : this.hallReverb)) {
          const conv = prof.reverb === 'cosmic' ? this.cosmicReverb : this.hallReverb;
          const wetG = this.ctx.createGain();
          wetG.gain.value = prof.wet;
          highShelf.connect(wetG);
          wetG.connect(conv);
          conv.connect(master);
        }
        if (prof.echo) {
          const delay = this.ctx.createDelay(0.5);
          delay.delayTime.value = 0.21;
          const fb = this.ctx.createGain();
          fb.gain.value = 0.34;
          const echoOut = this.ctx.createGain();
          echoOut.gain.value = 0.36;
          highShelf.connect(delay);
          delay.connect(fb);
          fb.connect(delay);
          delay.connect(echoOut);
          echoOut.connect(master);
        }

        this.currentVoiceSource = src;
        src.onended = finish;
        src.start(0);
        return;
      } catch {}
    }

    // Safe HTMLAudio fallback if AudioContext isn't ready yet
    try {
      const a = new Audio(`./assets/voices/${nextKey}.mp3`);
      a.volume = 0.94;
      this.currentVoiceAudio = a;
      a.addEventListener('ended', finish);
      a.addEventListener('error', finish);
      a.play().catch(finish);
    } catch {
      finish();
    }
  }

  playVoice(key, cooldownMs = 6000) {
    if (this.muted || !this.voiceEnabled || !key) return;
    const now = performance.now();
    if (this.voiceLastPlayed[key] && now - this.voiceLastPlayed[key] < cooldownMs) return;
    if (this.currentVoiceKey === key || this.voiceQueue.includes(key)) return;
    this.voiceLastPlayed[key] = now;
    if (this.currentVoiceKey) {
      if (this.voiceQueue.length < 4) this.voiceQueue.push(key);
      return;
    }
    this.voiceQueue.push(key);
    this._playNextQueuedVoice();
  }

  setSingerVolume(normVol) {
    if (!this.songGain || this.muted) return;
    const target = Math.max(0.03, Math.min(0.42, normVol * 0.42));
    this.songGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
  }

  _scheduleNextNote() {
    if (!this.ctx) return;
    const [freq, dur] = this.melody[this.songIndex];
    if (freq > 0 && !this.muted && this.ctx.state === 'running') {
      const now = this.ctx.currentTime;
      const voice = this.ctx.createOscillator();
      const vib = this.ctx.createOscillator();
      const vibGain = this.ctx.createGain();
      const vFilter = this.ctx.createBiquadFilter();
      const vGain = this.ctx.createGain();

      voice.type = 'triangle';
      voice.frequency.setValueAtTime(freq, now);
      vib.frequency.value = 5.4;
      vibGain.gain.value = 5.5;
      vib.connect(vibGain);
      vibGain.connect(voice.frequency);

      vFilter.type = 'bandpass';
      vFilter.frequency.value = freq * 1.8;
      vFilter.Q.value = 2.4;

      vGain.gain.setValueAtTime(0.0001, now);
      vGain.gain.linearRampToValueAtTime(0.3, now + 0.06);
      vGain.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.95);

      voice.connect(vFilter);
      vFilter.connect(vGain);
      vGain.connect(this.songGain);
      voice.start(now);
      vib.start(now);
      voice.stop(now + dur);
      vib.stop(now + dur);

      const ranat = this.ctx.createOscillator();
      const rGain = this.ctx.createGain();
      ranat.type = 'sine';
      ranat.frequency.setValueAtTime(freq * 2, now);
      rGain.gain.setValueAtTime(0.16, now);
      rGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.24);
      ranat.connect(rGain);
      rGain.connect(this.songGain);
      ranat.start(now);
      ranat.stop(now + 0.26);
    }

    if (this.songIndex % 8 === 0 && this.onLyricChange) {
      this.onLyricChange(this.lyrics[this.lyricIndex % this.lyrics.length]);
      this.lyricIndex++;
    }
    this.songIndex = (this.songIndex + 1) % this.melody.length;
    setTimeout(() => this._scheduleNextNote(), dur * 680);
  }

  playLightning(volumeScale = 1.0) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2400, now);
    bp.frequency.exponentialRampToValueAtTime(120, now + 0.95);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.55 * volumeScale, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 1.2);
  }

  playBeamCharge(duration = 1.1) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc1.type = 'sawtooth';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(180, now);
    osc1.frequency.exponentialRampToValueAtTime(1250, now + duration);
    osc2.frequency.setValueAtTime(90, now);
    osc2.frequency.exponentialRampToValueAtTime(620, now + duration);
    g.gain.setValueAtTime(0.02, now);
    g.gain.linearRampToValueAtTime(0.28, now + duration * 0.9);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration + 0.05);
    osc1.connect(g);
    osc2.connect(g);
    g.connect(this.ctx.destination);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.08);
    osc2.stop(now + duration + 0.08);
  }

  playMegaBeamRoar(duration = 1.6) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(55, now);
    sub.frequency.linearRampToValueAtTime(34, now + duration);
    sg.gain.setValueAtTime(0.75, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + duration);
    sub.connect(sg);
    sg.connect(this.ctx.destination);
    sub.start(now);
    sub.stop(now + duration + 0.05);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(900, now);
    bp.frequency.exponentialRampToValueAtTime(180, now + duration);
    bp.Q.value = 1.2;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.65, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.05);
  }

  playExplosion(big = false) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const dur = big ? 1.85 : 0.95;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(big ? 520 : 700, now);
    lp.frequency.exponentialRampToValueAtTime(42, now + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(big ? 0.85 : 0.48, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.05);

    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(big ? 115 : 145, now);
    sub.frequency.exponentialRampToValueAtTime(22, now + dur * 0.7);
    sg.gain.setValueAtTime(big ? 0.72 : 0.38, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.75);
    sub.connect(sg);
    sg.connect(this.ctx.destination);
    sub.start(now);
    sub.stop(now + dur * 0.8);
  }

  playCannonBoom() {
    this.playExplosion(false);
  }

  playGunshot(loud = false) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(loud ? 950 : 1200, now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(loud ? 0.55 : 0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (loud ? 0.28 : 0.17));
    src.connect(bp);
    bp.connect(g);
    g.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.3);
  }

  playSwordSwing() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(700, now);
    bp.frequency.exponentialRampToValueAtTime(1900, now + 0.12);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.18);
  }

  playSwordClash() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1700 + Math.random() * 500, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.09);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playArrowWhoosh() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2600, now);
    bp.frequency.exponentialRampToValueAtTime(900, now + 0.14);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.16);
  }

  playFootstep() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(90 + Math.random() * 25, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.06);
    g.gain.setValueAtTime(0.05, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  playSuryaCharge(duration = 2.4) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;

    // Deep earthquake rumble noise
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(110, now);
    lp.frequency.exponentialRampToValueAtTime(340, now + duration);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.08, now);
    ng.gain.linearRampToValueAtTime(0.45, now + duration * 0.88);
    ng.gain.exponentialRampToValueAtTime(0.001, now + duration + 0.15);
    src.connect(lp);
    lp.connect(ng);
    ng.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.2);

    // Ascending celestial golden-chord oscillators
    [1, 1.5, 2].forEach((mult, idx) => {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = idx === 1 ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(110 * mult, now);
      osc.frequency.exponentialRampToValueAtTime(440 * mult, now + duration);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(600, now);
      filter.frequency.exponentialRampToValueAtTime(2200, now + duration);
      g.gain.setValueAtTime(0.02, now);
      g.gain.linearRampToValueAtTime(idx === 1 ? 0.09 : 0.13, now + duration * 0.9);
      g.gain.exponentialRampToValueAtTime(0.001, now + duration + 0.12);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.15);
    });
  }

  playNuclearBoom() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;

    // Massive layered sub-bass shockwave (75Hz -> 18Hz over 3.5s)
    const sub = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(75, now);
    sub.frequency.exponentialRampToValueAtTime(18, now + 3.5);
    subG.gain.setValueAtTime(0.85, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 3.6);
    sub.connect(subG);
    subG.connect(this.ctx.destination);
    sub.start(now);
    sub.stop(now + 3.7);

    // Roaring low-pass explosion noise tail (4.0s)
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(900, now);
    lp.frequency.exponentialRampToValueAtTime(140, now + 3.8);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.75, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 4.0);
    src.connect(lp);
    lp.connect(ng);
    ng.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 4.1);
  }
}
