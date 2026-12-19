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

// Fact or Fib: Claude writes a short claim, you tap Fact or Fib, then see the truth and your score.

const DAILY_ASKS = 30; // claims asked of Claude a day; the widget's daily allowance of asks
const KEPT = 6; // earlier claims kept for the list and to avoid repeats

const SYSTEM =
  "You write claims for a fact or fib quiz in a phone widget. Each claim is a surprising " +
  "general-knowledge statement, true or false, about nature, science, history, places or food. " +
  "Family friendly. No politics, religion, living people or anything private. Reply with " +
  "exactly 3 lines and nothing else:\n" +
  "CLAIM: the claim in at most 9 words\n" +
  "ANSWER: FACT or FIB\n" +
  "WHY: the real answer in at most 10 words";

// Built-in claims for the first one, and for when Claude can't answer.
const STARTERS = [
  {
    claim: "Octopuses have three hearts.",
    truth: true,
    why: "Two pump blood to the gills, one to the body.",
  },
  {
    claim: "You can see the Great Wall from space.",
    truth: false,
    why: "From orbit it is far too thin to see by eye.",
  },
  {
    claim: "A day on Venus is longer than its year.",
    truth: true,
    why: "It spins once in 243 Earth days, orbits in 225.",
  },
  {
    claim: "Goldfish only remember things for three seconds.",
    truth: false,
    why: "Tests show goldfish remember things for months.",
  },
  {
    claim: "Bananas are berries, but strawberries are not.",
    truth: true,
    why: "Botanists count bananas as berries, not strawberries.",
  },
  {
    claim: "Lightning never strikes the same place twice.",
    truth: false,
    why: "Tall towers get hit many times a year.",
  },
];

const ui = designSystem("blue");

const HOW = ["Read the claim Claude wrote", "Tap Fact or Fib", "See the truth and your score"];

function dayKey(ctx) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ctx.timeZone }).format(ctx.now);
}

const answered = state => state.pick !== null;
const wasRight = state => answered(state) && (state.pick === "fact") === state.truth;
const verdictText = state =>
  `${wasRight(state) ? "Right" : "No"}, it's a ${state.truth ? "fact" : "fib"}`;
const scoreShare = state => (state.played ? state.right / state.played : 0);

// Claude's three lines, or null when one is missing.
function readClaim(text) {
  const claim = /CLAIM:\s*(.+)/i.exec(text)?.[1]?.trim();
  const answer = /ANSWER:\s*(FACT|FIB)/i.exec(text)?.[1];
  const why = /WHY:\s*(.+)/i.exec(text)?.[1]?.trim();
  if (!claim || !answer || !why) return null;
  return { claim: claim.slice(0, 120), truth: /fact/i.test(answer), why: why.slice(0, 120) };
}

async function askClaude(state) {
  const avoid = state.recent.map(item => item.claim).join(" / ");
  try {
    const reply = await claude.ask(`Write 1 new claim. Not one of these: ${avoid}`, {
      system: SYSTEM,
      maxTokens: 120,
    });
    return readClaim(String(reply));
  } catch {
    return null;
  }
}

async function newClaim(ctx) {
  const state = ctx.state;
  const today = dayKey(ctx);
  if (state.day !== today) Object.assign(state, { day: today, asked: 0 });
  let next = null;
  if (state.asked < DAILY_ASKS) {
    state.asked += 1;
    next = await askClaude(state);
  }
  if (!next) {
    next = STARTERS[state.starter % STARTERS.length];
    state.starter += 1;
  }
  Object.assign(state, { claim: next.claim, truth: next.truth, why: next.why, pick: null });
}

// An outlined answer button, as wide as its share of the row.
const answerButton = (value, title, icon, height) =>
  Button(
    { action: "pick", args: { value } },
    HStack(
      {
        spacing: 6,
        height,
        maxWidth: "infinity",
        border: { color: { color: palette.label, opacity: 0.25 }, width: 1 },
        clip: "capsule",
      },
      icon ? Icon(icon, { font: fontSize.body, weight: "semibold" }) : null,
      ui.text(title, fontSize.body, "semibold"),
    ),
  );

const answerButtons = (height, icons = true) =>
  HStack(
    { spacing: 8, ...fullWidth },
    answerButton("fact", "Fact", icons ? "check" : null, height),
    answerButton("fib", "Fib", icons ? "x" : null, height),
  );

const nextButton = title =>
  ui.primaryButton("next", { icon: "arrow-right", title, label: "Next claim" });

