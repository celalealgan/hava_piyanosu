// Mesafe verisinin kaynağı: (1) USB ile bağlı sensör kartı (Web Serial) veya (2) simülasyon.
//
// Kartın gönderdiği satır biçimi (115200 baud, saniyede ~20–50 satır):
//   M,12.3,45.0,999,999,30.5,999,999,999
// Değerler cm, tuş sırasıyla (8 tuş: DO RE Mİ FA SOL LA Sİ ince-DO). 999 = el yok / ölçüm yok.

export class SensorHub {
  constructor(count, { baudRate, timeoutMs }) {
    this.count = count;
    this.baudRate = baudRate;
    this.timeoutMs = timeoutMs;
    this.hist = Array.from({ length: count }, () => []); // medyan filtresi için son 3 ölçüm
    this.serialValues = new Array(count).fill(Infinity);
    this.simValues = new Array(count).fill(Infinity);
    this.lastDataAt = 0;
    this.port = null;
    this.reader = null;
    this.status = "none"; // none | connecting | connected | lost | error
    this.onStatus = () => {};
    this.errorText = "";
  }

  get serialSupported() { return "serial" in navigator; }
  get connected() { return this.status === "connected" && performance.now() - this.lastDataAt < this.timeoutMs; }

  /** Uygulamanın kullandığı mesafeler (cm). Sensör bağlıysa onlar, değilse simülasyon. */
  read() {
    if (this.connected) return this.serialValues.slice();
    return this.simValues.slice();
  }

  setSim(i, d) { this.simValues[i] = d; }
  clearSim() { this.simValues.fill(Infinity); }

  setStatus(s, err = "") { this.status = s; this.errorText = err; this.onStatus(s); }

  /** Daha önce izin verilmiş bir kart varsa otomatik bağlan (görevli bir kez izin verir). */
  async autoConnect() {
    if (!this.serialSupported) return false;
    const ports = await navigator.serial.getPorts();
    if (!ports.length) return false;
    await this.open(ports[0]);
    return true;
  }

  /** Görevli bir düğmeye bastığında kart seçme penceresini açar. */
  async requestConnect() {
    if (!this.serialSupported) throw new Error("Bu tarayıcı USB sensör bağlantısını desteklemiyor. Chrome veya Edge kullanın.");
    const port = await navigator.serial.requestPort();
    await this.open(port);
  }

  async open(port) {
    await this.close();
    this.setStatus("connecting");
    try {
      await port.open({ baudRate: this.baudRate });
    } catch (e) {
      this.setStatus("error", e.message);
      return;
    }
    this.port = port;
    this.setStatus("connected");
    this.readLoop(port);
  }

  async readLoop(port) {
    const decoder = new TextDecoderStream();
    const closed = port.readable.pipeTo(decoder.writable).catch(() => {});
    this.reader = decoder.readable.getReader();
    let buf = "";
    try {
      for (;;) {
        const { value, done } = await this.reader.read();
        if (done) break;
        buf += value;
        let nl;
        while ((nl = buf.indexOf("\n")) >= 0) {
          this.parseLine(buf.slice(0, nl).trim());
          buf = buf.slice(nl + 1);
        }
        if (buf.length > 1000) buf = "";
      }
    } catch (e) {
      this.setStatus("lost", e.message);
    } finally {
      this.reader?.releaseLock();
      await closed;
    }
  }

  parseLine(line) {
    if (!line.startsWith("M,")) return; // "E,..." gibi kart mesajları yok sayılır
    const parts = line.slice(2).split(",");
    if (parts.length < this.count) return;
    for (let i = 0; i < this.count; i++) {
      let v = parseFloat(parts[i]);
      if (!Number.isFinite(v) || v <= 0 || v >= 999) v = Infinity;
      const h = this.hist[i];
      h.push(v);
      if (h.length > 3) h.shift();
      this.serialValues[i] = [...h].sort((a, b) => a - b)[Math.floor(h.length / 2)];
    }
    this.lastDataAt = performance.now();
    if (this.status !== "connected") this.setStatus("connected");
  }

  async close() {
    try { await this.reader?.cancel(); } catch {}
    try { await this.port?.close(); } catch {}
    this.port = null;
    this.reader = null;
  }
}
