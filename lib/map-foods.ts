import { countryName, flagEmoji } from "./flags";
import type { FoodDTO } from "./types";

export type PlacedFood = {
  food: FoodDTO;
  place: string;
};

export type CountryMenu = {
  code: string;
  name: string;
  flag: string;
  foods: PlacedFood[];
};

/** England, Scotland, and Wales share one shape on the map. */
export function mapCountryCode(originCode: string): string {
  if (originCode.startsWith("GB")) return "GB";
  return originCode;
}

export function mapCountryName(code: string): string {
  return countryName(code).replace(/^the /i, "");
}

/** Every claimant keeps the dish, including contested ones. */
export function countryMenus(foods: FoodDTO[]): Map<string, CountryMenu> {
  const menus = new Map<string, CountryMenu>();
  for (const food of foods) {
    for (const origin of food.origins) {
      const code = mapCountryCode(origin.code);
      if (!/^[A-Z]{2}$/.test(code)) continue;
      let menu = menus.get(code);
      if (!menu) {
        menu = { code, name: mapCountryName(code), flag: flagEmoji(code), foods: [] };
        menus.set(code, menu);
      }
      if (menu.foods.some((item) => item.food.id === food.id)) continue;
      menu.foods.push({ food, place: origin.name });
    }
  }
  for (const menu of menus.values()) {
    menu.foods.sort((a, b) => Number(b.food.alive) - Number(a.food.alive) || a.food.name.localeCompare(b.food.name));
  }
  return menus;
}
