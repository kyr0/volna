export type Language = 'en' | 'ru' | 'de';
export type Pack = Readonly<{
  id: 'en-ru-uk' | 'fr-de';
  bytes: number;
  url: string;
  sha256: string;
}>;
export type ModelInfo = {
  id: Pack['id'];
  lang: Language;
  source: 'memory' | 'cache' | 'network';
  cached: boolean;
  simd: 'Relaxed SIMD' | 'SIMD128';
};
export type Word = { text: string; start: number; end: number; join?: boolean };
export type Transcript = {
  lang: Language;
  final: boolean;
  /** Mean emitted token log probability in the latest full pass, NaN until available. */
  meanLogp: number;
  text: string;
  words: readonly Word[];
  committedCount: number;
  seconds: number;
};
export type Progress = {
  phase: 'download' | 'verify' | 'cache' | 'unpack' | 'init';
  loaded: number;
  total: number;
};
export type TinyASROptions = {
  onProgress?: (progress: Progress) => void;
  onUpdate?: (transcript: Transcript) => void;
  onError?: (error: Error) => void;
};
export class TinyASR {
  constructor(options?: TinyASROptions);
  readonly state: 'idle' | 'loading' | 'ready' | 'streaming' | 'finishing' | 'closed';
  readonly queuedSamples: number;
  prepare(lang: Language): Promise<ModelInfo>;
  start(lang: Language): Promise<ModelInfo>;
  /** Mono PCM at 16000 Hz. The caller retains its Float32Array. */
  push(frame: Float32Array): void;
  finish(): Promise<Transcript & {final: true}>;
  cancel(): void;
  dispose(): void;
}
export function packFor(lang: Language): Pack;
export function hasPack(lang: Language): Promise<boolean>;
export function removePack(lang: Language): Promise<boolean>;
export function joinWords(words: readonly Word[]): string;
