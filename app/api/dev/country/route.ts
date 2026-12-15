import { NextResponse } from "next/server";
import { previewCountriesEnabled } from "@/lib/config";
import { previewCookie, sameOrigin } from "@/lib/request";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!previewCountriesEnabled()) return new NextResponse(null, { status: 404 });
  if (!sameOrigin(req)) return NextResponse.json({ error: "bad_origin" }, { status: 403 });
  let code = "";
  try {
    const body = (await req.json()) as { code?: unknown };
    if (typeof body.code === "string") code = body.code.trim().toUpperCase();
  } catch {
    return NextResponse.json({ error: "bad_json" }, { status: 400 });
  }
  if (!/^[A-Z]{2}$/.test(code)) return NextResponse.json({ error: "bad_code" }, { status: 400 });
  const cookie = previewCookie(code);
  const response = NextResponse.json({ ok: true, code });
  response.cookies.set(cookie.name, cookie.value, cookie.options);
  return response;
}
