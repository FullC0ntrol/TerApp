import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type DiaryDay, type Entry, type Settings, type Task } from '../db';
import { addDays, computeStats, cravingByDay, dayKey, fmtDay, fmtTime, parseDay, plural, zl } from '../lib';
import { shareFile } from '../native';
import { I, LineChart, TopBar, useApp } from '../ui';
import { EntryRow, entryTitle } from './History';

function analyse(range: number, diary: DiaryDay[], entries: Entry[], tasks: Task[], s: Settings) {
  const today = dayKey();
  const from = addDays(today, -(range - 1));
  const days: string[] = [];
  for (let k = from; k <= today; k = addDays(k, 1)) days.push(k);
  const inRange = (k: string) => k >= from && k <= today;
  const ents = entries.filter((e) => inRange(dayKey(e.ts)));
  const dia = diary.filter((d) => inRange(d.date));
  const crav = cravingByDay(ents);
  const st = computeStats(diary, entries, s, today);

  const symptoms = s.symptoms.map((sy) => ({
    label: sy.label, n: dia.filter((d) => d.marks[sy.id] === '+').length,
  })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n).slice(0, 8);

  const emo = new Map<string, { n: number; sum: number }>();
  ents.forEach((e) => Object.entries(e.emotions ?? {}).forEach(([k, v]) => {
    const c = emo.get(k) ?? { n: 0, sum: 0 }; emo.set(k, { n: c.n + 1, sum: c.sum + v });
  }));
  const emotions = [...emo.entries()].map(([k, v]) => ({ k, n: v.n, avg: v.sum / v.n })).sort((a, b) => b.n - a.n);

  const sos = ents.filter((e) => e.kind === 'sos');
  const drops = sos.filter((e) => e.craving != null && e.cravingEnd != null).map((e) => e.craving! - e.cravingEnd!);
  const slips = ents.filter((e) => e.kind === 'slip');
  const situations = ents.filter((e) => e.kind === 'situation');
  const useA = days.filter((k) => st.A.has(k)).length;
  const useN = days.filter((k) => st.N.has(k)).length;
  const plusAvg = dia.length ? dia.reduce((a, d) => a + Object.values(d.marks).filter((m) => m === '+').length, 0) / dia.length : null;
  const dowCount = Array(7).fill(0);
  ents.filter((e) => (e.craving ?? 0) >= 5 || e.kind === 'slip').forEach((e) => dowCount[new Date(e.ts).getDay()]++);

  const halt = new Map<string, number>();
  ents.forEach((e) => (e.halt ?? []).forEach((h) => halt.set(h, (halt.get(h) ?? 0) + 1)));
  const sleeps = dia.map((d) => d.sleep).filter((v): v is number => typeof v === 'number');
  const sleepAvg = sleeps.length ? sleeps.reduce((x, y) => x + y, 0) / sleeps.length : null;
  const goods = dia.filter((d) => d.good?.trim()).map((d) => ({ date: d.date, good: d.good! }));

  return {
    halt: [...halt.entries()].sort((x, y) => y[1] - x[1]), sleepAvg, goods,
    from, today, days, crav, symptoms, emotions, sos, drops, slips, situations, useA, useN, plusAvg,
    diaryCount: dia.length, dowCount, st,
    openTasks: tasks.filter((t) => !t.done),
  };
}

const DOWN = ['nd', 'pn', 'wt', 'śr', 'cz', 'pt', 'sb'];

