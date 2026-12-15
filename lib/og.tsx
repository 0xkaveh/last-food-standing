import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";
import type { ReactElement } from "react";
import { ImageResponse } from "next/og";
import { dataDir } from "./config";
import { CREATOR } from "./public";

const bebas = readFileSync(path.join(process.cwd(), "fonts/BebasNeue-Regular.ttf"));
const frauncesBold = readFileSync(path.join(process.cwd(), "fonts/Fraunces-Bold.ttf"));
const frauncesRegular = readFileSync(path.join(process.cwd(), "fonts/Fraunces-Regular.ttf"));

const fonts = [
  { name: "Bebas", data: bebas, weight: 400 as const, style: "normal" as const },
  { name: "Fraunces", data: frauncesRegular, weight: 400 as const, style: "normal" as const },
  { name: "Fraunces", data: frauncesBold, weight: 700 as const, style: "normal" as const },
];

function cachePath(key: string): string {
  const dir = path.join(dataDir(), "og-cache");
  mkdirSync(dir, { recursive: true });
  return path.join(dir, `${key.replace(/[^a-zA-Z0-9._-]/g, "_")}.png`);
}

function frame(lines: { kicker: string; title: string; detail: string; footer: string }) {
  return (
    <div
      style={{
        width: "1200px",
        height: "630px",
        display: "flex",
        flexDirection: "column",
        background: "#1a0908",
        color: "#fff4e6",
        padding: "52px 64px",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", fontFamily: "Bebas", fontSize: 46, letterSpacing: 2, color: "#ff4d2e" }}>
          LAST FOOD STANDING
        </div>
        <div style={{ display: "flex", fontFamily: "Bebas", fontSize: 40, letterSpacing: 1, color: "#ffc14d" }}>{lines.kicker}</div>
      </div>
      <div style={{ display: "flex", marginTop: 28, height: 8, background: "#ffc14d", width: 180 }} />
      <div
        style={{
          display: "flex",
          marginTop: 36,
          width: "100%",
          fontFamily: "Fraunces",
          fontSize: 64,
          fontWeight: 700,
          lineHeight: 1.08,
          letterSpacing: -1,
        }}
      >
        {lines.title}
      </div>
      <div style={{ display: "flex", marginTop: 18, width: "100%", fontFamily: "Fraunces", fontSize: 34, color: "#ffd7b0", lineHeight: 1.25 }}>
        {lines.detail}
      </div>
      <div style={{ display: "flex", marginTop: "auto", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div style={{ display: "flex", fontFamily: "Fraunces", fontSize: 30, color: "#fff4e6" }}>{lines.footer}</div>
        <div style={{ display: "flex", fontFamily: "Bebas", fontSize: 32, letterSpacing: 1, color: "#ffc14d" }}>via @{CREATOR.handle}</div>
      </div>
    </div>
  );
}

async function raster(element: ReactElement): Promise<Buffer> {
  try {
    const image = new ImageResponse(element, { width: 1200, height: 630, fonts, emoji: "twemoji" });
    return Buffer.from(await image.arrayBuffer());
  } catch (error) {
    console.error("Open Graph emoji render failed, retrying without emoji font", error);
    const image = new ImageResponse(element, { width: 1200, height: 630, fonts });
    return Buffer.from(await image.arrayBuffer());
  }
}

export async function cachedPng(key: string, element: ReactElement, maxAge: number): Promise<Response> {
  const file = cachePath(key);
  let bytes: Buffer;
  if (existsSync(file)) bytes = readFileSync(file);
  else {
    bytes = await raster(element);
    writeFileSync(file, bytes);
  }
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": `public, max-age=${maxAge}`,
    },
  });
}

export function homeCard(foodsLeft: number, day: number) {
  return frame({
    kicker: `DAY ${day}`,
    title: "One dish leaves the menu tonight.",
    detail: "The whole world votes. Kick one, save one, guess the fallen.",
    footer: `${foodsLeft} foods left`,
  });
}

export function ballotCard(input: { day: number; foodsLeft: number; kick?: string | null; save?: string | null }) {
  return frame({
    kicker: `DAY ${input.day}`,
    title: input.kick ? `Kick out ${input.kick}` : "I cast a vote",
    detail: input.save ? `Saved ${input.save}` : "Defend your food before the reveal.",
    footer: `${input.foodsLeft} foods left · Defend your food`,
  });
}

export function rallyCard(input: { name: string; day: number; foodsLeft: number }) {
  return frame({
    kicker: `DAY ${input.day}`,
    title: `${input.name} is in danger`,
    detail: "Rally your country. Save it before tonight's reveal.",
    footer: `${input.foodsLeft} foods left`,
  });
}

export function revealCard(input: { day: number; name: string; foodsLeft: number }) {
  return frame({
    kicker: `DAY ${input.day}`,
    title: `The world kicked out ${input.name}`,
    detail: "One dish leaves. The rest live to be argued about.",
    footer: `${input.foodsLeft} foods left`,
  });
}
