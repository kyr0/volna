// Adapter for the host-segmented TinyASR build included here.
// All calls happen in the ASR worker, in FIFO order.
const utf8 = new TextDecoder();
const encoder = new TextEncoder();
// Probe v128.relaxed_swizzle before downloading either runtime.
const relaxed = typeof WebAssembly !== 'undefined' && WebAssembly.validate(new Uint8Array([
  0,97,115,109,1,0,0,0,1,5,1,96,1,123,0,3,2,1,0,10,12,1,10,
  0,32,0,32,0,253,128,2,26,11
]));
const wasmUrl = relaxed ? new URL('./native/tinyasr-relaxed.wasm', import.meta.url)
                        : new URL('./native/tinyasr.wasm', import.meta.url);

export async function createEngine(data, binary) {
  if (!binary) {
    const response = await fetch(wasmUrl);
    if (!response.ok) throw new Error('TinyASR runtime unavailable (HTTP ' + response.status + ').');
    binary = await response.arrayBuffer();
  }
  const { instance } = await WebAssembly.instantiate(binary, {
    env: { now: () => performance.now() / 1000 }
  });
  const w = instance.exports;
  if (w.tinyasr_version() !== 10 || !w.tinyasr_load_asr)
    throw new Error('Expected the bundled TinyASR 10 build with host segmentation.');
  function alloc(size) {
    const p = w.tinyasr_alloc(size);
    if (!p) throw new Error('TinyASR ran out of memory.');
    return p;
  }
  function string(ptr) {
    if (!ptr) throw new Error('No response from TinyASR.');
    const mem = new Uint8Array(w.memory.buffer);
    const end = mem.indexOf(0, ptr);
    if (end < 0) throw new Error('Malformed result from TinyASR.');
    return utf8.decode(mem.subarray(ptr, end));
  }
  function create(input, fn) {
    const p = alloc(input.byteLength);
    const error = alloc(512);
    try {
      const mem = new Uint8Array(w.memory.buffer);
      mem.set(input, p);
      mem[error] = 0;
      const ptr = fn(p, error);
      if (!ptr) throw new Error(string(error) || 'TinyASR initialization failed.');
      return ptr;
    } finally {
      w.tinyasr_dealloc(error, 512);
      w.tinyasr_dealloc(p, input.byteLength);
    }
  }
  let model = create(data, (p, err) => w.tinyasr_load_asr(p, data.byteLength, err, 512));
  // Volna: capture native token evidence before finish frees the session.
  let meanLogp = NaN;
  let session = 0;
  function reset() {
    if (session) w.tinyasr_session_free(session);
    session = 0;
  }
  return {
    get meanLogp() { return meanLogp; },
    simd: relaxed ? 'Relaxed SIMD' : 'SIMD128',
    start(lang) {
      if (!model || session) throw new Error('TinyASR cannot start in the current state.');
      if (!['en','ru','de'].includes(lang)) throw new RangeError('Choose en, ru or de.');
      session = create(encoder.encode(lang + '\0'), (p, err) =>
        w.tinyasr_session_new(model, p, w.tinyasr_clock(), 4, 0, err, 512));
    },
    push(pcm) {
      if (!session) throw new Error('Start a session before sending audio.');
      if (!pcm.length) return [];
      const p = alloc(pcm.byteLength);
      try {
        new Float32Array(w.memory.buffer, p, pcm.length).set(pcm);
        const result = JSON.parse(string(w.tinyasr_session_push(session, p, pcm.length)));
        meanLogp = w.tinyasr_session_mean_logp(session);
        return result;
      } finally {
        w.tinyasr_dealloc(p, pcm.byteLength);
      }
    },
    finish() {
      if (!session) throw new Error('No active TinyASR session.');
      try {
        const result = JSON.parse(string(w.tinyasr_session_finish(session)));
        meanLogp = w.tinyasr_session_mean_logp(session);
        return result;
      } finally {
        reset();
      }
    },
    dispose() {
      reset();
      if (model) w.tinyasr_free(model);
      model = 0;
    }
  };
}
