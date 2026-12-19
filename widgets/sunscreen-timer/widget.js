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

// Sunscreen Timer: the UV index where you are, today's peak, and a reapply countdown.

const REAPPLY = 120; // minutes between coats
const PROTECT = 3; // UV index from which sunscreen is advised (WHO: 3)

const FORECAST = "https://api.open-meteo.com/v1/forecast";
const FIELDS =
  "&hourly=uv_index&daily=uv_index_max,sunrise,sunset&forecast_days=2&timezone=auto&timeformat=unixtime";
const MINUTE = 60000;
const HOUR = 3600000;
const SHOW_DONE = 6 * HOUR; // how long "Time to reapply" stays after the countdown ends
const UV_LEVELS = [
  [11, "Extreme"],
  [8, "Very high"],
  [6, "High"],
  [3, "Moderate"],
  [0, "Low"],
];

const ui = designSystem("orange");

const uvLevel = uv => UV_LEVELS.find(([from]) => Math.round(uv) >= from)[1];
const zoneOf = ctx => ctx.state.forecast?.timeZone ?? ctx.timeZone;
const dateKey = (ctx, ms) => new Intl.DateTimeFormat("en-CA", { timeZone: zoneOf(ctx) }).format(ms);

// A time on the place's clock: "10 AM" or "10:40 AM", or "10:00" on a 24 hour iPhone.
function timeOf(ctx, ms) {
  const text = new Date(ms).toLocaleTimeString(ctx.locale, {
    hour: "numeric",
    minute: "2-digit",
    hour12: ctx.units.hours === 12,
    timeZone: zoneOf(ctx),
  });
  return ctx.units.hours === 12 ? text.replace(/:00(?=\s)/, "") : text;
}

// The day to show (tomorrow once the sun is down), its daylight hours, UV now, the peak and
// the hours that need sunscreen.
function sky(ctx) {
  const forecast = ctx.state.forecast;
  if (!forecast) return null;
  const index = forecast.days.findIndex(day => day.key === dateKey(ctx, ctx.now));
  if (index < 0) return null;
  const today = forecast.days[index];
  const afterSunset = ctx.now >= today.set && forecast.days[index + 1];
  const day = afterSunset ? forecast.days[index + 1] : today;
  const hours = forecast.hours.filter(hour => hour.at + HOUR > day.rise && hour.at < day.set);
  const current = forecast.hours.find(hour => hour.at <= ctx.now && ctx.now < hour.at + HOUR);
  const sunUp = ctx.now >= today.rise && ctx.now < today.set;
  const peak = hours.reduce((best, hour) => (hour.uv > best.uv ? hour : best), {
    uv: 0,
    at: day.rise,
  });
  const strong = hours.filter(hour => Math.round(hour.uv) >= PROTECT);
  return {
    uv: sunUp && current ? current.uv : 0,
    sunUp,
    tomorrow: Boolean(afterSunset),
    hours,
    peak,
    protect: strong.length > 0 ? [strong[0].at, strong.at(-1).at + HOUR] : null,
  };
}

function timerOf(ctx) {
  const start = ctx.state.start;
  if (typeof start !== "number" || start > ctx.now) return { mode: "idle" };
  const end = start + REAPPLY * MINUTE;
  if (ctx.now < end) return { mode: "running", end };
  return ctx.now < end + SHOW_DONE ? { mode: "done", end } : { mode: "idle" };
}

const hoursText = `${REAPPLY / 60} hours`;
const startTitle = timer =>
  timer.mode === "running"
    ? "Restart"
    : timer.mode === "done"
      ? "Reapplied"
      : `Start ${REAPPLY / 60}h`;

function peakText(ctx, view) {
  if (!view) return "No forecast yet";
  if (view.peak.uv < 0.5) return `${view.tomorrow ? "Tomorrow" : "Today"} UV stays near 0`;
  return `${view.tomorrow ? "Tomorrow" : "Peak"} UV ${Math.round(view.peak.uv)} at ${timeOf(ctx, view.peak.at)}`;
}

function protectText(ctx, view) {
  if (!view) return "Waiting for the forecast";
  if (!view.protect) return `UV stays under ${PROTECT}${view.tomorrow ? " tomorrow" : " today"}`;
  return `Use sunscreen ${timeOf(ctx, view.protect[0])} to ${timeOf(ctx, view.protect[1])}`;
}

// The UV now in a ring that fills toward 11.
const uvRing = (view, diameter) =>
  ui.ring(
    diameter,
    view ? view.uv / 11 : 0,
    VStack(
      { spacing: 0 },
      ui.text(view ? Math.round(view.uv) : "-", fontSize.hero, "bold", {
        contentTransition: "numericText",
        ...plain,
      }),
      ui.secondary(view ? uvLevel(view.uv) : "UV", fontSize.caption, { minScale: 0.7 }),
    ),
  );

