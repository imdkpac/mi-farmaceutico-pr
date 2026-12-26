import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import CareLayout from '../../components/care/CareLayout';
import CareListingRow from '../../components/care/CareListingRow';
import CareDetailsExpander from '../../components/care/CareDetailsExpander';
import CareCoordinationLine from '../../components/care/CareCoordinationLine';
import WhoPaysRows from '../../components/care/WhoPaysRows';
import homeHealthData from '../../data/care/home-health.json';
import costsData from '../../data/care/costs.json';
import {
  PR_REGIONS,
  formatIsoDate,
  getMacroRegionById,
  getSubRegionsForParam,
  isTenRegion,
  mapsSearchUrl,
  normalizeText,
  uniqueSortedMunicipios,
} from '../../utils/careFormat';

const SERVICE_LABELS = {
  nursing: { es: 'Enfermería clínica', en: 'Skilled nursing' },
  physical_therapy: { es: 'Terapia física', en: 'Physical therapy' },
  occupational_therapy: { es: 'Terapia ocupacional', en: 'Occupational therapy' },
  speech_pathology: { es: 'Patología del habla', en: 'Speech pathology' },
  medical_social: { es: 'Trabajo social médico', en: 'Medical social services' },
  home_health_aide: { es: 'Asistente de salud en el hogar', en: 'Home health aide' },
};

const SERVICE_ORDER = ['nursing', 'physical_therapy', 'occupational_therapy', 'speech_pathology', 'medical_social', 'home_health_aide'];

