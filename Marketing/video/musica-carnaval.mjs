// Trilha original do vídeo "Carnaval: folia ou sossego?": sintetizada aqui, sem amostras de terceiros (livre de direitos).
// Duas partes:
//  · Folia (0–10 s): marchinha com batucada, 120 BPM em 2/4 (um compasso = 1 s; uma cidade = 2 compassos).
//    Metais com a melodia, tuba, surdo, caixa, tamborim, agogô, ganzá e cavaquinho. Apito no começo,
//    deslize a cada troca de cidade e uma "paradinha" com batida final em 10 s.
//  · Sossego (10–26 s): bossa calma, 80 BPM (um compasso de 4/4 = 3 s; uma cidade = um compasso).
//    Violão de nylon dedilhado, colchão suave, vibrafone e passarinhos; acorde da marca em 20,5 s.
// Uso: node musica-carnaval.mjs [saida.wav]
import { writeFileSync } from 'node:fs';

const SR = 44100;
const DUR = 26;
const N = Math.round(SR * DUR);
const L = new Float32Array(N);
const R = new Float32Array(N);

const midi = (m) => 440 * 2 ** ((m - 69) / 12);
let seed = 2027;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;

function add(t0, len, fn, pan = 0) {
  const s0 = Math.round(t0 * SR);
  const n = Math.round(len * SR);
  const gl = Math.cos(((pan + 1) * Math.PI) / 4);
  const gr = Math.sin(((pan + 1) * Math.PI) / 4);
  for (let i = 0; i < n && s0 + i < N; i++) {
    if (s0 + i < 0) continue;
    const v = fn(i / SR);
    L[s0 + i] += v * gl;
    R[s0 + i] += v * gr;
  }
}
/** Corda dedilhada (Karplus-Strong): violão e cavaquinho */
function pluck(t0, m, len, gain, pan = 0, bright = 0.5) {
  const f = midi(m);
  const p = Math.max(2, Math.round(SR / f));
  const buf = new Float32Array(p);
  for (let i = 0; i < p; i++) buf[i] = rnd() * (0.5 + bright * 0.5);
  let k = 0, last = 0;
  add(t0, len, (t) => {
    const v = buf[k];
    const nx = buf[(k + 1) % p];
    buf[k] = (v * (0.5 + bright * 0.004) + nx * (0.5 - bright * 0.004)) * 0.996;
    k = (k + 1) % p;
    last = last * 0.4 + v * 0.6;
    return last * gain * Math.min(1, (len - t) / 0.05);
  }, pan);
}
const noise = () => rnd();

/* ================================================================== */
/* Parte 1 · Folia (0–10 s): marchinha                                 */
/* ================================================================== */
const Q = 0.5; // semínima
const FOLIA_END = 10;
// Um acorde por compasso (2 semínimas): C, A7, Dm, G7, C, A7, Dm, G7, C, G7
const FCH = [
  { root: 48, tones: [64, 67, 72] },
  { root: 45, tones: [61, 64, 67] },
  { root: 50, tones: [62, 65, 69] },
  { root: 43, tones: [62, 65, 71] },
  { root: 48, tones: [64, 67, 72] },
  { root: 45, tones: [61, 64, 67] },
  { root: 50, tones: [62, 65, 69] },
  { root: 43, tones: [62, 65, 71] },
  { root: 48, tones: [64, 67, 72] },
  { root: 43, tones: [62, 65, 71] },
];

// Metais: dois "trompetes" levemente desafinados, brilho que abre no ataque
function brass(t0, m, len, gain, pan = 0) {
  for (const det of [-0.06, 0.06]) {
    const f = midi(m + det);
    add(t0, len + 0.06, (t) => {
      const a = Math.min(1, t / 0.025);
      const rel = Math.min(1, Math.max(0, (len + 0.06 - t) / 0.06));
      const bright = 1.5 + 6 * Math.exp(-t / 0.12) + 2.5 * a;
      const vib = 1 + 0.004 * Math.sin(2 * Math.PI * 6 * t) * Math.min(1, t / 0.25);
      let s = 0;
      for (let h = 1; h <= 12; h++) s += (Math.sin(2 * Math.PI * f * vib * h * t) / h) * Math.exp(-(h - 1) / bright);
      return s * a * rel * gain;
    }, pan + det * 3);
  }
}
// Melodia original da marchinha: [nota, início em semínimas, duração em semínimas]
const TUNE = [
  [67, 0, 0.5], [72, 0.5, 0.5], [76, 1, 0.5], [79, 1.5, 0.5],
  [81, 2, 0.75], [79, 2.75, 0.25], [76, 3, 0.5], [73, 3.5, 0.5],
  [74, 4, 0.5], [77, 4.5, 0.5], [81, 5, 0.75], [77, 5.75, 0.25],
  [79, 6, 0.5], [77, 6.5, 0.5], [74, 7, 0.5], [71, 7.5, 0.5],
  [72, 8, 0.5], [76, 8.5, 0.5], [79, 9, 0.5], [84, 9.5, 0.5],
  [85, 10, 0.5], [81, 10.5, 0.5], [76, 11, 0.5], [79, 11.5, 0.5],
  [77, 12, 0.75], [76, 12.75, 0.25], [74, 13, 0.5], [81, 13.5, 0.5],
  [79, 14, 0.5], [83, 14.5, 0.5], [86, 15, 0.5], [89, 15.5, 0.5],
  [88, 16, 1], [84, 17, 0.5], [79, 17.5, 0.5],
  [79, 18, 0.25], [81, 18.25, 0.25], [83, 18.5, 0.5], [84, 19, 0.35],
];
for (const [m, q, len] of TUNE) {
  brass(q * Q, m, len * Q * 0.9, 0.022, 0.15);
  // segunda voz uma terça abaixo (aproximada na escala de Dó)
  const third = [0, 2, 4, 5, 7, 9, 11].includes((m - 3) % 12) ? m - 3 : m - 4;
  brass(q * Q, third, len * Q * 0.9, 0.012, -0.25);
}

