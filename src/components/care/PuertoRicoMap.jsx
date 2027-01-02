import React, { useMemo, useState } from 'react';
import { MapPin, Phone, X } from '@phosphor-icons/react';
import { useLanguage } from '../../context/LanguageContext';
import {
  MACRO_REGIONS,
  PR_REGIONS,
  formatIsoDate,
  formatUsd,
  mapsSearchUrl,
} from '../../utils/careFormat';
import {
  MACRO_REGION_PATHS,
  PR_MAP_VIEWBOX,
  SPECIALTY_PINS,
  TEN_REGION_PATHS,
} from '../../data/care/prMapGeometry';

const MACRO_LABEL_OFFSETS = {
  metro: { dx: 58, dy: 2 },
  este: { dx: 12, dy: 18 },
  sur: { dx: 4, dy: 2 },
  oeste: { dx: 2, dy: 4 },
  norte_centro: { dx: 0, dy: 4 },
};

const CHOROPLETH_BINS = [
  { max: 1700, fill: '#E2D6BF', text: '#0F2E30', label: '≤ $1,700' },
  { max: 1950, fill: '#A8BDA6', text: '#0F2E30', label: '$1,701–$1,950' },
  { max: 2050, fill: '#51615D', text: '#F4EFE6', label: '$1,951–$2,050' },
  { max: Infinity, fill: '#1A4A4D', text: '#F4EFE6', label: '> $2,050' },
];

// Larger DF regions where an inline median label reads cleanly at >= 16px on md+
const LABELED_DF_REGIONS = new Set([
  'Aguadilla',
  'Mayagüez',
  'Arecibo',
  'Ponce',
  'Guayama',
  'Caguas',
  'Humacao',
]);

const PIN_LABELS = {
  'san-juan': { es: 'San Juan (Trauma, Corazón, Niños)', en: 'San Juan (Trauma, Heart, Children)' },
  bayamon: { es: 'Bayamón (Stroke)', en: 'Bayamón (Stroke)' },
  caguas: { es: 'Caguas (Stroke)', en: 'Caguas (Stroke)' },
  ponce: { es: 'Ponce (Stroke)', en: 'Ponce (Stroke)' },
};

const PIN_SHORT_LABELS = {
  'san-juan': { es: 'San Juan (3)', en: 'San Juan (3)' },
  bayamon: { es: 'Bayamón (Stroke)', en: 'Bayamón (Stroke)' },
  caguas: { es: 'Caguas (Stroke)', en: 'Caguas (Stroke)' },
  ponce: { es: 'Ponce (Stroke)', en: 'Ponce (Stroke)' },
};

function getBinForMedian(median) {
  if (median == null) return CHOROPLETH_BINS[0];
  return CHOROPLETH_BINS.find((b) => median <= b.max) || CHOROPLETH_BINS[3];
}

