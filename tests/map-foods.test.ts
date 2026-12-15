import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { flagEmoji } from "../lib/flags.ts";
import { FOODS, type FoodSeed } from "../lib/foods.ts";
import { numericToAlpha } from "../lib/country-ids.ts";
import { countryMenus, mapCountryCode } from "../lib/map-foods.ts";
import type { FoodDTO } from "../lib/types.ts";

function present(food: FoodSeed, alive = true): FoodDTO {
  return {
    id: food.id,
    name: food.name,
    emoji: food.emoji,
    region: food.region,
    tagline: food.tagline,
    contested: food.contested,
    alive,
    eliminatedDay: alive ? null : 3,
    origins: food.origins.map((origin) => ({ ...origin, flag: flagEmoji(origin.code) })),
  };
}

describe("country menus on the world map", () => {
  it("can draw every origin, including Hong Kong, Singapore, and the UK nations", () => {
    const drawable = new Set(Object.values(numericToAlpha));
    assert.ok(drawable.has("HK"));
    assert.ok(drawable.has("SG"));
    assert.ok(drawable.has("GB"));
    for (const food of FOODS) {
      for (const origin of food.origins) {
        const code = mapCountryCode(origin.code);
        assert.ok(drawable.has(code), `${food.id} origin ${origin.code} -> ${code}`);
      }
    }
  });

  it("lists a contested dish on every claimant and keeps UK nations on one country", () => {
    const menus = countryMenus(FOODS.map((food) => present(food)));
    const greece = menus.get("GR");
    const turkey = menus.get("TR");
    assert.ok(greece?.foods.some((item) => item.food.id === "baklava" && item.place === "Greece"));
    assert.ok(turkey?.foods.some((item) => item.food.id === "baklava" && item.place === "Türkiye"));

    const kingdom = menus.get("GB");
    assert.equal(kingdom?.name, "United Kingdom");
    assert.ok(kingdom?.foods.some((item) => item.food.id === "haggis" && item.place === "Scotland"));
    assert.ok(kingdom?.foods.some((item) => item.food.id === "fish-and-chips" && item.place === "England"));
    assert.equal(menus.has("GB-SCT"), false);

    const hongKong = menus.get("HK");
    const china = menus.get("CN");
    assert.ok(hongKong?.foods.some((item) => item.food.id === "char-siu"));
    assert.ok(china?.foods.some((item) => item.food.id === "char-siu"));
    assert.ok(menus.get("SG")?.foods.some((item) => item.food.id === "hainanese-chicken-rice"));
  });

  it("puts dishes still standing ahead of ones that already left", () => {
    const [first, second] = FOODS.filter((food) => food.origins.some((origin) => origin.code === "IT")).slice(0, 2);
    assert.ok(first && second);
    const menus = countryMenus([present(second, false), present(first, true)]);
    const names = menus.get("IT")?.foods.map((item) => item.food.id) ?? [];
    assert.deepEqual(names, [first.id, second.id]);
  });
});
