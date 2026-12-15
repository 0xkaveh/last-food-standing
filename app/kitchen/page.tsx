import { Kitchen } from "@/components/Kitchen";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Kitchen",
  robots: { index: false, follow: false },
};

export default function KitchenPage() {
  return <Kitchen />;
}
