// Hava Piyanosu — ana akış
import { CONFIG } from "./config.js";
import { AirPiano } from "./piano-logic.js";
import { Synth } from "./audio.js";
import { SensorHub } from "./sensors.js";

const $ = (s, r = document) => r.querySelector(s);
const app = $("#app");
const KEYS = CONFIG.keys;
const N = KEYS.length;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const fullLabel = (k) => (k.sub ? `${k.label} (${k.sub})` : k.label);

// Görevlinin kaydettiği eşik (yalnızca bu tarayıcıda; yoksa config.js)
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
};
let baseThreshold = Number(store.get("hp.threshold")) || CONFIG.threshold;

const piano = new AirPiano({ keyCount: N, threshold: baseThreshold, hysteresis: CONFIG.hysteresis, rangeMax: CONFIG.rangeMax });
const synth = new Synth(CONFIG.volume);
const hub = new SensorHub(N, { baudRate: CONFIG.serial.baudRate, timeoutMs: CONFIG.sensorTimeoutMs });

/* ------------------------------------------------------------------ */
/* Tuşlar                                                               */
/* ------------------------------------------------------------------ */
const keyEls = KEYS.map((k, i) => {
  const el = document.createElement("div");
  el.className = "key";
  el.style.setProperty("--c", k.color);
  el.innerHTML = `<div class="tube"><div class="fill"></div><div class="thr"><span></span></div><div class="dist"></div></div><div class="label">${k.label}${k.sub ? `<small>${k.sub}</small>` : ""}</div>`;
  $("#keys").append(el);
  const s = document.createElement("div");
  s.className = "sensor";
  s.style.setProperty("--c", k.color);
  s.innerHTML = `<span class="chip"></span>SENSÖR ${i + 1}`;
  $("#sensors").append(s);
  return { el, tube: $(".tube", el), dist: $(".dist", el), thrLabel: $(".thr span", el), sensor: s };
});

const closeness = (d) => (Number.isFinite(d) ? clamp((CONFIG.rangeMax - d) / CONFIG.rangeMax) : 0);

function applyThreshold(t) {
  piano.setThreshold(t);
  keyEls.forEach((k) => { k.el.style.setProperty("--t", closeness(t)); k.thrLabel.textContent = `Eşik ${t} cm`; });
  $("#rdThr").textContent = `${t} cm`;
  $("#ruleThr").textContent = `${t} cm`;
}

function burst(i) {
  const n = document.createElement("span");
  n.className = "burst";
  n.textContent = Math.random() < 0.5 ? "♪" : "♫";
  n.style.setProperty("--dx", `${(Math.random() - 0.5) * 80}px`);
  keyEls[i].el.append(n);
  setTimeout(() => n.remove(), 1300);
}

/* ------------------------------------------------------------------ */
/* Adımlar                                                              */
/* ------------------------------------------------------------------ */
const QUESTIONS = [
  {
    q: "Bu piyano öğreniyor mu?",
    options: ["Öğreniyor", "Kurala uyuyor"],
    correct: 1,
    ok: "Doğru! Piyano öğrenmiyor, <b>kurala uyuyor</b>: aynı mesafe her zaman aynı notayı çalar. Eşiği değiştiren de bir <b>insandı</b>.",
    no: "Aslında öğrenmiyor. Kaç kez denersen dene aynı mesafe aynı notayı çaldı; eşiği değiştiren de bir insandı. Piyano <b>kurala uyuyor</b>.",
  },
  {
    q: "Sensörlü musluk elini görünce su akıtıyor. Sence bu yapay zekâ mı?",
    options: ["Kural tabanlı", "Yapay zekâ"],
    correct: 0,
    ok: "Doğru! İçinde “El yakınsa su aksın” diye bir <b>kural</b> var — tıpkı bu piyano gibi.",
    no: "Aslında <b>kural tabanlı</b>: “El sensöre yakınsa su aksın.” Öğrenme yok, tıpkı bu piyano gibi.",
  },
  {
    q: "Telefon, yüzünü tanıyarak kilidi açıyor. Sence bu yapay zekâ mı?",
    options: ["Kural tabanlı", "Yapay zekâ"],
    correct: 1,
    ok: "Doğru! Yüz tanıma, binlerce örnekten <b>öğrenilmiş bir model</b> kullanır. Tek bir mesafe kuralıyla yapılamaz.",
    no: "Bu sefer <b>yapay zekâ</b>: yüz tanıma, binlerce yüz örneğinden öğrenilmiş bir model kullanır. Tek bir basit kuralla yapılamaz.",
  },
];