export default function PuertoRicoMap({
  mode = 'hospitals', // 'hospitals' | 'hogares'
  // Hospitals props
  regionCounts = {},
  selectedRegion = '',
  onSelectRegion,
  hospitals = [],
  // Hogares props
  regionalMedians = [],
  selectedRegions = [],
  verifiedDate = null,
}) {
  const { lang } = useLanguage();
  const [activePinId, setActivePinId] = useState(null);

  const mediansByRegion = useMemo(() => {
    const map = {};
    for (const row of regionalMedians) {
      map[row.region] = row;
    }
    return map;
  }, [regionalMedians]);

  const activePin = useMemo(
    () => (activePinId ? SPECIALTY_PINS.find((p) => p.id === activePinId) || null : null),
    [activePinId]
  );

  const activePinHospitals = useMemo(() => {
    if (!activePin) return [];
    return activePin.facilityIds
      .map((fid) => hospitals.find((h) => h.facility_id === fid))
      .filter(Boolean);
  }, [activePin, hospitals]);

  const totalHospitals = useMemo(
    () => Object.values(regionCounts).reduce((a, b) => a + b, 0),
    [regionCounts]
  );

  const dateSuffix = verifiedDate
    ? (lang === 'es'
      ? ` — Consultado ${formatIsoDate(verifiedDate, 'es')}`
      : ` — Retrieved ${formatIsoDate(verifiedDate, 'en')}`)
    : '';

  const handleToggle = (id) => {
    if (!onSelectRegion) return;
    if (mode === 'hospitals') {
      onSelectRegion(selectedRegion === id ? '' : id);
    } else {
      onSelectRegion(selectedRegion === id ? '' : id);
    }
  };

  const handleKeyDown = (e, id) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleToggle(id);
    }
  };

  const handlePinKeyDown = (e, pinId) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setActivePinId((curr) => (curr === pinId ? null : pinId));
    }
  };

  const selectedHogarStat = mode === 'hogares' && selectedRegion
    ? mediansByRegion[selectedRegion] || null
    : null;

  const isDfRegionSelected = (dfName) =>
    selectedRegion === dfName || selectedRegions.includes(dfName);

  const ariaLabel = mode === 'hospitals'
    ? (lang === 'es'
      ? `Mapa de Puerto Rico (US Census TIGER/Line) con ${totalHospitals} hospitales en CMS por región. Toque una región o un punto rojo para explorar.`
      : `Puerto Rico map (US Census TIGER/Line) showing ${totalHospitals} CMS hospitals by region. Tap a region or red pin to explore.`)
    : (lang === 'es'
      ? 'Mapa coroplético de Puerto Rico (US Census TIGER/Line) con la mediana mensual auto-reportada por región en SULME. Toque una región para filtrar.'
      : 'Puerto Rico choropleth map (US Census TIGER/Line) showing self-reported monthly median rates by region in SULME. Tap a region to filter.');

  return (
    <figure
      className="p-4 sm:p-6 rounded-[28px] space-y-4"
      style={{ backgroundColor: 'var(--paper)', border: '1px solid var(--sand)' }}
    >
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-body text-base font-semibold text-[#0F2E30]">
          {mode === 'hospitals'
            ? (lang === 'es'
              ? 'Toque una región o un punto rojo de especialidad'
              : 'Tap a region or a red specialty pin')
            : (lang === 'es'
              ? 'Mediana mensual reportada por región (SULME)'
              : 'Reported monthly median by region (SULME)')}
        </p>

        {(selectedRegion || selectedRegions.length > 0) && (
          <button
            type="button"
            onClick={() => {
              onSelectRegion?.('');
              setActivePinId(null);
            }}
            className="min-h-[44px] px-3 rounded-full font-body text-base font-medium underline underline-offset-4 text-[#0F2E30] hover:bg-[#E2D6BF] transition"
          >
            {lang === 'es' ? 'Ver toda la isla' : 'Show all of PR'}
          </button>
        )}
      </figcaption>

      {/* Real simplified US Census TIGER/Line SVG map (visible on desktop AND mobile) */}
      <div className="w-full overflow-hidden">
        <svg
          viewBox={PR_MAP_VIEWBOX}
          className="w-full h-auto block"
          role="img"
          aria-label={ariaLabel}
        >
          {/* Layer 1: Region polygons (never cover labels rendered in Layer 2) */}
          {mode === 'hospitals'
            ? MACRO_REGIONS.map((reg) => {
              const geom = MACRO_REGION_PATHS[reg.id];
              if (!geom) return null;
              const count = regionCounts[reg.id] || 0;
              const isSelected = selectedRegion === reg.id;
              const fill = isSelected ? '#0F2E30' : '#E2D6BF';
              const stroke = isSelected ? '#E2512F' : '#F4EFE6';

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
                    d={geom.path}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={isSelected ? '2.5' : '1.75'}
                    strokeLinejoin="round"
                  />
                </g>
              );
            })
            : PR_REGIONS.map((dfName) => {
              const geom = TEN_REGION_PATHS[dfName];
              if (!geom) return null;
              const stat = mediansByRegion[dfName];
              const bin = getBinForMedian(stat?.median);
              const isSelected = isDfRegionSelected(dfName);
              const fill = isSelected ? '#0F2E30' : bin.fill;
              const stroke = isSelected ? '#E2512F' : '#F4EFE6';

              return (
                <g
                  key={dfName}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSelected}
                  aria-label={
                    stat
                      ? `${dfName}: ${formatUsd(stat.median)}/${lang === 'es' ? 'mes' : 'mo'} (${stat.count})`
                      : dfName
                  }
                  onClick={() => handleToggle(dfName)}
                  onKeyDown={(e) => handleKeyDown(e, dfName)}
                  className="cursor-pointer focus:outline-none"
                >
                  <path
                    d={geom.path}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={isSelected ? '2.5' : '1.5'}
                    strokeLinejoin="round"
                  />
                </g>
              );
            })}

          {/* Layer 2: Region labels (rendered above all polygons, >= 16px effective at 768px+) */}
          {mode === 'hospitals'
            ? MACRO_REGIONS.map((reg) => {
              const geom = MACRO_REGION_PATHS[reg.id];
              if (!geom) return null;
              const count = regionCounts[reg.id] || 0;
              const isSelected = selectedRegion === reg.id;
              const fill = isSelected ? '#0F2E30' : '#E2D6BF';
              const textColor = isSelected ? '#F4EFE6' : '#0F2E30';
              const off = MACRO_LABEL_OFFSETS[reg.id] || { dx: 0, dy: 0 };

              return (
                <g key={`label-${reg.id}`} className="hidden md:block pointer-events-none" aria-hidden="true">
                  <text
                    x={geom.labelX + off.dx}
                    y={geom.labelY + off.dy - 4}
                    textAnchor="middle"
                    fill={textColor}
                    stroke={fill}
                    strokeWidth="4"
                    strokeLinejoin="round"
                    paintOrder="stroke"
                    fontSize="22"
                    fontWeight="700"
                    fontFamily="DM Sans, sans-serif"
                  >
                    {reg.label[lang]}
                  </text>
                  <text
                    x={geom.labelX + off.dx}
                    y={geom.labelY + off.dy + 22}
                    textAnchor="middle"
                    fill={textColor}
                    stroke={fill}
                    strokeWidth="4"
                    strokeLinejoin="round"
                    paintOrder="stroke"
                    fontSize="21"
                    fontWeight="500"
                    fontFamily="DM Sans, sans-serif"
                  >
                    {count}
                  </text>
                </g>
              );
            })
            : PR_REGIONS.map((dfName) => {
              if (!LABELED_DF_REGIONS.has(dfName)) return null;
              const geom = TEN_REGION_PATHS[dfName];
              const stat = mediansByRegion[dfName];
              if (!geom || !stat) return null;
              const bin = getBinForMedian(stat?.median);
              const isSelected = isDfRegionSelected(dfName);
              const fill = isSelected ? '#0F2E30' : bin.fill;
              const textColor = isSelected ? '#F4EFE6' : bin.text;

              return (
                <text
                  key={`label-${dfName}`}
                  x={geom.labelX}
                  y={geom.labelY + 7}
                  textAnchor="middle"
                  fill={textColor}
                  stroke={fill}
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                  paintOrder="stroke"
                  fontSize="21"
                  fontWeight="700"
                  fontFamily="DM Sans, sans-serif"
                  className="hidden md:block pointer-events-none"
                  aria-hidden="true"
                >
                  {formatUsd(stat.median)}
                </text>
              );
            })}

          {/* Layer 3: Hospitals mode tappable specialty pins (zero hover-only tooltips) */}
          {mode === 'hospitals' && SPECIALTY_PINS.map((pin) => {
            const isOpen = activePinId === pin.id;
            return (
              <g
                key={pin.id}
                role="button"
                tabIndex={0}
                aria-pressed={isOpen}
                aria-label={PIN_LABELS[pin.id]?.[lang] || pin.id}
                onClick={(e) => {
                  e.stopPropagation();
                  setActivePinId((curr) => (curr === pin.id ? null : pin.id));
                }}
                onKeyDown={(e) => handlePinKeyDown(e, pin.id)}
                className="cursor-pointer focus:outline-none"
              >
                <circle cx={pin.cx} cy={pin.cy} r="18" fill="transparent" />
                {isOpen && (
                  <circle
                    cx={pin.cx}
                    cy={pin.cy}
                    r="12"
                    fill="none"
                    stroke="#0F2E30"
                    strokeWidth="2.5"
                  />
                )}
                <circle
                  cx={pin.cx}
                  cy={pin.cy}
                  r={isOpen ? '8.5' : '7.5'}
                  fill={isOpen ? '#E2512F' : '#B5381A'}
                  stroke="#F4EFE6"
                  strokeWidth="2.2"
                />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Horizontal scrollable pill bar on phones; wraps cleanly on md+ so zero pills clip */}
      <div
        className="flex items-center gap-2 overflow-x-auto md:overflow-visible md:flex-wrap pb-1 -mx-1 px-1"
        role="group"
        aria-label={lang === 'es' ? 'Filtrar por región' : 'Filter by region'}
      >
        <button
          type="button"
          onClick={() => onSelectRegion?.('')}
          aria-pressed={!selectedRegion && selectedRegions.length === 0}
          className={`min-h-[44px] shrink-0 whitespace-nowrap px-4 py-2 rounded-full font-body text-base font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30] ${
            !selectedRegion && selectedRegions.length === 0
              ? 'bg-[#0F2E30] text-[#F4EFE6]'
              : 'border border-[#0F2E30]/30 text-[#0F2E30] hover:bg-[#E2D6BF]'
          }`}
        >
          {mode === 'hospitals'
            ? (lang === 'es' ? `Todas (${totalHospitals})` : `All (${totalHospitals})`)
            : (lang === 'es' ? 'Todas las regiones' : 'All regions')}
        </button>

        {mode === 'hospitals'
          ? MACRO_REGIONS.map((mr) => {
            const active = selectedRegion === mr.id;
            return (
              <button
                key={mr.id}
                type="button"
                onClick={() => handleToggle(mr.id)}
                aria-pressed={active}
                className={`min-h-[44px] shrink-0 whitespace-nowrap px-4 py-2 rounded-full font-body text-base font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30] ${
                  active
                    ? 'bg-[#0F2E30] text-[#F4EFE6]'
                    : 'border border-[#0F2E30]/30 text-[#0F2E30] hover:bg-[#E2D6BF]'
                }`}
              >
                {mr.label[lang]} ({regionCounts[mr.id] || 0})
              </button>
            );
          })
          : PR_REGIONS.map((dfName) => {
            const stat = mediansByRegion[dfName];
            const active = isDfRegionSelected(dfName);
            return (
              <button
                key={dfName}
                type="button"
                onClick={() => handleToggle(dfName)}
                aria-pressed={active}
                className={`min-h-[44px] shrink-0 whitespace-nowrap inline-flex items-center gap-2 px-4 py-2 rounded-full font-body text-base font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30] ${
                  active
                    ? 'bg-[#0F2E30] text-[#F4EFE6]'
                    : 'border border-[#0F2E30]/30 text-[#0F2E30] hover:bg-[#E2D6BF]'
                }`}
              >
                <span>{dfName}</span>
                {stat && (
                  <span className="tabular-nums opacity-90">{formatUsd(stat.median)}</span>
                )}
              </button>
            );
          })}
      </div>

      {/* Mode-specific controls & inline detail panel */}
      {mode === 'hospitals' ? (
        <div className="space-y-3 pt-1">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label={lang === 'es' ? 'Puntos de especialidad en el mapa' : 'Specialty pins on the map'}>
            <span className="inline-flex items-center gap-2 font-body text-base font-medium mr-1" style={{ color: 'var(--muted-ink)' }}>
              <span
                className="inline-block w-3 h-3 rounded-full shrink-0"
                style={{ backgroundColor: '#B5381A', border: '1px solid #0F2E30' }}
                aria-hidden="true"
              />
              {lang === 'es' ? 'Especialidades:' : 'Specialties:'}
            </span>
            {SPECIALTY_PINS.map((pin) => {
              const isOpen = activePinId === pin.id;
              return (
                <button
                  key={pin.id}
                  type="button"
                  onClick={() => setActivePinId((curr) => (curr === pin.id ? null : pin.id))}
                  aria-pressed={isOpen}
                  className={`min-h-[44px] px-3.5 py-1.5 rounded-full font-body text-base font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30] ${
                    isOpen
                      ? 'bg-[#B5381A] text-white'
                      : 'border border-[#B5381A]/45 text-[#0F2E30] hover:bg-[#E2D6BF]'
                  }`}
                >
                  {PIN_SHORT_LABELS[pin.id]?.[lang] || pin.id}
                </button>
              );
            })}
          </div>

          {activePin && activePinHospitals.length > 0 && (
            <div
              className="p-4 sm:p-5 rounded-2xl space-y-3"
              style={{ backgroundColor: 'var(--sand)', color: 'var(--pine)' }}
              role="region"
              aria-label={PIN_LABELS[activePin.id]?.[lang] || activePin.id}
            >
              <div className="flex items-start justify-between gap-3">
                <p className="font-display text-xl font-medium text-[#0F2E30]">
                  {PIN_LABELS[activePin.id]?.[lang] || activePin.id}
                </p>
                <button
                  type="button"
                  onClick={() => setActivePinId(null)}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-full font-body text-base font-medium text-[#0F2E30] hover:bg-[#F4EFE6] transition shrink-0"
                >
                  <X size={18} weight="regular" aria-hidden="true" />
                  <span>{lang === 'es' ? 'Cerrar' : 'Close'}</span>
                </button>
              </div>
              <ul className="divide-y divide-[#0F2E30]/15">
                {activePinHospitals.map((h) => {
                  const mapUrl = h.address ? mapsSearchUrl(`${h.name}, ${h.address}`) : null;
                  return (
                    <li key={h.id} className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-body text-base font-semibold text-[#0F2E30]">{h.name}</p>
                        <p className="font-body text-base" style={{ color: 'var(--muted-ink)' }}>
                          {h.municipio}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {h.phone && h.phone_href && (
                          <a
                            href={h.phone_href}
                            className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full font-body text-base font-semibold tabular-nums bg-[#0F2E30] text-[#F4EFE6] hover:bg-[#1A4A4D] transition"
                          >
                            <Phone size={18} weight="regular" aria-hidden="true" />
                            <span>{h.phone}</span>
                          </a>
                        )}
                        {mapUrl && (
                          <a
                            href={mapUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full font-body text-base font-medium border border-[#0F2E30]/35 text-[#0F2E30] hover:bg-[#F4EFE6] transition"
                          >
                            <MapPin size={18} weight="regular" aria-hidden="true" />
                            <span>{lang === 'es' ? 'Mapa' : 'Map'}</span>
                          </a>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3 pt-1">
          {/* 4-step Palette A choropleth legend (16px minimum) */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-body text-base text-[#0F2E30]">
            {CHOROPLETH_BINS.map((bin) => (
              <span key={bin.label} className="inline-flex items-center gap-2">
                <span
                  className="inline-block w-4 h-4 rounded-sm border border-[#0F2E30]/25 shrink-0"
                  style={{ backgroundColor: bin.fill }}
                  aria-hidden="true"
                />
                <span className="tabular-nums">{bin.label}</span>
              </span>
            ))}
          </div>

          {selectedHogarStat && (
            <div
              className="p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3"
              style={{ backgroundColor: 'var(--sand)', color: 'var(--pine)' }}
            >
              <p className="font-body text-base text-[#0F2E30]">
                <strong className="font-semibold">{selectedHogarStat.region}:</strong>{' '}
                <span className="tabular-nums font-semibold">{formatUsd(selectedHogarStat.median)}/{lang === 'es' ? 'mes' : 'mo'}</span>{' '}
                ({lang === 'es' ? `mitad central ${formatUsd(selectedHogarStat.q1)}–${formatUsd(selectedHogarStat.q3)}, ${selectedHogarStat.count} hogares` : `middle half ${formatUsd(selectedHogarStat.q1)}–${formatUsd(selectedHogarStat.q3)}, ${selectedHogarStat.count} homes`})
              </p>
              <button
                type="button"
                onClick={() => onSelectRegion?.('')}
                className="min-h-[44px] px-3 rounded-full font-body text-base font-medium underline underline-offset-4 text-[#0F2E30] hover:bg-[#F4EFE6] transition"
              >
                {lang === 'es' ? 'Quitar selección' : 'Clear selection'}
              </button>
            </div>
          )}
        </div>
      )}

      <p className="font-body text-base break-words" style={{ color: 'var(--muted-ink)' }}>
        {mode === 'hospitals'
          ? (lang === 'es'
            ? `Contorno: US Census TIGER/Line (2023, dominio público; incluye Vieques y Culebra). Datos: CMS, ASEM y Joint Commission${dateSuffix}.`
            : `Outline: US Census TIGER/Line (2023, public domain; includes Vieques and Culebra). Data: CMS, ASEM, and Joint Commission${dateSuffix}.`)
          : (lang === 'es'
            ? `Contorno: US Census TIGER/Line (2023, dominio público; incluye Vieques y Culebra). Datos: Departamento de la Familia (SULME, tarifas auto-reportadas)${dateSuffix}.`
            : `Outline: US Census TIGER/Line (2023, public domain; includes Vieques and Culebra). Data: PR Dept. of the Family (SULME, self-reported rates)${dateSuffix}.`)}
      </p>
    </figure>
  );
}
