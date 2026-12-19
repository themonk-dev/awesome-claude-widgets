// Design system for Claude widgets on iPhone and iPad.
// A widget runs as one file with no imports, so every widget.js starts with an exact copy
// of this file. Edit it here, then run `pnpm sync`.
/* exported designSystem */

const both = (light, dark) => ({ light, dark });

const palette = {
  background: both("#FFFFFF", "#000000"),
  label: both("#000000", "#FFFFFF"),
  secondaryLabel: both("#000000B3", "#FFFFFFB3"),
  tertiaryLabel: both("#0000009E", "#FFFFFF8C"),
};

// One accent per widget. `fill` is the iOS system colour, for shapes. `text` is the same hue,
// deepened in light mode so words and icons keep 4.5:1 contrast on white.
const accents = {
  blue: { fill: "blue", text: both("#0062CC", "#0A84FF") },
  green: { fill: "green", text: both("#1A7F37", "#30D158") },
  orange: { fill: "orange", text: both("#A84E00", "#FF9F0A") },
  pink: { fill: "pink", text: both("#C2185B", "#FF375F") },
  purple: { fill: "purple", text: both("#8E3FB8", "#BF5AF2") },
  red: { fill: "red", text: both("#C8102E", "#FF453A") },
  teal: { fill: "teal", text: both("#00727F", "#40C8E0") },
  yellow: { fill: "yellow", text: both("#7D6200", "#FFD60A") },
};

// The order in which `accentSeries` hands out accents after the widget's own.
const SERIES_ORDER = ["blue", "orange", "green", "purple", "pink", "teal", "yellow", "red"];

const fontSize = { caption: 13, body: 15, title: 17, number: 28, hero: 34 };

const stretch = { maxWidth: "infinity", maxHeight: "infinity" };
const fullWidth = { maxWidth: "infinity", frameAlign: "leading" };
const toShare = value => Math.min(1, Math.max(0, Number(value) || 0));
const plain = { monospacedDigit: true, fixedSize: true };

