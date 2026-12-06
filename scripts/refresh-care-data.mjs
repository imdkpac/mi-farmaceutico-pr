#!/usr/bin/env node
/**
 * Refreshes verified Puerto Rico caregiving directory JSON files from official public sources:
 *   1. CMS Hospital General Information (xubh-q36u)
 *   2. CMS Nursing Home Provider Information (4pq5-n9py)
 *   3. PR Departamento de la Familia SULME public map (elder-care only, privacy-redacted)
 *   4. PR Departamento de la Familia / ADFAN Registro de Cuidadores Informales (program-level fields only)
 *   5. CMS Home Health Care Agencies (6jpm-sxkc)
 *
 * Privacy guards:
 *   - Never exports staff names, contact-person names, or personal emails.
 *   - Excludes "Hogar Sustituto para Personas con Discapacidad" (elder care only).
 *   - Redacts all Hogar Sustituto listings and any listing whose name appears to be a private
 *     person's name (no business word) to "Hogar Sustituto licenciado · [municipio]" with
 *     license number and municipio only (no personal name, no street address, no map pin).
 *   - Never outputs the SULME contact-person phone (NU_TELEFONO_CONTACTO) as a listing phone;
 *     if NU_TELEFONO_HOGAR is blank or equals NU_TELEFONO_CONTACTO, leaves phone null and sets
 *     contact_via_familia: true.
 *
 * Safety guard:
 *   - Aborts with non-zero exit (without writing files) if any dataset is empty or drops >15%
 *     compared to the currently committed JSON file (pass --force to override during intentional
 *     schema/filter changes).
 *
 * Usage: node scripts/refresh-care-data.mjs [--force]
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../src/data/care');

export function formatPuertoRicoDate(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Puerto_Rico' }).format(date);
}

const VERIFIED_ON = formatPuertoRicoDate();
const FORCE = process.argv.includes('--force');

const SOURCES = {
  cmsHospitals: {
    name: 'CMS Hospital General Information (Care Compare)',
    url: 'https://data.cms.gov/provider-data/dataset/xubh-q36u',
    endpoint: 'https://data.cms.gov/provider-data/api/1/datastore/query/xubh-q36u/0',
  },
  cmsNursingHomes: {
    name: 'CMS Nursing Home Provider Information (Care Compare)',
    url: 'https://data.cms.gov/provider-data/dataset/4pq5-n9py',
    endpoint: 'https://data.cms.gov/provider-data/api/1/datastore/query/4pq5-n9py/0',
  },
  sulme: {
    name: 'Departamento de la Familia de PR (SULME)',
    url: 'https://sulme.familia.pr.gov/mapaPublico',
    endpoint: 'https://sulme.familia.pr.gov/mapaPublico/getEstablecimientos',
  },
  adfanSupport: {
    name: 'ADFAN: Departamento de la Familia de PR (Servicios de Apoyo)',
    url: 'https://cuidadoresinformales.familia.pr.gov/servicios',
    endpoint: 'https://cuidadoresinformales.familia.pr.gov/api/servicios',
  },
  cmsHomeHealth: {
    name: 'CMS Home Health Care Agencies (Care Compare)',
    url: 'https://data.cms.gov/provider-data/dataset/6jpm-sxkc',
    endpoint: 'https://data.cms.gov/provider-data/api/1/datastore/query/6jpm-sxkc/0',
  },
};

const EXCLUDED_SUBTIPOS = new Set([
  'Hogar Sustituto para Personas con Discapacidad',
]);

// Business / institutional keywords used to identify non-personal establishments.
// Deliberately excludes words that are common Spanish given names (Luz, Paz, Esperanza, Amor, Fe, Sol, Rosa)
// and excludes "dba" so "DBA <Owner Name> / <Business Name>" strips the owner half cleanly.
const BUSINESS_WORD_RE =
  /(\b(hogar|hogares|inc|incorporado|corp|corporation|llc|ltd|centro|centros|residencial|residencia|egida|égida|home|homes|care|inst|institucion|institución|instituto|institute|casa|casas|villa|villas|hacienda|asilo|nursing|senior|elderly|campea|casmpea|casm|camed|municipio|municipal|gobierno|departamento|iglesia|fundacion|fundación|asociacion|asociación|sociedad|estancia|estancias|palacio|jardin|jardín|jardines|remanso|refugio|servicios|servicio|club|programa|proyecto|albergue|living|manor|resort|cuido|cuidado|salud|medical|health|enterprise|enterprises|group|grupo|solution|solutions|adulto|adultos|ancianos|envejecientes|abuelos|abuelitos|geriatric|geriatrico|geriátrico|diurno|diurnos|respiro|rehabilitacion|rehabilitación|asistencia|golden|oasis|paraiso|paraíso|mansion|mansión|retiro|posada|atardecer|atardeceres|amanecer|manantial|misericordia|primavera|armonia|armonía|serenidad|tranquilidad|cabaña|cabana|brisas|cielo|tesoro|vivir|cultivando|renaciendo|cristo|projimo|prójimo)\b|careinc|homecare|nursinghome|esperanza de vida)/i;

// Stricter business-word check used ONLY for flagging newly added SULME records for monthly
// person-name review: intentionally excludes CAMPEA/CASMPEA/CASM/CAMED and Municipio/Municipal
// (including "Municipio de ...") so person-named municipal or CAMPEA programs are always flagged.
const REVIEW_BUSINESS_WORD_RE =
  /(\b(hogar|hogares|inc|incorporado|corp|corporation|llc|ltd|centro|centros|residencial|residencia|egida|égida|home|homes|care|inst|institucion|institución|instituto|institute|casa|casas|villa|villas|hacienda|asilo|nursing|senior|elderly|gobierno|departamento|iglesia|fundacion|fundación|asociacion|asociación|sociedad|estancia|estancias|palacio|jardin|jardín|jardines|remanso|refugio|servicios|servicio|club|programa|proyecto|albergue|living|manor|resort|cuido|cuidado|salud|medical|health|enterprise|enterprises|group|grupo|solution|solutions|adulto|adultos|ancianos|envejecientes|abuelos|abuelitos|geriatric|geriatrico|geriátrico|diurno|diurnos|respiro|rehabilitacion|rehabilitación|asistencia|golden|oasis|paraiso|paraíso|mansion|mansión|retiro|posada|atardecer|atardeceres|amanecer|manantial|misericordia|primavera|armonia|armonía|serenidad|tranquilidad|cabaña|cabana|brisas|cielo|tesoro|vivir|cultivando|renaciendo|cristo|projimo|prójimo)\b|careinc|homecare|nursinghome|esperanza de vida)/i;

// Records whose name contains a private/individual person's name rather than a licensed business
// (includes sulme-251, sulme-5662, sulme-5678, unincorporated personal Inst. names, and person-named CAMPEA/day centers).
// Owner decision (Dec 5, 2026): licensed businesses named after their owner (e.g. "Hogar Raul Burgos",
// "Hogar Ileaner Declet Rosa, INC.", "Inst. Hogar Lara Cotto") stay untouched.
const REDACTED_PERSON_NAME_IDS = new Set([
  // Unincorporated personal-name Hogar de Cuidado records
  'sulme-251',   // Municipio de Hatillo- Carmen Vargas
  'sulme-16042', // Institución Alvarado Colón
  'sulme-2020',  // INST. DE JESUS MELENDEZ
  'sulme-225',   // INST. MANUEL ACEVEDO ROSARIO
  // Person-named CAMPEA / day-center records
  'sulme-5662',  // Municipio de Corozal / Petra Marrero Rosado
  'sulme-5678',  // Casmpea Pilar Mangual II
  'sulme-5679',  // CAMPEA Pilar Mangual I
  'sulme-5828',  // CAMPEA Juan García Ducós
  'sulme-5665',  // CAMPEA Rafael Lasa
  'sulme-5774',  // Centro David Chapel Betances
  'sulme-5667',  // CAMPEA Centro Geriatrico Ariel Aponte Marrero
  'sulme-14952', // CAMPEA Hector Jr. Martí Carrillo
  'sulme-5671',  // CAMPEA Pedro Lasanta
  'sulme-16352', // CAMPEA Hato y Pedro La Santa
  'sulme-5933',  // Centro de Envejecientes Diurno Rosalia ''freddy''roman Ocasio
  'sulme-5934',  // Centro Manuel Acevedo Rosario
  'sulme-15900', // CAMPEA Eduardo García Carrillo
  'sulme-5602',  // CAMPEA Eduardo Garcia Carrillo Satelite Cubuy
  'sulme-5646',  // Centro Edad Dorada Cecilia Orta
  'sulme-5656',  // CAMPEA Wilson Ramos
  'sulme-5612',  // CAMPEA Narciso Matta Gauthier
  'sulme-5935',  // Centro de Actividades Multiples Don Pedro Mayol
  'sulme-5615',  // CAMPEA Centro de Envejecientes Victor Alvarado Correa
  'sulme-5616',  // CAMPEA Florencio Cruz Reyes
  'sulme-5614',  // CAMPEA Marcelina Diaz Pellot
  'sulme-5755',  // CAMPEA Municipio Guaynabo Muñoz Rivera
  'sulme-5937',  // CAMPEA Victor Avila
  'sulme-5620',  // CAMPEA Centro de Envejecientes Mencita Fontanez Marcano
  'sulme-5621',  // CAMPEA Catalina Adrover
  'sulme-5771',  // CAMPEA Enrique Quique Ortiz
  'sulme-5626',  // CAMPEA Centro de Envejecientes Celia T. de Mondriguez
  'sulme-5628',  // CAMPEA Jardin de Envejeciente Pablo Suarez
  'sulme-7481',  // CAMPEA Dolores Natal - Accion Social
  'sulme-5941',  // CAMPEA PROYECTO HOGAR Blanquita Davila Marrero
  'sulme-5773',  // CAMPEA Vicente Bayron Velez
  'sulme-5942',  // Centro Comunal para Envejecientes Rafael "cacho" Pares
  'sulme-15216', // Campea Cruz Espada
  'sulme-15188', // CAMPEA Eugenio María de Hostos
  'sulme-16177', // CAMPEA Luis Biaggi
  'sulme-5634',  // Centro de Actividades Múltiples Neris M. Rivera Pagán
  'sulme-5943',  // CAMPEA Wilfredo Iglesias Guzman
  'sulme-5765',  // CAMPEA Lilliam Torres Ayala
  'sulme-5729',  // CAMPEA Luis Llorens Torres
  'sulme-16162', // Centro de Actividades Multiples Pedro Tito Calderon
  'sulme-5672',  // CAMPEA Municipio de Vega Baja J.a. Perez Melon
  'sulme-11901', // CAMPEA Luisa Guadalupe
  'sulme-5635',  // CAMPEA Auriestela Sanchez
  'sulme-5633',  // CAMPEA Josefina Rivera de Aramburu - Accion Social de PR
  'sulme-5641',  // CAMPEA Centro de Actividades Multiples Myrna Hernandez
]);

function redactedDisplayName(subtipo, municipio, lang = 'es') {
  if (subtipo.startsWith('Hogar Sustituto')) {
    return lang === 'en' ? `Licensed Hogar Sustituto · ${municipio}` : `Hogar Sustituto licenciado · ${municipio}`;
  }
  if (subtipo.includes('CAMPEA')) {
    return lang === 'en' ? `Licensed CAMPEA · ${municipio}` : `CAMPEA licenciado · ${municipio}`;
  }
  if (subtipo.toLowerCase().includes('diurno')) {
    return lang === 'en' ? `Licensed day center · ${municipio}` : `Centro diurno licenciado · ${municipio}`;
  }
  return lang === 'en' ? `Licensed Hogar de Cuidado · ${municipio}` : `Hogar de Cuidado licenciado · ${municipio}`;
}

// Official 78 Puerto Rico municipios mapped to their canonical spelling and Departamento de la Familia region.
const MUNICIPIO_TO_REGION = {
  'Adjuntas': 'Ponce',
  'Aguada': 'Aguadilla',
  'Aguadilla': 'Aguadilla',
  'Aguas Buenas': 'Caguas',
  'Aibonito': 'Ponce',
  'Añasco': 'Mayagüez',
  'Arecibo': 'Arecibo',
  'Arroyo': 'Guayama',
  'Barceloneta': 'Arecibo',
  'Barranquitas': 'Caguas',
  'Bayamón': 'Bayamón',
  'Cabo Rojo': 'Mayagüez',
  'Caguas': 'Caguas',
  'Camuy': 'Arecibo',
  'Canóvanas': 'Carolina',
  'Carolina': 'Carolina',
  'Cataño': 'Bayamón',
  'Cayey': 'Guayama',
  'Ceiba': 'Humacao',
  'Ciales': 'Arecibo',
  'Cidra': 'Caguas',
  'Coamo': 'Ponce',
  'Comerío': 'Caguas',
  'Corozal': 'Bayamón',
  'Culebra': 'Humacao',
  'Dorado': 'Bayamón',
  'Fajardo': 'Humacao',
  'Florida': 'Arecibo',
  'Guánica': 'Mayagüez',
  'Guayama': 'Guayama',
  'Guayanilla': 'Ponce',
  'Guaynabo': 'San Juan',
  'Gurabo': 'Caguas',
  'Hatillo': 'Arecibo',
  'Hormigueros': 'Mayagüez',
  'Humacao': 'Humacao',
  'Isabela': 'Aguadilla',
  'Jayuya': 'Ponce',
  'Juana Díaz': 'Ponce',
  'Juncos': 'Humacao',
  'Lajas': 'Mayagüez',
  'Lares': 'Arecibo',
  'Las Marías': 'Aguadilla',
  'Las Piedras': 'Humacao',
  'Loíza': 'Carolina',
  'Luquillo': 'Carolina',
  'Manatí': 'Arecibo',
  'Maricao': 'Mayagüez',
  'Maunabo': 'Humacao',
  'Mayagüez': 'Mayagüez',
  'Moca': 'Aguadilla',
  'Morovis': 'Arecibo',
  'Naguabo': 'Humacao',
  'Naranjito': 'Bayamón',
  'Orocovis': 'Ponce',
  'Patillas': 'Guayama',
  'Peñuelas': 'Ponce',
  'Ponce': 'Ponce',
  'Quebradillas': 'Arecibo',
  'Rincón': 'Aguadilla',
  'Río Grande': 'Carolina',
  'Sabana Grande': 'Mayagüez',
  'Salinas': 'Guayama',
  'San Germán': 'Mayagüez',
  'San Juan': 'San Juan',
  'San Lorenzo': 'Caguas',
  'San Sebastián': 'Aguadilla',
  'Santa Isabel': 'Guayama',
  'Toa Alta': 'Bayamón',
  'Toa Baja': 'Bayamón',
  'Trujillo Alto': 'Carolina',
  'Utuado': 'Arecibo',
  'Vega Alta': 'Bayamón',
  'Vega Baja': 'Bayamón',
  'Vieques': 'Humacao',
  'Villalba': 'Ponce',
  'Yabucoa': 'Humacao',
  'Yauco': 'Ponce',
};

const CITY_ALIASES = {
  'HATO REY': 'San Juan',
  'RIO PIEDRAS': 'San Juan',
  'SANTURCE': 'San Juan',
  'CONDADO': 'San Juan',
  'CUPEY': 'San Juan',
  'OLD SAN JUAN': 'San Juan',
  'MIRAMAR': 'San Juan',
  'BDA NUEVA': 'Utuado',
  'CASTANER': 'Lares',
  'COTO LAUREL': 'Ponce',
  'ALT DE LUCHETTI': 'Bayamón',
  'BO PALMAS': 'Cataño',
  'PALMER': 'Río Grande',
  'MERCEDITA': 'Ponce',
  'PUERTO NUEVO': 'San Juan',
  'BAYAMON': 'Bayamón',
  'ANASCO': 'Añasco',
  'CANOVANAS': 'Canóvanas',
  'CATANO': 'Cataño',
  'COMERIO': 'Comerío',
  'GUANICA': 'Guánica',
  'JUANA DIAZ': 'Juana Díaz',
  'LAS MARIAS': 'Las Marías',
  'LOIZA': 'Loíza',
  'MANATI': 'Manatí',
  'MAYAGUEZ': 'Mayagüez',
  'PENUELAS': 'Peñuelas',
  'RINCON': 'Rincón',
  'RIO GRANDE': 'Río Grande',
  'SAN GERMAN': 'San Germán',
  'SAN SEBASTIAN': 'San Sebastián',
};

function stripAccents(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .trim();
}

const CANONICAL_BY_ASCII = Object.fromEntries(
  Object.keys(MUNICIPIO_TO_REGION).map((m) => [stripAccents(m), m])
);

function normalizeMunicipio(raw) {
  const key = stripAccents(raw);
  if (CITY_ALIASES[key]) return CITY_ALIASES[key];
  if (CANONICAL_BY_ASCII[key]) return CANONICAL_BY_ASCII[key];
  return titleCase(raw || '');
}

function normalizeRegion(rawRegion, municipio) {
  const clean = stripAccents(rawRegion);
  const map = {
    'AGUADILLA': 'Aguadilla',
    'ARECIBO': 'Arecibo',
    'BAYAMON': 'Bayamón',
    'CAGUAS': 'Caguas',
    'CAROLINA': 'Carolina',
    'GUAYAMA': 'Guayama',
    'HUMACAO': 'Humacao',
    'MAYAGUEZ': 'Mayagüez',
    'PONCE': 'Ponce',
    'SAN JUAN': 'San Juan',
  };
  if (map[clean]) return map[clean];
  return MUNICIPIO_TO_REGION[municipio] || 'San Juan';
}

function cleanSpaces(str) {
  return String(str || '').replace(/\s+/g, ' ').trim();
}

function titleCase(str) {
  const lowerWords = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y', 'en', 'con', 'para', 'al', 'a', 'of', 'and', 'for', 'in', 'the']);
  const keepUpper = new Set(['PR', 'VA', 'UPR', 'ASEM', 'LLC', 'INC', 'SNF', 'II', 'III', 'DR', 'CAMPEA', 'CIMA', 'HOPE', 'SIRO', 'OPPEA', 'ADT']);
  const cleaned = cleanSpaces(str);
  if (!cleaned) return '';
  return cleaned
    .split(' ')
    .map((word, idx) => {
      const bare = word.replace(/[.,()"]/g, '').toUpperCase();
      if (keepUpper.has(bare)) return word.toUpperCase();
      const low = word.toLowerCase();
      if (idx > 0 && lowerWords.has(low)) return low;
      return low.charAt(0).toUpperCase() + low.slice(1);
    })
    .join(' ');
}

function normalizeSulmeName(raw) {
  const s = cleanSpaces(raw);
  if (!s) return '';
  const letters = s.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g, '');
  if (letters.length > 3 && letters === letters.toUpperCase()) {
    return titleCase(s);
  }
  return s;
}

/**
 * Strips personal owner names paired with a business name via "/" (e.g., "AIDA L. RIVERA / HOGAR TALI" -> "Hogar Tali")
 * while keeping business halves intact.
 */
