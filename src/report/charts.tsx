import type { DailyCheckin, TimeMode } from './types';
import { TIME_MODES } from './types';
const MODE_COLORS: Record<TimeMode, string> = {
  withdrawal: '#94a3b8', rituals: '#a7c4a0', pastimes: '#7fb3c8', activities: '#2f7f76', games: '#d97757', intimacy: '#8b7bb8',
};
export function TrendDots({ data, pick, color, label }: { data: DailyCheckin[]; pick: (c: DailyCheckin) => number | null; color: string; label: string }) {
  const w = 640, h = 120, pad = 24;
  const pts = data.map((c, i) => ({ x: pad + (i / Math.max(data.length - 1, 1)) * (w - pad * 2), v: pick(c), date: c.date })).filter((p) => p.v != null);
  return (<svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label} style={{ width: '100%' }}>
    {[0, 5, 10].map((g) => <g key={g}><line x1={pad} x2={w - pad} y1={h - pad - (g / 10) * (h - pad * 2)} y2={h - pad - (g / 10) * (h - pad * 2)} stroke="#e2e8f0" /><text x={2} y={h - pad - (g / 10) * (h - pad * 2) + 4} fontSize="10" fill="#64748b">{g}</text></g>)}
    <polyline fill="none" stroke={color} strokeWidth="2" points={pts.map((p) => `${p.x},${h - pad - (p.v! / 10) * (h - pad * 2)}`).join(' ')} />
    {pts.map((p) => <circle key={p.date} cx={p.x} cy={h - pad - (p.v! / 10) * (h - pad * 2)} r="3.5" fill={color}><title>{p.date}: {p.v}</title></circle>)}
  </svg>);
}
export function StackedDays({ data, labels }: { data: DailyCheckin[]; labels: Record<TimeMode, string> }) {
  const w = 640, rowH = 18, h = data.length * rowH + 8;
  return (<div>
    <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Time structuring per day" style={{ width: '100%' }}>
      {data.map((c, i) => {
        if (!c.timeStructuring) return null;
        let x = 86; const total = c.timeStructuring.wakingMinutes;
        return (<g key={c.date}><text x={0} y={i * rowH + 13} fontSize="10" fill="#475569">{c.date.slice(5)}</text>
          {TIME_MODES.map((m) => { const segW = (c.timeStructuring!.allocations[m] / total) * (w - 90); const r = <rect key={m} x={x} y={i * rowH + 2} width={Math.max(segW, 0)} height={rowH - 5} fill={MODE_COLORS[m]}><title>{labels[m]}: {(c.timeStructuring!.allocations[m] / 60).toFixed(1)}h</title></rect>; x += segW; return r; })}
        </g>);
      })}
    </svg>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: 12 }}>
      {TIME_MODES.map((m) => <span key={m}><span style={{ display: 'inline-block', width: 10, height: 10, background: MODE_COLORS[m], borderRadius: 2, marginRight: 4 }} />{labels[m]}</span>)}
    </div></div>);
}
export function EgogramBars({ means, ghost, labels }: { means: Record<string, number | null>; ghost?: Record<string, number | null>; labels: Record<string, string> }) {
  const states = ['CP', 'NP', 'A', 'FC', 'AC']; const w = 640, h = 190, bw = 72;
  return (<svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Egogram" style={{ width: '100%' }}>
    {states.map((s, i) => { const x = 70 + i * 112; const v = means[s] ?? 0; const g = ghost?.[s];
      return (<g key={s}>
        {g != null && <rect x={x - 6} y={150 - (g / 4) * 120} width={bw + 12} height={(g / 4) * 120} fill="none" stroke="#94a3b8" strokeDasharray="4 3" />}
        <rect x={x} y={150 - (v / 4) * 120} width={bw} height={(v / 4) * 120} rx="6" fill="#2f7f76" />
        <text x={x + bw / 2} y={142 - (v / 4) * 120} textAnchor="middle" fontSize="13" fontWeight="bold" fill="#134e4a">{means[s]?.toFixed(1) ?? '–'}</text>
        <text x={x + bw / 2} y={168} textAnchor="middle" fontSize="12" fill="#334155">{s}</text>
        <text x={x + bw / 2} y={184} textAnchor="middle" fontSize="10" fill="#64748b">{labels[s]}</text>
      </g>); })}
    <line x1={40} x2={w - 20} y1={150} y2={150} stroke="#cbd5e1" />
  </svg>);
}
