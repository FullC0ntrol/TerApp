import { useEffect, useState } from 'react';
import { db, type Entry } from '../db';
import { EMOTIONS, HALT } from '../data';
import { pad } from '../lib';
import { Chips, I, Scale, SubstancePicker, TopBar, useApp } from '../ui';

const BODY = ['napięcie w łydkach', 'mętlik w głowie', 'ciepło na twarzy', 'przypływ energii', 'pocenie się', 'ssanie w żołądku', 'szybkie bicie serca', 'zmęczenie'];
const ACTIONS = ['zablokowałem numer', 'usunąłem aplikację', 'trening / pompki', 'serial', 'wyszedłem', 'zadzwoniłem do kogoś', 'szybko zapomniałem', 'wypiłem', 'wziąłem'];

const toLocalInput = (ts: number) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export default function EntryForm({ kind, id }: { kind: 'situation' | 'slip'; id?: number }) {
  const { go, toast } = useApp();
  const [e, setE] = useState<Entry>({ ts: Date.now(), kind, substances: [], emotions: {} });
  const [loaded, setLoaded] = useState(!id);

  useEffect(() => {
    if (id) db.entries.get(id).then((x) => { if (x) setE(x); setLoaded(true); });
  }, [id]);

  const set = <K extends keyof Entry>(k: K, v: Entry[K]) => setE((p) => ({ ...p, [k]: v }));
  const append = (k: 'body' | 'behavior', v: string) => {
    const cur = (e[k] ?? '').trim();
    set(k, cur ? (cur.includes(v) ? cur : `${cur}, ${v}`) : v);
  };
  const emotions = e.emotions ?? {};
  const toggleEmo = (name: string) => {
    const next = { ...emotions };
    if (name in next) delete next[name]; else next[name] = 5;
    set('emotions', next);
  };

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

  return (
    <div className="stack-lg">
      <TopBar
        title={isSlip ? 'Wpadka' : 'Sytuacja'}
        back={() => go({ name: 'home' })}
        right={e.id ? <button className="icon-btn danger" onClick={remove} aria-label="Usuń">{I.trash}</button> : undefined}
      />

      {!e.id && (
        <div className="seg">
          <button className={!isSlip ? 'on' : ''} onClick={() => set('kind', 'situation')}>Sytuacja / głód</button>
          <button className={isSlip ? 'on' : ''} onClick={() => set('kind', 'slip')}>Wpadka</button>
        </div>
      )}

      {isSlip && (
        <div className="card stack" style={{ borderColor: 'var(--tide-deep)' }}>
          <h3>Wpadka to nie powrót do nałogu</h3>
          <p className="small muted">Najgroźniejsza jest teraz myśl „i tak już wszystko zepsułem”. To ona zamienia jedno użycie w ciąg. Opisz, co się stało, i wróć do planu jeszcze dziś. Kalendarz liczy dalej.</p>
        </div>
      )}

      <label className="field">
        <span>Kiedy</span>
        <input type="datetime-local" value={toLocalInput(e.ts)} onChange={(ev) => ev.target.value && set('ts', new Date(ev.target.value).getTime())} />
      </label>

      <div className="field stack" style={{ gap: 6 }}>
        <span className="small muted" style={{ fontWeight: 600 }}>{isSlip ? 'Co to było?' : 'Dotyczy'}</span>
        <SubstancePicker value={e.substances} onChange={(v) => set('substances', v)} />
      </div>

      {isSlip ? (
        <>
          <label className="field"><span>Ile / jak długo?</span>
            <input type="text" value={e.amount ?? ''} placeholder="np. 3 piwa, cały weekend" onChange={(ev) => set('amount', ev.target.value)} />
          </label>
          <label className="field"><span>Co działo się wcześniej?</span>
            <textarea value={e.before ?? ''} placeholder="Gdzie byłem, z kim, jaki był dzień" onChange={(ev) => set('before', ev.target.value)} />
          </label>
          <label className="field"><span>Jakie drobne decyzje mnie tu doprowadziły?</span>
            <textarea value={e.decisions ?? ''} placeholder="np. nie zablokowałem numeru, pojechałem z kolegami, zostałem sam bez planu" onChange={(ev) => set('decisions', ev.target.value)} />
          </label>
          <label className="field"><span>Co było wyzwalaczem?</span>
            <textarea value={e.trigger ?? ''} placeholder="np. telefon od kolegi, wolny piątek, zakupy jedzenia" onChange={(ev) => set('trigger', ev.target.value)} />
          </label>
          <label className="field"><span>Jaka myśl mnie przekonała?</span>
            <textarea value={e.thought ?? ''} placeholder="np. „jedno piwo to nic”, „i tak już zacząłem”" onChange={(ev) => set('thought', ev.target.value)} />
          </label>
        </>
      ) : (
        <>
          <label className="field"><span>Sytuacja</span>
            <textarea value={e.situation ?? ''} placeholder="Kto? Co? Kiedy? Gdzie?" onChange={(ev) => set('situation', ev.target.value)} />
          </label>
          <label className="field"><span>Myśl automatyczna</span>
            <textarea value={e.thought ?? ''} placeholder="Co pierwsze przyszło mi do głowy? Jaki obraz się pojawił?" onChange={(ev) => set('thought', ev.target.value)} />
          </label>
          <label className="field"><span>Moja odpowiedź na tę myśl</span>
            <textarea value={e.answer ?? ''} placeholder="Co powiedziałbym koledze z taką myślą? Co już wiem z doświadczenia?" onChange={(ev) => set('answer', ev.target.value)} />
          </label>
        </>
      )}

      <div className="card stack">
        <h3>Czy byłem…</h3>
        <Chips options={HALT.map((h) => h.k)} value={e.halt ?? []}
          onToggle={(o) => { const cur = e.halt ?? []; set('halt', cur.includes(o) ? cur.filter((x) => x !== o) : [...cur, o]); }} />
      </div>

      <div className="card stack">
        <h3>Emocje</h3>
        <Chips options={EMOTIONS} value={Object.keys(emotions)} onToggle={toggleEmo} />
        {Object.entries(emotions).map(([name, v]) => (
          <div key={name} className="emo-row">
            <span className="small">{name}</span>
            <input type="range" min={0} max={10} value={v} onChange={(ev) => set('emotions', { ...emotions, [name]: Number(ev.target.value) })} />
            <b className="small" style={{ textAlign: 'right' }}>{v}</b>
          </div>
        ))}
      </div>

      <div className="card stack">
        <h3>Reakcja w ciele</h3>
        <Chips options={BODY} value={[]} onToggle={(o) => append('body', o)} />
        <textarea value={e.body ?? ''} placeholder="Co poczułem w ciele?" onChange={(ev) => set('body', ev.target.value)} />
      </div>

      {!isSlip && (
        <div className="card stack">
          <h3>Zachowanie</h3>
          <Chips options={ACTIONS} value={[]} onToggle={(o) => append('behavior', o)} />
          <textarea value={e.behavior ?? ''} placeholder="Co zrobiłem?" onChange={(ev) => set('behavior', ev.target.value)} />
        </div>
      )}

      <div className="card stack">
        <h3>Głód {isSlip ? 'przed' : ''}</h3>
        <Scale value={e.craving} onChange={(v) => set('craving', v)} />
      </div>

      {isSlip && (
        <label className="field"><span>Co robię w ciągu najbliższych 24 godzin i co zmienię następnym razem?</span>
          <textarea value={e.next ?? ''} placeholder="np. dziś śpię wcześniej, jutro mówię o tym na sesji, blokuję ten numer" onChange={(ev) => set('next', ev.target.value)} />
        </label>
      )}

      <button className="btn primary block" disabled={!canSave} onClick={save}>Zapisz</button>
    </div>
  );
}
