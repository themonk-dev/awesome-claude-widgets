// Builds index.json and the widget table in README.md from every widget's widget.json, so the
// list lives in one place. scripts/build-index.js writes them and scripts/check.js compares.
import { readFile } from "node:fs/promises";
import path from "node:path";
import prettier from "prettier";
import { ROOT, listRenders, listWidgets, readJson, widgetPath } from "./widgets.js";

export const INDEX = path.join(ROOT, "index.json");
export const README = path.join(ROOT, "README.md");

const REPO = "themonk-dev/awesome-claude-widgets";
const RAW = `https://raw.githubusercontent.com/${REPO}/main`;
const WEB = `https://github.com/${REPO}/blob/main`;

const TABLE_START = "<!-- widgets:start -->";
const TABLE_END = "<!-- widgets:end -->";

// The render to show first: medium fits a chat best, small is there for every widget.
const PREVIEW_ORDER = ["medium", "small"];

export const previewOf = renders => PREVIEW_ORDER.find(name => renders.includes(name));

async function widgetEntry(slug) {
  const manifest = await readJson(widgetPath(slug, "widget.json"));
  const renders = await listRenders(slug);
  const folder = `widgets/${slug}`;
  return {
    slug,
    name: manifest.name,
    summary: manifest.about.summary,
    tags: manifest.about.tags,
    sizes: Object.keys(manifest.about.sizes),
    connector: manifest.connector,
    location: manifest.location,
    hosts: manifest.hosts,
    code: `${RAW}/${folder}/widget.js`,
    manifest: `${RAW}/${folder}/widget.json`,
    preview: `${WEB}/${folder}/renders/${previewOf(renders)}.svg`,
    renders,
  };
}

const format = async (text, file) =>
  prettier.format(text, { ...(await prettier.resolveConfig(file)), filepath: file });

export async function buildIndex() {
  const widgets = await Promise.all((await listWidgets()).map(widgetEntry));
  const index = {
    about: "Widgets for the Claude app on iPhone and iPad. Each one links its code and settings.",
    widgets,
  };
  return format(JSON.stringify(index), INDEX);
}

const tableRow = ({ slug, name, summary, code }) =>
  `| [${name}](widgets/${slug}/) | ${summary} | \`Make me the ${name} widget from ${code}\` |`;

// README.md with the table between the widgets markers rebuilt from index.json.
export async function buildReadme(indexText) {
  const readme = await readFile(README, "utf8");
  const start = readme.indexOf(TABLE_START);
  const end = readme.indexOf(TABLE_END);
  if (start === -1 || end < start)
    throw new Error(`README.md needs ${TABLE_START} and ${TABLE_END}`);
  const rows = JSON.parse(indexText).widgets.map(tableRow);
  const table = ["| Widget | What it shows | Paste in Claude |", "| --- | --- | --- |", ...rows];
  const updated = [
    readme.slice(0, start + TABLE_START.length),
    "",
    ...table,
    "",
    readme.slice(end),
  ].join("\n");
  return format(updated, README);
}