// Tuba: tônica no 1, quinta no 2
for (let b = 0; b < 10; b++) {
  const r = FCH[b].root - 12;
  for (const [q, m] of [[0, r], [1, r + 7]]) {
    const t0 = (b * 2 + q) * Q;
    const f = midi(m);
    add(t0, 0.34, (t) => {
      const env = Math.min(1, t / 0.015) * Math.exp(-t / 0.22);
      return (Math.sin(2 * Math.PI * f * t) + 0.45 * Math.sin(4 * Math.PI * f * t) + 0.2 * Math.sin(6 * Math.PI * f * t)) * env * 0.2;
    });
  }
}

// Cavaquinho: acorde agudo no contratempo e na última semicolcheia
for (let b = 0; b < 10; b++) {
  for (const s of [2, 3, 6, 7]) {
    const t0 = b * 2 * Q + s * (Q / 4);
    if (t0 >= FOLIA_END - 0.05) continue;
    FCH[b].tones.forEach((m, k) => pluck(t0 + k * 0.006, m + 12, 0.18, s % 2 ? 0.05 : 0.075, 0.35, 0.9));
  }
}

// Batucada
function surdo(t0, open, gain = 1) {
  add(t0, open ? 0.7 : 0.25, (t) => {
    const f = (open ? 58 : 70) * (1 + 0.5 * Math.exp(-t / 0.03));
    return Math.sin(2 * Math.PI * f * t) * Math.exp(-t / (open ? 0.3 : 0.07)) * 0.42 * gain;
  });
}
function caixa(t0, gain) {
  let p = 0;
  add(t0, 0.08, (t) => { const n = noise(); const hp = n - p; p = n; return hp * Math.exp(-t / 0.025) * 0.09 * gain; }, -0.1);
}
function tamborim(t0, gain = 1) {
  add(t0, 0.09, (t) => (Math.sin(2 * Math.PI * 1150 * t) * 0.6 + noise() * 0.4 * Math.exp(-t / 0.004)) * Math.exp(-t / 0.03) * 0.11 * gain, 0.4);
}
function agogo(t0, high) {
  const f = high ? 1320 : 990;
  add(t0, 0.3, (t) => (Math.sin(2 * Math.PI * f * t) + 0.4 * Math.sin(2 * Math.PI * f * 2.7 * t)) * Math.exp(-t / 0.09) * 0.045, -0.45);
}
function ganza(t0, gain) {
  let p = 0;
  add(t0, 0.06, (t) => { const n = noise(); const hp = n - p; p = n; return hp * Math.sin((Math.PI * t) / 0.06) * 0.03 * gain; }, 0.25);
}
const TEL = [1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 0]; // teleco-teco em 2 compassos (semicolcheias)
const AGO = [1, 0, 2, 0, 1, 1, 2, 0]; // 1 = agudo, 2 = grave, em colcheias por compasso
for (let q = 0; q < 20; q++) {
  const t0 = q * Q;
  const intro = q < 2 ? 0.6 : 1;
  surdo(t0, q % 2 === 1, intro);
  for (let s = 0; s < 4; s++) {
    const ts = t0 + s * (Q / 4);
    caixa(ts, [1, 0.45, 0.6, 0.85][s] * intro);
    ganza(ts, s % 2 ? 0.7 : 1);
    if (TEL[(q % 4) * 4 + s]) tamborim(ts, intro);
  }
  for (let e = 0; e < 2; e++) {
    const a = AGO[(q % 2) * 2 + e + (q % 4 > 1 ? 4 : 0) - (q % 2) * 0];
    if (a) agogo(t0 + e * (Q / 2), a === 1);
  }
}

