import { packFor } from './models.js';
export { packFor, hasPack, removePack } from './models.js';

export function joinWords(words) {
  return words.map((w, i) => (i && !w.join ? ' ' : '') + w.text).join('');
}

/** One active turn per instance. Audio is never routed through the network. */
export class TinyASR {
  #worker;
  #state = 'idle';
  #command;
  #queued = 0;
  #committed = [];
  #lang;
  #received = 0;
  #callbacks;

  constructor({ onUpdate, onProgress, onError } = {}) {
    this.#callbacks = { onUpdate, onProgress, onError };
  }

  get state() { return this.#state; }
  get queuedSamples() { return this.#queued; }

  #spawn() {
    const worker = new Worker(new URL('./worker.js', import.meta.url), {
      type: 'module', name: 'TinyASR INT4'
    });
    this.#worker = worker;
    worker.onmessage = e => {
      if (worker === this.#worker) this.#receive(e.data);
    };
    worker.onmessageerror = worker.onerror = e => {
      if (worker === this.#worker) this.#fail(new Error(e.message || 'TinyASR worker failed to load.'));
    };
  }

  #call(cmd, lang) {
    return new Promise((resolve, reject) => {
      this.#command = { cmd, resolve, reject };
      try {
        if (!this.#worker) this.#spawn();
        this.#worker.postMessage({ cmd, lang });
      } catch (error) {
        this.#fail(error);
      }
    });
  }

  #notify(name, value) {
    // A throwing UI callback must not strand a pending start or finish.
    try { this.#callbacks[name]?.(value); }
    catch (error) { console.error('TinyASR callback failed', error); }
  }

  #receive(message) {
    if (message.type === 'error') return this.#fail(new Error(message.message));
    if (message.type === 'progress') return this.#notify('onProgress', message.progress);
    if (message.type === 'ready') {
      this.#state = this.#command.cmd === 'start' ? 'streaming' : 'ready';
      this.#command.resolve(message.info);
      this.#command = undefined;
      return;
    }
    const final = message.type === 'final';
    if (!final) {
      this.#queued -= message.samples;
      this.#received += message.samples;
      if (!message.events.length) return;
    }
    let partial = [];
    for (const event of message.events) {
      if (event.type === 'commit') {
        this.#committed.push(...event.words);
        partial = [];
      } else if (event.type === 'partial') {
        partial = event.open.concat(event.tail);
      }
    }
    const words = this.#committed.concat(final ? [] : partial);
    const result = {
      text: joinWords(words), words, final, meanLogp: message.meanLogp, lang: this.#lang,
      committedCount: this.#committed.length, seconds: this.#received / 16000
    };
    if (final) {
      this.#state = 'ready';
      this.#committed = [];
      this.#command.resolve(result);
      this.#command = undefined;
    }
    this.#notify('onUpdate', result);
  }

  #fail(error) {
    const pending = this.#command;
    this.#reset(error);
    if (!pending) this.#notify('onError', error);
  }

  #reset(reason) {
    this.#worker?.terminate();
    this.#worker = undefined;
    this.#command?.reject(reason);
    this.#command = undefined;
    this.#committed = [];
    this.#queued = this.#received = 0;
    this.#state = 'idle';
  }

  async #open(cmd, lang) {
    packFor(lang);
    if (!['idle', 'ready'].includes(this.#state))
      throw new Error('Cannot ' + cmd + ' while ' + this.#state + '.');
    this.#lang = lang;
    this.#received = this.#queued = 0;
    this.#state = 'loading';
    return this.#call(cmd, lang);
  }

  /** Optional warmup. start() calls the same loader automatically. */
  prepare(lang) { return this.#open('prepare', lang); }
  start(lang) { return this.#open('start', lang); }

  /** 16 kHz mono float PCM. Copies the supplied view so callers may reuse it immediately. */
  push(frame) {
    if (this.#state !== 'streaming') throw new Error('Await start() before push().');
    if (!(frame instanceof Float32Array)) throw new TypeError('Expected Float32Array PCM.');
    if (frame.length === 0) return;
    if (frame.length > 16000) throw new RangeError('Send at most one second per frame.');
    if (this.#queued + frame.length > 160000)
      throw new RangeError('More than 10 seconds queued. Wait for the worker or reduce the input rate.');
    const pcm = new Float32Array(frame.length);
    for (let i = 0; i < frame.length; i++) {
      if (!Number.isFinite(frame[i])) throw new TypeError('PCM must contain finite values.');
      pcm[i] = Math.max(-1, Math.min(1, frame[i]));
    }
    this.#worker.postMessage({ cmd: 'push', pcm }, [pcm.buffer]);
    this.#queued += frame.length;
  }

  async finish() {
    if (this.#state !== 'streaming') throw new Error('No active turn to finish.');
    this.#state = 'finishing';
    return this.#call('finish');
  }

  /** Cancel any operation, drop the worker and keep the persistent model cache. */
  cancel() {
    if (this.#state !== 'closed') this.#reset(new DOMException('Turn cancelled.', 'AbortError'));
  }

  dispose() {
    this.cancel();
    this.#state = 'closed';
  }
}
