import { test } from "node:test";
import assert from "node:assert/strict";
import { choiceKey, numberChoice } from "./numbered-choices.js";

test("each option has exactly one shortcut and the keypad mirrors the number row", () => {
  for (const [i, key] of [..."0123456789KLN"].entries()) {
    const button = { dataset: {}, setAttribute(name, value) { this[name] = value; } };
    numberChoice(button, i);
    assert.equal(button.dataset.shortcut, key);
    assert.equal(button["aria-keyshortcuts"], key);
    if (i < 10) {
      assert.equal(choiceKey({code: "Digit" + i}), key);
      assert.equal(choiceKey({code: "Numpad" + i}), key);
    } else {
      assert.equal(choiceKey({key: key.toLowerCase()}), key);
      assert.equal(choiceKey({key}), key);
    }
  }
});

test("movement, actions, phone, tips and mute are never answer keys", () => {
  for (const key of "WASDCERFTM") {
    assert.equal(choiceKey({code: "Key" + key, key: key.toLowerCase()}), null);
  }
  for (const key of ["Enter", "Escape", "ArrowUp", "Shift", "Control", " "])
    assert.equal(choiceKey({key}), null);
});
