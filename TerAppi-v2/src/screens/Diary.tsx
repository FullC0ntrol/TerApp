import { useEffect, useState } from 'react';
import { db, type DiaryDay } from '../db';
import { addDays, dayKey, fmtDay } from '../lib';
import { I, Scale, TopBar, useApp } from '../ui';

export default function Diary({ date }: { date?: string }) {
  const { settings, go, toast } = useApp();
  const today = dayKey();
  const [day, setDay] = useState(date ?? today);
  const [d, setD] = useState<DiaryDay | null>(null);
  const [exists, setExists] = useState(false);

  useEffect(() => {
    db.diary.get(day).then((x) => {
      setExists(!!x);
      setD(x ?? { date: day, marks: {}, usedA: false, usedN: false, updated: 0 });
    });
  }, [day]);

  if (!d) return null;
  const symptoms = settings.symptoms.filter((s) => !s.hidden);

  const update = (patch: Partial<DiaryDay>) => {
    const next = { ...d, ...patch, updated: Date.now() };
    setD(next);
    setExists(true);
    db.diary.put(next);
  };
  const mark = (id: string, v: '+' | '-') => {
    const marks = { ...d.marks };
    if (marks[id] === v) delete marks[id]; else marks[id] = v;
    update({ marks });
  };
  const restMinus = () => {
    const marks = { ...d.marks };
    symptoms.forEach((s) => { if (!marks[s.id]) marks[s.id] = '-'; });
    update({ marks });
  };

  const plus = symptoms.filter((s) => d.marks[s.id] === '+').length;
  const minus = symptoms.filter((s) => d.marks[s.id] === '-').length;
  const open = symptoms.length - plus - minus;

  return (
    <div className="stack-lg">
      <TopBar title="Dzienniczek głodu" />

      <div className="row between card" style={{ padding: 8 }}>
        <button className="icon-btn" onClick={() => setDay(addDays(day, -1))} aria-label="Poprzedni dzień">{I.back}</button>
        <div style={{ textAlign: 'center' }}>
          <b>{day === today ? 'Dziś' : fmtDay(day, true)}</b>
          <div className="tiny faint">{day === today ? fmtDay(day) : exists ? 'uzupełniony' : 'brak wpisu'}</div>
        </div>
        <button className="icon-btn" disabled={day >= today} style={{ transform: 'scaleX(-1)', opacity: day >= today ? 0.3 : 1 }}
          onClick={() => setDay(addDays(day, 1))} aria-label="Następny dzień">{I.back}</button>
      </div>

      <div className="card stack">
        <h3>Czy tego dnia…</h3>
        <div className="chips">
          <button className={'chip ' + (d.usedA ? 'on-a' : '')} onClick={() => update({ usedA: !d.usedA })}>{d.usedA ? '✓ ' : ''}był alkohol</button>
          <button className={'chip ' + (d.usedN ? 'on-n' : '')} onClick={() => update({ usedN: !d.usedN })}>{d.usedN ? '✓ ' : ''}był (N)</button>
        </div>
        {(d.usedA || d.usedN) && (
          <button className="link small" style={{ textAlign: 'left' }} onClick={() => go({ name: 'entry', kind: 'slip' })}>
            Opisz wpadkę – pomoże na sesji ›
          </button>
        )}
      </div>

      <div className="card">
        <div className="row between" style={{ marginBottom: 4 }}>
          <div className="tally">
            <span style={{ color: 'var(--buoy)' }}>+{plus}</span>
            <span className="muted">−{minus}</span>
          </div>
          {open > 0 && <button className="link small" onClick={restMinus}>Resztę oznacz „−” ({open})</button>}
        </div>
        <p className="hint" style={{ marginBottom: 6 }}>„+” gdy objaw pojawił się choćby na chwilę, „−” gdy nie było go wcale.</p>
        {symptoms.map((s) => (
          <div key={s.id} className="sym">
            <p>{s.label}</p>
            <div className="pm">
              <button className={'plus' + (d.marks[s.id] === '+' ? ' on' : '')} onClick={() => mark(s.id, '+')} aria-label="Pojawił się">+</button>
              <button className={'minus' + (d.marks[s.id] === '-' ? ' on' : '')} onClick={() => mark(s.id, '-')} aria-label="Nie było">−</button>
            </div>
          </div>
        ))}
      </div>

      <div className="card stack">
        <h3>Jak spałem ostatniej nocy?</h3>
        <Scale value={d.sleep} onChange={(v) => update({ sleep: v })} low="fatalnie" high="świetnie" invert />
        <p className="hint">Sen mocno wpływa na głód, szczególnie po stymulantach.</p>
      </div>

      <label className="field">
        <span>Jedna rzecz, która dziś poszła dobrze</span>
        <input type="text" value={d.good ?? ''} placeholder="nawet mała" onChange={(e) => update({ good: e.target.value })} />
      </label>

      <label className="field">
        <span>Notatka z dnia</span>
        <textarea value={d.note ?? ''} placeholder="Coś ważnego? Co pomogło?" onChange={(e) => update({ note: e.target.value })} />
      </label>

      <button className="btn primary block" onClick={() => { toast('Dzienniczek zapisany'); go({ name: 'home' }); }}>Gotowe</button>
      <p className="hint" style={{ textAlign: 'center', marginTop: -12 }}>Zapisuje się na bieżąco.</p>
    </div>
  );
}
