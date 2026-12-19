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

// Hourly Stretch Card: a new desk stretch each hour of the work day. Done ticks it off,
// Another swaps it for a different one.

const START = 9; // first work hour with a stretch, 24-hour clock
const LAST = 16; // last work hour with a stretch
const WORK_DAYS = [1, 2, 3, 4, 5]; // 1 is Monday, 7 is Sunday
const HOUR = 3600000;

const STRETCHES = [
  [
    "Neck tilt",
    "person",
    "20 s each side",
    "Sit tall and drop your right ear toward your shoulder.",
    "Hold, then switch sides.",
  ],
  [
    "Shoulder rolls",
    "person-simple",
    "10 rolls",
    "Lift your shoulders up to your ears.",
    "Roll them back and down, slowly.",
  ],
  [
    "Chest opener",
    "person-arms-spread",
    "20 s",
    "Clasp your hands behind your back.",
    "Lift your chest and squeeze your shoulder blades.",
  ],
  [
    "Seated twist",
    "office-chair",
    "15 s each side",
    "Sit tall with your feet flat on the floor.",
    "Turn and hold the back of the chair, then switch.",
  ],
  [
    "Wrist stretch",
    "hand",
    "15 s each hand",
    "Hold one arm out, palm up.",
    "Gently pull the fingers back with the other hand.",
  ],
  [
    "Overhead reach",
    "person-arms-spread",
    "20 s",
    "Lace your fingers and push your palms up.",
    "Lean a little left, then right.",
  ],
  [
    "Calf raises",
    "sneaker",
    "15 raises",
    "Stand behind your chair and hold it.",
    "Rise onto your toes and lower slowly.",
  ],
  [
    "Hip flexor lunge",
    "person-simple-walk",
    "20 s each side",
    "Step one foot back into a small lunge.",
    "Tuck your hips until you feel the stretch.",
  ],
  [
    "Upper back stretch",
    "person-simple-tai-chi",
    "20 s",
    "Hold your arms out in front, hands together.",
    "Round your back and push your hands away.",
  ],
  [
    "Eye break",
    "eye",
    "20 s",
    "Look at something about 6 metres away.",
    "Blink slowly and let your eyes relax.",
  ],
  [
    "Ankle circles",
    "sneaker-move",
    "10 each way",
    "Lift one foot off the floor.",
    "Draw slow circles with your toes, then switch.",
  ],
  [
    "Hand open and close",
    "hand-fist",
    "10 times",
    "Make a tight fist with both hands.",
    "Spread your fingers wide, then repeat.",
  ],
].map(([name, icon, hold, ...steps]) => ({ name, icon, hold, steps }));

const ui = designSystem("teal");
const HOURS = Array.from({ length: LAST - START + 1 }, (_, index) => START + index);
const WEEKDAYS = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };

// Day, weekday and hour on the person's clock.
function clockNow(ctx) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: ctx.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "numeric",
    hourCycle: "h23",
  }).formatToParts(ctx.now);
  const part = type => parts.find(item => item.type === type).value;
  return {
    day: `${part("year")}-${part("month")}-${part("day")}`,
    weekday: WEEKDAYS[part("weekday")],
    hour: Number(part("hour")) % 24,
  };
}

const hourName = (ctx, hour) =>
  new Date(Date.UTC(2026, 0, 1, hour)).toLocaleTimeString(ctx.locale, {
    timeZone: "UTC",
    hour: "numeric",
    hourCycle: ctx.units.hours === 12 ? "h12" : "h23",
  });

// The hour the card is for: this work hour, or the first one of the next work day.
function slotOf(ctx) {
  const clock = clockNow(ctx);
  const workDay = WORK_DAYS.includes(clock.weekday);
  if (workDay && clock.hour >= START && clock.hour <= LAST)
    return { ...clock, hour: clock.hour, live: true };
  let note = "After work";
  if (!workDay) note = "Off today";
  else if (clock.hour < START) note = "Before work";
  return { ...clock, hour: START, live: false, note };
}

// Today's ticks and swaps. Yesterday's don't count.
const today = ctx => (ctx.state.day === clockNow(ctx).day ? ctx.state : { done: [], swaps: {} });

function freshDay(ctx) {
  const day = clockNow(ctx).day;
  if (ctx.state.day !== day) Object.assign(ctx.state, { day, done: [], swaps: {} });
  return ctx.state;
}

