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

// Weekly Volume Chart: sets logged this week per muscle group, as bars with a line at each
// group's goal. Tap a group after each set; Undo takes the last one back. Weeks start on Monday.

const GROUPS = ["Push", "Pull", "Legs", "Core"];
const GOALS = [12, 12, 12, 9]; // sets a week for each group, in the order above
const DAYS_KEPT = 21;
const UNDO_KEPT = 30;
const DAY = 86400000;
const WEEK_GOAL = GOALS.reduce((sum, goal) => sum + goal, 0);

const ui = designSystem("green");

const todayNumber = ctx => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: ctx.timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(ctx.now);
  const value = type => Number(parts.find(part => part.type === type).value);
  return Date.UTC(value("year"), value("month") - 1, value("day")) / DAY;
};
const mondayOf = day => day - ((day + 3) % 7); // day 0, 1 Jan 1970, was a Thursday
const emptyDay = () => GROUPS.map(() => 0);
const plural = count => `${count} ${count === 1 ? "set" : "sets"}`;

// The week in numbers: sets per group and per day, the total, last week's total and the group
// furthest behind its goal.
function week(ctx) {
  const today = todayNumber(ctx);
  const monday = mondayOf(today);
  const log = ctx.state.log;
  const dayOf = offset => log[monday + offset] ?? emptyDay();
  const offsets = [0, 1, 2, 3, 4, 5, 6];
  const sets = GROUPS.map((_, group) =>
    offsets.reduce((sum, offset) => sum + dayOf(offset)[group], 0),
  );
  const days = offsets.map(offset => dayOf(offset).reduce((sum, count) => sum + count, 0));
  const lastWeek = offsets.reduce(
    (sum, offset) => sum + (log[monday - 7 + offset] ?? emptyDay()).reduce((a, b) => a + b, 0),
    0,
  );
  const total = sets.reduce((sum, count) => sum + count, 0);
  const shares = sets.map((count, group) => count / GOALS[group]);
  const behind = shares.indexOf(Math.min(...shares));
  return {
    today,
    monday,
    sets,
    days,
    lastWeek,
    total,
    behind,
    top: Math.max(...GOALS, ...sets) * 1.2,
  };
}

const canUndo = ctx => ctx.state.undo.length > 0;
const undoButton = ctx =>
  ui.iconButton("undo", { icon: "arrow-bend-up-left", label: "Undo", enabled: canUndo(ctx) });

// A group's bar: a capsule up to its count, with a line across at its goal.
function goalBar(data, group, height, width) {
  const count = data.sets[group];
  const filled = count ? Math.max(width, Math.round((height * count) / data.top)) : 0;
  const goalAt = Math.round((height * GOALS[group]) / data.top);
  return ZStack(
    {
      align: "bottom",
      width: width + 12,
      height,
      label: `${GROUPS[group]}, ${count} of ${GOALS[group]} sets`,
    },
    Capsule({ fill: ui.track, width, height }),
    count ? Capsule({ fill: ui.accent.fill, width, height: filled, accentable: true }) : null,
    VStack(
      { spacing: 0, width: width + 12, height },
      ui.space(),
      Capsule({ fill: palette.label, width: width + 12, height: 2 }),
      Spacer({ minLength: Math.max(0, goalAt - 1), maxHeight: Math.max(0, goalAt - 1) }),
    ),
  );
}

// Medium: each group is one tall button with its count, bar and name.
const groupButton = (data, group, height) =>
  Button(
    { action: "log", args: { group } },
    VStack(
      {
        spacing: 4,
        padding: { vertical: 8 },
        maxWidth: "infinity",
        background: { color: palette.label, opacity: 0.06 },
        cornerRadius: 12,
      },
      ui.text(data.sets[group], fontSize.body, "bold", plain),
      goalBar(data, group, height, 10),
      ui.secondary(GROUPS[group], fontSize.caption),
    ),
  );

// Large and up: the count over the bar, the log button under it.
const groupColumn = (data, group, height) =>
  VStack(
    { spacing: 6, maxWidth: "infinity" },
    ui.text(`${data.sets[group]} of ${GOALS[group]}`, fontSize.body, "semibold", plain),
    goalBar(data, group, height, 16),
    ui.quietButton("log", { title: `+ ${GROUPS[group]}`, args: { group } }),
  );

const chart = (data, height) =>
  HStack(
    { spacing: 8, align: "bottom", ...fullWidth },
    GROUPS.map((_, group) => groupColumn(data, group, height)),
  );

const summary = (ctx, data) =>
  HStack(
    { spacing: 8, align: "top", ...fullWidth },
    ui.hero(
      "This week",
      plural(data.total),
      `of ${WEEK_GOAL} planned, ${data.total ? `${GROUPS[data.behind]} lags` : "weeks start Monday"}`,
    ),
    undoButton(ctx),
  );

function byDay(ctx, data, height) {
  if (!data.total) {
    return ui.row("No sets yet this week", {
      lead: ui.badge("barbell", "Nothing logged"),
      detail: "Tap a group after each set",
    });
  }
  const offsets = [0, 1, 2, 3, 4, 5, 6];
  const name = width => offset =>
    new Intl.DateTimeFormat(ctx.locale, { weekday: width, timeZone: "UTC" }).format(
      (data.monday + offset) * DAY,
    );
  return VStack(
    { spacing: 8, ...fullWidth },
    ui.text("By day", fontSize.title, "semibold", fullWidth),
    ui.columns(
      offsets.map(offset => (data.monday + offset > data.today ? 0 : data.days[offset])),
      {
        max: Math.max(1, ...data.days),
        height,
        current: data.today - data.monday,
        labels: offsets.map(name("narrow")),
        names: offsets.map(name("long")),
      },
    ),
  );
}

