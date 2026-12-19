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

// International Day Today: which United Nations international day it is today, or the next one.

// Fixed-date UN international days: month, day, full name and a short name.
const DAYS = [
  [1, 4, "World Braille Day", "Braille Day"],
  [1, 24, "International Day of Education", "Education Day"],
  [1, 27, "International Holocaust Remembrance Day", "Holocaust Memorial"],
  [2, 10, "World Pulses Day", "Pulses Day"],
  [2, 11, "International Day of Women and Girls in Science", "Women in Science"],
  [2, 13, "World Radio Day", "Radio Day"],
  [2, 20, "World Day of Social Justice", "Social Justice Day"],
  [2, 21, "International Mother Language Day", "Mother Language Day"],
  [3, 3, "World Wildlife Day", "Wildlife Day"],
  [3, 8, "International Women's Day", "Women's Day"],
  [3, 14, "International Day of Mathematics", "Mathematics Day"],
  [3, 20, "International Day of Happiness", "Happiness Day"],
  [3, 21, "International Day of Forests", "Forests Day"],
  [3, 22, "World Water Day", "Water Day"],
  [3, 23, "World Meteorological Day", "Meteorology Day"],
  [4, 6, "International Day of Sport for Development and Peace", "Sport Day"],
  [4, 7, "World Health Day", "Health Day"],
  [4, 22, "International Mother Earth Day", "Mother Earth Day"],
  [4, 23, "World Book and Copyright Day", "World Book Day"],
  [4, 30, "International Jazz Day", "Jazz Day"],
  [5, 3, "World Press Freedom Day", "Press Freedom Day"],
  [5, 15, "International Day of Families", "Families Day"],
  [5, 20, "World Bee Day", "Bee Day"],
  [5, 22, "International Day for Biological Diversity", "Biodiversity Day"],
  [6, 1, "Global Day of Parents", "Parents Day"],
  [6, 3, "World Bicycle Day", "Bicycle Day"],
  [6, 5, "World Environment Day", "Environment Day"],
  [6, 8, "World Oceans Day", "Oceans Day"],
  [6, 20, "World Refugee Day", "Refugee Day"],
  [6, 21, "International Day of Yoga", "Yoga Day"],
  [7, 11, "World Population Day", "Population Day"],
  [7, 18, "Nelson Mandela International Day", "Mandela Day"],
  [7, 30, "International Day of Friendship", "Friendship Day"],
  [8, 9, "International Day of the World's Indigenous Peoples", "Indigenous Peoples"],
  [8, 12, "International Youth Day", "Youth Day"],
  [8, 19, "World Humanitarian Day", "Humanitarian Day"],
  [9, 8, "International Literacy Day", "Literacy Day"],
  [9, 15, "International Day of Democracy", "Democracy Day"],
  [9, 16, "International Day for the Preservation of the Ozone Layer", "Ozone Layer Day"],
  [9, 21, "International Day of Peace", "Peace Day"],
  [9, 27, "World Tourism Day", "Tourism Day"],
  [10, 1, "International Day of Older Persons", "Older Persons Day"],
  [10, 5, "World Teachers' Day", "Teachers' Day"],
  [10, 11, "International Day of the Girl Child", "Day of the Girl"],
  [10, 16, "World Food Day", "Food Day"],
  [10, 24, "United Nations Day", "UN Day"],
  [11, 10, "World Science Day for Peace and Development", "Science Day"],
  [11, 16, "International Day for Tolerance", "Tolerance Day"],
  [11, 19, "World Toilet Day", "Toilet Day"],
  [11, 20, "World Children's Day", "Children's Day"],
  [12, 3, "International Day of Persons with Disabilities", "Disability Day"],
  [12, 5, "International Volunteer Day", "Volunteer Day"],
  [12, 10, "Human Rights Day", "Human Rights Day"],
  [12, 11, "International Mountain Day", "Mountain Day"],
  [12, 18, "International Migrants Day", "Migrants Day"],
  [12, 20, "International Human Solidarity Day", "Solidarity Day"],
];
const AHEAD = 12; // how many days Next steps through before it starts again

