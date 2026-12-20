import type { Lang } from '../i18n';

/** Fotos da página inicial: public/places/<id>.webp (1920 px) e <id>-960.webp */
export interface PlacePhoto {
  id: string;
  countryCode: string;
  names: Record<Lang, string>;
  /** Altura da foto que precisa aparecer quando ela é cortada numa faixa larga (object-position) */
  focus: string;
  /** A licença Creative Commons exige autor, página da foto e licença à vista; a CC0 (domínio público) não, mas o crédito fica igual */
  author: string;
  source: string;
  license: 'BY-SA 3.0' | 'BY-SA 4.0' | 'CC0';
  /** Destino da viagem ao tocar em "Planejar viagem" (lib/placeTrip.ts) */
  trip: PlaceTrip;
}

/**
 * Cidade usada como destino. Parque, monumento ou região vira a cidade de entrada
 * (Machu Picchu → Cusco), para o roteiro, o hotel e o carro funcionarem.
 */
export type PlaceTrip =
  | { curated: string }
  | { coords: [number, number]; region: string; timezone: string; gateway?: Record<Lang, string> };

const COMMONS = 'https://commons.wikimedia.org/wiki/File:';

/** Mesmo nome em todos os idiomas de alfabeto latino, salvo exceções */
const names = (latin: string, ar: string, zh: string, ja: string, others: Partial<Record<Lang, string>> = {}): Record<Lang, string> => ({
  'pt-BR': latin,
  en: latin,
  es: latin,
  fr: latin,
  it: latin,
  ar,
  zh,
  ja,
  ...others,
});

