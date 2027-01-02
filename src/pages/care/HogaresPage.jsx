import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import CareLayout from '../../components/care/CareLayout';
import CareFacilityCard from '../../components/care/CareFacilityCard';
import CareListingRow from '../../components/care/CareListingRow';
import CareDetailsExpander from '../../components/care/CareDetailsExpander';
import CareCoordinationLine from '../../components/care/CareCoordinationLine';
import PuertoRicoMap from '../../components/care/PuertoRicoMap';
import { RegionalHogarChart } from '../../components/care/EditorialCharts';
import nursingHomesData from '../../data/care/nursing-homes.json';
import costsData from '../../data/care/costs.json';
import {
  PR_REGIONS,
  formatIsoDate,
  formatUsd,
  getMacroRegionById,
  getSubRegionsForParam,
  isTenRegion,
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

function MedicareSnfCard({ h, lang }) {
  const badges = [{ label: 'Medicare', variant: 'solid' }];
  if (h.overall_rating != null) {
    badges.push({
      label: `CMS ${h.overall_rating}/5`,
      variant: 'sand',
    });
  }
  if (h.certified_beds != null) {
    badges.push({
      label: `${h.certified_beds} ${lang === 'es' ? 'camas' : 'beds'}`,
      variant: 'outline',
    });
  }

  const summary = h.price_confirmed
    ? h.price_confirmed
    : (lang === 'es' ? 'Llame para precio' : 'Call for rate');

  const mapUrl = h.address ? mapsSearchUrl(`${h.name}, ${h.address}`) : null;

  return (
    <CareFacilityCard
      name={h.name}
      municipio={h.municipio}
      badges={badges}
      summary={summary}
      phone={h.phone}
      phoneHref={h.phone_href}
      mapUrl={mapUrl}
    >
      <p>
        <strong>{lang === 'es' ? 'Dirección: ' : 'Address: '}</strong>
        {h.address}
      </p>
      <p>
        <strong>{lang === 'es' ? 'Certificación: ' : 'Certification: '}</strong>
        {lang === 'es'
          ? `Centro de enfermería especializada certificado por Medicare (CCN ${h.ccn})`
          : `Medicare-certified Skilled Nursing Facility (CCN ${h.ccn})`}
      </p>
      <p>
        <strong>{lang === 'es' ? 'Camas certificadas: ' : 'Certified beds: '}</strong>
        {h.certified_beds ?? 'N/D'}
      </p>
      {h.last_inspection_date && (
        <p>
          <strong>{lang === 'es' ? 'Última inspección: ' : 'Last survey: '}</strong>
          {formatIsoDate(h.last_inspection_date, lang)}
        </p>
      )}
      <p>
        <strong>{lang === 'es' ? 'Precio: ' : 'Rate: '}</strong>
        {h.price_confirmed
          ? `${h.price_confirmed}${h.price_confirmed_on ? ` (${formatIsoDate(h.price_confirmed_on, lang)})` : ''}${h.price_notes ? `: ${h.price_notes}` : ''}`
          : (lang === 'es' ? h.price_reference?.label_es : h.price_reference?.label_en)}
      </p>
      <p className="text-base pt-2 border-t border-[#0F2E30]/15" style={{ color: 'var(--muted-ink)' }}>
        {lang === 'es' ? 'Fuente: ' : 'Source: '}
        <a href={h.source_url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
          {h.source}
        </a>
        {h.verified_on
          ? (lang === 'es'
            ? ` — Consultado: ${formatIsoDate(h.verified_on, 'es')}`
            : ` — Retrieved: ${formatIsoDate(h.verified_on, 'en')}`)
          : ''}
      </p>
    </CareFacilityCard>
  );
}

function getShortSubtipo(subtipo, lang) {
  if (!subtipo) return '';
  if (subtipo === 'Hogar Sustituto para Adultos Mayores') {
    return 'Hogar Sustituto';
  }
  if (subtipo === 'Hogar de Cuidado') {
    return 'Hogar de Cuidado';
  }
  return lang === 'es' ? 'Centro diurno / CAMPEA' : 'Day center / CAMPEA';
}

export default function HogaresPage() {
  const { lang } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawRegionParam = searchParams.get('region') || '';
  const activeSubRegions = useMemo(() => getSubRegionsForParam(rawRegionParam), [rawRegionParam]);
  const singleRegion = isTenRegion(rawRegionParam) ? rawRegionParam : '';
  const activeMacroObj = !singleRegion && rawRegionParam ? getMacroRegionById(rawRegionParam) : null;

  const [municipio, setMunicipio] = useState('');
  const [facilityType, setFacilityType] = useState('residential');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [visitGuideOpen, setVisitGuideOpen] = useState(false);
  const [sulmeHomes, setSulmeHomes] = useState([]);
  const [sulmeLoaded, setSulmeLoaded] = useState(false);

  const handleSelectRegion = (nextRegion) => {
    const next = new URLSearchParams(searchParams);
    if (nextRegion) next.set('region', nextRegion);
    else next.delete('region');
    setSearchParams(next, { replace: true });
    setMunicipio('');
    setLimit(PAGE_SIZE);
  };

  useEffect(() => {
    let active = true;
    import('../../data/care/hogares-sulme.json').then((mod) => {
      if (!active) return;
      setSulmeHomes(mod.default || []);
      setSulmeLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const sulmeStats = costsData.hogares_sulme;

  const typeCounts = useMemo(() => {
    if (!sulmeLoaded) return null;
    let residential = 0;
    let hogarDeCuidado = 0;
    let hogarSustituto = 0;
    let diurno = 0;
    for (const h of sulmeHomes) {
      if (h.is_residential) residential += 1;
      else diurno += 1;
      if (h.subtipo === 'Hogar de Cuidado') hogarDeCuidado += 1;
      else if (h.subtipo === 'Hogar Sustituto para Adultos Mayores') hogarSustituto += 1;
    }
    return { residential, hogarDeCuidado, hogarSustituto, diurno };
  }, [sulmeHomes, sulmeLoaded]);

  const typeOptions = useMemo(() => {
    const withCount = (label, count) =>
      count != null ? `${label} (${count.toLocaleString('es-PR')})` : label;

    return [
      {
        value: 'residential',
        label: {
          es: withCount('Hogares residenciales', typeCounts?.residential),
          en: withCount('Residential homes', typeCounts?.residential),
        },
      },
      {
        value: 'Hogar de Cuidado',
        label: {
          es: withCount('Hogar de Cuidado', typeCounts?.hogarDeCuidado),
          en: withCount('Hogar de Cuidado', typeCounts?.hogarDeCuidado),
        },
      },
      {
        value: 'Hogar Sustituto',
        label: {
          es: withCount('Hogar Sustituto', typeCounts?.hogarSustituto),
          en: withCount('Hogar Sustituto', typeCounts?.hogarSustituto),
        },
      },
      {
        value: 'diurno',
        label: {
          es: withCount('Diurnos y CAMPEA', typeCounts?.diurno),
          en: withCount('Day & CAMPEA', typeCounts?.diurno),
        },
      },
    ];
  }, [typeCounts]);

  const filteredSnfs = useMemo(() => {
    if (activeSubRegions.length === 0) return nursingHomesData;
    return nursingHomesData.filter((h) => activeSubRegions.includes(h.region));
  }, [activeSubRegions]);

  const municipios = useMemo(() => {
    const base = sulmeHomes.filter((h) => {
      if (facilityType === 'residential' && !h.is_residential) return false;
      if (facilityType === 'diurno' && h.is_residential) return false;
      if (activeSubRegions.length > 0 && !activeSubRegions.includes(h.region)) return false;
      return true;
    });
    return uniqueSortedMunicipios(base);
  }, [sulmeHomes, activeSubRegions, facilityType]);

  const filteredSulme = useMemo(() => {
    const q = normalizeText(query);
    return sulmeHomes.filter((h) => {
      if (activeSubRegions.length > 0 && !activeSubRegions.includes(h.region)) return false;
      if (municipio && h.municipio !== municipio) return false;
      if (facilityType === 'residential' && !h.is_residential) return false;
      if (facilityType === 'Hogar de Cuidado' && h.subtipo !== 'Hogar de Cuidado') return false;
      if (facilityType === 'Hogar Sustituto' && h.subtipo !== 'Hogar Sustituto para Adultos Mayores') return false;
      if (facilityType === 'diurno' && h.is_residential) return false;
      if (q) {
        const hay = normalizeText(`${h.name} ${h.name_en || ''} ${h.municipio} ${h.region} ${h.subtipo || ''} ${h.license_number || ''}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sulmeHomes, activeSubRegions, municipio, facilityType, query]);

  const visibleSulme = filteredSulme.slice(0, limit);

  const clearFilters = () => {
    handleSelectRegion('');
    setMunicipio('');
    setFacilityType('residential');
    setQuery('');
    setLimit(PAGE_SIZE);
  };
  const hasFilters = Boolean(rawRegionParam || municipio || facilityType !== 'residential' || query);

  const snfHeadingSuffix = singleRegion
    ? (lang === 'es' ? ` en ${singleRegion}` : ` in ${singleRegion}`)
    : activeMacroObj
      ? (lang === 'es' ? ` en ${activeMacroObj.label.es}` : ` in ${activeMacroObj.label.en}`)
      : (lang === 'es' ? ' en todo PR' : ' across PR');

  const buildRowChips = (h) => {
    const chips = [];
    if (h.redacted_privacy) {
      if (h.license_number) {
        chips.push({ label: `Lic. ${h.license_number}`, variant: 'outline' });
      }
    } else {
      const shortType = getShortSubtipo(h.subtipo, lang);
      if (shortType) chips.push({ label: shortType, variant: 'sand' });
    }
    if (h.price_confirmed) {
      chips.push({ label: h.price_confirmed, variant: 'solid' });
    } else if (h.price_reference?.amount != null) {
      chips.push({
        label: `${formatUsd(h.price_reference.amount)}/${lang === 'es' ? 'mes' : 'mo'}`,
        variant: 'solid',
      });
    } else {
      chips.push({
        label: lang === 'es' ? 'Llame para precio' : 'Call for rate',
        variant: 'outline',
      });
    }
    if (!h.redacted_privacy && h.capacity != null) {
      chips.push({
        label: `${h.capacity} ${lang === 'es' ? 'plazas' : 'beds'}`,
        variant: 'outline',
      });
    }
    return chips.slice(0, 3);
  };

  const buildRowFact = (h) => {
    const retrieved = h.price_reference?.retrieved_on || h.verified_on;
    if (h.price_confirmed) {
      return lang === 'es'
        ? `Precio confirmado ${formatIsoDate(h.price_confirmed_on, 'es')}`
        : `Confirmed rate ${formatIsoDate(h.price_confirmed_on, 'en')}`;
    }
    if (h.price_reference?.amount != null) {
      return lang === 'es'
        ? `Tarifa reportada a la Familia (consultado ${formatIsoDate(retrieved, 'es')})`
        : `Rate reported to Dept. of Family (retrieved ${formatIsoDate(retrieved, 'en')})`;
    }
    return '';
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
            ? 'En Puerto Rico solo 9 centros están certificados por Medicare para rehabilitación; el resto son hogares residenciales licenciados por el Departamento de la Familia.'
            : 'Puerto Rico has only 9 Medicare-certified skilled nursing facilities for rehab; all other residential elder-care homes are licensed by the Department of the Family.'}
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

      {/* 2. 9 CMS Medicare-certified nursing homes as equal-height cards */}
      <section aria-label={lang === 'es' ? 'Centros certificados por Medicare' : 'Medicare-certified nursing homes'} className="mt-7 pt-6 border-t space-y-4" style={{ borderColor: 'var(--sand)' }}>
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-medium text-[#0F2E30]">
            {lang === 'es'
              ? `Centros certificados por Medicare (${filteredSnfs.length}${snfHeadingSuffix})`
              : `Medicare-certified nursing homes (${filteredSnfs.length}${snfHeadingSuffix})`}
          </h2>
          <p className="font-body text-lg leading-snug max-w-[68ch]" style={{ color: 'var(--muted-ink)' }}>
            {lang === 'es'
              ? 'Medicare tradicional cubre rehabilitación de corto plazo si cualifica; no cubre cuidado residencial de largo plazo.'
              : 'Original Medicare covers eligible short-term rehab; it does not cover long-term custodial care.'}
          </p>
        </div>

        {filteredSnfs.length === 0 ? (
          <p className="font-body text-base" style={{ color: 'var(--muted-ink)' }}>
            {lang === 'es'
              ? 'No hay centros certificados por Medicare en la región seleccionada.'
              : 'No Medicare-certified nursing homes are located in the selected region.'}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
            {filteredSnfs.map((h) => (
              <MedicareSnfCard key={h.id} h={h} lang={lang} />
            ))}
          </div>
        )}
      </section>

      {/* 3. Real TIGER/Line Choropleth Map + upgraded Regional Median Chart (no duplicate prose!) */}
      <section className="mt-10 pt-6 border-t space-y-5" style={{ borderColor: 'var(--sand)' }}>
        <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#0F2E30]">
          {lang === 'es'
            ? `Hogares licenciados por la Familia (${sulmeStats.residential_total_count.toLocaleString('en-US')} residenciales)`
            : `Department of the Family licensed homes (${sulmeStats.residential_total_count.toLocaleString('en-US')} residential)`}
        </h2>

        <PuertoRicoMap
          mode="hogares"
          regionalMedians={sulmeStats.regional_medians}
          selectedRegion={singleRegion}
          selectedRegions={activeSubRegions}
          onSelectRegion={handleSelectRegion}
          verifiedDate={costsData.verified_on}
        />

        <RegionalHogarChart
          data={sulmeStats}
          verifiedOn={costsData.verified_on}
          selectedRegions={activeSubRegions}
          onSelectRegion={(clicked) => handleSelectRegion(singleRegion === clicked ? '' : clicked)}
        />
      </section>

      {/* Plain-text visit checklist & who's who behind one tap (no icons) */}
      <section className="mt-6 border-t border-b py-4" style={{ borderColor: 'var(--sand)' }}>
        <button
          type="button"
          onClick={() => setVisitGuideOpen((v) => !v)}
          aria-expanded={visitGuideOpen}
          className="min-h-[44px] w-full flex items-center justify-between gap-4 text-left font-body text-lg font-semibold text-[#0F2E30] hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30] rounded-full"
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
            className="mt-4 p-5 sm:p-6 rounded-[28px] space-y-6 font-body text-base leading-relaxed text-[#0F2E30]"
            style={{ backgroundColor: 'var(--sand)' }}
          >
            <div className="space-y-2.5 max-w-[68ch]">
              <h3 className="font-display text-xl font-medium text-[#0F2E30]">
                {lang === 'es' ? 'Qué preguntar en su visita' : 'What to ask on your visit'}
              </h3>
              <ul className="list-disc pl-5 space-y-2">
                {VISIT_QUESTIONS[lang].map((q, idx) => (
                  <li key={idx}>{q}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-3 pt-4 border-t border-[#0F2E30]/15 max-w-[68ch]">
              <h3 className="font-display text-xl font-medium text-[#0F2E30]">
                {lang === 'es' ? 'Quién es quién en el personal' : 'Who’s who on the care team'}
              </h3>
              <dl className="space-y-3.5">
                {WHOS_WHO[lang].map((entry) => (
                  <div key={entry.role} className="space-y-0.5">
                    <dt className="font-semibold text-[#0F2E30]">{entry.role}</dt>
                    <dd style={{ color: 'var(--muted-ink)' }}>{entry.who}</dd>
                    <dd className="text-base font-medium text-[#0F2E30]">{entry.ask}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        )}
      </section>

      {/* 4. Thumb-friendly filters for the 1,015+ SULME list */}
      <section aria-label={lang === 'es' ? 'Filtros de hogares licenciados' : 'Licensed care home filters'} className="mt-6 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.45fr_1fr_1.15fr_1fr] gap-3">
          <div>
            <label htmlFor="hogar-type" className="block font-body text-base font-medium mb-1" style={{ color: 'var(--muted-ink)' }}>
              {lang === 'es' ? 'Tipo de centro' : 'Facility type'}
            </label>
            <select
              id="hogar-type"
              value={facilityType}
              onChange={(e) => {
                setFacilityType(e.target.value);
                setLimit(PAGE_SIZE);
              }}
              className="min-h-[44px] w-full px-4 py-2 rounded-2xl font-body text-base text-[#0F2E30] border border-[#0F2E30]/35 focus:outline-none focus:border-[#0F2E30]"
              style={{ backgroundColor: 'var(--paper)' }}
            >
              {typeOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label[lang]}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="hogar-region" className="block font-body text-base font-medium mb-1" style={{ color: 'var(--muted-ink)' }}>
              {lang === 'es' ? 'Región' : 'Region'}
            </label>
            <select
              id="hogar-region"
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
            <label htmlFor="hogar-muni" className="block font-body text-base font-medium mb-1" style={{ color: 'var(--muted-ink)' }}>
              {lang === 'es' ? 'Municipio' : 'Municipality'}
            </label>
            <select
              id="hogar-muni"
              value={municipio}
              onChange={(e) => {
                setMunicipio(e.target.value);
                setLimit(PAGE_SIZE);
              }}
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
            <label htmlFor="hogar-search" className="block font-body text-base font-medium mb-1" style={{ color: 'var(--muted-ink)' }}>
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
              className="min-h-[44px] w-full px-4 py-2 rounded-2xl font-body text-base text-[#0F2E30] placeholder:text-[#354A46]/70 border border-[#0F2E30]/35 focus:outline-none focus:border-[#0F2E30]"
              style={{ backgroundColor: 'var(--paper)' }}
            />
          </div>
        </div>

        {(sulmeLoaded || hasFilters) && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 font-body text-base" style={{ color: 'var(--muted-ink)' }}>
            {sulmeLoaded && (
              <p>
                {lang === 'es'
                  ? `Mostrando ${visibleSulme.length.toLocaleString('es-PR')} de ${filteredSulme.length.toLocaleString('es-PR')} ${facilityType === 'diurno' ? 'centros diurnos y CAMPEA' : 'hogares residenciales licenciados'}`
                  : `Showing ${visibleSulme.length.toLocaleString('en-US')} of ${filteredSulme.length.toLocaleString('en-US')} ${facilityType === 'diurno' ? 'day centers and CAMPEA' : 'licensed residential homes'}`}
              </p>
            )}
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
        )}
      </section>

      {/* 5. SULME Listings (lazy-loaded rows with search; zero addresses/maps/private phones on redacted rows) */}
      <section aria-label={lang === 'es' ? 'Listado de hogares licenciados' : 'Licensed care homes list'} className="mt-2 border-t" style={{ borderColor: 'var(--sand)' }}>
        {!sulmeLoaded ? (
          <p className="py-8 font-body text-base" style={{ color: 'var(--muted-ink)' }}>
            {lang === 'es' ? 'Cargando listado de hogares licenciados…' : 'Loading licensed care homes…'}
          </p>
        ) : visibleSulme.length === 0 ? (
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
          visibleSulme.map((h) => {
            const displayName = lang === 'en' ? (h.name_en || h.name) : h.name;
            const phoneDisplay = h.phone
              ? h.phone
              : h.contact_via_familia
                ? (lang === 'es' ? 'Llame a la Familia para contacto' : 'Call Dept. of Family for contact')
                : null;
            const retrieved = h.price_reference?.retrieved_on || h.verified_on;
            // Strictly omit map URL for privacy-redacted records!
            const rowMapUrl = !h.redacted_privacy && h.address
              ? mapsSearchUrl(`${h.name}, ${h.address}`)
              : null;

            return (
              <CareListingRow
                key={h.id}
                name={displayName}
                municipio={h.redacted_privacy ? '' : h.municipio}
                chips={buildRowChips(h)}
                keyFact={buildRowFact(h)}
                phone={phoneDisplay}
                phoneHref={h.phone ? h.phone_href : null}
                mapUrl={rowMapUrl}
              >
                {h.redacted_privacy ? (
                  <p>
                    <strong>{lang === 'es' ? 'Municipio: ' : 'Municipality: '}</strong>
                    {h.municipio} ({lang === 'es' ? 'dirección residencial y teléfono particular no publicados por privacidad' : 'residential street address and private phone omitted for privacy'})
                  </p>
                ) : h.address ? (
                  <p>
                    <strong>{lang === 'es' ? 'Dirección: ' : 'Address: '}</strong>
                    {h.address}
                  </p>
                ) : null}

                {h.contact_via_familia && (
                  <p>
                    <strong>{lang === 'es' ? 'Contacto: ' : 'Contact: '}</strong>
                    {lang === 'es'
                      ? 'Llame a la Familia para contacto. No publicamos teléfonos personales ni teléfonos de residencias privadas.'
                      : 'Call the PR Department of the Family for contact details. We do not publish personal contact phones or private home numbers.'}
                  </p>
                )}

                <p>
                  <strong>{lang === 'es' ? 'Modalidad: ' : 'License type: '}</strong>
                  {h.subtipo}
                  {h.capacity != null ? ` (${lang === 'es' ? 'capacidad' : 'capacity'}: ${h.capacity})` : ''}
                </p>
                <p>
                  <strong>{lang === 'es' ? 'Licencia Familia: ' : 'Dept. of Family license: '}</strong>
                  {h.license_number || 'N/D'}
                  {h.license_expires ? ` (${lang === 'es' ? 'vence' : 'expires'} ${formatIsoDate(h.license_expires, lang)})` : ''}
                </p>
                {(h.compliance || h.status) && (
                  <p>
                    <strong>{lang === 'es' ? 'Estado y cumplimiento: ' : 'Status & compliance: '}</strong>
                    {[h.compliance, h.status].filter(Boolean).join(' — ')}
                  </p>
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
                      ? `Tarifa reportada a la Familia, consultado ${formatIsoDate(retrieved, 'es')}; confirme directamente al llamar`
                      : `Rate reported to Dept. of Family, retrieved ${formatIsoDate(retrieved, 'en')}; confirm directly when calling`}
                    ).
                  </p>
                ) : (
                  <p>
                    <strong>{lang === 'es' ? 'Precio: ' : 'Rate: '}</strong>
                    {lang === 'es'
                      ? 'Sin tarifa reportada en SULME; llame para precio.'
                      : 'No rate reported in SULME; call for rate.'}
                  </p>
                )}

                <p className="text-base pt-2 border-t border-[#0F2E30]/15" style={{ color: 'var(--muted-ink)' }}>
                  {lang === 'es' ? 'Fuente: ' : 'Source: '}
                  <a href={h.source_url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                    {h.source}
                  </a>
                  {h.verified_on
                    ? (lang === 'es'
                      ? ` — Consultado: ${formatIsoDate(h.verified_on, 'es')}`
                      : ` — Retrieved: ${formatIsoDate(h.verified_on, 'en')}`)
                    : ''}
                </p>
              </CareListingRow>
            );
          })
        )}

        {filteredSulme.length > visibleSulme.length && (
          <div className="pt-6">
            <button
              type="button"
              onClick={() => setLimit((n) => n + PAGE_SIZE)}
              className="min-h-[44px] px-6 py-2.5 rounded-full font-body font-semibold text-base border-2 border-[#0F2E30] text-[#0F2E30] hover:bg-[#0F2E30] hover:text-[#F4EFE6] transition"
            >
              {lang === 'es'
                ? `Mostrar ${Math.min(PAGE_SIZE, filteredSulme.length - visibleSulme.length)} más (${filteredSulme.length - visibleSulme.length} restantes)`
                : `Show ${Math.min(PAGE_SIZE, filteredSulme.length - visibleSulme.length)} more (${filteredSulme.length - visibleSulme.length} remaining)`}
            </button>
          </div>
        )}
      </section>

      {/* 6. Single Ver detalles y fuentes expander */}
      <CareDetailsExpander
        summary={{ es: 'Ver detalles y fuentes', en: 'View details and sources' }}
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
            es: 'Privacidad: nunca publicamos nombres de personas de contacto, correos personales ni teléfonos que pertenezcan a la persona de contacto registrada en SULME. Los comercios licenciados aparecen tal como figuran en el mapa público; para Hogares Sustitutos y registros a nombre de personas naturales (incluidos CAMPEA y centros diurnos), mostramos únicamente su tipo licenciado, municipio y número de licencia, sin dirección residencial ni teléfono particular.',
            en: 'Privacy: we never publish contact-person names, personal emails, or contact-person phone numbers from SULME. Licensed businesses appear as listed on the state public map; for Hogar Sustituto homes and individual-named records (including CAMPEA and day centers), we show only the licensed type, municipality, and license number, with no home address or private phone.',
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

      {/* 7. One honest coordination line */}
      <CareCoordinationLine
        text={{
          es: 'Al mudar a un familiar a un hogar, las recetas suelen pasar por médicos nuevos, farmacias del centro y personal rotativo, donde es fácil que queden medicamentos duplicados o dosis desactualizadas. Si busca supervisión farmacéutica independiente para esa transición, vea nuestros servicios o agende una consulta gratuita.',
          en: 'When a parent moves into a care home, prescriptions pass between new doctors, facility pharmacies, and rotating staff, making duplicates or outdated doses easy to miss. If you want independent pharmacist oversight for that transition, review our services or book a free consult.',
        }}
      />
    </CareLayout>
  );
}
