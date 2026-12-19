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

// F1 Next Session: the next Formula 1 session with its place, day and time in your time zone,
// and a countdown. Sessions come from OpenF1's public API.

const SESSIONS = "https://api.openf1.org/v1/sessions?year=";
const OFF_SEASON_DAYS = 21; // more days than this to the next session reads as the off-season
const HOUR = 3600000;
const DAY = 24 * HOUR;

const ui = designSystem("red");

const SHORT_NAMES = {
  "Practice 1": "FP1",
  "Practice 2": "FP2",
  "Practice 3": "FP3",
  "Sprint Qualifying": "SQ",
  Sprint: "Sprint",
  Qualifying: "Quali",
  Race: "Race",
};

const sessions = ctx => ctx.state.sessions ?? [];
const nextSession = ctx => sessions(ctx).find(session => session.end > ctx.now) ?? null;
const weekendOf = (ctx, session) =>
  sessions(ctx).filter(other => other.meeting === session.meeting);
const isTest = session => /^Day \d/.test(session.name);

// The next weekends after this one, one session each.
function laterWeekends(ctx, session) {
  const seen = new Set([session.meeting]);
  const out = [];
  for (const other of sessions(ctx)) {
    if (other.start > session.start && !seen.has(other.meeting)) {
      seen.add(other.meeting);
      out.push(other);
    }
  }
  return out.slice(0, 3);
}

function sessionName(session, short = false) {
  if (isTest(session)) return `Testing day ${session.name.slice(4)}`;
  if (short && session.name === "Sprint Qualifying") return "Sprint quali";
  return session.name;
}
const tinyName = session =>
  isTest(session)
    ? `T${session.name.slice(4)}`
    : (SHORT_NAMES[session.name] ?? session.name.slice(0, 6));
const place = session =>
  session.country && session.country !== session.place
    ? `${session.place}, ${session.country}`
    : session.place;

const dayKey = (ctx, ms) => new Intl.DateTimeFormat("en-CA", { timeZone: ctx.timeZone }).format(ms);
const daysBetween = (ctx, from, to) =>
  Math.round((Date.parse(dayKey(ctx, to)) - Date.parse(dayKey(ctx, from))) / DAY);
const offSeason = (ctx, session) => daysBetween(ctx, ctx.now, session.start) > OFF_SEASON_DAYS;

const format = (ctx, ms, options) =>
  new Intl.DateTimeFormat(ctx.locale, { timeZone: ctx.timeZone, ...options }).format(ms);
const timeOf = (ctx, ms) =>
  format(ctx, ms, {
    hour: "numeric",
    minute: "2-digit",
    hourCycle: ctx.units.hours === 12 ? "h12" : "h23",
  });
const dateOf = (ctx, ms) => format(ctx, ms, { weekday: "short", month: "short", day: "numeric" });

// "Sat 2:30 PM" near, "Sat, Mar 13, 2:30 PM" in full, or the date alone in the off-season.
function when(ctx, session, full = false) {
  if (offSeason(ctx, session)) return dateOf(ctx, session.start);
  if (full) return `${dateOf(ctx, session.start)}, ${timeOf(ctx, session.start)}`;
  return `${format(ctx, session.start, { weekday: "short" })} ${timeOf(ctx, session.start)}`;
}

function sessionState(ctx, session) {
  if (session.end <= ctx.now) return "done";
  if (session.start <= ctx.now) return "live";
  return session === nextSession(ctx) ? "next" : "later";
}

// Start lights: one per session of the weekend. Lit when done, half lit for the next one.
function startLights(ctx, session, size = 14) {
  const weekend = weekendOf(ctx, session);
  const done = weekend.filter(other => other.end <= ctx.now).length;
  return HStack(
    { spacing: 6, ...fullWidth, label: `${done} of ${weekend.length} sessions done` },
    weekend.map(other => {
      const state = sessionState(ctx, other);
      return Circle({
        fill: state === "later" ? ui.track : ui.accent.fill,
        opacity: state === "next" ? 0.55 : 1,
        width: size,
        height: size,
        accentable: state !== "later",
      });
    }),
  );
}

