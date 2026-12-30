// The Wrapped track is at 82 BPM. Play the intro once, then repeat eight
// bars, returning just before the drum accent at 22.66s instead of the outro.
export function prepareLoop(buffer: AudioBuffer) {
  const rate = buffer.sampleRate;
  const start = Math.round(22.62 * rate);
  const end = start + Math.round((32 * 60 * rate) / 82);
  const overlap = Math.round(0.58 * rate);
  if (end > buffer.length) throw new Error("Incomplete Wrapped soundtrack");

  // Blend into the audio immediately preceding loopStart. The last blended
  // sample and the first sample after the wrap are consecutive in the source.
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const samples = buffer.getChannelData(channel);
    for (let i = 0; i < overlap; i++) {
      const mix = (1 - Math.cos((Math.PI * i) / (overlap - 1))) / 2;
      const tail = end - overlap + i;
      samples[tail] = samples[tail] * (1 - mix) + samples[start - overlap + i] * mix;
    }
  }
  return { start: start / rate, end: end / rate };
}

export async function playLoop(context: AudioContext, output: GainNode, url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Soundtrack unavailable");
  const buffer = await context.decodeAudioData(await response.arrayBuffer());
  if (context.state === "closed") return;
  const loop = prepareLoop(buffer);
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loopStart = loop.start;
  source.loopEnd = loop.end;
  source.loop = true;
  source.connect(output);
  source.start();
}
