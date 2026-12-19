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

// ELI5 Daily Concept: one idea a day from your field, in three plain sentences.

const FIELD = "astronomy"; // try "cooking", "economics" or "the human body"
const ASK_MAX = 8; // Simpler and Deeper taps a day that ask Claude

const ui = designSystem("yellow");

const LEVELS = ["Like I'm 5", "Like I'm 12", "Like an adult"];
const HOW = [
  "for a 5 year old, with everyday words",
  "for a 12 year old",
  "for an adult, with the proper terms",
];

const INSTRUCTIONS =
  `You explain one idea from ${FIELD} to a curious reader. Keep it true, plain and friendly ` +
  'for all ages. Answer with JSON only: {"concept": "its name, at most 4 words", ' +
  '"sentences": ["exactly 3 sentences, each at most 70 characters"]}';

// Used when Claude has no answer: each idea with its three sentences at every level.
const BACKUP_IDEAS = [
  {
    name: "Black holes",
    levels: [
      [
        "A black hole is a spot in space that pulls very hard.",
        "It pulls so hard that even light can't get out.",
        "That is why it looks black.",
      ],
      [
        "A black hole forms when a huge star squeezes itself very small.",
        "Its gravity is so strong that light can't escape it.",
        "Its edge is called the event horizon.",
      ],
      [
        "A black hole is mass packed so densely that escape speed tops light.",
        "Its event horizon is the boundary past which nothing returns.",
        "We find them by their pull on nearby stars and gas.",
      ],
    ],
  },
  {
    name: "Moon phases",
    levels: [
      [
        "The Moon doesn't make its own light.",
        "The Sun lights up one half of it.",
        "As it goes around us we see more or less of that half.",
      ],
      [
        "The Moon takes about a month to circle Earth.",
        "We see different amounts of its sunlit side as it moves.",
        "That is why it goes from crescent to full and back.",
      ],
      [
        "Phases come from the angle between Sun, Earth and Moon.",
        "A full cycle, new Moon to new Moon, lasts about 29.5 days.",
        "Earth's shadow plays no part, except in an eclipse.",
      ],
    ],
  },
  {
    name: "Seasons",
    levels: [
      [
        "Earth leans a little to one side.",
        "When your half leans to the Sun, it's summer.",
        "When it leans away, it's winter.",
      ],
      [
        "Earth's axis is tilted about 23 degrees.",
        "Through the year each half gets more or less direct sunlight.",
        "More direct light and longer days make summer.",
      ],
      [
        "Seasons come from axial tilt, not our distance from the Sun.",
        "Tilt changes the Sun's angle and the length of daylight.",
        "The two hemispheres have opposite seasons.",
      ],
    ],
  },
];

const todayKey = ctx => new Date(ctx.now).toLocaleDateString("en-CA", { timeZone: ctx.timeZone });
const clip = (value, length) => (typeof value === "string" ? value.trim().slice(0, length) : "");

async function askClaude(prompt) {
  try {
    const reply = String(await claude.ask(prompt, { system: INSTRUCTIONS, maxTokens: 300 }));
    const json = JSON.parse(reply.slice(reply.indexOf("{"), reply.lastIndexOf("}") + 1));
    const sentences = (Array.isArray(json.sentences) ? json.sentences : [])
      .map(line => clip(line, 110))
      .filter(Boolean);
    const name = clip(json.concept, 40);
    return name && sentences.length >= 3 ? { name, sentences: sentences.slice(0, 3) } : null;
  } catch {
    return null;
  }
}

// The idea holds the sentences kept for each level; a backup idea has all three already.
function sentencesNow(state) {
  const idea = state.idea;
  if (!idea) return null;
  if (idea.backup !== null) return BACKUP_IDEAS[idea.backup].levels[state.level];
  return idea.levels[state.level] ?? null;
}

// Move to a level, asking Claude once for it unless an answer is kept.
async function goTo(ctx, level) {
  const state = ctx.state;
  const idea = state.idea;
  if (!idea || level < 0 || level >= LEVELS.length) return;
  if (idea.backup !== null || idea.levels[level]) {
    state.level = level;
    state.note = "";
    return;
  }
  const today = todayKey(ctx);
  if (state.asksDay !== today) {
    state.asksDay = today;
    state.asks = 0;
  }
  if (state.asks >= ASK_MAX) {
    state.note = "Enough asks for today";
    return;
  }
  state.asks += 1;
  const answer = await askClaude(`Explain ${idea.name} ${HOW[level]}.`);
  if (!answer) {
    state.note = "No answer, try later";
    return;
  }
  idea.levels[level] = answer.sentences;
  state.level = level;
  state.note = "";
}

// Three capsules, filled up to the level shown.
const levelBars = level =>
  HStack(
    { spacing: 4, ...fullWidth },
    LEVELS.map((_, index) =>
      Capsule({
        fill: index <= level ? ui.accent.fill : ui.track,
        height: 6,
        maxWidth: "infinity",
        accentable: index <= level,
      }),
    ),
  );

const levelLine = level =>
  HStack(
    { spacing: 12, ...fullWidth },
    ui.text(LEVELS[level], fontSize.body, "semibold", { color: ui.accent.text, fixedSize: true }),
    levelBars(level),
  );

