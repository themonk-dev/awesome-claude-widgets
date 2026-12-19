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

// Destination Briefing: before a trip, the forecast for each trip day, public holidays and one
// tip for the city, written each morning by a scheduled task. The city opens in Apple Maps.

// The trip. Change these here and in the task's instructions.
const CITY = "Lisbon";
const START = "2026-12-23";
const END = "2026-12-27";
const DAY = 86400000;
const HOUR = 3600000;
const STALE_AFTER = 2 * DAY + HOUR; // two missed morning runs

const ui = designSystem("teal");

// The sky words the task may write, each with its icon.
const SKIES = {
  clear: { icon: "sun", word: "Clear" },
  partly: { icon: "cloud-sun", word: "Partly cloudy" },
  cloud: { icon: "cloud", word: "Cloudy" },
  fog: { icon: "cloud-fog", word: "Fog" },
  drizzle: { icon: "cloud-rain", word: "Drizzle" },
  rain: { icon: "cloud-rain", word: "Rain" },
  snow: { icon: "cloud-snow", word: "Snow" },
  storm: { icon: "cloud-lightning", word: "Storm" },
};

const clean = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const isDate = value => /^\d{4}-\d{2}-\d{2}$/.test(clean(value, 10));
// Days are whole days since 1970, read from a date or from a moment in the zone.
const dayOfDate = text =>
  Date.UTC(+text.slice(0, 4), +text.slice(5, 7) - 1, +text.slice(8, 10)) / DAY;

function today(ctx) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: ctx.timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(ctx.now);
  const part = type => Number(parts.find(item => item.type === type).value);
  return Date.UTC(part("year"), part("month") - 1, part("day")) / DAY;
}

const dateText = (ctx, text, options) =>
  new Date(dayOfDate(text) * DAY).toLocaleDateString(ctx.locale, { ...options, timeZone: "UTC" });

const degrees = (ctx, celsius) =>
  ctx.units.temperature === "fahrenheit"
    ? `${Math.round((celsius * 9) / 5 + 32)}°`
    : `${Math.round(celsius)}°`;

const mapsLink = city => `https://maps.apple.com/?q=${encodeURIComponent(city)}`;
const cityName = ctx => ctx.state.city || CITY;

// Where the trip stands today: days to go, the day of the trip, or over.
function standing(ctx) {
  const now = today(ctx);
  const first = dayOfDate(ctx.state.start);
  const last = dayOfDate(ctx.state.end);
  if (now < first) {
    const left = first - now;
    const text = left === 1 ? "Tomorrow" : `${left} days to go`;
    return { kind: "before", left, text, chip: left === 1 ? "Tomorrow" : `In ${left} days` };
  }
  if (now <= last) {
    const text = `Day ${now - first + 1} of ${last - first + 1}`;
    return { kind: "during", left: 0, text, chip: text };
  }
  return { kind: "after", left: -1, text: "Trip over", chip: "Trip over" };
}

const isStale = ctx => ctx.state.at > 0 && ctx.now - ctx.state.at >= STALE_AFTER;
const tripDates = ctx =>
  `${dateText(ctx, ctx.state.start, { day: "numeric", month: "short" })} to ${dateText(ctx, ctx.state.end, { day: "numeric", month: "short" })}`;

const cityTitle = (ctx, size) =>
  Link(
    mapsLink(cityName(ctx)),
    ui.text(cityName(ctx), size, "bold", { accentable: true, minScale: 0.7, ...fullWidth }),
  );

const skyIcon = (day, size = fontSize.title) =>
  Icon(SKIES[day.sky].icon, {
    font: size,
    style: "fill",
    color: ui.accent.text,
    label: SKIES[day.sky].word,
  });

// One trip day: weekday, sky and high, and the low on a panel. A holiday's weekday is in the accent.
function dayTile(ctx, day, withLow) {
  const holiday = ctx.state.holidays.some(item => item.date === day.date);
  const parts = [
    ui.text(
      dateText(ctx, day.date, { weekday: "short" }),
      fontSize.caption,
      holiday ? "bold" : "regular",
      {
        color: holiday ? ui.accent.text : palette.secondaryLabel,
      },
    ),
    skyIcon(day),
    ui.text(degrees(ctx, day.high), fontSize.body, "semibold", plain),
    withLow && day.low !== null
      ? ui.tertiary(degrees(ctx, day.low), fontSize.caption, plain)
      : null,
  ];
  if (!withLow) return VStack({ spacing: 4, maxWidth: "infinity" }, parts);
  return VStack(
    {
      spacing: 6,
      maxWidth: "infinity",
      padding: { vertical: 10 },
      background: { color: palette.label, opacity: 0.06 },
      cornerRadius: 12,
    },
    parts,
  );
}

