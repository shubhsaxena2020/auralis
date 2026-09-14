// Demo Mode never ships copyrighted audio. Every "track" is a short locally
// synthesized melody rendered client-side to a WAV blob URL, deterministic
// per track id so the same track always sounds the same. See NOTICE.md.

function hash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const SCALE = [220, 246.94, 261.63, 293.66, 329.63, 349.23, 392, 440, 493.88];

function audioBufferToWav(buffer: AudioBuffer): ArrayBuffer {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const length = buffer.length * numChannels * 2 + 44;
  const out = new ArrayBuffer(length);
  const view = new DataView(out);
  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + buffer.length * numChannels * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, buffer.length * numChannels * 2, true);
  let offset = 44;
  for (let i = 0; i < buffer.length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  return out;
}

const cache = new Map<string, Promise<string>>();

export function trackCacheKey(seed: string, duration: number): string {
  return `${seed}:${duration}`;
}

// Each generated WAV is tens of megabytes. Without this, every track a
// session plays stays in memory for the life of the tab. Call this whenever
// the active track changes to free everything except what's about to play.
export function releaseUnusedTracks(exceptKey: string) {
  for (const [key, promise] of cache) {
    if (key === exceptKey) continue;
    promise.then((url) => URL.revokeObjectURL(url)).catch(() => {});
    cache.delete(key);
  }
}

export function synthTrackUrl(seed: string, duration: number): Promise<string> {
  const key = trackCacheKey(seed, duration);
  const existing = cache.get(key);
  if (existing) return existing;

  const promise = (async () => {
    const sampleRate = 22050;
    const ctx = new OfflineAudioContext(2, Math.ceil(duration * sampleRate), sampleRate);
    const h = hash(seed);
    const noteCount = 10 + (h % 10);
    const noteDur = duration / noteCount;
    for (let i = 0; i < noteCount; i++) {
      const step = (h + i * 11) % SCALE.length;
      const octave = 1 + ((h >> (i % 8)) % 2);
      const freq = SCALE[step] * octave;
      const osc = ctx.createOscillator();
      osc.type = i % 4 === 0 ? "sine" : "triangle";
      osc.frequency.value = freq;
      const gain = ctx.createGain();
      const start = i * noteDur;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.18, start + Math.min(0.05, noteDur * 0.2));
      gain.gain.linearRampToValueAtTime(0, start + noteDur * 0.95);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + noteDur);
    }
    const buffer = await ctx.startRendering();
    const wav = audioBufferToWav(buffer);
    return URL.createObjectURL(new Blob([wav], { type: "audio/wav" }));
  })();

  promise.catch(() => cache.delete(key));
  cache.set(key, promise);
  return promise;
}
