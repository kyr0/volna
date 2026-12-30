import { getPack, hasPack, packFor } from './models.js';
import { createEngine } from './engine.js';

let engine, loaded, failed = false;

// Only setup is asynchronous. The client waits for its acknowledgement before
// sending PCM. Worker FIFO guarantees that finish runs after every audio block.
self.onmessage = async ({ data: { cmd, lang, pcm } }) => {
  if (failed) return;
  try {
    switch (cmd) {
      case 'start':
      case 'prepare': {
        const { id } = packFor(lang);
        let source = 'memory';
        if (loaded?.id === id) {
          loaded.cached = await hasPack(lang);
        } else {
          engine?.dispose();
          engine = loaded = null;
          const pack = await getPack(lang, {
            onProgress: progress => postMessage({ type: 'progress', progress })
          });
          postMessage({ type: 'progress', progress: { phase: 'init', loaded: 0, total: 0 } });
          engine = await createEngine(pack.bytes);
          loaded = { id, cached: pack.cached, simd: engine.simd };
          source = pack.source;
        }
        if (cmd === 'start') engine.start(lang);
        postMessage({ type: 'ready', info: { ...loaded, source, lang } });
        break;
      }
      case 'push':
        postMessage({ type: 'events', events: engine.push(pcm), meanLogp: engine.meanLogp, samples: pcm.length });
        break;
      case 'finish':
        postMessage({ type: 'final', events: engine.finish(), meanLogp: engine.meanLogp });
        break;
      default: throw new Error('Invalid recognition command.');
    }
  } catch (error) {
    failed = true;
    postMessage({ type: 'error', message: error.message || String(error) });
  }
};