const FLOW_FOR_STEP = { 1: [0, 1], 2: [2], 3: [3], 4: [4] };

const state = {
  step: 1,
  completed: false,
  advanceTimer: 0,
  dirty: false,
  lastHandAt: performance.now(),
  played: new Set(),
  log: [],
  streak: { key: -1, count: 0 },
  exp: { silentBetween: false, note: false },
  q: 0,
  answering: false,
  hold: [0, 0],
  answers: [],
};

const task = $("#task");

function setStep(n) {
  clearTimeout(state.advanceTimer);
  if (state.step === 3 && n !== 3) applyThreshold(baseThreshold); // deney bitince kural eski haline
  state.step = n;
  state.completed = false;
  app.dataset.step = n;
  piano.reset();
  document.querySelectorAll(".flow .f").forEach((f) => {
    const k = +f.dataset.f;
    f.classList.toggle("active", FLOW_FOR_STEP[n].includes(k));
    f.classList.toggle("done", k < Math.min(...FLOW_FOR_STEP[n]));
  });
  if (n === 1) state.played.clear();
  if (n === 2) { state.log = []; state.streak = { key: -1, count: 0 }; }
  if (n === 3) {
    state.log = [];
    state.exp = { silentBetween: false, note: false };
    applyThreshold(CONFIG.experimentThreshold);
    toast(`Bir insan kuralı değiştirdi: eşik artık ${CONFIG.experimentThreshold} cm`);
  }
  if (n === 4) { state.q = 0; state.answers = []; }
  state.answering = n === 4;
  $("#zones").hidden = n !== 4;
  renderTask();
}

function completeStep(html) {
  if (state.completed) return;
  state.completed = true;
  state.dirty = true;
  renderTask(html);
  const bar = document.createElement("div");
  bar.className = "advance";
  bar.style.animationDuration = `${CONFIG.advanceDelayMs}ms`;
  task.append(bar);
  state.advanceTimer = setTimeout(() => setStep(state.step + 1), CONFIG.advanceDelayMs);
}

function logHtml() {
  return state.log
    .slice(-4)
    .reverse()
    .map((e) => (e.type === "note"
      ? `<div class="n"><span>${e.d} cm → ${fullLabel(KEYS[e.key])}</span><span>✓ çaldı</span></div>`
      : `<div class="s"><span>${e.d} cm → ${fullLabel(KEYS[e.key])}</span><span>✗ sessiz</span></div>`))
    .join("");
}

function renderTask(doneHtml) {
  const s = state.step;
  const t = piano.threshold;
  if (s === 1) {
    const chips = KEYS.map((k, i) => `<span class="chip ${state.played.has(i) ? "done" : ""}" style="--c:${k.color}">${fullLabel(k)}</span>`).join("");
    task.innerHTML = `
      <div class="t-num">1</div>
      <div><h3>Havada Çal</h3>
        <p>${doneHtml ?? `Elini tuşların üzerine yaklaştır — <b>dokunma!</b> Nota hangi mesafede çalıyor? Çubuk <b>beyaz çizgiyi</b> geçince ne oluyor? <b>3 farklı nota</b> çal.`}</p>
        <div class="chips">${chips}</div></div>
      <div></div>`;
  } else if (s === 2) {
    task.innerHTML = `
      <div class="t-num">2</div>
      <div><h3>Tekrar Dene</h3>
        <p>${doneHtml ?? `Aynı hareketi tekrar yap: <b>aynı tuşa, aynı mesafeden 3 kez</b> yaklaş. Ses değişiyor mu? Sonra elini eşiğin biraz <b>üstünde</b> tut — ne oluyor?`}</p></div>
      <div class="log">${logHtml()}</div>`;
  } else if (s === 3) {
    task.innerHTML = `
      <div class="t-num">3</div>
      <div><h3>Eşiği Değiştir <span class="badge">Eşik: ${baseThreshold} → ${t} cm</span></h3>
        <p>${doneHtml ?? `Kuralı bir insan değiştirdi! Elini az önce nota çalan mesafede (<b>${t + 2}–${baseThreshold} cm</b>) tut. Şimdi çalıyor mu? Sonra iyice yaklaş.`}</p></div>
      <div class="log">${logHtml()}</div>`;
  } else {
    renderQuestion();
  }
}

