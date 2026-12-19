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

// Open the Windows: yes or no for airing the home now, from the outside temperature, rain and air
// quality where you are, and the next good hour.

// What counts as a good hour to open up.
const COLD = 6; // °C: colder than this is a no
const HOT = 27; // °C: warmer than this is a no
const WET = 40; // % chance of rain at or above this is a no
const AIR = 40; // European air quality index above this is a no (0 to 20 good, 20 to 40 fair)
const HOUR = 3600000;

const ui = designSystem("teal");

const VIEWS = [
  ["now", "Now"],
  ["next", "Next good hour"],
];

// The forecast's own time zone, so hours read as they do where you are.
const zoneOf = ctx => ctx.state.weather?.zone ?? ctx.timeZone;

const clockText = (ctx, ms) =>
  new Date(ms).toLocaleTimeString(ctx.locale, {
    hour: "numeric",
    minute: "2-digit",
    hour12: ctx.units.hours === 12,
    timeZone: zoneOf(ctx),
  });
const hourText = (ctx, ms) =>
  new Date(ms).toLocaleTimeString(ctx.locale, {
    hour: "numeric",
    hour12: ctx.units.hours === 12,
    timeZone: zoneOf(ctx),
  });
const dayKey = (ctx, ms) => new Intl.DateTimeFormat("en-CA", { timeZone: zoneOf(ctx) }).format(ms);

const degrees = (ctx, celsius) =>
  ctx.units.temperature === "fahrenheit"
    ? `${Math.round((celsius * 9) / 5 + 32)}°F`
    : `${Math.round(celsius)}°C`;

function airWord(index) {
  if (index === null) return "no air data";
  if (index <= 20) return "good";
  if (index <= 40) return "fair";
  if (index <= 60) return "moderate";
  if (index <= 80) return "poor";
  return "very poor";
}

// Why an hour is a no, or null when it is a good hour to open the windows.
function reason(ctx, hour) {
  if (hour.mm >= 0.1 || hour.rain >= WET) return "Rain likely";
  if (hour.temp < COLD) return `Too cold, ${degrees(ctx, hour.temp)}`;
  if (hour.temp > HOT) return `Too hot, ${degrees(ctx, hour.temp)}`;
  if (hour.aqi !== null && hour.aqi > AIR) return `Air is ${airWord(hour.aqi)}`;
  return null;
}

const hours = ctx => ctx.state.weather?.hours ?? [];
const thisHour = ctx =>
  hours(ctx).find(hour => hour.at <= ctx.now && ctx.now < hour.at + HOUR) ?? null;
const nextGood = ctx => hours(ctx).find(hour => hour.at > ctx.now && !reason(ctx, hour)) ?? null;
const ahead = (ctx, count) =>
  hours(ctx)
    .filter(hour => hour.at + HOUR > ctx.now)
    .slice(0, count);
const view = ctx => (ctx.state.view === "next" ? "next" : "now");

// The hero's three lines for the view shown.
function verdict(ctx) {
  const small = ctx.family === "small";
  const ask = small ? "Open now?" : "Open the windows?";
  const hour = thisHour(ctx);
  if (!hour) {
    const waiting = !ctx.state.weather && !ctx.loadError;
    return {
      label: ask,
      value: "-",
      line: waiting ? "Finding you" : "No forecast now",
      good: false,
    };
  }
  if (view(ctx) === "next") {
    const next = nextGood(ctx);
    if (!next) {
      return {
        label: small ? "Next good" : "Next good hour",
        value: "None soon",
        line: small ? "None in 2 days" : "Not in the next 2 days",
        good: false,
      };
    }
    const day = dayKey(ctx, next.at) === dayKey(ctx, ctx.now) ? "Today" : "Tomorrow";
    const air = small ? "" : `, air ${airWord(next.aqi)}`;
    return {
      label: small ? "Next good" : "Next good hour",
      value: clockText(ctx, next.at),
      line: `${day}, ${degrees(ctx, next.temp)}${air}`,
      good: true,
    };
  }
  const no = reason(ctx, hour);
  return {
    label: ask,
    value: no ? "No" : "Yes",
    line: no ?? `${degrees(ctx, hour.temp)}, air ${airWord(hour.aqi)}`,
    good: !no,
  };
}

const hero = (shown, size) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(shown.label),
    ui.text(shown.value, size, "bold", {
      color: shown.good ? ui.accent.text : palette.label,
      contentTransition: "numericText",
      accentable: true,
      minScale: 0.6,
    }),
    ui.secondary(shown.line, fontSize.body, { minScale: 0.8 }),
  );

