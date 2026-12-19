const ACCESSORIES = new Set(["circular", "rectangular", "inline"]);

function renderImage(slug, render) {
  const image = document.createElement("img");
  image.src = `../widgets/${slug}/renders/${render}.svg`;
  image.alt = render;
  image.loading = "lazy";
  if (ACCESSORIES.has(render)) image.className = "accessory";
  return image;
}

function widgetCard({ slug, name, summary, renders }) {
  const card = document.createElement("article");
  const title = document.createElement("h2");
  const text = document.createElement("p");
  const images = document.createElement("div");
  title.textContent = name;
  text.textContent = summary;
  images.className = "renders";
  images.append(...renders.map(render => renderImage(slug, render)));
  card.append(title, text, images);
  return card;
}

// index.json at the repo root lists every widget; scripts/build-index.js writes it.
const response = await fetch("../index.json");
const { widgets } = await response.json();
document.getElementById("widgets").append(...widgets.map(widgetCard));
