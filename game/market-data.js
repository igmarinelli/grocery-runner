import {aisles} from "./aisles.js";
// Floor coordinates in metres. Local +Z points out from the display.
export const counters = [
  [
    "Apples",
    15.75,
    23.9,
    0,
    3.8,
    "fruit",
    [
      [
        "Apples",
        "Granny Smith",
        149,
        "97bc29",
        "Tart, green, perfect for pie.",
      ],
      ["Apples", "Fuji", 129, "ce3126", "Crisp, sweet and red."],
      ["Apples", "Golden Delicious", 159, "edba20", "Yellow, mellow, sweet."],
    ],
  ],
  [
    "Citrus & pears",
    15.75,
    18,
    0,
    3.8,
    "fruit",
    [
      ["Lemon", "Lemon", 99, "f7c321"],
      ["Orange", "Orange", 109, "ee660b"],
      ["Pear", "Pear", 139, "afc532"],
    ],
  ],
  [
    "Butcher",
    6.3,
    0,
    0,
    4.4,
    "meat",
    [
      ["Steak", "Ribeye", 1899, "be4342", "The marbled one for the grill."],
      ["Steak", "Tenderloin", 2399, "a23132", "The most tender cut."],
      [
        "Steak",
        "Top sirloin",
        1499,
        "be3730",
        "Lean and from the top of the sirloin.",
      ],
    ],
  ],
  [
    "Bakery",
    0,
    0,
    0,
    2.34,
    "bread",
    [
      ["Bread", "Italian", 449, "ce8431", "The long one for garlic bread."],
      ["Bread", "Sourdough", 699, "ab631f", "The tangy one for toast."],
      ["Bread", "Rye bread", 649, "723c1c", "The dark, seeded brick loaf."],
    ],
  ],
  [
    "Dairy",
    -6.4,
    0,
    0,
    5.25,
    "carton",
    [
      ["Milk", "Whole milk", 479, "ba4137"],
      ["Milk", "Oat milk", 539, "b98240"],
      ["Milk", "2% milk", 449, "4484ab"],
      ["Cheese","Cheddar", 379, "e29c2a","The orange block in dairy."],
      ["Yogurt", "Yogurt", 199, "346985"],
      ["Greek yogurt", "Greek yogurt", 329, "547aad"],
      ["Butter", "Butter", 399, "bd8829"],
    ],
  ],
  [
    "Frozen",
    -21.64,
    13,
    Math.PI / 2,
    5.5,
    "frozen",
    [
      ["Frozen peas", "Frozen peas", 329, "368e59"],
      ["Waffles", "Waffles", 399, "d78421"],
      ["Berries", "Frozen berries", 649, "8a3c6b"],
      ["Pizza", "Frozen pizza", 799, "b74127"],
      ["Ice cream", "Ice cream", 569, "3b86a3"],
      ["Fries", "Fries", 389, "c2962f"],
    ],
  ],
  [
    "Canned goods",
    1.8,
    23.36,
    0,
    1.66,
    "can",
    [
      ["Corn", "Sweet corn", 159, "e5a317"],
      ["Corn", "Golden corn", 179, "c58616"],
      ["Beans", "Black beans", 139, "425978"],
      ["Beans", "Pinto beans", 149, "a25832"],
      ["Soup", "Tomato soup", 229, "c33329"],
      ["Canned peas", "Canned peas", 169, "448534"],
      ["Tuna", "Canned tuna", 279, "287e95"],
      ["Peaches", "Canned peaches", 269, "d5722b"],
    ],
  ],
  [
    "Pantry",
    -5.9,
    23.36,
    0,
    1.66,
    "box",
    [
      ["Pasta", "Pasta", 279, "b03326"],
      ["Rice", "Rice", 499, "197261"],
      ["Cereal", "Cereal", 549, "c47517"],
      ["Oats", "Oats", 429, "397491"],
      ["Coffee", "Coffee", 849, "643727"],
      ["Crackers", "Crackers", 349, "bb6123"],
    ],
  ],
  ["Flowers",21.69,28.33,-Math.PI/2,1.66,"flowers",[
    ["Flowers","Sunflowers",999,"f3b132"],["Flowers","Pink daisies",849,"e36893"]]],
  ["Cold beer",-21.64,20.45,Math.PI/2,2.38,"beer",[
    ["Beer","Lager",349,"b6482b"],["Beer","Pale ale",399,"215972"],["Beer","Pilsner",369,"20754c"]]],
  ["Candles",-21.64,27.7,Math.PI/2,2.16,"candle",[
    ["Candles","Vanilla candle",799,"a57142"],["Candles","Cedar candle",899,"33504c"],["Candles","Rose candle",899,"973e54"]]],
  ["Seafood",-17.44,12,-Math.PI/2,2.4,"fish",[
    ["Salmon","Salmon",1099,"f18d54"],["Cod","Cod",949,"eedac1"],["Trout","Trout",799,"839698"]]],
  ["Chilled",21.64,21.5,-Math.PI/2,4.8,"chiller",[
    ["Eggs","Eggs",449,"f3bb75"],
    ["Cut broccoli","Cut broccoli",349,"407339"],
    ["Cut cauliflower","Cut cauliflower",399,"f3edd2"],
    ["Strawberries","Strawberries",549,"b0362a"],["Orange juice","Orange juice",629,"cb8131"]]],
  ["Deli",12.3,0,0,5.2,"deli",[
    ["Turkey","Turkey",899,"b86142"],["Ham","Ham",899,"c35452"],["Salami","Salami",799,"ad4839"],["Cheese","Swiss cheese",549,"d5a540","The slices with holes at the deli."]]],
  ["Prepared foods",-18.6,0,0,5.2,"prepared",[
    ["Salad","Salad",749,"409151"],["Sandwich","Sandwich",849,"bc7938"],["Sushi","Sushi",1199,"241a1e"],["Hummus","Hummus",449,"dc9e53"]]],
  ["Pastry",-12.6,0,0,5.2,"pastry",[
    ["Croissant","Croissant",329,"ad6a31"],["Bagel","Bagel",199,"c28643"],["Muffin","Muffin",369,"bf6a49"],["Cookie","Cookie",299,"91562b"]]],
  ...aisles,
  ["Vegetables",15.75,12.22,0,3.8,"fruit",[
    ["Tomato","Tomato",129,"ce2923"],["Avocado","Avocado",199,"48572c"],["Lime","Lime",69,"7ba427"]]],
  ["Orchard fruit",15.75,6.55,0,3.8,"fruit",[
    ["Plum","Plum",109,"89345f"],["Peach","Peach",149,"e79056"],["Grapefruit","Grapefruit",159,"eca549"]]],
  ["Specialty cheese",-21.64,5.60,Math.PI/2,5,"cheesecase",[
    ["Cheese","Brie",799,"e1ba76","The soft wheel at specialty cheese."],["Cheese","Gouda",849,"d08330","Look for the wax rind at specialty cheese."],["Cheese","Manchego",949,"efcb83","The Spanish wedge at specialty cheese."],["Cheese","Parmesan",1099,"dcc584","The hard wedge for grating at specialty cheese."]]],
  ["Wine",-21.64,24.2,Math.PI/2,3.56,"wine",[
    ["Wine","Pinot noir",1499,"923647"],["Wine","Merlot",1199,"71263c"],["Wine","Chardonnay",1299,"e8b845"]]],
  ...[
    ["The orchard",22.54,"Gala apple","Honeycrisp","Pink Lady"],
    ["Winter citrus",16.64,"Mandarin","Blood orange","Tangerine"],
    ["Roots",10.86,"Potato","Red onion","Yellow onion"],
    ["Summer fruit",5.19,"Nectarine","Apricot","Asian pear"]
  ].map(([name,z,...items])=>[name,15.75,z,Math.PI,3.8,"fruit",items.map((item,k)=>[item,item,99+k*20,"bc743d"])]),
].map(([name, x, z, angle, width, kind, rows], id) => {
  const station = { name, x, z, angle, width, kind, id };
  station.at = (u, d) => [
    x + Math.cos(angle) * u + Math.sin(angle) * d,
    z - Math.sin(angle) * u + Math.cos(angle) * d,
  ];
  station.approach = station.at(0,kind==="fish"?1.43:1.92);
  station.products = rows.map(([family, name, cents, color, hint], i) => ({
    family,
    name,
    cents,
    color,
    hint,
    station: id,
    kind,
    i,
    u: width * ((i + 0.5) / rows.length - 0.5),
  }));
  return station;
});
export const goods = counters.flatMap((s) => s.products);
export const lanes = [-14.3,-8.6,-2.9,2.8].map((x, i) => ({
  x,
  z: 30.14,
  number: i + 1,
}));
export const entry = [16.15, 28.95];
// Interior faces of the glass mullions, rear wall and shopfront kickboard.
// Keep physical footprints separate from the runner's 44 cm shoulder width.
export const perimeter = [-22.106, -2.15, 22.106, 32.21];
const shoulder = 0.22;
const inset = ([x1, z1, x2, z2], d) => [x1 + d, z1 + d, x2 - d, z2 - d];
export const bounds = inset(perimeter, shoulder);
export const fixtures = [];
function footprint(x, z, width, depth) {
  fixtures.push([x - width / 2, z - depth / 2, x + width / 2, z + depth / 2]);
}