function renderQuestion(feedback) {
  if (state.q >= QUESTIONS.length) {
    $("#zones").hidden = true;
    state.answering = false;
    const right = state.answers.filter(Boolean).length;
    task.innerHTML = `
      <div class="t-num">✓</div>
      <div><h3>Ne Fark Ettin? <small style="font-size:.6em;color:var(--dim)">(${right}/${QUESTIONS.length} doğru)</small></h3>
        <div class="summary">
          <span>Mesafe sensörü uzaklığı ölçer.</span><span>Eşik değeri davranışı belirler.</span>
          <span>Aynı giriş, aynı çıkış verir.</span><span>Bu sistem yapay zekâ kullanmaz.</span>
        </div></div>
      <div class="slogan">Aynı hareket, aynı sonuç.</div>`;
    state.advanceTimer = setTimeout(() => setStep(1), 20000);
    return;
  }
  const Q = QUESTIONS[state.q];
  if (!feedback) document.querySelectorAll(".zone").forEach((z, i) => {
    z.className = "zone";
    z.style.setProperty("--p", 0);
    $("b", z).textContent = Q.options[i];
    $("small", z).textContent = "Elini bu tarafa yaklaştır ve tut";
  });
  task.innerHTML = `
    <div class="t-num">4</div>
    <div><h3>Düşün ve Karar Ver <small style="font-size:.6em;color:var(--dim)">Soru ${state.q + 1}/${QUESTIONS.length}</small></h3>
      <p>${feedback ?? `<b>${Q.q}</b><br>Cevabını seçmek için elini o tarafın tuşlarına yaklaştır ve 2 saniye tut.`}</p></div>
    <div></div>`;
}

function answer(choice) {
  const Q = QUESTIONS[state.q];
  const ok = choice === Q.correct;
  state.answers.push(ok);
  state.answering = false;
  state.dirty = true;
  synth.chime(ok);
  document.querySelectorAll(".zone").forEach((z, i) => {
    z.classList.remove("active");
    if (i === Q.correct) z.classList.add("correct");
    else if (i === choice) z.classList.add("wrong");
    if (i === Q.correct) $("small", z).textContent = "✓ Doğru cevap";
  });
  renderQuestion(`<span class="${ok ? "ok" : ""}">${ok ? "✓ " : ""}</span>${ok ? Q.ok : Q.no}`);
  const bar = document.createElement("div");
  bar.className = "advance";
  bar.style.animationDuration = "7000ms";
  task.append(bar);
  state.advanceTimer = setTimeout(() => {
    state.q++;
    state.hold = [0, 0];
    state.answering = state.q < QUESTIONS.length;
    renderQuestion();
  }, 7000);
}

/* Olaylar: kuralın ürettiği nota / sessiz olayları */
function onEvent(e) {
  if (state.step === 4) return; // soru adımında piyano susar, eller cevap seçer
  if (e.type === "note") {
    synth.play(KEYS[e.key].freq);
    burst(e.key);
  }
  state.dirty = true;
  if (state.completed) return;

  if (state.step === 1 && e.type === "note") {
    state.played.add(e.key);
    renderTask();
    if (state.played.size >= 3) completeStep(`Harika! Nota, çubuk <b>beyaz çizgiyi (eşiği)</b> geçince çalıyor. Mesafe < ${piano.threshold} cm → nota.`);
  } else if (state.step === 2) {
    state.log.push(e);
    if (e.type === "note") {
      state.streak = e.key === state.streak.key ? { key: e.key, count: state.streak.count + 1 } : { key: e.key, count: 1 };
    }
    renderTask();
    if (state.streak.count >= 3) {
      const label = fullLabel(KEYS[state.streak.key]);
      completeStep(`<span class="ok">✓ Her seferinde ${label} çaldı!</span> <b>Aynı giriş → aynı çıkış.</b> Piyano hiç değişmedi; hep aynı kurala uydu.`);
    }
  } else if (state.step === 3) {
    state.log.push(e);
    if (e.type === "silent" && e.d >= piano.threshold && e.d < baseThreshold) state.exp.silentBetween = true;
    if (e.type === "note") state.exp.note = true;
    renderTask();
    if (state.exp.silentBetween && state.exp.note) {
      completeStep(`<span class="ok">✓ Eşik değişince davranış da değişti!</span> Önce ${baseThreshold} cm'de çalan nota artık susuyor. Kuralı <b>bir insan değiştirdi</b> — piyano kendi kendine öğrenmedi.`);
    }
  }
}

