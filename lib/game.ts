import { createHash, randomBytes } from "crypto";
import { GLOBAL_DEVICE_CAP_PER_MIN, ONLINE_WINDOW_MS, PUBLIC_CACHE_MS, ipDeviceCap, previewCountriesEnabled, revealHourUtc } from "./config";
import { getDb, num } from "./db";
import { countryName, flagEmoji, loyalOrigin } from "./flags";
import { moderate } from "./moderate";
import { ballotShareText } from "./share-text";
import { signBallot } from "./sign";
import {
  EMPTY_YOU,
  type CountryHighlight,
  type CountryScore,
  type FeedItem,
  type FoodDTO,
  type GameState,
  type OriginDTO,
  type ReasonItem,
  type RevealDTO,
  type Rivalry,
  type YouDTO,
} from "./types";

type FoodRow = {
  id: string;
  name: string;
  emoji: string;
  region: string;
  tagline: string;
  contested: number;
  origins_json: string;
  eliminated_day: number | null;
};

type DayRow = {
  day: number;
  started_at: number;
  reveal_at: number;
  resolved_at: number | null;
  eliminated_food_id: string | null;
  foods_left: number | null;
  eliminated_kicks: number | null;
  eliminated_saves: number | null;
  total_kicks: number | null;
  total_saves: number | null;
  total_guesses: number | null;
  correct_guesses: number | null;
  spared: number;
  top_kicks_json: string | null;
  most_saved_json: string | null;
};

type BallotRow = {
  day: number;
  device_id: string;
  ip_hash: string;
  country_code: string | null;
  kick_food_id: string | null;
  save_food_id: string | null;
  guess_food_id: string | null;
  share_code: string | null;
  created_at: number;
  updated_at: number;
};

type DeviceRow = {
  id: string;
  created_at: number;
  ip_hash: string;
  last_seen: number;
  streak: number;
  last_resolved_day: number;
};

export type CastInput = {
  deviceId: string;
  ipHash: string;
  countryCode: string | null;
  type: "kick" | "save" | "guess";
  foodId: string;
  reason?: string;
};

export type CastResult =
  | { ok: true; reasonShown: boolean; shareCode: string | null }
  | { ok: false; error: "bad_device" | "bad_food" | "eliminated" | "already_cast" | "same_food" | "too_long" | "closed" };

export type IssueResult = { ok: true; id: string } | { ok: false; error: "ip_cap" | "busy" };

type PublicSlice = Omit<GameState, "you" | "ballot" | "deviceToken" | "blocked">;

const seenTouch = new Map<string, number>();
const mintTimes: number[] = [];
let cache: { at: number; gen: number; value: PublicSlice } | null = null;
let cacheGen = 0;
let armed = false;

export function rankKey(day: number, id: string): number {
  return createHash("sha256").update(`${day}:${id}`).digest().readUInt32BE(0);
}

export function nextRevealAt(fromMs: number, hour = revealHourUtc()): number {
  const date = new Date(fromMs);
  const target = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), hour, 0, 0, 0);
  if (target > fromMs + 60_000) return target;
  return target + 86_400_000;
}

function armTimer() {
  if (armed) return;
  armed = true;
  const g = globalThis as { lfsRevealTimer?: NodeJS.Timeout };
  if (g.lfsRevealTimer) return;
  g.lfsRevealTimer = setInterval(() => {
    try {
      maybeReveal();
    } catch (error) {
      console.error("Scheduled reveal failed", error);
    }
  }, 10_000);
  g.lfsRevealTimer.unref?.();
}

function invalidate() {
  cacheGen += 1;
  cache = null;
}

function rows<T>(sql: string, ...params: Array<string | number | null>): T[] {
  return getDb().prepare(sql).all(...params) as T[];
}

function one<T>(sql: string, ...params: Array<string | number | null>): T | undefined {
  return getDb().prepare(sql).get(...params) as T | undefined;
}

function foodDto(row: FoodRow): FoodDTO {
  const origins = (JSON.parse(row.origins_json) as Array<{ code: string; name: string }>).map((origin) => ({
    code: origin.code,
    name: origin.name,
    flag: flagEmoji(origin.code),
  }));
  return {
    id: row.id,
    name: row.name,
    emoji: row.emoji,
    region: row.region,
    tagline: row.tagline,
    contested: row.contested === 1,
    origins,
    alive: row.eliminated_day == null,
    eliminatedDay: row.eliminated_day == null ? null : num(row.eliminated_day),
  };
}

