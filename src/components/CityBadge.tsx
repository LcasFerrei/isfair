import { useI18n } from '../i18n';
import type { City } from '../types';

/** Diz se os preços da cidade vêm de dados locais ou de estimativa */
export function CityBadge({ city }: { city: City }) {
  const { t } = useI18n();
  return <span className="shrink-0 text-xs font-medium text-ink-2">{t(city.curated ? 'city.badgeLocal' : 'city.badgeEstimate')}</span>;
}
