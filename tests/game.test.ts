import assert from "node:assert/strict";
import { describe, it } from "node:test";
import "./env.ts";
import { FOODS } from "../lib/foods.ts";
import {
  buildState,
  castVote,
  debugSetDeviceCreatedAt,
  issueDevice,
  loadCard,
  nextRevealAt,
  revealNow,
  rosterCount,
} from "../lib/game.ts";
import { evaluateBallot, signBallot } from "../lib/sign.ts";

function issued(ip: string): string {
  const result = issueDevice(ip);
  assert.equal(result.ok, true);
  if (!result.ok) throw new Error(result.error);
  return result.id;
}

describe("roster and reveal clock", () => {
  it("ships a worldwide menu of iconic dishes", () => {
    assert.ok(FOODS.length >= 160 && FOODS.length <= 200, `roster is ${FOODS.length}`);
    const ids = new Set(FOODS.map((food) => food.id));
    assert.equal(ids.size, FOODS.length);
    for (const id of ["baklava", "jollof-rice", "hummus", "falafel", "pilaf-plov-polo", "tahdig", "ghormeh-sabzi", "pasta-carbonara", "pineapple-pizza", "sushi", "ramen", "tacos", "croissant", "haggis", "vegemite", "surstromming", "durian", "balut", "natto", "biryani", "poutine", "fish-and-chips", "hot-dog", "kimchi", "pho", "paella"]) {
      assert.ok(ids.has(id), id);
    }
    const baklava = FOODS.find((food) => food.id === "baklava");
    assert.ok(baklava?.origins.some((origin) => origin.code === "TR"));
    assert.ok(baklava?.origins.some((origin) => origin.code === "GR"));
    assert.equal(rosterCount(), FOODS.length);
  });

  it("aims the daily reveal at 21:00 UTC", () => {
    const sameDay = Date.UTC(2026, 5, 1, 16, 0, 0);
    assert.equal(nextRevealAt(sameDay), Date.UTC(2026, 5, 1, 21, 0, 0));
    const tooClose = Date.UTC(2026, 5, 1, 20, 59, 30);
    assert.equal(nextRevealAt(tooClose), Date.UTC(2026, 5, 2, 21, 0, 0));
    const exact = Date.UTC(2026, 5, 1, 21, 0, 0);
    assert.equal(nextRevealAt(exact), Date.UTC(2026, 5, 2, 21, 0, 0));
  });
});

