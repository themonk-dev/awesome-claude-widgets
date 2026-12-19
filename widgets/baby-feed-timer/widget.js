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

// Baby Feed Timer: a live timer since the last feed, with Left, Right and Bottle to log one.

const RING_HOURS = 3; // the ring fills over this many hours after a feed
const KEEP_DAYS = 7; // feeds older than this are dropped
const MINUTE = 60000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const ui = designSystem("pink");

const KINDS = { left: "Left", right: "Right", bottle: "Bottle" };
const SHORT = { left: "L", right: "R", bottle: "B" };

function zoneParts(ms, timeZone) {
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hourCycle: "h23",
  });
  const out = {};
  for (const { type, value } of format.formatToParts(ms)) {
    if (type !== "literal") out[type] = Number(value);
  }
  return out;
}

// Whole days since 1970 for the calendar day a moment falls on in the zone.
const dayIndex = (ms, timeZone) => {
  const { year, month, day } = zoneParts(ms, timeZone);
  return Date.UTC(year, month - 1, day) / DAY;
};

function nextMidnight(ms, timeZone) {
  const { hour, minute, second } = zoneParts(ms, timeZone);
  return ms - ((hour * 60 + minute) * 60 + second) * 1000 - (ms % 1000) + DAY;
}

const timeOf = (ctx, ms) =>
  new Date(ms).toLocaleTimeString(ctx.locale, {
    hour: "numeric",
    minute: "2-digit",
    hour12: ctx.units.hours === 12,
    timeZone: ctx.timeZone,
  });

// The time of a feed, with its weekday when it wasn't today.
function stamp(ctx, ms) {
  if (dayIndex(ms, ctx.timeZone) === dayIndex(ctx.now, ctx.timeZone)) return timeOf(ctx, ms);
  const weekday = new Date(ms).toLocaleDateString(ctx.locale, {
    weekday: "short",
    timeZone: ctx.timeZone,
  });
  return `${weekday} ${timeOf(ctx, ms)}`;
}

function gapText(ms) {
  const minutes = Math.max(0, Math.round(ms / MINUTE));
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;
}

const feedCount = count => `${count} ${count === 1 ? "feed" : "feeds"}`;

const feeds = ctx => ctx.state.feeds.filter(feed => feed.at <= ctx.now);
const lastFeed = ctx => feeds(ctx).at(-1) ?? null;
const feedsToday = ctx => {
  const today = dayIndex(ctx.now, ctx.timeZone);
  return feeds(ctx).filter(feed => dayIndex(feed.at, ctx.timeZone) === today);
};

// The breast due next is the other one from the last breast feed. Bottles don't change it.
function nextSide(ctx) {
  const lastBreast = feeds(ctx)
    .filter(feed => feed.kind !== "bottle")
    .at(-1);
  return lastBreast?.kind === "left" ? "right" : "left";
}

function lastLine(ctx) {
  const last = lastFeed(ctx);
  if (!last) return "Log the first feed";
  const today = feedsToday(ctx).length;
  const line = `${KINDS[last.kind]} at ${timeOf(ctx, last.at)}`;
  return today > 0 ? `${line}, ${feedCount(today)} today` : line;
}

// A live count up from the last feed, or a dash before the first one.
const sinceLast = (ctx, size) => {
  const last = lastFeed(ctx);
  return last
    ? ui.timer(last.at, { size })
    : ui.text("-", size, "bold", { color: ui.accent.text, accentable: true });
};

const summary = (ctx, size) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary("Since last feed"),
    sinceLast(ctx, size),
    ui.secondary(lastLine(ctx), fontSize.body, { padding: { top: 2 } }),
  );

// One capsule per kind. The side due next is filled; the others are outlined.
function sideButton(ctx, kind, height = 40) {
  const due = kind === nextSide(ctx);
  return Button(
    { action: "feed", args: { kind } },
    ui.text(KINDS[kind], fontSize.body, "semibold", {
      color: due ? palette.background : palette.label,
      label: due ? `${KINDS[kind]}, due next` : KINDS[kind],
      height,
      maxWidth: "infinity",
      clip: "capsule",
      textAlign: "center",
      ...(due
        ? { background: palette.label }
        : { border: { color: { color: palette.label, opacity: 0.25 }, width: 1 } }),
    }),
  );
}

const undoButton = ctx =>
  ui.iconButton("undo", {
    icon: "arrow-bend-up-left",
    label: "Undo the last feed",
    enabled: feeds(ctx).length > 0,
  });

const allButtons = ctx =>
  HStack(
    { spacing: 8, ...fullWidth },
    undoButton(ctx),
    Object.keys(KINDS).map(kind => sideButton(ctx, kind)),
  );

// The ring fills over RING_HOURS from the last feed; the side due next sits in its middle.
function dial(ctx, diameter) {
  const last = lastFeed(ctx);
  const side = nextSide(ctx);
  return ui.ring(
    diameter,
    last ? (ctx.now - last.at) / (RING_HOURS * HOUR) : 0,
    ui.text(SHORT[side], fontSize.number, "bold", {
      color: ui.accent.text,
      label: `${KINDS[side]} due next`,
    }),
  );
}

const mark = feed =>
  feed.kind === "bottle"
    ? ui.badge("drop", "Bottle")
    : ui.letter(SHORT[feed.kind], { label: KINDS[feed.kind] });

