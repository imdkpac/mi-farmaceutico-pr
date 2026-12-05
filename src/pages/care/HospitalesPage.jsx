import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Phone } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import CareLayout from '../../components/care/CareLayout';
import CareListingRow from '../../components/care/CareListingRow';
import CareDetailsExpander from '../../components/care/CareDetailsExpander';
import CareCoordinationLine from '../../components/care/CareCoordinationLine';
import hospitalsData from '../../data/care/hospitals.json';
import {
  formatIsoDate,
  mapsSearchUrl,
  normalizeText,
  uniqueSortedMunicipios,
} from '../../utils/careFormat';

const SPECIALTY_LABELS = {
  er: { es: 'Sala de emergencias', en: 'Emergency room' },
  trauma: { es: 'Centro de Trauma (ASEM)', en: 'Trauma Center (ASEM)' },
  stroke: { es: 'Derrame cerebral certificado (Joint Commission)', en: 'Certified Stroke Center (Joint Commission)' },
  cardiac: { es: 'Cardiovascular especializado', en: 'Specialty cardiovascular' },
  oncology: { es: 'Oncología especializada', en: 'Specialty oncology' },
  pediatric: { es: 'Pediátrico', en: 'Pediatric' },
  psychiatric: { es: 'Psiquiátrico / salud conductual', en: 'Psychiatric / behavioral health' },
  maternity: { es: 'Maternidad (CMS Birthing-Friendly)', en: 'Maternity (CMS Birthing-Friendly)' },
  va: { es: 'Veteranos (VA)', en: 'Veterans (VA)' },
};

const SPECIALTY_ORDER = ['er', 'trauma', 'stroke', 'cardiac', 'oncology', 'pediatric', 'psychiatric', 'maternity', 'va'];

const MACRO_REGIONS = [
  { id: 'metro', label: { es: 'Metro', en: 'Metro' }, subRegions: ['San Juan', 'Bayamón', 'Carolina'] },
  { id: 'este', label: { es: 'Este', en: 'East' }, subRegions: ['Caguas', 'Humacao'] },
  { id: 'sur', label: { es: 'Sur', en: 'South' }, subRegions: ['Ponce', 'Guayama'] },
  { id: 'oeste', label: { es: 'Oeste', en: 'West' }, subRegions: ['Mayagüez', 'Aguadilla'] },
  { id: 'norte_centro', label: { es: 'Norte / Centro', en: 'North / Central' }, subRegions: ['Arecibo'] },
];

function mapRegionToMacro(regionParam) {
  if (!regionParam) return '';
  const direct = MACRO_REGIONS.find((m) => m.id === regionParam);
  if (direct) return direct.id;
  const bySub = MACRO_REGIONS.find((m) => m.subRegions.includes(regionParam));
  return bySub ? bySub.id : '';
}

function getMacroRegionId(hospital) {
  const found = MACRO_REGIONS.find((m) => m.subRegions.includes(hospital.region));
  return found ? found.id : 'metro';
}

// Only hospitals with a sourced certification for Trauma (ASEM), Stroke (Joint Commission),
// or specialized Cardiovascular (statutory public specialty hospital).
const START_HERE_CENTERS = [
  {
    facilityId: '400127',
    role: { es: 'Trauma grave (único en PR, ASEM)', en: 'Major trauma (PR’s only center, ASEM)' },
  },
  {
    facilityId: '400104',
    role: { es: 'Derrame cerebral integral (Joint Commission)', en: 'Comprehensive Stroke Center (Joint Commission)' },
  },
  {
    facilityId: '400109',
    role: { es: 'Derrame cerebral primario (Joint Commission)', en: 'Primary Stroke Center (Joint Commission)' },
  },
  {
    facilityId: '400113',
    role: { es: 'Derrame cerebral primario (Joint Commission)', en: 'Primary Stroke Center (Joint Commission)' },
  },
  {
    facilityId: '400124',
    role: { es: 'Cardiovascular especializado (público)', en: 'Specialty cardiovascular (public)' },
  },
];

