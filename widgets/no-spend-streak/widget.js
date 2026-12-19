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

// No-Spend Streak: nights in a row with no unplanned spending. Answer Yes or No once a night;
// tap the same answer again to clear it. Nights follow the iPhone's time zone.

const ui = designSystem("green");
const DAY = 86400000;
const KEEP_DAYS = 400;
const WEEK = [0, 1, 2, 3, 4, 5, 6]; // day of the week, Monday first

// Days since 1970 on the calendar in the widget's time zone.
function dayNumber(ms, timeZone) {
  const [year, month, day] = new Intl.DateTimeFormat("en-CA", { timeZone }).format(ms).split("-");
  return Date.UTC(Number(year), Number(month) - 1, Number(day)) / DAY;
}
const say = (ctx, day, options) =>
  new Date(day * DAY).toLocaleDateString(ctx.locale, { timeZone: "UTC", ...options });
const weekdayIndex = day => (new Date(day * DAY).getUTCDay() + 6) % 7; // Monday is 0

const today = ctx => dayNumber(ctx.now, ctx.timeZone);
// true: no spend, false: spent, undefined: not answered.
const answerOn = (ctx, day) => ctx.state.log[day];
const tonight = ctx => answerOn(ctx, today(ctx));
const days = count => `${count} ${count === 1 ? "day" : "days"}`;

function streak(ctx) {
  if (tonight(ctx) === false) return 0;
  let count = 0;
  for (let day = tonight(ctx) ? today(ctx) : today(ctx) - 1; answerOn(ctx, day) === true; day -= 1)
    count += 1;
  return count;
}

function bestRun(ctx) {
  let best = 0;
  let run = 0;
  for (let day = today(ctx) - KEEP_DAYS; day <= today(ctx); day += 1) {
    run = answerOn(ctx, day) === true ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

function question(ctx) {
  if (tonight(ctx) === true) return "Today: no spend";
  if (tonight(ctx) === false) return "Today: spent";
  return "No spend today?";
}

function thisMonth(ctx) {
  const now = today(ctx);
  const date = new Date(now * DAY);
  const first = now - date.getUTCDate() + 1;
  const length = Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1) / DAY - first;
  const past = Array.from({ length: now - first + 1 }, (_, index) => answerOn(ctx, first + index));
  return {
    first,
    length,
    start: first - weekdayIndex(first),
    rows: Math.ceil((weekdayIndex(first) + length) / 7),
    clean: past.filter(answer => answer === true).length,
    spent: past.filter(answer => answer === false).length,
    nights: past.length,
  };
}

// One night: a green dot for no spend, a grey dash for spent, a ring for tonight if open.
function night(ctx, day, size) {
  const answer = answerOn(ctx, day);
  if (answer === true)
    return Circle({ fill: ui.accent.fill, width: size, height: size, accentable: true });
  if (answer === false)
    return Capsule({ fill: { color: palette.label, opacity: 0.4 }, width: size, height: 4 });
  if (day === today(ctx))
    return Circle({ stroke: ui.accent.fill, lineWidth: 2, width: size - 2, height: size - 2 });
  const opacity = day > today(ctx) ? 0.08 : 0.16;
  return Circle({ fill: { color: palette.label, opacity }, width: size, height: size });
}

function lastWeek(ctx, size) {
  const nights = WEEK.map(index => today(ctx) - 6 + index);
  return VStack(
    { spacing: 4, ...fullWidth },
    HStack(
      { spacing: 0, ...fullWidth },
      nights.map(day => ZStack({ maxWidth: "infinity", height: size }, night(ctx, day, size))),
    ),
    HStack(
      { spacing: 0, ...fullWidth },
      nights.map(day =>
        ui.text(
          say(ctx, day, { weekday: "narrow" }),
          fontSize.caption,
          day === today(ctx) ? "semibold" : "regular",
          {
            color: day === today(ctx) ? palette.label : palette.tertiaryLabel,
            maxWidth: "infinity",
            textAlign: "center",
          },
        ),
      ),
    ),
  );
}

function monthGrid(ctx, size) {
  const month = thisMonth(ctx);
  return VStack(
    { spacing: 4, ...fullWidth },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text(say(ctx, today(ctx), { month: "long" }), fontSize.body, "semibold", fullWidth),
      ui.secondary(`${month.clean} of ${month.nights} nights`, fontSize.body, plain),
    ),
    HStack(
      { spacing: 0, ...fullWidth },
      WEEK.map(index =>
        ui.tertiary(say(ctx, month.start + index, { weekday: "narrow" }), fontSize.caption, {
          maxWidth: "infinity",
          textAlign: "center",
        }),
      ),
    ),
    Array.from({ length: month.rows }, (_, row) =>
      HStack(
        { spacing: 0, height: size + 6, ...fullWidth },
        WEEK.map(index => {
          const day = month.start + row * 7 + index;
          const inMonth = day >= month.first && day < month.first + month.length;
          return ZStack(
            { maxWidth: "infinity", height: size + 6 },
            inMonth ? night(ctx, day, size) : null,
          );
        }),
      ),
    ),
  );
}

