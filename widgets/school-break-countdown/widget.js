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

// School Break Countdown: days to the next school holiday for one region.

// A region openholidaysapi.org covers (European countries; the UK isn't in it). country is its
// ISO code, subdivision the code openholidaysapi.org lists for it, name a short place name.
const REGION = { country: "DE", subdivision: "DE-BE", name: "Berlin" };
const API =
  "https://openholidaysapi.org/SchoolHolidays" +
  `?countryIsoCode=${REGION.country}&subdivisionCode=${REGION.subdivision}&languageIsoCode=EN`;
const DAY = 86400000;

const ui = designSystem("green");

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

// Days are whole days since 1970, from a date or from a moment in the zone.
const dayOfDate = text =>
  /^\d{4}-\d{2}-\d{2}/.test(text ?? "")
    ? Date.UTC(+text.slice(0, 4), +text.slice(5, 7) - 1, +text.slice(8, 10)) / DAY
    : NaN;
const today = ctx => {
  const { year, month, day } = zoneParts(ctx.now, ctx.timeZone);
  return Date.UTC(year, month - 1, day) / DAY;
};
const dateOfDay = day => new Date(day * DAY).toISOString().slice(0, 10);
const dayText = (ctx, day, options) =>
  new Date(day * DAY).toLocaleDateString(ctx.locale, { ...options, timeZone: "UTC" });
const days = count => `${count} ${count === 1 ? "day" : "days"}`;
const toShareOf = value => Math.max(0, Math.min(1, value));

// "Christmas holidays" reads as "Christmas break".
const breakName = item =>
  /holiday/i.test(item.name) ? `${item.name.replace(/\s*holidays?\s*$/i, "")} break` : item.name;
const shortName = item => item.name.replace(/\s*holidays?\s*$/i, "") || item.name;

// The first weekday after a break.
function backOn(item) {
  let day = item.end + 1;
  while ([0, 6].includes(new Date(day * DAY).getUTCDay())) day += 1;
  return day;
}

const range = (ctx, item) =>
  item.start === item.end
    ? dayText(ctx, item.start, { month: "short", day: "numeric" })
    : `${dayText(ctx, item.start, { month: "short", day: "numeric" })} to ${dayText(ctx, item.end, { month: "short", day: "numeric" })}`;

// What a view shows: the break, days to it or left of it, and the share of the term or break gone.
function plan(ctx, offset) {
  const breaks = ctx.state.breaks ?? [];
  const now = today(ctx);
  const first = breaks.findIndex(item => item.end >= now);
  if (first < 0) return null;
  const index = Math.min(first + offset, breaks.length - 1);
  const item = breaks[index];
  if (item.start <= now) {
    const left = item.end - now + 1;
    return {
      item,
      on: true,
      count: left,
      share: toShareOf((now - item.start + 1) / (item.end - item.start + 1)),
      value: "On break",
      line: `${days(left)} left, back ${dayText(ctx, backOn(item), { weekday: "short", month: "short", day: "numeric" })}`,
    };
  }
  const before = breaks[index - 1];
  const termStart = before ? before.end + 1 : null;
  return {
    item,
    on: false,
    count: item.start - now,
    share: termStart === null ? 0 : toShareOf((now - termStart) / (item.start - termStart)),
    value: days(item.start - now),
    line: `${dayText(ctx, item.start, { weekday: "short", month: "short", day: "numeric" })} to ${dayText(ctx, item.end, { month: "short", day: "numeric" })}`,
  };
}

const ringFor = (shown, diameter) =>
  ui.ring(
    diameter,
    shown.share,
    diameter >= 90
      ? VStack(
          { spacing: 2 },
          ui.text(`${Math.round(shown.share * 100)}%`, 20, "bold", plain),
          ui.tertiary(shown.on ? "of break" : "of term"),
        )
      : ui.icon("backpack", fontSize.title, "School"),
  );

