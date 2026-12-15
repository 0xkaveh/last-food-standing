import { buildState, loadFood } from "@/lib/game";
import { cachedPng, rallyCard } from "@/lib/og";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const food = loadFood(id);
  if (!food) return new Response("Not found", { status: 404 });
  const state = buildState();
  const name = `${food.origins.map((origin) => origin.flag).join("")} ${food.emoji} ${food.name}`;
  return cachedPng(`rally-${food.id}-${state.day}-${state.foodsLeft}`, rallyCard({ name, day: state.day, foodsLeft: state.foodsLeft }), 120);
}
