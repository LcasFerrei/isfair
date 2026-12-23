// Trilha original do vídeo "Monte sua viagem": sintetizada aqui, sem amostras de terceiros (livre de direitos).
// Pop leve de viagem: 100 BPM, Ré maior, D–A–Bm–G. Marimba e violão dedilhado, baixo, batida leve com shaker.
// Efeitos no tempo do vídeo: clique em cada toque, brilho enquanto a IA monta (9,65–11,45 s),
// "plim" quando o roteiro aparece (11,45 s), deslizadas na rolagem e acorde final na marca (18 s).
// Uso: node musica-viagem.mjs [saida.wav]
import { writeFileSync } from 'node:fs';

const SR = 44100;
const DUR = 24;
const BEAT = 0.6;
const BAR = BEAT * 4;
const N = Math.round(SR * DUR);
const L = new Float32Array(N);
const R = new Float32Array(N);
const duck = new Float32Array(N).fill(1);

const midi = (m) => 440 * 2 ** ((m - 69) / 12);
let seed = 1517;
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

// D, A, Bm, G
const CHORDS = [
  { root: 38, notes: [62, 66, 69, 74] },
  { root: 45, notes: [61, 64, 69, 73] },
  { root: 47, notes: [62, 66, 71, 74] },
  { root: 43, notes: [62, 67, 71, 74] },
];
const chordAt = (b) => CHORDS[b % 4];
const BARS = Math.ceil(18 / BAR); // a música de fundo vai até a marca (18 s)
const full = (b) => b >= 1; // a partir de 2,4 s entra a batida

// Pad quente (poucos harmônicos, ataque lento)
const pad = [new Float32Array(N), new Float32Array(N)];
for (let b = 0; b < BARS; b++) {
  const len = BAR + 0.3;
  chordAt(b).notes.forEach((m, k) => {
    for (const [side, det] of [[0, -0.08], [1, 0.08]]) {
      const f = midi(m + det);
      add(b * BAR, len, (t) => {
        const env = Math.min(1, t / 0.4) * Math.min(1, Math.max(0, (len - t) / 0.4));
        return (Math.sin(2 * Math.PI * f * t + k) + 0.25 * Math.sin(4 * Math.PI * f * t) + 0.08 * Math.sin(6 * Math.PI * f * t)) * env * 0.016;
      }, 0, pad[side]);
    }
  });
}

// Baixo: tônica e quinta, ritmo de violão (1, 2e, 3, 4)
for (let b = 1; b < BARS; b++) {
  const r = chordAt(b).root;
  for (const [q, m] of [[0, r], [1.5, r], [2, r + 7], [3, r + 12]]) {
    const f = midi(m - 12);
    add(b * BAR + q * BEAT, 0.5, (t) => {
      const env = Math.min(1, t / 0.006) * Math.exp(-t / 0.22);
      return (Math.sin(2 * Math.PI * f * t) + 0.35 * Math.sin(4 * Math.PI * f * t)) * env * 0.2;
    });
  }
}

// Violão dedilhado (corda: ruído filtrado + harmônicos com decaimento)
const PICK = [0, 2, 1, 3, 2, 1, 3, 2];
function pluck(t0, m, gain, pan) {
  const f = midi(m);
  add(t0, 0.9, (t) => {
    const env = Math.min(1, t / 0.003) * Math.exp(-t / 0.35);
    let s = 0;
    for (let h = 1; h <= 6; h++) s += Math.sin(2 * Math.PI * f * h * t) * Math.exp(-t * h * 2.5) / h;
    return s * env * gain;
  }, pan);
}
for (let b = 0; b < BARS; b++) {
  const ch = chordAt(b);
  for (let s = 0; s < 8; s++) pluck(b * BAR + (s * BAR) / 8, ch.notes[PICK[s]] - 12, 0.05, s % 2 ? 0.35 : -0.35);
}

// Marimba: melodia simples a partir de 2,4 s
const MELODY = [
  [74, 0, 1], [76, 1, 0.5], [78, 1.5, 1], [81, 2.5, 1.5],
  [76, 4, 1], [73, 5, 0.5], [76, 5.5, 1], [69, 6.5, 1.5],
  [74, 8, 1], [78, 9, 0.5], [81, 9.5, 1], [83, 10.5, 1.5],
  [79, 12, 1], [78, 13, 0.5], [76, 13.5, 1], [74, 14.5, 1.5],
];
function marimba(t0, m, gain = 1, pan = 0.2) {
  const f = midi(m);
  add(t0, 0.7, (t) => {
    const env = Math.min(1, t / 0.002) * Math.exp(-t / 0.16);
    return (Math.sin(2 * Math.PI * f * t) + 0.35 * Math.sin(2 * Math.PI * f * 4 * t) * Math.exp(-t / 0.03)) * env * 0.075 * gain;
  }, pan);
}
for (let rep = 0; rep < 2; rep++) {
  for (const [m, beat] of MELODY) {
    const t0 = BAR + rep * 4 * BAR + beat * BEAT;
    if (t0 < 17.6 && !(t0 > 9.6 && t0 < 11.4)) marimba(t0, m);
  }
}

