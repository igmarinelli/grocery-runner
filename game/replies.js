// The runner's private voice clips use an original ElevenLabs stock voice.
// IDs match game/voices; no other actor should animate during his reply.
export const replies = new Map([
  [47, "Not much. Just on weekends."],
  [48, "Same old, same old."],
  [49, "Tell me about it."],
  [50, "Just in time!"],
  [51, "I’m late. Again."],
  [52, "Do you accept Amex?"],
  [53, "Dinner, if I’m lucky!"],
]);
const responses = new Map([
  [0, [47]],
  [1, [48, 49]],
  [2, [49, 48]],
  [3, [51]],
  [4, [51]],
  [5, [53]],
  [7, [49, 51]],
  [10, [50, 52]],
  [11, [51, 52]],
]);

export function pickReply(id, last, random = Math.random) {
  const options = responses.get(id)?.filter((n) => n !== last);
  if (!options?.length || (id < 6 && random() >= 0.42)) return;
  return options[Math.floor(random() * options.length)];
}
