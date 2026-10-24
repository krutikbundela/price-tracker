import { chart } from '@price-tracker/design-tokens';
export function HistoryMarker(props: {
  cx: number;
  cy: number;
  color: string;
  marker: string;
  slot: number;
  selected: boolean;
  observationId?: string | null;
}) {
  const size = props.selected ? chart.selectedMarkerSize : chart.markerSize;
  const stroke = props.selected ? chart.selectedStrokeWidth : chart.strokeWidth;
  const r = (size - stroke) / 2,
    x = props.cx,
    y = props.cy;
  const common = { stroke: props.color, strokeWidth: stroke, fill: props.color };
  let shape;
  switch (props.marker) {
    case 'circle':
      shape = <circle cx={x} cy={y} r={r} {...common} />;
      break;
    case 'hollow-circle':
      shape = <circle cx={x} cy={y} r={r} {...common} fill="none" />;
      break;
    case 'square':
      shape = <rect x={x - r} y={y - r} width={r * 2} height={r * 2} {...common} />;
      break;
    case 'triangle':
      shape = <polygon points={`${x},${y - r} ${x - r},${y + r} ${x + r},${y + r}`} {...common} />;
      break;
    case 'diamond':
      shape = (
        <polygon points={`${x},${y - r} ${x + r},${y} ${x},${y + r} ${x - r},${y}`} {...common} />
      );
      break;
    case 'cross':
      shape = (
        <path
          d={`M${x - r},${y - r}L${x + r},${y + r}M${x + r},${y - r}L${x - r},${y + r}`}
          {...common}
          fill="none"
        />
      );
      break;
    case 'plus':
      shape = (
        <path
          d={`M${x - r},${y}L${x + r},${y}M${x},${y - r}L${x},${y + r}`}
          {...common}
          fill="none"
        />
      );
      break;
    case 'hexagon':
      shape = (
        <polygon
          points={`${x - r},${y} ${x - r / 2},${y - r} ${x + r / 2},${y - r} ${x + r},${y} ${x + r / 2},${y + r} ${x - r / 2},${y + r}`}
          {...common}
        />
      );
      break;
    default:
      throw Error('Unsupported canonical chart marker');
  }
  return (
    <g
      data-chart-slot={props.slot + 1}
      data-marker={props.marker}
      data-observation={props.observationId ?? undefined}
      data-selected={props.selected ? 'true' : 'false'}
    >
      {shape}
    </g>
  );
}
