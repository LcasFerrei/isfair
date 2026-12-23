// Trilha original do vídeo "Fairuno está chegando": sintetizada aqui, sem amostras de terceiros (livre de direitos).
// 120 BPM, Ré maior, 24 s. Uso: node musica.mjs [saida.wav] [chegando|turista|coco|carteira]
// chegando: D–A–Bm–G. turista: Bm–G–D–A, com som de "errado" em cada ✗ e "plim" em cada ✓ do vídeo.
// carteira: harmonia do turista, com toques na tela e "plim" no troco e na carteira atualizada (vídeo carteira-moedas).
// coco: harmonia do turista, com clique da câmera, teclas do preço, "errado" no Gringo Tax e "plim" na economia (vídeo coco-copacabana).
import { writeFileSync } from 'node:fs';

const VARIANT = process.argv[3] ?? 'chegando';
const SR = 44100;
const DUR = 24;
const BEAT = 0.5;
const BAR = 2;
const N = Math.round(SR * DUR);
const L = new Float32Array(N);
const R = new Float32Array(N);
const duck = new Float32Array(N).fill(1); // sidechain: o bumbo abaixa pad e baixo

const midi = (m) => 440 * 2 ** ((m - 69) / 12);
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;

function add(t0, len, fn, pan = 0, buf = null) {
  const s0 = Math.round(t0 * SR);
  const n = Math.round(len * SR);
  const gl = Math.cos(((pan + 1) * Math.PI) / 4);
  const gr = Math.sin(((pan + 1) * Math.PI) / 4);
  for (let i = 0; i < n && s0 + i < N; i++) {
    if (s0 + i < 0) continue;
    const v = fn(i / SR, i);
    if (buf) buf[s0 + i] += v;
    else {
      L[s0 + i] += v * gl;
      R[s0 + i] += v * gr;
    }
  }
}

// Acordes (MIDI): D, A, Bm, G
const CHORDS = [
  { root: 38, notes: [62, 66, 69, 74] },
  { root: 45, notes: [61, 64, 69, 73] },
  { root: 47, notes: [62, 66, 71, 74] },
  { root: 43, notes: [62, 67, 71, 74] },
];
const ORDER = VARIANT === 'chegando' ? [0, 1, 2, 3] : [2, 3, 0, 1];
const chordAt = (bar) => CHORDS[ORDER[bar % 4]];

// Seções (compassos de 2 s): 0 intro · 1–6 fotos · 7–8 subida · 9–10 marca · 11 final
const full = (b) => b >= 1 && b <= 6;
const brand = (b) => b >= 9 && b <= 10;

// Pad: aditivo (harmônicos ímpares e pares suaves), ataque lento
const padBuf = [new Float32Array(N), new Float32Array(N)];
for (let b = 0; b < 12; b++) {
  const ch = chordAt(b);
  const len = b === 11 ? 3.5 : BAR + 0.3;
  ch.notes.forEach((m, k) => {
    for (const [side, det] of [[0, -0.07], [1, 0.07]]) {
      const f = midi(m + det);
      add(b * BAR, len, (t) => {
        const env = Math.min(1, t / 0.35) * Math.min(1, Math.max(0, (len - t) / 0.4));
        let s = 0;
        for (let h = 1; h <= 6; h++) s += Math.sin(2 * Math.PI * f * h * t + k) / (h * h * 0.8 + 0.2);
        return s * env * 0.028;
      }, 0, padBuf[side]);
    }
  });
}

// Baixo: colcheias na fundamental, curto
for (let b = 1; b < 11; b++) {
  if (b === 8) continue;
  const f = midi(chordAt(b).root);
  for (let e = 0; e < 8; e++) {
    const t0 = b * BAR + e * (BEAT / 2);
    const oct = e % 2 === 1 ? 2 : 1;
    add(t0, 0.24, (t) => {
      const env = Math.min(1, t / 0.005) * Math.exp(-t / 0.12);
      return (Math.sin(2 * Math.PI * f * oct * t) + 0.25 * Math.sin(4 * Math.PI * f * oct * t)) * env * 0.16;
    });
  }
}

// Arpejo (pluck) em semicolcheias
const ARP = [0, 1, 2, 3, 2, 1, 2, 3];
for (let b = 0; b < 11; b++) {
  if (b === 8) continue;
  const ch = chordAt(b);
  const steps = b === 0 ? 8 : 16;
  const vel = b === 0 ? 0.6 : b === 7 ? 0.8 : 1;
  for (let s = 0; s < steps; s++) {
    const t0 = b * BAR + (s * BAR) / steps;
    const f = midi(ch.notes[ARP[s % 8]] + 12);
    add(t0, 0.35, (t) => {
      const env = Math.min(1, t / 0.003) * Math.exp(-t / 0.09);
      return (Math.sin(2 * Math.PI * f * t) + 0.35 * Math.sin(4 * Math.PI * f * t) + 0.12 * Math.sin(6 * Math.PI * f * t)) * env * 0.055 * vel;
    }, s % 2 ? 0.35 : -0.35);
  }
}

