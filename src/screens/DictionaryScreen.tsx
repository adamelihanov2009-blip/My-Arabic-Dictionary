import React, {useCallback, useEffect, useState} from 'react';
import {Alert, FlatList, Pressable, StyleSheet, Text, View} from 'react-native';
import {addWord, deleteWord, listWords} from '../db/database';
import type {Word} from '../types';
import {Button, Empty, Field, Screen} from '../ui/components';
import {colors} from '../ui/theme';
import {parseImport, pickTextFile} from '../services/fileService';
import {importWords} from '../db/database';

export function DictionaryScreen(): React.JSX.Element {
  const [words, setWords] = useState<Word[]>([]);
  const [search, setSearch] = useState('');
  const [arabic, setArabic] = useState('');
  const [translation, setTranslation] = useState('');
  const [root, setRoot] = useState('');
  const [note, setNote] = useState('');
  const [adding, setAdding] = useState(false);
  const refresh = useCallback(async () => setWords(await listWords(search)), [search]);
  useEffect(() => { refresh().catch(() => undefined); }, [refresh]);
  const save = async (): Promise<void> => {
    try { await addWord({arabic_vocalized: arabic, translation, root, note}); setArabic(''); setTranslation(''); setRoot(''); setNote(''); setAdding(false); await refresh(); }
    catch (e) { Alert.alert('Не удалось добавить', e instanceof Error ? e.message : 'Проверь данные'); }
  };
  const importFile = async (): Promise<void> => {
    try {
      const content = await pickTextFile(); if (!content) return;
      const parsed = parseImport(content); const result = await importWords(parsed); await refresh();
      Alert.alert('Импорт завершён', `Добавлено: ${result.added}\nПропущено: ${result.skipped}`);
    } catch (e) { Alert.alert('Ошибка импорта', e instanceof Error ? e.message : 'Не удалось прочитать файл'); }
  };
  const remove = (word: Word): void => Alert.alert('Удалить слово?', word.arabic_vocalized, [
    {text: 'Отмена', style: 'cancel'}, {text: 'Удалить', style: 'destructive', onPress: () => { deleteWord(word.id).then(refresh).catch(() => undefined); }},
  ]);
  return <Screen title="Мой словарь" subtitle={`${words.length} слов в списке`}>
    <Field value={search} onChangeText={setSearch} placeholder="Поиск по-арабски или по переводу"/>
    {adding ? <View style={styles.form}>
      <Field value={arabic} onChangeText={setArabic} placeholder="Арабское слово с харакатами" textAlign="right"/>
      <Field value={translation} onChangeText={setTranslation} placeholder="Перевод"/>
      <Field value={root} onChangeText={setRoot} placeholder="Корень (необязательно)"/>
      <Field value={note} onChangeText={setNote} placeholder="Заметка" multiline/>
      <Button title="Сохранить слово" onPress={save}/><Button title="Отмена" secondary onPress={() => setAdding(false)}/>
    </View> : <View style={styles.actions}><View style={styles.action}><Button title="+ Добавить" onPress={() => setAdding(true)}/></View><View style={styles.action}><Button title="Импорт" secondary onPress={importFile}/></View></View>}
    <FlatList data={words} keyExtractor={item => String(item.id)} contentContainerStyle={{paddingBottom: 24, gap: 9}}
      ListEmptyComponent={<Empty text="Пока нет слов. Добавь первое слово или импортируй список."/>}
      renderItem={({item}) => <Pressable onLongPress={() => remove(item)} style={styles.card}>
        <View style={styles.wordRow}><Text style={styles.arabic}>{item.arabic_vocalized}</Text><Text style={styles.translation}>{item.translation}</Text></View>
        {item.root ? <Text style={styles.meta}>Корень: {item.root}</Text> : null}
        {item.note ? <Text style={styles.meta}>{item.note}</Text> : null}
        <Text style={styles.hint}>Удерживай, чтобы удалить</Text>
      </Pressable>}/>
  </Screen>;
}
const styles = StyleSheet.create({
  form: {backgroundColor: colors.surface, borderRadius: 16, padding: 12, marginBottom: 12},
  actions: {flexDirection: 'row', gap: 8, marginBottom: 8}, action: {flex: 1},
  card: {backgroundColor: colors.surface, borderRadius: 14, padding: 15, borderWidth: 1, borderColor: colors.border},
  wordRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12},
  arabic: {fontSize: 24, color: colors.text, textAlign: 'right', flex: 1}, translation: {fontSize: 14, color: colors.accent, fontWeight: '600', flex: 1},
  meta: {color: colors.muted, fontSize: 12, marginTop: 5}, hint: {color: colors.muted, fontSize: 10, marginTop: 8, textAlign: 'right'},
});
