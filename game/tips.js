import { clear } from "./paths.js";
import { counters } from "./market-data.js";
import { aisleNumber } from "./aisles.js";

// Describe the same landmarks and numbers that are printed above the racks.
// The clerk knows the layout. Only Wife can identify a hidden variety.
const landmarks = {
  "Apples": "First produce island by the entrance. Look for the Apples sign.",
  "Citrus & pears": "Second produce island from the entrance, just past the apples.",
  "Vegetables": "Third produce island from the entrance. Look for Vegetables.",
  "Orchard fruit": "Last produce island, close to the deli. Look for Orchard fruit.",
  "The orchard": "Walk around the first apple display. Check its back under The Orchard.",
  "Winter citrus": "Try the back of the second produce island, opposite Citrus & pears.",
  "Roots": "Walk around the Vegetables island. Roots are on the other side.",
  "Summer fruit": "Back of the last produce island, facing the deli.",
  "Butcher": "Head to the back wall. The butcher is between the bakery and the deli.",
  "Bakery": "Middle of the back wall, between dairy and the butcher. Check the bread baskets.",
  "Dairy": "Back wall, between pastry and the bakery. Look for Dairy.",
  "Frozen": "Glass doors on the wall across from seafood. Press R to open one.",
  "Seafood": "Find the ice island between aisle 01 and the glass freezer doors.",
  "Deli": "Back wall by produce, just past the butcher.",
  "Prepared foods": "Back corner past the pastry counter, near specialty cheese.",
  "Pastry": "Back wall, between dairy and prepared foods. Look for Pastry.",
};
const chiller = {
  Eggs: "Far left, beside the cut broccoli.",
  "Cut broccoli": "Between the eggs and the cut cauliflower.",
  "Cut cauliflower": "Between the cut broccoli and the strawberries.",
  Strawberries: "Between the cut cauliflower and the orange juice.",
  "Orange juice": "Far right, next to the strawberries.",
};
export function directionsFor(item) {
  const s = counters[item.station];
  if (item.family === "Cheese")
    return "Try Specialty cheese past the freezers, or the dairy and deli cases on the back wall.";
  if (item.family === "Yogurt" || item.family === "Greek yogurt")
    return "Dairy on the back wall. " + (item.family === "Yogurt"
      ? "Regular yogurt is between cheddar and Greek yogurt."
      : "Greek yogurt is between regular yogurt and butter.");
  if (s.kind === "chiller")
    return "Look for " + s.name + " above the open fridge by the windows beside produce. " + chiller[item.name];
  if (s.kind === "box" || s.kind === "can") {
    const half = s.z > 18 ? "checkout" : "back";
    return "Aisle " + aisleNumber(s.x).toString().padStart(2, "0") +
      ", " + half + " half of the store. Look for the " + s.name + " sign. Check either side of that rack.";
  }
  return landmarks[s.name] ?? "Look for the " + s.name + " sign.";
}

// Face the employee herself, even when she is between replenishment stops.
// A shelf between the two of you blocks the conversation.
export function canAskSunny(player, sunny, yaw, pitch) {
  const x = sunny.x - player.x, z = sunny.z - player.z;
  const distance = Math.hypot(x, z);
  if (!distance || distance > 2.45) return false;
  const facing = -(x * Math.sin(yaw) + z * Math.cos(yaw)) / distance;
  const aim = Math.atan2(1.37 - player.y, distance);
  return facing >= Math.cos(0.35) && Math.abs(pitch - aim) <= 0.43 &&
    clear([player.x, player.z], [sunny.x, sunny.z]);
}
