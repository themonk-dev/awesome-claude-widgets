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

// Med Taken Check: a tick for each time of day you take your meds, with the time it was ticked.
// No doses and no medicine names.

// Times of day, as hours (8.5 is 8:30). Add a row for three times a day, such as
// { id: "noon", name: "Midday", hour: 13, icon: "sun-horizon" }.
const DOSES = [
  { id: "am", name: "Morning", hour: 8, icon: "sun" },
  { id: "pm", name: "Evening", hour: 20, icon: "moon" },
];
const DAY_TURNS = 4; // the day turns at 4:00, so a late evening tick after midnight still counts
const DUE_HOURS = 1; // a dose shows as due for this long after its time
const EARLY_HOURS = 4; // the button can log the next dose this long before its time
const DAYS_KEPT = 40;
const HOUR = 3600000;
const DAY = 86400000;

const ui = designSystem("green");

// Hour of the day (with minutes as a fraction) and the log day, which turns at DAY_TURNS.
function clockOf(ms, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
  }).formatToParts(ms);
  const part = type => Number(parts.find(item => item.type === type).value);
  const hour = (part("hour") % 24) + part("minute") / 60;
  return {
    hour: hour < DAY_TURNS ? hour + 24 : hour,
    day: new Date(ms - DAY_TURNS * HOUR).toLocaleDateString("en-CA", { timeZone }),
  };
}

const dueHour = dose => (dose.hour < DAY_TURNS ? dose.hour + 24 : dose.hour);
const loggedOn = (ctx, ms = ctx.now) => ctx.state.log[clockOf(ms, ctx.timeZone).day] ?? {};

const hourText = (ctx, hour) => {
  const whole = Math.floor(hour % 24);
  return new Date(Date.UTC(2026, 0, 1, whole, Math.round((hour % 1) * 60))).toLocaleTimeString(
    ctx.locale,
    {
      timeZone: "UTC",
      hour: "numeric",
      minute: "2-digit",
      hourCycle: ctx.units.hours === 12 ? "h12" : "h23",
    },
  );
};

const timeText = (ctx, ms) =>
  new Date(ms).toLocaleTimeString(ctx.locale, {
    timeZone: ctx.timeZone,
    hour: "numeric",
    minute: "2-digit",
    hourCycle: ctx.units.hours === 12 ? "h12" : "h23",
  });

// Where each dose stands now, and which dose the one main button acts on.
function today(ctx) {
  const now = clockOf(ctx.now, ctx.timeZone).hour;
  const log = loggedOn(ctx);
  const rows = DOSES.map((dose, index) => {
    const due = dueHour(dose);
    const at = log[dose.id] ?? null;
    // A later dose that is taken or already due makes this one late.
    const passed = DOSES.slice(index + 1).some(later => log[later.id] || now >= dueHour(later));
    let status = "ahead";
    if (at) status = "taken";
    else if (passed || now >= due + DUE_HOURS) status = "late";
    else if (now >= due) status = "due";
    return { ...dose, due, at, status, passed };
  });
  const taken = rows.filter(row => row.at);
  const latest = taken.sort((a, b) => b.at - a.at)[0] ?? null;
  const next = rows.find(row => !row.at && !row.passed);
  const canLog = next && (!latest || now >= next.due - EARLY_HOURS);
  return {
    now,
    rows,
    count: taken.length,
    all: taken.length === rows.length,
    focus: canLog ? next : (latest ?? rows[0]),
    logs: Boolean(canLog),
  };
}

function statusText(ctx, row) {
  if (row.at) return `Taken ${timeText(ctx, row.at)}`;
  if (row.status === "late") return "Not logged";
  if (row.status === "due") return "Due now";
  return `At ${hourText(ctx, row.due)}`;
}

const summaryLine = (ctx, view) =>
  view.all ? "All taken today" : `${view.focus.name} ${statusText(ctx, view.focus).toLowerCase()}`;

const countLine = view => `${view.count} of ${view.rows.length}`;

const mainButton = view =>
  view.logs
    ? Button(
        { action: "tick", args: { id: view.focus.id, on: true } },
        HStack(
          {
            spacing: 6,
            height: 40,
            maxWidth: "infinity",
            padding: { horizontal: 12 },
            background: palette.label,
            clip: "capsule",
          },
          Icon("pill", { font: fontSize.title, weight: "semibold", color: palette.background }),
          ui.text("Took it", fontSize.body, "semibold", {
            color: palette.background,
            label: `Took ${view.focus.name.toLowerCase()} meds`,
          }),
        ),
      )
    : ui.quietButton("tick", {
        icon: "arrow-bend-up-left",
        title: "Undo",
        label: `Undo ${view.focus.name.toLowerCase()}`,
        args: { id: view.focus.id, on: false },
      });

