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

// Savings Jar: a jar that fills as you tap in amounts toward a savings goal.

const JAR = "Holiday"; // what you save for
const GOAL = 1000;
const CURRENCY = "GBP"; // ISO code
const STEPS = [10, 20, 50]; // the plus buttons; small and the control use the middle one
const WEEK = 7 * 86400000;

const ui = designSystem("green");
const middleStep = STEPS[Math.floor(STEPS.length / 2)];

const money = (ctx, value) =>
  new Intl.NumberFormat(ctx.locale, {
    style: "currency",
    currency: CURRENCY,
    maximumFractionDigits: 0,
  }).format(value);

function jarView(ctx) {
  const saved = Math.max(0, ctx.state.total || 0);
  return {
    saved,
    left: Math.max(0, GOAL - saved),
    share: Math.min(1, saved / GOAL),
    full: saved >= GOAL,
    canUndo: ctx.state.adds.length > 0,
  };
}

const toGo = (ctx, view) => (view.full ? "Goal reached" : `${money(ctx, view.left)} to go`);
const percent = view => `${Math.round(view.share * 100)}%`;

// The jar: a lid over a body that fills from the bottom, with quarter marks on bigger jars.
function jar(width, height, view, marks = false) {
  const lid = Math.max(6, Math.round(height * 0.06));
  const body = height - lid - 4;
  return VStack(
    { spacing: 4, width, height, privacy: true, label: `${JAR} jar, ${percent(view)} full` },
    Capsule({
      fill: { color: palette.label, opacity: 0.25 },
      width: Math.round(width * 0.62),
      height: lid,
    }),
    ZStack(
      {
        align: "bottom",
        width,
        height: body,
        cornerRadius: Math.min(28, Math.round(width * 0.26)),
      },
      Rectangle({ fill: ui.track }),
      Rectangle({ fill: ui.accent.fill, height: Math.round(view.share * body), accentable: true }),
      marks
        ? Path({
            d: [1, 2, 3].flatMap(quarter => [
              ["M", 0, 1 - quarter / 4],
              ["L", 0.2, 1 - quarter / 4],
            ]),
            stroke: { color: palette.label, opacity: 0.3 },
            lineWidth: 2,
            width,
            height: body,
          })
        : null,
    ),
  );
}

const undoButton = view =>
  ui.iconButton("undo", { icon: "arrow-bend-up-left", label: "Undo", enabled: view.canUndo });
const newJarButton = () =>
  ui.primaryButton("restart", {
    icon: "arrow-counter-clockwise",
    title: "New jar",
    label: "New jar",
  });

function addButtons(ctx, view, steps = STEPS) {
  return HStack(
    { spacing: 8, ...fullWidth },
    undoButton(view),
    view.full
      ? newJarButton()
      : steps.map((by, index) =>
          index === steps.length - 1
            ? ui.primaryButton("add", {
                icon: "plus",
                title: money(ctx, by),
                label: `Add ${money(ctx, by)}`,
                args: { by },
              })
            : ui.quietButton("add", {
                title: `+${money(ctx, by)}`,
                label: `Add ${money(ctx, by)}`,
                args: { by },
              }),
        ),
  );
}

const jarHero = (ctx, view) =>
  VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    ui.secondary(`${JAR} jar`),
    ui.text(money(ctx, view.saved), fontSize.number, "bold", {
      contentTransition: "numericText",
      accentable: true,
      minScale: 0.7,
      privacy: true,
    }),
    ui.secondary(toGo(ctx, view), fontSize.body, {
      privacy: true,
      ...(view.full ? { color: ui.accent.text } : {}),
    }),
  );

// The goal in quarters: each one reached, or the next.
function quarters(ctx, view) {
  const marks = [0.25, 0.5, 0.75, 1].map(share => Math.round(GOAL * share));
  const next = marks.find(mark => mark > view.saved);
  return VStack(
    { spacing: 0, ...fullWidth },
    ui.text(`Steps to ${money(ctx, GOAL)}`, fontSize.title, "semibold", {
      height: 30,
      ...fullWidth,
    }),
    marks.map(mark => {
      const hit = view.saved >= mark;
      let note = "";
      if (hit) note = "Reached";
      else if (mark === next) note = "Next";
      return HStack(
        { spacing: 10, height: 30, ...fullWidth },
        Icon(hit ? "check-circle" : "circle", {
          font: fontSize.title,
          style: hit ? "fill" : "regular",
          color: hit ? ui.accent.text : palette.tertiaryLabel,
          label: hit ? "Reached" : "Not yet",
        }),
        ui.text(money(ctx, mark), fontSize.body, "semibold", fullWidth),
        ui.secondary(note, fontSize.body, {
          privacy: true,
          ...plain,
          ...(mark === next ? { color: ui.accent.text } : {}),
        }),
      );
    }),
  );
}

