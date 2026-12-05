import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { formatUsd } from '../../utils/careFormat';

/**
 * Editorial range + median chart following Lieflat grammar:
 * - Conclusion as title, not a generic label
 * - Real units directly labeled on every row
 * - Quiet fine lines, one color system (pine, sand, muted-ink, one flamboyan highlight)
 * - Note and source built into the figure
 * - All numbers computed dynamically from costs.json (never hardcoded)
 */
export function RegionalHogarChart({ data }) {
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
        <p className="mt-1 font-body text-base" style={{ color: 'var(--muted-ink)' }}>
          {subtitle}
        </p>
      </figcaption>

      <div className="space-y-3" role="img" aria-label={title}>
        {/* Median reference annotation */}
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
                  {/* Quiet baseline */}
                  <div className="w-full h-px" style={{ backgroundColor: 'var(--sand)' }} />
                  {/* Island median reference hairline */}
                  <div
                    className="absolute top-0 bottom-0 w-px"
                    style={{ left: pct(islandMedian), backgroundColor: 'rgba(15, 46, 48, 0.35)' }}
                    aria-hidden="true"
                  />
                  {/* IQR bar (middle 50%) */}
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
                  {/* Median dot */}
                  <div
                    className="absolute w-3.5 h-3.5 rounded-full -translate-x-1/2"
                    style={{
                      left: pct(r.median),
                      backgroundColor: r.region === highest.region ? 'var(--flamboyan-ink)' : 'var(--pine)',
                    }}
                    aria-hidden="true"
                  />
                </div>

                <div
                  className={`font-body text-sm sm:text-base text-right tabular-nums ${isExtreme ? 'font-semibold' : 'font-medium'}`}
                  style={{ color: r.region === highest.region ? 'var(--flamboyan-ink)' : 'var(--pine)' }}
                >
                  {formatUsd(r.median)}
                </div>
              </div>
            );
          })}

          {/* Quiet scale labels */}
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

      <p className="mt-4 font-body text-sm" style={{ color: 'var(--muted-ink)' }}>
        {lang === 'es'
          ? `Fuente: ${data.source} (${data.year}), tarifas auto-reportadas por cada establecimiento.`
          : `Source: ${data.source} (${data.year}), monthly rates self-reported by each home.`}
      </p>
    </figure>
  );
}

/**
 * Editorial two-row hourly comparison for Cuido en el hogar:
 * worker median pay (BLS PR May 2025) vs. family platform listings (Care.com PR 2026).
 */
export function HomeCareRateChart({ data }) {
  const { lang } = useLanguage();
  if (!data) return null;

  const scaleMax = 25;
  const pct = (v) => `${((v / scaleMax) * 100).toFixed(2)}%`;

  const title =
    lang === 'es'
      ? `Las familias suelen ver tarifas de $${data.care_com_hourly_min}–$${data.care_com_hourly_max}/hora, mientras el salario mediano del asistente es $${data.bls_worker_median_hourly.toFixed(2)}/hora`
      : `Families commonly see $${data.care_com_hourly_min}–$${data.care_com_hourly_max}/hr posted rates, while aides earn a median $${data.bls_worker_median_hourly.toFixed(2)}/hr`;

  return (
    <figure className="my-7 pt-5 pb-4 border-t border-b" style={{ borderColor: 'var(--sand)' }}>
      <figcaption className="mb-5">
        <h2 className="font-display text-xl sm:text-2xl font-medium leading-snug text-[#0F2E30]">
          {title}
        </h2>
      </figcaption>

      <div className="space-y-4" role="img" aria-label={title}>
        {/* Row 1: Care.com PR listed range */}
        <div className="space-y-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2 font-body text-base">
            <span className="font-medium text-[#0F2E30]">
              {lang === 'es' ? 'Tarifas publicadas en Care.com (PR)' : 'Listed rates on Care.com (PR)'}
            </span>
            <span className="font-semibold tabular-nums" style={{ color: 'var(--flamboyan-ink)' }}>
              ${data.care_com_hourly_min}–${data.care_com_hourly_max}/hr
            </span>
          </div>
          <div className="relative h-4 flex items-center">
            <div className="w-full h-px" style={{ backgroundColor: 'var(--sand)' }} />
            <div
              className="absolute h-2.5 rounded-full"
              style={{
                left: pct(data.care_com_hourly_min),
                width: `calc(${pct(data.care_com_hourly_max)} - ${pct(data.care_com_hourly_min)})`,
                backgroundColor: 'var(--flamboyan-ink)',
              }}
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Row 2: BLS PR worker median wage */}
        <div className="space-y-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2 font-body text-base">
            <span className="font-medium text-[#0F2E30]">
              {lang === 'es' ? 'Salario mediano al cuidador (BLS PR)' : 'Caregiver median wage (BLS PR)'}
            </span>
            <span className="font-semibold tabular-nums text-[#0F2E30]">
              ${data.bls_worker_median_hourly.toFixed(2)}/hr
            </span>
          </div>
          <div className="relative h-4 flex items-center">
            <div className="w-full h-px" style={{ backgroundColor: 'var(--sand)' }} />
            <div
              className="absolute h-2.5 rounded-full"
              style={{
                left: '0%',
                width: pct(data.bls_worker_median_hourly),
                backgroundColor: 'var(--pine)',
              }}
              aria-hidden="true"
            />
          </div>
        </div>

        <div className="relative h-5 text-sm font-body tabular-nums" style={{ color: 'var(--muted-ink)' }}>
          {[0, 10, 15, 20, 25].map((t) => {
            const showMobile = t === 0 || t === 10 || t === 25;
            return (
              <span
                key={t}
                className={`absolute -translate-x-1/2 first:translate-x-0 last:-translate-x-full ${showMobile ? '' : 'hidden sm:inline'}`}
                style={{ left: pct(t) }}
              >
                ${t}/hr
              </span>
            );
          })}
        </div>
      </div>

      <p className="mt-3 font-body text-sm" style={{ color: 'var(--muted-ink)' }}>
        {lang === 'es'
          ? 'Fuentes: Care.com PR (tarifas publicadas en plataforma, no cifra oficial, 2026) y BLS OEWS mayo 2025 (Puerto Rico, SOC 31-1120).'
          : 'Sources: Care.com PR (platform-listed rates, not an official figure, 2026) and BLS OEWS May 2025 (Puerto Rico, SOC 31-1120).'}
      </p>
    </figure>
  );
}
