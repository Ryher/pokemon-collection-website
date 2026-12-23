/**
 * Draws the app icons (browser tab, phone home screen) from our own scanner icon:
 * npx tsx scripts/app-icon.ts
 */
import { writeFileSync } from "node:fs";
import sharp from "sharp";
import { ICON_SIZE, PIXEL_ICONS, toRuns } from "../components/icons/pixelIcons";

// same values as --icon-peach, --select-2 and --select in styles/tokens.css
const COLORS: Record<string, string> = { x: "#ffceb5", o: "#8c7467", k: "#103952" };
const TILE = "#215a7b";

/** Pixel-exact square icon: the 36×36 drawing in a frame of 2 (tab) or 6 (home screen) pixels. */
async function draw(frame: number, size: number, round: number): Promise<Buffer> {
  const edge = ICON_SIZE + 2 * frame;
  const rects = toRuns(PIXEL_ICONS.scanner)
    .map(
      (r) =>
        `<rect x="${r.x + frame}" y="${r.y + frame}" width="${r.width}" height="1" fill="${COLORS[r.color]}"/>`,
    )
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${edge} ${edge}" width="${edge * 16}" height="${edge * 16}" shape-rendering="crispEdges"><rect width="${edge}" height="${edge}" rx="${round}" fill="${TILE}"/>${rects}</svg>`;
  return sharp(Buffer.from(svg)).resize(size, size).png({ palette: true }).toBuffer();
}

/** Minimal .ico container around PNG images (supported by all current browsers). */
function ico(images: { size: number; png: Buffer }[]): Buffer {
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach(({ size, png }, i) => {
    const at = 6 + 16 * i;
    head.writeUInt8(size, at);
    head.writeUInt8(size, at + 1);
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(png.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += png.length;
  });
  return Buffer.concat([head, ...images.map((i) => i.png)]);
}

async function main() {
  const tab = await Promise.all(
    [16, 32, 48].map(async (size) => ({ size, png: await draw(0, size, 5) })),
  );
  writeFileSync("app/favicon.ico", ico(tab));
  writeFileSync("app/icon.png", await draw(6, 192, 8));
  // iOS rounds the corners itself
  writeFileSync("app/apple-icon.png", await draw(6, 180, 0));
}

void main();
