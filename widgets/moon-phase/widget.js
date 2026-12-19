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

// Moon Phase: tonight's moon in a ring for the lunar month, days to the next full and new moon,
// and the next 4 phases. Worked out on the iPhone, with no network.

const DAY = 86400000;
const STEP = 3 * 3600000; // the picture moves on every 3 hours
const MONTH = 29.530589; // days in a lunar month, new moon to new moon

const ui = designSystem("purple");

const PHASES = ["New moon", "First quarter", "Full moon", "Last quarter"];
const BETWEEN = ["Waxing crescent", "Waxing gibbous", "Waning gibbous", "Waning crescent"];
const SHORT = ["New", "1st qtr", "Full", "Last qtr"];

const radians = degrees => (degrees * Math.PI) / 180;
const turn = degrees => ((degrees % 360) + 360) % 360;

// How far the moon is around from the sun, 0 to 360 degrees, from low-precision positions of
// both (good to well under a degree, which is a few hours of the lunar month).
function elongation(ms) {
  const days = ms / DAY - 10957.5; // days since noon on 1 January 2000, UTC
  const sunAnomaly = radians(357.529 + 0.98560028 * days);
  const sun =
    280.459 + 0.98564736 * days + 1.915 * Math.sin(sunAnomaly) + 0.02 * Math.sin(2 * sunAnomaly);
  const moonAnomaly = radians(134.963 + 13.064993 * days);
  const moonFromSun = radians(297.85 + 12.190749 * days);
  const moon =
    218.316 +
    13.176396 * days +
    6.289 * Math.sin(moonAnomaly) +
    1.274 * Math.sin(2 * moonFromSun - moonAnomaly) +
    0.658 * Math.sin(2 * moonFromSun) -
    0.186 * Math.sin(sunAnomaly);
  return turn(moon - sun);
}

// The share of the month passed (0 at new moon, 0.5 at full) and the share of the disc lit.
function moonState(ms) {
  const angle = elongation(ms);
  return { month: angle / 360, lit: (1 - Math.cos(radians(angle))) / 2, waxing: angle < 180 };
}

// The next `count` main phases after `ms`: found by stepping ahead until the moon crosses the
// next quarter, then halving the gap down to a minute.
function nextPhases(ms, count) {
  const found = [];
  let quarter = Math.floor(elongation(ms) / 90);
  let from = ms;
  while (found.length < count) {
    const target = ((quarter + 1) % 4) * 90;
    const past = at => turn(elongation(at) - target) < 180;
    let to = from + DAY / 4;
    while (!past(to)) to += DAY / 4;
    let low = to - DAY / 4;
    while (to - low > 60000) {
      const middle = (low + to) / 2;
      if (past(middle)) to = middle;
      else low = middle;
    }
    quarter = (quarter + 1) % 4;
    found.push({ at: to, phase: quarter });
    from = to + 60000;
  }
  return found;
}

const dayKey = (ms, timeZone) => new Date(ms).toLocaleDateString("en-CA", { timeZone });
const daysBetween = (ctx, ms) =>
  Math.round(
    (Date.parse(dayKey(ms, ctx.timeZone)) - Date.parse(dayKey(ctx.now, ctx.timeZone))) / DAY,
  );

// Everything the widget shows, at the start of this 3-hour step.
function tonight(ctx) {
  const at = ctx.now - (ctx.now % STEP);
  const moon = moonState(at);
  const next = nextPhases(ctx.now, 4).map(item => ({ ...item, days: daysBetween(ctx, item.at) }));
  const today = dayKey(ctx.now, ctx.timeZone);
  const sameDay = next.find(item => dayKey(item.at, ctx.timeZone) === today);
  const name = sameDay ? PHASES[sameDay.phase] : BETWEEN[Math.floor(moon.month * 4) % 4];
  return {
    moon,
    name,
    next,
    full: next.find(item => item.phase === 2),
    fresh: next.find(item => item.phase === 0),
    percent: Math.round(moon.lit * 100),
    age: Math.floor(moon.month * MONTH) + 1,
  };
}

const inDays = days => {
  if (days <= 0) return "Tonight";
  return days === 1 ? "1 day" : `${days} days`;
};
const countdown = (item, word) =>
  item.days <= 0 ? `${word} moon tonight` : `${word} in ${inDays(item.days)}`;
const dateOf = (ctx, ms) =>
  new Date(ms).toLocaleDateString(ctx.locale, {
    timeZone: ctx.timeZone,
    month: "short",
    day: "numeric",
  });