// Yes or No. The chosen answer is filled; tap it again to clear.
function answerButton(ctx, value, compact) {
  const chosen = tonight(ctx) === value;
  const word = value ? "Yes" : "No";
  const ink = chosen ? palette.background : palette.label;
  return Button(
    { action: value ? "yes" : "no" },
    HStack(
      {
        spacing: 6,
        height: 40,
        maxWidth: "infinity",
        clip: "capsule",
        label: chosen ? `${word}, answered` : word,
        ...(chosen
          ? { background: value ? ui.accent.fill : { color: palette.label, opacity: 0.55 } }
          : { border: { color: { color: palette.label, opacity: 0.25 }, width: 1 } }),
      },
      compact && !chosen
        ? null
        : Icon(value ? "check" : "x", { font: fontSize.title, weight: "bold", color: ink }),
      compact && chosen
        ? null
        : ui.text(word, fontSize.body, "semibold", { color: ink, fixedSize: true }),
    ),
  );
}

const answers = (ctx, compact) =>
  HStack(
    { spacing: 8, ...fullWidth },
    answerButton(ctx, true, compact),
    answerButton(ctx, false, compact),
  );

const streakHero = (ctx, status) =>
  ui.hero("No-spend streak", days(streak(ctx)), status ? question(ctx) : null);

function stats(ctx) {
  const month = thisMonth(ctx);
  const stat = (label, value) =>
    VStack(
      { align: "leading", spacing: 2, ...fullWidth },
      ui.secondary(label, fontSize.caption),
      ui.text(value, fontSize.body, "semibold", plain),
    );
  return HStack(
    { spacing: 12, ...fullWidth },
    stat("Best run", days(bestRun(ctx))),
    stat("No spend", `${month.clean} of ${month.nights}`),
    stat("Spent", days(month.spent)),
  );
}

function log(ctx, value, keep) {
  const now = today(ctx);
  const kept = Object.fromEntries(
    Object.entries(ctx.state.log).filter(([day]) => Number(day) > now - KEEP_DAYS),
  );
  if (kept[now] === value && !keep) delete kept[now];
  else kept[now] = value;
  ctx.state.log = kept;
}

widget = {
  layout: 2,
  initialState: { log: {} },
  refreshMinutes: 720,

  // Draw again just after each midnight, when a new night starts.
  timeline(ctx) {
    const [hour, minute, second] = new Intl.DateTimeFormat("en-GB", {
      timeZone: ctx.timeZone,
      timeStyle: "medium",
      hourCycle: "h23",
    })
      .format(ctx.now)
      .split(":")
      .map(Number);
    const next = ctx.now - ((hour * 60 + minute) * 60 + second) * 1000 + DAY + 1000;
    return [0, 1, 2].map(index => ({ at: next + index * DAY, state: {} }));
  },

  actions: {
    yes: ctx => log(ctx, true, false),
    no: ctx => log(ctx, false, false),
    // From Control Center: always logs no spend, never clears it.
    logNoSpend: ctx => log(ctx, true, true),
  },

  render(ctx) {
    if (ctx.family === "small") {
      return VStack(
        { ...ui.root, align: "leading", spacing: 0 },
        ui.secondary("No-spend streak", fontSize.caption),
        ui.text(days(streak(ctx)), fontSize.number, "bold", {
          color: streak(ctx) ? ui.accent.text : palette.label,
          contentTransition: "numericText",
          accentable: true,
          minScale: 0.8,
        }),
        ui.space(4),
        ui.text(question(ctx), fontSize.caption, "semibold"),
        ui.gap(8),
        answers(ctx, true),
      );
    }
    if (ctx.family === "medium") {
      return HStack(
        { ...ui.root, spacing: 16, align: "top" },
        VStack(
          { align: "leading", spacing: 0, ...stretch },
          streakHero(ctx, false),
          ui.space(8),
          lastWeek(ctx, 18),
        ),
        VStack(
          { align: "leading", spacing: 8, width: 132, maxHeight: "infinity" },
          ui.text(question(ctx), fontSize.body, "semibold"),
          ui.space(),
          answerButton(ctx, true, false),
          answerButton(ctx, false, false),
        ),
      );
    }
    const extraLarge = ctx.family === "extraLarge";
    return VStack(
      { ...ui.root, spacing: 0 },
      streakHero(ctx, true),
      ui.gap(12),
      answers(ctx, false),
      ui.gap(16),
      monthGrid(ctx, extraLarge ? 26 : 14),
      ui.space(),
      extraLarge ? stats(ctx) : null,
    );
  },

  lockScreen: {
    circular: ctx =>
      VStack(
        { spacing: 0 },
        Icon("wallet", { font: 15, label: "No-spend streak" }),
        Text(String(streak(ctx)), { font: 20, weight: "bold", lineLimit: 1, minScale: 0.6 }),
      ),
    rectangular: ctx =>
      VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("wallet", { font: 14, style: "fill" }),
          Text("No-spend streak", { font: 15, weight: "semibold", lineLimit: 1 }),
        ),
        Text(days(streak(ctx)), { font: 15, lineLimit: 1 }),
        Text(question(ctx), { font: 15, color: "secondary", lineLimit: 1 }),
      ),
    inline: ctx => Text(`No spend: ${days(streak(ctx))}`, { lineLimit: 1 }),
  },

  control: ctx => ({
    title: "No spend today",
    value: tonight(ctx) === true ? "Logged" : `Streak ${streak(ctx)}`,
    icon: tonight(ctx) === true ? "check" : "coins",
    action: "logNoSpend",
  }),
};
