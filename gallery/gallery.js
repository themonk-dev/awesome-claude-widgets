const ACCESSORIES = new Set(["circular", "rectangular", "inline"]);

function renderImage(slug, render) {
  const image = document.createElement("img");
  image.src = `../widgets/${slug}/renders/${render}.svg`;
  image.alt = render;
  image.loading = "lazy";
  if (ACCESSORIES.has(render)) image.className = "accessory";
  return image;
}

function widgetCard({ slug, name, description, renders }) {
  const card = document.createElement("article");
  const title = document.createElement("h2");
  const summary = document.createElement("p");
  const images = document.createElement("div");
  title.textContent = name;
  summary.textContent = description;
  images.className = "renders";
  images.append(...renders.map(render => renderImage(slug, render)));
  card.append(title, summary, images);
  return card;
}

const response = await fetch("widgets.json");
const widgets = await response.json();
document.getElementById("widgets").append(...widgets.map(widgetCard));
