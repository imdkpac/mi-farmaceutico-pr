import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import CareLayout from '../../components/care/CareLayout';
import CareListingRow from '../../components/care/CareListingRow';
import CareDetailsExpander from '../../components/care/CareDetailsExpander';
import CareCoordinationLine from '../../components/care/CareCoordinationLine';
import hospitalsData from '../../data/care/hospitals.json';
import {
  PR_REGIONS,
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

export default function HospitalesPage() {
  const { lang } = useLanguage();
  const [searchParams] = useSearchParams();
  const [region, setRegion] = useState(() => searchParams.get('region') || '');
  const [municipio, setMunicipio] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [query, setQuery] = useState('');

  const municipios = useMemo(() => {
    const base = region ? hospitalsData.filter((h) => h.region === region) : hospitalsData;
    return uniqueSortedMunicipios(base);
  }, [region]);

  const filtered = useMemo(() => {
    const q = normalizeText(query);
    return hospitalsData.filter((h) => {
      if (region && h.region !== region) return false;
      if (municipio && h.municipio !== municipio) return false;
      if (specialty && !h.specialties.includes(specialty)) return false;
      if (q) {
        const hay = normalizeText(`${h.name} ${h.former_name || ''} ${h.municipio} ${h.cms_city} ${h.region}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [region, municipio, specialty, query]);

  const activeCount = hospitalsData.filter((h) => h.status === 'active').length;
  const erActiveCount = hospitalsData.filter((h) => h.status === 'active' && h.emergency_services).length;
  const closedCount = hospitalsData.filter((h) => h.status === 'closed').length;
  const verifiedDate = hospitalsData[0]?.verified_on || '2026-12-05';

  const clearFilters = () => {
    setRegion('');
    setMunicipio('');
    setSpecialty('');
    setQuery('');
  };
  const hasFilters = Boolean(region || municipio || specialty || query);

  const summarizeFact = (h) => {
    if (h.status === 'closed') {
      return lang === 'es'
        ? 'Cerrado (verificado; no acuda a esta facilidad)'
        : 'Closed (verified; do not go to this facility)';
    }
    const labels = [];
    if (h.emergency_services) {
      labels.push(lang === 'es' ? 'Emergencias 24/7' : '24/7 ER');
    } else {
      labels.push(lang === 'es' ? 'Sin sala de emergencias (CMS)' : 'No ER (CMS)');
    }
    for (const code of ['trauma', 'stroke', 'cardiac', 'oncology', 'pediatric', 'psychiatric', 'va', 'maternity']) {
      if (h.specialties.includes(code)) {
        labels.push(SPECIALTY_LABELS[code][lang]);
      }
    }
    return labels.slice(0, 2).join(' · ');
  };

  return (
    <CareLayout>
      {/* 1. One concise explanation */}
      <header className="max-w-[68ch] space-y-3">
        <h1 className="font-display text-3xl sm:text-4xl font-medium leading-tight tracking-tight text-[#0F2E30]">
          {lang === 'es' ? 'Hospitales en Puerto Rico' : 'Hospitals in Puerto Rico'}
        </h1>
        <p className="font-body text-lg leading-relaxed" style={{ color: 'var(--muted-ink)' }}>
          {lang === 'es'
            ? 'Para emergencias médicas agudas, hospitalizaciones o estudios complejos. En una emergencia que amenaza la vida, llame primero al 9-1-1.'
            : 'For acute medical emergencies, inpatient stays, or complex care. In a life-threatening emergency, call 9-1-1 first.'}
        </p>
      </header>

      {/* 2. Key cost & verified scope summary (honest about no published PR ER out-of-pocket figure) */}
      <section
        className="mt-6 py-4 border-t border-b flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 font-body text-base"
        style={{ borderColor: 'var(--sand)' }}
      >
        <p className="text-[#0F2E30] max-w-[64ch]">
          <strong>{lang === 'es' ? 'Costo al paciente: ' : 'Out-of-pocket cost: '}</strong>
          {lang === 'es'
            ? 'No existe una cifra oficial publicada de lo que paga un paciente en sala de emergencias en PR; depende del plan médico (Medicare Advantage, Plan Vital o privado) y copagos.'
            : 'No official published out-of-pocket ER price exists for PR; cost depends on your health plan (Medicare Advantage, Plan Vital, or commercial) and copays.'}
        </p>
        <p className="text-sm shrink-0" style={{ color: 'var(--muted-ink)' }}>
          {lang === 'es'
            ? `${hospitalsData.length} en CMS (${activeCount} activos, ${erActiveCount} con ER, ${closedCount} cerrados)`
            : `${hospitalsData.length} in CMS (${activeCount} active, ${erActiveCount} with ER, ${closedCount} closed)`}
        </p>
      </section>

      {/* 3. Thumb-friendly filters */}
      <section aria-label={lang === 'es' ? 'Filtros de hospitales' : 'Hospital filters'} className="mt-6 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label htmlFor="hosp-region" className="block font-body text-sm font-medium mb-1" style={{ color: 'var(--muted-ink)' }}>
              {lang === 'es' ? 'Región' : 'Region'}
            </label>
            <select
              id="hosp-region"
              value={region}
              onChange={(e) => {
                setRegion(e.target.value);
                setMunicipio('');
              }}
              className="min-h-[44px] w-full px-3.5 py-2 rounded-2xl font-body text-base text-[#0F2E30] border-2 border-[#0F2E30]/25 focus:outline-none focus:border-[#0F2E30]"
              style={{ backgroundColor: 'var(--paper)' }}
            >
              <option value="">{lang === 'es' ? 'Todas las regiones' : 'All regions'}</option>
              {PR_REGIONS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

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
              ? `Mostrando ${filtered.length} de ${hospitalsData.length} hospitales`
              : `Showing ${filtered.length} of ${hospitalsData.length} hospitals`}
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

      {/* Listings */}
      <section aria-label={lang === 'es' ? 'Listado de hospitales' : 'Hospital list'} className="mt-2 border-t" style={{ borderColor: 'var(--sand)' }}>
        {filtered.length === 0 ? (
          <div className="py-10 space-y-3">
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
          filtered.map((h) => (
            <CareListingRow
              key={h.id}
              name={h.name}
              municipio={h.municipio}
              keyFact={summarizeFact(h)}
              keyFactTone={h.status === 'closed' ? 'alert' : h.specialties.some((s) => s === 'trauma' || s === 'stroke') ? 'accent' : 'default'}
              phone={h.status === 'closed' ? null : h.phone}
              phoneHref={h.status === 'closed' ? null : h.phone_href}
            >
              {h.status === 'closed' && h.status_note && (
                <p className="font-semibold" style={{ color: 'var(--flamboyan-ink)' }}>
                  {h.status_note[lang]}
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
          ))
        )}
      </section>

      {/* 4. Single Ver detalles expander */}
      <CareDetailsExpander
        notes={[
          {
            es: 'Incluye los 59 hospitales de Puerto Rico registrados en CMS Hospital General Information, tanto con sala de emergencias como especializados sin sala de emergencias (psiquiátricos y oncológico).',
            en: 'Includes all 59 Puerto Rico hospitals registered in CMS Hospital General Information, both with emergency rooms and specialty hospitals without ERs (psychiatric and oncology).',
          },
          {
            es: 'Verificación de cierres (5 dic 2026): Asociación Hospital del Maestro (San Juan, cerrado por orden del Departamento de Salud en agosto 2025) y HOPE Medical Center (Humacao, cerrado en diciembre 2025 sin plan de reapertura a abril 2026) todavía figuran en CMS y aparecen marcados como cerrados para evitar confusión.',
            en: 'Closure check (Dec 5, 2026): Asociación Hospital del Maestro (San Juan, closed by PR Dept. of Health order in Aug 2025) and HOPE Medical Center (Humacao, closed Dec 2025 with no reopening plan as of Apr 2026) still appear in CMS and are clearly marked closed.',
          },
          {
            es: 'Centro Médico de Puerto Rico (Río Piedras) es un campus público donde operan varios hospitales (Hospital Universitario de Adultos, Hospital Pediátrico Universitario, Hospital Municipal de San Juan, Centro Cardiovascular y Centro Comprensivo de Cáncer) junto a la sala de emergencias y Centro de Trauma de ASEM.',
            en: 'Centro Médico de Puerto Rico (Río Piedras) is a public campus housing several hospitals (Adult University Hospital, University Pediatric Hospital, San Juan Municipal Hospital, Cardiovascular Center, and Comprehensive Cancer Center) alongside ASEM’s ER and Trauma Center.',
          },
          {
            es: 'Las especialidades se muestran únicamente cuando una fuente oficial (CMS, The Joint Commission, ASEM o estatuto estatal) las confirma. Para visitas planificadas, confirme participación con su plan médico.',
            en: 'Specialties are listed only when confirmed by an official source (CMS, The Joint Commission, ASEM, or statutory mandate). For planned visits, confirm participation with your health plan.',
          },
        ]}
        sources={[
          { label: { es: `CMS Hospital General Information (xubh-q36u, verificado ${formatIsoDate(verifiedDate, 'es')})`, en: `CMS Hospital General Information (xubh-q36u, verified ${formatIsoDate(verifiedDate, 'en')})` }, url: 'https://data.cms.gov/provider-data/dataset/xubh-q36u' },
          { label: { es: 'ASEM: Administración de Servicios Médicos de PR (Centro de Trauma)', en: 'ASEM: PR Medical Services Administration (Trauma Center)' }, url: 'https://www.asem.pr.gov/servicios-medicos' },
          { label: { es: 'The Joint Commission: Certificaciones de Stroke', en: 'The Joint Commission: Stroke Certifications' }, url: 'https://www.jointcommission.org/' },
          { label: { es: 'Departamento de Salud de Puerto Rico', en: 'Puerto Rico Department of Health' }, url: 'https://www.salud.pr.gov/' },
        ]}
      />

      {/* 5. One honest coordination line */}
      <CareCoordinationLine
        text={{
          es: 'Al salir del hospital casi siempre cambian varias recetas a la vez, y coordinar el alta entre médicos, farmacia y familia a distancia es donde ocurren los errores más comunes. Si necesita apoyo farmacéutico para conciliar medicamentos tras un alta, revise nuestros servicios o agende una consulta gratuita.',
          en: 'Hospital discharges almost always change several prescriptions at once, and coordinating follow-up across doctors, pharmacies, and distant family is where mix-ups happen. If you need pharmacist support to reconcile medications after discharge, review our services or book a free consult.',
        }}
      />
    </CareLayout>
  );
}
