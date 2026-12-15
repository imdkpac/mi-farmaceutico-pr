import React from 'react';

// Outline paths copied from REGION_SHAPES in src/components/care/PuertoRicoHospitalMap.jsx (read-only reference).
const PR_OUTLINE_PATHS = [
  'M 42,68 L 138,52 L 160,118 L 154,186 L 56,192 L 32,148 L 28,100 Z',
  'M 138,52 L 296,48 L 290,126 L 160,118 Z',
  'M 160,118 L 290,126 L 378,128 L 386,190 L 252,198 L 154,186 Z',
  'M 296,48 L 434,54 L 424,114 L 290,126 Z',
  'M 434,54 L 516,66 L 528,118 L 486,180 L 386,190 L 378,128 L 424,114 Z',
  'M 548,128 L 598,120 L 606,134 L 552,142 Z', // Vieques
  'M 576,84 L 600,80 L 604,92 L 578,94 Z',     // Culebra
];

// Towns explicitly named in FAQ 3, grouped by standard rates vs. travel fee.
// Coordinates sit inside viewBox="0 0 680 286" with PR_OUTLINE_PATHS shifted by translate(22, 50).
const TOWN_MARKERS = [
  { id: 'arecibo', name: 'Arecibo', group: 'travel', cx: 226, cy: 104, lx: 168, ly: 64, tx: 174, ty: 68, anchor: 'end' },
  { id: 'dorado', name: 'Dorado', group: 'travel', cx: 312, cy: 102, lx: 292, ly: 34, tx: 292, ty: 42, anchor: 'middle' },
  { id: 'san-juan', name: 'San Juan', group: 'standard', cx: 404, cy: 106, lx: 414, ly: 34, tx: 414, ty: 42, anchor: 'middle' },
  { id: 'carolina', name: 'Carolina', group: 'standard', cx: 446, cy: 112, lx: 504, ly: 64, tx: 498, ty: 68, anchor: 'start' },
  { id: 'bayamon', name: 'Bayamón', group: 'standard', cx: 352, cy: 120, lx: 282, ly: 172, tx: 288, ty: 166, anchor: 'end' },
  { id: 'guaynabo', name: 'Guaynabo', group: 'standard', cx: 386, cy: 128, lx: 336, ly: 274, tx: 340, ty: 256, anchor: 'middle' },
  { id: 'caguas', name: 'Caguas', group: 'travel', cx: 420, cy: 168, lx: 470, ly: 274, tx: 462, ty: 256, anchor: 'middle' },
  { id: 'trujillo-alto', name: 'Trujillo Alto', group: 'standard', cx: 434, cy: 132, lx: 532, ly: 152, tx: 524, ty: 146, anchor: 'start' },
];

const COPY = {
  es: {
    title: 'Área de servicio en Puerto Rico (mapa esquemático)',
    ariaLabel:
      'Mapa esquemático del área de servicio en Puerto Rico. Tarifa estándar en persona: San Juan metro, Bayamón, Carolina, Guaynabo y Trujillo Alto. Con cargo de viaje: Dorado, Caguas y Arecibo. Resto de la isla y familias en cualquier lugar: plan Fundación remoto.',
    groups: [
      {
        id: 'standard',
        label: 'Tarifa estándar en persona',
        towns: 'San Juan metro, Bayamón, Carolina, Guaynabo y Trujillo Alto',
      },
      {
        id: 'travel',
        label: 'Visitas con cargo de viaje',
        towns: 'Dorado, Caguas y Arecibo',
      },
      {
        id: 'remote',
        label: 'Resto de la isla y cualquier lugar',
        towns: 'Plan Fundación remoto y apoyo a distancia para familias',
      },
    ],
  },
  en: {
    title: 'Service area in Puerto Rico (schematic map)',
    ariaLabel:
      'Schematic map of Puerto Rico service area. Standard in-person rates: San Juan metro, Bayamón, Carolina, Guaynabo, and Trujillo Alto. Travel fee area: Dorado, Caguas, and Arecibo. Everywhere else: remote Foundation oversight and remote support for families anywhere.',
    groups: [
      {
        id: 'standard',
        label: 'Standard in-person rates',
        towns: 'San Juan metro, Bayamón, Carolina, Guaynabo, and Trujillo Alto',
      },
      {
        id: 'travel',
        label: 'Visits with travel fee',
        towns: 'Dorado, Caguas, and Arecibo',
      },
      {
        id: 'remote',
        label: 'Everywhere else',
        towns: 'Remote Foundation oversight and remote support for families anywhere',
      },
    ],
  },
};

