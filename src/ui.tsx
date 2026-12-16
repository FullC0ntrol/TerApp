import { createContext, useContext, type ReactNode } from 'react';
import type { Settings } from './db';

export type Route =
  | { name: 'home' }
  | { name: 'entry'; kind: 'situation' | 'slip'; id?: number }
  | { name: 'diary'; date?: string }
  | { name: 'tasks' }
  | { name: 'summary' }
  | { name: 'settings' }
  | { name: 'history' }
  | { name: 'plan' };

export type Ctx = {
  settings: Settings;
  setSettings: (s: Settings) => Promise<void>;
  go: (r: Route) => void;
  openSos: () => void;
  toast: (msg: string) => void;
};

export const AppCtx = createContext<Ctx>(null!);
export const useApp = () => useContext(AppCtx);

// Ikony (proste linie, bez zależności)
const P = (d: ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{d}</svg>
);
export const I = {
  home: P(<><path d="M4 11l8-7 8 7" /><path d="M6 10v10h12V10" /></>),
  book: P(<><path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3z" /><path d="M5 17a3 3 0 013-3h11" /></>),
  plus: P(<><path d="M12 5v14M5 12h14" /></>),
  paper: P(<><path d="M7 3h7l5 5v13H7z" /><path d="M14 3v5h5M10 13h6M10 17h6" /></>),
  chart: P(<><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>),
  gear: P(<><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 01-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 010-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 014 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 010 4h-.1a1.7 1.7 0 00-1.5 1z" /></>),
  back: P(<><path d="M15 5l-7 7 7 7" /></>),
  wave: P(<><path d="M2 14c2.5 0 2.5-5 5-5s2.5 5 5 5 2.5-5 5-5 2.5 5 5 5" /><path d="M2 19c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2" /></>),
  close: P(<><path d="M6 6l12 12M18 6L6 18" /></>),
  camera: P(<><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>),
  list: P(<><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" /></>),
  check: P(<><path d="M5 12l5 5 9-10" /></>),
  compass: P(<><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5z" /></>),
  pen: P(<><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="M13 7l4 4" /></>),
  anchor: P(<><circle cx="12" cy="5" r="2" /><path d="M12 7v14M5 13a7 7 0 0014 0M8 10h8" /></>),
  buoy: P(<><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4" /><path d="M5.6 5.6l3.6 3.6M14.8 14.8l3.6 3.6M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6" /></>),
  share: P(<><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" /></>),
  trash: P(<><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></>),
};

export function TopBar({ title, sub, back, right }: { title?: string; sub?: ReactNode; back?: () => void; right?: ReactNode }) {
  return (
    <header className={'topbar' + (back ? ' has-back' : '')}>
      {back && <button className="icon-btn back-btn" onClick={back} aria-label="Wstecz">{I.back}</button>}
      <div className="topbar-text">
        {title && <h1>{title}</h1>}
        {sub && <p className="topbar-sub">{sub}</p>}
      </div>
      {right && <div className="topbar-right">{right}</div>}
    </header>
  );
}

/** Nagłówek sekcji nad grupą treści (zamiast tytułu wewnątrz każdej karty). */
export function SecTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="sec-title">
      <h2>{children}</h2>
      {action}
    </div>
  );
}

const scaleColor = (v: number) => {
  // od spokojnej zieleni do bursztynu i różu
  const stops = ['#7cc8ad', '#a9c98a', '#d8c070', '#f0a75f', '#e48a7a'];
  return stops[Math.min(4, Math.floor(v / 2.2))];
};

export function Scale({ value, onChange, low = 'brak', high = 'bardzo silny', invert }: {
  value: number | undefined; onChange: (v: number) => void; low?: string; high?: string; invert?: boolean;
}) {
  return (
    <div>
      <div className="scale" role="radiogroup">
        {Array.from({ length: 11 }, (_, i) => (
          <button
            key={i}
            className={value === i ? 'on' : ''}
            style={value === i ? { background: scaleColor(invert ? 10 - i : i) } : undefined}
            onClick={() => onChange(i)}
            aria-pressed={value === i}
          >{i}</button>
        ))}
      </div>
      <div className="scale-labels"><span>{low}</span><span>{high}</span></div>
    </div>
  );
}

export function Chips({ options, value, onToggle, cls }: {
  options: string[]; value: string[]; onToggle: (o: string) => void; cls?: (o: string) => string;
}) {
  return (
    <div className="chips">
      {options.map((o) => (
        <button key={o} className={'chip ' + (value.includes(o) ? (cls?.(o) ?? 'on') : '')} onClick={() => onToggle(o)}>{o}</button>
      ))}
    </div>
  );
}

export function SubstancePicker({ value, onChange }: { value: ('A' | 'N')[]; onChange: (v: ('A' | 'N')[]) => void }) {
  const opts = [{ k: 'A' as const, l: 'Alkohol (A)' }, { k: 'N' as const, l: 'Mefedron (N)' }];
  return (
    <div className="chips">
      {opts.map((o) => {
        const on = value.includes(o.k);
        return (
          <button key={o.k} className={'chip ' + (on ? (o.k === 'A' ? 'on-a' : 'on-n') : '')}
            onClick={() => onChange(on ? value.filter((x) => x !== o.k) : [...value, o.k])}>{o.l}</button>
        );
      })}
    </div>
  );
}

/** Wykres liniowy siły głodu (0–10) */
export function LineChart({ points, labels, height = 120, color = 'var(--buoy)', area }: {
  points: (number | null)[]; labels?: string[]; height?: number; color?: string; area?: boolean;
}) {
  const w = 320, h = height, padL = 22, padB = labels ? 18 : 6, padT = 8;
  const n = points.length;
  const x = (i: number) => padL + (n <= 1 ? 0 : (i * (w - padL - 6)) / (n - 1));
  const y = (v: number) => padT + (1 - v / 10) * (h - padT - padB);
  const segs: string[] = [];
  let cur = '';
  points.forEach((v, i) => {
    if (v == null) { if (cur) segs.push(cur); cur = ''; return; }
    cur += (cur ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1);
  });
  if (cur) segs.push(cur);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" role="img" aria-label="Wykres siły głodu">
      <defs>
        <linearGradient id="lc-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ff8a3d" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#ff8a3d" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 5, 10].map((g) => (
        <g key={g}>
          <line x1={padL} x2={w} y1={y(g)} y2={y(g)} stroke="var(--line)" strokeWidth="1" />
          <text x={padL - 6} y={y(g) + 4} fontSize="10" fill="var(--haze)" textAnchor="end">{g}</text>
        </g>
      ))}
      {area && segs.map((d, i) => {
        const xs = [...d.matchAll(/[ML]([\d.]+) /g)].map((m) => m[1]);
        return <path key={'a' + i} d={`${d} L${xs[xs.length - 1]} ${y(0)} L${xs[0]} ${y(0)} Z`} fill="url(#lc-fill)" />;
      })}
      {segs.map((d, i) => <path key={i} d={d} fill="none" stroke={color} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />)}
      {points.map((v, i) => v == null ? null : <circle key={i} cx={x(i)} cy={y(v)} r="3.2" fill={color} />)}
      {labels?.map((l, i) => (labels.length <= 8 || i % Math.ceil(labels.length / 7) === 0) && (
        <text key={i} x={x(i)} y={h - 4} fontSize="10" fill="var(--haze)" textAnchor="middle">{l}</text>
      ))}
    </svg>
  );
}

/** Fale: ścieżka sinusoidy, powtórzona dwa razy, żeby przesunięcie o 50% się zapętlało */
function wavePath(w: number, h: number, amp: number, base: number, periods: number) {
  const step = w / periods / 2;
  let d = `M0 ${base}`;
  for (let i = 0; i < periods * 2; i++) {
    const x = i * step;
    const y = i % 2 === 0 ? base - amp : base + amp;
    d += ` Q${x + step / 2} ${y} ${x + step} ${base}`;
  }
  return d + ` L${w} ${h} L0 ${h} Z`;
}

export function Sea({ layers }: { layers: { color: string; amp: number; base: number; periods: number; cls?: string; opacity?: number }[] }) {
  return (
    <>
      {layers.map((l, i) => (
        <svg key={i} className={l.cls} viewBox="0 0 800 100" preserveAspectRatio="none" aria-hidden="true">
          <path d={wavePath(800, 100, l.amp, l.base, l.periods)} fill={l.color} opacity={l.opacity ?? 1} />
        </svg>
      ))}
    </>
  );
}
