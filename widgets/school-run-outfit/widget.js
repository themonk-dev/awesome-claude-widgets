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

// School Run Outfit: what to wear on the next school run, from the hourly forecast where you are.

const MORNING = 8; // hour the morning run starts, 24 hour clock
const AFTERNOON = 15; // hour of pickup
const COLD = 10; // feels-like °C under this: coat
const COOL = 16; // under this: jumper
const WARM = 20; // at or over this, and dry: shorts
const RAIN = 40; // chance of rain in % that calls for an umbrella

const FORECAST = "https://api.open-meteo.com/v1/forecast";
const FIELDS =
  "&hourly=temperature_2m,apparent_temperature,precipitation_probability,precipitation" +
  "&forecast_days=2&timezone=auto&timeformat=unixtime";
const HOUR = 3600000;
const DAY = 86400000;
const PICK_HOLDS = 6 * HOUR; // a tapped run shows this long before the clock takes over again
const RUNS = [
  ["am", "Morning"],
  ["pm", "Afternoon"],
];

const ui = designSystem("teal");

// Forecasts stay in °C; shown in °F where the iPhone uses it.
const degrees = (ctx, celsius) => {
  if (typeof celsius !== "number") return "-";
  const fahrenheit = ctx.units.temperature === "fahrenheit";
  return `${Math.round(fahrenheit ? (celsius * 9) / 5 + 32 : celsius)}°${fahrenheit ? "F" : "C"}`;
};
const hourName = (ctx, hour) =>
  ctx.units.hours === 12 ? `${hour % 12 || 12} ${hour < 12 ? "AM" : "PM"}` : String(hour);

// The forecast's own clock: hours and days at the place, from its UTC offset.
const placeTime = (weather, ms) => {
  const local = ms + weather.offset * 1000;
  return { day: Math.floor(local / DAY), hour: new Date(local).getUTCHours() };
};
const slotAt = (weather, day, hour) =>
  weather.times.findIndex(seconds => {
    const at = placeTime(weather, seconds * 1000);
    return at.day === day && at.hour === hour;
  });

// The run on show: one tapped in the last few hours, else the next one by the clock.
function runShown(ctx) {
  const { weather, pick } = ctx.state;
  if (pick && ctx.now - pick.at < PICK_HOLDS) return pick.run;
  const hour = weather ? placeTime(weather, ctx.now).hour : MORNING;
  return hour <= MORNING || hour > AFTERNOON ? "am" : "pm";
}

// The forecast for a run: today's if it is still ahead or under way, else tomorrow's.
function forecastFor(ctx, run) {
  const weather = ctx.state.weather;
  if (!weather) return null;
  const hour = run === "am" ? MORNING : AFTERNOON;
  const now = placeTime(weather, ctx.now);
  const day = now.hour <= hour ? now.day : now.day + 1;
  const index = slotAt(weather, day, hour);
  if (index < 0) return null;
  // The run's hour and the one after it.
  const slots = [index, index + 1].filter(slot => slot < weather.times.length);
  const values = field =>
    slots.map(slot => weather[field][slot]).filter(value => typeof value === "number");
  const feel = Math.min(...values("feel"));
  const rain = Math.round(Math.max(0, ...values("rain")));
  const wet = rain >= RAIN || Math.max(0, ...values("mm")) >= 0.3;
  const cold = feel < COLD;
  const warm = feel >= WARM && !wet;
  const [wear, icon] = cold
    ? ["Coat", "hoodie"]
    : feel < COOL
      ? ["Jumper", "shirt-folded"]
      : warm
        ? ["Shorts", "sun"]
        : ["T-shirt", "t-shirt"];
  return {
    run,
    day,
    hour,
    today: day === now.day,
    temp: weather.temp[index],
    feel,
    rain,
    wet,
    cold,
    warm,
    wear,
    icon,
    advice: wet ? `${wear} and umbrella` : wear,
  };
}

function whenText(run) {
  const part = run.run === "am" ? "morning" : "afternoon";
  return run.today ? `This ${part}` : `Tomorrow ${part}`;
}
const factsText = (ctx, run) => `${degrees(ctx, run.temp)}, ${run.rain}% rain`;

