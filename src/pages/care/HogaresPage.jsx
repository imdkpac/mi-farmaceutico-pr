import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import CareLayout from '../../components/care/CareLayout';
import CareListingRow from '../../components/care/CareListingRow';
import CareDetailsExpander from '../../components/care/CareDetailsExpander';
import CareCoordinationLine from '../../components/care/CareCoordinationLine';
import { RegionalHogarChart } from '../../components/care/EditorialCharts';
import nursingHomesData from '../../data/care/nursing-homes.json';
import hogaresSulmeData from '../../data/care/hogares-sulme.json';
import costsData from '../../data/care/costs.json';
import {
  PR_REGIONS,
  formatIsoDate,
  formatUsd,
  mapsSearchUrl,
  normalizeText,
  uniqueSortedMunicipios,
} from '../../utils/careFormat';

const PAGE_SIZE = 25;

const TYPE_OPTIONS = [
  { value: 'all', label: { es: 'Todos los centros', en: 'All facilities' } },
  { value: 'medicare_snf', label: { es: 'Certificados por Medicare (SNF · 9)', en: 'Medicare-certified SNF (9)' } },
  { value: 'Hogar de Cuidado', label: { es: 'Hogar de Cuidado (licenciado Familia)', en: 'Hogar de Cuidado (Familia licensed)' } },
  { value: 'Hogar Sustituto', label: { es: 'Hogar Sustituto (licenciado Familia)', en: 'Hogar Sustituto (Familia licensed)' } },
  { value: 'diurno', label: { es: 'Centros diurnos y CAMPEA', en: 'Day centers and CAMPEA' } },
];

