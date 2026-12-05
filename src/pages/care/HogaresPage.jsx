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

const VISIT_QUESTIONS = {
  es: [
    '¿Está vigente la licencia del Departamento de la Familia y disponible para verse en el hogar?',
    '¿Cuántos cuidadores hay en el piso durante la noche y qué adiestramiento tienen?',
    '¿Cómo se administran, documentan y reconcilian los medicamentos cuando cambia una receta?',
    '¿Quién atiende las emergencias médicas, cómo notifican a la familia ante caídas o infecciones y a qué hospital trasladan?',
    '¿Qué incluye exactamente la tarifa mensual (pañales, lavandería, medicamentos, transportación) y qué se cobra aparte?',
    '¿Cuál es la rotación del personal y con qué frecuencia visita el médico?',
    '¿Puedo visitar sin cita previa a distintas horas y hablar con familias de residentes actuales?',
    'Si se agotan los ahorros de mi familiar, ¿qué opciones existen?',
  ],
  en: [
    'Is the Department of the Family license current and posted where families can review it?',
    'How many caregivers are on the floor at night, and what training do they have?',
    'How are medications administered, documented, and updated when prescriptions change?',
    'Who handles medical emergencies, how are falls or infections reported to families, and which hospital do they use?',
    'What does the monthly fee cover (briefs, laundry, medications, transport), and what costs extra?',
    'What is staff turnover like, and how often does a doctor see residents?',
    'Can I visit unannounced at different hours and speak with current residents’ families?',
    'If my loved one’s savings run out, what are the transition options?',
  ],
};

const WHOS_WHO = {
  es: [
    {
      role: 'Cuidador / Asistente de Enfermería (CNA)',
      who: 'La persona con mayor contacto diario con su familiar. Ayuda con baño, vestido, comidas y movilidad.',
      ask: 'Pregúntele sobre rutinas diarias, apetito, ánimo y pequeños cambios del día a día.',
    },
    {
      role: 'Enfermero/a (RN / LPN)',
      who: 'Profesional con licencia que administra medicamentos, maneja curaciones o tratamientos y evalúa cambios clínicos.',
      ask: 'Primer punto de contacto para medicamentos, síntomas, caídas y cambios de salud.',
    },
    {
      role: 'Trabajador/a Social / Gerente de Caso',
      who: 'Coordina planes de cuidado, altas, documentación de planes médicos y conexión con servicios externos.',
      ask: 'Pregúntele sobre reuniones familiares, beneficios, transiciones y planificación de alta.',
    },
    {
      role: 'Ama de Llaves (limpieza y habitaciones)',
      who: 'Supervisa la limpieza, ropa de cama y orden de las habitaciones. Conoce bien el ritmo diario del hogar.',
      ask: 'Pregúntele sobre comodidad de la habitación, lavandería y necesidades prácticas diarias.',
    },
    {
      role: 'Director/a de Enfermería y Administrador/a',
      who: 'Dirección responsable de la calidad del cuidado y operación del centro.',
      ask: 'Acuda aquí si una preocupación no se resuelve con el personal del piso, junto con OPPEA si requiere querella formal.',
    },
  ],
  en: [
    {
      role: 'Caregiver / Certified Nursing Assistant (CNA)',
      who: 'The person with the most daily contact with your loved one. Helps with bathing, dressing, meals, and mobility.',
      ask: 'Ask about daily routines, meals, mood, and subtle day-to-day changes.',
    },
    {
      role: 'Nurse (RN / LPN)',
      who: 'Licensed clinician who administers medications, manages treatments, and evaluates clinical changes.',
      ask: 'First point of contact for medications, symptoms, falls, and health changes.',
    },
    {
      role: 'Social Worker / Case Manager',
      who: 'Coordinates care plans, discharges, insurance paperwork, and outside support services.',
      ask: 'Ask about family meetings, coverage paperwork, transitions, and discharge planning.',
    },
    {
      role: 'Head of Housekeeping (Ama de Llaves)',
      who: 'Oversees room cleanliness, laundry, and linens, and often knows the daily rhythm of the floor.',
      ask: 'Ask about room comfort, laundry, and practical everyday needs.',
    },
    {
      role: 'Director of Nursing and Administrator',
      who: 'Leadership responsible for care quality and overall facility operations.',
      ask: 'Escalate here if a concern is not resolved on the floor, alongside OPPEA for formal complaints.',
    },
  ],
};