// A tile per dose: a tap ticks it, or takes the tick back.
function tile(ctx, row, height) {
  const done = Boolean(row.at);
  return Button(
    { action: "tick", args: { id: row.id, on: !done } },
    VStack(
      {
        align: "leading",
        spacing: 0,
        padding: 12,
        height,
        maxWidth: "infinity",
        background: done
          ? { color: ui.accent.fill, opacity: 0.18 }
          : { color: palette.label, opacity: 0.06 },
        cornerRadius: 16,
      },
      HStack(
        { spacing: 6, ...fullWidth },
        Icon(row.icon, {
          font: fontSize.title,
          style: "fill",
          color: done ? ui.accent.text : palette.secondaryLabel,
        }),
        ui.text(row.name, fontSize.body, "semibold", { minScale: 0.8, ...fullWidth }),
        Icon(done ? "check-circle" : "circle", {
          font: 20,
          style: done ? "fill" : "bold",
          color: done ? ui.accent.text : palette.tertiaryLabel,
          label: done ? "Taken, tap to undo" : "Not taken, tap to tick",
        }),
      ),
      ui.space(),
      ui.text(done ? timeText(ctx, row.at) : hourText(ctx, row.due), fontSize.number, "bold", {
        color: done ? ui.accent.text : palette.tertiaryLabel,
        accentable: done,
        minScale: 0.7,
        ...plain,
      }),
      ui.text(
        { taken: "Taken", late: "Not logged", due: "Due now", ahead: "Planned time" }[row.status],
        fontSize.body,
        "regular",
        { color: row.status === "due" ? ui.accent.text : palette.secondaryLabel, minScale: 0.8 },
      ),
    ),
  );
}

const tiles = (ctx, view, height) =>
  HStack(
    { spacing: 8, ...fullWidth },
    view.rows.map(row => tile(ctx, row, height)),
  );

const header = (ctx, view, size) =>
  HStack(
    { spacing: 16, ...fullWidth },
    ui.hero("Meds today", countLine(view), summaryLine(ctx, view)),
    ui.ring(size, view.count / view.rows.length, ui.icon("pill", 28, `${countLine(view)} taken`)),
  );

const dayName = (ctx, ms, width) =>
  new Date(ms - DAY_TURNS * HOUR).toLocaleDateString(ctx.locale, {
    timeZone: ctx.timeZone,
    weekday: width,
  });

// Last 7 days: a column per day with a dot per dose, today at the end.
const week = ctx =>
  VStack(
    { align: "leading", spacing: 8, ...fullWidth },
    ui.secondary("Last 7 days"),
    HStack(
      { spacing: 0, ...fullWidth },
      Array.from({ length: 7 }, (_, index) => {
        const ms = ctx.now - (6 - index) * DAY;
        const log = loggedOn(ctx, ms);
        const isToday = index === 6;
        return [
          index > 0 ? ui.space(2) : null,
          VStack(
            { spacing: 6 },
            DOSES.map(dose =>
              Circle({
                fill: log[dose.id] ? ui.accent.fill : ui.track,
                width: 18,
                height: 18,
                accentable: Boolean(log[dose.id]),
              }),
            ),
            ui.text(
              dayName(ctx, ms, "narrow"),
              fontSize.caption,
              isToday ? "semibold" : "regular",
              {
                color: isToday ? palette.label : palette.tertiaryLabel,
                label: `${dayName(ctx, ms, "long")}, ${DOSES.filter(dose => log[dose.id]).length} of ${DOSES.length} taken`,
              },
            ),
          ),
        ];
      }),
    ),
  );

// Last 4 weeks: a dot per day, full when every dose was taken.
const month = (ctx, width) =>
  VStack(
    { align: "leading", spacing: 8, ...fullWidth },
    ui.secondary("Last 4 weeks"),
    Dots({
      data: Array.from({ length: 28 }, (_, index) => {
        const log = loggedOn(ctx, ctx.now - (27 - index) * DAY);
        return DOSES.filter(dose => log[dose.id]).length / DOSES.length;
      }),
      columns: 7,
      gap: 0.3,
      shape: "circle",
      color: ui.accent.fill,
      empty: ui.track,
      width,
      label: "Days with every dose taken, last 4 weeks",
    }),
  );

