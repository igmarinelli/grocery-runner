// Challenge data comes from the successful attempt in D1. A local win may
// still be shared as plain text, but cannot create a public challenge.
export function results(ui, board) {
  let target = ui.challenge.hidden
    ? null
    : {
        points: Number(ui.challenge.dataset.points),
        size: Number(ui.challenge.dataset.size),
        name: ui.challenge.dataset.name,
      };
  let nextTarget,
    generation = 0,
    resetLabel;
  const label = ui.shareScore.querySelector("span");
  function reset() {
    generation++;
    clearTimeout(resetLabel);
    ui.winPanel.hidden = ui.aislewise.hidden = ui.manualShare.hidden = true;
    ui.shareScore.onclick = null;
    ui.shareScore.disabled = true;
    ui.again.textContent = "New run   →";
    ui.finish.classList.remove("won");
    nextTarget = null;
  }
  function verdict(points) {
    if (!target) return "List approved";
    const name = target.name || "your best";
    if (points === target.points) return "Tied " + name;
    return points > target.points
      ? "You beat " + name + "!"
      : "Target · " + target.points + " pts";
  }
  function win(r, size, pending, seconds, format, bestTime) {
    ui.finish.classList.add("won");
    ui.winPanel.hidden = ui.aislewise.hidden = false;
    ui.playerResult.textContent = board.nickname;
    ui.rank.textContent = "Checking global rank…";
    ui.rank.disabled = true;
    label.textContent = "Saving score…";
    const stamp = generation;
    const runTarget = { points: r.score, size };
    nextTarget = runTarget;
    ui.targetHint.textContent = "Beat " + r.score + " pts on your next run";
    pending.then((data) => {
      if (stamp !== generation) return;
      const score = data?.points ?? r.score;
      const best = data?.global ?? board.localBest();
      nextTarget = best
        ? { points: best.points, size: best.size }
        : { points: score, size };
      ui.targetHint.textContent =
        "Beat your best · " + nextTarget.points + " pts";
      ui.playerResult.textContent = board.nickname;
      ui.outcome.textContent = verdict(score) + "  /  " + size + " items";
      ui.verdict.textContent = score + " points";
      const clock = ui.receipt.firstElementChild;
      clock.querySelector("strong").textContent = format(
        data?.ms != null ? data.ms / 1000 : seconds,
      );
      clock.querySelector("span").textContent =
        "Best " +
        format(bestTime() ?? (data?.ms != null ? data.ms / 1000 : seconds));
      if (data)
        ui.receipt.children[2].querySelector("b").textContent =
          "+" + data.bonus;
      ui.rank.disabled = false;
      ui.rank.textContent = data?.global
        ? "Global rank #" + data.global.place + "   ↗"
        : "Local scores   ↗";
      ui.rank.onclick = () => board.show(data?.global ? 0 : size);
      const url = data?.challenge
        ? new URL(data.challenge, location.origin).href
        : null;
      const normal = url ? "Share your score" : "Share score as text";
      const text =
        board.nickname +
        " scored " +
        score +
        " points with " +
        size +
        " items. Beat me at Grocery Runner!";
      label.textContent = normal;
      ui.shareScore.disabled = false;
      ui.shareScore.onclick = async () => {
        if (navigator.share) {
          try {
            await navigator.share({
              title: "Beat me at Grocery Runner!",
              text,
              ...(url ? { url } : {}),
            });
            return;
          } catch (error) {
            if (error.name === "AbortError") return;
          }
        }
        try {
          await navigator.clipboard.writeText(url || text);
          if (stamp !== generation) return;
          label.textContent = url ? "Challenge link copied!" : "Score copied!";
          clearTimeout(resetLabel);
          resetLabel = setTimeout(() => (label.textContent = normal), 2400);
        } catch {
          if (stamp !== generation) return;
          ui.manualShare.hidden = false;
          ui.manualShare.value = url || text;
          ui.manualShare.select();
          label.textContent = "Copy below";
        }
      };
    });
  }
  function next() {
    if (nextTarget) {
      target = nextTarget;
      if (location.pathname.startsWith("/challenge/"))
        window.history.replaceState(null, "", "/");
      ui.challenge.hidden = false;
      const title = document.createElement("span"),
        score = document.createElement("strong");
      title.textContent = "Your best · " + target.size + " items";
      score.textContent = target.points + " pts";
      ui.challenge.replaceChildren(title, score);
    }
    reset();
  }
  reset();
  return {
    win,
    next,
    reset,
    get size() {
      return target?.size;
    },
  };
}