/* Adım 4: cevap bölgeleri (sol yarı / sağ yarı) */
function updateZones(dist, dt) {
  if (!state.answering) return;
  const half = Math.ceil(N / 2);
  const zMin = [Math.min(...dist.slice(0, half)), Math.min(...dist.slice(half))];
  let active = -1;
  if (Math.min(...zMin) < baseThreshold) active = zMin[0] <= zMin[1] ? 0 : 1;
  const zones = document.querySelectorAll(".zone");
  zones.forEach((z, i) => {
    state.hold[i] = i === active ? state.hold[i] + dt : 0;
    const p = clamp(state.hold[i] / CONFIG.answerHoldMs);
    z.style.setProperty("--p", p);
    z.classList.toggle("active", i === active);
  });
  if (active >= 0 && state.hold[active] >= CONFIG.answerHoldMs) answer(active);
}

/* ------------------------------------------------------------------ */
/* Ana döngü                                                            */
/* ------------------------------------------------------------------ */
const rdDist = $("#rdDist");
const verdict = $("#verdict");
const sensorCard = $(".sensor-card");
let lastFrame = performance.now();

function frame(now) {
  requestAnimationFrame(frame);
  const dt = now - lastFrame;
  lastFrame = now;
  const dist = hub.read();

  const events = piano.update(dist);
  events.forEach(onEvent);
  updateZones(dist, dt);

  // Göstergeler
  let nearest = -1;
  dist.forEach((d, i) => {
    const k = keyEls[i];
    const inRange = d <= CONFIG.rangeMax;
    k.el.style.setProperty("--v", closeness(d).toFixed(3));
    k.dist.textContent = inRange ? `${Math.floor(d)} cm` : "";
    k.el.classList.toggle("near", inRange);
    k.el.classList.toggle("on", piano.keys[i].on && state.step !== 4);
    k.sensor.classList.toggle("active", inRange);
    if (inRange && (nearest < 0 || d < dist[nearest])) nearest = i;
  });

  if (nearest >= 0) {
    state.lastHandAt = now;
    const d = Math.floor(dist[nearest]);
    const t = piano.threshold;
    rdDist.textContent = `${d} cm`;
    sensorCard.classList.add("live");
    if (dist[nearest] < t) { verdict.className = "verdict play"; verdict.textContent = `✓ ${d} < ${t} → Nota çalar (${fullLabel(KEYS[nearest])})`; }
    else { verdict.className = "verdict silent"; verdict.textContent = `✗ ${d} ≥ ${t} → Sessiz`; }
  } else {
    rdDist.textContent = "—";
    sensorCard.classList.remove("live");
    verdict.className = "verdict";
    verdict.textContent = "Elini bir tuşa yaklaştır";
  }

  // Kimse yoksa başa dön (sıradaki öğrenci için)
  if (state.dirty && now - state.lastHandAt > CONFIG.idleResetSeconds * 1000) resetSession(true);

  updateConn(now);
  if (!$("#staff").hidden) updateStaffLive(dist);
}

function resetSession(auto) {
  state.dirty = false;
  hub.clearSim();
  setStep(1);
  if (auto) toast("Yeni keşifçi bekleniyor 🎵");
}

/* ------------------------------------------------------------------ */
/* Bağlantı durumu                                                      */
/* ------------------------------------------------------------------ */
let connShown = "";
function updateConn() {
  let cls, text;
  if (hub.connected) { cls = "ok"; text = "Sensörler bağlı"; }
  else if (hub.status === "connected" || hub.status === "lost") { cls = "bad"; text = "Sensör verisi gelmiyor"; }
  else { cls = "sim"; text = "Simülasyon — fareyle dene"; }
  const key = cls + text;
  if (key === connShown) return;
  connShown = key;
  $("#conn").className = `conn ${cls}`;
  $("#connText").textContent = text;
  $("#stStatus").textContent = {
    ok: "✓ Sensör kartı bağlı, veri geliyor.",
    bad: "✗ Kart bağlıydı ama veri gelmiyor. USB kablosunu kontrol edin ya da yeniden bağlanın.",
    sim: hub.serialSupported
      ? "Sensör kartı bağlı değil — simülasyon modu. Kartı takıp “Sensör kartına bağlan”a basın (yalnızca ilk sefer; sonra otomatik bağlanır)."
      : "Bu tarayıcı USB sensör bağlantısını desteklemiyor. Chrome veya Edge kullanın. Şimdilik simülasyon modu.",
  }[cls];
}

