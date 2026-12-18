import RNFS from 'react-native-fs';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {initLlama, type LlamaContext} from 'llama.rn';

export interface ModelPreset { id: string; title: string; url: string; approxBytes: number; }
export const MODEL_PRESETS: ModelPreset[] = [
  {id: 'qwen15', title: 'Qwen2.5 1.5B Instruct · Q4_K_M', url: 'https://huggingface.co/bartowski/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/Qwen2.5-1.5B-Instruct-Q4_K_M.gguf', approxBytes: 1200000000},
  {id: 'qwen3', title: 'Qwen2.5 3B Instruct · Q4_K_M', url: 'https://huggingface.co/bartowski/Qwen2.5-3B-Instruct-GGUF/resolve/main/Qwen2.5-3B-Instruct-Q4_K_M.gguf', approxBytes: 2200000000},
];
const MODEL_KEY = 'active_gguf_path';
const PART = `${RNFS.DocumentDirectoryPath}/model.gguf.part`;
const FINAL = `${RNFS.DocumentDirectoryPath}/model.gguf`;
let activeContext: LlamaContext | null = null;
let activeJob: number | null = null;
let cancelled = false;

export async function activeModelPath(): Promise<string | null> {
  const path = await AsyncStorage.getItem(MODEL_KEY);
  return path && await RNFS.exists(path) ? path : null;
}
export async function setActiveModel(path: string): Promise<void> {
  await AsyncStorage.setItem(MODEL_KEY, path);
}
export async function downloadModel(url: string, onProgress: (percent: number) => void): Promise<string> {
  cancelled = false;
  const head = await fetch(url, {method: 'HEAD'});
  if (!head.ok) throw new Error(`Не удалось проверить файл модели (HTTP ${head.status})`);
  const length = Number(head.headers.get('content-length') ?? 0);
  const free = await RNFS.getFSInfo();
  if (length > 0 && free.freeSpace < length + 500 * 1024 * 1024) throw new Error('Недостаточно свободного места: нужно место под модель и ещё 500 МБ');
  if (await RNFS.exists(PART)) await RNFS.unlink(PART);
  const job = RNFS.downloadFile({
    fromUrl: url, toFile: PART, headers: {'User-Agent': 'MyArabicDictionary/1.0'},
    progressInterval: 500,
    progress: data => { if (data.contentLength > 0) onProgress(Math.round(data.bytesWritten / data.contentLength * 100)); },
  });
  activeJob = job.jobId;
  const result = await job.promise;
  activeJob = null;
  if (cancelled) throw new Error('Загрузка остановлена');
  if (result.statusCode < 200 || result.statusCode >= 300) throw new Error(`Ошибка загрузки: HTTP ${result.statusCode}`);
  const stat = await RNFS.stat(PART);
  if (length > 0 && Number(stat.size) !== length) throw new Error('Размер загруженной модели не совпадает с размером сервера');
  if (await RNFS.exists(FINAL)) await RNFS.unlink(FINAL);
  await RNFS.moveFile(PART, FINAL);
  await setActiveModel(FINAL);
  return FINAL;
}
export async function cancelDownload(): Promise<void> {
  cancelled = true;
  if (activeJob !== null) RNFS.stopDownload(activeJob);
  if (await RNFS.exists(PART)) await RNFS.unlink(PART);
}
export async function importModel(uri: string): Promise<string> {
  const path = uri.startsWith('file://') ? uri.slice(7) : uri;
  if (!/\.gguf$/i.test(path)) throw new Error('Выбери файл с расширением .gguf');
  const stat = await RNFS.stat(path);
  const free = await RNFS.getFSInfo();
  if (free.freeSpace < Number(stat.size) + 500 * 1024 * 1024) throw new Error('Недостаточно свободного места для копирования модели');
  const target = `${RNFS.DocumentDirectoryPath}/imported-${Date.now()}.gguf`;
  await RNFS.copyFile(path, target);
  await setActiveModel(target);
  return target;
}
export async function loadModel(): Promise<LlamaContext> {
  if (activeContext) return activeContext;
  const path = await activeModelPath();
  if (!path) throw new Error('Сначала скачай или импортируй GGUF-модель в настройках');
  activeContext = await initLlama({model: `file://${path}`, n_ctx: 2048, n_gpu_layers: 0, use_mlock: false});
  return activeContext;
}
export async function releaseModel(): Promise<void> {
  if (activeContext) { await activeContext.release(); activeContext = null; }
}
export async function askLocal(prompt: string, system: string, grammar?: string): Promise<string> {
  const context = await loadModel();
  const result = await context.completion({
    messages: [{role: 'system', content: system}, {role: 'user', content: prompt}],
    n_predict: 320, temperature: 0.2, top_p: 0.85, ...(grammar ? {grammar} : {}),
  });
  return result.text.trim();
}
export async function hasModel(): Promise<boolean> { return (await activeModelPath()) !== null; }