function designSystem(accentName) {
  const accent = accents[accentName];
  // Empty parts of rings, bars and columns: the accent at 20%, as in Apple's Fitness rings.
  const track = { color: accent.fill, opacity: 0.2 };
  const outline = { color: { color: palette.label, opacity: 0.25 }, width: 1 };
  // Colours for parts that sit side by side (coins, stages, rings): the accent first, then the
  // other accents in a fixed order, so neighbours never share a colour.
  const accentSeries = [accentName, ...SERIES_ORDER.filter(name => name !== accentName)];
  const tone = name => accents[name] ?? accent;
  const trackOf = name => ({ color: tone(name).fill, opacity: 0.2 });

  const text = (value, size = fontSize.body, weight = "regular", props = {}) =>
    Text(String(value), { font: size, weight, color: palette.label, lineLimit: 1, ...props });
  const secondary = (value, size = fontSize.body, props = {}) =>
    text(value, size, "regular", { color: palette.secondaryLabel, ...props });
  const tertiary = (value, size = fontSize.caption, props = {}) =>
    text(value, size, "regular", { color: palette.tertiaryLabel, ...props });

  // The host pads the root by 16 pt. 4 more gives the 20 pt margin of Apple's widgets.
  const root = {
    containerBackground: palette.background,
    tint: accent.text,
    color: palette.label,
    padding: 4,
    ...stretch,
  };

  // A big number under its label, with an optional status line.
  const hero = (label, value, status) =>
    VStack(
      { align: "leading", spacing: 2, ...fullWidth },
      secondary(label),
      text(value, fontSize.number, "bold", {
        contentTransition: "numericText",
        minScale: 0.8,
        accentable: true,
      }),
      status ? secondary(status, fontSize.body, { padding: { top: 2 } }) : null,
    );

  // A thick ring with round ends. The line is 13% of the diameter.
  const ring = (
    diameter,
    share,
    center,
    { lineWidth = Math.round(diameter * 0.13), color } = {},
  ) => {
    const size = diameter - lineWidth;
    return ZStack(
      { width: diameter, height: diameter },
      Circle({ stroke: trackOf(color), lineWidth, width: size, height: size }),
      Circle({
        stroke: tone(color).fill,
        lineWidth,
        lineCap: "round",
        trim: [0, toShare(share)],
        rotation: -90,
        width: size,
        height: size,
        accentable: true,
      }),
      center ?? null,
    );
  };

  // A capsule per value, bottom aligned. `current` marks one in full colour; the rest are dimmed.
  // `labels` go under the capsules and `names` are what VoiceOver reads for each one.
  const columns = (values, { max, height, width = 12, current, labels, names }) =>
    HStack(
      { spacing: 0, align: "bottom", maxWidth: "infinity" },
      values.map((value, index) => [
        index > 0 ? Spacer({ minLength: 2 }) : null,
        VStack(
          { spacing: 6 },
          ZStack(
            { align: "bottom", width, height },
            Capsule({
              fill: value > 0 ? accent.fill : track,
              opacity: value > 0 && index !== current ? 0.45 : 1,
              width,
              height: Math.max(width, height * toShare(value / max)),
              accentable: value > 0,
            }),
          ),
          text(labels[index], fontSize.caption, index === current ? "semibold" : "regular", {
            color: index === current ? palette.label : palette.tertiaryLabel,
            label: `${names[index]}, ${value}`,
          }),
        ),
      ]),
    );

  // The main action: filled with the label colour, 40 pt tall, as wide as it is given.
  const primaryButton = (action, { icon, title, label }) =>
    Button(
      { action },
      HStack(
        {
          spacing: 6,
          height: 40,
          maxWidth: "infinity",
          padding: { horizontal: 16 },
          background: palette.label,
          clip: "capsule",
        },
        Icon(icon, { font: fontSize.title, weight: "semibold", color: palette.background, label }),
        title ? text(title, fontSize.body, "semibold", { color: palette.background }) : null,
      ),
    );

  // A round outlined button with an icon only. `enabled: false` keeps its place but dims it.
  const iconButton = (action, { icon, label, enabled = true }) =>
    Button(
      { action, hidden: !enabled },
      Icon(icon, {
        label,
        font: fontSize.title,
        weight: "semibold",
        color: palette.label,
        width: 40,
        height: 40,
        border: outline,
        clip: "circle",
      }),
    );

  const icon = (name, size, label) =>
    Icon(name, { font: size, style: "fill", color: accent.text, label });

  // Layout. A fixed gap, a gap that grows, and how many rows of a height fit in a room.
  const gap = size => Spacer({ minLength: size, maxHeight: size });
  const space = (size = 0) => Spacer({ minLength: size });
  const rowsThatFit = (room, rowHeight, count = Infinity) =>
    Math.max(0, Math.min(count, Math.floor(room / rowHeight)));

  // A small title row: icon and title in the accent, with something at the trailing end.
  const header = (title, { icon: name, trailing } = {}) =>
    HStack(
      { spacing: 6, ...fullWidth },
      name ? Icon(name, { font: fontSize.caption, style: "fill", color: accent.text }) : null,
      text(title, fontSize.caption, "semibold", { color: accent.text, textCase: "uppercase" }),
      Spacer({ minLength: 4 }),
      typeof trailing === "string" ? tertiary(trailing) : (trailing ?? null),
    );

  // A round mark at the start of a row: an icon or one or two letters on a tinted circle.
  // `done` greys it out for rows that are finished or past.
  const mark = (content, { size = 30, done = false } = {}) =>
    ZStack(
      { width: size, height: size },
      Circle({ fill: done ? palette.label : accent.fill, opacity: done ? 0.08 : 0.18 }),
      content,
    );
  const badge = (name, label, { size = 30, done = false } = {}) =>
    mark(
      Icon(name, {
        font: Math.round(size * 0.5),
        style: "fill",
        color: done ? palette.tertiaryLabel : accent.text,
        label,
      }),
      { size, done },
    );
  const letter = (value, { size = 30, done = false, label } = {}) =>
    mark(
      text(String(value).slice(0, 2), Math.round(size * 0.45), "bold", {
        color: done ? palette.tertiaryLabel : accent.text,
        label: label ?? String(value),
      }),
      { size, done },
    );

  // A list row: a lead mark, a title with an optional detail line, and a value at the end.
  const row = (title, { lead, detail, value, height = 44 } = {}) =>
    HStack(
      { spacing: 10, height, ...fullWidth },
      lead ?? null,
      VStack(
        { align: "leading", spacing: 1, ...fullWidth },
        text(title, fontSize.body, "semibold"),
        detail ? secondary(detail, fontSize.caption) : null,
      ),
      value === undefined || value === null ? null : text(value, fontSize.body, "semibold", plain),
    );

  // A short tag in a tinted capsule.
  const chip = (value, props = {}) =>
    text(value, fontSize.caption, "semibold", {
      color: accent.text,
      background: { color: accent.fill, opacity: 0.18 },
      padding: { horizontal: 8, vertical: 3 },
      clip: "capsule",
      fixedSize: true,
      ...props,
    });

  // A horizontal bar filled to `share` (0 to 1), with the rest as the track.
  const bar = (share, { height = 8, color } = {}) =>
    ZStack(
      { align: "leading", height, maxWidth: "infinity", clip: "capsule" },
      Rectangle({ fill: trackOf(color) }),
      Path({
        d: [["M", 0, 0], ["L", toShare(share), 0], ["L", toShare(share), 1], ["L", 0, 1], ["Z"]],
        fill: tone(color).fill,
        accentable: true,
        maxWidth: "infinity",
        maxHeight: "infinity",
      }),
    );

  // A labelled bar: name and value on one line, the bar under them.
  const barRow = (name, value, share, { color } = {}) =>
    VStack(
      { align: "leading", spacing: 4, ...fullWidth },
      HStack(
        { spacing: 8, ...fullWidth },
        text(name, fontSize.body, "semibold", { minScale: 0.8 }),
        Spacer({ minLength: 4 }),
        secondary(value, fontSize.body, plain),
      ),
      bar(share, { color }),
    );

  // Rings inside each other, one per share, from the outside in.
  // Every ring has the same width and its own colour from `accentSeries`, unless `colors` names them.
  const rings = (diameter, shares, center, colors = accentSeries) => {
    const lineWidth = Math.round(diameter * 0.11);
    return ZStack(
      { width: diameter, height: diameter },
      shares.map((share, index) =>
        ring(diameter - index * 2 * (lineWidth + 2), share, null, {
          lineWidth,
          color: colors[index % colors.length],
        }),
      ),
      center ?? null,
    );
  };

  // A smooth line over values, with a soft fill under it.
  const curve = (values, { height } = {}) =>
    Chart({
      type: "line",
      data: values,
      color: accent.fill,
      smooth: true,
      lineWidth: 3,
      fill: { from: 0.3, to: 0 },
      // No axis labels: a widget is too small for them, and the words beside say the values.
      xAxis: false,
      yAxis: false,
      ...(height ? { height } : {}),
      maxWidth: "infinity",
    });

  // A live clock that the iPhone moves on its own. With `start`, a count from start to end.
  const timer = (end, { start, size = fontSize.hero } = {}) =>
    Text(start === undefined ? { date: end, style: "timer" } : { timerInterval: [start, end] }, {
      font: size,
      weight: "bold",
      color: accent.text,
      accentable: true,
      ...plain,
    });

  // A quiet panel for grouped content.
  const panel = (props, ...children) =>
    VStack(
      {
        align: "leading",
        spacing: 4,
        padding: 10,
        background: { color: palette.label, opacity: 0.06 },
        cornerRadius: 12,
        ...fullWidth,
        ...props,
      },
      children,
    );

  // What to show when there is nothing to show: an icon, a line and an optional note.
  const empty = (name, title, note) =>
    VStack(
      { spacing: 6, ...stretch },
      Icon(name, { font: fontSize.number, style: "fill", color: palette.tertiaryLabel }),
      text(title, fontSize.body, "semibold", { textAlign: "center", lineLimit: 2 }),
      note ? secondary(note, fontSize.caption, { textAlign: "center", lineLimit: 2 }) : null,
    );

  // A second action: an outlined capsule with a title and an optional icon.
  const quietButton = (action, { icon: name, title, label, args } = {}) =>
    Button(
      { action, ...(args ? { args } : {}) },
      HStack(
        { spacing: 6, height: 32, padding: { horizontal: 12 }, border: outline, clip: "capsule" },
        name ? Icon(name, { font: fontSize.caption, weight: "semibold", label }) : null,
        title ? text(title, fontSize.caption, "semibold") : null,
      ),
    );

  // The same capsule as a link that opens a web address.
  const linkButton = (url, title, { icon: name } = {}) =>
    Link(
      url,
      HStack(
        { spacing: 6, height: 32, padding: { horizontal: 12 }, border: outline, clip: "capsule" },
        name ? Icon(name, { font: fontSize.caption, weight: "semibold" }) : null,
        text(title, fontSize.caption, "semibold"),
      ),
    );

  // Tabs: one capsule per option; the selected one is filled. Each tap calls
  // `action` with { value }.
  const tabs = (options, selected, action) =>
    HStack(
      { spacing: 4, ...fullWidth },
      options.map(([value, title]) =>
        Button(
          { action, args: { value } },
          text(title, fontSize.caption, "semibold", {
            color: value === selected ? palette.background : palette.secondaryLabel,
            background:
              value === selected ? palette.label : { color: palette.label, opacity: 0.06 },
            height: 28,
            padding: { horizontal: 10 },
            clip: "capsule",
          }),
        ),
      ),
    );

  return {
    accent,
    track,
    accentSeries,
    tone,
    root,
    text,
    secondary,
    tertiary,
    hero,
    ring,
    columns,
    primaryButton,
    iconButton,
    icon,
    gap,
    space,
    rowsThatFit,
    header,
    badge,
    letter,
    row,
    chip,
    bar,
    barRow,
    rings,
    curve,
    timer,
    panel,
    empty,
    quietButton,
    linkButton,
    tabs,
  };
}
// End of design system.