function lastWeekLine(data) {
  if (!data.lastWeek) return ui.secondary("Nothing logged last week", fontSize.body, fullWidth);
  const gap = data.lastWeek - data.total;
  const rest = gap <= 0 ? "passed" : `${gap} to match it`;
  return ui.secondary(`Last week ${plural(data.lastWeek)}, ${rest}`, fontSize.body, fullWidth);
}

// Small: the total, four small bars and a + for the group furthest behind.
function renderSmall(data) {
  const group = data.behind;
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 8, align: "top", ...fullWidth },
      ui.hero("Sets", data.total),
      Button(
        { action: "log", args: { group } },
        Icon("plus", {
          font: fontSize.title,
          weight: "semibold",
          color: palette.background,
          background: palette.label,
          width: 40,
          height: 40,
          clip: "circle",
          label: `Log a ${GROUPS[group]} set`,
        }),
      ),
    ),
    ui.space(4),
    ui.columns(data.sets, {
      max: data.top,
      height: 22,
      width: 10,
      current: group,
      labels: GROUPS.map(name => name[0]),
      names: GROUPS,
    }),
    ui.gap(4),
    ui.tertiary(`+ logs a ${GROUPS[group]} set`, fontSize.caption, { minScale: 0.8 }),
  );
}

function renderMedium(ctx, data) {
  return HStack(
    { ...ui.root, spacing: 16 },
    VStack(
      { align: "leading", spacing: 0, width: 92, maxHeight: "infinity" },
      ui.text(data.total, fontSize.hero, "bold", { accentable: true, ...plain }),
      ui.secondary("sets this week", fontSize.body, { lineLimit: 2 }),
      ui.space(8),
      undoButton(ctx),
    ),
    HStack(
      { spacing: 8, ...stretch },
      GROUPS.map((_, group) => groupButton(data, group, 60)),
    ),
  );
}

function renderLarge(ctx, data) {
  const extraLarge = ctx.family === "extraLarge";
  if (extraLarge) {
    return VStack(
      { ...ui.root, spacing: 0 },
      summary(ctx, data),
      ui.gap(16),
      chart(data, 150),
      ui.space(16),
      byDay(ctx, data, 64),
      ui.gap(12),
      lastWeekLine(data),
    );
  }
  return VStack(
    { ...ui.root, spacing: 0 },
    summary(ctx, data),
    ui.gap(12),
    byDay(ctx, data, 20),
    ui.space(12),
    chart(data, 70),
  );
}

widget = {
  layout: 2,
  initialState: { log: {}, undo: [] },
  refreshMinutes: 720,

  // Draw again after the next few midnights, so a new week starts empty.
  timeline(ctx) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: ctx.timeZone,
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      hourCycle: "h23",
    }).formatToParts(ctx.now);
    const value = type => Number(parts.find(part => part.type === type).value);
    const sinceMidnight = (value("hour") * 3600 + value("minute") * 60 + value("second")) * 1000;
    const midnight = ctx.now - (ctx.now % 1000) - sinceMidnight + DAY + 1000;
    return [0, 1, 2].map(days => ({ at: midnight + days * DAY, state: {} }));
  },

  actions: {
    log(ctx, args) {
      const group = args?.group;
      if (!Number.isInteger(group) || group < 0 || group >= GROUPS.length) return;
      const today = todayNumber(ctx);
      const day = (ctx.state.log[today] ?? emptyDay()).slice();
      day[group] = Math.min(99, day[group] + 1);
      const kept = Object.entries(ctx.state.log).filter(([key]) => Number(key) > today - DAYS_KEPT);
      ctx.state.log = Object.fromEntries([...kept, [today, day]]);
      ctx.state.undo = [...ctx.state.undo, [today, group]].slice(-UNDO_KEPT);
    },
    // Takes back the last set, also one from an earlier day.
    undo(ctx) {
      const last = ctx.state.undo.at(-1);
      if (!last) return;
      const [dayKey, group] = last;
      const day = (ctx.state.log[dayKey] ?? emptyDay()).slice();
      day[group] = Math.max(0, day[group] - 1);
      ctx.state.log[dayKey] = day;
      ctx.state.undo = ctx.state.undo.slice(0, -1);
    },
  },

  render(ctx) {
    const data = week(ctx);
    if (ctx.family === "small") return renderSmall(data);
    if (ctx.family === "medium") return renderMedium(ctx, data);
    return renderLarge(ctx, data);
  },

  lockScreen: {
    circular(ctx) {
      const { total } = week(ctx);
      return Gauge({
        value: Math.min(total, WEEK_GOAL),
        max: WEEK_GOAL,
        valueLabel: String(total),
        label: "Sets",
        style: "circularCapacity",
      });
    },
    rectangular(ctx) {
      const data = week(ctx);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("barbell", { font: 14, style: "fill" }),
          Text("Sets this week", { font: 15, weight: "semibold", lineLimit: 1 }),
        ),
        Text(
          `${data.total} of ${WEEK_GOAL}${data.total ? `, ${GROUPS[data.behind]} lags` : " sets"}`,
          {
            font: 15,
            lineLimit: 1,
          },
        ),
        Progress({ value: Math.min(data.total, WEEK_GOAL), total: WEEK_GOAL }),
      );
    },
    inline: ctx => Text(`${plural(week(ctx).total)} this week`),
  },
};