function stripEmbeddedOwnerFromSlashName(raw) {
  const s = cleanSpaces(raw);
  if (!s.includes('/')) return s;
  const parts = s.split('/').map((p) => cleanSpaces(p)).filter(Boolean);
  if (parts.length < 2) return s;
  // Drop purely administrative suffixes like "ENMENDADA" or "ENMIENDA EN CAPACIDAD"
  const meaningful = parts.filter((p) => !/^enmiend|^enmendad/i.test(p));
  if (meaningful.length === 0) return parts[0];
  // If one part contains a business word and another part looks like a private person's name (no business word), keep only the business parts.
  const bizParts = meaningful.filter((p) => BUSINESS_WORD_RE.test(p));
  if (bizParts.length > 0 && bizParts.length < meaningful.length) {
    return bizParts.join(' / ');
  }
  return meaningful.join(' / ');
}

const NAME_PARTICLES = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'e', 'da', 'do', 'el']);
const NON_PERSON_SEGMENT_RE =
  /^(enmiend|enmendad|sat[eé]lite|acci[oó]n\s+social|puerto\s+rico\b|pr\b|bo\.?\b|barrio\b|urb\.?\b|sector\b|carr\.?\b|fase\b|edificio\b|piso\b|alcald[ií]a\b|gobierno\b|departamento\b|municipio\b)/i;

