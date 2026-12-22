// Trilha original do vídeo "Gorjeta pelo mundo": sintetizada aqui, sem amostras de terceiros (livre de direitos).
// Clima tropical: 120 BPM, Fá maior, Gm7–C7–F7M–Dm7, marimba em 3-3-2, baixo sincopado, chocalho e percussão latina.
// Efeitos: moeda quando aparece a gorjeta de cada país (a do Japão "não entra") e caixa registradora na conta dividida.
// Uso: node musica-gorjeta.mjs [saida.wav]
import { writeFileSync } from 'node:fs';

const SR = 44100;
const DUR = 24;
const BEAT = 0.5;
const BAR = 2;
const S16 = BEAT / 4;
const N = Math.round(SR * DUR);
const L = new Float32Array(N);
const R = new Float32Array(N);
const duck = new Float32Array(N).fill(1);

const midi = (m) => 440 * 2 ** ((m - 69) / 12);
let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;

function add(t0, len, fn, pan = 0, buf = null) {
  const s0 = Math.round(t0 * SR);
  const n = Math.round(len * SR);
  const gl = Math.cos(((pan + 1) * Math.PI) / 4);
  const gr = Math.sin(((pan + 1) * Math.PI) / 4);
  for (let i = 0; i < n && s0 + i < N; i++) {
    if (s0 + i < 0) continue;
    const v = fn(i / SR);
    if (buf) buf[s0 + i] += v;
    else { L[s0 + i] += v * gl; R[s0 + i] += v * gr; }
  }
}

// Gm7, C7, F7M, Dm7
const CHORDS = [
  { root: 43, notes: [62, 65, 67, 70] },
  { root: 36, notes: [60, 64, 67, 70] },
  { root: 41, notes: [60, 64, 65, 69] },
  { root: 38, notes: [62, 65, 69, 72] },
];
const chordAt = (b) => CHORDS[b % 4];
// Seções (compassos de 2 s): 0 intro · 1–6 países · 7 respiro · 8 subida · 9–10 marca · 11 final
const groove = (b) => (b >= 1 && b <= 6) || b === 9 || b === 10;

// Pad suave (órgão leve), só para dar cama
const pad = [new Float32Array(N), new Float32Array(N)];
for (let b = 0; b < 12; b++) {
  const len = b === 11 ? 3 : BAR + 0.2;
  chordAt(b).notes.forEach((m, k) => {
    for (const [side, det] of [[0, -0.05], [1, 0.05]]) {
      const f = midi(m + det);
      add(b * BAR, len, (t) => {
        const env = Math.min(1, t / 0.2) * Math.min(1, Math.max(0, (len - t) / 0.3));
        return (Math.sin(2 * Math.PI * f * t + k) + 0.3 * Math.sin(4 * Math.PI * f * t) + 0.15 * Math.sin(6 * Math.PI * f * t)) * env * 0.018;
      }, 0, pad[side]);
    }
  });
}

// Marimba: ataque de madeira (4º harmônico que some rápido) em ritmo 3-3-2 / 3-3-2
const marimba = (t0, m, vel, pan) => {
  const f = midi(m);
  add(t0, 0.5, (t) => {
    const env = Math.min(1, t / 0.002) * Math.exp(-t / 0.22);
    return (Math.sin(2 * Math.PI * f * t) + 0.5 * Math.sin(2 * Math.PI * f * 4 * t) * Math.exp(-t / 0.02) + 0.12 * Math.sin(2 * Math.PI * f * 10 * t) * Math.exp(-t / 0.008)) * env * 0.075 * vel;
  }, pan);
};
const TRES = [0, 3, 6, 8, 11, 14]; // semicolcheias do compasso (16 por compasso de 2 s)
const PICK = [0, 2, 1, 3, 2, 1];
for (let b = 0; b < 11; b++) {
  if (b === 8) continue;
  const ch = chordAt(b);
  const vel = b === 0 ? 0.7 : b === 7 ? 0.8 : 1;
  TRES.forEach((s, i) => marimba(b * BAR + s * S16, ch.notes[PICK[i]] + 12, vel, i % 2 ? 0.4 : -0.4));
  // resposta mais aguda no fim do compasso
  if (b >= 1) marimba(b * BAR + 15 * S16, ch.notes[3] + 12, 0.6 * vel, 0.5);
}

// Baixo sincopado (3-3-2) com escorregada para a próxima nota
for (let b = 1; b < 11; b++) {
  if (b === 7 || b === 8) continue;
  const f = midi(chordAt(b).root + 12);
  for (const [s, len] of [[0, 0.32], [3, 0.32], [6, 0.22], [8, 0.32], [11, 0.32], [14, 0.22]]) {
    add(b * BAR + s * S16, len, (t) => {
      const env = Math.min(1, t / 0.004) * Math.exp(-t / 0.16);
      const fr = f * (1 + 0.04 * Math.exp(-t / 0.01));
      return (Math.sin(2 * Math.PI * fr * t) + 0.3 * Math.sin(4 * Math.PI * fr * t)) * env * 0.2;
    });
  }
}