for (const s of counters) {
  // Local back and front distances along the display's normal, in metres.
  function display(back, front, width = s.width) {
    const [x, z] = s.at(0, (front + back) / 2);
    const depth = front - back;
    if (Math.abs(s.angle) === Math.PI / 2) footprint(x, z, depth, width);
    else footprint(x, z, width, depth);
  }
  switch (s.kind) {
    case "box":
    case "can":
      display(-7.65, 0.65, s.width + 0.104); // both runs, endcap and back board
      break;
    case "fruit":
      display(-0.669, 0.669);
      break;
    case "fish":
      display(-0.426, 0.426);
      break;
    case "flowers":
      display(-0.279, 0.415, s.width + 0.04);
      break;
    case "beer":
    case "frozen":
      display(-0.545, 0.684, s.width + 0.064);
      break;
    case "wine":
    case "cheesecase":
      display(-0.485, 0.61);
      break;
    case "chiller":
      display(-0.499, 0.617);
      break;
    case "carton":
      display(-0.499, 0.65, s.width + 0.038);
      break;
    case "candle":
      display(-0.545, 0.65, s.width + 0.064);
      break;
    case "bread":
      // The bakery sign is much narrower than the countertop in scene.js.
      display(-0.514, 0.514, 4.94);
      display(-1.024, -0.92, 1.69);
      break;
    case "meat":
      display(-0.65, 0.663, s.width + 0.08);
      break;
    case "prepared":
    case "deli":
    case "pastry":
      display(-0.499, 0.575);
      display(-1.9, -1.78, s.width + 0.08);
      break;
  }
}

