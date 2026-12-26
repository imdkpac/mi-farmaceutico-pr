import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CaretRight } from '@phosphor-icons/react';
import { useLanguage } from '../../context/LanguageContext';
import { formatIsoDate, formatUsd } from '../../utils/careFormat';

/**
 * Hub (/cuido) coverage-model comparison:
 * Three distinct side-by-side cards (Free if eligible vs. Monthly 24/7 vs. Hourly)
 * so 4 hrs/day never looks visually equivalent to 24/7 residential care.
 */
export function CoverageModelCards({ costsData, region = '' }) {
  const { lang } = useLanguage();
  const sulme = costsData?.hogares_sulme;
  const hc = costsData?.home_care;
  if (!sulme || !hc) return null;

  const qs = region ? `?region=${encodeURIComponent(region)}` : '';

  const cards = [
    {
      id: 'medicare',
      model: { es: 'Gratis si cualifica', en: 'Free if eligible' },
      figure: '$0',
      unit: { es: 'Medicare Original', en: 'Original Medicare' },
      title: { es: 'Enfermería en el hogar', en: 'Home nursing' },
      body: {
        es: 'Visitas clínicas intermitentes con orden médica y paciente confinado al hogar. Advantage o Plan Vital: según su plan.',
        en: 'Intermittent clinical visits with a doctor order for homebound patients. Advantage or Plan Vital: per your plan.',
      },
      cta: { es: 'Ver agencias', en: 'View agencies' },
      to: `/cuido/enfermeria${qs}`,
    },
    {
      id: 'hogar',
      model: { es: 'Tarifa mensual 24/7', en: 'Monthly 24/7 rate' },
      figure: `${formatUsd(sulme.median_monthly)}`,
      unit: { es: 'al mes (mediana)', en: 'per month (median)' },
      title: { es: 'Hogar residencial licenciado', en: 'Licensed care home' },
      body: {
        es: `Mitad central: ${formatUsd(sulme.q1_monthly)}–${formatUsd(sulme.q3_monthly)}/mes en ${sulme.residential_reporting_count.toLocaleString('en-US')} hogares. Incluye vivienda y cuidado todo el día.`,
        en: `Middle half: ${formatUsd(sulme.q1_monthly)}–${formatUsd(sulme.q3_monthly)}/mo across ${sulme.residential_reporting_count.toLocaleString('en-US')} homes. Includes housing and round-the-clock care.`,
      },
      cta: { es: 'Ver hogares', en: 'View care homes' },
      to: `/cuido/hogares${qs}`,
    },
    {
      id: 'hourly',
      model: { es: 'Por hora', en: 'Hourly rate' },
      figure: `$${hc.care_com_hourly_min}–$${hc.care_com_hourly_max}`,
      unit: { es: 'por hora (Care.com PR)', en: 'per hour (Care.com PR)' },
      title: { es: 'Cuidador en el hogar', en: 'Home caregiver' },
      body: {
        es: `Ayuda diaria no médica pagada por turno. El costo mensual depende de cuántas horas cubra al día. Salario mediano BLS: $${hc.bls_worker_median_hourly.toFixed(2)}/hr.`,
        en: `Non-medical daily help paid by the shift. Monthly total depends on daily hours covered. BLS median wage: $${hc.bls_worker_median_hourly.toFixed(2)}/hr.`,
      },
      cta: { es: 'Calcular por horas', en: 'Estimate by hours' },
      to: `/cuido/en-el-hogar${qs}`,
    },
  ];

  return (
    <section aria-labelledby="coverage-models-heading" className="my-10 space-y-5">
      <header className="space-y-1 max-w-[68ch]">
        <h2 id="coverage-models-heading" className="font-display text-2xl sm:text-3xl font-medium leading-tight text-[#0F2E30]">
          {lang === 'es'
            ? 'Tres modelos de pago distintos en Puerto Rico'
            : 'Three distinct payment models in Puerto Rico'}
        </h2>
        <p className="font-body text-lg leading-snug" style={{ color: 'var(--muted-ink)' }}>
          {lang === 'es'
            ? 'Cada opción cubre horas y servicios distintos; compárelas según lo que necesita su familiar.'
            : 'Each option covers different hours and services; compare them by what your loved one needs.'}
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
        {cards.map((card) => (
          <article
            key={card.id}
            className="h-full flex flex-col p-6 rounded-[28px]"
            style={{ backgroundColor: 'var(--sand)', color: 'var(--pine)' }}
          >
            <p className="font-body text-base font-semibold" style={{ color: 'var(--muted-ink)' }}>
              {card.model[lang]}
            </p>
            <p className="mt-3 font-display text-4xl font-medium leading-none text-[#0F2E30] tabular-nums">
              {card.figure}
            </p>
            <p className="mt-1 font-body text-base" style={{ color: 'var(--muted-ink)' }}>
              {card.unit[lang]}
            </p>
            <h3 className="mt-5 font-display text-2xl font-medium leading-snug text-[#0F2E30]">
              {card.title[lang]}
            </h3>
            <p className="mt-2 mb-5 font-body text-base leading-relaxed text-[#0F2E30]">
              {card.body[lang]}
            </p>
            <div className="mt-auto pt-3 border-t border-[#0F2E30]/15">
              <Link
                to={card.to}
                className="min-h-[44px] inline-flex items-center gap-1.5 font-body text-base font-semibold text-[#0F2E30] hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30] rounded-full"
              >
                <span>{card.cta[lang]}</span>
                <CaretRight size={18} weight="regular" aria-hidden="true" />
              </Link>
            </div>
          </article>
        ))}
      </div>

      <p className="font-body text-base" style={{ color: 'var(--muted-ink)' }}>
        {lang === 'es'
          ? `Fuentes: Medicare.gov (${costsData.home_health?.year || 2026}), Departamento de la Familia (SULME ${sulme.year}, tarifas auto-reportadas), Care.com PR (${hc.care_com_year}, no oficial) y BLS OEWS (mayo ${hc.bls_year}, SOC ${hc.bls_soc})${costsData.verified_on ? ` — Consultado: ${formatIsoDate(costsData.verified_on, 'es')}` : ''}.`
          : `Sources: Medicare.gov (${costsData.home_health?.year || 2026}), PR Dept. of the Family (SULME ${sulme.year}, self-reported rates), Care.com PR (${hc.care_com_year}, not official), and BLS OEWS (May ${hc.bls_year}, SOC ${hc.bls_soc})${costsData.verified_on ? ` — Retrieved: ${formatIsoDate(costsData.verified_on, 'en')}` : ''}.`}
      </p>
    </section>
  );
}

