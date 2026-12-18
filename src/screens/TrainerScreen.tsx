import React, {useCallback, useEffect, useState} from 'react';
import {Alert, ScrollView, StyleSheet, Text, View} from 'react-native';
import {exportWords} from '../db/database';
import {askLocal, hasModel, releaseModel} from '../services/modelService';
import {findInvalidArabicWords, removeHarakat, TRAINER_SYSTEM, TRAINER_GBNF} from '../utils/arabicValidator';
import {Button, Field, Screen} from '../ui/components';
import {colors} from '../ui/theme';

type Mode = 'translate' | 'dialogue' | 'explain';
type ChatMessage = {id: string; role: 'user' | 'assistant'; text: string; translation?: string};
export function TrainerScreen(): React.JSX.Element {
  const [mode, setMode] = useState<Mode>('translate');
  const [prompt, setPrompt] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [available, setAvailable] = useState(false);
  const refresh = useCallback(() => {hasModel().then(setAvailable).catch(() => setAvailable(false));}, []);
  useEffect(() => {refresh(); return () => {releaseModel().catch(() => undefined);};}, [refresh]);

  const dictionaryContext = async (): Promise<{dictionary: string; canonicalWords: Map<string, string>}> => {
    const words = (await exportWords()).slice(0, 100);
    if (words.length === 0) throw new Error('Сначала добавь слова в словарь — тренажёр использует только их.');
    return {
      dictionary: words.map(w => `${w.arabic_vocalized} — ${w.translation}`).join('\n'),
      canonicalWords: new Map<string, string>(words.map(word => [removeHarakat(word.arabic_vocalized), word.arabic_vocalized] as const)),
    };
  };
  const cleanOutput = (value: string): string => value.replace(/^ОТВЕТ:\s*/i, '').trim();

  const run = async (): Promise<void> => {
    const request = prompt.trim();
    if (!request || busy) return;
    setBusy(true);
    setPrompt('');
    const userMessage: ChatMessage = {id: `u-${Date.now()}`, role: 'user', text: request};
    setMessages(previous => [...previous, userMessage]);
    try {
      if (!(await hasModel())) throw new Error('Сначала добавь GGUF-модель в настройках');
      const {dictionary, canonicalWords} = await dictionaryContext();
      const modeText = mode === 'translate'
        ? 'Проверь перевод или составь упражнение на перевод.'
        : mode === 'dialogue'
          ? 'Веди короткий диалог на арабском, используя только словарь. После арабской реплики дай русский перевод.'
          : 'Объясни слово или грамматику, опираясь только на словарь.';
      const basePrompt = `Режим: ${modeText}\nСлова словаря:\n${dictionary}\n\nЗапрос: ${request}\nНачни ответ строго с ОТВЕТ:`;
      let result = '';
      let unknown: string[] = [];
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const retryNote = attempt === 0 ? '' : `\nИсправь предыдущий ответ: неизвестные арабские слова ${unknown.join(', ')}. Используй только слова из словаря.`;
        result = cleanOutput(await askLocal(basePrompt + retryNote, TRAINER_SYSTEM, TRAINER_GBNF));
        unknown = findInvalidArabicWords(result, canonicalWords);
        if (unknown.length === 0) break;
      }
      if (unknown.length > 0) throw new Error(`Модель использовала слова вне словаря: ${unknown.join(', ')}. Попробуй переформулировать запрос.`);
      setMessages(previous => [...previous, {id: `a-${Date.now()}`, role: 'assistant', text: result}]);
    } catch (e) {
      Alert.alert('Локальный ИИ', e instanceof Error ? e.message : 'Ошибка генерации');
      setMessages(previous => previous.filter(message => message.id !== userMessage.id));
    } finally {setBusy(false);}
  };

  const translateMessage = async (message: ChatMessage): Promise<void> => {
    if (busy || message.translation) return;
    setBusy(true);
    try {
      const {dictionary, canonicalWords} = await dictionaryContext();
      const translated = cleanOutput(await askLocal(
        `Переведи на русский текст ниже. Не добавляй новые арабские слова.\nСловарь:\n${dictionary}\nТекст:\n${message.text}\nНачни ответ строго с ОТВЕТ:`,
        TRAINER_SYSTEM,
        TRAINER_GBNF,
      ));
      const unknown = findInvalidArabicWords(translated, canonicalWords);
      if (unknown.length) throw new Error(`Перевод содержит слова вне словаря: ${unknown.join(', ')}`);
      setMessages(previous => previous.map(item => item.id === message.id ? {...item, translation: translated} : item));
    } catch (e) {
      Alert.alert('Перевод', e instanceof Error ? e.message : 'Не удалось перевести');
    } finally {setBusy(false);}
  };

  return <Screen title="Чат-тренажёр" subtitle="Локальная модель работает на устройстве">
    <View style={styles.modes}>
      {(['translate', 'dialogue', 'explain'] as const).map(m => <View key={m} style={styles.mode}>
        <Button title={m === 'translate' ? 'Перевод' : m === 'dialogue' ? 'Диалог' : 'Объяснение'} secondary={mode !== m} onPress={() => setMode(m)}/>
      </View>)}
    </View>
    <View style={styles.chatHeader}>
      <Text style={styles.status}>{available ? 'Модель готова' : 'Модель не загружена — добавь её в Настройках'}</Text>
      <Button title="Очистить чат" secondary onPress={() => setMessages([])} disabled={busy || messages.length === 0}/>
    </View>
    <ScrollView style={styles.chat} contentContainerStyle={styles.chatContent}>
      {messages.length === 0 ? <Text style={styles.empty}>Начни диалог. Тренажёр использует только слова из твоего словаря.</Text> : messages.map(message =>
        <View key={message.id} style={[styles.bubble, message.role === 'user' ? styles.userBubble : styles.assistantBubble]}>
          <Text style={styles.role}>{message.role === 'user' ? 'Ты' : 'Тренажёр'}</Text>
          <Text style={styles.messageText}>{message.text}</Text>
          {message.role === 'assistant' ? <>
            {message.translation ? <Text style={styles.translation}>{message.translation}</Text> : null}
            <Button title={message.translation ? 'Перевод показан' : 'Перевести'} secondary onPress={() => translateMessage(message)} disabled={busy || Boolean(message.translation)}/>
          </> : null}
        </View>
      )}
      {busy ? <Text style={styles.status}>Модель генерирует ответ…</Text> : null}
    </ScrollView>
    <Field value={prompt} onChangeText={setPrompt} placeholder="Напиши сообщение…" multiline/>
    <Button title={busy ? 'Думаю…' : 'Отправить'} onPress={run} disabled={busy || !available || !prompt.trim()}/>
  </Screen>;
}
const styles = StyleSheet.create({
  modes: {flexDirection: 'row', gap: 5}, mode: {flex: 1},
  chatHeader: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8},
  status: {fontSize: 12, color: colors.muted, marginVertical: 8, flex: 1},
  chat: {flex: 1, minHeight: 180, maxHeight: 420, backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.border},
  chatContent: {padding: 10, gap: 9}, empty: {fontSize: 13, lineHeight: 20, color: colors.muted, padding: 12},
  bubble: {padding: 12, borderRadius: 13, maxWidth: '94%', gap: 6},
  userBubble: {alignSelf: 'flex-end', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border},
  assistantBubble: {alignSelf: 'flex-start', backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border},
  role: {fontSize: 10, fontWeight: '700', color: colors.accent},
  messageText: {fontSize: 14, lineHeight: 22, color: colors.text},
  translation: {fontSize: 13, lineHeight: 20, color: colors.accent, marginTop: 4},
});