function countdown(ctx, view, timer, size) {
  const label =
    timer.mode === "running"
      ? "Reapply in"
      : timer.mode === "done"
        ? "Time to reapply"
        : "Reapply timer";
  return VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(label),
    timer.mode === "running"
      ? ui.timer(timer.end, { size })
      : ui.text(timer.mode === "done" ? "Now" : hoursText, size, "bold", {
          accentable: true,
          minScale: 0.8,
        }),
    ui.secondary(
      timer.mode === "done" ? `Ended at ${timeOf(ctx, timer.end)}` : peakText(ctx, view),
    ),
  );
}

const buttons = timer =>
  HStack(
    { spacing: 8, ...fullWidth },
    ui.primaryButton("start", {
      icon: "timer",
      title: startTitle(timer),
      label: startTitle(timer),
    }),
    ui.iconButton("stop", { icon: "x", label: "Stop the timer", enabled: timer.mode !== "idle" }),
  );

function uvLine(ctx, view, height) {
  if (!view || view.hours.length === 0)
    return ui.tertiary("UV comes with the forecast", fontSize.caption, fullWidth);
  const middle = Math.floor((view.hours.length - 1) / 2);
  return VStack(
    { spacing: 6, ...fullWidth },
    ui.text(view.tomorrow ? "UV tomorrow" : "UV today", fontSize.title, "semibold", fullWidth),
    ui.curve(
      view.hours.map(hour => hour.uv),
      { height },
    ),
    HStack(
      { spacing: 0, ...fullWidth },
      [0, middle, view.hours.length - 1].map((index, position) => [
        position > 0 ? ui.space(4) : null,
        ui.tertiary(timeOf(ctx, view.hours[index].at)),
      ]),
    ),
  );
}

// The hours from now on that fit, each with its UV as a bar.
function hourRows(ctx, view, room) {
  if (!view || view.hours.length === 0)
    return ui.tertiary("Hours come with the forecast", fontSize.caption, fullWidth);
  const fit = ui.rowsThatFit(room - 22, 32, view.hours.length);
  const first = Math.max(
    0,
    view.hours.findIndex(hour => hour.at + HOUR > ctx.now),
  );
  const from = Math.max(0, Math.min(first, view.hours.length - fit));
  return VStack(
    { spacing: 0, ...fullWidth },
    ui.header("Hour by hour"),
    view.hours.slice(from, from + fit).map(hour =>
      HStack(
        { spacing: 12, height: 32, ...fullWidth },
        ui.text(timeOf(ctx, hour.at), fontSize.body, "semibold", {
          ...plain,
          width: 64,
          frameAlign: "leading",
        }),
        ui.bar(hour.uv / 11),
        ui.text(Math.round(hour.uv), fontSize.body, "semibold", {
          ...plain,
          width: 24,
          frameAlign: "trailing",
        }),
        ui.secondary(uvLevel(hour.uv), fontSize.body, { width: 80, frameAlign: "leading" }),
      ),
    ),
  );
}

function renderSmall(ctx, view, timer) {
  const big =
    timer.mode === "running"
      ? ui.timer(timer.end, { size: fontSize.number })
      : ui.text(
          timer.mode === "done" ? "Reapply" : view ? Math.round(view.uv) : "-",
          fontSize.hero,
          "bold",
          {
            accentable: true,
            minScale: 0.7,
            contentTransition: "numericText",
          },
        );
  const line = !view
    ? ctx.loadError
      ? "No forecast right now"
      : "No forecast yet"
    : timer.mode === "idle"
      ? view.sunUp
        ? uvLevel(view.uv)
        : "Sun is down"
      : `UV ${Math.round(view.uv)}, ${uvLevel(view.uv).toLowerCase()}`;
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.secondary(timer.mode === "running" ? "Reapply in" : "UV now"),
    big,
    ui.secondary(line, fontSize.body, { minScale: 0.8 }),
    ui.space(6),
    ui.primaryButton("start", {
      icon: "timer",
      title: startTitle(timer),
      label: startTitle(timer),
    }),
  );
}

function renderMedium(ctx, view, timer) {
  return HStack(
    { ...ui.root, spacing: 16, align: "top" },
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      countdown(ctx, view, timer, fontSize.number),
      ui.space(8),
      buttons(timer),
    ),
    uvRing(view, 108),
  );
}

function renderLarge(ctx, view, timer) {
  const top = HStack(
    { spacing: 16, align: "top", ...fullWidth },
    countdown(ctx, view, timer, fontSize.hero),
    uvRing(view, 108),
  );
  if (ctx.family === "extraLarge") {
    return VStack(
      { ...ui.root, spacing: 0 },
      top,
      ui.gap(16),
      ui.secondary(protectText(ctx, view), fontSize.body, fullWidth),
      ui.gap(16),
      uvLine(ctx, view, 64),
      ui.gap(16),
      hourRows(ctx, view, ctx.height - 40 - 112 - 16 - 20 - 16 - 110 - 16 - 16 - 40),
      ui.space(16),
      buttons(timer),
    );
  }
  return VStack(
    { ...ui.root, spacing: 0 },
    top,
    ui.gap(16),
    uvLine(ctx, view, 56),
    ui.gap(12),
    ui.secondary(protectText(ctx, view), fontSize.body, fullWidth),
    ui.space(8),
    buttons(timer),
  );
}

