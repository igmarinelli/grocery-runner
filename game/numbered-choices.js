// Zero leaves a conversation. K, L and N are unused by gameplay (M mutes).
const shortcuts = "0123456789KLN";

export function numberChoice(button, number) {
  const key = shortcuts[number];
  button.dataset.shortcut = key;
  button.setAttribute("aria-keyshortcuts", key);
}

export function choiceKey(event) {
  const digit = /^(?:Digit|Numpad)([0-9])$/.exec(event.code);
  if (digit) return digit[1];
  const key = event.key?.toUpperCase();
  return key?.length === 1 && shortcuts.includes(key) ? key : null;
}
