// Two banks of long gondolas separated by a transverse aisle. All product
// families are distinct, so a flavor picked in one aisle never checks another.
const racks=[
  ["Breakfast",-13.6,12.4,"box",["Granola","Bran flakes","Corn flakes","Muesli","Pancake mix","Rolled oats"]],
  ["Baking",-9.75,12.4,"box",["Flour","Sugar","Baking soda","Brownie mix","Cake mix","Corn starch"]],
  ["Tea & coffee",-2.05,12.4,"box",["Green tea","Black tea","Chamomile","Mint tea","Decaf","Espresso"]],
  ["Snacks",1.8,12.4,"box",["Pretzels","Popcorn","Rice cakes","Graham crackers","Granola bars","Trail mix"]],
  ["Pasta & grains",9.5,12.4,"box",["Spaghetti","Penne","Fusilli","Quinoa","Brown rice","Couscous"]],
  ["Beans & soups",-13.6,23.36,"can",["Chickpeas","Lentils","Kidney beans","White beans","Chicken soup","Beef broth"]],
  ["Sparkling water",1.8,23.36,"can",["Lime water","Berry water","Lemon water","Peach water","Plain seltzer","Grapefruit water"]],
  ["Wellness",9.5,23.36,"box",["Hand soap","Toothpaste","Dental floss","Tissues","Cotton pads","Bandages"]],
  ["World foods",-5.9,12.4,"box",["Taco shells","Rice noodles","Polenta","Ramen","Orzo","Udon"]],
  ["Cookies",5.65,12.4,"box",["Shortbread","Oat cookies","Wafers","Gingersnaps","Fig bars","Biscotti"]],
  ["Canned fruit",-5.9,23.36,"can",["Pineapple","Fruit cocktail","Apricots","Mandarins","Cherries","Canned pears"]],
  ["Home care",5.65,23.36,"box",["Sponges","Dish tabs","Trash bags","Wax paper","Foil","Dryer sheets"]]
];
export const aisles=racks.map(([name,x,z,kind,products],k)=>[
  name,x,z,0,1.66,kind,products.map((p,i)=>[p,p,129+((i*17+k*13)%6)*70,
  ["753155","df8b22","324469","398164","b44830","8a5633","288597","6e732e"][(i+3*k)%8]])
]);
