export type Language = 'en' | 'ru' | 'de';
export type Speaker = 'F' | 'M';
export declare const languages: readonly Language[];
export declare const engines: {
    readonly en: "kitten-nano-int4";
    readonly de: "kitten-nano-int4";
    readonly ru: "tiny-vanya-int8";
};
export declare const speakers: Record<Language, Record<Speaker, readonly string[]>>;
export declare const voices: Record<Language, readonly string[]>;
export declare const maxLength = 1000;
export declare const cacheName = "browser-tts-0843ae6-aa463ca-4c2bd5c-v1";
type Asset = {
    repo: string;
    file: string;
    bytes: number;
    sha256: string;
};
export declare const assets: Record<string, Asset>;
export declare const urlFor: (key: string) => string;
export declare function checkLanguage(lang: Language): void;
export declare function speakerFor(language: Language, voice: string): Speaker;
export declare function resolveVoice(language: Language, speaker?: Speaker, voice?: string): string;
export declare const voiceFile: (lang: "en" | "de") => string;
export declare const kittenGraph: (lang: "en" | "de") => string;
export declare const graphName: (lang: Language, voice: string) => string;
export declare const vanyaData = "code/tiny_vanya-0.4.14-py3-none-any.whl";
export declare const vanyaMeta = "web/v0.4.2/f1.json";
export declare function filesFor(lang: Language, voice: string): string[];
export declare function validate(text: string, speed: number): void;
export declare function inspectCache(): Promise<{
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
export {};
