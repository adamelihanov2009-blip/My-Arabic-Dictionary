export type PartOfSpeech = 'noun' | 'verb' | 'adjective' | 'particle' | 'phrase' | 'other';
export interface Word {
  id: number;
  arabic_vocalized: string;
  arabic_plain: string;
  translation: string;
  root: string | null;
  pos: PartOfSpeech;
  note: string | null;
  repetitions: number;
  interval: number;
  ease_factor: number;
  due_at: string;
  created_at: string;
}
export interface WordInput {
  arabic_vocalized: string;
  translation: string;
  root?: string;
  pos?: PartOfSpeech;
  note?: string;
}
