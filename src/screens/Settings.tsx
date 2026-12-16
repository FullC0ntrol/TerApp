import { useEffect, useRef, useState } from 'react';
import type { Settings } from '../db';
import { DOW_SHORT, uid } from '../lib';
import { exportBackup, importBackup, isNative, scheduleReminders } from '../native';
import { I, TopBar, useApp } from '../ui';
import { connectGoogle, disconnectGoogle, syncTasks } from '../google';

function EditList({ items, onChange, placeholder }: { items: string[]; onChange: (v: string[]) => void; placeholder: string }) {
  const [v, setV] = useState('');
  return (
    <div className="edit-list">
      {items.map((it, i) => (
        <div key={i} className="row">
          <span className="grow small">{it}</span>
          <button className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label="Usuń">{I.close}</button>
        </div>
      ))}
      <div className="row" style={{ marginTop: 8 }}>
        <input type="text" value={v} placeholder={placeholder} onChange={(e) => setV(e.target.value)} />
        <button className="btn" disabled={!v.trim()} onClick={() => { onChange([...items, v.trim()]); setV(''); }}>Dodaj</button>
      </div>
    </div>
  );
}

export default function SettingsScreen() {
  const { settings, setSettings, go, toast } = useApp();
  const [s, setS] = useState<Settings>(settings);
  // zmiany zapisane gdzie indziej (np. synchronizacja Google) nie mogą zostać nadpisane starą kopią
  useEffect(() => { setS((cur) => ({ ...cur, google: settings.google })); }, [settings.google]);
  const [newSym, setNewSym] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const patch = async (p: Partial<Settings>, reschedule = false) => {
    const next = { ...s, ...p };
    setS(next);
    await setSettings(next);
    if (reschedule) {
      try { toast(await scheduleReminders(next)); } catch { toast('Nie udało się ustawić przypomnień'); }
    }
  };
  const rem = (p: Partial<Settings['reminders']>) => patch({ reminders: { ...s.reminders, ...p } }, true);

  const backup = async () => {
    try {
      await exportBackup();
      await patch({ lastBackup: Date.now() });
    } catch (e) { toast('Nie udało się: ' + (e as Error).message); }
  };
  const restore = async (f?: File) => {
    if (!f) return;
    if (!confirm('Przywrócić kopię? Obecne dane na tym telefonie zostaną zastąpione.')) return;
    try { await importBackup(f); toast('Kopia przywrócona'); go({ name: 'home' }); }
    catch (e) { toast((e as Error).message); }
  };

  return (
    <div className="stack-lg">
      <TopBar title="Ustawienia" back={() => go({ name: 'home' })} />

      <div className="card stack">
        <h3>Przypomnienia</h3>
        {!isNative() && <p className="hint">Działają w aplikacji na Androidzie (nie w przeglądarce).</p>}
        <label className="row between">
          <span>Wieczorny dzienniczek</span>
          <input type="checkbox" checked={s.reminders.diary} onChange={(e) => rem({ diary: e.target.checked })} />
        </label>
        {s.reminders.diary && (
          <input type="time" value={s.reminders.diaryTime} onChange={(e) => e.target.value && rem({ diaryTime: e.target.value })} />
        )}
        <label className="row between" style={{ marginTop: 6 }}>
          <span>Ostrzeżenie w ryzykowne pory</span>
          <input type="checkbox" checked={s.reminders.risk} onChange={(e) => rem({ risk: e.target.checked })} />
        </label>
        {s.reminders.risk && (
          <>
            <div className="chips">
              {[1, 2, 3, 4, 5, 6, 0].map((d) => {
                const on = s.reminders.riskDays.includes(d);
                return (
                  <button key={d} className={'chip ' + (on ? 'on' : '')}
                    onClick={() => rem({ riskDays: on ? s.reminders.riskDays.filter((x) => x !== d) : [...s.reminders.riskDays, d] })}>
                    {DOW_SHORT[d]}
                  </button>
                );
              })}
            </div>
            <input type="time" value={s.reminders.riskTime} onChange={(e) => e.target.value && rem({ riskTime: e.target.value })} />
            <p className="hint">Dodaj dni, w które masz wolny wieczór.</p>
          </>
        )}
        <label className="row between" style={{ marginTop: 6 }}>
          <span>Cotygodniowe przypomnienie o kopii</span>
          <input type="checkbox" checked={s.reminders.backup} onChange={(e) => rem({ backup: e.target.checked })} />
        </label>
      </div>

      <GoogleCard s={s} patch={patch} />

      <div className="card stack">
        <h3>Kopia na Google Drive</h3>
        <p className="small muted">
          „Zapisz kopię” otworzy menu Udostępnij – wybierz <b>Dysk Google</b>. Na nowym telefonie pobierz plik z Dysku i użyj „Przywróć”.
        </p>
        {s.lastBackup && <p className="tiny faint">Ostatnia kopia: {new Date(s.lastBackup).toLocaleString('pl-PL')}</p>}
        <div className="row">
          <button className="btn primary grow" onClick={backup}>Zapisz kopię</button>
          <button className="btn grow" onClick={() => fileRef.current?.click()}>Przywróć</button>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => { restore(e.target.files?.[0]); e.target.value = ''; }} />
      </div>

      <div className="card stack">
        <h3>Liczniki i pieniądze</h3>
        <label className="field"><span>Ostatni raz alkohol</span>
          <input type="date" value={s.lastA ?? ''} onChange={(e) => patch({ lastA: e.target.value || null })} />
        </label>
        <label className="field"><span>Ostatni raz (N)</span>
          <input type="date" value={s.lastN ?? ''} onChange={(e) => patch({ lastN: e.target.value || null })} />
        </label>
        <p className="hint">Wpadki zapisane w aplikacji przesuwają licznik same.</p>
        <div className="row">
          <label className="field grow"><span>Alkohol zł/dzień</span>
            <input type="number" inputMode="decimal" value={s.perDayA} onChange={(e) => patch({ perDayA: Number(e.target.value) || 0 })} />
          </label>
          <label className="field grow"><span>(N) zł/dzień</span>
            <input type="number" inputMode="decimal" value={s.perDayN} onChange={(e) => patch({ perDayN: Number(e.target.value) || 0 })} />
          </label>
        </div>
        <label className="field"><span>Liczę oszczędności od</span>
          <input type="date" value={s.startDate} onChange={(e) => e.target.value && patch({ startDate: e.target.value })} />
        </label>
      </div>

      <details className="card">
        <summary>Co robię, gdy łapie głód ({s.distractions.length}) ›</summary>
        <div style={{ marginTop: 10 }}>
          <EditList items={s.distractions} onChange={(v) => patch({ distractions: v })} placeholder="np. wyjście z psem" />
        </div>
      </details>

      <details className="card">
        <summary>Po co to robię ({s.reasons.length}) ›</summary>
        <div style={{ marginTop: 10 }}>
          <EditList items={s.reasons} onChange={(v) => patch({ reasons: v })} placeholder="Mój powód" />
        </div>
      </details>

      <details className="card">
        <summary>Objawy w dzienniczku ({s.symptoms.filter((x) => !x.hidden).length}) ›</summary>
        <p className="hint" style={{ margin: '8px 0' }}>Wyłącz te, których nie chcesz śledzić. Nowe objawy z kolejnych kartek dodaj na dole.</p>
        {s.symptoms.map((sy) => (
          <label key={sy.id} className="row" style={{ padding: '6px 0' }}>
            <input type="checkbox" checked={!sy.hidden}
              onChange={(e) => patch({ symptoms: s.symptoms.map((x) => x.id === sy.id ? { ...x, hidden: !e.target.checked } : x) })} />
            <span className={'small ' + (sy.hidden ? 'faint' : '')}>{sy.label}</span>
          </label>
        ))}
        <div className="row" style={{ marginTop: 8 }}>
          <input type="text" value={newSym} placeholder="Nowy objaw" onChange={(e) => setNewSym(e.target.value)} />
          <button className="btn" disabled={!newSym.trim()} onClick={() => {
            patch({ symptoms: [...s.symptoms, { id: uid(), label: newSym.trim() }] }); setNewSym('');
          }}>Dodaj</button>
        </div>
      </details>

      <p className="hint" style={{ textAlign: 'center' }}>Dane są tylko na tym telefonie. Aplikacja nie wysyła ich nigdzie sama.</p>
    </div>
  );
}