const flipButton = ctx =>
  ui.iconButton("flip", {
    icon: ctx.state.view ? "caret-left" : "caret-right",
    label: ctx.state.view ? "Back to this break" : "Show the next break",
  });

const bigValue = shown =>
  ui.text(shown.value, shown.on ? fontSize.number : fontSize.hero, "bold", {
    color: ui.accent.text,
    contentTransition: "numericText",
    accentable: true,
    minScale: 0.8,
  });

const details = (ctx, shown) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.secondary(breakName(shown.item), fontSize.body, fullWidth),
      flipButton(ctx),
    ),
    bigValue(shown),
    ui.secondary(shown.line, fontSize.body, { minScale: 0.9 }),
  );

// The next 12 months from the first of this month: breaks as spans on a bar, today as a dot.
function yearBar(ctx) {
  const now = today(ctx);
  const date = new Date(now * DAY);
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const from = Date.UTC(year, month, 1) / DAY;
  const to = Date.UTC(year + 1, month, 1) / DAY;
  const at = day => toShareOf((day - from) / (to - from));
  const spans = [];
  for (const item of ctx.state.breaks ?? []) {
    if (item.end < from || item.start >= to) continue;
    const left = at(item.start);
    const right = Math.max(at(item.end + 1), left + 0.006);
    spans.push(["M", left, 0], ["L", right, 0], ["L", right, 1], ["L", left, 1], ["Z"]);
  }
  const months = Array.from({ length: 12 }, (_, index) =>
    new Date(Date.UTC(year, month + index, 1)).toLocaleDateString(ctx.locale, {
      month: "narrow",
      timeZone: "UTC",
    }),
  );
  const mark = at(now);
  return ui.panel(
    { spacing: 8 },
    ui.secondary("Breaks in the next 12 months"),
    ZStack(
      { height: 12, maxWidth: "infinity", clip: "capsule", label: "The year with school breaks" },
      Rectangle({ fill: ui.track }),
      spans.length ? Path({ d: spans, fill: ui.accent.fill, accentable: true, ...stretch }) : null,
      Path({
        d: [
          ["M", mark, 0],
          ["L", Math.min(1, mark + 0.008), 0],
          ["L", Math.min(1, mark + 0.008), 1],
          ["L", mark, 1],
          ["Z"],
        ],
        fill: palette.label,
        ...stretch,
      }),
    ),
    HStack(
      { spacing: 0, ...fullWidth },
      months.map(letter => ui.tertiary(letter, fontSize.caption, { maxWidth: "infinity" })),
    ),
  );
}

function comingRows(ctx, shown, room) {
  const now = today(ctx);
  const rest = (ctx.state.breaks ?? []).filter(item => item.end >= now);
  const count = ui.rowsThatFit(room, 36, rest.length);
  return rest.slice(0, count).map(item =>
    HStack(
      { spacing: 8, height: 36, ...fullWidth },
      ui.text(shortName(item), fontSize.body, "semibold", fullWidth),
      ui.secondary(range(ctx, item), fontSize.body, { width: 124, frameAlign: "leading" }),
      ui.text(item.start <= now ? "Now" : days(item.start - now), fontSize.body, "semibold", {
        color: item === shown.item ? ui.accent.text : palette.label,
        width: 72,
        frameAlign: "trailing",
        ...plain,
      }),
    ),
  );
}

function emptyState(ctx) {
  if (ctx.loadError && !ctx.state.breaks) {
    return ui.empty("cloud-slash", "School breaks", "The holiday list didn't load");
  }
  if (!ctx.state.breaks) return ui.empty("backpack", "School breaks", `Loading ${REGION.name}`);
  return ui.empty("backpack", "School breaks", `None listed for ${REGION.name}`);
}

function renderSmall(ctx, shown) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.secondary(breakName(shown.item), fontSize.body, { minScale: 0.9 }),
    bigValue(shown),
    ui.space(8),
    HStack({ spacing: 8, ...fullWidth }, ringFor(shown, 44), ui.space(0), flipButton(ctx)),
  );
}