// Batida leve: bumbo no 1 e no 3, estalo no 2 e no 4, shaker em colcheias
function kick(t0, gain = 1) {
  add(t0, 0.35, (t) => Math.sin(2 * Math.PI * (52 * t + 90 * 0.03 * (1 - Math.exp(-t / 0.03)))) * Math.exp(-t / 0.13) * 0.34 * gain);
  const s0 = Math.round(t0 * SR);
  for (let i = 0; i < SR * 0.3 && s0 + i < N; i++) duck[s0 + i] = Math.min(duck[s0 + i], 1 - 0.4 * Math.exp(-i / SR / 0.1));
}
function snap(t0, gain = 1) {
  let lp = 0;
  add(t0, 0.15, (t) => { const n = rnd(); lp += 0.5 * (n - lp); return (n - lp) * Math.exp(-t / 0.035) * 0.16 * gain; }, -0.15);
}
function shaker(t0, gain = 1) {
  let p = 0;
  add(t0, 0.08, (t) => { const n = rnd(); const hp = n - p; p = n; return hp * Math.sin(Math.PI * t / 0.08) * 0.035 * gain; }, 0.3);
}
for (let b = 1; b < BARS; b++) {
  for (let q = 0; q < 4; q++) {
    const t0 = b * BAR + q * BEAT;
    if (t0 >= 17.9) continue;
    const quiet = t0 > 9.6 && t0 < 11.4 ? 0.5 : 1; // a IA "pensando": batida baixa
    if (q === 0 || q === 2) kick(t0, quiet);
    if (q === 1 || q === 3) snap(t0, quiet);
    shaker(t0 + BEAT / 2, quiet);
    shaker(t0, 0.5 * quiet);
  }
}

// Clique de cada toque na tela (mesmos tempos do vídeo)
const TAPS = [3.0, 3.8, 4.5, 5.1, 5.6, 6.1, 7.4, 7.8, 8.2, 8.6, 9.6, 16.45, 17.0];
for (const t0 of TAPS) add(t0, 0.05, (t) => Math.sin(2 * Math.PI * 2200 * t) * Math.exp(-t / 0.008) * 0.05, 0.1);
// Sugestões marcadas: notinha subindo
[7.4, 7.8, 8.2, 8.6].forEach((t0, i) => marimba(t0 + 0.02, 86 + [0, 2, 4, 7][i], 0.8, -0.2));

// IA montando (9,65–11,45 s): brilho cintilante subindo
for (let i = 0; i < 18; i++) {
  const t0 = 9.7 + i * 0.1;
  const m = 81 + [0, 4, 7, 12][i % 4] + Math.floor(i / 8) * 2;
  add(t0, 0.4, (t) => Math.sin(2 * Math.PI * midi(m) * t) * Math.exp(-t / 0.1) * 0.022 * (0.5 + i / 30), i % 2 ? 0.5 : -0.5);
}
{ let lp = 0; add(9.65, 1.8, (t) => { const k = t / 1.8; lp += (0.02 + 0.2 * k) * (rnd() - lp); return lp * k * 0.12; }); }

// Roteiro pronto (11,45 s): "plim" em arpejo de Ré maior
[74, 78, 81, 86].forEach((m, i) => add(11.45 + i * 0.05, 1.2, (t) => (Math.sin(2 * Math.PI * midi(m) * t) + 0.3 * Math.sin(2 * Math.PI * midi(m + 12) * t)) * Math.exp(-t / 0.4) * 0.05, i % 2 ? 0.3 : -0.3));
kick(11.45, 1.2);

// Rolagem do roteiro: deslizadas suaves
for (const [t0, len] of [[12.5, 1.0], [14.1, 0.8], [15.3, 0.8]]) {
  let lp = 0;
  add(t0, len, (t) => { const k = Math.sin((Math.PI * t) / len); lp += (0.04 + 0.12 * k) * (rnd() - lp); return lp * k * 0.18; }, 0);
}
// PDF e agenda: "ding" de confirmação
for (const t0 of [16.55, 17.1]) [86, 90].forEach((m, i) => add(t0 + i * 0.07, 0.6, (t) => Math.sin(2 * Math.PI * midi(m) * t) * Math.exp(-t / 0.18) * 0.05, 0.2));

// Celular sai (17,5 s): vento
{ let lp = 0; add(17.4, 0.6, (t) => { const k = Math.sin((Math.PI * t) / 0.6); lp += (0.1 + 0.3 * k) * (rnd() - lp); return lp * k * 0.25; }); }

// Marca (18 s): acorde aberto de Ré com marimba em cascata e baixo longo
kick(18, 1.3);
add(18, 6, (t) => Math.sin(2 * Math.PI * midi(38) * t) * Math.exp(-t / 1.6) * 0.22);
[62, 66, 69, 74, 78].forEach((m, k) => {
  for (const det of [-0.08, 0.08]) add(18, 6, (t) => Math.sin(2 * Math.PI * midi(m + det) * t + k) * Math.min(1, t / 0.05) * Math.exp(-t / 2.2) * 0.022, det < 0 ? -0.4 : 0.4);
});
[74, 78, 81, 86, 90].forEach((m, i) => marimba(18 + i * 0.07, m, 0.9, i % 2 ? 0.4 : -0.4));
// Leve pulsação até o fim, com o violão
for (let i = 0; i < 6; i++) pluck(19.2 + i * BEAT * 2, [62, 69, 66, 74, 69, 62][i] - 12, 0.04, i % 2 ? 0.3 : -0.3);
[74, 78, 81, 86].forEach((m, i) => marimba(22 + i * 0.08, m, 0.7, i % 2 ? 0.4 : -0.4));

// Mistura, eco e master
for (let i = 0; i < N; i++) { L[i] += pad[0][i] * duck[i]; R[i] += pad[1][i] * duck[i]; }
{
  const d = Math.round(SR * BEAT * 0.75);
  for (let i = d; i < N; i++) { L[i] += R[i - d] * 0.18; R[i] += L[i - d] * 0.18; }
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
const file = process.argv[2] ?? new URL('./musica-viagem.wav', import.meta.url);
writeFileSync(file, out);
console.log(String(file), DUR, 's');
