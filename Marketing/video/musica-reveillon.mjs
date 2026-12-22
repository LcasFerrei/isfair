// Trilha original do vídeo "Contagem do Réveillon": sintetizada aqui, sem amostras de terceiros (livre de direitos).
// Pop de festa: 120 BPM, Mi maior, A–B–G#m–C#m. Contagem (2–12 s) com sino a cada segundo, decolagem (12–14 s)
// com pausa e subida, virada (14 s) com explosão e fogos, festa até o fim.
// Uso: node musica-reveillon.mjs [saida.wav]
import { writeFileSync } from 'node:fs';

const SR = 44100;
const DUR = 24;
const BEAT = 0.5;
const BAR = 2;
const N = Math.round(SR * DUR);
const L = new Float32Array(N);
const R = new Float32Array(N);
const duck = new Float32Array(N).fill(1);

const midi = (m) => 440 * 2 ** ((m - 69) / 12);
let seed = 2027;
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

// A, B, G#m, C#m
const CHORDS = [
  { root: 45, notes: [64, 69, 73, 76] },
  { root: 47, notes: [63, 66, 71, 75] },
  { root: 44, notes: [63, 68, 71, 75] },
  { root: 49, notes: [64, 68, 73, 76] },
];
const chordAt = (b) => CHORDS[b % 4];
const count = (b) => b >= 1 && b <= 5; // 2–12 s
const party = (b) => b >= 7 && b <= 10; // 14–22 s

// Acordes "supersaw" aditivos (vários harmônicos, desafinados): suaves na contagem, cheios na festa
const pad = [new Float32Array(N), new Float32Array(N)];
for (let b = 0; b < 12; b++) {
  if (b === 6) continue;
  const len = b === 11 ? 3 : BAR + 0.15;
  const gain = party(b) ? 0.03 : b === 11 ? 0.03 : 0.018;
  chordAt(b).notes.forEach((m, k) => {
    for (const [side, det] of [[0, -0.12], [1, 0.12], [0, 0.05], [1, -0.05]]) {
      const f = midi(m + det);
      add(b * BAR, len, (t) => {
        const env = Math.min(1, t / (party(b) ? 0.02 : 0.25)) * Math.min(1, Math.max(0, (len - t) / 0.3));
        let s = 0;
        for (let h = 1; h <= 8; h++) s += Math.sin(2 * Math.PI * f * h * t + k * h) / h;
        return s * env * gain;
      }, 0, pad[side]);
    }
  });
}

// Baixo: na contagem, uma nota por batida; na festa, "bombando" no contratempo (house)
for (let b = 1; b < 11; b++) {
  if (b === 6) continue;
  const f = midi(chordAt(b).root - 12);
  for (let q = 0; q < 4; q++) {
    const t0 = b * BAR + q * BEAT + (party(b) ? BEAT / 2 : 0);
    const len = party(b) ? 0.22 : 0.4;
    add(t0, len, (t) => {
      const env = Math.min(1, t / 0.005) * Math.exp(-t / (party(b) ? 0.12 : 0.25));
      return (Math.sin(2 * Math.PI * f * t) + 0.4 * Math.sin(4 * Math.PI * f * t) + 0.15 * Math.sin(6 * Math.PI * f * t)) * env * 0.2;
    });
  }
}

// Arpejo brilhante em semicolcheias, subindo uma oitava na festa
const ARP = [0, 1, 2, 3, 2, 3, 1, 2];
for (let b = 0; b < 11; b++) {
  if (b === 6) continue;
  const ch = chordAt(b);
  const steps = b === 0 ? 8 : 16;
  for (let s = 0; s < steps; s++) {
    const f = midi(ch.notes[ARP[s % 8]] + (party(b) ? 24 : 12));
    add(b * BAR + (s * BAR) / steps, 0.3, (t) => {
      const env = Math.min(1, t / 0.002) * Math.exp(-t / 0.07);
      return (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(4 * Math.PI * f * t)) * env * (party(b) ? 0.045 : 0.04);
    }, s % 2 ? 0.45 : -0.45);
  }
}

