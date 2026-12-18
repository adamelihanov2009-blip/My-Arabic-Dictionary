import {open, type NitroSQLiteConnection} from 'react-native-nitro-sqlite';
import type {PartOfSpeech, Word, WordInput} from '../types';

let db: NitroSQLiteConnection | null = null;
const connection = (): NitroSQLiteConnection => {
  if (!db) throw new Error('База данных ещё не инициализирована');
  return db;
};

export const stripDiacritics = (value: string): string =>
  value.normalize('NFD').replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '').replace(/\u0640/g, '').trim();

export async function initDatabase(): Promise<void> {
  if (db) return;
  db = open({name: 'arabic_dictionary.sqlite'});
  await db.executeAsync(`CREATE TABLE IF NOT EXISTS words (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    arabic_vocalized TEXT NOT NULL,
    arabic_plain TEXT NOT NULL UNIQUE,
    translation TEXT NOT NULL,
    root TEXT,
    pos TEXT NOT NULL DEFAULT 'other',
    note TEXT,
    repetitions INTEGER NOT NULL DEFAULT 0,
    interval INTEGER NOT NULL DEFAULT 0,
    ease_factor REAL NOT NULL DEFAULT 2.5,
    due_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`);
  await db.executeAsync('CREATE INDEX IF NOT EXISTS idx_words_due ON words(due_at)');
  await db.executeAsync('CREATE INDEX IF NOT EXISTS idx_words_arabic ON words(arabic_plain)');
}

export async function listWords(search = ''): Promise<Word[]> {
  const q = `%${search.trim()}%`;
  const result = await connection().executeAsync(
    'SELECT * FROM words WHERE arabic_plain LIKE ? OR arabic_vocalized LIKE ? OR translation LIKE ? ORDER BY created_at DESC',
    [q, q, q],
  );
  return result.rows._array as unknown as Word[];
}
export async function dueWords(limit = 30): Promise<Word[]> {
  const result = await connection().executeAsync(
    'SELECT * FROM words WHERE due_at <= ? ORDER BY due_at ASC LIMIT ?', [new Date().toISOString(), limit],
  );
  return result.rows._array as unknown as Word[];
}
export async function addWord(input: WordInput): Promise<void> {
  const vocalized = input.arabic_vocalized.trim();
  const plain = stripDiacritics(vocalized);
  if (!plain || !input.translation.trim()) throw new Error('Заполни арабское слово и перевод');
  await connection().executeAsync(
    'INSERT INTO words (arabic_vocalized, arabic_plain, translation, root, pos, note, due_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [vocalized, plain, input.translation.trim(), input.root?.trim() || null, input.pos ?? 'other', input.note?.trim() || null, new Date().toISOString(), new Date().toISOString()],
  );
}
export async function deleteWord(id: number): Promise<void> {
  await connection().executeAsync('DELETE FROM words WHERE id = ?', [id]);
}
export async function updateReview(word: Word, quality: number): Promise<void> {
  const q = Math.max(0, Math.min(5, quality));
  let repetitions = word.repetitions;
  let interval = word.interval;
  let ease = word.ease_factor;
  if (q < 3) { repetitions = 0; interval = 1; }
  else {
    if (repetitions === 0) interval = 1;
    else if (repetitions === 1) interval = 6;
    else interval = Math.max(1, Math.round(interval * ease));
    repetitions += 1;
  }
  ease = Math.max(1.3, ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
  const due = new Date(Date.now() + interval * 86400000).toISOString();
  await connection().executeAsync(
    'UPDATE words SET repetitions=?, interval=?, ease_factor=?, due_at=? WHERE id=?',
    [repetitions, interval, ease, due, word.id],
  );
}
export async function importWords(items: WordInput[]): Promise<{added: number; skipped: number}> {
  let added = 0; let skipped = 0;
  for (const item of items) {
    try { await addWord(item); added += 1; } catch { skipped += 1; }
  }
  return {added, skipped};
}
export async function exportWords(): Promise<Word[]> {
  const result = await connection().executeAsync('SELECT * FROM words ORDER BY id');
  return result.rows._array as unknown as Word[];
}
export function normalizePos(value: unknown): PartOfSpeech {
  const allowed: PartOfSpeech[] = ['noun', 'verb', 'adjective', 'particle', 'phrase', 'other'];
  return allowed.includes(value as PartOfSpeech) ? value as PartOfSpeech : 'other';
}