const summary = (ctx, run) =>
  run
    ? ui.hero(whenText(run), run.wear, `${run.wet ? "Umbrella too, " : ""}${factsText(ctx, run)}`)
    : ui.hero("School run", "-", "Waits for the forecast");

const bigIcon = run => ui.icon(run ? run.icon : "t-shirt", 48, run ? run.wear : "Outfit");

const runTabs = ctx => ui.tabs(RUNS, runShown(ctx), "setRun");
const refresh = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

// Coat, umbrella and shorts as tiles: the ones to take in the accent, the rest quiet.
const kit = run =>
  HStack(
    { spacing: 8, ...fullWidth },
    [
      ["Coat", "hoodie", run?.cold],
      ["Umbrella", "umbrella", run?.wet],
      ["Shorts", "sun", run?.warm],
    ].map(([name, icon, take]) =>
      ui.panel(
        { spacing: 6, maxWidth: "infinity" },
        Icon(icon, {
          font: fontSize.title,
          style: take ? "fill" : "regular",
          color: take ? ui.accent.text : palette.tertiaryLabel,
          label: name,
        }),
        ui.text(name, fontSize.body, "semibold", {
          color: take ? palette.label : palette.tertiaryLabel,
          minScale: 0.8,
        }),
        ui.text(
          run ? (take ? "Take" : "Skip") : "-",
          fontSize.caption,
          take ? "semibold" : "regular",
          {
            color: take ? ui.accent.text : palette.tertiaryLabel,
          },
        ),
      ),
    ),
  );

// Chance of rain for each hour of the school day, the run's hour in full colour.
function rainHours(ctx, run, height) {
  const weather = ctx.state.weather;
  if (!run) return ui.tertiary("No hours yet", fontSize.caption, fullWidth);
  const hours = Array.from({ length: 12 }, (_, index) => 7 + index);
  const chances = hours.map(hour => {
    const slot = slotAt(weather, run.day, hour);
    return slot < 0 ? 0 : (weather.rain[slot] ?? 0);
  });
  return ui.columns(chances, {
    max: 100,
    height,
    width: 10,
    current: hours.indexOf(run.hour),
    labels: hours.map((hour, index) => (index % 3 === 0 ? hourName(ctx, hour) : "")),
    names: hours.map(hour => `${hourName(ctx, hour)}, rain chance in percent`),
  });
}

function otherRun(ctx, run) {
  const other = forecastFor(ctx, run?.run === "am" ? "pm" : "am");
  return VStack(
    { spacing: 8, ...fullWidth },
    ui.text(other ? whenText(other) : "The other run", fontSize.title, "semibold", fullWidth),
    other
      ? ui.row(other.advice, {
          lead: ui.badge(other.icon, other.wear),
          detail: `${degrees(ctx, other.temp)}, feels ${degrees(ctx, other.feel)}, ${other.rain}% rain`,
        })
      : ui.secondary("Waits for the forecast"),
  );
}

function renderSmall(ctx, run) {
  const [otherId, otherName] = RUNS.find(([id]) => id !== runShown(ctx));
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    run
      ? VStack(
          { align: "leading", spacing: 2, ...fullWidth },
          ui.secondary(run.run === "am" ? "Morning run" : "Pickup"),
          ui.text(run.wet ? `${run.wear} + umbrella` : run.wear, fontSize.title, "bold", {
            accentable: true,
            minScale: 0.7,
          }),
          ui.secondary(factsText(ctx, run), fontSize.caption),
        )
      : ui.empty("t-shirt", "School run", ctx.loadError ? "No forecast right now" : "Loading"),
    ui.space(8),
    ui.quietButton("setRun", {
      icon: "arrows-left-right",
      title: otherName,
      label: `Show ${otherName.toLowerCase()}`,
      args: { value: otherId },
    }),
  );
}

function renderMedium(ctx, run) {
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack({ spacing: 12, align: "top", ...fullWidth }, summary(ctx, run), bigIcon(run)),
    ui.space(8),
    runTabs(ctx),
  );
}

