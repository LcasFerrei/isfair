// Trilha original do vídeo "América do Sul em 7 moedas": sintetizada aqui, sem amostras de terceiros (livre de direitos).
// Cumbia leve: 109 BPM (um compasso = 2,2 s = um destino), Lá menor, Am–Dm–G–C.
// Acordeão em contratempo, baixo de cumbia, güiro, conga e chocalho. Deslize a cada troca de destino,
// "plim" quando a cédula chega e acorde final na marca (18 s).
// Uso: node musica-america.mjs [saida.wav]
import { writeFileSync } from 'node:fs';

const SR = 44100;
const DUR = 24;
const BAR = 2.2;
const BEAT = BAR / 4;
const N = Math.round(SR * DUR);
const L = new Float32Array(N);
const R = new Float32Array(N);
const duck = new Float32Array(N).fill(1);

const midi = (m) => 440 * 2 ** ((m - 69) / 12);
let seed = 777;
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

// Am, Dm, G, C
const CHORDS = [
  { root: 45, notes: [64, 69, 72] },
  { root: 50, notes: [65, 69, 74] },
  { root: 43, notes: [62, 67, 71] },
  { root: 48, notes: [64, 67, 72] },
];
const chordAt = (b) => CHORDS[b % 4];
const SONG_END = 18; // a música de fundo vai até a marca

// Acordeão: palhetas desafinadas com vibrato, em golpes curtos no contratempo ("chu-cu")
function accordion(t0, notes, len, gain) {
  notes.forEach((m, k) => {
    for (const det of [-0.1, 0.1]) {
      const f = midi(m + det);
      add(t0, len, (t) => {
        const env = Math.min(1, t / 0.012) * Math.min(1, Math.max(0, (len - t) / 0.04));
        const vib = 1 + 0.004 * Math.sin(2 * Math.PI * 5.5 * t);
        let s = 0;
        for (let h = 1; h <= 7; h++) s += Math.sin(2 * Math.PI * f * vib * h * t + k) * (h % 2 ? 1 : 0.6) / h;
        return s * env * gain;
      }, det < 0 ? -0.3 : 0.3);
    }
  });
}
for (let b = 0; b * BAR < SONG_END - 0.1; b++) {
  const ch = chordAt(b);
  for (let q = 0; q < 4; q++) {
    const t0 = b * BAR + q * BEAT + BEAT / 2;
    if (t0 >= SONG_END - 0.1) continue;
    accordion(t0, ch.notes, 0.16, b === 0 ? 0.008 : 0.011);
  }
}

// Melodia de acordeão (a partir de 2,2 s), em Lá menor
const MELODY = [
  [76, 0, 0.5], [77, 0.5, 0.5], [76, 1, 1], [72, 2, 0.5], [69, 2.5, 1.5],
  [74, 4, 0.5], [76, 4.5, 0.5], [77, 5, 1], [74, 6, 0.5], [69, 6.5, 1.5],
  [71, 8, 0.5], [74, 8.5, 0.5], [79, 9, 1], [77, 10, 0.5], [74, 10.5, 1.5],
  [72, 12, 0.5], [76, 12.5, 0.5], [79, 13, 1], [76, 14, 0.5], [72, 14.5, 1.5],
];
for (let rep = 0; rep < 2; rep++) {
  for (const [m, beat, len] of MELODY) {
    const t0 = BAR + rep * 4 * BAR + beat * BEAT;
    if (t0 >= SONG_END - 0.3) continue;
    const f = midi(m);
    const d = len * BEAT * 0.92;
    add(t0, d, (t) => {
      const env = Math.min(1, t / 0.02) * Math.min(1, Math.max(0, (d - t) / 0.05));
      const vib = 1 + 0.006 * Math.sin(2 * Math.PI * 5.8 * t) * Math.min(1, t / 0.2);
      let s = 0;
      for (let h = 1; h <= 6; h++) s += Math.sin(2 * Math.PI * f * vib * h * t) * (h % 2 ? 1 : 0.5) / h;
      return s * env * 0.03;
    }, 0.1);
  }
}

// Baixo de cumbia: tônica no 1, quinta no 3, com nota de passagem
for (let b = 1; b * BAR < SONG_END - 0.1; b++) {
  const r = chordAt(b).root;
  for (const [q, m, len] of [[0, r, 0.4], [1.5, r + 7, 0.2], [2, r + 7, 0.4], [3.5, r + 12, 0.2]]) {
    const t0 = b * BAR + q * BEAT;
    if (t0 >= SONG_END - 0.1) continue;
    const f = midi(m - 12);
    add(t0, len, (t) => {
      const env = Math.min(1, t / 0.006) * Math.exp(-t / 0.18);
      return (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(4 * Math.PI * f * t)) * env * 0.24;
    });
  }
}

