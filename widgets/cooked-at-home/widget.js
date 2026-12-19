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

// Cooked at Home: meals cooked at home this month, one dot per day. The plus logs tonight's meal.

const WEEK_STARTS = 1; // first column of the month: 1 Monday, 0 Sunday
const MAX_A_DAY = 3; // the most home meals one day can hold
const DAYS_KEPT = 400; // about 13 months
const DAY = 86400000;

const ui = designSystem("orange");

// Calendar days as whole numbers since 1 Jan 1970, counted in the widget's time zone.
function dayNumber(ctx) {
  const [year, month, day] = new Intl.DateTimeFormat("en-CA", { timeZone: ctx.timeZone })
    .format(ctx.now)
    .split("-")
    .map(Number);
  return Math.round(Date.UTC(year, month - 1, day) / DAY);
}

const dateOf = number => new Date(number * DAY);
const firstOfMonth = (year, month) => Math.round(Date.UTC(year, month, 1) / DAY); // month from 0
const monthName = (ctx, year, month, style = "long") =>
  new Intl.DateTimeFormat(ctx.locale, { month: style, timeZone: "UTC" }).format(
    Date.UTC(year, month, 15),
  );
// 4 Jan 1970 was a Sunday.
const weekdayLetter = (ctx, weekday) =>
  new Intl.DateTimeFormat(ctx.locale, { weekday: "narrow", timeZone: "UTC" }).format(
    (3 + weekday) * DAY,
  );

const mealsOn = (state, day) => state.log[day] ?? 0;
const meals = count => `${count} ${count === 1 ? "meal" : "meals"}`;

function monthTotal(state, year, month) {
  let total = 0;
  for (let day = firstOfMonth(year, month); day < firstOfMonth(year, month + 1); day += 1) {
    total += mealsOn(state, day);
  }
  return total;
}

function facts(ctx) {
  const state = ctx.state;
  const today = dayNumber(ctx);
  const date = dateOf(today);
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const past = Array.from({ length: 6 }, (_, index) => {
    const shifted = new Date(Date.UTC(year, month - 5 + index, 1));
    const y = shifted.getUTCFullYear();
    const m = shifted.getUTCMonth();
    return { year: y, month: m, total: monthTotal(state, y, m) };
  });
  return {
    state,
    today,
    year,
    month,
    dayOfMonth: date.getUTCDate(),
    total: monthTotal(state, year, month),
    tonight: mealsOn(state, today),
    past,
    hasPast: past.slice(0, 5).some(entry => entry.total > 0),
  };
}

// The month as 7 columns of dots: orange where you cooked, stronger for 2 or 3 meals, today ringed.
function monthDots(ctx, info, cell, letters) {
  const first = firstOfMonth(info.year, info.month);
  const length = firstOfMonth(info.year, info.month + 1) - first;
  const lead = (dateOf(first).getUTCDay() - WEEK_STARTS + 7) % 7;
  const strength = [0, 0.55, 0.8, 1];
  const cells = [
    ...Array(lead).fill(null),
    ...Array.from({ length }, (_, index) => {
      const day = first + index;
      return day > info.today ? 0 : strength[Math.min(mealsOn(info.state, day), 3)];
    }),
  ];
  while (cells.length % 7) cells.push(null);
  const dots = Dots({
    data: cells,
    columns: 7,
    gap: 0.3,
    shape: "circle",
    color: ui.accent.fill,
    today: lead + info.dayOfMonth - 1,
    width: cell * 7,
    height: (cell * cells.length) / 7,
    label: `${meals(info.total)} cooked at home in ${monthName(ctx, info.year, info.month)}`,
  });
  if (!letters) return dots;
  return VStack(
    { spacing: 6, width: cell * 7 },
    HStack(
      { spacing: 0 },
      Array.from({ length: 7 }, (_, index) =>
        ui.tertiary(weekdayLetter(ctx, (WEEK_STARTS + index) % 7), fontSize.caption, {
          width: cell,
          textAlign: "center",
        }),
      ),
    ),
    dots,
  );
}

const byMonth = (ctx, info, height, style) =>
  VStack(
    { align: "leading", spacing: 8, ...fullWidth },
    ui.text("By month", fontSize.body, "semibold"),
    ui.columns(
      info.past.map(entry => entry.total),
      {
        max: Math.max(1, ...info.past.map(entry => entry.total)),
        height,
        width: 10,
        current: 5,
        labels: info.past.map(entry => monthName(ctx, entry.year, entry.month, style)),
        names: info.past.map(entry => monthName(ctx, entry.year, entry.month)),
      },
    ),
  );

