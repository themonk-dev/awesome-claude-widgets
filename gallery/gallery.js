const ACCESSORIES = new Set(["circular", "rectangular", "inline"]);

function screenshotImage(slug, file) {
  const size = file.split(".")[0];
  const image = document.createElement("img");
  image.src = `../widgets/${slug}/screenshots/${file}`;
  image.alt = size;
  image.loading = "lazy";
  if (ACCESSORIES.has(size)) image.className = "accessory";
  return image;
}

function widgetCard({ slug, name, summary, screenshots }) {
  const card = document.createElement("article");
  const title = document.createElement("h2");
  const text = document.createElement("p");
  const images = document.createElement("div");
  title.textContent = name;
  text.textContent = summary;
  images.className = "screenshots";
  images.append(...screenshots.map(file => screenshotImage(slug, file)));
  card.append(title, text, images);
  return card;
}

// index.json at the repo root lists every widget; scripts/build-index.js writes it.
const response = await fetch("../index.json");
const { widgets } = await response.json();
document.getElementById("widgets").append(...widgets.map(widgetCard));
