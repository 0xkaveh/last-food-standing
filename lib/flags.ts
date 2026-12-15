const OVERRIDES: Record<string, string> = {
  US: "the United States",
  GB: "the United Kingdom",
  KR: "South Korea",
  KP: "North Korea",
  TR: "Türkiye",
  CZ: "Czechia",
  CI: "Côte d'Ivoire",
  MK: "North Macedonia",
  SZ: "Eswatini",
  CD: "DR Congo",
  CG: "Congo",
  AE: "the UAE",
  "GB-SCT": "Scotland",
  "GB-ENG": "England",
  "GB-WLS": "Wales",
};

const displayNames = new Intl.DisplayNames(["en"], { type: "region" });

export function flagEmoji(code: string): string {
  if (code === "GB-SCT") return "🏴󠁧󠁢󠁳󠁣󠁴󠁿";
  if (code === "GB-ENG") return "🏴󠁧󠁢󠁥󠁮󠁧󠁿";
  if (code === "GB-WLS") return "🏴󠁧󠁢󠁷󠁬󠁳󠁿";
  if (!/^[A-Z]{2}$/.test(code)) return "🏳️";
  return String.fromCodePoint(
    ...code.split("").map((char) => 0x1f1e6 - 65 + char.charCodeAt(0)),
  );
}

export function countryName(code: string): string {
  if (OVERRIDES[code]) return OVERRIDES[code];
  try {
    return displayNames.of(code) || code;
  } catch {
    return code;
  }
}

export function flagLabel(code: string | null): { flag: string; name: string } | null {
  if (!code) return null;
  return { flag: flagEmoji(code), name: countryName(code) };
}

/** A UK connection counts as home for England, Scotland, and Wales dishes. */
export function loyalOrigin(voterCode: string, originCode: string): boolean {
  if (voterCode === originCode) return true;
  if (voterCode === "GB" && originCode.startsWith("GB")) return true;
  if (originCode === "GB" && voterCode.startsWith("GB")) return true;
  return false;
}
