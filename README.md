# Hava Piyanosu (Modül 3)

Dokunmadan çalınan 8 tuşlu piyano (DO RE Mİ FA SOL LA Sİ DO — tam bir oktav). Her tuşun altındaki mesafe sensörü elin uzaklığını ölçer;
**mesafe < eşik** ise nota çalar. İstasyonun amacı: akıllı görünen her sistemin yapay zekâ
olmadığını, bunun **kural tabanlı** bir sistem olduğunu deneyimletmek.

Bu proje diğer modüllerden **bağımsızdır**; kendi klasöründe, internet olmadan çalışır.

## Dosyalar
| Dosya | Görevi |
|---|---|
| `index.html`, `style.css` | Arayüz (1920×1080 yatay; dikey ekrana da uyar) |
| `app.js` | Adım akışı, sorular, simülasyon, görevli paneli |
| `piano-logic.js` | **Kuralın kendisi** (`mesafe < eşik → nota`). Öğrencilere gösterilebilecek kadar kısa. |
| `sensors.js` | Sensör kartından USB (Web Serial) ile veri okuma + simülasyon |
| `audio.js` | Piyano sesi (ses dosyası gerekmez) |
| `config.js` | **Ayarlar:** eşik, tuş renkleri/notaları, süreler |
| `arduino/` | Sensör kartı kodları (VL53L0X önerilen, HC-SR04 ekonomik) |

## Çalıştırma
- **Windows:** `BASLAT-Windows.bat` dosyasına çift tıklayın (bir kez Python kurulumu gerekir).
- **Mac:** Terminal'de: `cd ~/Desktop/hava-piyanosu && python3 sunucu.py`, sonra Chrome'da `http://localhost:8083/`

`sunucu.py` tarayıcıya dosyaları hafızaya almamasını söyler; böylece güncellenen dosyalar hemen görünür.

Ayrıntılı adımlar: `NASIL-ACILIR-Windows.docx`, `NASIL-ACILIR-Mac.docx`.
**Tarayıcı: Chrome veya Edge** (USB sensör bağlantısı Safari/Firefox'ta yoktur).

## Sensörsüz deneme (simülasyon)
Sensör kartı bağlı değilse uygulama kendiliğinden simülasyon moduna geçer (sağ üstte turuncu rozet):
- Fareyi bir tuşun üstünde gezdirin: **aşağısı = sensöre yakın**.
- Ya da klavyede **A S D F G H J K** tuşlarını basılı tutun (10 cm). **Shift** ile birlikte: eşiğin üstünde bir mesafe (sessiz).

## Donanım
| Parça | Adet | Not |
|---|---|---|
| VL53L0X lazer mesafe sensörü kartı | 8 | Önerilen. Dar ışın → komşu tuşlar karışmaz. |
| Arduino Nano/Uno (veya ESP32) | 1 | USB ile duvardaki bilgisayara bağlanır |
| Jumper kablolar, USB kablosu | — | |
| *(alternatif)* HC-SR04 ultrasonik sensör | 8 | Ucuz; sensörler arası ≥ 10–12 cm bırakın |

**Yerleşim:** Sensörler ekranın alt kenarına, **her tuşun tam hizasına** konur; elin geleceği yöne bakar.
Sensör sırası soldan sağa DO, RE, Mİ, FA, SOL, LA, Sİ, ince DO olmalı (kodda `XSHUT_PINS` / `TRIG_PINS` sırası).

**Kart kurulumu:**
1. Arduino IDE'yi kurun. VL53L0X için Kütüphane Yöneticisi'nden **“VL53L0X” (Pololu)** kütüphanesini yükleyin.
2. `arduino/hava_piyanosu_vl53l0x/hava_piyanosu_vl53l0x.ino` dosyasını açıp karta yükleyin.
3. Arduino IDE → Seri Port Ekranı (115200) ile kontrol: `M,12.3,999,...` satırları akmalı. **Sonra Seri Port Ekranı'nı kapatın** (port aynı anda tek programa açılır).

**Uygulamaya bağlama (yalnızca ilk sefer):** Uygulamada **P** tuşu (veya sağ alttaki ⚙) → **Sensör kartına bağlan** →
listeden kartı seçin. Sonraki açılışlarda otomatik bağlanır. Sağ üst rozet yeşil **“Sensörler bağlı”** olmalı.

Veri biçimi (başka kart kullanılacaksa): 115200 baud, her satır `M,d1,d2,d3,d4,d5,d6,d7,d8` (cm, `999` = el yok).

## Adım akışı ve kazanımlar
Ekran dokunmatik değildir; öğrenci **her şeyi elini yaklaştırarak** yapar. Görev tamamlanınca sonraki adıma kendiliğinden geçilir.

1. **Havada Çal** — 3 farklı nota çal; çubuk beyaz eşik çizgisini geçince nota çalar. *(3.1)*
2. **Tekrar Dene** — Aynı tuşa aynı mesafeden 3 kez: hep aynı nota → *aynı giriş, aynı çıkış*. Eşik üstündeki denemeler “sessiz” olarak kaydedilir. *(3.2)*
3. **Eşiği Değiştir** — Eşik 15 → 8 cm olur; az önce çalan mesafe artık susar. Kuralı bir insan değiştirdi. *(3.1)*
4. **Düşün ve Karar Ver** — 3 soru; öğrenci elini sol (4 tuş) ya da sağ (4 tuş) tarafa 1,5 sn tutarak cevaplar:
   “Bu piyano öğreniyor mu?”, “Sensörlü musluk yapay zekâ mı?”, “Yüz tanıyarak açılan telefon yapay zekâ mı?” *(3.2, 3.3)*
   Ardından “Ne Fark Ettin?” özeti.

Kimse yoksa (30 sn el algılanmazsa) ekran başa döner.

## Görevli paneli (P tuşu)
Bağlantı durumu, sensör kartına bağlanma, **eşik ayarı** (bu bilgisayarda hatırlanır), 8 sensörün canlı değerleri, ses testi, başa dön.
Klavye: **1–4** adıma git · **R** başa dön · **P** panel.

## Kiosk
Ses tarayıcıda ancak bir tıklamadan sonra açılır; duvarda kiosk modunda Chrome şu bayrakla başlatılmalı:
`--kiosk --autoplay-policy=no-user-gesture-required http://localhost:8083/`
