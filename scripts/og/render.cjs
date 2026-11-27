// Renders public/og.jpg (1200×630, the link preview on LinkedIn, Slack, WhatsApp…) from scripts/og/og.html.
// Run: node scripts/og/render.cjs   (uses the Playwright Chromium that's installed for the tests)
const { chromium } = require("playwright")
const path = require("path")
;(async () => {
  const b = await chromium.launch()
  const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
  await p.goto("file://" + path.join(__dirname, "og.html"))
  await p.evaluate(() => document.fonts.ready)
  await p.screenshot({ path: path.join(__dirname, "..", "..", "public", "og.jpg"), type: "jpeg", quality: 88 })
  await b.close()
})()
