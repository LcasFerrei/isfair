import type { PlacePhoto } from '../data/places';
import { useI18n } from '../i18n';
import { cn } from '../lib/cn';

const LICENSE_URL: Record<PlacePhoto['license'], string> = {
  'BY-SA 3.0': 'https://creativecommons.org/licenses/by-sa/3.0/',
  'BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
  CC0: 'https://creativecommons.org/publicdomain/zero/1.0/',
};

/** Autor e licença da foto, com os links que a Creative Commons pede */
export function PhotoCredit({ place, className }: { place: PlacePhoto; className?: string }) {
  const { t } = useI18n();
  return (
    <p className={cn('truncate text-xs text-white/75', className)}>
      <a href={place.source} target="_blank" rel="noopener noreferrer" className="hover:underline">
        {t('scanner.photoCredit', { source: place.author })}
      </a>
      {' · '}
      <a href={LICENSE_URL[place.license]} target="_blank" rel="noopener noreferrer" className="hover:underline">
        <bdi dir="ltr">{place.license === 'CC0' ? 'CC0' : 'CC BY-SA'}</bdi>
      </a>
    </p>
  );
}
