import { lookup } from "geoip-lite";
import { trustProxy } from "./config";

const HEADER_KEYS = ["cf-ipcountry", "x-vercel-ip-country", "x-country-code", "cloudfront-viewer-country"];

export function headerCountry(headers: Headers): string | null {
  for (const key of HEADER_KEYS) {
    const value = headers.get(key)?.trim().toUpperCase();
    if (value && /^[A-Z]{2}$/.test(value) && value !== "XX" && value !== "T1") return value;
  }
  return null;
}

export function lookupCountry(ip: string): string | null {
  if (!ip || ip === "127.0.0.1" || ip === "::1" || ip.startsWith("10.") || ip.startsWith("192.168.") || ip.startsWith("172.")) {
    return null;
  }
  try {
    const country = lookup(ip)?.country?.trim().toUpperCase() || "";
    if (/^[A-Z]{2}$/.test(country)) return country;
  } catch {
    return null;
  }
  return null;
}

export function clientIp(headers: Headers): string {
  const cloudflare = headers.get("cf-connecting-ip")?.trim();
  if (cloudflare) return cloudflare;
  if (trustProxy()) {
    const real = headers.get("x-real-ip")?.trim();
    if (real) return real;
    const forwarded = headers.get("x-forwarded-for");
    const first = forwarded?.split(",")[0]?.trim();
    if (first) return first;
  }
  return "127.0.0.1";
}
