import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

export const ROOT = path.resolve(import.meta.dirname, "../..");
export const WIDGETS_DIR = path.join(ROOT, "widgets");
export const DESIGN_SYSTEM = path.join(ROOT, "design-system/ds.js");
export const DESIGN_SYSTEM_END = "// End of design system.\n";

const RENDER_ORDER = [
  "small",
  "medium",
  "large",
  "extraLarge",
  "small-dark",
  "large-dark",
  "circular",
  "rectangular",
  "inline",
];
const renderRank = name => (RENDER_ORDER.includes(name) ? RENDER_ORDER.indexOf(name) : Infinity);

export async function listWidgets() {
  const entries = await readdir(WIDGETS_DIR, { withFileTypes: true });
  return entries
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
    .sort();
}

export const widgetPath = (slug, file) => path.join(WIDGETS_DIR, slug, file);

export const readJson = async file => JSON.parse(await readFile(file, "utf8"));

// A widget's render names, in gallery order: Home Screen sizes, dark mode, then Lock Screen.
export async function listRenders(slug) {
  return (await readdir(widgetPath(slug, "renders")))
    .filter(file => file.endsWith(".svg"))
    .map(file => file.slice(0, -".svg".length))
    .sort((a, b) => renderRank(a) - renderRank(b) || a.localeCompare(b));
}

// Real iPhone screenshots, when a widget has them: screenshots/<render name>.png or .jpg.
export const SCREENSHOT = /^([A-Za-z]+(?:-[a-z]+)?)\.(png|jpe?g)$/;

export async function listScreenshots(slug) {
  const files = await readdir(widgetPath(slug, "screenshots")).catch(() => []);
  return files
    .filter(file => SCREENSHOT.test(file))
    .sort(
      (a, b) => renderRank(a.split(".")[0]) - renderRank(b.split(".")[0]) || a.localeCompare(b),
    );
}