// The rear counter workspaces are open. Only millwork occupies these strips.
footprint(-7, -1.69, 6.14, 0.512);
footprint(0, -1.71, 2.15, 0.07);
for (const side of [-1, 1]) {
  footprint(side * 1.84, -1.403, 1.66, 0.404); // deck oven including its handles
  footprint(side * 2.965, -1.45, 0.755, 0.36);
}
footprint(6.32, -1.839, 5.04, 0.14); // butcher's tile, spice shelf and knife rail
footprint(4.77, -1.622, 1.26, 0.31);
footprint(7.75, -1.67, 1.12, 0.075);
for (const x of [-9.6, 9.76, 3.23, -3.39]) footprint(x, 0.19, 0.636, 0.636);

// The tank is above head height. Two sides have cross-braces and the
// opposite corner has a single upright. Leave the open sides passable.
footprint(19.18, 14.99 + 0.417, 0.939, 0.105);
footprint(19.18 + 0.417, 14.99, 0.105, 0.939);
footprint(19.18 - 0.417, 14.99 - 0.417, 0.105, 0.105);

for (const { x, z } of lanes) {
  // checkout.js rotates each till 180 degrees. Its bagging return is on the
  // positive X side. Leave the cashier mat, spaces between lanes and exit open.
  footprint(x, z + 0.09, 3.544, 0.945);
  footprint(x + 1.301, z + 1.234, 0.899, 1.366);
}
export const walls = fixtures.map((rect) => inset(rect, -shoulder));
export function free(x, z) {
  return (
    x >= bounds[0] &&
    z >= bounds[1] &&
    x <= bounds[2] &&
    z <= bounds[3] &&
    !walls.some(([a, b, c, d]) => x > a && x < c && z > b && z < d)
  );
}
export const money = (cents) => "$" + (cents / 100).toFixed(2);
// Preserve the original Yogurt ID for saved lists and scores.
export const productName = (p) => p.name === "Yogurt" ? "Regular yogurt" : p.name;
export const label = (p) =>
  p.family === "Corn" ? "Canned corn" : p.hint ? p.family : productName(p);
