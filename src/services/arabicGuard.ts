const DIACRITICS = /[\\u064B-\\u065F\\u0670\\u06D6-\\u06ED]/g;

export function removeHarakat(text: string): string {
  return text.normalize('NFD').replace(DIACRITICS, '').replace(/\\u0640/g, '').normalize('NFC');
}
export function hasArabic(text: string): boolean { return /[\\u0600-\\u06FF]/.test(text); }
export function validateGeneratedWord(arabic: string, allowedPlainWords: Set<string>): boolean {
  if (!arabic || !hasArabic(arabic) || /[A-Za-z0-9]/.test(arabic)) return false;
  return allowedPlainWords.has(removeHarakat(arabic).trim());
}
export function findUnknownArabicWords(text: string, allowedPlainWords: Set<string>): string[] {
  const tokens = text.match(/[\\u0600-\\u06FF]+/g) ?? [];
  return [...new Set(tokens.map(removeHarakat).filter(token => token.length > 0 && !allowedPlainWords.has(token)))];
}
export const TRAINER_SYSTEM = 'Ты офлайн-тренажёр арабского языка. Используй только арабские слова из переданного закрытого словаря. Не придумывай новые арабские слова и не утверждай, что харакаты точны, если это не проверено. Объясняй по-русски. Если данных словаря недостаточно, честно скажи об этом.';
export const TRAINER_GBNF = String.raw`root ::= "ОТВЕТ:" ws content*
ws ::= [ \\t]*
content ::= [^\\n] | "\\n"`;

export function buildAllowedWordGrammar(words: string[]): string {
  const unique = [...new Set(words.map(removeHarakat).filter(Boolean))];
  if (unique.length === 0) return 'root ::= "НЕТ_СЛОВ_В_СЛОВАРЕ"';
  return `root ::= ${unique.map(word => JSON.stringify(word)).join(' | ')}`;
}