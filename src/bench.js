// Orthogonal walking lanes in metres, all dimensions hypothetical.
export const xs = [10, 20, 28, 36, 44, 52, 60, 68, 78],
  ys = [12, 34, 52];
export const stops = {
  Entry: [78, 60],
  Apples: [78, 42],
  Steak: [68, 12],
  Corn: [52, 24],
  Beans: [44, 42],
  Peas: [28, 22],
  Milk: [10, 23],
  Cheese: [10, 12],
  Bread: [28, 12],
  Till: [44, 56],
};
const items = Object.keys(stops).slice(1, -1);
function segment(a, b) {
  const [x, y] = stops[a],
    [u, v] = stops[b];
  if (x === u)
    return [
      [x, y],
      [u, v],
    ];
  const cross = ys.reduce((best, row) =>
    Math.abs(y - row) + Math.abs(v - row) <
    Math.abs(y - best) + Math.abs(v - best)
      ? row
      : best,
  );
  return [
    [x, y],
    [x, cross],
    [u, cross],
    [u, v],
  ];
}
const distance = (a, b) =>
  segment(a, b).reduce(
    (sum, [x, y], i, p) =>
      i ? sum + Math.abs(x - p[i - 1][0]) + Math.abs(y - p[i - 1][1]) : 0,
    0,
  );
// Exact minimum for this fixed set of stops, not a continuous-world speedrun.
export function solve() {
  const cache = new Map();
  function visit(from, left) {
    if (!left.length) return { meters: distance(from, "Till"), order: [] };
    const key = from + "|" + left.join(",");
    if (cache.has(key)) return cache.get(key);
    let best = { meters: Infinity };
    for (const to of left) {
      const rest = visit(
          to,
          left.filter((n) => n !== to),
        ),
        meters = distance(from, to) + rest.meters;
      if (meters < best.meters) best = { meters, order: [to, ...rest.order] };
    }
    cache.set(key, best);
    return best;
  }
  return visit("Entry", items);
}
export function run(name, order, pace, dwell) {
  const path = ["Entry", ...order, "Till"];
  const meters = path.slice(1).reduce((m, b, i) => m + distance(path[i], b), 0);
  return {
    name,
    order,
    meters,
    pace,
    dwell,
    points: path.slice(1).flatMap((b, i) => segment(path[i], b)),
    seconds: meters / pace + order.length * dwell + 20,
  };
}
export const routes = [
  run("Optimal", solve().order, 3.8, 3),
  run(
    "Everyday",
    ["Apples", "Steak", "Corn", "Beans", "Milk", "Peas", "Bread", "Cheese"],
    2.4,
    6,
  ),
  run(
    "Backtracking",
    ["Bread", "Corn", "Milk", "Apples", "Cheese", "Beans", "Steak", "Peas"],
    1.8,
    10,
  ),
];
export function score(
  seconds,
  {
    asks = 0,
    doors = 0,
    bag = true,
    extras = 0,
    tokens = 0,
    valid = true,
  } = {},
) {
  if (!valid) return null;
  const ratio = Math.max(1, seconds / routes[0].seconds);
  return Math.max(
    0,
    Math.round(1150 / ratio ** 1.25) -
      10 * asks -
      15 * doors -
      Number(!bag) -
      40 * extras +
      5 * Math.min(tokens, 2),
  );
}
if (typeof window === "undefined" && process.argv[1]?.endsWith("/bench.js")) {
  for (const r of routes)
    console.log(
      r.name,
      r.order.join(" → "),
      r.meters + " m",
      r.seconds.toFixed(1) + " s",
      score(r.seconds) + " pts",
    );
}
