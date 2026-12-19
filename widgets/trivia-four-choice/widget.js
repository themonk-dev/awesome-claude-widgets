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

// Trivia Four Choice: one question, four answers and a running score.

const CATEGORY = 0; // 0 for any, or an Open Trivia DB category: 9 general, 17 science, 22 geography, 23 history
const API = `https://opentdb.com/api.php?amount=20&type=multiple&encode=url3986${CATEGORY ? `&category=${CATEGORY}` : ""}`;
const MAX_QUESTION = 60; // characters, so questions fit the small sizes
const MAX_ANSWER = 18;
// Built-in questions for the first day and for when the network is down.
const STARTERS = [
  {
    question: "What is the capital city of Australia?",
    options: ["Sydney", "Canberra", "Melbourne", "Perth"],
    answer: "Canberra",
    category: "Geography",
    level: "easy",
    builtIn: true,
  },
  {
    question: "How many sides does a hexagon have?",
    options: ["5", "8", "6", "7"],
    answer: "6",
    category: "Mathematics",
    level: "easy",
    builtIn: true,
  },
  {
    question: "Which gas do plants take in to make food?",
    options: ["Oxygen", "Nitrogen", "Helium", "Carbon dioxide"],
    answer: "Carbon dioxide",
    category: "Science",
    level: "easy",
    builtIn: true,
  },
];
const LETTERS = ["A", "B", "C", "D"];
const HOW_IT_WORKS = [
  ["hand-pointing", "Tap an answer", "One of the four is right"],
  ["check", "See the real answer", "Right or not"],
  ["arrow-right", "Tap Next", "A new question each time"],
];

const ui = designSystem("purple");
const WELL = { color: palette.label, opacity: 0.06 };

function decode(value) {
  try {
    return decodeURIComponent(String(value ?? ""));
  } catch {
    return String(value ?? "");
  }
}

// A seeded shuffle, so a load always deals the same order for the same seed.
function shuffled(state, list) {
  const out = [...list];
  for (let last = out.length - 1; last > 0; last -= 1) {
    state.seed = (state.seed * 16807) % 2147483647;
    const swap = Math.floor((state.seed / 2147483647) * (last + 1));
    [out[last], out[swap]] = [out[swap], out[last]];
  }
  return out;
}

const picked = state => state.pick !== null;
const gotIt = state => picked(state) && state.current.options[state.pick] === state.current.answer;
const scoreLine = state => `${state.right} of ${state.played} right`;
const capitalised = word => word.charAt(0).toUpperCase() + word.slice(1);

// After a pick, the real answer is tinted and a wrong pick goes grey.
const tint = (state, index) =>
  picked(state) && state.current.options[index] === state.current.answer
    ? { color: ui.accent.fill, opacity: 0.22 }
    : WELL;

function answerKey(state, index, height) {
  const word = state.current.options[index];
  const dim = picked(state) && state.pick === index && word !== state.current.answer;
  const face = ui.text(word, fontSize.caption, "semibold", {
    color: dim ? palette.tertiaryLabel : palette.label,
    lineLimit: 2,
    minScale: 0.6,
    textAlign: "center",
    height,
    maxWidth: "infinity",
    padding: { horizontal: 6 },
    background: tint(state, index),
    cornerRadius: 12,
  });
  return picked(state) ? face : Button({ action: "pick", args: { index } }, face);
}

// A lettered tile; after a pick its letter turns into a check or a cross.
function answerTile(state, index) {
  const word = state.current.options[index];
  const real = word === state.current.answer;
  let lead = ui.letter(LETTERS[index], { done: picked(state) });
  if (picked(state) && real) lead = ui.badge("check", "Right answer");
  else if (picked(state) && state.pick === index) lead = ui.badge("x", "Your pick", { done: true });
  const face = HStack(
    {
      spacing: 8,
      height: 52,
      maxWidth: "infinity",
      padding: { horizontal: 10 },
      background: tint(state, index),
      cornerRadius: 12,
    },
    lead,
    ui.text(word, fontSize.body, "semibold", {
      color: picked(state) && !real ? palette.tertiaryLabel : palette.label,
      lineLimit: 2,
      minScale: 0.75,
      ...fullWidth,
    }),
  );
  return picked(state) ? face : Button({ action: "pick", args: { index } }, face);
}