const ui = designSystem("blue");

const DAY = 86400000;

// Wall-clock parts of a moment in a time zone, as numbers.
function wallClock(ms, timeZone) {
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  });
  const parts = {};
  for (const { type, value } of format.formatToParts(ms)) parts[type] = Number(value);
  return parts;
}

// Days since 1 Jan 1970 for a moment, as the calendar reads in a time zone.
function dayNumber(ms, timeZone) {
  const { year, month, day } = wallClock(ms, timeZone);
  return Date.UTC(year, month - 1, day) / DAY;
}

// The moment a calendar day starts in a time zone.
function startOfDay(dayIndex, timeZone) {
  const noon = dayIndex * DAY + DAY / 2;
  const { year, month, day, hour, minute, second } = wallClock(noon, timeZone);
  return dayIndex * DAY - (Date.UTC(year, month - 1, day, hour, minute, second) - noon);
}

// Redraw just after each of the next few midnights.
function midnights(ctx, count) {
  const today = dayNumber(ctx.now, ctx.timeZone);
  return Array.from({ length: count }, (_, index) => ({
    at: startOfDay(today + index + 1, ctx.timeZone) + 1000,
    state: {},
  }));
}

const dayName = (dayIndex, locale, options) =>
  new Date(dayIndex * DAY).toLocaleDateString(locale, { ...options, timeZone: "UTC" });

const away = count => (count === 0 ? "Today" : count === 1 ? "Tomorrow" : `In ${count} days`);

// The days to come from today, each on its next date, soonest first.
function upcoming(ctx) {
  const today = dayNumber(ctx.now, ctx.timeZone);
  const year = new Date(today * DAY).getUTCFullYear();
  return DAYS.map(([month, date, name, short]) => {
    let dayIndex = Date.UTC(year, month - 1, date) / DAY;
    if (dayIndex < today) dayIndex = Date.UTC(year + 1, month - 1, date) / DAY;
    return { dayIndex, away: dayIndex - today, name, short };
  })
    .sort((a, b) => a.dayIndex - b.dayIndex)
    .slice(0, AHEAD);
}

function shown(ctx) {
  const list = upcoming(ctx);
  const pick = Math.min(ctx.state.pick, list.length - 1);
  return { list, pick, day: list[pick] };
}

// A date tile: the month in the accent over the day of the month.
const tile = (ctx, day, width, height, big) =>
  VStack(
    {
      spacing: 0,
      width,
      height,
      background: { color: palette.label, opacity: 0.06 },
      cornerRadius: 12,
      label: dayName(day.dayIndex, ctx.locale, { month: "long", day: "numeric" }),
    },
    ui.text(
      dayName(day.dayIndex, ctx.locale, { month: "short" }),
      big ? fontSize.title : fontSize.caption,
      "semibold",
      { color: ui.accent.text },
    ),
    ui.text(
      dayName(day.dayIndex, ctx.locale, { day: "numeric" }),
      big ? 48 : fontSize.number,
      "bold",
      {
        accentable: true,
      },
    ),
  );

const when = (day, size = fontSize.body) =>
  ui.text(away(day.away), size, "semibold", {
    color: day.away === 0 ? ui.accent.text : palette.secondaryLabel,
  });

const buttons = view =>
  HStack(
    { spacing: 8, ...fullWidth },
    ui.iconButton("back", {
      icon: "arrow-counter-clockwise",
      label: "Back to today",
      enabled: view.pick > 0,
    }),
    ui.primaryButton("next", { icon: "caret-right", title: "Next", label: "Next day" }),
  );

const top = (ctx, view) =>
  HStack(
    { spacing: 16, height: 122, ...fullWidth },
    tile(ctx, view.day, 84, 122, true),
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      when(view.day),
      ui.gap(4),
      ui.text(view.day.name, 20, "bold", { lineLimit: 2, minScale: 0.8, ...fullWidth }),
      ui.space(8),
      buttons(view),
    ),
  );