describe("votes, secrecy, and reveal", { concurrency: 1 }, () => {
  const us1 = issued("us-1");
  const us2 = issued("us-2");
  const ghana = issued("gh-1");
  const iran1 = issued("ir-1");
  const iran2 = issued("ir-2");
  const sweden = issued("se-1");
  const italy = issued("it-1");

  it("keeps per-food totals off the public state and lets saves defend a dish", () => {
    const roast = castVote({
      deviceId: us1,
      ipHash: "us-1",
      countryCode: "US",
      type: "kick",
      foodId: "pineapple-pizza",
      reason: "sweet, loud, and wrong on a pizza",
    });
    assert.equal(roast.ok, true);
    if (roast.ok) assert.equal(roast.reasonShown, true);

    assert.equal(castVote({ deviceId: us1, ipHash: "us-1", countryCode: "US", type: "kick", foodId: "haggis" }).ok, false);

    const slur = castVote({
      deviceId: sweden,
      ipHash: "se-1",
      countryCode: "SE",
      type: "kick",
      foodId: "haggis",
      reason: "they smell",
    });
    assert.equal(slur.ok, true);
    if (slur.ok) assert.equal(slur.reasonShown, false);

    assert.equal(castVote({ deviceId: us1, ipHash: "us-1", countryCode: "US", type: "save", foodId: "pineapple-pizza" }).error, "same_food");
    assert.equal(castVote({ deviceId: us1, ipHash: "us-1", countryCode: "US", type: "save", foodId: "tahdig" }).ok, true);
    assert.equal(castVote({ deviceId: us1, ipHash: "us-1", countryCode: "US", type: "guess", foodId: "pineapple-pizza" }).ok, true);
    assert.equal(castVote({ deviceId: us2, ipHash: "us-2", countryCode: "US", type: "kick", foodId: "pineapple-pizza" }).ok, true);
    assert.equal(castVote({ deviceId: us2, ipHash: "us-2", countryCode: "US", type: "save", foodId: "tahdig" }).ok, true);
    assert.equal(castVote({ deviceId: us2, ipHash: "us-2", countryCode: "US", type: "guess", foodId: "haggis" }).ok, true);
    assert.equal(castVote({ deviceId: ghana, ipHash: "gh-1", countryCode: "GH", type: "kick", foodId: "tahdig" }).ok, true);
    assert.equal(castVote({ deviceId: ghana, ipHash: "gh-1", countryCode: "GH", type: "save", foodId: "jollof-rice" }).ok, true);
    assert.equal(castVote({ deviceId: iran1, ipHash: "ir-1", countryCode: "IR", type: "save", foodId: "tahdig" }).ok, true);
    assert.equal(castVote({ deviceId: iran2, ipHash: "ir-2", countryCode: "IR", type: "save", foodId: "tahdig" }).ok, true);

    const state = buildState({ deviceId: us1, countryCode: "US" });
    assert.equal(state.day, 1);
    assert.equal(state.foodsLeft, FOODS.length);
    assert.equal(state.graveyard.length, 0);
    assert.equal(state.you.kickId, "pineapple-pizza");
    assert.equal(state.you.saveId, "tahdig");
    assert.equal(state.you.guessId, "pineapple-pizza");
    assert.equal(state.you.streak, 0);
    assert.ok(state.totalSecretVotes >= 8);
    assert.equal(JSON.stringify(state.menu).includes('"kicks"'), false);
    assert.equal(JSON.stringify(state.feed).includes("pineapple-pizza") || state.feed.some((item) => item.foodId === "pineapple-pizza"), true);
    assert.equal(state.feed.some((item) => item.kind === "kick" && item.foodId === "pineapple-pizza" && item.countryCode === "US"), true);
    assert.equal(state.reasons.some((reason) => reason.text.includes("wrong on a pizza")), true);
    assert.equal(state.reasons.some((reason) => reason.text.includes("smell")), false);
    assert.equal(state.mostAggressive?.code, "US");
    assert.equal(state.mostLoyal?.code, "IR");
    assert.ok(state.rivalries.some((rivalry) => rivalry.foodId === "pineapple-pizza" && rivalry.hot));
    assert.ok(state.ballot);

    const card = loadCard(state.you.shareCode || "");
    assert.ok(card);
    assert.match(card?.text || "", /Pineapple Pizza/);
    assert.match(card?.text || "", /Tahdig/);
    assert.match(card?.text || "", /via @0xKaveh/);
  });

  it("reveals the highest net kick, then keeps a correct-guess streak", () => {
    const reveal = revealNow();
    assert.equal(reveal.spared, false);
    assert.equal(reveal.food?.id, "pineapple-pizza");
    assert.equal(reveal.eliminatedKicks, 2);
    assert.ok(reveal.topKicks[0]?.count >= 2);
    assert.equal(reveal.mostSaved?.food.id, "tahdig");
    assert.equal(reveal.percentCorrect, 50);

    const after = buildState({ deviceId: us1, countryCode: "US" });
    assert.equal(after.day, 2);
    assert.equal(after.foodsLeft, FOODS.length - 1);
    assert.equal(after.graveyard[0]?.id, "pineapple-pizza");
    assert.equal(after.graveyard[0]?.eliminatedDay, 1);
    assert.equal(after.you.streak, 1);
    assert.equal(after.you.lastGuessCorrect, true);
    assert.equal(after.menu.some((food) => food.id === "pineapple-pizza"), false);
    assert.equal(castVote({ deviceId: italy, ipHash: "it-1", countryCode: "IT", type: "kick", foodId: "pineapple-pizza" }).error, "eliminated");

    assert.equal(castVote({ deviceId: us1, ipHash: "us-1", countryCode: "US", type: "kick", foodId: "jollof-rice" }).ok, true);
    assert.equal(castVote({ deviceId: us1, ipHash: "us-1", countryCode: "US", type: "guess", foodId: "jollof-rice" }).ok, true);
    const second = revealNow();
    assert.equal(second.food?.id, "jollof-rice");
    assert.equal(buildState({ deviceId: us1 }).you.streak, 2);

    const spared = revealNow();
    assert.equal(spared.spared, true);
    assert.equal(spared.food, null);
    assert.equal(buildState({ deviceId: us1 }).you.streak, 2);

    assert.equal(castVote({ deviceId: us1, ipHash: "us-1", countryCode: "US", type: "kick", foodId: "baklava" }).ok, true);
    assert.equal(castVote({ deviceId: us1, ipHash: "us-1", countryCode: "US", type: "guess", foodId: "tahdig" }).ok, true);
    const missed = revealNow();
    assert.equal(missed.food?.id, "baklava");
    assert.equal(buildState({ deviceId: us1 }).you.streak, 0);
    assert.equal(buildState({ deviceId: us2 }).you.streak, 0);
  });

  it("caps devices per network", () => {
    for (let i = 0; i < 8; i += 1) {
      const result = issueDevice("shared-cafe");
      assert.equal(result.ok, true);
    }
    const blocked = issueDevice("shared-cafe");
    assert.equal(blocked.ok, false);
    if (!blocked.ok) assert.equal(blocked.error, "ip_cap");
  });
});

describe("ballot warmup", () => {
  it("makes a brand new device wait and lets a returning device vote", () => {
    const now = Date.UTC(2026, 5, 1, 12, 0, 0);
    const token = signBallot("device", 3, now);
    const young = evaluateBallot({ token, deviceId: "device", day: 3, deviceCreatedAt: now, now });
    assert.equal(young.ok, false);
    if (!young.ok) assert.equal(young.error, "warm_up");
    const returning = evaluateBallot({
      token,
      deviceId: "device",
      day: 3,
      deviceCreatedAt: now - 10 * 60 * 1000,
      now,
    });
    assert.equal(returning.ok, true);
    const staleDay = evaluateBallot({
      token,
      deviceId: "device",
      day: 4,
      deviceCreatedAt: now - 10 * 60 * 1000,
      now,
    });
    assert.equal(staleDay.ok, false);
    if (!staleDay.ok) assert.equal(staleDay.error, "closed");
  });

  it("keeps the warmup ballot stable across refreshes", () => {
    const id = issued("stable-ballot");
    const first = buildState({ deviceId: id });
    const second = buildState({ deviceId: id });
    assert.ok(first.ballot);
    assert.equal(first.ballot, second.ballot);
    const check = evaluateBallot({
      token: first.ballot,
      deviceId: id,
      day: first.day,
      deviceCreatedAt: Date.now(),
    });
    assert.equal(check.ok, false);
    if (!check.ok) assert.equal(check.error, "warm_up");
  });

  it("can age a device for the http warmup rule", () => {
    const id = issued("age-ip");
    debugSetDeviceCreatedAt(id, Date.now() - 60_000);
    const deviceState = buildState({ deviceId: id });
    assert.equal(deviceState.you.registered, true);
  });
});
