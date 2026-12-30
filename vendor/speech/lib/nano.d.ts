import { engines, type Language, type Speaker } from './catalog.js';
import { toWav } from './wav.js';
export { voices, speakers, engines, speakerFor, languages, maxLength, type Language, type Speaker, } from './catalog.js';
export { toWav };
export type Progress = {
    stage: 'loading';
    file: string;
    loaded: number;
    total: number;
    reused: number;
    persistent: boolean;
} | {
    stage: 'initializing' | 'phonemizing';
} | {
    stage: 'synthesizing';
    part: number;
    count: number;
};
export interface Control {
    signal?: AbortSignal;
    onProgress?: (p: Progress) => void;
}
export interface Selection extends Control {
    /** Pick the first matching voice, or specify an exact voice name. */
    speaker?: Speaker;
    voice?: string;
}
export interface Options extends Selection {
    language: Language;
    /** 0.6 to 1.5. Defaults to 1. */
    speed?: number;
}
export interface Speech {
    engine: (typeof engines)[Language];
    speaker: Speaker;
    language: Language;
    voice: string;
    speed: number;
    sampleRate: number;
    samples: Float32Array;
    duration: number;
    phonemes: string[];
    /** Words where an explicit Russian stress mark could not be applied. */
    unresolvedAccents: string[];
    /** Mono PCM16. Create an object URL for playback, then revoke it when done. */
    wav: Blob;
}
export type Job = {
    action: 'prepare' | 'phonemize' | 'synthesize';
    text: string;
    language: Language;
    voice: string;
    speed: number;
};
type Render = {
    phonemes: string[];
    samples?: Float32Array;
    unresolvedAccents?: string[];
};
export type Reply = {
    progress: Progress;
} | {
    error: string;
} | {
    result: Render;
};
/**
 * One worker and one graph session per instance. Concurrent operations reject
 * with InvalidStateError. Cancel terminates the worker, even during WASM inference.
 */
export declare class BrowserTTS {
    private readonly workerUrl;
    private worker?;
    private active?;
    private abort?;
    private clearing;
    private closed;
    constructor(workerUrl?: string | URL);
    get busy(): boolean;
    cacheInfo(): Promise<{
        available: boolean;
        bytes: number;
        entries: {
            language: Language;
            voice: string | null;
            engine: "kitten-nano-int4" | "tiny-vanya-int8";
            bytes: number;
            missingBytes: number;
            ready: boolean;
        }[];
    }>;
    cancel(): void;
    dispose(): void;
    clearCache(): Promise<void>;
    prepare(language: Language, control?: Selection): Promise<void>;
    phonemize(text: string, options: Options): Promise<string[]>;
    synthesize(text: string, options: Options): Promise<Speech>;
    private release;
    private checkIdle;
    private run;
}
export { BrowserTTS as NanoTTS };
