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

// On This Day: events from this date in history, from English Wikipedia, led by the year.

const KEEP = 20;

const ui = designSystem("purple");
const API = "https://en.wikipedia.org/api/rest_v1/feed/onthisday/selected/";
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

// Year, month and day in the widget's time zone.
function today(ctx) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: ctx.timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(ctx.now);
  const part = type => Number(parts.find(item => item.type === type).value);
  return { year: part("year"), month: part("month"), day: part("day") };
}

const yearText = year => (year < 0 ? `${-year} BC` : String(year));
function agoText(ctx, year) {
  const years = year < 0 ? ctx.state.year - year - 1 : ctx.state.year - year;
  return years === 1 ? "1 year ago" : `${years.toLocaleString(ctx.locale)} years ago`;
}

function readEvents(body, date) {
  const list = body?.selected;
  if (!Array.isArray(list) || list.length === 0) throw new Error("No events in the reply");
  const dayPage = `https://en.wikipedia.org/wiki/${MONTHS[date.month - 1]}_${date.day}`;
  return list
    .filter(item => item?.text && Number.isFinite(Number(item.year)))
    .slice(0, KEEP)
    .map(item => {
      const page = item.pages?.[0] ?? {};
      const url = page.content_urls?.desktop?.page ?? "";
      return {
        year: Number(item.year),
        text: String(item.text).replace(/\s+/g, " ").trim().slice(0, 300),
        url: /^https:\/\/en\.wikipedia\.org\//.test(url) ? url : dayPage,
      };
    });
}

const current = ctx => ctx.state.events[ctx.state.index] ?? null;

// The year, big and bold in the accent. A tap opens the event's article.
const yearLink = (item, size) =>
  Link(
    item.url,
    ui.text(yearText(item.year), size, "bold", {
      color: ui.accent.text,
      accentable: true,
      minScale: 0.6,
      label: `${yearText(item.year)}, open the article`,
      ...fullWidth,
    }),
  );

// What happened, at a size that suits its length and the room.
function story(item, sizes, lines) {
  const size = item.text.length < 90 ? sizes[0] : item.text.length < 160 ? sizes[1] : sizes[2];
  return ui.text(item.text, size, size >= fontSize.title ? "semibold" : "regular", {
    lineLimit: lines,
    minScale: 0.85,
    ...fullWidth,
  });
}

// A line from the oldest event of the day to now, filled up to the year shown.
function timeLine(ctx, item, withLabels) {
  const oldest = Math.min(...ctx.state.events.map(event => event.year));
  const share = (item.year - oldest) / Math.max(1, ctx.state.year - oldest);
  return VStack(
    {
      spacing: 4,
      ...fullWidth,
      label: `${yearText(item.year)} on a line from ${yearText(oldest)} to now`,
    },
    ui.bar(share, { height: 6 }),
    withLabels
      ? HStack(
          { spacing: 8, ...fullWidth },
          ui.tertiary(yearText(oldest)),
          ui.space(0),
          ui.tertiary("Now"),
        )
      : null,
  );
}

const anotherButton = ui.primaryButton("another", {
  icon: "shuffle",
  title: "Another event",
  label: "Another event",
});

function comesNext(ctx) {
  const next = ctx.state.events[(ctx.state.index + 1) % ctx.state.events.length];
  return ui.panel(
    { spacing: 6, height: 124 },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text(yearText(next.year), fontSize.title, "bold", { color: ui.accent.text }),
      ui.secondary("comes next", fontSize.title),
    ),
    ui.text(next.text, fontSize.body, "regular", { lineLimit: 4, minScale: 0.85, ...fullWidth }),
    ui.space(0),
  );
}

function renderSmall(ctx, item) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 8, ...fullWidth },
      yearLink(item, fontSize.number),
      ui.iconButton("another", { icon: "shuffle", label: "Another event" }),
    ),
    ui.secondary(agoText(ctx, item.year), fontSize.caption),
    ui.space(6),
    story(item, [fontSize.body, fontSize.caption, fontSize.caption], 3),
  );
}

function renderMedium(ctx, item) {
  return HStack(
    { ...ui.root, spacing: 16, align: "top" },
    VStack(
      { align: "leading", spacing: 0, width: 104, maxHeight: "infinity" },
      yearLink(item, fontSize.number),
      ui.secondary(agoText(ctx, item.year), fontSize.caption),
      ui.space(8),
      timeLine(ctx, item, false),
      ui.space(8),
      ui.quietButton("another", { icon: "shuffle", title: "Another" }),
    ),
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      story(item, [fontSize.title, fontSize.body, fontSize.caption], 6),
      ui.space(0),
    ),
  );
}

function renderLarge(ctx, item) {
  const extraLarge = ctx.family === "extraLarge";
  const date = `${MONTHS[ctx.state.month - 1]} ${ctx.state.day}`;
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.secondary(`On ${date}`),
    yearLink(item, 48),
    ui.secondary(agoText(ctx, item.year)),
    ui.gap(12),
    story(item, [20, fontSize.title, fontSize.body], extraLarge ? 6 : 4),
    ui.space(12),
    extraLarge && ctx.state.events.length > 1 ? [comesNext(ctx), ui.gap(12)] : null,
    timeLine(ctx, item, true),
    ui.gap(12),
    anotherButton,
  );
}

widget = {
  layout: 2,
  initialState: { key: "", events: [], index: 0, year: 0, month: 1, day: 1 },
  refreshMinutes: 180,

  async load(ctx) {
    const date = today(ctx);
    const key = `${String(date.month).padStart(2, "0")}/${String(date.day).padStart(2, "0")}`;
    const reply = await fetch(API + key);
    if (!reply.ok) throw new Error(`Wikipedia answered ${reply.status}`);
    const events = readEvents(await reply.json(), date);
    // A new day starts from its first event.
    const index = ctx.state.key === key ? ctx.state.index % events.length : 0;
    Object.assign(ctx.state, { key, events, index, ...date });
  },

  actions: {
    another(ctx) {
      ctx.state.index = (ctx.state.index + 1) % Math.max(1, ctx.state.events.length);
    },
  },

  render(ctx) {
    const item = current(ctx);
    if (!item) {
      return VStack(
        { ...ui.root, spacing: 0 },
        ctx.loadError
          ? ui.empty("clock-counter-clockwise", "Not loaded", "Wikipedia didn't answer")
          : ui.empty("clock-counter-clockwise", "On this day", "One moment"),
      );
    }
    if (ctx.family === "small") return renderSmall(ctx, item);
    if (ctx.family === "medium") return renderMedium(ctx, item);
    return renderLarge(ctx, item);
  },
};