function statusMark(ctx, session) {
  const state = sessionState(ctx, session);
  if (state === "done") {
    return Icon("check", {
      font: fontSize.body,
      weight: "bold",
      color: palette.tertiaryLabel,
      width: 20,
      label: "Done",
    });
  }
  return Circle({
    fill: state === "later" ? ui.track : ui.accent.fill,
    width: 10,
    height: 10,
    padding: 5,
    label: { live: "Live", next: "Next", later: "Later" }[state],
  });
}

function sessionRow(ctx, session, height, compact) {
  const state = sessionState(ctx, session);
  const done = state === "done";
  const nameProps = done ? { color: palette.tertiaryLabel } : {};
  const tag = { live: "Live", next: "Next" }[state];
  return HStack(
    { spacing: 10, height, ...fullWidth },
    statusMark(ctx, session),
    compact
      ? [
          ui.text(sessionName(session, true), fontSize.body, "semibold", {
            ...nameProps,
            ...fullWidth,
          }),
          ui.secondary(when(ctx, session), fontSize.body, plain),
        ]
      : [
          VStack(
            { align: "leading", spacing: 2, ...fullWidth },
            ui.text(sessionName(session), fontSize.body, "semibold", nameProps),
            ui.secondary(when(ctx, session, true), fontSize.caption),
          ),
          tag ? ui.text(tag, fontSize.body, "semibold", { color: ui.accent.text, ...plain }) : null,
        ],
  );
}

const weekendTitle = session => `${session.place} ${isTest(session) ? "testing" : "weekend"}`;

function weekendPlan(ctx, session, room, compact, trailing) {
  const weekend = weekendOf(ctx, session);
  const rowHeight = Math.max(
    compact ? 24 : 40,
    Math.min(52, Math.floor((room - 24) / weekend.length)),
  );
  return VStack(
    { spacing: 0, ...fullWidth },
    ui.header(weekendTitle(session), { icon: "flag-checkered", trailing }),
    ui.gap(4),
    weekend
      .slice(0, ui.rowsThatFit(room - 24, rowHeight, weekend.length))
      .map(other => sessionRow(ctx, other, rowHeight, compact)),
  );
}

const kicker = (ctx, session) => {
  if (offSeason(ctx, session)) return isTest(session) ? "Preseason" : "Off-season";
  return isTest(session) ? "Testing" : "Next session";
};

const sessionTitle = (session, size, short = false) =>
  ui.text(sessionName(session, short), size, "bold", { minScale: 0.7, ...fullWidth });

const viewButton = ctx =>
  ctx.state.view === "plan"
    ? ui.iconButton("toggle", { icon: "timer", label: "Show next session" })
    : ui.iconButton("toggle", { icon: "list-bullets", label: "Show weekend plan" });
const refreshButton = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

// The countdown as one big number with its unit: days, a live clock in the last day, or Live.
function daysLeft(ctx, session, size, short = false) {
  const left = session.start - ctx.now;
  const big = { color: ui.accent.text, accentable: true, ...plain };
  if (left <= 0) {
    return VStack(
      { align: "leading", spacing: 0 },
      ui.text("Live", size, "bold", big),
      ui.tertiary("now", fontSize.body),
    );
  }
  if (left < DAY) {
    return VStack(
      { align: "leading", spacing: 0 },
      ui.timer(session.start, { size: Math.round(size * 0.8) }),
      ui.tertiary("to go", fontSize.body),
    );
  }
  const days = daysBetween(ctx, ctx.now, session.start);
  return VStack(
    { align: "leading", spacing: 0, label: `${days} days to go` },
    ui.text(days, size, "bold", { ...big, minScale: 0.6 }),
    ui.tertiary(`${days === 1 ? "day" : "days"}${short ? "" : " to go"}`, fontSize.body),
  );
}

