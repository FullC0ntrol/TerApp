import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { computeStats, dayKey, fmtDay, plural, zl } from '../lib';
import { I, Sea, useApp } from '../ui';
import Calendar from './Calendar';
import { EntryRow } from './History';

export default function Home() {
  const { settings, go, openSos } = useApp();
  const today = dayKey();
  const diary = useLiveQuery(() => db.diary.toArray(), [], []);
  const entries = useLiveQuery(() => db.entries.orderBy('ts').reverse().toArray(), [], []);
  const openTasks = useLiveQuery(() => db.tasks.filter((t) => !t.done).count(), [], 0);
  const [month, setMonth] = useState(() => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() }; });

  const st = computeStats(diary, entries, settings, today);
  const diaryToday = diary.some((d) => d.date === today);
  const clean = st.streakA == null || st.streakN == null ? (st.streakA ?? st.streakN) : Math.min(st.streakA, st.streakN);
  const goalPart = settings.goal && settings.goal.price > 0 ? Math.max(2, Math.min(100, (st.saved / settings.goal.price) * 100)) : 0;
  const nextReward = settings.rewards
    .filter((r) => r.what.trim() && (clean == null || r.days > clean))
    .sort((a, b) => a.days - b.days)[0];
  const hour = new Date().getHours();
  const hello = hour < 5 ? 'Dobrej nocy' : hour < 12 ? 'Dzień dobry' : hour < 18 ? 'Cześć' : 'Dobry wieczór';

  const block = (n: number | null, dot: string, what: string) => (
    <div className="num-block">
      <div className="num">{n ?? '–'}</div>
      <div className="num-label">
        <span className={dot} />
        {n == null ? `${what}: brak daty` : `${plural(n, 'dzień', 'dni', 'dni')} bez ${what}`}
      </div>
    </div>
  );

  return (
    <div className="stack-lg">
      <div className="topbar">
        <div className="greet">
          <h1>{hello}</h1>
          <span className="date">{fmtDay(today, true)}</span>
        </div>
        <button className="icon-btn" onClick={() => go({ name: 'settings' })} aria-label="Ustawienia">{I.gear}</button>
      </div>

      <section className="horizon" aria-label="Twoje dni">
        <div className="nums">
          {block(st.streakA, 'dot-a', 'alkoholu')}
          {block(st.streakN, 'dot-n', '(N)')}
        </div>
        <div className="sea">
          <Sea layers={[
            { color: '#1f5f68', amp: 9, base: 30, periods: 4, cls: 'w1', opacity: 0.75 },
            { color: '#63c7c3', amp: 6, base: 44, periods: 6, cls: 'w2' },
          ]} />
        </div>
        <div className="purse">
          <p>{st.totalDays === 0 ? <>Zostaje w kieszeni<br />od jutra</> : <>Zostało w kieszeni<br />od {fmtDay(settings.startDate)}</>}</p>
          <span className="amount">{zl(st.saved)}</span>
        </div>
      </section>

      {(goalPart || nextReward) && (
        <button className="goal-strip" onClick={() => go({ name: 'plan' })}>
          {goalPart && (
            <div>
              <div className="row between small"><span>Na: <b>{settings.goal!.name || 'cel'}</b></span><span className="muted">{zl(Math.min(st.saved, settings.goal!.price))} z {zl(settings.goal!.price)}</span></div>
              <div className="bar"><i style={{ width: `${goalPart}%` }} /></div>
            </div>
          )}
          {nextReward && (
            <p className="small muted">
              Nagroda za {nextReward.days} dni: <b style={{ color: 'var(--foam)' }}>{nextReward.what}</b>
              {clean != null && ` – jeszcze ${nextReward.days - clean} ${plural(nextReward.days - clean, 'dzień', 'dni', 'dni')}`}
            </p>
          )}
        </button>
      )}

      <button className="sos-btn" onClick={openSos}>
        <span className="ring">{I.wave}</span>
        <span>
          <span className="big" style={{ display: 'block' }}>Łapie mnie głód</span>
          <span className="sub">Przeczekaj falę: 20 minut, krok po kroku</span>
        </span>
      </button>

      <nav className="actions" aria-label="Wpisy">
        <button onClick={() => go({ name: 'diary' })}>
          <span className="ico">{I.book}</span>
          <span className="grow"><b>Dzienniczek głodu</b><span className="h">Objawy z dzisiaj, plusy i minusy</span></span>
          <span className={'state' + (diaryToday ? '' : ' todo')}>{diaryToday ? 'zrobione' : 'na dziś'}</span>
        </button>
        <button onClick={() => go({ name: 'entry', kind: 'situation' })}>
          <span className="ico">{I.pen}</span>
          <span className="grow"><b>Opisz sytuację</b><span className="h">Myśl, emocje, ciało, głód</span></span>
          <span className="chev">{I.back}</span>
        </button>
        <button onClick={() => go({ name: 'tasks' })}>
          <span className="ico">{I.paper}</span>
          <span className="grow"><b>Kartki z terapii</b><span className="h">Zadania do następnej sesji</span></span>
          {openTasks ? <span className="state todo">{openTasks} otwarte</span> : <span className="chev">{I.back}</span>}
        </button>
        <button onClick={() => go({ name: 'entry', kind: 'slip' })}>
          <span className="ico slip">{I.anchor}</span>
          <span className="grow"><b>Zapisz wpadkę</b><span className="h">Bez oceniania, do omówienia na sesji</span></span>
          <span className="chev">{I.back}</span>
        </button>
      </nav>

      <div className="card">
        <Calendar month={month} setMonth={setMonth} diary={diary} st={st} start={settings.startDate} onPick={(d) => go({ name: 'diary', date: d })} />
      </div>

      {entries.length > 0 && (
        <div className="card">
          <div className="row between">
            <h2>Ostatnie wpisy</h2>
            <button className="link small" onClick={() => go({ name: 'history' })}>Wszystkie</button>
          </div>
          {entries.slice(0, 3).map((e) => <EntryRow key={e.id} e={e} />)}
        </div>
      )}
    </div>
  );
}
