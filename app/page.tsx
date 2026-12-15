import { Game } from "@/components/Game";
import { cardMeta } from "@/lib/meta";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/public";
import { baseUrl, readServerState } from "@/lib/request";
import type { Metadata } from "next";
import { headers } from "next/headers";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const headerList = await headers();
  const base = baseUrl(headerList);
  const state = await readServerState();
  const description = `${SITE_TAGLINE} Day ${state.day}, ${state.foodsLeft} foods left.`;
  return cardMeta({
    title: SITE_NAME,
    description,
    image: `${base}/api/og/home`,
    url: base,
  });
}

export default async function Page() {
  const headerList = await headers();
  const state = await readServerState();
  return <Game initial={state} origin={baseUrl(headerList)} />;
}
