// Writes gallery/widgets.json, the list of widgets the gallery page shows.
import { writeFile } from "node:fs/promises";
import { GALLERY_INDEX, buildGalleryIndex, formatIndex } from "./lib/widgets.js";

await writeFile(GALLERY_INDEX, formatIndex(await buildGalleryIndex()));
