import React, {useCallback, useEffect, useState} from 'react';
import {Alert, ScrollView, StyleSheet, Text, View} from 'react-native';
import {exportWords} from '../db/database';
import {askLocal, hasModel, releaseModel} from '../services/modelService';
import {findUnknownArabicWords, removeHarakat, TRAINER_SYSTEM} from '../services/arabicGuard';
import {Button, Empty, Field, Screen} from '../ui/components';
import {colors} from '../ui/theme';
type Mode = 'translate' | 'dialogue' | 'explain';
export function TrainerScreen(): React.JSX.Element {
  const [mode, setMode] = useState<Mode>('translate'); const [prompt, setPrompt] = useState(''); const [answer, setAnswer] = useState(''); const [busy, setBusy] = useState(false); const [available, setAvailable] = useState(false);
  const refresh = useCallback(() => {hasModel().then(setAvailable).catch(() => setAvailable(false));}, []);
  useEffect(() => {refresh(); return () => {releaseModel().catch(() => undefined);};}, [refresh]);
  const run = async (): Promise<void> => {
    if (!prompt.trim()) return;
    setBusy(true); setAnswer('');
    try {
      if (!(await hasModel())) throw new Error('Сначала добавь GGUF-модель в настройках');
      const words = (await exportWords()).slice(0, 100);
      const dictionary = words.map(w => `${w.arabic_vocalized} — ${w.translation}`).join('\n');
      const modeText = mode === 'translate' ? 'Проверь перевод или составь упражнение на перевод.' : mode === 'dialogue' ? 'Веди короткий диалог на арабском, используя только словарь. Добавляй русский перевод.' : 'Объясни слово или грамматику, опираясь только на словарь.';
      if (words.length === 0) throw new Error('Сначала добавь слова в словарь — тренажёр использует только их.');
      const allowed = new Set(words.map(word => removeHarakat(word.arabic_plain)));
      const basePrompt = `Режим: ${modeText}\nСлова словаря:\n${dictionary}\n\nЗапрос: ${prompt}`;
      let result = '';
      let unknown: string[] = [];
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const retryNote = attempt === 0 ? '' : `\nВ предыдущем ответе были неизвестные арабские слова: ${unknown.join(', ')}. Перепиши ответ, используя только арабские слова из словаря.`;
        result = await askLocal(basePrompt + retryNote, TRAINER_SYSTEM);
        unknown = findUnknownArabicWords(result, allowed);
        if (unknown.length === 0) break;
      }
      if (unknown.length > 0) throw new Error(`Модель использовала слова вне словаря: ${unknown.join(', ')}. Попробуй переформулировать запрос.`);
      setAnswer(result);
    } catch (e) { Alert.alert('Локальный ИИ', e instanceof Error ? e.message : 'Ошибка генерации'); }
    finally {setBusy(false);}
  };
  return <Screen title="Тренажёр" subtitle="Локальная модель работает на устройстве">
    <View style={styles.modes}>
      {(['translate', 'dialogue', 'explain'] as const).map(m => <View key={m} style={styles.mode}><Button title={m === 'translate' ? 'Перевод' : m === 'dialogue' ? 'Диалог' : 'Объяснение'} secondary={mode !== m} onPress={() => setMode(m)}/></View>)}
    </View>
    <Text style={styles.status}>{available ? 'Модель готова' : 'Модель не загружена — добавь её в Настройках'}</Text>
    <Field value={prompt} onChangeText={setPrompt} placeholder="Напиши запрос или ответ на упражнение…" multiline/>
    <Button title={busy ? 'Думаю…' : 'Отправить'} onPress={run} disabled={busy || !available}/>
    <ScrollView style={styles.answer}><Text style={styles.answerText}>{answer || 'Ответ тренажёра появится здесь.'}</Text></ScrollView>
  </Screen>;
}
const styles = StyleSheet.create({
  modes: {flexDirection: 'row', gap: 5}, mode: {flex: 1}, status: {fontSize: 12, color: colors.muted, marginVertical: 10},
  answer: {marginTop: 12, backgroundColor: colors.surface, borderRadius: 14, padding: 15, minHeight: 180, borderWidth: 1, borderColor: colors.border},
  answerText: {fontSize: 15, lineHeight: 23, color: colors.text},
});
