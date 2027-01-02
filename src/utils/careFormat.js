export const PR_REGIONS = [
  'San Juan',
  'Bayamón',
  'Carolina',
  'Caguas',
  'Arecibo',
  'Aguadilla',
  'Mayagüez',
  'Ponce',
  'Guayama',
  'Humacao',
];

export const MACRO_REGIONS = [
  { id: 'metro', label: { es: 'Metro', en: 'Metro' }, subRegions: ['San Juan', 'Bayamón', 'Carolina'] },
  { id: 'este', label: { es: 'Este', en: 'East' }, subRegions: ['Caguas', 'Humacao'] },
  { id: 'sur', label: { es: 'Sur', en: 'South' }, subRegions: ['Ponce', 'Guayama'] },
  { id: 'oeste', label: { es: 'Oeste', en: 'West' }, subRegions: ['Mayagüez', 'Aguadilla'] },
  { id: 'norte_centro', label: { es: 'Norte / Centro', en: 'North / Central' }, subRegions: ['Arecibo'] },
];

export function isTenRegion(value) {
  return PR_REGIONS.includes(value);
}

export function getMacroRegionById(id) {
  return MACRO_REGIONS.find((m) => m.id === id) || null;
}

export function mapRegionToMacro(regionParam) {
  if (!regionParam) return '';
  const direct = MACRO_REGIONS.find((m) => m.id === regionParam);
  if (direct) return direct.id;
  const bySub = MACRO_REGIONS.find((m) => m.subRegions.includes(regionParam));
  return bySub ? bySub.id : '';
}

export function getSubRegionsForParam(regionParam) {
  if (!regionParam) return [];
  if (PR_REGIONS.includes(regionParam)) return [regionParam];
  const macro = MACRO_REGIONS.find((m) => m.id === regionParam);
  return macro ? macro.subRegions : [];
}

const MONTHS_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatIsoDate(iso, lang = 'es') {
  if (!iso) return '';
  const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return iso;
  const year = m[1];
  const monthIdx = Number(m[2]) - 1;
  const day = Number(m[3]);
  if (monthIdx < 0 || monthIdx > 11) return iso;
  return lang === 'es'
    ? `${day} ${MONTHS_ES[monthIdx]} ${year}`
    : `${MONTHS_EN[monthIdx]} ${day}, ${year}`;
}

export function formatUsd(amount) {
  if (amount == null || !Number.isFinite(Number(amount))) return '';
  return `$${Math.round(Number(amount)).toLocaleString('en-US')}`;
}

export function normalizeText(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function mapsSearchUrl(query) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function uniqueSortedMunicipios(records) {
  return [...new Set(records.map((r) => r.municipio).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, 'es')
  );
}
