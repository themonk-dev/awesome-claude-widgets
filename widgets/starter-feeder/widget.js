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

// Starter Feeder: hours since you fed your sourdough starter, with a Fed button.

const EVERY = 12; // hours between feeds; 12 on the counter, about 168 in the fridge

const ui = designSystem("orange");

const HOUR = 3600000;
const DAY = 24 * HOUR;
const KEPT = 40; // feeds kept
const SOON = Math.round(EVERY * 0.67); // from here the starter is getting hungry

const timeText = (ctx, ms) =>
  new Date(ms).toLocaleTimeString(ctx.locale, {
    hour: "numeric",
    minute: "2-digit",
    hour12: ctx.units.hours === 12,
    timeZone: ctx.timeZone,
  });
const dayKey = (ms, timeZone) => new Date(ms).toLocaleDateString("en-CA", { timeZone });

const lastFeed = ctx => ctx.state.feeds.at(-1) ?? null;
const hoursSince = ctx =>
  lastFeed(ctx) === null ? null : Math.max(0, Math.floor((ctx.now - lastFeed(ctx)) / HOUR));
const hunger = ctx =>
  lastFeed(ctx) === null ? 0 : toShare((ctx.now - lastFeed(ctx)) / (EVERY * HOUR));
const hoursText = ctx => (lastFeed(ctx) === null ? "-" : `${hoursSince(ctx)} h`);
const canUndo = ctx => lastFeed(ctx) !== null && ctx.now - lastFeed(ctx) < EVERY * HOUR;

function verdict(ctx) {
  const hours = hoursSince(ctx);
  if (hours === null) return "Not fed yet";
  if (hours < 1) return "Just fed";
  if (hours < SOON) return "Rising";
  return hours < EVERY ? "Feed soon" : "Hungry, feed now";
}
const nextLine = ctx =>
  lastFeed(ctx) === null
    ? "Waits for the first feed"
    : `Next feed ${timeText(ctx, lastFeed(ctx) + EVERY * HOUR)}`;

const hungerRing = (ctx, diameter, center) => ui.ring(diameter, hunger(ctx), center);
const jar = () => ui.icon("jar", 40, "Starter");

const controls = (ctx, withTitle) =>
  HStack(
    { spacing: 8, ...fullWidth },
    ui.iconButton("undo", { icon: "arrow-bend-up-left", label: "Undo", enabled: canUndo(ctx) }),
    ui.primaryButton("fed", {
      icon: "check",
      title: withTitle ? "Fed" : undefined,
      label: "Mark the starter fed",
    }),
  );

const summary = ctx => ui.hero("Starter, since fed", hoursText(ctx), verdict(ctx));

// Feeds on each of the last 7 days, today last.
function week(ctx, height) {
  const days = Array.from({ length: 7 }, (_, index) => ctx.now - (6 - index) * DAY);
  const perDay = days.map(ms => {
    const key = dayKey(ms, ctx.timeZone);
    return ctx.state.feeds.filter(at => dayKey(at, ctx.timeZone) === key).length;
  });
  const weekday = width => ms =>
    new Date(ms).toLocaleDateString(ctx.locale, { weekday: width, timeZone: ctx.timeZone });
  return VStack(
    { spacing: 8, ...fullWidth },
    ui.text("Feeds, last 7 days", fontSize.title, "semibold", fullWidth),
    ui.columns(perDay, {
      max: Math.max(2, ...perDay),
      height,
      current: 6,
      labels: days.map(weekday("narrow")),
      names: days.map(weekday("long")),
    }),
  );
}