// Bumbo
function kick(t0, gain = 1) {
  add(t0, 0.4, (t) => {
    const ph = 2 * Math.PI * (45 * t + 110 * 0.035 * (1 - Math.exp(-t / 0.035)));
    return Math.sin(ph) * Math.exp(-t / 0.16) * 0.4 * gain;
  });
  const s0 = Math.round(t0 * SR);
  for (let i = 0; i < SR * 0.35 && s0 + i < N; i++) duck[s0 + i] = Math.min(duck[s0 + i], 1 - 0.55 * Math.exp(-i / SR / 0.12));
}
// Chimbal
function hat(t0, gain = 1) {
  let prev = 0;
  add(t0, 0.06, (t) => {
    const n = rnd();
    const hp = n - prev;
    prev = n;
    return hp * Math.exp(-t / 0.018) * 0.06 * gain;
  }, 0.25);
}
// Palmas
function clap(t0, gain = 1) {
  let lp = 0;
  add(t0, 0.25, (t) => {
    const n = rnd();
    lp += 0.35 * (n - lp);
    const bursts = t < 0.03 ? (Math.floor(t / 0.01) % 2 === 0 ? 1 : 0.3) : 1;
    return (n - lp) * Math.exp(-t / 0.07) * 0.16 * gain * bursts;
  }, -0.1);
}

for (let b = 0; b < 11; b++) {
  for (let q = 0; q < 4; q++) {
    const t0 = b * BAR + q * BEAT;
    if (full(b) || brand(b)) kick(t0);
    if (b === 7 && q % 2 === 0) kick(t0, 0.8);
    if ((full(b) || brand(b) || b === 7) && b !== 0) hat(t0 + BEAT / 2, q === 3 ? 1.2 : 1);
    if ((b >= 2 && b <= 6) || brand(b)) if (q === 1 || q === 3) clap(t0);
  }
}
// Virada antes da marca (compasso 8): palmas acelerando
for (let i = 0; i < 16; i++) clap(16 + (i * 2) / 16, 0.4 + i / 20);

// Subida de ruído antes da marca (14–18 s)
{
  let lp = 0;
  add(14, 4, (t) => {
    const k = t / 4;
    lp += (0.02 + 0.5 * k * k) * (rnd() - lp);
    return lp * k * k * 0.5;
  }, 0);
}

// Impacto na entrada do logo (18 s): grave + prato
kick(18, 1.4);
add(18, 2.5, (t) => Math.sin(2 * Math.PI * 38 * t) * Math.exp(-t / 0.7) * 0.18);
{
  let p1 = 0;
  add(18, 2.2, (t) => {
    const n = rnd();
    const hp = n - p1;
    p1 = n;
    return hp * Math.exp(-t / 0.55) * 0.09;
  }, 0.15);
}
// Sininho no final (22 s): acorde de Ré bem alto, ecoando
[74, 78, 81, 86].forEach((m, i) =>
  add(22 + i * 0.09, 2, (t) => Math.sin(2 * Math.PI * midi(m + 12) * t) * Math.exp(-t / 0.6) * 0.05, i % 2 ? 0.4 : -0.4),
);
// Final: baixo sustentado
add(22, 2, (t) => Math.sin(2 * Math.PI * midi(38) * t) * Math.exp(-t / 0.9) * 0.18);

// Efeitos do vídeo "preço de turista": buzina de erro nos ✗ e plim nos ✓
if (VARIANT === 'turista') {
  for (const t0 of [4.6, 8.6, 12.6]) {
    for (const f of [110, 116.5]) {
      add(t0, 0.42, (t) => {
        const sq = Math.sign(Math.sin(2 * Math.PI * f * t)) * 0.6 + Math.sin(2 * Math.PI * f * 2 * t) * 0.4;
        return sq * Math.min(1, t / 0.01) * Math.min(1, (0.42 - t) / 0.06) * 0.07;
      });
    }
  }
  [15.3, 15.9, 16.5].forEach((t0, i) => {
    for (const [m, d] of [[86 + i * 2, 0], [93 + i * 2, 0.07]]) {
      add(t0 + d, 0.6, (t) => Math.sin(2 * Math.PI * midi(m) * t) * Math.exp(-t / 0.18) * 0.08, i - 1);
    }
  });
}