// A red tile that holds the countdown, the one bold shape of the widget.
const countTile = (ctx, session, width) =>
  VStack(
    {
      align: "leading",
      spacing: 0,
      width,
      maxHeight: "infinity",
      padding: 12,
      background: { color: ui.accent.fill, opacity: 0.14 },
      cornerRadius: 18,
    },
    Icon("flag-checkered", { font: fontSize.body, style: "fill", color: ui.accent.text }),
    ui.space(),
    daysLeft(ctx, session, fontSize.hero),
  );

function renderEmpty(ctx) {
  let note = "Loading sessions";
  if (ctx.loadError) note = "OpenF1 did not answer. Try again soon.";
  else if (ctx.state.sessions) note = "No session listed yet";
  return VStack({ ...ui.root, spacing: 0 }, ui.empty("flag-checkered", "Formula 1", note));
}

function renderSmall(ctx, session) {
  if (ctx.state.view === "plan") {
    return VStack(
      { ...ui.root, spacing: 0 },
      weekendPlan(ctx, session, ctx.height - 40, true, viewButton(ctx)),
      ui.space(),
    );
  }
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 8, align: "top", ...fullWidth },
      daysLeft(ctx, session, fontSize.hero, true),
      Spacer({ minLength: 0 }),
      viewButton(ctx),
    ),
    ui.space(6),
    ui.text(sessionName(session, true), fontSize.body, "semibold", { minScale: 0.8, ...fullWidth }),
    ui.secondary(`${session.place}, ${when(ctx, session)}`, fontSize.caption, {
      minScale: 0.8,
      ...fullWidth,
    }),
  );
}

function renderMedium(ctx, session) {
  if (ctx.state.view === "plan") {
    return HStack(
      { ...ui.root, spacing: 12, align: "top" },
      weekendPlan(ctx, session, ctx.height - 40, false),
      VStack({ spacing: 8, maxHeight: "infinity" }, viewButton(ctx), refreshButton(), ui.space()),
    );
  }
  return HStack(
    { ...ui.root, spacing: 14 },
    VStack(
      { align: "leading", spacing: 2, ...stretch },
      HStack(
        { spacing: 8, ...fullWidth },
        ui.header(kicker(ctx, session), { icon: "flag-checkered" }),
        viewButton(ctx),
      ),
      ui.space(4),
      sessionTitle(session, fontSize.title + 3),
      ui.secondary(place(session), fontSize.body, fullWidth),
      ui.text(when(ctx, session, true), fontSize.body, "semibold", fullWidth),
    ),
    countTile(ctx, session, 104),
  );
}

const nextWeekends = (ctx, session) =>
  HStack(
    { spacing: 12, align: "top", ...fullWidth },
    laterWeekends(ctx, session).map(other =>
      VStack(
        { align: "leading", spacing: 2, maxWidth: "infinity", frameAlign: "leading" },
        ui.text(other.place, fontSize.body, "semibold", { minScale: 0.8 }),
        ui.secondary(dateOf(ctx, other.start), fontSize.caption, { minScale: 0.8 }),
      ),
    ),
  );

function renderLarge(ctx, session) {
  const extraLarge = ctx.family === "extraLarge";
  const later = laterWeekends(ctx, session);
  const weekend = !offSeason(ctx, session) && weekendOf(ctx, session).length > 1;
  const hero = HStack(
    { spacing: 14, height: 118, ...fullWidth },
    VStack(
      { align: "leading", spacing: 2, ...stretch },
      HStack(
        { spacing: 8, ...fullWidth },
        ui.header(kicker(ctx, session), { icon: "flag-checkered" }),
        refreshButton(),
      ),
      ui.space(4),
      sessionTitle(session, fontSize.number),
      ui.secondary(place(session), fontSize.body, fullWidth),
      ui.text(when(ctx, session, true), fontSize.body, "semibold", fullWidth),
    ),
    countTile(ctx, session, 112),
  );
  const headRoom = 118 + 20 + (weekend ? 30 : 0) + (extraLarge && later.length ? 76 : 0);
  return VStack(
    { ...ui.root, spacing: 0 },
    hero,
    ui.gap(20),
    weekend ? [startLights(ctx, session, 12), ui.gap(18)] : null,
    extraLarge && later.length
      ? [ui.header("Next weekends"), ui.gap(6), nextWeekends(ctx, session), ui.gap(20)]
      : null,
    weekendPlan(ctx, session, ctx.height - 40 - headRoom, !extraLarge),
    ui.space(),
  );
}

