import React, { useEffect, useRef, useState } from 'react';
import { animate, useInView, useReducedMotion } from 'motion/react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const FLAMA = '#E2512F';
const TINTA = '#3C221C';
const BRASA = '#8E2E14';
const CENIZA = '#5E514C';
const HUMO = '#E4D6D1';
const LOW = '#6E5C56';
const MONO = '"DM Mono", ui-monospace, monospace';

function tickStyle() {
  return { fill: CENIZA, fontSize: 16, fontFamily: MONO };
}

function ChartLabel({ viewBox, lines, fill, size, anchor, dx, dy }) {
  if (!viewBox || !lines?.length) return null;
  const x = viewBox.x + dx;
  const y = viewBox.y + dy;
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fill={fill}
      fontSize={size}
      fontFamily={MONO}
      fontWeight={500}
      pointerEvents="none"
    >
      {lines.map((line, index) => (
        <tspan key={line} x={x} dy={index === 0 ? 0 : size + 3}>{line}</tspan>
      ))}
    </text>
  );
}

export default function AdmissionsChart({
  rows,
  selectedWeek,
  onSelect,
  peak,
  peakLines,
  rise,
  riseText,
  formatTick,
}) {
  const wrapRef = useRef(null);
  const lenRef = useRef(0);
  const playedRef = useRef(false);
  const reduce = useReducedMotion();
  const inView = useInView(wrapRef, { amount: 0.45, once: true });
  const [offset, setOffset] = useState(0);
  const [armed, setArmed] = useState(false);
  const [peakOn, setPeakOn] = useState(true);
  const [wide, setWide] = useState(false);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const measure = () => setWide(el.clientWidth >= 840);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (reduce !== false || playedRef.current) return undefined;
    let cancelled = false;
    let frame = 0;
    const arm = () => {
      if (cancelled) return;
      const path = wrapRef.current?.querySelector('.flu-trend-solid .recharts-line-curve');
      const len = path?.getTotalLength?.() ?? 0;
      if (!path || len < 10) {
        frame = requestAnimationFrame(arm);
        return;
      }
      lenRef.current = len;
      setOffset(len);
      setArmed(true);
      setPeakOn(false);
    };
    frame = requestAnimationFrame(arm);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [reduce, rows]);

  useEffect(() => {
    if (!armed || !inView || reduce !== false || playedRef.current) return undefined;
    playedRef.current = true;
    const len = lenRef.current;
    const controls = animate(len, 0, {
      duration: 0.9,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (value) => setOffset(value),
      onComplete: () => {
        setArmed(false);
        setOffset(0);
        setPeakOn(true);
      },
    });
    const failsafe = window.setTimeout(() => {
      setArmed(false);
      setOffset(0);
      setPeakOn(true);
    }, 2200);
    return () => {
      controls.stop();
      window.clearTimeout(failsafe);
    };
  }, [armed, inView, reduce]);

  useEffect(() => {
    if (!armed) return;
    const path = wrapRef.current?.querySelector('.flu-trend-solid .recharts-line-curve');
    if (!path) return;
    path.style.strokeDasharray = `${lenRef.current} ${lenRef.current}`;
    path.style.strokeDashoffset = String(offset);
  }, [armed, offset]);

  const maxAdmissions = rows.reduce((max, row) => Math.max(max, row.admissions), 0);
  const yMax = Math.max(100, Math.ceil((maxAdmissions * 1.18) / 50) * 50);
  const ticks = [];
  for (let value = 0; value <= yMax; value += 100) ticks.push(value);

  function choose(state) {
    if (!state?.isTooltipActive) return;
    const raw = state.activeTooltipIndex ?? state.activeIndex;
    const index = typeof raw === 'number' ? raw : Number(raw);
    if (Number.isInteger(index) && index >= 0 && index < rows.length) onSelect(index);
  }

  function SolidDot(props) {
    const { cx, cy, payload } = props;
    if (cx == null || cy == null || payload?.solid == null) return null;
    const on = payload.weekEnding === selectedWeek;
    return (
      <circle
        cx={cx}
        cy={cy}
        r={on ? 6 : 3.5}
        fill={FLAMA}
        stroke={on ? TINTA : 'none'}
        strokeWidth={on ? 2 : 0}
      />
    );
  }

  function LowDot(props) {
    const { cx, cy, payload } = props;
    if (cx == null || cy == null || !payload?.lowReporting) return null;
    const on = payload.weekEnding === selectedWeek;
    return (
      <circle
        cx={cx}
        cy={cy}
        r={on ? 6 : 4}
        fill={LOW}
        stroke={on ? TINTA : 'none'}
        strokeWidth={on ? 2 : 0}
      />
    );
  }

  return (
    <div ref={wrapRef} className="flu-chart">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={rows}
          margin={{ top: wide ? 72 : 52, right: 8, left: 4, bottom: 4 }}
          accessibilityLayer={false}
          onMouseMove={choose}
          onClick={choose}
        >
          <CartesianGrid vertical={false} stroke={HUMO} />
          <XAxis
            dataKey="weekEnding"
            tickFormatter={formatTick}
            tick={tickStyle()}
            tickLine={false}
            axisLine={{ stroke: HUMO }}
            minTickGap={28}
            interval="preserveStartEnd"
            padding={{ left: 16, right: 40 }}
            tickMargin={12}
            height={56}
          />
          <YAxis
            domain={[0, yMax]}
            ticks={ticks}
            width={52}
            tick={tickStyle()}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
          />
          <Tooltip
            content={() => null}
            cursor={{ stroke: HUMO, strokeWidth: 1 }}
            isAnimationActive={false}
            wrapperStyle={{ display: 'none' }}
          />
          <Line
            className="flu-trend-low"
            dataKey="low"
            name="low"
            stroke={LOW}
            strokeWidth={2.5}
            strokeDasharray="5 4"
            strokeLinecap="round"
            dot={LowDot}
            activeDot={false}
            isAnimationActive={false}
            connectNulls={false}
            legendType="none"
          />
          <Line
            className="flu-trend-solid"
            dataKey="solid"
            name="solid"
            stroke={FLAMA}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={armed ? `${lenRef.current} ${lenRef.current}` : undefined}
            strokeDashoffset={armed ? offset : undefined}
            dot={SolidDot}
            activeDot={false}
            isAnimationActive={false}
            connectNulls={false}
            legendType="none"
          />
          {wide && rise && riseText ? (
            <ReferenceDot
              x={rise.weekEnding}
              y={rise.admissions}
              r={0}
              fill="none"
              stroke="none"
              ifOverflow="visible"
              label={(props) => (
                <ChartLabel
                  viewBox={props.viewBox}
                  lines={[riseText]}
                  fill={CENIZA}
                  size={14}
                  anchor="middle"
                  dx={0}
                  dy={26}
                />
              )}
            />
          ) : null}
          {peakOn && peak && peakLines?.length ? (
            <ReferenceDot
              x={peak.weekEnding}
              y={peak.admissions}
              r={0}
              fill="none"
              stroke="none"
              ifOverflow="visible"
              label={(props) => (
                <ChartLabel
                  viewBox={props.viewBox}
                  lines={peakLines}
                  fill={BRASA}
                  size={wide ? 20 : 16}
                  anchor="end"
                  dx={-10}
                  dy={wide ? -48 : -40}
                />
              )}
            />
          ) : null}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
