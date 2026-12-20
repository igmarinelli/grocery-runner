// The playable build loads just the selected recording. Private stems aren't
// required for a clean source checkout or for players on unreliable networks.
export async function skateTrack(ctx, url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(8500) });
  if (!res.ok) throw Error("Missing music");
  const music = await ctx.decodeAudioData(await res.arrayBuffer());
  if (!music.duration) throw Error("Empty music");
  return { music, recorded: true };
}

// Use one transport for both moods. A time pickup reverses the tempo ramp
// without restarting a song or crossfading two unrelated chord progressions.
export function tempoControl(source, start, offset, urgent) {
  const speed = (on) => (on ? 1.105 : 1);
  let from = speed(urgent),
    to = from,
    anchor = start,
    position = offset;
  source.playbackRate.value = from;
  const ramp = 1.5;
  function rate(t) {
    return from + (to - from) * Math.min(1, (t - anchor) / ramp);
  }
  function elapsed(t) {
    const dt = t - anchor,
      bend = Math.min(dt, ramp);
    return position + (bend * (from + rate(t))) / 2 + (dt - bend) * to;
  }
  return {
    elapsed,
    set(on, now) {
      if (speed(on) === to) return;
      position = elapsed(now);
      from = rate(now);
      anchor = now;
      to = speed(on);
      const param = source.playbackRate;
      param.cancelScheduledValues(now);
      param.setValueAtTime(from, now);
      param.linearRampToValueAtTime(to, now + ramp);
    },
  };
}
