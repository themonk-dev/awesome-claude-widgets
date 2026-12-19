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

// Tide Times: next high and low tide and the day's tide curve at one NOAA station (US only).

const STATION = "9414290"; // NOAA station id
const PLACE = "San Francisco"; // a short name for it
const ZONE = "America/Los_Angeles"; // the station's time zone
const API = `https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?product=predictions&application=claude_widget&datum=MLLW&station=${STATION}&time_zone=gmt&units=english&format=json`;
const PAGE = `https://tidesandcurrents.noaa.gov/stationhome.html?id=${STATION}`;
const HOUR = 3600000;
const DAYS = [
  ["today", "Today"],
  ["tomorrow", "Tomorrow"],
];

const ui = designSystem("blue");

// The station's own calendar day of a moment, as "2026-12-18".
const dateKey = ms => new Intl.DateTimeFormat("en-CA", { timeZone: ZONE }).format(ms);
// NOAA gives GMT times as "2026-12-18 14:07".
const parseTime = text => Date.parse(`${String(text).replace(" ", "T")}:00Z`);

const clock = (ctx, ms) =>
  new Date(ms).toLocaleTimeString(ctx.locale, {
    hour: "numeric",
    minute: "2-digit",
    hourCycle: ctx.units.hours === 12 ? "h12" : "h23",
    timeZone: ZONE,
  });

const level = (ctx, feet) =>
  ctx.units.system === "us" ? `${feet.toFixed(1)} ft` : `${(feet * 0.3048).toFixed(1)} m`;
const kind = tide => (tide.high ? "High" : "Low");

// The chosen day's tides and hourly heights, and the tides that lead from now on.
function view(ctx, which = ctx.state.view) {
  const { tides, heights } = ctx.state;
  const today = dateKey(ctx.now);
  const days = [...new Set(heights.map(point => dateKey(point.at)))].filter(day => day >= today);
  const day = which === "tomorrow" ? (days[1] ?? today) : today;
  const isToday = day === today;
  const onDay = point => dateKey(point.at) === day;
  const ahead = tides.filter(tide => tide.at > (isToday ? ctx.now : 0) && dateKey(tide.at) >= day);
  return {
    which: isToday ? "today" : "tomorrow",
    isToday,
    tides: tides.filter(onDay),
    heights: heights.filter(onDay),
    next: ahead[0],
    high: ahead.find(tide => tide.high),
    low: ahead.find(tide => !tide.high),
    now: heights.filter(point => point.at <= ctx.now).at(-1),
  };
}

const lead = v => v.next ?? v.tides[0];
const word = v => (v.isToday ? "Next" : "First");
const curve = (v, height) =>
  ui.curve(
    v.heights.map(point => point.value),
    { height },
  );

function heroBlock(ctx, v) {
  const first = lead(v);
  const then = v.isToday
    ? first.high
      ? v.low
      : v.high
    : v.tides.find(tide => tide.high !== first.high);
  return ui.hero(
    `${word(v)} ${kind(first).toLowerCase()}, ${level(ctx, first.value)}`,
    clock(ctx, first.at),
    then ? `Then ${kind(then).toLowerCase()} ${clock(ctx, then.at)}` : null,
  );
}

const pair = (ctx, v) =>
  HStack(
    { spacing: 16, ...fullWidth },
    [v.high, v.low].map((tide, index) =>
      ui.hero(
        `${word(v)} ${index ? "low" : "high"}`,
        tide ? clock(ctx, tide.at) : "None",
        tide ? level(ctx, tide.value) : "No data",
      ),
    ),
  );

const dayTides = (ctx, v) =>
  HStack(
    { spacing: 8, ...fullWidth },
    v.tides.map(tide =>
      VStack(
        { align: "leading", spacing: 4, ...fullWidth },
        ui.text(clock(ctx, tide.at), fontSize.body, "semibold", {
          color: v.isToday && tide.at < ctx.now ? palette.tertiaryLabel : palette.label,
          minScale: 0.8,
        }),
        HStack(
          { spacing: 2 },
          Icon(tide.high ? "arrow-up" : "arrow-down", {
            font: 11,
            color: palette.tertiaryLabel,
            label: kind(tide),
          }),
          ui.tertiary(level(ctx, tide.value)),
        ),
      ),
    ),
  );

function waterNow(ctx, v) {
  if (!v.isToday) {
    const values = v.tides.map(tide => tide.value);
    return ui.panel(
      {},
      ui.secondary("Range tomorrow"),
      ui.text(
        values.length
          ? `${level(ctx, Math.min(...values))} to ${level(ctx, Math.max(...values))}`
          : "No data",
        fontSize.number,
        "bold",
        { minScale: 0.8 },
      ),
    );
  }
  return ui.panel(
    {},
    ui.secondary("Water now"),
    ui.text(v.now ? level(ctx, v.now.value) : "No data", fontSize.number, "bold"),
    v.next
      ? ui.secondary(
          `${v.next.high ? "Rising, high at" : "Falling, low at"} ${clock(ctx, v.next.at)}`,
        )
      : null,
  );
}

