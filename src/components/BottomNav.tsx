import { History as HistoryIcon, LayoutDashboard, Luggage, ScanLine, Wallet as WalletIcon, type IconType } from './icons';
import { useI18n, type UiKey } from '../i18n';
import { cn } from '../lib/cn';
import type { Tab } from '../types';

/** Telas principais: barra de baixo no celular, menu do topo no site */
export const NAV_ITEMS: { tab: Tab; label: UiKey; icon: IconType }[] = [
  { tab: 'home', label: 'nav.home', icon: LayoutDashboard },
  { tab: 'scanner', label: 'nav.scanner', icon: ScanLine },
  { tab: 'trip', label: 'nav.trip', icon: Luggage },
  { tab: 'cash', label: 'nav.wallet', icon: WalletIcon },
  { tab: 'history', label: 'nav.history', icon: HistoryIcon },
];

/** O resultado faz parte do Scanner */
export const isNavActive = (item: Tab, active: Tab) => active === item || (item === 'scanner' && active === 'result');

interface BottomNavProps {
  active: Tab;
  onChange: (tab: Tab) => void;
}

export function BottomNav({ active, onChange }: BottomNavProps) {
  const { t } = useI18n();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[480px] border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden">
      <ul className="grid grid-cols-5">
        {NAV_ITEMS.map(({ tab, label, icon: Icon }) => {
          const isActive = isNavActive(tab, active);
          return (
            <li key={tab}>
              <button
                type="button"
                onClick={() => onChange(tab)}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'relative flex h-[60px] w-full flex-col items-center justify-center gap-1 text-xs transition-colors',
                  isActive ? 'font-bold text-action' : 'font-medium text-ink-2',
                )}
              >
                <span className={cn('absolute inset-x-0 -top-px h-[3px]', isActive ? 'bg-action' : 'bg-transparent')} />
                <Icon className={cn('h-6 w-6', isActive && 'stroke-2')} />
                {t(label)}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
