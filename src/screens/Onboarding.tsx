import { useState } from 'react';
import { SecTitle, Sea, useApp } from '../ui';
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
    <div className="app onboard">
      <section className="onboard-hero">
        <h1>Dzienniczek</h1>
        <p>Zadania z terapii i pomoc, kiedy łapie głód. Wszystko zostaje na tym telefonie.</p>
        <div className="sea" aria-hidden="true">
          <Sea layers={[
            { color: '#1f5f68', amp: 9, base: 30, periods: 4, cls: 'w1', opacity: 0.75 },
            { color: '#63c7c3', amp: 6, base: 44, periods: 6, cls: 'w2' },
          ]} />
        </div>
      </section>

      <div className="stack-lg" style={{ marginTop: 22 }}>
        <SecTitle>Od kiedy liczymy</SecTitle>
        <div className="card stack">
          <label className="field"><span><span className="dot-a" />Ostatni raz alkohol</span>
            <input type="date" value={lastA} max={today} onChange={(e) => setLastA(e.target.value)} />
          </label>
          <label className="field"><span><span className="dot-n" />Ostatni raz (N)</span>
            <input type="date" value={lastN} max={today} disabled={neverN} onChange={(e) => setLastN(e.target.value)} />
          </label>
          <label className="row small muted">
            <input type="checkbox" checked={neverN} onChange={(e) => setNeverN(e.target.checked)} /> Nie pamiętam / nie dotyczy
          </label>
        </div>

        <SecTitle>Już przygotowane z Twoich kartek</SecTitle>
        <div className="ready-list">
          <div><b>36</b><span>objawów głodu z 4 kartek</span></div>
          <div><b>{settings.perDayA + settings.perDayN} zł</b><span>dziennie zostaje w kieszeni bez picia i brania</span></div>
          <div><b>{settings.reminders.diaryTime}</b><span>przypomnienie o dzienniczku, a w pt, sob i niedz o {settings.reminders.riskTime} ostrzeżenie</span></div>
        </div>
        <p className="hint" style={{ marginTop: -12 }}>Wszystko zmienisz później w Ustawieniach.</p>

        <button className="btn primary block" onClick={start}>Zaczynam</button>
      </div>
    </div>
  );
}
