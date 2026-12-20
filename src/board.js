import { routes, score, stops, xs, ys } from "./bench.js";
const $ = (s) => document.querySelector(s);
let study = false,
  tab = 0,
  scene = 0,
  bread = "Sourdough",
  ask = false,
  door = true,
  bag = true,
  route = 1,
  now = 0;
const beats = [
  [
    "Entrance",
    "The clock starts here.",
    "You have eight groceries to find. A rival heads straight for the bakery. Do you follow, or take the apples under the water tower first?",
    "Wife",
    "Eight things. We’ve got this.",
    "00:00",
    "0 / 8",
    "Three faint marks suggest the next departments. The nearest glows a little brighter.",
  ],
  [
    "Apples",
    "Three kinds of apple.",
    "She said “apples.” The lunchbox note says she wants something sweet and crisp. Take the Fuji, look down, then drop it into the basket.",
    "You",
    "Pretty sure we’re a Fuji family.",
    "00:14",
    "1 / 8",
    "Aim to inspect  ·  E to pick up  ·  E over the basket to stow",
  ],
  [
    "Butcher",
    "One steak, three cuts.",
    "The sizzle is coming from the samples. Leon remembers you braised the last steak. Tonight the note says “that marbled one for the grill.”",
    "Leon",
    "How ya doing, young man?",
    "00:43",
    "2 / 8",
    "Choose ribeye, tenderloin or top sirloin. Take the wrapped steak with E.",
  ],
  [
    "Frozen",
    "That apple can roll.",
    "Two cans later, you sprint past the warning. Pick up the spill, stow the peas and decide whether to double back for the freezer door.",
    "Stocker",
    "Watch out, this is wet!",
    "01:36",
    "5 / 8",
    "",
  ],
  [
    "Bakery",
    "She just wrote “bread.”",
    "The note says “something tangy for toast.” Do you trust your memory or spend ten points to text her? The receipt won’t give away the answer.",
    "You",
    "Last time it was the long one. Right?",
    "02:19",
    "7 / 8",
    "",
  ],
  [
    "Checkout",
    "Lane three is moving.",
    "Self-checkout is closed. Joy scans the last item and asks about a bag. The clock stops at payment. At home, the bread still has to pass inspection.",
    "Joy",
    "Hey honey, your wife must be hungry, huh?",
    "03:17",
    "8 / 8",
    "",
  ],
  ["Home", "", "", "Wife", "", "03:17", "8 / 8", ""],
];
function artBox(id) {
  if (id === 4 && study)
    return (
      '<span class="art"><img style="width:100%;height:100%" alt="Blender material study" src="' +
      bakery +
      '"></span>'
    );
  const sheet = art.length === 2,
    src = sheet ? Math.floor(id / 4) : id;
  const pos = sheet
    ? "left:" +
      (id % 2 ? "-100.75%" : "-.25%") +
      ";top:" +
      (id % 4 > 1 ? "-100.75%" : "-.25%")
    : "width:100%;height:100%";
  return (
    '<span class="art"><img alt="" style="' +
    pos +
    '" src="' +
    art[src] +
    '"></span>'
  );
}
function options(key, values, current) {
  return (
    '<div class="pills">' +
    values
      .map(
        ([value, label]) =>
          `<button data-${key}="${value}" aria-pressed="${value === current}">${label}</button>`,
      )
      .join("") +
    "</div>"
  );
}
function story() {
  const fail = bread === "Italian",
    id = scene === 6 && fail ? 7 : scene;
  let [name, title, copy, speaker, line, time, count, hint] = beats[scene],
    control = "";
  const total = score(routes[1].seconds, {
    asks: +ask,
    doors: +!door,
    bag,
    valid: !fail,
  });
  if (scene === 3) {
    control = options(
      "door",
      [
        [true, "R  ·  Close it"],
        [false, "Keep running"],
      ],
      door,
    );
    hint = door
      ? "Cold air stays inside."
      : "−15 points at checkout for the open door.";
  }
  if (scene === 4) {
    control =
      options(
        "bread",
        [
          ["Italian", "Italian"],
          ["Sourdough", "Sourdough"],
        ],
        bread,
      ) +
      '<button class="option" data-ask ' +
      (ask ? "disabled" : "") +
      ">" +
      (ask ? "Text sent  ·  −10 pts" : "F  ·  Ask her  −10 pts") +
      "</button>";
    if (ask) {
      speaker = "Wife";
      line = "Sourdough, babe. The round one.";
    }
  }
  if (scene === 5) {
    control = options(
      "bag",
      [
        [true, "Brought one"],
        [false, "Need a bag  −1"],
      ],
      bag,
    );
    hint = "You · “Tell me about it.”";
  }
  if (scene === 6) {
    title = fail ? "Game over." : total + " points.";
    line = fail
      ? "You took Italian bread. I asked for sourdough."
      : "You remembered the sourdough!";
    copy = fail
      ? "The other seven items were right. This run stays off the leaderboard. Go back to the bakery and try the other loaf."
      : "All eight groceries passed. " +
        (ask ? "That text cost ten points. " : "") +
        "The clock stopped at checkout. Enjoy the look on her face.";
    hint =
      "533 base  ·  −" +
      +ask * 10 +
      " text  ·  −" +
      +!door * 15 +
      " freezer  ·  −" +
      +!bag +
      " bag" +
      (fail ? "  ·  Unranked" : "");
    control =
      '<button data-go="4" class="option">Change the bread</button><a class="note" href="https://aislewise.igma.app/" target="_blank" rel="noopener">Tired of grocery running? Try Aislewise for free ↗</a>';
  }
  $("#story").innerHTML =
    `<div class="bar"><h1>One run at Holy Foods</h1><small>Lincoln Park &nbsp; / &nbsp; Scene ${scene + 1} of 7</small></div>
 <div class="grid"><div class="shot" role="img" aria-label="${name} concept. ${line}">${artBox(id)}${scene === 0 ? '<span class="tag">BeanBolt</span><span class="tag second">Peach42</span>' : ""}
 ${scene === 6 ? "" : '<div class="hud"><b>' + time + "</b><b>" + count + "</b></div>"}
 <div class="caption" ${scene === 4 ? (ask ? 'style="bottom:auto;top:21%"' : 'style="display:none"') : ""}>${speaker === "Wife" && scene !== 6 ? '<span class="face"><img alt="" src="' + art[1] + '"></span>' : ""}<strong>${speaker}</strong> ${line}</div></div>
 <div class="side" aria-live="polite"><div class="label">0${scene + 1} &nbsp; / &nbsp; ${name}</div><h2>${title}</h2><p>${copy}</p>${control}${scene === 4 ? '<button class="compare" data-study>' + (study ? "Show concept art" : "Compare local Blender render") + " ↗</button>" : ""}${hint ? '<div class="hint">' + hint + "</div>" : ""}
 <div class="actions"><button aria-label="Previous scene" data-go="${scene - 1}" ${scene === 0 ? "disabled" : ""}>←</button><button class="primary" data-go="${scene === 6 ? "reset" : scene + 1}">${scene === 6 ? "New run" : scene === 5 ? "Unpack at home" : "Next scene"} &nbsp; →</button></div></div></div>
 <div class="strip">${beats.map((b, i) => `<button data-go="${i}" aria-pressed="${scene === i}"><span class="thumb">${artBox(i === 6 && fail ? 7 : i)}</span><span><em>0${i + 1}</em>${b[0]}</span></button>`).join("")}</div>
 <p class="note">Concept storyboard &nbsp;·&nbsp; Use ← and → to move between scenes. Try choices in Frozen, Bakery and Checkout. Times are illustrative.</p>`;
  const active = $(".strip [aria-pressed=true]");
  $(".strip").scrollLeft = active.offsetLeft - $(".strip").offsetLeft - 80;
}
const fmt = (t) =>
  Math.floor(Math.round(t) / 60) +
  ":" +
  String(Math.round(t) % 60).padStart(2, "0");
