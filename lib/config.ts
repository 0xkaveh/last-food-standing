import { randomBytes } from "crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";

export function dataDir(): string {
  return process.env.LFS_DATA_DIR || path.join(process.cwd(), "data");
}

function persistedSecret(filename: string): string {
  const dir = dataDir();
  const file = path.join(dir, filename);
  if (existsSync(file)) return readFileSync(file, "utf8").trim();
  mkdirSync(dir, { recursive: true });
  const secret = randomBytes(32).toString("hex");
  writeFileSync(file, secret, { mode: 0o600 });
  return secret;
}

export function cookieSecret(): string {
  const fromEnv = process.env.COOKIE_SECRET?.trim();
  if (fromEnv) return fromEnv;
  return persistedSecret("cookie.secret");
}

export function ipSalt(): string {
  const fromEnv = process.env.IP_SALT?.trim();
  if (fromEnv) return fromEnv;
  return persistedSecret("ip.salt");
}

export function adminSecret(): string | null {
  const secret = process.env.ADMIN_SECRET?.trim();
  return secret || null;
}

export function revealHourUtc(): number {
  const n = Number(process.env.REVEAL_HOUR_UTC ?? 21);
  if (!Number.isInteger(n) || n < 0 || n > 23) return 21;
  return n;
}

export function ipDeviceCap(): number {
  const n = Number(process.env.IP_DEVICE_CAP || 8);
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 8;
}

export function previewCountriesEnabled(): boolean {
  return process.env.ALLOW_PREVIEW_COUNTRY === "1";
}

export function trustProxy(): boolean {
  return process.env.TRUST_PROXY !== "0";
}

export const ONLINE_WINDOW_MS = 3 * 60 * 1000;
export const PUBLIC_CACHE_MS = 1000;
export const GLOBAL_DEVICE_CAP_PER_MIN = Number(process.env.GLOBAL_DEVICE_CAP_PER_MIN || 120);