// A round sign: open air for a yes, else what keeps the windows shut.
function sign(ctx, hour, size) {
  const no = hour ? reason(ctx, hour) : "unknown";
  let name = "wind";
  if (!hour) name = "question";
  else if (no?.startsWith("Rain")) name = "cloud-rain";
  else if (no?.startsWith("Too cold")) name = "thermometer-cold";
  else if (no?.startsWith("Too hot")) name = "thermometer-hot";
  else if (no) name = "smoke";
  return ZStack(
    { width: size, height: size },
    Circle({ fill: no ? palette.label : ui.accent.fill, opacity: no ? 0.08 : 0.18 }),
    Icon(name, {
      font: fontSize.number,
      style: "fill",
      color: no ? palette.secondaryLabel : ui.accent.text,
      label: no ? "Keep shut" : "Fresh air",
    }),
  );
}

const fact = (name, value) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(name),
    ui.text(value, fontSize.title, "semibold", { minScale: 0.8, ...plain }),
  );

function facts(ctx) {
  const hour = thisHour(ctx);
  return HStack(
    { spacing: 16, ...fullWidth },
    fact("Outside", hour ? `${degrees(ctx, hour.temp)}, rain ${hour.rain}%` : "-"),
    fact("Air index", hour?.aqi !== null && hour ? `${hour.aqi}, ${airWord(hour.aqi)}` : "-"),
  );
}

// One capsule per hour: a good hour tall and in the accent, a no hour short and faint.
function hourStrip(ctx, count, height) {
  const shown = ahead(ctx, count);
  if (shown.length === 0) return ui.gap(height + 22);
  return VStack(
    { spacing: 6, ...fullWidth },
    HStack(
      { spacing: 0, align: "bottom", height, maxWidth: "infinity" },
      shown.map((hour, index) => {
        const good = !reason(ctx, hour);
        return [
          index > 0 ? ui.space(2) : null,
          Capsule({
            fill: good ? ui.accent.fill : palette.label,
            opacity: good ? 1 : 0.15,
            width: 8,
            height: good ? height : Math.round(height * 0.35),
            accentable: good,
            label: `${hourText(ctx, hour.at)}, ${good ? "good" : "keep shut"}`,
          }),
        ];
      }),
    ),
    HStack(
      { spacing: 0, ...fullWidth },
      shown
        .filter((_, index) => index % 3 === 0)
        .map((hour, index) => [
          index > 0 ? ui.space(4) : null,
          ui.tertiary(hourText(ctx, hour.at)),
        ]),
    ),
  );
}

function hourRows(ctx, room) {
  const shown = ahead(ctx, ui.rowsThatFit(room, 40, 24));
  return shown.map(hour => {
    const no = reason(ctx, hour);
    return HStack(
      { spacing: 12, height: 40, ...fullWidth },
      ui.badge(no ? "x" : "check", no ? "No" : "Yes", { size: 28, done: Boolean(no) }),
      ui.text(clockText(ctx, hour.at), fontSize.body, "semibold", {
        width: 80,
        frameAlign: "leading",
        ...plain,
      }),
      ui.secondary(no ?? "Good to open", fontSize.body, fullWidth),
      ui.tertiary(degrees(ctx, hour.temp), fontSize.body, plain),
    );
  });
}

// A 32 pt round target, so the small glyph is easy to tap.
const refreshButton = Button(
  { action: "refresh" },
  ZStack(
    { width: 32, height: 32 },
    Circle({ fill: palette.label, opacity: 0.06 }),
    Icon("arrow-clockwise", {
      font: fontSize.caption,
      weight: "semibold",
      color: palette.secondaryLabel,
      label: "Refresh",
    }),
  ),
);

const viewTabs = ctx => ui.tabs(VIEWS, view(ctx), "show");

function renderSmall(ctx) {
  const other = view(ctx) === "now" ? "next" : "now";
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    hero(verdict(ctx), view(ctx) === "now" ? fontSize.hero : fontSize.number),
    ui.space(6),
    ui.primaryButton("toggle", {
      icon: other === "next" ? "clock" : "wind",
      title: other === "next" ? "Next good" : "Now",
      label: other === "next" ? "Show the next good hour" : "Show now",
    }),
  );
}

function renderMedium(ctx) {
  const shownHour = view(ctx) === "next" ? nextGood(ctx) : thisHour(ctx);
  return HStack(
    { ...ui.root, spacing: 16, align: "top" },
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      hero(verdict(ctx), fontSize.hero),
      ui.space(6),
      viewTabs(ctx),
    ),
    VStack(
      { align: "trailing", spacing: 0, width: 64, maxHeight: "infinity" },
      refreshButton,
      ui.space(4),
      sign(ctx, shownHour, 56),
    ),
  );
}

