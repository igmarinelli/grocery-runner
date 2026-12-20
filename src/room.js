// Fixed-width public poses only. Network byte order. No private inventory fields.
export const headerSize = 8,
  poseSize = 12;
export function snapshot(tick, players) {
  if (players.length > 255) throw new RangeError("player count");
  const packet = new ArrayBuffer(headerSize + poseSize * players.length);
  const v = new DataView(packet);
  v.setUint8(0, 1);
  v.setUint8(1, players.length);
  v.setUint32(4, tick);
  const round = (n, lo, hi) => Math.round(Math.max(lo, Math.min(hi, n)));
  players.forEach(({ id, x, z, y, yaw, action, fill, phase, prop }, i) => {
    const offset = headerSize + poseSize * i;
    v.setUint8(offset, id);
    v.setInt16(offset + 1, round(x * 100, -32768, 32767));
    v.setInt16(offset + 3, round(z * 100, -32768, 32767));
    v.setInt8(offset + 5, round(y * 100, -128, 127));
    v.setUint16(offset + 6, Math.round((yaw / (Math.PI * 2)) * 65536) & 65535);
    v.setUint8(offset + 8, action);
    v.setUint8(offset + 9, round(fill, 0, 3));
    v.setUint8(offset + 10, phase);
    v.setUint8(offset + 11, prop);
  });
  return packet;
}
export function readSnapshot(packet) {
  const v = new DataView(packet);
  const count = v.getUint8(1);
  if (
    v.getUint8(0) !== 1 ||
    packet.byteLength !== headerSize + poseSize * count
  )
    throw new RangeError("packet");
  return {
    tick: v.getUint32(4),
    players: Array.from({ length: count }, (_, i) => {
      const o = headerSize + poseSize * i;
      return {
        id: v.getUint8(o),
        x: v.getInt16(o + 1) / 100,
        z: v.getInt16(o + 3) / 100,
        y: v.getInt8(o + 5) / 100,
        yaw: (v.getUint16(o + 6) * Math.PI * 2) / 65536,
        action: v.getUint8(o + 8),
        fill: v.getUint8(o + 9),
        phase: v.getUint8(o + 10),
        prop: v.getUint8(o + 11),
      };
    }),
  };
}

export const runnerCap = 8;
export function relevant(players, selfId, previous = []) {
  const self = players.find((p) => p.id === selfId);
  if (!self) throw new RangeError("missing viewer");
  const rank = (p) => {
    const sameLane = self.lane != null && self.lane === p.lane;
    const ahead = sameLane && self.queueIndex > p.queueIndex;
    const priority = ahead ? 0 : sameLane ? 1 : 2;
    const cost = ahead
      ? self.queueIndex - p.queueIndex
      : Math.hypot(self.x - p.x, self.z - p.z) -
        (previous.includes(p.id) ? 2 : 0);
    return { p, priority, cost };
  };
  return players
    .filter((p) => p.id !== selfId)
    .map(rank)
    .sort(
      (a, b) => a.priority - b.priority || a.cost - b.cost || a.p.id - b.p.id,
    )
    .slice(0, runnerCap - 1)
    .map((a) => a.p);
}
