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

// Mobility of the Day: a 5 minute stretch routine that Claude picks each day, and a streak.

const FOCUS = ""; // what the routine aims at, such as "desk stiffness"; empty for a general one
const ANOTHERS = 3; // new routines a day
const DAYS_KEPT = 60;
const DAY = 86400000;

const INSTRUCTIONS =
  "You plan gentle 5 minute mobility and stretch routines for a healthy adult at home, with no " +
  "equipment. Use safe, common stretches and give no medical advice. Reply with JSON only: " +
  '{"name": "a short title, at most 3 words", "items": [{"stretch": "a stretch, at most 18 ' +
  'characters", "sec": whole seconds}]}, with 4 to 6 stretches whose seconds add up to 300.';

// Built-in routines, for when Claude gives no usable answer.
const SPARE_ROUTINES = [
  {
    name: "Morning loosen up",
    items: [
      ["Neck rolls", 45],
      ["Shoulder circles", 45],
      ["Cat cow", 60],
      ["Hip circles", 60],
      ["Forward fold", 90],
    ],
  },
  {
    name: "Desk reset",
    items: [
      ["Chin tucks", 45],
      ["Chest opener", 60],
      ["Seated twist", 60],
      ["Wrist stretch", 45],
      ["Hip flexor lunge", 90],
    ],
  },
  {
    name: "Lower body ease",
    items: [
      ["Ankle circles", 45],
      ["Calf stretch", 60],
      ["Hamstring reach", 60],
      ["Figure four", 75],
      ["Child's pose", 60],
    ],
  },
].map(({ name, items }) => ({ name, items: items.map(([move, sec]) => ({ stretch: move, sec })) }));

const ui = designSystem("teal");

// "YYYY-MM-DD" for the calendar day in the widget's time zone, and keys around it.
const todayKey = ctx =>
  new Intl.DateTimeFormat("en-CA", { timeZone: ctx.timeZone }).format(ctx.now);