// Each hour's stretch moves on by the day, plus any swaps.
function stretchAt(ctx, hour) {
  const dayNumber = Math.round(Date.parse(clockNow(ctx).day) / 86400000);
  const index = dayNumber * 5 + hour + (today(ctx).swaps[hour] ?? 0);
  return STRETCHES[((index % STRETCHES.length) + STRETCHES.length) % STRETCHES.length];
}

const doneCount = ctx => today(ctx).done.length;
const isDone = (ctx, hour) => today(ctx).done.includes(hour);
const slotLine = (ctx, slot) =>
  slot.live
    ? `${hourName(ctx, slot.hour)} stretch`
    : `${slot.note}, next at ${hourName(ctx, START)}`;

const progress = (ctx, size, textSize) =>
  ui.ring(
    size,
    doneCount(ctx) / HOURS.length,
    ui.text(`${doneCount(ctx)}/${HOURS.length}`, textSize, "bold", {
      label: `${doneCount(ctx)} of ${HOURS.length} stretches done`,
      ...plain,
    }),
  );

function doneButton(ctx, slot) {
  if (!slot.live) return ui.space();
  const done = isDone(ctx, slot.hour);
  return Button(
    { action: "done", args: { hour: slot.hour } },
    HStack(
      {
        spacing: 6,
        height: 40,
        maxWidth: "infinity",
        padding: { horizontal: 12 },
        background: palette.label,
        clip: "capsule",
      },
      done
        ? Icon("check", { font: fontSize.title, weight: "semibold", color: palette.background })
        : null,
      ui.text(done ? "Did it" : "Done", fontSize.body, "semibold", {
        color: palette.background,
        label: done ? "Done, tap to undo" : "Done",
      }),
    ),
  );
}

const anotherButton = slot =>
  Button(
    { action: "another", args: { hour: slot.hour } },
    Icon("arrows-clockwise", {
      label: "Another stretch",
      font: fontSize.title,
      weight: "semibold",
      color: palette.label,
      width: 40,
      height: 40,
      border: { color: { color: palette.label, opacity: 0.25 }, width: 1 },
      clip: "circle",
    }),
  );

const buttons = (ctx, slot) =>
  HStack({ spacing: 8, ...fullWidth }, doneButton(ctx, slot), anotherButton(slot));

const steps = pose =>
  pose.steps.map((step, index) =>
    HStack(
      { spacing: 12, height: 48, ...fullWidth },
      ui.letter(String(index + 1)),
      ui.secondary(step, fontSize.body, { lineLimit: 2, minScale: 0.8, ...fullWidth }),
    ),
  );

// One dot per work hour: filled when done, ringed for this hour.
const hourDots = (ctx, slot) =>
  HStack(
    { spacing: 0, ...fullWidth },
    HOURS.map((hour, index) => {
      const current = slot.live && hour === slot.hour;
      return [
        index > 0 ? ui.space(2) : null,
        VStack(
          { spacing: 6 },
          ZStack(
            { width: 14, height: 14 },
            Circle({
              fill: isDone(ctx, hour) ? ui.accent.fill : ui.track,
              accentable: isDone(ctx, hour),
            }),
            current ? Circle({ stroke: palette.label, lineWidth: 2, width: 13, height: 13 }) : null,
          ),
          ui.text(String(hour), fontSize.caption, current ? "semibold" : "regular", {
            color: current ? palette.label : palette.tertiaryLabel,
            label: `${hourName(ctx, hour)}, ${isDone(ctx, hour) ? "done" : "not yet"}`,
          }),
        ),
      ];
    }),
  );

function upNext(ctx, slot) {
  const hours = HOURS.filter(hour => (slot.live ? hour > slot.hour : hour > START)).slice(0, 2);
  return VStack(
    { align: "leading", spacing: 4, ...fullWidth },
    ui.header("Up next"),
    hours.length > 0
      ? hours.map(hour =>
          ui.row(stretchAt(ctx, hour).name, {
            lead: ui.badge(stretchAt(ctx, hour).icon, stretchAt(ctx, hour).name),
            detail: stretchAt(ctx, hour).hold,
            value: hourName(ctx, hour),
          }),
        )
      : ui.secondary("That was the last one today", fontSize.body, { height: 44, ...fullWidth }),
  );
}

