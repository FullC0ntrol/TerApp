import Dexie, { type EntityTable } from 'dexie';
import {
  DEFAULT_BALANCE, DEFAULT_DISTRACTIONS, DEFAULT_PER_DAY_A, DEFAULT_PER_DAY_N, DEFAULT_PLANS, DEFAULT_REASONS,
  DEFAULT_REWARDS, DEFAULT_SYMPTOMS, DEFAULT_THOUGHTS,
  type Balance, type Contact, type IfThen, type Reward, type Symptom, type ThoughtCard,
} from './data';

export type Substance = 'A' | 'N';

export type Entry = {
  id?: number;
  ts: number; // ms
  kind: 'situation' | 'sos' | 'slip';
  substances: Substance[];
  craving?: number; // 0–10 (dla SOS: wartość początkowa)
  cravingEnd?: number; // SOS: wartość końcowa
  curve?: { t: number; v: number }[]; // SOS: minuta, siła głodu
  situation?: string;
  thought?: string;
  emotions?: Record<string, number>;
  body?: string;
  behavior?: string;
  // wpadka
  before?: string;
  trigger?: string;
  amount?: string;
  next?: string;
  usedDistractions?: string[];
  halt?: string[]; // głodny / zły / samotny / zmęczony
  answer?: string; // odpowiedź na myśl automatyczną
  decisions?: string; // wpadka: niepozorne decyzje wcześniej
  tape?: string; // SOS: przewinięty film – co by było potem
};

export type DiaryDay = {
  date: string; // YYYY-MM-DD
  marks: Record<string, '+' | '-'>;
  usedA: boolean;
  usedN: boolean;
  note?: string;
  sleep?: number; // 0–10
  good?: string; // jedna rzecz, która poszła dobrze
  updated: number;
};

export type Task = {
  id?: number;
  created: number;
  title: string;
  note?: string;
  due?: string; // YYYY-MM-DD
  done: boolean;
  photos: string[]; // data URL (JPEG)
  updated?: number; // ms, do synchronizacji z Zadaniami Google
  gid?: string; // id zadania w Google Tasks
  noSync?: boolean; // usunięte w Google, zostaje tylko tutaj
};

export type Settings = {
  onboarded: boolean;
  startDate: string; // od kiedy liczymy pieniądze
  lastA: string | null;
  lastN: string | null;
  perDayA: number;
  perDayN: number;
  symptoms: Symptom[];
  distractions: string[];
  reasons: string[];
  plans: IfThen[];
  thoughts: ThoughtCard[];
  contacts: Contact[];
  balance: Balance;
  goal: { name: string; price: number } | null;
  rewards: Reward[];
  reminders: {
    diary: boolean;
    diaryTime: string; // HH:MM
    risk: boolean;
    riskDays: number[]; // 0=nd ... 6=sob
    riskTime: string;
    backup: boolean;
  };
  lastBackup?: number;
  google?: { clientId: string; listId?: string; lastSync?: number; email?: string };
};

export function defaultSettings(today: string): Settings {
  return {
    onboarded: false,
    startDate: today,
    lastA: null,
    lastN: null,
    perDayA: DEFAULT_PER_DAY_A,
    perDayN: DEFAULT_PER_DAY_N,
    symptoms: DEFAULT_SYMPTOMS,
    distractions: DEFAULT_DISTRACTIONS,
    reasons: DEFAULT_REASONS,
    plans: DEFAULT_PLANS,
    thoughts: DEFAULT_THOUGHTS,
    contacts: [],
    balance: DEFAULT_BALANCE,
    goal: null,
    rewards: DEFAULT_REWARDS,
    reminders: {
      diary: true,
      diaryTime: '21:30',
      risk: true,
      riskDays: [5, 6, 0], // piątek, sobota, niedziela
      riskTime: '18:30',
      backup: true,
    },
  };
}

class DB extends Dexie {
  entries!: EntityTable<Entry, 'id'>;
  diary!: EntityTable<DiaryDay, 'date'>;
  tasks!: EntityTable<Task, 'id'>;
  kv!: EntityTable<{ key: string; value: unknown }, 'key'>;
  constructor() {
    super('dzienniczek');
    this.version(1).stores({
      entries: '++id, ts, kind',
      diary: 'date',
      tasks: '++id, created, done',
      kv: 'key',
    });
  }
}

export const db = new DB();

export async function getSettings(today: string): Promise<Settings> {
  const row = await db.kv.get('settings');
  const base = defaultSettings(today);
  if (!row) return base;
  const v = row.value as Partial<Settings>;
  return { ...base, ...v, reminders: { ...base.reminders, ...(v.reminders ?? {}) } };
}

export async function saveSettings(s: Settings) {
  await db.kv.put({ key: 'settings', value: s });
}

// Prośba do przeglądarki/WebView, by nie czyścić danych przy braku miejsca
export function requestPersistence() {
  try {
    navigator.storage?.persist?.();
  } catch { /* brak wsparcia */ }
}
