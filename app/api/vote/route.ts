import { NextResponse } from "next/server";
import { buildState, castVote, consumeRate, gameClock } from "@/lib/game";
import { clientAddress, sameOrigin, voteContext, voteStatus, withCookie } from "@/lib/request";
import { evaluateBallot } from "@/lib/sign";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "bad_origin" }, { status: 403 });
  const ua = req.headers.get("user-agent") || "";
  if (ua.trim().length < 5 || ua.length > 400) return NextResponse.json({ error: "bad_client" }, { status: 400 });
  if (!(req.headers.get("content-type") || "").includes("application/json")) {
    return NextResponse.json({ error: "bad_type" }, { status: 415 });
  }
  const { ipHash } = clientAddress(req.headers);
  if (!consumeRate(`${ipHash}:vote`, 20, 5 * 60 * 1000)) {
    return NextResponse.json({ error: "rate" }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (raw.length > 4_000) return NextResponse.json({ error: "too_long" }, { status: 413 });
    body = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "bad_json" }, { status: 400 });
  }
  if (typeof body.website === "string" && body.website.trim()) {
    return NextResponse.json({ error: "bad_client" }, { status: 400 });
  }

  const voteType = body.type;
  const foodId = body.foodId;
  const ballot = body.ballot;
  const reason = typeof body.reason === "string" ? body.reason : undefined;
  if (
    (voteType !== "kick" && voteType !== "save" && voteType !== "guess") ||
    typeof foodId !== "string" ||
    foodId.length > 80 ||
    typeof ballot !== "string"
  ) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  const ctx = await voteContext(req);
  if (!ctx.ok) return NextResponse.json({ error: ctx.error }, { status: ctx.status });
  const clock = gameClock();
  const check = evaluateBallot({
    token: ballot,
    deviceId: ctx.deviceId,
    day: clock.day,
    deviceCreatedAt: ctx.createdAt,
  });
  if (!check.ok) {
    return withCookie(
      NextResponse.json({ error: check.error, retryAfterMs: check.retryAfterMs ?? 0 }, { status: 400 }),
      ctx.restoreCookie,
    );
  }

  const result = castVote({
    deviceId: ctx.deviceId,
    ipHash: ctx.ipHash,
    countryCode: ctx.countryCode,
    type: voteType,
    foodId,
    reason,
  });
  if (!result.ok) {
    return withCookie(NextResponse.json({ error: result.error }, { status: voteStatus(result) }), ctx.restoreCookie);
  }
  const state = buildState({ deviceId: ctx.deviceId, countryCode: ctx.countryCode });
  return withCookie(NextResponse.json({ ok: true, reasonShown: result.reasonShown, state }), ctx.restoreCookie);
}