const bar = v =>
  HStack(
    { spacing: 8, ...fullWidth },
    ui.tabs(DAYS, v.which, "show"),
    ui.tertiary(PLACE, fontSize.caption, { minScale: 0.8, fixedSize: true }),
    ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" }),
  );

function renderSmall(ctx, v) {
  const first = lead(v);
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.hero(
      `${kind(first)} tide ${v.isToday ? "next" : "first"}`,
      clock(ctx, first.at),
      level(ctx, first.value),
    ),
    ui.space(6),
    curve(v, 36),
  );
}

function renderMedium(ctx, v) {
  return VStack(
    { ...ui.root, spacing: 0 },
    bar(v),
    ui.space(8),
    Link(
      PAGE,
      HStack({ spacing: 12, height: 72 }, VStack({ width: 150 }, heroBlock(ctx, v)), curve(v, 68)),
    ),
  );
}

function renderLarge(ctx, v) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    bar(v),
    ui.gap(16),
    Link(
      PAGE,
      VStack(
        { align: "leading", spacing: 12, ...fullWidth },
        pair(ctx, v),
        curve(v, extraLarge ? 160 : 84),
      ),
    ),
    ui.gap(16),
    dayTides(ctx, v),
    extraLarge ? [ui.space(16), waterNow(ctx, v)] : null,
    ui.space(0),
  );
}

async function predictions(interval, name, begin) {
  const response = await fetch(`${API}&interval=${interval}&range=96&begin_date=${begin}`);
  if (!response.ok) throw new Error(`NOAA ${name} request failed: ${response.status}`);
  const body = await response.json();
  if (!Array.isArray(body?.predictions))
    throw new Error(`No predictions in the NOAA ${name} reply`);
  return body.predictions
    .map(point => ({
      at: parseTime(point.t),
      value: Math.round(Number(point.v) * 100) / 100,
      high: point.type === "H",
    }))
    .filter(point => point.at > 0 && Number.isFinite(point.value));
}

// From yesterday, so the whole of today is there, for 4 days.
async function loadTides(ctx) {
  const begin = dateKey(ctx.now - 24 * HOUR).replace(/-/g, "");
  const [tides, hourly] = await Promise.all([
    predictions("hilo", "tides", begin),
    predictions("h", "heights", begin),
  ]);
  return { tides, heights: hourly.map(({ at, value }) => ({ at, value })) };
}

widget = {
  layout: 2,
  initialState: { view: "today", tides: [], heights: [] },
  refreshMinutes: 360,

  load: loadTides,

  // Redraw each hour, and just after each tide, so the next one moves on.
  timeline(ctx) {
    const end = ctx.now + 13 * HOUR;
    const hours = Array.from(
      { length: 13 },
      (_, index) => Math.floor(ctx.now / HOUR) * HOUR + (index + 1) * HOUR + 1000,
    );
    const turns = ctx.state.tides.map(tide => tide.at + 1000);
    return [...new Set([...hours, ...turns])]
      .filter(at => at > ctx.now && at <= end)
      .sort((a, b) => a - b)
      .map(at => ({ at, state: {} }));
  },

  actions: {
    show(ctx, args) {
      ctx.state.view = args?.value === "tomorrow" ? "tomorrow" : "today";
    },
    async refresh(ctx) {
      Object.assign(ctx.state, await loadTides(ctx));
    },
  },

  render(ctx) {
    const v = view(ctx);
    if (!v.heights.length || !v.tides.length) {
      return VStack(
        ui.root,
        ctx.loadError
          ? ui.empty("cloud-slash", "No tides now", `${PLACE}, NOAA didn't answer`)
          : ui.empty("waves", "Tides", PLACE),
      );
    }
    if (ctx.family === "small") return renderSmall(ctx, v);
    if (ctx.family === "medium") return renderMedium(ctx, v);
    return renderLarge(ctx, v);
  },

  lockScreen: {
    circular: ctx => {
      const next = view(ctx, "today").next;
      return VStack(
        { spacing: 0 },
        Icon(next?.high ? "arrow-up" : "arrow-down", {
          font: 17,
          label: next ? `${kind(next)} tide` : "Tides",
        }),
        Text(next ? clock(ctx, next.at) : "Tide", { font: 13, weight: "semibold", minScale: 0.6 }),
      );
    },
    rectangular: ctx => {
      const v = view(ctx, "today");
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(`Tides, ${PLACE}`, { font: 15, weight: "semibold", lineLimit: 1 }),
        [v.high, v.low].map((tide, index) =>
          Text(
            tide
              ? `${kind(tide)} ${clock(ctx, tide.at)}, ${level(ctx, tide.value)}`
              : index
                ? "No low tide"
                : "No high tide",
            {
              font: 15,
              lineLimit: 1,
            },
          ),
        ),
      );
    },
    inline: ctx => {
      const next = view(ctx, "today").next;
      return Text(next ? `${kind(next)} tide ${clock(ctx, next.at)}` : `Tides ${PLACE}`);
    },
  },
};
