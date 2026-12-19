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

// Bike Commute Check: yes or no for cycling at your morning and evening ride, from the rain
// and wind in the forecast.

const TIMES = { morning: "08:00", evening: "17:30" }; // when your rides start, 24-hour time
const RIDE = 45; // minutes a ride takes
const RAIN_CHANCE = 40; // percent; at or over this, it's a No
const RAIN_MM = 0.3; // millimetres in an hour
const WIND = 30; // km/h
const GUST = 45; // km/h
const API = "https://api.open-meteo.com/v1/forecast";
const HOUR = 3600000;
const DAY = 24 * HOUR;

const ui = designSystem("green");
const NAMES = { morning: "Morning", evening: "Evening" };
const other = which => (which === "morning" ? "evening" : "morning");

// The calendar day and hour of a moment in a time zone.
function localTime(ms, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "numeric",
    hourCycle: "h23",
  }).formatToParts(ms);
  const get = type => parts.find(part => part.type === type).value;
  return { day: `${get("year")}-${get("month")}-${get("day")}`, hour: Number(get("hour")) };
}

const startOf = which => TIMES[which].split(":").map(Number);

function clockText(ctx, which) {
  const [hour, minute] = startOf(which);
  return new Intl.DateTimeFormat(ctx.locale, {
    hour: "numeric",
    minute: "2-digit",
    hourCycle: ctx.units.hours === 12 ? "h12" : "h23",
    timeZone: "UTC",
  }).format(Date.UTC(2000, 0, 1, hour, minute));
}

const speed = (ctx, kmh) =>
  ctx.units.system === "us" ? `${Math.round(kmh * 0.621)} mph` : `${Math.round(kmh)} km/h`;

// Rain in an hour: inches for US units, else millimetres.
const rain = (ctx, mm) =>
  ctx.units.system === "us" ? `${(mm / 25.4).toFixed(2)} in` : `${mm.toFixed(1)} mm`;

// A ride on today (0) or tomorrow (1): the worst of the forecast hours it spans, and the verdict.
function rideOn(ctx, which, dayOffset) {
  const hours = ctx.state.hours;
  if (!hours) return null;
  const [hour, minute] = startOf(which);
  const lastHour = Math.floor((hour * 60 + minute + RIDE - 1) / 60);
  const day = localTime(ctx.now + dayOffset * DAY, ctx.timeZone).day;
  const spanned = hours.filter(entry => {
    const at = localTime(entry.at, ctx.timeZone);
    return at.day === day && at.hour >= hour && at.hour <= lastHour;
  });
  if (spanned.length === 0) return null;
  const worst = key => Math.max(...spanned.map(entry => entry[key]));
  const ride = {
    which,
    dayOffset,
    chance: worst("chance"),
    mm: worst("mm"),
    wind: worst("wind"),
    gust: worst("gust"),
    over: ctx.now > spanned[0].at + (minute + RIDE) * 60000,
  };
  const wet = ride.chance >= RAIN_CHANCE || ride.mm >= RAIN_MM;
  ride.ok = !wet && ride.wind < WIND && ride.gust < GUST;
  if (ride.mm >= RAIN_MM) ride.why = `Rain ${rain(ctx, ride.mm)}`;
  else if (wet) ride.why = `Rain ${ride.chance}%`;
  else if (ride.gust >= GUST) ride.why = `Gusts ${speed(ctx, ride.gust)}`;
  else if (ride.wind >= WIND) ride.why = `Wind ${speed(ctx, ride.wind)}`;
  else ride.why = `Dry, wind ${speed(ctx, ride.wind)}`;
  return ride;
}

// The next ride of that kind: today's, or tomorrow's once today's is over.
function nextRide(ctx, which) {
  const today = rideOn(ctx, which, 0);
  return today && !today.over ? today : rideOn(ctx, which, 1);
}

// The ride on show: the one picked, or else the next one coming up today.
function shown(ctx) {
  if (ctx.state.view) return ctx.state.view;
  if (rideOn(ctx, "morning", 0)?.over === false) return "morning";
  if (rideOn(ctx, "evening", 0)?.over === false) return "evening";
  return "morning";
}

const when = (ctx, ride) =>
  `${ride.dayOffset ? "Tomorrow" : "Today"} ${clockText(ctx, ride.which)}`;
const answer = ride => (ride.ok ? "Yes" : "No");

function verdict(ctx, ride, which) {
  if (!ride) {
    return ui.hero(
      `${NAMES[which]} ride`,
      "No forecast",
      ctx.loadError ? "Check your connection" : "One moment",
    );
  }
  return VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(when(ctx, ride), fontSize.body, { minScale: 0.8 }),
    ui.text(answer(ride), fontSize.hero, "bold", {
      color: ride.ok ? ui.accent.text : palette.label,
      accentable: ride.ok,
    }),
    ui.secondary(ride.why, fontSize.body, { minScale: 0.8 }),
  );
}

// Rain is out of 100. Wind and gusts are out of your limit, full at or over it.
function bars(ctx, ride, withLimits) {
  const label = (name, limit) => (withLimits ? `${name}, limit ${limit}` : name);
  return VStack(
    { spacing: 12, ...fullWidth },
    ui.barRow(label("Rain", `${RAIN_CHANCE}%`), `${ride.chance}% chance`, ride.chance / 100),
    ui.barRow(label("Wind", speed(ctx, WIND)), speed(ctx, ride.wind), ride.wind / WIND),
    withLimits
      ? ui.barRow(label("Gusts", speed(ctx, GUST)), speed(ctx, ride.gust), ride.gust / GUST)
      : null,
  );
}

