import type { Lang } from '../i18n';
import type { City } from '../types';

/**
 * Links que abrem a busca já preenchida nos sites de reserva. Vão só a cidade, as datas e os adultos;
 * nada que identifique a pessoa. Ainda sem código de afiliado (comissão): quando houver, entra aqui.
 */
export const HOTEL_SITE = 'Booking.com';
export const CAR_SITE = 'Rentalcars.com';

const BOOKING_LANG: Record<Lang, string> = { 'pt-BR': 'pt-br', en: 'en-us', es: 'es', fr: 'fr', it: 'it', ar: 'ar', zh: 'zh-cn', ja: 'ja' };

const placeOf = (city: City) => [...new Set([city.name, city.state, city.country])].filter(Boolean).join(', ');

export function hotelUrl(city: City, checkin: string, checkout: string, adults: number, lang: Lang) {
  const query = new URLSearchParams({
    ss: placeOf(city),
    // Só com o nome, o Booking muitas vezes não acha a cidade e mostra 0 hotéis
    latitude: String(city.coords[0]),
    longitude: String(city.coords[1]),
    checkin,
    checkout,
    group_adults: String(adults),
    no_rooms: '1',
    group_children: '0',
    lang: BOOKING_LANG[lang],
  });
  return `https://www.booking.com/searchresults.html?${query}`;
}

export function carUrl(city: City, pickup: string, dropoff: string) {
  const place = placeOf(city);
  const coordinates = city.coords.join(',');
  const [puYear, puMonth, puDay] = pickup.split('-').map((n) => String(Number(n)));
  const [doYear, doMonth, doDay] = dropoff.split('-').map((n) => String(Number(n)));
  const query = new URLSearchParams({
    locationName: place,
    dropLocationName: place,
    coordinates,
    dropCoordinates: coordinates,
    driversAge: '30',
    puDay,
    puMonth,
    puYear,
    puHour: '10',
    puMinute: '0',
    doDay,
    doMonth,
    doYear,
    doHour: '10',
    doMinute: '0',
    ftsType: 'C',
    dropFtsType: 'C',
  });
  return `https://www.rentalcars.com/search-results?${query}`;
}
