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

// Bedtime Story Seed: Claude starts a short bedtime story each day. Next twist adds a line,
// New story starts again.

const FAVORITES = ["a sleepy fox", "lighthouses", "pancakes", "the moon"];
const MAX_LINES = 6; // the story ends softly at this many lines
const ASK_MAX = 20; // asks to Claude a day

const ui = designSystem("purple");

const INSTRUCTIONS =
  "You write gentle bedtime stories for young children: calm, kind, never scary, in plain " +
  "words. Use no real person's name and no private fact. Answer with JSON only.";

// Used when Claude has no answer. Each holds the whole story; Next twist shows one more line.
const BACKUP_STORIES = [
  {
    hero: "Pip the fox",
    place: "a tall lighthouse",
    lines: [
      "Pip the fox lived at the top of a tall lighthouse.",
      "Every night Pip polished the big lamp until it glowed.",
      "One night the lamp blinked out, and the sea went dark.",
      "A small moth tapped on the glass, holding a tiny lantern.",
      "Together they carried the light up and lit the lamp again.",
      "The boats came home safe, and Pip and the moth fell asleep.",
    ],
  },
  {
    hero: "Mo the bear",
    place: "a pancake cafe",
    lines: [
      "Mo the bear ran a tiny cafe that only made pancakes.",
      "Each pancake came out round and golden, like a full moon.",
      "One morning a pancake flipped so high it stuck to the sky.",
      "The birds said it looked just like a second sun.",
      "Mo stacked pancakes into a ladder and climbed up to fetch it.",
      "Everyone shared it for supper, then went to bed warm and full.",
    ],
  },
  {
    hero: "Lumi the owl",
    place: "the quiet moon",
    lines: [
      "Lumi the owl wanted to visit the moon before bedtime.",
      "She packed a scarf, a map and a jar of starlight.",
      "On the way a little cloud asked for a ride home.",
      "Lumi let it sit on her wings, soft as a pillow.",
      "The cloud set her down gently on the silver moon.",
      "She waved at Earth, yawned, and curled up in a crater.",
    ],
  },
];

const todayKey = ctx => new Date(ctx.now).toLocaleDateString("en-CA", { timeZone: ctx.timeZone });
const clip = (value, length) =>
  typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, length) : "";
const isOver = story => story.lines.length >= MAX_LINES;

// Asks Claude and reads the JSON object in its answer, or null.
async function askJson(prompt, maxTokens) {
  try {
    const reply = String(await claude.ask(prompt, { system: INSTRUCTIONS, maxTokens }));
    return JSON.parse(reply.slice(reply.indexOf("{"), reply.lastIndexOf("}") + 1));
  } catch {
    return null;
  }
}

// Counts one ask against today's limit. False once the day's asks are used.
function canAsk(ctx) {
  const state = ctx.state;
  const today = todayKey(ctx);
  if (state.asksDay !== today) {
    state.asksDay = today;
    state.asks = 0;
  }
  if (state.asks >= ASK_MAX) {
    state.note = "Enough asks for today";
    return false;
  }
  state.asks += 1;
  return true;
}

async function askForStory(seen) {
  const avoid = seen.length ? ` Use a new hero, not one of: ${seen.slice(0, 12).join(", ")}.` : "";
  const answer = await askJson(
    `Start a new bedtime story. Bring in one or two of these: ${FAVORITES.join(", ")}.${avoid} ` +
      'Answer as {"hero": "a hero with a name, at most 4 words", "place": "where it happens, ' +
      'at most 4 words", "lines": ["2 sentences that start the story, each at most 70 characters"]}',
    250,
  );
  const lines = (Array.isArray(answer?.lines) ? answer.lines : [])
    .map(line => clip(line, 90))
    .filter(Boolean);
  const hero = clip(answer?.hero, 30);
  const place = clip(answer?.place, 30);
  return hero && place && lines.length >= 2
    ? { hero, place, lines: lines.slice(0, 2), backup: null }
    : null;
}

async function askForLine(story) {
  const last = story.lines.length === MAX_LINES - 1;
  const answer = await askJson(
    `The bedtime story so far, about ${story.hero} in ${story.place}: ${story.lines.join(" ")} ` +
      (last
        ? "Write the last sentence: end the story softly, ready for sleep."
        : "Write the next sentence with a small, gentle twist.") +
      ' At most 70 characters. Answer as {"line": "the sentence"}',
    120,
  );
  return clip(answer?.line, 90) || null;
}

async function startStory(ctx) {
  const state = ctx.state;
  const answer = canAsk(ctx) ? await askForStory(state.seen) : null;
  if (answer) {
    state.story = answer;
    state.note = "";
  } else {
    const backup = state.nextBackup % BACKUP_STORIES.length;
    const { hero, place, lines } = BACKUP_STORIES[backup];
    state.story = { hero, place, lines: lines.slice(0, 2), backup };
    state.nextBackup += 1;
  }
  const hero = state.story.hero;
  state.seen = [hero, ...state.seen.filter(name => name !== hero)].slice(0, 20);
}

// Parts

const lineRow = (story, index, { height, size }) =>
  HStack(
    { spacing: 12, align: "top", height, ...fullWidth },
    ui.letter(index + 1, { done: index < story.lines.length - 1 }),
    ui.text(story.lines[index], size, "regular", { lineLimit: 3, minScale: 0.8, ...fullWidth }),
  );