function renderMedium(ctx, shown) {
  return HStack({ ...ui.root, spacing: 16 }, ringFor(shown, 112), details(ctx, shown));
}

function renderLarge(ctx, shown) {
  const extraLarge = ctx.family === "extraLarge";
  const room = ctx.height - 40 - 110 - 16 - 24 - (extraLarge ? 98 + 16 : 0);
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack({ spacing: 16, height: 110, ...fullWidth }, ringFor(shown, 110), details(ctx, shown)),
    ui.gap(16),
    extraLarge ? [yearBar(ctx), ui.gap(16)] : null,
    ui.header(`Coming up in ${REGION.name}`),
    comingRows(ctx, shown, room),
    ui.space(0),
  );
}

widget = {
  layout: 2,
  initialState: { breaks: null, view: 0 },
  refreshMinutes: 720,

  async load(ctx) {
    const now = today(ctx);
    const reply = await fetch(
      `${API}&validFrom=${dateOfDay(now - 200)}&validTo=${dateOfDay(now + 365)}`,
    );
    if (!reply.ok) throw new Error(`openholidaysapi.org answered ${reply.status}`);
    const list = await reply.json();
    if (!Array.isArray(list)) throw new Error("No school holidays in the reply");
    const englishName = names =>
      (Array.isArray(names) ? (names.find(name => name?.language === "EN") ?? names[0]) : null)
        ?.text;
    ctx.state.breaks = list
      .map(item => ({
        name: String(englishName(item?.name) || "School holidays").slice(0, 40),
        start: dayOfDate(item?.startDate),
        end: dayOfDate(item?.endDate),
      }))
      .filter(item => item.start <= item.end)
      .sort((a, b) => a.start - b.start)
      .slice(0, 24);
  },

  // Redraw just after the next midnights, as the count moves on.
  timeline(ctx) {
    const { hour, minute, second } = zoneParts(ctx.now, ctx.timeZone);
    const midnight = ctx.now - ((hour * 60 + minute) * 60 + second) * 1000 - (ctx.now % 1000) + DAY;
    return [0, 1, 2].map(index => ({ at: midnight + index * DAY + 1000, state: {} }));
  },

  actions: {
    flip(ctx) {
      ctx.state.view = ctx.state.view ? 0 : 1;
    },
  },

  render(ctx) {
    const shown = plan(ctx, ctx.state.view || 0);
    if (!shown) return VStack({ ...ui.root, spacing: 0 }, emptyState(ctx));
    if (ctx.family === "small") return renderSmall(ctx, shown);
    if (ctx.family === "medium") return renderMedium(ctx, shown);
    return renderLarge(ctx, shown);
  },

  lockScreen: {
    circular: ctx => {
      const shown = plan(ctx, 0);
      let value = "-";
      if (shown) value = shown.on ? "Off" : String(shown.count);
      return Gauge({
        value: shown ? shown.share : 0,
        max: 1,
        valueLabel: value,
        label: shown && !shown.on ? "days" : "break",
        style: "circularCapacity",
      });
    },
    rectangular: ctx => {
      const shown = plan(ctx, 0);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("backpack", { font: 14 }),
          Text(shown ? breakName(shown.item) : "School breaks", {
            font: 15,
            weight: "semibold",
            lineLimit: 1,
          }),
        ),
        Text(shown ? shown.value : "-", { font: 15, lineLimit: 1 }),
        Text(shown ? shown.line : REGION.name, { font: 15, lineLimit: 1, minScale: 0.7 }),
      );
    },
    inline: ctx => {
      const shown = plan(ctx, 0);
      if (!shown) return Text("School breaks");
      if (shown.on) return Text(`${breakName(shown.item)}, ${days(shown.count)} left`);
      return Text(`${breakName(shown.item)} in ${shown.value}`);
    },
  },
};
