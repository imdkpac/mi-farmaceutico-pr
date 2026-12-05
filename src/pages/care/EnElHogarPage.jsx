import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import CareLayout from '../../components/care/CareLayout';
import CareListingRow from '../../components/care/CareListingRow';
import CareDetailsExpander from '../../components/care/CareDetailsExpander';
import CareCoordinationLine from '../../components/care/CareCoordinationLine';
import { HomeCareRateChart } from '../../components/care/EditorialCharts';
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
      {/* 1. One concise explanation */}
      <header className="max-w-[68ch] space-y-3">
        <h1 className="font-display text-3xl sm:text-4xl font-medium leading-tight tracking-tight text-[#0F2E30]">
          {lang === 'es' ? 'Cuido en el hogar en Puerto Rico' : 'Home care (caregivers) in Puerto Rico'}
        </h1>
        <p className="font-body text-lg leading-relaxed" style={{ color: 'var(--muted-ink)' }}>
          {lang === 'es'
            ? 'Ayuda no médica en casa: compañía, baño, preparación de alimentos y tareas diarias para que un adulto mayor permanezca en su hogar. No sustituye a una enfermera graduada.'
            : 'Non-medical help at home: companionship, bathing, meal preparation, and daily routines so an older adult can stay home safely. It does not replace skilled nursing.'}
        </p>
      </header>

      {/* 2. Key cost line (Care.com platform listings + BLS May 2025 PR wage) */}
      <section className="mt-6 pt-5 border-t space-y-1.5" style={{ borderColor: 'var(--sand)' }}>
        <p className="font-body text-lg sm:text-xl font-semibold text-[#0F2E30]">
          {lang === 'es'
            ? `Cuidador en PR: $${hc.care_com_hourly_min}–$${hc.care_com_hourly_max}/hora (tarifas publicadas en Care.com, ${hc.care_com_year})`
            : `Caregiver in PR: $${hc.care_com_hourly_min}–$${hc.care_com_hourly_max}/hr (listed rates on Care.com, ${hc.care_com_year})`}
        </p>
        <p className="font-body text-base max-w-[68ch]" style={{ color: 'var(--muted-ink)' }}>
          {lang === 'es'
            ? `Esos montos provienen de anuncios en Care.com y no son una cifra oficial. El salario mediano que recibe el trabajador en Puerto Rico es $${hc.bls_worker_median_hourly.toFixed(2)}/hora (BLS OEWS, mayo ${hc.bls_year}, asistentes de salud y cuidado personal, SOC ${hc.bls_soc}).`
            : `Those figures come from Care.com platform listings, not an official government survey. Caregivers themselves earn a median $${hc.bls_worker_median_hourly.toFixed(2)}/hr in Puerto Rico (BLS OEWS, May ${hc.bls_year}, home health and personal care aides, SOC ${hc.bls_soc}).`}
        </p>
      </section>

      {/* Editorial comparison chart */}
      <HomeCareRateChart data={hc} />

      {/* Honest directory scope note */}
      <section className="mt-6 space-y-2 max-w-[68ch]">
        <h2 className="font-display text-2xl font-medium text-[#0F2E30]">
          {lang === 'es'
            ? 'Programas municipales de auxiliar en el hogar y ama de llaves'
            : 'Municipal home-aide and housekeeping support programs'}
        </h2>
        <p className="font-body text-base leading-relaxed" style={{ color: 'var(--muted-ink)' }}>
          {lang === 'es'
            ? 'Puerto Rico no cuenta con un registro público oficial de agencias privadas de cuidadores no médicos. Abajo están los 70 programas municipales y públicos publicados por ADFAN (Departamento de la Familia), sujetos a elegibilidad y lista de espera.'
            : 'Puerto Rico does not publish an official public registry of private non-medical caregiver agencies. Below are the 70 municipal and public programs listed by ADFAN (PR Dept. of the Family), subject to eligibility and waitlists.'}
        </p>
      </section>

      {/* 3. Thumb-friendly filters */}
      <section aria-label={lang === 'es' ? 'Filtros de programas de cuido' : 'Home care program filters'} className="mt-5 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="hc-region" className="block font-body text-sm font-medium mb-1" style={{ color: 'var(--muted-ink)' }}>
              {lang === 'es' ? 'Región' : 'Region'}
            </label>
            <select
              id="hc-region"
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
            <label htmlFor="hc-muni" className="block font-body text-sm font-medium mb-1" style={{ color: 'var(--muted-ink)' }}>
              {lang === 'es' ? 'Municipio' : 'Municipality'}
            </label>
            <select
              id="hc-muni"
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
            <label htmlFor="hc-search" className="block font-body text-sm font-medium mb-1" style={{ color: 'var(--muted-ink)' }}>
              {lang === 'es' ? 'Buscar servicio o pueblo' : 'Search service or town'}
            </label>
            <input
              id="hc-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={lang === 'es' ? 'Ej. respiro, citas, Ponce...' : 'e.g. respite, Ponce...'}
              className="min-h-[44px] w-full px-3.5 py-2 rounded-2xl font-body text-base text-[#0F2E30] placeholder:text-[#354A46]/70 border-2 border-[#0F2E30]/25 focus:outline-none focus:border-[#0F2E30]"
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

              <p className="text-sm pt-2 border-t border-[#0F2E30]/15" style={{ color: 'var(--muted-ink)' }}>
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

      {/* 4. Single Ver detalles expander */}
      <CareDetailsExpander
        notes={[
          {
            es: 'Tarifas privadas: la encuesta nacional de Genworth/CareScout no incluye a Puerto Rico, por lo que no se usa aquí. El rango de $16–$21/hora refleja tarifas publicadas en Care.com para Puerto Rico y sirve solo como referencia de mercado; el salario mediano al trabajador es $10.50/hora según BLS OEWS (mayo 2025, SOC 31-1120).',
            en: 'Private-pay rates: the Genworth/CareScout Cost of Care survey does not include Puerto Rico and is not used here. The $16–$21/hr range reflects Care.com platform listings for Puerto Rico (not an official figure); worker median pay is $10.50/hr per BLS OEWS (May 2025, SOC 31-1120).',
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