const progress = story =>
  HStack(
    { spacing: 10, ...fullWidth },
    ui.bar(story.lines.length / MAX_LINES),
    ui.tertiary(`${story.lines.length} of ${MAX_LINES}`, fontSize.caption, plain),
  );

const heroName = (story, size) =>
  ui.text(story.hero, size, "bold", {
    color: ui.accent.text,
    accentable: true,
    minScale: 0.7,
    ...fullWidth,
  });

const favorites = () =>
  VStack(
    { align: "leading", spacing: 6, ...fullWidth },
    ui.secondary("Made with", fontSize.body, fullWidth),
    HStack(
      { spacing: 6, ...fullWidth },
      FAVORITES.slice(0, 3).map(thing => ui.chip(thing, { minScale: 0.8 })),
    ),
  );

const controls = state =>
  HStack(
    { spacing: 8, ...fullWidth },
    ui.quietButton("fresh", { icon: "book-open", title: "New story" }),
    ui.space(4),
    state.note ? ui.tertiary(state.note, fontSize.caption, { minScale: 0.8 }) : null,
    isOver(state.story)
      ? ui.text("The end", fontSize.body, "semibold", { color: ui.accent.text })
      : ui.primaryButton("twist", { icon: "sparkle", title: "Next twist", label: "Next twist" }),
  );

// Small: the hero, then one line a page. A tap opens the widget in Claude.
function renderSmall(ctx) {
  const story = ctx.state.story;
  return VStack(
    { ...ui.root, spacing: 0 },
    heroName(story, fontSize.body),
    ui.gap(4),
    List(
      { id: "lines", spacing: 0 },
      story.lines.map(line =>
        ui.text(line, fontSize.body, "regular", {
          lineLimit: 4,
          minScale: 0.8,
          height: ctx.height - 64,
          ...fullWidth,
          frameAlign: "topLeading",
        }),
      ),
    ),
  );
}

// Medium: one line a page, with one round button for the next step.
function renderMedium(ctx) {
  const story = ctx.state.story;
  const over = isOver(story);
  return VStack(
    { ...ui.root, spacing: 0 },
    ui.header(story.hero, {
      icon: "moon-stars",
      trailing: over
        ? ui.iconButton("fresh", { icon: "book-open", label: "New story" })
        : ui.iconButton("twist", { icon: "sparkle", label: "Next twist" }),
    }),
    ui.gap(6),
    List(
      { id: "lines", spacing: 0 },
      story.lines.map((_, index) => lineRow(story, index, { height: ctx.height - 96, size: 20 })),
    ),
    ui.gap(6),
    progress(story),
  );
}

// Large: the hero and place, then as many of the newest lines as fit.
function renderLarge(ctx) {
  const story = ctx.state.story;
  const extraLarge = ctx.family === "extraLarge";
  const rowHeight = extraLarge ? 62 : 46;
  const room = ctx.height - 40 - (extraLarge ? 86 + 70 : 80) - 24 - 8 - 56;
  const shown = ui.rowsThatFit(room, rowHeight, story.lines.length);
  const first = story.lines.length - shown;
  return VStack(
    { ...ui.root, spacing: 0 },
    ui.secondary("Tonight's story", fontSize.body, fullWidth),
    heroName(story, extraLarge ? fontSize.hero : fontSize.number),
    ui.text(`in ${story.place}`, fontSize.body, "semibold", { minScale: 0.8, ...fullWidth }),
    ui.gap(12),
    progress(story),
    ui.gap(12),
    story.lines.slice(first).map((_, offset) =>
      lineRow(story, first + offset, {
        height: rowHeight,
        size: extraLarge ? fontSize.title : fontSize.body,
      }),
    ),
    ui.space(8),
    extraLarge ? [favorites(), ui.gap(16)] : null,
    controls(ctx.state),
  );
}

widget = {
  layout: 2,
  initialState: { story: null, day: "", asksDay: "", asks: 0, note: "", seen: [], nextBackup: 0 },
  refreshMinutes: 180,

  // A new story once a day.
  async load(ctx) {
    const state = ctx.state;
    const today = todayKey(ctx);
    if (state.day === today && state.story) return;
    state.day = today;
    state.note = "";
    await startStory(ctx);
  },

  actions: {
    async twist(ctx) {
      const state = ctx.state;
      const story = state.story;
      if (!story || isOver(story)) return;
      if (story.backup !== null) {
        story.lines.push(BACKUP_STORIES[story.backup].lines[story.lines.length]);
        state.note = "";
        return;
      }
      if (!canAsk(ctx)) return;
      const line = await askForLine(story);
      if (!line) {
        state.note = "No answer, try later";
        return;
      }
      story.lines.push(line);
      state.note = "";
    },
    async fresh(ctx) {
      await startStory(ctx);
    },
  },

  render(ctx) {
    if (!ctx.state.story) {
      return VStack(
        ui.root,
        ui.empty("moon-stars", "Writing tonight's story", `With ${FAVORITES[0]}`),
      );
    }
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") return renderMedium(ctx);
    return renderLarge(ctx);
  },
};
