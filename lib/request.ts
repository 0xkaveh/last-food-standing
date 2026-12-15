import { cookies, headers } from "next/headers";
import { NextResponse } from "next/server";
import { ipSalt, previewCountriesEnabled } from "./config";
import { clientIp, headerCountry, lookupCountry } from "./geo";
import { buildState, deviceById, issueDevice, type CastResult } from "./game";
import { hashIp, sign, unsign } from "./sign";
import type { GameState } from "./types";

export const DEVICE_COOKIE = "lfs";
export const PREVIEW_COOKIE = "lfs_preview";

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 400,
};

export function baseUrl(headerList: Headers): string {
  const host = (headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "").split(",")[0].trim();
  const proto = (headerList.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https"))
    .split(",")[0]
    .trim();
  if (host && !host.startsWith("localhost") && !host.startsWith("127.0.0.1")) return `${proto}://${host}`;
  const configured = process.env.NEXT_PUBLIC_BASE_URL?.replace(/\/$/, "");
  if (configured) return configured;
  if (host) return `${proto}://${host}`;
  return "http://localhost:3000";
}

export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  const host = (req.headers.get("x-forwarded-host") || req.headers.get("host") || "").split(",")[0].trim();
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function clientAddress(headerList: Headers): { ip: string; ipHash: string } {
  const ip = clientIp(headerList);
  return { ip, ipHash: hashIp(ip, ipSalt()) };
}

export function countryFor(headerList: Headers, previewToken: string | null): string | null {
  if (previewCountriesEnabled() && previewToken) {
    const code = unsign(previewToken);
    if (code && /^[A-Z]{2}$/.test(code)) return code;
  }
  return headerCountry(headerList) || lookupCountry(clientIp(headerList));
}

function tokenFrom(headerList: Headers, cookieToken: string | undefined): { token: string | null; fromHeader: boolean } {
  if (cookieToken && unsign(cookieToken)) return { token: cookieToken, fromHeader: false };
  const header = headerList.get("x-lfs-device");
  if (header && unsign(header)) return { token: header, fromHeader: true };
  return { token: null, fromHeader: false };
}

export async function readServerState(): Promise<GameState> {
  const headerList = await headers();
  const jar = await cookies();
  const { token } = tokenFrom(headerList, jar.get(DEVICE_COOKIE)?.value);
  const deviceId = token ? unsign(token) : null;
  const device = deviceId ? deviceById(deviceId) : null;
  const countryCode = countryFor(headerList, jar.get(PREVIEW_COOKIE)?.value ?? null);
  return buildState({ deviceId: device?.id ?? null, countryCode });
}

export async function stateResponse(req: Request): Promise<NextResponse> {
  const jar = await cookies();
  const found = tokenFrom(req.headers, jar.get(DEVICE_COOKIE)?.value);
  let deviceId = found.token ? unsign(found.token) : null;
  let device = deviceId ? deviceById(deviceId) : null;
  let minted: string | null = null;
  let blocked: GameState["blocked"] = null;
  if (!device) {
    const issued = issueDevice(clientAddress(req.headers).ipHash);
    if (!issued.ok) {
      blocked = issued.error;
      deviceId = null;
    } else {
      deviceId = issued.id;
      minted = sign(issued.id);
      device = deviceById(issued.id);
    }
  }
  const countryCode = countryFor(req.headers, jar.get(PREVIEW_COOKIE)?.value ?? null);
  const state = buildState({
    deviceId: device?.id ?? null,
    countryCode,
    deviceToken: minted,
    blocked,
  });
  const response = NextResponse.json(state);
  if (minted) response.cookies.set(DEVICE_COOKIE, minted, COOKIE_OPTIONS);
  else if (found.fromHeader && found.token) response.cookies.set(DEVICE_COOKIE, found.token, COOKIE_OPTIONS);
  return response;
}

export async function voteContext(req: Request): Promise<
  | { ok: true; deviceId: string; createdAt: number; countryCode: string | null; ipHash: string; restoreCookie: string | null }
  | { ok: false; status: number; error: string }
> {
  const jar = await cookies();
  const found = tokenFrom(req.headers, jar.get(DEVICE_COOKIE)?.value);
  const deviceId = found.token ? unsign(found.token) : null;
  const device = deviceId ? deviceById(deviceId) : null;
  if (!device || !deviceId) return { ok: false, status: 401, error: "bad_device" };
  return {
    ok: true,
    deviceId,
    createdAt: Number(device.created_at),
    countryCode: countryFor(req.headers, jar.get(PREVIEW_COOKIE)?.value ?? null),
    ipHash: clientAddress(req.headers).ipHash,
    restoreCookie: found.fromHeader ? found.token : null,
  };
}

export function withCookie(response: NextResponse, token: string | null): NextResponse {
  if (token) response.cookies.set(DEVICE_COOKIE, token, COOKIE_OPTIONS);
  return response;
}

export function voteStatus(result: CastResult): number {
  if (result.ok) return 200;
  if (result.error === "bad_device") return 401;
  if (result.error === "already_cast" || result.error === "eliminated" || result.error === "closed") return 409;
  return 400;
}

export function previewCookie(code: string): { name: string; value: string; options: typeof COOKIE_OPTIONS } {
  return { name: PREVIEW_COOKIE, value: sign(code), options: { ...COOKIE_OPTIONS, maxAge: 60 * 60 * 24 * 30 } };
}
