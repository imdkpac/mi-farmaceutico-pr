import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Phone } from '@phosphor-icons/react';
import { useLanguage } from '../../context/LanguageContext';
import CareLayout from '../../components/care/CareLayout';
import CareFacilityCard from '../../components/care/CareFacilityCard';
import CareDetailsExpander from '../../components/care/CareDetailsExpander';
import CareCoordinationLine from '../../components/care/CareCoordinationLine';
import PuertoRicoMap from '../../components/care/PuertoRicoMap';
import hospitalsData from '../../data/care/hospitals.json';
import {
  MACRO_REGIONS,
  formatIsoDate,
  getMacroRegionById,
  isTenRegion,
  mapRegionToMacro,
  mapsSearchUrl,
  normalizeText,
  uniqueSortedMunicipios,
} from '../../utils/careFormat';

// Short 16px chip labels (every chip backed by an official source in hospitals.json)
const BADGE_LABELS = {
  er: { es: 'Emergencias 24/7', en: '24/7 ER' },
  trauma: { es: 'Trauma', en: 'Trauma' },
  stroke: { es: 'Stroke', en: 'Stroke' },
  cardiac: { es: 'Corazón', en: 'Heart' },
  oncology: { es: 'Cáncer', en: 'Cancer' },
  pediatric: { es: 'Niños', en: 'Children' },
  psychiatric: { es: 'Psiquiatría', en: 'Psychiatric' },
  va: { es: 'VA', en: 'VA' },
  maternity: { es: 'Maternidad', en: 'Maternity' },
};

// Full labels for filters and inside Detalles
const SPECIALTY_FULL_LABELS = {
  er: { es: 'Sala de emergencias 24/7', en: '24/7 emergency room' },
  trauma: { es: 'Centro de Trauma (ASEM)', en: 'Trauma Center (ASEM)' },
  stroke: { es: 'Derrame cerebral certificado (Joint Commission)', en: 'Certified Stroke Center (Joint Commission)' },
  cardiac: { es: 'Cardiovascular especializado', en: 'Specialty cardiovascular' },
  oncology: { es: 'Oncología especializada', en: 'Specialty oncology' },
  pediatric: { es: 'Pediátrico (CMS Childrens)', en: 'Pediatric (CMS Childrens)' },
  psychiatric: { es: 'Psiquiátrico / salud conductual', en: 'Psychiatric / behavioral health' },
  maternity: { es: 'Maternidad (CMS Birthing-Friendly)', en: 'Maternity (CMS Birthing-Friendly)' },
  va: { es: 'Veteranos (VA)', en: 'Veterans (VA)' },
};

const SPECIALTY_PRIORITY = ['trauma', 'stroke', 'cardiac', 'oncology', 'pediatric', 'psychiatric', 'va', 'maternity'];
const SPECIALTY_FILTER_ORDER = ['er', ...SPECIALTY_PRIORITY];

// Need-based groups at the top: ONLY hospitals with an official certification/designation in hospitals.json.
// The 9-1-1 / ambulance note appears once in the top 9-1-1 band (not repeated under every group).
const NEED_GROUPS = [
  {
    id: 'cardiac',
    specialty: 'cardiac',
    title: { es: 'Hospital especializado en corazón', en: 'Specialty heart hospital' },
    note: null,
  },
  {
    id: 'stroke',
    specialty: 'stroke',
    title: { es: 'Derrame cerebral (stroke)', en: 'Stroke' },
    note: {
      es: 'Centros con certificación oficial de The Joint Commission.',
      en: 'Centers with official Joint Commission certification.',
    },
  },
  {
    id: 'trauma',
    specialty: 'trauma',
    title: { es: 'Trauma o accidente grave', en: 'Major trauma or accident' },
    note: {
      es: 'Centro de trauma designado en el campus de Centro Médico (ASEM).',
      en: 'Designated trauma center on the Centro Médico campus (ASEM).',
    },
  },
  {
    id: 'pediatric',
    specialty: 'pediatric',
    title: { es: 'Niños', en: 'Children' },
    note: {
      es: 'Hospital pediátrico clasificado por CMS como hospital de niños.',
      en: 'Pediatric hospital classified by CMS as a children’s hospital.',
    },
  },
];

function getMacroRegionId(hospital) {
  const found = MACRO_REGIONS.find((m) => m.subRegions.includes(hospital.region));
  return found ? found.id : 'metro';
}

