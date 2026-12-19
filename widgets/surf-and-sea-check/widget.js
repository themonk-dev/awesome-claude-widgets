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

// Surf and Sea Check: wave height, wave period and water temperature at one beach, now or
// tomorrow, from the Open-Meteo marine forecast.

const BEACH = { name: "Brighton", latitude: 50.82, longitude: -0.14 };
const NOON = 12; // the hour of tomorrow to show, 0 to 23

const ui = designSystem("blue");

const API = "https://marine-api.open-meteo.com/v1/marine";
const HOUR = 3600000;
const VIEWS = [
  ["now", "Now"],
  ["tomorrow", "Tomorrow"],
];

// Times are told in the beach's own time zone.
const zoneOf = ctx => ctx.state.forecast?.zone ?? ctx.timeZone;
const usesFeet = ctx => ctx.units.temperature === "fahrenheit";

function clockText(ctx, ms, short = false) {
  const twelve = ctx.units.hours === 12;
  const text = new Intl.DateTimeFormat(ctx.locale, {
    hour: "numeric",
    minute: "2-digit",
    hourCycle: twelve ? "h12" : "h23",
    timeZone: zoneOf(ctx),
  }).format(ms);
  return short && twelve ? text.replace(":00", "") : text;
}

const dayKey = (ctx, ms) => new Date(ms).toLocaleDateString("en-CA", { timeZone: zoneOf(ctx) });
const hourOf = (ctx, ms) =>
  Number(
    new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      hourCycle: "h23",
      timeZone: zoneOf(ctx),
    }).format(ms),
  );

const present = value => typeof value === "number" && Number.isFinite(value);
const waveText = (ctx, metres) => {
  if (!present(metres)) return "–";
  return usesFeet(ctx) ? `${(metres * 3.281).toFixed(1)} ft` : `${metres.toFixed(1)} m`;
};
const waterText = (ctx, celsius) => {
  if (!present(celsius)) return "–";
  return usesFeet(ctx) ? `${Math.round((celsius * 9) / 5 + 32)}°F` : `${Math.round(celsius)}°C`;
};
const periodText = seconds => (present(seconds) ? `${Math.round(seconds)} s` : "–");

function sizeWord(metres) {
  if (!present(metres)) return "No data";
  if (metres < 0.3) return "Flat";
  if (metres < 0.8) return "Small";
  if (metres < 1.5) return "Good size";
  return metres < 2.5 ? "Big" : "Very big";
}

// Long periods make clean waves; short ones are choppy.
function cleanWord(seconds) {
  if (!present(seconds)) return "";
  if (seconds >= 10) return "clean";
  return seconds >= 7 ? "fair" : "choppy";
}

const hoursOf = ctx => ctx.state.forecast?.hours ?? [];

// The hour on show: this hour, or tomorrow at NOON.
function shownHour(ctx) {
  const hours = hoursOf(ctx);
  if (ctx.state.view === "now") {
    const current = hours.findLast(hour => hour.at <= ctx.now);
    return current && ctx.now - current.at < HOUR ? current : null;
  }
  const tomorrow = dayKey(ctx, ctx.now + 24 * HOUR);
  return (
    hours.find(hour => dayKey(ctx, hour.at) === tomorrow && hourOf(ctx, hour.at) === NOON) ?? null
  );
}

const whenText = ctx =>
  ctx.state.view === "now"
    ? "Now"
    : `Tomorrow ${clockText(ctx, shownHour(ctx)?.at ?? ctx.now, true)}`;

// 24 hours of the forecast around the hour on show.
function dayOf(ctx) {
  const shown = shownHour(ctx);
  const from = ctx.state.view === "now" ? ctx.now - HOUR : (shown?.at ?? ctx.now) - 8 * HOUR;
  return hoursOf(ctx)
    .filter(hour => hour.at >= from)
    .slice(0, 24);
}

// Parts

