// Writes index.json and the widget table in README.md. Run after you add or change a widget.
import { writeFile } from "node:fs/promises";
import { INDEX, README, buildIndex, buildReadme } from "./lib/catalog.js";

const index = await buildIndex();
await writeFile(INDEX, index);
await writeFile(README, await buildReadme(index));
