import { buildState } from "@/lib/game";
import { cachedPng, homeCard } from "@/lib/og";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const state = buildState();
  return cachedPng(`home-${state.day}-${state.foodsLeft}`, homeCard(state.foodsLeft, state.day), 120);
}