// Apito do mestre de bateria na abertura: fi-fi-fiiiii
function apito(t0, len, gain = 1) {
  add(t0, len, (t) => {
    const trill = 1 + 0.05 * Math.sin(2 * Math.PI * 34 * t);
    const env = Math.min(1, t / 0.01) * Math.min(1, (len - t) / 0.02);
    return Math.sin(2 * Math.PI * 2900 * trill * t) * env * 0.05 * gain;
  }, 0.2);
}
apito(0.02, 0.1); apito(0.2, 0.1); apito(0.38, 0.4);
apito(9.0, 0.08, 0.8); apito(9.15, 0.08, 0.8); apito(9.3, 0.08, 0.8);

// Troca de cidade (2, 4, 6, 8 s): deslize e chuva de confete (estalos)
for (const a of [2, 4, 6, 8]) {
  let lp = 0;
  add(a - 0.12, 0.42, (t) => { const k = Math.sin((Math.PI * t) / 0.42); lp += (0.1 + 0.35 * k) * (noise() - lp); return lp * k * 0.2; }, 0.3);
  for (let i = 0; i < 6; i++) add(a + 0.05 + i * 0.035, 0.05, (t) => noise() * Math.exp(-t / 0.008) * 0.05, (i % 3) - 1);
}

// Paradinha: batida final em 10 s com todos e prato
surdo(10, true, 1.5);
FCH[0].tones.concat([60, 76, 84]).forEach((m) => brass(10, m, 0.35, 0.016));
add(10, 1.6, (t) => { return noise() * Math.exp(-t / 0.45) * 0.06; }, 0);
add(10, 1.6, (t) => { return noise() * Math.exp(-t / 0.45) * 0.06; }, 0.6);

/* ================================================================== */
/* Parte 2 · Sossego (10–26 s): bossa calma                            */
/* ================================================================== */
const S0 = 11.5; // primeira cidade calma
const B = 0.75; // semínima a 80 BPM
// Colchão que entra devagar logo depois da batida final
function pad(t0, notes, len, gain, fadeIn = 0.8) {
  notes.forEach((m, k) => {
    for (const det of [-0.05, 0.05]) {
      const f = midi(m + det);
      add(t0, len, (t) => {
        const env = Math.min(1, t / fadeIn) * Math.min(1, (len - t) / 1.0);
        return (Math.sin(2 * Math.PI * f * t) + 0.2 * Math.sin(4 * Math.PI * f * t + k)) * env * gain;
      }, det < 0 ? -0.4 : 0.4);
    }
  });
}
// Acordes: (transição) Fmaj7 · Cmaj7 · Am7 · Dm7–G7 · Cmaj9 na marca
const CALM = [
  { t: 10.25, len: 1.4, root: 41, tones: [57, 60, 64, 69] }, // Fmaj7
  { t: S0, len: 3, root: 36, tones: [55, 59, 64, 67] }, // Cmaj7
  { t: S0 + 3, len: 3, root: 45, tones: [55, 60, 64, 67] }, // Am7
  { t: S0 + 6, len: 1.5, root: 38, tones: [57, 60, 65, 69] }, // Dm7
  { t: S0 + 7.5, len: 1.5, root: 43, tones: [53, 59, 62, 65] }, // G7
  { t: 20.5, len: 5.5, root: 36, tones: [55, 59, 62, 64, 67] }, // Cmaj9
];
CALM.forEach((c, i) => pad(c.t, c.tones, c.len + 0.6, i === CALM.length - 1 ? 0.012 : 0.01, i === 0 ? 1.2 : 0.4));

// Violão de nylon: baixo no 1 e no 3, acorde sincopado (bossa)
for (const c of CALM.slice(1, 5)) {
  const beats = c.len / B;
  for (let q = 0; q < beats; q++) {
    const t0 = c.t + q * B;
    if (q % 2 === 0) pluck(t0, (q % 4 === 0 ? c.root : c.root + 7) + 12, 1.2, 0.2, -0.2, 0.2);
    for (const off of q % 2 === 0 ? [0.5] : [0, 0.5]) {
      c.tones.forEach((m, k) => pluck(t0 + off * B + k * 0.012, m, 0.9, 0.07, 0.15, 0.25));
    }
  }
}
// Na marca: violão arpejado lento
[48, 55, 59, 62, 64, 67, 71, 74].forEach((m, i) => pluck(20.5 + i * 0.11, m, 3.5, 0.14 - i * 0.008, i % 2 ? 0.3 : -0.3, 0.25));

