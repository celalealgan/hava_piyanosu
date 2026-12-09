/*
  HAVA PİYANOSU — 8 adet HC-SR04 ultrasonik mesafe sensörü (EKONOMİK SEÇENEK)

  Not: Ultrasonik sensörlerin ses ışını geniştir; yan yana sensörler birbirini
  etkileyebilir. Bu yüzden sensörler SIRAYLA ölçülür (saniyede ~13 tur).
  Sensörler arasında en az 10–12 cm bırakın. Daha kararlı sonuç için VL53L0X önerilir.

  Kart: Arduino Uno / Nano / Mega (5V). Ek kütüphane gerekmez.

  BAĞLANTI (her sensör):  VCC → 5V,  GND → GND,  TRIG → TRIG_PINS[i],  ECHO → ECHO_PINS[i]
  Soldan sağa: DO, RE, Mİ, FA, SOL, LA, Sİ, ince DO
  8 sensör 16 pin ister: Uno/Nano'da A0–A3 de dijital pin olarak kullanılır.

  Bilgisayara gönderilen satır (115200 baud):
    M,12.3,45.0,999,999,30.5,999,999,999      (cm, 999 = el yok)
*/

const uint8_t N = 8;
const uint8_t TRIG_PINS[N] = {2, 4, 6, 8, 10, 12, A0, A2};
const uint8_t ECHO_PINS[N] = {3, 5, 7, 9, 11, 13, A1, A3};
const float MAX_CM = 50.0;                       // bundan uzak = el yok
const unsigned long TIMEOUT_US = MAX_CM * 58 + 500;

float measure(uint8_t i) {
  digitalWrite(TRIG_PINS[i], LOW);
  delayMicroseconds(3);
  digitalWrite(TRIG_PINS[i], HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PINS[i], LOW);
  unsigned long us = pulseIn(ECHO_PINS[i], HIGH, TIMEOUT_US);
  if (us == 0) return 999;
  float cm = us / 58.0;
  return (cm < 2 || cm > MAX_CM) ? 999 : cm;
}

void setup() {
  Serial.begin(115200);
  for (uint8_t i = 0; i < N; i++) {
    pinMode(TRIG_PINS[i], OUTPUT);
    pinMode(ECHO_PINS[i], INPUT);
  }
}

void loop() {
  float d[N];
  for (uint8_t i = 0; i < N; i++) {
    d[i] = measure(i);
    delay(6);  // önceki sensörün yankısı sönsün
  }
  Serial.print("M");
  for (uint8_t i = 0; i < N; i++) {
    Serial.print(",");
    if (d[i] >= 999) Serial.print("999");
    else Serial.print(d[i], 1);
  }
  Serial.println();
}