const twoByTwo = (cell, spacing = 8) =>
  VStack(
    { spacing, ...fullWidth },
    [0, 2].map(first => HStack({ spacing, ...fullWidth }, cell(first), cell(first + 1))),
  );

const questionText = (state, size, lines, minScale = 0.8) =>
  ui.text(state.current.question, size, "semibold", { lineLimit: lines, minScale, ...fullWidth });

function result(state, size = fontSize.body) {
  const right = gotIt(state);
  return VStack(
    { align: "leading", spacing: 2, ...fullWidth },
    HStack(
      { spacing: 6 },
      Icon(right ? "check-circle" : "x-circle", {
        font: fontSize.title,
        style: "fill",
        color: right ? ui.accent.text : palette.tertiaryLabel,
        label: right ? "Right" : "Not quite",
      }),
      ui.text(right ? "Right" : "Not quite", size, "bold", {
        color: right ? ui.accent.text : palette.label,
      }),
    ),
    ui.secondary(state.current.answer, fontSize.caption, { minScale: 0.7 }),
  );
}

const scoreRing = (state, diameter) =>
  ui.ring(
    diameter,
    state.played ? state.right / state.played : 0,
    ui.text(state.right, fontSize.caption, "bold", { label: scoreLine(state) }),
  );

// Skip before a pick, Next after it: the same button in the same corner.
const nextButton = state =>
  ui.iconButton("next", { icon: "arrow-right", label: picked(state) ? "Next" : "Skip" });

const levelAndCategory = state =>
  HStack(
    { spacing: 8, ...fullWidth },
    ui.chip(capitalised(state.current.level), { label: `Level ${state.current.level}` }),
    ui.secondary(state.current.category, fontSize.body, fullWidth),
  );

const footer = state =>
  HStack(
    { spacing: 12, ...fullWidth },
    picked(state) ? result(state) : levelAndCategory(state),
    nextButton(state),
  );

// Earlier questions and how each went; before the first, how it works.
function earlier(state, room) {
  const list = picked(state) ? state.recent.slice(1) : state.recent;
  const count = Math.max(1, ui.rowsThatFit(room - 24, 48));
  if (list.length === 0) {
    return VStack(
      { spacing: 0, ...fullWidth },
      ui.header("How it works"),
      HOW_IT_WORKS.slice(0, count).map(([icon, title, detail]) =>
        ui.row(title, { lead: ui.badge(icon, title), detail, height: 48 }),
      ),
    );
  }
  return VStack(
    { spacing: 0, ...fullWidth },
    ui.header("Earlier questions"),
    list.slice(0, count).map(item =>
      ui.row(item.question, {
        height: 48,
        lead: ui.badge(item.right ? "check" : "x", item.right ? "Right" : "Wrong", {
          done: !item.right,
        }),
        detail: item.answer,
      }),
    ),
  );
}

function renderSmall(state) {
  if (picked(state)) {
    return VStack(
      { ...ui.root, align: "leading", spacing: 0 },
      result(state, fontSize.title),
      ui.space(6),
      HStack(
        { spacing: 6, ...fullWidth },
        ui.tertiary(scoreLine(state), fontSize.caption, fullWidth),
        nextButton(state),
      ),
    );
  }
  if (state.face === "answers") {
    return VStack(
      { ...ui.root, spacing: 0 },
      twoByTwo(index => answerKey(state, index, 54), 4),
      ui.space(),
    );
  }
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    questionText(state, fontSize.title, 4, 0.65),
    ui.space(6),
    HStack(
      { spacing: 6, ...fullWidth },
      ui.primaryButton("showAnswers", {
        icon: "list",
        title: "Answers",
        label: "Show the answers",
      }),
      nextButton(state),
    ),
  );
}

function renderMedium(state) {
  return HStack(
    { ...ui.root, spacing: 12, align: "top" },
    VStack(
      { align: "leading", spacing: 0, width: 130, maxHeight: "infinity" },
      picked(state)
        ? [
            result(state, fontSize.title),
            ui.space(6),
            ui.primaryButton("next", { icon: "arrow-right", title: "Next", label: "Next" }),
          ]
        : [
            questionText(state, 20, 3, 0.55),
            ui.space(6),
            HStack({ spacing: 8 }, scoreRing(state, 28), ui.tertiary(scoreLine(state))),
          ],
    ),
    twoByTwo(index => answerKey(state, index, 53), 6),
  );
}