// Recent feeds, newest first, with the gap since the one before. Before the first feed, how
// to read the hours.
function recent(ctx, room) {
  const feeds = ctx.state.feeds.slice(-12).reverse();
  if (feeds.length === 0) {
    return VStack(
      { spacing: 0, ...fullWidth },
      ui.header("How the hours read"),
      [
        ["drop", `Under ${SOON} h`, "Rising"],
        ["timer", `${SOON} to ${EVERY} h`, "Feed soon"],
        ["warning", `${EVERY} h and over`, "Hungry, feed now"],
      ].map(([icon, span, word]) => ui.row(span, { lead: ui.badge(icon, word), value: word })),
    );
  }
  const height = Math.max(36, Math.min(44, Math.floor(room / Math.min(feeds.length, 6))));
  return List(
    { id: "feeds", spacing: 0 },
    ui.header("Recent feeds"),
    feeds.map((at, index) => {
      const before = feeds[index + 1];
      const gap = !before
        ? "First feed"
        : at - before < HOUR
          ? "Under 1 h later"
          : `${Math.round((at - before) / HOUR)} h later`;
      const day = new Date(at).toLocaleDateString(ctx.locale, {
        weekday: "short",
        timeZone: ctx.timeZone,
      });
      return ui.row(`${day} ${timeText(ctx, at)}`, {
        lead: ui.badge("check", "Fed", { size: 28, done: index > 0 }),
        detail: gap,
        height,
      });
    }),
  );
}

function renderSmall(ctx) {
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 8, align: "top", ...fullWidth },
      ui.hero("Starter", hoursText(ctx), lastFeed(ctx) === null ? "no feeds" : "since fed"),
      hungerRing(ctx, 44),
    ),
    ui.space(8),
    controls(ctx, false),
  );
}

function renderLarge(ctx) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 16, ...fullWidth },
      VStack(
        { align: "leading", spacing: 8, ...fullWidth },
        summary(ctx),
        ui.secondary(nextLine(ctx)),
      ),
      hungerRing(ctx, 108, jar()),
    ),
    ui.gap(16),
    week(ctx, extraLarge ? 72 : 64),
    ui.gap(16),
    extraLarge ? [recent(ctx, 176), ui.gap(16)] : ui.space(),
    controls(ctx, true),
  );
}

widget = {
  layout: 2,
  initialState: { feeds: [] },
  refreshMinutes: 360,

  // The hours move on the hour after a feed, and the week at midnight.
  timeline(ctx) {
    const from = lastFeed(ctx) ?? Math.floor(ctx.now / HOUR) * HOUR;
    const first = from + Math.max(1, Math.ceil((ctx.now - from) / HOUR)) * HOUR;
    const hourly = Array.from({ length: 13 }, (_, index) => first + index * HOUR + 1000);
    const date = new Date(ctx.now);
    const midnights = [1, 2, 3].map(
      days => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days).getTime() + 1000,
    );
    return [...hourly, ...midnights].sort((a, b) => a - b).map(at => ({ at, state: {} }));
  },

  actions: {
    fed(ctx) {
      ctx.state.feeds = [...ctx.state.feeds, ctx.now].slice(-KEPT);
    },
    undo(ctx) {
      if (canUndo(ctx)) ctx.state.feeds = ctx.state.feeds.slice(0, -1);
    },
  },

  render(ctx) {
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") {
      return HStack(
        { ...ui.root, spacing: 16 },
        VStack(
          { align: "leading", spacing: 0, ...stretch },
          summary(ctx),
          ui.space(8),
          controls(ctx, true),
        ),
        hungerRing(ctx, 108, jar()),
      );
    }
    return renderLarge(ctx);
  },

  lockScreen: {
    circular: ctx =>
      Gauge({
        value: Math.min(hoursSince(ctx) ?? 0, EVERY),
        max: EVERY,
        valueLabel: lastFeed(ctx) === null ? "-" : `${hoursSince(ctx)}h`,
        label: "Starter",
        style: "circularCapacity",
      }),
    rectangular: ctx =>
      VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("jar", { font: 14, style: "fill" }),
          Text("Starter", { font: 15, weight: "semibold" }),
        ),
        Text(lastFeed(ctx) === null ? "Not fed yet" : `Fed ${hoursSince(ctx)} h ago`, {
          font: 15,
          lineLimit: 1,
        }),
        Progress({ value: Math.min(hoursSince(ctx) ?? 0, EVERY), total: EVERY }),
      ),
    inline: ctx =>
      Text(lastFeed(ctx) === null ? "Starter not fed yet" : `Starter fed ${hoursSince(ctx)} h ago`),
  },

  control: ctx => ({
    title: "Starter fed",
    value: lastFeed(ctx) === null ? "Not fed yet" : `Fed ${timeText(ctx, lastFeed(ctx))}`,
    icon: "check",
    action: "fed",
  }),
};
