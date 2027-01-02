# LuauNotes

Practical Roblox Luau scripting guides and copy-paste patterns.

**Live site:** https://spryu74-a11y.github.io/

## What this is

LuauNotes is a plain static blog — HTML, CSS and a small JavaScript file, with no build step and no external dependencies. It is served directly by GitHub Pages from the `main` branch (root folder, `.nojekyll` skips Jekyll processing).

## Structure

```
index.html                              Home: latest guides, category filter, site intro
about.html                              Purpose, content principles, accuracy & verification
store.html                              Store: optional paid kits (Gumroad links)
robux-calculator.html                   Free tool: Roblox Fee & DevEx Calculator (no external store links)
robux-calculator.js                     Calculator math and UI logic (no dependencies)
contact.html                            Error reports and topic requests (email only)
privacy.html                            Privacy policy (including future Google AdSense/cookie notice)
style.css                               Shared styles (responsive, system fonts, code blocks)
script.js                               Mobile nav, code Copy buttons, category filter
assets/starter-pack-cover.png           Cover image for the Roblox Starter Systems Pack ($5)
assets/shop-kit-cover.png               Cover image for the Roblox Shop, Inventory & Tool Save Kit ($7)
assets/movement-kit-cover.png           Cover image for the Roblox Movement & Dash Parkour Kit ($9)
assets/obby-kit-cover.png               Cover image for the Roblox Pro Obby, Checkpoint & Monetization Kit ($11)
favicon.svg                             Site icon
robots.txt                              Allow all + sitemap URL
sitemap.xml                             All public URLs (lastmod 2027-01-02)
rss.xml                                 RSS 2.0 feed (initial three guides)
.nojekyll                               Skip Jekyll build
posts/proximityprompt-guide.html        Roblox ProximityPrompt Tutorial
posts/tweenservice-door-elevator.html   Roblox TweenService Tutorial
posts/datastoreservice-save-player-data.html  Roblox DataStoreService Guide
```

## Publishing a new guide

1. Copy an existing file in `posts/` as a template (keep the `<head>` SEO tags, Article JSON-LD, header and footer).
2. Add a card to `index.html` with a matching `data-category`.
3. Add the URL to `sitemap.xml` and the article to `rss.xml`.
4. Commit and push to `main`.

## Notes

- No personal information (names, phone numbers, addresses) is published on the site.
- LuauNotes is an independent, fan-made educational resource and is not affiliated with Roblox Corporation.
