import { useEffect, useState } from 'react';
import { LAUNCH_AT, SOCIAL_LINKS } from '../config';
import { useI18n } from '../i18n';
import { rememberSoonChoice, soonLanguage } from '../lib/launch';
import { Link } from '../router';
import { ChevronDown, Facebook, Instagram, TikTok, WhatsApp, XBrand } from './icons';
import { LanguageSheet } from './LanguageSheet';
import { LogoSymbol } from './Logo';
import { Flag } from './ui/Flag';

/*
 * Tela "Em breve" até o lançamento (config.LAUNCH_AT), no estilo do fim dos vídeos do Instagram:
 * fundo azul-marinho, logo com o avião dando a volta, selo EM BREVE, data e contagem regressiva.
 * Quando a contagem zera, chama onLaunch e o site abre sozinho, sem recarregar.
 */

const PLANE = 'M16 10h4a2 2 0 0 1 0 4h-4l-4 7h-3l2 -7h-4l-2 2h-3l2 -4l-2 -4h3l2 2h4l-2 -7h3z';

const SOCIALS = [
  { key: 'instagram', name: 'Instagram', icon: Instagram },
  { key: 'facebook', name: 'Facebook', icon: Facebook },
  { key: 'whatsapp', name: 'WhatsApp', icon: WhatsApp },
  { key: 'tiktok', name: 'TikTok', icon: TikTok },
  { key: 'x', name: 'X', icon: XBrand },
] as const;

const STYLES = `
@keyframes cs-orbit { to { transform: rotate(360deg); } }
@keyframes cs-pop { 0% { opacity: 0; transform: scale(.3) rotate(-20deg); } 70% { opacity: 1; transform: scale(1.08) rotate(2deg); } 100% { opacity: 1; transform: none; } }
@keyframes cs-up { from { opacity: 0; transform: translateY(28px); } to { opacity: 1; transform: none; } }
@keyframes cs-badge { 0% { opacity: 0; transform: scale(.5); } 70% { opacity: 1; transform: scale(1.1); } 100% { opacity: 1; transform: none; } }
@keyframes cs-twinkle { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.3); } }
@keyframes cs-fly { 0% { transform: translateX(-15vw) translateY(0) rotate(-8deg); } 50% { transform: translateX(50vw) translateY(-3vh) rotate(-8deg); } 100% { transform: translateX(115vw) translateY(-6vh) rotate(-8deg); } }
@keyframes cs-trail { from { stroke-dashoffset: 0; } to { stroke-dashoffset: -50; } }
.cs-orbit { animation: cs-orbit 6s linear infinite; }
.cs-logo { animation: cs-pop .7s cubic-bezier(.2,.9,.3,1.3) both; }
.cs-star { transform-box: fill-box; transform-origin: center; animation: cs-twinkle 1.6s ease-in-out .8s infinite; }
.cs-up { animation: cs-up .6s cubic-bezier(.2,.8,.2,1) both; }
.cs-badge { animation: cs-badge .5s cubic-bezier(.2,.9,.3,1.4) both; }
.cs-fly { animation: cs-fly 14s linear infinite; }
.cs-dots { animation: cs-trail 2.5s linear infinite; }
@media (prefers-reduced-motion: reduce) {
  .cs-orbit, .cs-logo, .cs-star, .cs-up, .cs-badge, .cs-fly, .cs-dots { animation: none; }
  .cs-fly { display: none; }
}
`;

const delay = (s: number) => ({ animationDelay: `${s}s` });

