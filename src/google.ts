// Synchronizacja kartek z terapii z Zadaniami Google (lista „Terapia”).
import { SocialLogin } from '@capgo/capacitor-social-login';
import { db, getSettings, saveSettings, type Task } from './db';
import { dayKey } from './lib';

const SCOPE = 'https://www.googleapis.com/auth/tasks';
const API = 'https://tasks.googleapis.com/tasks/v1';
const LIST_NAME = 'Terapia';

let initedFor = '';

export async function initGoogle(clientId: string) {
  if (!clientId || initedFor === clientId) return;
  await SocialLogin.initialize({ google: { webClientId: clientId, mode: 'online' } });
  initedFor = clientId;
}

type Tok = { token: string; exp: number };

async function storedToken(): Promise<string | null> {
  const row = await db.kv.get('gtoken');
  const t = row?.value as Tok | undefined;
  return t && t.exp > Date.now() ? t.token : null;
}

export async function hasValidToken() {
  return !!(await storedToken());
}

/** Logowanie Google z uprawnieniem do Zadań. Zwraca token dostępu. */
export async function connectGoogle(clientId: string): Promise<string> {
  await initGoogle(clientId);
  const res = await SocialLogin.login({ provider: 'google', options: { scopes: [SCOPE] } });
  const r = res.result as { accessToken?: { token?: string } | null; profile?: { email?: string | null } };
  const token = r.accessToken?.token;
  if (!token) throw new Error('Google nie zwrócił dostępu do Zadań.');
  await db.kv.put({ key: 'gtoken', value: { token, exp: Date.now() + 55 * 60 * 1000 } satisfies Tok });
  const s = await getSettings(dayKey());
  await saveSettings({ ...s, google: { ...(s.google ?? { clientId }), clientId, email: r.profile?.email ?? s.google?.email } });
  return token;
}

export async function disconnectGoogle() {
  await db.kv.delete('gtoken');
  try { await SocialLogin.logout({ provider: 'google' }); } catch { /* nie był zalogowany */ }
  const s = await getSettings(dayKey());
  if (s.google) await saveSettings({ ...s, google: { clientId: s.google.clientId } });
  await db.tasks.toCollection().modify((t) => { delete t.gid; delete t.noSync; });
}

async function api<T>(token: string, path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(API + path, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(init.headers ?? {}) },
  });
  if (res.status === 401) { await db.kv.delete('gtoken'); throw new Error('Sesja Google wygasła – połącz ponownie.'); }
  if (!res.ok && res.status !== 404) throw new Error(`Google: błąd ${res.status}`);
  if (res.status === 204 || res.status === 404) return null as T;
  return res.json();
}

type GTask = { id: string; title?: string; notes?: string; due?: string; status: 'needsAction' | 'completed'; updated: string; deleted?: boolean };

async function ensureList(token: string, listId?: string): Promise<string> {
  type Lists = { items?: { id: string; title: string }[] };
  const lists = await api<Lists>(token, '/users/@me/lists?maxResults=100');
  const items = lists?.items ?? [];
  if (listId && items.some((l) => l.id === listId)) return listId;
  const found = items.find((l) => l.title === LIST_NAME);
  if (found) return found.id;
  const created = await api<{ id: string }>(token, '/users/@me/lists', { method: 'POST', body: JSON.stringify({ title: LIST_NAME }) });
  return created.id;
}

const toRemote = (t: Task) => ({
  title: t.title || 'Kartka z terapii',
  notes: t.note || '',
  due: t.due ? `${t.due}T00:00:00.000Z` : undefined,
  status: t.done ? 'completed' : 'needsAction',
});

/** Kolejka usunięć zrobionych w aplikacji, wysyłana przy następnej synchronizacji. */
export async function queueRemoteDelete(gid: string) {
  const row = await db.kv.get('gdeletes');
  const list = (row?.value as string[] | undefined) ?? [];
  await db.kv.put({ key: 'gdeletes', value: [...list, gid] });
}

/** Dwustronna synchronizacja. Wygrywa nowsza zmiana. Zwraca krótki opis. */
export async function syncTasks(): Promise<string> {
  const s = await getSettings(dayKey());
  if (!s.google?.clientId) throw new Error('Najpierw połącz konto Google w Ustawieniach.');
  let token = await storedToken();
  if (!token) token = await connectGoogle(s.google.clientId);

  const listId = await ensureList(token, s.google.listId);
  const base = `/lists/${encodeURIComponent(listId)}/tasks`;

  // usunięcia z aplikacji
  const delRow = await db.kv.get('gdeletes');
  for (const gid of (delRow?.value as string[] | undefined) ?? []) {
    await api(token, `${base}/${encodeURIComponent(gid)}`, { method: 'DELETE' });
  }
  await db.kv.delete('gdeletes');

  const remote: GTask[] = [];
  let pageToken = '';
  do {
    const page = await api<{ items?: GTask[]; nextPageToken?: string }>(token,
      `${base}?showCompleted=true&showHidden=true&maxResults=100${pageToken ? `&pageToken=${pageToken}` : ''}`);
    remote.push(...(page?.items ?? []));
    pageToken = page?.nextPageToken ?? '';
  } while (pageToken);
  const byId = new Map(remote.filter((r) => !r.deleted).map((r) => [r.id, r]));

  let up = 0, down = 0, added = 0;
  const local = await db.tasks.toArray();
  const linked = new Set<string>();

  for (const t of local) {
    if (t.noSync) continue;
    if (!t.gid) {
      const created = await api<GTask>(token, base, { method: 'POST', body: JSON.stringify(toRemote(t)) });
      await db.tasks.update(t.id!, { gid: created.id, updated: Date.parse(created.updated) });
      up++;
      continue;
    }
    const r = byId.get(t.gid);
    linked.add(t.gid);
    if (!r) {
      // usunięte w Google: kartkę bez zdjęć usuwamy, ze zdjęciami zostaje tylko tutaj
      if (t.photos.length) await db.tasks.update(t.id!, { gid: undefined, noSync: true });
      else await db.tasks.delete(t.id!);
      down++;
      continue;
    }
    const rUpdated = Date.parse(r.updated);
    const lUpdated = t.updated ?? 0;
    if (lUpdated > rUpdated + 1000) {
      const patched = await api<GTask>(token, `${base}/${encodeURIComponent(t.gid)}`, { method: 'PATCH', body: JSON.stringify(toRemote(t)) });
      await db.tasks.update(t.id!, { updated: Date.parse(patched.updated) });
      up++;
    } else if (rUpdated > lUpdated + 1000) {
      await db.tasks.update(t.id!, {
        title: r.title ?? '', note: r.notes ?? '', due: r.due ? r.due.slice(0, 10) : undefined,
        done: r.status === 'completed', updated: rUpdated,
      });
      down++;
    }
  }

  for (const r of byId.values()) {
    if (linked.has(r.id) || !r.title?.trim()) continue;
    await db.tasks.add({
      created: Date.parse(r.updated), title: r.title, note: r.notes ?? '', due: r.due ? r.due.slice(0, 10) : undefined,
      done: r.status === 'completed', photos: [], gid: r.id, updated: Date.parse(r.updated),
    });
    added++;
  }

  const fresh = await getSettings(dayKey());
  await saveSettings({ ...fresh, google: { ...fresh.google!, listId, lastSync: Date.now() } });
  const parts = [];
  if (up) parts.push(`wysłano ${up}`);
  if (down + added) parts.push(`pobrano ${down + added}`);
  return parts.length ? `Zsynchronizowano: ${parts.join(', ')}` : 'Wszystko aktualne';
}
