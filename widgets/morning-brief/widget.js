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

// Morning Brief: a scheduled task writes a short brief each morning (meetings, mails to answer
// and Slack asks, a summary and the weather); the widget only draws it.

// Your Slack workspace's host, as in a message link. Put it in widget.json's hosts too.
const SLACK_HOST = "example.slack.com";
const STALE_AFTER = 2; // days without a new brief before it's marked old
const MOST_LINES = 5;
const DAY = 86400000;
const LINK_HOSTS = ["www.google.com", "calendar.google.com", "mail.google.com", SLACK_HOST];

const ui = designSystem("orange");
const KINDS = {
  meeting: { icon: "calendar", name: "Meeting" },
  mail: { icon: "envelope", name: "Mail" },
  slack: { icon: "chat", name: "Slack" },
  other: { icon: "sparkle", name: "Note" },
};
const SUMMARY = { icon: "sun-horizon", name: "Summary" };
const SKY_ICONS = {
  clear: "sun",
  partly: "cloud-sun",
  cloud: "cloud",
  fog: "cloud-fog",
  drizzle: "cloud-rain",
  rain: "cloud-rain",
  snow: "cloud-snow",
  storm: "cloud-lightning",
};
// What a first brief will hold, shown on large before the first run.
const PLAN = [
  ["meeting", "Today's meetings"],
  ["mail", "Mails to answer"],
  ["slack", "Slack mentions and DMs"],
  ["other", "The weather for the day"],
];

const cleanText = (value, most = 80) =>
  typeof value === "string" ? value.trim().slice(0, most) : "";
const count = value =>
  typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.round(value)) : null;
// Links open only on the hosts the widget lists.
const safeLink = value =>
  typeof value === "string" && LINK_HOSTS.some(host => value.startsWith(`https://${host}/`))
    ? value
    : "";
const plural = (number, word) => `${number} ${word}${number === 1 ? "" : "s"}`;

// The task can write less than asked, so every field is checked before it's kept.
function readBrief(data) {
  const at = Date.parse(data?.at);
  const weather = data?.weather;
  const lines = Array.isArray(data?.lines) ? data.lines : [];
  return {
    at: Number.isNaN(at) ? 0 : at,
    summary: cleanText(data?.summary),
    weather:
      typeof weather?.highC === "number" && Number.isFinite(weather.highC)
        ? {
            highC: weather.highC,
            sky: cleanText(weather.sky, 30),
            kind: SKY_ICONS[weather.kind] ? weather.kind : "cloud",
          }
        : null,
    counts: {
      meetings: count(data?.counts?.meetings),
      replies: count(data?.counts?.replies),
      mentions: count(data?.counts?.mentions),
    },
    lines: lines
      .filter(line => cleanText(line?.text))
      .slice(0, MOST_LINES)
      .map(line => ({
        kind: KINDS[line.kind] ? line.kind : "other",
        text: cleanText(line.text),
        link: safeLink(line.link),
      })),
  };
}

const isStale = ctx => ctx.state.at > 0 && ctx.now - ctx.state.at > STALE_AFTER * DAY;
const totals = ctx => {
  const { counts, lines } = ctx.state;
  const byKind = kind => lines.filter(line => line.kind === kind).length;
  return {
    meetings: counts.meetings ?? byKind("meeting"),
    replies: counts.replies ?? byKind("mail"),
    mentions: counts.mentions ?? byKind("slack"),
  };
};

const temperature = (ctx, celsius) =>
  ctx.units.temperature === "fahrenheit"
    ? `${Math.round((celsius * 9) / 5 + 32)}°F`
    : `${Math.round(celsius)}°C`;

const dayText = (ctx, width) =>
  new Intl.DateTimeFormat(ctx.locale, { weekday: width, timeZone: ctx.timeZone }).format(
    ctx.state.at,
  );

// The day of the brief with its weather, or how old it is.
function metaLine(ctx, { short = false } = {}) {
  if (isStale(ctx)) {
    return HStack(
      { spacing: 4, ...fullWidth },
      ui.secondary("From", fontSize.body, plain),
      Text(
        { date: ctx.state.at, style: "relative" },
        { font: 15, color: palette.secondaryLabel, lineLimit: 1 },
      ),
    );
  }
  const weather = ctx.state.weather;
  return HStack(
    { spacing: 6, ...fullWidth },
    ui.secondary(
      ctx.state.at ? dayText(ctx, short ? "short" : "long") : "Your morning",
      fontSize.body,
      fullWidth,
    ),
    weather
      ? HStack(
          { spacing: 4 },
          ui.icon(SKY_ICONS[weather.kind], fontSize.body, weather.sky || weather.kind),
          ui.text(
            `${temperature(ctx, weather.highC)}${weather.sky && !short ? `, ${weather.sky}` : ""}`,
            fontSize.body,
            "semibold",
            plain,
          ),
        )
      : null,
  );
}

const headline = ctx => {
  if (!ctx.state.at) return "No brief yet";
  if (ctx.state.summary) return ctx.state.summary;
  return ctx.state.lines.length
    ? `${plural(ctx.state.lines.length, "thing")} for today`
    : "Clear morning";
};

