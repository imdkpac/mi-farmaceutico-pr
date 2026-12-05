import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { formatIsoDate } from '../../utils/careFormat';

/**
 * Simple interactive SVG map of Puerto Rico (zero external APIs, zero tracking)
 * showing the 5 hospital regions with hospital counts and dots for officially
 * sourced specialty centers. Tapping a region filters the hospital cards below;
 * the region chips and directory remain the full accessible fallback.
 */
const REGION_SHAPES = [
  {
    id: 'oeste',
    label: { es: 'Oeste', en: 'West' },
    // Aguadilla to Cabo Rojo / San Germán
    path: 'M 42,68 L 138,52 L 160,118 L 154,186 L 56,192 L 32,148 L 28,100 Z',
    labelX: 94,
    labelY: 120,
  },
  {
    id: 'norte_centro',
    label: { es: 'Norte / Centro', en: 'North / Central' },
    // Arecibo, Manatí, Lares, Utuado
    path: 'M 138,52 L 296,48 L 290,126 L 160,118 Z',
    labelX: 222,
    labelY: 86,
  },
  {
    id: 'sur',
    label: { es: 'Sur', en: 'South' },
    // Ponce, Yauco, Aibonito, Cayey, Guayama
    path: 'M 160,118 L 290,126 L 378,128 L 386,190 L 252,198 L 154,186 Z',
    labelX: 288,
    labelY: 156,
  },
  {
    id: 'metro',
    label: { es: 'Metro', en: 'Metro' },
    // Dorado, Bayamón, San Juan, Carolina
    path: 'M 296,48 L 434,54 L 424,114 L 290,126 Z',
    labelX: 364,
    labelY: 96,
  },
  {
    id: 'este',
    label: { es: 'Este', en: 'East' },
    // Caguas, Cidra, Fajardo, Humacao + Vieques & Culebra
    path: 'M 434,54 L 516,66 L 528,118 L 486,180 L 386,190 L 378,128 L 424,114 Z',
    extraPaths: [
      'M 548,128 L 598,120 L 606,134 L 552,142 Z', // Vieques
      'M 576,84 L 600,80 L 604,92 L 578,94 Z',     // Culebra
    ],
    labelX: 466,
    labelY: 132,
  },
];

// Officially sourced specialty hospitals plotted as subtle reference dots
const SPECIALTY_DOTS = [
  { id: 'san-juan', cx: 394, cy: 64, label: { es: 'San Juan (Trauma, Corazón, Niños)', en: 'San Juan (Trauma, Heart, Children)' } },
  { id: 'bayamon', cx: 332, cy: 66, label: { es: 'Bayamón (Stroke)', en: 'Bayamón (Stroke)' } },
  { id: 'caguas', cx: 406, cy: 136, label: { es: 'Caguas (Stroke)', en: 'Caguas (Stroke)' } },
  { id: 'ponce', cx: 218, cy: 176, label: { es: 'Ponce (Stroke)', en: 'Ponce (Stroke)' } },
];

