import { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Task } from '../db';
import { dayKey, fmtDay } from '../lib';
import { compressImage } from '../native';
import { hasValidToken, queueRemoteDelete, syncTasks } from '../google';
import { I, TopBar, useApp } from '../ui';

const empty = (): Task => ({ created: Date.now(), title: '', note: '', done: false, photos: [] });

export default function Tasks() {
  const { toast, go } = useApp();
  const tasks = useLiveQuery(() => db.tasks.orderBy('created').reverse().toArray(), [], []);
  const [edit, setEdit] = useState<Task | null>(null);
  const [view, setView] = useState<string | null>(null);
  const [showDone, setShowDone] = useState(false);

  const open = tasks.filter((t) => !t.done);
  const done = tasks.filter((t) => t.done);

  if (edit) return <TaskEditor task={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); toast('Zapisane'); }} />;

  const card = (t: Task) => (
    <div key={t.id} className="card stack">
      <div className="task">
        <button className={'check' + (t.done ? ' on' : '')} aria-label="Zrobione"
          onClick={() => db.tasks.update(t.id!, { done: !t.done, updated: Date.now() })}>{t.done && I.check}</button>
        <button className="grow" style={{ textAlign: 'left' }} onClick={() => setEdit(t)}>
          <b className={t.done ? 'done-title' : ''}>{t.title || 'Kartka bez tytułu'}</b>
          <div className="tiny faint">
            dodana {fmtDay(dayKey(t.created))}
            {t.due && <>, <span style={{ color: !t.done && t.due < dayKey() ? 'var(--coral)' : undefined }}>na {fmtDay(t.due)}</span></>}
          </div>
          {t.note && <p className="small muted" style={{ marginTop: 6, whiteSpace: 'pre-wrap' }}>{t.note}</p>}
        </button>
      </div>
      {t.photos.length > 0 && (
        <div className="thumbs">
          {t.photos.map((p, i) => <img key={i} src={p} alt={`Zdjęcie kartki ${i + 1}`} onClick={() => setView(p)} />)}
        </div>
      )}
    </div>
  );

  return (
    <div className="stack-lg">
      <TopBar title="Kartki z terapii" back={() => go({ name: 'home' })} />
      <SyncBar />
      <button className="btn primary block" onClick={() => setEdit(empty())}>{I.camera} Dodaj kartkę / zadanie</button>

      {tasks.length === 0 && (
        <p className="muted" style={{ textAlign: 'center', padding: '20px 0' }}>
          Zrób zdjęcie kartki od psycholog, dopisz co masz zrobić i do kiedy.<br />Tu zobaczysz wszystkie zadania między sesjami.
        </p>
      )}

      {open.map(card)}

      {done.length > 0 && (
        <>
          <button className="link small" onClick={() => setShowDone(!showDone)}>
            {showDone ? 'Ukryj' : 'Pokaż'} zrobione ({done.length})
          </button>
          {showDone && done.map(card)}
        </>
      )}

      {view && <div className="viewer" onClick={() => setView(null)}><img src={view} alt="Kartka" /></div>}
    </div>
  );
}

function TaskEditor({ task, onClose, onSaved }: { task: Task; onClose: () => void; onSaved: () => void }) {
  const [t, setT] = useState(task);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const addPhotos = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    try {
      const imgs = await Promise.all([...files].map((f) => compressImage(f)));
      setT((p) => ({ ...p, photos: [...p.photos, ...imgs] }));
    } finally { setBusy(false); }
  };

  const save = async () => {
    const next = { ...t, updated: Date.now() };
    if (next.id) await db.tasks.put(next); else await db.tasks.add(next);
    onSaved();
  };
  const remove = async () => {
    if (!t.id || !confirm('Usunąć tę kartkę razem ze zdjęciami?')) return;
    if (t.gid) await queueRemoteDelete(t.gid);
    await db.tasks.delete(t.id);
    onClose();
  };

  return (
    <div className="stack-lg">
      <TopBar title={t.id ? 'Kartka' : 'Nowa kartka'} back={onClose}
        right={t.id ? <button className="icon-btn danger" onClick={remove} aria-label="Usuń">{I.trash}</button> : undefined} />

      <div className="card stack">
        <h3>Zdjęcia</h3>
        {t.photos.length > 0 && (
          <div className="thumbs">
            {t.photos.map((p, i) => (
              <div key={i} style={{ position: 'relative', flex: 'none' }}>
                <img src={p} alt={`Zdjęcie ${i + 1}`} />
                <button className="icon-btn" style={{ position: 'absolute', top: 4, right: 4, width: 28, height: 28 }}
                  onClick={() => setT({ ...t, photos: t.photos.filter((_, j) => j !== i) })} aria-label="Usuń zdjęcie">{I.close}</button>
              </div>
            ))}
          </div>
        )}
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { addPhotos(e.target.files); e.target.value = ''; }} />
        <button className="btn block" disabled={busy} onClick={() => fileRef.current?.click()}>
          {I.camera} {busy ? 'Przetwarzam…' : 'Zrób zdjęcie / wybierz z galerii'}
        </button>
      </div>

      <label className="field"><span>Tytuł</span>
        <input type="text" value={t.title} placeholder="np. Kwadrat decyzyjny, Tabela myśli" onChange={(e) => setT({ ...t, title: e.target.value })} />
      </label>
      <label className="field"><span>Co mam zrobić / notatka</span>
        <textarea rows={4} value={t.note ?? ''} placeholder="Polecenie od psycholog, moje przemyślenia" onChange={(e) => setT({ ...t, note: e.target.value })} />
      </label>
      <label className="field"><span>Do kiedy (np. następna sesja)</span>
        <input type="date" value={t.due ?? ''} onChange={(e) => setT({ ...t, due: e.target.value || undefined })} />
      </label>
      <label className="row">
        <input type="checkbox" checked={t.done} onChange={(e) => setT({ ...t, done: e.target.checked })} /> Zrobione
      </label>

      <button className="btn primary block" disabled={busy || (!t.title.trim() && !t.photos.length)} onClick={save}>Zapisz</button>
    </div>
  );
}

function SyncBar() {
  const { settings, go, toast } = useApp();
  const [busy, setBusy] = useState(false);
  const g = settings.google;
  const run = async (quiet = false) => {
    setBusy(true);
    try { const m = await syncTasks(); if (!quiet) toast(m); }
    catch (e) { if (!quiet) toast((e as Error).message); }
    finally { setBusy(false); }
  };
  // po otwarciu ekranu: cicha synchronizacja, jeśli mamy ważne połączenie
  useEffect(() => {
    if (g?.clientId && g.listId) hasValidToken().then((ok) => { if (ok) run(true); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!g?.clientId) {
    return (
      <button className="sync-bar" onClick={() => go({ name: 'settings' })}>
        <span className="grow"><b>Zadania Google</b><span className="tiny faint" style={{ display: 'block' }}>Połącz, żeby kartki były też w Twoich zadaniach</span></span>
        <span className="link small">Ustaw</span>
      </button>
    );
  }
  return (
    <div className="sync-bar">
      <span className="grow">
        <b>Lista „Terapia” w Zadaniach Google</b>
        <span className="tiny faint" style={{ display: 'block' }}>
          {g.lastSync ? `ostatnio ${new Date(g.lastSync).toLocaleString('pl-PL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}` : 'jeszcze nie synchronizowano'}
        </span>
      </span>
      <button className="btn" disabled={busy} onClick={() => run()}>{busy ? 'Chwila…' : 'Synchronizuj'}</button>
    </div>
  );
}
