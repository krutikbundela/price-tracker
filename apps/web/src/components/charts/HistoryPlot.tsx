import { HistoryMarker } from './HistoryMarker.js';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  XAxis,
  YAxis,
} from 'recharts';
import { chart, getChartSeries, space, type ThemeName } from '@price-tracker/design-tokens';
import type { HistoryPlotModel } from './history-plot-model.js';

function coordinates(
  value: unknown,
): { cx: number; cy: number; observationId: string | null } | null {
  if (!value || typeof value !== 'object') return null;
  const cx = 'cx' in value ? value.cx : undefined,
    cy = 'cy' in value ? value.cy : undefined;
  if (
    typeof cx !== 'number' ||
    typeof cy !== 'number' ||
    !Number.isFinite(cx) ||
    !Number.isFinite(cy)
  )
    return null;
  const payload = 'payload' in value ? value.payload : null;
  const observationId =
    payload &&
    typeof payload === 'object' &&
    'observationId' in payload &&
    typeof payload.observationId === 'string'
      ? payload.observationId
      : null;
  return { cx, cy, observationId };
}

export default function HistoryPlot(props: {
  plot: HistoryPlotModel;
  theme: ThemeName;
  timeZone: string;
  selectedAssociationId: string | null;
  selectedObservationId: string | null;
}) {
  const styles = getChartSeries(props.theme);
  const ordered = [...props.plot.series].sort(
    (a, b) =>
      Number(a.series.associationId === props.selectedAssociationId) -
      Number(b.series.associationId === props.selectedAssociationId),
  );
  const number = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    notation: 'compact',
    maximumFractionDigits: 1,
  });
  const date = new Intl.DateTimeFormat('en-IN', {
    timeZone: props.timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    ...(props.plot.end - props.plot.start > 86400000 ? { day: '2-digit', month: 'short' } : {}),
  });
  const axes = (
    <>
      <CartesianGrid stroke="var(--pt-color-border-subtle)" />
      <XAxis
        dataKey="time"
        type="number"
        scale="time"
        domain={[props.plot.start, props.plot.end]}
        allowDataOverflow
        tickCount={3}
        minTickGap={space[6]}
        height={space[10]}
        stroke="var(--pt-color-border-control)"
        tick={{ fill: 'var(--pt-color-text-secondary)', fontSize: 'var(--pt-type-meta-size)' }}
        tickFormatter={(value: number) => date.format(new Date(value))}
      />
      <YAxis
        dataKey="minor"
        type="number"
        domain={[props.plot.minimum, props.plot.maximum]}
        allowDataOverflow
        width={space[16]}
        tickCount={3}
        stroke="var(--pt-color-border-control)"
        tick={{ fill: 'var(--pt-color-text-secondary)', fontSize: 'var(--pt-type-meta-size)' }}
        tickFormatter={(value: number) => number.format(value / 100)}
      />
    </>
  );
  const marker = (slot: number, associationId: string) => (value: unknown) => {
    const point = coordinates(value),
      style = styles[slot];
    if (!point) return <g />;
    if (!style) throw Error('Canonical chart slot unavailable');
    return (
      <HistoryMarker
        {...point}
        color={style.color}
        marker={style.marker}
        slot={slot}
        selected={
          associationId === props.selectedAssociationId &&
          point.observationId === props.selectedObservationId
        }
      />
    );
  };
  const margin = { top: space[4], right: space[4], bottom: space[2], left: space[0] };
  return (
    <div className="pt-history-plot" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        {props.plot.mode === 'raw' ? (
          <LineChart margin={margin} accessibilityLayer={false}>
            {axes}
            {ordered.flatMap((value) =>
              value.runs.map((run, index) => {
                const style = styles[value.slot];
                if (!style) throw Error('Canonical chart slot unavailable');
                return (
                  <Line
                    key={value.series.associationId + '-' + index}
                    data={run}
                    dataKey="minor"
                    type="linear"
                    stroke={style.color}
                    strokeDasharray={style.dash}
                    connectNulls={false}
                    activeDot={false}
                    strokeWidth={
                      value.series.associationId === props.selectedAssociationId
                        ? chart.selectedStrokeWidth
                        : chart.strokeWidth
                    }
                    dot={marker(value.slot, value.series.associationId)}
                    isAnimationActive={false}
                  />
                );
              }),
            )}
          </LineChart>
        ) : (
          <ScatterChart margin={margin} accessibilityLayer={false}>
            {axes}
            {ordered.map((value) => (
              <Scatter
                key={value.series.associationId}
                name={value.series.label}
                data={value.samples}
                shape={marker(value.slot, value.series.associationId)}
                isAnimationActive={false}
              />
            ))}
          </ScatterChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}
