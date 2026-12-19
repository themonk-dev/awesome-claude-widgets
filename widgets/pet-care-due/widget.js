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

// Pet Care Due: a pet's care jobs with the days left until each is due. Done starts a job's
// cycle again; Undo takes back the last Done.

const PET = "Biscuit";
// Each job: a short id, its name, the days between two times, and an icon.
const JOBS = [
  { id: "flea", name: "Flea treatment", every: 30, icon: "bug" },
  { id: "worm", name: "Worming tablet", every: 90, icon: "pill" },
  { id: "nails", name: "Nail trim", every: 21, icon: "scissors" },
  { id: "vet", name: "Vet check-up", every: 365, icon: "first-aid" },
];

const ui = designSystem("pink");
const DAY = 86400000;

// Days since 1970 on the calendar in the widget's time zone.
function dayNumber(ms, timeZone) {
  const [year, month, day] = new Intl.DateTimeFormat("en-CA", { timeZone }).format(ms).split("-");
  return Date.UTC(Number(year), Number(month) - 1, Number(day)) / DAY;
}
const today = ctx => dayNumber(ctx.now, ctx.timeZone);
const days = count => `${count} ${count === 1 ? "day" : "days"}`;

function jobState(ctx, job) {
  const last = ctx.state.done[job.id];
  const left = last === undefined ? null : last + job.every - today(ctx);
  return {
    ...job,
    left,
    due: left !== null && left <= 0,
    share: left === null ? 0 : toShare(left / job.every),
  };
}

// Due and a little late first, long overdue next, never logged last. After a tap the order holds
// for the rest of the day, so rows don't jump.
const rank = job => (job.left === null ? 3 : job.left < -14 ? 2 : 1);
const byDue = ctx =>
  JOBS.map(job => jobState(ctx, job)).sort(
    (a, b) => rank(a) - rank(b) || (a.left ?? 0) - (b.left ?? 0),
  );
function listed(ctx) {
  const held = ctx.state.orderDay === today(ctx) ? ctx.state.order : null;
  return held ? byDue(ctx).sort((a, b) => held.indexOf(a.id) - held.indexOf(b.id)) : byDue(ctx);
}
function holdOrder(ctx) {
  if (ctx.state.orderDay === today(ctx)) return;
  ctx.state.order = byDue(ctx).map(job => job.id);
  ctx.state.orderDay = today(ctx);
}

function dueWords(job) {
  if (job.left === null) return "Not logged yet";
  if (job.left < 0) return `${days(-job.left)} late`;
  if (job.left === 0) return "Due today";
  return job.left === 1 ? "Due tomorrow" : `Due in ${days(job.left)}`;
}
function shortWords(job) {
  if (job.left === null) return "Not logged";
  if (job.left < 0) return `${days(-job.left)} late`;
  return job.left === 0 ? "Today" : days(job.left);
}

const dueCount = list => list.filter(job => job.due).length;
const listTitle = list => (dueCount(list) ? `${PET}, ${dueCount(list)} due` : `${PET}'s care`);
const wordsColour = job =>
  job.due ? ui.accent.text : job.left === null ? palette.tertiaryLabel : palette.secondaryLabel;

function markDone(ctx, id) {
  if (!JOBS.some(job => job.id === id)) return;
  holdOrder(ctx);
  ctx.state.last = { id, previous: ctx.state.done[id] ?? null };
  ctx.state.done[id] = today(ctx);
}

const undoButton = ctx =>
  ui.iconButton("undo", {
    icon: "arrow-bend-up-left",
    label: "Undo",
    enabled: Boolean(ctx.state.last),
  });

// A small Undo for the list header, shown only after a Done.
const headerUndo = ctx =>
  ctx.state.last
    ? Button(
        { action: "undo" },
        Icon("arrow-bend-up-left", { font: fontSize.caption, weight: "semibold", label: "Undo" }),
      )
    : null;

const jobRow = (job, height) =>
  HStack(
    { spacing: 10, height, ...fullWidth },
    ui.badge(job.due ? "warning" : job.icon, `${job.name}, ${dueWords(job)}`),
    VStack(
      { align: "leading", spacing: 4, ...fullWidth },
      ui.text(job.name, fontSize.body, "semibold"),
      HStack(
        { spacing: 8, ...fullWidth },
        ui.bar(job.share, { height: 6 }),
        ui.text(shortWords(job), fontSize.caption, job.due ? "bold" : "regular", {
          color: wordsColour(job),
          ...plain,
        }),
      ),
    ),
    ui.quietButton("done", { icon: "check", label: `Done, ${job.name}`, args: { id: job.id } }),
  );