function renderLarge(ctx, run) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 12, align: "top", ...fullWidth },
      summary(ctx, run),
      VStack({ spacing: 8, align: "trailing" }, refresh(), extraLarge ? bigIcon(run) : null),
    ),
    ui.gap(12),
    kit(run),
    ui.gap(12),
    ui.text("Rain chance, school day", fontSize.title, "semibold", fullWidth),
    ui.gap(8),
    rainHours(ctx, run, extraLarge ? 96 : 32),
    extraLarge ? [ui.gap(16), otherRun(ctx, run)] : null,
    ui.space(8),
    runTabs(ctx),
  );
}

widget = {
  layout: 2,
  initialState: { weather: null, pick: null },
  refreshMinutes: 60,

  async load(ctx) {
    let here;
    try {
      here = await location.current({ maxAge: 1800 });
    } catch (error) {
      // Without a location, drop a forecast for an earlier place.
      if (!ctx.state.weather) throw error;
      return { weather: null };
    }
    const reply = await fetch(
      `${FORECAST}?latitude=${here.latitude.toFixed(2)}&longitude=${here.longitude.toFixed(2)}${FIELDS}`,
    );
    if (!reply.ok) throw new Error(`Open-Meteo answered ${reply.status}`);
    const body = await reply.json();
    const hourly = body?.hourly;
    if (!Array.isArray(hourly?.time) || !Array.isArray(hourly.temperature_2m)) {
      throw new Error("No hourly forecast in the reply");
    }
    const zeros = hourly.time.map(() => 0);
    return {
      weather: {
        offset: Number(body.utc_offset_seconds) || 0,
        times: hourly.time,
        temp: hourly.temperature_2m,
        feel: hourly.apparent_temperature ?? hourly.temperature_2m,
        rain: hourly.precipitation_probability ?? zeros,
        mm: hourly.precipitation ?? zeros,
      },
    };
  },

  // Redraw after each run and at midnight, in the widget's time zone.
  timeline(ctx) {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: ctx.timeZone,
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      hourCycle: "h23",
    })
      .formatToParts(ctx.now)
      .filter(part => part.type !== "literal")
      .map(part => Number(part.value));
    const [hour, minute, second] = parts;
    const midnight = ctx.now - ((hour * 60 + minute) * 60 + second) * 1000 - (ctx.now % 1000);
    return [0, 1]
      .flatMap(days =>
        [0, MORNING + 1, AFTERNOON + 1].map(at => midnight + days * DAY + at * HOUR + 1000),
      )
      .filter(at => at > ctx.now)
      .sort((a, b) => a - b)
      .map(at => ({ at, state: {} }));
  },

  actions: {
    setRun(ctx, args) {
      ctx.state.pick = { run: args?.value === "pm" ? "pm" : "am", at: ctx.now };
    },
    async refresh(ctx) {
      Object.assign(ctx.state, await widget.load(ctx));
    },
  },

  render(ctx) {
    const run = forecastFor(ctx, runShown(ctx));
    if (ctx.family === "small") return renderSmall(ctx, run);
    if (ctx.family === "medium") return renderMedium(ctx, run);
    return renderLarge(ctx, run);
  },

  lockScreen: {
    circular: ctx => {
      const run = forecastFor(ctx, runShown(ctx));
      return VStack(
        { spacing: 0 },
        Icon(run ? run.icon : "t-shirt", { font: 17, label: run ? run.wear : "Outfit" }),
        Text(run ? degrees(ctx, run.temp) : "-", {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
          minScale: 0.6,
        }),
      );
    },
    rectangular: ctx => {
      const run = forecastFor(ctx, runShown(ctx));
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("backpack", { font: 14, style: "fill" }),
          Text(run ? whenText(run) : "School run", { font: 15, weight: "semibold", lineLimit: 1 }),
        ),
        Text(run ? run.advice : "No forecast yet", { font: 15, lineLimit: 1 }),
        run ? Text(factsText(ctx, run), { font: 15, lineLimit: 1 }) : null,
      );
    },
    inline: ctx => {
      const run = forecastFor(ctx, runShown(ctx));
      return Text(
        run
          ? `School run: ${run.wear.toLowerCase()}${run.wet ? ", umbrella" : ""}`
          : "School run outfit",
      );
    },
  },
};