// Percussão
function kick(t0, gain = 1) {
  add(t0, 0.3, (t) => Math.sin(2 * Math.PI * (55 * t + 80 * 0.025 * (1 - Math.exp(-t / 0.025)))) * Math.exp(-t / 0.1) * 0.3 * gain);
  const s0 = Math.round(t0 * SR);
  for (let i = 0; i < SR * 0.25 && s0 + i < N; i++) duck[s0 + i] = Math.min(duck[s0 + i], 1 - 0.3 * Math.exp(-i / SR / 0.08));
}
/** Güiro: raspada (ruído pulsado) longa-curta-curta */
function guiro(t0, len, gain = 1) {
  let p = 0;
  add(t0, len, (t) => {
    const n = rnd(); const hp = n - p; p = n;
    const teeth = 0.5 + 0.5 * Math.sign(Math.sin(2 * Math.PI * 70 * t));
    return hp * teeth * Math.min(1, t / 0.01) * Math.min(1, (len - t) / 0.02) * 0.05 * gain;
  }, 0.35);
}
function conga(t0, m, gain = 1) {
  const f = midi(m);
  add(t0, 0.25, (t) => Math.sin(2 * Math.PI * f * (1 + 0.15 * Math.exp(-t / 0.01)) * t) * Math.exp(-t / 0.09) * 0.16 * gain, -0.35);
}
function shaker(t0, gain = 1) {
  let p = 0;
  add(t0, 0.07, (t) => { const n = rnd(); const hp = n - p; p = n; return hp * Math.sin((Math.PI * t) / 0.07) * 0.03 * gain; }, 0.2);
}
for (let b = 0; b * BAR < SONG_END - 0.1; b++) {
  for (let q = 0; q < 4; q++) {
    const t0 = b * BAR + q * BEAT;
    if (t0 >= SONG_END - 0.1) continue;
    const g = b === 0 ? 0.6 : 1;
    if (b > 0 && (q === 0 || q === 2)) kick(t0);
    guiro(t0, BEAT * 0.45, g);
    guiro(t0 + BEAT * 0.5, BEAT * 0.2, 0.7 * g);
    guiro(t0 + BEAT * 0.75, BEAT * 0.2, 0.7 * g);
    if (b > 0) { conga(t0 + BEAT * 0.5, q % 2 ? 62 : 57, 0.9); if (q === 3) conga(t0 + BEAT * 0.75, 64, 0.7); }
    shaker(t0 + BEAT * 0.25, g); shaker(t0 + BEAT * 0.75, g);
  }
}

// Gancho: "plins" de moeda enquanto as cédulas abrem em leque (0,6 s + 0,12 s cada)
for (let i = 0; i < 7; i++) {
  const t0 = 0.75 + i * 0.12;
  [88 + i, 95 + i].forEach((m, k) => add(t0, 0.35, (t) => Math.sin(2 * Math.PI * midi(m) * t) * Math.exp(-t / 0.1) * (k ? 0.012 : 0.03), i % 2 ? 0.4 : -0.4));
}

// Cada destino (2,2 s + 2,2 s × i): deslize na troca e "plim" quando a cédula chega
for (let i = 0; i < 7; i++) {
  const a = 2.2 + i * 2.2;
  { let lp = 0; add(a - 0.12, 0.45, (t) => { const k = Math.sin((Math.PI * t) / 0.45); lp += (0.08 + 0.3 * k) * (rnd() - lp); return lp * k * 0.22; }, 0.3 - i * 0.1); }
  const top = [81, 84, 86, 88, 84, 86, 88][i];
  [top, top + 7].forEach((m, k) => add(a + 0.62 + k * 0.06, 0.5, (t) => Math.sin(2 * Math.PI * midi(m) * t) * Math.exp(-t / 0.14) * 0.035, 0.25));
}

// Marca (18 s): acorde de Lá menor com sétima, aberto, e o acordeão segurando
kick(18, 1.4);
add(18, 6, (t) => Math.sin(2 * Math.PI * midi(33) * t) * Math.exp(-t / 1.5) * 0.24);
accordion(18, [64, 69, 72, 79], 3.6, 0.009);
[69, 72, 76, 79, 84].forEach((m, i) => add(18 + i * 0.07, 2, (t) => Math.sin(2 * Math.PI * midi(m) * t) * Math.exp(-t / 0.5) * 0.04, i % 2 ? 0.4 : -0.4));
for (let i = 0; i < 6; i++) guiro(19.1 + i * BEAT * 2, BEAT * 0.45, 0.6 - i * 0.08);
[76, 81, 84, 88].forEach((m, i) => add(22 + i * 0.08, 1.8, (t) => Math.sin(2 * Math.PI * midi(m) * t) * Math.exp(-t / 0.5) * 0.035, i % 2 ? 0.4 : -0.4));

// Mistura, eco e master
for (let i = 0; i < N; i++) { L[i] *= duck[i] * 0.3 + 0.7; R[i] *= duck[i] * 0.3 + 0.7; }
{
  const d = Math.round(SR * BEAT * 0.75);
  for (let i = d; i < N; i++) { L[i] += R[i - d] * 0.15; R[i] += L[i - d] * 0.15; }
}
let peak = 0;
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const g = Math.min(1, t / 0.2) * Math.min(1, (DUR - t) / 1.6);
  L[i] = Math.tanh(L[i] * 1.2 * g);
  R[i] = Math.tanh(R[i] * 1.2 * g);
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
const file = process.argv[2] ?? new URL('./musica-america.wav', import.meta.url);
writeFileSync(file, out);
console.log(String(file), DUR, 's');
