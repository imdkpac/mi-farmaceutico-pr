import React from 'react';

const DAYS = [1, 3, 7, 14];
const MIN_DAY = 1;
const MAX_DAY = 14;
const START_X = 24;
const END_X = 296;

function dayToX(day) {
  return START_X + ((day - MIN_DAY) / (MAX_DAY - MIN_DAY)) * (END_X - START_X);
}

export default function CheckInTimeline({ lang = 'es' }) {
  const isEs = lang !== 'en';
  const label = isEs ? 'Llamadas de seguimiento' : 'Check-in calls';
  const unit = isEs ? 'días' : 'days';
  const ariaLabel = isEs
    ? 'Línea de tiempo de llamadas de seguimiento: días 1, 3, 7 y 14'
    : 'Check-in calls timeline: days 1, 3, 7, and 14';

  return (
    <div className="py-1">
      <p className="font-body text-base font-medium text-[#0F2E30] mb-1.5">
        {label}{' '}
        <span className="font-normal" style={{ color: 'var(--muted-ink)' }}>
          ({unit})
        </span>
      </p>
      <svg
        viewBox="0 0 320 56"
        className="w-full max-w-[320px] h-auto block"
        role="img"
        aria-label={ariaLabel}
      >
        <line
          x1={START_X}
          y1="18"
          x2={END_X}
          y2="18"
          stroke="#0F2E30"
          strokeOpacity="0.3"
          strokeWidth="2"
        />
        {DAYS.map((day) => {
          const x = dayToX(day);
          return (
            <g key={day}>
              <circle cx={x} cy="18" r="6" fill="#0F2E30" />
              <text
                x={x}
                y="48"
                textAnchor="middle"
                fill="#0F2E30"
                fontSize="20"
                fontWeight="600"
                style={{ fontFamily: "'DM Sans', system-ui, sans-serif", fontVariantNumeric: 'tabular-nums' }}
              >
                {day}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
