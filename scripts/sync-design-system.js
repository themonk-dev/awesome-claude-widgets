// Replaces the design system copy at the top of every widget.js with design-system/ds.js.
import { lstat, readFile, writeFile } from "node:fs/promises";
import { DESIGN_SYSTEM, DESIGN_SYSTEM_END, listWidgets, widgetPath } from "./lib/widgets.js";

const designSystem = await readFile(DESIGN_SYSTEM, "utf8");

for (const slug of await listWidgets()) {
  const file = widgetPath(slug, "widget.js");
  if ((await lstat(file)).isSymbolicLink()) throw new Error(`${slug}: widget.js is a symlink`);
  const source = await readFile(file, "utf8");
  const end = source.indexOf(DESIGN_SYSTEM_END);
  if (end === -1) throw new Error(`${slug}: no "${DESIGN_SYSTEM_END.trim()}" line`);
  await writeFile(file, designSystem + source.slice(end + DESIGN_SYSTEM_END.length));
}
