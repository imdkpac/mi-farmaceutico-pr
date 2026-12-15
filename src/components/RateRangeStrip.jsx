import React from 'react';
import { formatIsoDate, formatUsd } from '../utils/careFormat';

export default function RateRangeStrip({ stats, verifiedOn, lang = 'es' }) {
  if (!stats || !stats.q1_monthly || !stats.median_monthly || !stats.q3_monthly) {
    return null;
  }

  const isEs = lang !== 'en';
  const q1 = stats.q1_monthly;
  const median = stats.median_monthly;
  const q3 = stats.q3_monthly;
  const count = (stats.residential_reporting_count || 0).toLocaleString(isEs ? 'es-PR' : 'en-US');

  // Position Q1..Q3 proportionally across the full horizontal SVG strip so markers align directly above their labels.
  const startX = 12;
  const endX = 388;
  const span = Math.max(1, q3 - q1);
  const medianX = startX + ((median - q1) / span) * (endX - startX);

  const dateStr = verifiedOn ? formatIsoDate(verifiedOn, isEs ? 'es' : 'en') : null;
  const title = isEs ? 'Tarifa mensual reportada (mitad central)' : 'Reported monthly rate (middle half)';
  const units = isEs ? 'USD al mes' : 'USD per month';
  const ariaLabel = isEs
    ? `Rango de tarifa mensual reportada en dólares al mes: cuartil bajo ${formatUsd(q1)}, mediana ${formatUsd(median)}, cuartil alto ${formatUsd(q3)}, entre ${count} hogares residenciales.`
    : `Reported monthly rate range in USD per month: low end ${formatUsd(q1)}, median ${formatUsd(median)}, high end ${formatUsd(q3)}, across ${count} residential homes.`;

  const sourceLine = isEs
    ? `Fuente: Departamento de la Familia de PR (SULME), ${count} hogares residenciales reportando, tarifas auto-reportadas${dateStr ? ` (consultado ${dateStr})` : ''}.`
    : `Source: PR Dept. of the Family (SULME), ${count} residential homes reporting, self-reported rates${dateStr ? ` (retrieved ${dateStr})` : ''}.`;

  return (
    <figure className="mt-3 p-5 sm:p-6 space-y-3" style={{ backgroundColor: 'var(--sand)', borderRadius: '28px' }}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-body text-base font-semibold text-[#0F2E30]">{title}</p>
        <p className="font-body text-base" style={{ color: 'var(--muted-ink)' }}>{units}</p>
      </div>

      {/* Horizontal SVG range strip with three proportional markers (Q1, median, Q3) */}
      <svg
        viewBox="0 0 400 32"
        className="w-full h-8 block"
        role="img"
        aria-label={ariaLabel}
      >
        <line x1={startX} y1="16" x2={endX} y2="16" stroke="#0F2E30" strokeOpacity="0.32" strokeWidth="6" strokeLinecap="round" />
        <circle cx={startX} cy="16" r="6" fill="#F4EFE6" stroke="#0F2E30" strokeWidth="2.5" />
        <circle cx={medianX} cy="16" r="8" fill="#0F2E30" />
        <circle cx={endX} cy="16" r="6" fill="#F4EFE6" stroke="#0F2E30" strokeWidth="2.5" />
      </svg>

      {/* Direct HTML values (>= 16px at every width including 390px) */}
      <div className="grid grid-cols-3 gap-2 pt-0.5">
        <div className="text-left">
          <p className="font-body text-lg font-semibold text-[#0F2E30] tabular-nums">{formatUsd(q1)}</p>
          <p className="font-body text-base" style={{ color: 'var(--muted-ink)' }}>
            {isEs ? 'Rango bajo' : 'Low end'}
          </p>
        </div>
        <div className="text-center">
          <p className="font-body text-lg font-semibold text-[#0F2E30] tabular-nums">{formatUsd(median)}</p>
          <p className="font-body text-base font-medium text-[#0F2E30]">
            {isEs ? 'Mediana' : 'Median'}
          </p>
        </div>
        <div className="text-right">
          <p className="font-body text-lg font-semibold text-[#0F2E30] tabular-nums">{formatUsd(q3)}</p>
          <p className="font-body text-base" style={{ color: 'var(--muted-ink)' }}>
            {isEs ? 'Rango alto' : 'High end'}
          </p>
        </div>
      </div>

      <figcaption className="pt-2 border-t border-[#0F2E30]/15 font-body text-base leading-snug" style={{ color: 'var(--muted-ink)' }}>
        {sourceLine}
      </figcaption>
    </figure>
  );
}