const fact = (label, value) =>
  VStack(
    { align: "leading", spacing: 2 },
    ui.secondary(label),
    ui.text(value, fontSize.title, "semibold", { ...plain, minScale: 0.8 }),
  );

const facts = (ctx, hour) =>
  HStack(
    { spacing: 16, ...fullWidth },
    fact("Wave period", periodText(hour?.period)),
    fact("Water", waterText(ctx, hour?.water)),
    ui.space(),
  );

function waveCurve(ctx, height) {
  const hours = dayOf(ctx);
  if (hours.length < 2) return ui.gap(height);
  return ui.curve(
    hours.map(hour => (present(hour.wave) ? hour.wave : 0)),
    { height },
  );
}

const hourMarks = ctx =>
  HStack(
    { spacing: 0, ...fullWidth },
    dayOf(ctx)
      .filter((_, index) => index % 6 === 0)
      .map(hour => ui.tertiary(clockText(ctx, hour.at, true), fontSize.caption, fullWidth)),
  );

const viewTabs = ctx => ui.tabs(VIEWS, ctx.state.view, "show");

function heading(ctx, hour, big) {
  let status = ctx.state.forecast ? "No forecast for this hour" : "Loading the forecast";
  if (hour) status = [sizeWord(hour.wave), cleanWord(hour.period)].filter(Boolean).join(", ");
  return ui.hero(
    big ? `${BEACH.name}, ${whenText(ctx).toLowerCase()}` : whenText(ctx),
    waveText(ctx, hour?.wave),
    big ? status : undefined,
  );
}

const hourRow = (ctx, hour) =>
  HStack(
    { spacing: 12, height: 40, ...fullWidth },
    ui.text(clockText(ctx, hour.at), fontSize.body, "semibold", {
      width: 84,
      frameAlign: "leading",
      ...plain,
    }),
    ui.text(waveText(ctx, hour.wave), fontSize.body, "semibold", {
      width: 64,
      frameAlign: "leading",
      ...plain,
    }),
    ui.secondary(periodText(hour.period), fontSize.body, fullWidth),
    ui.tertiary(waterText(ctx, hour.water), fontSize.body, plain),
  );

const everyThreeHours = ctx =>
  List(
    { id: "hours", spacing: 0 },
    Header({ height: 28 }, ui.header("Every 3 hours", { icon: "waves" })),
    dayOf(ctx)
      .filter((_, index) => index % 3 === 0)
      .map(hour => hourRow(ctx, hour)),
  );

function renderSmall(ctx, hour) {
  const other = ctx.state.view === "now" ? "tomorrow" : "now";
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.secondary(ctx.state.view === "now" ? "Waves now" : "Tomorrow", fontSize.body, fullWidth),
    ui.text(waveText(ctx, hour?.wave), fontSize.hero, "bold", { minScale: 0.7, ...fullWidth }),
    ui.secondary(
      `${periodText(hour?.period)}, water ${waterText(ctx, hour?.water)}`,
      fontSize.body,
      {
        minScale: 0.8,
        ...fullWidth,
      },
    ),
    ui.space(4),
    HStack(
      { spacing: 8, ...fullWidth },
      ui.tertiary(BEACH.name, fontSize.caption, fullWidth),
      ui.quietButton("show", {
        icon: other === "now" ? "clock" : "calendar-blank",
        label: other === "now" ? "Show the waves now" : "Show tomorrow's waves",
        args: { value: other },
      }),
    ),
  );
}

function renderMedium(ctx, hour) {
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 16, align: "top", ...fullWidth },
      heading(ctx, hour, false),
      fact("Period", periodText(hour?.period)),
      fact("Water", waterText(ctx, hour?.water)),
    ),
    ui.space(6),
    HStack(
      { spacing: 12, align: "bottom", ...fullWidth },
      VStack({ spacing: 0, ...fullWidth }, waveCurve(ctx, 32)),
      HStack({ fixedSize: true }, viewTabs(ctx)),
    ),
  );
}