const rideTabs = which =>
  ui.tabs(
    [
      ["morning", "Morning"],
      ["evening", "Evening"],
    ],
    which,
    "show",
  );

function otherLine(ctx, which) {
  const ride = nextRide(ctx, other(which));
  if (!ride) return "";
  const day = ride.dayOffset ? " tomorrow" : "";
  return `${NAMES[ride.which]}${day}: ${answer(ride)}, ${ride.why}`;
}

function upcoming(ctx, room) {
  const rides = [0, 1].flatMap(dayOffset =>
    ["morning", "evening"].map(which => ({
      which,
      dayOffset,
      ride: rideOn(ctx, which, dayOffset),
    })),
  );
  const shownRides = rides.slice(0, ui.rowsThatFit(room, 48, rides.length));
  return VStack(
    { spacing: 4, ...fullWidth },
    ui.header("Next rides", { icon: "bicycle" }),
    shownRides.map(({ which, dayOffset, ride }) => {
      const title = `${dayOffset ? "Tomorrow" : "Today"} ${clockText(ctx, which)}`;
      if (!ride) return ui.row(title, { detail: "No forecast", value: "–" });
      if (ride.over) return ui.row(title, { detail: "Done", value: "–" });
      return ui.row(title, { detail: ride.why, value: answer(ride) });
    }),
  );
}

function renderSmall(ctx, which, ride) {
  const next = other(which);
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    verdict(ctx, ride, which),
    ui.space(8),
    ui.quietButton("show", { icon: "bicycle", title: NAMES[next], args: { value: next } }),
  );
}

function renderMedium(ctx, which, ride) {
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 16, align: "top" },
      verdict(ctx, ride, which),
      ride ? VStack({ spacing: 0, width: 140 }, bars(ctx, ride, false)) : null,
    ),
    ui.space(8),
    rideTabs(which),
  );
}

function renderLarge(ctx, which, ride) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack({ spacing: 8, align: "top" }, verdict(ctx, ride, which), ui.badge("bicycle", "Bike")),
    ui.gap(16),
    ride ? bars(ctx, ride, !extraLarge) : null,
    ui.space(12),
    extraLarge
      ? [upcoming(ctx, ctx.height - 300), ui.space(12)]
      : [
          ui.secondary(otherLine(ctx, which), fontSize.body, { minScale: 0.8, ...fullWidth }),
          ui.gap(12),
        ],
    rideTabs(which),
  );
}

widget = {
  layout: 2,
  initialState: { hours: null, view: null },
  refreshMinutes: 60,

  async load() {
    const here = await location.current({ maxAge: 1800 });
    // Two decimals is about 1 km, close enough for a forecast.
    const query = [
      `latitude=${here.latitude.toFixed(2)}`,
      `longitude=${here.longitude.toFixed(2)}`,
      "hourly=precipitation_probability,precipitation,wind_speed_10m,wind_gusts_10m",
      "forecast_days=2",
      "timezone=auto",
      "timeformat=unixtime",
    ].join("&");
    const response = await fetch(`${API}?${query}`);
    if (!response.ok) throw new Error(`The forecast answered ${response.status}`);
    const hourly = (await response.json())?.hourly;
    if (!Array.isArray(hourly?.time)) throw new Error("No hourly forecast in the reply");
    return {
      hours: hourly.time.map((time, index) => ({
        at: time * 1000,
        chance: hourly.precipitation_probability?.[index] ?? 0,
        mm: hourly.precipitation?.[index] ?? 0,
        wind: hourly.wind_speed_10m?.[index] ?? 0,
        gust: hourly.wind_gusts_10m?.[index] ?? hourly.wind_speed_10m?.[index] ?? 0,
      })),
    };
  },

  // Draw again at each of the next hours, so a finished ride gives way to the next one.
  timeline(ctx) {
    const nextHour = ctx.now - (ctx.now % HOUR) + HOUR;
    return Array.from({ length: 6 }, (_, index) => ({ at: nextHour + index * HOUR, state: {} }));
  },

  actions: {
    show(ctx, args) {
      ctx.state.view = args?.value === "evening" ? "evening" : "morning";
    },
  },

  render(ctx) {
    const which = shown(ctx);
    const ride = nextRide(ctx, which);
    if (ctx.family === "small") return renderSmall(ctx, which, ride);
    if (ctx.family === "medium") return renderMedium(ctx, which, ride);
    return renderLarge(ctx, which, ride);
  },

  lockScreen: {
    circular(ctx) {
      const ride = nextRide(ctx, shown(ctx));
      return VStack(
        { spacing: 0 },
        Icon("bicycle", { font: 17, label: "Bike" }),
        Text(ride ? answer(ride) : "–", { font: 15, weight: "semibold", lineLimit: 1 }),
      );
    },
    rectangular(ctx) {
      const which = shown(ctx);
      const ride = nextRide(ctx, which);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(`${NAMES[which]} ride`, { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(ride ? when(ctx, ride) : "No forecast yet", { font: 15, lineLimit: 1 }),
        ride
          ? Text(`${answer(ride)}, ${ride.why}`, { font: 15, lineLimit: 1, minScale: 0.7 })
          : null,
      );
    },
    inline(ctx) {
      const which = shown(ctx);
      const ride = nextRide(ctx, which);
      return Text(ride ? `Bike at ${clockText(ctx, which)}: ${answer(ride)}` : "Bike commute", {
        lineLimit: 1,
      });
    },
  },
};