// Percussão
function kick(t0, gain = 1) {
  add(t0, 0.4, (t) => Math.sin(2 * Math.PI * (48 * t + 120 * 0.03 * (1 - Math.exp(-t / 0.03)))) * Math.exp(-t / 0.15) * 0.4 * gain);
  const s0 = Math.round(t0 * SR);
  for (let i = 0; i < SR * 0.35 && s0 + i < N; i++) duck[s0 + i] = Math.min(duck[s0 + i], 1 - 0.6 * Math.exp(-i / SR / 0.11));
}
function hat(t0, gain = 1, open = false) {
  let p = 0;
  add(t0, open ? 0.2 : 0.06, (t) => { const n = rnd(); const hp = n - p; p = n; return hp * Math.exp(-t / (open ? 0.07 : 0.018)) * 0.06 * gain; }, 0.25);
}
function clap(t0, gain = 1) {
  let lp = 0;
  add(t0, 0.25, (t) => { const n = rnd(); lp += 0.35 * (n - lp); const bu = t < 0.03 ? (Math.floor(t / 0.01) % 2 === 0 ? 1 : 0.3) : 1; return (n - lp) * Math.exp(-t / 0.08) * 0.17 * gain * bu; }, -0.1);
}
for (let b = 0; b < 11; b++) {
  for (let q = 0; q < 4; q++) {
    const t0 = b * BAR + q * BEAT;
    if (count(b) || party(b)) kick(t0);
    if (count(b)) hat(t0 + BEAT / 2);
    if (party(b)) { hat(t0 + BEAT / 2, 1.2, true); hat(t0 + BEAT / 4, 0.5); hat(t0 + (3 * BEAT) / 4, 0.5); }
    if ((b >= 3 && b <= 5) || party(b)) if (q === 1 || q === 3) clap(t0);
  }
}

// Sino a cada segundo da contagem (10 → 1), mais agudo no fim
for (let i = 0; i < 10; i++) {
  const t0 = 2 + i;
  const m = 88 + (i >= 7 ? (i - 6) * 2 : 0);
  for (const [mm, g] of [[m, 1], [m + 19, 0.3]]) add(t0, 0.7, (t) => Math.sin(2 * Math.PI * midi(mm) * t) * Math.exp(-t / 0.22) * 0.07 * g, 0.1);
}

// Decolagem (12–14 s): pausa, rolo de caixa, subida e turbina passando
for (let i = 0; i < 32; i++) clap(12 + (i * 2) / 32, 0.25 + i / 40);
{ let lp = 0; add(12, 2, (t) => { const k = t / 2; lp += (0.02 + 0.6 * k * k) * (rnd() - lp); return lp * k * 0.55; }); }
{ let lp = 0; add(12.2, 1.8, (t) => { lp += (0.05 + 0.25 * Math.sin((Math.PI * t) / 1.8)) * (rnd() - lp); return lp * Math.sin((Math.PI * t) / 1.8) * 0.35; }, 0); }
add(12, 2, (t) => Math.sin(2 * Math.PI * (200 + 600 * (t / 2) ** 2) * t) * (t / 2) * 0.03);

// Virada (14 s): explosão
kick(14, 1.5);
add(14, 2.4, (t) => Math.sin(2 * Math.PI * 40 * t) * Math.exp(-t / 0.7) * 0.2);
{ let p = 0; add(14, 2.4, (t) => { const n = rnd(); const hp = n - p; p = n; return hp * Math.exp(-t / 0.6) * 0.1; }, 0.1); }

// Fogos: assobio curto + estouro + estalinhos (mesmos tempos das explosões do vídeo)
const BURSTS = [14.0, 14.45, 14.9, 15.35, 15.85, 16.3, 16.8, 17.3, 18.6, 19.6, 20.6, 21.6];
BURSTS.forEach((t0, i) => {
  const big = t0 < 18;
  const pan = ((i * 37) % 9) / 4.5 - 1;
  add(t0 - 0.35, 0.35, (t) => Math.sin(2 * Math.PI * (2400 - 2600 * (t / 0.35)) * t) * (t / 0.35) * 0.012, pan);
  { let lp = 0; add(t0, 0.5, (t) => { lp += 0.15 * (rnd() - lp); return lp * Math.exp(-t / 0.12) * (big ? 0.45 : 0.22); }, pan); }
  for (let c = 0; c < 14; c++) {
    const tc = t0 + 0.15 + Math.abs(rnd()) * 0.7;
    add(tc, 0.03, (t) => rnd() * Math.exp(-t / 0.006) * (big ? 0.08 : 0.04), pan + rnd() * 0.3);
  }
});

// Final: acorde de Mi maior em cascata e baixo longo
[64, 68, 71, 76, 80].forEach((m, i) => add(22 + i * 0.06, 2, (t) => Math.sin(2 * Math.PI * midi(m + 12) * t) * Math.exp(-t / 0.7) * 0.05, i % 2 ? 0.4 : -0.4));
add(22, 2, (t) => Math.sin(2 * Math.PI * midi(40) * t) * Math.exp(-t / 0.9) * 0.2);

// Mistura, eco e master
for (let i = 0; i < N; i++) { L[i] += pad[0][i] * duck[i]; R[i] += pad[1][i] * duck[i]; }
{
  const d = Math.round(SR * BEAT * 0.75);
  for (let i = d; i < N; i++) { L[i] += R[i - d] * 0.16; R[i] += L[i - d] * 0.16; }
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
const file = process.argv[2] ?? new URL('./musica-reveillon.wav', import.meta.url);
writeFileSync(file, out);
console.log(String(file), DUR, 's');