// Picture of the Day: Wikimedia Commons' picture of the day, with its caption and who made it.

const IMAGE_WIDTH = 960; // Wikimedia keeps thumbnails of this width ready

const ui = designSystem("blue");
const API = "https://en.wikipedia.org/api/rest_v1/feed/featured/";
const well = { color: palette.label, opacity: 0.06 };

// Today in the widget's time zone, as "YYYY/MM/DD".
function todayPath(ctx) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: ctx.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(ctx.now);
  const part = type => parts.find(item => item.type === type).value;
  return `${part("year")}/${part("month")}/${part("day")}`;
}

const dayText = (ctx, path) => {
  const [year, month, day] = path.split("/").map(Number);
  if (!year) return "today";
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString(ctx.locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
};

// Text from the feed can hold HTML: keep the words only.
const words = value =>
  String(value ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

// "File:Tower_Bridge (cropped).jpg" reads as "Tower Bridge".
const fileName = file =>
  String(file ?? "")
    .replace(/^File:/, "")
    .replace(/\.[a-z0-9]{3,4}$/i, "")
    .replace(/_/g, " ")
    .replace(/\s*\((cropped|edit)[^)]*\)/gi, "")
    .trim();

function readPicture(image) {
  if (!image?.title) throw new Error("No picture of the day in the reply");
  const caption = words(image.structured?.captions?.en);
  const name = fileName(image.title);
  const original = image.image ?? {};
  // A small original JPEG or PNG is used as it is; otherwise the ready-made thumbnail.
  const source =
    original.width && original.width <= IMAGE_WIDTH && /\.(jpe?g|png)$/i.test(original.source ?? "")
      ? original.source
      : String(image.thumbnail?.source ?? "").replace(/\/\d+px-/, `/${IMAGE_WIDTH}px-`);
  const page = String(image.file_page ?? "");
  return {
    title: (caption && (caption.length <= 70 || name.length > 70) ? caption : name).slice(0, 120),
    about: words(image.description?.text ?? image.description?.html).slice(0, 600),
    by: (words(image.artist?.text ?? image.artist?.html) || "Wikimedia Commons")
      .replace(/^By\s+/i, "")
      .slice(0, 60),
    license: words(image.license?.type).slice(0, 30),
    image: /^https:\/\/upload\.wikimedia\.org\//.test(source) ? source : null,
    url: /^https:\/\/commons\.wikimedia\.org\//.test(page)
      ? page
      : `https://commons.wikimedia.org/wiki/${encodeURIComponent(String(image.title).replace(/ /g, "_"))}`,
  };
}

// The picture, cut to its box. A tap opens its page. With no picture: an icon on a grey well.
const photo = (item, width, height) =>
  Link(
    item.url,
    item.image
      ? Image(item.image, {
          mode: "fill",
          media: true,
          label: `Picture: ${item.title}`,
          width,
          height,
          cornerRadius: 12,
        })
      : Icon("image", {
          font: fontSize.hero,
          color: ui.accent.text,
          label: "No picture",
          width,
          height,
          background: well,
          cornerRadius: 12,
        }),
  );

// Refresh: a small glyph in a 32 pt tap target.
const refreshButton = Button(
  { action: "refresh" },
  Icon("arrow-clockwise", {
    font: fontSize.caption,
    weight: "semibold",
    color: palette.secondaryLabel,
    width: 32,
    height: 32,
    label: "Refresh",
  }),
);

const titleLink = (item, size, lines) =>
  Link(
    item.url,
    ui.text(item.title, size, "bold", { lineLimit: lines, minScale: 0.85, ...fullWidth }),
  );

function renderSmall(ctx, item) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    photo(item, (ctx.width ?? 342) - 40, 56),
    ui.space(8),
    ui.text(item.title, fontSize.body, "semibold", { lineLimit: 3, minScale: 0.85, ...fullWidth }),
  );
}

