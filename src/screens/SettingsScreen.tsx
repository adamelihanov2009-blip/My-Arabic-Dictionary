import React, {useCallback, useEffect, useState} from 'react';
import {Alert, ScrollView, StyleSheet, Text, View} from 'react-native';
import RNFS from 'react-native-fs';
import {Button, Field, Screen} from '../ui/components';
import {colors} from '../ui/theme';
import {MODEL_PRESETS, activeModelPath, cancelDownload, pauseDownload, downloadModel, importModel} from '../services/modelService';
import {pickGguf, shareJsonFile, writeJsonFile} from '../services/fileService';
import {exportWords} from '../db/database';
export function SettingsScreen(): React.JSX.Element {
  const [path, setPath] = useState<string | null>(null); const [progress, setProgress] = useState(0); const [busy, setBusy] = useState(false); const [modelUrl, setModelUrl] = useState(MODEL_PRESETS[0]?.url ?? '');
  const refresh = useCallback(() => {activeModelPath().then(setPath).catch(() => setPath(null));}, []);
  useEffect(() => {refresh();}, [refresh]);
  const download = async (url: string): Promise<void> => {
    setBusy(true); setProgress(0);
    try { const result = await downloadModel(url, setProgress); setPath(result); Alert.alert('Готово', 'Модель сохранена на устройстве.'); }
    catch (e) { Alert.alert('Загрузка', e instanceof Error ? e.message : 'Не удалось загрузить модель'); }
    finally {setBusy(false);}
  };
  const importFile = async (): Promise<void> => {
    try { const uri = await pickGguf(); if (!uri) return; const result = await importModel(uri); setPath(result); Alert.alert('Импорт завершён', 'GGUF сохранён в памяти приложения.'); }
    catch (e) { Alert.alert('Импорт модели', e instanceof Error ? e.message : 'Не удалось импортировать файл'); }
  };
  const exportFile = async (): Promise<void> => {
    try { const words = await exportWords(); const file = await writeJsonFile(JSON.stringify({version: 1, words}, null, 2)); await shareJsonFile(file); }
    catch (e) { Alert.alert('Экспорт', e instanceof Error ? e.message : 'Ошибка'); }
  };
  const removeModel = (): void => Alert.alert('Удалить модель?', 'Файл будет удалён с устройства.', [
    {text: 'Отмена', style: 'cancel'},
    {text: 'Удалить', style: 'destructive', onPress: () => {if (path) RNFS.unlink(path).then(() => setPath(null)).catch(() => undefined);}},
  ]);
  return <Screen title="Настройки" subtitle="Данные хранятся локально на телефоне">
    <ScrollView contentContainerStyle={{paddingBottom: 24}}>
      <Text style={styles.heading}>Локальная AI-модель (GGUF)</Text>
      <Text style={styles.description}>Файл модели не входит в APK. Для первого скачивания нужен интернет; после загрузки генерация работает офлайн. Для 3B-модели потребуется больше оперативной памяти.</Text>
      {path ? <View style={styles.panel}><Text style={styles.good}>Модель выбрана</Text><Text style={styles.path}>{path}</Text><Button title="Удалить модель" secondary onPress={removeModel}/></View> : <Text style={styles.status}>Модель пока не установлена</Text>}
      <Text style={styles.heading}>Ссылка на GGUF (можно изменить)</Text>
      <Field value={modelUrl} onChangeText={setModelUrl} placeholder="https://…/model.gguf" autoCapitalize="none"/>
      <Button title={busy ? 'Загрузка…' : 'Скачать по своей ссылке'} onPress={() => download(modelUrl)} disabled={busy || !modelUrl.trim()}/>
      {MODEL_PRESETS.map(model => <View key={model.id} style={styles.panel}>
        <Text style={styles.modelTitle}>{model.title}</Text><Text style={styles.description}>Примерно {model.approxBytes >= 2000000000 ? '2 ГБ' : '1,2 ГБ'}</Text>
        <Button title="Выбрать этот пресет" secondary onPress={() => setModelUrl(model.url)}/>
        <Button title={busy ? `Загрузка: ${progress}%` : 'Скачать модель'} onPress={() => download(model.url)} disabled={busy}/>
      </View>)}
      <Button title="Импортировать GGUF с телефона" secondary onPress={importFile} disabled={busy}/>
      {busy ? <><Button title="Пауза" secondary onPress={() => pauseDownload()}/><Button title="Отменить и удалить .part" secondary onPress={() => cancelDownload()}/></> : null}
      <Text style={styles.heading}>Словарь</Text>
      <Button title="Экспортировать слова в JSON" secondary onPress={exportFile}/>
      <Text style={styles.footnote}>Подсказка: после скачивания модели можно отключить интернет. Не удаляй файл GGUF через файловый менеджер, пока он выбран в приложении.</Text>
    </ScrollView>
  </Screen>;
}
const styles = StyleSheet.create({
  heading: {fontSize: 17, fontWeight: '700', color: colors.text, marginTop: 12, marginBottom: 8},
  description: {fontSize: 13, lineHeight: 19, color: colors.muted, marginBottom: 10},
  status: {color: colors.warning, marginVertical: 8}, good: {color: colors.accent, fontWeight: '700'},
  panel: {backgroundColor: colors.surface, borderRadius: 14, borderColor: colors.border, borderWidth: 1, padding: 13, marginVertical: 6},
  modelTitle: {fontWeight: '700', color: colors.text, fontSize: 14}, path: {fontSize: 10, color: colors.muted, marginVertical: 6},
  footnote: {fontSize: 12, lineHeight: 18, color: colors.muted, marginTop: 18},
});