function remaining(now: number) {
  const total = Math.max(0, LAUNCH_AT - now);
  const s = Math.floor(total / 1000);
  return { total, days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
}

export function ComingSoon({ onLaunch }: { onLaunch: () => void }) {
  const { t, lang, setLang, info } = useI18n();
  const [now, setNow] = useState(() => Date.now());
  const [langOpen, setLangOpen] = useState(false);
  const left = remaining(now);

  // Abre em inglês, a não ser que a pessoa já tenha escolhido um idioma aqui
  useEffect(() => {
    const next = soonLanguage(lang);
    if (next) setLang(next);
    // só ao abrir a tela
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (left.total <= 0) onLaunch();
  }, [left.total, onLaunch]);

  useEffect(() => {
    const before = document.title;
    document.title = `Fairuno · ${t('soon.title')}`;
    return () => {
      document.title = before;
    };
  }, [t]);

  // "01 JAN 2027" como no vídeo, no idioma da pessoa e no horário de Brasília
  // Em chinês e japonês a data precisa de 年/月/日; nos outros, só dia, mês e ano ("01 JAN 2027", sem "de")
  const allParts = new Intl.DateTimeFormat(info.intl, { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'America/Sao_Paulo' }).formatToParts(LAUNCH_AT);
  const keepLiterals = lang === 'zh' || lang === 'ja';
  const parts = keepLiterals
    ? allParts
    : (['day', 'month', 'year'] as const).flatMap((type, i) => [
        ...(i ? [{ type: 'literal' as const, value: ' ' }] : []),
        allParts.find((p) => p.type === type) ?? { type, value: '' },
      ]);
  const longDate = new Intl.DateTimeFormat(info.intl, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' }).format(LAUNCH_AT);
  const networks = SOCIALS.filter((s) => SOCIAL_LINKS[s.key]);
  const units = [
    { value: left.days, label: t('soon.days') },
    { value: left.hours, label: t('soon.hours') },
    { value: left.minutes, label: t('soon.minutes') },
    { value: left.seconds, label: t('soon.seconds') },
  ];

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-navy text-white">
      <style>{STYLES}</style>

      {/* Avião cruzando o céu ao fundo, com o rastro pontilhado */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-[18%] h-24 opacity-40">
        <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 20">
          <path d="M -5 16 C 25 8, 55 20, 105 4" fill="none" stroke="rgba(255,255,255,.5)" strokeWidth=".5" strokeDasharray=".1 3" strokeLinecap="round" vectorEffect="non-scaling-stroke" className="cs-dots" style={{ strokeWidth: 3 }} />
        </svg>
        <svg viewBox="0 0 24 24" className="cs-fly absolute left-0 top-6 h-8 w-8">
          <path d={PLANE} fill="#F59E0B" />
        </svg>
      </div>

      <header className="relative z-10 flex justify-end p-4 sm:p-6">
        <button
          type="button"
          onClick={() => setLangOpen(true)}
          aria-label={t('language.title')}
          className="flex h-11 items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-3.5 text-sm font-semibold text-white transition-colors hover:bg-white/20"
        >
          <Flag code={info.flag} className="h-3.5" />
          <span className="uppercase">{info.api}</span>
          <ChevronDown className="h-4 w-4 opacity-70" />
        </button>
      </header>
      <LanguageSheet open={langOpen} onClose={() => setLangOpen(false)} onPick={rememberSoonChoice} />

      <main className="relative z-10 flex flex-1 flex-col items-center px-6 pb-10 text-center">
        {/* Logo com o avião dando a volta no círculo pontilhado */}
        <div className="relative mt-2 h-56 w-56 sm:h-64 sm:w-64" aria-hidden>
          <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full">
            <circle cx="100" cy="100" r="92" fill="none" stroke="rgba(255,255,255,.3)" strokeWidth="3" strokeLinecap="round" strokeDasharray="0.5 9" />
          </svg>
          <div className="cs-orbit absolute inset-0">
            <svg viewBox="0 0 24 24" className="absolute left-1/2 top-0 h-9 w-9 -translate-x-1/2 -translate-y-[45%]">
              <path d={PLANE} fill="#F59E0B" />
            </svg>
          </div>
          <div className="cs-logo absolute inset-[24%]">
            <LogoSymbol tone="icon" className="h-full w-full" starClassName="cs-star" />
          </div>
        </div>

        <h1 dir="ltr" className="cs-up mt-4 text-6xl font-extrabold tracking-tight sm:text-7xl" style={delay(0.35)}>
          Fair<span className="text-sky-300">uno</span>
        </h1>

        <p className="cs-badge mt-5" style={delay(0.7)}>
          <span className="inline-block rounded-lg bg-amber-500 px-4 py-1.5 font-mono text-base font-bold tracking-[.25em] text-navy sm:text-lg">
            {t('soon.badge')}
          </span>
        </p>

        <p dir="ltr" className="cs-up mt-4 font-mono text-4xl font-bold tracking-tight sm:text-5xl" style={delay(0.9)} aria-label={t('soon.launch', { date: longDate })}>
          {parts.map((p, i) => (
            <span key={i} className={p.type === 'year' ? 'text-amber-400' : undefined} style={{ unicodeBidi: 'isolate' }}>
              {p.type === 'month' ? p.value.replace('.', '').toUpperCase() : p.value}
            </span>
          ))}
        </p>

        <h2 className="cs-up mt-8 text-2xl font-bold sm:text-3xl" style={delay(1.1)}>
          {t('soon.title')}
        </h2>
        <p className="cs-up mt-3 max-w-md text-base text-white/75 sm:text-lg" style={delay(1.2)}>
          {t('soon.text')}
        </p>

        {/* Contagem regressiva: quando zera, o site abre */}
        <div dir="ltr" className="cs-up mt-8 grid grid-cols-4 gap-2 sm:gap-3" style={delay(1.35)} role="timer" aria-label={t('soon.launch', { date: longDate })}>
          {units.map((u) => (
            <div key={u.label} className="w-[4.6rem] rounded-xl border border-white/15 bg-white/[.06] py-3 sm:w-24">
              <div className="font-mono text-3xl font-bold tabular-nums sm:text-4xl">{String(u.value).padStart(2, '0')}</div>
              <div className="mt-1 text-xs font-semibold uppercase tracking-wider text-sky-300">{u.label}</div>
            </div>
          ))}
        </div>

        {networks.length > 0 && (
          <nav aria-label={t('landing.follow')} className="cs-up mt-10 flex flex-col items-center gap-2" style={delay(1.5)}>
            <span className="text-sm font-semibold text-white/70">{t('landing.follow')}</span>
            <div className="flex gap-1">
              {networks.map(({ key, name, icon: Icon }) => (
                <a
                  key={key}
                  href={SOCIAL_LINKS[key]}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t('landing.socialLink', { name })}
                  title={name}
                  className="grid h-11 w-11 place-items-center rounded-lg text-white transition-colors hover:bg-white/10"
                >
                  <Icon className="h-6 w-6" stroke={1.75} />
                </a>
              ))}
            </div>
          </nav>
        )}
      </main>

      <footer className="relative z-10 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 px-6 pb-6 text-sm text-white/60">
        <Link to="terms" className="inline-flex min-h-[2.75rem] items-center hover:text-white">
          {t('landing.terms')}
        </Link>
        <Link to="privacy" className="inline-flex min-h-[2.75rem] items-center hover:text-white">
          {t('landing.privacy')}
        </Link>
        <span>{t('landing.rights')}</span>
      </footer>
    </div>
  );
}
