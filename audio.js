// Basit piyano benzeri ses (ses dosyası gerekmez, Web Audio ile üretilir)
export class Synth {
  constructor(volume = 0.7) {
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    this.out = this.ctx.createDynamicsCompressor();
    this.master = this.ctx.createGain();
    this.master.gain.value = volume;
    this.master.connect(this.out);
    this.out.connect(this.ctx.destination);
  }

  get ready() { return this.ctx.state === "running"; }
  resume() { return this.ctx.resume(); }

  play(freq) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    const note = this.ctx.createGain();
    note.gain.setValueAtTime(0.0001, t);
    note.gain.exponentialRampToValueAtTime(0.9, t + 0.008);
    note.gain.exponentialRampToValueAtTime(0.25, t + 0.35);
    note.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
    const tone = this.ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.setValueAtTime(freq * 8, t);
    tone.frequency.exponentialRampToValueAtTime(freq * 2.5, t + 1.2);
    tone.connect(note);
    note.connect(this.master);
    // harmonikler: piyanoya yakın bir tını
    [[1, 0.55, "triangle"], [2, 0.22, "sine"], [3, 0.1, "sine"], [4, 0.05, "sine"]].forEach(([h, g, type]) => {
      const o = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      o.type = type;
      o.frequency.value = freq * h * (1 + (h - 1) * 0.0008);
      og.gain.value = g;
      o.connect(og).connect(tone);
      o.start(t);
      o.stop(t + 2.3);
    });
  }

  // Cevap seçildiğinde kısa onay sesi
  chime(ok = true) {
    if (!this.ready) return;
    const seq = ok ? [523.25, 659.25, 783.99] : [392, 329.63];
    seq.forEach((f, i) => setTimeout(() => this.play(f), i * 110));
  }
}
