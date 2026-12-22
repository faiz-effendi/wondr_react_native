/** Position on the map, in degrees. */
export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface Branch extends Coordinates {
  id: string;
  name: string;
  address: string;
  /** Null when no reliable source was found: the screen then shows BNI Call. */
  phone: string | null;
  /** Monday to Friday. */
  weekdayHours: string | null;
}

/** BNI's general line. */
export const BNI_CALL = '1500046';

/*
 * Collected in December 2026.
 * - Coordinates: the BNI object on OpenStreetMap named above each branch (openstreetmap.org/way/… or /node/…).
 * - Address, phone and hours: bni.co.id "Cabang yang beroperasi" and the branch finder, read through search results
 *   because the pages did not open. Part of that list is about 4 years old, and nobody has called the numbers.
 */
export const branches: Branch[] = [
  {
    // way/490044674. Phone from a BNI notice of December 2025.
    id: 'kramat',
    name: 'KC Kramat',
    address: 'Jl. Kramat Raya No. 154-156',
    latitude: -6.1890235,
    longitude: 106.8459725,
    phone: '0212301137',
    weekdayHours: '08.00–15.00',
  },
  {
    // way/487370084
    id: 'gambir',
    name: 'KC Gambir',
    address: 'Jl. Kebon Sirih No. 51-53',
    latitude: -6.1834422,
    longitude: 106.8277109,
    phone: '0213905474',
    weekdayHours: '08.00–15.00',
  },
  {
    // way/367527389
    id: 'jakarta-pusat',
    name: 'KC Jakarta Pusat',
    address: 'Jl. Jend. Sudirman Kav. 1',
    latitude: -6.2034018,
    longitude: 106.821193,
    phone: '0215728101',
    weekdayHours: '08.00–15.00',
  },
  {
    // way/498186165
    id: 'pecenongan',
    name: 'KC Pecenongan',
    address: 'Jl. Pecenongan No. 52',
    latitude: -6.1648765,
    longitude: 106.8268216,
    phone: '0213507484',
    weekdayHours: '08.00–15.00',
  },
  {
    // node/6135103946. Moved here from Jl. Gatot Subroto Kav. 55 in December 2022; older lists show the old address.
    id: 'senayan',
    name: 'KC Senayan',
    address: 'Menara BNI, Jl. Pejompongan Raya No. 7',
    latitude: -6.203806,
    longitude: 106.8032889,
    phone: '0215707474',
    weekdayHours: '08.00–15.00',
  },
  {
    // way/483589980. No source for the hours, and the only phone number is from a blog of 2014.
    id: 'manggarai',
    name: 'BNI Manggarai',
    address: 'Jl. Sultan Agung No. 60, Setiabudi',
    latitude: -6.2083766,
    longitude: 106.8439853,
    phone: null,
    weekdayHours: null,
  },
  {
    // node/4878075532. Matches the street, not proven to be this building.
    id: 'harmoni',
    name: 'KC Harmoni',
    address: 'Jl. Gajah Mada No. 3-5, Duta Merlin Blok A',
    latitude: -6.1667963,
    longitude: 106.8201303,
    phone: '0216333820',
    weekdayHours: '08.00–15.00',
  },
  {
    // node/6219025294. About 100 m from the building with this number. Hours from OpenStreetMap.
    id: 'cikini',
    name: 'KCP Cikini',
    address: 'Jl. Cikini Raya Kav. 62-64',
    latitude: -6.193149,
    longitude: 106.8388209,
    phone: '02121392162',
    weekdayHours: '08.30–15.00',
  },
];
