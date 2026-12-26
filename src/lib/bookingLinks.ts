import type { Lang } from '../i18n';
import type { City, CityContext } from '../types';
import { cityCode } from './cityCode';

/**
 * Links que abrem a busca já preenchida nos sites de reserva. Vão só a cidade, as datas e os adultos;
 * nada que identifique a pessoa. Com código de afiliado na Vercel, o link leva o código (comissão)
 * e a tela mostra o aviso de link de parceiro.
 */
export const HOTEL_SITE = 'Booking.com';
export const CAR_SITE = 'Rentalcars.com';

/** Códigos de afiliado (públicos: vão no link). Vazios: links normais, sem aviso. */
const BOOKING_AID = (import.meta.env.VITE_BOOKING_AID ?? '').trim();
const RENTALCARS_CODE = (import.meta.env.VITE_RENTALCARS_AFFILIATE ?? '').trim();
export const HOTEL_PARTNER = Boolean(BOOKING_AID);
export const CAR_PARTNER = Boolean(RENTALCARS_CODE);

const GOOGLE_LANG: Record<Lang, string> = { 'pt-BR': 'pt-BR', en: 'en', es: 'es', fr: 'fr', it: 'it', ar: 'ar', zh: 'zh-CN', ja: 'ja' };

type FlightPlace = Pick<CityContext, 'name' | 'country' | 'currency'>;

/** Código da cidade quando conhecido (o Google entende "RIO", "PAR"); senão o nome com o país */
const flightPlace = (place: FlightPlace) => cityCode(place) ?? [place.name, place.country].filter(Boolean).join(', ');

/**
 * Busca no Google Voos já preenchida. O Google lê a frase em inglês do parâmetro q
 * ("Flights to X from Y on 2027-01-10 through 2027-01-17"); sem volta, vira só ida.
 * Ainda sem afiliado: quando houver (Skyscanner, Kiwi.com), o link muda só aqui.
 */
export function flightUrl(from: FlightPlace, to: FlightPlace, depart: string, back: string | null, lang: Lang, currency?: string) {
  const q = `Flights to ${flightPlace(to)} from ${flightPlace(from)} on ${depart}${back ? ` through ${back}` : ' one way'}`;
  const query = new URLSearchParams({ q, hl: GOOGLE_LANG[lang] });
  if (currency) query.set('curr', currency);
  return `https://www.google.com/travel/flights?${query}`;
}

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
  if (BOOKING_AID) query.set('aid', BOOKING_AID);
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
  if (RENTALCARS_CODE) query.set('affiliateCode', RENTALCARS_CODE);
  return `https://www.rentalcars.com/search-results?${query}`;
}
