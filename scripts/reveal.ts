import { existsSync, readFileSync } from "fs";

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
  const { revealNow } = await import("../lib/game.ts");
  const reveal = revealNow();
  console.log(
    JSON.stringify(
      {
        day: reveal.day,
        spared: reveal.spared,
        food: reveal.food?.name ?? null,
        foodsLeft: reveal.foodsLeft,
        kicks: reveal.eliminatedKicks,
        saves: reveal.eliminatedSaves,
        percentCorrect: reveal.percentCorrect,
      },
      null,
      2,
    ),
  );
}
