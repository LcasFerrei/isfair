/**
 * Código IATA da cidade, só para exibir no estilo painel de voo ("FOR → SCL").
 * A chave leva a moeda porque há cidades com o mesmo nome (Santiago do Chile e Santiago de Compostela).
 * Cidade fora da lista não mostra código: melhor sem do que errado.
 */
const CODES: Record<string, Record<string, string>> = {
  BRL: {
    'rio de janeiro': 'RIO', 'sao paulo': 'SAO', salvador: 'SSA', fortaleza: 'FOR', florianopolis: 'FLN', recife: 'REC', natal: 'NAT',
    maceio: 'MCZ', 'joao pessoa': 'JPA', jericoacoara: 'JJD', 'porto seguro': 'BPS', 'foz do iguacu': 'IGU', 'belo horizonte': 'BHZ',
    brasilia: 'BSB', curitiba: 'CWB', 'porto alegre': 'POA', manaus: 'MAO', belem: 'BEL', 'fernando de noronha': 'FEN', goiania: 'GYN',
    cuiaba: 'CGB', 'campo grande': 'CGR', vitoria: 'VIX', 'sao luis': 'SLZ', teresina: 'THE', aracaju: 'AJU',
  },
  ARS: { 'buenos aires': 'BUE', mendoza: 'MDZ', cordoba: 'COR', bariloche: 'BRC', 'san carlos de bariloche': 'BRC', ushuaia: 'USH', salta: 'SLA', 'puerto iguazu': 'IGR', 'el calafate': 'FTE', rosario: 'ROS' },
  CLP: { santiago: 'SCL', 'santiago do chile': 'SCL', 'santiago de chile': 'SCL', 'santiago du chili': 'SCL', 'santiago del cile': 'SCL', calama: 'CJC', 'punta arenas': 'PUQ', 'puerto montt': 'PMC', antofagasta: 'ANF', iquique: 'IQQ' },
  UYU: { montevideo: 'MVD', montevideu: 'MVD', 'punta del este': 'PDP' },
  BOB: { 'la paz': 'LPB', 'santa cruz de la sierra': 'VVI', cochabamba: 'CBB', sucre: 'SRE', uyuni: 'UYU' },
  PYG: { assuncao: 'ASU', asuncion: 'ASU', assomption: 'ASU', 'ciudad del este': 'AGT' },
  PEN: { lima: 'LIM', cusco: 'CUZ', cuzco: 'CUZ', arequipa: 'AQP', iquitos: 'IQT' },
  COP: { bogota: 'BOG', medellin: 'MDE', cartagena: 'CTG', 'cartagena das indias': 'CTG', 'cartagena de indias': 'CTG', cali: 'CLO', 'santa marta': 'SMR' },
  MXN: { 'cidade do mexico': 'MEX', 'ciudad de mexico': 'MEX', 'mexico city': 'MEX', cancun: 'CUN', 'la paz': 'LAP', guadalajara: 'GDL', monterrey: 'MTY', 'puerto vallarta': 'PVR', oaxaca: 'OAX' },
  USD: {
    'nova york': 'NYC', 'nova iorque': 'NYC', 'new york': 'NYC', 'nueva york': 'NYC', miami: 'MIA', orlando: 'ORL', 'los angeles': 'LAX',
    'san francisco': 'SFO', 'las vegas': 'LAS', chicago: 'CHI', boston: 'BOS', washington: 'WAS', quito: 'UIO', guayaquil: 'GYE', seattle: 'SEA', 'san diego': 'SAN', atlanta: 'ATL', denver: 'DEN', honolulu: 'HNL',
  },
  CAD: { toronto: 'YTO', vancouver: 'YVR', montreal: 'YMQ' },
  EUR: {
    lisboa: 'LIS', lisbon: 'LIS', lisbonne: 'LIS', lisbona: 'LIS', porto: 'OPO', madri: 'MAD', madrid: 'MAD', barcelona: 'BCN', barcelone: 'BCN',
    barcellona: 'BCN', paris: 'PAR', parigi: 'PAR', nice: 'NCE', roma: 'ROM', rome: 'ROM', milao: 'MIL', milan: 'MIL', milano: 'MIL',
    veneza: 'VCE', venice: 'VCE', venezia: 'VCE', florenca: 'FLR', florence: 'FLR', firenze: 'FLR', napoles: 'NAP', napoli: 'NAP',
    amsterda: 'AMS', amsterdam: 'AMS', berlim: 'BER', berlin: 'BER', berlino: 'BER', munique: 'MUC', munich: 'MUC', viena: 'VIE', vienna: 'VIE',
    atenas: 'ATH', athens: 'ATH', dublin: 'DUB', bruxelas: 'BRU', brussels: 'BRU', bruxelles: 'BRU', sevilha: 'SVQ', sevilla: 'SVQ', seville: 'SVQ', malaga: 'AGP', frankfurt: 'FRA', hamburgo: 'HAM', hamburg: 'HAM',
    faro: 'FAO', funchal: 'FNC', lyon: 'LYS', palermo: 'PMO', helsinque: 'HEL', helsinki: 'HEL',
  },
  GBP: { londres: 'LON', london: 'LON', londra: 'LON', edimburgo: 'EDI', edinburgh: 'EDI' },
  CHF: { zurique: 'ZRH', zurich: 'ZRH', genebra: 'GVA', geneva: 'GVA' },
  JPY: { toquio: 'TYO', tokyo: 'TYO', tokio: 'TYO', osaka: 'OSA' },
  KRW: { seul: 'SEL', seoul: 'SEL' },
  CNY: { pequim: 'BJS', beijing: 'BJS', xangai: 'SHA', shanghai: 'SHA' },
  INR: { mumbai: 'BOM', 'nova delhi': 'DEL', 'new delhi': 'DEL' },
  AUD: { sydney: 'SYD', sidney: 'SYD', melbourne: 'MEL' },
  AED: { dubai: 'DXB', 'abu dhabi': 'AUH' },
  TRY: { istambul: 'IST', istanbul: 'IST', estambul: 'IST' },
  THB: { bangkok: 'BKK', bangcoc: 'BKK', phuket: 'HKT' },
  EGP: { cairo: 'CAI', 'el cairo': 'CAI', 'le caire': 'CAI' },
  ZAR: { 'cidade do cabo': 'CPT', 'cape town': 'CPT', 'ciudad del cabo': 'CPT', joanesburgo: 'JNB', johannesburg: 'JNB' },
  CZK: { praga: 'PRG', prague: 'PRG' },
  HUF: { budapeste: 'BUD', budapest: 'BUD' },
};

export function cityCode({ name, currency }: { name: string; currency: string }): string | undefined {
  const key = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
  return CODES[currency]?.[key];
}