export default function HogaresPage() {
  const { lang } = useLanguage();
  const [searchParams] = useSearchParams();
  const [region, setRegion] = useState(() => searchParams.get('region') || '');
  const [municipio, setMunicipio] = useState('');
  const [facilityType, setFacilityType] = useState('all');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE_SIZE);

  // Merge 9 CMS Medicare-certified SNFs (shown first) + 1,256 SULME licensed establishments
  const allHomes = useMemo(() => {
    const cmsTagged = nursingHomesData.map((r) => ({ ...r, _kind: 'medicare_snf' }));
    const sulmeTagged = hogaresSulmeData.map((r) => ({ ...r, _kind: 'sulme' }));
    return [...cmsTagged, ...sulmeTagged];
  }, []);

  const municipios = useMemo(() => {
    const base = region ? allHomes.filter((h) => h.region === region) : allHomes;
    return uniqueSortedMunicipios(base);
  }, [allHomes, region]);

  const filtered = useMemo(() => {
    const q = normalizeText(query);
    return allHomes.filter((h) => {
      if (region && h.region !== region) return false;
      if (municipio && h.municipio !== municipio) return false;
      if (facilityType === 'medicare_snf' && h._kind !== 'medicare_snf') return false;
      if (facilityType === 'Hogar de Cuidado' && h.subtipo !== 'Hogar de Cuidado') return false;
      if (facilityType === 'Hogar Sustituto' && !(h.subtipo || '').startsWith('Hogar Sustituto')) return false;
      if (facilityType === 'diurno' && !(h.subtipo || '').startsWith('Centro')) return false;
      if (q) {
        const hay = normalizeText(`${h.name} ${h.municipio} ${h.region} ${h.subtipo || ''} ${h.license_number || ''}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allHomes, region, municipio, facilityType, query]);

  const visible = filtered.slice(0, limit);
  const sulmeStats = costsData.hogares_sulme;
  const selectedRegionStat = region
    ? sulmeStats.regional_medians.find((r) => r.region === region)
    : null;

  const clearFilters = () => {
    setRegion('');
    setMunicipio('');
    setFacilityType('all');
    setQuery('');
    setLimit(PAGE_SIZE);
  };
  const hasFilters = Boolean(region || municipio || facilityType !== 'all' || query);

  const summarizeFact = (h) => {
    // Prefer phone-confirmed price when present
    if (h.price_confirmed) {
      return lang === 'es'
        ? `${h.price_confirmed} (precio confirmado ${formatIsoDate(h.price_confirmed_on, 'es')})`
        : `${h.price_confirmed} (confirmed ${formatIsoDate(h.price_confirmed_on, 'en')})`;
    }
    if (h._kind === 'medicare_snf') {
      const beds = h.certified_beds ? `${h.certified_beds} ${lang === 'es' ? 'camas' : 'beds'}` : '';
      return lang === 'es'
        ? `Certificado Medicare · ${beds} · Llame para precio`
        : `Medicare-certified · ${beds} · Call for rate`;
    }
    if (h.price_reference?.amount != null) {
      return lang === 'es'
        ? `${formatUsd(h.price_reference.amount)}/mes · Tarifa reportada a la Familia (${formatIsoDate(h.price_reference.reported_on || h.verified_on, 'es')})`
        : `${formatUsd(h.price_reference.amount)}/mo · Rate reported to Dept. of Family (${formatIsoDate(h.price_reference.reported_on || h.verified_on, 'en')})`;
    }
    return lang === 'es'
      ? `${h.subtipo} · Llame para precio`
      : `${h.subtipo} · Call for rate`;
  };

  return (
    <CareLayout>
      {/* 1. One concise explanation */}
      <header className="max-w-[68ch] space-y-3">
        <h1 className="font-display text-3xl sm:text-4xl font-medium leading-tight tracking-tight text-[#0F2E30]">
          {lang === 'es'
            ? 'Hogares y cuidado prolongado en Puerto Rico'
            : 'Nursing homes and care homes in Puerto Rico'}
        </h1>
        <p className="font-body text-lg leading-relaxed" style={{ color: 'var(--muted-ink)' }}>
          {lang === 'es'
            ? 'Para personas mayores que necesitan supervisión diaria o rehabilitación tras una hospitalización. En Puerto Rico solo 9 centros están certificados por Medicare; el resto son hogares licenciados por el Departamento de la Familia.'
            : 'For older adults who need daily supervision or post-hospital rehabilitation. Puerto Rico has only 9 Medicare-certified skilled nursing facilities; all other residential homes are licensed by the Department of the Family.'}
        </p>
      </header>

      {/* 2. Key cost line (dynamically computed from SULME data, never hardcoded) */}
      <section className="mt-6 pt-5 border-t space-y-1.5" style={{ borderColor: 'var(--sand)' }}>
        <p className="font-body text-lg sm:text-xl font-semibold text-[#0F2E30]">
          {lang === 'es'
            ? `Hogar licenciado: tarifa típica ${formatUsd(sulmeStats.median_monthly)}/mes`
            : `Licensed care home: typical rate ${formatUsd(sulmeStats.median_monthly)}/mo`}
        </p>
        <p className="font-body text-base max-w-[68ch]" style={{ color: 'var(--muted-ink)' }}>
          {lang === 'es'
            ? `La mitad central reporta entre ${formatUsd(sulmeStats.q1_monthly)} y ${formatUsd(sulmeStats.q3_monthly)} al mes (${sulmeStats.residential_reporting_count.toLocaleString('en-US')} hogares residenciales en SULME, Departamento de la Familia, ${sulmeStats.year}; tarifas auto-reportadas).`
            : `The middle half report ${formatUsd(sulmeStats.q1_monthly)} to ${formatUsd(sulmeStats.q3_monthly)} per month (${sulmeStats.residential_reporting_count.toLocaleString('en-US')} residential homes in SULME, PR Dept. of the Family, ${sulmeStats.year}; self-reported rates).`}
        </p>
        {selectedRegionStat && (
          <p className="font-body text-base font-medium text-[#0F2E30]">
            {lang === 'es'
              ? `En la región de ${selectedRegionStat.region}: mediana reportada ${formatUsd(selectedRegionStat.median)}/mes (${selectedRegionStat.count} hogares).`
              : `In the ${selectedRegionStat.region} region: reported median ${formatUsd(selectedRegionStat.median)}/mo (${selectedRegionStat.count} homes).`}
          </p>
        )}
      </section>

      {/* Editorial chart: Regional medians computed directly from SULME */}
      <RegionalHogarChart data={sulmeStats} />

      {/* 3. Thumb-friendly filters */}
      <section aria-label={lang === 'es' ? 'Filtros de hogares' : 'Care home filters'} className="mt-6 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label htmlFor="hogar-type" className="block font-body text-sm font-medium mb-1" style={{ color: 'var(--muted-ink)' }}>
              {lang === 'es' ? 'Tipo de centro' : 'Facility type'}
            </label>
            <select
              id="hogar-type"
              value={facilityType}
              onChange={(e) => {
                setFacilityType(e.target.value);
                setLimit(PAGE_SIZE);
              }}
              className="min-h-[44px] w-full px-3.5 py-2 rounded-2xl font-body text-base text-[#0F2E30] border-2 border-[#0F2E30]/25 focus:outline-none focus:border-[#0F2E30]"
              style={{ backgroundColor: 'var(--paper)' }}
            >
              {TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label[lang]}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="hogar-region" className="block font-body text-sm font-medium mb-1" style={{ color: 'var(--muted-ink)' }}>
              {lang === 'es' ? 'Región' : 'Region'}
            </label>
            <select
              id="hogar-region"
              value={region}
              onChange={(e) => {
                setRegion(e.target.value);
                setMunicipio('');
                setLimit(PAGE_SIZE);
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
            <label htmlFor="hogar-muni" className="block font-body text-sm font-medium mb-1" style={{ color: 'var(--muted-ink)' }}>
              {lang === 'es' ? 'Municipio' : 'Municipality'}
            </label>
            <select
              id="hogar-muni"
              value={municipio}
              onChange={(e) => {
                setMunicipio(e.target.value);
                setLimit(PAGE_SIZE);
              }}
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
            <label htmlFor="hogar-search" className="block font-body text-sm font-medium mb-1" style={{ color: 'var(--muted-ink)' }}>
              {lang === 'es' ? 'Buscar nombre o licencia' : 'Search name or license'}
            </label>
            <input
              id="hogar-search"
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setLimit(PAGE_SIZE);
              }}
              placeholder={lang === 'es' ? 'Ej. San Lucas, L08...' : 'e.g. San Lucas, L08...'}
              className="min-h-[44px] w-full px-3.5 py-2 rounded-2xl font-body text-base text-[#0F2E30] placeholder:text-[#354A46]/70 border-2 border-[#0F2E30]/25 focus:outline-none focus:border-[#0F2E30]"
              style={{ backgroundColor: 'var(--paper)' }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 font-body text-base" style={{ color: 'var(--muted-ink)' }}>
          <p>
            {lang === 'es'
              ? `Mostrando ${visible.length} de ${filtered.length.toLocaleString('en-US')} centros`
              : `Showing ${visible.length} of ${filtered.length.toLocaleString('en-US')} facilities`}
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
      <section aria-label={lang === 'es' ? 'Listado de hogares' : 'Care homes list'} className="mt-2 border-t" style={{ borderColor: 'var(--sand)' }}>
        {visible.length === 0 ? (
          <div className="py-10 space-y-3">
            <p className="font-body text-lg text-[#0F2E30]">
              {lang === 'es'
                ? 'No hay centros que coincidan con esos filtros.'
                : 'No facilities match those filters.'}
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="min-h-[44px] px-5 py-2 rounded-full font-body font-semibold text-base border-2 border-[#0F2E30] text-[#0F2E30]"
            >
              {lang === 'es' ? 'Ver todos los centros' : 'Show all facilities'}
            </button>
          </div>
        ) : (
          visible.map((h) => (
            <CareListingRow
              key={h.id}
              name={h.name}
              municipio={h.municipio}
              keyFact={summarizeFact(h)}
              keyFactTone={h._kind === 'medicare_snf' ? 'accent' : 'default'}
              phone={h.phone}
              phoneHref={h.phone_href}
            >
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

              {h._kind === 'medicare_snf' ? (
                <>
                  <p>
                    <strong>{lang === 'es' ? 'Certificación: ' : 'Certification: '}</strong>
                    {lang === 'es'
                      ? `Centro de enfermería especializada certificado por Medicare (CCN ${h.ccn})`
                      : `Medicare-certified Skilled Nursing Facility (CCN ${h.ccn})`}
                  </p>
                  <p>
                    <strong>{lang === 'es' ? 'Camas certificadas: ' : 'Certified beds: '}</strong>
                    {h.certified_beds ?? 'N/D'}
                    {h.overall_rating != null && (
                      <>
                        {' · '}
                        <strong>{lang === 'es' ? 'Calificación CMS: ' : 'CMS overall rating: '}</strong>
                        {h.overall_rating}/5
                      </>
                    )}
                    {h.last_inspection_date && (
                      <>
                        {' · '}
                        <strong>{lang === 'es' ? 'Inspección: ' : 'Last survey: '}</strong>
                        {formatIsoDate(h.last_inspection_date, lang)}
                      </>
                    )}
                  </p>
                </>
              ) : (
                <>
                  <p>
                    <strong>{lang === 'es' ? 'Modalidad: ' : 'License type: '}</strong>
                    {h.subtipo}
                    {h.capacity != null && ` · ${lang === 'es' ? 'Capacidad' : 'Capacity'}: ${h.capacity}`}
                  </p>
                  <p>
                    <strong>{lang === 'es' ? 'Licencia Familia: ' : 'Dept. of Family license: '}</strong>
                    {h.license_number || 'N/D'}
                    {h.license_expires && ` · ${lang === 'es' ? 'Vence' : 'Expires'}: ${formatIsoDate(h.license_expires, lang)}`}
                    {h.compliance && ` · ${lang === 'es' ? 'Cumplimiento' : 'Compliance'}: ${h.compliance}`}
                    {h.status && ` (${h.status})`}
                  </p>
                </>
              )}

              {h.price_confirmed ? (
                <p>
                  <strong>{lang === 'es' ? 'Precio confirmado por teléfono: ' : 'Phone-confirmed rate: '}</strong>
                  {h.price_confirmed}
                  {h.price_confirmed_on && ` (${formatIsoDate(h.price_confirmed_on, lang)})`}
                  {h.price_notes && `: ${h.price_notes}`}
                </p>
              ) : h.price_reference?.amount != null ? (
                <p>
                  <strong>{lang === 'es' ? 'Tarifa de referencia: ' : 'Reference rate: '}</strong>
                  {formatUsd(h.price_reference.amount)}/{lang === 'es' ? 'mes' : 'mo'} ({lang === 'es' ? h.price_reference.label_es : h.price_reference.label_en};{' '}
                  {lang === 'es' ? 'confirme directamente al llamar' : 'confirm directly when calling'}).
                </p>
              ) : (
                <p>
                  <strong>{lang === 'es' ? 'Precio: ' : 'Rate: '}</strong>
                  {lang === 'es'
                    ? (h.price_reference?.label_es || 'Llame para precio.')
                    : (h.price_reference?.label_en || 'Call for rate.')}
                </p>
              )}

              <p className="text-sm pt-2 border-t border-[#0F2E30]/15" style={{ color: 'var(--muted-ink)' }}>
                {lang === 'es' ? 'Fuente: ' : 'Source: '}
                <a href={h.source_url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                  {h.source}
                </a>
                {' · '}
                {lang === 'es'
                  ? `Verificado: ${formatIsoDate(h.verified_on, 'es')}`
                  : `Verified: ${formatIsoDate(h.verified_on, 'en')}`}
              </p>
            </CareListingRow>
          ))
        )}

        {filtered.length > visible.length && (
          <div className="pt-6">
            <button
              type="button"
              onClick={() => setLimit((n) => n + PAGE_SIZE)}
              className="min-h-[44px] px-6 py-2.5 rounded-full font-body font-semibold text-base border-2 border-[#0F2E30] text-[#0F2E30] hover:bg-[#0F2E30] hover:text-[#F4EFE6] transition"
            >
              {lang === 'es'
                ? `Mostrar ${Math.min(PAGE_SIZE, filtered.length - visible.length)} más (${filtered.length - visible.length} restantes)`
                : `Show ${Math.min(PAGE_SIZE, filtered.length - visible.length)} more (${filtered.length - visible.length} remaining)`}
            </button>
          </div>
        )}
      </section>

      {/* 4. Single Ver detalles expander */}
      <CareDetailsExpander
        notes={[
          {
            es: 'Tarifas SULME: cada hogar reporta su tarifa mensual al Departamento de la Familia al tramitar o renovar su licencia. Son cifras auto-reportadas y pueden cambiar según nivel de cuidado o servicios adicionales. Nuestro equipo añade tarifas confirmadas por teléfono a medida que verifica cada centro.',
            en: 'SULME rates: each home self-reports its monthly rate to the PR Department of the Family during licensing. Rates may vary by care level or extra services. Our team adds phone-confirmed rates as facilities are verified.',
          },
          {
            es: 'Medicare tradicional cubre rehabilitación de corto plazo en los 9 centros certificados por Medicare cuando se cumplen requisitos médicos, pero no cubre cuidado residencial de largo plazo en hogares no certificados.',
            en: 'Traditional Medicare covers eligible short-term rehab in the 9 Medicare-certified skilled nursing facilities, not long-term custodial care in uncertified residential homes.',
          },
          {
            es: 'Privacidad: de los datos públicos de SULME publicamos únicamente información del establecimiento (nunca nombres de personal ni correos personales).',
            en: 'Privacy: from SULME public records we publish only establishment-level fields (never staff names or personal email addresses).',
          },
          {
            es: 'Derechos del residente y querellas: Oficina del Procurador de las Personas de Edad Avanzada (OPPEA), (787) 721-6121.',
            en: 'Resident rights and complaints: PR Office of the Ombudsman for the Elderly (OPPEA), (787) 721-6121.',
          },
        ]}
        sources={[
          { label: { es: 'Departamento de la Familia de PR: SULME Mapa Público', en: 'PR Department of the Family: SULME Public Map' }, url: 'https://sulme.familia.pr.gov/mapaPublico' },
          { label: { es: 'CMS Care Compare: Nursing Home Provider Information (4pq5-n9py)', en: 'CMS Care Compare: Nursing Home Provider Information (4pq5-n9py)' }, url: 'https://data.cms.gov/provider-data/dataset/4pq5-n9py' },
          { label: { es: 'Medicare.gov: Cobertura de centros de enfermería especializada', en: 'Medicare.gov: Skilled nursing facility care coverage' }, url: 'https://www.medicare.gov/coverage/skilled-nursing-facility-care' },
          { label: { es: 'OPPEA: Programas y Procurador del Residente', en: 'OPPEA: Resident Ombudsman Programs' }, url: 'https://www.oppea.pr.gov/programas-y-servicios' },
        ]}
      />

      {/* 5. One honest coordination line */}
      <CareCoordinationLine
        text={{
          es: 'Al mudar a un familiar a un hogar, las recetas suelen pasar por médicos nuevos, farmacias del centro y personal rotativo, donde es fácil que queden medicamentos duplicados o dosis desactualizadas. Si busca supervisión farmacéutica independiente para esa transición, vea nuestros servicios o agende una consulta gratuita.',
          en: 'When a parent moves into a care home, prescriptions pass between new doctors, facility pharmacies, and rotating staff, making duplicates or outdated doses easy to miss. If you want independent pharmacist oversight for that transition, review our services or book a free consult.',
        }}
      />
    </CareLayout>
  );
}
