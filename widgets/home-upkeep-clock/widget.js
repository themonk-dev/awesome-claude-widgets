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

// Home Upkeep Clock: home jobs with the days until each is due. Done resets a job's clock;
// Undo takes back the last Done.

// Your jobs: a short id, the name, the days between two times, and an icon.
const JOBS = [
  { id: "filter", name: "Air filter", every: 90, icon: "wind" },
  { id: "smoke", name: "Smoke alarm battery", every: 365, icon: "bell" },
  { id: "fridge", name: "Fridge water filter", every: 180, icon: "drop" },
  { id: "dish", name: "Dishwasher filter", every: 30, icon: "sparkle" },
  { id: "drains", name: "Clear the drains", every: 60, icon: "waves" },
  { id: "gutters", name: "Clean the gutters", every: 180, icon: "house" },
];
const DAY = 86400000;

const ui = designSystem("green");

const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

// Days since 1970 of a moment's calendar day in the widget's time zone.
function dayNumber(ms, timeZone) {
  const [year, month, day] = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .format(ms)
    .split("-")
    .map(Number);
  return Math.round(Date.UTC(year, month - 1, day) / DAY);
}

// Due and soon first, jobs weeks late after them, never logged last.
const group = job => (job.left === null ? 3 : job.left < -14 ? 2 : 1);

function jobsNow(ctx) {
  const today = dayNumber(ctx.now, ctx.timeZone);
  // After a tap the order holds for the rest of the day, so a row never jumps from the finger.
  const order = ctx.state.orderDay === today ? ctx.state.order : null;
  return JOBS.map(job => {
    const last = ctx.state.done[job.id];
    const left = last === undefined ? null : last + job.every - today;
    return { ...job, left, share: left === null ? 0 : toShare(left / job.every) };
  }).sort((a, b) =>
    order
      ? order.indexOf(a.id) - order.indexOf(b.id)
      : group(a) - group(b) || (a.left ?? 0) - (b.left ?? 0),
  );
}

function holdOrder(ctx) {
  const today = dayNumber(ctx.now, ctx.timeZone);
  if (ctx.state.orderDay === today) return;
  ctx.state.order = jobsNow({ ...ctx, state: { ...ctx.state, orderDay: null } }).map(job => job.id);
  ctx.state.orderDay = today;
}

const isDue = job => job.left !== null && job.left <= 0;

function whenText(job) {
  if (job.left === null) return "Not logged yet";
  if (job.left < 0) return `${plural(-job.left, "day")} late`;
  if (job.left === 0) return "Due today";
  if (job.left === 1) return "Due tomorrow";
  return `Due in ${plural(job.left, "day")}`;
}

function shortWhen(job) {
  if (job.left === null) return "Not logged";
  if (job.left < 0) return `${plural(-job.left, "day")} late`;
  return job.left === 0 ? "Today" : plural(job.left, "day");
}

function titleOf(jobs) {
  const due = jobs.filter(isDue).length;
  if (due) return `${plural(due, "job")} due`;
  return jobs.some(job => job.left !== null) ? "Home upkeep" : plural(jobs.length, "home job");
}

// A ring of time left around the job's icon. A job that is due shows a warning instead.
const jobMark = (job, diameter = 32) =>
  ui.ring(
    diameter,
    job.share,
    Icon(isDue(job) ? "warning" : job.icon, {
      font: diameter > 40 ? fontSize.number : 15,
      weight: "bold",
      color: ui.accent.text,
      label: `${job.name}, ${whenText(job)}`,
    }),
  );

const doneButton = job =>
  Button(
    { action: "done", args: { id: job.id } },
    Icon("check", {
      font: fontSize.body,
      weight: "semibold",
      color: palette.label,
      width: 32,
      height: 32,
      border: { color: { color: palette.label, opacity: 0.25 }, width: 1 },
      clip: "circle",
      label: `Done, ${job.name}`,
    }),
  );

const whenLine = (job, size) =>
  ui.text(whenText(job), size, isDue(job) ? "bold" : "regular", {
    color: isDue(job)
      ? ui.accent.text
      : job.left === null
        ? palette.tertiaryLabel
        : palette.secondaryLabel,
  });

const jobRow = (job, height, size = fontSize.body) =>
  HStack(
    { spacing: 12, height, ...fullWidth },
    jobMark(job),
    VStack(
      { align: "leading", spacing: 4, ...fullWidth },
      ui.text(job.name, size, "semibold"),
      whenLine(job, size),
    ),
    doneButton(job),
  );

const undoButton = ctx =>
  ui.iconButton("undo", {
    icon: "arrow-bend-up-left",
    label: "Undo",
    enabled: Boolean(ctx.state.last),
  });

const jobList = (ctx, jobs, height, size) =>
  VStack(
    { spacing: 0, ...stretch },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.header(titleOf(jobs), { icon: "house-line" }),
      undoButton(ctx),
    ),
    List(
      { id: "jobs", spacing: 0 },
      jobs.map(job => jobRow(job, height, size)),
    ),
  );

