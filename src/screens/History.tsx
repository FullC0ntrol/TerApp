import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Entry } from '../db';
import { dayKey, fmtDay, fmtTime } from '../lib';
import { TopBar, useApp } from '../ui';

export function entryTitle(e: Entry) {
  if (e.kind === 'sos') return `SOS: głód ${e.craving ?? '?'} → ${e.cravingEnd ?? '?'}`;
  if (e.kind === 'slip') return `Wpadka${e.amount ? ': ' + e.amount : ''}`;
  return e.situation?.trim() || e.thought?.trim() || 'Sytuacja';
}

export function EntryRow({ e }: { e: Entry }) {
  const { go } = useApp();
  const cls = e.kind === 'sos' ? 'dot-sos' : e.kind === 'slip' ? 'dot-slip' : 'dot-sit';
  const sub = e.substances.length ? e.substances.join('+') : e.kind === 'sos' ? '~' : '•';
  const editable = e.kind !== 'sos';
  const detail = e.kind === 'sos'
    ? (e.usedDistractions?.length ? e.usedDistractions.join(', ') : '')
    : e.kind === 'slip' ? (e.trigger || e.before || '') : (e.thought || e.behavior || '');
  return (
    <button className="entry" style={{ width: '100%', textAlign: 'left' }}
      onClick={() => editable && go({ name: 'entry', kind: e.kind as 'situation' | 'slip', id: e.id })}>
      <span className={'dot ' + cls}>{sub}</span>
      <div className="grow" style={{ minWidth: 0 }}>
        <div className="row between">
          <b style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{entryTitle(e)}</b>
          {e.craving != null && e.kind !== 'sos' && <span className="tiny faint" style={{ flex: 'none' }}>głód {e.craving}</span>}
        </div>
        <div className="tiny faint">{fmtDay(dayKey(e.ts))}, {fmtTime(e.ts)}</div>
        {detail && <p className="small muted" style={{ marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{detail}</p>}
      </div>
    </button>
  );
}

export default function History() {
  const { go } = useApp();
  const entries = useLiveQuery(() => db.entries.orderBy('ts').reverse().toArray(), [], []);
  return (
    <div className="stack-lg">
      <TopBar title="Wszystkie wpisy" back={() => go({ name: 'home' })} />
      {entries.length === 0 && <p className="muted">Na razie pusto.</p>}
      <div className="card" style={{ paddingTop: 4, paddingBottom: 4 }}>
        {entries.map((e) => <EntryRow key={e.id} e={e} />)}
      </div>
    </div>
  );
}
