// Server timestamps in seconds. Call before input, on disconnect, and on a room timer.
export function join(id, now) {
  return {
    id,
    status: "playing",
    lastInput: now,
    lastSeen: now,
    offlineSince: null,
    lane: null,
    paid: false,
  };
}
export function tick(p, now) {
  if (p.status === "ended" || p.paid) return;
  const idle = now - p.lastInput;
  if (p.offlineSince === null && now - p.lastSeen >= 10)
    p.offlineSince = p.lastSeen + 10;
  const offline = p.offlineSince !== null;
  if (offline || idle >= 30) p.lane = null;
  const deadline = Math.min(
    p.lastInput + 90,
    offline ? p.offlineSince + 20 : Infinity,
  );
  p.remaining = Math.max(0, deadline - now);
  if (now >= deadline) {
    p.status = "ended";
    p.reason = deadline === p.lastInput + 90 ? "inactive" : "disconnected";
    p.lane = null;
    p.ranked = false;
  } else
    p.status = offline ? "reconnecting" : idle >= 60 ? "warning" : "playing";
}
export function receive(p, now, event) {
  tick(p, now);
  if (p.status === "ended" || p.paid) return;
  if (event === "disconnect") p.offlineSince ??= now;
  else if (event === "authenticatedResume") {
    p.offlineSince = null;
    p.lastSeen = now;
  } else if (p.offlineSince === null) {
    p.lastSeen = now;
    if (["move", "look", "interact", "confirm"].includes(event))
      p.lastInput = now;
  }
  tick(p, now);
}