function getCardBadges(h, lang) {
  if (h.status === 'closed') {
    return {
      badges: [{ label: lang === 'es' ? 'Cerrado' : 'Closed', variant: 'alert' }],
      extraCount: 0,
    };
  }
  const all = [];
  if (h.emergency_services && h.specialties.includes('er')) {
    all.push({ label: BADGE_LABELS.er[lang], variant: 'solid' });
  }
  for (const code of SPECIALTY_PRIORITY) {
    if (h.specialties.includes(code) && h.specialty_sources?.[code]) {
      all.push({ label: BADGE_LABELS[code][lang], variant: 'sand' });
    }
  }
  if (h.facility_id === '400134') {
    all.push({
      label: lang === 'es' ? 'Teléfono por confirmar' : 'Phone to confirm',
      variant: 'outline',
    });
  }
  return {
    badges: all.slice(0, 3),
    extraCount: Math.max(0, all.length - 3),
  };
}

// Short, sourced one-line offer (~8 words max, <= 2 lines, zero ' · ' chains)
function getShortOffer(h, lang) {
  if (h.status === 'closed') {
    return lang === 'es'
      ? 'Cerrado (verificado; no acuda a esta facilidad).'
      : 'Closed (verified; do not go to this facility).';
  }
  if (h.facility_id === '400127') {
    return lang === 'es'
      ? 'Único centro de trauma Nivel I en PR, según ASEM.'
      : 'Only Level I trauma center in PR, per ASEM.';
  }
  if (h.facility_id === '400104') {
    return lang === 'es'
      ? 'Centro integral de stroke (Joint Commission).'
      : 'Comprehensive Stroke Center (Joint Commission).';
  }
  if (h.facility_id === '400109' || h.facility_id === '400113') {
    return lang === 'es'
      ? 'Centro primario de stroke (Joint Commission).'
      : 'Primary Stroke Center (Joint Commission).';
  }
  if (h.facility_id === '400124') {
    return lang === 'es'
      ? 'Hospital público especializado en cuidado cardiovascular.'
      : 'Public specialty cardiovascular hospital.';
  }
  if (h.facility_id === '403301') {
    return lang === 'es'
      ? 'Hospital pediátrico público de referencia (CMS).'
      : 'Public referral children’s hospital (CMS).';
  }
  if (h.facility_id === '400135') {
    return lang === 'es'
      ? 'Hospital público especializado en cáncer (UPR).'
      : 'Public specialty cancer hospital (UPR).';
  }
  if (h.facility_id === '400012') {
    return lang === 'es'
      ? 'Hospital oncológico especializado sin emergencias.'
      : 'Specialty oncology hospital without ER.';
  }
  if (h.specialties.includes('va')) {
    return lang === 'es'
      ? 'Hospital de cuidado agudo para veteranos.'
      : 'Veterans Administration acute care hospital.';
  }
  if (h.specialties.includes('psychiatric')) {
    return lang === 'es'
      ? 'Hospital psiquiátrico sin sala de emergencias.'
      : 'Psychiatric hospital without ER.';
  }
  if (h.facility_id === '400134') {
    return lang === 'es'
      ? 'Hospital general de cuidado agudo (CMS).'
      : 'General acute care hospital (CMS).';
  }
  if (h.specialties.includes('maternity')) {
    return lang === 'es'
      ? 'Hospital agudo con maternidad Birthing-Friendly (CMS).'
      : 'Acute hospital with CMS Birthing-Friendly maternity.';
  }
  if (h.emergency_services) {
    return lang === 'es'
      ? 'Hospital general de cuidado agudo (CMS).'
      : 'General acute care hospital (CMS).';
  }
  return lang === 'es'
    ? 'Hospital registrado en CMS sin emergencias.'
    : 'CMS-registered hospital without ER.';
}

