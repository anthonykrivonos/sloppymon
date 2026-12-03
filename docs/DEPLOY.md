# Deploying SloppyMon

There is one build and one working copy: this repository.

- **Public:** https://sloppymon.com (www redirects to it). Vercel project `sloppymon`, team Paraworks.
  Deploy with `bun run deploy` — it runs the tests and build, then `vercel deploy --prod`. Vercel
  builds with `bun install --frozen-lockfile && bun tools/build.js` and serves `dist/` (`vercel.json`).
- **Share images:** `bun run deploy` first draws any share image that is stale (`bun tools/og.js`,
  about ten seconds, needs no browser to be installed). Commit what it drew: `public/og`,
  `public/img`, `public/icons`, `src/site/share-images.json`. See docs/SEO.md.
- **Analytics:** Vercel Web Analytics must be enabled once for the project in the dashboard
  (Analytics, Enable), before a deploy. See docs/SEO.md.
- **DNS:** the domain is registered at Squarespace and keeps Squarespace nameservers. Custom records:
  `A @ 216.150.1.1`, `A @ 216.150.16.1`, `CNAME www 854bb0cb7bc8ac56.vercel-dns-016.com`.
- **Wi-Fi:** `http://192.168.1.44:4178/` serves the same build on the local network. Saves are per
  address, so a save made on Wi-Fi does not appear on sloppymon.com.
- There is no Git remote yet, so pushes do not deploy by themselves.
