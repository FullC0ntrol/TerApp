import type { DiaryDay, Entry, Settings } from './db';

export const pad = (n: number) => String(n).padStart(2, '0');

export function dayKey(d: Date | number = new Date()): string {
  const x = typeof d === 'number' ? new Date(d) : d;
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
}

export function parseDay(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(key: string, n: number): string {
  const d = parseDay(key);
  d.setDate(d.getDate() + n);
  return dayKey(d);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((parseDay(b).getTime() - parseDay(a).getTime()) / 86400000);
}

const DOW = ['niedz.', 'pon.', 'wt.', 'śr.', 'czw.', 'pt.', 'sob.'];
const DOW_LONG = ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'];
const MON = ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'];
export const MONTHS_LONG = ['Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień'];
export const DOW_SHORT = DOW;
export const DOW_NAMES = DOW_LONG;

export function fmtDay(key: string, long = false): string {
  const d = parseDay(key);
  return `${long ? DOW_LONG[d.getDay()] : DOW[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`;
}

export function fmtTime(ts: number): string {
  const d = new Date(ts);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function plural(n: number, one: string, few: string, many: string) {
  if (n === 1) return one;
  const l = n % 10, l2 = n % 100;
  if (l >= 2 && l <= 4 && !(l2 >= 12 && l2 <= 14)) return few;
  return many;
}

export function zl(n: number) {
  return `${Math.round(n).toLocaleString('pl-PL')} zł`;
}

/** Zbiór dni (YYYY-MM-DD), w których było użycie danej substancji */
export function useDays(diary: DiaryDay[], entries: Entry[], s: Settings) {
  const A = new Set<string>();
  const N = new Set<string>();
  for (const d of diary) {
    if (d.usedA) A.add(d.date);
    if (d.usedN) N.add(d.date);
  }
  for (const e of entries) {
    if (e.kind !== 'slip') continue;
    const k = dayKey(e.ts);
    if (e.substances.includes('A')) A.add(k);
    if (e.substances.includes('N')) N.add(k);
  }
  if (s.lastA) A.add(s.lastA);
  if (s.lastN) N.add(s.lastN);
  return { A, N };
}

function lastOf(set: Set<string>): string | null {
  let best: string | null = null;
  for (const k of set) if (!best || k > best) best = k;
  return best;
}

export function computeStats(diary: DiaryDay[], entries: Entry[], s: Settings, today = dayKey()) {
  const { A, N } = useDays(diary, entries, s);
  const lastA = lastOf(A);
  const lastN = lastOf(N);
  // Pełne dni od ostatniego użycia (dzień użycia się nie liczy)
  const streakA = lastA ? Math.max(0, daysBetween(lastA, today)) : null;
  const streakN = lastN ? Math.max(0, daysBetween(lastN, today)) : null;

  // Pieniądze: każdy zakończony dzień od startu bez użycia (dziś liczymy dopiero od jutra)
  let saved = 0;
  let cleanDays = 0;
  let totalDays = 0;
  for (let k = s.startDate; k < today; k = addDays(k, 1)) {
    totalDays++;
    const a = A.has(k), n = N.has(k);
    if (!a) saved += s.perDayA;
    if (!n) saved += s.perDayN;
    if (!a && !n) cleanDays++;
  }
  return { A, N, lastA, lastN, streakA, streakN, saved, cleanDays, totalDays };
}

/** Najwyższa odnotowana siła głodu w danym dniu */
export function cravingByDay(entries: Entry[]) {
  const m = new Map<string, number>();
  for (const e of entries) {
    const vals = [e.craving, ...(e.curve?.map((c) => c.v) ?? [])].filter((v): v is number => typeof v === 'number');
    if (!vals.length) continue;
    const k = dayKey(e.ts);
    m.set(k, Math.max(m.get(k) ?? 0, ...vals));
  }
  return m;
}

export function uid() {
  return Math.random().toString(36).slice(2, 10);
}
