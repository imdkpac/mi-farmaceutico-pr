import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import CareLayout from '../../components/care/CareLayout';
import CareListingRow from '../../components/care/CareListingRow';
import CareDetailsExpander from '../../components/care/CareDetailsExpander';
import CareCoordinationLine from '../../components/care/CareCoordinationLine';
import { InteractiveHoursCostEstimator } from '../../components/care/EditorialCharts';
import homeCareSupportData from '../../data/care/home-care-support.json';
import costsData from '../../data/care/costs.json';
import {
  PR_REGIONS,
  formatIsoDate,
  getMacroRegionById,
  getSubRegionsForParam,
  isTenRegion,
  normalizeText,
  uniqueSortedMunicipios,
} from '../../utils/careFormat';

export default function EnElHogarPage() {
  const { lang } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawRegionParam = searchParams.get('region') || '';
  const activeSubRegions = useMemo(() => getSubRegionsForParam(rawRegionParam), [rawRegionParam]);
  const singleRegion = isTenRegion(rawRegionParam) ? rawRegionParam : '';
  const activeMacroObj = !singleRegion && rawRegionParam ? getMacroRegionById(rawRegionParam) : null;

  const [municipio, setMunicipio] = useState('');
  const [query, setQuery] = useState('');

  const handleSelectRegion = (nextRegion) => {
    const next = new URLSearchParams(searchParams);
    if (nextRegion) next.set('region', nextRegion);
    else next.delete('region');
    setSearchParams(next, { replace: true });
    setMunicipio('');
  };

  const municipios = useMemo(() => {
    const base = activeSubRegions.length > 0
      ? homeCareSupportData.filter((r) => activeSubRegions.includes(r.region))
      : homeCareSupportData;
    return uniqueSortedMunicipios(base);
  }, [activeSubRegions]);

  const filtered = useMemo(() => {
    const q = normalizeText(query);
    return homeCareSupportData.filter((r) => {
      if (activeSubRegions.length > 0 && !activeSubRegions.includes(r.region)) return false;
      if (municipio && r.municipio !== municipio) return false;
      if (q) {
        const hay = normalizeText(`${r.name} ${r.municipio} ${r.region} ${r.description}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activeSubRegions, municipio, query]);

  const clearFilters = () => {
    handleSelectRegion('');
    setMunicipio('');
    setQuery('');
  };
  const hasFilters = Boolean(rawRegionParam || municipio || query);
  const hc = costsData.home_care;
  const blsAnnual247 = Math.round(hc.bls_worker_median_hourly * 8760).toLocaleString('en-US');

  return (
    <CareLayout>
      {/* 1. Concise explanation */}
      <header className="max-w-[68ch] space-y-2.5">
        <h1 className="font-display text-3xl sm:text-4xl font-medium leading-tight tracking-tight text-[#0F2E30]">
          {lang === 'es' ? 'Cuido en el hogar en Puerto Rico' : 'Home care (caregivers) in Puerto Rico'}
        </h1>
        <p className="font-body text-lg leading-relaxed" style={{ color: 'var(--muted-ink)' }}>
          {lang === 'es'
            ? 'Ayuda diaria no médica en casa (baño, comidas, compañía y tareas del hogar). No sustituye a una enfermera graduada.'
            : 'Daily non-medical help at home (bathing, meals, companionship, and light housekeeping). It does not replace skilled nursing.'}
        </p>
      </header>

      {/* Macro-region arrival notice with narrow buttons */}
      {activeMacroObj && (
        <div
          role="status"
          className="mt-5 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3 font-body text-base text-[#0F2E30]"
          style={{ backgroundColor: 'var(--sand)' }}
        >
          <p>
            {lang === 'es'
              ? `Mostrando la región ${activeMacroObj.label.es} (${activeSubRegions.join(', ')}).`
              : `Showing ${activeMacroObj.label.en} region (${activeSubRegions.join(', ')}).`}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {activeSubRegions.length > 1 && activeSubRegions.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => handleSelectRegion(sub)}
                className="min-h-[44px] px-3.5 py-1.5 rounded-full font-body text-base font-medium border border-[#0F2E30]/35 text-[#0F2E30] hover:bg-[#F4EFE6] transition"
              >
                {sub}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleSelectRegion('')}
              className="min-h-[44px] px-3 rounded-full font-medium underline underline-offset-4 hover:bg-[#F4EFE6] transition"
            >
              {lang === 'es' ? 'Ver toda la isla' : 'Show all of PR'}
            </button>
          </div>
        </div>
      )}

      {/* 2. Interactive 2/4/8/12/24 hrs/day estimator + 3-column PR cost reality strip */}
      <InteractiveHoursCostEstimator
        data={hc}
        hogaresData={costsData.hogares_sulme}
        selectedRegion={singleRegion}
        verifiedOn={costsData.verified_on}
      />

      {/* 3. Municipal programs directory */}
      <section className="mt-8 space-y-2 max-w-[68ch]">
        <h2 className="font-display text-2xl font-medium text-[#0F2E30]">
          {lang === 'es'
            ? `Programas municipales de auxiliar en el hogar (ADFAN, ${homeCareSupportData.length})`
            : `Municipal home-aide programs (ADFAN, ${homeCareSupportData.length})`}
        </h2>
        <p className="font-body text-base leading-relaxed" style={{ color: 'var(--muted-ink)' }}>
          {lang === 'es'
            ? 'Puerto Rico no publica un registro oficial de agencias privadas de cuidadores. Abajo figuran los 70 programas públicos publicados por ADFAN, sujetos a elegibilidad y lista de espera.'
            : 'Puerto Rico does not publish an official registry of private caregiver agencies. Below are the 70 public programs listed by ADFAN, subject to eligibility and waitlists.'}
        </p>
      </section>

      {/* Thumb-friendly filters */}
      <section aria-label={lang === 'es' ? 'Filtros de programas de cuido' : 'Home care program filters'} className="mt-5 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="hc-region" className="block font-body text-base font-medium mb-1" style={{ color: 'var(--muted-ink)' }}>
              {lang === 'es' ? 'Región' : 'Region'}
            </label>
            <select
              id="hc-region"
              value={singleRegion}
              onChange={(e) => handleSelectRegion(e.target.value)}
              className="min-h-[44px] w-full px-4 py-2 rounded-2xl font-body text-base text-[#0F2E30] border border-[#0F2E30]/35 focus:outline-none focus:border-[#0F2E30]"
              style={{ backgroundColor: 'var(--paper)' }}
            >
              <option value="">{lang === 'es' ? 'Todas las regiones' : 'All regions'}</option>
              {PR_REGIONS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="hc-muni" className="block font-body text-base font-medium mb-1" style={{ color: 'var(--muted-ink)' }}>
              {lang === 'es' ? 'Municipio' : 'Municipality'}
            </label>
            <select
              id="hc-muni"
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
            <label htmlFor="hc-search" className="block font-body text-base font-medium mb-1" style={{ color: 'var(--muted-ink)' }}>
              {lang === 'es' ? 'Buscar servicio o pueblo' : 'Search service or town'}
            </label>
            <input
              id="hc-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={lang === 'es' ? 'Ej. respiro, citas, Ponce...' : 'e.g. respite, Ponce...'}
              className="min-h-[44px] w-full px-4 py-2 rounded-2xl font-body text-base text-[#0F2E30] placeholder:text-[#354A46]/70 border border-[#0F2E30]/35 focus:outline-none focus:border-[#0F2E30]"
              style={{ backgroundColor: 'var(--paper)' }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 font-body text-base" style={{ color: 'var(--muted-ink)' }}>
          <p>
            {lang === 'es'
              ? `Mostrando ${filtered.length} de ${homeCareSupportData.length} programas públicos`
              : `Showing ${filtered.length} of ${homeCareSupportData.length} public programs`}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="min-h-[44px] px-3 rounded-full underline underline-offset-4 font-medium text-[#0F2E30] hover:bg-[#E2D6BF] transition"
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
            <p className="font-body text-lg text-[#0F2E30]">
              {lang === 'es'
                ? 'No hay programas registrados para ese filtro.'
                : 'No programs match that filter.'}
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="min-h-[44px] px-5 py-2 rounded-full font-body font-semibold text-base border-2 border-[#0F2E30] text-[#0F2E30]"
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
              chips={[
                { label: lang === 'es' ? 'Programa municipal' : 'Municipal program', variant: 'sand' },
                { label: 'ADFAN', variant: 'outline' },
              ]}
              keyFact={
                r.price_confirmed
                  ? `${r.price_confirmed} (${formatIsoDate(r.price_confirmed_on, lang)})`
                  : ''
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

              <p className="text-base pt-2 border-t border-[#0F2E30]/15" style={{ color: 'var(--muted-ink)' }}>
                {lang === 'es' ? 'Fuente: ' : 'Source: '}
                <a href={r.source_url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                  {r.source}
                </a>
                {r.verified_on
                  ? (lang === 'es'
                    ? ` — Verificado: ${formatIsoDate(r.verified_on, 'es')}`
                    : ` — Verified: ${formatIsoDate(r.verified_on, 'en')}`)
                  : ''}
              </p>
            </CareListingRow>
          ))
        )}
      </section>

      {/* 4. Single Ver detalles y fuentes expander (includes exact formula + 24/7 math + market-ref disclosure) */}
      <CareDetailsExpander
        summary={{ es: 'Ver detalles y fuentes', en: 'View details and sources' }}
        notes={[
          {
            es: `Fórmula del estimado mensual: horas/día × 30 días × tarifa por hora publicada en Care.com PR ($${hc.care_com_hourly_min}–$${hc.care_com_hourly_max}/hora; no es cifra oficial). Ejemplos: 2 hrs/día = 60 hrs/mes; 4 hrs/día = 120 hrs/mes; 8 hrs/día = 240 hrs/mes; 12 hrs/día = 360 hrs/mes; 24 hrs/día = 720 hrs/mes (usualmente requiere 3 turnos rotativos).`,
            en: `Monthly estimate formula: hours/day × 30 days × Care.com PR listed hourly rate ($${hc.care_com_hourly_min}–$${hc.care_com_hourly_max}/hr; not an official figure). Examples: 2 hrs/day = 60 hrs/mo; 4 hrs/day = 120 hrs/mo; 8 hrs/day = 240 hrs/mo; 12 hrs/day = 360 hrs/mo; 24 hrs/day = 720 hrs/mo (typically requires 3 rotating shifts).`,
          },
          {
            es: `Cálculo base 24/7: 8,760 horas al año × $${hc.bls_worker_median_hourly.toFixed(2)}/hora (salario mediano BLS OEWS, mayo ${hc.bls_year}, SOC ${hc.bls_soc}) = $${blsAnnual247}/año únicamente en salario base, antes de aportaciones de nómina, horas extras, feriados o margen de agencia.`,
            en: `24/7 baseline math: 8,760 hours/year × $${hc.bls_worker_median_hourly.toFixed(2)}/hr (BLS OEWS median wage, May ${hc.bls_year}, SOC ${hc.bls_soc}) = $${blsAnnual247}/yr in base pay alone, before payroll taxes, overtime, holidays, or agency margin.`,
          },
          {
            es: 'Nota sobre referencias prácticas: las bandas de contratación privada (~$11–$15/hr) y agencia (~$20–$25/hr) en "Realidad del costo en PR" se ofrecen como orientación práctica del mercado local, no como tarifas oficiales publicadas por el gobierno.',
            en: 'Disclosure on market references: the private-hire (~$11–$15/hr) and agency (~$20–$25/hr) bands in "PR cost reality" are practical local market references, not official government-published rates.',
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