/**
 * /cuido/hogares regional median range chart (sorted high to low, island median reference line).
 * Rows are interactive >= 44px buttons that highlight and toggle the selected region directly.
 */
export function RegionalHogarChart({ data, verifiedOn, selectedRegions = [], onSelectRegion }) {
  const { lang } = useLanguage();
  const rows = data?.regional_medians || [];
  if (rows.length === 0) return null;

  const islandMedian = data.median_monthly;
  const highest = rows[0];
  const lowest = rows[rows.length - 1];
  const maxVal = Math.max(...rows.map((r) => r.q3 || r.median), 2800);
  const scaleMax = Math.ceil(maxVal / 500) * 500;
  const ticks = [0, 1000, 2000, scaleMax].filter((v, i, arr) => v <= scaleMax && arr.indexOf(v) === i);

  const pct = (v) => `${Math.max(0, Math.min(100, (v / scaleMax) * 100)).toFixed(2)}%`;

  const diff = highest.median - lowest.median;
  const title =
    lang === 'es'
      ? `${highest.region} (${formatUsd(highest.median)}/mes) reporta ${formatUsd(diff)} más al mes que ${lowest.region} (${formatUsd(lowest.median)}/mes)`
      : `${highest.region} (${formatUsd(highest.median)}/mo) reports ${formatUsd(diff)} more per month than ${lowest.region} (${formatUsd(lowest.median)}/mo)`;

  const subtitle =
    lang === 'es'
      ? `Mediana regional (punto) y rango medio del 50% (barra) en ${data.residential_reporting_count.toLocaleString('en-US')} hogares residenciales. Toque una región para filtrar.`
      : `Regional median (dot) and middle 50% range (bar) across ${data.residential_reporting_count.toLocaleString('en-US')} residential homes. Tap a region to filter.`;

  return (
    <figure
      className="my-7 p-5 sm:p-6 rounded-[28px]"
      style={{ backgroundColor: 'var(--paper)', border: '1px solid var(--sand)' }}
    >
      <figcaption className="mb-5">
        <h2 className="font-display text-xl sm:text-2xl font-medium leading-snug text-[#0F2E30]">
          {title}
        </h2>
        <p className="mt-1 font-body text-base" style={{ color: 'var(--muted-ink)' }}>
          {subtitle}
        </p>
      </figcaption>

      <div className="space-y-2" role="group" aria-label={title}>
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1 font-body text-base" style={{ color: 'var(--muted-ink)' }}>
          <span>{lang === 'es' ? 'Región (hogares)' : 'Region (homes)'}</span>
          <span>
            {lang === 'es'
              ? `Línea vertical: mediana isla (${formatUsd(islandMedian)}/mes)`
              : `Vertical line: island median (${formatUsd(islandMedian)}/mo)`}
          </span>
        </div>

        <div className="space-y-1">
          {rows.map((r) => {
            const isSelected = selectedRegions.includes(r.region);
            const isHighest = r.region === highest.region;
            const dotColor = isSelected ? '#B5381A' : isHighest ? '#B5381A' : 'var(--pine)';
            return (
              <button
                key={r.region}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectRegion?.(r.region)}
                className={`min-h-[44px] w-full px-3 -mx-0 rounded-2xl grid grid-cols-[7.75rem_1fr_4.5rem] sm:grid-cols-[10.5rem_1fr_5.5rem] items-center gap-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30] ${
                  isSelected ? 'bg-[#E2D6BF]' : 'hover:bg-[#E2D6BF]/45'
                }`}
              >
                <span className={`font-body text-base text-[#0F2E30] truncate ${isSelected ? 'font-bold' : ''}`}>
                  <span className={isSelected ? 'font-bold' : 'font-medium'}>{r.region}</span>{' '}
                  <span className="text-base tabular-nums" style={{ color: 'var(--muted-ink)' }}>
                    ({r.count})
                  </span>
                </span>

                <span className="relative h-6 flex items-center" aria-hidden="true">
                  <span className="w-full h-px" style={{ backgroundColor: isSelected ? 'rgba(15, 46, 48, 0.25)' : 'var(--sand)' }} />
                  <span
                    className="absolute top-0 bottom-0 w-px"
                    style={{ left: pct(islandMedian), backgroundColor: 'rgba(15, 46, 48, 0.4)' }}
                  />
                  {r.q1 != null && r.q3 != null && (
                    <span
                      className="absolute h-2.5 rounded-full"
                      style={{
                        left: pct(r.q1),
                        width: `calc(${pct(r.q3)} - ${pct(r.q1)})`,
                        backgroundColor: isSelected ? '#A8BDA6' : 'var(--sand)',
                      }}
                    />
                  )}
                  <span
                    className="absolute w-3.5 h-3.5 rounded-full -translate-x-1/2"
                    style={{ left: pct(r.median), backgroundColor: dotColor }}
                  />
                </span>

                <span
                  className={`font-body text-base text-right tabular-nums ${isSelected || isHighest ? 'font-bold' : 'font-medium'}`}
                  style={{ color: isSelected || isHighest ? '#B5381A' : 'var(--pine)' }}
                >
                  {formatUsd(r.median)}
                </span>
              </button>
            );
          })}

          <div className="px-3 grid grid-cols-[7.75rem_1fr_4.5rem] sm:grid-cols-[10.5rem_1fr_5.5rem] items-center gap-3 pt-1">
            <span />
            <div className="relative h-6 text-base font-body tabular-nums" style={{ color: 'var(--muted-ink)' }}>
              {ticks.map((t, idx) => {
                const isEdge = idx === 0 || idx === ticks.length - 1;
                return (
                  <span
                    key={t}
                    className={`absolute -translate-x-1/2 first:translate-x-0 last:-translate-x-full ${isEdge ? '' : 'hidden sm:inline'}`}
                    style={{ left: pct(t) }}
                  >
                    {formatUsd(t)}
                  </span>
                );
              })}
            </div>
            <span className="text-base font-body text-right" style={{ color: 'var(--muted-ink)' }}>
              {lang === 'es' ? '/mes' : '/mo'}
            </span>
          </div>
        </div>
      </div>

      <p className="mt-4 font-body text-base" style={{ color: 'var(--muted-ink)' }}>
        {lang === 'es'
          ? `Fuente: ${data.source} (${data.year}), tarifas auto-reportadas${verifiedOn ? ` — Consultado: ${formatIsoDate(verifiedOn, 'es')}` : ''}.`
          : `Source: ${data.source} (${data.year}), self-reported monthly rates${verifiedOn ? ` — Retrieved: ${formatIsoDate(verifiedOn, 'en')}` : ''}.`}
      </p>
    </figure>
  );
}