function looksLikePersonNameSegment(segment) {
  const cleaned = cleanSpaces(String(segment || '').replace(/^[\s"'“”‘’(),.;:]+|[\s"'“”‘’(),.;:]+$/g, ''));
  if (!cleaned || /\d/.test(cleaned)) return false;
  if (REVIEW_BUSINESS_WORD_RE.test(cleaned)) return false;
  if (NON_PERSON_SEGMENT_RE.test(cleaned)) return false;
  const asciiKey = stripAccents(cleaned);
  if (CANONICAL_BY_ASCII[asciiKey] || CITY_ALIASES[asciiKey]) return false;

  const tokens = cleaned
    .replace(/["'“”‘’(),;:]/g, ' ')
    .split(/[\s.]+/)
    .map((t) => t.trim())
    .filter((t) => /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+$/.test(t));

  const substantive = tokens.filter((t) => t.length >= 2 && !NAME_PARTICLES.has(t.toLowerCase()));
  const initials = tokens.filter((t) => t.length === 1);
  return substantive.length >= 2 || (substantive.length >= 1 && initials.length >= 1);
}

/**
 * Checks an ORIGINAL (pre-redaction) SULME establishment name for monthly person-name review.
 * Does NOT count CAMPEA, Municipio, or "Municipio de" as business words, and also flags
 * any name with a hyphen or slash followed by what looks like a person's name.
 */
export function checkSulmeNameForPersonReview(rawName) {
  const cleaned = cleanSpaces(rawName);
  if (!cleaned) return { needsReview: true, reasons: ['empty_name'] };

  const reasons = [];
  if (!REVIEW_BUSINESS_WORD_RE.test(cleaned)) {
    reasons.push('no_business_word');
  }

  if (/[-–—/]/.test(cleaned)) {
    const segments = cleaned
      .split(/[-–—/]+/)
      .map((s) => cleanSpaces(s))
      .filter(Boolean);
    if (segments.slice(1).some((seg) => looksLikePersonNameSegment(seg))) {
      reasons.push('hyphen_or_slash_person_name');
    }
  }

  return { needsReview: reasons.length > 0, reasons };
}

/**
 * Finds newly added SULME records that need a human person-name review using their ORIGINAL
 * source names (before redaction). Returned objects omit all names so nothing leaks to logs or PRs.
 */
export function findNewSulmeRecordsForReview(hogaresSulme, previousSulmeIds, rawSulmeNameById) {
  const newRecords = hogaresSulme.filter((r) => !previousSulmeIds.has(r.id));
  const flagged = [];
  for (const record of newRecords) {
    const originalName = rawSulmeNameById.get(record.id) ?? '';
    const check = checkSulmeNameForPersonReview(originalName);
    if (check.needsReview) {
      flagged.push({
        id: record.id,
        subtipo: record.subtipo,
        municipio: record.municipio,
        reasons: check.reasons,
      });
    }
  }
  return { newRecordsCount: newRecords.length, flagged };
}

/**
 * Formats the monthly refresh review summary lines. Lists each flagged new record by ID, type,
 * and municipio ONLY — never prints original source names.
 */
export function formatSulmeReviewSummaryLines({ newRecordsCount, flagged }) {
  const lines = ['', 'New records need a person-name review before merging the refresh PR.'];
  if (newRecordsCount > 0) {
    lines.push('');
    lines.push(
      `New SULME records: ${newRecordsCount} total; ${flagged.length} flagged for person-name review.`
    );
    if (flagged.length > 0) {
      lines.push('Look up these IDs in SULME before merging (source names omitted):');
      for (const item of flagged) {
        lines.push(`- \`${item.id}\` · ${item.subtipo} · ${item.municipio}`);
      }
    }
  }
  return lines;
}

function normalizeDigits(raw) {
  const d = String(raw || '').replace(/\D/g, '');
  return d.length === 11 && d.startsWith('1') ? d.slice(1) : d;
}

function parsePhoneParts(raw) {
  const s = cleanSpaces(raw);
  if (!s || s === '-' || s === 'N/A') return { phone: null, phone_href: null, phone_notes: null };
  const m = s.match(/(?:\+?1[\s.-]*)?\(?(\d{3})\)?[\s.-]*(\d{3})[\s.-]*(\d{4})/);
  if (!m) return { phone: null, phone_href: null, phone_notes: s };
  const primary = `(${m[1]}) ${m[2]}-${m[3]}`;
  const href = `tel:${m[1]}${m[2]}${m[3]}`;
  const remainder = cleanSpaces(s.replace(m[0], '').replace(/^[\s,;:/|-]+|[\s,;:/|-]+$/g, ''));
  return {
    phone: primary,
    phone_href: href,
    phone_notes: remainder || null,
  };
}

function formatPhone(raw) {
  return parsePhoneParts(raw).phone;
}

function telHref(phone) {
  return parsePhoneParts(phone).phone_href;
}

function parseMonthlyRate(raw) {
  if (raw == null) return null;
  const s = String(raw).trim();
  if (!s) return null;
  const cleaned = s.replace(/\$/g, '').replace(/\s+/g, '');
  if (/^(\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?$/.test(cleaned)) {
    const num = Number(cleaned.replace(/,/g, ''));
    if (num >= 300 && num <= 12000) return Math.round(num);
    return null;
  }
  const matches = s.match(/\d{1,3}(?:,\d{3})+|\d{3,5}(?:\.\d+)?/g);
  if (!matches) return null;
  const nums = matches
    .map((m) => Number(m.replace(/,/g, '')))
    .filter((n) => Number.isFinite(n) && n >= 300 && n <= 12000);
  if (nums.length === 0) return null;
  return Math.round((Math.min(...nums) + Math.max(...nums)) / 2);
}

function quantile(sorted, q) {
  if (!sorted.length) return null;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return Math.round(sorted[base] + rest * (sorted[base + 1] - sorted[base]));
  }
  return Math.round(sorted[base]);
}

async function fetchJson(url, options = {}) {
  const headers = {
    Accept: 'application/json',
    'User-Agent': 'MiFarmaceuticoPR-DataRefresh/1.0 (+https://www.mifarmaceuticopr.com)',
    ...(options.headers || {}),
  };
  const res = await fetch(url, { ...options, headers });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  return res.json();
}

async function fetchCmsDataset(endpoint) {
  const data = await fetchJson(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      conditions: [{ property: 'state', value: 'PR', operator: '=' }],
      limit: 500,
    }),
  });
  return data.results || [];
}

function applyPriceOverride(id, overrides) {
  const ov = overrides?.[id];
  return {
    price_confirmed: ov?.price_confirmed ?? null,
    price_confirmed_on: ov?.price_confirmed_on ?? null,
    price_notes: ov?.price_notes ?? null,
  };
}

async function readExistingCount(filename) {
  try {
    const raw = await fs.readFile(path.join(DATA_DIR, filename), 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.length : null;
  } catch {
    return null;
  }
}

async function run() {
  const hospitalOverrides = JSON.parse(
    await fs.readFile(path.join(DATA_DIR, 'hospital-overrides.json'), 'utf8')
  );
  const priceOverridesDoc = JSON.parse(
    await fs.readFile(path.join(DATA_DIR, 'price-overrides.json'), 'utf8')
  );
  const priceOverrides = priceOverridesDoc.overrides || {};

  console.log('Fetching official datasets...');
  const cmsHospitalsRaw = await fetchCmsDataset(SOURCES.cmsHospitals.endpoint);
  const cmsNhRaw = await fetchCmsDataset(SOURCES.cmsNursingHomes.endpoint);
  const cmsHhRaw = await fetchCmsDataset(SOURCES.cmsHomeHealth.endpoint);
  const sulmeRaw = await fetchJson(SOURCES.sulme.endpoint, { method: 'POST' });
  const adfanRaw = await fetchJson(SOURCES.adfanSupport.endpoint);

  // ─── 1. HOSPITALS (59 CMS PR facilities) ───
  const hospitals = cmsHospitalsRaw
    .map((r) => {
      const fid = String(r.facility_id).trim();
      const ov = hospitalOverrides.hospitals?.[fid] || {};
      const status = ov.status || 'active';
      const municipio = normalizeMunicipio(r.citytown);
      const region = normalizeRegion(null, municipio);
      const hasEr = r.emergency_services === 'Yes';
      const specialties = [];
      const specialtySources = {};

      const addSpec = (code, source, url) => {
        if (!specialties.includes(code)) {
          specialties.push(code);
          specialtySources[code] = { source, url };
        }
      };

      if (hasEr && status === 'active') {
        addSpec('er', SOURCES.cmsHospitals.name, SOURCES.cmsHospitals.url);
      }
      if (r.hospital_type === 'Psychiatric') {
        addSpec('psychiatric', SOURCES.cmsHospitals.name, SOURCES.cmsHospitals.url);
      }
      if (r.hospital_type === 'Childrens') {
        addSpec('pediatric', SOURCES.cmsHospitals.name, SOURCES.cmsHospitals.url);
      }
      if (r.hospital_type === 'Acute Care - Veterans Administration') {
        addSpec('va', SOURCES.cmsHospitals.name, SOURCES.cmsHospitals.url);
      }
      if (r.meets_criteria_for_birthing_friendly_designation === 'Y') {
        addSpec('maternity', 'CMS Birthing-Friendly Designation (Care Compare)', SOURCES.cmsHospitals.url);
      }
      if (Array.isArray(ov.verified_specialties)) {
        for (const vs of ov.verified_specialties) {
          addSpec(vs.code, vs.source, vs.url);
        }
      }

      const address = cleanSpaces([titleCase(r.address), `${municipio}, PR ${r.zip_code || ''}`].filter(Boolean).join(', '));
      const phone = formatPhone(r.telephone_number);

      return {
        id: `cms-hosp-${fid}`,
        facility_id: fid,
        name: ov.display_name || titleCase(r.facility_name),
        former_name: ov.former_name || null,
        municipio,
        cms_city: titleCase(r.citytown),
        region,
        address,
        zip_code: cleanSpaces(r.zip_code),
        phone,
        phone_href: telHref(phone),
        phone_note: ov.phone_note || null,
        hospital_type: cleanSpaces(r.hospital_type),
        ownership: cleanSpaces(r.hospital_ownership),
        emergency_services: hasEr,
        status,
        status_checked_on: ov.status_checked_on || hospitalOverrides.checked_on || VERIFIED_ON,
        status_note: ov.status_note || null,
        status_source: ov.status_source || null,
        status_source_url: ov.status_source_url || null,
        specialties,
        specialty_sources: specialtySources,
        cms_rating: r.hospital_overall_rating && r.hospital_overall_rating !== 'Not Available' ? Number(r.hospital_overall_rating) : null,
        source: SOURCES.cmsHospitals.name,
        source_url: SOURCES.cmsHospitals.url,
        verified_on: VERIFIED_ON,
      };
    })
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === 'active' ? -1 : 1;
      return a.municipio.localeCompare(b.municipio, 'es') || a.name.localeCompare(b.name, 'es');
    });

  // ─── 2. CMS MEDICARE-CERTIFIED NURSING HOMES (9 PR SNFs) ───
  const nursingHomes = cmsNhRaw
    .map((r) => {
      const ccn = String(r.cms_certification_number_ccn).trim();
      const id = `cms-nh-${ccn}`;
      const municipio = normalizeMunicipio(r.citytown);
      const region = normalizeRegion(null, municipio);
      const phone = formatPhone(r.telephone_number);
      const address = cleanSpaces([titleCase(r.provider_address), `${municipio}, PR ${r.zip_code || ''}`].filter(Boolean).join(', '));
      const rating = r.overall_rating ? Number(r.overall_rating) : null;

      return {
        id,
        ccn,
        name: titleCase(r.provider_name),
        municipio,
        region,
        address,
        zip_code: cleanSpaces(r.zip_code),
        phone,
        phone_href: telHref(phone),
        certified_beds: r.number_of_certified_beds ? Number(r.number_of_certified_beds) : null,
        overall_rating: Number.isFinite(rating) ? rating : null,
        health_inspection_rating: r.health_inspection_rating ? Number(r.health_inspection_rating) : null,
        staffing_rating: r.staffing_rating ? Number(r.staffing_rating) : null,
        ownership: cleanSpaces(r.ownership_type),
        provider_type: cleanSpaces(r.provider_type),
        last_inspection_date: r.rating_cycle_1_standard_survey_health_date || null,
        medicare_certified: true,
        price_reference: {
          amount: null,
          display: null,
          label_es: 'Llame para precio (Medicare Original cubre rehabilitación de corto plazo si cualifica; confirme con su plan)',
          label_en: 'Call for rate (Original Medicare covers eligible short-term rehab; confirm with your plan)',
          source: 'Medicare.gov Skilled Nursing Facility Care',
          source_url: 'https://www.medicare.gov/coverage/skilled-nursing-facility-care',
        },
        ...applyPriceOverride(id, priceOverrides),
        source: SOURCES.cmsNursingHomes.name,
        source_url: SOURCES.cmsNursingHomes.url,
        verified_on: VERIFIED_ON,
      };
    })
    .sort((a, b) => a.municipio.localeCompare(b.municipio, 'es') || a.name.localeCompare(b.name, 'es'));

  // ─── 3. SULME LICENSED ELDER-CARE ESTABLISHMENTS (strict privacy & elder-care only!) ───
  // Keep original source names in memory only (never written to JSON, logs, or PRs) for pre-redaction review checks.
  const rawSulmeNameById = new Map();
  const hogaresSulme = sulmeRaw
    .filter((r) => {
      const isElder = r.CO_TIPO === 'A' || r.CO_TIPO === 'ANCIANOS_CERTIFICADO';
      const subtipo = cleanSpaces(r.TX_SUBTIPO);
      return isElder && !EXCLUDED_SUBTIPOS.has(subtipo);
    })
    .map((r) => {
      const id = `sulme-${r.ID_ESTABLECIMIENTO}`;
      const municipio = normalizeMunicipio(r.TX_PUEBLO);
      const region = normalizeRegion(r.TX_REGION, municipio);
      const subtipo = cleanSpaces(r.TX_SUBTIPO) || 'Hogar de Cuidado';
      const rawName = cleanSpaces(r.NB_ESTABLECIMIENTO);
      rawSulmeNameById.set(id, rawName);

      // Privacy rule: redact ALL Hogar Sustituto entries, any entry whose name lacks a business keyword,
      // and any record in REDACTED_PERSON_NAME_IDS (including person-named CAMPEA and day centers).
      const isHogarSustituto = subtipo.startsWith('Hogar Sustituto');
      const cleanedSlashName = stripEmbeddedOwnerFromSlashName(rawName);
      const hasBusinessWord = BUSINESS_WORD_RE.test(cleanedSlashName);
      const redactedPrivacy = isHogarSustituto || !hasBusinessWord || REDACTED_PERSON_NAME_IDS.has(id);

      const displayNameEs = redactedPrivacy
        ? redactedDisplayName(subtipo, municipio, 'es')
        : normalizeSulmeName(cleanedSlashName);
      const displayNameEn = redactedPrivacy
        ? redactedDisplayName(subtipo, municipio, 'en')
        : normalizeSulmeName(cleanedSlashName);

      // Never output ANY phone on redacted private-residence listings (removes all 35 Hogar Sustituto home phones),
      // and never output NU_TELEFONO_CONTACTO (state contact-person phone) on any listing.
      const hogarDigits = normalizeDigits(r.NU_TELEFONO_HOGAR);
      const contactoDigits = normalizeDigits(r.NU_TELEFONO_CONTACTO);
      const hasDistinctFacilityPhone = Boolean(
        !redactedPrivacy &&
        hogarDigits &&
        hogarDigits.length === 10 &&
        hogarDigits !== contactoDigits
      );
      const phone = hasDistinctFacilityPhone ? formatPhone(r.NU_TELEFONO_HOGAR) : null;
      const phoneHref = hasDistinctFacilityPhone ? telHref(phone) : null;

      // For redacted listings: NO street address and NO map pin.
      const addrParts = [cleanSpaces(r.TX_DIRECCION1), cleanSpaces(r.TX_DIRECCION2)].filter(Boolean);
      const address = redactedPrivacy
        ? null
        : cleanSpaces([addrParts.join(', '), `${municipio}, PR ${cleanSpaces(r.NU_ZIPCODE)}`].filter(Boolean).join(', '));

      const reportedRate = parseMonthlyRate(r.MN_TARIFA);
      const certDate = r.FE_CERTIFICACION ? String(r.FE_CERTIFICACION).slice(0, 10) : null;
      const expDate = r.FE_CERTIFICACION_EXP ? String(r.FE_CERTIFICACION_EXP).slice(0, 10) : null;

      return {
        id,
        name: displayNameEs,
        name_en: displayNameEn,
        municipio,
        region,
        subtipo,
        is_residential: subtipo === 'Hogar de Cuidado' || subtipo === 'Hogar Sustituto para Adultos Mayores',
        redacted_privacy: redactedPrivacy,
        address,
        phone,
        phone_href: phoneHref,
        contact_via_familia: !hasDistinctFacilityPhone,
        capacity: r.NU_CAPACIDAD ? Number(r.NU_CAPACIDAD) : null,
        license_number: cleanSpaces(r.NU_CERTIFICACION) || null,
        license_issued: certDate,
        license_expires: expDate,
        status: cleanSpaces(r.TX_ESTATUS_ESTABLECIMIENTO) || null,
        compliance: cleanSpaces(r.TX_CUMPLIMIENTO) || null,
        medicare_certified: false,
        price_reference: {
          amount: reportedRate,
          label_es: 'Tarifa reportada a la Familia',
          label_en: 'Rate reported to Dept. of Family',
          source: SOURCES.sulme.name,
          source_url: SOURCES.sulme.url,
          retrieved_on: VERIFIED_ON,
        },
        ...applyPriceOverride(id, priceOverrides),
        source: SOURCES.sulme.name,
        source_url: SOURCES.sulme.url,
        verified_on: VERIFIED_ON,
      };
    })
    .sort((a, b) => a.municipio.localeCompare(b.municipio, 'es') || a.name.localeCompare(b.name, 'es'));

  // ─── 4. ADFAN MUNICIPAL HOME CARE SUPPORT SERVICES (70 programs — NO personal staff names!) ───
  const homeCareSupport = adfanRaw
    .map((r) => {
      const id = `adfan-${r.id}`;
      const municipio = normalizeMunicipio(r.municipio);
      const region = normalizeRegion(null, municipio);
      const parsedPhone = parsePhoneParts(r.telefono);
      return {
        id,
        name: cleanSpaces(r.tipoServicio),
        municipio,
        region,
        phone: parsedPhone.phone,
        phone_href: parsedPhone.phone_href,
        phone_notes: parsedPhone.phone_notes,
        description: cleanSpaces(r.descripcion),
        program_type: 'public_municipal',
        price_reference: {
          amount: null,
          label_es: 'Programa público/municipal (sujeto a elegibilidad y lista de espera)',
          label_en: 'Public/municipal program (subject to eligibility and waitlist)',
          source: SOURCES.adfanSupport.name,
          source_url: SOURCES.adfanSupport.url,
        },
        ...applyPriceOverride(id, priceOverrides),
        source: SOURCES.adfanSupport.name,
        source_url: SOURCES.adfanSupport.url,
        verified_on: VERIFIED_ON,
      };
    })
    .sort((a, b) => a.municipio.localeCompare(b.municipio, 'es') || a.name.localeCompare(b.name, 'es'));

  // ─── 5. CMS MEDICARE-CERTIFIED HOME HEALTH CARE AGENCIES (39 PR agencies) ───
  const homeHealth = cmsHhRaw
    .map((r) => {
      const ccn = String(r.cms_certification_number_ccn).trim();
      const id = `cms-hh-${ccn}`;
      const municipio = normalizeMunicipio(r.citytown);
      const region = normalizeRegion(null, municipio);
      const phone = formatPhone(r.telephone_number);
      const address = cleanSpaces([titleCase(r.address), `${municipio}, PR ${r.zip_code || ''}`].filter(Boolean).join(', '));
      const services = [];
      if (r.offers_nursing_care_services === 'Yes') services.push('nursing');
      if (r.offers_physical_therapy_services === 'Yes') services.push('physical_therapy');
      if (r.offers_occupational_therapy_services === 'Yes') services.push('occupational_therapy');
      if (r.offers_speech_pathology_services === 'Yes') services.push('speech_pathology');
      if (r.offers_medical_social_services === 'Yes') services.push('medical_social');
      if (r.offers_home_health_aide_services === 'Yes') services.push('home_health_aide');
      const star = r.quality_of_patient_care_star_rating && r.quality_of_patient_care_star_rating !== '-'
        ? Number(r.quality_of_patient_care_star_rating)
        : null;

      return {
        id,
        ccn,
        name: titleCase(r.provider_name),
        municipio,
        region,
        address,
        zip_code: cleanSpaces(r.zip_code),
        phone,
        phone_href: telHref(phone),
        ownership: titleCase(r.type_of_ownership),
        certification_date: cleanSpaces(r.certification_date) || null,
        quality_star_rating: Number.isFinite(star) ? star : null,
        services,
        medicare_certified: true,
        price_reference: {
          amount: null,
          label_es: 'Medicare Original: $0 si cualifica (orden médica y confinado al hogar). Medicare Advantage o Plan Vital: según su plan. Confirme con su plan; llame para tarifa privada.',
          label_en: 'Original Medicare: $0 if eligible (doctor order and homebound). Medicare Advantage or Plan Vital: depends on your plan. Confirm with your plan; call for private-pay rate.',
          source: 'Medicare.gov / ASES Plan Vital',
          source_url: 'https://www.medicare.gov/coverage/home-health-services',
        },
        ...applyPriceOverride(id, priceOverrides),
        source: SOURCES.cmsHomeHealth.name,
        source_url: SOURCES.cmsHomeHealth.url,
        verified_on: VERIFIED_ON,
      };
    })
    .sort((a, b) => a.municipio.localeCompare(b.municipio, 'es') || a.name.localeCompare(b.name, 'es'));

  // ─── SAFETY CHECK: abort if any dataset is empty or drops >15% vs committed file ───
  const datasets = [
    { file: 'hospitals.json', label: 'Hospitals (CMS)', rows: hospitals },
    { file: 'nursing-homes.json', label: 'Nursing homes (CMS SNF)', rows: nursingHomes },
    { file: 'hogares-sulme.json', label: 'Hogares & day programs (SULME elder care)', rows: hogaresSulme },
    { file: 'home-care-support.json', label: 'Municipal home-care programs (ADFAN)', rows: homeCareSupport },
    { file: 'home-health.json', label: 'Home health agencies (CMS)', rows: homeHealth },
  ];

  const summaryLines = [
    '| Dataset | Previous | New | Delta |',
    '|---|---:|---:|---:|',
  ];
  const failures = [];

  for (const ds of datasets) {
    const prev = await readExistingCount(ds.file);
    const next = ds.rows.length;
    const delta = prev == null ? 'new' : `${next - prev >= 0 ? '+' : ''}${next - prev}`;
    summaryLines.push(`| ${ds.label} | ${prev ?? 'n/a'} | ${next} | ${delta} |`);
    if (next === 0) {
      failures.push(`${ds.file}: empty dataset (0 records)`);
    } else if (!FORCE && prev != null && prev > 0 && next < prev * 0.85) {
      const pctDrop = (((prev - next) / prev) * 100).toFixed(1);
      failures.push(`${ds.file}: dropped ${pctDrop}% (${prev} -> ${next}, exceeds 15% threshold)`);
    }
  }

  if (failures.length > 0) {
    console.error('SAFETY CHECK FAILED — aborting without writing files:');
    for (const f of failures) console.error('  -', f);
    console.error('Pass --force if this drop is intentional.');
    process.exit(1);
  }

  // ─── 6. DYNAMICALLY COMPUTED COST METRICS (elder-care residential homes ONLY!) ───
  const residentialHomes = hogaresSulme.filter((h) => h.is_residential);
  const dayPrograms = hogaresSulme.filter((h) => !h.is_residential);

  const residentialRates = residentialHomes
    .filter((h) => h.price_reference.amount != null)
    .map((h) => h.price_reference.amount)
    .sort((a, b) => a - b);

  const hogarCuidadoRates = residentialHomes
    .filter((h) => h.subtipo === 'Hogar de Cuidado' && h.price_reference.amount != null)
    .map((h) => h.price_reference.amount)
    .sort((a, b) => a - b);

  const byRegionMap = new Map();
  for (const h of residentialHomes) {
    if (h.price_reference.amount == null) continue;
    if (!byRegionMap.has(h.region)) byRegionMap.set(h.region, []);
    byRegionMap.get(h.region).push(h.price_reference.amount);
  }
  const regionalMedians = [...byRegionMap.entries()]
    .map(([region, arr]) => {
      arr.sort((a, b) => a - b);
      return {
        region,
        count: arr.length,
        median: quantile(arr, 0.5),
        q1: quantile(arr, 0.25),
        q3: quantile(arr, 0.75),
      };
    })
    .sort((a, b) => b.median - a.median);

  const costs = {
    verified_on: VERIFIED_ON,
    hogares_sulme: {
      total_elder_establishments: hogaresSulme.length,
      residential_total_count: residentialHomes.length,
      day_programs_count: dayPrograms.length,
      residential_reporting_count: residentialRates.length,
      hogar_cuidado_reporting_count: hogarCuidadoRates.length,
      median_monthly: quantile(residentialRates, 0.5),
      q1_monthly: quantile(residentialRates, 0.25),
      q3_monthly: quantile(residentialRates, 0.75),
      hogar_cuidado_median_monthly: quantile(hogarCuidadoRates, 0.5),
      hogar_cuidado_q1_monthly: quantile(hogarCuidadoRates, 0.25),
      hogar_cuidado_q3_monthly: quantile(hogarCuidadoRates, 0.75),
      regional_medians: regionalMedians,
      source: SOURCES.sulme.name,
      source_url: SOURCES.sulme.url,
      year: Number(VERIFIED_ON.slice(0, 4)),
      note_es: 'Calculado directamente de las tarifas mensuales auto-reportadas por hogares residenciales de adultos mayores licenciados en SULME (Hogar de Cuidado y Hogar Sustituto para Adultos Mayores; excluye centros diurnos/CAMPEA, hogares de discapacidad y valores atípicos menores de $300 o mayores de $12,000).',
      note_en: 'Computed directly from self-reported monthly rates for licensed elder-care residential homes in SULME (Hogar de Cuidado and Hogar Sustituto para Adultos Mayores; excludes day centers/CAMPEA, disability homes, and outliers below $300 or above $12,000).',
    },
    home_care: {
      care_com_hourly_min: 16,
      care_com_hourly_max: 21,
      care_com_source: 'Care.com Puerto Rico (tarifas publicadas en plataforma; no es cifra oficial)',
      care_com_source_en: 'Care.com Puerto Rico (platform-listed rates; not an official government figure)',
      care_com_source_url: 'https://www.care.com/cost/senior-care/san-juan-pr',
      care_com_year: 2026,
      bls_worker_median_hourly: 10.5,
      bls_soc: '31-1120',
      bls_source: 'U.S. Bureau of Labor Statistics (OEWS, mayo 2025, Puerto Rico, SOC 31-1120)',
      bls_source_en: 'U.S. Bureau of Labor Statistics (OEWS, May 2025, Puerto Rico, SOC 31-1120)',
      bls_source_url: 'https://www.bls.gov/oes/',
      bls_year: 2025,
    },
    home_health: {
      medicare_original_cost: 0,
      medicare_source: 'Medicare.gov: Home health services',
      medicare_source_url: 'https://www.medicare.gov/coverage/home-health-services',
      plan_vital_source: 'ASES: Plan Vital (Carta Normativa 24-0828-1)',
      plan_vital_source_url: 'https://www.ases.pr.gov/plan-vital',
      private_pay_available: false,
      year: 2026,
    },
  };

  // Flag newly added SULME records using their ORIGINAL pre-redaction source names
  // so reviewers can look up flagged IDs in SULME before merging (names are never printed).
  let previousSulmeIds = new Set();
  try {
    const prevSulme = JSON.parse(await fs.readFile(path.join(DATA_DIR, 'hogares-sulme.json'), 'utf8'));
    if (Array.isArray(prevSulme)) previousSulmeIds = new Set(prevSulme.map((r) => r.id));
  } catch {
    // No prior file
  }
  const sulmeReview = findNewSulmeRecordsForReview(hogaresSulme, previousSulmeIds, rawSulmeNameById);

  await fs.mkdir(DATA_DIR, { recursive: true });
  await Promise.all([
    fs.writeFile(path.join(DATA_DIR, 'hospitals.json'), JSON.stringify(hospitals, null, 2) + '\n'),
    fs.writeFile(path.join(DATA_DIR, 'nursing-homes.json'), JSON.stringify(nursingHomes, null, 2) + '\n'),
    fs.writeFile(path.join(DATA_DIR, 'hogares-sulme.json'), JSON.stringify(hogaresSulme, null, 2) + '\n'),
    fs.writeFile(path.join(DATA_DIR, 'home-care-support.json'), JSON.stringify(homeCareSupport, null, 2) + '\n'),
    fs.writeFile(path.join(DATA_DIR, 'home-health.json'), JSON.stringify(homeHealth, null, 2) + '\n'),
    fs.writeFile(path.join(DATA_DIR, 'costs.json'), JSON.stringify(costs, null, 2) + '\n'),
  ]);

  summaryLines.push(...formatSulmeReviewSummaryLines(sulmeReview));

  const summaryMarkdown = summaryLines.join('\n');
  if (process.env.REFRESH_SUMMARY_FILE) {
    await fs.writeFile(process.env.REFRESH_SUMMARY_FILE, summaryMarkdown + '\n');
  }

  console.log(`\nDone (${VERIFIED_ON}):`);
  console.log(summaryMarkdown);
  console.log(
    `\nSULME breakdown: residential=${residentialHomes.length} (reporting=${residentialRates.length}, median=$${costs.hogares_sulme.median_monthly}, IQR=$${costs.hogares_sulme.q1_monthly}-$${costs.hogares_sulme.q3_monthly}), day_programs=${dayPrograms.length}, privacy_redacted=${hogaresSulme.filter((h) => h.redacted_privacy).length}, distinct_facility_phone=${hogaresSulme.filter((h) => !h.contact_via_familia).length}`
  );
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  run().catch((err) => {
    console.error('Refresh failed:', err);
    process.exit(1);
  });
}
