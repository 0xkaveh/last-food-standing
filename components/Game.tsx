"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { Mark } from "./Mark";
import { useEffect, useMemo, useRef, useState } from "react";
import { claimedLine, formatCount, formatRemain } from "@/lib/format";
import { CREATOR, REASON_MAX } from "@/lib/public";
import { ballotShareText, rallyShareText, revealShareText, xIntent } from "@/lib/share-text";
import type { FoodDTO, GameState } from "@/lib/types";

const REGIONS = ["All", "Disputed", "Middle East", "Africa", "Europe", "South Asia", "East Asia", "Southeast Asia", "Americas", "Oceania", "Caucasus & Central Asia", "Drinks"];
const TABS = [
  ["menu", "Menu"],
  ["wars", "Wars"],
  ["graves", "Graves"],
  ["roasts", "Roasts"],
  ["live", "Live"],
] as const;

type Tab = (typeof TABS)[number][0];
type Sheet = { kind: "kick" | "save" | "guess"; foodId: string };

const WorldMap = dynamic(() => import("./WorldMap").then((mod) => mod.WorldMap), {
  loading: () => <div className="map-loading">Unfolding the map…</div>,
});

const ERRORS: Record<string, string> = {
  already_cast: "You already used that vote today.",
  same_food: "You can't save the dish you're kicking out.",
  eliminated: "That dish already left the menu.",
  closed: "The reveal just landed. Your next vote counts for the new day.",
  too_long: "Keep the roast under 80 characters.",
  bad_food: "That dish isn't on the menu.",
  bad_ballot: "The kitchen lost your ticket. One more try.",
  warm_up: "The pan is still heating.",
  rate: "Slow down a second.",
  ip_cap: "This network has used today's votes.",
  busy: "The kitchen is slammed. Try again in a minute.",
  bad_device: "We couldn't find your ticket. Refresh and try again.",
  bad_client: "That didn't look like a real vote.",
};

function deviceHeaders(): HeadersInit {
  const token = window.localStorage.getItem("lfs-device");
  return token ? { "x-lfs-device": token } : {};
}

function ago(at: number, now: number): string {
  const seconds = Math.max(0, Math.round((now - at) / 1000));
  if (seconds < 8) return "just now";
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  return `${Math.floor(seconds / 3600)}h`;
}

function foodById(state: GameState, id: string | null): FoodDTO | null {
  if (!id) return null;
  return state.menu.find((food) => food.id === id) || state.graveyard.find((food) => food.id === id) || null;
}

type Poster = { kicker: string; title: string; text: string; image: string; href: string };