function LegendGlyph({ group }) {
  if (group === 'standard') {
    return (
      <svg width="20" height="20" viewBox="0 0 20 20" className="shrink-0 mt-1" aria-hidden="true">
        <circle cx="10" cy="10" r="6" fill="#0F2E30" />
      </svg>
    );
  }
  if (group === 'travel') {
    return (
      <svg width="20" height="20" viewBox="0 0 20 20" className="shrink-0 mt-1" aria-hidden="true">
        <polygon points="10,3 17,10 10,17 3,10" fill="#F4EFE6" stroke="#B5381A" strokeWidth="2.5" />
      </svg>
    );
  }
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" className="shrink-0 mt-1" aria-hidden="true">
      <rect x="3" y="3" width="14" height="14" rx="2" fill="#E2D6BF" stroke="#0F2E30" strokeWidth="2" strokeDasharray="3 2" />
    </svg>
  );
}

export default function ServiceAreaMap({ lang = 'es', caption }) {
  const t = COPY[lang] || COPY.es;

  return (
    <figure className="p-6 sm:p-8" style={{ backgroundColor: 'var(--sand)', borderRadius: '28px' }}>
      <p className="font-display text-2xl font-medium text-[#0F2E30] mb-5">{t.title}</p>

      <div className="grid lg:grid-cols-12 gap-6 lg:gap-8 items-center">
        {/* Schematic SVG map: shown at sm+ (>= 640px) so every SVG label renders >= 16px */}
        <div className="hidden sm:block lg:col-span-7 p-4 sm:p-5 rounded-2xl" style={{ backgroundColor: 'var(--paper)' }}>
          <svg
            viewBox="0 0 680 286"
            className="w-full h-auto block"
            role="img"
            aria-label={t.ariaLabel}
          >
            <g transform="translate(22, 50)">
              {PR_OUTLINE_PATHS.map((d, idx) => (
                <path
                  key={idx}
                  d={d}
                  fill="#E2D6BF"
                  stroke="#0F2E30"
                  strokeOpacity="0.35"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              ))}
            </g>

            {/* Leader lines */}
            {TOWN_MARKERS.map((m) => (
              <line
                key={`line-${m.id}`}
                x1={m.cx}
                y1={m.cy}
                x2={m.tx}
                y2={m.ty}
                stroke={m.group === 'travel' ? '#B5381A' : '#0F2E30'}
                strokeOpacity="0.6"
                strokeWidth="1.25"
              />
            ))}

            {/* Town markers: distinct shapes (solid circle vs. hollow diamond) */}
            {TOWN_MARKERS.map((m) =>
              m.group === 'standard' ? (
                <circle
                  key={`dot-${m.id}`}
                  cx={m.cx}
                  cy={m.cy}
                  r="6.5"
                  fill="#0F2E30"
                  stroke="#F4EFE6"
                  strokeWidth="1.5"
                />
              ) : (
                <polygon
                  key={`dot-${m.id}`}
                  points={`${m.cx},${m.cy - 7.5} ${m.cx + 7.5},${m.cy} ${m.cx},${m.cy + 7.5} ${m.cx - 7.5},${m.cy}`}
                  fill="#F4EFE6"
                  stroke="#B5381A"
                  strokeWidth="2.5"
                />
              )
            )}

            {/* Direct town labels (>= 16px rendered at all sm+ widths) */}
            {TOWN_MARKERS.map((m) => (
              <text
                key={`lbl-${m.id}`}
                x={m.lx}
                y={m.ly}
                textAnchor={m.anchor}
                fill={m.group === 'travel' ? '#B5381A' : '#0F2E30'}
                fontSize="20"
                fontWeight="600"
                style={{ fontFamily: "'DM Sans', system-ui, sans-serif" }}
              >
                {m.name}
              </text>
            ))}
          </svg>
        </div>

        {/* Three-group legend: serves as the sole clear list on phones (< 640px) and paired legend on sm+ */}
        <ul className="lg:col-span-5 divide-y divide-[#0F2E30]/15">
          {t.groups.map((g) => (
            <li key={g.id} className="py-3.5 first:pt-0 last:pb-0 flex items-start gap-3">
              <LegendGlyph group={g.id} />
              <div>
                <p className="font-body text-base font-semibold text-[#0F2E30]">{g.label}</p>
                <p className="font-body text-base leading-snug" style={{ color: 'var(--muted-ink)' }}>
                  {g.towns}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {caption && (
        <figcaption className="mt-5 pt-4 border-t border-[#0F2E30]/15 font-body text-base leading-relaxed text-[#0F2E30]">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
