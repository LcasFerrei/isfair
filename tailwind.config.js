import defaultTheme from 'tailwindcss/defaultTheme';

const SCRIPTS = ['"Segoe UI"', '"Noto Sans Arabic"', '"Hiragino Sans"', '"Yu Gothic UI"', '"PingFang SC"', '"Microsoft YaHei"', '"Noto Sans CJK JP"'];

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // Paleta institucional: cores sólidas, bordas no lugar de sombras
      colors: {
        ground: '#F4F7F6',
        ink: { DEFAULT: '#11242A', 2: '#4C6166', 3: '#5E7176' },
        muted: { DEFAULT: '#EBF1F0', 2: '#D7E1E0' },
        line: '#D7E1E0',
        // Papel do bilhete da viagem
        ticket: '#FFFCF4',
        petrol: { DEFAULT: '#102B32', 2: '#1C434D' },
        // Botão principal e detalhes da marca. Sempre com texto petróleo: branco sobre dourado não dá leitura
        gold: { DEFAULT: '#FFB700', dark: '#EBA500' },
        mint: '#03D085',
        // Links, seleção e foco. Verde-água, para não confundir com o verde de "preço justo"
        action: { DEFAULT: '#0B6B73', dark: '#08545B', soft: '#E2F0F0' },
        // Só para o veredito de preço e avisos equivalentes (certo, atenção, erro)
        fair: { DEFAULT: '#0D6832', text: '#0D6832', soft: '#E8F5ED', line: '#B8E0C7' },
        tourist: { DEFAULT: '#8A5300', text: '#8A5300', soft: '#FEF4E0', line: '#F3D396' },
        abusive: { DEFAULT: '#A31621', text: '#A31621', soft: '#FDECEE', line: '#F0BFC4' },
      },
      borderRadius: { md: '4px', lg: '6px', xl: '8px', '2xl': '10px', '3xl': '12px' },
      // As fontes do projeto não têm árabe, japonês nem chinês: esses alfabetos caem nas fontes do aparelho
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', ...SCRIPTS, ...defaultTheme.fontFamily.sans],
        mono: ['"IBM Plex Mono"', ...SCRIPTS, ...defaultTheme.fontFamily.mono],
      },
      keyframes: {
        // Carimbo do recibo: cai grande sobre o papel e assenta inclinado
        stamp: {
          '0%': { opacity: '0', transform: 'scale(1.9) rotate(-12deg)' },
          '60%': { opacity: '1', transform: 'scale(0.94) rotate(-12deg)' },
          '100%': { opacity: '1', transform: 'scale(1) rotate(-12deg)' },
        },
        // Faixa contínua: o conteúdo vem duplicado, então andar metade da largura volta ao mesmo ponto
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        'fade-in': {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        // Página inicial: zoom lento na foto, barra do tempo, textos subindo e selo caindo
        kenburns: {
          '0%': { transform: 'scale(1)' },
          '100%': { transform: 'scale(1.08)' },
        },
        progress: {
          '0%': { transform: 'scaleX(0)' },
          '100%': { transform: 'scaleX(1)' },
        },
        rise: {
          '0%': { opacity: '0', transform: 'translateY(18px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fly-across': {
          '0%': { transform: 'translateX(-5%)' },
          '100%': { transform: 'translateX(118%)' },
        },
        'fly-arc': {
          '0%, 100%': { transform: 'translateY(14px) rotate(-5deg)' },
          '50%': { transform: 'translateY(-8px) rotate(0deg)' },
        },
        'stamp-flat': {
          '0%': { opacity: '0', transform: 'scale(1.6)' },
          '60%': { opacity: '1', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        scan: {
          '0%, 100%': { top: '12%' },
          '50%': { top: '72%' },
        },
        'sheet-up': {
          '0%': { transform: 'translateY(100%)' },
          '100%': { transform: 'translateY(0)' },
        },
        'overlay-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'drawer-in': {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '20%, 60%': { transform: 'translateX(-6px)' },
          '40%, 80%': { transform: 'translateX(6px)' },
        },
        'check-draw': {
          '0%': { strokeDashoffset: '24' },
          '100%': { strokeDashoffset: '0' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.6)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        breathe: {
          '0%, 100%': { transform: 'scale(1)', opacity: '0.85' },
          '50%': { transform: 'scale(1.06)', opacity: '1' },
        },
        'emoji-in': {
          '0%': { opacity: '0', transform: 'translateY(6px) scale(0.85)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'scan-band': {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100%)' },
        },
        'drawer-in-rtl': {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(0)' },
        },
      },
      animation: {
        marquee: 'marquee 60s linear infinite',
        kenburns: 'kenburns 8s linear both',
        progress: 'progress 6s linear both',
        rise: 'rise 0.7s cubic-bezier(0.2, 0.7, 0.2, 1) both',
        'fly-across': 'fly-across 3.2s 0.4s cubic-bezier(0.4, 0.1, 0.6, 0.9) both',
        'fly-arc': 'fly-arc 3.2s 0.4s ease-in-out both',
        'stamp-flat': 'stamp-flat 0.4s cubic-bezier(0.3, 0.7, 0.4, 1) both',
        stamp: 'stamp 0.45s cubic-bezier(0.3, 0.7, 0.4, 1) both',
        'fade-in': 'fade-in 0.2s ease-out both',
        'sheet-up': 'sheet-up 0.28s cubic-bezier(0.32, 0.72, 0, 1) both',
        'overlay-in': 'overlay-in 0.2s ease-out both',
        'drawer-in': 'drawer-in 0.28s cubic-bezier(0.32, 0.72, 0, 1) both',
        'drawer-in-rtl': 'drawer-in-rtl 0.28s cubic-bezier(0.32, 0.72, 0, 1) both',
        breathe: 'breathe 3.2s ease-in-out infinite',
        float: 'float 5s ease-in-out infinite',
        'float-slow': 'float 7s ease-in-out infinite',
        shake: 'shake 0.4s ease-in-out',
        'check-draw': 'check-draw 0.45s 0.15s ease-out both',
        'scale-in': 'scale-in 0.35s cubic-bezier(0.2, 0.9, 0.3, 1.3) both',
        'emoji-in': 'emoji-in 0.45s cubic-bezier(0.2, 0.8, 0.2, 1) both',
        'scan-band': 'scan-band 1.6s ease-in-out infinite alternate',
        scan: 'scan 1.8s ease-in-out infinite',
      },
    },
  },
  plugins: [
    // Computador com mouse: telas grandes sem toque (tablet grande continua com a câmera)
    ({ addVariant }) => addVariant('desk', '@media (min-width: 1024px) and (pointer: fine)'),
  ],
};
