import { loadCard } from "@/lib/game";
import { ballotCard, cachedPng } from "@/lib/og";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: Request, context: { params: Promise<{ code: string }> }) {
  const { code } = await context.params;
  const card = loadCard(code);
  if (!card) return new Response("Not found", { status: 404 });
  const kick = card.kick ? `${card.kick.emoji} ${card.kick.name}` : null;
  const save = card.save ? `${card.save.origins.map((origin) => origin.flag).join("")} ${card.save.name}` : null;
  const key = `card-${code}-${card.kick?.id ?? "none"}-${card.save?.id ?? "none"}-${card.foodsLeft}`;
  return cachedPng(key, ballotCard({ day: card.day, foodsLeft: card.foodsLeft, kick, save }), 86_400);
}
