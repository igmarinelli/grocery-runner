import { runs, itemRange } from "./difficulty.js";

// Keep focus on the combobox throughout. Moving between options previews
// them, but only a click or Enter/Space commits a new shopping list.
export function runPicker(ui, initial, choose) {
  const button = ui.difficulty,
    menu = ui.runOptions;
  let selected = runs.indexOf(initial),
    focus = selected;
  const label = (run) => `
    <svg class="meter" width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path d="M1 12h4v7H1z"/><path class="mid" d="M8 7h4v12H8z"/><path class="high" d="M15 1h4v18h-4z"/>
    </svg>
    <span class="runTitle">${run.title}</span>
    <span class="runInfo">${run.difficulty} · ${itemRange(run)}</span>`;
  const options = runs.map((run, i) => {
    const row = document.createElement("li");
    row.setAttribute("role", "option");
    row.id = "run-" + run.id;
    row.dataset.run = run.id;
    row.innerHTML =
      label(run) +
      '<svg class="check" width="16" height="14" viewBox="0 0 16 14" stroke="currentColor" fill="none" stroke-width="2.5" aria-hidden="true"><path d="m1 7 5 5 9-10"/></svg>';
    row.onpointermove = () => highlight(i);
    row.onmousedown = (e) => e.preventDefault();
    row.onclick = () => accept(i);
    menu.append(row);
    return row;
  });
  function render() {
    const run = runs[selected];
    button.value = button.dataset.run = run.id;
    button.innerHTML =
      label(run) +
      '<svg class="chevron" width="14" height="9" viewBox="0 0 14 9" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="m1 1 6 6 6-6"/></svg>';
    options.forEach((row, i) =>
      row.setAttribute("aria-selected", String(i === selected)),
    );
  }
  function highlight(i) {
    focus = (i + options.length) % options.length;
    button.setAttribute("aria-activedescendant", options[focus].id);
    options.forEach((row, j) => row.classList.toggle("active", j === focus));
  }
  function align() {
    const rect = button.getBoundingClientRect();
    menu.classList.toggle(
      "above",
      innerHeight - rect.bottom < menu.offsetHeight + 12 &&
        rect.top > menu.offsetHeight + 12,
    );
  }
  function open() {
    menu.hidden = false;
    button.setAttribute("aria-expanded", "true");
    highlight(selected);
    align();
  }
  function close() {
    button.setAttribute("aria-expanded", "false");
    button.removeAttribute("aria-activedescendant");
    menu.hidden = true;
  }
  function accept(i) {
    close();
    button.focus({ preventScroll: true });
    if (i === selected) return;
    selected = i;
    render();
    choose(runs[i]);
  }
  button.onclick = () => (menu.hidden ? open() : close());
  button.onkeydown = (e) => {
    if (e.key === "Tab") {
      close();
      return;
    }
    if (
      !["Escape", "Enter", " ", "ArrowUp", "ArrowDown", "Home", "End"].includes(
        e.key,
      )
    )
      return;
    e.stopPropagation();
    e.preventDefault();
    if (e.key === "Escape") return close();
    if (e.key === "Enter" || e.key === " ") {
      if (!e.repeat) menu.hidden ? open() : accept(focus);
      return;
    }
    if (menu.hidden) open();
    if (e.key === "Home") highlight(0);
    else if (e.key === "End") highlight(options.length - 1);
    else highlight(focus + (e.key === "ArrowDown" ? 1 : -1));
  };
  document.addEventListener("pointerdown", (e) => {
    if (!menu.hidden && !button.parentElement.contains(e.target)) close();
  });
  window.addEventListener("resize", () => {
    if (!menu.hidden) align();
  });
  window.addEventListener("blur", close);
  render();
}
