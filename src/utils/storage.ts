import { ALL_CATEGORY_IDS } from '../constants/categories';
import {
  ActiveQuizSession,
  AppPreferences,
  CompletedMatchSummary,
  QuestionBankPayload,
  QuizConfig,
} from '../types';

const KEYS = {
  CONFIG: 'rtq_config_v1',
  PREFS: 'rtq_prefs_v1',
  SEEN_IDS: 'rtq_seen_ids_v1',
  ACTIVE_SESSION: 'rtq_active_session_v1',
  MATCHES: 'rtq_matches_v1',
};

export const DEFAULT_CONFIG: QuizConfig = {
  playerCount: 2,
  player1Name: 'Player 1',
  player2Name: 'Player 2',
  answerFormat: 'multiple_choice',
  timerEnabled: false,
  timerSeconds: 30,
  structureMode: 'shuffled',
  totalQuestions: 15,
  questionsPerCategory: 5,
  selectedCategories: [...ALL_CATEGORY_IDS],
  selectedDifficulties: ['easy', 'medium', 'hard'],
};

export const DEFAULT_PREFS: AppPreferences = {
  theme: 'dark',
  textSize: 'normal',
  soundEnabled: true,
};

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadQuizConfig(): QuizConfig {
  const saved = safeReadJson<Partial<QuizConfig>>(KEYS.CONFIG, {});
  return {
    ...DEFAULT_CONFIG,
    ...saved,
    selectedCategories:
      Array.isArray(saved.selectedCategories) && saved.selectedCategories.length > 0
        ? saved.selectedCategories
        : [...ALL_CATEGORY_IDS],
    selectedDifficulties:
      Array.isArray(saved.selectedDifficulties) && saved.selectedDifficulties.length > 0
        ? saved.selectedDifficulties
        : ['easy', 'medium', 'hard'],
  };
}

export function saveQuizConfig(config: QuizConfig): void {
  safeWriteJson(KEYS.CONFIG, config);
}

export function loadPreferences(): AppPreferences {
  const saved = safeReadJson<Partial<AppPreferences>>(KEYS.PREFS, {});
  return { ...DEFAULT_PREFS, ...saved };
}

export function savePreferences(prefs: AppPreferences): void {
  safeWriteJson(KEYS.PREFS, prefs);
}

export function loadSeenQuestionIds(): string[] {
  const arr = safeReadJson<string[]>(KEYS.SEEN_IDS, []);
  return Array.isArray(arr) ? arr : [];
}

export function markQuestionIdsSeen(newIds: string[]): string[] {
  if (newIds.length === 0) return loadSeenQuestionIds();
  const existing = loadSeenQuestionIds();
  const newSet = new Set(newIds);
  // Move newly seen IDs to the tail so head always represents oldest-seen
  const filtered = existing.filter((id) => !newSet.has(id));
  const updated = [...filtered, ...newIds];
  safeWriteJson(KEYS.SEEN_IDS, updated);
  return updated;
}

export function resetSeenQuestionIds(): void {
  safeWriteJson(KEYS.SEEN_IDS, []);
}

export function loadActiveSession(): ActiveQuizSession | null {
  return safeReadJson<ActiveQuizSession | null>(KEYS.ACTIVE_SESSION, null);
}

export function saveActiveSession(session: ActiveQuizSession | null): void {
  if (!session) {
    try {
      window.localStorage.removeItem(KEYS.ACTIVE_SESSION);
    } catch {
      // ignore
    }
    return;
  }
  safeWriteJson(KEYS.ACTIVE_SESSION, session);
}

export function loadMatchHistory(): CompletedMatchSummary[] {
  const arr = safeReadJson<CompletedMatchSummary[]>(KEYS.MATCHES, []);
  return Array.isArray(arr) ? arr : [];
}

export function appendCompletedMatch(match: CompletedMatchSummary): CompletedMatchSummary[] {
  const existing = loadMatchHistory();
  if (existing.some((m) => m.id === match.id)) {
    return existing;
  }
  const updated = [match, ...existing];
  safeWriteJson(KEYS.MATCHES, updated);
  return updated;
}

export function resetMatchHistory(): void {
  safeWriteJson(KEYS.MATCHES, []);
}

// IndexedDB secondary offline cache for the full 7,785-question JSON payload
const IDB_NAME = 'RoadTripQuizOfflineDB';
const IDB_STORE = 'questionBank';
const IDB_KEY = 'primary_v1';

function openIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = window.indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function readBankFromIdb(): Promise<QuestionBankPayload | null> {
  try {
    const db = await openIdb();
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const getReq = store.get(IDB_KEY);
      getReq.onsuccess = () => resolve((getReq.result as QuestionBankPayload) || null);
      getReq.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

async function writeBankToIdb(payload: QuestionBankPayload): Promise<void> {
  try {
    const db = await openIdb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put(payload, IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore IDB errors in restricted contexts
  }
}

export async function loadOfflineQuestionBank(): Promise<{
  bank: QuestionBankPayload;
  cachedInDeviceDb: boolean;
}> {
  // Check IndexedDB first for instant offline boot, and refresh from bundled asset if newer/missing
  const cached = await readBankFromIdb();
  try {
    const res = await fetch('./data/questions.json');
    if (res.ok) {
      const fresh = (await res.json()) as QuestionBankPayload;
      await writeBankToIdb(fresh);
      return { bank: fresh, cachedInDeviceDb: true };
    }
  } catch {
    // Offline fallback to IndexedDB
  }

  if (cached) {
    return { bank: cached, cachedInDeviceDb: true };
  }
  throw new Error('Unable to load question bank. Please connect once on Wi-Fi to cache questions.');
}
