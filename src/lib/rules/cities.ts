import { normalize } from "./text";

/** Cidades em português e seus fusos. A primeira de cada fuso dá nome a ele. */
const CITIES: Record<string, string> = {
  "America/Sao_Paulo":
    "São Paulo, Rio de Janeiro, Brasília, Belo Horizonte, Curitiba, Porto Alegre, Florianópolis, Goiânia, Vitória, Campinas, Foz do Iguaçu",
  "America/Bahia": "Salvador, Porto Seguro, Ilhéus",
  "America/Fortaleza": "Fortaleza, Natal, João Pessoa, São Luís, Teresina, Jericoacoara",
  "America/Recife": "Recife, Porto de Galinhas",
  "America/Maceio": "Maceió, Aracaju",
  "America/Belem": "Belém, Macapá",
  "America/Araguaina": "Palmas, Jalapão",
  "America/Manaus": "Manaus",
  "America/Cuiaba": "Cuiabá",
  "America/Campo_Grande": "Campo Grande, Bonito",
  "America/Porto_Velho": "Porto Velho",
  "America/Boa_Vista": "Boa Vista",
  "America/Rio_Branco": "Rio Branco",
  "America/Noronha": "Fernando de Noronha",
  "America/Argentina/Buenos_Aires": "Buenos Aires, Mendoza, Bariloche, Córdoba, Ushuaia, El Calafate",
  "America/Santiago": "Santiago, San Pedro de Atacama, Valparaíso",
  "America/Punta_Arenas": "Punta Arenas, Puerto Natales, Torres del Paine",
  "Pacific/Easter": "Ilha de Páscoa",
  "America/Montevideo": "Montevidéu, Punta del Este, Colônia do Sacramento",
  "America/Asuncion": "Assunção, Ciudad del Este",
  "America/La_Paz": "La Paz, Santa Cruz de la Sierra, Uyuni",
  "America/Lima": "Lima, Cusco, Machu Picchu",
  "America/Bogota": "Bogotá, Cartagena, Medellín, San Andrés",
  "America/Guayaquil": "Quito, Guayaquil",
  "Pacific/Galapagos": "Galápagos",
  "America/Caracas": "Caracas",
  "America/Panama": "Cidade do Panamá",
  "America/Costa_Rica": "San José (Costa Rica)",
  "America/Havana": "Havana, Varadero",
  "America/Santo_Domingo": "Santo Domingo, Punta Cana",
  "America/Puerto_Rico": "San Juan (Porto Rico)",
  "America/Curacao": "Curaçao",
  "America/Aruba": "Aruba",
  "America/Jamaica": "Kingston, Montego Bay",
  "America/Nassau": "Nassau, Bahamas",
  "America/Mexico_City": "Cidade do México, Guadalajara, Oaxaca",
  "America/Cancun": "Cancún, Playa del Carmen, Tulum",
  "America/Mazatlan": "Los Cabos",
  "America/New_York":
    "Nova York, Miami, Orlando, Boston, Washington, Atlanta, Filadélfia, Fort Lauderdale, Tampa",
  "America/Chicago": "Chicago, Dallas, Houston, Nova Orleans, Austin, Nashville",
  "America/Denver": "Denver, Salt Lake City",
  "America/Phoenix": "Phoenix, Grand Canyon",
  "America/Los_Angeles": "Los Angeles, São Francisco, Las Vegas, San Diego, Seattle, Portland",
  "America/Anchorage": "Anchorage",
  "Pacific/Honolulu": "Honolulu, Havaí",
  "America/Toronto": "Toronto, Montreal, Ottawa, Quebec, Niagara Falls",
  "America/Winnipeg": "Winnipeg",
  "America/Edmonton": "Calgary, Edmonton, Banff",
  "America/Vancouver": "Vancouver, Whistler",
  "America/Halifax": "Halifax",
  "Europe/Lisbon": "Lisboa, Porto, Faro, Coimbra",
  "Atlantic/Madeira": "Madeira, Funchal",
  "Atlantic/Azores": "Açores, Ponta Delgada",
  "Europe/Madrid": "Madri, Barcelona, Sevilha, Valência, Málaga, Ibiza, Palma de Maiorca, Bilbao",
  "Atlantic/Canary": "Ilhas Canárias, Tenerife",
  "Europe/Paris": "Paris, Nice, Lyon, Marselha, Bordeaux, Estrasburgo",
  "Europe/London": "Londres, Edimburgo, Manchester, Liverpool, Glasgow",
  "Europe/Dublin": "Dublin",
  "Europe/Rome": "Roma, Milão, Veneza, Florença, Nápoles, Bolonha, Turim, Palermo",
  "Europe/Berlin": "Berlim, Frankfurt, Munique, Hamburgo, Colônia (Alemanha), Düsseldorf",
  "Europe/Zurich": "Zurique, Genebra, Berna, Interlaken, Lucerna",
  "Europe/Amsterdam": "Amsterdã, Roterdã",
  "Europe/Brussels": "Bruxelas, Bruges",
  "Europe/Luxembourg": "Luxemburgo",
  "Europe/Vienna": "Viena, Salzburgo, Innsbruck",
  "Europe/Prague": "Praga",
  "Europe/Budapest": "Budapeste",
  "Europe/Warsaw": "Varsóvia, Cracóvia",
  "Europe/Copenhagen": "Copenhague",
  "Europe/Oslo": "Oslo, Bergen, Tromsø",
  "Europe/Stockholm": "Estocolmo",
  "Europe/Helsinki": "Helsinque, Rovaniemi",
  "Atlantic/Reykjavik": "Reykjavik",
  "Europe/Tallinn": "Tallinn",
  "Europe/Riga": "Riga",
  "Europe/Vilnius": "Vilnius",
  "Europe/Zagreb": "Zagreb, Dubrovnik, Split",
  "Europe/Ljubljana": "Liubliana",
  "Europe/Belgrade": "Belgrado",
  "Europe/Bucharest": "Bucareste",
  "Europe/Sofia": "Sófia",
  "Europe/Athens": "Atenas, Santorini, Mykonos, Creta",
  "Europe/Malta": "Malta",
  "Europe/Istanbul": "Istambul, Capadócia, Ancara",
  "Europe/Kyiv": "Kiev",
  "Europe/Moscow": "Moscou, São Petersburgo",
  "Africa/Casablanca": "Casablanca, Marrakech, Fez",
  "Africa/Cairo": "Cairo, Luxor, Sharm el-Sheikh",
  "Africa/Tunis": "Túnis",
  "Africa/Johannesburg": "Joanesburgo, Cidade do Cabo, Kruger",
  "Africa/Nairobi": "Nairóbi",
  "Africa/Dar_es_Salaam": "Zanzibar, Serengeti",
  "Africa/Addis_Ababa": "Adis Abeba",
  "Africa/Luanda": "Luanda",
  "Africa/Maputo": "Maputo",
  "Africa/Lagos": "Lagos",
  "Africa/Windhoek": "Windhoek",
  "Atlantic/Cape_Verde": "Cabo Verde, Praia",
  "Indian/Mauritius": "Ilhas Maurício",
  "Indian/Mahe": "Seychelles",
  "Indian/Maldives": "Maldivas, Malé",
  "Asia/Dubai": "Dubai, Abu Dhabi",
  "Asia/Qatar": "Doha",
  "Asia/Riyadh": "Riade",
  "Asia/Jerusalem": "Jerusalém, Tel Aviv",
  "Asia/Amman": "Amã, Petra",
  "Asia/Beirut": "Beirute",
  "Asia/Kolkata": "Nova Délhi, Mumbai, Agra, Jaipur, Goa",
  "Asia/Kathmandu": "Katmandu",
  "Asia/Colombo": "Colombo",
  "Asia/Bangkok": "Bangkok, Phuket, Chiang Mai, Krabi",
  "Asia/Ho_Chi_Minh": "Ho Chi Minh, Hanói, Da Nang",
  "Asia/Phnom_Penh": "Phnom Penh, Siem Reap",
  "Asia/Singapore": "Singapura",
  "Asia/Kuala_Lumpur": "Kuala Lumpur",
  "Asia/Jakarta": "Jacarta",
  "Asia/Makassar": "Bali, Denpasar",
  "Asia/Manila": "Manila",
  "Asia/Hong_Kong": "Hong Kong",
  "Asia/Macau": "Macau",
  "Asia/Shanghai": "Xangai, Pequim, Cantão, Shenzhen",
  "Asia/Taipei": "Taipei",
  "Asia/Seoul": "Seul, Busan",
  "Asia/Tokyo": "Tóquio, Osaka, Quioto, Hiroshima, Sapporo, Okinawa",
  "Australia/Sydney": "Sydney, Camberra",
  "Australia/Melbourne": "Melbourne",
  "Australia/Brisbane": "Brisbane, Gold Coast, Cairns",
  "Australia/Adelaide": "Adelaide",
  "Australia/Perth": "Perth",
  "Pacific/Auckland": "Auckland, Queenstown, Wellington",
  "Pacific/Fiji": "Fiji",
  "Pacific/Tahiti": "Taiti, Bora Bora",
};

