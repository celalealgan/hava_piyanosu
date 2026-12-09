// Hava Piyanosu — ayarlar. Duvar kurulumunda yalnızca bu dosyayla oynamak yeterli olmalı.
export const CONFIG = {
  // Tuşlar (soldan sağa, sensör sırasıyla aynı)
  keys: [
    { id: "do", label: "DO", freq: 261.63, color: "#34e3ff" },
    { id: "re", label: "RE", freq: 293.66, color: "#3ee07a" },
    { id: "mi", label: "Mİ", freq: 329.63, color: "#ffc93c" },
    { id: "fa", label: "FA", freq: 349.23, color: "#ff6b8a" },
    { id: "sol", label: "SOL", freq: 392.0, color: "#ff4fd8" },
    { id: "la", label: "LA", freq: 440.0, color: "#a879ff" },
    { id: "si", label: "Sİ", freq: 493.88, color: "#5b8cff" },
    { id: "do2", label: "DO", sub: "ince", freq: 523.25, color: "#9ff3ff" },
  ],

  // KURAL: mesafe < eşik ise nota çalar (cm)
  threshold: 15,
  // Titreşimi önlemek için: nota, mesafe eşik + bu değeri geçince "bırakılmış" sayılır
  hysteresis: 2,
  // Bu mesafeden uzaktaki el "yok" sayılır; göstergelerin üst sınırı (cm)
  rangeMax: 40,
  // Sensörün güvenilir ölçemediği yakınlık (cm) — bunun altı da geçerli sayılır
  rangeMin: 2,

  // Adım 3 "Eşiği Değiştir" deneyinde kullanılacak yeni eşik (cm)
  experimentThreshold: 8,

  // Adım 4: cevabı seçmek için elin bir bölgede tutulma süresi (ms)
  answerHoldMs: 1500,
  // Görev tamamlanınca bir sonraki adıma geçmeden önce bekleme (ms)
  advanceDelayMs: 4500,
  // Kimse yoksa (el algılanmazsa) kaç saniye sonra başa dönülsün
  idleResetSeconds: 30,

  // Sensör kartı (Arduino/ESP32) bağlantısı
  serial: { baudRate: 115200 },
  // Bu kadar ms veri gelmezse "bağlantı koptu" sayılır
  sensorTimeoutMs: 1500,

  volume: 0.7,
};
