// KURAL TABANLI SİSTEM — bu piyanonun "beyni" bu kadar.
// Yapay zekâ yok, öğrenme yok: aynı mesafe her zaman aynı sonucu verir.
//
//   mesafe < eşik           → nota çalar
//   mesafe > eşik + tampon  → tuş bırakılmış sayılır (yeniden çalmaya hazır)

export class AirPiano {
  constructor({ keyCount, threshold, hysteresis, rangeMax }) {
    this.threshold = threshold;
    this.hysteresis = hysteresis;
    this.rangeMax = rangeMax;
    this.keys = Array.from({ length: keyCount }, () => ({
      on: false, // şu an eşiğin altında mı
      inRange: false, // el sensörün görüş alanında mı
      minD: Infinity, // bu yaklaşmadaki en yakın mesafe
      played: false, // bu yaklaşmada en az bir kez çaldı mı
    }));
  }

  setThreshold(t) { this.threshold = t; }

  /** Kuralın kendisi */
  rule(d) { return d < this.threshold; }

  /**
   * Yeni mesafe ölçümlerini işler, olayları döndürür:
   *  {type:"note", key, d}   — nota çaldı
   *  {type:"silent", key, d} — el yaklaştı ama eşiği geçmedi (en yakın mesafe d)
   */
  update(distances) {
    const events = [];
    distances.forEach((d, i) => {
      const k = this.keys[i];
      // görüş alanı (yaklaşma) takibi
      if (d <= this.rangeMax) {
        if (!k.inRange) { k.inRange = true; k.minD = d; k.played = false; }
        k.minD = Math.min(k.minD, d);
      } else if (k.inRange && d > this.rangeMax + this.hysteresis) {
        k.inRange = false;
        if (!k.played) events.push({ type: "silent", key: i, d: Math.floor(k.minD) });
      }
      // eşik kuralı
      if (!k.on && this.rule(d)) {
        k.on = true;
        k.played = true;
        events.push({ type: "note", key: i, d: Math.floor(d) });
      } else if (k.on && d > this.threshold + this.hysteresis) {
        k.on = false;
      }
    });
    return events;
  }

  reset() {
    for (const k of this.keys) Object.assign(k, { on: false, inRange: false, minD: Infinity, played: false });
  }
}