// Percussão
function kick(t0, gain = 1) {
  add(t0, 0.35, (t) => Math.sin(2 * Math.PI * (50 * t + 90 * 0.03 * (1 - Math.exp(-t / 0.03)))) * Math.exp(-t / 0.13) * 0.36 * gain);
  const s0 = Math.round(t0 * SR);
  for (let i = 0; i < SR * 0.3 && s0 + i < N; i++) duck[s0 + i] = Math.min(duck[s0 + i], 1 - 0.45 * Math.exp(-i / SR / 0.1));
}
function shaker(t0, gain = 1) {
  let p = 0;
  add(t0, 0.07, (t) => { const n = rnd(); const hp = n - p; p = n; return hp * Math.min(1, t / 0.01) * Math.exp(-t / 0.025) * 0.05 * gain; }, 0.3);
}
function rim(t0, gain = 1) {
  add(t0, 0.06, (t) => (Math.sin(2 * Math.PI * 1700 * t) * 0.6 + rnd() * 0.4) * Math.exp(-t / 0.012) * 0.12 * gain, -0.3);
}
function snare(t0, gain = 1) {
  let lp = 0;
  add(t0, 0.2, (t) => { const n = rnd(); lp += 0.4 * (n - lp); return ((n - lp) * 0.8 + Math.sin(2 * Math.PI * 190 * t) * 0.4) * Math.exp(-t / 0.06) * 0.15 * gain; }, 0.1);
}
function conga(t0, m, gain = 1) {
  const f = midi(m);
  add(t0, 0.25, (t) => Math.sin(2 * Math.PI * f * (1 + 0.15 * Math.exp(-t / 0.01)) * t) * Math.exp(-t / 0.09) * 0.12 * gain, 0.45);
}

for (let b = 0; b < 11; b++) {
  for (let s = 0; s < 16; s++) {
    const t0 = b * BAR + s * S16;
    if (b >= 1 && b !== 8) shaker(t0, s % 2 ? 0.6 : 1);
    if (!groove(b)) continue;
    if (s % 4 === 0) kick(t0);
    // "dembow": caixa no "e" das batidas
    if (s === 3 || s === 6 || s === 11 || s === 14) snare(t0, 0.8);
    if (s === 2 || s === 10) rim(t0);
    if (s === 7 || s === 13) conga(t0, s === 7 ? 62 : 57);
  }
}
// Respiro (compasso 7) e subida (compasso 8): rolo de caixa acelerando
for (let i = 0; i < 4; i++) kick(14 + i * BEAT, 0.6);
for (let i = 0; i < 24; i++) snare(16 + (i * 2) / 24, 0.3 + i / 30);
{
  let lp = 0;
  add(15, 3, (t) => { const k = t / 3; lp += (0.02 + 0.5 * k * k) * (rnd() - lp); return lp * k * k * 0.45; });
}
// Impacto do logo (18 s)
kick(18, 1.4);
add(18, 2.2, (t) => Math.sin(2 * Math.PI * 41 * t) * Math.exp(-t / 0.6) * 0.18);
{ let p = 0; add(18, 2, (t) => { const n = rnd(); const hp = n - p; p = n; return hp * Math.exp(-t / 0.5) * 0.08; }, 0.15); }
// Final: acorde de F7M na marimba, em cascata
[65, 69, 72, 76, 81].forEach((m, i) => marimba(22 + i * 0.07, m, 0.9, i % 2 ? 0.4 : -0.4));
add(22, 2, (t) => Math.sin(2 * Math.PI * midi(41) * t) * Math.exp(-t / 0.8) * 0.18);

// Moedas: aparece a gorjeta de EUA, França e Brasil; no Japão a moeda "bate e volta"
const coin = (t0) => {
  for (const [m, d] of [[96, 0], [100, 0.06]]) {
    add(t0 + d, 0.5, (t) => (Math.sin(2 * Math.PI * midi(m) * t) + 0.5 * Math.sin(2 * Math.PI * midi(m) * 2.76 * t)) * Math.exp(-t / 0.12) * 0.06, 0.2);
  }
};
coin(2.6); coin(8.6); coin(11.6);
add(5.6, 0.25, (t) => Math.sin(2 * Math.PI * (300 - 600 * t) * t) * Math.exp(-t / 0.06) * 0.14);
add(5.75, 0.2, (t) => Math.sin(2 * Math.PI * 240 * t) * Math.exp(-t / 0.05) * 0.08);
// Caixa registradora na conta dividida (16,6 s): sino + gaveta
[[88, 0], [95, 0.05], [100, 0.1]].forEach(([m, d]) => add(16.6 + d, 0.8, (t) => Math.sin(2 * Math.PI * midi(m) * t) * Math.exp(-t / 0.25) * 0.06, 0.3));
{ let lp = 0; add(16.75, 0.18, (t) => { lp += 0.2 * (rnd() - lp); return lp * Math.exp(-t / 0.05) * 0.3; }, -0.2); }

// Mistura + eco curto
for (let i = 0; i < N; i++) { L[i] += pad[0][i] * duck[i]; R[i] += pad[1][i] * duck[i]; }
{
  const d = Math.round(SR * S16 * 3);
  for (let i = d; i < N; i++) { L[i] += R[i - d] * 0.14; R[i] += L[i - d] * 0.14; }
}
let peak = 0;
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const g = Math.min(1, t / 0.2) * Math.min(1, (DUR - t) / 1.6);
  L[i] = Math.tanh(L[i] * 1.25 * g);
  R[i] = Math.tanh(R[i] * 1.25 * g);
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
const file = process.argv[2] ?? new URL('./musica-gorjeta.wav', import.meta.url);
writeFileSync(file, out);
console.log(String(file), DUR, 's');
