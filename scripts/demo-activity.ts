import { existsSync, readFileSync } from "fs";
import path from "path";
import { DatabaseSync } from "node:sqlite";

function loadEnv(file: string) {
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 1) continue;
    const key = trimmed.slice(0, eq);
    if (process.env[key]) continue;
    let value = trimmed.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

loadEnv(".env.local");
loadEnv(".env");

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

async function main() {
const { FOODS } = await import("../lib/foods.ts");
const { castVote, issueDevice, ensureGame } = await import("../lib/game.ts");
ensureGame();
const db = new DatabaseSync(path.join(process.env.LFS_DATA_DIR || path.join(process.cwd(), "data"), "lfs.sqlite"));
const existing = db.prepare("SELECT COUNT(*) AS c FROM ballots").get() as { c: number };
if (Number(existing.c) > 0) {
  console.log(`Demo skipped: ${existing.c} ballots already stored.`);
  process.exit(0);
}

function foodId(name: string): string {
  const food = FOODS.find((item) => item.name === name);
  if (!food) throw new Error(`Unknown food ${name}`);
  return food.id;
}

type Action = { type: "kick" | "save" | "guess"; name: string; reason?: string };

function play(country: string, tag: string, actions: Action[]) {
  const issued = issueDevice(`demo-${tag}`);
  if (!issued.ok) throw new Error(`${tag}: ${issued.error}`);
  for (const action of actions) {
    const result = castVote({
      deviceId: issued.id,
      ipHash: `demo-${tag}`,
      countryCode: country,
      type: action.type,
      foodId: foodId(action.name),
      reason: action.reason,
    });
    if (!result.ok) throw new Error(`${tag} ${action.type} ${action.name}: ${result.error}`);
    if (action.reason) console.log(`${result.reasonShown ? "shown " : "hidden"} ${country} ${action.reason}`);
  }
}

play("US", "us-1", [
  { type: "kick", name: "Pineapple Pizza", reason: "sweet, loud, and wrong on a pizza" },
  { type: "save", name: "Hot Dog" },
  { type: "guess", name: "Pineapple Pizza" },
]);
play("US", "us-2", [
  { type: "kick", name: "Haggis", reason: "oats in a casing is a cry for help" },
  { type: "save", name: "Mac and Cheese" },
  { type: "guess", name: "Pineapple Pizza" },
]);
play("US", "us-3", [
  { type: "kick", name: "Vegemite", reason: "a personality test that failed the toast" },
  { type: "save", name: "Hamburger" },
  { type: "guess", name: "Pineapple Pizza" },
]);
play("IT", "it", [
  { type: "kick", name: "Pineapple Pizza", reason: "this is not pizza, this is a dare" },
  { type: "save", name: "Pasta Carbonara" },
  { type: "guess", name: "Pineapple Pizza" },
]);
play("FR", "fr", [
  { type: "kick", name: "Pineapple Pizza", reason: "fruit belongs in a tart, not on a pie" },
  { type: "save", name: "Croissant" },
  { type: "guess", name: "Haggis" },
]);
play("BR", "br", [
  { type: "kick", name: "Pineapple Pizza", reason: "the pineapple can stay in the salsa" },
  { type: "save", name: "Feijoada" },
  { type: "guess", name: "Pineapple Pizza" },
]);
play("MX", "mx", [
  { type: "kick", name: "Pineapple Pizza", reason: "a crime against cheese" },
  { type: "save", name: "Tacos" },
  { type: "guess", name: "Pineapple Pizza" },
]);
play("GB", "gb", [
  { type: "kick", name: "Pineapple Pizza", reason: "a crime against the oven" },
  { type: "save", name: "Fish and Chips" },
  { type: "guess", name: "Pineapple Pizza" },
]);
play("JP", "jp", [
  { type: "kick", name: "Pineapple Pizza", reason: "sweet fruit on melted cheese, no" },
  { type: "save", name: "Sushi" },
  { type: "guess", name: "Pineapple Pizza" },
]);
play("CA", "ca", [
  { type: "kick", name: "Pineapple Pizza" },
  { type: "save", name: "Poutine", reason: "fries, curds, and gravy worth a parade" },
  { type: "guess", name: "Pineapple Pizza" },
]);
play("IR", "ir-1", [
  { type: "save", name: "Tahdig", reason: "the crispy bottom is a national treasure" },
  { type: "guess", name: "Pineapple Pizza" },
]);
play("IR", "ir-2", [
  { type: "save", name: "Tahdig", reason: "scorched rice is a love language" },
  { type: "guess", name: "Pineapple Pizza" },
]);
play("IR", "ir-3", [
  { type: "save", name: "Tahdig", reason: "open the pot, defend the crust" },
  { type: "guess", name: "Pineapple Pizza" },
]);
play("IR", "ir-4", [
  { type: "save", name: "Tahdig" },
  { type: "guess", name: "Pineapple Pizza" },
]);
play("GH", "gh", [
  { type: "save", name: "Jollof Rice", reason: "Ghana's version clears" },
  { type: "kick", name: "Balut", reason: "a dare that lost the argument" },
  { type: "guess", name: "Pineapple Pizza" },
]);
play("NG", "ng", [
  { type: "save", name: "Jollof Rice", reason: "the party rice, no further questions" },
  { type: "kick", name: "Natto", reason: "fermented and fearless, unfortunately" },
  { type: "guess", name: "Pineapple Pizza" },
]);
play("SN", "sn", [
  { type: "save", name: "Jollof Rice" },
  { type: "kick", name: "Surströmming", reason: "open this outdoors or not at all" },
  { type: "guess", name: "Pineapple Pizza" },
]);
play("GR", "gr", [
  { type: "kick", name: "Baklava", reason: "this is Turkish, fight me" },
  { type: "save", name: "Moussaka" },
  { type: "guess", name: "Baklava" },
]);
play("TR", "tr", [
  { type: "save", name: "Baklava", reason: "the phyllo is ours and the syrup agrees" },
  { type: "kick", name: "Hummus", reason: "chickpeas did not ask for a comments section" },
  { type: "guess", name: "Pineapple Pizza" },
]);
play("SE", "se", [
  { type: "kick", name: "Surströmming", reason: "they smell" },
  { type: "save", name: "Swedish Meatballs" },
  { type: "guess", name: "Pineapple Pizza" },
]);
play("AU", "au", [
  { type: "save", name: "Vegemite" },
  { type: "kick", name: "Durian", reason: "illegal in hotels for a reason" },
  { type: "guess", name: "Pineapple Pizza" },
]);
play("KR", "kr", [
  { type: "save", name: "Kimchi" },
  { type: "kick", name: "Natto", reason: "sticky is not a flavor" },
  { type: "guess", name: "Pineapple Pizza" },
]);
play("IN", "in", [
  { type: "save", name: "Biryani", reason: "saffron rice is not a group project" },
  { type: "kick", name: "Vegemite" },
  { type: "guess", name: "Pineapple Pizza" },
]);

const now = Date.now();
db.prepare("UPDATE devices SET last_seen = ?").run(now);
console.log("Demo ballots are in. Counts stay secret until the reveal.");
}
