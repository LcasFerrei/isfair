import type { Lang } from '../i18n/types';

/**
 * Nomes das cidades com preços próprios (data/cities.ts) nos idiomas de outro alfabeto.
 * Chave: o nome como está em cities.ts. Cidades vindas da busca já chegam no idioma da pessoa (Open-Meteo).
 * Para a IA, os links de reserva e as buscas, continua valendo o nome original.
 */
const LOCAL_NAMES: Partial<Record<Lang, Record<string, string>>> = {
  ar: {
    'Rio de Janeiro': 'ريو دي جانيرو',
    'São Paulo': 'ساو باولو',
    Salvador: 'سلفادور',
    Fortaleza: 'فورتاليزا',
    Florianópolis: 'فلوريانوبوليس',
    Recife: 'ريسيفي',
    Natal: 'ناتال',
    Maceió: 'ماسيو',
    'João Pessoa': 'جواو بيسوا',
    'Porto de Galinhas': 'بورتو دي غالينياس',
    Jericoacoara: 'جيريكواكوارا',
    'Porto Seguro': 'بورتو سيغورو',
    Búzios: 'بوزيوس',
    'Arraial do Cabo': 'أرايال دو كابو',
    Paraty: 'باراتي',
    Ilhabela: 'إيلابيلا',
    'Foz do Iguaçu': 'فوز دو إيغواسو',
    Gramado: 'غرامادو',
    'Belo Horizonte': 'بيلو هوريزونتي',
    Brasília: 'برازيليا',
    Curitiba: 'كوريتيبا',
    'Porto Alegre': 'بورتو أليغري',
    Manaus: 'ماناوس',
    Belém: 'بيليم',
    'Fernando de Noronha': 'فرناندو دي نورونيا',
    Bonito: 'بونيتو',
    'Lençóis (Chapada Diamantina)': 'لينسويس (شابادا ديامانتينا)',
  },
};

/** Idioma atual, definido pelo I18nProvider (como o locale dos formatadores) */
let current: Lang = 'pt-BR';
export const setCityNamesLang = (lang: Lang) => {
  current = lang;
};

/** Nome da cidade para mostrar na tela, no idioma atual */
export const cityName = (name: string): string => LOCAL_NAMES[current]?.[name] ?? name;
