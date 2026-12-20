import { getCity } from '../data/cities';
import type { PlacePhoto } from '../data/places';
import type { Lang } from '../i18n';
import type { City } from '../types';
import { resolvePlace } from './geo';

/** Foto da página inicial → cidade de destino da viagem, com o nome no idioma do app. */
export function placeCity(place: PlacePhoto, lang: Lang, intl: string): City {
  const trip = place.trip;
  if ('curated' in trip) return getCity(trip.curated);
  const country = new Intl.DisplayNames([intl], { type: 'region' }).of(place.countryCode) ?? place.countryCode;
  const city = resolvePlace(
    { name: (trip.gateway ?? place.names)[lang], region: trip.region, country, countryCode: place.countryCode, coords: trip.coords },
    false,
  );
  return { ...city, timezone: trip.timezone };
}

