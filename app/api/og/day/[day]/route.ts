import { loadReveal } from "@/lib/game";
import { cachedPng, revealCard } from "@/lib/og";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: Request, context: { params: Promise<{ day: string }> }) {
  const { day } = await context.params;
  const reveal = loadReveal(Number(day));
  if (!reveal) return new Response("Not found", { status: 404 });
  const name = reveal.food ? `${reveal.food.emoji} ${reveal.food.name}` : "nobody";
  return cachedPng(
    `day-${reveal.day}-${reveal.food?.id ?? "spared"}`,
    revealCard({ day: reveal.day, name, foodsLeft: reveal.foodsLeft }),
    86_400,
  );
}