// The moon: a faint full disc with the lit part on top as one shape. The lit part runs round
// the bright edge, then back along the line between day and night, drawn as half an ellipse.
function disc(size, moon, { label, shade = ui.track, light = ui.accent.fill } = {}) {
  const bend = 0.5523; // how far a curve's handles reach to draw a quarter circle
  const edge = 0.5 - moon.lit; // where the line between day and night crosses the middle, from -0.5 to 0.5
  const x = value => (moon.waxing ? value : 1 - value);
  const lit = [
    ["M", 0.5, 0],
    ["C", x(0.5 + 0.5 * bend), 0, x(1), 0.5 - 0.5 * bend, x(1), 0.5],
    ["C", x(1), 0.5 + 0.5 * bend, x(0.5 + 0.5 * bend), 1, 0.5, 1],
    ["C", x(0.5 + edge * bend), 1, x(0.5 + edge), 0.5 + 0.5 * bend, x(0.5 + edge), 0.5],
    ["C", x(0.5 + edge), 0.5 - 0.5 * bend, x(0.5 + edge * bend), 0, 0.5, 0],
    ["Z"],
  ];
  return ZStack(
    {
      width: size,
      height: size,
      label: label ?? `Moon, ${Math.round(moon.lit * 100)} percent lit`,
    },
    Circle({ fill: shade, width: size, height: size }),
    Path({ d: lit, fill: light, accentable: true, width: size, height: size }),
  );
}

// The look of each main phase, for the small discs in lists.
const phaseMoon = phase => ({ lit: [0, 0.5, 1, 0.5][phase], waxing: phase !== 3 });

const moonRing = (facts, size) =>
  ui.ring(
    size,
    facts.moon.month,
    disc(Math.round(size * 0.6), facts.moon, {
      label: `${facts.name}, ${facts.percent} percent lit`,
    }),
  );

const viewOf = ctx => ctx.state.view;
const flipButton = ctx =>
  ui.iconButton("toggle", {
    icon: viewOf(ctx) === "tonight" ? "calendar" : "moon",
    label: viewOf(ctx) === "tonight" ? "Show the next phases" : "Show tonight",
  });

const fact = (name, value, accent) =>
  VStack(
    { align: "leading", spacing: 2 },
    ui.secondary(name),
    ui.text(value, fontSize.title, "semibold", {
      color: accent ? ui.accent.text : palette.label,
      contentTransition: "numericText",
    }),
  );

const countdowns = facts =>
  HStack(
    { spacing: 16, ...fullWidth },
    fact("Full moon", inDays(facts.full.days), true),
    fact("New moon", inDays(facts.fresh.days)),
  );

const phaseRow = (ctx, item) =>
  ui.row(PHASES[item.phase], {
    lead: disc(28, phaseMoon(item.phase), { label: PHASES[item.phase] }),
    detail: dateOf(ctx, item.at),
    value: item.days <= 0 ? "Tonight" : `${item.days} d`,
  });

const phaseList = (ctx, facts) =>
  VStack(
    { align: "leading", spacing: 0, ...fullWidth },
    ui.header("Next phases"),
    facts.next.map(item => phaseRow(ctx, item)),
  );

const topBlock = facts =>
  HStack(
    { spacing: 16, ...fullWidth },
    moonRing(facts, 116),
    VStack(
      { align: "leading", spacing: 0, ...fullWidth },
      ui.hero("Tonight", facts.name, `${facts.percent}% lit, day ${facts.age} of 30`),
      ui.gap(10),
      countdowns(facts),
    ),
  );

// The next 30 nights as dots, brighter for a fuller moon.
const nights = (ctx, width) =>
  VStack(
    { align: "leading", spacing: 8, ...fullWidth },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text("Next 30 nights", fontSize.title, "semibold", fullWidth),
      ui.tertiary("brighter is fuller"),
    ),
    Dots({
      data: Array.from({ length: 30 }, (_, index) =>
        Math.max(0.06, moonState(ctx.now - (ctx.now % STEP) + index * DAY).lit),
      ),
      columns: 10,
      gap: 0.3,
      shape: "circle",
      color: ui.accent.fill,
      width,
      label: "Moonlight over the next 30 nights",
    }),
  );