function renderMedium(item) {
  return HStack(
    { ...ui.root, spacing: 16, align: "top" },
    photo(item, 122, 122),
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      titleLink(item, fontSize.title, 3),
      ui.gap(4),
      ui.text(item.by, fontSize.caption, "semibold", { color: ui.accent.text, minScale: 0.8 }),
      ui.space(6),
      ui.header("Picture of the day", { trailing: refreshButton }),
    ),
  );
}

function renderLarge(ctx, item) {
  const extraLarge = ctx.family === "extraLarge";
  const showAbout = item.about && item.about !== item.title;
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    photo(item, (ctx.width ?? 342) - 40, extraLarge ? 230 : 128),
    ui.gap(10),
    ui.header("Picture of the day", { icon: "image", trailing: refreshButton }),
    ui.gap(6),
    titleLink(item, extraLarge ? 20 : fontSize.title, 2),
    ui.gap(4),
    ui.text(item.by, fontSize.body, "semibold", { color: ui.accent.text, minScale: 0.8 }),
    showAbout
      ? ui.secondary(item.about, fontSize.body, {
          lineLimit: extraLarge ? 5 : 2,
          padding: { top: 6 },
          ...fullWidth,
        })
      : null,
    ui.space(0),
    extraLarge
      ? ui.panel(
          {},
          ui.text(
            item.license ? `Free to use, ${item.license}` : "Free to use",
            fontSize.body,
            "semibold",
          ),
          ui.secondary(`Chosen for ${dayText(ctx, ctx.state.day)}`),
        )
      : null,
  );
}

widget = {
  layout: 2,
  initialState: { picture: null, day: "" },
  refreshMinutes: 120,

  // Loads once a day; Refresh loads again.
  async load(ctx, force = false) {
    const day = todayPath(ctx);
    if (ctx.state.picture && ctx.state.day === day && !force) return;
    const reply = await fetch(API + day);
    if (!reply.ok) throw new Error(`Wikipedia answered ${reply.status}`);
    ctx.state.picture = readPicture((await reply.json())?.image);
    ctx.state.day = day;
  },

  actions: {
    async refresh(ctx) {
      await widget.load(ctx, true);
    },
  },

  render(ctx) {
    const item = ctx.state.picture;
    if (!item) {
      return VStack(
        { ...ui.root, spacing: 0 },
        ctx.loadError
          ? ui.empty("image", "Not loaded", "Wikipedia didn't answer")
          : ui.empty("image", "Picture of the day", "One moment"),
      );
    }
    if (ctx.family === "small") return renderSmall(ctx, item);
    if (ctx.family === "medium") return renderMedium(item);
    return renderLarge(ctx, item);
  },
};