function renderSmall(ctx, view) {
  const row = view.focus;
  const done = view.all || Boolean(row.at);
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.secondary(view.all ? "Meds" : `${row.name} meds`, fontSize.body, { minScale: 0.8 }),
    HStack(
      { spacing: 6, ...fullWidth },
      Icon(done ? "check-circle" : "circle", {
        font: 20,
        style: done ? "fill" : "bold",
        color: done ? ui.accent.text : palette.tertiaryLabel,
        label: done ? "Taken" : "Not taken",
      }),
      ui.text(
        view.all ? "All taken" : row.at ? timeText(ctx, row.at) : statusText(ctx, row),
        20,
        "bold",
        {
          color: done || row.status === "due" ? ui.accent.text : palette.label,
          accentable: true,
          minScale: 0.7,
          ...fullWidth,
        },
      ),
    ),
    ui.space(8),
    mainButton(view),
  );
}

function renderMedium(ctx, view) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.secondary("Meds today", fontSize.body, fullWidth),
      ui.secondary(`${countLine(view)} taken`, fontSize.body, plain),
    ),
    ui.gap(8),
    tiles(ctx, view, 96),
  );
}

function renderLarge(ctx, view) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    header(ctx, view, 84),
    ui.space(16),
    tiles(ctx, view, 96),
    ui.space(16),
    week(ctx),
    extraLarge ? [ui.space(16), month(ctx, Math.min(ctx.width - 40, 220))] : null,
  );
}

widget = {
  layout: 2,
  initialState: { log: {} },
  refreshMinutes: 60,

  actions: {
    tick(ctx, args) {
      const state = ctx.state;
      const day = clockOf(ctx.now, ctx.timeZone).day;
      const log = { ...(state.log[day] ?? {}) };
      // Ignore a tap that doesn't change anything, such as one on an old picture.
      if (!DOSES.some(dose => dose.id === args?.id) || Boolean(log[args.id]) === Boolean(args.on))
        return;
      if (args.on) log[args.id] = ctx.now;
      else delete log[args.id];
      const days = Object.entries({ ...state.log, [day]: log }).sort(([a], [b]) =>
        a < b ? -1 : 1,
      );
      state.log = Object.fromEntries(days.slice(-DAYS_KEPT));
    },
    logNext(ctx) {
      const view = today(ctx);
      if (view.logs) widget.actions.tick(ctx, { id: view.focus.id, on: true });
    },
  },

  // Draw again when a dose comes close, falls due and runs late, and when the day turns.
  timeline(ctx) {
    const now = clockOf(ctx.now, ctx.timeZone).hour;
    const marks = new Set([DAY_TURNS]);
    for (const dose of DOSES) {
      for (const offset of [-EARLY_HOURS, 0, DUE_HOURS])
        marks.add((((dueHour(dose) + offset) % 24) + 24) % 24);
    }
    return [...marks]
      .map(mark => ({
        at: ctx.now + ((((mark - now) % 24) + 24) % 24 || 24) * HOUR + 1000,
        state: {},
      }))
      .sort((a, b) => a.at - b.at);
  },

  render(ctx) {
    const view = today(ctx);
    if (ctx.family === "small") return renderSmall(ctx, view);
    if (ctx.family === "medium") return renderMedium(ctx, view);
    return renderLarge(ctx, view);
  },

  lockScreen: {
    circular: ctx => {
      const view = today(ctx);
      return Gauge({
        value: view.count,
        max: view.rows.length,
        valueLabel: String(view.count),
        label: "Meds",
        style: "circularCapacity",
        privacy: true,
      });
    },
    rectangular: ctx =>
      VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text("Meds", { font: 15, weight: "semibold", lineLimit: 1 }),
        today(ctx)
          .rows.slice(0, 2)
          .map(row =>
            Text(`${row.name}: ${statusText(ctx, row)}`, {
              font: 15,
              lineLimit: 1,
              minScale: 0.6,
              privacy: true,
            }),
          ),
      ),
    inline: ctx => Text(`Meds ${countLine(today(ctx))} taken`, { privacy: true }),
  },

  control: ctx => {
    const view = today(ctx);
    return {
      title: "Log a dose",
      value: view.all ? "All taken" : `${countLine(view)} today`,
      icon: "pill",
      action: "logNext",
    };
  },
};