const tidySession = raw => {
  const start = Date.parse(raw.date_start);
  const end = Date.parse(raw.date_end ?? "") || start + HOUR;
  return {
    name: String(raw.session_name ?? "Session"),
    start,
    end,
    meeting: raw.meeting_key,
    place: String(raw.location ?? raw.circuit_short_name ?? ""),
    country: String(raw.country_name ?? ""),
  };
};

async function yearOf(year) {
  const reply = await fetch(SESSIONS + year);
  if (!reply.ok) throw new Error(`OpenF1 answered ${reply.status}`);
  const list = await reply.json();
  if (!Array.isArray(list)) throw new Error("OpenF1 sent no session list");
  return list.filter(raw => raw && !raw.is_cancelled).map(tidySession);
}

widget = {
  layout: 2,
  initialState: { sessions: null, view: "next" },
  refreshMinutes: 360,

  // This year's sessions, or next year's once this year has none left.
  async load(ctx) {
    const year = new Date(ctx.now).getUTCFullYear();
    const recent = list =>
      list.filter(session => Number.isFinite(session.start) && session.end > ctx.now - 4 * DAY);
    let list = recent(await yearOf(year));
    if (!list.some(session => session.end > ctx.now)) list = recent(await yearOf(year + 1));
    ctx.state.sessions = list.sort((a, b) => a.start - b.start).slice(0, 40);
  },

  // Draw again a day before each session, as it starts and as it ends.
  timeline(ctx) {
    const times = sessions(ctx)
      .flatMap(session => [session.start - DAY, session.start, session.end])
      .filter(at => at > ctx.now && at < ctx.now + 3 * DAY)
      .map(at => at + 1000);
    for (let day = 1; day <= 3; day += 1) times.push(ctx.now + day * DAY);
    return [...new Set(times)]
      .sort((a, b) => a - b)
      .slice(0, 40)
      .map(at => ({ at, state: {} }));
  },

  actions: {
    toggle(ctx) {
      ctx.state.view = ctx.state.view === "plan" ? "next" : "plan";
    },
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    const session = nextSession(ctx);
    if (!session) return renderEmpty(ctx);
    if (ctx.family === "small") return renderSmall(ctx, session);
    if (ctx.family === "medium") return renderMedium(ctx, session);
    return renderLarge(ctx, session);
  },

  lockScreen: {
    circular(ctx) {
      const session = nextSession(ctx);
      return VStack(
        { spacing: 0 },
        Icon("flag-checkered", { font: 17, label: "Next F1 session" }),
        Text(session ? tinyName(session) : "F1", {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
          minScale: 0.6,
        }),
      );
    },
    rectangular(ctx) {
      const session = nextSession(ctx);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("flag-checkered", { font: 14 }),
          Text(session ? sessionName(session) : "Formula 1", {
            font: 15,
            weight: "semibold",
            lineLimit: 1,
            minScale: 0.6,
          }),
        ),
        Text(session ? session.place : "No session listed", {
          font: 15,
          lineLimit: 1,
          minScale: 0.6,
        }),
        session ? Text(when(ctx, session), { font: 15, lineLimit: 1, minScale: 0.6 }) : null,
      );
    },
    inline(ctx) {
      const session = nextSession(ctx);
      if (!session) return Text("F1 next session");
      const line = offSeason(ctx, session)
        ? `F1 back ${when(ctx, session)}`
        : `F1 ${tinyName(session)} ${when(ctx, session)}`;
      return Text(line, { lineLimit: 1, minScale: 0.6 });
    },
  },
};
