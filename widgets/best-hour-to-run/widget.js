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

// Best Hour to Run: the dry hour left today with the best running temperature, where you are.

const FROM = 6; // first hour you would run
const TO = 21; // last hour you would run
const IDEAL = 10; // best running temperature in °C
const WET = 30; // rain chance (%) from which an hour counts as wet
const HOUR = 3600000;
const DAY = 86400000;

const ui = designSystem("orange");

// Year, month, day, hour and minute of a moment in a time zone, as numbers.
function zoned(ms, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
  }).formatToParts(ms);
  const value = type => Number(parts.find(part => part.type === type).value);
  return {
    day: `${value("year")}-${value("month")}-${value("day")}`,
    hour: value("hour"),
    minute: value("minute"),
  };
}

function hourName(ctx, ms) {
  const twelve = ctx.units.hours === 12;
  return new Date(ms).toLocaleTimeString(ctx.locale, {
    timeZone: ctx.timeZone,
    hour: twelve ? "numeric" : "2-digit",
    minute: twelve ? undefined : "2-digit",
    hourCycle: twelve ? "h12" : "h23",
  });
}

const shortHour = (ctx, ms) => {
  const { hour } = zoned(ms, ctx.timeZone);
  return String(ctx.units.hours === 12 ? ((hour + 11) % 12) + 1 : hour);
};

const degrees = (ctx, celsius) =>
  ctx.units.temperature === "fahrenheit"
    ? `${Math.round((celsius * 9) / 5 + 32)}°F`
    : `${Math.round(celsius)}°C`;

const windSpeed = (ctx, kmh) =>
  ctx.units.system === "us" ? `${Math.round(kmh * 0.621)} mph` : `${Math.round(kmh)} km/h`;

const isDry = hour => hour.rain < WET && hour.mm < 0.1;

// The running hours of today (or tomorrow), those still to come, and the best dry one.
function dayPlan(ctx, tomorrow) {
  const hours = ctx.state.hours;
  if (!hours?.length) return null;
  const key = zoned(ctx.now + (tomorrow ? DAY : 0), ctx.timeZone).day;
  const inWindow = hours.filter(item => {
    const when = zoned(item.at, ctx.timeZone);
    return when.day === key && when.hour >= FROM && when.hour <= TO;
  });
  const left = tomorrow ? inWindow : inWindow.filter(item => item.at + HOUR > ctx.now);
  const best = left
    .filter(isDry)
    .reduce(
      (found, item) =>
        !found || Math.abs(item.temp - IDEAL) < Math.abs(found.temp - IDEAL) ? item : found,
      null,
    );
  return { tomorrow, left, best };
}

function currentPlan(ctx) {
  const today = dayPlan(ctx, false);
  return today && today.left.length === 0 ? dayPlan(ctx, true) : today;
}

const verdict = (ctx, plan) => ({
  label: plan.tomorrow ? "Best hour tomorrow" : "Best hour to run",
  value: plan.best ? hourName(ctx, plan.best.at) : "None dry",
  line: plan.best
    ? `${degrees(ctx, plan.best.temp)}, ${plan.best.rain}% rain`
    : "Rain in every hour left",
});

// One capsule per hour left: taller when closer to IDEAL, empty when wet, the best one in full.
function strip(ctx, plan, height, every) {
  const hours = plan.left;
  const bestIndex = hours.indexOf(plan.best);
  return ui.columns(
    hours.map(item => (isDry(item) ? Math.max(1, 12 - Math.abs(item.temp - IDEAL)) : 0)),
    {
      max: 12,
      height,
      width: 8,
      current: bestIndex,
      labels: hours.map((item, index) =>
        index % every === 0 || index === bestIndex ? shortHour(ctx, item.at) : " ",
      ),
      names: hours.map(item => `${hourName(ctx, item.at)}, ${isDry(item) ? "dry" : "wet"}`),
    },
  );
}

const refreshButton = () =>
  ui.iconButton("refresh", { icon: "arrows-clockwise", label: "Refresh" });

const hourRow = (ctx, plan, item) =>
  HStack(
    { spacing: 12, height: 28, ...fullWidth },
    ui.text(hourName(ctx, item.at), fontSize.body, item === plan.best ? "semibold" : "regular", {
      width: 72,
      frameAlign: "leading",
      ...plain,
    }),
    ui.text(degrees(ctx, item.temp), fontSize.body, "regular", {
      width: 48,
      frameAlign: "leading",
      ...plain,
    }),
    Icon(isDry(item) ? "sun" : "cloud-rain", {
      font: fontSize.body,
      color: palette.secondaryLabel,
      label: isDry(item) ? "Dry" : "Wet",
    }),
    ui.secondary(`${item.rain}%`, fontSize.body, plain),
    ui.space(4),
    item === plan.best ? ui.chip("Best") : null,
  );

function hourList(ctx, plan, room) {
  const count = ui.rowsThatFit(room - 20, 28, plan.left.length);
  const from = Math.max(0, Math.min(plan.left.indexOf(plan.best), plan.left.length - count));
  return VStack(
    { spacing: 0, ...fullWidth },
    ui.header(plan.tomorrow ? "Tomorrow's hours" : "Hours left today"),
    ui.gap(4),
    plan.left.slice(from, from + count).map(item => hourRow(ctx, plan, item)),
  );
}

const fact = (name, value) =>
  VStack(
    { align: "leading", spacing: 4, ...fullWidth },
    ui.secondary(name),
    ui.text(value, fontSize.body, "semibold", plain),
  );