const dayStrip = (ctx, count, withLow) =>
  HStack(
    { spacing: withLow ? 6 : 2, ...fullWidth },
    ctx.state.days.slice(0, count).map(day => dayTile(ctx, day, withLow)),
  );

function holidayLine(ctx) {
  const { holidays } = ctx.state;
  if (holidays.length === 0) return "No public holidays";
  const more = holidays.length > 1 ? ` and ${holidays.length - 1} more` : "";
  return `${holidays[0].name}${more}`;
}

const tipText = (ctx, size, lines) =>
  ui.text(ctx.state.tip.text, size, "semibold", { lineLimit: lines, ...fullWidth });

function holidayRow(ctx) {
  const { holidays } = ctx.state;
  return HStack(
    { spacing: 12, ...fullWidth },
    ui.badge("calendar-star", "Public holidays"),
    VStack(
      { align: "leading", spacing: 4, ...fullWidth },
      holidays.length
        ? holidays.map(item =>
            ui.text(
              `${item.name}, ${dateText(ctx, item.date, { weekday: "short", day: "numeric", month: "short" })}`,
              fontSize.body,
              "semibold",
            ),
          )
        : ui.secondary("No public holidays"),
    ),
  );
}

function tipRow(ctx, withSource) {
  const { tip } = ctx.state;
  if (!tip) return null;
  return HStack(
    { spacing: 12, ...fullWidth },
    ui.badge("lightbulb", "Tip"),
    VStack(
      { align: "leading", spacing: 4, ...fullWidth },
      tipText(ctx, fontSize.body, 2),
      withSource && tip.source ? ui.secondary(tip.source, fontSize.caption) : null,
    ),
  );
}

// The highs as a line over the trip days.
const highs = ctx =>
  VStack(
    { spacing: 8, ...fullWidth },
    ui.text("Highs", fontSize.title, "semibold", fullWidth),
    ui.curve(
      ctx.state.days.map(day =>
        ctx.units.temperature === "fahrenheit" ? (day.high * 9) / 5 + 32 : day.high,
      ),
      { height: 80 },
    ),
  );

// Before the first run, with no forecast yet, or after the trip.
function waiting(ctx, trip) {
  let note = "No forecast yet";
  if (trip.kind === "after") note = tripDates(ctx);
  else if (ctx.loadError && !ctx.state.at) note = "The briefing didn't load";
  else if (!ctx.state.at) note = "First briefing in the morning";
  else if (isStale(ctx)) note = "Old briefing";
  const small = ctx.family === "small";
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.icon(trip.kind === "after" ? "suitcase-rolling" : "airplane-tilt", fontSize.number, "Trip"),
    ui.space(8),
    cityTitle(ctx, small ? 20 : fontSize.number),
    ui.text(trip.text, small ? fontSize.body : fontSize.title, "semibold", {
      color: ui.accent.text,
    }),
    ui.secondary(note, small ? fontSize.caption : fontSize.body),
  );
}

function renderSmall(ctx, trip) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    cityTitle(ctx, 20),
    ui.text(trip.text, fontSize.body, "semibold", { color: ui.accent.text }),
    isStale(ctx) ? ui.secondary("Old briefing", fontSize.caption) : null,
    ui.space(4),
    dayStrip(ctx, 3, false),
  );
}

function renderMedium(ctx, trip) {
  return HStack(
    { ...ui.root, spacing: 16, align: "top" },
    VStack(
      { align: "leading", spacing: 6, width: 104, maxHeight: "infinity" },
      cityTitle(ctx, 22),
      ui.chip(trip.chip),
      isStale(ctx) ? ui.secondary("Old briefing", fontSize.caption) : null,
      ui.space(0),
      ui.tertiary(holidayLine(ctx), fontSize.caption, { lineLimit: 2 }),
    ),
    VStack(
      { align: "leading", spacing: 8, ...stretch },
      dayStrip(ctx, 5, false),
      ui.space(0),
      ctx.state.tip ? tipText(ctx, fontSize.caption, 2) : null,
    ),
  );
}