// Vibrafone: melodia calma e curta
function vibe(t0, m, len, gain = 0.05, pan = 0.2) {
  const f = midi(m);
  add(t0, len, (t) => {
    const trem = 1 + 0.25 * Math.sin(2 * Math.PI * 5 * t);
    return (Math.sin(2 * Math.PI * f * t) + 0.12 * Math.sin(2 * Math.PI * f * 4 * t) * Math.exp(-t / 0.1)) * Math.exp(-t / 1.0) * trem * gain;
  }, pan);
}
[
  [10.35, 76, 1.2], [10.75, 81, 1.2], // "plim, plim" da transição
  [S0 + 0.75, 71, 1.4], [S0 + 1.5, 72, 1], [S0 + 2.25, 76, 1.6],
  [S0 + 3.75, 79, 1.4], [S0 + 4.5, 76, 1], [S0 + 5.25, 72, 1.6],
  [S0 + 6.75, 74, 1.2], [S0 + 7.5, 77, 1], [S0 + 8.25, 71, 1.6],
  [17.6, 72, 1.6], [18.35, 76, 1.6], [19.1, 79, 1.6], [19.85, 83, 1.8],
].forEach(([t, m, len]) => vibe(t, m, len));
// Marca: "plim" e acorde de vibrafone
[[20.55, 84], [20.65, 88], [20.75, 91]].forEach(([t, m], i) => vibe(t, m, 2.5, 0.04, i % 2 ? 0.4 : -0.4));

// Ganzá bem leve na bossa e aro (rim) no 2 e no 4
for (let t0 = S0; t0 < 20.4; t0 += B / 2) {
  let p = 0;
  add(t0, 0.05, (t) => { const n = noise(); const hp = n - p; p = n; return hp * Math.sin((Math.PI * t) / 0.05) * 0.012; }, 0.3);
}
for (let t0 = S0 + B; t0 < 20.4; t0 += 2 * B) add(t0, 0.06, (t) => Math.sin(2 * Math.PI * 1800 * t) * Math.exp(-t / 0.012) * 0.04, -0.3);

// Passarinhos na serra (Guaramiranga, 11,5–14,5 s)
for (const [t0, f0, n] of [[11.9, 3200, 3], [12.7, 3600, 2], [13.4, 3000, 4], [14.0, 3400, 2]]) {
  for (let i = 0; i < n; i++) {
    add(t0 + i * 0.11, 0.08, (t) => Math.sin(2 * Math.PI * (f0 + 1800 * (t / 0.08)) * t) * Math.sin((Math.PI * t) / 0.08) * 0.018, 0.5 - i * 0.2);
  }
}
// Mar calmo em Paraty (14,5–17,5 s): ondas suaves de ruído filtrado
{
  let lp = 0;
  add(14.3, 3.6, (t) => { lp += 0.02 * (noise() - lp); const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / 1.8); return lp * w * Math.min(1, t / 0.5) * Math.min(1, (3.6 - t) / 0.6) * 0.9; }, -0.2);
}
// Trocas calmas: sopro suave (11,5 · 14,5 · 17,5 s)
for (const a of [S0, S0 + 3, S0 + 6]) {
  let lp = 0;
  add(a - 0.3, 0.8, (t) => { const k = Math.sin((Math.PI * t) / 0.8); lp += (0.03 + 0.08 * k) * (noise() - lp); return lp * k * 0.18; }, -0.2);
}
add(20.5, 5.5, (t) => Math.sin(2 * Math.PI * midi(36) * t) * Math.exp(-t / 2) * 0.16);

/* ---------- eco, mistura e master ---------- */
{
  const d = Math.round(SR * 0.28);
  for (let i = d; i < N; i++) {
    const wet = i / SR > 10 ? 0.22 : 0.1; // mais ambiente na parte calma
    L[i] += R[i - d] * wet;
    R[i] += L[i - d] * wet;
  }
}
let peak = 0;
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const g = Math.min(1, t / 0.05) * Math.min(1, (DUR - t) / 1.8);
  // a parte calma sobe um pouco para não sumir no celular (continua mais suave que a folia)
  const calm = 1 + 0.9 * Math.min(1, Math.max(0, (t - 10.3) / 0.6));
  L[i] = Math.tanh(L[i] * 1.15 * g * calm);
  R[i] = Math.tanh(R[i] * 1.15 * g * calm);
  peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
}
const norm = 0.89 / peak;
const out = Buffer.alloc(44 + N * 4);
out.write('RIFF', 0); out.writeUInt32LE(36 + N * 4, 4); out.write('WAVEfmt ', 8);
out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(2, 22); out.writeUInt32LE(SR, 24);
out.writeUInt32LE(SR * 4, 28); out.writeUInt16LE(4, 32); out.writeUInt16LE(16, 34); out.write('data', 36); out.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * norm)) * 32767), 44 + i * 4);
  out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * norm)) * 32767), 46 + i * 4);
}
const file = process.argv[2] ?? new URL('./musica-carnaval.wav', import.meta.url);
writeFileSync(file, out);
console.log(String(file), DUR, 's');