function map() {
  const r = routes[route],
    color = ["#14754d", "#2763a2", "#b74e20"][route];
  const rect = (x, y, w, h, t, c = "#e6ece2") =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1" fill="${c}"/><text x="${x + w / 2}" y="${y + h / 2 + 0.6}">${t}</text>`;
  const order = ["Entry", ...r.order, "Till"];
  $("#map").innerHTML =
    `<div class="bar"><h1>What’s the fastest route?</h1>${options(
      "route",
      routes.map((r, i) => [i, r.name]),
      route,
    )}</div>
 <div class="grid"><svg viewBox="-1 -1 90 66" role="img" aria-label="Hypothetical walking lanes for the eight groceries" text-anchor="middle" font-size="1.72" font-weight="750" fill="#204539">
 ${rect(1, 1, 17, 8, "Cheese", "#f6e8bd") + rect(19, 1, 17, 8, "Bakery", "#f6e8bd") + rect(37, 1, 14, 8, "Hot bar") + rect(52, 1, 10, 8, "Fish", "#d9ecee") + rect(63, 1, 23, 8, "Butcher", "#f7dad2")}
 ${rect(1, 15, 6.6, 16, "Milk", "#d9ecee") + rect(12.4, 15, 5.6, 16, "Wine", "#f2dada") + rect(70.4, 15, 5.1, 16, "Deli") + rect(80.4, 15, 5.1, 16, "")}
 ${Array.from({ length: 6 }, (_, i) => rect(22 + i * 8, 15, 4, 16, "", i < 2 ? "#d9ecee" : "#e7eae2") + rect(22 + i * 8, 36.5, 4, 13, "")).join("")}
 ${rect(1, 36.5, 16.9, 13, "Florals") + rect(70.4, 36.5, 5.1, 13, "", "#cde7bc") + rect(80.4, 36.5, 5.1, 13, "", "#cde7bc")}
 ${[1, 2, 3, 4].map((n, i) => rect(25 + 8 * i, 57, 6, 5, n, "#c7e4c4")).join("")}
 ${rect(2, 55, 18, 6, "Self · closed") + rect(57, 55, 13, 6, "Coffee")}
 <g stroke="#d7e1d6" stroke-dasharray=".4 .55" stroke-width=".28">${xs.map((x) => `<path d="M${x} 12V52"/>`).join("")}${ys.map((y) => `<path d="M10 ${y}H78"/>`).join("")}</g>
 <polyline id="path" points="${r.points.map((a) => a.join(",")).join(" ")}" fill="none" stroke="${color}" stroke-width=".76" stroke-linejoin="round" opacity=".8"/>
 ${order
   .map((n, i) => {
     const [x, y] = stops[n];
     return `<circle cx="${x}" cy="${y}" r="1.72" fill="${color}"/><text x="${x}" y="${y + 0.61}" fill="white">${i === 0 ? "S" : i === 9 ? "✓" : i}</text><text x="${x}" y="${y + 4.05}" stroke="white" stroke-width=".75" paint-order="stroke">${i === 9 ? "" : n}</text>`;
   })
   .join("")}
 <circle id="pin" r="1.43" fill="#ffb343" stroke="#142f28" stroke-width=".52"/>
 </svg><div class="side"><div class="label">Eight stops &nbsp; / &nbsp; Draft 01</div><h2>${r.name}</h2>
 <div class="stats"><div><b>${r.meters} m</b>Distance</div><div><b>${fmt(r.seconds)}</b>Time</div><div><b>${score(r.seconds)}</b>Points</div></div>
 <p>${r.order.join(" → ")} → Till 3</p>
 <div><div class="row"><label for="distance">Trace the route</label><b id="meter"></b></div><input id="distance" type="range" min="0" max="${r.meters}" value="${now}"></div>
 <div class="hint">${r.pace} m/s &nbsp; · &nbsp; ${r.dwell}s per pickup &nbsp; · &nbsp; 20s to pay</div>
 <p class="note">The solver finds the shortest walk along these lanes. Other routes use scripted orders. Speeds, dimensions and scores are estimates. No human percentile data yet.</p></div></div>
 <p class="note" style="margin-top:20px">Planning view only. The store is inspired by the Chicago flagship. Exact aisle positions and dimensions await an on-site check.</p>`;
  $("#distance").oninput = (e) => {
    now = +e.target.value;
    pin();
  };
  pin();
}
function pin() {
  const pt = $("#path").getPointAtLength(now);
  $("#pin").setAttribute("cx", pt.x);
  $("#pin").setAttribute("cy", pt.y);
  $("#meter").textContent = now + " m";
}
function render() {
  document
    .querySelectorAll("section")
    .forEach((el, i) => (el.hidden = i !== tab));
  document
    .querySelectorAll("[data-tab]")
    .forEach((el, i) => el.setAttribute("aria-pressed", i === tab));
  if (tab === 0) story();
  if (tab === 1) map();
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const d = b.dataset;
  if ("tab" in d) tab = +d.tab;
  if ("route" in d) {
    route = +d.route;
    now = 0;
  }
  if ("go" in d) {
    if (d.go === "reset") {
      scene = 0;
      ask = false;
      study = false;
      bread = "Sourdough";
      door = bag = true;
    } else scene = +d.go;
  }
  if ("study" in d) study = !study;
  if ("ask" in d) ask = true;
  if ("bread" in d) bread = d.bread;
  if ("door" in d) door = d.door === "true";
  if ("bag" in d) bag = d.bag === "true";
  render();
});
document.addEventListener("keydown", (e) => {
  if (tab !== 0 || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === "ArrowRight") scene = Math.min(6, scene + 1);
  else if (e.key === "ArrowLeft") scene = Math.max(0, scene - 1);
  else if (e.key.toLowerCase() === "f" && scene === 4) ask = true;
  else if (e.key.toLowerCase() === "r" && scene === 3) door = !door;
  else return;
  render();
});
render();
