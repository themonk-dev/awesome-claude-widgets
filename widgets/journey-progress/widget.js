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

// Journey Progress: a live bar from departure to arrival for a train, with the next stop.

// Each stop with its local time, 24 hour. The first is the departure, the last the arrival.
const STOPS = [
  ["London King's Cross", "09:00"],
  ["Peterborough", "09:45"],
  ["York", "10:52"],
  ["Newcastle", "11:52"],
  ["Edinburgh", "13:20"],
];
const FROM = "London"; // short name for the start
const TO = "Edinburgh"; // short name for the end
const DATE = ""; // "" runs the times every day; "2026-12-24" for one trip on that day
const LINK = "https://www.nationalrail.co.uk/"; // your booking or live tracking page
const MINUTE = 60000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const ui = designSystem("blue");

function zoneParts(ms, timeZone) {
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
  });
  const out = {};
  for (const { type, value } of format.formatToParts(ms)) {
    if (type !== "literal") out[type] = Number(value);
  }
  return out;
}

// The moment a wall clock in the zone shows this date and time. Two passes settle the offset.
function wallClock(year, month, day, hour, minute, timeZone) {
  const wanted = Date.UTC(year, month - 1, day, hour, minute);
  let guess = wanted;
  for (let pass = 0; pass < 2; pass += 1) {
    const shown = zoneParts(guess, timeZone);
    guess += wanted - Date.UTC(shown.year, shown.month - 1, shown.day, shown.hour, shown.minute);
  }
  return guess;
}

// Each stop's moment on the trip that leaves on the given day. A time earlier than the stop
// before it is the next day.
function tripOn(ctx, addDays) {
  const base = DATE
    ? { year: +DATE.slice(0, 4), month: +DATE.slice(5, 7), day: +DATE.slice(8, 10) }
    : zoneParts(ctx.now, ctx.timeZone);
  const times = [];
  for (const [, clock] of STOPS) {
    const [hour, minute] = clock.split(":").map(Number);
    let at = wallClock(base.year, base.month, base.day + addDays, hour, minute, ctx.timeZone);
    while (times.length && at <= times.at(-1)) at += DAY;
    times.push(at);
  }
  return { times, leaves: times[0], arrives: times.at(-1) };
}

// Today's trip, or tomorrow's once today's has been in for an hour.
function journey(ctx) {
  let trip = tripOn(ctx, 0);
  if (!DATE && ctx.now >= trip.arrives + HOUR) trip = tripOn(ctx, 1);
  const { now } = ctx;
  let phase = "on";
  if (now < trip.leaves) phase = "before";
  else if (now >= trip.arrives) phase = "done";
  let share = (now - trip.leaves) / (trip.arrives - trip.leaves);
  if (phase === "before") share = 0;
  if (phase === "done") share = 1;
  const next = phase === "on" ? trip.times.findIndex(at => at > now) : -1;
  return { ...trip, now, phase, share, next };
}

const clockText = (ctx, ms) =>
  new Date(ms).toLocaleTimeString(ctx.locale, {
    hour: "numeric",
    minute: "2-digit",
    hour12: ctx.units.hours === 12,
    timeZone: ctx.timeZone,
  });

function span(ms) {
  const minutes = Math.round(ms / MINUTE);
  const hours = Math.floor(minutes / 60);
  if (hours === 0) return `${minutes} min`;
  return minutes % 60 ? `${hours} h ${minutes % 60} min` : `${hours} h`;
}

const stopCount = count => `${count} ${count === 1 ? "stop" : "stops"}`;
const firstWord = name => name.split(" ")[0];

// Within the last hour before leaving or arriving, the value is a live countdown.
const soon = trip => (trip.phase === "on" ? trip.arrives : trip.leaves) - trip.now <= HOUR;

function heroLabel(trip) {
  if (trip.phase === "done") return "Arrived at";
  if (trip.phase === "on") return soon(trip) ? "Arrives in" : "Arrives at";
  return soon(trip) ? "Leaves in" : "Leaves at";
}

