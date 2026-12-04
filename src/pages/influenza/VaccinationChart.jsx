import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ErrorBar,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts';

const FLAMA = '#E2512F';
const TINTA = '#3C221C';
const CENIZA = '#5E514C';
const HUMO = '#E4D6D1';
const MONO = '"DM Mono", ui-monospace, monospace';

export default function VaccinationChart({ rows }) {
  return (
    <div className="flu-chart flu-chart-vax">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={rows}
          margin={{ top: 16, right: 8, left: 0, bottom: 0 }}
          barGap={6}
          barCategoryGap="28%"
          accessibilityLayer={false}
        >
          <CartesianGrid vertical={false} stroke={HUMO} />
          <XAxis
            dataKey="season"
            tick={{ fill: CENIZA, fontSize: 16, fontFamily: MONO }}
            tickLine={false}
            axisLine={{ stroke: HUMO }}
            height={40}
          />
          <YAxis
            domain={[0, 100]}
            ticks={[0, 25, 50, 75, 100]}
            width={52}
            tick={{ fill: CENIZA, fontSize: 16, fontFamily: MONO }}
            tickLine={false}
            axisLine={false}
          />
          <Bar dataKey="older" fill={FLAMA} maxBarSize={72} isAnimationActive={false} radius={0}>
            <ErrorBar dataKey="olderError" width={8} stroke={TINTA} strokeWidth={1.5} isAnimationActive={false} />
          </Bar>
          <Bar dataKey="younger" fill={TINTA} maxBarSize={72} isAnimationActive={false} radius={0}>
            <ErrorBar dataKey="youngerError" width={8} stroke={TINTA} strokeWidth={1.5} isAnimationActive={false} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
