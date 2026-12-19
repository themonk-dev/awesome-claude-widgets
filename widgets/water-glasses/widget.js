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

const fontSize = { caption: 13, body: 15, title: 17, number: 28, hero: 34 };

const stretch = { maxWidth: "infinity", maxHeight: "infinity" };
const fullWidth = { maxWidth: "infinity", frameAlign: "leading" };
const toShare = value => Math.min(1, Math.max(0, Number(value) || 0));

function designSystem(accentName) {
  const accent = accents[accentName];
  // Empty parts of rings, bars and columns: the accent at 20%, as in Apple's Fitness rings.
  const track = { color: accent.fill, opacity: 0.2 };
  const outline = { color: { color: palette.label, opacity: 0.25 }, width: 1 };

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
  const ring = (diameter, share, center) => {
    const lineWidth = Math.round(diameter * 0.13);
    const size = diameter - lineWidth;
    return ZStack(
      { width: diameter, height: diameter },
      Circle({ stroke: track, lineWidth, width: size, height: size }),
      Circle({
        stroke: accent.fill,
        lineWidth,
        lineCap: "round",
        trim: [0, toShare(share)],
        rotation: -90,
        width: size,
        height: size,
        accentable: true,
      }),
      center,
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

  return {
    accent,
    track,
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
  };
}
// End of design system.

// Water Glasses: glasses of water today against a daily goal.

const GOAL = 8; // glasses a day
const GLASS = { ml: 250, oz: 8 };
const FIRST_HOUR = 8; // the first glass is due at 8 AM
const LAST_HOUR = 22; // the last glass is due at 10 PM
const DAYS_KEPT = 7;
const HOUR = 3600000;

const ui = designSystem("blue");

// Hours of the day when each glass is due, spread evenly from FIRST_HOUR to LAST_HOUR.
const dueHours = Array.from(
  { length: GOAL },
  (_, index) => FIRST_HOUR + Math.round((index * (LAST_HOUR - FIRST_HOUR)) / (GOAL - 1)),
);

function clockAt(ms, timeZone) {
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
  const parts = format.formatToParts(ms).filter(part => part.type !== "literal");
  return Object.fromEntries(parts.map(part => [part.type, Number(part.value)]));
}

// The last `count` calendar days in the widget's time zone, oldest first.
// Each is a UTC date at midnight, so it can be formatted and keyed without zone shifts.
function recentDays(ctx, count) {
  const { year, month, day } = clockAt(ctx.now, ctx.timeZone);
  return Array.from(
    { length: count },
    (_, index) => new Date(Date.UTC(year, month - 1, day - (count - 1 - index))),
  );
}

const dayKey = date => date.toISOString().slice(0, 10);
const todayKey = ctx => dayKey(recentDays(ctx, 1)[0]);
const glassesOn = (ctx, key) => ctx.state.log[key] ?? 0;
const glassesToday = ctx => glassesOn(ctx, todayKey(ctx));

function statusLine(ctx, count) {
  if (count >= GOAL) return "Done for today";
  if (count === 0) return "First glass";
  const { hour } = clockAt(ctx.now, ctx.timeZone);
  const due = dueHours.filter(dueHour => dueHour <= hour).length;
  return count >= due ? "On track" : `${due - count} behind`;
}

const hourLabel = (hour, hours) => String(hours === 12 ? ((hour + 11) % 12) + 1 : hour);

function dailyAmount(ctx) {
  const unit = ctx.units.system === "us" ? "oz" : "ml";
  const perGlass = GLASS[unit];
  return `${(GOAL * perGlass).toLocaleString(ctx.locale)} ${unit} a day, ${perGlass} ${unit} a glass`;
}

const progressRing = (diameter, count, center) => ui.ring(diameter, count / GOAL, center);

const summary = (ctx, count) =>
  ui.hero(count > 0 ? "Glasses today" : "Water", `${count} of ${GOAL}`, statusLine(ctx, count));

const controls = (count, title) =>
  HStack(
    { spacing: 8 },
    ui.iconButton("undo", { icon: "arrow-bend-up-left", label: "Undo", enabled: count > 0 }),
    ui.primaryButton("add", { icon: "plus", title, label: "Add a glass" }),
  );

function week(ctx, height) {
  const days = recentDays(ctx, DAYS_KEPT);
  const weekday = width => date =>
    date.toLocaleDateString(ctx.locale, { weekday: width, timeZone: "UTC" });
  return VStack(
    { spacing: 8, ...fullWidth },
    ui.text("Last 7 days", fontSize.title, "semibold", fullWidth),
    ui.columns(
      days.map(date => glassesOn(ctx, dayKey(date))),
      {
        max: GOAL,
        height,
        current: DAYS_KEPT - 1,
        labels: days.map(weekday("narrow")),
        names: days.map(weekday("long")),
      },
    ),
  );
}

const plan = (ctx, count) =>
  VStack(
    { spacing: 8, ...fullWidth },
    ui.text("Today's plan", fontSize.title, "semibold", fullWidth),
    HStack(
      { spacing: 8 },
      dueHours.map((hour, index) =>
        VStack(
          { spacing: 4, maxWidth: "infinity" },
          Capsule({
            height: 12,
            maxWidth: "infinity",
            fill: index < count ? ui.accent.fill : ui.track,
            accentable: index < count,
          }),
          ui.tertiary(hourLabel(hour, ctx.units.hours)),
        ),
      ),
    ),
  );

function renderSmall(count) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 10, ...fullWidth },
      progressRing(56, count, ui.text(count, fontSize.number, "bold", { accentable: true })),
      VStack(
        { align: "leading", spacing: 6 },
        ui.text("Water", fontSize.body, "semibold"),
        ui.secondary(`of ${GOAL}`),
      ),
    ),
    Spacer({ minLength: 8 }),
    controls(count),
  );
}