function later(ctx, view, room, rowHeight) {
  const rest = view.list.filter(day => day !== view.day);
  const shownRows = rest.slice(0, ui.rowsThatFit(room - 24, rowHeight, rest.length));
  return VStack(
    { spacing: 0, ...fullWidth },
    ui.header("Coming up", { icon: "calendar-blank" }),
    shownRows.map(day =>
      ui.row(day.name.length <= 26 ? day.name : day.short, {
        value: dayName(day.dayIndex, ctx.locale, { month: "short", day: "numeric" }),
        height: rowHeight,
      }),
    ),
  );
}

// How many of these days fall in each month, this month in full colour.
function months(ctx) {
  const now = new Date(dayNumber(ctx.now, ctx.timeZone) * DAY).getUTCMonth();
  const monthDays = Array.from({ length: 12 }, (_, month) => Date.UTC(2026, month, 15) / DAY);
  return VStack(
    { align: "leading", spacing: 8, ...fullWidth },
    ui.text("Days in each month", fontSize.body, "semibold"),
    ui.columns(
      monthDays.map((_, month) => DAYS.filter(([item]) => item === month + 1).length),
      {
        max: 6,
        height: 40,
        width: 10,
        current: now,
        labels: monthDays.map(dayIndex => dayName(dayIndex, ctx.locale, { month: "narrow" })),
        names: monthDays.map(dayIndex => dayName(dayIndex, ctx.locale, { month: "long" })),
      },
    ),
  );
}

function renderSmall(ctx, view) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 8, align: "top", ...fullWidth },
      tile(ctx, view.day, 52, 52, false),
      ui.space(0),
      ui.iconButton("next", { icon: "caret-right", label: "Next day" }),
    ),
    ui.gap(6),
    ui.text(view.day.short, fontSize.title, "bold", { lineLimit: 2, minScale: 0.8, ...fullWidth }),
    ui.space(4),
    when(view.day, fontSize.caption),
  );
}

function renderLarge(ctx, view) {
  const extraLarge = ctx.family === "extraLarge";
  const room = ctx.height - 40 - 122 - 16 - (extraLarge ? 92 : 0);
  return VStack(
    { ...ui.root, spacing: 0 },
    top(ctx, view),
    ui.gap(16),
    extraLarge ? [months(ctx), ui.gap(16)] : null,
    later(ctx, view, room, extraLarge ? 36 : 32),
    ui.space(0),
  );
}

widget = {
  layout: 2,
  initialState: { pick: 0 },
  refreshMinutes: 720,

  // At midnight the widget moves on and goes back to the day's own entry.
  timeline: ctx => midnights(ctx, 3).map(entry => ({ ...entry, state: { pick: 0 } })),

  actions: {
    next(ctx) {
      ctx.state.pick = (ctx.state.pick + 1) % AHEAD;
    },
    back(ctx) {
      ctx.state.pick = 0;
    },
  },

  render(ctx) {
    const view = shown(ctx);
    if (ctx.family === "small") return renderSmall(ctx, view);
    if (ctx.family === "medium") return VStack({ ...ui.root, spacing: 0 }, top(ctx, view));
    return renderLarge(ctx, view);
  },

  lockScreen: {
    circular: ctx => {
      const { day } = shown(ctx);
      return VStack(
        { spacing: 0 },
        Text(dayName(day.dayIndex, ctx.locale, { month: "short" }), {
          font: 13,
          weight: "semibold",
        }),
        Text(dayName(day.dayIndex, ctx.locale, { day: "numeric" }), { font: 20, weight: "bold" }),
      );
    },
    rectangular: ctx => {
      const { day } = shown(ctx);
      const date = dayName(day.dayIndex, ctx.locale, { month: "short", day: "numeric" });
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(`${away(day.away)}, ${date}`, { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(day.short, { font: 15, lineLimit: 2 }),
      );
    },
    inline: ctx => {
      const { day } = shown(ctx);
      const head =
        day.away === 0
          ? "Today"
          : dayName(day.dayIndex, ctx.locale, { month: "short", day: "numeric" });
      return Text(`${head}: ${day.short}`, { lineLimit: 1, minScale: 0.6 });
    },
  },
};
