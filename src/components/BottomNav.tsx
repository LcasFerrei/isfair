import { History as HistoryIcon, Luggage, ScanLine, Wallet as WalletIcon, type LucideIcon } from 'lucide-react';
import { useI18n, type UiKey } from '../i18n';
import { cn } from '../lib/cn';
import type { Tab } from '../types';

/** Telas principais: barra de baixo no celular, menu do topo no site */
export const NAV_ITEMS: { tab: Tab; label: UiKey; icon: LucideIcon }[] = [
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
      <ul className="grid grid-cols-4">
        {NAV_ITEMS.map(({ tab, label, icon: Icon }) => {
          const isActive = isNavActive(tab, active);
          return (
            <li key={tab}>
              <button
                type="button"
                onClick={() => onChange(tab)}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'relative flex w-full flex-col items-center gap-1 pb-2 pt-2.5 text-xs font-medium transition-colors',
                  isActive ? 'text-ink' : 'text-ink-3',
                )}
              >
                <span
                  className={cn(
                    'absolute top-0 h-[3px] w-10 rounded-b-full transition-colors',
                    isActive ? 'bg-fair' : 'bg-transparent',
                  )}
                />
                <Icon className="h-6 w-6" strokeWidth={isActive ? 2.25 : 1.75} />
                {t(label)}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