function renderLarge(ctx, hour) {
  if (ctx.family === "extraLarge") {
    return VStack(
      { ...ui.root, spacing: 0 },
      heading(ctx, hour, true),
      ui.gap(16),
      facts(ctx, hour),
      ui.gap(16),
      waveCurve(ctx, 48),
      ui.gap(16),
      everyThreeHours(ctx),
      ui.gap(16),
      viewTabs(ctx),
    );
  }
  return VStack(
    { ...ui.root, spacing: 0 },
    heading(ctx, hour, true),
    ui.gap(12),
    facts(ctx, hour),
    ui.gap(12),
    ui.text("Wave height, 24 hours", fontSize.title, "semibold", fullWidth),
    ui.gap(8),
    waveCurve(ctx, 48),
    ui.gap(6),
    hourMarks(ctx),
    ui.space(12),
    viewTabs(ctx),
  );
}

widget = {
  layout: 2,
  initialState: { forecast: null, view: "now" },
  refreshMinutes: 120,

  async load() {
    const query = [
      `latitude=${BEACH.latitude}`,
      `longitude=${BEACH.longitude}`,
      "hourly=wave_height,wave_period,sea_surface_temperature",
      "forecast_days=3",
      "timezone=auto",
      "timeformat=unixtime",
    ].join("&");
    const response = await fetch(`${API}?${query}`);
    if (!response.ok) throw new Error(`Open-Meteo answered ${response.status}`);
    const reply = await response.json();
    const hourly = reply?.hourly;
    if (!Array.isArray(hourly?.time)) throw new Error("No hours in the marine forecast");
    return {
      forecast: {
        zone: typeof reply.timezone === "string" ? reply.timezone : null,
        hours: hourly.time.map((time, index) => ({
          at: time * 1000,
          wave: hourly.wave_height?.[index] ?? null,
          period: hourly.wave_period?.[index] ?? null,
          water: hourly.sea_surface_temperature?.[index] ?? null,
        })),
      },
    };
  },

  // Draw ahead every 2 hours so "now" moves on between loads.
  timeline(ctx) {
    const start = Math.floor(ctx.now / HOUR) * HOUR;
    return Array.from({ length: 6 }, (_, index) => ({
      at: start + (index + 1) * 2 * HOUR + 1000,
      state: {},
    }));
  },

  actions: {
    show(ctx, { value } = {}) {
      ctx.state.view = value === "tomorrow" ? "tomorrow" : "now";
    },
  },

  render(ctx) {
    if (!ctx.state.forecast) {
      return VStack(
        ui.root,
        ctx.loadError
          ? ui.empty("wifi-slash", "No forecast now", "It loads again soon")
          : ui.empty("waves", BEACH.name, "Loading the forecast"),
      );
    }
    const hour = shownHour(ctx);
    if (ctx.family === "small") return renderSmall(ctx, hour);
    if (ctx.family === "medium") return renderMedium(ctx, hour);
    return renderLarge(ctx, hour);
  },

  lockScreen: {
    circular(ctx) {
      const hour = shownHour(ctx);
      return VStack(
        { spacing: 0 },
        Icon("waves", { font: 17, label: "Waves" }),
        Text(waveText(ctx, hour?.wave).replace(" ", ""), {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
          minScale: 0.6,
        }),
      );
    },
    rectangular(ctx) {
      const hour = shownHour(ctx);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(`${BEACH.name} surf`, { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
        Text(`${waveText(ctx, hour?.wave)}, ${periodText(hour?.period)}`, {
          font: 15,
          lineLimit: 1,
          minScale: 0.6,
        }),
        Text(`Water ${waterText(ctx, hour?.water)}`, {
          font: 15,
          color: palette.secondaryLabel,
          lineLimit: 1,
          minScale: 0.6,
        }),
      );
    },
    inline(ctx) {
      const hour = shownHour(ctx);
      return Text(`${BEACH.name} ${waveText(ctx, hour?.wave)}, ${periodText(hour?.period)}`, {
        lineLimit: 1,
        minScale: 0.6,
      });
    },
  },
};
