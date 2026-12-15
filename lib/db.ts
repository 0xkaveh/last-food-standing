import { mkdirSync } from "fs";
import path from "path";
import { DatabaseSync } from "node:sqlite";
import { dataDir } from "./config";
import { FOODS } from "./foods";

type Store = {
  db: DatabaseSync;
  ready: boolean;
};

const globalStore = globalThis as { lfsStore?: Store };

function open(): DatabaseSync {
  mkdirSync(dataDir(), { recursive: true });
  const db = new DatabaseSync(path.join(dataDir(), "lfs.sqlite"));
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 4000;
    PRAGMA synchronous = NORMAL;
  `);
  db.exec(`
    CREATE TABLE IF NOT EXISTS meta (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      current_day INTEGER NOT NULL,
      reveal_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS days (
      day INTEGER PRIMARY KEY,
      started_at INTEGER NOT NULL,
      reveal_at INTEGER NOT NULL,
      resolved_at INTEGER,
      eliminated_food_id TEXT,
      foods_left INTEGER,
      eliminated_kicks INTEGER,
      eliminated_saves INTEGER,
      total_kicks INTEGER,
      total_saves INTEGER,
      total_guesses INTEGER,
      correct_guesses INTEGER,
      spared INTEGER NOT NULL DEFAULT 0,
      top_kicks_json TEXT,
      most_saved_json TEXT
    );
    CREATE TABLE IF NOT EXISTS foods (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      emoji TEXT NOT NULL,
      region TEXT NOT NULL,
      tagline TEXT NOT NULL,
      contested INTEGER NOT NULL,
      origins_json TEXT NOT NULL,
      eliminated_day INTEGER
    );
    CREATE TABLE IF NOT EXISTS devices (
      id TEXT PRIMARY KEY,
      created_at INTEGER NOT NULL,
      ip_hash TEXT NOT NULL,
      last_seen INTEGER NOT NULL,
      streak INTEGER NOT NULL DEFAULT 0,
      last_resolved_day INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS ip_devices (
      day INTEGER NOT NULL,
      ip_hash TEXT NOT NULL,
      device_id TEXT NOT NULL,
      PRIMARY KEY (day, ip_hash, device_id)
    );
    CREATE TABLE IF NOT EXISTS ballots (
      day INTEGER NOT NULL,
      device_id TEXT NOT NULL,
      ip_hash TEXT NOT NULL,
      country_code TEXT,
      kick_food_id TEXT,
      save_food_id TEXT,
      guess_food_id TEXT,
      share_code TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (day, device_id)
    );
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      day INTEGER NOT NULL,
      kind TEXT NOT NULL,
      country_code TEXT,
      food_id TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS reasons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      day INTEGER NOT NULL,
      kind TEXT NOT NULL,
      country_code TEXT,
      food_id TEXT NOT NULL,
      text TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS cards (
      code TEXT PRIMARY KEY,
      day INTEGER NOT NULL,
      device_id TEXT NOT NULL,
      kick_food_id TEXT,
      save_food_id TEXT,
      foods_left INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS rate_hits (
      ip_hash TEXT NOT NULL,
      bucket INTEGER NOT NULL,
      hits INTEGER NOT NULL,
      PRIMARY KEY (ip_hash, bucket)
    );
    CREATE INDEX IF NOT EXISTS idx_events_day ON events(day, id);
    CREATE INDEX IF NOT EXISTS idx_reasons_day ON reasons(day, id);
    CREATE INDEX IF NOT EXISTS idx_ballots_day ON ballots(day);
    CREATE INDEX IF NOT EXISTS idx_devices_seen ON devices(last_seen);
    CREATE INDEX IF NOT EXISTS idx_cards_device ON cards(device_id, day);
  `);
  return db;
}

function seed(db: DatabaseSync) {
  const upsert = db.prepare(`
    INSERT INTO foods (id, name, emoji, region, tagline, contested, origins_json, eliminated_day)
    VALUES (?, ?, ?, ?, ?, ?, ?, NULL)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      emoji = excluded.emoji,
      region = excluded.region,
      tagline = excluded.tagline,
      contested = excluded.contested,
      origins_json = excluded.origins_json
  `);
  for (const food of FOODS) {
    upsert.run(
      food.id,
      food.name,
      food.emoji,
      food.region,
      food.tagline,
      food.contested ? 1 : 0,
      JSON.stringify(food.origins),
    );
  }
}

export function getDb(): DatabaseSync {
  if (!globalStore.lfsStore) {
    globalStore.lfsStore = { db: open(), ready: false };
  }
  if (!globalStore.lfsStore.ready) {
    seed(globalStore.lfsStore.db);
    globalStore.lfsStore.ready = true;
  }
  return globalStore.lfsStore.db;
}

export function num(value: unknown): number {
  if (typeof value === "bigint") return Number(value);
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.trim()) return Number(value);
  return 0;
}
