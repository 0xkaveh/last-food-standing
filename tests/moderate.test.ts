import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { moderate } from "../lib/moderate.ts";

describe("moderation", () => {
  const shown = [
    "pineapple on pizza is a crime against cheese",
    "tastes like sweet regret",
    "this is Turkish, fight me",
    "Ghana jollof clears",
    "soggy, sad, and somehow famous",
    "the crispy bottom is the whole point",
    "cream in carbonara is a crime against eggs",
    "fermented and fearless",
    "mid",
    "I'd eat this again out of spite",
    "I hate this pizza",
    "I hate Greek food",
    "Indian food smells like heaven",
    "this smells like low tide",
    "shiitake would have been better",
    "Scunthorpe pie is not even on the menu",
    "too much cinnamon, not enough shame",
    "🤢",
  ];

  const hidden: Array<[string, string]> = [
    ["they smell", "people"],
    ["dirty stinky invasive species", "threat"],
    ["go back home", "threat"],
    ["I hate Indians", "people"],
    ["fuck this pizza", "profanity"],
    ["f.u.c.k this pie", "slur"],
    ["http://example.com/spam", "link"],
    ["visit spam.example.com", "link"],
    ["nigger", "slur"],
    ["you are a faggot", "slur"],
    ["terrorist state", "threat"],
    ["stupid nation", "people"],
    ["Indians smell", "people"],
    ["they smell like trash", "people"],
    ["kill them", "threat"],
    ["Americans should not exist", "threat"],
    ["🇮🇳", "group"],
  ];

  for (const text of shown) {
    it(`shows: ${text}`, () => {
      const result = moderate(text);
      assert.equal(result.show, true, result.code);
      assert.equal(result.code, "ok");
    });
  }

  for (const [text, code] of hidden) {
    it(`hides (${code}): ${text}`, () => {
      const result = moderate(text);
      assert.equal(result.show, false, result.code);
      assert.equal(result.code, code);
    });
  }

  it("rejects reasons over 80 characters", () => {
    const result = moderate("a".repeat(81));
    assert.equal(result.show, false);
    assert.equal(result.code, "too_long");
  });

  it("hides non-latin text instead of guessing", () => {
    const result = moderate("これはまずい");
    assert.equal(result.show, false);
    assert.equal(result.code, "script");
  });
});
