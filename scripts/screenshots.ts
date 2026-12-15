/**
 * Visual check: screenshots of key pages in phone and desktop size.
 * Needs a running server (npm run build && npm start, or npm run dev).
 * Run: npx tsx scripts/screenshots.ts [baseUrl]   -> scripts/out/shots/*.png (gitignored)
 */
import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";

const BASE = process.argv[2] ?? "http://localhost:3000";
const PAGES = ["/", "/scanner", "/styleguide"];
const VIEWPORTS = [
  { name: "phone", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 900 },
];

async function main() {
  await mkdir("scripts/out/shots", { recursive: true });
  const browser = await chromium.launch();
  for (const vp of VIEWPORTS) {
    const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
    for (const path of PAGES) {
      await page.goto(BASE + path, { waitUntil: "networkidle" });
      await page.waitForTimeout(400);
      const file = `scripts/out/shots/${vp.name}${path === "/" ? "-home" : path.replace(/\//g, "-")}.png`;
      await page.screenshot({ path: file, fullPage: path === "/styleguide" });
      console.log("saved", file);
    }
    // styleguide sections (they live in a scroll container, so capture each one)
    await page.goto(BASE + "/styleguide", { waitUntil: "networkidle" });
    const sections = page.locator("main section");
    for (let i = 0; i < (await sections.count()); i++) {
      const section = sections.nth(i);
      await section.scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      await section.screenshot({ path: `scripts/out/shots/${vp.name}-styleguide-${i}.png` });
    }

    // keyboard navigation check on the menu
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    await page.keyboard.press("Tab");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowRight");
    const focused = await page.evaluate(() => document.activeElement?.textContent);
    console.log(`${vp.name}: focus after Tab, Down, Right ->`, focused);
    await page.close();
  }
  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