export const PLACES: PlacePhoto[] = [
  {
    id: 'santorini',
    countryCode: 'GR',
    names: names('Santorini', 'سانتوريني', '圣托里尼', 'サントリーニ島', { fr: 'Santorin' }),
    focus: '50% 55%',
    author: 'Giles Laurent',
    source: `${COMMONS}1000_Three_domes_of_Oia_in_Santorini_Photo_by_Giles_Laurent.jpg`,
    license: 'BY-SA 4.0',
    trip: { coords: [36.4167, 25.4317], region: 'South Aegean', timezone: 'Europe/Athens' },
  },
  {
    id: 'new-york',
    countryCode: 'US',
    names: names('New York', 'نيويورك', '纽约', 'ニューヨーク', { 'pt-BR': 'Nova York', es: 'Nueva York' }),
    focus: '50% 25%',
    author: 'King of Hearts',
    source: `${COMMONS}Lower_Manhattan_from_Jersey_City_November_2014_panorama_2.jpg`,
    license: 'BY-SA 3.0',
    trip: { coords: [40.7128, -74.006], region: 'New York', timezone: 'America/New_York' },
  },
  {
    id: 'rio',
    countryCode: 'BR',
    names: names('Rio de Janeiro', 'ريو دي جانيرو', '里约热内卢', 'リオデジャネイロ', { es: 'Río de Janeiro' }),
    focus: '50% 45%',
    author: 'Matthias Bethke',
    source: `${COMMONS}20170825_Blick_auf_den_Corcovado_und_den_P%C3%A3o_de_A%C3%A7%C3%BAcar.jpg`,
    license: 'BY-SA 4.0',
    trip: { curated: 'rio' },
  },
  {
    id: 'paris',
    countryCode: 'FR',
    names: names('Paris', 'باريس', '巴黎', 'パリ', { es: 'París', it: 'Parigi' }),
    focus: '50% 25%',
    author: 'DXR',
    source: `${COMMONS}Notre-Dame_de_Paris_and_%C3%8Ele_de_la_Cit%C3%A9_at_dusk_140516_1.jpg`,
    license: 'BY-SA 3.0',
    trip: { coords: [48.8566, 2.3522], region: 'Île-de-France', timezone: 'Europe/Paris' },
  },
  {
    id: 'kyoto',
    countryCode: 'JP',
    names: names('Kyoto', 'كيوتو', '京都', '京都', { 'pt-BR': 'Quioto', es: 'Kioto' }),
    focus: '50% 25%',
    author: 'Basile Morin',
    source: `${COMMONS}Yasaka-dori_early_morning_with_street_lanterns_and_the_Tower_of_Yasaka_(Hokan-ji_Temple),_Kyoto,_Japan.jpg`,
    license: 'BY-SA 4.0',
    trip: { coords: [35.0116, 135.7681], region: 'Kyoto', timezone: 'Asia/Tokyo' },
  },
  {
    id: 'miami',
    countryCode: 'US',
    names: names('Miami', 'ميامي', '迈阿密', 'マイアミ'),
    focus: '50% 28%',
    author: 'Wilfredo Rodríguez',
    source: `${COMMONS}Miami_skyline_across_Biscayne_Bay_02.jpg`,
    license: 'CC0',
    trip: { coords: [25.7617, -80.1918], region: 'Florida', timezone: 'America/New_York' },
  },
  {
    id: 'torres-del-paine',
    countryCode: 'CL',
    names: names('Torres del Paine', 'توريس ديل باين', '百内国家公园', 'トーレス・デル・パイネ'),
    focus: '50% 45%',
    author: 'Diego Delso',
    source: `${COMMONS}Cuernos_del_Paine,_Parque_Nacional_Torres_del_Paine,_Chile6.jpg`,
    license: 'BY-SA 3.0',
    trip: {
      coords: [-51.7236, -72.4875],
      region: 'Magallanes',
      timezone: 'America/Punta_Arenas',
      gateway: names('Puerto Natales', 'بويرتو ناتاليس', '纳塔莱斯港', 'プエルト・ナタレス'),
    },
  },
  {
    id: 'rome',
    countryCode: 'IT',
    names: names('Roma', 'روما', '罗马', 'ローマ', { en: 'Rome', fr: 'Rome' }),
    focus: '50% 40%',
    author: 'Wilfredo Rodríguez',
    source: `${COMMONS}Colosseum_of_Rome,_Italy.jpg`,
    license: 'CC0',
    trip: { coords: [41.9028, 12.4964], region: 'Lazio', timezone: 'Europe/Rome' },
  },
  {
    id: 'great-wall',
    countryCode: 'CN',
    names: names('Great Wall', 'سور الصين العظيم', '长城', '万里の長城', {
      'pt-BR': 'Muralha da China',
      es: 'Gran Muralla',
      fr: 'Grande Muraille',
      it: 'Grande Muraglia',
    }),
    focus: '50% 50%',
    author: 'Jakub Hałun',
    source: `${COMMONS}20090529_Great_Wall_8125.jpg`,
    license: 'BY-SA 3.0',
    trip: {
      coords: [39.9042, 116.4074],
      region: 'Beijing',
      timezone: 'Asia/Shanghai',
      gateway: names('Beijing', 'بكين', '北京', '北京', { 'pt-BR': 'Pequim', es: 'Pekín', fr: 'Pékin', it: 'Pechino' }),
    },
  },
  {
    id: 'orlando',
    countryCode: 'US',
    names: names('Orlando', 'أورلاندو', '奥兰多', 'オーランド'),
    focus: '50% 42%',
    author: 'Benoît Prieur',
    source: `${COMMONS}View_of_Lake_Eola_(Orlando)_May_2023.JPG`,
    license: 'CC0',
    trip: { coords: [28.5383, -81.3792], region: 'Florida', timezone: 'America/New_York' },
  },
  {
    id: 'taj-mahal',
    countryCode: 'IN',
    names: names('Taj Mahal', 'تاج محل', '泰姬陵', 'タージ・マハル'),
    focus: '50% 28%',
    author: 'Antrix3',
    source: `${COMMONS}Aks_The_Reflection_Taj_Mahal.jpg`,
    license: 'BY-SA 4.0',
    trip: {
      coords: [27.1767, 78.0081],
      region: 'Uttar Pradesh',
      timezone: 'Asia/Kolkata',
      gateway: names('Agra', 'أغرا', '阿格拉', 'アーグラ'),
    },
  },
  {
    id: 'london',
    countryCode: 'GB',
    names: names('London', 'لندن', '伦敦', 'ロンドン', { 'pt-BR': 'Londres', es: 'Londres', fr: 'Londres', it: 'Londra' }),
    focus: '50% 26%',
    author: 'Bjørn Erik Pedersen',
    source: `${COMMONS}Big_Ben_at_sunrise,_2016.jpg`,
    license: 'BY-SA 4.0',
    trip: { coords: [51.5074, -0.1278], region: 'England', timezone: 'Europe/London' },
  },
  {
    id: 'iguazu',
    countryCode: 'AR',
    names: names('Iguazú', 'شلالات إيغوازو', '伊瓜苏瀑布', 'イグアスの滝', {
      'pt-BR': 'Cataratas do Iguaçu',
      en: 'Iguazu Falls',
      es: 'Cataratas del Iguazú',
      fr: 'Chutes d’Iguazú',
      it: 'Cascate dell’Iguazú',
    }),
    focus: '50% 50%',
    author: 'Bernard Gagnon',
    source: `${COMMONS}Iguaz%C3%BA_Falls_03.jpg`,
    license: 'BY-SA 4.0',
    trip: {
      coords: [-25.5991, -54.5736],
      region: 'Misiones',
      timezone: 'America/Argentina/Cordoba',
      gateway: names('Puerto Iguazú', 'بويرتو إيغوازو', '伊瓜苏港', 'プエルト・イグアス'),
    },
  },
  {
    id: 'cappadocia',
    countryCode: 'TR',
    names: names('Cappadocia', 'كابادوكيا', '卡帕多奇亚', 'カッパドキア', { 'pt-BR': 'Capadócia', es: 'Capadocia', fr: 'Cappadoce' }),
    focus: '50% 50%',
    author: 'Benh LIEU SONG',
    source: `${COMMONS}Cappadocia_Aerial_View_Landscape.jpg`,
    license: 'BY-SA 4.0',
    trip: {
      coords: [38.6431, 34.8289],
      region: 'Nevşehir',
      timezone: 'Europe/Istanbul',
      gateway: names('Göreme', 'غوريمي', '格雷梅', 'ギョレメ'),
    },
  },
  {
    id: 'machu-picchu',
    countryCode: 'PE',
    names: names('Machu Picchu', 'ماتشو بيتشو', '马丘比丘', 'マチュ・ピチュ'),
    focus: '50% 50%',
    author: 'Martin St-Amant',
    source: `${COMMONS}99_-_Machu_Picchu_-_Juin_2009.edit3.jpg`,
    license: 'BY-SA 3.0',
    trip: {
      coords: [-13.532, -71.9675],
      region: 'Cusco',
      timezone: 'America/Lima',
      gateway: names('Cusco', 'كوسكو', '库斯科', 'クスコ', { fr: 'Cuzco' }),
    },
  },
];
