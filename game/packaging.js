// Nominal display dimensions in millimetres. Products are centred around
// their own pivot, then grounded on the shelf, regardless of package type.
const specs = new Map();
function range(shape, width, height, depth, names) {
  for (const name of names.split("|")) {
    if (specs.has(name)) throw Error("Duplicate pack " + name);
    specs.set(name, {
      shape,
      width: width / 1000,
      height: height / 1000,
      depth: depth / 1000,
    });
  }
}
range("gable", 116, 257, 115, "Whole milk|2% milk|Oat milk");
range("carton", 165, 92, 68, "Cheddar|Butter");
range("greek", 180, 161.5, 180, "Greek yogurt");
range("tub", 135, 120, 135, "Yogurt");
range("tub", 150, 144, 150, "Ice cream");
range(
  "pillow",
  159,
  225,
  89,
  "Frozen peas|Frozen berries|Fries|Pretzels|Popcorn",
);
range("carton", 164, 196, 74, "Waffles");
range("carton", 178, 178, 49, "Frozen pizza");
range(
  "tin",
  110,
  125,
  110,
  "Sweet corn|Golden corn|Black beans|Pinto beans|Tomato soup|Canned peas|Canned peaches|Chickpeas|Lentils|Kidney beans|White beans|Chicken soup|Pineapple|Fruit cocktail|Apricots|Mandarins|Cherries|Canned pears",
);
range("tin", 117, 57, 117, "Canned tuna");
range("broth", 105, 204, 88, "Beef broth");
range("beer", 92, 173, 92, "Lager|Pale ale|Pilsner");
range(
  "soda",
  83,
  171,
  83,
  "Lime water|Berry water|Lemon water|Peach water|Plain seltzer|Grapefruit water",
);
range("carton", 158, 262, 76, "Cereal|Bran flakes|Corn flakes");
range("canister", 134, 190, 134, "Oats|Rolled oats");
range(
  "pouch",
  155,
  206,
  89,
  "Granola|Muesli|Trail mix|Rice|Quinoa|Brown rice|Polenta",
);
range("sack", 148, 199, 99, "Flour|Sugar");
range("carton", 104, 136, 68, "Baking soda|Corn starch");
range("carton", 155, 205, 68, "Pancake mix|Brownie mix|Cake mix");
range("carton", 133, 115, 78, "Green tea|Black tea|Chamomile|Mint tea");
range("brick", 114, 207, 86, "Coffee|Decaf|Espresso");
range("roll", 125, 239, 125, "Rice cakes");
range(
  "carton",
  155,
  180,
  69,
  "Pasta|Penne|Fusilli|Couscous|Orzo|Crackers|Graham crackers",
);
range("carton", 84, 303, 51, "Spaghetti");
range("carton", 174, 122, 74, "Granola bars|Taco shells|Shortbread|Fig bars");
range("pillow", 168, 163, 75, "Rice noodles|Udon");
range("pillow", 162, 118, 66, "Ramen|Wafers");
range("pouch", 148, 169, 76, "Gingersnaps|Biscotti|Oat cookies");
range("pump", 95, 228, 78, "Hand soap");
range("paste", 179, 51, 43, "Toothpaste");
range("blister", 104, 163, 38, "Dental floss");
range("tissue", 169, 122, 128, "Tissues");
range("cotton", 96, 216, 96, "Cotton pads");
range("firstaid", 122, 146, 69, "Bandages");
range("sponge", 138, 144, 95, "Sponges");
range("tabs", 173, 209, 94, "Dish tabs");
range("trash", 161, 171, 102, "Trash bags");
range("wrap", 73, 304, 68, "Wax paper|Foil");
range("dryer", 169, 117, 72, "Dryer sheets");
export function packSpec(p) {
  const spec = specs.get(p.name);
  if (!spec) throw Error("Missing package specification for " + p.name);
  return spec;
}
export function packed(p) {
  return ["box", "can", "carton", "frozen", "beer"].includes(p.kind);
}
