import { useEffect, useState, type ReactNode } from 'react';
import type { Settings } from '../db';
import { HELPLINES, type Balance } from '../data';
import { uid, zl } from '../lib';
import { I, TopBar, useApp } from '../ui';

/** Mój plan zapobiegania nawrotom: wszystko, co ma być pod ręką w trudnym momencie. */
export default function Plan() {
  const { settings, setSettings } = useApp();
  const [s, setS] = useState<Settings>(settings);
  // zmiany zapisane gdzie indziej (np. synchronizacja Google) nie mogą zostać nadpisane starą kopią
  useEffect(() => { setS((cur) => ({ ...cur, google: settings.google })); }, [settings.google]);
  const patch = (p: Partial<Settings>) => { const n = { ...s, ...p }; setS(n); setSettings(n); };

  return (
    <div className="stack-lg">
      <TopBar title="Mój plan" sub="Twoje sposoby na trudne chwile. Najważniejsze pojawiają się w SOS." />
      <PlanSummary s={s} />

      <Section title="Jeśli… to…" count={s.plans.length} hint="Konkretny plan na konkretną sytuację działa lepiej niż ogólne postanowienie." open
        editable render={(editing) => editing ? (
          <>
            {s.plans.map((p, i) => (
              <div key={p.id} className="ifthen">
                <div className="row between">
                  <span className="tiny faint">Sytuacja {i + 1}</span>
                  <button className="link small danger" onClick={() => patch({ plans: s.plans.filter((x) => x.id !== p.id) })}>Usuń</button>
                </div>
                <label className="if-line"><b>Jeśli</b>
                  <textarea rows={2} value={p.when} onChange={(e) => patch({ plans: s.plans.map((x) => x.id === p.id ? { ...x, when: e.target.value } : x) })} />
                </label>
                <label className="if-line"><b>to</b>
                  <textarea rows={2} value={p.then} onChange={(e) => patch({ plans: s.plans.map((x) => x.id === p.id ? { ...x, then: e.target.value } : x) })} />
                </label>
              </div>
            ))}
            <button className="btn block" onClick={() => patch({ plans: [...s.plans, { id: uid(), when: '', then: '' }] })}>{I.plus} Dodaj sytuację</button>
          </>
        ) : (
          <div className="rule-list">
            {s.plans.filter((p) => p.when.trim()).map((p) => (
              <div key={p.id} className="rule">
                <p className="rule-if"><span>Jeśli</span> {p.when}</p>
                <p className="rule-then"><span>to</span> {p.then || <i className="faint">dopisz, co robisz</i>}</p>
              </div>
            ))}
          </div>
        )} />

      <Section title="Myśli, które mnie przekonują" count={s.thoughts.length} hint="Myśl przyzwalająca i Twoja odpowiedź na nią. Odpowiedź przeczytasz w SOS, kiedy myśl wróci."
        editable render={(editing) => editing ? (
          <>
            {s.thoughts.map((t) => (
              <div key={t.id} className="ifthen">
                <div className="row between">
                  <textarea rows={1} className="thought-in grow" value={t.thought} placeholder="Myśl" onChange={(e) => patch({ thoughts: s.thoughts.map((x) => x.id === t.id ? { ...x, thought: e.target.value } : x) })} />
                  <button className="icon-btn" style={{ width: 34, height: 34 }} aria-label="Usuń" onClick={() => patch({ thoughts: s.thoughts.filter((x) => x.id !== t.id) })}>{I.close}</button>
                </div>
                <textarea rows={2} value={t.answer} placeholder="Moja odpowiedź: co naprawdę dzieje się potem? Co już wiem z doświadczenia?"
                  onChange={(e) => patch({ thoughts: s.thoughts.map((x) => x.id === t.id ? { ...x, answer: e.target.value } : x) })} />
              </div>
            ))}
            <button className="btn block" onClick={() => patch({ thoughts: [...s.thoughts, { id: uid(), thought: '', answer: '' }] })}>{I.plus} Dodaj myśl</button>
          </>
        ) : (
          <div className="rule-list">
            {s.thoughts.filter((t) => t.thought.trim()).map((t) => (
              <div key={t.id} className="rule">
                <p className="rule-quote">„{t.thought}”</p>
                {t.answer ? <p className="rule-then">{t.answer}</p> : <span className="tag-todo">dopisz odpowiedź</span>}
              </div>
            ))}
          </div>
        )} />

      <Section title="Do kogo mogę zadzwonić" hint="Osoba, która wie o terapii i odbierze. Wystarczy jedna.">
        <Contacts s={s} patch={patch} />
        <div className="stack" style={{ gap: 8, marginTop: 6 }}>
          {HELPLINES.map((h) => (
            <a key={h.phone} className="call" href={`tel:${h.phone}`}>
              <span className="grow"><b>{h.name}</b><span className="tiny faint" style={{ display: 'block' }}>{h.note}</span></span>
              <span className="num-call">{h.phone.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3')}</span>
            </a>
          ))}
        </div>
      </Section>

      <Section title="Kwadrat decyzyjny" hint="Z kartki od psycholog. Dopisuj, co odkrywasz – szczególnie minusy brania, które łatwo umykają.">
        <BalanceGrid b={s.balance} onChange={(balance) => patch({ balance })} />
      </Section>

      <Section title="Cel i nagrody" hint="Odkładane pieniądze mają mieć konkretny cel. Nagradzaj się za kolejne dni – to jedna z najlepiej zbadanych metod przy stymulantach.">
        <div className="row">
          <label className="field grow"><span>Na co odkładam</span>
            <input type="text" value={s.goal?.name ?? ''} placeholder="np. nowe słuchawki, wyjazd" onChange={(e) => patch({ goal: { name: e.target.value, price: s.goal?.price ?? 0 } })} />
          </label>
          <label className="field" style={{ width: 110 }}><span>Kwota</span>
            <input type="number" inputMode="numeric" value={s.goal?.price || ''} placeholder="zł" onChange={(e) => patch({ goal: { name: s.goal?.name ?? '', price: Number(e.target.value) || 0 } })} />
          </label>
        </div>
        {s.goal && s.goal.price > 0 && <p className="tiny faint">Postęp zobaczysz na ekranie Start ({zl(s.goal.price)}).</p>}
        <div className="stack" style={{ gap: 8, marginTop: 4 }}>
          {s.rewards.map((r) => (
            <div key={r.id} className="row">
              <span className="reward-days">{r.days} dni</span>
              <input type="text" value={r.what} placeholder="Nagroda, np. kino, dobra kolacja"
                onChange={(e) => patch({ rewards: s.rewards.map((x) => x.id === r.id ? { ...x, what: e.target.value } : x) })} />
            </div>
          ))}
        </div>
      </Section>

      <Section title="Warto wiedzieć">
        <Knowledge />
      </Section>
    </div>
  );
}

function Section({ title, hint, open, children, count, editable, render }: {
  title: string; hint?: string; open?: boolean; children?: ReactNode; count?: number;
  editable?: boolean; render?: (editing: boolean) => ReactNode;
}) {
  const [editing, setEditing] = useState(false);
  return (
    <details className="card plan-sec" open={open}>
      <summary>
        <span className="row" style={{ gap: 8 }}>{title}{count != null && <span className="count-pill">{count}</span>}</span>
        <span className="chev-down">{I.back}</span>
      </summary>
      <div className="stack" style={{ marginTop: 12 }}>
        {hint && <p className="hint">{hint}</p>}
        {render ? render(editing) : children}
        {editable && (
          <button className={'btn ' + (editing ? 'primary' : 'ghost')} onClick={() => setEditing(!editing)}>
            {editing ? 'Gotowe' : <>{I.pen} Edytuj</>}
          </button>
        )}
      </div>
    </details>
  );
}

function PlanSummary({ s }: { s: Settings }) {
  const answered = s.thoughts.filter((t) => t.thought.trim() && t.answer.trim()).length;
  const items = [
    { n: s.plans.filter((p) => p.when.trim() && p.then.trim()).length, l: 'planów na sytuacje' },
    { n: answered, l: `z ${s.thoughts.length} myśli z odpowiedzią` },
    { n: s.contacts.length, l: s.contacts.length === 1 ? 'zaufana osoba' : 'zaufanych osób' },
  ];
  return (
    <div className="plan-summary">
      {items.map((it) => <div key={it.l}><b>{it.n}</b><span>{it.l}</span></div>)}
    </div>
  );
}

function Contacts({ s, patch }: { s: Settings; patch: (p: Partial<Settings>) => void }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  return (
    <>
      {s.contacts.map((c) => (
        <div key={c.id} className="row">
          <a className="call grow" href={`tel:${c.phone}`}>
            <span className="grow"><b>{c.name}</b></span>
            <span className="num-call">{c.phone}</span>
          </a>
          <button className="icon-btn" style={{ width: 36, height: 36 }} aria-label="Usuń" onClick={() => patch({ contacts: s.contacts.filter((x) => x.id !== c.id) })}>{I.close}</button>
        </div>
      ))}
      <div className="row">
        <input type="text" value={name} placeholder="Imię" onChange={(e) => setName(e.target.value)} />
        <input type="text" inputMode="tel" value={phone} placeholder="Telefon" onChange={(e) => setPhone(e.target.value)} />
        <button className="btn" disabled={!name.trim() || !phone.trim()} onClick={() => {
          patch({ contacts: [...s.contacts, { id: uid(), name: name.trim(), phone: phone.replace(/\s/g, '') }] });
          setName(''); setPhone('');
        }}>Dodaj</button>
      </div>
    </>
  );
}

function BalanceGrid({ b, onChange }: { b: Balance; onChange: (b: Balance) => void }) {
  const box = (k: keyof Balance, title: string, tone: string) => (
    <div className={'quad ' + tone}>
      <b>{title}</b>
      <ul>
        {b[k].map((it, i) => (
          <li key={i}>
            <span>{it}</span>
            <button aria-label="Usuń" onClick={() => onChange({ ...b, [k]: b[k].filter((_, j) => j !== i) })}>×</button>
          </li>
        ))}
      </ul>
      <AddLine onAdd={(v) => onChange({ ...b, [k]: [...b[k], v] })} />
    </div>
  );
  return (
    <div className="quads">
      {box('proAbst', 'Plusy abstynencji', 'good')}
      {box('conAbst', 'Minusy abstynencji', '')}
      {box('proUse', 'Plusy brania / picia', '')}
      {box('conUse', 'Minusy brania / picia', 'good')}
    </div>
  );
}

function AddLine({ onAdd }: { onAdd: (v: string) => void }) {
  const [v, setV] = useState('');
  const add = () => { if (v.trim()) { onAdd(v.trim()); setV(''); } };
  return (
    <input type="text" className="add-line" value={v} placeholder="+ dopisz"
      onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} onBlur={add} />
  );
}

