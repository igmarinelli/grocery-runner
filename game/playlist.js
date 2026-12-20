// Album indices of the original arrangements in lounge.js.
const order = [0, 3, 4];
const key = "grocery-runner:music-runs";

export function playlist() {
  let state = { next: 0 };
  function load() {
    try {
      const record = JSON.parse(localStorage.getItem(key));
      if (Number.isInteger(record?.next) && order[record.next] !== undefined)
        state = record;
    } catch { /* Continue in memory if storage is disabled. */ }
  }
  function save() {
    try { localStorage.setItem(key, JSON.stringify(state)); } catch {}
  }
  return {
    start(now = new Date()) {
      load();
      if (now.getTime() >= state.resetAt) state = { next: 0 };
      const index = order[state.next];
      state.next = Math.min(state.next + 1, order.length - 1);
      save();
      return index;
    },
    finish(result, now = new Date()) {
      if (!result.win || result.score < 1000) return;
      load();
      // Calendar midnight accounts for daylight saving and late-night runs.
      state.resetAt = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
      save();
    },
  };
}
