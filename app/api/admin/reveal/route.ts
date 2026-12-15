import { NextResponse } from "next/server";
import { adminSecret } from "@/lib/config";
import { consumeRate, revealNow } from "@/lib/game";
import { clientAddress, sameOrigin } from "@/lib/request";
import { secretsMatch } from "@/lib/sign";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const secret = adminSecret();
  if (!secret) return NextResponse.json({ error: "disabled" }, { status: 404 });
  if (!sameOrigin(req)) return NextResponse.json({ error: "bad_origin" }, { status: 403 });
  const { ipHash } = clientAddress(req.headers);
  if (!consumeRate(`${ipHash}:admin`, 8, 60 * 60 * 1000)) {
    return NextResponse.json({ error: "rate" }, { status: 429 });
  }
  const header = req.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token || !secretsMatch(token, secret)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json({ ok: true, reveal: revealNow() });
}
