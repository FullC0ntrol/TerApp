import type { DiaryDay } from '../db';
import { dayKey, MONTHS_LONG, pad } from '../lib';
import { I } from '../ui';

type Stats = { A: Set<string>; N: Set<string> };

export default function Calendar({ month, setMonth, diary, st, onPick, start }: {
  start: string;
  month: { y: number; m: number };
  setMonth: (m: { y: number; m: number }) => void;
  diary: DiaryDay[];
  st: Stats;
  onPick: (date: string) => void;
}) {
  const today = dayKey();
  const first = new Date(month.y, month.m, 1);
  const offset = (first.getDay() + 6) % 7; // poniedziałek jako pierwszy
  const days = new Date(month.y, month.m + 1, 0).getDate();
  const filled = new Set(diary.map((d) => d.date));
  const cells: (string | null)[] = [...Array(offset).fill(null)];
  for (let d = 1; d <= days; d++) cells.push(`${month.y}-${pad(month.m + 1)}-${pad(d)}`);

  const shift = (k: number) => {
    const d = new Date(month.y, month.m + k, 1);
    setMonth({ y: d.getFullYear(), m: d.getMonth() });
  };

  return (
    <div>
      <div className="row between" style={{ marginBottom: 10 }}>
        <button className="icon-btn" onClick={() => shift(-1)} aria-label="Poprzedni miesiąc">{I.back}</button>
        <h2>{MONTHS_LONG[month.m]} {month.y}</h2>
        <button className="icon-btn" onClick={() => shift(1)} aria-label="Następny miesiąc" style={{ transform: 'scaleX(-1)' }}>{I.back}</button>
      </div>
      <div className="cal">
        {['pn', 'wt', 'śr', 'cz', 'pt', 'sb', 'nd'].map((h) => <div key={h} className="h">{h}</div>)}
        {cells.map((k, i) => {
          if (!k) return <div key={i} />;
          const future = k > today;
          const used = st.A.has(k) || st.N.has(k);
          const cls = ['d', future ? 'future' : used ? 'used' : filled.has(k) || (k < today && k >= start) ? 'clean' : '', k === today ? 'today' : ''].join(' ');
          return (
            <button key={k} className={cls} onClick={() => !future && onPick(k)} disabled={future}>
              {Number(k.slice(8))}
              {used && (
                <span className="marks">
                  {st.A.has(k) && <i style={{ background: '#a8c6ee' }} />}
                  {st.N.has(k) && <i style={{ background: '#dcb0e6' }} />}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="legend">
        <span><i style={{ background: 'var(--tide-deep)' }} /> dzień bez</span>
        <span><i style={{ boxShadow: 'inset 0 0 0 1.5px var(--coral)' }} /> był alkohol / (N)</span>
      </div>
    </div>
  );
}
