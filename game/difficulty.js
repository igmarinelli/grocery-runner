export const runs = [
  { id: "quick", title: "Quick Stop", difficulty: "Easy", sizes: [8, 9] },
  { id: "weekly", title: "Weekly Shop", difficulty: "Medium", sizes: [10, 11] },
  { id: "haul", title: "Big Haul", difficulty: "Extreme", sizes: [12] },
];
export const runForSize = (size) =>
  runs.find((run) => run.sizes.includes(size));
export const itemRange = (run) => run.sizes.join("–") + " items";

// Session cookies share first-start flags between tabs. Offline files can
// use tab storage. Keep this independent of historical scores and playlists.
export function runSession() {
  const started = new Set();
  function played(id) {
    if (started.has(id)) return true;
    const key = "gr_" + id;
    try {
      if (document.cookie.split(/;\s*/).includes(key + "=1")) return true;
    } catch {}
    try {
      return sessionStorage.getItem(key) === "1";
    } catch {
      return false;
    }
  }
  return {
    size(run, random = Math.random) {
      if (run.sizes.length === 1 || !played(run.id)) return run.sizes[0];
      return run.sizes[Math.floor(random() * run.sizes.length)];
    },
    start(run) {
      if (run.sizes.length === 1 || played(run.id)) return;
      started.add(run.id);
      const key = "gr_" + run.id;
      try {
        document.cookie = key + "=1; Path=/; SameSite=Lax";
        if (document.cookie.split(/;\s*/).includes(key + "=1")) return;
      } catch {}
      try {
        sessionStorage.setItem(key, "1");
      } catch {}
    },
  };
}

// A practice rival or local player can appear in both lengths in a tier.
export function bestByName(rows) {
  const names = new Set();
  return [...rows]
    .sort((a, b) => b.points - a.points || a.ms - b.ms)
    .filter((row) => {
      const key = row.nickname.toLowerCase();
      if (names.has(key)) return false;
      names.add(key);
      return true;
    });
}
