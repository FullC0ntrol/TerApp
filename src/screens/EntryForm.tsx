import { useEffect, useState, type ReactNode } from 'react';
import { db, type Entry } from '../db';
import { EMOTIONS, HALT } from '../data';
import { fmtTime, pad } from '../lib';
import { Chips, I, Scale, SubstancePicker, TopBar, useApp } from '../ui';

const BODY = ['napięcie w łydkach', 'mętlik w głowie', 'ciepło na twarzy', 'przypływ energii', 'pocenie się', 'ssanie w żołądku', 'szybkie bicie serca', 'zmęczenie'];
const ACTIONS = ['zablokowałem numer', 'usunąłem aplikację', 'trening / pompki', 'serial', 'wyszedłem', 'zadzwoniłem do kogoś', 'szybko zapomniałem', 'wypiłem', 'wziąłem'];

const toLocalInput = (ts: number) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

type Step = { title: string; hint?: string; body: ReactNode };

/** Wpis krok po kroku: jedno pytanie na ekran, zapis możliwy w każdej chwili. */
export default function EntryForm({ kind, id }: { kind: 'situation' | 'slip'; id?: number }) {
  const { go, toast } = useApp();
  const [e, setE] = useState<Entry>({ ts: Date.now(), kind, substances: [], emotions: {} });
  const [loaded, setLoaded] = useState(!id);
  const [step, setStep] = useState(0);
  const [editTime, setEditTime] = useState(false);

  useEffect(() => {
    if (id) db.entries.get(id).then((x) => { if (x) setE(x); setLoaded(true); });
  }, [id]);

  const set = <K extends keyof Entry>(k: K, v: Entry[K]) => setE((p) => ({ ...p, [k]: v }));
  // podpowiedź-chip dopisuje frazę do pola; drugie dotknięcie ją usuwa
  const append = (k: 'body' | 'behavior', v: string) => {
    const parts = (e[k] ?? '').split(',').map((x) => x.trim()).filter(Boolean);
    const next = parts.includes(v) ? parts.filter((x) => x !== v) : [...parts, v];
    set(k, next.join(', '));
  };
  const emotions = e.emotions ?? {};
  const toggleEmo = (name: string) => {
    const next = { ...emotions };
    if (name in next) delete next[name]; else next[name] = 5;
    set('emotions', next);
  };
  const halt = e.halt ?? [];
  const toggleHalt = (o: string) => set('halt', halt.includes(o) ? halt.filter((x) => x !== o) : [...halt, o]);

  const isSlip = e.kind === 'slip';
  const canSave = isSlip ? e.substances.length > 0 : !!(e.situation?.trim() || e.thought?.trim() || e.craving != null);

  const save = async () => {
    if (e.id) await db.entries.put(e); else await db.entries.add(e);
    toast(isSlip ? 'Zapisane. Dobrze, że to nazwałeś – to już krok z powrotem.' : 'Wpis zapisany');
    go({ name: 'home' });
  };
  const remove = async () => {
    if (!e.id || !confirm('Usunąć ten wpis?')) return;
    await db.entries.delete(e.id);
    go({ name: 'history' });
  };

  if (!loaded) return null;

  const when = (
    <div className="when-row">
      {editTime ? (
        <input type="datetime-local" value={toLocalInput(e.ts)} onChange={(ev) => ev.target.value && set('ts', new Date(ev.target.value).getTime())} />
      ) : (
        <>
          <span className="muted small">{Date.now() - e.ts < 5 * 60 * 1000 ? 'Teraz' : new Date(e.ts).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long' }) + ', ' + fmtTime(e.ts)}</span>
          <button className="link small" onClick={() => setEditTime(true)}>Zmień czas</button>
        </>
      )}
    </div>
  );

  const emotionBlock = (
    <>
      <div className="q-block">
        <p className="q-label">Czy byłem…</p>
        <Chips options={HALT.map((h) => h.k)} value={halt} onToggle={toggleHalt} />
      </div>
      <div className="q-block">
        <p className="q-label">Emocje i ich siła</p>
        <Chips options={EMOTIONS} value={Object.keys(emotions)} onToggle={toggleEmo} />
        {Object.entries(emotions).map(([name, v]) => (
          <div key={name} className="emo-row">
            <span className="small">{name}</span>
            <input type="range" min={0} max={10} value={v} aria-label={`Siła: ${name}`}
              onChange={(ev) => set('emotions', { ...emotions, [name]: Number(ev.target.value) })} />
            <b className="small" style={{ textAlign: 'right' }}>{v}</b>
          </div>
        ))}
      </div>
    </>
  );

  const bodyBlock = (
    <div className="q-block">
      <p className="q-label">W ciele</p>
      <Chips options={BODY} value={BODY.filter((b) => (e.body ?? '').split(',').map((x) => x.trim()).includes(b))} onToggle={(o) => append('body', o)} />
      <textarea value={e.body ?? ''} placeholder="Co poczułem w ciele?" onChange={(ev) => set('body', ev.target.value)} />
    </div>
  );

  const situationSteps: Step[] = [
    {
      title: 'Co się dzieje?',
      hint: 'Kto, co, kiedy, gdzie. Wystarczy jedno zdanie.',
      body: (
        <>
          {when}
          <textarea className="big-input" value={e.situation ?? ''} placeholder="np. piątek wieczór, sam w domu, kolega napisał, że jest (N)" onChange={(ev) => set('situation', ev.target.value)} />
          <div className="q-block"><p className="q-label">Dotyczy</p><SubstancePicker value={e.substances} onChange={(v) => set('substances', v)} /></div>
        </>
      ),
    },
    {
      title: 'Jaka myśl przyszła pierwsza?',
      hint: 'Myśl automatyczna albo obraz, który się pojawił.',
      body: (
        <>
          <textarea className="big-input" value={e.thought ?? ''} placeholder="np. jakbym wziął, mógłbym całą noc programować" onChange={(ev) => set('thought', ev.target.value)} />
          <div className="q-block">
            <p className="q-label">Moja odpowiedź na tę myśl</p>
            <textarea value={e.answer ?? ''} placeholder="Co powiedziałbym koledze z taką myślą? Co już wiem z doświadczenia?" onChange={(ev) => set('answer', ev.target.value)} />
          </div>
        </>
      ),
    },
    { title: 'Co czułem?', body: emotionBlock },
    {
      title: 'Ciało i zachowanie',
      body: (
        <>
          {bodyBlock}
          <div className="q-block">
            <p className="q-label">Co zrobiłem</p>
            <Chips options={ACTIONS} value={ACTIONS.filter((a) => (e.behavior ?? '').split(',').map((x) => x.trim()).includes(a))} onToggle={(o) => append('behavior', o)} />
            <textarea value={e.behavior ?? ''} placeholder="Co zrobiłem?" onChange={(ev) => set('behavior', ev.target.value)} />
          </div>
        </>
      ),
    },
    {
      title: 'Jak silny był głód?',
      body: <div className="card"><Scale value={e.craving} onChange={(v) => set('craving', v)} /></div>,
    },
  ];

  const slipSteps: Step[] = [
    {
      title: 'Co się stało?',
      body: (
        <>
          <div className="ave-card">
            <h3>Wpadka to nie powrót do nałogu</h3>
            <p className="small">Najgroźniejsza jest teraz myśl „i tak już wszystko zepsułem”. Opisz, co się stało, i wróć do planu jeszcze dziś. Kalendarz liczy dalej.</p>
          </div>
          {when}
          <div className="q-block"><p className="q-label">Co to było?</p><SubstancePicker value={e.substances} onChange={(v) => set('substances', v)} /></div>
          <div className="q-block"><p className="q-label">Ile, jak długo?</p>
            <input type="text" value={e.amount ?? ''} placeholder="np. 3 piwa, cały weekend" onChange={(ev) => set('amount', ev.target.value)} />
          </div>
        </>
      ),
    },
    {
      title: 'Co do tego doprowadziło?',
      hint: 'Nawrót zwykle zaczyna się dużo wcześniej niż pierwszy łyk.',
      body: (
        <>
          <div className="q-block"><p className="q-label">Co działo się wcześniej?</p>
            <textarea value={e.before ?? ''} placeholder="Gdzie byłem, z kim, jaki był dzień" onChange={(ev) => set('before', ev.target.value)} /></div>
          <div className="q-block"><p className="q-label">Jakie drobne decyzje mnie tu doprowadziły?</p>
            <textarea value={e.decisions ?? ''} placeholder="np. nie zablokowałem numeru, pojechałem z kolegami" onChange={(ev) => set('decisions', ev.target.value)} /></div>
          <div className="q-block"><p className="q-label">Co było wyzwalaczem?</p>
            <textarea value={e.trigger ?? ''} placeholder="np. telefon od kolegi, wolny piątek" onChange={(ev) => set('trigger', ev.target.value)} /></div>
        </>
      ),
    },
    {
      title: 'Myśl i emocje',
      body: (
        <>
          <div className="q-block"><p className="q-label">Jaka myśl mnie przekonała?</p>
            <textarea value={e.thought ?? ''} placeholder="np. „jedno piwo to nic”, „i tak już zacząłem”" onChange={(ev) => set('thought', ev.target.value)} /></div>
          {emotionBlock}
        </>
      ),
    },
    {
      title: 'Ciało i głód przed',
      body: (<>{bodyBlock}<div className="card"><Scale value={e.craving} onChange={(v) => set('craving', v)} /></div></>),
    },
    {
      title: 'Co teraz?',
      hint: 'Jeden mały, konkretny krok na najbliższe 24 godziny i jedna zmiana na przyszłość.',
      body: <textarea className="big-input" value={e.next ?? ''} placeholder="np. dziś śpię wcześniej, jutro mówię o tym na sesji, blokuję ten numer" onChange={(ev) => set('next', ev.target.value)} />,
    },
  ];

  const steps = isSlip ? slipSteps : situationSteps;
  const cur = steps[Math.min(step, steps.length - 1)];
  const last = step >= steps.length - 1;

  return (
    <div className="stack-lg wizard">
      <TopBar
        title={isSlip ? 'Wpadka' : 'Sytuacja'}
        back={() => (step > 0 ? setStep(step - 1) : go({ name: 'home' }))}
        right={e.id
          ? <button className="icon-btn danger" onClick={remove} aria-label="Usuń">{I.trash}</button>
          : canSave && !last ? <button className="link small" onClick={save}>Zapisz teraz</button> : undefined}
      />

      {!e.id && step === 0 && (
        <div className="seg">
          <button className={!isSlip ? 'on' : ''} onClick={() => set('kind', 'situation')}>Sytuacja / głód</button>
          <button className={isSlip ? 'on' : ''} onClick={() => set('kind', 'slip')}>Wpadka</button>
        </div>
      )}

      <div className="steps-bar" aria-label={`Krok ${step + 1} z ${steps.length}`}>
        {steps.map((_, i) => <i key={i} className={i < step ? 'done' : i === step ? 'now' : ''} />)}
      </div>

      <div className="q-head">
        <span className="q-num">{step + 1}/{steps.length}</span>
        <h2>{cur.title}</h2>
        {cur.hint && <p className="muted small">{cur.hint}</p>}
      </div>

      <div className="stack" style={{ gap: 16 }}>{cur.body}</div>

      <div className="wizard-nav">
        {step > 0 && <button className="btn" onClick={() => setStep(step - 1)}>Wstecz</button>}
        {last
          ? <button className="btn primary grow" disabled={!canSave} onClick={save}>Zapisz</button>
          : <button className="btn primary grow" onClick={() => { setStep(step + 1); window.scrollTo(0, 0); }}>Dalej</button>}
      </div>
      {last && !canSave && <p className="hint" style={{ textAlign: 'center', marginTop: -12 }}>{isSlip ? 'Zaznacz w kroku 1, co to było.' : 'Wpisz choć sytuację, myśl albo siłę głodu.'}</p>}
    </div>
  );
}