function heroValue(ctx, trip, size) {
  if (trip.phase !== "done" && soon(trip)) {
    return ui.timer(trip.phase === "on" ? trip.arrives : trip.leaves, { size });
  }
  return ui.text(
    clockText(ctx, trip.phase === "before" ? trip.leaves : trip.arrives),
    size,
    "bold",
    {
      color: ui.accent.text,
      contentTransition: "numericText",
      accentable: true,
      minScale: 0.8,
    },
  );
}

// Two short lines under the bar: what comes next, and the other end.
function underLines(ctx, trip) {
  if (trip.phase === "on") {
    const next =
      trip.next < STOPS.length - 1
        ? `Next ${firstWord(STOPS[trip.next][0])} ${clockText(ctx, trip.times[trip.next])}`
        : `Next stop ${TO}`;
    return [next, `Arr ${clockText(ctx, trip.arrives)}`];
  }
  if (trip.phase === "done") {
    return [`Left ${clockText(ctx, trip.leaves)}`, span(trip.arrives - trip.leaves)];
  }
  return [`${stopCount(STOPS.length - 2)} on the way`, `Arr ${clockText(ctx, trip.arrives)}`];
}

const hero = (ctx, trip, size) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(heroLabel(trip)),
    heroValue(ctx, trip, size),
  );

const ends = (left, right, size = fontSize.caption) =>
  HStack(
    { spacing: 8, ...fullWidth },
    ui.tertiary(left, size),
    ui.space(4),
    ui.tertiary(right, size, plain),
  );

// The bar from start to end, the two names over it and two lines under it.
const route = (ctx, trip, withLines) =>
  VStack(
    { spacing: 6, ...fullWidth },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text(FROM, fontSize.title, "semibold"),
      ui.space(4),
      ui.text(TO, fontSize.title, "semibold"),
    ),
    ui.bar(trip.share, { height: 10 }),
    withLines ? ends(...underLines(ctx, trip)) : null,
  );

const track = ui.linkButton(LINK, "Track", { icon: "train-simple" });

function stopLead(trip, index) {
  if (trip.phase === "done" || index < trip.next) {
    return ui.badge("check", "Passed", { size: 24, done: true });
  }
  if (index === trip.next) return ui.badge("train-simple", "Next stop", { size: 24 });
  return ui.letter(index + 1, { size: 24, done: true });
}

function stopRows(ctx, trip, height) {
  return STOPS.map(([name], index) => {
    const passed = trip.phase === "done" || (trip.phase === "on" && index < trip.next);
    const next = index === trip.next;
    let color = palette.label;
    if (passed) color = palette.tertiaryLabel;
    if (next) color = ui.accent.text;
    return HStack(
      { spacing: 12, height, ...fullWidth },
      stopLead(trip, index),
      ui.text(name, fontSize.body, next ? "semibold" : "regular", { color, ...fullWidth }),
      ui.text(clockText(ctx, trip.times[index]), fontSize.body, next ? "semibold" : "regular", {
        color: passed ? palette.tertiaryLabel : palette.label,
        ...plain,
      }),
    );
  });
}

const fact = (name, value) =>
  VStack(
    { align: "leading", spacing: 4, ...fullWidth },
    ui.secondary(name, fontSize.caption),
    ui.text(value, fontSize.body, "semibold"),
  );

const facts = (ctx, trip) =>
  ui.panel(
    { spacing: 0 },
    HStack(
      { spacing: 12, ...fullWidth },
      fact("Leaves", clockText(ctx, trip.leaves)),
      fact("Arrives", clockText(ctx, trip.arrives)),
      fact("Journey", span(trip.arrives - trip.leaves)),
    ),
  );