function renderLarge(ctx, trip) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack({ spacing: 8, ...fullWidth }, cityTitle(ctx, fontSize.hero), ui.chip(trip.chip)),
    ui.secondary(isStale(ctx) ? "Old briefing" : tripDates(ctx)),
    ui.gap(12),
    dayStrip(ctx, 5, true),
    extraLarge ? [ui.gap(16), highs(ctx)] : null,
    ui.space(12),
    holidayRow(ctx),
    ui.gap(12),
    tipRow(ctx, extraLarge),
  );
}

widget = {
  layout: 2,
  initialState: { at: 0, city: "", start: START, end: END, days: [], holidays: [], tip: null },
  refreshMinutes: 60,

  // The scheduled task writes data.json, which the iPhone keeps under "data".
  async load(ctx) {
    const data = storage.get("data", null) ?? {};
    const state = ctx.state;
    const at = Date.parse(data.at);
    state.at = Number.isNaN(at) ? 0 : at;
    state.city = clean(data.city, 30);
    state.start = isDate(data.start) ? clean(data.start, 10) : START;
    state.end = isDate(data.end) && clean(data.end, 10) >= state.start ? clean(data.end, 10) : END;
    if (state.end < state.start) state.end = state.start;
    state.days = (Array.isArray(data.days) ? data.days : [])
      .filter(day => isDate(day?.date) && typeof day.highC === "number")
      .slice(0, 7)
      .map(day => ({
        date: clean(day.date, 10),
        high: day.highC,
        low: typeof day.lowC === "number" ? day.lowC : null,
        sky: SKIES[day.kind] ? day.kind : "cloud",
      }));
    state.holidays = (Array.isArray(data.holidays) ? data.holidays : [])
      .filter(item => isDate(item?.date) && clean(item.name, 40))
      .slice(0, 2)
      .map(item => ({ date: clean(item.date, 10), name: clean(item.name, 40) }));
    const tip = clean(data.tip?.text, 120);
    state.tip = tip ? { text: tip, source: clean(data.tip.source, 40) } : null;
  },

  // Redraw after each of the next midnights, so the days to go move on, and when the data gets old.
  timeline(ctx) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: ctx.timeZone,
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      hourCycle: "h23",
    }).formatToParts(ctx.now);
    const part = type => Number(parts.find(item => item.type === type).value);
    const sinceMidnight = ((part("hour") * 60 + part("minute")) * 60 + part("second")) * 1000;
    const midnight = ctx.now - sinceMidnight - (ctx.now % 1000) + DAY + 1000;
    const times = [midnight, midnight + DAY, midnight + 2 * DAY];
    if (ctx.state.at) times.push(ctx.state.at + STALE_AFTER);
    return times
      .filter(at => at > ctx.now)
      .sort((a, b) => a - b)
      .map(at => ({ at, state: {} }));
  },

  render(ctx) {
    const trip = standing(ctx);
    if (ctx.state.days.length === 0 || trip.kind === "after") return waiting(ctx, trip);
    if (ctx.family === "small") return renderSmall(ctx, trip);
    if (ctx.family === "medium") return renderMedium(ctx, trip);
    return renderLarge(ctx, trip);
  },

  lockScreen: {
    circular: ctx => {
      const trip = standing(ctx);
      let value = "Done";
      if (trip.kind === "before") value = String(trip.left);
      if (trip.kind === "during") value = "Now";
      return VStack(
        { spacing: 0 },
        Text(value, { font: 20, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
        Text(trip.kind === "before" ? (trip.left === 1 ? "day" : "days") : "trip", {
          font: 13,
          lineLimit: 1,
        }),
      );
    },
    rectangular: ctx => {
      const trip = standing(ctx);
      const first = ctx.state.days[0];
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(cityName(ctx), { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(trip.text, { font: 15, lineLimit: 1 }),
        first
          ? Text(`${degrees(ctx, first.high)}, ${SKIES[first.sky].word.toLowerCase()}`, {
              font: 15,
              lineLimit: 1,
            })
          : null,
      );
    },
    inline: ctx => Text(`${cityName(ctx)}: ${standing(ctx).text.toLowerCase()}`),
  },
};