const jobList = (ctx, list, room, perPage) =>
  List(
    { id: "jobs", spacing: 0 },
    Header({ height: 28 }, ui.header(listTitle(list), { trailing: headerUndo(ctx) })),
    list.map(job => jobRow(job, Math.floor((room - 28) / perPage))),
  );

// The job that comes next, big, with a wide bar of time left.
const nextJob = job =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(job.left === null ? `First up for ${PET}` : `${PET}'s next job`),
    ui.text(job.name, fontSize.number, "bold", { minScale: 0.8 }),
    HStack(
      { spacing: 12, padding: { top: 6 }, ...fullWidth },
      ui.bar(job.share, { height: 10 }),
      ui.text(
        job.left === null ? `Every ${days(job.every)}` : dueWords(job),
        fontSize.body,
        "semibold",
        {
          color: job.left === null ? palette.tertiaryLabel : ui.accent.text,
          ...plain,
        },
      ),
    ),
  );

// How often each job comes round, two to a row.
const howOften = () =>
  VStack(
    { align: "leading", spacing: 8, ...fullWidth },
    ui.text("How often", fontSize.title, "semibold"),
    Grid(
      { hSpacing: 12, vSpacing: 12 },
      Array.from({ length: Math.ceil(JOBS.length / 2) }, (_, row) =>
        GridRow(
          JOBS.slice(row * 2, row * 2 + 2).map(item =>
            VStack(
              { align: "leading", spacing: 2, ...fullWidth },
              ui.text(item.name, fontSize.body, "semibold"),
              ui.secondary(`Every ${days(item.every)}`),
            ),
          ),
        ),
      ),
    ),
  );

function renderSmall(ctx, list) {
  const job = list[0];
  return VStack(
    { ...ui.root, align: "leading", spacing: 2 },
    ui.header(dueCount(list) ? `${dueCount(list)} due` : PET),
    ui.text(job.name, fontSize.body, "semibold", { minScale: 0.7 }),
    ui.text(shortWords(job), 20, "bold", {
      color: job.left === null ? palette.tertiaryLabel : ui.accent.text,
      accentable: true,
    }),
    ui.gap(4),
    ui.bar(job.share, { height: 6 }),
    ui.space(4),
    HStack(
      { spacing: 8 },
      undoButton(ctx),
      ui.primaryButton("doneNext", { icon: "check", label: `Done, ${job.name}` }),
    ),
  );
}

widget = {
  layout: 2,
  initialState: { done: {}, last: null, order: null, orderDay: null },
  refreshMinutes: 720,

  // Draw again just after each midnight, so days left move on.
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
    done: (ctx, args) => markDone(ctx, args?.id),
    doneNext: ctx => markDone(ctx, byDue(ctx)[0].id),
    undo(ctx) {
      const last = ctx.state.last;
      if (!last) return;
      holdOrder(ctx);
      if (last.previous === null) delete ctx.state.done[last.id];
      else ctx.state.done[last.id] = last.previous;
      ctx.state.last = null;
    },
  },

  render(ctx) {
    const list = listed(ctx);
    if (ctx.family === "small") return renderSmall(ctx, byDue(ctx));
    if (ctx.family === "medium") {
      return VStack({ ...ui.root, spacing: 0 }, jobList(ctx, list, ctx.height - 40, 2));
    }
    const extraLarge = ctx.family === "extraLarge";
    const nextRoom = 80 + 16;
    const oftenRoom = extraLarge ? 120 + 16 : 0;
    return VStack(
      { ...ui.root, spacing: 0 },
      nextJob(byDue(ctx)[0]),
      ui.gap(16),
      jobList(ctx, list, ctx.height - 40 - nextRoom - oftenRoom, 4),
      extraLarge ? [ui.gap(16), howOften()] : null,
    );
  },

  lockScreen: {
    circular: ctx => {
      const job = byDue(ctx)[0];
      return Gauge({
        value: job.share,
        max: 1,
        valueLabel: job.left === null ? "–" : String(job.left),
        label: job.name,
        style: "circularCapacity",
      });
    },
    rectangular: ctx => {
      const job = byDue(ctx)[0];
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(`${PET}'s care`, { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(job.name, { font: 15, lineLimit: 1, minScale: 0.6 }),
        Text(dueWords(job), { font: 15, color: "secondary", lineLimit: 1 }),
      );
    },
    inline: ctx =>
      Text(
        `${PET}: ${byDue(ctx)[0].name.toLowerCase()}, ${shortWords(byDue(ctx)[0]).toLowerCase()}`,
        {
          lineLimit: 1,
          minScale: 0.6,
        },
      ),
  },
};
