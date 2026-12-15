import { createHash, createHmac, timingSafeEqual } from "crypto";
import { cookieSecret } from "./config";

const BALLOT_MAX_AGE_MS = 12 * 60 * 60 * 1000;
const YOUNG_DEVICE_MS = 2 * 60 * 1000;
const WARMUP_MS = 1500;

export function sign(value: string): string {
  const sig = createHmac("sha256", cookieSecret()).update(value).digest("base64url");
  return `${value}.${sig}`;
}

export function unsign(token: string): string | null {
  const splitAt = token.lastIndexOf(".");
  if (splitAt <= 0) return null;
  const value = token.slice(0, splitAt);
  const sig = token.slice(splitAt + 1);
  const expected = createHmac("sha256", cookieSecret()).update(value).digest("base64url");
  const given = Buffer.from(sig);
  const wanted = Buffer.from(expected);
  if (given.length !== wanted.length) return null;
  if (!timingSafeEqual(given, wanted)) return null;
  return value;
}

export function signBallot(deviceId: string, day: number, iat = Date.now()): string {
  return sign(`${deviceId}|${day}|${iat}`);
}

export function evaluateBallot(input: {
  token: string;
  deviceId: string;
  day: number;
  deviceCreatedAt: number;
  now?: number;
}): { ok: true } | { ok: false; error: "bad_ballot" | "closed" | "warm_up"; retryAfterMs?: number } {
  const now = input.now ?? Date.now();
  const value = unsign(input.token);
  if (!value) return { ok: false, error: "bad_ballot" };
  const [deviceId, dayStr, iatStr] = value.split("|");
  const day = Number(dayStr);
  const iat = Number(iatStr);
  if (!deviceId || deviceId !== input.deviceId || !Number.isFinite(day) || !Number.isFinite(iat)) {
    return { ok: false, error: "bad_ballot" };
  }
  if (day !== input.day) return { ok: false, error: "closed" };
  const age = now - iat;
  if (age < -5_000 || age > BALLOT_MAX_AGE_MS) return { ok: false, error: "bad_ballot" };
  const young = now - input.deviceCreatedAt < YOUNG_DEVICE_MS;
  if (young && age < WARMUP_MS) {
    return { ok: false, error: "warm_up", retryAfterMs: WARMUP_MS - age };
  }
  return { ok: true };
}

export function secretsMatch(given: string, secret: string): boolean {
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(secret).digest();
  return timingSafeEqual(a, b);
}

export function hashIp(ip: string, salt: string): string {
  return createHash("sha256").update(`${salt}|${ip}`).digest("hex").slice(0, 32);
}