// The next job, big, with its ring.
const nextUp = job =>
  HStack(
    { spacing: 16, ...fullWidth },
    VStack(
      { align: "leading", spacing: 2, ...fullWidth },
      ui.secondary(job.left === null ? "First to log" : "Next up"),
      ui.text(job.name, fontSize.number, "bold", { lineLimit: 2, minScale: 0.8 }),
      ui.text(whenText(job), fontSize.body, "semibold", {
        color: ui.accent.text,
        padding: { top: 2 },
      }),
    ),
    jobMark(job, 96),
  );

function renderSmall(ctx, jobs) {
  const pageHeight = ctx.height - 40 - 28;
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.header(titleOf(jobs), { icon: "house-line" }),
    List(
      { id: "jobs", spacing: 0 },
      jobs.map(job =>
        VStack(
          { align: "leading", spacing: 0, height: pageHeight, ...fullWidth },
          ui.gap(6),
          ui.text(job.name, fontSize.body, "semibold", { minScale: 0.7, ...fullWidth }),
          ui.text(shortWhen(job), 20, "bold", {
            color: job.left === null ? palette.tertiaryLabel : ui.accent.text,
            accentable: true,
          }),
          ui.space(4),
          HStack(
            { spacing: 8 },
            undoButton(ctx),
            Button(
              { action: "done", args: { id: job.id } },
              HStack(
                {
                  spacing: 6,
                  height: 40,
                  maxWidth: "infinity",
                  background: palette.label,
                  clip: "capsule",
                },
                Icon("check", {
                  font: fontSize.title,
                  weight: "semibold",
                  color: palette.background,
                  label: `Done, ${job.name}`,
                }),
              ),
            ),
          ),
        ),
      ),
    ),
  );
}

widget = {
  layout: 2,
  // done: job id to the day number it was last done. last: the Done that Undo takes back.
  initialState: { done: {}, last: null, order: null, orderDay: null },
  refreshMinutes: 720,

  // Redraw just after the next three midnights, so the day counts move on.
  timeline(ctx) {
    const today = dayNumber(ctx.now, ctx.timeZone);
    const times = [];
    for (let at = ctx.now + 3600000; times.length < 3 && at < ctx.now + 4 * DAY; at += 3600000) {
      if (dayNumber(at, ctx.timeZone) > today + times.length)
        times.push(at - (at % 3600000) + 1000);
    }
    return times.filter(at => at > ctx.now).map(at => ({ at, state: {} }));
  },

  actions: {
    done(ctx, args) {
      const id = args?.id;
      if (!JOBS.some(job => job.id === id)) return;
      holdOrder(ctx);
      ctx.state.last = { id, before: ctx.state.done[id] ?? null };
      ctx.state.done[id] = dayNumber(ctx.now, ctx.timeZone);
    },
    undo(ctx) {
      const last = ctx.state.last;
      if (!last) return;
      holdOrder(ctx);
      if (last.before === null) delete ctx.state.done[last.id];
      else ctx.state.done[last.id] = last.before;
      ctx.state.last = null;
    },
  },

  render(ctx) {
    const jobs = jobsNow(ctx);
    const room = ctx.height - 40 - 40;
    if (ctx.family === "small") return renderSmall(ctx, jobs);
    if (ctx.family === "medium") {
      return VStack(
        { ...ui.root, spacing: 0 },
        jobList(ctx, jobs, Math.floor(room / 2), fontSize.caption),
      );
    }
    if (ctx.family === "large") {
      return VStack({ ...ui.root, spacing: 0 }, jobList(ctx, jobs, Math.floor(room / 5)));
    }
    return VStack(
      { ...ui.root, spacing: 0 },
      nextUp(jobs[0]),
      ui.gap(16),
      jobList(ctx, jobs, Math.floor((room - 112) / jobs.length)),
    );
  },

  lockScreen: {
    circular(ctx) {
      const job = jobsNow(ctx)[0];
      return Gauge({
        value: job.share,
        max: 1,
        valueLabel: job.left === null ? "-" : String(job.left),
        label: job.name,
        style: "circularCapacity",
      });
    },
    rectangular(ctx) {
      const job = jobsNow(ctx)[0];
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text("Home upkeep", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(job.name, { font: 15, lineLimit: 1 }),
        Text(whenText(job), { font: 15, color: palette.secondaryLabel, lineLimit: 1 }),
      );
    },
    inline(ctx) {
      const job = jobsNow(ctx)[0];
      if (job.left === null) return Text("Home jobs to log");
      if (job.left < 0) return Text(`A job is ${plural(-job.left, "day")} late`);
      return Text(job.left === 0 ? "A home job is due" : `Next job in ${plural(job.left, "day")}`);
    },
  },
};
