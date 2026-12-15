import { Game } from "@/components/Game";
import { loadCard } from "@/lib/game";
import { cardMeta } from "@/lib/meta";
import { SITE_NAME } from "@/lib/public";
import { baseUrl, readServerState } from "@/lib/request";
import { xIntent } from "@/lib/share-text";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  const card = loadCard(code);
  const headerList = await headers();
  const base = baseUrl(headerList);
  if (!card) return { title: `Ballot not found · ${SITE_NAME}` };
  return cardMeta({
    title: card.kick ? `Kick out ${card.kick.name}` : "A vote was cast",
    description: card.text,
    image: `${base}/api/og/card/${card.code}`,
    url: `${base}/c/${card.code}`,
  });
}

export default async function CardPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const card = loadCard(code);
  if (!card) notFound();
  const headerList = await headers();
  const base = baseUrl(headerList);
  const state = await readServerState();
  const kick = card.kick ? `${card.kick.emoji} ${card.kick.name}` : "a secret vote";
  return (
    <Game
      initial={state}
      origin={base}
      poster={{
        kicker: `Day ${card.day} ballot`,
        title: `Kick out ${kick}`,
        text: card.text,
        image: `/api/og/card/${card.code}`,
        href: xIntent(card.text, `${base}/c/${card.code}`),
      }}
    />
  );
}