function GoogleCard({ s, patch }: { s: Settings; patch: (p: Partial<Settings>) => Promise<void> }) {
  const { toast } = useApp();
  const [cid, setCid] = useState(s.google?.clientId ?? '');
  const [busy, setBusy] = useState(false);
  const connected = !!s.google?.listId;
  const connect = async () => {
    setBusy(true);
    try {
      await patch({ google: { ...(s.google ?? {}), clientId: cid.trim() } });
      await connectGoogle(cid.trim());
      toast(await syncTasks());
    } catch (e) { toast((e as Error).message || 'Nie udało się połączyć'); }
    finally { setBusy(false); }
  };
  return (
    <div className="card stack">
      <h3>Zadania Google</h3>
      <p className="small muted">Kartki z terapii trafiają do listy „Terapia” w Twoich Zadaniach Google. Odhaczenie w jednym miejscu odhacza w drugim. Zdjęcia zostają tylko w aplikacji.</p>
      {connected ? (
        <>
          <p className="small">Połączono{s.google?.email ? ` jako ${s.google.email}` : ''}.</p>
          <button className="btn ghost danger" onClick={async () => { await disconnectGoogle(); toast('Rozłączono'); }}>Rozłącz</button>
        </>
      ) : (
        <>
          <label className="field"><span>Identyfikator klienta (Web client ID)</span>
            <input type="text" value={cid} placeholder="…apps.googleusercontent.com" onChange={(e) => setCid(e.target.value)} />
          </label>
          <button className="btn primary" disabled={busy || !cid.trim().endsWith('.apps.googleusercontent.com')} onClick={connect}>
            {busy ? 'Łączę…' : 'Połącz z Google'}
          </button>
        </>
      )}
    </div>
  );
}