// Efeitos do vídeo "coco em Copacabana"
if (VARIANT === 'coco') {
  // clique da câmera (7,2 s): dois estalos curtos
  for (const [t0, g] of [[7.2, 1], [7.27, 0.7]]) {
    let p = 0;
    add(t0, 0.06, (t) => { const n = rnd(); const hp = n - p; p = n; return hp * Math.exp(-t / 0.012) * 0.5 * g; }, 0);
  }
  // teclas do preço (8,4–9,0 s)
  for (const t0 of [8.4, 8.55, 8.7, 8.85]) {
    add(t0, 0.05, (t) => Math.sin(2 * Math.PI * 1800 * t) * Math.exp(-t / 0.008) * 0.12, 0.2);
  }
  // "errado" no Gringo Tax (10,9 s)
  for (const f of [110, 116.5]) {
    add(10.9, 0.5, (t) => {
      const sq = Math.sign(Math.sin(2 * Math.PI * f * t)) * 0.6 + Math.sin(2 * Math.PI * f * 2 * t) * 0.4;
      return sq * Math.min(1, t / 0.01) * Math.min(1, (0.5 - t) / 0.06) * 0.08;
    });
  }
  // "plim" duplo quando economiza (15,6 s)
  [15.6, 15.75].forEach((t0, i) => {
    for (const [m, d] of [[88 + i * 5, 0], [95 + i * 5, 0.07]]) {
      add(t0 + d, 0.7, (t) => Math.sin(2 * Math.PI * midi(m) * t) * Math.exp(-t / 0.2) * 0.085, i ? 0.3 : -0.3);
    }
  });
}

// Efeitos do vídeo "carteira em várias moedas"
if (VARIANT === 'carteira') {
  // toques na tela: abas de moeda, Pagar, campo do valor e "Paguei"
  for (const t0 of [3.0, 4.1, 5.2, 6.3, 8.0, 8.8, 13.5]) {
    let p = 0;
    add(t0, 0.05, (t) => { const n = rnd(); const hp = n - p; p = n; return hp * Math.exp(-t / 0.006) * 0.35; }, 0.1);
    add(t0, 0.06, (t) => Math.sin(2 * Math.PI * 2400 * t) * Math.exp(-t / 0.01) * 0.05, 0.1);
  }
  // moedinhas caindo no troco (11,2 s)
  [11.2, 11.32, 11.41].forEach((t0, i) => {
    add(t0, 0.35, (t) => (Math.sin(2 * Math.PI * (2900 + i * 400) * t) + 0.5 * Math.sin(2 * Math.PI * (4100 + i * 300) * t)) * Math.exp(-t / 0.09) * 0.05, i - 1);
  });
  // "plim" duplo quando a carteira se atualiza (14,6 s)
  [14.6, 14.75].forEach((t0, i) => {
    for (const [m, d] of [[88 + i * 5, 0], [95 + i * 5, 0.07]]) {
      add(t0 + d, 0.7, (t) => Math.sin(2 * Math.PI * midi(m) * t) * Math.exp(-t / 0.2) * 0.085, i ? 0.3 : -0.3);
    }
  });
}

// Mistura do pad com sidechain
for (let i = 0; i < N; i++) {
  L[i] += padBuf[0][i] * duck[i];
  R[i] += padBuf[1][i] * duck[i];
}

// Eco estéreo leve (pingue-pongue)
{
  const d = Math.round(SR * BEAT * 0.75);
  for (let i = d; i < N; i++) {
    L[i] += R[i - d] * 0.18;
    R[i] += L[i - d] * 0.18;
  }
}

// Master: fade de entrada e saída, saturação suave, normalização a -1 dBFS
let peak = 0;
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const g = Math.min(1, t / 0.25) * Math.min(1, (DUR - t) / 1.6);
  L[i] = Math.tanh(L[i] * 1.2 * g);
  R[i] = Math.tanh(R[i] * 1.2 * g);
  peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
}
const norm = 0.89 / peak;

const out = Buffer.alloc(44 + N * 4);
out.write('RIFF', 0);
out.writeUInt32LE(36 + N * 4, 4);
out.write('WAVEfmt ', 8);
out.writeUInt32LE(16, 16);
out.writeUInt16LE(1, 20);
out.writeUInt16LE(2, 22);
out.writeUInt32LE(SR, 24);
out.writeUInt32LE(SR * 4, 28);
out.writeUInt16LE(4, 32);
out.writeUInt16LE(16, 34);
out.write('data', 36);
out.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * norm)) * 32767), 44 + i * 4);
  out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * norm)) * 32767), 46 + i * 4);
}
const file = process.argv[2] ?? new URL(VARIANT === 'turista' ? './musica-turista.wav' : './musica.wav', import.meta.url);
writeFileSync(file, out);
console.log(String(file), VARIANT, DUR, 's');