const verdict = (state, size) =>
  HStack(
    { spacing: 6, ...fullWidth },
    Icon(wasRight(state) ? "check-circle" : "x-circle", {
      font: fontSize.title,
      style: "fill",
      color: wasRight(state) ? ui.accent.text : palette.secondaryLabel,
      label: wasRight(state) ? "Right" : "Wrong",
    }),
    ui.text(verdictText(state), size, "semibold", {
      color: wasRight(state) ? ui.accent.text : palette.secondaryLabel,
      minScale: 0.85,
    }),
  );

const claimText = (state, size, lines) =>
  ui.text(`"${state.claim}"`, size, "bold", { lineLimit: lines, minScale: 0.75, ...fullWidth });

// The claim while it waits for an answer; after one, the verdict and why.
function claimOrVerdict(state, size, lines) {
  if (!answered(state)) return claimText(state, size, lines);
  return VStack(
    { align: "leading", spacing: 4, ...fullWidth },
    verdict(state, size > 17 ? fontSize.body : fontSize.caption),
    ui.secondary(state.why, size > 17 ? fontSize.body : fontSize.caption, { lineLimit: 3 }),
  );
}

const scoreRing = (state, diameter) =>
  ui.ring(
    diameter,
    scoreShare(state),
    state.played
      ? ui.text(state.right, 20, "bold", { color: ui.accent.text, ...plain })
      : ui.icon("seal-question", fontSize.number, "Fact or Fib"),
  );

// The claim on a panel: what to judge, or the verdict, the claim and why.
const claimCard = (state, big) =>
  ui.panel(
    { spacing: 8, padding: 14, maxHeight: "infinity" },
    answered(state) ? verdict(state, fontSize.body) : ui.secondary("Fact or fib?"),
    claimText(state, big && !answered(state) ? fontSize.number : 20, 3),
    answered(state) ? ui.secondary(state.why, fontSize.body, { lineLimit: 2 }) : null,
    ui.space(0),
  );

// Earlier claims with a check or a cross, or how it works before the first answer.
function earlier(state, room) {
  if (state.recent.length === 0) {
    return VStack(
      { spacing: 0, ...fullWidth },
      ui.header("How it works"),
      HOW.map((step, index) => ui.row(step, { lead: ui.letter(index + 1), height: 40 })),
    );
  }
  const shown = state.recent.slice(0, ui.rowsThatFit(room - 24, 44));
  return VStack(
    { spacing: 0, ...fullWidth },
    ui.header("Earlier claims"),
    shown.map(item =>
      ui.row(item.claim, {
        lead: ui.badge(
          item.right ? "check" : "x",
          item.right ? "You were right" : "You were wrong",
          {
            done: !item.right,
          },
        ),
        value: item.truth ? "Fact" : "Fib",
      }),
    ),
  );
}

function renderSmall(state) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    claimOrVerdict(state, fontSize.title, 4),
    ui.space(8),
    answered(state) ? nextButton("Next") : answerButtons(40, false),
  );
}

function renderMedium(state) {
  return HStack(
    { ...ui.root, spacing: 16 },
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      claimOrVerdict(state, 20, 3),
      ui.space(8),
      answered(state) ? nextButton("Next claim") : answerButtons(40),
    ),
    VStack(
      { spacing: 6, width: 76 },
      scoreRing(state, 64),
      ui.secondary(state.played ? `of ${state.played} right` : "No score yet", fontSize.caption),
    ),
  );
}

function renderLarge(ctx, state) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 16, ...fullWidth },
      ui.hero(
        "Score",
        `${state.right} right`,
        state.played ? `of ${state.played} played` : "First claim",
      ),
      scoreRing(state, 80),
    ),
    ui.gap(16),
    extraLarge
      ? VStack({ height: 150, ...fullWidth }, claimCard(state, false))
      : claimCard(state, true),
    ui.gap(16),
    answered(state) ? nextButton("Next claim") : answerButtons(44),
    extraLarge
      ? [ui.gap(16), earlier(state, ctx.height - 40 - 96 - 150 - 44 - 48), ui.space(0)]
      : null,
  );
}

widget = {
  layout: 2,
  initialState: {
    ...STARTERS[0],
    pick: null,
    starter: 1,
    right: 0,
    played: 0,
    recent: [],
    day: "",
    asked: 0,
  },

  actions: {
    pick(ctx, args) {
      const state = ctx.state;
      if (answered(state) || !["fact", "fib"].includes(args?.value)) return;
      state.pick = args.value;
      state.played += 1;
      if (wasRight(state)) state.right += 1;
      const item = { claim: state.claim, truth: state.truth, right: wasRight(state) };
      state.recent = [item, ...state.recent].slice(0, KEPT);
    },
    async next(ctx) {
      await newClaim(ctx);
    },
  },

  render(ctx) {
    if (ctx.family === "small") return renderSmall(ctx.state);
    if (ctx.family === "medium") return renderMedium(ctx.state);
    return renderLarge(ctx, ctx.state);
  },
};
