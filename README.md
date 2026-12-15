# Last Food Standing

The world votes one food off the menu every day, until one remains. No accounts. One kick, one save, and one guess per device per day. Vote counts stay secret until the reveal.

Made by [Kaveh](https://x.com/0xKaveh) ([@0xKaveh](https://x.com/0xKaveh)).

## Play locally

```bash
cp .env.example .env.local
# fill COOKIE_SECRET, IP_SALT, and ADMIN_SECRET
npm install
npm run dev
```

Open http://localhost:3000.

`npm test` runs the moderation and game-rule tests. `npm run demo` loads a day of sample votes into `data/lfs.sqlite` when that database has no ballots yet. `npm run reveal` resolves the current day immediately, the same action as the kitchen.

## Reveal

The public reveal is **21:00 UTC** every day (`REVEAL_HOUR_UTC`). That is early evening in Europe and Africa and afternoon in the Americas, so one shared appointment covers the busiest overlap.

To test a reveal without waiting, set `ADMIN_SECRET` and open the unlisted `/kitchen` page, or:

```bash
curl -X POST http://localhost:3000/api/admin/reveal \
  -H "Authorization: Bearer $ADMIN_SECRET"
```

There is no public skip button. If `ADMIN_SECRET` is unset, the route responds 404. Failed attempts are rate limited.

## What stays secret

Until the reveal, the menu does not show how many kicks or saves a dish has. The live feed, the running vote total, and the country war board are public. Rally links say a dish is in danger without quoting today's kick count, so a guess is still a guess.

## Country

The live feed says "someone from Italy", using a country code from a CDN country header or a local IP lookup. Addresses are hashed and never shown. On localhost there is no country unless `ALLOW_PREVIEW_COUNTRY=1`, which turns on the local preview control and `POST /api/dev/country`. Leave that off in production.

## Roasts

A vote can include an 80-character reason. Insulting the food is the point. Slurs, threats, links, and insults about people are not shown. The vote still counts. If a line is ambiguous, it stays off the public feed.

## Notes for a real deploy

- Set `NEXT_PUBLIC_BASE_URL` to the public origin so share cards and Open Graph URLs match the host.
- Set `TRUST_PROXY=1` only behind a proxy you trust. Country and rate limits use `cf-connecting-ip`, then `x-real-ip` / `x-forwarded-for` when the proxy is trusted.
- Votes live in one SQLite file (`data/lfs.sqlite`). That is the right shape for a single server. More than one app process needs a shared database before you scale out.
- Share images are cached on disk under `data/og-cache`.

Fonts in `fonts/` are Bebas Neue, Fraunces, and Outfit, used under the SIL Open Font License. See `fonts/OFL.txt`.