function renderLarge(ctx) {
  const extraLarge = ctx.family === "extraLarge";
  const top = HStack(
    { spacing: 8, align: "top", ...fullWidth },
    hero(verdict(ctx), 48),
    refreshButton,
  );
  if (extraLarge) {
    return VStack(
      { ...ui.root, spacing: 0 },
      top,
      ui.gap(16),
      facts(ctx),
      ui.gap(16),
      ui.header("Hour by hour"),
      hourRows(ctx, ctx.height - 40 - 100 - 16 - 46 - 16 - 24 - 16 - 28),
      ui.space(16),
      viewTabs(ctx),
    );
  }
  return VStack(
    { ...ui.root, spacing: 0 },
    top,
    ui.gap(16),
    facts(ctx),
    ui.gap(16),
    ui.text("Next 12 hours", fontSize.title, "semibold", fullWidth),
    ui.gap(8),
    hourStrip(ctx, 12, 44),
    ui.space(12),
    viewTabs(ctx),
  );
}

async function getJson(url) {
  const reply = await fetch(url);
  if (!reply.ok) throw new Error(`Open-Meteo answered ${reply.status}`);
  return reply.json();
}

widget = {
  layout: 2,
  initialState: { weather: null, view: "now" },
  refreshMinutes: 60,

  async load(ctx) {
    const here = await location.current({ maxAge: 1800 });
    // Two decimals is about a kilometre: close enough for weather, and no closer.
    const place =
      `latitude=${here.latitude.toFixed(2)}&longitude=${here.longitude.toFixed(2)}` +
      "&forecast_days=2&timezone=auto&timeformat=unixtime";
    const [forecast, air] = await Promise.all([
      getJson(
        `https://api.open-meteo.com/v1/forecast?${place}&hourly=temperature_2m,precipitation_probability,precipitation`,
      ),
      getJson(`https://air-quality-api.open-meteo.com/v1/air-quality?${place}&hourly=european_aqi`),
    ]);
    const hourly = forecast?.hourly;
    if (!Array.isArray(hourly?.time)) throw new Error("Open-Meteo sent no hours");
    const airAt = new Map(
      (air?.hourly?.time ?? []).map((time, index) => [
        time,
        air.hourly.european_aqi?.[index] ?? null,
      ]),
    );
    const number = (list, index) => (typeof list?.[index] === "number" ? list[index] : 0);
    ctx.state.weather = {
      zone: typeof forecast.timezone === "string" ? forecast.timezone : ctx.timeZone,
      hours: hourly.time.slice(0, 48).map((time, index) => {
        const aqi = airAt.get(time);
        return {
          at: time * 1000,
          temp: number(hourly.temperature_2m, index),
          rain: Math.round(number(hourly.precipitation_probability, index)),
          mm: number(hourly.precipitation, index),
          aqi: typeof aqi === "number" ? Math.round(aqi) : null,
        };
      }),
    };
  },

  // Redraw at the start of each hour.
  timeline(ctx) {
    const start = Math.floor(ctx.now / HOUR) * HOUR;
    return Array.from({ length: 6 }, (_, index) => ({
      at: start + (index + 1) * HOUR + 1000,
      state: {},
    }));
  },

  actions: {
    show(ctx, args) {
      ctx.state.view = args?.value === "next" ? "next" : "now";
    },
    toggle(ctx) {
      ctx.state.view = view(ctx) === "now" ? "next" : "now";
    },
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") return renderMedium(ctx);
    return renderLarge(ctx);
  },

  lockScreen: {
    circular: ctx => {
      const hour = thisHour(ctx);
      let value = "-";
      if (hour) value = reason(ctx, hour) ? "No" : "Yes";
      return VStack(
        { spacing: 0 },
        Icon("wind", { font: 17, label: "Windows" }),
        Text(value, { font: 15, weight: "semibold", lineLimit: 1 }),
      );
    },
    rectangular: ctx => {
      const hour = thisHour(ctx);
      const next = nextGood(ctx);
      const no = hour ? reason(ctx, hour) : null;
      let title = "Windows";
      if (hour) title = no ? "Windows: keep shut" : "Windows: open now";
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(title, { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
        Text(
          hour ? (no ?? `${degrees(ctx, hour.temp)}, air ${airWord(hour.aqi)}`) : "No forecast yet",
          {
            font: 15,
            lineLimit: 1,
            minScale: 0.6,
          },
        ),
        Text(next ? `Next good ${clockText(ctx, next.at)}` : "No good hour soon", {
          font: 15,
          lineLimit: 1,
          minScale: 0.6,
        }),
      );
    },
    inline: ctx => {
      const hour = thisHour(ctx);
      if (!hour) return Text("Open the windows?");
      return Text(reason(ctx, hour) ? "Windows: keep shut" : "Windows: open now");
    },
  },
};