widget = {
  layout: 2,
  initialState: { forecast: null, start: null },
  refreshMinutes: 120,

  async load() {
    const here = await location.current({ maxAge: 1800 });
    const reply = await fetch(
      `${FORECAST}?latitude=${here.latitude.toFixed(2)}&longitude=${here.longitude.toFixed(2)}${FIELDS}`,
    );
    if (!reply.ok) throw new Error(`Open-Meteo answered ${reply.status}`);
    const body = await reply.json();
    const { hourly, daily, timezone } = body ?? {};
    if (!Array.isArray(hourly?.time) || !Array.isArray(daily?.sunrise)) {
      throw new Error("No UV forecast in the reply");
    }
    const keyIn = ms => new Intl.DateTimeFormat("en-CA", { timeZone: timezone }).format(ms);
    return {
      forecast: {
        timeZone: timezone,
        hours: hourly.time.map((seconds, index) => ({
          at: seconds * 1000,
          uv: Math.max(0, Number(hourly.uv_index?.[index]) || 0),
        })),
        days: daily.sunrise.map((rise, index) => ({
          key: keyIn(rise * 1000),
          rise: rise * 1000,
          set: daily.sunset[index] * 1000,
        })),
      },
    };
  },

  // Each hour as the UV moves on, when the countdown ends, and when "Reapply" goes away.
  timeline(ctx) {
    const timer = timerOf(ctx);
    const nextHour = Math.ceil((ctx.now + 1) / HOUR) * HOUR;
    const hours = Array.from({ length: 12 }, (_, index) => nextHour + index * HOUR + 1000);
    const timerMoments = timer.end ? [timer.end + 1000, timer.end + SHOW_DONE + 1000] : [];
    return [...hours, ...timerMoments]
      .filter(at => at > ctx.now)
      .sort((a, b) => a - b)
      .map(at => ({ at, state: {} }));
  },

  actions: {
    start(ctx) {
      ctx.state.start = ctx.now;
    },
    stop(ctx) {
      ctx.state.start = null;
    },
  },

  render(ctx) {
    const view = sky(ctx);
    const timer = timerOf(ctx);
    if (ctx.family === "small") return renderSmall(ctx, view, timer);
    if (ctx.family === "medium") return renderMedium(ctx, view, timer);
    return renderLarge(ctx, view, timer);
  },

  lockScreen: {
    circular: ctx => {
      const view = sky(ctx);
      const timer = timerOf(ctx);
      if (timer.mode === "running") {
        return VStack(
          { spacing: 0 },
          Icon("timer", { font: 17, label: "Reapply in" }),
          Text(
            { date: timer.end, style: "timer" },
            { font: 13, weight: "semibold", lineLimit: 1, ...plain },
          ),
        );
      }
      return Gauge({
        value: Math.min(11, view ? view.uv : 0),
        max: 11,
        valueLabel: view ? String(Math.round(view.uv)) : "-",
        label: "UV",
        style: "circularCapacity",
      });
    },
    rectangular: ctx => {
      const view = sky(ctx);
      const timer = timerOf(ctx);
      const uvNow = view
        ? `UV ${Math.round(view.uv)}, ${uvLevel(view.uv).toLowerCase()}`
        : "UV index";
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(timer.mode === "running" ? "Reapply in" : uvNow, {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
        }),
        timer.mode === "running"
          ? Text({ date: timer.end, style: "timer" }, { font: 15, lineLimit: 1, ...plain })
          : Text(timer.mode === "done" ? "Time to reapply" : peakText(ctx, view), {
              font: 15,
              lineLimit: 1,
            }),
        Text(timer.mode === "running" ? uvNow : protectText(ctx, view), {
          font: 15,
          lineLimit: 1,
          minScale: 0.7,
        }),
      );
    },
    inline: ctx => {
      const view = sky(ctx);
      const timer = timerOf(ctx);
      if (timer.mode === "running")
        return HStack(Text("Reapply in"), Text({ date: timer.end, style: "timer" }));
      if (timer.mode === "done") return Text("Reapply sunscreen now");
      return Text(
        view?.sunUp
          ? `UV ${Math.round(view.uv)} now, ${uvLevel(view.uv).toLowerCase()}`
          : peakText(ctx, view),
      );
    },
  },

  control: ctx => {
    const timer = timerOf(ctx);
    return {
      title: timer.mode === "running" ? "Restart timer" : `Start ${REAPPLY / 60}h timer`,
      value:
        timer.mode === "running"
          ? `Until ${timeOf(ctx, timer.end)}`
          : timer.mode === "done"
            ? "Reapply now"
            : "Sunscreen",
      icon: "timer",
      action: "start",
    };
  },
};