function HospitalCard({ h, lang }) {
  const { badges, extraCount } = getCardBadges(h, lang);
  const mapUrl = h.address ? mapsSearchUrl(`${h.name}, ${h.address}`) : null;

  return (
    <CareFacilityCard
      name={h.name}
      municipio={h.municipio}
      badges={badges}
      extraBadgeCount={extraCount}
      summary={getShortOffer(h, lang)}
      summaryTone={h.status === 'closed' ? 'alert' : 'default'}
      phone={h.status === 'closed' ? null : h.phone}
      phoneHref={h.status === 'closed' ? null : h.phone_href}
      mapUrl={mapUrl}
    >
      {h.status === 'closed' && h.status_note && (
        <p className="font-semibold" style={{ color: '#B5381A' }}>
          {h.status_note[lang]}
        </p>
      )}

      {h.phone_note && (
        <p className="font-medium text-[#0F2E30]">
          <strong>{lang === 'es' ? 'Teléfono: ' : 'Phone: '}</strong>
          {h.phone_note[lang]}
        </p>
      )}

      {h.former_name && (
        <p>
          <strong>{lang === 'es' ? 'Antes conocido como: ' : 'Formerly known as: '}</strong>
          {h.former_name}
        </p>
      )}

      <p>
        <strong>{lang === 'es' ? 'Dirección: ' : 'Address: '}</strong>
        {h.address}
      </p>

      <p>
        <strong>{lang === 'es' ? 'Tipo (CMS): ' : 'Type (CMS): '}</strong>
        {h.hospital_type} ({h.ownership})
      </p>

      {h.specialties.length > 0 && (
        <div>
          <p className="font-semibold">
            {lang === 'es' ? 'Servicios con fuente oficial:' : 'Services with official source:'}
          </p>
          <ul className="mt-1 list-disc pl-5 space-y-1">
            {h.specialties.map((code) => {
              const src = h.specialty_sources?.[code];
              return (
                <li key={code}>
                  <span>{SPECIALTY_FULL_LABELS[code]?.[lang] || code}</span>
                  {src && (
                    <span style={{ color: 'var(--muted-ink)' }}>
                      {' ('}
                      <a href={src.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                        {src.source}
                      </a>
                      {')'}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="text-base pt-2 border-t border-[#0F2E30]/15 space-y-1" style={{ color: 'var(--muted-ink)' }}>
        <p>
          {lang === 'es' ? 'Fuente: ' : 'Source: '}
          <a href={h.source_url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
            {h.source}
          </a>
          {h.status_source_url && (
            <>
              {' / '}
              <a href={h.status_source_url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                {h.status_source}
              </a>
            </>
          )}
        </p>
        <p>
          CCN {h.facility_id}
          {h.verified_on
            ? (lang === 'es'
              ? ` — Verificado: ${formatIsoDate(h.verified_on, 'es')}`
              : ` — Verified: ${formatIsoDate(h.verified_on, 'en')}`)
            : ''}
          {h.status_checked_on
            ? (lang === 'es'
              ? ` (estado revisado ${formatIsoDate(h.status_checked_on, 'es')})`
              : ` (status checked ${formatIsoDate(h.status_checked_on, 'en')})`)
            : ''}
        </p>
      </div>
    </CareFacilityCard>
  );
}

export default function HospitalesPage() {
  const { lang } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawRegionParam = searchParams.get('region') || '';
  const macroRegion = mapRegionToMacro(rawRegionParam);
  const mappedFromTenRegion = isTenRegion(rawRegionParam) ? rawRegionParam : '';
  const mappedMacroObj = macroRegion ? getMacroRegionById(macroRegion) : null;

  const [municipio, setMunicipio] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [query, setQuery] = useState('');
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);

  const handleSelectMacro = (nextMacro) => {
    const next = new URLSearchParams(searchParams);
    if (nextMacro) next.set('region', nextMacro);
    else next.delete('region');
    setSearchParams(next, { replace: true });
    setMunicipio('');
  };

  // Build need groups dynamically from active hospitals with verified specialty sources
  // (pediatric strictly requires CMS hospital_type === 'Childrens')
  const populatedNeedGroups = useMemo(() => {
    return NEED_GROUPS.map((group) => ({
      ...group,
      hospitals: hospitalsData.filter((h) => {
        if (h.status !== 'active') return false;
        if (group.specialty === 'pediatric') return h.hospital_type === 'Childrens';
        return h.specialties.includes(group.specialty) && Boolean(h.specialty_sources?.[group.specialty]);
      }),
    })).filter((g) => g.hospitals.length > 0);
  }, []);

  const regionCounts = useMemo(() => {
    const counts = {};
    for (const mr of MACRO_REGIONS) counts[mr.id] = 0;
    for (const h of hospitalsData) {
      const id = getMacroRegionId(h);
      counts[id] = (counts[id] || 0) + 1;
    }
    return counts;
  }, []);

  const municipios = useMemo(() => {
    const base = macroRegion
      ? hospitalsData.filter((h) => getMacroRegionId(h) === macroRegion)
      : hospitalsData;
    return uniqueSortedMunicipios(base);
  }, [macroRegion]);

  const filtered = useMemo(() => {
    const q = normalizeText(query);
    return hospitalsData.filter((h) => {
      if (macroRegion && getMacroRegionId(h) !== macroRegion) return false;
      if (municipio && h.municipio !== municipio) return false;
      if (specialty && !h.specialties.includes(specialty)) return false;
      if (q) {
        const hay = normalizeText(`${h.name} ${h.former_name || ''} ${h.municipio} ${h.cms_city} ${h.region}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [macroRegion, municipio, specialty, query]);

  const groupedByRegion = useMemo(() => {
    return MACRO_REGIONS.map((mr) => ({
      ...mr,
      hospitals: filtered.filter((h) => getMacroRegionId(h) === mr.id),
    })).filter((g) => g.hospitals.length > 0);
  }, [filtered]);

  const activeCount = hospitalsData.filter((h) => h.status === 'active').length;
  const erActiveCount = hospitalsData.filter((h) => h.status === 'active' && h.emergency_services).length;
  const closedCount = hospitalsData.filter((h) => h.status === 'closed').length;
  const verifiedDate = hospitalsData[0]?.verified_on || null;
  const secondaryFilterCount = [municipio, specialty, query].filter(Boolean).length;

  const clearFilters = () => {
    handleSelectMacro('');
    setMunicipio('');
    setSpecialty('');
    setQuery('');
  };
  const hasFilters = Boolean(macroRegion || municipio || specialty || query);

  return (
    <CareLayout>
      {/* 1. Compact header with one-sentence intro so first need group starts on first screen at 390x844 */}
      <header className="max-w-[68ch] space-y-2">
        <h1 className="font-display text-3xl sm:text-4xl font-medium leading-tight tracking-tight text-[#0F2E30]">
          {lang === 'es' ? 'Hospitales en Puerto Rico' : 'Hospitals in Puerto Rico'}
        </h1>
        <p className="font-body text-lg leading-relaxed" style={{ color: 'var(--muted-ink)' }}>
          {lang === 'es'
            ? 'Hospitales en Puerto Rico verificados en CMS, con teléfono, mapa y especialidades con fuente oficial.'
            : 'Puerto Rico hospitals verified in CMS, with phone, map, and officially sourced specialties.'}
        </p>
      </header>

      {/* 2. Short 9-1-1 band: pine text on paper (AA/AAA), solid #B5381A button with white text (AA) */}
      <div
        role="note"
        className="mt-4 px-5 py-4 rounded-[28px] flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-body text-lg"
        style={{
          backgroundColor: 'var(--paper)',
          border: '1px solid var(--sand)',
          borderLeft: '5px solid #B5381A',
        }}
      >
        <p className="text-[#0F2E30] leading-snug">
          <strong className="font-semibold text-[#0F2E30]">
            {lang === 'es' ? '¿Emergencia grave? ' : 'Life-threatening emergency? '}
          </strong>
          {lang === 'es'
            ? 'Llame al 9-1-1 primero; la ambulancia decide el hospital más adecuado.'
            : 'Call 9-1-1 first; the ambulance decides the best hospital.'}
        </p>
        <a
          href="tel:911"
          className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-body text-base font-semibold shrink-0 self-start sm:self-center transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30]"
          style={{ backgroundColor: '#B5381A', color: '#FFFFFF' }}
        >
          <Phone size={18} weight="regular" className="shrink-0" aria-hidden="true" />
          <span>{lang === 'es' ? 'Llamar 9-1-1' : 'Call 9-1-1'}</span>
        </a>
      </div>

      {/* 3. Grouped by need at the top (only sourced certifications/designations) */}
      <section aria-label={lang === 'es' ? 'Hospitales por necesidad' : 'Hospitals by need'} className="mt-6 space-y-8">
        {populatedNeedGroups.map((group) => (
          <div key={group.id} className="space-y-3">
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-medium text-[#0F2E30]">
                {group.title[lang]}
              </h2>
              {group.note && (
                <p className="font-body text-lg leading-snug max-w-[68ch]" style={{ color: 'var(--muted-ink)' }}>
                  {group.note[lang]}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
              {group.hospitals.map((h) => (
                <HospitalCard key={`${group.id}-${h.id}`} h={h} lang={lang} />
              ))}
            </div>
          </div>
        ))}
      </section>

      {/* 4. Shortened 2-sentence Centro Médico note: 9-1-1 first, then ASEM main switchboard */}
      <section
        aria-label={lang === 'es' ? 'Centro Médico de Puerto Rico' : 'Centro Médico de Puerto Rico'}
        className="mt-8 p-5 sm:p-6 rounded-[28px] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        style={{ backgroundColor: 'var(--sand)' }}
      >
        <p className="font-body text-lg leading-relaxed text-[#0F2E30] max-w-[66ch]">
          <strong>Centro Médico de Puerto Rico (Río Piedras): </strong>
          {lang === 'es'
            ? 'Un solo campus público reúne varios hospitales especializados junto a la sala de emergencias y el Centro de Trauma de ASEM. En una emergencia, llame al 9-1-1; número principal de ASEM: (787) 777-3535.'
            : 'One public campus brings together several specialty hospitals alongside ASEM’s emergency room and Trauma Center. In an emergency, call 9-1-1; ASEM main switchboard: (787) 777-3535.'}
        </p>
        <a
          href="tel:7877773535"
          className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-body text-base font-semibold tabular-nums bg-[#0F2E30] text-[#F4EFE6] hover:bg-[#1A4A4D] transition shrink-0 self-start sm:self-center"
        >
          <Phone size={18} weight="regular" className="shrink-0" aria-hidden="true" />
          <span>ASEM: (787) 777-3535</span>
        </a>
      </section>

      {/* 5. All hospitals by region: real TIGER/Line PR map + pill bar + Más filtros */}
      <section aria-label={lang === 'es' ? 'Todos los hospitales por región' : 'All hospitals by region'} className="mt-10 pt-8 border-t space-y-5" style={{ borderColor: 'var(--sand)' }}>
        <div className="space-y-4">
          <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#0F2E30]">
            {lang === 'es' ? 'Todos los hospitales por región' : 'All hospitals by region'}
          </h2>

          {/* Explicit note when arriving with a 10-region query parameter (e.g. ?region=Carolina) */}
          {mappedFromTenRegion && mappedMacroObj && (
            <div
              role="status"
              className="px-4 py-3 rounded-2xl flex flex-wrap items-center justify-between gap-2 font-body text-base text-[#0F2E30]"
              style={{ backgroundColor: 'var(--sand)' }}
            >
              <p>
                {lang === 'es'
                  ? `Mostrando Región ${mappedMacroObj.label.es} (incluye ${mappedFromTenRegion}).`
                  : `Showing ${mappedMacroObj.label.en} Region (includes ${mappedFromTenRegion}).`}
              </p>
              <button
                type="button"
                onClick={() => handleSelectMacro('')}
                className="min-h-[44px] px-3 rounded-full font-medium underline underline-offset-4 hover:bg-[#F4EFE6] transition"
              >
                {lang === 'es' ? 'Ver toda la isla' : 'Show all of PR'}
              </button>
            </div>
          )}

          <PuertoRicoMap
            mode="hospitals"
            regionCounts={regionCounts}
            selectedRegion={macroRegion}
            onSelectRegion={handleSelectMacro}
            hospitals={hospitalsData}
            verifiedDate={verifiedDate}
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-body text-base" style={{ color: 'var(--muted-ink)' }}>
              {lang === 'es'
                ? `Mostrando ${filtered.length} de ${hospitalsData.length} hospitales en CMS (${activeCount} activos, ${erActiveCount} con ER, ${closedCount} cerrados)`
                : `Showing ${filtered.length} of ${hospitalsData.length} CMS hospitals (${activeCount} active, ${erActiveCount} with ER, ${closedCount} closed)`}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setMoreFiltersOpen((v) => !v)}
                aria-expanded={moreFiltersOpen}
                className="min-h-[44px] px-4 py-2 rounded-full font-body text-base font-semibold border border-[#0F2E30]/35 text-[#0F2E30] hover:bg-[#E2D6BF] transition"
              >
                {moreFiltersOpen
                  ? (lang === 'es' ? 'Ocultar filtros' : 'Hide filters')
                  : (lang === 'es'
                    ? `Más filtros${secondaryFilterCount > 0 ? ` (${secondaryFilterCount})` : ''}`
                    : `More filters${secondaryFilterCount > 0 ? ` (${secondaryFilterCount})` : ''}`)}
              </button>
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="min-h-[44px] px-3 rounded-full underline underline-offset-4 font-body text-base font-medium text-[#0F2E30] hover:bg-[#E2D6BF] transition"
                >
                  {lang === 'es' ? 'Limpiar filtros' : 'Clear filters'}
                </button>
              )}
            </div>
          </div>

          {moreFiltersOpen && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
              <div>
                <label htmlFor="hosp-muni" className="block font-body text-base font-medium mb-1" style={{ color: 'var(--muted-ink)' }}>
                  {lang === 'es' ? 'Municipio' : 'Municipality'}
                </label>
                <select
                  id="hosp-muni"
                  value={municipio}
                  onChange={(e) => setMunicipio(e.target.value)}
                  className="min-h-[44px] w-full px-4 py-2 rounded-2xl font-body text-base text-[#0F2E30] border border-[#0F2E30]/35 focus:outline-none focus:border-[#0F2E30]"
                  style={{ backgroundColor: 'var(--paper)' }}
                >
                  <option value="">{lang === 'es' ? 'Todos los municipios' : 'All municipalities'}</option>
                  {municipios.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="hosp-spec" className="block font-body text-base font-medium mb-1" style={{ color: 'var(--muted-ink)' }}>
                  {lang === 'es' ? 'Servicio confirmado' : 'Verified service'}
                </label>
                <select
                  id="hosp-spec"
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  className="min-h-[44px] w-full px-4 py-2 rounded-2xl font-body text-base text-[#0F2E30] border border-[#0F2E30]/35 focus:outline-none focus:border-[#0F2E30]"
                  style={{ backgroundColor: 'var(--paper)' }}
                >
                  <option value="">{lang === 'es' ? 'Todos los servicios' : 'All services'}</option>
                  {SPECIALTY_FILTER_ORDER.map((code) => (
                    <option key={code} value={code}>{SPECIALTY_FULL_LABELS[code][lang]}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="hosp-search" className="block font-body text-base font-medium mb-1" style={{ color: 'var(--muted-ink)' }}>
                  {lang === 'es' ? 'Buscar nombre' : 'Search name'}
                </label>
                <input
                  id="hosp-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={lang === 'es' ? 'Ej. Auxilio, San Lucas...' : 'e.g. Auxilio, San Lucas...'}
                  className="min-h-[44px] w-full px-4 py-2 rounded-2xl font-body text-base text-[#0F2E30] placeholder:text-[#354A46]/70 border border-[#0F2E30]/35 focus:outline-none focus:border-[#0F2E30]"
                  style={{ backgroundColor: 'var(--paper)' }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Region-grouped 3/2/1 equal-height card grids */}
        <div className="space-y-8">
          {groupedByRegion.length === 0 ? (
            <div className="py-10 border-t space-y-3" style={{ borderColor: 'var(--sand)' }}>
              <p className="font-body text-lg text-[#0F2E30]">
                {lang === 'es'
                  ? 'No hay hospitales que coincidan con esos filtros.'
                  : 'No hospitals match those filters.'}
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="min-h-[44px] px-5 py-2 rounded-full font-body font-semibold text-base border-2 border-[#0F2E30] text-[#0F2E30]"
              >
                {lang === 'es' ? 'Ver los 59 hospitales' : 'Show all 59 hospitals'}
              </button>
            </div>
          ) : (
            groupedByRegion.map((group) => (
              <div key={group.id} className="space-y-4">
                <h3
                  className="font-display text-xl sm:text-2xl font-medium text-[#0F2E30] pb-2 border-b"
                  style={{ borderColor: 'var(--sand)' }}
                >
                  {group.label[lang]}{' '}
                  <span className="font-body text-base font-normal tabular-nums" style={{ color: 'var(--muted-ink)' }}>
                    ({group.hospitals.length})
                  </span>
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
                  {group.hospitals.map((h) => (
                    <HospitalCard key={h.id} h={h} lang={lang} />
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* 6. Single "Ver detalles y fuentes" expander with caveats, costs, closures, and sources */}
      <CareDetailsExpander
        summary={{ es: 'Ver detalles y fuentes', en: 'View details and sources' }}
        notes={[
          {
            es: 'Costo al paciente en sala de emergencias: no existe una cifra oficial publicada de lo que paga un paciente en sala de emergencias en Puerto Rico; depende de su plan médico (Medicare Advantage, Plan Vital o privado) y sus copagos.',
            en: 'Out-of-pocket ER cost: no official published out-of-pocket ER price exists for Puerto Rico; cost depends on your health plan (Medicare Advantage, Plan Vital, or commercial) and copays.',
          },
          {
            es: 'Incluye los 59 hospitales de Puerto Rico registrados en CMS Hospital General Information, tanto con sala de emergencias como especializados sin sala de emergencias (psiquiátricos y oncológico).',
            en: 'Includes all 59 Puerto Rico hospitals registered in CMS Hospital General Information, both with emergency rooms and specialty hospitals without ERs (psychiatric and oncology).',
          },
          {
            es: 'Verificación de cierres (5 dic 2026): Asociación Hospital del Maestro (San Juan, cerrado por orden del Departamento de Salud en agosto 2025) y HOPE Medical Center (Humacao, cerrado en diciembre 2025; CMS terminó su acuerdo de proveedor de Medicare efectivo el 29 de septiembre de 2026 según aviso público del 14 de septiembre de 2026) todavía figuran en CMS y aparecen marcados como cerrados.',
            en: 'Closure check (Dec 5, 2026): Asociación Hospital del Maestro (San Juan, closed by PR Dept. of Health order in Aug 2025) and HOPE Medical Center (Humacao, closed Dec 2025; CMS terminated its Medicare provider agreement effective Sept 29, 2026 per CMS notice Sept 14, 2026) still appear in CMS and are clearly marked closed.',
          },
          {
            es: 'Las especialidades se muestran únicamente cuando una fuente oficial (CMS, The Joint Commission, ASEM o estatuto estatal) las confirma. Para visitas planificadas, confirme participación con su plan médico.',
            en: 'Specialties are listed only when confirmed by an official source (CMS, The Joint Commission, ASEM, or statutory mandate). For planned visits, confirm participation with your health plan.',
          },
        ]}
        sources={[
          {
            label: {
              es: `CMS Hospital General Information (xubh-q36u${verifiedDate ? `, verificado ${formatIsoDate(verifiedDate, 'es')}` : ''})`,
              en: `CMS Hospital General Information (xubh-q36u${verifiedDate ? `, verified ${formatIsoDate(verifiedDate, 'en')}` : ''})`,
            },
            url: 'https://data.cms.gov/provider-data/dataset/xubh-q36u',
          },
          { label: { es: 'ASEM: Administración de Servicios Médicos de PR (Centro de Trauma)', en: 'ASEM: PR Medical Services Administration (Trauma Center)' }, url: 'https://www.asem.pr.gov/servicios-medicos' },
          { label: { es: 'The Joint Commission Quality Check (certificaciones de Stroke)', en: 'The Joint Commission Quality Check (Stroke certifications)' }, url: 'https://www.qualitycheck.org/' },
          { label: { es: 'CMS: Aviso de terminación de Medicare para HOPE Medical Center (14 sep 2026)', en: 'CMS: Medicare Termination Notice for HOPE Medical Center (Sept 14, 2026)' }, url: 'https://www.cms.gov/files/document/hope-medical-center-llc-pdf.pdf' },
          { label: { es: 'Departamento de Salud de Puerto Rico', en: 'Puerto Rico Department of Health' }, url: 'https://www.salud.pr.gov/' },
        ]}
      />

      {/* 7. One honest coordination line */}
      <CareCoordinationLine
        text={{
          es: 'Al salir del hospital casi siempre cambian varias recetas a la vez, y coordinar el alta entre médicos, farmacia y familia a distancia es donde ocurren los errores más comunes. Si necesita apoyo farmacéutico para conciliar medicamentos tras un alta, revise nuestros servicios o agende una consulta gratuita.',
          en: 'Hospital discharges almost always change several prescriptions at once, and coordinating follow-up across doctors, pharmacies, and distant family is where mix-ups happen. If you need pharmacist support to reconcile medications after discharge, review our services or book a free consult.',
        }}
      />
    </CareLayout>
  );
}