const numbered = (lines, height, size) =>
  lines.map((line, index) =>
    HStack(
      { spacing: 12, align: "top", height, ...fullWidth },
      ui.letter(index + 1),
      ui.text(line, size, "regular", { lineLimit: 3, minScale: 0.8, ...fullWidth }),
    ),
  );

const conceptName = (idea, size) =>
  ui.text(idea.name, size, "bold", {
    color: ui.accent.text,
    accentable: true,
    lineLimit: 2,
    minScale: 0.7,
    ...fullWidth,
  });

function controls(state) {
  const level = state.level;
  return HStack(
    { spacing: 8, ...fullWidth },
    ui.iconButton("simpler", { icon: "minus", label: "Simpler", enabled: level > 0 }),
    ui.space(4),
    state.note ? ui.secondary(state.note, fontSize.caption, { minScale: 0.8 }) : null,
    ui.space(4),
    level < LEVELS.length - 1
      ? ui.quietButton("deeper", { icon: "plus", title: "Deeper" })
      : ui.tertiary("Deepest level"),
  );
}

function renderSmall(state) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.icon("lightbulb", fontSize.title, "Idea of the day"),
    ui.space(8),
    ui.secondary(`Today in ${FIELD}`, fontSize.caption, fullWidth),
    ui.gap(2),
    conceptName(state.idea, 20),
    ui.gap(8),
    ui.text(LEVELS[state.level], fontSize.caption, "semibold", fullWidth),
    ui.gap(6),
    levelBars(state.level),
  );
}

// Medium shows one sentence a page, with the level and the buttons at the top.
function renderMedium(ctx, lines) {
  const state = ctx.state;
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.header(state.idea.name, { icon: "lightbulb" }),
      ui.iconButton("simpler", { icon: "minus", label: "Simpler", enabled: state.level > 0 }),
      ui.iconButton("deeper", {
        icon: "plus",
        label: "Deeper",
        enabled: state.level < LEVELS.length - 1,
      }),
    ),
    ui.gap(6),
    List({ id: "lines", spacing: 0 }, numbered(lines, ctx.height - 86, fontSize.title)),
  );
}

function renderLarge(ctx, lines) {
  const state = ctx.state;
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, spacing: 0 },
    ui.secondary(`Today in ${FIELD}`, fontSize.body, fullWidth),
    conceptName(state.idea, extraLarge ? fontSize.hero : fontSize.number),
    ui.gap(12),
    levelLine(state.level),
    ui.gap(16),
    numbered(lines, extraLarge ? 76 : 52, extraLarge ? 20 : fontSize.body),
    ui.space(12),
    controls(state),
  );
}

widget = {
  layout: 2,
  initialState: { idea: null, level: 0, day: "", asksDay: "", asks: 0, note: "", seen: [] },
  refreshMinutes: 60,

  // One ask a day, at the level picked last.
  async load(ctx) {
    const state = ctx.state;
    const today = todayKey(ctx);
    if (state.day === today && state.idea) return;
    state.day = today;
    state.note = "";
    const avoid =
      state.seen.length > 0 ? ` Not one of: ${state.seen.slice(0, 20).join(", ")}.` : "";
    const answer = await askClaude(
      `Pick one idea from ${FIELD}.${avoid} Explain it ${HOW[state.level]}.`,
    );
    const backup = state.seen.length % BACKUP_IDEAS.length;
    state.idea = answer
      ? { name: answer.name, backup: null, levels: { [state.level]: answer.sentences } }
      : { name: BACKUP_IDEAS[backup].name, backup, levels: {} };
    state.seen = [state.idea.name, ...state.seen.filter(name => name !== state.idea.name)].slice(
      0,
      30,
    );
  },

  actions: {
    async simpler(ctx) {
      await goTo(ctx, ctx.state.level - 1);
    },
    async deeper(ctx) {
      await goTo(ctx, ctx.state.level + 1);
    },
  },

  render(ctx) {
    const lines = sentencesNow(ctx.state);
    if (!lines) {
      return VStack(ui.root, ui.empty("lightbulb", "Finding today's idea", `From ${FIELD}`));
    }
    if (ctx.family === "small") return renderSmall(ctx.state);
    if (ctx.family === "medium") return renderMedium(ctx, lines);
    return renderLarge(ctx, lines);
  },

  lockScreen: {
    circular: ctx =>
      VStack(
        { spacing: 0 },
        Icon("lightbulb", { font: 17, label: "Idea of the day" }),
        Text(ctx.state.idea?.name ?? FIELD, {
          font: 13,
          weight: "semibold",
          lineLimit: 2,
          minScale: 0.5,
          textAlign: "center",
        }),
      ),
    rectangular: ctx =>
      VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text("Idea of the day", { font: 13, lineLimit: 1 }),
        Text(ctx.state.idea?.name ?? FIELD, {
          font: 15,
          weight: "semibold",
          lineLimit: 2,
          minScale: 0.7,
        }),
      ),
    inline: ctx => Text(`ELI5: ${ctx.state.idea?.name ?? FIELD}`),
  },
};
