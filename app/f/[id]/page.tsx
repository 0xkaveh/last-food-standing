import { Game } from "@/components/Game";
import { loadFood } from "@/lib/game";
import { cardMeta } from "@/lib/meta";
import { SITE_NAME } from "@/lib/public";
import { baseUrl, readServerState } from "@/lib/request";
import { rallyShareText, xIntent } from "@/lib/share-text";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const food = loadFood(id);
  const headerList = await headers();
  const base = baseUrl(headerList);
  if (!food) return { title: `Off the menu · ${SITE_NAME}` };
  const state = await readServerState();
  const flags = food.origins.map((origin) => origin.flag).join("");
  const description = rallyShareText({ name: food.name, flags, day: state.day, foodsLeft: state.foodsLeft });
  return cardMeta({
    title: `${food.name} is in danger`,
    description,
    image: `${base}/api/og/rally/${food.id}`,
    url: `${base}/f/${food.id}`,
  });
}

export default async function RallyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const food = loadFood(id);
  if (!food) notFound();
  const headerList = await headers();
  const base = baseUrl(headerList);
  const state = await readServerState();
  const flags = food.origins.map((origin) => origin.flag).join("");
  const text = rallyShareText({ name: food.name, flags, day: state.day, foodsLeft: state.foodsLeft });
  return (
    <Game
      initial={state}
      origin={base}
      rallyId={food.id}
      poster={
        food.alive
          ? {
              kicker: "Save this dish",
              title: `${flags} ${food.emoji} ${food.name}`,
              text,
              image: `/api/og/rally/${food.id}`,
              href: xIntent(text, `${base}/f/${food.id}`),
            }
          : undefined
      }
    />
  );
}
