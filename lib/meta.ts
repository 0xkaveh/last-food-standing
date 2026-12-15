import type { Metadata } from "next";

export function cardMeta(input: { title: string; description: string; image: string; url: string }): Metadata {
  return {
    title: input.title,
    description: input.description,
    alternates: { canonical: input.url },
    openGraph: {
      title: input.title,
      description: input.description,
      url: input.url,
      type: "website",
      images: [{ url: input.image, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: input.title,
      description: input.description,
      images: [input.image],
      creator: "@0xKaveh",
    },
  };
}