export type City = { name: string; timeZone: string };

const ALL: (City & { key: string })[] = Object.entries(CITIES).flatMap(([timeZone, names]) =>
  names.split(", ").map((name) => ({ name, timeZone, key: normalize(name) })),
);

/** Nome em português para o fuso; fusos fora da lista usam o nome técnico. */
export function timeZoneName(timeZone: string): string {
  return (
    CITIES[timeZone]?.split(", ")[0] ?? timeZone.slice(timeZone.lastIndexOf("/") + 1).replaceAll("_", " ")
  );
}

/** Busca cidades sem ligar para acentos; completa com os demais fusos do mundo. */
export function searchCities(query: string, limit = 8): City[] {
  const key = normalize(query.trim());
  if (!key) return ALL.slice(0, limit);
  const starts = ALL.filter((c) => c.key.startsWith(key));
  const contains = ALL.filter((c) => !c.key.startsWith(key) && c.key.includes(key));
  const found: City[] = [...starts, ...contains].map(({ name, timeZone }) => ({ name, timeZone }));
  if (found.length < limit) {
    const known = new Set(found.map((c) => c.timeZone));
    for (const timeZone of Intl.supportedValuesOf("timeZone")) {
      if (!known.has(timeZone) && normalize(timeZone.replaceAll("_", " ")).includes(key)) {
        found.push({ name: timeZoneName(timeZone), timeZone });
      }
    }
  }
  return found.slice(0, limit);
}
