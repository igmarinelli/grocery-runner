// The same alphabet is used by the form and by SQLite's ASCII NOCASE match.
export function validateNickname(input) {
  const name = typeof input === "string" ? input.trim() : "";
  if (name.length < 3 || name.length > 20) return "Use 3 to 20 characters.";
  if (!/^[a-z]/i.test(name)) return "Start with a letter.";
  if (!/^[a-z0-9_-]+$/i.test(name)) return "Use letters, numbers, - or _ only.";
  return "";
}

const pairs = [
  [
    ["Hubby", "Babe", "Honey", "Dear", "Spouse", "Sweetie", "Lovebug", "Darling", "Romeo", "Cupid"],
    ["InAHurry", "OnAMission", "GotTheList", "OnTheRun", "AtTheDeli", "InAisle5", "ForgotMilk", "BringsRoses", "WithACart", "GetsBread", "OnThinIce", "KnowsBest", "IsTrying", "InAPickle", "BuysTuna"],
  ],
  [
    ["YesDear", "YesBabe", "YesHoney", "DateNight", "TrueLove", "HerList", "HoneyDo", "LoveNote", "Newlywed", "RingRun"],
    ["Express", "Sprint", "Dash", "Delivery", "Special", "Speedway", "Rocket", "Racer", "Relay", "Rush", "Turbo", "PitStop", "Pickup", "RunClub"],
  ],
  [
    ["Sourdough", "Ribeye", "Tuna", "Bagel", "Checkout", "Pickle", "Avocado", "Pastry", "Cupcake", "Cookie", "Cereal", "Peach", "Guac", "Muffin", "Carrot", "Macaron", "Melon", "Waffle", "Corn", "Olive", "Gouda", "Yogurt", "Pantry"],
    ["Spouse", "Sweetheart", "Soulmate", "Sweetie", "Romeo", "Valentine", "Crush", "Cupid", "Lovebird", "Hubby", "Heartthrob", "Bae", "Heart"],
  ],
];
const pick = (items) => items[Math.floor(Math.random() * items.length)];
export function randomNickname() {
  const [first, second] = pick(pairs);
  const name = pick(first) + pick(second);
  return name.length <= 18 && Math.random() < 0.2
    ? name + (10 + Math.floor(Math.random() * 90))
    : name;
}
