import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

export const ROOT = path.resolve(import.meta.dirname, "../..");
export const WIDGETS_DIR = path.join(ROOT, "widgets");
export const DESIGN_SYSTEM = path.join(ROOT, "design-system/ds.js");
export const GALLERY_INDEX = path.join(ROOT, "gallery/widgets.json");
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

// The gallery's list of widgets, built from each widget's widget.json and renders.
export async function buildGalleryIndex() {
  const slugs = await listWidgets();
  return Promise.all(
    slugs.map(async slug => {
      const { name, prompt } = await readJson(widgetPath(slug, "widget.json"));
      const renders = (await readdir(widgetPath(slug, "renders")))
        .filter(file => file.endsWith(".svg"))
        .map(file => file.slice(0, -".svg".length))
        .sort((a, b) => renderRank(a) - renderRank(b) || a.localeCompare(b));
      return { slug, name, description: prompt, renders };
    }),
  );
}

export const formatIndex = index => `${JSON.stringify(index, null, 2)}\n`;