/* ------------------------------------------------------------------ */
/* Simülasyon: fare ve klavye                                            */
/* ------------------------------------------------------------------ */
keyEls.forEach((k, i) => {
  k.tube.addEventListener("pointermove", (e) => {
    const r = k.tube.getBoundingClientRect();
    const frac = clamp((r.bottom - e.clientY) / r.height); // 0 = alt (sensöre yakın)
    hub.setSim(i, Math.max(1, frac * CONFIG.rangeMax));
  });
  k.tube.addEventListener("pointerleave", () => hub.setSim(i, Infinity));
});
// Adım 4'te bölgeler tuşların üstünü kapladığı için fareyi bölgelerden de oku
document.querySelectorAll(".zone").forEach((z, zi) => {
  z.addEventListener("pointermove", () => {
    const half = Math.ceil(N / 2);
    for (let i = 0; i < N; i++) hub.setSim(i, i === (zi === 0 ? 1 : half + 1) ? 8 : Infinity);
  });
  z.addEventListener("pointerleave", () => hub.clearSim());
});

const SIM_KEYS = ["a", "s", "d", "f", "g", "h", "j", "k", "l"].slice(0, N);
window.addEventListener("keydown", (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  const si = SIM_KEYS.indexOf(k);
  if (si >= 0) hub.setSim(si, e.shiftKey ? baseThreshold + 5 : 10);
  else if (k >= "1" && k <= "4") setStep(+k);
  else if (k === "r") resetSession(false);
  else if (k === "p") toggleStaff();
});
window.addEventListener("keyup", (e) => {
  const si = SIM_KEYS.indexOf(e.key.toLowerCase());
  if (si >= 0) hub.setSim(si, Infinity);
});

/* ------------------------------------------------------------------ */
/* Görevli paneli                                                       */
/* ------------------------------------------------------------------ */
function toggleStaff(show = $("#staff").hidden) {
  $("#staff").hidden = !show;
  $("#stThr").value = baseThreshold;
  $("#stThrVal").textContent = baseThreshold;
}
$("#gear").onclick = () => toggleStaff(true);
$("#stClose").onclick = () => toggleStaff(false);
$("#stConnect").onclick = async () => {
  try { await hub.requestConnect(); toast("Sensör kartı bağlandı"); }
  catch (e) { if (e.name !== "NotFoundError") $("#stStatus").textContent = `✗ ${e.message}`; }
};
$("#stSound").onclick = () => { synth.resume(); KEYS.forEach((k, i) => setTimeout(() => synth.play(k.freq), i * 220)); };
$("#stReset").onclick = () => { toggleStaff(false); resetSession(false); };
$("#stThr").oninput = (e) => {
  baseThreshold = +e.target.value;
  $("#stThrVal").textContent = baseThreshold;
  store.set("hp.threshold", baseThreshold);
  if (state.step !== 3) applyThreshold(baseThreshold);
};
function updateStaffLive(dist) {
  $("#stLive").innerHTML = dist.map((d, i) => `<div>${fullLabel(KEYS[i])}<br>${Number.isFinite(d) ? d.toFixed(1) : "—"}</div>`).join("");
}

/* ------------------------------------------------------------------ */
/* Ses kilidi                                                           */
/* ------------------------------------------------------------------ */
async function unlockAudio() {
  try { await synth.resume(); } catch {}
  $("#unlock").hidden = synth.ready;
}
["pointerdown", "keydown"].forEach((ev) => window.addEventListener(ev, unlockAudio));

let toastTimer;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 3000);
}

/* ------------------------------------------------------------------ */
/* Başlat                                                               */
/* ------------------------------------------------------------------ */
if (hub.serialSupported) {
  navigator.serial.addEventListener("connect", () => hub.autoConnect());
  navigator.serial.addEventListener("disconnect", () => hub.setStatus("lost"));
  hub.autoConnect().catch(() => {});
}
// Test/geliştirme için: window.hp.sim(tuşNo, cm)
window.hp = { sim: (i, d) => hub.setSim(i, d), clear: () => hub.clearSim(), step: setStep };

applyThreshold(baseThreshold);
setStep(1);
unlockAudio();
setTimeout(() => { if (!synth.ready) $("#unlock").hidden = false; }, 600);
requestAnimationFrame(frame);
