import RNFS from 'react-native-fs';
import {pick, keepLocalCopy, saveDocuments, types, errorCodes, isErrorWithCode} from '@react-native-documents/picker';
import type {WordInput} from '../types';
import {normalizePos} from '../db/database';

export async function pickTextFile(): Promise<string | null> {
  try {
    const [file] = await pick({type: [types.plainText, types.csv, types.json], allowMultiSelection: false});
    if (!file?.uri) return null;
    const [copy] = await keepLocalCopy({files: [{uri: file.uri, fileName: file.name ?? `import-${Date.now()}.txt`}], destination: 'cachesDirectory'});
    if (copy.status !== 'success') throw new Error(copy.copyError);
    const path = copy.localUri.startsWith('file://') ? copy.localUri.slice(7) : copy.localUri;
    return await RNFS.readFile(path, 'utf8');
  } catch (e) {
    if (isErrorWithCode(e) && e.code === errorCodes.OPERATION_CANCELED) return null;
    throw e;
  }
}
export async function pickGguf(): Promise<string | null> {
  try {
    const [file] = await pick({type: [types.allFiles], allowMultiSelection: false});
    if (!file?.uri) return null;
    const [copy] = await keepLocalCopy({files: [{uri: file.uri, fileName: file.name ?? `model-${Date.now()}.gguf`}], destination: 'documentDirectory'});
    if (copy.status !== 'success') throw new Error(copy.copyError);
    return copy.localUri;
  } catch (e) {
    if (isErrorWithCode(e) && e.code === errorCodes.OPERATION_CANCELED) return null;
    throw e;
  }
}
function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let value = '';
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i] ?? '';
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') { value += '"'; i += 1; }
      else quoted = !quoted;
    } else if (ch === ',' && !quoted) {
      out.push(value.trim()); value = '';
    } else value += ch;
  }
  out.push(value.trim());
  return out;
}
export function parseImport(text: string, fileName = ''): WordInput[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  if (fileName.toLowerCase().endsWith('.json') || trimmed.startsWith('[') || trimmed.startsWith('{')) {
    const parsed: unknown = JSON.parse(trimmed);
    const list: unknown[] = Array.isArray(parsed)
      ? parsed
      : typeof parsed === 'object' && parsed !== null && 'words' in parsed && Array.isArray((parsed as {words: unknown[]}).words)
        ? (parsed as {words: unknown[]}).words
        : [parsed];
    return list.flatMap((raw): WordInput[] => {
      if (typeof raw !== 'object' || raw === null) return [];
      const record = raw as Record<string, unknown>;
      const arabic = String(record.arabic_vocalized ?? record.arabic ?? record.word ?? '').trim();
      const translation = String(record.translation ?? record.meaning ?? '').trim();
      if (!arabic || !translation) return [];
      return [{
        arabic_vocalized: arabic,
        translation,
        root: String(record.root ?? ''),
        pos: normalizePos(record.pos),
        note: String(record.note ?? ''),
      }];
    });
  }
  const lines = trimmed.split(/\r?\n/).filter(Boolean);
  if (lines[0]?.toLowerCase().includes('arabic')) lines.shift();
  if (lines.some(line => line.includes(','))) {
    return lines.flatMap(line => {
      const [arabic, translation, root, pos, note] = parseCsvLine(line);
      return arabic && translation
        ? [{arabic_vocalized: arabic, translation, root, pos: normalizePos(pos), note}]
        : [];
    });
  }
  return lines.flatMap(line => {
    const parts = line.includes(' - ')
      ? line.split(/\s+-\s+/, 2).map(value => value.trim())
      : line.split(/[\t;|]/).map(value => value.trim());
    return parts[0] && parts[1]
      ? [{arabic_vocalized: parts[0], translation: parts[1], root: parts[2], pos: normalizePos(parts[3]), note: parts[4]}]
      : [];
  });
}
export async function writeJsonFile(content: string): Promise<string> {
  const path = `${RNFS.DocumentDirectoryPath}/arabic-words-${Date.now()}.json`;
  await RNFS.writeFile(path, content, 'utf8');
  return path;
}
export async function shareJsonFile(path: string): Promise<void> {
  const uri = path.startsWith('file://') ? path : `file://${path}`;
  const result = await saveDocuments({sourceUris: [uri], fileName: 'arabic-words.json', mimeType: 'application/json'});
  if (result[0]?.error) throw new Error(result[0].error);
}
