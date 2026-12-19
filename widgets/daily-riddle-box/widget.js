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

// Daily Riddle Box: Claude writes one fresh riddle each day. Show answer reveals it, then Got it
// or Missed keeps your score.

const HARDER_ON_WEEKENDS = true; // ask for a harder riddle on Saturday and Sunday

const ui = designSystem("purple");
const ASKS_A_DAY = 2;
const SYSTEM =
  "You write one riddle a day for a phone widget. Family friendly, in plain English, with one clear answer. " +
  "No politics, religion, living people or anything private. Reply with exactly two lines and nothing else:\n" +
  "RIDDLE: the riddle in at most 10 short words\nANSWER: the answer in at most 4 words";

// Built-in riddles for the first day and for days Claude can't answer.
const STARTERS = [
  { question: "What has keys but opens no locks?", answer: "A piano" },
  { question: "The more you take, the more you leave behind.", answer: "Footsteps" },
  { question: "What gets wetter the more it dries?", answer: "A towel" },
  { question: "What has a neck but no head?", answer: "A bottle" },
  { question: "What can you catch but never throw?", answer: "A cold" },
  { question: "What has many teeth but never bites?", answer: "A comb" },
  { question: "What goes up but never comes down?", answer: "Your age" },
];
const HOW_IT_WORKS = [
  "Claude writes a riddle each day",
  "Show the answer once you guess",
  "Got it or Missed keeps score",
];

const dayOf = ctx => new Intl.DateTimeFormat("en-CA", { timeZone: ctx.timeZone }).format(ctx.now);
const isWeekend = ctx =>
  ["Sat", "Sun"].includes(
    new Intl.DateTimeFormat("en-US", { timeZone: ctx.timeZone, weekday: "short" }).format(ctx.now),
  );

function riddleFrom(reply) {
  const question = /RIDDLE:\s*(.+)/i.exec(reply ?? "")?.[1]?.trim();
  const answer = /ANSWER:\s*(.+)/i.exec(reply ?? "")?.[1]?.trim();
  if (!question || !answer) return null;
  return { question: question.slice(0, 140), answer: answer.replace(/\.$/, "").slice(0, 40) };
}

const score = state => (state.played ? `${state.solved} of ${state.played}` : "0");
const verdictWords = state =>
  state.verdict === null ? "Answer" : state.verdict === "got" ? "You got it" : "Missed this one";

function statusLine(state) {
  if (state.hard) return "Weekend: a harder riddle";
  if (!state.played) return "First riddle today";
  return `${Math.round((100 * state.solved) / state.played)}% right`;
}

const scoreRing = (state, diameter) =>
  ui.ring(
    diameter,
    state.played ? state.solved / state.played : 0,
    ui.icon("lightbulb", diameter > 70 ? 28 : 20, `Riddles solved, ${score(state)}`),
  );

// The buttons for where you are: Show answer, then Got it and Missed, then the score and Undo.
function controls(state, compact) {
  if (!state.shown) {
    return ui.primaryButton("show", {
      icon: "eye",
      title: compact ? "Answer" : "Show answer",
      label: "Show answer",
    });
  }
  if (state.verdict === null) {
    return HStack(
      { spacing: 8, ...fullWidth },
      ui.primaryButton("got", { icon: "check", title: "Got it", label: "Got it" }),
      compact
        ? ui.iconButton("missed", { icon: "x", label: "Missed" })
        : ui.quietButton("missed", { icon: "x", title: "Missed", label: "Missed" }),
    );
  }
  return HStack(
    { spacing: 8, ...fullWidth },
    ui.secondary(compact ? "New one tomorrow" : "A new riddle comes tomorrow", fontSize.caption, {
      lineLimit: 2,
      ...fullWidth,
    }),
    ui.iconButton("undo", { icon: "arrow-bend-up-left", label: "Undo" }),
  );
}

const answerText = (state, size) =>
  ui.text(state.answer, size, "bold", {
    color: ui.accent.text,
    lineLimit: 2,
    minScale: 0.7,
    ...fullWidth,
  });

// The riddle on a panel, the answer under it once shown.
const card = state =>
  ui.panel(
    { spacing: 12, maxHeight: "infinity", frameAlign: "topLeading" },
    ui.text(state.question, 20, "semibold", { lineLimit: 3, minScale: 0.8, ...fullWidth }),
    ui.space(),
    HStack(
      { spacing: 6, ...fullWidth },
      ui.secondary(`${verdictWords(state)}:`, fontSize.title, plain),
      state.shown
        ? answerText(state, fontSize.title)
        : ui.tertiary("hidden", fontSize.title, fullWidth),
    ),
  );