function renderSmall(ctx, facts) {
  if (viewOf(ctx) === "next") {
    return VStack(
      { ...ui.root, align: "leading", spacing: 0 },
      HStack(
        { spacing: 8, ...fullWidth },
        ui.text("Next", fontSize.body, "semibold", fullWidth),
        flipButton(ctx),
      ),
      ui.gap(4),
      facts.next
        .slice(0, 2)
        .map(item =>
          VStack(
            { align: "leading", spacing: 2, height: 38, ...fullWidth },
            ui.text(PHASES[item.phase], fontSize.body, "semibold"),
            ui.secondary(
              item.days <= 0 ? "Tonight" : `${dateOf(ctx, item.at)}, ${item.days} d`,
              fontSize.caption,
            ),
          ),
        ),
    );
  }
  const soonest =
    facts.full.at < facts.fresh.at ? countdown(facts.full, "Full") : countdown(facts.fresh, "New");
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 8, align: "top", ...fullWidth },
      moonRing(facts, 64),
      ui.space(),
      flipButton(ctx),
    ),
    ui.space(8),
    ui.text(facts.name, fontSize.body, "semibold", { minScale: 0.8, ...fullWidth }),
    ui.text(soonest, fontSize.caption, "regular", { color: ui.accent.text, ...fullWidth }),
  );
}

function renderMedium(ctx, facts) {
  if (viewOf(ctx) === "next") {
    return VStack(
      { ...ui.root, spacing: 0 },
      HStack(
        { spacing: 8, ...fullWidth },
        ui.text("Next 4 phases", fontSize.title, "semibold", fullWidth),
        flipButton(ctx),
      ),
      ui.space(4),
      HStack(
        { spacing: 8, align: "top", ...fullWidth },
        facts.next.map(item =>
          VStack(
            { spacing: 4, maxWidth: "infinity" },
            disc(24, phaseMoon(item.phase), { label: PHASES[item.phase] }),
            ui.text(SHORT[item.phase], fontSize.body, "semibold"),
            ui.secondary(dateOf(ctx, item.at), fontSize.caption),
            ui.tertiary(item.days <= 0 ? "Tonight" : `in ${item.days} d`),
          ),
        ),
      ),
    );
  }
  return HStack(
    { ...ui.root, spacing: 16 },
    moonRing(facts, 108),
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      HStack(
        { spacing: 8, ...fullWidth },
        ui.secondary(`Tonight, ${facts.percent}% lit`, fontSize.body, fullWidth),
        flipButton(ctx),
      ),
      ui.text(facts.name, 20, "bold", { minScale: 0.8, ...fullWidth }),
      ui.space(10),
      countdowns(facts),
    ),
  );
}

function renderLarge(ctx, facts) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    topBlock(facts),
    ui.space(16),
    extraLarge ? [nights(ctx, Math.min(ctx.width - 40, 300)), ui.space(16)] : null,
    phaseList(ctx, facts),
  );
}

widget = {
  layout: 2,
  initialState: { view: "tonight" },
  refreshMinutes: 720,

  // Draw at each of the next 12 three-hour steps, so the moon and countdowns move on by themselves.
  timeline(ctx) {
    const start = ctx.now - (ctx.now % STEP);
    return Array.from({ length: 12 }, (_, index) => ({
      at: start + (index + 1) * STEP + 1000,
      state: {},
    }));
  },

  actions: {
    toggle(ctx) {
      ctx.state.view = viewOf(ctx) === "tonight" ? "next" : "tonight";
    },
  },

  render(ctx) {
    const facts = tonight(ctx);
    if (ctx.family === "small") return renderSmall(ctx, facts);
    if (ctx.family === "medium") return renderMedium(ctx, facts);
    return renderLarge(ctx, facts);
  },

  lockScreen: {
    circular: ctx => {
      const facts = tonight(ctx);
      return VStack(
        { spacing: 2 },
        disc(28, facts.moon, {
          shade: { color: palette.label, opacity: 0.25 },
          light: palette.label,
        }),
        Text(`${facts.percent}%`, { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
      );
    },
    rectangular: ctx => {
      const facts = tonight(ctx);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(facts.name, { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
        Text(countdown(facts.full, "Full"), { font: 15, lineLimit: 1, minScale: 0.6 }),
        Text(countdown(facts.fresh, "New"), { font: 15, lineLimit: 1, minScale: 0.6 }),
      );
    },
    inline: ctx => {
      const facts = tonight(ctx);
      return Text(`${facts.name}, ${facts.percent}%`);
    },
  },
};
