// One immutable cache entry per compressed ASR pack. No auth, runtime download or audio upload.
const REVISION = '0b8ad96c026b90e3d47e20fa2b3d7b0c87a68239';
const CACHE = 'tinyasr-int4-v1';
const pack = (id, bytes, sha256) => Object.freeze({
  id, bytes, sha256,
  url: `https://huggingface.co/TelegramMessenger/TinyASR/resolve/${REVISION}/models/${id}.tzf.gz`,
});
const enRu = pack('en-ru-uk', 33400935, '5215d4e6c90b9c119f1267862d83833ba5b6ea9c28c5df4ebefe4265e26f2f53');
const de = pack('fr-de', 32274593, 'bad824503ae2250abab9004e36e863746e540209e01200a2294314e185a6b226');

export function packFor(lang) {
  if (lang === 'en' || lang === 'ru') return enRu;
  if (lang === 'de') return de;
  throw new RangeError('TinyASR supports en, ru and de.');
}

async function storage() {
  try { return await globalThis.caches.open(CACHE); }
  catch { return null; } // e.g. third-party storage disabled
}

export async function hasPack(lang) {
  const { url } = packFor(lang);
  const cache = await storage();
  try { return !!cache && (await cache.keys(url)).length > 0; }
  catch { return false; }
}

// Serialize across workers/tabs. A second cold start can use the first one's verified bytes.
async function withPackLock(model, signal, run) {
  signal?.throwIfAborted();
  const cache = await storage();
  signal?.throwIfAborted();
  let locks;
  try { locks = globalThis.navigator?.locks; } catch { /* opaque origin */ }
  if (!cache || !locks) return run(cache);
  let entered = false;
  try {
    return await locks.request(`${CACHE}:${model.id}`, { signal }, () => {
      entered = true;
      return run(cache);
    });
  } catch (e) {
    if (entered || e.name !== 'SecurityError') throw e;
    return run(cache);
  }
}

export async function removePack(lang) {
  const model = packFor(lang);
  return withPackLock(model, undefined, cache => cache ? cache.delete(model.url) : false);
}

async function readExact(stream, size, phase, signal, progress) {
  const reader = stream.getReader();
  const bytes = new Uint8Array(size);
  const cancel = () => { reader.cancel().catch(() => {}); };
  signal?.addEventListener('abort', cancel, { once: true });
  let loaded = 0, reported = 0;
  try {
    signal?.throwIfAborted();
    progress?.({ phase, loaded, total: size });
    for (;;) {
      const { value, done } = await reader.read();
      signal?.throwIfAborted();
      if (done) break;
      if (loaded + value.length > size) throw new Error('TinyASR model exceeds the expected size.');
      bytes.set(value, loaded);
      loaded += value.length;
      // Avoid flooding the UI with a worker message per small gzip output block.
      if (!reported || loaded === size || loaded - reported >= size / 100) {
        reported = loaded;
        progress?.({ phase, loaded, total: size });
      }
    }
    if (loaded !== size) throw new Error(`Incomplete TinyASR model (${loaded} of ${size} bytes).`);
    return bytes;
  } finally {
    signal?.removeEventListener('abort', cancel);
    cancel();
    reader.releaseLock();
  }
}

async function verified(response, model, phase, signal, progress) {
  if (!response.ok || !response.body) {
    throw new Error(`TinyASR ${model.id} request failed (HTTP ${response.status}).`);
  }
  const bytes = await readExact(response.body, model.bytes, phase, signal, progress);
  progress?.({ phase: 'verify', loaded: bytes.length, total: bytes.length });
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  signal?.throwIfAborted();
  const hex = Array.from(digest, b => b.toString(16).padStart(2, '0')).join('');
  if (hex !== model.sha256) throw new Error(`SHA-256 mismatch for TinyASR ${model.id}.`);
  return bytes;
}

export async function getPack(lang, { signal, onProgress } = {}) {
  const model = packFor(lang);
  signal?.throwIfAborted();
  if (!globalThis.crypto?.subtle || !globalThis.DecompressionStream) {
    throw new Error('Use HTTPS or localhost in a browser with Web Crypto and gzip DecompressionStream.');
  }
  const { gzip, source, cached } = await withPackLock(model, signal, async cache => {
    if (cache) {
      try {
        const hit = await cache.match(model.url);
        if (hit) {
          const gzip = await verified(hit, model, 'cache', signal, onProgress);
          return { gzip, source: 'cache', cached: true };
        }
      } catch {
        signal?.throwIfAborted();
        await cache.delete(model.url).catch(() => {});
      }
    }
    signal?.throwIfAborted();
    const response = await fetch(model.url, { signal, credentials: 'omit', cache: 'no-store' });
    const gzip = await verified(response, model, 'download', signal, onProgress);
    let cached = false;
    if (cache) {
      try {
        await cache.put(model.url, new Response(gzip, { headers: { 'Content-Type': 'application/gzip' } }));
        cached = true;
      } catch { /* Quota exhausted. The verified model is still usable this session. */ }
    }
    return { gzip, source: 'network', cached };
  });
  signal?.throwIfAborted();
  const stream = new ReadableStream({ start(c) { c.enqueue(gzip); c.close(); } });
  const raw = stream.pipeThrough(new DecompressionStream('gzip'));
  const bytes = await readExact(raw, model === enRu ? 38257705 : 37013290, 'unpack', signal, onProgress);
  return { bytes, source, cached };
}