function feedRows(ctx, room) {
  const all = feeds(ctx);
  const shown = all.slice(-ui.rowsThatFit(room, 44)).reverse();
  return shown.map(feed => {
    const before = all[all.indexOf(feed) - 1];
    return ui.row(KINDS[feed.kind], {
      lead: mark(feed),
      detail: before ? `${gapText(feed.at - before.at)} after the one before` : "First logged",
      value: stamp(ctx, feed.at),
    });
  });
}

function week(ctx) {
  const today = dayIndex(ctx.now, ctx.timeZone);
  const days = Array.from({ length: 7 }, (_, index) => today - 6 + index);
  const counts = days.map(
    day => feeds(ctx).filter(feed => dayIndex(feed.at, ctx.timeZone) === day).length,
  );
  const weekday = width => day =>
    new Date(day * DAY).toLocaleDateString(ctx.locale, { weekday: width, timeZone: "UTC" });
  return VStack(
    { spacing: 8, ...fullWidth },
    ui.text("Feeds a day", fontSize.title, "semibold", fullWidth),
    ui.columns(counts, {
      max: Math.max(8, ...counts),
      height: 56,
      current: 6,
      labels: days.map(weekday("narrow")),
      names: days.map(weekday("long")),
    }),
  );
}

function renderSmall(ctx) {
  const last = lastFeed(ctx);
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.secondary("Last feed"),
    sinceLast(ctx, fontSize.number),
    ui.secondary(last ? `${KINDS[last.kind]} ${timeOf(ctx, last.at)}` : "None yet", fontSize.body, {
      padding: { top: 2 },
    }),
    ui.space(8),
    HStack({ spacing: 8 }, undoButton(ctx), sideButton(ctx, nextSide(ctx))),
  );
}

function renderMedium(ctx) {
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack({ spacing: 12, ...fullWidth }, summary(ctx, fontSize.number), dial(ctx, 72)),
    ui.space(8),
    allButtons(ctx),
  );
}

function renderLarge(ctx) {
  const extraLarge = ctx.family === "extraLarge";
  const top = 90 + 16 + 40 + 16 + (extraLarge ? 100 + 16 : 0);
  const rows = feeds(ctx).length
    ? feedRows(ctx, ctx.height - 40 - top - 24)
    : [ui.empty("baby", "No feeds logged yet", "Tap Left, Right or Bottle when a feed starts")];
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack({ spacing: 16, ...fullWidth }, summary(ctx, fontSize.hero), dial(ctx, 90)),
    ui.gap(16),
    allButtons(ctx),
    ui.gap(16),
    extraLarge ? [week(ctx), ui.gap(16)] : null,
    feeds(ctx).length ? ui.header(`Today, ${feedCount(feedsToday(ctx).length)}`) : null,
    rows,
    ui.space(0),
  );
}

widget = {
  layout: 2,
  initialState: { feeds: [] },
  refreshMinutes: 720,

  // Redraw each hour after the last feed, so the ring moves, and at the next midnights.
  timeline(ctx) {
    const last = lastFeed(ctx);
    const hours = last
      ? Array.from({ length: RING_HOURS }, (_, index) => last.at + (index + 1) * HOUR)
      : [];
    const midnight = nextMidnight(ctx.now, ctx.timeZone);
    return [...hours, midnight, midnight + DAY]
      .filter(at => at > ctx.now)
      .sort((a, b) => a - b)
      .map(at => ({ at, state: {} }));
  },

  actions: {
    feed(ctx, args) {
      const kind = args?.kind;
      if (!KINDS[kind]) return;
      const kept = ctx.state.feeds.filter(feed => feed.at > ctx.now - KEEP_DAYS * DAY);
      ctx.state.feeds = [...kept, { at: ctx.now, kind }].slice(-200);
    },
    undo(ctx) {
      ctx.state.feeds = ctx.state.feeds.slice(0, -1);
    },
  },

  render(ctx) {
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") return renderMedium(ctx);
    return renderLarge(ctx);
  },

  lockScreen: {
    circular: ctx => {
      const last = lastFeed(ctx);
      return VStack(
        { spacing: 0 },
        Icon("baby", { font: 17, label: "Last feed" }),
        last
          ? Text({ date: last.at, style: "timer" }, { font: 13, weight: "semibold", ...plain })
          : Text("-", { font: 15, weight: "semibold" }),
      );
    },
    rectangular: ctx => {
      const last = lastFeed(ctx);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("baby", { font: 14 }),
          Text("Since last feed", { font: 15, weight: "semibold", lineLimit: 1 }),
        ),
        last
          ? Text(
              { date: last.at, style: "timer" },
              { font: 15, lineLimit: 1, monospacedDigit: true },
            )
          : Text("No feed logged", { font: 15, lineLimit: 1 }),
        Text(
          last ? `${KINDS[last.kind]} at ${timeOf(ctx, last.at)}` : `Next: ${KINDS[nextSide(ctx)]}`,
          {
            font: 15,
            lineLimit: 1,
          },
        ),
      );
    },
    inline: ctx => {
      const last = lastFeed(ctx);
      return last
        ? Text(`${KINDS[last.kind]} feed at ${timeOf(ctx, last.at)}`)
        : Text("No feed logged yet");
    },
  },

  control: ctx => ({
    title: `Log ${KINDS[nextSide(ctx)]}`,
    value: lastFeed(ctx) ? `Last: ${KINDS[lastFeed(ctx).kind]}` : "None yet",
    icon: "baby",
    action: "feed",
    args: { kind: nextSide(ctx) },
  }),
};
