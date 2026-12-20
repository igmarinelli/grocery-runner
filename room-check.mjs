// Loopback transport smoke test. No public socket, gameplay, cloud or rendering.
import { WebSocketServer, WebSocket } from "ws";
import { once } from "node:events";
import assert from "node:assert/strict";
import { snapshot, readSnapshot, relevant, runnerCap } from "./src/room.js";
const count = Number(process.argv[2] || 8),
  ticks = 50;
assert.ok(Number.isInteger(count) && count >= 2 && count <= 32);
const server = new WebSocketServer({ host: "127.0.0.1", port: 0 });
await once(server, "listening");
const players = Array.from({ length: count }, (_, id) => ({
  id,
  x: id,
  z: id,
  y: 0,
  yaw: 0,
  action: 1,
  fill: id % 4,
  phase: 0,
  prop: 0,
  basket: ["private"],
}));
let nextId = 0;
server.on("connection", (socket) => {
  socket.playerId = nextId++;
});
const results = players.map(() => ({ ticks: 0, bytes: 0 })),
  clients = [];
try {
  for (const player of players) {
    const client = new WebSocket("ws://127.0.0.1:" + server.address().port);
    clients.push(client);
    client.binaryType = "arraybuffer";
    client.on("message", (packet) => {
      const recv = readSnapshot(packet),
        stats = results[player.id];
      assert.equal(recv.tick, stats.ticks + 1);
      assert.equal(recv.players.length, Math.min(count, runnerCap) - 1);
      assert.ok(
        recv.players.every((p) => p.id !== player.id && !("basket" in p)),
      );
      stats.ticks++;
      stats.bytes += packet.byteLength;
    });
    await once(client, "open");
  }
  const done = clients.map((client) => once(client, "close"));
  for (let i = 1; i <= ticks; i++) {
    await new Promise((resolve) => setTimeout(resolve, 100));
    players.forEach((p) => {
      p.z += 0.1;
      p.phase = i % 256;
    });
    for (const s of server.clients) {
      const visible = relevant(players, s.playerId, s.previous);
      s.previous = visible.map((p) => p.id);
      s.send(snapshot(i, visible));
    }
  }
  clients.forEach((c) => c.close());
  await Promise.all(done);
  results.forEach((r) => assert.equal(r.ticks, ticks));
  console.log({
    clients: count,
    snapshots: results.reduce((a, r) => a + r.ticks, 0),
    bytesPerClient: results[0].bytes,
    bytesPerClientPerSecondAt10Hz: (results[0].bytes / ticks) * 10,
  });
} finally {
  clients.forEach((c) => c.terminate());
  server.close();
}