export function Game({
  initial,
  rallyId,
  origin,
  poster,
}: {
  initial: GameState;
  rallyId?: string;
  origin: string;
  poster?: Poster;
}) {
  const [state, setState] = useState(initial);
  const [tab, setTab] = useState<Tab>(rallyId ? "menu" : "menu");
  const [query, setQuery] = useState("");
  const [region, setRegion] = useState(rallyId ? "All" : "All");
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [reason, setReason] = useState("");
  const [hp, setHp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [reasonShown, setReasonShown] = useState(true);
  const [revealOpen, setRevealOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState(initial.serverNow);
  const stateRef = useRef(initial);
  const skewRef = useRef(0);
  const seenDay = useRef(initial.day);
  const rallyOpened = useRef(false);

  function apply(next: GameState) {
    if (next.deviceToken) window.localStorage.setItem("lfs-device", next.deviceToken);
    stateRef.current = next;
    setState(next);
  }

  async function refresh(): Promise<GameState | null> {
    const response = await fetch("/api/state", { cache: "no-store", credentials: "same-origin", headers: deviceHeaders() });
    if (!response.ok) return null;
    const data = (await response.json()) as GameState;
    apply(data);
    return data;
  }

  useEffect(() => {
    skewRef.current = state.serverNow - Date.now();
  }, [state.serverNow]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now() + skewRef.current), 250);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    let stop = false;
    let timer = 0;
    const loop = async () => {
      if (!stop && !document.hidden) {
        try {
          await refresh();
        } catch {
          /* the next tick will try again */
        }
      }
      const remain = stateRef.current.revealAt - Date.now();
      timer = window.setTimeout(loop, remain < 70_000 ? 1000 : 2500);
    };
    timer = window.setTimeout(loop, 400);
    return () => {
      stop = true;
      window.clearTimeout(timer);
    };
    // refresh closes over the latest ballot through stateRef; restarting this loop would stack polls.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (state.day > seenDay.current && state.lastReveal) setRevealOpen(true);
    seenDay.current = state.day;
  }, [state.day, state.lastReveal]);

  useEffect(() => {
    if (!rallyId || rallyOpened.current) return;
    const food = foodById(state, rallyId);
    if (!food?.alive || state.you.saveId) return;
    rallyOpened.current = true;
    setSheet({ kind: "save", foodId: food.id });
    setReason("");
    setError(null);
  }, [rallyId, state]);

  useEffect(() => {
    document.body.classList.toggle("lock", Boolean(sheet || shareOpen || revealOpen));
    return () => document.body.classList.remove("lock");
  }, [sheet, shareOpen, revealOpen]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setSheet(null);
      setShareOpen(false);
      setRevealOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const remain = Math.max(0, state.revealAt - now);
  const atlasFoods = useMemo(() => [...state.menu, ...state.graveyard], [state.menu, state.graveyard]);
  const rallyFood = rallyId ? foodById(state, rallyId) : null;
  const sheetFood = sheet ? foodById(state, sheet.foodId) : null;
  const kick = foodById(state, state.you.kickId);
  const save = foodById(state, state.you.saveId);
  const guess = foodById(state, state.you.guessId);
  const maxAlive = state.countries[0]?.alive || 1;

  const menu = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.menu.filter((food) => {
      if (region === "Disputed" && !food.contested) return false;
      if (region !== "All" && region !== "Disputed" && food.region !== region) return false;
      if (!q) return true;
      return (
        food.name.toLowerCase().includes(q) ||
        food.tagline.toLowerCase().includes(q) ||
        food.origins.some((origin) => origin.name.toLowerCase().includes(q))
      );
    });
  }, [query, region, state.menu]);

  function openSheet(next: Sheet) {
    setSheet(next);
    setReason("");
    setError(null);
    setHp("");
  }

  async function submit() {
    if (!sheet || pending) return;
    setPending(true);
    setError(null);
    const send = async (attempt: number) => {
      const response = await fetch("/api/vote", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", ...deviceHeaders() },
        body: JSON.stringify({
          type: sheet.kind,
          foodId: sheet.foodId,
          reason: sheet.kind === "guess" ? undefined : reason,
          ballot: stateRef.current.ballot,
          website: hp,
        }),
      });
      const data = (await response.json()) as { ok?: boolean; error?: string; retryAfterMs?: number; reasonShown?: boolean; state?: GameState };
      if (data.error === "warm_up" && attempt < 4) {
        await new Promise((resolve) => setTimeout(resolve, Math.max(250, (data.retryAfterMs || 800) + 80)));
        await refresh();
        return send(attempt + 1);
      }
      if (!response.ok || !data.ok || !data.state) {
        setError(ERRORS[data.error || ""] || "That vote didn't land.");
        if (data.error === "closed" || data.error === "bad_ballot") await refresh();
        return;
      }
      apply(data.state);
      setSheet(null);
      setReason("");
      if (sheet.kind !== "guess" && data.state.you.shareCode) {
        setReasonShown(data.reasonShown !== false);
        setShareOpen(true);
        setCopied(false);
      }
    };
    try {
      await send(0);
    } catch {
      setError("The kitchen didn't answer. Try again.");
    } finally {
      setPending(false);
    }
  }

  async function setPreview(code: string) {
    await fetch("/api/dev/country", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    await refresh();
  }

  const shareText = ballotShareText({
    kick: kick ? { name: kick.name, emoji: kick.emoji } : null,
    save: save ? { name: save.name, flag: save.origins.map((origin) => origin.flag).join("") } : null,
    day: state.day,
    foodsLeft: state.foodsLeft,
  });
  const shareUrl = state.you.shareCode ? `/c/${state.you.shareCode}` : "/";
  const rivalries = state.rivalries.length ? state.rivalries : [];

  return (
    <div className="page">
      <header className="topbar">
        <h1 className="brand line">
          <Mark />
          <span className="brand-words">
            LAST <span>FOOD</span> STANDING
          </span>
          <small>One dish leaves the menu tonight. The world decides which.</small>
        </h1>
        <div className="online" data-testid="online">
          <i className="dot" aria-hidden />
          {formatCount(state.online)} online
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <p className="kicker">Day {state.day}</p>
          <h2>Kick one. Save one. Guess who goes.</h2>
        </div>
        <div className="map-stage" data-testid="world-map">
          <WorldMap foods={atlasFoods} you={state.you} homeCode={state.you.countryCode} onOpen={openSheet} />
          <div className="map-clock" role="timer" aria-label={`${formatRemain(remain)} until the reveal`} data-testid="countdown">
            <b>{formatRemain(remain)}</b>
            <span>until {String(state.revealHourUtc).padStart(2, "0")}:00 UTC</span>
          </div>
        </div>
        <p className="lede">
          Every player gets one kick and one save. Saves subtract, so a country can defend its plate. Vote counts stay secret until the reveal.
        </p>
        <div className="stats">
          <span className="stat" data-testid="foods-left">
            <strong>{formatCount(state.foodsLeft)}</strong> foods left
          </span>
          <span className="stat">
            <strong>{formatCount(state.totalSecretVotes)}</strong> secret votes today
          </span>
          <span className="stat">
            <strong>{state.you.streak}</strong> day streak
          </span>
        </div>
      </section>

      {rivalries.length > 0 && (
        <div className="marquee-wrap" aria-label="Rivalries">
          <div className="marquee">
            {[...rivalries, ...rivalries].map((rivalry, index) => (
              <span key={`${rivalry.foodId}-${index}`}>
                {rivalry.emoji} {rivalry.text}
              </span>
            ))}
          </div>
        </div>
      )}

      <section className="picks" aria-label="Your picks today">
        <Pick label="Kick out" value={kick ? `${kick.emoji} ${kick.name}` : "Not yet"} />
        <Pick label="Save" value={save ? `${save.emoji} ${save.name}` : "Not yet"} />
        <Pick label="Guess" value={guess ? `${guess.emoji} ${guess.name}` : "Not yet"} />
      </section>

      {state.you.countryName && (
        <p className="utc-note" style={{ marginTop: "0.7rem" }}>
          Voting from {state.you.flag} {state.you.countryName}. Only the country is kept, never an address.
        </p>
      )}
      {!state.you.countryName && state.you.registered && <p className="utc-note" style={{ marginTop: "0.7rem" }}>Voting from somewhere this connection wouldn&apos;t name.</p>}
      {state.blocked && <p className="banner">{ERRORS[state.blocked]}</p>}

      {rallyFood && (
        <section className="banner" data-testid="rally">
          <p className="kicker">{rallyFood.alive ? "In danger" : "Already gone"}</p>
          <h2 style={{ margin: 0, fontFamily: "var(--font-fraunces), Georgia, serif" }}>
            {rallyFood.origins.map((origin) => origin.flag).join("")} {rallyFood.emoji} {rallyFood.name}
            {rallyFood.alive ? " is in danger." : ` left on day ${rallyFood.eliminatedDay}.`}
          </h2>
          <p className="lede">{rallyFood.alive ? "Save it before tonight's reveal." : "The menu moved on. Defend someone still standing."}</p>
          {rallyFood.alive && (
            <div className="row-actions">
              <a
                className="btn x"
                href={xIntent(
                  rallyShareText({
                    name: rallyFood.name,
                    flags: rallyFood.origins.map((item) => item.flag).join(""),
                    day: state.day,
                    foodsLeft: state.foodsLeft,
                  }),
                  absolute(`/f/${rallyFood.id}`, origin),
                )}
                target="_blank"
                rel="noreferrer"
              >
                Rally on X
              </a>
            </div>
          )}
        </section>
      )}

      {poster && (
        <section className="banner" data-testid="poster">
          <p className="kicker">{poster.kicker}</p>
          <h2 style={{ margin: 0, fontFamily: "var(--font-fraunces), Georgia, serif" }}>{poster.title}</h2>
          {/* Generated share art, already a cached PNG. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="share-shot" alt={poster.text} src={poster.image} />
          <p>{poster.text}</p>
          <div className="row-actions">
            <a className="btn x" href={poster.href} target="_blank" rel="noreferrer">
              Share on X
            </a>
          </div>
        </section>
      )}

      {state.lastReveal && (
        <section className="recap" data-testid="reveal-recap">
          <p className="kicker">Day {state.lastReveal.day} reveal</p>
          {state.lastReveal.spared || !state.lastReveal.food ? (
            <h3>Nobody left. The world couldn&apos;t settle it.</h3>
          ) : (
            <h3>
              {state.lastReveal.food.emoji} {state.lastReveal.food.name} is off the menu.
            </h3>
          )}
          <p className="muted">
            {formatCount(state.lastReveal.totalKicks + state.lastReveal.totalSaves)} votes
            {state.lastReveal.percentCorrect != null ? ` · ${state.lastReveal.percentCorrect}% guessed right` : ""}
            {state.you.guessedLastReveal
              ? state.you.lastGuessCorrect
                ? " · You called it."
                : " · Your guess missed."
              : " · You didn't guess."}
          </p>
          <div className="row-actions">
            <button className="btn light" type="button" onClick={() => setRevealOpen(true)} data-testid="watch-reveal">
              Watch the reveal
            </button>
            {state.lastReveal.food && (
              <a className="btn x" href={dayIntent(state.lastReveal, origin)} target="_blank" rel="noreferrer">
                Share the reveal
              </a>
            )}
          </div>
        </section>
      )}

      <div className="layout">
        <main>
          <div className="toolbar">
            <div className="tabs" role="tablist" aria-label="Game sections">
              {TABS.map(([id, label]) => (
                <button key={id} className="tab" type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>
                  {label}
                </button>
              ))}
            </div>
            {tab === "menu" && (
              <>
                <input className="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search the menu" aria-label="Search foods" autoComplete="off" suppressHydrationWarning />
                <div className="chips">
                  {REGIONS.map((item) => (
                    <button key={item} className="chip" type="button" aria-pressed={region === item} onClick={() => setRegion(item)}>
                      {item}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          {tab === "menu" && (
            <div className="grid" data-testid="menu">
              {menu.map((food) => (
                <FoodCard key={food.id} food={food} you={state.you} onOpen={openSheet} />
              ))}
            </div>
          )}
          {tab === "wars" && <WarBoard state={state} maxAlive={maxAlive} />}
          {tab === "graves" && <Graveyard state={state} />}
          {tab === "roasts" && <Roasts state={state} now={now} />}
          {tab === "live" && <LiveFeed state={state} now={now} />}
        </main>
        <aside className="rail">
          <div className="rail-card" style={{ padding: "0.85rem" }}>
            <h3>Live votes</h3>
            <LiveFeed state={state} now={now} compact />
          </div>
          <div className="rail-card" style={{ padding: "0.85rem" }} data-testid="war-board">
            <h3>Country war</h3>
            <WarHighlights state={state} />
          </div>
        </aside>
      </div>

      <nav className="tabbar" aria-label="Sections" role="tablist">
        {TABS.map(([id, label]) => (
          <button key={id} className="tab" type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </nav>

      <footer className="footer">
        <p>
          Made by <a href={CREATOR.profileUrl}>@{CREATOR.handle}</a>
        </p>
        <a className="btn follow" href={CREATOR.followUrl} target="_blank" rel="noreferrer">
          Follow on X
        </a>
      </footer>

      {state.previewEnabled && (
        <details className="preview">
          <summary>Local country preview</summary>
          <label>
            Pretend this browser is in{" "}
            <select value={state.you.countryCode || ""} onChange={(event) => setPreview(event.target.value)} aria-label="Preview country">
              <option value="">Unknown</option>
              {state.previewCountries.filter((country) => /^[A-Z]{2}$/.test(country.code)).map((country) => (
                <option key={country.code} value={country.code}>
                  {country.flag} {country.name}
                </option>
              ))}
            </select>
          </label>
        </details>
      )}

      {sheet && sheetFood && (
        <div className="backdrop" onClick={() => setSheet(null)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" onClick={(event) => event.stopPropagation()} data-testid="vote-sheet">
            <p className="kicker">{sheet.kind === "kick" ? "Kick out" : sheet.kind === "save" ? "Save" : "Guess"}</p>
            <div className="food-emoji" aria-hidden>
              {sheetFood.emoji}
            </div>
            <h3 id="sheet-title">
              {sheet.kind === "kick" && `Kick out ${sheetFood.name}?`}
              {sheet.kind === "save" && `Save ${sheetFood.name}?`}
              {sheet.kind === "guess" && `Guess ${sheetFood.name} goes tonight?`}
            </h3>
            <p>
              {sheetFood.origins.map((origin) => origin.flag).join(" ")} {claimedLine(sheetFood.origins.map((origin) => origin.name))}
            </p>
            <p className="rules">{sheetFood.tagline}</p>
            {sheet.kind !== "guess" && (
              <>
                <label htmlFor="roast">Optional roast, 80 characters. Insult the dish, not the people.</label>
                <textarea id="roast" maxLength={REASON_MAX} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Too sweet, too proud, or just wrong." data-testid="reason" />
                <div className="count">
                  {[...reason].length}/{REASON_MAX}
                </div>
                <p className="rules">Slurs, threats, links, and insults about people are binned. The vote still counts.</p>
              </>
            )}
            <input className="hp" tabIndex={-1} autoComplete="off" value={hp} onChange={(event) => setHp(event.target.value)} aria-hidden />
            {error && <p className="error">{error}</p>}
            <div className="row-actions">
              <button className={`btn ${sheet.kind === "save" ? "save" : "kick"}`} type="button" disabled={pending || !state.ballot} onClick={submit} data-testid="vote-submit">
                {pending ? "Sending…" : !state.ballot ? "Getting your ticket…" : sheet.kind === "kick" ? "Kick it out" : sheet.kind === "save" ? "Save it" : "Lock the guess"}
              </button>
              <button className="btn ghost" type="button" onClick={() => setSheet(null)}>
                Not now
              </button>
            </div>
          </div>
        </div>
      )}

      {shareOpen && state.you.shareCode && (
        <div className="backdrop" onClick={() => setShareOpen(false)}>
          <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="share-title" onClick={(event) => event.stopPropagation()} data-testid="share-modal">
            <p className="kicker">Your ballot</p>
            <h3 id="share-title">Tell your group chat.</h3>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="share-shot" alt={shareText} src={`/api/og/card/${state.you.shareCode}?v=${state.you.kickId || "x"}-${state.you.saveId || "x"}`} />
            <p>{shareText}</p>
            {!reasonShown && <p className="rules">Your vote counted. The roast stayed in the kitchen.</p>}
            <div className="row-actions">
              <a className="btn x" data-testid="share-x" href={xIntent(shareText, absolute(shareUrl, origin))} target="_blank" rel="noreferrer">
                Share on X
              </a>
              <button
                className="btn solid"
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(`${shareText} ${absolute(shareUrl, origin)}`);
                    setCopied(true);
                  } catch {
                    setCopied(false);
                  }
                }}
              >
                {copied ? "Copied" : "Copy link"}
              </button>
            </div>
            <p className="rules" style={{ marginTop: "0.8rem" }}>
              Made by <a href={CREATOR.profileUrl}>@{CREATOR.handle}</a>.{" "}
              <a href={CREATOR.followUrl}>Follow on X</a>
            </p>
          </div>
        </div>
      )}

      {revealOpen && state.lastReveal && <RevealShow state={state} origin={origin} onClose={() => setRevealOpen(false)} />}
    </div>
  );
}

function absolute(path: string, origin: string): string {
  return new URL(path, origin).toString();
}

function dayIntent(reveal: NonNullable<GameState["lastReveal"]>, origin: string): string {
  if (!reveal.food) return CREATOR.profileUrl;
  const flags = reveal.food.origins.map((item) => item.flag).join("");
  return xIntent(
    revealShareText({
      day: reveal.day,
      name: reveal.food.name,
      emoji: reveal.food.emoji,
      flags,
      foodsLeft: reveal.foodsLeft,
    }),
    absolute(`/day/${reveal.day}`, origin),
  );
}

function Pick({ label, value }: { label: string; value: string }) {
  return (
    <div className="pick">
      <b>{label}</b>
      <em>{value}</em>
    </div>
  );
}

function FoodCard({ food, you, onOpen }: { food: FoodDTO; you: GameState["you"]; onOpen: (sheet: Sheet) => void }) {
  const kickTaken = Boolean(you.kickId);
  const saveTaken = Boolean(you.saveId);
  const guessTaken = Boolean(you.guessId);
  return (
    <article className={`ticket${you.kickId === food.id ? " kick-mine" : ""}${you.saveId === food.id ? " save-mine" : ""}`} data-testid={`food-${food.id}`}>
      {food.contested && <div className="ribbon">Disputed</div>}
      <div className="food-emoji" aria-hidden>
        {food.emoji}
      </div>
      <h3 className="food-name">{food.name}</h3>
      <div className="flags">
        {food.origins.map((origin) => (
          <span className="flag" key={origin.code} title={origin.name}>
            {origin.flag} {origin.name}
          </span>
        ))}
      </div>
      <p className="tagline">{food.tagline}</p>
      <div className="actions">
        <button className="btn kick" type="button" disabled={kickTaken} onClick={() => onOpen({ kind: "kick", foodId: food.id })} data-testid={`kick-${food.id}`}>
          {you.kickId === food.id ? "Your kick" : "Kick"}
        </button>
        <button className="btn save" type="button" disabled={saveTaken || you.kickId === food.id} onClick={() => onOpen({ kind: "save", foodId: food.id })} data-testid={`save-${food.id}`}>
          {you.saveId === food.id ? "Saved" : "Save"}
        </button>
        <button className="btn guess" type="button" disabled={guessTaken} onClick={() => onOpen({ kind: "guess", foodId: food.id })} data-testid={`guess-${food.id}`}>
          {you.guessId === food.id ? "Your guess" : "Guess they're next"}
        </button>
      </div>
      <Link className="rules" href={`/f/${food.id}`} style={{ marginTop: "0.35rem" }}>
        Rally to save {food.name}
      </Link>
    </article>
  );
}

function LiveFeed({ state, now, compact = false }: { state: GameState; now: number; compact?: boolean }) {
  const items = compact ? state.feed.slice(0, 8) : state.feed;
  if (items.length === 0) return <p className="muted">The kitchen is quiet. Be the first to start a friendly fight.</p>;
  return (
    <div className="feed-list" data-testid="live-feed">
      {items.map((item) => (
        <div className="feed-item" key={item.id}>
          <div>
            {item.flag ? <span aria-hidden>{item.flag} </span> : null}
            someone from {item.countryName || "somewhere"} {item.kind === "kick" ? "voted to kick out" : "saved"} {item.emoji} {item.foodName}
          </div>
          <span className="rules">{ago(item.at, now)}</span>
        </div>
      ))}
    </div>
  );
}

function Roasts({ state, now }: { state: GameState; now: number }) {
  if (state.reasons.length === 0) {
    return <p className="muted">No clean roasts yet. Insult the recipe, not the people.</p>;
  }
  return (
    <div className="reason-list" data-testid="reasons">
      {state.reasons.map((reason) => (
        <article className="reason" key={reason.id}>
          <div>
            {reason.flag ? <span aria-hidden>{reason.flag} </span> : null}
            someone from {reason.countryName || "somewhere"} {reason.kind === "kick" ? "kicked" : "saved"} {reason.emoji} {reason.foodName}
          </div>
          <q>{reason.text}</q>
          <span className="rules">{ago(reason.at, now)}</span>
        </article>
      ))}
    </div>
  );
}

function Graveyard({ state }: { state: GameState }) {
  if (state.graveyard.length === 0) return <p className="muted">The graveyard is empty. Tonight changes that.</p>;
  return (
    <div className="grave-list" data-testid="graveyard">
      {state.graveyard.map((food) => (
        <article className="grave" key={food.id}>
          <div className="food-emoji" aria-hidden>
            {food.emoji}
          </div>
          <strong>
            Day {food.eliminatedDay} · {food.name}
          </strong>
          <span className="rules">{food.origins.map((origin) => `${origin.flag} ${origin.name}`).join(" · ")}</span>
        </article>
      ))}
    </div>
  );
}

function WarHighlights({ state }: { state: GameState }) {
  return (
    <div className="highlights">
      <div className="highlight hot">
        <b>Most aggressive</b>
        <div>{state.mostAggressive ? `${state.mostAggressive.flag} ${state.mostAggressive.name} · ${formatCount(state.mostAggressive.count)} kicks` : "No kicks yet."}</div>
      </div>
      <div className="highlight loyal">
        <b>Most loyal</b>
        <div>{state.mostLoyal ? `${state.mostLoyal.flag} ${state.mostLoyal.name} · ${formatCount(state.mostLoyal.count)} saves of their own food` : "No one has defended home yet."}</div>
      </div>
      {state.rivalries.slice(0, 3).map((rivalry) => (
        <div key={rivalry.foodId}>{rivalry.text}</div>
      ))}
    </div>
  );
}

function WarBoard({ state, maxAlive }: { state: GameState; maxAlive: number }) {
  return (
    <div data-testid="war-board-full">
      <WarHighlights state={state} />
      <div className="war-list" style={{ marginTop: "0.8rem" }}>
        {state.countries.slice(0, 16).map((country) => (
          <div className="war-row" key={country.code}>
            <span>
              {country.flag} {country.name}
            </span>
            <strong>
              {country.alive}/{country.total}
            </strong>
            <div className="bar" aria-hidden>
              <span style={{ width: `${Math.max(6, (country.alive / maxAlive) * 100)}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function RevealShow({ state, origin, onClose }: { state: GameState; origin: string; onClose: () => void }) {
  const reveal = state.lastReveal;
  if (!reveal) return null;
  return (
    <div className="reveal-screen" role="dialog" aria-modal="true" aria-label="Nightly reveal" data-testid="reveal-modal">
      <div className="stamp">{reveal.spared ? "SPARED" : "ELIMINATED"}</div>
      <div className="mega" aria-hidden>
        {reveal.food?.emoji || "🍽️"}
      </div>
      <h2>{reveal.spared || !reveal.food ? "Nobody leaves tonight." : reveal.food.name}</h2>
      {!reveal.spared && reveal.food && (
        <p>
          {reveal.eliminatedKicks} kicks · {reveal.eliminatedSaves} saves. Saves count against kicks.
        </p>
      )}
      {reveal.topKicks.length > 0 && (
        <div className="top5">
          <strong>Top kicked</strong>
          {reveal.topKicks.map((item, index) => (
            <div key={item.food.id}>
              <span>
                {index + 1}. {item.food.emoji} {item.food.name}
              </span>
              <span>{formatCount(item.count)}</span>
            </div>
          ))}
        </div>
      )}
      {reveal.mostSaved && (
        <p>
          Most saved: {reveal.mostSaved.food.emoji} {reveal.mostSaved.food.name} · {formatCount(reveal.mostSaved.count)}
        </p>
      )}
      <p>
        {formatCount(reveal.totalKicks + reveal.totalSaves)} votes
        {reveal.percentCorrect != null ? ` · ${reveal.percentCorrect}% guessed right` : ""}
      </p>
      {state.you.guessedLastReveal && (
        <p>{state.you.lastGuessCorrect ? `You called it. Streak: ${state.you.streak}.` : "Your guess missed. The streak resets."}</p>
      )}
      <div className="row-actions">
        {reveal.food && (
          <a className="btn x" href={dayIntent(reveal, origin)} target="_blank" rel="noreferrer">
            Share on X
          </a>
        )}
        <button className="btn light" type="button" onClick={onClose}>
          Back to the menu
        </button>
      </div>
    </div>
  );
}

