// Shelf order is also the art index. Move whole fixtures and keep their IDs.
// The front runs start with household and personal care in the west, then
// pantry and canned staples. Snacks and water face produce in the east.
// The rear breakfast and baking runs sit beside pastry and dairy.
const racks=[
  ["Breakfast",-9.75,12.4,"box",["Granola","Bran flakes","Corn flakes","Muesli","Pancake mix","Rolled oats"]],
  ["Baking",-13.6,12.4,"box",["Flour","Sugar","Baking soda","Brownie mix","Cake mix","Corn starch"]],
  ["Tea & coffee",-5.9,12.4,"box",["Green tea","Black tea","Chamomile","Mint tea","Decaf","Espresso"]],
  ["Snacks",9.5,23.36,"box",["Pretzels","Popcorn","Rice cakes","Graham crackers","Granola bars","Trail mix"]],
  ["Pasta & grains",5.65,12.4,"box",["Spaghetti","Penne","Fusilli","Quinoa","Brown rice","Couscous"]],
  ["Beans & soups",-2.05,23.36,"can",["Chickpeas","Lentils","Kidney beans","White beans","Chicken soup","Beef broth"]],
  ["Sparkling water",9.5,12.4,"can",["Lime water","Berry water","Lemon water","Peach water","Plain seltzer","Grapefruit water"]],
  ["Wellness",-9.75,23.36,"box",["Hand soap","Toothpaste","Dental floss","Tissues","Cotton pads","Bandages"]],
  ["World foods",1.8,12.4,"box",["Taco shells","Rice noodles","Polenta","Ramen","Orzo","Udon"]],
  ["Cookies",-2.05,12.4,"box",["Shortbread","Oat cookies","Wafers","Gingersnaps","Fig bars","Biscotti"]],
  ["Canned fruit",5.65,23.36,"can",["Pineapple","Fruit cocktail","Apricots","Mandarins","Cherries","Canned pears"]],
  ["Home care",-13.6,23.36,"box",["Sponges","Dish tabs","Trash bags","Wax paper","Foil","Dryer sheets"]]
];
export const aisles=racks.map(([name,x,z,kind,products],k)=>[
  name,x,z,0,1.66,kind,products.map((p,i)=>[p,p,129+((i*17+k*13)%6)*70,
  ["753155","df8b22","324469","398164","b44830","8a5633","288597","6e732e"][(i+3*k)%8]])
]);

// Sunny works the east side of Snacks beside the entrance. Anchor her feet
// and carton to the same gondola as the facings used for the reach animation.
const snacks = racks.find(([name]) => name === "Snacks");
export const restockSpot = {
  x: snacks[1] + 1.45,
  z: snacks[2] - 0.89,
  product: snacks[4][0],
};

// Share the shelf tag's exact position with wayfinding on both rack faces.
export function shelfTag(index, count) {
  const start = Math.ceil(index * 36 / count);
  const end = Math.ceil((index + 1) * 36 / count);
  return { u: ((start + end) / 2 - 18) * 0.194, span: (end - start) * 0.194 };
}

export const aisleNumber = x => 1 + Math.round((x + 13.6) / 3.85);
