import { CREATOR } from "./public";

export function ballotShareText(input: {
  kick?: { name: string; emoji: string } | null;
  save?: { name: string; flag: string } | null;
  day: number;
  foodsLeft: number;
}): string {
  let action = "I cast a vote";
  if (input.kick && input.save) {
    action = `I voted to kick out ${input.kick.name} ${input.kick.emoji} and saved ${input.save.name} ${input.save.flag}`;
  } else if (input.kick) {
    action = `I voted to kick out ${input.kick.name} ${input.kick.emoji}`;
  } else if (input.save) {
    action = `I saved ${input.save.name} ${input.save.flag}`;
  }
  return `${action}. Day ${input.day}, ${input.foodsLeft} foods left. Defend your food: via @${CREATOR.handle}`;
}

export function rallyShareText(input: {
  name: string;
  flags: string;
  day: number;
  foodsLeft: number;
}): string {
  return `${input.flags} ${input.name} is in danger. Day ${input.day}, ${input.foodsLeft} foods left. Save it: via @${CREATOR.handle}`;
}

export function revealShareText(input: {
  day: number;
  name: string;
  emoji: string;
  flags: string;
  foodsLeft: number;
}): string {
  return `Day ${input.day}: The world kicked out ${input.name} ${input.emoji} ${input.flags}. ${input.foodsLeft} foods left. via @${CREATOR.handle}`;
}

export function xIntent(text: string, url: string): string {
  const params = new URLSearchParams({ text, url });
  return `https://x.com/intent/tweet?${params.toString()}`;
}
