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

// HN Top Story: the Hacker News story with the most points in the last 24 hours.

const SEARCH =
  "https://hn.algolia.com/api/v1/search?tags=story&hitsPerPage=5" +
  "&attributesToRetrieve=title,url,points,num_comments,created_at_i&attributesToHighlight=none" +
  "&numericFilters=created_at_i%3E";
const THREAD = "https://news.ycombinator.com/item?id=";
const HOUR = 3600000;

const ui = designSystem("orange");

const count = (ctx, value) => value.toLocaleString(ctx.locale);
const threadOf = story => THREAD + story.id;
const siteOf = story =>
  story.url.startsWith(THREAD)
    ? "news.ycombinator.com"
    : story.url
        .replace(/^https:\/\//, "")
        .split(/[/?#:]/)[0]
        .replace(/^www\./, "");
const hoursAgo = (ctx, story) => Math.max(0, Math.floor((ctx.now / 1000 - story.at) / 3600));
const agoText = (ctx, story) =>
  hoursAgo(ctx, story) < 1 ? "just now" : `${hoursAgo(ctx, story)}h ago`;

// Shorter titles get bigger type; `sizes` runs from big to small.
const titleSize = (story, sizes, limits) =>
  sizes[limits.findIndex(limit => story.title.length <= limit)] ?? sizes.at(-1);

const headline = (story, size, lines) =>
  Link(
    story.url,
    ui.text(story.title, size, "bold", { lineLimit: lines, minScale: 0.8, ...fullWidth }),
  );

const refresh = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

// The points with HN's upvote arrow, on a tinted panel. It opens the story.
const pointsPanel = (ctx, story, size, props = {}) =>
  Link(
    story.url,
    ui.panel(
      {
        padding: 12,
        background: { color: ui.accent.fill, opacity: 0.18 },
        cornerRadius: 16,
        ...props,
      },
      ui.icon("arrow-fat-up", fontSize.title, "Points"),
      ui.space(4),
      ui.text(count(ctx, story.points), size, "bold", {
        color: ui.accent.text,
        minScale: 0.7,
        accentable: true,
        contentTransition: "numericText",
      }),
      ui.secondary("points"),
    ),
  );

const commentsLine = (ctx, story) =>
  Link(
    threadOf(story),
    HStack(
      { spacing: 6, height: 28, ...fullWidth },
      Icon("chat-circle", {
        font: fontSize.title,
        color: palette.secondaryLabel,
        label: "Comments",
      }),
      ui.secondary(`${count(ctx, story.comments)} comments`, fontSize.body, plain),
    ),
  );

const commentsNumber = (ctx, story) =>
  Link(
    threadOf(story),
    VStack(
      { align: "leading", spacing: 2, ...fullWidth },
      ui.secondary("Comments"),
      ui.text(count(ctx, story.comments), fontSize.hero, "bold", { minScale: 0.8, ...plain }),
    ),
  );

// Where in the last 24 hours the story was posted.
const postedLine = (ctx, story) =>
  VStack(
    { spacing: 6, ...fullWidth },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text(`Posted ${agoText(ctx, story)}`, fontSize.body, "semibold", fullWidth),
      ui.tertiary(siteOf(story)),
    ),
    ui.bar(1 - Math.min(24, hoursAgo(ctx, story)) / 24),
    HStack(
      { spacing: 8, ...fullWidth },
      ui.tertiary("24h ago", fontSize.caption, fullWidth),
      ui.tertiary("Now"),
    ),
  );

function renderEmpty(ctx) {
  return VStack(
    { ...ui.root, spacing: 0 },
    ui.empty(
      "newspaper",
      ctx.loadError ? "No story right now" : "Story of the day",
      ctx.loadError ? "Try again soon." : "Loading",
    ),
  );
}

function renderSmall(ctx, story) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    headline(story, titleSize(story, [17, 15, 13], [40, 70]), 4),
    ui.space(6),
    HStack(
      { spacing: 8, ...fullWidth },
      Link(story.url, ui.chip(count(ctx, story.points), { accentable: true })),
      ui.secondary("points", fontSize.body, fullWidth),
    ),
  );
}

function renderMedium(ctx, story) {
  return HStack(
    { ...ui.root, spacing: 16, align: "top" },
    pointsPanel(ctx, story, fontSize.number, { width: 96, maxHeight: "infinity" }),
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      HStack(
        { spacing: 8, align: "top", ...fullWidth },
        headline(story, titleSize(story, [17, 15], [50]), 3),
        refresh(),
      ),
      ui.space(6),
      commentsLine(ctx, story),
    ),
  );
}

function renderLarge(ctx, story) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.header("Top story today", { icon: "newspaper" }),
      refresh(),
    ),
    ui.gap(6),
    headline(story, titleSize(story, [28, 20, 17], [40, 80]), 3),
    ui.gap(6),
    ui.tertiary(`${siteOf(story)}, ${agoText(ctx, story)}`, fontSize.body, fullWidth),
    ui.space(12),
    HStack(
      { spacing: 16, align: "top", ...fullWidth },
      pointsPanel(ctx, story, fontSize.hero, { maxWidth: "infinity", height: 92 }),
      commentsNumber(ctx, story),
    ),
    extraLarge ? [ui.gap(16), postedLine(ctx, story)] : null,
    ui.space(12),
    HStack(
      { spacing: 8, ...fullWidth },
      ui.linkButton(story.url, "Open story", { icon: "arrow-square-out" }),
      ui.linkButton(threadOf(story), "Comments", { icon: "chat-circle" }),
    ),
  );
}

widget = {
  layout: 2,
  initialState: { story: null },
  refreshMinutes: 30,

  async load(ctx) {
    // Stories from the last 24 hours, the hour rounded down so the address changes once an hour.
    const since = Math.floor(ctx.now / HOUR) * 3600 - 86400;
    const reply = await fetch(SEARCH + since);
    if (!reply.ok) throw new Error(`Hacker News search answered ${reply.status}`);
    const hits = (await reply.json())?.hits;
    if (!Array.isArray(hits)) throw new Error("No list of stories in the reply");
    const best = hits
      .filter(hit => hit?.title && hit.objectID)
      .sort((a, b) => (b.points ?? 0) - (a.points ?? 0))[0];
    if (!best) throw new Error("No story in the last 24 hours");
    const id = String(best.objectID);
    return {
      story: {
        id,
        title: String(best.title).slice(0, 200),
        points: Number(best.points) || 0,
        comments: Number(best.num_comments) || 0,
        at: Number(best.created_at_i) || 0,
        // Only https links open as they are; others, and Ask HN posts, open the thread.
        url: /^https:\/\/[^/?#\s]+/.test(best.url ?? "") ? best.url : THREAD + id,
      },
    };
  },

  actions: {
    async refresh(ctx) {
      Object.assign(ctx.state, await widget.load(ctx));
    },
  },

  render(ctx) {
    const story = ctx.state.story;
    if (!story) return renderEmpty(ctx);
    if (ctx.family === "small") return renderSmall(ctx, story);
    if (ctx.family === "medium") return renderMedium(ctx, story);
    return renderLarge(ctx, story);
  },
};
