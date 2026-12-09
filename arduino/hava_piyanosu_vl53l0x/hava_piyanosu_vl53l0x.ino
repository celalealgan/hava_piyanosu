/*
  HAVA PİYANOSU — 8 adet VL53L0X lazer mesafe sensörü (ÖNERİLEN)

  Neden VL53L0X? Işını dar olduğu için yan yana 8 sensör birbirini karıştırmaz,
  el için 2–100 cm arası hızlı ve kararlı ölçüm verir.

  Kart: Arduino Uno / Nano / Mega veya ESP32
  Kütüphane: Arduino IDE → Kütüphane Yöneticisi → "VL53L0X" (yazar: Pololu) yükleyin.

  BAĞLANTI (8 sensörün hepsi aynı I2C hattını paylaşır):
    Sensör VIN  → 5V (Uno/Nano) veya 3.3V (ESP32)
    Sensör GND  → GND
    Sensör SDA  → A4 (Uno/Nano) | 20 (Mega) | GPIO21 (ESP32)
    Sensör SCL  → A5 (Uno/Nano) | 21 (Mega) | GPIO22 (ESP32)
    Sensör XSHUT → her sensör için AYRI pin (aşağıdaki XSHUT_PINS dizisi, soldan sağa DO..ince DO)

  Bilgisayara gönderilen satır (115200 baud):
    M,12.3,45.0,999,999,30.5,999,999,999      (cm, 999 = el yok)
*/

#include <Wire.h>
#include <VL53L0X.h>

const uint8_t N = 8;
// Soldan sağa: DO, RE, Mİ, FA, SOL, LA, Sİ, ince DO  (ESP32 için örn. {16,17,18,19,23,25,26,27})
const uint8_t XSHUT_PINS[N] = {2, 3, 4, 5, 6, 7, 8, 9};
const uint16_t MAX_MM = 1000;  // bundan uzak ölçümler "el yok" sayılır

VL53L0X sensors[N];
bool ok[N];

void setup() {
  Serial.begin(115200);
  Wire.begin();

  // Hepsini kapat, sonra tek tek açıp her birine farklı adres ver
  for (uint8_t i = 0; i < N; i++) {
    pinMode(XSHUT_PINS[i], OUTPUT);
    digitalWrite(XSHUT_PINS[i], LOW);
  }
  delay(20);

  for (uint8_t i = 0; i < N; i++) {
    pinMode(XSHUT_PINS[i], INPUT);  // sensör kartındaki direnç XSHUT'u yukarı çeker → sensör açılır
    delay(15);
    sensors[i].setTimeout(60);
    ok[i] = sensors[i].init();
    if (ok[i]) {
      sensors[i].setAddress(0x30 + i);
      sensors[i].setMeasurementTimingBudget(25000);  // 25 ms: hızlı ve yeterince kararlı
      sensors[i].startContinuous();
    } else {
      Serial.print("E,sensor ");
      Serial.print(i + 1);
      Serial.println(" bulunamadi");
    }
  }
}

void loop() {
  Serial.print("M");
  for (uint8_t i = 0; i < N; i++) {
    Serial.print(",");
    if (!ok[i]) { Serial.print("999"); continue; }
    uint16_t mm = sensors[i].readRangeContinuousMillimeters();
    if (sensors[i].timeoutOccurred() || mm == 0 || mm >= MAX_MM) Serial.print("999");
    else Serial.print(mm / 10.0, 1);
  }
  Serial.println();
}
