import { Game } from "@/components/Game";
import { loadReveal } from "@/lib/game";
import { cardMeta } from "@/lib/meta";
import { SITE_NAME } from "@/lib/public";
import { baseUrl, readServerState } from "@/lib/request";
import { revealShareText, xIntent } from "@/lib/share-text";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ day: string }> }): Promise<Metadata> {
  const { day } = await params;
  const reveal = loadReveal(Number(day));
  const headerList = await headers();
  const base = baseUrl(headerList);
  if (!reveal) return { title: `No reveal yet · ${SITE_NAME}` };
  const name = reveal.food?.name ?? "nobody";
  const flags = reveal.food?.origins.map((origin) => origin.flag).join("") ?? "";
  const description = reveal.food
    ? revealShareText({ day: reveal.day, name, emoji: reveal.food.emoji, flags, foodsLeft: reveal.foodsLeft })
    : `Day ${reveal.day}: the world spared the menu. ${reveal.foodsLeft} foods left.`;
  return cardMeta({
    title: reveal.food ? `Day ${reveal.day}: ${name} is out` : `Day ${reveal.day}: nobody left`,
    description,
    image: `${base}/api/og/day/${reveal.day}`,
    url: `${base}/day/${reveal.day}`,
  });
}

export default async function DayPage({ params }: { params: Promise<{ day: string }> }) {
  const { day } = await params;
  const reveal = loadReveal(Number(day));
  if (!reveal) notFound();
  const headerList = await headers();
  const base = baseUrl(headerList);
  const state = await readServerState();
  const flags = reveal.food?.origins.map((origin) => origin.flag).join("") ?? "";
  const text = reveal.food
    ? revealShareText({
        day: reveal.day,
        name: reveal.food.name,
        emoji: reveal.food.emoji,
        flags,
        foodsLeft: reveal.foodsLeft,
      })
    : `Day ${reveal.day}: the world spared the menu. ${reveal.foodsLeft} foods left.`;
  return (
    <Game
      initial={state}
      origin={base}
      poster={{
        kicker: `Day ${reveal.day} reveal`,
        title: reveal.food ? `${reveal.food.emoji} ${reveal.food.name} is off the menu` : "Nobody left tonight",
        text,
        image: `/api/og/day/${reveal.day}`,
        href: xIntent(text, `${base}/day/${reveal.day}`),
      }}
    />
  );
}