export default function Summary() {
  const { settings, toast } = useApp();
  const [range, setRange] = useState(7);
  const diary = useLiveQuery(() => db.diary.toArray(), [], []);
  const entries = useLiveQuery(() => db.entries.orderBy('ts').toArray(), [], []);
  const tasks = useLiveQuery(() => db.tasks.toArray(), [], []);
  const a = analyse(range, diary, entries, tasks, settings);

  const points = a.days.map((k) => a.crav.get(k) ?? null);
  const labels = a.days.map((k) => range <= 7 ? DOWN[parseDay(k).getDay()] : String(parseDay(k).getDate()));
  const maxDow = Math.max(...a.dowCount);
  const avgDrop = a.drops.length ? (a.drops.reduce((x, y) => x + y, 0) / a.drops.length).toFixed(1) : null;

  const share = async () => {
    const html = reportHtml(a, range, settings);
    await shareFile(`podsumowanie-${a.today}.html`, html, 'text/html', 'Podsumowanie na sesję');
    toast('Raport gotowy');
  };

  return (
    <div className="stack-lg">
      <TopBar title="Na sesję" sub={`${fmtDay(a.from)} – ${fmtDay(a.today)}`}
        right={<button className="icon-btn" onClick={share} aria-label="Udostępnij raport">{I.share}</button>} />
      <div className="seg">
        {[7, 14, 30].map((r) => <button key={r} className={range === r ? 'on' : ''} onClick={() => setRange(r)}>{r} dni</button>)}
      </div>

      <section className="week-hero">
        <div className="week-hero-top">
          <div>
            <div className="week-big">{a.days.filter((k) => !a.st.A.has(k) && !a.st.N.has(k)).length}<span>/{range}</span></div>
            <p className="muted small">dni bez alkoholu i (N)</p>
          </div>
          <div className="week-side">
            <p><span className="dot-a" />{range - a.useA} bez alkoholu</p>
            <p><span className="dot-n" />{range - a.useN} bez (N)</p>
          </div>
        </div>
        <div className={'day-strip' + (range > 14 ? ' dense' : '')}>
          {a.days.map((k) => {
            const ua = a.st.A.has(k), un = a.st.N.has(k);
            const cls = ua && un ? 'both' : ua ? 'a' : un ? 'n' : k < settings.startDate && !a.st.A.has(k) && !a.st.N.has(k) ? 'none' : 'clean';
            return <i key={k} className={cls} title={fmtDay(k)} />;
          })}
        </div>
      </section>

      <div className="card stack">
        <div className="card-title" style={{ margin: 0 }}>Najsilniejszy głód w ciągu dnia</div>
        {points.some((p) => p != null)
          ? <LineChart points={points} labels={labels} height={150} area />
          : <p className="small faint">Brak ocen głodu w tym okresie – pojawią się z wpisów i SOS.</p>}
      </div>

      <div className="card stack">
        <div className="card-title" style={{ margin: 0 }}>W liczbach</div>
        <p className="small">
          SOS: <b>{a.sos.length}</b>{avgDrop && <>, średnio głód spadał o <b>{avgDrop}</b> pkt</>}<br />
          Wpisy sytuacji: <b>{a.situations.length}</b>, wpadki: <b>{a.slips.length}</b><br />
          Dzienniczek uzupełniony: <b>{a.diaryCount}</b> z {range} {plural(range, 'dnia', 'dni', 'dni')}
          {a.plusAvg != null && <>, średnio <b>{a.plusAvg.toFixed(1)}</b> objawów „+” dziennie</>}<br />
          {a.sleepAvg != null && <>Sen: średnio <b>{a.sleepAvg.toFixed(1)}</b>/10<br /></>}
          Zaoszczędzone od początku: <b>{zl(a.st.saved)}</b>
        </p>
      </div>

      {a.symptoms.length > 0 && (
        <div className="card bar-list">
          <div className="card-title">Najczęstsze objawy (dni z „+”)</div>
          {a.symptoms.map((x) => (
            <div key={x.label} className="bar">
              <span>{x.label}</span><b style={{ textAlign: 'right' }}>{x.n}</b>
              <div className="track"><div className="fill" style={{ width: `${(x.n / a.diaryCount) * 100}%` }} /></div>
            </div>
          ))}
        </div>
      )}

      {maxDow > 0 && (
        <div className="card">
          <div className="card-title">Kiedy było trudno (głód ≥5 lub wpadka)</div>
          <div className="row" style={{ alignItems: 'flex-end', gap: 6, height: 80 }}>
            {[1, 2, 3, 4, 5, 6, 0].map((d) => (
              <div key={d} className="grow" style={{ textAlign: 'center' }}>
                <div style={{ height: (a.dowCount[d] / maxDow) * 56 + 2, background: 'var(--buoy)', borderRadius: 4, opacity: a.dowCount[d] ? 1 : 0.2 }} />
                <div className="tiny faint">{DOWN[d]}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {a.halt.length > 0 && (
        <div className="card">
          <div className="card-title">Głodny, zły, samotny, zmęczony</div>
          <div className="chips">{a.halt.map(([k, n]) => <span key={k} className="chip">{k} ×{n}</span>)}</div>
        </div>
      )}

      {a.goods.length > 0 && (
        <div className="card">
          <div className="card-title">Co poszło dobrze</div>
          {a.goods.map((g) => <p key={g.date} className="small"><span className="faint">{fmtDay(g.date)}:</span> {g.good}</p>)}
        </div>
      )}

      {a.emotions.length > 0 && (
        <div className="card">
          <div className="card-title">Emocje we wpisach</div>
          <div className="chips">
            {a.emotions.map((e) => <span key={e.k} className="chip">{e.k} ×{e.n}, śr. {e.avg.toFixed(0)}</span>)}
          </div>
        </div>
      )}

      {(a.situations.length + a.slips.length) > 0 && (
        <div className="card" style={{ paddingTop: 4, paddingBottom: 4 }}>
          {[...a.slips, ...a.situations].sort((x, y) => y.ts - x.ts).map((e) => <EntryRow key={e.id} e={e} />)}
        </div>
      )}

      {a.openTasks.length > 0 && (
        <div className="card">
          <div className="card-title">Zadania do omówienia</div>
          {a.openTasks.map((t) => <p key={t.id} className="small">• {t.title || 'Kartka'}{t.due ? ` (na ${fmtDay(t.due)})` : ''}</p>)}
        </div>
      )}

      <button className="btn primary block" onClick={share}>Udostępnij raport</button>
      <p className="hint" style={{ textAlign: 'center', marginTop: -12 }}>Plik otworzysz w przeglądarce i wydrukujesz do PDF albo pokażesz na telefonie.</p>
    </div>
  );
}

const esc = (s = '') => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

function reportHtml(a: ReturnType<typeof analyse>, range: number, s: Settings) {
  const rows = [...a.slips, ...a.situations].sort((x, y) => x.ts - y.ts).map((e) => `
    <tr><td>${fmtDay(dayKey(e.ts))} ${fmtTime(e.ts)}<br><small>${e.kind === 'slip' ? 'WPADKA ' : ''}${e.substances.join('+')}</small></td>
    <td>${esc(e.kind === 'slip' ? [e.before, e.decisions, e.trigger].filter(Boolean).join(' / ') : e.situation)}</td>
    <td>${esc(e.thought)}${e.answer ? `<br><small>Odpowiedź: ${esc(e.answer)}</small>` : ''}${e.halt?.length ? `<br><small>HALT: ${esc(e.halt.join(', '))}</small>` : ''}</td>
    <td>${esc(Object.entries(e.emotions ?? {}).map(([k, v]) => `${k} ${v}/10`).join(', '))}</td>
    <td>${esc(e.body)}</td>
    <td>${esc(e.kind === 'slip' ? e.next : e.behavior)}</td>
    <td>${e.craving ?? ''}</td></tr>`).join('');
  const crav = a.days.map((k) => `<td>${a.crav.get(k) ?? '–'}</td>`).join('');
  return `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Podsumowanie ${a.from} – ${a.today}</title>
<style>body{font-family:system-ui,sans-serif;margin:24px;color:#222}h1{font-size:22px}h2{font-size:16px;margin-top:22px}
table{border-collapse:collapse;width:100%;font-size:13px}td,th{border:1px solid #ccc;padding:5px;vertical-align:top;text-align:left}th{background:#f2f2f2}small{color:#777}</style></head><body>
<h1>Podsumowanie: ${fmtDay(a.from)} – ${fmtDay(a.today)} (${range} dni)</h1>
<p>${a.sleepAvg != null ? `Sen: średnio ${a.sleepAvg.toFixed(1)}/10. ` : ''}${a.halt.length ? `HALT: ${a.halt.map(([k, n]) => `${k} ×${n}`).join(', ')}.` : ''}</p>
<p>Dni bez alkoholu: <b>${range - a.useA}/${range}</b> · dni bez (N): <b>${range - a.useN}/${range}</b><br>
SOS: ${a.sos.length} · wpisy sytuacji: ${a.situations.length} · wpadki: ${a.slips.length} · dzienniczek: ${a.diaryCount}/${range} dni</p>
<h2>Najsilniejszy głód w ciągu dnia (0–10)</h2>
<table><tr>${a.days.map((k) => `<th>${fmtDay(k)}</th>`).join('')}</tr><tr>${crav}</tr></table>
<h2>Najczęstsze objawy głodu</h2>
<ul>${a.symptoms.map((x) => `<li>${esc(x.label)}: ${x.n} ${plural(x.n, 'dzień', 'dni', 'dni')}</li>`).join('') || '<li>brak</li>'}</ul>
<h2>Sytuacje i wpadki</h2>
<table><tr><th>Kiedy</th><th>Sytuacja</th><th>Myśl automatyczna</th><th>Emocje</th><th>Ciało</th><th>Zachowanie / następnym razem</th><th>Głód</th></tr>${rows || '<tr><td colspan="7">brak</td></tr>'}</table>
<h2>Co poszło dobrze</h2>
<ul>${a.goods.map((g) => `<li>${fmtDay(g.date)}: ${esc(g.good)}</li>`).join('') || '<li>brak</li>'}</ul>
<h2>Mój plan: jeśli… to…</h2>
<ul>${s.plans.filter((p) => p.when && p.then).map((p) => `<li>Jeśli ${esc(p.when)}, to ${esc(p.then)}</li>`).join('') || '<li>brak</li>'}</ul>
<h2>Myśli przyzwalające i moje odpowiedzi</h2>
<ul>${s.thoughts.filter((t) => t.thought).map((t) => `<li>„${esc(t.thought)}” → ${esc(t.answer) || '<i>do uzupełnienia</i>'}</li>`).join('')}</ul>
<h2>Zadania do omówienia</h2>
<ul>${a.openTasks.map((t) => `<li>${esc(t.title)}${t.note ? ': ' + esc(t.note) : ''}</li>`).join('') || '<li>brak</li>'}</ul>
<p><small>Wpisy: ${a.sos.map((e) => esc(entryTitle(e))).join('; ')}</small></p>
</body></html>`;
}
