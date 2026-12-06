import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { formatIsoDate, formatUsd } from '../../utils/careFormat';

/**
 * Editorial visuals following Lieflat / owner rules:
 * - Conclusion as title, not a generic label
 * - Real units directly labeled on every row (no legend hunting)
 * - Quiet fine lines, one color system (pine, sand, paper, muted-ink, one flamboyán-ink highlight)
 * - Works without color alone (distinct shapes/borders + direct text values)
 * - Source and date in one small line; accessible text alternative; zero motion dependence
 * - All numbers computed dynamically from costs.json (never hardcoded)
 */

/**
 * Hub (/cuido) comparison: "¿Cuánto cuesta?"
 * Compares Original Medicare home health ($0 if eligible), licensed residential care home
 * (SULME median $1,900/mo, middle half $1,600–$2,200), and home caregiver hourly rates
 * (Care.com $16–$21/hr, shown on the shared monthly scale at 4 hrs/day estimate, alongside BLS $10.50/hr).
 */
export function HubCostComparisonChart({ costsData }) {
  const { lang } = useLanguage();
  const sulme = costsData?.hogares_sulme;
  const hc = costsData?.home_care;
  if (!sulme || !hc) return null;

  const caregiver4hMin = hc.care_com_hourly_min * 4 * 30;
  const caregiver4hMax = hc.care_com_hourly_max * 4 * 30;
  const scaleMax = Math.ceil(Math.max(sulme.q3_monthly, caregiver4hMax, 2800) / 500) * 500;
  const ticks = [0, 1000, 2000, scaleMax].filter((v, i, arr) => v <= scaleMax && arr.indexOf(v) === i);
  const pct = (v) => `${Math.max(0, Math.min(100, (v / scaleMax) * 100)).toFixed(2)}%`;

  const title =
    lang === 'es'
      ? 'Lo que pagan las familias en PR, por tipo de cuido.'
      : 'What families pay in PR, by type of care.';

  const ariaSummary =
    lang === 'es'
      ? `Comparación mensual en Puerto Rico: enfermería en el hogar con Medicare Original $0 si cualifica; hogar residencial licenciado mediana ${formatUsd(sulme.median_monthly)}/mes (mitad central ${formatUsd(sulme.q1_monthly)} a ${formatUsd(sulme.q3_monthly)}/mes, SULME); cuidador en el hogar $${hc.care_com_hourly_min} a $${hc.care_com_hourly_max}/hr en Care.com (estimado ${formatUsd(caregiver4hMin)} a ${formatUsd(caregiver4hMax)}/mes a 4 horas diarias; salario mediano al cuidador $${hc.bls_worker_median_hourly.toFixed(2)}/hr según BLS).`
      : `Monthly comparison in Puerto Rico: Original Medicare home health $0 if eligible; licensed residential home median ${formatUsd(sulme.median_monthly)}/mo (middle half ${formatUsd(sulme.q1_monthly)} to ${formatUsd(sulme.q3_monthly)}/mo, SULME); home caregiver $${hc.care_com_hourly_min} to $${hc.care_com_hourly_max}/hr on Care.com (estimated ${formatUsd(caregiver4hMin)} to ${formatUsd(caregiver4hMax)}/mo at 4 hrs/day; BLS caregiver median wage $${hc.bls_worker_median_hourly.toFixed(2)}/hr).`;

  return (
    <figure className="my-8 pt-6 pb-5 border-t border-b" style={{ borderColor: 'var(--sand)' }}>
      <figcaption className="mb-5">
        <p className="font-body text-[16px] font-semibold" style={{ color: 'var(--muted-ink)' }}>
          {lang === 'es' ? '¿Cuánto cuesta?' : 'What does care cost?'}
        </p>
        <h2 className="mt-0.5 font-display text-2xl font-medium leading-snug text-[#0F2E30]">
          {title}
        </h2>
      </figcaption>

      <div className="space-y-5" role="img" aria-label={ariaSummary}>
        {/* Row 1: Medicare home health */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 font-body text-[16px]">
            <span className="font-semibold text-[#0F2E30]">
              {lang === 'es' ? 'Enfermería en el hogar (Medicare Original)' : 'Home nursing (Original Medicare)'}
            </span>
            <span className="font-semibold tabular-nums text-[#0F2E30]">
              {lang === 'es' ? '$0/mes si cualifica' : '$0/mo if eligible'}
            </span>
          </div>
          <div className="relative h-5 flex items-center">
            <div className="w-full h-px" style={{ backgroundColor: 'var(--sand)' }} />
            <div
              className="absolute left-0 w-3.5 h-3.5 rounded-full border-2 border-[#0F2E30]"
              style={{ backgroundColor: 'var(--paper)' }}
              aria-hidden="true"
            />
          </div>
          <p className="font-body text-[16px]" style={{ color: 'var(--muted-ink)' }}>
            {lang === 'es'
              ? 'Orden médica y confinado al hogar. Medicare Advantage o Plan Vital: según su plan.'
              : 'Doctor order and homebound. Medicare Advantage or Plan Vital: depends on your plan.'}
          </p>
        </div>

        {/* Row 2: Licensed residential home (SULME) */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 font-body text-[16px]">
            <span className="font-semibold text-[#0F2E30]">
              {lang === 'es' ? 'Hogar residencial licenciado (SULME)' : 'Licensed residential care home (SULME)'}
            </span>
            <span className="font-semibold tabular-nums text-[#0F2E30]">
              {lang === 'es'
                ? `Mediana ${formatUsd(sulme.median_monthly)}/mes (${formatUsd(sulme.q1_monthly)}–${formatUsd(sulme.q3_monthly)})`
                : `Median ${formatUsd(sulme.median_monthly)}/mo (${formatUsd(sulme.q1_monthly)}–${formatUsd(sulme.q3_monthly)})`}
            </span>
          </div>
          <div className="relative h-5 flex items-center">
            <div className="w-full h-px" style={{ backgroundColor: 'var(--sand)' }} />
            <div
              className="absolute h-2.5 rounded-full border border-[#0F2E30]/50"
              style={{
                left: pct(sulme.q1_monthly),
                width: `calc(${pct(sulme.q3_monthly)} - ${pct(sulme.q1_monthly)})`,
                backgroundColor: 'var(--sand)',
              }}
              aria-hidden="true"
            />
            <div
              className="absolute w-3.5 h-3.5 rounded-full -translate-x-1/2"
              style={{ left: pct(sulme.median_monthly), backgroundColor: 'var(--pine)' }}
              aria-hidden="true"
            />
          </div>
          <p className="font-body text-[16px]" style={{ color: 'var(--muted-ink)' }}>
            {lang === 'es'
              ? `Mitad central entre ${sulme.residential_reporting_count.toLocaleString('en-US')} hogares residenciales (cuidado todo el día; tarifas auto-reportadas).`
              : `Middle half across ${sulme.residential_reporting_count.toLocaleString('en-US')} residential homes (round-the-clock care; self-reported rates).`}
          </p>
        </div>

        {/* Row 3: Home caregiver (Care.com hourly range shown at 4 hrs/day + BLS wage) */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 font-body text-[16px]">
            <span className="font-semibold text-[#0F2E30]">
              {lang === 'es' ? 'Cuidador en el hogar (estimado · 4 hrs/día)' : 'Home caregiver (estimate · 4 hrs/day)'}
            </span>
            <span className="font-semibold tabular-nums" style={{ color: '#B5381A' }}>
              {lang === 'es'
                ? `$${hc.care_com_hourly_min}–$${hc.care_com_hourly_max}/hr (${formatUsd(caregiver4hMin)}–${formatUsd(caregiver4hMax)}/mes)`
                : `$${hc.care_com_hourly_min}–$${hc.care_com_hourly_max}/hr (${formatUsd(caregiver4hMin)}–${formatUsd(caregiver4hMax)}/mo)`}
            </span>
          </div>
          <div className="relative h-5 flex items-center">
            <div className="w-full h-px" style={{ backgroundColor: 'var(--sand)' }} />
            <div
              className="absolute h-2.5 rounded-full"
              style={{
                left: pct(caregiver4hMin),
                width: `calc(${pct(caregiver4hMax)} - ${pct(caregiver4hMin)})`,
                backgroundColor: '#B5381A',
              }}
              aria-hidden="true"
            />
          </div>
          <p className="font-body text-[16px]" style={{ color: 'var(--muted-ink)' }}>
            {lang === 'es'
              ? `Solo 4 horas al día; el hogar incluye cuidado todo el día. Anuncios en Care.com PR (no oficial); salario mediano al cuidador: $${hc.bls_worker_median_hourly.toFixed(2)}/hr (BLS PR, mayo ${hc.bls_year}).`
              : `4 hours a day only; a care home includes round-the-clock care. Care.com PR listings (not official); caregiver median wage: $${hc.bls_worker_median_hourly.toFixed(2)}/hr (BLS PR, May ${hc.bls_year}).`}
          </p>
        </div>

        {/* Shared scale ticks */}
        <div className="relative h-5 text-sm font-body tabular-nums" style={{ color: 'var(--muted-ink)' }}>
          {ticks.map((t, idx) => {
            const isEdge = idx === 0 || idx === ticks.length - 1;
            return (
              <span
                key={t}
                className={`absolute -translate-x-1/2 first:translate-x-0 last:-translate-x-full ${isEdge ? '' : 'hidden sm:inline'}`}
                style={{ left: pct(t) }}
              >
                {formatUsd(t)}/{lang === 'es' ? 'mes' : 'mo'}
              </span>
            );
          })}
        </div>
      </div>

      <p className="mt-4 font-body text-[16px]" style={{ color: 'var(--muted-ink)' }}>
        {lang === 'es'
          ? `Fuentes: Departamento de la Familia (SULME ${sulme.year}), Care.com PR (${hc.care_com_year}), BLS OEWS (mayo ${hc.bls_year}, SOC ${hc.bls_soc}) y Medicare.gov${costsData.verified_on ? ` · Consultado: ${formatIsoDate(costsData.verified_on, 'es')}` : ''}.`
          : `Sources: PR Dept. of the Family (SULME ${sulme.year}), Care.com PR (${hc.care_com_year}), BLS OEWS (May ${hc.bls_year}, SOC ${hc.bls_soc}), and Medicare.gov${costsData.verified_on ? ` · Retrieved: ${formatIsoDate(costsData.verified_on, 'en')}` : ''}.`}
      </p>
    </figure>
  );
}

/**
 * /cuido/hogares regional median range chart (sorted high to low, island median reference line).
 */
export function RegionalHogarChart({ data, verifiedOn }) {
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
      ? `Mediana regional (punto) y rango medio del 50 % de hogares (barra) entre ${data.residential_reporting_count.toLocaleString('en-US')} hogares residenciales con tarifa reportada.`
      : `Regional median (dot) and middle 50% range (bar) across ${data.residential_reporting_count.toLocaleString('en-US')} licensed residential homes reporting rates.`;

  return (
    <figure className="my-7 pt-5 pb-4 border-t border-b" style={{ borderColor: 'var(--sand)' }}>
      <figcaption className="mb-5">
        <h2 className="font-display text-xl sm:text-2xl font-medium leading-snug text-[#0F2E30]">
          {title}
        </h2>
        <p className="mt-1 font-body text-[16px]" style={{ color: 'var(--muted-ink)' }}>
          {subtitle}
        </p>
      </figcaption>

      <div className="space-y-3" role="img" aria-label={title}>
        <div className="flex items-center justify-between text-sm font-body" style={{ color: 'var(--muted-ink)' }}>
          <span>{lang === 'es' ? 'Región (hogares)' : 'Region (homes)'}</span>
          <span>
            {lang === 'es'
              ? `Línea vertical: mediana isla (${formatUsd(islandMedian)}/mes)`
              : `Vertical line: island median (${formatUsd(islandMedian)}/mo)`}
          </span>
        </div>

        <div className="relative space-y-2.5 pt-1">
          {rows.map((r) => {
            const isExtreme = r.region === highest.region || r.region === lowest.region;
            return (
              <div key={r.region} className="grid grid-cols-[7.25rem_1fr_4.75rem] sm:grid-cols-[9.5rem_1fr_5.5rem] items-center gap-3">
                <div className="font-body text-sm sm:text-base text-[#0F2E30] truncate">
                  <span className="font-medium">{r.region}</span>{' '}
                  <span className="text-sm tabular-nums" style={{ color: 'var(--muted-ink)' }}>
                    ({r.count})
                  </span>
                </div>

                <div className="relative h-6 flex items-center">
                  <div className="w-full h-px" style={{ backgroundColor: 'var(--sand)' }} />
                  <div
                    className="absolute top-0 bottom-0 w-px"
                    style={{ left: pct(islandMedian), backgroundColor: 'rgba(15, 46, 48, 0.35)' }}
                    aria-hidden="true"
                  />
                  {r.q1 != null && r.q3 != null && (
                    <div
                      className="absolute h-2 rounded-full"
                      style={{
                        left: pct(r.q1),
                        width: `calc(${pct(r.q3)} - ${pct(r.q1)})`,
                        backgroundColor: 'var(--sand)',
                      }}
                      aria-hidden="true"
                    />
                  )}
                  <div
                    className="absolute w-3.5 h-3.5 rounded-full -translate-x-1/2"
                    style={{
                      left: pct(r.median),
                      backgroundColor: r.region === highest.region ? '#B5381A' : 'var(--pine)',
                    }}
                    aria-hidden="true"
                  />
                </div>

                <div
                  className={`font-body text-sm sm:text-base text-right tabular-nums ${isExtreme ? 'font-semibold' : 'font-medium'}`}
                  style={{ color: r.region === highest.region ? '#B5381A' : 'var(--pine)' }}
                >
                  {formatUsd(r.median)}
                </div>
              </div>
            );
          })}

          <div className="grid grid-cols-[7.25rem_1fr_4.75rem] sm:grid-cols-[9.5rem_1fr_5.5rem] items-center gap-3 pt-1">
            <span />
            <div className="relative h-5 text-xs sm:text-sm font-body tabular-nums" style={{ color: 'var(--muted-ink)' }}>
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
            <span className="text-xs sm:text-sm font-body text-right" style={{ color: 'var(--muted-ink)' }}>
              {lang === 'es' ? '/mes' : '/mo'}
            </span>
          </div>
        </div>
      </div>

      <p className="mt-4 font-body text-[16px]" style={{ color: 'var(--muted-ink)' }}>
        {lang === 'es'
          ? `Fuente: ${data.source} (${data.year}), tarifas auto-reportadas${verifiedOn ? ` · Consultado: ${formatIsoDate(verifiedOn, 'es')}` : ''}.`
          : `Source: ${data.source} (${data.year}), self-reported monthly rates${verifiedOn ? ` · Retrieved: ${formatIsoDate(verifiedOn, 'en')}` : ''}.`}
      </p>
    </figure>
  );
}

/**
 * /cuido/en-el-hogar hours-to-cost visual:
 * Shows estimated monthly cost for 4 hrs/day, 8 hrs/day, and 24 hrs/day at the published
 * Care.com PR hourly range ($16–$21/hr), alongside the BLS PR worker median ($10.50/hr).
 * Formula (hours/day × 30 days × hourly rate) is documented inside Ver detalles.
 */
export function HoursToCostChart({ data, verifiedOn }) {
  const { lang } = useLanguage();
  if (!data) return null;

  const minHr = data.care_com_hourly_min;
  const maxHr = data.care_com_hourly_max;

  const tiers = [
    {
      hours: 4,
      label: { es: '4 hrs/día (apoyo parcial · 120 hrs/mes)', en: '4 hrs/day (part-time help · 120 hrs/mo)' },
      min: minHr * 4 * 30,
      max: maxHr * 4 * 30,
      highlight: false,
    },
    {
      hours: 8,
      label: { es: '8 hrs/día (jornada diurna · 240 hrs/mes)', en: '8 hrs/day (daytime shift · 240 hrs/mo)' },
      min: minHr * 8 * 30,
      max: maxHr * 8 * 30,
      highlight: false,
    },
    {
      hours: 24,
      label: { es: '24 hrs/día (turnos continuos · 720 hrs/mes)', en: '24 hrs/day (round-the-clock · 720 hrs/mo)' },
      min: minHr * 24 * 30,
      max: maxHr * 24 * 30,
      highlight: true,
    },
  ];

  const scaleMax = Math.ceil((tiers[2].max + 800) / 2000) * 2000; // $16,000
  const pct = (v) => `${Math.max(0, Math.min(100, (v / scaleMax) * 100)).toFixed(2)}%`;

  const title =
    lang === 'es'
      ? `Estimado mensual en PR: de ${formatUsd(tiers[0].min)}/mes (4 hrs/día) hasta ${formatUsd(tiers[2].max)}/mes (24 hrs/día)`
      : `Monthly estimate in PR: from ${formatUsd(tiers[0].min)}/mo (4 hrs/day) up to ${formatUsd(tiers[2].max)}/mo (24 hrs/day)`;

  const ariaSummary =
    lang === 'es'
      ? `Estimado mensual de cuidador en Puerto Rico a $${minHr}–$${maxHr}/hora (Care.com PR): 4 horas diarias ${formatUsd(tiers[0].min)} a ${formatUsd(tiers[0].max)} al mes; 8 horas diarias ${formatUsd(tiers[1].min)} a ${formatUsd(tiers[1].max)} al mes; 24 horas diarias ${formatUsd(tiers[2].min)} a ${formatUsd(tiers[2].max)} al mes. Salario mediano al trabajador $${data.bls_worker_median_hourly.toFixed(2)}/hora según BLS.`
      : `Estimated monthly caregiver cost in Puerto Rico at $${minHr}–$${maxHr}/hr (Care.com PR): 4 hrs/day ${formatUsd(tiers[0].min)} to ${formatUsd(tiers[0].max)}/mo; 8 hrs/day ${formatUsd(tiers[1].min)} to ${formatUsd(tiers[1].max)}/mo; 24 hrs/day ${formatUsd(tiers[2].min)} to ${formatUsd(tiers[2].max)}/mo. Caregiver median wage $${data.bls_worker_median_hourly.toFixed(2)}/hr per BLS.`;

  return (
    <figure className="my-7 pt-5 pb-4 border-t border-b" style={{ borderColor: 'var(--sand)' }}>
      <figcaption className="mb-5 space-y-1">
        <h2 className="font-display text-xl sm:text-2xl font-medium leading-snug text-[#0F2E30]">
          {title}
        </h2>
        <p className="font-body text-[16px]" style={{ color: 'var(--muted-ink)' }}>
          {lang === 'es'
            ? `Estimado calculado con tarifas publicadas en Care.com PR ($${minHr}–$${maxHr}/hr; no es cifra oficial). Salario mediano al trabajador: $${data.bls_worker_median_hourly.toFixed(2)}/hr (BLS PR, mayo ${data.bls_year}).`
            : `Estimate calculated from Care.com PR listed rates ($${minHr}–$${maxHr}/hr; not an official figure). Caregiver median wage: $${data.bls_worker_median_hourly.toFixed(2)}/hr (BLS PR, May ${data.bls_year}).`}
        </p>
      </figcaption>

      <div className="space-y-4" role="img" aria-label={ariaSummary}>
        {tiers.map((tier) => (
          <div key={tier.hours} className="space-y-1.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 font-body text-[16px]">
              <span className="font-medium text-[#0F2E30]">{tier.label[lang]}</span>
              <span
                className="font-semibold tabular-nums"
                style={{ color: tier.highlight ? '#B5381A' : 'var(--pine)' }}
              >
                {formatUsd(tier.min)}–{formatUsd(tier.max)}/{lang === 'es' ? 'mes' : 'mo'}
              </span>
            </div>
            <div className="relative h-5 flex items-center">
              <div className="w-full h-px" style={{ backgroundColor: 'var(--sand)' }} />
              {/* Full bar from $0 to min (soft sand) + published range min..max (pine or flamboyán-ink) */}
              <div
                className="absolute left-0 h-2.5 rounded-l-full"
                style={{ width: pct(tier.min), backgroundColor: 'var(--sand)' }}
                aria-hidden="true"
              />
              <div
                className="absolute h-2.5 rounded-r-full"
                style={{
                  left: pct(tier.min),
                  width: `calc(${pct(tier.max)} - ${pct(tier.min)})`,
                  backgroundColor: tier.highlight ? '#B5381A' : 'var(--pine)',
                }}
                aria-hidden="true"
              />
            </div>
          </div>
        ))}

        <div className="relative h-5 text-sm font-body tabular-nums" style={{ color: 'var(--muted-ink)' }}>
          {[0, 4000, 8000, 12000, scaleMax].map((t) => {
            const showMobile = t === 0 || t === 8000 || t === scaleMax;
            return (
              <span
                key={t}
                className={`absolute -translate-x-1/2 first:translate-x-0 last:-translate-x-full ${showMobile ? '' : 'hidden sm:inline'}`}
                style={{ left: pct(t) }}
              >
                {formatUsd(t)}
              </span>
            );
          })}
        </div>
      </div>

      <p className="mt-4 font-body text-[16px]" style={{ color: 'var(--muted-ink)' }}>
        {lang === 'es'
          ? `Estimado mensual (fórmula en Ver detalles). Fuentes: Care.com PR (${data.care_com_year}, no oficial) y BLS OEWS (mayo ${data.bls_year}, SOC ${data.bls_soc})${verifiedOn ? ` · Consultado: ${formatIsoDate(verifiedOn, 'es')}` : ''}.`
          : `Monthly estimate (formula in View details). Sources: Care.com PR (${data.care_com_year}, not official) and BLS OEWS (May ${data.bls_year}, SOC ${data.bls_soc})${verifiedOn ? ` · Retrieved: ${formatIsoDate(verifiedOn, 'en')}` : ''}.`}
      </p>
    </figure>
  );
}
