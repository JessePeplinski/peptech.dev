import { useCallback, useEffect, useRef } from "react";

// Reveal from fifth to first, leaving an extra beat for the winner.
export const legendCues = [0.8, 1.65, 2.65, 3.8, 5.5];

// Short synthesized UI effects run independently of the looping music.
const cues: Record<string, number[]> = {
  // The badge hits at 48% of yearStamp's 520 ms animation.
  "Year stamp": [0.52 * 0.48],
  "Growing together": [0.74, 1.02, 1.86],
  "Chat legends": legendCues,
  "Rep debt": [4.1],
};

export function useEffects() {
  const context = useRef<AudioContext | null>(null);
  const playing = useRef<GainNode | null>(null);
  const stop = useCallback(() => {
    playing.current?.disconnect();
    playing.current = null;
  }, []);
  useEffect(() => () => {
    stop();
    void context.current?.close();
    context.current = null;
  }, [stop]);

  const play = useCallback(async (chapter: string) => {
    stop();
    if (!cues[chapter] || !window.AudioContext) return;
    try {
      const ctx = context.current ??= new AudioContext();
      const group = ctx.createGain();
      group.connect(ctx.destination);
      playing.current = group;
      const badge = chapter === "Year stamp";
      const started = performance.now();
      if (ctx.state === "suspended") {
        await ctx.resume();
        if (playing.current !== group) return;
      }
      const elapsed = (performance.now() - started) / 1000;
      // Autoplay can be blocked until a later gesture. Never play a stale stamp.
      if (badge && elapsed > cues[chapter][0]) return;
      cues[chapter].forEach((delay, i) => {
        const stamp = badge || chapter === "Rep debt";
        const at = ctx.currentTime + delay - (badge ? elapsed : 0);
        const level = ctx.createGain();
        const tone = ctx.createOscillator();
        tone.type = stamp ? "triangle" : "sine";
        const pitch = stamp ? 190 : chapter === "Chat legends" ? 510 + i * 120 : 820;
        tone.frequency.setValueAtTime(pitch, at);
        tone.frequency.exponentialRampToValueAtTime(stamp ? 42 : pitch * 1.45, at + .09);
        level.gain.setValueAtTime(0, at);
        level.gain.linearRampToValueAtTime(badge ? .078 : stamp ? .095 : .027, at + (badge ? .002 : .006));
        level.gain.exponentialRampToValueAtTime(.0001, at + (badge ? .18 : .27));
        tone.connect(level).connect(group);
        tone.start(at);
        tone.stop(at + .28);
      });
    } catch {
      // Audio restrictions must never prevent slide navigation.
      stop();
    }
  }, [stop]);

  return play;
}
