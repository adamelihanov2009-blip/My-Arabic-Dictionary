import React, {useCallback, useEffect, useState} from 'react';
import {Alert, StyleSheet, Text, View} from 'react-native';
import {dueWords, updateReview} from '../db/database';
import type {Word} from '../types';
import {Button, Empty, Screen} from '../ui/components';
import {colors} from '../ui/theme';
export function ReviewScreen(): React.JSX.Element {
  const [queue, setQueue] = useState<Word[]>([]); const [index, setIndex] = useState(0); const [revealed, setRevealed] = useState(false);
  const refresh = useCallback(async () => {setQueue(await dueWords()); setIndex(0); setRevealed(false);}, []);
  useEffect(() => {refresh().catch(() => undefined);}, [refresh]);
  const current = queue[index];
  const grade = async (quality: number): Promise<void> => {
    if (!current) return;
    try { await updateReview(current, quality); setRevealed(false); if (index + 1 >= queue.length) { await refresh(); Alert.alert('Готово', 'Карточка обработана.'); } else setIndex(index + 1); }
    catch (e) { Alert.alert('Ошибка', e instanceof Error ? e.message : 'Не удалось сохранить повторение'); }
  };
  return <Screen title="Повторение" subtitle="Карточки по интервальному алгоритму SM-2">
    {!current ? <Empty text="На сегодня карточек нет. Добавь слова в словарь — они появятся здесь."/> : <View style={styles.card}>
      <Text style={styles.counter}>{index + 1} / {queue.length}</Text>
      <Text style={styles.arabic}>{current.arabic_vocalized}</Text>
      {revealed ? <Text style={styles.translation}>{current.translation}</Text> : <Text style={styles.prompt}>Вспомни перевод</Text>}
      {!revealed ? <Button title="Показать ответ" onPress={() => setRevealed(true)}/> : <View style={styles.grades}>
        <Button title="Снова" secondary onPress={() => grade(1)}/>
        <Button title="Трудно" secondary onPress={() => grade(3)}/>
        <Button title="Хорошо" onPress={() => grade(4)}/>
        <Button title="Легко" onPress={() => grade(5)}/>
      </View>}
    </View>}
    <Button title="Обновить карточки" secondary onPress={() => refresh()}/>
  </Screen>;
}
const styles = StyleSheet.create({
  card: {backgroundColor: colors.surface, borderRadius: 20, padding: 22, minHeight: 300, justifyContent: 'center', borderWidth: 1, borderColor: colors.border},
  counter: {textAlign: 'center', color: colors.muted, fontSize: 12}, arabic: {fontSize: 42, textAlign: 'center', color: colors.text, marginVertical: 30},
  translation: {fontSize: 22, textAlign: 'center', color: colors.accent, marginBottom: 28}, prompt: {textAlign: 'center', color: colors.muted, marginBottom: 28},
  grades: {gap: 3},
});
