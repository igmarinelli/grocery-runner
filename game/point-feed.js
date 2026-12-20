import { textCost, tipCost } from "./market-data.js";

// This is the provisional total the player can know while shopping.
// The paid receipt remains authoritative for all end-of-run changes.
export function shoppingPoints(credit, asked, tip = null) {
  let total = credit - (tip ? tipCost : 0);
  for (const p of asked) total -= textCost(p.family);
  return total;
}
export function signed(value) {
  return (value < 0 ? "−" : value > 0 ? "+" : "") + Math.abs(value);
}
export function settlement({ deductions, bonus, surprises = [] }) {
  // Events already shown while shopping stay off the list of new charges.
  // Never judge individual products before the home reaction.
  const paid = [],
    home = [];
  if (bonus) paid.push(["Time bonus", bonus]);
  for (const [cause, cost] of deductions) {
    if (cause === "Clerk tip" || cause === "Texts" || cause === "Wet floor") continue;
    const atTill = [
      "Freezer left open",
      "Cooler left open",
      "Paper bag",
    ].includes(cause);
    (atTill ? paid : home).push([cause, -cost]);
  }
  home.push(...surprises);
  return { paid, home };
}

export function pointFeed(message) {
  const feed = document.createElement("div");
  feed.id = "pointFeed";
  feed.setAttribute("role", "status");
  feed.setAttribute("aria-live", "polite");
  feed.setAttribute("aria-atomic", "false");
  document.body.append(feed);
  // Measure the animated notification's layout box, independent of its
  // slide-in transform. Long replies and narrow screens can wrap the text.
  function align() {
    feed.style.top = message.offsetHeight
      ? message.offsetTop + message.offsetHeight + 10 + "px"
      : "";
  }
  new ResizeObserver(align).observe(message);
  window.addEventListener("resize", align);
  function clear() {
    feed.replaceChildren();
  }
  function show(cause, amount, limit = 2) {
    if (!amount) return;
    const card = document.createElement("div");
    const badge = typeof amount === "string";
    card.className = badge ? "gain badge" : amount > 0 ? "gain" : "loss";
    const value = document.createElement("strong"),
      reason = document.createElement("span");
    value.textContent = badge
      ? amount
      : signed(amount) + (Math.abs(amount) === 1 ? " pt" : " pts");
    reason.textContent = cause;
    card.append(value, reason);
    if (feed.childElementCount >= limit) feed.firstElementChild.remove();
    feed.append(card);
    align();
    setTimeout(() => card.remove(), 2350);
  }
  function stage(rows, limit = 2) {
    clear();
    // Keep the first cause explicit even with a long receipt. Every
    // individual line still appears, in full, on the score screen.
    if (rows.length <= limit) {
      for (const row of rows) show(...row, limit);
    } else {
      show(...rows[0]);
      const others = rows.slice(1);
      const what =
        others.length === 2
          ? others.map(([cause]) => cause).join(" · ")
          : others.length + " more adjustments";
      show(
        what,
        others.reduce((sum, [, n]) => sum + n, 0),
      );
    }
  }
  return { clear, show, stage };
}