export default function EnfermeriaPage() {
  const { lang } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawRegionParam = searchParams.get('region') || '';
  const activeSubRegions = useMemo(() => getSubRegionsForParam(rawRegionParam), [rawRegionParam]);
  const singleRegion = isTenRegion(rawRegionParam) ? rawRegionParam : '';
  const activeMacroObj = !singleRegion && rawRegionParam ? getMacroRegionById(rawRegionParam) : null;

  const [municipio, setMunicipio] = useState('');
  const [serviceFilter, setServiceFilter] = useState('');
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
      ? homeHealthData.filter((a) => activeSubRegions.includes(a.region))
      : homeHealthData;
    return uniqueSortedMunicipios(base);
  }, [activeSubRegions]);

  const filtered = useMemo(() => {
    const q = normalizeText(query);
    return homeHealthData.filter((a) => {
      if (activeSubRegions.length > 0 && !activeSubRegions.includes(a.region)) return false;
      if (municipio && a.municipio !== municipio) return false;
      if (serviceFilter && !a.services.includes(serviceFilter)) return false;
      if (q) {
        const hay = normalizeText(`${a.name} ${a.municipio} ${a.region} ${a.ccn}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activeSubRegions, municipio, serviceFilter, query]);

  const clearFilters = () => {
    handleSelectRegion('');
    setMunicipio('');
    setServiceFilter('');
    setQuery('');
  };
  const hasFilters = Boolean(rawRegionParam || municipio || serviceFilter || query);
  const hhCost = costsData.home_health;
  const verifiedDate = homeHealthData[0]?.verified_on || null;

  const buildRowChips = (a) => {
    const chips = [
      {
        label: lang === 'es' ? 'Medicare' : 'Medicare',
        variant: 'solid',
      },
    ];
    if (a.services.length > 0) {
      chips.push({
        label: `${a.services.length} ${lang === 'es' ? 'servicios CMS' : 'CMS services'}`,
        variant: 'sand',
      });
    }
    if (a.quality_star_rating != null) {
      chips.push({
        label: `CMS ${a.quality_star_rating}/5`,
        variant: 'outline',
      });
    }
    return chips.slice(0, 3);
  };

  const buildRowFact = (a) => {
    if (a.price_confirmed) {
      return lang === 'es'
        ? `${a.price_confirmed} (confirmado ${formatIsoDate(a.price_confirmed_on, 'es')})`
        : `${a.price_confirmed} (confirmed ${formatIsoDate(a.price_confirmed_on, 'en')})`;
    }
    return '';
  };

  return (
    <CareLayout>
      {/* 1. One concise explanation */}
      <header className="max-w-[68ch] space-y-3">
        <h1 className="font-display text-3xl sm:text-4xl font-medium leading-tight tracking-tight text-[#0F2E30]">
          {lang === 'es'
            ? 'Enfermería en el hogar en Puerto Rico'
            : 'Home nursing (home health) in Puerto Rico'}
        </h1>
        <p className="font-body text-lg leading-relaxed" style={{ color: 'var(--muted-ink)' }}>
          {lang === 'es'
            ? 'Visitas clínicas en casa por enfermeras graduadas y terapistas (curaciones, inyecciones, manejo de heridas y rehabilitación) mediante agencias certificadas por Medicare.'
            : 'Clinical visits at home by licensed nurses and therapists (wound care, injections, and rehabilitation) through Medicare-certified home health agencies.'}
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

      {/* 2. WhoPaysRows folded from PR #19 (Medicare wording preserved verbatim) */}
      <WhoPaysRows year={hhCost.year} lang={lang} />

      {/* 3. Thumb-friendly filters */}
      <section aria-label={lang === 'es' ? 'Filtros de agencias de enfermería' : 'Home health agency filters'} className="mt-6 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label htmlFor="hh-region" className="block font-body text-base font-medium mb-1" style={{ color: 'var(--muted-ink)' }}>
              {lang === 'es' ? 'Región' : 'Region'}
            </label>
            <select
              id="hh-region"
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
            <label htmlFor="hh-muni" className="block font-body text-base font-medium mb-1" style={{ color: 'var(--muted-ink)' }}>
              {lang === 'es' ? 'Municipio' : 'Municipality'}
            </label>
            <select
              id="hh-muni"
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
            <label htmlFor="hh-service" className="block font-body text-base font-medium mb-1" style={{ color: 'var(--muted-ink)' }}>
              {lang === 'es' ? 'Servicio ofrecido (CMS)' : 'Service offered (CMS)'}
            </label>
            <select
              id="hh-service"
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
              className="min-h-[44px] w-full px-4 py-2 rounded-2xl font-body text-base text-[#0F2E30] border border-[#0F2E30]/35 focus:outline-none focus:border-[#0F2E30]"
              style={{ backgroundColor: 'var(--paper)' }}
            >
              <option value="">{lang === 'es' ? 'Todos los servicios' : 'All services'}</option>
              {SERVICE_ORDER.map((s) => (
                <option key={s} value={s}>{SERVICE_LABELS[s][lang]}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="hh-search" className="block font-body text-base font-medium mb-1" style={{ color: 'var(--muted-ink)' }}>
              {lang === 'es' ? 'Buscar agencia' : 'Search agency'}
            </label>
            <input
              id="hh-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={lang === 'es' ? 'Ej. San Lucas, Pavia...' : 'e.g. San Lucas, Pavia...'}
              className="min-h-[44px] w-full px-4 py-2 rounded-2xl font-body text-base text-[#0F2E30] placeholder:text-[#354A46]/70 border border-[#0F2E30]/35 focus:outline-none focus:border-[#0F2E30]"
              style={{ backgroundColor: 'var(--paper)' }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 font-body text-base" style={{ color: 'var(--muted-ink)' }}>
          <p>
            {lang === 'es'
              ? `Mostrando ${filtered.length} de ${homeHealthData.length} agencias certificadas por Medicare`
              : `Showing ${filtered.length} of ${homeHealthData.length} Medicare-certified agencies`}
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
      <section aria-label={lang === 'es' ? 'Listado de agencias de salud en el hogar' : 'Home health agency list'} className="mt-2 border-t" style={{ borderColor: 'var(--sand)' }}>
        {filtered.length === 0 ? (
          <div className="py-10 space-y-3">
            <p className="font-body text-lg text-[#0F2E30]">
              {lang === 'es'
                ? 'No hay agencias que coincidan con esos filtros. Muchas agencias atienden pueblos cercanos a su oficina principal.'
                : 'No agencies match those filters. Many agencies serve neighboring municipalities outside their office town.'}
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="min-h-[44px] px-5 py-2 rounded-full font-body font-semibold text-base border-2 border-[#0F2E30] text-[#0F2E30]"
            >
              {lang === 'es' ? 'Ver las 39 agencias' : 'Show all 39 agencies'}
            </button>
          </div>
        ) : (
          filtered.map((a) => {
            const mapUrl = a.address ? mapsSearchUrl(`${a.name}, ${a.address}`) : null;
            return (
              <CareListingRow
                key={a.id}
                name={a.name}
                municipio={a.municipio}
                chips={buildRowChips(a)}
                keyFact={buildRowFact(a)}
                phone={a.phone}
                phoneHref={a.phone_href}
                mapUrl={mapUrl}
              >
                <p>
                  <strong>{lang === 'es' ? 'Oficina principal: ' : 'Main office: '}</strong>
                  {a.address}
                </p>

                <p>
                  <strong>{lang === 'es' ? 'Servicios reportados en CMS: ' : 'CMS-reported services: '}</strong>
                  {a.services.length > 0
                    ? a.services.map((s) => SERVICE_LABELS[s]?.[lang] || s).join(', ')
                    : (lang === 'es' ? 'No especificados en CMS; confirme al llamar.' : 'Not specified in CMS; confirm by phone.')}
                </p>

                <p>
                  <strong>{lang === 'es' ? 'Calificación de calidad CMS: ' : 'CMS patient care star rating: '}</strong>
                  {a.quality_star_rating != null ? `${a.quality_star_rating}/5` : (lang === 'es' ? 'No disponible' : 'Not available')}
                  {a.ownership ? ` (${a.ownership})` : ''}
                </p>

                <p>
                  <strong>{lang === 'es' ? 'Precio: ' : 'Rate: '}</strong>
                  {a.price_confirmed
                    ? `${a.price_confirmed} (${formatIsoDate(a.price_confirmed_on, lang)})${a.price_notes ? `: ${a.price_notes}` : ''}`
                    : lang === 'es'
                      ? a.price_reference.label_es
                      : a.price_reference.label_en}
                </p>

                <p className="text-base pt-2 border-t border-[#0F2E30]/15" style={{ color: 'var(--muted-ink)' }}>
                  {lang === 'es' ? 'Fuente: ' : 'Source: '}
                  <a href={a.source_url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                    {a.source}
                  </a>
                  {' — '}
                  {lang === 'es'
                    ? `CCN ${a.ccn}${a.verified_on ? ` (verificado ${formatIsoDate(a.verified_on, 'es')})` : ''}`
                    : `CCN ${a.ccn}${a.verified_on ? ` (verified ${formatIsoDate(a.verified_on, 'en')})` : ''}`}
                </p>
              </CareListingRow>
            );
          })
        )}
      </section>

      {/* 4. Single Ver detalles expander */}
      <CareDetailsExpander
        notes={[
          {
            es: 'Incluye las 39 agencias de salud en el hogar certificadas por Medicare en Puerto Rico según CMS Care Compare. El municipio mostrado corresponde a la oficina principal; la mayoría cubre varios pueblos de su región.',
            en: 'Includes all 39 Medicare-certified home health agencies in Puerto Rico per CMS Care Compare. The municipality shown is the main office; most agencies serve surrounding towns across their region.',
          },
          {
            es: 'Cobertura: Medicare Original cubre enfermería clínica intermitente y terapias a $0 si el paciente cualifica (orden médica y confinado al hogar). En Medicare Advantage o Plan Vital, la cobertura y posibles copagos dependen de su plan. Para equipo médico duradero (DME) bajo Medicare Original puede aplicar 20 % de coaseguro. Confirme con su plan.',
            en: 'Coverage: Original Medicare covers intermittent skilled nursing and therapy at $0 if the patient qualifies (doctor order and homebound). Under Medicare Advantage or Plan Vital, coverage and any copays depend on your plan. Under Original Medicare, 20% coinsurance may apply to durable medical equipment. Confirm with your plan.',
          },
          {
            es: 'Tarifas privadas: no se encontró una fuente oficial confiable para visitas privadas de enfermería en Puerto Rico, por lo que no publicamos estimados. Las cotizaciones confirmadas por teléfono aparecerán con fecha a medida que el equipo las verifique.',
            en: 'Private-pay rates: no reliable published source exists for private-pay home nursing in Puerto Rico, so we do not publish estimates. Phone-confirmed quotes will appear with dates as our team verifies agencies.',
          },
        ]}
        sources={[
          {
            label: {
              es: `CMS Care Compare: Home Health Care Agencies (6jpm-sxkc${verifiedDate ? `, verificado ${formatIsoDate(verifiedDate, 'es')}` : ''})`,
              en: `CMS Care Compare: Home Health Care Agencies (6jpm-sxkc${verifiedDate ? `, verified ${formatIsoDate(verifiedDate, 'en')}` : ''})`,
            },
            url: 'https://data.cms.gov/provider-data/dataset/6jpm-sxkc',
          },
          { label: { es: 'Medicare.gov: Home health services', en: 'Medicare.gov: Home health services' }, url: 'https://www.medicare.gov/coverage/home-health-services' },
          { label: { es: 'ASES: Plan Vital (Carta Normativa 24-0828-1, Servicios de Salud en el Hogar)', en: 'ASES: Plan Vital (Normative Letter 24-0828-1, Home Health Services)' }, url: 'https://www.ases.pr.gov/plan-vital' },
        ]}
      />

      {/* 5. One honest coordination line */}
      <CareCoordinationLine
        text={{
          es: 'Las visitas de enfermería en el hogar son intermitentes y terminan al cerrar el episodio, mientras las recetas de especialistas y la farmacia siguen cambiando cada mes. Si necesita un farmacéutico que dé seguimiento continuo a esos medicamentos, conozca nuestros servicios o agende una consulta gratuita.',
          en: 'Home health nursing visits are intermittent and end once the episode closes, while specialist prescriptions and pharmacy refills keep shifting every month. If you need a pharmacist providing ongoing medication oversight, review our services or book a free consult.',
        }}
      />
    </CareLayout>
  );
}