function earlier(state) {
  const rows = state.recent.filter(item => item.day !== state.day);
  if (rows.length === 0) {
    return VStack(
      { align: "leading", spacing: 0, ...stretch, frameAlign: "topLeading" },
      ui.text("How it works", fontSize.title, "semibold", { height: 32, ...fullWidth }),
      HOW_IT_WORKS.map((line, index) => ui.row(line, { lead: ui.letter(index + 1) })),
    );
  }
  return List(
    { id: "earlier", spacing: 0 },
    Header({ height: 28 }, ui.header("Earlier riddles")),
    rows.map(item =>
      ui.row(item.question, {
        lead: ui.badge(item.solved ? "check" : "x", item.solved ? "Solved" : "Missed", {
          done: !item.solved,
        }),
        detail: item.answer,
        height: 52,
      }),
    ),
  );
}

function renderSmall(state) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    state.shown
      ? [
          ui.secondary(verdictWords(state), fontSize.caption),
          answerText(state, fontSize.title),
          ui.tertiary(state.played ? `Solved ${score(state)}` : "No score yet"),
        ]
      : ui.text(state.question, fontSize.body, "bold", {
          lineLimit: 4,
          minScale: 0.85,
          ...fullWidth,
        }),
    ui.space(8),
    controls(state, true),
  );
}

function renderMedium(state) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    state.shown
      ? [ui.secondary(verdictWords(state)), ui.gap(4), answerText(state, fontSize.number)]
      : ui.text(state.question, 20, "bold", { lineLimit: 3, minScale: 0.8, ...fullWidth }),
    ui.space(4),
    HStack(
      { spacing: 8, ...fullWidth },
      controls(state, false),
      state.verdict === null ? ui.chip(state.played ? `Solved ${score(state)}` : "0 solved") : null,
    ),
  );
}

function renderLarge(ctx, state) {
  const top = HStack(
    { spacing: 16 },
    ui.hero("Riddles solved", score(state), statusLine(state)),
    scoreRing(state, 88),
  );
  if (ctx.family !== "extraLarge") {
    return VStack(
      { ...ui.root, spacing: 0 },
      top,
      ui.gap(16),
      card(state),
      ui.gap(16),
      controls(state, false),
    );
  }
  return VStack(
    { ...ui.root, spacing: 0 },
    top,
    ui.gap(16),
    VStack({ spacing: 0, height: 150, ...fullWidth }, card(state)),
    ui.gap(16),
    controls(state, false),
    ui.gap(16),
    earlier(state),
  );
}

// Got it or Missed: counts today's riddle once and keeps it in the list of earlier ones.
function settle(state, verdict) {
  if (!state.shown || state.verdict !== null) return;
  state.verdict = verdict;
  state.played += 1;
  if (verdict === "got") state.solved += 1;
  const item = {
    day: state.day,
    question: state.question,
    answer: state.answer,
    solved: verdict === "got",
  };
  state.recent = [item, ...state.recent].slice(0, 12);
}

widget = {
  layout: 2,
  initialState: {
    day: "",
    question: STARTERS[0].question,
    answer: STARTERS[0].answer,
    source: "starter",
    hard: false,
    shown: false,
    verdict: null,
    solved: 0,
    played: 0,
    recent: [],
    asks: 0,
    nextStarter: 1,
  },
  refreshMinutes: 60,

  // A new riddle once a day: Claude is asked at most twice, else a built-in one stands in.
  async load(ctx) {
    const state = ctx.state;
    const today = dayOf(ctx);
    if (state.day !== today) {
      Object.assign(state, { day: today, asks: 0, source: "", shown: false, verdict: null });
      state.hard = HARDER_ON_WEEKENDS && isWeekend(ctx);
    }
    if (state.source === "claude" || state.shown) return;
    if (state.source === "starter" && state.asks >= ASKS_A_DAY) return;

    let riddle = null;
    if (state.asks < ASKS_A_DAY) {
      state.asks += 1;
      const avoid = state.recent.map(item => item.answer).join(", ") || "none yet";
      const level = state.hard ? "a hard one" : "an easy to medium one";
      try {
        riddle = riddleFrom(
          await claude.ask(
            `Write today's riddle, ${level}. Its answer is none of these: ${avoid}`,
            {
              system: SYSTEM,
              maxTokens: 120,
            },
          ),
        );
      } catch {
        riddle = null;
      }
    }
    if (riddle) {
      Object.assign(state, riddle, { source: "claude" });
    } else if (state.source !== "starter") {
      Object.assign(state, STARTERS[state.nextStarter % STARTERS.length], { source: "starter" });
      state.nextStarter += 1;
    }
  },

  actions: {
    show(ctx) {
      ctx.state.shown = true;
    },
    got(ctx) {
      settle(ctx.state, "got");
    },
    missed(ctx) {
      settle(ctx.state, "missed");
    },
    undo(ctx) {
      const state = ctx.state;
      if (state.verdict === null) return;
      state.played -= 1;
      if (state.verdict === "got") state.solved -= 1;
      state.verdict = null;
      state.recent = state.recent.slice(1);
    },
  },

  render(ctx) {
    if (ctx.family === "small") return renderSmall(ctx.state);
    if (ctx.family === "medium") return renderMedium(ctx.state);
    return renderLarge(ctx, ctx.state);
  },
};