// A line with its kind's badge. The whole row opens the meeting, mail or thread.
function lineRow(line, { height, withKind }) {
  const kind = KINDS[line.kind];
  const body = HStack(
    { spacing: 10, height, ...fullWidth },
    ui.badge(kind.icon, kind.name),
    VStack(
      { align: "leading", spacing: 2, ...fullWidth },
      ui.text(line.text, fontSize.body, withKind ? "semibold" : "regular", { privacy: true }),
      withKind ? ui.secondary(kind.name, fontSize.caption) : null,
    ),
  );
  return line.link ? Link(line.link, body) : body;
}

function nothingNow(ctx) {
  if (ctx.state.at)
    return ui.empty("check-circle", ctx.state.summary || "Clear morning", "Nothing needs you");
  return ui.empty("sun-horizon", "No brief yet", "The first one comes in the morning");
}

// Small: the summary, then one line a page.
function renderSmall(ctx) {
  const pages = [
    ...(ctx.state.summary ? [{ kind: "summary", text: ctx.state.summary, link: "" }] : []),
    ...ctx.state.lines,
  ];
  return VStack(
    { ...ui.root, spacing: 0 },
    ui.header(isStale(ctx) ? "Old brief" : dayText(ctx, "short"), { icon: "sun-horizon" }),
    ui.gap(4),
    List(
      { id: "lines", spacing: 0 },
      pages.map(line => {
        const kind = KINDS[line.kind] ?? SUMMARY;
        const body = VStack(
          { align: "leading", spacing: 4, height: 94, ...fullWidth },
          ui.text(line.text, fontSize.body, "semibold", { lineLimit: 3, privacy: true }),
          ui.space(),
          HStack(
            { spacing: 6 },
            ui.badge(kind.icon, kind.name, { size: 22 }),
            ui.secondary(kind.name, fontSize.caption),
          ),
        );
        return line.link ? Link(line.link, body) : body;
      }),
    ),
  );
}

function renderMedium(ctx) {
  return VStack(
    { ...ui.root, spacing: 0 },
    metaLine(ctx, { short: true }),
    ui.gap(4),
    List(
      { id: "lines", spacing: 0 },
      ctx.state.lines.map(line => lineRow(line, { height: 52, withKind: true })),
    ),
  );
}

const tally = ctx => {
  const { meetings, replies, mentions } = totals(ctx);
  return HStack(
    { spacing: 12, ...fullWidth },
    [
      [meetings, "meetings"],
      [replies, "to answer"],
      [mentions, "on Slack"],
    ].map(([value, label]) =>
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.text(value, fontSize.hero, "bold", {
          color: value ? palette.label : palette.tertiaryLabel,
          accentable: true,
        }),
        ui.secondary(label),
      ),
    ),
  );
};

function renderLarge(ctx) {
  const extraLarge = ctx.family === "extraLarge";
  const { lines, at } = ctx.state;
  let body;
  if (lines.length) {
    body = List(
      { id: "lines", spacing: 0 },
      lines.map(line => lineRow(line, { height: extraLarge ? 56 : 44, withKind: extraLarge })),
    );
  } else if (at) {
    body = ui.empty("check-circle", "All clear", "Nothing needs you");
  } else {
    body = VStack(
      { spacing: 0, ...fullWidth },
      ui.text("Each morning", fontSize.title, "semibold", fullWidth),
      PLAN.map(([kind, text]) =>
        lineRow({ kind, text, link: "" }, { height: 40, withKind: false }),
      ),
    );
  }
  return VStack(
    { ...ui.root, spacing: 0 },
    metaLine(ctx),
    ui.gap(6),
    ui.text(headline(ctx), 20, "semibold", { lineLimit: 2, privacy: Boolean(ctx.state.summary) }),
    ui.gap(12),
    extraLarge && at ? [tally(ctx), ui.gap(16)] : null,
    body,
    ui.space(),
  );
}

widget = {
  layout: 2,
  initialState: {
    at: 0,
    summary: "",
    weather: null,
    counts: { meetings: null, replies: null, mentions: null },
    lines: [],
  },
  refreshMinutes: 30,

  // The iPhone keeps the task's newest data under "data".
  async load() {
    return readBrief(storage.get("data", null));
  },

  render(ctx) {
    const isLarge = ctx.family === "large" || ctx.family === "extraLarge";
    if (!isLarge && ctx.state.lines.length === 0) return VStack({ ...ui.root }, nothingNow(ctx));
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") return renderMedium(ctx);
    return renderLarge(ctx);
  },

  lockScreen: {
    circular: ctx =>
      VStack(
        { spacing: 0 },
        Icon("sun-horizon", { font: 17, label: "Morning brief" }),
        Text(ctx.state.at ? String(ctx.state.lines.length) : "–", { font: 20, weight: "semibold" }),
      ),
    rectangular: ctx =>
      VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text("Morning brief", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(ctx.state.at ? ctx.state.summary || "Clear morning" : "No brief yet", {
          font: 15,
          lineLimit: 2,
          privacy: Boolean(ctx.state.summary),
        }),
      ),
    inline(ctx) {
      if (!ctx.state.at) return Text("Morning brief");
      if (!ctx.state.lines.length) return Text("Clear morning");
      const { meetings, replies } = totals(ctx);
      return Text(`${plural(meetings, "meeting")}, ${plural(replies, "mail")}`);
    },
  },
};