export function makeList(history = [], rand = Math.random, targetSize) {
  const previous = history.at(-1) || [];
  const prior = previous.map((p) => p.family);
  const repeats = (f) => Number(prior.includes(f));
  const freq = (f) => history.flat().filter((p) => p.family === f).length;
  const sizes = [8, 9, 10, 11, 12].filter((n) => n !== previous.length);
  const count = Number.isInteger(targetSize) && targetSize>=8 && targetSize<=12 ? targetSize : sizes[Math.floor(rand() * sizes.length)];
  const pool = [...new Set(goods.filter(p=>!["flowers","candle","beer","wine"].includes(p.kind)).map((p) => p.family))].map((f) => ({
    f,
    cost: repeats(f) * 2.1 + freq(f) * 0.65 + rand() * 2.9,
  }));
  pool.sort((a, b) => a.cost - b.cost);
  const selected = new Set(["Bread", "Steak"]);
  function take(accept) {
    const candidates = pool.filter(({ f }) =>
      !selected.has(f) &&
      !(f === "Yogurt" && selected.has("Greek yogurt")) &&
      !(f === "Greek yogurt" && selected.has("Yogurt")) && accept(f));
    const next = candidates.find(({ f }) => !repeats(f)) ?? candidates[0];
    if (next) selected.add(next.f);
  }
  for (const i of [5,6,rand()<.65?4:12,7])
    take((f) => f !== "Cheese" && counters[i].products.some((p) => p.family === f));
  take((f) =>
    counters.filter(s=>s.kind==="fruit").some((s) => s.products.some((p) => p.family === f)),
  );
  // Cheese spans dairy, deli and specialty. Give it a separate slot so
  // a deli pick never displaces the guaranteed dairy or chiller visit.
  if (!repeats("Cheese") && rand() < .32) selected.add("Cheese");
  while (selected.size < count) {
    const shared = [...selected].filter(repeats).length;
    take((f) => shared < Math.floor(0.7 * count) || !repeats(f));
  }
  return [...selected]
    .map((f) => {
      const options = goods.filter((p) => p.family === f);
      const fresh = options.filter(
        (p) => !previous.some((old) => old.name === p.name),
      );
      const pick =
        options.length > 1 &&
        fresh.length &&
        (!["Bread", "Steak"].includes(f) || rand() < 0.64)
          ? fresh
          : options;
      return pick[Math.floor(rand() * pick.length)];
    })
    .sort((a, b) => a.station - b.station);
}
// Price the request, not the package. A hidden variety must never leak
// through the points animation. Matching only by family is provisional.
export function requestValue(p) {
  if (p.family === "Steak") return 50;
  if (p.family === "Bread") return 30;
  if (p.family === "Apples" || p.family === "Cheese" || p.kind === "frozen") return 25;
  if (p.kind === "can") return 10;
  return 20;
}
export function basketPoints(list, basket) {
  const packed = new Set(basket.map(p => p.family));
  return list.reduce((sum,p) => sum + (packed.has(p.family) ? requestValue(p) : 0), 0);
}
export const tipCost = 25;
const textPrices = { Steak: 25, Bread: 20, Apples: 15, Cheese: 5 };
export const textCost = family => textPrices[family];
export function review(
  list,
  basket,
  seconds,
  { asks = [], tip = null, open = false, beerOpen=false, wetCrossings=0, bag = true } = {},
) {
  const missed = [],
    wrong = [],
    extra = [],
    deductions = [];
  const pending = new Map(list.map((p) => [p.family, p]));
  // A matching purchase takes priority even when a spare was packed first.
  const exact = (p) => Number(pending.get(p.family)?.name === p.name);
  for (const p of [...basket].sort((a, b) => exact(b) - exact(a))) {
    const want = pending.get(p.family);
    if (!want) {
      extra.push(p);
      continue;
    }
    pending.delete(p.family);
    if (want.name !== p.name && p.family !== "Corn") wrong.push([p, want]);
  }
  missed.push(...pending.values());
  const deduct = (what, n) => {
    if (n) deductions.push([what, n]);
  };
  for (const [p, w] of wrong) deduct(p.name + " → " + w.name, 125);
  for (const p of missed) deduct("Missing " + label(p), 125);
  const gifts=extra.filter(p=>p.kind==="flowers"||p.kind==="candle");
  const impulse=extra.filter(p=>!gifts.includes(p));
  // Preserve the previous net impulse cost now that extras earn nothing.
  for (const p of impulse) deduct("Extra " + productName(p), 40);
  const surprises = [...new Set(gifts.map(p=>p.kind))].map(kind =>
    [kind === "flowers" ? "Surprise flowers" : "Surprise candle", 25]);
  const giftBonus = surprises.reduce((sum,[,value])=>sum+value,0);
  deduct("Clerk tip", tip ? tipCost : 0);
  deduct("Texts", asks.reduce((total, family) => total + textCost(family), 0));
  deduct("Freezer left open", open ? 15 : 0);
  deduct("Cooler left open",beerOpen?15:0);
  deduct("Wet floor", wetCrossings>0?10:0);
  deduct("Paper bag", bag ? 0 : 1);
  const items = basketPoints(list, basket),
    bonus = Math.round(
      (1150 - basketPoints(list, list)) *
        Math.pow(
          Math.min(1, (31 + list.length * 4.9) / Math.max(1, seconds)),
          1.18,
        ),
    );
  const score = Math.max(
    0,
    items + bonus + giftBonus - deductions.reduce((sum, [, n]) => sum + n, 0),
  );
  return {
    win: missed.length === 0 && wrong.length === 0,
    gifts, impulse, surprises, giftBonus,
    items,
    bonus,
    deductions,
    wrong,
    extra,
    missed,
    score,
  };
}
