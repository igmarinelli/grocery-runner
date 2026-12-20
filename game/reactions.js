import { tracks } from "./visemes.js";

// Clip IDs 0–8 belong to shoppers, staff and the original list assignment.
// Store lines separately from the scoring rules. A joke never changes points.
export const greetings = [
  "Hey there, young man! How ya doing? What can I get for you?",
  "You ready, babe?",
  "Honey, what you waiting for?",
];
export const lines = [
  [
    "noBread",
    "disappointed",
    "Babe, where’s the bread? I already made the sandwiches in my head.",
  ],
  [
    "noBread",
    "surprised",
    "Wait. You went all the way there and forgot the bread?",
  ],
  [
    "Sourdough",
    "disappointed",
    "Oh, honey. I asked for sourdough. Remember the toast?",
  ],
  [
    "Sourdough",
    "teasing",
    "This looks delicious. It’s also definitely not sourdough.",
  ],
  [
    "Italian",
    "surprised",
    "Babe, I needed Italian bread for the garlic bread!",
  ],
  [
    "Italian",
    "teasing",
    "I love the enthusiasm. I would’ve loved an Italian loaf.",
  ],
  ["Rye bread", "disappointed", "Oh, I meant rye bread. The dark, square one."],
  [
    "Rye bread",
    "teasing",
    "Sweetheart, how am I supposed to make a Reuben without rye?",
  ],
  ["noSteak", "surprised", "Wait, where’s the steak? The grill’s already hot."],
  ["Steak", "disappointed", "Oh, babe. That’s not the cut I asked for."],
  ["Apples", "teasing", "These are lovely apples. Wrong kind, though."],
  ["wrong", "disappointed", "Hang on. That’s not the one we talked about."],
  ["missing", "surprised", "Hold on. I think there’s a bag missing."],
  ["missing", "teasing", "Are you sure you checked the whole list, babe?"],
  ["gifts", "happy", "Oh, baby, you didn’t have to! Come here."],
  ["alcohol", "teasing", "I see you found the drinks aisle all by yourself."],
  ["extra", "teasing", "Now which one of us put that on the list?"],
  ["extra", "surprised", "Babe, are we feeding the whole neighborhood?"],
  ["perfect", "happy", "You got every single thing right. Dinner’s on me!"],
  ["perfect", "happy", "Right bread, right steak. You know me so well!"],
  ["perfect", "happy", "Now that’s the man I married. Let’s eat!"],
  [
    "perfect",
    "teasing",
    "Everything’s here! Admit it, you’ve been practicing.",
  ],
  ["fast", "happy", "Already? Did you sprint the whole way? I love you!"],
  ["slow", "teasing", "There you are! I was about to send a search party."],
];
const durations = [
  4.16, 3.52, 4.56, 4.4, 3.36, 4.32, 3.44, 3.68, 3.36, 3.28, 3.36, 2.64, 2.88,
  2.64, 3.36, 2.8, 2.56, 2.72, 3.68, 4.08, 2.88, 3.76, 4.16, 3.2,
];
export function chooseReaction(
  receipt,
  seconds,
  previous = -1,
  random = Math.random,
) {
  const { wrong, missed, gifts, impulse, score } = receipt;
  const missing = (family) => missed.some((p) => p.family === family);
  const wrongBread = wrong.find(([, p]) => p.family === "Bread");
  const reason = missing("Bread")
    ? "noBread"
    : wrongBread
      ? wrongBread[1].name
      : missing("Steak")
        ? "noSteak"
        : wrong.length
          ? wrong[0][1].family === "Steak"
            ? "Steak"
            : wrong[0][1].family === "Apples"
              ? "Apples"
              : "wrong"
          : missed.length
            ? "missing"
            : impulse.some((p) => ["beer", "wine"].includes(p.kind))
              ? "alcohol"
              : impulse.length
                ? "extra"
                : gifts.length
                  ? "gifts"
                  : score >= 1000 && previous !== 34 && random() < 0.55
                    ? "fast"
                    : seconds > 200 && previous !== 35 && random() < 0.6
                      ? "slow"
                      : "perfect";
  const choices = lines
    .map(([key, emotion, text], i) => ({
      key,
      emotion,
      text,
      voice: 12 + i,
      visemes: tracks[i],
      duration: durations[i] ?? Math.max(2, text.length * 0.065),
    }))
    .filter((l) => l.key === reason);
  const fresh = choices.filter((l) => l.voice !== previous);
  const pool = fresh.length ? fresh : choices;
  return pool[Math.floor(random() * pool.length)];
}
export const assignments = [
  "Babe, don’t forget anything. I’m very hungry!",
  "Babe, hurry up this time!",
  "Honey, I’ve already started cooking. You’ve got the list!",
  "Babe, the bread first. Trust me on this one.",
  "Okay, speed shopper. Let’s see what you’ve got!",
  "Hey, love. I’m setting the table. See you soon!",
];
export function assignment(number) {
  const index = number % assignments.length;
  return {
    text: assignments[index],
    voice: index ? 35 + index : 8,
    pose: index % 3,
  };
}
export const butcherLines = [
  greetings[0],
  "Well, look who’s here! What do you want today, young man?",
  "Hey, my friend! What’s going on the grill tonight?",
  "There he is! You cooking for somebody special?",
  "Welcome back, chef! What can I wrap up for you?",
  "Hey, good to see you! How about a nice ribeye?",
];
let rotation;
export function nextButcherLine() {
  if (rotation === undefined) {
    try {
      rotation = Number(localStorage.getItem("grocery-runner:butcher")) || 0;
    } catch {
      rotation = 0;
    }
  }
  const choice = rotation++ % butcherLines.length;
  try {
    localStorage.setItem("grocery-runner:butcher", String(rotation));
  } catch {}
  return {
    speaker: 0,
    name: "Leon",
    voice: choice ? 40 + choice : 9,
    text: butcherLines[choice],
  };
}