const HOUR_OPTIONS = [2, 4, 8, 12, 24];

/**
 * /cuido/en-el-hogar interactive hours-to-cost estimator + PR cost reality strip.
 */
export function InteractiveHoursCostEstimator({ data, hogaresData, selectedRegion = '', verifiedOn }) {
  const { lang } = useLanguage();
  const [hours, setHours] = useState(8);

  const regionStat = useMemo(() => {
    if (!hogaresData?.regional_medians || !selectedRegion) return null;
    return hogaresData.regional_medians.find((r) => r.region === selectedRegion) || null;
  }, [hogaresData, selectedRegion]);

  if (!data) return null;

  const minHr = data.care_com_hourly_min;
  const maxHr = data.care_com_hourly_max;
  const monthlyHours = hours * 30;
  const estMin = minHr * monthlyHours;
  const estMax = maxHr * monthlyHours;
  const annualMin = minHr * hours * 365;
  const annualMax = maxHr * hours * 365;

  const hogarMedian = regionStat ? regionStat.median : (hogaresData?.median_monthly || 1900);
  const hogarLabel = regionStat
    ? (lang === 'es' ? `Mediana hogar en ${regionStat.region}` : `Care home median in ${regionStat.region}`)
    : (lang === 'es' ? 'Mediana hogar en todo PR' : 'PR-wide care home median');

  const scaleMax = Math.ceil(Math.max(estMax, hogarMedian, 2500) * 1.08 / 1000) * 1000;
  const pct = (v) => `${Math.max(0, Math.min(100, (v / scaleMax) * 100)).toFixed(2)}%`;

  const realityCards = [
    {
      title: { es: 'Privado (~$11–$15/hr)', en: 'Private hire (~$11–$15/hr)' },
      body: {
        es: 'Más económico, pero tú manejas verificación de Ley 300, turnos nocturnos o diferenciales y relevos si alguien falta.',
        en: 'Lower hourly cost, but you handle Law 300 checks, night or weekend differentials, and backup coverage if someone cancels.',
      },
    },
    {
      title: { es: 'Agencia (~$20–$25/hr)', en: 'Agency (~$20–$25/hr)' },
      body: {
        es: 'Cubren nómina, seguros y relevos, pero pagas su margen administrativo en cada hora.',
        en: 'They handle payroll, insurance, and backups, but you pay their administrative margin on every hour.',
      },
    },
    {
      title: { es: 'Cuido 24/7 (3 turnos rotativos)', en: '24/7 care (3 rotating shifts)' },
      body: {
        es: 'Fácilmente supera los $70,000+ al año: el punto donde muchas familias comparan contra un hogar residencial.',
        en: 'Easily exceeds $70,000+ per year — the threshold where many families compare against a licensed care home.',
      },
    },
  ];

  return (
    <section aria-labelledby="estimator-heading" className="my-8 space-y-6">
      {/* Interactive estimator card */}
      <div
        className="p-5 sm:p-7 rounded-[28px] space-y-6"
        style={{ backgroundColor: 'var(--paper)', border: '1px solid var(--sand)' }}
      >
        <div className="space-y-3">
          <h2 id="estimator-heading" className="font-display text-2xl sm:text-3xl font-medium leading-tight text-[#0F2E30]">
            {lang === 'es'
              ? '¿Cuánto cuesta un cuidador según las horas al día?'
              : 'What does a caregiver cost by daily hours?'}
          </h2>
          <p className="font-body text-base" style={{ color: 'var(--muted-ink)' }}>
            {lang === 'es'
              ? `Seleccione horas diarias (calculado con tarifas listadas en Care.com PR: $${minHr}–$${maxHr}/hr):`
              : `Select daily hours (calculated from listed Care.com PR rates: $${minHr}–$${maxHr}/hr):`}
          </p>

          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label={lang === 'es' ? 'Horas diarias de cuido' : 'Daily caregiving hours'}
          >
            {HOUR_OPTIONS.map((opt) => {
              const active = hours === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setHours(opt)}
                  className={`min-h-[44px] px-5 py-2 rounded-full font-body text-base font-semibold tabular-nums transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30] ${
                    active
                      ? 'bg-[#0F2E30] text-[#F4EFE6]'
                      : 'border border-[#0F2E30]/30 text-[#0F2E30] hover:bg-[#E2D6BF]'
                  }`}
                >
                  {opt} {lang === 'es' ? 'hrs/día' : 'hrs/day'}
                </button>
              );
            })}
          </div>
        </div>

        {/* Live output */}
        <div className="p-5 rounded-2xl space-y-2" style={{ backgroundColor: 'var(--sand)' }}>
          <p className="font-body text-base font-medium" style={{ color: 'var(--muted-ink)' }}>
            {lang === 'es'
              ? `Estimado mensual (${monthlyHours} hrs/mes)`
              : `Estimated monthly cost (${monthlyHours} hrs/mo)`}
          </p>
          <p className="font-display text-3xl sm:text-4xl font-medium leading-tight text-[#0F2E30] tabular-nums">
            {formatUsd(estMin)}–{formatUsd(estMax)}/{lang === 'es' ? 'mes' : 'mo'}
          </p>
          {hours === 24 && (
            <p className="font-body text-base font-semibold text-[#B5381A] tabular-nums">
              {lang === 'es'
                ? `Al año: ${formatUsd(annualMin)}–${formatUsd(annualMax)}/año (antes de nómina, horas extras o feriados).`
                : `Per year: ${formatUsd(annualMin)}–${formatUsd(annualMax)}/yr (before payroll taxes, overtime, or holidays).`}
            </p>
          )}
        </div>

        {/* Comparison bars: Caregiver estimate vs Hogar median */}
        <div className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 font-body text-base">
              <span className="font-semibold text-[#0F2E30]">
                {lang === 'es' ? `Cuidador en casa (${hours} hrs/día)` : `Home caregiver (${hours} hrs/day)`}
              </span>
              <span className="font-semibold tabular-nums text-[#B5381A]">
                {formatUsd(estMin)}–{formatUsd(estMax)}/{lang === 'es' ? 'mes' : 'mo'}
              </span>
            </div>
            <div className="relative h-5 flex items-center" aria-hidden="true">
              <div className="w-full h-px" style={{ backgroundColor: 'var(--sand)' }} />
              <div
                className="absolute left-0 h-3 rounded-l-full"
                style={{ width: pct(estMin), backgroundColor: 'var(--sand)' }}
              />
              <div
                className="absolute h-3 rounded-r-full"
                style={{
                  left: pct(estMin),
                  width: `calc(${pct(estMax)} - ${pct(estMin)})`,
                  backgroundColor: '#B5381A',
                }}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 font-body text-base">
              <span className="font-semibold text-[#0F2E30]">
                {hogarLabel} ({lang === 'es' ? '24/7' : '24/7'})
              </span>
              <span className="font-semibold tabular-nums text-[#0F2E30]">
                {formatUsd(hogarMedian)}/{lang === 'es' ? 'mes' : 'mo'}
              </span>
            </div>
            <div className="relative h-5 flex items-center" aria-hidden="true">
              <div className="w-full h-px" style={{ backgroundColor: 'var(--sand)' }} />
              <div
                className="absolute left-0 h-3 rounded-full"
                style={{ width: pct(hogarMedian), backgroundColor: 'var(--pine)' }}
              />
            </div>
          </div>

          <div className="relative h-6 text-base font-body tabular-nums" style={{ color: 'var(--muted-ink)' }}>
            <span>$0</span>
            <span className="absolute right-0">{formatUsd(scaleMax)}</span>
          </div>
        </div>

        <p className="font-body text-base" style={{ color: 'var(--muted-ink)' }}>
          {lang === 'es'
            ? `Estimado no oficial (Care.com PR ${data.care_com_year}, $${minHr}–$${maxHr}/hr). Salario mediano al trabajador: $${data.bls_worker_median_hourly.toFixed(2)}/hr (BLS OEWS mayo ${data.bls_year}, SOC ${data.bls_soc}). Hogar residencial: SULME ${hogaresData?.year || 2026}${verifiedOn ? ` — Consultado: ${formatIsoDate(verifiedOn, 'es')}` : ''}.`
            : `Non-official estimate (Care.com PR ${data.care_com_year}, $${minHr}–$${maxHr}/hr). Worker median wage: $${data.bls_worker_median_hourly.toFixed(2)}/hr (BLS OEWS May ${data.bls_year}, SOC ${data.bls_soc}). Care home: SULME ${hogaresData?.year || 2026}${verifiedOn ? ` — Retrieved: ${formatIsoDate(verifiedOn, 'en')}` : ''}.`}
        </p>
      </div>

      {/* Compact 3-column "Realidad del costo en PR" strip */}
      <div className="space-y-3">
        <h3 className="font-display text-2xl font-medium text-[#0F2E30]">
          {lang === 'es' ? 'Realidad del costo en PR' : 'PR cost reality'}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
          {realityCards.map((card) => (
            <article
              key={card.title.es}
              className="h-full p-5 sm:p-6 rounded-[28px] space-y-2"
              style={{ backgroundColor: 'var(--sand)', color: 'var(--pine)' }}
            >
              <h4 className="font-display text-xl font-medium leading-snug text-[#0F2E30]">
                {card.title[lang]}
              </h4>
              <p className="font-body text-base leading-relaxed text-[#0F2E30]">
                {card.body[lang]}
              </p>
            </article>
          ))}
        </div>
        <p className="font-body text-base" style={{ color: 'var(--muted-ink)' }}>
          {lang === 'es'
            ? `Las bandas de contratación privada (~$11–$15/hr) y agencia (~$20–$25/hr) son referencias prácticas del mercado en Puerto Rico, no tarifas oficiales del gobierno. Referencias citadas: Care.com PR ($${minHr}–$${maxHr}/hr, ${data.care_com_year}) y salario mediano BLS PR ($${data.bls_worker_median_hourly.toFixed(2)}/hr, mayo ${data.bls_year}, SOC ${data.bls_soc}).`
            : `The private-hire (~$11–$15/hr) and agency (~$20–$25/hr) bands are practical Puerto Rico market references, not official government figures. Cited benchmarks: Care.com PR ($${minHr}–$${maxHr}/hr, ${data.care_com_year}) and BLS PR median wage ($${data.bls_worker_median_hourly.toFixed(2)}/hr, May ${data.bls_year}, SOC ${data.bls_soc}).`}
        </p>
      </div>
    </section>
  );
}
