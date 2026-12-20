import { useI18n } from '../i18n';
import { Link } from '../router';
import { Logo } from './Logo';

/** Rodapé do site (só em telas grandes; no celular o espaço é da barra de navegação). */
export function AppFooter() {
  const { t } = useI18n();
  return (
    <footer className="hidden border-t border-line bg-white lg:block print:hidden">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-8 text-sm text-ink-2">
        <Logo />
        <div className="flex gap-5">
          <Link to="terms" className="transition-colors hover:text-ink hover:underline">
            {t('landing.terms')}
          </Link>
          <Link to="privacy" className="transition-colors hover:text-ink hover:underline">
            {t('landing.privacy')}
          </Link>
        </div>
        <p>{t('landing.rights')}</p>
      </div>
    </footer>
  );
}
