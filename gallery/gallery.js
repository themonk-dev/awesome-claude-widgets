const ACCESSORIES = new Set(["circular", "rectangular", "inline"]);

// A real screenshot of a size wins over its render.
function renderImage(slug, render, screenshots) {
  const shot = screenshots.find(file => file.split(".")[0] === render);
  const image = document.createElement("img");
  image.src = `../widgets/${slug}/${shot ? `screenshots/${shot}` : `renders/${render}.svg`}`;
  image.alt = render;
  image.loading = "lazy";
  if (ACCESSORIES.has(render)) image.className = "accessory";
  return image;
}

function widgetCard({ slug, name, summary, renders, screenshots }) {
  const card = document.createElement("article");
  const title = document.createElement("h2");
  const text = document.createElement("p");
  const images = document.createElement("div");
  title.textContent = name;
  text.textContent = summary;
  images.className = "renders";
  images.append(...renders.map(render => renderImage(slug, render, screenshots)));
  card.append(title, text, images);
  return card;
}

// index.json at the repo root lists every widget; scripts/build-index.js writes it.
const response = await fetch("../index.json");
const { widgets } = await response.json();
document.getElementById("widgets").append(...widgets.map(widgetCard));