const CARDS = [
  {
    t: 'Głód to fala',
    d: 'Głód narasta, osiąga szczyt i opada, zwykle w ciągu kilkudziesięciu minut. Nie trzeba go spełniać ani z nim walczyć. Każda przeczekana fala osłabia następne.',
  },
  {
    t: 'Wpadka to nie powrót do nałogu',
    d: 'Jednorazowe użycie po przerwie to wpadka. Groźne jest dopiero myślenie „i tak już wszystko zepsułem”, bo to ono zamienia wpadkę w ciąg. Zatrzymaj się, opisz ją i wróć do planu jeszcze tego samego dnia.',
  },
  {
    t: 'Niepozorne decyzje',
    d: 'Nawrót zwykle zaczyna się dużo wcześniej: „przejadę się z kolegami”, „nie zablokuję tego numeru”, „zajrzę tylko do sklepu”. Każda osobno wygląda niewinnie, razem prowadzą do sytuacji wysokiego ryzyka.',
  },
  {
    t: 'Głodny, zły, samotny, zmęczony',
    d: 'Te cztery stany najczęściej poprzedzają głód. Zanim podejmiesz decyzję, sprawdź, czy któregoś z nich nie trzeba najpierw zaspokoić.',
  },
  {
    t: 'Przewiń film do końca',
    d: 'Myśli przyzwalające pokazują tylko początek: pierwsze piwo, pierwszą kreskę. Przewiń dalej – noc, następny dzień, zjazd, pieniądze, wstyd. Tak to się zwykle kończyło, prawda?',
  },
  {
    t: 'Trzy mechanizmy uzależnienia',
    d: 'W polskiej terapii mówi się o nałogowym regulowaniu uczuć (substancja zamiast radzenia sobie z emocjami), iluzji i zaprzeczaniu (umysł zniekształca obraz problemu) oraz rozproszeniu Ja. Dzienniczek i tabela myśli pomagają je zauważać.',
  },
];

function Knowledge() {
  return (
    <div className="stack" style={{ gap: 14 }}>
      {CARDS.map((c) => (
        <div key={c.t} className="know">
          <h3>{c.t}</h3>
          <p className="small muted">{c.d}</p>
        </div>
      ))}
      <p className="tiny faint">Ta aplikacja nie zastępuje terapii. W razie zagrożenia życia dzwoń pod 112.</p>
    </div>
  );
}