export default function HospitalesPage() {
  const { lang } = useLanguage();
  const [searchParams] = useSearchParams();
  const [macroRegion, setMacroRegion] = useState(() => mapRegionToMacro(searchParams.get('region') || ''));
  const [municipio, setMunicipio] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [query, setQuery] = useState('');
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);

  const hospitalById = useMemo(() => {
    const map = new Map();
    for (const h of hospitalsData) map.set(h.facility_id, h);
    return map;
  }, []);

  const startHereItems = useMemo(
    () =>
      START_HERE_CENTERS.map((entry) => ({
        ...entry,
        hospital: hospitalById.get(entry.facilityId),
      })).filter((entry) => entry.hospital),
    [hospitalById]
  );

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
  const verifiedDate = hospitalsData[0]?.verified_on || '2026-12-05';

  const secondaryFilterCount = [municipio, specialty, query].filter(Boolean).length;

  const clearFilters = () => {
    setMacroRegion('');
    setMunicipio('');
    setSpecialty('');
    setQuery('');
  };
  const hasFilters = Boolean(macroRegion || municipio || specialty || query);

  const renderKeyFact = (h) => {
    if (h.status === 'closed') {
      return lang === 'es'
        ? 'Cerrado (verificado; no acuda a esta facilidad)'
        : 'Closed (verified; do not go to this facility)';
    }

    let firstSpecialty = null;
    for (const code of ['trauma', 'stroke', 'cardiac', 'oncology', 'pediatric', 'psychiatric', 'va', 'maternity']) {
      if (h.specialties.includes(code)) {
        firstSpecialty = SPECIALTY_LABELS[code][lang];
        break;
      }
    }

    const phonePendingNote = h.phone_note
      ? (lang === 'es' ? 'teléfono por confirmar' : 'phone to be confirmed')
      : null;

    if (h.emergency_services) {
      return (
        <span className="inline-flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span
            className="inline-block px-2 py-0.5 rounded text-sm font-semibold tracking-tight"
            style={{ backgroundColor: 'var(--pine)', color: 'var(--paper)' }}
          >
            {lang === 'es' ? 'Emergencias 24/7' : '24/7 ER'}
          </span>
          {firstSpecialty && (
            <span className="font-medium text-[#0F2E30]">{firstSpecialty}</span>
          )}
          {phonePendingNote && (
            <span className="text-sm" style={{ color: 'var(--muted-ink)' }}>
              {firstSpecialty ? `· ${phonePendingNote}` : phonePendingNote}
            </span>
          )}
        </span>
      );
    }

    const parts = [
      lang === 'es' ? 'Sin sala de emergencias (CMS)' : 'No ER (CMS)',
      firstSpecialty,
      phonePendingNote,
    ].filter(Boolean);
    return parts.join(' · ');
  };

  return (
    <CareLayout>
      {/* 1. One concise explanation */}
      <header className="max-w-[68ch] space-y-2.5">
        <h1 className="font-display text-3xl sm:text-4xl font-medium leading-tight tracking-tight text-[#0F2E30]">
          {lang === 'es' ? 'Hospitales en Puerto Rico' : 'Hospitals in Puerto Rico'}
        </h1>
        <p className="font-body text-lg leading-relaxed" style={{ color: 'var(--muted-ink)' }}>
          {lang === 'es'
            ? 'Para emergencias médicas agudas, hospitalizaciones o estudios complejos. En una emergencia que amenaza la vida, llame primero al 9-1-1.'
            : 'For acute medical emergencies, inpatient stays, or complex care. In a life-threatening emergency, call 9-1-1 first.'}
        </p>
      </header>

      {/* 2. "Empiece aquí": 9-1-1 first + only hospitals with sourced Trauma, Stroke, or Cardiovascular certification */}
      <section
        aria-label={lang === 'es' ? 'Empiece aquí en una emergencia' : 'Start here in an emergency'}
        className="mt-6 pt-5 border-t space-y-3"
        style={{ borderColor: 'var(--sand)' }}
      >
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <h2 className="font-display text-xl sm:text-2xl font-medium text-[#0F2E30]">
            {lang === 'es' ? 'Empiece aquí' : 'Start here'}
          </h2>
          <a
            href="tel:911"
            className="min-h-[44px] inline-flex items-center gap-1.5 font-body text-base font-semibold underline underline-offset-4 self-start sm:self-auto"
            style={{ color: 'var(--flamboyan-ink)' }}
          >
            <Phone className="w-4 h-4 shrink-0" strokeWidth={2.25} aria-hidden="true" />
            <span>
              {lang === 'es'
                ? 'Emergencia grave: llame al 9-1-1 primero'
                : 'Serious emergency: call 9-1-1 first'}
            </span>
          </a>
        </div>

        <p className="font-body text-base max-w-[68ch]" style={{ color: 'var(--muted-ink)' }}>
          {lang === 'es'
            ? 'Centros con certificación oficial verificada para trauma, derrame cerebral (stroke) o cuidado cardiovascular especializado:'
            : 'Centers with officially verified certification for trauma, stroke, or specialized cardiovascular care:'}
        </p>

        <ul className="divide-y border-t border-b" style={{ borderColor: 'var(--sand)' }}>
          {startHereItems.map(({ facilityId, role, hospital }) => (
            <li
              key={facilityId}
              className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              style={{ borderColor: 'var(--sand)' }}
            >
              <div className="min-w-0">
                <p className="font-body text-sm font-semibold text-[#0F2E30]">{role[lang]}</p>
                <p className="font-body text-base text-[#0F2E30]">
                  <span className="font-medium">{hospital.name}</span>{' '}
                  <span style={{ color: 'var(--muted-ink)' }}>· {hospital.municipio}</span>
                </p>
              </div>
              {hospital.phone && hospital.phone_href && (
                <a
                  href={hospital.phone_href}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full font-body text-base font-semibold tabular-nums border border-[#0F2E30]/25 text-[#0F2E30] hover:bg-[#E2D6BF] transition shrink-0 self-start sm:self-center"
                >
                  <Phone className="w-4 h-4 shrink-0" strokeWidth={2.25} aria-hidden="true" />
                  <span>{hospital.phone}</span>
                </a>
              )}
            </li>
          ))}
        </ul>
      </section>

      {/* 3. Centro Médico note in the open page (2–3 plain sentences + ER phone) */}
      <section
        aria-label={lang === 'es' ? 'Sobre Centro Médico de Puerto Rico' : 'About Centro Médico de Puerto Rico'}
        className="mt-5 p-4 sm:p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        style={{ backgroundColor: 'var(--sand)' }}
      >
        <p className="font-body text-base leading-relaxed text-[#0F2E30] max-w-[66ch]">
          <strong>{lang === 'es' ? 'Centro Médico de Puerto Rico (Río Piedras): ' : 'Centro Médico de Puerto Rico (Río Piedras): '}</strong>
          {lang === 'es'
            ? 'Es un solo campus público donde operan varios hospitales especializados (Adultos, Pediátrico, Municipal de San Juan, Cardiovascular y Cáncer) junto a la sala de emergencias y el único Centro de Trauma de la isla (ASEM). Para la sala de emergencias de ASEM puede llamar directamente.'
            : 'One public campus houses several specialty hospitals (Adult, Pediatric, San Juan Municipal, Cardiovascular, and Cancer) alongside ASEM’s ER and Puerto Rico’s only Trauma Center. You can call ASEM’s emergency room directly.'}
        </p>
        <a
          href="tel:7877773535"
          className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-body text-base font-semibold tabular-nums bg-[#0F2E30] text-[#F4EFE6] hover:opacity-90 transition shrink-0 self-start sm:self-center"
        >
          <Phone className="w-4 h-4 shrink-0" strokeWidth={2.25} aria-hidden="true" />
          <span>(787) 777-3535</span>
        </a>
      </section>

      {/* 4. Region chips visible above the list + mobile "Más filtros" toggle */}
      <section aria-label={lang === 'es' ? 'Filtros de hospitales' : 'Hospital filters'} className="mt-6 space-y-3">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label={lang === 'es' ? 'Regiones de Puerto Rico' : 'Puerto Rico regions'}>
          <button
            type="button"
            onClick={() => {
              setMacroRegion('');
              setMunicipio('');
            }}
            aria-pressed={macroRegion === ''}
            className={`min-h-[44px] px-4 py-2 rounded-full font-body text-base font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30] ${
              macroRegion === ''
                ? 'bg-[#0F2E30] text-[#F4EFE6]'
                : 'border border-[#0F2E30]/25 text-[#0F2E30] hover:bg-[#E2D6BF]'
            }`}
          >
            {lang === 'es' ? 'Todas' : 'All'}
          </button>
          {MACRO_REGIONS.map((mr) => {
            const active = macroRegion === mr.id;
            return (
              <button
                key={mr.id}
                type="button"
                onClick={() => {
                  setMacroRegion(active ? '' : mr.id);
                  setMunicipio('');
                }}
                aria-pressed={active}
                className={`min-h-[44px] px-4 py-2 rounded-full font-body text-base font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30] ${
                  active
                    ? 'bg-[#0F2E30] text-[#F4EFE6]'
                    : 'border border-[#0F2E30]/25 text-[#0F2E30] hover:bg-[#E2D6BF]'
                }`}
              >
                {mr.label[lang]}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setMoreFiltersOpen((v) => !v)}
            aria-expanded={moreFiltersOpen}
            className="sm:hidden min-h-[44px] px-4 py-2 rounded-full font-body text-base font-semibold underline underline-offset-4 text-[#0F2E30] hover:bg-[#E2D6BF] transition"
          >
            {moreFiltersOpen
              ? (lang === 'es' ? 'Ocultar filtros' : 'Hide filters')
              : (lang === 'es'
                ? `Más filtros${secondaryFilterCount > 0 ? ` (${secondaryFilterCount})` : ''}`
                : `More filters${secondaryFilterCount > 0 ? ` (${secondaryFilterCount})` : ''}`)}
          </button>
        </div>

        <div className={moreFiltersOpen ? 'grid grid-cols-1 sm:grid-cols-3 gap-3' : 'hidden sm:grid sm:grid-cols-3 gap-3'}>
          <div>
            <label htmlFor="hosp-muni" className="block font-body text-sm font-medium mb-1" style={{ color: 'var(--muted-ink)' }}>
              {lang === 'es' ? 'Municipio' : 'Municipality'}
            </label>
            <select
              id="hosp-muni"
              value={municipio}
              onChange={(e) => setMunicipio(e.target.value)}
              className="min-h-[44px] w-full px-3.5 py-2 rounded-2xl font-body text-base text-[#0F2E30] border-2 border-[#0F2E30]/25 focus:outline-none focus:border-[#0F2E30]"
              style={{ backgroundColor: 'var(--paper)' }}
            >
              <option value="">{lang === 'es' ? 'Todos los municipios' : 'All municipalities'}</option>
              {municipios.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="hosp-spec" className="block font-body text-sm font-medium mb-1" style={{ color: 'var(--muted-ink)' }}>
              {lang === 'es' ? 'Servicio confirmado' : 'Verified service'}
            </label>
            <select
              id="hosp-spec"
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              className="min-h-[44px] w-full px-3.5 py-2 rounded-2xl font-body text-base text-[#0F2E30] border-2 border-[#0F2E30]/25 focus:outline-none focus:border-[#0F2E30]"
              style={{ backgroundColor: 'var(--paper)' }}
            >
              <option value="">{lang === 'es' ? 'Todos los servicios' : 'All services'}</option>
              {SPECIALTY_ORDER.map((code) => (
                <option key={code} value={code}>{SPECIALTY_LABELS[code][lang]}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="hosp-search" className="block font-body text-sm font-medium mb-1" style={{ color: 'var(--muted-ink)' }}>
              {lang === 'es' ? 'Buscar nombre' : 'Search name'}
            </label>
            <input
              id="hosp-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={lang === 'es' ? 'Ej. Auxilio, San Lucas...' : 'e.g. Auxilio, San Lucas...'}
              className="min-h-[44px] w-full px-3.5 py-2 rounded-2xl font-body text-base text-[#0F2E30] placeholder:text-[#354A46]/70 border-2 border-[#0F2E30]/25 focus:outline-none focus:border-[#0F2E30]"
              style={{ backgroundColor: 'var(--paper)' }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 font-body text-base" style={{ color: 'var(--muted-ink)' }}>
          <p>
            {lang === 'es'
              ? `Mostrando ${filtered.length} de ${hospitalsData.length} hospitales en CMS (${activeCount} activos, ${erActiveCount} con ER, ${closedCount} cerrados)`
              : `Showing ${filtered.length} of ${hospitalsData.length} CMS hospitals (${activeCount} active, ${erActiveCount} with ER, ${closedCount} closed)`}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="min-h-[44px] px-3 underline underline-offset-4 font-medium text-[#0F2E30] hover:opacity-80"
            >
              {lang === 'es' ? 'Limpiar filtros' : 'Clear filters'}
            </button>
          )}
        </div>
      </section>

      {/* 5. Listings grouped under region headings */}
      <section aria-label={lang === 'es' ? 'Listado de hospitales' : 'Hospital list'} className="mt-4 space-y-8">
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
            <div key={group.id}>
              <h2
                className="font-display text-xl sm:text-2xl font-medium text-[#0F2E30] pb-2 border-b-2"
                style={{ borderColor: 'var(--pine)' }}
              >
                {group.label[lang]}{' '}
                <span className="font-body text-base font-normal" style={{ color: 'var(--muted-ink)' }}>
                  ({group.hospitals.length})
                </span>
              </h2>

              <div>
                {group.hospitals.map((h) => (
                  <CareListingRow
                    key={h.id}
                    name={h.name}
                    municipio={h.municipio}
                    keyFact={renderKeyFact(h)}
                    keyFactTone={h.status === 'closed' ? 'alert' : 'default'}
                    phone={h.status === 'closed' ? null : h.phone}
                    phoneHref={h.status === 'closed' ? null : h.phone_href}
                  >
                    {h.status === 'closed' && h.status_note && (
                      <p className="font-semibold" style={{ color: 'var(--flamboyan-ink)' }}>
                        {h.status_note[lang]}
                      </p>
                    )}

                    {h.phone_note && (
                      <p className="font-medium text-[#0F2E30]">
                        <strong>{lang === 'es' ? 'Nota sobre teléfono: ' : 'Phone note: '}</strong>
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
                      {h.address}{' '}
                      <a
                        href={mapsSearchUrl(`${h.name}, ${h.address}`)}
                        target="_blank"
                        rel="noreferrer"
                        className="underline underline-offset-4 font-medium"
                      >
                        {lang === 'es' ? 'Ver mapa' : 'Open map'}
                      </a>
                    </p>

                    <p>
                      <strong>{lang === 'es' ? 'Tipo (CMS): ' : 'Type (CMS): '}</strong>
                      {h.hospital_type} ({h.ownership})
                    </p>

                    {h.specialties.length > 0 && (
                      <div>
                        <p className="font-semibold">
                          {lang === 'es' ? 'Servicios confirmados por fuente oficial:' : 'Services confirmed by official source:'}
                        </p>
                        <ul className="mt-1 list-disc pl-5 space-y-1">
                          {h.specialties.map((code) => {
                            const src = h.specialty_sources?.[code];
                            return (
                              <li key={code}>
                                <span>{SPECIALTY_LABELS[code]?.[lang] || code}</span>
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

                    <p className="text-sm pt-2 border-t border-[#0F2E30]/15" style={{ color: 'var(--muted-ink)' }}>
                      {lang === 'es' ? 'Fuente: ' : 'Source: '}
                      <a href={h.source_url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                        {h.source}
                      </a>
                      {' · '}
                      {lang === 'es'
                        ? `CCN ${h.facility_id} · Verificado: ${formatIsoDate(h.verified_on, 'es')} · Estado revisado: ${formatIsoDate(h.status_checked_on, 'es')}`
                        : `CCN ${h.facility_id} · Verified: ${formatIsoDate(h.verified_on, 'en')} · Status checked: ${formatIsoDate(h.status_checked_on, 'en')}`}
                      {h.status_source_url && (
                        <>
                          {' · '}
                          <a href={h.status_source_url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                            {h.status_source}
                          </a>
                        </>
                      )}
                    </p>
                  </CareListingRow>
                ))}
              </div>
            </div>
          ))
        )}
      </section>

      {/* Cost note (honest about no published PR ER out-of-pocket figure) */}
      <section className="mt-8 pt-5 border-t font-body text-base text-[#0F2E30] max-w-[68ch]" style={{ borderColor: 'var(--sand)' }}>
        <p>
          <strong>{lang === 'es' ? 'Costo al paciente en sala de emergencias: ' : 'Out-of-pocket ER cost: '}</strong>
          {lang === 'es'
            ? 'No existe una cifra oficial publicada de lo que paga un paciente en sala de emergencias en PR; depende de su plan médico (Medicare Advantage, Plan Vital o privado) y sus copagos.'
            : 'No official published out-of-pocket ER price exists for PR; cost depends on your health plan (Medicare Advantage, Plan Vital, or commercial) and copays.'}
        </p>
      </section>

      {/* 6. Single Ver detalles expander */}
      <CareDetailsExpander
        notes={[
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
          { label: { es: `CMS Hospital General Information (xubh-q36u, verificado ${formatIsoDate(verifiedDate, 'es')})`, en: `CMS Hospital General Information (xubh-q36u, verified ${formatIsoDate(verifiedDate, 'en')})` }, url: 'https://data.cms.gov/provider-data/dataset/xubh-q36u' },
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
