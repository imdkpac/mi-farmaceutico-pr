import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import CareLayout from '../../components/care/CareLayout';
import CareListingRow from '../../components/care/CareListingRow';
import CareDetailsExpander from '../../components/care/CareDetailsExpander';
import CareCoordinationLine from '../../components/care/CareCoordinationLine';
import { HoursToCostChart } from '../../components/care/EditorialCharts';
import homeCareSupportData from '../../data/care/home-care-support.json';
import costsData from '../../data/care/costs.json';
import {
  PR_REGIONS,
  formatIsoDate,
  normalizeText,
  uniqueSortedMunicipios,
} from '../../utils/careFormat';

export default function EnElHogarPage() {
  const { lang } = useLanguage();
  const [searchParams] = useSearchParams();
  const [region, setRegion] = useState(() => searchParams.get('region') || '');
  const [municipio, setMunicipio] = useState('');
  const [query, setQuery] = useState('');

  const municipios = useMemo(() => {
    const base = region ? homeCareSupportData.filter((r) => r.region === region) : homeCareSupportData;
    return uniqueSortedMunicipios(base);
  }, [region]);

  const filtered = useMemo(() => {
    const q = normalizeText(query);
    return homeCareSupportData.filter((r) => {
      if (region && r.region !== region) return false;
      if (municipio && r.municipio !== municipio) return false;
      if (q) {
        const hay = normalizeText(`${r.name} ${r.municipio} ${r.region} ${r.description}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [region, municipio, query]);

  const clearFilters = () => {
    setRegion('');
    setMunicipio('');
    setQuery('');
  };
  const hasFilters = Boolean(region || municipio || query);
  const hc = costsData.home_care;

  return (
    <CareLayout>
      {/* 1. Concise explanation */}
      <header className="max-w-[68ch] space-y-2.5">
        <h1 className="font-display text-3xl sm:text-4xl font-medium leading-tight tracking-tight text-[#0F2E30]">
          {lang === 'es' ? 'Cuido en el hogar en Puerto Rico' : 'Home care (caregivers) in Puerto Rico'}
        </h1>
        <p className="font-body text-[18px] leading-relaxed" style={{ color: 'var(--muted-ink)' }}>
          {lang === 'es'
            ? 'Ayuda diaria no médica en casa (baño, comidas, compañía y tareas del hogar). No sustituye a una enfermera graduada.'
            : 'Daily non-medical help at home (bathing, meals, companionship, and light housekeeping). It does not replace skilled nursing.'}
        </p>
      </header>

      {/* 2. Single visual replacing multi-paragraph cost text: 4 / 8 / 24 hrs/day monthly estimate */}
      <HoursToCostChart data={hc} verifiedOn={costsData.verified_on} />

      {/* 3. Municipal programs directory */}
      <section className="mt-6 space-y-2 max-w-[68ch]">
        <h2 className="font-display text-2xl font-medium text-[#0F2E30]">
          {lang === 'es'
            ? 'Programas municipales de auxiliar en el hogar (ADFAN · 70)'
            : 'Municipal home-aide programs (ADFAN · 70)'}
        </h2>
        <p className="font-body text-[16px] leading-relaxed" style={{ color: 'var(--muted-ink)' }}>
          {lang === 'es'
            ? 'Puerto Rico no publica un registro oficial de agencias privadas de cuidadores. Abajo figuran los 70 programas públicos publicados por ADFAN, sujetos a elegibilidad y lista de espera.'
            : 'Puerto Rico does not publish an official registry of private caregiver agencies. Below are the 70 public programs listed by ADFAN, subject to eligibility and waitlists.'}
        </p>
      </section>

      {/* Thumb-friendly filters */}
      <section aria-label={lang === 'es' ? 'Filtros de programas de cuido' : 'Home care program filters'} className="mt-5 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="hc-region" className="block font-body text-[16px] font-medium mb-1" style={{ color: 'var(--muted-ink)' }}>
              {lang === 'es' ? 'Región' : 'Region'}
            </label>
            <select
              id="hc-region"
              value={region}
              onChange={(e) => {
                setRegion(e.target.value);
                setMunicipio('');
              }}
              className="min-h-[44px] w-full px-3.5 py-2 rounded-lg font-body text-[16px] text-[#0F2E30] border border-[#0F2E30]/35 focus:outline-none focus:border-[#0F2E30]"
              style={{ backgroundColor: 'var(--paper)' }}
            >
              <option value="">{lang === 'es' ? 'Todas las regiones' : 'All regions'}</option>
              {PR_REGIONS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="hc-muni" className="block font-body text-[16px] font-medium mb-1" style={{ color: 'var(--muted-ink)' }}>
              {lang === 'es' ? 'Municipio' : 'Municipality'}
            </label>
            <select
              id="hc-muni"
              value={municipio}
              onChange={(e) => setMunicipio(e.target.value)}
              className="min-h-[44px] w-full px-3.5 py-2 rounded-lg font-body text-[16px] text-[#0F2E30] border border-[#0F2E30]/35 focus:outline-none focus:border-[#0F2E30]"
              style={{ backgroundColor: 'var(--paper)' }}
            >
              <option value="">{lang === 'es' ? 'Todos los municipios' : 'All municipalities'}</option>
              {municipios.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="hc-search" className="block font-body text-[16px] font-medium mb-1" style={{ color: 'var(--muted-ink)' }}>
              {lang === 'es' ? 'Buscar servicio o pueblo' : 'Search service or town'}
            </label>
            <input
              id="hc-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={lang === 'es' ? 'Ej. respiro, citas, Ponce...' : 'e.g. respite, Ponce...'}
              className="min-h-[44px] w-full px-3.5 py-2 rounded-lg font-body text-[16px] text-[#0F2E30] placeholder:text-[#354A46]/70 border border-[#0F2E30]/35 focus:outline-none focus:border-[#0F2E30]"
              style={{ backgroundColor: 'var(--paper)' }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 font-body text-[16px]" style={{ color: 'var(--muted-ink)' }}>
          <p>
            {lang === 'es'
              ? `Mostrando ${filtered.length} de ${homeCareSupportData.length} programas públicos`
              : `Showing ${filtered.length} of ${homeCareSupportData.length} public programs`}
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
      <section aria-label={lang === 'es' ? 'Listado de programas municipales de cuido' : 'Municipal home care programs'} className="mt-2 border-t" style={{ borderColor: 'var(--sand)' }}>
        {filtered.length === 0 ? (
          <div className="py-10 space-y-3">
            <p className="font-body text-[18px] text-[#0F2E30]">
              {lang === 'es'
                ? 'No hay programas registrados para ese filtro.'
                : 'No programs match that filter.'}
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="min-h-[44px] px-5 py-2 rounded-lg font-body font-semibold text-[16px] border-2 border-[#0F2E30] text-[#0F2E30]"
            >
              {lang === 'es' ? 'Ver los 70 programas' : 'Show all 70 programs'}
            </button>
          </div>
        ) : (
          filtered.map((r) => (
            <CareListingRow
              key={r.id}
              name={r.name}
              municipio={r.municipio}
              keyFact={
                r.price_confirmed
                  ? `${r.price_confirmed} (${formatIsoDate(r.price_confirmed_on, lang)})`
                  : lang === 'es'
                    ? 'Programa público/municipal (ADFAN)'
                    : 'Public/municipal program (ADFAN)'
              }
              phone={r.phone}
              phoneHref={r.phone_href}
            >
              {r.phone_notes && (
                <p>
                  <strong>{lang === 'es' ? 'Extensión o línea alterna: ' : 'Extension or alternate line: '}</strong>
                  {r.phone_notes}
                </p>
              )}

              {r.description && (
                <p>
                  <strong>{lang === 'es' ? 'Alcance reportado por el municipio: ' : 'Reported municipal scope: '}</strong>
                  {r.description}
                </p>
              )}

              <p>
                <strong>{lang === 'es' ? 'Costo y elegibilidad: ' : 'Cost and eligibility: '}</strong>
                {r.price_confirmed
                  ? `${r.price_confirmed}${r.price_notes ? ` (${r.price_notes})` : ''}`
                  : lang === 'es'
                    ? r.price_reference.label_es
                    : r.price_reference.label_en}
              </p>

              <p className="text-[15px] pt-2 border-t border-[#0F2E30]/15" style={{ color: 'var(--muted-ink)' }}>
                {lang === 'es' ? 'Fuente: ' : 'Source: '}
                <a href={r.source_url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                  {r.source}
                </a>
                {' · '}
                {lang === 'es'
                  ? `Verificado: ${formatIsoDate(r.verified_on, 'es')}`
                  : `Verified: ${formatIsoDate(r.verified_on, 'en')}`}
              </p>
            </CareListingRow>
          ))
        )}
      </section>

      {/* 4. Single Ver detalles y fuentes expander (includes exact hours-to-cost estimate formula) */}
      <CareDetailsExpander
        summary={{ es: 'Ver detalles y fuentes', en: 'View details and sources' }}
        notes={[
          {
            es: `Fórmula del estimado mensual: horas/día × 30 días × tarifa por hora publicada en Care.com PR ($${hc.care_com_hourly_min}–$${hc.care_com_hourly_max}/hora; no es cifra oficial). Ejemplos: 4 hrs/día = 120 hrs/mes; 8 hrs/día = 240 hrs/mes; 24 hrs/día = 720 hrs/mes (usualmente requiere varios cuidadores rotativos). El salario mediano al trabajador es $${hc.bls_worker_median_hourly.toFixed(2)}/hora según BLS OEWS (mayo ${hc.bls_year}, SOC ${hc.bls_soc}).`,
            en: `Monthly estimate formula: hours/day × 30 days × Care.com PR listed hourly rate ($${hc.care_com_hourly_min}–$${hc.care_com_hourly_max}/hr; not an official figure). Examples: 4 hrs/day = 120 hrs/mo; 8 hrs/day = 240 hrs/mo; 24 hrs/day = 720 hrs/mo (typically requires multiple rotating caregivers). Worker median wage is $${hc.bls_worker_median_hourly.toFixed(2)}/hr per BLS OEWS (May ${hc.bls_year}, SOC ${hc.bls_soc}).`,
          },
          {
            es: 'La encuesta nacional de Genworth/CareScout no incluye a Puerto Rico, por lo que no se usa aquí.',
            en: 'The Genworth/CareScout Cost of Care survey does not include Puerto Rico and is not used here.',
          },
          {
            es: 'Los programas municipales listados provienen del directorio público de servicios de apoyo de ADFAN (Registro de Cuidadores Informales, Ley 82-2023). No publicamos nombres de empleados individuales.',
            en: 'Municipal programs come from the ADFAN public support directory (Informal Caregivers Registry, Law 82-2023). Individual staff names are not published.',
          },
          {
            es: 'Antes de contratar un cuidador privado, verifique referencias, certificado negativo de antecedentes penales y certificado de Ley 300-1999 de la Policía de Puerto Rico.',
            en: 'Before hiring a private caregiver, verify references, background check, and Puerto Rico Police Law 300-1999 certification.',
          },
          {
            es: 'Mi Farmacéutico en PR no ofrece servicios de cuidadores, acompañantes ni transportación; esta guía es solo informativa.',
            en: 'Mi Farmacéutico en PR does not offer caregiver, companion, or transportation services; this guide is informational only.',
          },
        ]}
        sources={[
          { label: { es: 'ADFAN: Registro de Cuidadores Informales (Servicios de Apoyo)', en: 'ADFAN: Informal Caregivers Registry (Support Services)' }, url: 'https://cuidadoresinformales.familia.pr.gov/servicios' },
          { label: { es: 'U.S. Bureau of Labor Statistics (OEWS mayo 2025, PR, SOC 31-1120)', en: 'U.S. Bureau of Labor Statistics (OEWS May 2025, PR, SOC 31-1120)' }, url: 'https://www.bls.gov/oes/' },
          { label: { es: 'Care.com Puerto Rico (tarifas publicadas en plataforma)', en: 'Care.com Puerto Rico (platform-listed rates)' }, url: 'https://www.care.com/cost/senior-care/san-juan-pr' },
          { label: { es: 'OPPEA: Programas y Servicios', en: 'OPPEA: Programs and Services' }, url: 'https://www.oppea.pr.gov/programas-y-servicios' },
        ]}
      />

      {/* 5. One honest coordination line */}
      <CareCoordinationLine
        text={{
          es: 'Muchos cuidadores en el hogar no están autorizados a administrar medicamentos recetados ni a resolver cambios de dosis entre médicos, dejando esa carga en los familiares. Si busca supervisión farmacéutica para mantener los medicamentos claros y ordenados, vea nuestros servicios o agende una consulta gratuita.',
          en: 'Many home caregivers are not authorized to administer prescription medications or resolve dose changes across doctors, leaving that coordination to family. If you want pharmacist oversight to keep medications clear and organized, review our services or book a free consult.',
        }}
      />
    </CareLayout>
  );
}
