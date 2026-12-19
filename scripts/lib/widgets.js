import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

export const ROOT = path.resolve(import.meta.dirname, "../..");
export const WIDGETS_DIR = path.join(ROOT, "widgets");
export const DESIGN_SYSTEM = path.join(ROOT, "design-system/ds.js");
export const DESIGN_SYSTEM_END = "// End of design system.\n";

// Screenshot names: each Home Screen size and Lock Screen accessory, optionally in dark mode.
const SHOT_ORDER = [
  "small",
  "medium",
  "large",
  "extraLarge",
  "extraWide",
  "small-dark",
  "medium-dark",
  "large-dark",
  "extraLarge-dark",
  "extraWide-dark",
  "circular",
  "rectangular",
  "inline",
];
export const SHOT_NAMES = new Set(SHOT_ORDER);

export async function listWidgets() {
  const entries = await readdir(WIDGETS_DIR, { withFileTypes: true });
  return entries
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
    .sort();
}

export const widgetPath = (slug, file) => path.join(WIDGETS_DIR, slug, file);

export const readJson = async file => JSON.parse(await readFile(file, "utf8"));

// Real screenshots, when a widget has them: screenshots/<size>.png, .jpg or .jpeg.
export const SCREENSHOT = /^([A-Za-z]+(?:-dark)?)\.(png|jpe?g)$/;

const shotRank = file => SHOT_ORDER.indexOf(file.split(".")[0]);

export async function listScreenshots(slug) {
  const files = await readdir(widgetPath(slug, "screenshots")).catch(() => []);
  return files
    .filter(file => SHOT_NAMES.has(file.match(SCREENSHOT)?.[1]))
    .sort((a, b) => shotRank(a) - shotRank(b) || a.localeCompare(b));
}
