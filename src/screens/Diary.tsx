import { useEffect, useState } from 'react';
import { db, type DiaryDay } from '../db';
import { SYMPTOM_GROUPS, SYMPTOM_SHORT } from '../data';
import { addDays, dayKey, fmtDay } from '../lib';
import { I, Scale, SecTitle, TopBar, useApp } from '../ui';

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
  const known = new Set(SYMPTOM_GROUPS.flatMap((g) => g.ids));
  const groups = [
    ...SYMPTOM_GROUPS.map((g) => ({ name: g.name, items: symptoms.filter((s) => g.ids.includes(s.id)) })),
    { name: 'Inne', items: symptoms.filter((s) => !known.has(s.id)) },
  ].filter((g) => g.items.length);

  const update = (patch: Partial<DiaryDay>) => {
    const next = { ...d, ...patch, updated: Date.now() };
    setD(next);
    setExists(true);
    db.diary.put(next);
  };
  // Dotknięcie = objaw był („+”). Reszta liczy się jako „−”, tak jak na kartce.
  const toggle = (id: string) => {
    const marks = { ...d.marks };
    if (marks[id] === '+') marks[id] = '-'; else marks[id] = '+';
    update({ marks });
  };
  const finish = () => {
    const marks = { ...d.marks };
    symptoms.forEach((s) => { if (marks[s.id] !== '+') marks[s.id] = '-'; });
    update({ marks });
    toast('Dzień zapisany');
    go({ name: 'home' });
  };

  const plus = symptoms.filter((s) => d.marks[s.id] === '+').length;
  const minus = symptoms.length - plus;

  return (
    <div className="stack-lg">
      <TopBar title="Dzienniczek głodu" sub="Zaznacz objawy, które pojawiły się choćby na chwilę." />

      <div className="day-switch">
        <button className="icon-btn" onClick={() => setDay(addDays(day, -1))} aria-label="Poprzedni dzień">{I.back}</button>
        <div className="day-switch-label">
          <b>{day === today ? 'Dziś' : fmtDay(day, true)}</b>
          <span>{day === today ? fmtDay(day, true) : exists ? 'uzupełniony' : 'brak wpisu'}</span>
        </div>
        <button className="icon-btn" disabled={day >= today} style={{ transform: 'scaleX(-1)', opacity: day >= today ? 0.3 : 1 }}
          onClick={() => setDay(addDays(day, 1))} aria-label="Następny dzień">{I.back}</button>
      </div>

      <div className="use-toggle">
        <button className={'use-btn a' + (d.usedA ? ' on' : '')} aria-pressed={d.usedA} onClick={() => update({ usedA: !d.usedA })}>
          <span className="use-dot" />{d.usedA ? 'Był alkohol' : 'Bez alkoholu'}
        </button>
        <button className={'use-btn n' + (d.usedN ? ' on' : '')} aria-pressed={d.usedN} onClick={() => update({ usedN: !d.usedN })}>
          <span className="use-dot" />{d.usedN ? 'Był (N)' : 'Bez (N)'}
        </button>
      </div>
      {(d.usedA || d.usedN) && (
        <button className="link small" style={{ textAlign: 'left', marginTop: -12 }} onClick={() => go({ name: 'entry', kind: 'slip' })}>
          Opisz wpadkę – pomoże na sesji ›
        </button>
      )}

      <div className="tally-bar">
        <div><b className="t-plus">+{plus}</b><span>pojawiło się</span></div>
        <div><b>−{minus}</b><span>{exists && d.updated ? 'nie było' : 'reszta'}</span></div>
      </div>

      {groups.map((g) => (
        <section key={g.name} className="stack" style={{ gap: 10 }}>
          <SecTitle>{g.name}</SecTitle>
          <div className="sym-grid">
            {g.items.map((s) => {
              const on = d.marks[s.id] === '+';
              return (
                <button key={s.id} className={'sym-tile' + (on ? ' on' : '')} aria-pressed={on} onClick={() => toggle(s.id)}>
                  <span className="sym-check">{on && I.check}</span>
                  <span>{SYMPTOM_SHORT[s.id] ?? s.label}</span>
                </button>
              );
            })}
          </div>
        </section>
      ))}

      <div className="card stack">
        <h3>Jak spałem ostatniej nocy?</h3>
        <Scale value={d.sleep} onChange={(v) => update({ sleep: v })} low="fatalnie" high="świetnie" invert />
      </div>

      <label className="field">
        <span>Jedna rzecz, która dziś poszła dobrze</span>
        <input type="text" value={d.good ?? ''} placeholder="nawet mała" onChange={(e) => update({ good: e.target.value })} />
      </label>

      <label className="field">
        <span>Notatka z dnia</span>
        <textarea value={d.note ?? ''} placeholder="Coś ważnego? Co pomogło?" onChange={(e) => update({ note: e.target.value })} />
      </label>

      <button className="btn primary block" onClick={finish}>Zapisz dzień</button>
      <p className="hint" style={{ textAlign: 'center', marginTop: -12 }}>Niezaznaczone objawy zapiszą się jako „−”.</p>
    </div>
  );
}
