import { AlertCircle } from 'lucide-react';
import { bandColor } from '../lib/useApi';

// Radar/polygon visual of the 8 layer signal scores with intervention markers.
export default function AlignmentMap({ layers = [] }) {
  const size = 320;
  const center = size / 2;
  const maxR = center - 44;
  const n = layers.length || 8;

  const pointFor = (value, i, r = maxR) => {
    const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
    const radius = (value / 100) * r;
    return [center + radius * Math.cos(angle), center + radius * Math.sin(angle)];
  };

  const ring = (frac) =>
    layers
      .map((_, i) => {
        const [x, y] = pointFor(100 * frac, i, maxR);
        return `${x},${y}`;
      })
      .join(' ');

  const polygon = layers.map((l, i) => pointFor(l.value, i).join(',')).join(' ');

  return (
    <div className="flex flex-col items-center">
      <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-sm" role="img" aria-label="Compression alignment map">
        {/* grid rings */}
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <polygon key={f} points={ring(f)} fill="none" stroke="#E5E7EB" strokeWidth="1" />
        ))}
        {/* axes + labels */}
        {layers.map((l, i) => {
          const [ax, ay] = pointFor(100, i, maxR);
          const [lx, ly] = pointFor(118, i, maxR);
          return (
            <g key={l.key}>
              <line x1={center} y1={center} x2={ax} y2={ay} stroke="#E5E7EB" strokeWidth="1" />
              <text
                x={lx}
                y={ly}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-gray-500"
                style={{ fontSize: 10, fontWeight: 600 }}
              >
                {l.short}
              </text>
            </g>
          );
        })}
        {/* signal polygon */}
        <polygon points={polygon} fill="rgba(37,99,235,0.15)" stroke="#2563EB" strokeWidth="2" />
        {/* points + intervention markers */}
        {layers.map((l, i) => {
          const [x, y] = pointFor(l.value, i);
          return (
            <g key={`pt-${l.key}`}>
              <circle cx={x} cy={y} r={l.intervention ? 5 : 3.5} fill={l.intervention ? '#DC2626' : '#2563EB'} />
              {l.intervention && <circle cx={x} cy={y} r={9} fill="none" stroke="#DC2626" strokeWidth="1.5" opacity="0.5" />}
            </g>
          );
        })}
      </svg>

      {/* per-layer bars */}
      <div className="mt-6 w-full space-y-3">
        {layers.map((l) => {
          const c = bandColor(l.value);
          return (
            <div key={l.key}>
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-1.5 font-medium text-gray-700">
                  {l.name}
                  {l.intervention && <AlertCircle className="w-3.5 h-3.5 text-red-500" />}
                </span>
                <span className={`font-semibold ${c.text}`}>{l.value}</span>
              </div>
              <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-gray-100">
                <div className={`h-full rounded-full ${c.bg}`} style={{ width: `${l.value}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