// Open Trivia DB questions are shared under CC BY-SA 4.0, so they carry a credit.
const credit = state =>
  state.current.builtIn
    ? null
    : [
        ui.gap(6),
        ui.tertiary("Question from Open Trivia DB, CC BY-SA 4.0", fontSize.caption, {
          minScale: 0.8,
          ...fullWidth,
        }),
      ];

function renderLarge(ctx) {
  const { state } = ctx;
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 12, ...fullWidth },
      VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        ui.secondary("Score"),
        ui.text(scoreLine(state), fontSize.title, "semibold"),
      ),
      scoreRing(state, 40),
    ),
    ui.gap(10),
    questionText(state, 20, 3),
    ui.space(10),
    twoByTwo(index => answerTile(state, index)),
    extraLarge ? [ui.gap(16), earlier(state, ctx.height - 382)] : null,
    ui.gap(10),
    footer(state),
    credit(state),
  );
}

widget = {
  layout: 2,
  initialState: {
    current: STARTERS[0],
    queue: [],
    pick: null,
    right: 0,
    played: 0,
    recent: [],
    starter: 0,
    seed: 7919,
    face: "question",
  },
  refreshMinutes: 360,

  // Tops up the queue from the Open Trivia Database once it runs low.
  async load(ctx) {
    const { state } = ctx;
    if (state.queue.length >= 3) return;
    const reply = await fetch(API);
    if (!reply.ok) throw new Error(`Open Trivia DB answered ${reply.status}`);
    const body = await reply.json();
    if (body?.response_code !== 0 || !Array.isArray(body.results)) {
      throw new Error(`Open Trivia DB answered code ${body?.response_code}`);
    }
    state.seed = ((state.seed + ctx.now) % 2147483646) + 1;
    const seen = new Set([
      state.current.question,
      ...state.recent.map(item => item.question),
      ...state.queue.map(item => item.question),
    ]);
    const fresh = body.results
      .map(item => ({
        question: decode(item.question),
        answer: decode(item.correct_answer),
        wrong: (item.incorrect_answers ?? []).map(decode),
        category: decode(item.category).split(": ").pop(),
        level: decode(item.difficulty) || "easy",
      }))
      .filter(
        item =>
          item.wrong.length === 3 &&
          item.question.length <= MAX_QUESTION &&
          [item.answer, ...item.wrong].every(
            word => word.length > 0 && word.length <= MAX_ANSWER,
          ) &&
          !seen.has(item.question),
      )
      .map(({ question, answer, wrong, category, level }) => ({
        question,
        answer,
        options: shuffled(state, [answer, ...wrong]),
        category,
        level,
      }));
    if (state.current.builtIn && !picked(state) && fresh.length > 0) state.current = fresh.shift();
    state.queue = [...state.queue, ...fresh].slice(0, 20);
  },

  actions: {
    pick(ctx, args) {
      const { state } = ctx;
      const index = args?.index;
      if (picked(state) || !Number.isInteger(index) || index < 0 || index > 3) return;
      state.pick = index;
      state.played += 1;
      const right = state.current.options[index] === state.current.answer;
      if (right) state.right += 1;
      state.recent = [
        { question: state.current.question, answer: state.current.answer, right },
        ...state.recent,
      ].slice(0, 8);
    },
    showAnswers(ctx) {
      ctx.state.face = "answers";
    },
    async next(ctx) {
      const { state } = ctx;
      if (state.queue.length === 0) {
        try {
          await widget.load(ctx);
        } catch {
          // Offline: fall back to the built-in questions.
        }
      }
      if (state.queue.length > 0) {
        state.current = state.queue.shift();
      } else {
        state.starter = (state.starter + 1) % STARTERS.length;
        state.current = STARTERS[state.starter];
      }
      state.pick = null;
      state.face = "question";
    },
  },

  render(ctx) {
    if (ctx.family === "small") return renderSmall(ctx.state);
    if (ctx.family === "medium") return renderMedium(ctx.state);
    return renderLarge(ctx);
  },
};