export default function PuertoRicoHospitalMap({ regionCounts, selectedRegion, onSelectRegion, verifiedDate }) {
  const { lang } = useLanguage();

  const handleToggle = (id) => {
    onSelectRegion(selectedRegion === id ? '' : id);
  };

  const handleKeyDown = (e, id) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleToggle(id);
    }
  };

  const totalHospitals = Object.values(regionCounts).reduce((a, b) => a + b, 0);
  const ariaDesc =
    lang === 'es'
      ? `Mapa interactivo de hospitales en Puerto Rico (${totalHospitals} en CMS): Metro ${regionCounts.metro || 0}, Este ${regionCounts.este || 0}, Sur ${regionCounts.sur || 0}, Oeste ${regionCounts.oeste || 0}, Norte y Centro ${regionCounts.norte_centro || 0}. Toque una región para filtrar.`
      : `Interactive map of Puerto Rico hospitals (${totalHospitals} in CMS): Metro ${regionCounts.metro || 0}, East ${regionCounts.este || 0}, South ${regionCounts.sur || 0}, West ${regionCounts.oeste || 0}, North and Central ${regionCounts.norte_centro || 0}. Select a region to filter.`;

  return (
    <figure
      className="p-4 sm:p-5 rounded-lg space-y-3"
      style={{ backgroundColor: 'var(--paper)', border: '1px solid var(--sand)' }}
    >
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-body text-[16px] font-semibold text-[#0F2E30]">
          {lang === 'es'
            ? 'Toque una región en el mapa para filtrar los hospitales'
            : 'Tap a region on the map to filter hospitals'}
        </p>
        {selectedRegion && (
          <button
            type="button"
            onClick={() => onSelectRegion('')}
            className="min-h-[44px] px-2 font-body text-[16px] font-medium underline underline-offset-4 text-[#0F2E30] hover:opacity-80"
          >
            {lang === 'es' ? 'Ver toda la isla' : 'Show all of PR'}
          </button>
        )}
      </figcaption>

      <div className="w-full overflow-hidden">
        <svg
          viewBox="0 0 628 214"
          className="w-full h-auto block"
          role="img"
          aria-label={ariaDesc}
        >
          {REGION_SHAPES.map((reg) => {
            const count = regionCounts[reg.id] || 0;
            const isSelected = selectedRegion === reg.id;
            const fill = isSelected ? '#0F2E30' : '#E2D6BF';
            const textColor = isSelected ? '#F4EFE6' : '#0F2E30';
            const stroke = isSelected ? '#0F2E30' : '#F4EFE6';

            return (
              <g
                key={reg.id}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                aria-label={`${reg.label[lang]} (${count})`}
                onClick={() => handleToggle(reg.id)}
                onKeyDown={(e) => handleKeyDown(e, reg.id)}
                className="cursor-pointer focus:outline-none"
              >
                <path
                  d={reg.path}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isSelected ? '3' : '2.5'}
                  strokeLinejoin="round"
                />
                {reg.extraPaths?.map((d, i) => (
                  <path
                    key={i}
                    d={d}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                ))}
                <text
                  x={reg.labelX}
                  y={reg.labelY - 4}
                  textAnchor="middle"
                  fill={textColor}
                  fontSize="14"
                  fontWeight="700"
                  fontFamily="DM Sans, sans-serif"
                >
                  {reg.label[lang]}
                </text>
                <text
                  x={reg.labelX}
                  y={reg.labelY + 15}
                  textAnchor="middle"
                  fill={textColor}
                  fontSize="14"
                  fontWeight="500"
                  fontFamily="DM Sans, sans-serif"
                >
                  {count} {lang === 'es' ? 'hosp.' : 'hosp.'}
                </text>
              </g>
            );
          })}

          {/* Sourced specialty center markers */}
          {SPECIALTY_DOTS.map((dot) => (
            <g key={dot.id} pointerEvents="none">
              <circle
                cx={dot.cx}
                cy={dot.cy}
                r="6"
                fill="#B5381A"
                stroke="#F4EFE6"
                strokeWidth="2"
              />
              <title>{dot.label[lang]}</title>
            </g>
          ))}
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 font-body text-sm" style={{ color: 'var(--muted-ink)' }}>
        <p className="flex items-center gap-2">
          <span
            className="inline-block w-3 h-3 rounded-full shrink-0"
            style={{ backgroundColor: '#B5381A', border: '1px solid #0F2E30' }}
            aria-hidden="true"
          />
          <span>
            {lang === 'es'
              ? 'Puntos rojos: centros con certificación o designación oficial (Trauma, Corazón y Pediátrico en San Juan; Stroke en Bayamón, Caguas y Ponce).'
              : 'Red dots: centers with official certification or designation (Trauma, Heart, and Children in San Juan; Stroke in Bayamón, Caguas, and Ponce).'}
          </span>
        </p>
        <p className="shrink-0">
          {lang === 'es'
            ? `Fuentes: CMS, ASEM, Joint Commission · Verificado: ${formatIsoDate(verifiedDate, 'es')}`
            : `Sources: CMS, ASEM, Joint Commission · Verified: ${formatIsoDate(verifiedDate, 'en')}`}
        </p>
      </div>
    </figure>
  );
}
