import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { App as CapApp } from '@capacitor/app';
import { db, defaultSettings, requestPersistence, saveSettings, type Settings } from './db';
import { dayKey } from './lib';
import { AppCtx, I, type Route } from './ui';
import { isNative, onNotificationOpen, scheduleReminders } from './native';
import { initGoogle } from './google';
import Home from './screens/Home';
import Sos from './screens/Sos';
import EntryForm from './screens/EntryForm';
import Diary from './screens/Diary';
import Tasks from './screens/Tasks';
import Summary from './screens/Summary';
import SettingsScreen from './screens/Settings';
import History from './screens/History';
import Onboarding from './screens/Onboarding';
import Plan from './screens/Plan';

export default function App() {
  const row = useLiveQuery(() => db.kv.get('settings'), [], 'loading' as const);
  const [route, setRoute] = useState<Route>({ name: 'home' });
  const [sos, setSos] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<number>(0);

  const settings: Settings | null = useMemo(() => {
    if (row === 'loading') return null;
    const base = defaultSettings(dayKey());
    if (!row) return base;
    const v = row.value as Partial<Settings>;
    return { ...base, ...v, reminders: { ...base.reminders, ...(v.reminders ?? {}) } };
  }, [row]);

  const toast = useCallback((m: string) => {
    setToastMsg(m);
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 2600);
  }, []);

  const go = useCallback((r: Route) => { setRoute(r); window.scrollTo(0, 0); }, []);

  useEffect(() => { requestPersistence(); }, []);

  // Otwarcie z powiadomienia
  useEffect(() => {
    onNotificationOpen((r) => {
      if (r === 'sos') setSos(true);
      else if (r === 'diary') go({ name: 'diary' });
      else if (r === 'settings') go({ name: 'settings' });
    });
  }, [go]);

  // Przypomnienia odświeżane przy starcie (gdyby system je wyczyścił)
  const scheduled = useRef(false);
  useEffect(() => {
    if (settings?.onboarded && !scheduled.current && isNative()) {
      scheduled.current = true;
      scheduleReminders(settings).catch(() => {});
    }
  }, [settings]);

  // Biblioteka Google musi się załadować wcześniej, zanim ktoś kliknie „Synchronizuj”
  const gid = settings?.google?.clientId;
  useEffect(() => { if (gid) initGoogle(gid).catch(() => {}); }, [gid]);

  // Przycisk „wstecz” w Androidzie
  const state = useRef({ route, sos });
  state.current = { route, sos };
  useEffect(() => {
    if (!isNative()) return;
    const h = CapApp.addListener('backButton', () => {
      const { route, sos } = state.current;
      if (sos) setSos(false);
      else if (route.name !== 'home') go({ name: 'home' });
      else CapApp.minimizeApp();
    });
    return () => { h.then((x) => x.remove()); };
  }, [go]);

  if (!settings) return null;

  const setSettings = async (s: Settings) => { await saveSettings(s); };
  const ctx = { settings, setSettings, go, openSos: () => setSos(true), toast };

  if (!settings.onboarded) {
    return <AppCtx.Provider value={ctx}><Onboarding /></AppCtx.Provider>;
  }

  let screen;
  switch (route.name) {
    case 'home': screen = <Home />; break;
    case 'entry': screen = <EntryForm key={route.kind + (route.id ?? '')} kind={route.kind} id={route.id} />; break;
    case 'diary': screen = <Diary key={route.date ?? 'today'} date={route.date} />; break;
    case 'tasks': screen = <Tasks />; break;
    case 'summary': screen = <Summary />; break;
    case 'settings': screen = <SettingsScreen />; break;
    case 'history': screen = <History />; break;
    case 'plan': screen = <Plan />; break;
  }

  const tab = (name: Route['name'], label: string, icon: React.ReactNode, r: Route = { name } as Route) => (
    <button className={route.name === name ? 'on' : ''} onClick={() => go(r)}>{icon}<span>{label}</span></button>
  );

  return (
    <AppCtx.Provider value={ctx}>
      <div className="app">{screen}</div>
      <nav className="nav">
        <div className="nav-inner">
          {tab('home', 'Start', I.home)}
          {tab('diary', 'Dzienniczek', I.book)}
          <button onClick={() => go({ name: 'entry', kind: 'situation' })} aria-label="Nowy wpis">
            <span className="plus-btn">{I.plus}</span>
          </button>
          {tab('plan', 'Plan', I.compass)}
          {tab('summary', 'Tydzień', I.chart)}
        </div>
      </nav>
      {sos && <Sos onClose={() => setSos(false)} />}
      {toastMsg && <div className="toast">{toastMsg}</div>}
    </AppCtx.Provider>
  );
}