function facts(ctx, plan) {
  const best = plan.best;
  const next = plan.tomorrow ? null : dayPlan(ctx, true)?.best;
  return HStack(
    { spacing: 12, ...fullWidth },
    fact("Wind", best ? windSpeed(ctx, best.wind) : "None"),
    fact("Feels", best ? degrees(ctx, best.temp) : "None"),
    fact("Tomorrow", next ? hourName(ctx, next.at) : "None"),
  );
}

function renderSmall(ctx, plan) {
  const said = verdict(ctx, plan);
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.secondary(plan.tomorrow ? "Run tomorrow" : "Run at", fontSize.body, fullWidth),
    ui.text(said.value, plan.best ? fontSize.number : 22, "bold", {
      color: ui.accent.text,
      accentable: true,
      minScale: 0.7,
      ...fullWidth,
    }),
    ui.secondary(
      plan.best ? `${degrees(ctx, plan.best.temp)}, dry` : "No dry hour",
      fontSize.body,
      fullWidth,
    ),
    ui.space(6),
    plan.left.length > 0
      ? strip(ctx, { ...plan, left: plan.left.slice(0, 8) }, 18, 3)
      : ui.icon("person-simple-run", 28, "Run"),
  );
}

function renderMedium(ctx, plan) {
  const said = verdict(ctx, plan);
  const temps = plan.left.map(item => item.temp);
  return HStack(
    { ...ui.root, spacing: 16 },
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      ui.hero(said.label, said.value, said.line),
      ui.space(),
    ),
    VStack(
      { align: "trailing", spacing: 0, width: 132, maxHeight: "infinity" },
      refreshButton(),
      ui.space(8),
      temps.length > 1
        ? VStack(
            { spacing: 4 },
            ui.curve(temps, { height: 54 }),
            HStack(
              { spacing: 0 },
              ui.tertiary(hourName(ctx, plan.left[0].at)),
              ui.space(4),
              ui.tertiary(hourName(ctx, plan.left.at(-1).at)),
            ),
          )
        : ui.icon("person-simple-run", 40, "Run"),
    ),
  );
}

function renderLarge(ctx, plan) {
  const said = verdict(ctx, plan);
  const extraLarge = ctx.family === "extraLarge";
  const used = 40 + 90 + 12 + 50 + 12 + (extraLarge ? 60 : 0);
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 8, align: "top", ...fullWidth },
      ui.hero(said.label, said.value, said.line),
      refreshButton(),
    ),
    ui.gap(12),
    plan.left.length > 0 ? strip(ctx, plan, extraLarge ? 48 : 28, 3) : null,
    ui.gap(12),
    extraLarge ? [facts(ctx, plan), ui.gap(16)] : null,
    plan.left.length > 0
      ? hourList(ctx, plan, ctx.height - used)
      : ui.empty("person-simple-run", "No running hours left"),
    ui.space(),
  );
}

widget = {
  layout: 2,
  initialState: { hours: null },
  refreshMinutes: 60,

  async load(ctx) {
    const here = await location.current({ maxAge: 1800 });
    const url =
      "https://api.open-meteo.com/v1/forecast" +
      `?latitude=${here.latitude.toFixed(2)}&longitude=${here.longitude.toFixed(2)}` +
      "&hourly=temperature_2m,precipitation_probability,precipitation,wind_speed_10m" +
      "&forecast_days=2&timezone=auto&timeformat=unixtime";
    const reply = await fetch(url);
    if (!reply.ok) throw new Error(`Forecast failed (${reply.status})`);
    const hourly = (await reply.json())?.hourly;
    if (!Array.isArray(hourly?.time)) throw new Error("No hourly forecast in the reply");
    ctx.state.hours = hourly.time
      .map((time, index) => ({
        at: time * 1000,
        temp: hourly.temperature_2m?.[index],
        rain: hourly.precipitation_probability?.[index] ?? 0,
        mm: hourly.precipitation?.[index] ?? 0,
        wind: hourly.wind_speed_10m?.[index] ?? 0,
      }))
      .filter(item => typeof item.temp === "number");
  },

  // Draw again at the start of each of the next 6 hours, as hours pass.
  timeline(ctx) {
    const { minute } = zoned(ctx.now, ctx.timeZone);
    const next = ctx.now - (ctx.now % 60000) - minute * 60000 + HOUR;
    return Array.from({ length: 6 }, (_, index) => ({ at: next + index * HOUR, state: {} }));
  },

  actions: {
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    const plan = currentPlan(ctx);
    if (!plan) {
      return VStack(
        ui.root,
        ui.empty(
          "person-simple-run",
          ctx.loadError ? "No forecast" : "Getting the forecast",
          ctx.loadError ? "Check location and connection" : null,
        ),
      );
    }
    if (ctx.family === "small") return renderSmall(ctx, plan);
    if (ctx.family === "medium") return renderMedium(ctx, plan);
    return renderLarge(ctx, plan);
  },

  lockScreen: {
    circular: ctx => {
      const best = currentPlan(ctx)?.best;
      return VStack(
        { spacing: 0 },
        Icon("person-simple-run", { font: 17, label: "Run" }),
        Text(best ? shortHour(ctx, best.at) : "None", {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
          minScale: 0.6,
        }),
      );
    },
    rectangular: ctx => {
      const plan = currentPlan(ctx);
      const said = plan
        ? verdict(ctx, plan)
        : { label: "Best hour to run", value: "No forecast", line: "" };
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(said.label, { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(said.value, { font: 15, lineLimit: 1, minScale: 0.6 }),
        Text(said.line, { font: 15, lineLimit: 1, minScale: 0.6 }),
      );
    },
    inline: ctx => {
      const best = currentPlan(ctx)?.best;
      return Text(
        best ? `Run at ${hourName(ctx, best.at)}, ${degrees(ctx, best.temp)}` : "Best hour to run",
      );
    },
  },
};
