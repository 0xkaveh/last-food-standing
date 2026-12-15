import type { Metadata } from "next";
import localFont from "next/font/local";
import { CREATOR, SITE_NAME, SITE_TAGLINE } from "@/lib/public";
import "./globals.css";

const bebas = localFont({
  src: "../fonts/BebasNeue-Regular.ttf",
  variable: "--font-bebas",
  weight: "400",
  display: "swap",
});

const fraunces = localFont({
  src: [
    { path: "../fonts/Fraunces-Regular.ttf", weight: "400", style: "normal" },
    { path: "../fonts/Fraunces-Bold.ttf", weight: "700", style: "normal" },
    { path: "../fonts/Fraunces-Italic.ttf", weight: "400", style: "italic" },
  ],
  variable: "--font-fraunces",
  display: "swap",
});

const outfit = localFont({
  src: "../fonts/Outfit.ttf",
  variable: "--font-outfit",
  weight: "400",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"),
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
  description: SITE_TAGLINE,
  applicationName: SITE_NAME,
  authors: [{ name: CREATOR.name, url: CREATOR.profileUrl }],
  creator: CREATOR.name,
  twitter: { card: "summary_large_image", creator: `@${CREATOR.handle}` },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${bebas.variable} ${fraunces.variable} ${outfit.variable}`}>{children}</body>
    </html>
  );
}
