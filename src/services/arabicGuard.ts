const DIACRITICS = /[\u064B-\u065F\u0670\u06D6-\u06ED]/g;
export function removeHarakat(text: string): string {
  return text.normalize('NFD').replace(DIACRITICS, '').replace(/\u0640/g, '').normalize('NFC');
}
export function hasArabic(text: string): boolean { return /[\u0600-\u06FF]/.test(text); }
export function validateGeneratedWord(arabic: string, allowedPlainWords: Set<string>): boolean {
  if (!arabic || !hasArabic(arabic)) return false;
  if (/[A-Za-z0-9]/.test(arabic)) return false;
  return allowedPlainWords.has(removeHarakat(arabic).trim());
}
export const TRAINER_SYSTEM = 'Ты офлайн-тренажёр арабского языка. Используй только слова из переданного словаря. Не придумывай новые арабские слова и не утверждай, что харакаты точны, если это не проверено. Объясняй по-русски. Если данных словаря недостаточно, честно скажи об этом.';