// How many weeks the rest takes at each button's amount a week.
function pace(ctx, view) {
  const month = new Intl.DateTimeFormat(ctx.locale, {
    month: "short",
    year: "numeric",
    timeZone: ctx.timeZone,
  });
  return VStack(
    { spacing: 0, ...fullWidth },
    ui.text("Weeks to go", fontSize.title, "semibold", { height: 30, ...fullWidth }),
    STEPS.map(by => {
      const weeks = Math.ceil(view.left / by);
      return HStack(
        { spacing: 10, height: 30, ...fullWidth },
        ui.text(`${money(ctx, by)} a week`, fontSize.body, "semibold", fullWidth),
        ui.secondary(
          view.full ? "Done" : `${weeks} wk, ${month.format(ctx.now + weeks * WEEK)}`,
          fontSize.body,
          { privacy: true, ...plain },
        ),
      );
    }),
  );
}

function renderSmall(ctx, view) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 8, align: "top", ...fullWidth },
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.secondary(JAR),
        ui.text(money(ctx, view.saved), fontSize.number, "bold", {
          contentTransition: "numericText",
          accentable: true,
          minScale: 0.6,
          privacy: true,
        }),
        ui.secondary(view.full ? "Jar full" : `of ${money(ctx, GOAL)}`),
      ),
      jar(26, 70, view),
    ),
    ui.space(8),
    HStack(
      { spacing: 8, ...fullWidth },
      undoButton(view),
      view.full
        ? newJarButton()
        : ui.primaryButton("add", {
            icon: "plus",
            title: money(ctx, middleStep),
            label: `Add ${money(ctx, middleStep)}`,
          }),
    ),
  );
}

function renderMedium(ctx, view) {
  return HStack(
    { ...ui.root, spacing: 16 },
    jar(72, 122, view),
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      jarHero(ctx, view),
      ui.space(8),
      addButtons(ctx, view, STEPS.slice(1)),
    ),
  );
}

function renderLarge(ctx, view) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 20, align: "top", ...fullWidth },
      jar(100, 220, view, true),
      VStack({ spacing: 12, ...fullWidth }, jarHero(ctx, view), quarters(ctx, view)),
    ),
    ui.space(16),
    extraLarge ? [pace(ctx, view), ui.space(16)] : null,
    addButtons(ctx, view),
  );
}

widget = {
  layout: 2,
  initialState: { total: 0, adds: [] },

  actions: {
    add(ctx, args) {
      const by = STEPS.includes(Number(args?.by)) ? Number(args.by) : middleStep;
      ctx.state.total = Math.min(9999999, (ctx.state.total || 0) + by);
      ctx.state.adds = [...ctx.state.adds.slice(-39), by];
    },
    undo(ctx) {
      const last = ctx.state.adds.at(-1);
      if (last === undefined) return;
      ctx.state.total = Math.max(0, (ctx.state.total || 0) - last);
      ctx.state.adds = ctx.state.adds.slice(0, -1);
    },
    // Empty the jar. Undo puts the amount back.
    restart(ctx) {
      const was = ctx.state.total || 0;
      if (!was) return;
      ctx.state.total = 0;
      ctx.state.adds = [...ctx.state.adds.slice(-39), -was];
    },
  },

  render(ctx) {
    const view = jarView(ctx);
    if (ctx.family === "small") return renderSmall(ctx, view);
    if (ctx.family === "medium") return renderMedium(ctx, view);
    return renderLarge(ctx, view);
  },

  lockScreen: {
    circular(ctx) {
      const view = jarView(ctx);
      return Gauge({
        value: view.share,
        max: 1,
        valueLabel: percent(view),
        label: JAR,
        style: "circularCapacity",
        privacy: true,
      });
    },
    rectangular(ctx) {
      const view = jarView(ctx);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        HStack(
          { spacing: 4 },
          Icon("piggy-bank", { font: 14, style: "fill" }),
          Text(`${JAR} jar`, { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
        ),
        Text(`${money(ctx, view.saved)} of ${money(ctx, GOAL)}`, {
          font: 15,
          lineLimit: 1,
          minScale: 0.6,
          privacy: true,
        }),
        Progress({ value: view.share, total: 1, privacy: true }),
      );
    },
    inline: ctx =>
      Text(`${JAR} jar ${percent(jarView(ctx))}`, { lineLimit: 1, minScale: 0.6, privacy: true }),
  },

  control: ctx => ({
    title: `Add ${money(ctx, middleStep)}`,
    value: `${percent(jarView(ctx))} saved`,
    icon: "coins",
    action: "add",
    privacy: true,
  }),
};
