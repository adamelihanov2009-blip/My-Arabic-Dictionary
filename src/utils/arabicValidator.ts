import {removeHarakat} from '../services/arabicGuard';

export {removeHarakat, validateGeneratedWord, buildAllowedWordGrammar, TRAINER_SYSTEM, TRAINER_GBNF} from '../services/arabicGuard';

export function findInvalidArabicWords(text: string, canonicalWords: Map<string, string>): string[] {
  const tokens = text.match(/[\u0600-\u06FF]+/g) ?? [];
  return [...new Set(tokens.filter(token => {
    const expected = canonicalWords.get(removeHarakat(token));
    return !expected || token.normalize('NFC') !== expected.normalize('NFC');
  }))];
}
