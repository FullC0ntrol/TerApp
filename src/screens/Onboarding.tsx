import { useState } from 'react';
import { useApp } from '../ui';
import { dayKey } from '../lib';
import { scheduleReminders } from '../native';

export default function Onboarding() {
  const { settings, setSettings } = useApp();
  const today = dayKey();
  const [lastA, setLastA] = useState(settings.lastA ?? today);
  const [lastN, setLastN] = useState(settings.lastN ?? today);
  const [neverN, setNeverN] = useState(false);

  const start = async () => {
    const s = {
      ...settings,
      onboarded: true,
      startDate: today,
      lastA: lastA || null,
      lastN: neverN ? null : lastN || null,
    };
    await setSettings(s);
    scheduleReminders(s).catch(() => {});
  };

  return (
    <div className="app">
      <div className="stack-lg" style={{ paddingTop: 30 }}>
        <div className="stack">
          <h1 style={{ fontSize: 36 }}>Dzienniczek</h1>
          <p className="muted">
            Narzędzie do zadań z terapii i na chwile, gdy łapie głód. Wszystko zostaje na tym telefonie.
          </p>
        </div>

        <div className="card stack">
          <h3>Kiedy ostatnio był alkohol?</h3>
          <input type="date" value={lastA} max={today} onChange={(e) => setLastA(e.target.value)} />
          <p className="hint">Od tego dnia liczę dni bez alkoholu.</p>
        </div>

        <div className="card stack">
          <h3>Kiedy ostatnio był (N)?</h3>
          <input type="date" value={lastN} max={today} disabled={neverN} onChange={(e) => setLastN(e.target.value)} />
          <label className="row small muted">
            <input type="checkbox" checked={neverN} onChange={(e) => setNeverN(e.target.checked)} /> Nie pamiętam / nie dotyczy
          </label>
        </div>

        <div className="card stack">
          <h3>Co jest już ustawione</h3>
          <p className="small muted">
            • Objawy głodu z Twoich 4 kartek (36 pozycji, możesz edytować).<br />
            • Koszty z kartki 6: ok. {settings.perDayA} zł/dzień alkohol i {settings.perDayN} zł/dzień (N).<br />
            • Przypomnienie o dzienniczku o {settings.reminders.diaryTime} i ostrzeżenia w piątek, sobotę i niedzielę o {settings.reminders.riskTime}.
          </p>
          <p className="hint">Wszystko zmienisz w Ustawieniach.</p>
        </div>

        <button className="btn primary block" onClick={start}>Zaczynam</button>
      </div>
    </div>
  );
}