const shiftKey = (key, days) =>
  new Date(Date.parse(`${key}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);
const weekdayOf = (ctx, key, width) =>
  new Date(`${key}T12:00:00Z`).toLocaleDateString(ctx.locale, { weekday: width, timeZone: "UTC" });

const plural = (count, word, many = `${word}s`) => `${count} ${count === 1 ? word : many}`;
const duration = sec => (sec % 60 === 0 ? `${sec / 60} min` : `${sec} s`);
const totalSec = routine => routine.items.reduce((sum, item) => sum + item.sec, 0);
const minutes = routine => `${Math.round(totalSec(routine) / 60)} min`;
const focusLine = () => (FOCUS ? ` Aim it at ${FOCUS}.` : "");

const doneToday = ctx => Boolean(ctx.state.log[todayKey(ctx)]);

// Days in a row with the routine done, counting from today, or yesterday if today is still open.
function streak(ctx) {
  let key = todayKey(ctx);
  if (!ctx.state.log[key]) key = shiftKey(key, -1);
  let days = 0;
  while (ctx.state.log[key] && days < DAYS_KEPT) {
    days += 1;
    key = shiftKey(key, -1);
  }
  return days;
}

async function askForRoutine(prompt) {
  try {
    const reply = String(await claude.ask(prompt, { system: INSTRUCTIONS, maxTokens: 300 }));
    const parsed = JSON.parse(reply.slice(reply.indexOf("{"), reply.lastIndexOf("}") + 1));
    const name = String(parsed.name ?? "")
      .trim()
      .slice(0, 28);
    const items = (Array.isArray(parsed.items) ? parsed.items : [])
      .map(item => ({
        stretch: String(item?.stretch ?? "")
          .trim()
          .slice(0, 22),
        sec: Math.max(15, Math.min(120, Math.round((Number(item?.sec) || 0) / 5) * 5)),
      }))
      .filter(item => item.stretch)
      .slice(0, 6);
    return name && items.length >= 3 ? { name, items } : null;
  } catch {
    return null;
  }
}

const remember = (seen, name) => [name, ...seen.filter(other => other !== name)].slice(0, 10);

// The routine as a ring cut into one piece per stretch, each as long as its time.
// Faint until today is done, then in full colour.
function routineRing(ctx, diameter, center) {
  const routine = ctx.state.routine;
  const lineWidth = Math.round(diameter * 0.14);
  const size = diameter - lineWidth;
  const total = totalSec(routine);
  const gap = routine.items.length > 1 ? 0.012 : 0;
  const done = doneToday(ctx);
  let start = 0;
  return ZStack(
    { width: diameter, height: diameter, label: done ? "Routine done" : "Routine not done yet" },
    routine.items.map(item => {
      const from = start / total;
      start += item.sec;
      return Circle({
        stroke: done ? ui.accent.fill : ui.track,
        lineWidth,
        trim: [from + gap, start / total - gap],
        rotation: -90,
        width: size,
        height: size,
        accentable: done,
      });
    }),
    center ?? null,
  );
}

const streakLine = (ctx, short = false) => {
  const days = streak(ctx);
  const text =
    days === 0
      ? short
        ? "Day 1"
        : "Start a streak"
      : `${plural(days, "day")}${short ? "" : " streak"}`;
  return HStack(
    { spacing: 6, ...fullWidth },
    ui.icon("fire", fontSize.title, "Streak"),
    ui.text(text, fontSize.body, "semibold", { color: ui.accent.text }),
  );
};

// Done is the main button until today is done; then a soft capsule that takes it back.
const doneButton = (ctx, withTitle = true) =>
  doneToday(ctx)
    ? Button(
        { action: "done", args: { on: false } },
        HStack(
          {
            spacing: 6,
            height: 40,
            maxWidth: "infinity",
            padding: { horizontal: 16 },
            background: { color: ui.accent.fill, opacity: 0.18 },
            clip: "capsule",
          },
          Icon("check", {
            font: fontSize.title,
            weight: "bold",
            color: ui.accent.text,
            label: "Done today, undo",
          }),
          withTitle ? ui.text("Done", fontSize.body, "semibold", { color: ui.accent.text }) : null,
        ),
      )
    : ui.primaryButton("done", {
        icon: "check",
        title: withTitle ? "Done" : undefined,
        label: "Mark done",
      });

const anotherButton = ctx =>
  ui.iconButton("another", {
    icon: "shuffle",
    label: "Another routine",
    enabled: ctx.state.asked < ANOTHERS && !doneToday(ctx),
  });

const buttons = (ctx, withTitle = true) =>
  HStack({ spacing: 8, ...fullWidth }, anotherButton(ctx), doneButton(ctx, withTitle));

function stretchRows(ctx, room, rowHeight, compact) {
  const items = ctx.state.routine.items;
  const count = ui.rowsThatFit(room, rowHeight, items.length);
  return VStack(
    { spacing: 0, ...fullWidth },
    items.slice(0, count).map((item, index) =>
      compact
        ? HStack(
            { spacing: 8, height: rowHeight, ...fullWidth },
            ui.text(item.stretch, fontSize.caption, "semibold", fullWidth),
            ui.secondary(duration(item.sec), fontSize.caption, plain),
          )
        : ui.row(item.stretch, {
            lead: ui.letter(index + 1, { done: doneToday(ctx) }),
            value: duration(item.sec),
            height: rowHeight,
          }),
    ),
    count < items.length
      ? ui.tertiary(`${items.length - count} more`, fontSize.caption, fullWidth)
      : null,
  );
}

function lastWeek(ctx) {
  const today = todayKey(ctx);
  const keys = Array.from({ length: 7 }, (_, index) => shiftKey(today, index - 6));
  return VStack(
    { spacing: 8, ...fullWidth },
    ui.text("Last 7 days", fontSize.title, "semibold", fullWidth),
    HStack(
      { spacing: 0, ...fullWidth },
      keys.map((key, index) => {
        const done = Boolean(ctx.state.log[key]);
        const state = done ? "done" : key === today ? "today" : "not done";
        return [
          index > 0 ? ui.space(4) : null,
          VStack(
            { spacing: 6 },
            ZStack(
              { width: 28, height: 28 },
              Circle({
                fill: done ? ui.accent.fill : ui.track,
                width: 28,
                height: 28,
                accentable: done,
              }),
              done
                ? Icon("check", {
                    font: fontSize.caption,
                    weight: "bold",
                    color: palette.background,
                  })
                : null,
            ),
            ui.text(
              weekdayOf(ctx, key, "narrow"),
              fontSize.caption,
              key === today ? "semibold" : "regular",
              {
                color: key === today ? palette.label : palette.tertiaryLabel,
                label: `${weekdayOf(ctx, key, "long")}, ${state}`,
              },
            ),
          ),
        ];
      }),
    ),
  );
}

function renderSmall(ctx, routine) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    streakLine(ctx, true),
    ui.gap(4),
    ui.text(routine.name, fontSize.title, "bold", { lineLimit: 2, minScale: 0.8, ...fullWidth }),
    ui.secondary(
      `${plural(routine.items.length, "stretch", "stretches")}, ${minutes(routine)}`,
      fontSize.caption,
    ),
    ui.space(6),
    doneButton(ctx),
  );
}

function renderMedium(ctx, routine) {
  return HStack(
    { ...ui.root, spacing: 16 },
    VStack(
      { align: "leading", spacing: 0, width: 130, maxHeight: "infinity" },
      streakLine(ctx, true),
      ui.gap(4),
      ui.text(routine.name, fontSize.title, "bold", { lineLimit: 2, minScale: 0.8, ...fullWidth }),
      ui.space(8),
      buttons(ctx, false),
    ),
    VStack(
      { spacing: 0, ...stretch },
      ui.header(minutes(routine)),
      stretchRows(ctx, ctx.height - 40 - 20, 20, true),
      ui.space(0),
    ),
  );
}

function renderLarge(ctx, routine) {
  const extraLarge = ctx.family === "extraLarge";
  const used = 72 + 16 + 40 + 16 + 24 + (extraLarge ? 78 + 16 : 0);
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 16, ...fullWidth },
      VStack(
        { align: "leading", spacing: 4, ...fullWidth },
        streakLine(ctx),
        ui.text(routine.name, fontSize.number, "bold", {
          lineLimit: 2,
          minScale: 0.7,
          ...fullWidth,
        }),
      ),
      routineRing(
        ctx,
        72,
        ui.text(minutes(routine), fontSize.body, "bold", { color: ui.accent.text }),
      ),
    ),
    ui.gap(16),
    extraLarge ? [lastWeek(ctx), ui.gap(16)] : null,
    buttons(ctx),
    ui.gap(16),
    ui.header(`${plural(routine.items.length, "stretch", "stretches")}, ${minutes(routine)}`),
    stretchRows(ctx, ctx.height - 40 - used, extraLarge ? 48 : 36, false),
    ui.space(0),
  );
}

widget = {
  layout: 2,
  initialState: { routine: null, day: null, log: {}, asked: 0, seen: [] },
  refreshMinutes: 120,

  // One routine a day.
  async load(ctx) {
    const today = todayKey(ctx);
    const state = ctx.state;
    if (state.day === today && state.routine) return null;
    const avoid = state.seen.length > 0 ? ` Not one of: ${state.seen.join(", ")}.` : "";
    const index = Math.round(Date.parse(`${today}T00:00:00Z`) / DAY) % SPARE_ROUTINES.length;
    const routine =
      (await askForRoutine(`Pick today's 5 minute stretch routine.${focusLine()}${avoid}`)) ??
      SPARE_ROUTINES[index];
    const oldest = shiftKey(today, -DAYS_KEPT);
    return {
      day: today,
      asked: 0,
      routine,
      seen: remember(state.seen, routine.name),
      log: Object.fromEntries(Object.entries(state.log).filter(([key]) => key >= oldest)),
    };
  },

  // Redraw just after the next few midnights, so Done and the streak move on.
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
    return [1, 2, 3].map(days => ({ at: midnight + days * DAY + 1000, state: {} }));
  },

  actions: {
    done(ctx, args) {
      const today = todayKey(ctx);
      const on = args?.on ?? !doneToday(ctx);
      if (on) ctx.state.log[today] = 1;
      else delete ctx.state.log[today];
    },
    async another(ctx) {
      const state = ctx.state;
      if (!state.routine || state.asked >= ANOTHERS || doneToday(ctx)) return;
      state.asked += 1;
      const routine = await askForRoutine(
        `Pick another 5 minute stretch routine, not ${state.routine.name}.${focusLine()} Not one of: ${state.seen.join(", ")}.`,
      );
      if (routine) {
        state.routine = routine;
        state.seen = remember(state.seen, routine.name);
      }
    },
  },

  render(ctx) {
    const routine = ctx.state.routine;
    if (!routine) {
      return VStack(
        { ...ui.root, spacing: 0 },
        ui.empty("person-simple-tai-chi", "Today's stretch", "Picking 5 minutes"),
      );
    }
    if (ctx.family === "small") return renderSmall(ctx, routine);
    if (ctx.family === "medium") return renderMedium(ctx, routine);
    return renderLarge(ctx, routine);
  },

  lockScreen: {
    circular: ctx =>
      VStack(
        { spacing: 0 },
        Icon("fire", { font: 17, label: "Stretch streak" }),
        Text(String(streak(ctx)), { font: 20, weight: "bold", lineLimit: 1 }),
      ),
    rectangular: ctx =>
      VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(doneToday(ctx) ? "Stretch done" : "Stretch today", {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
        }),
        Text(ctx.state.routine?.name ?? "5 minutes", { font: 15, lineLimit: 1 }),
        Text(streak(ctx) ? `${plural(streak(ctx), "day")} streak` : "No streak yet", {
          font: 15,
          lineLimit: 1,
        }),
      ),
    inline: ctx =>
      Text(
        doneToday(ctx)
          ? `Stretch done, ${plural(streak(ctx), "day")}`
          : `Stretch: ${ctx.state.routine?.name ?? "5 min"}`,
      ),
  },

  control: ctx => ({
    title: doneToday(ctx) ? "Stretch done" : "Log stretch",
    value: streak(ctx) ? `${plural(streak(ctx), "day")} streak` : "No streak yet",
    icon: "check",
    action: "done",
    args: { on: true },
  }),
};
