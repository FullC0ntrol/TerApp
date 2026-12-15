import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { db, type Settings } from './db';

export const isNative = () => Capacitor.isNativePlatform();

const RISK_TEXTS = [
  'To jedna z Twoich ryzykownych pór. Masz plan na wieczór? Jeśli łapie głód, otwórz SOS.',
  'Wolny wieczór = uważność. Co dziś robisz zamiast? Głód przechodzi, jeśli go przeczekasz.',
  'Hej, to pora, w której zwykle kusi. Jedno dotknięcie i masz swój plan SOS.',
];

export async function scheduleReminders(s: Settings): Promise<string> {
  if (!isNative()) return 'Przypomnienia działają w aplikacji na telefonie.';
  const perm = await LocalNotifications.checkPermissions();
  if (perm.display !== 'granted') {
    const r = await LocalNotifications.requestPermissions();
    if (r.display !== 'granted') return 'Brak zgody na powiadomienia – włącz je w ustawieniach Androida.';
  }
  const pending = await LocalNotifications.getPending();
  if (pending.notifications.length) {
    await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
  }
  const list: Parameters<typeof LocalNotifications.schedule>[0]['notifications'] = [];
  const hm = (t: string) => t.split(':').map(Number) as [number, number];

  if (s.reminders.diary) {
    const [hour, minute] = hm(s.reminders.diaryTime);
    list.push({
      id: 1,
      title: 'Dzienniczek',
      body: 'Dwie minuty: jak dziś było z objawami głodu?',
      schedule: { on: { hour, minute }, repeats: true },
      extra: { route: 'diary' },
    });
  }
  if (s.reminders.risk) {
    const [hour, minute] = hm(s.reminders.riskTime);
    s.reminders.riskDays.forEach((dow, i) => {
      list.push({
        id: 10 + dow,
        title: 'Ryzykowna pora',
        body: RISK_TEXTS[i % RISK_TEXTS.length],
        // Capacitor: 1 = niedziela … 7 = sobota
        schedule: { on: { weekday: dow + 1, hour, minute }, repeats: true },
        extra: { route: 'sos' },
      });
    });
  }
  if (s.reminders.backup) {
    list.push({
      id: 30,
      title: 'Kopia zapasowa',
      body: 'Zapisz kopię dzienniczka na Google Drive (Ustawienia → Kopia).',
      schedule: { on: { weekday: 1, hour: 12, minute: 0 }, repeats: true },
      extra: { route: 'settings' },
    });
  }
  if (list.length) await LocalNotifications.schedule({ notifications: list });
  return `Ustawiono ${list.length} przypomnień.`;
}

export function onNotificationOpen(cb: (route: string) => void) {
  if (!isNative()) return;
  LocalNotifications.addListener('localNotificationActionPerformed', (a) => {
    const r = a.notification.extra?.route;
    if (typeof r === 'string') cb(r);
  });
}

/** Zapisuje plik i otwiera systemowe „Udostępnij” (np. Google Drive, Gmail). */
export async function shareFile(name: string, content: string, mime: string, title: string) {
  if (isNative()) {
    const res = await Filesystem.writeFile({
      path: name, data: content, directory: Directory.Cache, encoding: Encoding.UTF8,
    });
    await Share.share({ title, files: [res.uri], dialogTitle: title });
    return;
  }
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function exportBackup() {
  const data = {
    app: 'dzienniczek', version: 1, exported: new Date().toISOString(),
    entries: await db.entries.toArray(),
    diary: await db.diary.toArray(),
    tasks: await db.tasks.toArray(),
    kv: await db.kv.toArray(),
  };
  const d = new Date();
  const name = `dzienniczek-kopia-${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}.json`;
  await shareFile(name, JSON.stringify(data), 'application/json', 'Kopia dzienniczka');
}

export async function importBackup(file: File) {
  const data = JSON.parse(await file.text());
  if (data?.app !== 'dzienniczek') throw new Error('To nie jest plik kopii dzienniczka.');
  await db.transaction('rw', [db.entries, db.diary, db.tasks, db.kv], async () => {
    await Promise.all([db.entries.clear(), db.diary.clear(), db.tasks.clear(), db.kv.clear()]);
    await db.entries.bulkAdd(data.entries ?? []);
    await db.diary.bulkAdd(data.diary ?? []);
    await db.tasks.bulkAdd(data.tasks ?? []);
    await db.kv.bulkAdd(data.kv ?? []);
  });
}

/** Zmniejsza zdjęcie kartki, żeby nie zajmowało za dużo miejsca. */
export function compressImage(file: File, max = 1600, q = 0.7): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', q));
    };
    img.onerror = reject;
    img.src = url;
  });
}
