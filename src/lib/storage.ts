import type { Attempt, TestPrefs } from '../types';

const KEY_ATTEMPTS = 'javafsd-quiz:v1:attempts'; // submitted attempts, newest first
const KEY_ACTIVE = 'javafsd-quiz:v1:active'; // in-progress attempt (or absent)
const KEY_BOOKMARKS = 'javafsd-quiz:v1:bookmarks'; // bookmarked question ids
const KEY_PREFS = 'javafsd-quiz:v1:prefs'; // shuffle/feedback toggles
const MAX_ATTEMPTS = 100;

function read<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback; // corrupt JSON or storage blocked
  }
}

/** Returns false when storage is unavailable (private mode, quota). */
function write(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export const loadAttempts = () => read<Attempt[]>(KEY_ATTEMPTS, []);
export const saveAttempts = (a: Attempt[]) => write(KEY_ATTEMPTS, a.slice(0, MAX_ATTEMPTS));
export const loadActive = () => read<Attempt | null>(KEY_ACTIVE, null);
export const saveActive = (a: Attempt | null): boolean => {
  if (a) return write(KEY_ACTIVE, a);
  try {
    localStorage.removeItem(KEY_ACTIVE);
    return true;
  } catch {
    return false;
  }
};

export const loadBookmarks = () => {
  const v = read<unknown>(KEY_BOOKMARKS, []);
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
};
export const saveBookmarks = (ids: string[]) => write(KEY_BOOKMARKS, ids);

export const DEFAULT_PREFS: TestPrefs = {
  shuffleQuestions: true,
  shuffleOptions: true,
  instantFeedback: true,
  fullTestInclude: [],
};
export const loadPrefs = (): TestPrefs => ({ ...DEFAULT_PREFS, ...read<Partial<TestPrefs>>(KEY_PREFS, {}) });
export const savePrefs = (p: TestPrefs) => write(KEY_PREFS, p);