export default function HogaresPage() {
  const { lang } = useLanguage();
  const [searchParams] = useSearchParams();
  const [region, setRegion] = useState(() => searchParams.get('region') || '');
  const [municipio, setMunicipio] = useState('');
  const [facilityType, setFacilityType] = useState('residential');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [visitGuideOpen, setVisitGuideOpen] = useState(false);

  const sulmeStats = costsData.hogares_sulme;
  const totalResidentialCount = sulmeStats.residential_total_count + nursingHomesData.length;

  const typeOptions = useMemo(
    () => [
      {
        value: 'residential',
        label: {
          es: `Todos los hogares residenciales (${totalResidentialCount.toLocaleString('en-US')})`,
          en: `All residential care homes (${totalResidentialCount.toLocaleString('en-US')})`,
        },
      },
      {
        value: 'medicare_snf',
        label: {
          es: `Certificados por Medicare (SNF · ${nursingHomesData.length})`,
          en: `Medicare-certified SNF (${nursingHomesData.length})`,
        },
      },
      {
        value: 'Hogar de Cuidado',
        label: {
          es: 'Hogar de Cuidado (licenciado Familia)',
          en: 'Hogar de Cuidado (Familia licensed)',
        },
      },
      {
        value: 'Hogar Sustituto',
        label: {
          es: 'Hogar Sustituto para Adultos Mayores',
          en: 'Hogar Sustituto for Older Adults',
        },
      },
      {
        value: 'diurno',
        label: {
          es: `Centros diurnos y CAMPEA (no residenciales · ${sulmeStats.day_programs_count})`,
          en: `Day centers and CAMPEA (non-residential · ${sulmeStats.day_programs_count})`,
        },
      },
    ],
    [totalResidentialCount, sulmeStats.day_programs_count]
  );

  // Merge 9 CMS Medicare-certified SNFs (shown first) + elder-care SULME licensed establishments
  const allHomes = useMemo(() => {
    const cmsTagged = nursingHomesData.map((r) => ({ ...r, _kind: 'medicare_snf', is_residential: true }));
    const sulmeTagged = hogaresSulmeData.map((r) => ({ ...r, _kind: 'sulme' }));
    return [...cmsTagged, ...sulmeTagged];
  }, []);

  const municipios = useMemo(() => {
    const base = allHomes.filter((h) => {
      if (facilityType === 'residential' && !h.is_residential) return false;
      if (facilityType === 'diurno' && h.is_residential) return false;
      if (region && h.region !== region) return false;
      return true;
    });
    return uniqueSortedMunicipios(base);
  }, [allHomes, region, facilityType]);

  const filtered = useMemo(() => {
    const q = normalizeText(query);
    return allHomes.filter((h) => {
      if (region && h.region !== region) return false;
      if (municipio && h.municipio !== municipio) return false;
      if (facilityType === 'residential' && !h.is_residential) return false;
      if (facilityType === 'medicare_snf' && h._kind !== 'medicare_snf') return false;
      if (facilityType === 'Hogar de Cuidado' && h.subtipo !== 'Hogar de Cuidado') return false;
      if (facilityType === 'Hogar Sustituto' && h.subtipo !== 'Hogar Sustituto para Adultos Mayores') return false;
      if (facilityType === 'diurno' && h.is_residential) return false;
      if (q) {
        const hay = normalizeText(`${h.name} ${h.name_en || ''} ${h.municipio} ${h.region} ${h.subtipo || ''} ${h.license_number || ''}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allHomes, region, municipio, facilityType, query]);

  const visible = filtered.slice(0, limit);
  const selectedRegionStat = region
    ? sulmeStats.regional_medians.find((r) => r.region === region)
    : null;

  const clearFilters = () => {
    setRegion('');
    setMunicipio('');
    setFacilityType('residential');
    setQuery('');
    setLimit(PAGE_SIZE);
  };
  const hasFilters = Boolean(region || municipio || facilityType !== 'residential' || query);

  const summarizeFact = (h) => {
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
    const retrieved = h.price_reference?.retrieved_on || h.verified_on;
    if (h.price_reference?.amount != null) {
      const licensePart = h.redacted_privacy && h.license_number
        ? `${lang === 'es' ? 'Lic.' : 'Lic.'} ${h.license_number} · `
        : '';
      return lang === 'es'
        ? `${licensePart}${formatUsd(h.price_reference.amount)}/mes · Tarifa reportada a la Familia · consultado ${formatIsoDate(retrieved, 'es')}`
        : `${licensePart}${formatUsd(h.price_reference.amount)}/mo · Rate reported to Dept. of Family · retrieved ${formatIsoDate(retrieved, 'en')}`;
    }
    if (h.redacted_privacy && h.license_number) {
      return lang === 'es'
        ? `Licencia Familia ${h.license_number} · Llame para precio`
        : `Dept. of Family license ${h.license_number} · Call for rate`;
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
            ? 'Para personas mayores que necesitan supervisión diaria o rehabilitación tras una hospitalización. En Puerto Rico solo 9 centros están certificados por Medicare; el resto son hogares residenciales licenciados por el Departamento de la Familia.'
            : 'For older adults who need daily supervision or post-hospital rehabilitation. Puerto Rico has only 9 Medicare-certified skilled nursing facilities; all other residential elder-care homes are licensed by the Department of the Family.'}
        </p>
      </header>

      {/* 2. Key cost line (dynamically computed from residential elder-care SULME data only) */}
      <section className="mt-6 pt-5 border-t space-y-1.5" style={{ borderColor: 'var(--sand)' }}>
        <p className="font-body text-lg sm:text-xl font-semibold text-[#0F2E30]">
          {lang === 'es'
            ? `Hogar residencial licenciado: tarifa típica ${formatUsd(sulmeStats.median_monthly)}/mes`
            : `Licensed residential care home: typical rate ${formatUsd(sulmeStats.median_monthly)}/mo`}
        </p>
        <p className="font-body text-base max-w-[68ch]" style={{ color: 'var(--muted-ink)' }}>
          {lang === 'es'
            ? `La mitad central reporta entre ${formatUsd(sulmeStats.q1_monthly)} y ${formatUsd(sulmeStats.q3_monthly)} al mes (${sulmeStats.residential_reporting_count.toLocaleString('en-US')} hogares residenciales de adultos mayores en SULME, Departamento de la Familia · consultado ${formatIsoDate(costsData.verified_on, 'es')}; tarifas auto-reportadas).`
            : `The middle half report ${formatUsd(sulmeStats.q1_monthly)} to ${formatUsd(sulmeStats.q3_monthly)} per month (${sulmeStats.residential_reporting_count.toLocaleString('en-US')} elder-care residential homes in SULME, PR Dept. of the Family · retrieved ${formatIsoDate(costsData.verified_on, 'en')}; self-reported rates).`}
        </p>
        {selectedRegionStat && (
          <p className="font-body text-base font-medium text-[#0F2E30]">
            {lang === 'es'
              ? `En la región de ${selectedRegionStat.region}: mediana reportada ${formatUsd(selectedRegionStat.median)}/mes (${selectedRegionStat.count} hogares residenciales).`
              : `In the ${selectedRegionStat.region} region: reported median ${formatUsd(selectedRegionStat.median)}/mo (${selectedRegionStat.count} residential homes).`}
          </p>
        )}
      </section>

      {/* Editorial chart: Regional medians computed directly from residential elder-care SULME */}
      <RegionalHogarChart data={sulmeStats} />

      {/* Plain-text visit checklist & who's who behind one tap (no icons) */}
      <section className="mt-6 border-t border-b py-4" style={{ borderColor: 'var(--sand)' }}>
        <button
          type="button"
          onClick={() => setVisitGuideOpen((v) => !v)}
          aria-expanded={visitGuideOpen}
          className="min-h-[44px] w-full flex items-center justify-between gap-4 text-left font-body text-lg font-semibold text-[#0F2E30] hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30] rounded-lg"
        >
          <span>
            {lang === 'es'
              ? 'Qué preguntar en su visita y quién es quién en un hogar'
              : 'What to ask on your visit and who’s who in a care home'}
          </span>
          <span className="text-base font-medium underline underline-offset-4 shrink-0">
            {visitGuideOpen
              ? (lang === 'es' ? 'Ocultar' : 'Hide')
              : (lang === 'es' ? 'Leer guía' : 'Read guide')}
          </span>
        </button>

        {visitGuideOpen && (
          <div
            className="mt-4 p-5 sm:p-6 rounded-2xl space-y-6 font-body text-base leading-relaxed text-[#0F2E30]"
            style={{ backgroundColor: 'var(--sand)' }}
          >
            <div className="space-y-2.5 max-w-[68ch]">
              <h2 className="font-display text-xl font-medium text-[#0F2E30]">
                {lang === 'es' ? 'Qué preguntar en su visita' : 'What to ask on your visit'}
              </h2>
              <ul className="list-disc pl-5 space-y-2">
                {VISIT_QUESTIONS[lang].map((q, idx) => (
                  <li key={idx}>{q}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-3 pt-4 border-t border-[#0F2E30]/15 max-w-[68ch]">
              <h2 className="font-display text-xl font-medium text-[#0F2E30]">
                {lang === 'es' ? 'Quién es quién en el personal' : 'Who’s who on the care team'}
              </h2>
              <dl className="space-y-3.5">
                {WHOS_WHO[lang].map((entry) => (
                  <div key={entry.role} className="space-y-0.5">
                    <dt className="font-semibold text-[#0F2E30]">{entry.role}</dt>
                    <dd style={{ color: 'var(--muted-ink)' }}>{entry.who}</dd>
                    <dd className="text-sm font-medium text-[#0F2E30]">{entry.ask}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        )}
      </section>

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
              {typeOptions.map((opt) => (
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
              ? `Mostrando ${visible.length} de ${filtered.length.toLocaleString('en-US')} ${facilityType === 'diurno' ? 'centros diurnos y CAMPEA' : 'hogares residenciales'}`
              : `Showing ${visible.length} of ${filtered.length.toLocaleString('en-US')} ${facilityType === 'diurno' ? 'day centers and CAMPEA' : 'residential homes'}`}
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
              {lang === 'es' ? 'Ver hogares residenciales' : 'Show residential homes'}
            </button>
          </div>
        ) : (
          visible.map((h) => {
            const displayName = lang === 'en' ? (h.name_en || h.name) : h.name;
            const phoneDisplay = h.phone
              ? h.phone
              : h.contact_via_familia
                ? (lang === 'es' ? 'Llame a la Familia para contacto' : 'Call Dept. of Family for contact')
                : null;
            const retrieved = h.price_reference?.retrieved_on || h.verified_on;

            return (
              <CareListingRow
                key={h.id}
                name={displayName}
                municipio={h.redacted_privacy ? '' : h.municipio}
                keyFact={summarizeFact(h)}
                keyFactTone={h._kind === 'medicare_snf' ? 'accent' : 'default'}
                phone={phoneDisplay}
                phoneHref={h.phone ? h.phone_href : null}
              >
                {h.redacted_privacy ? (
                  <p>
                    <strong>{lang === 'es' ? 'Municipio: ' : 'Municipality: '}</strong>
                    {h.municipio} ({lang === 'es' ? 'dirección residencial no publicada por privacidad' : 'residential street address omitted for privacy'})
                  </p>
                ) : h.address ? (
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
                ) : null}

                {h.contact_via_familia && (
                  <p>
                    <strong>{lang === 'es' ? 'Contacto: ' : 'Contact: '}</strong>
                    {lang === 'es'
                      ? 'Llame a la Familia para contacto. No publicamos teléfonos personales de personas de contacto.'
                      : 'Call the PR Department of the Family for contact details. We do not publish personal contact-person phone numbers.'}
                  </p>
                )}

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
                    {formatUsd(h.price_reference.amount)}/{lang === 'es' ? 'mes' : 'mo'} (
                    {lang === 'es'
                      ? `Tarifa reportada a la Familia · consultado ${formatIsoDate(retrieved, 'es')}; confirme directamente al llamar`
                      : `Rate reported to Dept. of Family · retrieved ${formatIsoDate(retrieved, 'en')}; confirm directly when calling`}
                    ).
                  </p>
                ) : (
                  <p>
                    <strong>{lang === 'es' ? 'Precio: ' : 'Rate: '}</strong>
                    {h._kind === 'medicare_snf'
                      ? (lang === 'es'
                        ? (h.price_reference?.label_es || 'Llame para precio.')
                        : (h.price_reference?.label_en || 'Call for rate.'))
                      : (lang === 'es'
                        ? 'Sin tarifa reportada en SULME; llame para precio.'
                        : 'No rate reported in SULME; call for rate.')}
                  </p>
                )}

                <p className="text-sm pt-2 border-t border-[#0F2E30]/15" style={{ color: 'var(--muted-ink)' }}>
                  {lang === 'es' ? 'Fuente: ' : 'Source: '}
                  <a href={h.source_url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                    {h.source}
                  </a>
                  {' · '}
                  {lang === 'es'
                    ? `Consultado: ${formatIsoDate(h.verified_on, 'es')}`
                    : `Retrieved: ${formatIsoDate(h.verified_on, 'en')}`}
                </p>
              </CareListingRow>
            );
          })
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
            es: 'Tarifas SULME: cada hogar reporta su tarifa mensual al Departamento de la Familia al tramitar o renovar su licencia. Mostramos la fecha en que consultamos el registro público; confirme siempre la tarifa vigente y lo que incluye directamente con el hogar. La mediana y la gráfica incluyen únicamente hogares residenciales de adultos mayores (excluyen centros diurnos/CAMPEA y hogares de discapacidad).',
            en: 'SULME rates: each home self-reports its monthly rate to the PR Department of the Family during licensing. We show the date we retrieved the public registry; always confirm current rates and inclusions directly with the home. The median and regional chart include elder-care residential homes only (excluding day centers/CAMPEA and disability homes).',
          },
          {
            es: 'Medicare tradicional cubre rehabilitación de corto plazo en los 9 centros certificados por Medicare cuando se cumplen requisitos médicos, pero no cubre cuidado residencial de largo plazo en hogares no certificados.',
            en: 'Traditional Medicare covers eligible short-term rehab in the 9 Medicare-certified skilled nursing facilities, not long-term custodial care in uncertified residential homes.',
          },
          {
            es: 'Privacidad: nunca publicamos nombres de personas de contacto, correos personales ni teléfonos que pertenezcan a la persona de contacto registrada en SULME. Para Hogares Sustitutos y registros a nombre de personas naturales, mostramos únicamente "Hogar Sustituto licenciado", su municipio y su número de licencia, sin nombre personal ni dirección residencial.',
            en: 'Privacy: we never publish contact-person names, personal emails, or phone numbers belonging to the SULME contact person. For Hogar Sustituto homes and individual-named records, we show only "Licensed Hogar Sustituto", municipality, and license number, with no personal name or home address.',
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