function allFoods(): FoodDTO[] {
  return rows<FoodRow>("SELECT * FROM foods").map(foodDto);
}

function foodMap(foods: FoodDTO[]): Map<string, FoodDTO> {
  return new Map(foods.map((food) => [food.id, food]));
}

export function ensureGame() {
  armTimer();
  const existing = one<{ current_day: number }>("SELECT current_day FROM meta WHERE id = 1");
  if (existing) return;
  const now = Date.now();
  const revealAt = nextRevealAt(now);
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const again = db.prepare("SELECT current_day FROM meta WHERE id = 1").get();
    if (!again) {
      db.prepare("INSERT INTO meta (id, current_day, reveal_at) VALUES (1, 1, ?)").run(revealAt);
      db.prepare("INSERT INTO days (day, started_at, reveal_at) VALUES (1, ?, ?)").run(now, revealAt);
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function meta(): { current_day: number; reveal_at: number } {
  ensureGame();
  const row = one<{ current_day: number; reveal_at: number }>("SELECT current_day, reveal_at FROM meta WHERE id = 1");
  if (!row) throw new Error("Game meta missing");
  return { current_day: num(row.current_day), reveal_at: num(row.reveal_at) };
}

function currentDayRow(): DayRow {
  const { current_day: day } = meta();
  const row = one<DayRow>("SELECT * FROM days WHERE day = ?", day);
  if (!row) throw new Error("Current day missing");
  return row;
}

export function maybeReveal(): RevealDTO | null {
  ensureGame();
  const { reveal_at: revealAt } = meta();
  if (Date.now() < revealAt) return null;
  return revealNow();
}

function betterCandidate(
  next: { id: string; kicks: number; saves: number; net: number },
  best: { id: string; kicks: number; saves: number; net: number },
  day: number,
): boolean {
  if (next.net !== best.net) return next.net > best.net;
  if (next.kicks !== best.kicks) return next.kicks > best.kicks;
  if (next.saves !== best.saves) return next.saves < best.saves;
  return rankKey(day, next.id) < rankKey(day, best.id);
}

function revealDtoFromRow(row: DayRow, foods: FoodDTO[]): RevealDTO {
  const byId = foodMap(foods);
  const top = row.top_kicks_json ? (JSON.parse(row.top_kicks_json) as Array<{ id: string; count: number }>) : [];
  const saved = row.most_saved_json ? (JSON.parse(row.most_saved_json) as { id: string; count: number }) : null;
  const guesses = num(row.total_guesses);
  const correct = num(row.correct_guesses);
  return {
    day: num(row.day),
    spared: row.spared === 1 || !row.eliminated_food_id,
    food: row.eliminated_food_id ? byId.get(row.eliminated_food_id) ?? null : null,
    foodsLeft: num(row.foods_left),
    eliminatedKicks: num(row.eliminated_kicks),
    eliminatedSaves: num(row.eliminated_saves),
    topKicks: top.flatMap((item) => {
      const food = byId.get(item.id);
      return food ? [{ food, count: num(item.count) }] : [];
    }),
    mostSaved: saved && byId.get(saved.id) ? { food: byId.get(saved.id) as FoodDTO, count: num(saved.count) } : null,
    totalKicks: num(row.total_kicks),
    totalSaves: num(row.total_saves),
    totalGuesses: guesses,
    correctGuesses: correct,
    percentCorrect: guesses > 0 && row.spared !== 1 ? Math.round((correct / guesses) * 100) : null,
  };
}

export function revealNow(): RevealDTO {
  ensureGame();
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const metaRow = db.prepare("SELECT current_day, reveal_at FROM meta WHERE id = 1").get() as {
      current_day: number;
      reveal_at: number;
    };
    const day = num(metaRow.current_day);
    const existing = db.prepare("SELECT * FROM days WHERE day = ?").get(day) as DayRow | undefined;
    if (existing?.resolved_at) {
      db.exec("COMMIT");
      const foods = allFoods();
      invalidate();
      return revealDtoFromRow(existing, foods);
    }

    const foodRows = db.prepare("SELECT * FROM foods").all() as FoodRow[];
    const kickRows = db
      .prepare(
        "SELECT kick_food_id AS id, COUNT(*) AS kicks FROM ballots WHERE day = ? AND kick_food_id IS NOT NULL GROUP BY kick_food_id",
      )
      .all(day) as Array<{ id: string; kicks: number }>;
    const saveRows = db
      .prepare(
        "SELECT save_food_id AS id, COUNT(*) AS saves FROM ballots WHERE day = ? AND save_food_id IS NOT NULL GROUP BY save_food_id",
      )
      .all(day) as Array<{ id: string; saves: number }>;
    const kicks = new Map(kickRows.map((row) => [row.id, num(row.kicks)]));
    const saves = new Map(saveRows.map((row) => [row.id, num(row.saves)]));

    let best: { id: string; kicks: number; saves: number; net: number } | null = null;
    for (const food of foodRows) {
      if (food.eliminated_day != null) continue;
      const kickCount = kicks.get(food.id) ?? 0;
      if (kickCount <= 0) continue;
      const saveCount = saves.get(food.id) ?? 0;
      const candidate = { id: food.id, kicks: kickCount, saves: saveCount, net: kickCount - saveCount };
      if (!best || betterCandidate(candidate, best, day)) best = candidate;
    }

    if (best) {
      db.prepare("UPDATE foods SET eliminated_day = ? WHERE id = ?").run(day, best.id);
    }

    const leftRow = db.prepare("SELECT COUNT(*) AS c FROM foods WHERE eliminated_day IS NULL").get() as { c: number };
    const foodsLeft = num(leftRow.c);
    const topKicks = [...kicks.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 5)
      .map(([id, count]) => ({ id, count }));
    const topSave = [...saves.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
    const mostSaved = topSave && topSave[1] > 0 ? { id: topSave[0], count: topSave[1] } : null;

    const guessRows = db
      .prepare("SELECT device_id, guess_food_id FROM ballots WHERE day = ? AND guess_food_id IS NOT NULL")
      .all(day) as Array<{ device_id: string; guess_food_id: string }>;
    let correctGuesses = 0;
    if (best) {
      for (const guess of guessRows) {
        const device = db.prepare("SELECT streak, last_resolved_day FROM devices WHERE id = ?").get(guess.device_id) as
          | { streak: number; last_resolved_day: number }
          | undefined;
        if (!device) continue;
        const correct = guess.guess_food_id === best.id;
        if (correct) correctGuesses += 1;
        const previous = num(device.streak);
        const last = num(device.last_resolved_day);
        const streak = correct && last === day - 1 ? previous + 1 : correct ? 1 : 0;
        db.prepare("UPDATE devices SET streak = ?, last_resolved_day = ? WHERE id = ?").run(streak, day, guess.device_id);
      }
      db.prepare("UPDATE devices SET streak = 0, last_resolved_day = ? WHERE last_resolved_day < ? AND streak > 0").run(day, day);
    }

    const totals = db
      .prepare(
        "SELECT COUNT(kick_food_id) AS kicks, COUNT(save_food_id) AS saves, COUNT(guess_food_id) AS guesses FROM ballots WHERE day = ?",
      )
      .get(day) as { kicks: number; saves: number; guesses: number };
    const now = Date.now();
    db.prepare(
      `UPDATE days SET
        resolved_at = ?, eliminated_food_id = ?, foods_left = ?, eliminated_kicks = ?, eliminated_saves = ?,
        total_kicks = ?, total_saves = ?, total_guesses = ?, correct_guesses = ?, spared = ?,
        top_kicks_json = ?, most_saved_json = ?
      WHERE day = ?`,
    ).run(
      now,
      best?.id ?? null,
      foodsLeft,
      best?.kicks ?? 0,
      best?.saves ?? 0,
      num(totals.kicks),
      num(totals.saves),
      guessRows.length,
      correctGuesses,
      best ? 0 : 1,
      JSON.stringify(topKicks),
      mostSaved ? JSON.stringify(mostSaved) : null,
      day,
    );

    const nextDay = day + 1;
    const revealAt = nextRevealAt(now);
    db.prepare("UPDATE meta SET current_day = ?, reveal_at = ? WHERE id = 1").run(nextDay, revealAt);
    db.prepare("INSERT INTO days (day, started_at, reveal_at) VALUES (?, ?, ?)").run(nextDay, now, revealAt);
    db.exec("COMMIT");
    invalidate();
    const foods = allFoods();
    const resolved = one<DayRow>("SELECT * FROM days WHERE day = ?", day);
    if (!resolved) throw new Error("Resolved day missing");
    return revealDtoFromRow(resolved, foods);
  } catch (error) {
    try {
      db.exec("ROLLBACK");
    } catch {
      /* already closed */
    }
    throw error;
  }
}

function allowMint(now: number): boolean {
  const cap = Number.isFinite(GLOBAL_DEVICE_CAP_PER_MIN) ? GLOBAL_DEVICE_CAP_PER_MIN : 120;
  while (mintTimes.length && mintTimes[0] < now - 60_000) mintTimes.shift();
  if (mintTimes.length >= cap) return false;
  mintTimes.push(now);
  return true;
}

export function issueDevice(ipHash: string): IssueResult {
  ensureGame();
  const now = Date.now();
  const { current_day: day } = meta();
  const countRow = one<{ c: number }>("SELECT COUNT(*) AS c FROM ip_devices WHERE day = ? AND ip_hash = ?", day, ipHash);
  if (num(countRow?.c) >= ipDeviceCap()) return { ok: false, error: "ip_cap" };
  if (!allowMint(now)) return { ok: false, error: "busy" };
  const id = randomBytes(18).toString("base64url");
  const db = getDb();
  db.prepare("INSERT INTO devices (id, created_at, ip_hash, last_seen, streak, last_resolved_day) VALUES (?, ?, ?, ?, 0, 0)").run(
    id,
    now,
    ipHash,
    now,
  );
  db.prepare("INSERT INTO ip_devices (day, ip_hash, device_id) VALUES (?, ?, ?)").run(day, ipHash, id);
  seenTouch.set(id, now);
  return { ok: true, id };
}

export function deviceById(id: string): DeviceRow | null {
  const row = one<DeviceRow>("SELECT * FROM devices WHERE id = ?", id);
  return row ?? null;
}

export function debugSetDeviceCreatedAt(id: string, createdAt: number) {
  getDb().prepare("UPDATE devices SET created_at = ? WHERE id = ?").run(createdAt, id);
}

function touch(id: string) {
  const now = Date.now();
  const prev = seenTouch.get(id) ?? 0;
  if (now - prev < 15_000) return;
  seenTouch.set(id, now);
  getDb().prepare("UPDATE devices SET last_seen = ? WHERE id = ?").run(now, id);
}

export function consumeRate(ipHash: string, limit: number, windowMs: number): boolean {
  const bucket = Math.floor(Date.now() / windowMs);
  const db = getDb();
  db.prepare(
    `INSERT INTO rate_hits (ip_hash, bucket, hits) VALUES (?, ?, 1)
     ON CONFLICT(ip_hash, bucket) DO UPDATE SET hits = hits + 1`,
  ).run(ipHash, bucket);
  const row = one<{ hits: number }>("SELECT hits FROM rate_hits WHERE ip_hash = ? AND bucket = ?", ipHash, bucket);
  if (Math.random() < 0.02) {
    db.prepare("DELETE FROM rate_hits WHERE bucket < ?").run(bucket - 12);
  }
  return num(row?.hits) <= limit;
}

function countryBits(code: string | null): { countryCode: string | null; countryName: string | null; flag: string | null } {
  if (!code) return { countryCode: null, countryName: null, flag: null };
  return { countryCode: code, countryName: countryName(code), flag: flagEmoji(code) };
}

function readYou(deviceId: string | null, countryCode: string | null, day: number, lastReveal: RevealDTO | null): YouDTO {
  if (!deviceId) return { ...EMPTY_YOU, ...countryBits(countryCode) };
  const device = deviceById(deviceId);
  if (!device) return { ...EMPTY_YOU, ...countryBits(countryCode) };
  const ballot = one<BallotRow>("SELECT * FROM ballots WHERE day = ? AND device_id = ?", day, deviceId);
  let lastGuessCorrect: boolean | null = null;
  let guessedLastReveal = false;
  if (lastReveal) {
    const previous = one<{ guess_food_id: string | null }>(
      "SELECT guess_food_id FROM ballots WHERE day = ? AND device_id = ?",
      lastReveal.day,
      deviceId,
    );
    if (previous?.guess_food_id) {
      guessedLastReveal = true;
      lastGuessCorrect = !lastReveal.spared && previous.guess_food_id === lastReveal.food?.id;
    }
  }
  const bits = countryBits(countryCode);
  return {
    registered: true,
    kickId: ballot?.kick_food_id ?? null,
    saveId: ballot?.save_food_id ?? null,
    guessId: ballot?.guess_food_id ?? null,
    streak: num(device.streak),
    lastGuessCorrect,
    guessedLastReveal,
    shareCode: ballot?.share_code ?? null,
    ...bits,
  };
}

function rivalryText(food: FoodDTO, hot: boolean): string {
  const [first, second] = food.origins;
  if (!first || !second) return food.name;
  return hot
    ? `${first.flag} vs ${second.flag} are fighting over ${food.name} right now`
    : `${first.flag} vs ${second.flag} both claim ${food.name}`;
}

function buildPublic(): PublicSlice {
  const now = Date.now();
  const gen = cacheGen;
  if (cache && cache.gen === gen && now - cache.at < PUBLIC_CACHE_MS) return cache.value;
  const { current_day: day } = meta();
  const dayRow = currentDayRow();
  const foods = allFoods();
  const byId = foodMap(foods);
  const menu = foods
    .filter((food) => food.alive)
    .sort((a, b) => rankKey(day, a.id) - rankKey(day, b.id) || a.name.localeCompare(b.name));
  const graveyard = foods
    .filter((food) => !food.alive)
    .sort((a, b) => num(b.eliminatedDay) - num(a.eliminatedDay) || a.name.localeCompare(b.name));

  const feedRows = rows<{ id: number; kind: string; country_code: string | null; food_id: string; created_at: number }>(
    "SELECT id, kind, country_code, food_id, created_at FROM events WHERE day = ? ORDER BY id DESC LIMIT 40",
    day,
  );
  const feed: FeedItem[] = feedRows.flatMap((row) => {
    const food = byId.get(row.food_id);
    if (!food) return [];
    const bits = countryBits(row.country_code);
    return [{
      id: num(row.id),
      kind: row.kind === "save" ? "save" : "kick",
      countryCode: bits.countryCode,
      countryName: bits.countryName,
      flag: bits.flag,
      foodId: food.id,
      foodName: food.name,
      emoji: food.emoji,
      at: num(row.created_at),
    }];
  });

  const reasonRows = rows<{ id: number; kind: string; country_code: string | null; food_id: string; text: string; created_at: number }>(
    "SELECT id, kind, country_code, food_id, text, created_at FROM reasons WHERE day = ? ORDER BY id DESC LIMIT 30",
    day,
  );
  const reasons: ReasonItem[] = reasonRows.flatMap((row) => {
    const food = byId.get(row.food_id);
    if (!food) return [];
    const bits = countryBits(row.country_code);
    return [{
      id: num(row.id),
      kind: row.kind === "save" ? "save" : "kick",
      countryCode: bits.countryCode,
      countryName: bits.countryName,
      flag: bits.flag,
      foodName: food.name,
      emoji: food.emoji,
      text: row.text,
      at: num(row.created_at),
    }];
  });

  const scores = new Map<string, CountryScore>();
  for (const food of foods) {
    for (const origin of food.origins) {
      const score = scores.get(origin.code) ?? { code: origin.code, name: origin.name, flag: origin.flag, alive: 0, total: 0 };
      score.total += 1;
      if (food.alive) score.alive += 1;
      scores.set(origin.code, score);
    }
  }
  const countries = [...scores.values()].sort((a, b) => b.alive - a.alive || b.total - a.total || a.name.localeCompare(b.name));

  const aggressive = one<{ country_code: string; kicks: number }>(
    `SELECT country_code, COUNT(*) AS kicks FROM ballots
     WHERE day = ? AND kick_food_id IS NOT NULL AND country_code IS NOT NULL
     GROUP BY country_code ORDER BY kicks DESC, country_code ASC LIMIT 1`,
    day,
  );
  const mostAggressive: CountryHighlight | null = aggressive
    ? {
        code: aggressive.country_code,
        name: countryName(aggressive.country_code),
        flag: flagEmoji(aggressive.country_code),
        count: num(aggressive.kicks),
      }
    : null;

  const loyalRows = rows<{ country_code: string; save_food_id: string; saves: number }>(
    `SELECT country_code, save_food_id, COUNT(*) AS saves FROM ballots
     WHERE day = ? AND save_food_id IS NOT NULL AND country_code IS NOT NULL
     GROUP BY country_code, save_food_id`,
    day,
  );
  const loyalTotals = new Map<string, number>();
  for (const row of loyalRows) {
    const food = byId.get(row.save_food_id);
    if (!food) continue;
    if (!food.origins.some((origin) => loyalOrigin(row.country_code, origin.code))) continue;
    loyalTotals.set(row.country_code, (loyalTotals.get(row.country_code) ?? 0) + num(row.saves));
  }
  let mostLoyal: CountryHighlight | null = null;
  for (const [code, count] of loyalTotals) {
    if (!mostLoyal || count > mostLoyal.count) {
      mostLoyal = {
        code,
        name: countryName(code),
        flag: flagEmoji(code),
        count,
      };
    }
  }

  const hot = new Set(feed.map((item) => item.foodId));
  const rivalries: Rivalry[] = menu
    .filter((food) => food.contested)
    .sort((a, b) => Number(hot.has(b.id)) - Number(hot.has(a.id)) || rankKey(day, a.id) - rankKey(day, b.id))
    .slice(0, 4)
    .map((food) => ({
      foodId: food.id,
      foodName: food.name,
      emoji: food.emoji,
      hot: hot.has(food.id),
      text: rivalryText(food, hot.has(food.id)),
    }));

  const totals = one<{ kicks: number; saves: number }>(
    "SELECT COUNT(kick_food_id) AS kicks, COUNT(save_food_id) AS saves FROM ballots WHERE day = ?",
    day,
  );
  const online = one<{ c: number }>("SELECT COUNT(*) AS c FROM devices WHERE last_seen >= ?", now - ONLINE_WINDOW_MS);
  const lastRow = one<DayRow>("SELECT * FROM days WHERE resolved_at IS NOT NULL ORDER BY day DESC LIMIT 1");
  const previewCountries: OriginDTO[] = previewCountriesEnabled()
    ? [...scores.values()]
        .map((score) => ({ code: score.code, name: score.name, flag: score.flag }))
        .sort((a, b) => a.name.localeCompare(b.name))
    : [];

  const value: PublicSlice = {
    day,
    startedAt: num(dayRow.started_at),
    revealAt: num(dayRow.reveal_at),
    revealHourUtc: revealHourUtc(),
    serverNow: now,
    foodsLeft: menu.length,
    roster: foods.length,
    totalSecretVotes: num(totals?.kicks) + num(totals?.saves),
    online: num(online?.c),
    menu,
    graveyard,
    feed,
    reasons,
    countries,
    mostAggressive,
    mostLoyal,
    rivalries,
    lastReveal: lastRow ? revealDtoFromRow(lastRow, foods) : null,
    previewEnabled: previewCountriesEnabled(),
    previewCountries,
  };
  if (gen === cacheGen) cache = { at: now, gen, value };
  return value;
}

const ballotIssuedAt = new Map<string, number>();

function ballotToken(deviceId: string, day: number): string {
  const key = `${deviceId}:${day}`;
  let issuedAt = ballotIssuedAt.get(key);
  if (!issuedAt) {
    issuedAt = Date.now();
    ballotIssuedAt.set(key, issuedAt);
  }
  return signBallot(deviceId, day, issuedAt);
}

export function buildState(input?: {
  deviceId?: string | null;
  countryCode?: string | null;
  deviceToken?: string | null;
  blocked?: "ip_cap" | "busy" | null;
}): GameState {
  maybeReveal();
  if (input?.deviceId) touch(input.deviceId);
  const pub = buildPublic();
  const you = readYou(input?.deviceId ?? null, input?.countryCode ?? null, pub.day, pub.lastReveal);
  return {
    ...pub,
    you,
    ballot: input?.deviceId && you.registered ? ballotToken(input.deviceId, pub.day) : null,
    deviceToken: input?.deviceToken ?? null,
    blocked: input?.blocked ?? null,
  };
}

function shareFlags(food: FoodDTO): string {
  return food.origins.map((origin) => origin.flag).join("");
}

function upsertShareCard(deviceId: string, day: number, kickId: string | null, saveId: string | null, foodsLeft: number): string {
  const db = getDb();
  const existing = one<{ code: string }>("SELECT code FROM cards WHERE device_id = ? AND day = ?", deviceId, day);
  const now = Date.now();
  if (existing) {
    db.prepare("UPDATE cards SET kick_food_id = ?, save_food_id = ?, foods_left = ?, updated_at = ? WHERE code = ?").run(
      kickId,
      saveId,
      foodsLeft,
      now,
      existing.code,
    );
    return existing.code;
  }
  let code = "";
  for (let attempt = 0; attempt < 5; attempt += 1) {
    code = randomBytes(6).toString("base64url");
    const clash = one("SELECT code FROM cards WHERE code = ?", code);
    if (!clash) break;
  }
  db.prepare(
    "INSERT INTO cards (code, day, device_id, kick_food_id, save_food_id, foods_left, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  ).run(code, day, deviceId, kickId, saveId, foodsLeft, now, now);
  return code;
}

export function castVote(input: CastInput): CastResult {
  maybeReveal();
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const metaRow = db.prepare("SELECT current_day, reveal_at FROM meta WHERE id = 1").get() as {
      current_day: number;
      reveal_at: number;
    };
    if (Date.now() >= num(metaRow.reveal_at)) {
      db.exec("ROLLBACK");
      return { ok: false, error: "closed" };
    }
    const day = num(metaRow.current_day);
    const device = db.prepare("SELECT id FROM devices WHERE id = ?").get(input.deviceId);
    if (!device) {
      db.exec("ROLLBACK");
      return { ok: false, error: "bad_device" };
    }
    const food = db.prepare("SELECT id, eliminated_day FROM foods WHERE id = ?").get(input.foodId) as
      | { id: string; eliminated_day: number | null }
      | undefined;
    if (!food) {
      db.exec("ROLLBACK");
      return { ok: false, error: "bad_food" };
    }
    if (food.eliminated_day != null) {
      db.exec("ROLLBACK");
      return { ok: false, error: "eliminated" };
    }
    const ballot = db.prepare("SELECT * FROM ballots WHERE day = ? AND device_id = ?").get(day, input.deviceId) as BallotRow | undefined;
    if (input.type === "kick" && ballot?.kick_food_id) {
      db.exec("ROLLBACK");
      return { ok: false, error: "already_cast" };
    }
    if (input.type === "save" && ballot?.save_food_id) {
      db.exec("ROLLBACK");
      return { ok: false, error: "already_cast" };
    }
    if (input.type === "guess" && ballot?.guess_food_id) {
      db.exec("ROLLBACK");
      return { ok: false, error: "already_cast" };
    }
    if (input.type === "kick" && ballot?.save_food_id === input.foodId) {
      db.exec("ROLLBACK");
      return { ok: false, error: "same_food" };
    }
    if (input.type === "save" && ballot?.kick_food_id === input.foodId) {
      db.exec("ROLLBACK");
      return { ok: false, error: "same_food" };
    }

    let published: string | null = null;
    let reasonShown = false;
    if ((input.type === "kick" || input.type === "save") && input.reason?.trim()) {
      const verdict = moderate(input.reason);
      if (verdict.code === "too_long") {
        db.exec("ROLLBACK");
        return { ok: false, error: "too_long" };
      }
      if (verdict.show) {
        published = verdict.text;
        reasonShown = true;
      }
    }

    const now = Date.now();
    const country = ballot?.country_code || input.countryCode;
    if (!ballot) {
      db.prepare(
        `INSERT INTO ballots (
          day, device_id, ip_hash, country_code, kick_food_id, save_food_id, guess_food_id, share_code, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)`,
      ).run(
        day,
        input.deviceId,
        input.ipHash,
        country,
        input.type === "kick" ? input.foodId : null,
        input.type === "save" ? input.foodId : null,
        input.type === "guess" ? input.foodId : null,
        now,
        now,
      );
    } else {
      const kick = input.type === "kick" ? input.foodId : ballot.kick_food_id;
      const save = input.type === "save" ? input.foodId : ballot.save_food_id;
      const guess = input.type === "guess" ? input.foodId : ballot.guess_food_id;
      db.prepare(
        "UPDATE ballots SET ip_hash = ?, country_code = ?, kick_food_id = ?, save_food_id = ?, guess_food_id = ?, updated_at = ? WHERE day = ? AND device_id = ?",
      ).run(ballot.ip_hash, country, kick, save, guess, now, day, input.deviceId);
    }

    if (input.type === "kick" || input.type === "save") {
      db.prepare("INSERT INTO events (day, kind, country_code, food_id, created_at) VALUES (?, ?, ?, ?, ?)").run(
        day,
        input.type,
        country,
        input.foodId,
        now,
      );
      if (published) {
        db.prepare("INSERT INTO reasons (day, kind, country_code, food_id, text, created_at) VALUES (?, ?, ?, ?, ?, ?)").run(
          day,
          input.type,
          country,
          input.foodId,
          published,
          now,
        );
      }
      const kickId = input.type === "kick" ? input.foodId : ballot?.kick_food_id ?? null;
      const saveId = input.type === "save" ? input.foodId : ballot?.save_food_id ?? null;
      const left = num((db.prepare("SELECT COUNT(*) AS c FROM foods WHERE eliminated_day IS NULL").get() as { c: number }).c);
      const code = upsertShareCard(input.deviceId, day, kickId, saveId, left);
      db.prepare("UPDATE ballots SET share_code = ? WHERE day = ? AND device_id = ?").run(code, day, input.deviceId);
    }

    db.exec("COMMIT");
    invalidate();
    const share = one<{ share_code: string | null }>("SELECT share_code FROM ballots WHERE day = ? AND device_id = ?", day, input.deviceId);
    return { ok: true, reasonShown, shareCode: share?.share_code ?? null };
  } catch (error) {
    try {
      db.exec("ROLLBACK");
    } catch {
      /* already closed */
    }
    throw error;
  }
}

export type CardView = {
  code: string;
  day: number;
  foodsLeft: number;
  kick: FoodDTO | null;
  save: FoodDTO | null;
  text: string;
};

export function loadCard(code: string): CardView | null {
  maybeReveal();
  const row = one<{ code: string; day: number; kick_food_id: string | null; save_food_id: string | null; foods_left: number }>(
    "SELECT code, day, kick_food_id, save_food_id, foods_left FROM cards WHERE code = ?",
    code,
  );
  if (!row) return null;
  const foods = foodMap(allFoods());
  const kick = row.kick_food_id ? foods.get(row.kick_food_id) ?? null : null;
  const save = row.save_food_id ? foods.get(row.save_food_id) ?? null : null;
  return {
    code: row.code,
    day: num(row.day),
    foodsLeft: num(row.foods_left),
    kick,
    save,
    text: ballotShareText({
      kick: kick ? { name: kick.name, emoji: kick.emoji } : null,
      save: save ? { name: save.name, flag: shareFlags(save) } : null,
      day: num(row.day),
      foodsLeft: num(row.foods_left),
    }),
  };
}

export function loadReveal(day: number): RevealDTO | null {
  maybeReveal();
  const row = one<DayRow>("SELECT * FROM days WHERE day = ? AND resolved_at IS NOT NULL", day);
  if (!row) return null;
  return revealDtoFromRow(row, allFoods());
}

export function loadFood(id: string): FoodDTO | null {
  maybeReveal();
  const row = one<FoodRow>("SELECT * FROM foods WHERE id = ?", id);
  return row ? foodDto(row) : null;
}

export function rosterCount(): number {
  ensureGame();
  return num((one<{ c: number }>("SELECT COUNT(*) AS c FROM foods") ?? { c: 0 }).c);
}

export function gameClock(): { day: number; revealAt: number } {
  maybeReveal();
  const row = meta();
  return { day: row.current_day, revealAt: row.reveal_at };
}