// Nights with a home meal, out of the nights of the month so far.
function nightsSoFar(info) {
  let nights = 0;
  for (let day = firstOfMonth(info.year, info.month); day <= info.today; day += 1) {
    if (mealsOn(info.state, day)) nights += 1;
  }
  return ui.barRow(
    "Nights cooked so far",
    `${nights} of ${info.dayOfMonth}`,
    nights / info.dayOfMonth,
  );
}

const countHero = (ctx, info, label = "Cooked at home") =>
  ui.hero(label, meals(info.total), `in ${monthName(ctx, info.year, info.month)}`);

const buttons = (info, title) =>
  HStack(
    { spacing: 8, ...fullWidth },
    ui.iconButton("undo", { icon: "arrow-bend-up-left", label: "Undo", enabled: info.tonight > 0 }),
    ui.primaryButton("add", { icon: "plus", title, label: "Cooked tonight" }),
  );

function renderLarge(ctx, info) {
  const extraLarge = ctx.family === "extraLarge";
  const body = extraLarge
    ? [
        monthDots(ctx, info, info.hasPast ? 30 : 40, true),
        ui.gap(16),
        nightsSoFar(info),
        info.hasPast ? [ui.gap(16), byMonth(ctx, info, 44, "short")] : null,
      ]
    : HStack(
        { spacing: 16, align: "top", ...fullWidth },
        monthDots(ctx, info, info.hasPast ? 22 : 26, true),
        info.hasPast ? byMonth(ctx, info, 96, "narrow") : null,
      );
  return VStack(
    { ...ui.root, spacing: 0 },
    countHero(ctx, info),
    ui.gap(16),
    body,
    ui.space(16),
    buttons(info, "Cooked tonight"),
  );
}

widget = {
  layout: 2,
  initialState: { log: {} },
  refreshMinutes: 720,

  // Draw again just after the next three midnights, so the grid moves on.
  timeline(ctx) {
    const [hour, minute, second] = new Intl.DateTimeFormat("en-GB", {
      timeZone: ctx.timeZone,
      timeStyle: "medium",
      hourCycle: "h23",
    })
      .format(ctx.now)
      .split(":")
      .map(Number);
    const midnight = ctx.now - (ctx.now % 1000) - ((hour * 60 + minute) * 60 + second) * 1000 + DAY;
    return [0, 1, 2].map(index => ({ at: midnight + index * DAY + 1000, state: {} }));
  },

  actions: {
    add(ctx) {
      const state = ctx.state;
      const today = dayNumber(ctx);
      state.log[today] = Math.min(MAX_A_DAY, mealsOn(state, today) + 1);
      state.log = Object.fromEntries(
        Object.entries(state.log).filter(([day]) => Number(day) > today - DAYS_KEPT),
      );
    },
    undo(ctx) {
      const state = ctx.state;
      const today = dayNumber(ctx);
      const count = mealsOn(state, today);
      if (count > 1) state.log[today] = count - 1;
      else delete state.log[today];
    },
  },

  render(ctx) {
    const info = facts(ctx);
    if (ctx.family === "small") {
      return VStack(
        { ...ui.root, spacing: 0 },
        countHero(ctx, info, "Home cooked"),
        ui.space(8),
        buttons(info),
      );
    }
    if (ctx.family === "medium") {
      return HStack(
        { ...ui.root, spacing: 16 },
        VStack(
          { align: "leading", spacing: 0, ...stretch },
          countHero(ctx, info),
          ui.space(8),
          buttons(info, "Tonight"),
        ),
        monthDots(ctx, info, 17, false),
      );
    }
    return renderLarge(ctx, info);
  },

  lockScreen: {
    circular(ctx) {
      const info = facts(ctx);
      return VStack(
        { spacing: 0 },
        Icon("fork-knife", { font: 17, label: "Home cooked" }),
        Text(String(info.total), { font: 20, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
      );
    },
    rectangular(ctx) {
      const info = facts(ctx);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("fork-knife", { font: 14 }),
          Text("Home cooked", { font: 15, weight: "semibold" }),
        ),
        Text(`${meals(info.total)} in ${monthName(ctx, info.year, info.month, "short")}`, {
          font: 15,
          lineLimit: 1,
          minScale: 0.6,
        }),
        Text(info.tonight ? "Tonight: cooked" : "Tonight: not yet", { font: 15, lineLimit: 1 }),
      );
    },
    inline(ctx) {
      const info = facts(ctx);
      return Text(`${info.total} home meals in ${monthName(ctx, info.year, info.month, "short")}`, {
        lineLimit: 1,
        minScale: 0.6,
      });
    },
  },

  control: ctx => ({
    title: "Cooked tonight",
    value: `${facts(ctx).total} this month`,
    icon: "fork-knife",
    action: "add",
  }),
};