function renderSmall(ctx, trip) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 4, ...fullWidth },
      ui.secondary(`To ${TO}`, fontSize.body, { minScale: 0.8 }),
      ui.space(4),
      Link(
        LINK,
        Icon("arrow-up-right", {
          font: fontSize.caption,
          weight: "semibold",
          color: palette.secondaryLabel,
          label: "Track",
        }),
      ),
    ),
    ui.gap(4),
    ui.tertiary(heroLabel(trip)),
    heroValue(ctx, trip, fontSize.number),
    ui.space(8),
    ui.bar(trip.share),
    ui.gap(6),
    ends(clockText(ctx, trip.leaves), clockText(ctx, trip.arrives)),
  );
}

function renderMedium(ctx, trip) {
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack({ spacing: 12, align: "top", ...fullWidth }, hero(ctx, trip, fontSize.number), track),
    ui.space(8),
    route(ctx, trip, true),
  );
}

function renderLarge(ctx, trip) {
  const extraLarge = ctx.family === "extraLarge";
  const room = ctx.height - 40 - 62 - 16 - 62 - 16 - 24 - (extraLarge ? 16 + 64 : 0);
  const rowHeight = Math.min(48, Math.max(30, Math.floor(room / STOPS.length)));
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack({ spacing: 12, align: "top", ...fullWidth }, hero(ctx, trip, fontSize.hero), track),
    ui.gap(16),
    route(ctx, trip, true),
    ui.gap(16),
    ui.header(`${stopCount(STOPS.length - 1)} to ${TO}`),
    stopRows(ctx, trip, rowHeight),
    ui.space(0),
    extraLarge ? [ui.gap(16), facts(ctx, trip)] : null,
  );
}

widget = {
  layout: 2,
  initialState: {},
  refreshMinutes: 60,

  // Redraw every 15 minutes on the way, and as the trip starts and ends.
  timeline(ctx) {
    const times = [];
    for (const trip of [tripOn(ctx, 0), tripOn(ctx, 1)]) {
      times.push(trip.leaves - HOUR, trip.leaves, trip.arrives - HOUR, trip.arrives);
      times.push(trip.arrives + HOUR);
      for (let at = trip.leaves + 15 * MINUTE; at < trip.arrives; at += 15 * MINUTE) times.push(at);
    }
    return [...new Set(times)]
      .filter(at => at > ctx.now && at < ctx.now + DAY)
      .sort((a, b) => a - b)
      .slice(0, 50)
      .map(at => ({ at: at + 1000, state: {} }));
  },

  render(ctx) {
    const trip = journey(ctx);
    if (ctx.family === "small") return renderSmall(ctx, trip);
    if (ctx.family === "medium") return renderMedium(ctx, trip);
    return renderLarge(ctx, trip);
  },

  lockScreen: {
    circular: ctx => {
      const trip = journey(ctx);
      let value = clockText(ctx, trip.leaves);
      if (trip.phase === "on")
        value = span(trip.arrives - ctx.now)
          .replace(/ h /, "h")
          .replace(" min", "m");
      if (trip.phase === "done") value = "In";
      return Gauge({
        value: trip.share,
        max: 1,
        label: "Trip",
        valueLabel: value,
        style: "circularCapacity",
      });
    },
    rectangular: ctx => {
      const trip = journey(ctx);
      const lines = underLines(ctx, trip);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("train-simple", { font: 14, style: "fill" }),
          Text(`To ${TO}`, { font: 15, weight: "semibold", lineLimit: 1 }),
        ),
        Text(trip.phase === "on" ? lines[0] : lines[1], { font: 15, lineLimit: 1, minScale: 0.6 }),
        Progress({ value: trip.share, total: 1 }),
      );
    },
    inline: ctx => {
      const trip = journey(ctx);
      if (trip.phase === "on") return Text(`${TO} at ${clockText(ctx, trip.arrives)}`);
      if (trip.phase === "done") return Text(`In ${TO}`);
      return Text(`Leaves ${clockText(ctx, trip.leaves)} for ${TO}`);
    },
  },
};