function renderMedium(ctx, count) {
  return HStack(
    { ...ui.root, spacing: 16 },
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      summary(ctx, count),
      Spacer({ minLength: 8 }),
      controls(count, "Glass"),
    ),
    progressRing(108, count, ui.icon("drop", 28, "Water")),
  );
}

function renderLarge(ctx, count) {
  const extraLarge = ctx.family === "extraLarge";
  const gap = Spacer({ minLength: 16 });
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 16 },
      summary(ctx, count),
      progressRing(108, count, ui.icon("drop", 28, "Water")),
    ),
    gap,
    extraLarge ? [plan(ctx, count), gap] : null,
    week(ctx, extraLarge ? 120 : 72),
    gap,
    extraLarge ? [ui.secondary(dailyAmount(ctx), fontSize.body, fullWidth), gap] : null,
    controls(count, "Glass"),
  );
}

widget = {
  layout: 2,
  initialState: { log: {} },
  refreshMinutes: 360,

  // Draw ahead at each hour of the drinking day, so the status moves on, and at midnight.
  timeline(ctx) {
    const { minute, second } = clockAt(ctx.now, ctx.timeZone);
    const nextHour = ctx.now - (minute * 60 + second) * 1000 - (ctx.now % 1000) + HOUR;
    return Array.from({ length: 24 }, (_, index) => nextHour + index * HOUR)
      .filter(at => {
        const { hour } = clockAt(at, ctx.timeZone);
        return hour === 0 || (hour >= FIRST_HOUR && hour <= LAST_HOUR);
      })
      .map(at => ({ at, state: {} }));
  },

  actions: {
    add(ctx) {
      const kept = recentDays(ctx, DAYS_KEPT).map(dayKey);
      const today = kept.at(-1);
      ctx.state.log = Object.fromEntries(
        kept.map(key => [key, glassesOn(ctx, key)]).filter(([, count]) => count > 0),
      );
      ctx.state.log[today] = Math.min(99, glassesOn(ctx, today) + 1);
    },
    undo(ctx) {
      const today = todayKey(ctx);
      ctx.state.log[today] = Math.max(0, glassesOn(ctx, today) - 1);
    },
  },

  render(ctx) {
    const count = glassesToday(ctx);
    if (ctx.family === "small") return renderSmall(count);
    if (ctx.family === "medium") return renderMedium(ctx, count);
    return renderLarge(ctx, count);
  },

  lockScreen: {
    circular: ctx =>
      Gauge({
        value: Math.min(glassesToday(ctx), GOAL),
        max: GOAL,
        valueLabel: String(glassesToday(ctx)),
        label: "Water",
        style: "circularCapacity",
      }),
    rectangular: ctx =>
      VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("drop", { font: 14, style: "fill" }),
          Text("Water", { font: 15, weight: "semibold" }),
        ),
        Text(`${glassesToday(ctx)} of ${GOAL} glasses`, { font: 15, lineLimit: 1 }),
        Progress({ value: Math.min(glassesToday(ctx), GOAL), total: GOAL }),
      ),
    inline: ctx => Text(`${glassesToday(ctx)} of ${GOAL} glasses`),
  },

  control: ctx => ({
    title: "Add a glass",
    value: `${glassesToday(ctx)} of ${GOAL}`,
    icon: "drop",
    action: "add",
  }),
};