function card(ctx, slot, pose) {
  return HStack(
    { spacing: 12, ...fullWidth },
    VStack(
      { align: "leading", spacing: 2, ...fullWidth },
      ui.secondary(slotLine(ctx, slot), fontSize.body, { minScale: 0.7 }),
      ui.text(pose.name, fontSize.number, "bold", {
        color: ui.accent.text,
        accentable: true,
        minScale: 0.6,
      }),
      ui.text(pose.hold, fontSize.body, "semibold"),
    ),
    progress(ctx, 64, fontSize.title),
  );
}

function renderSmall(ctx, slot, pose) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 6, ...fullWidth },
      ui.icon(pose.icon, fontSize.title, pose.name),
      ui.secondary(pose.hold, fontSize.body, { minScale: 0.7 }),
    ),
    ui.space(6),
    ui.text(pose.name, fontSize.title, "bold", { lineLimit: 2, minScale: 0.8, ...fullWidth }),
    ui.space(8),
    buttons(ctx, slot),
  );
}

function renderMedium(ctx, slot, pose) {
  return HStack(
    { ...ui.root, spacing: 16 },
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      HStack(
        { spacing: 6, ...fullWidth },
        ui.icon(pose.icon, fontSize.title, pose.name),
        ui.secondary(slotLine(ctx, slot), fontSize.body, { minScale: 0.7 }),
      ),
      ui.space(6),
      ui.text(pose.name, 20, "bold", { color: ui.accent.text, accentable: true, minScale: 0.7 }),
      ui.secondary(pose.hold),
      ui.space(8),
      buttons(ctx, slot),
    ),
    progress(ctx, 84, 20),
  );
}

function renderLarge(ctx, slot, pose) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    card(ctx, slot, pose),
    ui.gap(8),
    steps(pose),
    ui.space(12),
    hourDots(ctx, slot),
    extraLarge ? [ui.space(16), upNext(ctx, slot)] : null,
    ui.space(16),
    buttons(ctx, slot),
  );
}

widget = {
  layout: 2,
  initialState: { day: "", done: [], swaps: {} },
  refreshMinutes: 60,

  // Draw at the start of each of the next 12 hours, so the stretch changes on its own.
  timeline(ctx) {
    const next = Math.ceil((ctx.now + 1000) / HOUR) * HOUR;
    return Array.from({ length: 12 }, (_, index) => ({
      at: next + index * HOUR + 1000,
      state: {},
    }));
  },

  actions: {
    done(ctx, args) {
      const state = freshDay(ctx);
      const hour = Number(args?.hour);
      if (!HOURS.includes(hour)) return;
      state.done = state.done.includes(hour)
        ? state.done.filter(item => item !== hour)
        : [...state.done, hour].sort((a, b) => a - b);
    },
    another(ctx, args) {
      const state = freshDay(ctx);
      const hour = Number(args?.hour);
      if (!HOURS.includes(hour)) return;
      state.swaps = { ...state.swaps, [hour]: ((state.swaps[hour] ?? 0) + 1) % STRETCHES.length };
      state.done = state.done.filter(item => item !== hour);
    },
  },

  render(ctx) {
    const slot = slotOf(ctx);
    const pose = stretchAt(ctx, slot.hour);
    if (ctx.family === "small") return renderSmall(ctx, slot, pose);
    if (ctx.family === "medium") return renderMedium(ctx, slot, pose);
    return renderLarge(ctx, slot, pose);
  },

  lockScreen: {
    circular: ctx =>
      Gauge({
        value: doneCount(ctx),
        max: HOURS.length,
        valueLabel: String(doneCount(ctx)),
        label: "Stretches",
        style: "circularCapacity",
      }),
    rectangular: ctx => {
      const slot = slotOf(ctx);
      const pose = stretchAt(ctx, slot.hour);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(slot.live ? `${hourName(ctx, slot.hour)} stretch` : "Next stretch", {
          font: 13,
          lineLimit: 1,
        }),
        Text(pose.name, { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.7 }),
        Text(`${pose.hold}, ${doneCount(ctx)} of ${HOURS.length} done`, {
          font: 13,
          lineLimit: 1,
          minScale: 0.7,
        }),
      );
    },
    inline: ctx => Text(`Stretch: ${stretchAt(ctx, slotOf(ctx).hour).name}`),
  },
};
