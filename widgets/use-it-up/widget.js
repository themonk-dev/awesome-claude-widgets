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

// Use It Up: a dinner idea from the staples you usually have in, written by Claude. Another
// idea shows the next one, and a tap on the dish looks it up on the web.

// What you usually have in, in lower case: up to 8, each 12 letters or fewer.
const STAPLES = ["rice", "eggs", "onions", "tomatoes", "pasta", "cheddar", "frozen peas", "garlic"];
const ASKS_A_DAY = 6; // after that, the built-in ideas below

const ui = designSystem("orange");
const staples = STAPLES.slice(0, 8);

const INSTRUCTIONS =
  "You suggest simple home dinners for one evening that use mostly the staples listed, plus at " +
  "most 2 common fresh extras. Give no diet or health advice. Reply with JSON only: " +
  '{"ideas": [{"dish": "at most 4 words", "how": "one sentence, at most 80 characters", ' +
  '"uses": ["staples it uses, spelled as listed"], "minutes": 30}]} with 3 different ideas.';

// Used when Claude has no answer or the day's asks are used up.
const SPARE_IDEAS = [
  {
    dish: "Egg fried rice",
    how: "Fry onion and garlic, add cold rice and peas, then stir in beaten egg.",
    uses: ["rice", "eggs", "onions", "frozen peas", "garlic"],
    minutes: 20,
  },
  {
    dish: "Tomato pasta bake",
    how: "Simmer tomatoes with onion and garlic, toss with pasta, top with cheese and bake.",
    uses: ["pasta", "tomatoes", "onions", "garlic", "cheddar"],
    minutes: 35,
  },
  {
    dish: "Cheese and onion omelette",
    how: "Soften the onion, pour over beaten eggs and add grated cheese to finish.",
    uses: ["eggs", "onions", "cheddar"],
    minutes: 15,
  },
];

const today = ctx => new Intl.DateTimeFormat("en-CA", { timeZone: ctx.timeZone }).format(ctx.now);
const capital = word => word.charAt(0).toUpperCase() + word.slice(1);
const searchUrl = idea =>
  `https://www.google.com/search?q=${encodeURIComponent(`${idea.dish} recipe`)}`;

// Keep only ideas with a name and at least one of the staples.
function tidyIdea(raw) {
  const dish = String(raw?.dish ?? "")
    .trim()
    .slice(0, 40);
  const how = String(raw?.how ?? "")
    .trim()
    .slice(0, 110);
  const listed = Array.isArray(raw?.uses)
    ? raw.uses.map(item => String(item).toLowerCase().trim())
    : [];
  const uses = staples.filter(staple => listed.includes(staple));
  if (!dish || uses.length === 0) return null;
  return {
    dish,
    how,
    uses,
    minutes: Math.max(5, Math.min(180, Math.round(Number(raw?.minutes) || 30))),
  };
}

async function askClaude(seen) {
  try {
    const avoid = seen.length ? ` Not one of: ${seen.join(", ")}.` : "";
    const reply = String(
      await claude.ask(`Staples: ${staples.join(", ")}.${avoid}`, {
        system: INSTRUCTIONS,
        maxTokens: 500,
      }),
    );
    const json = JSON.parse(reply.slice(reply.indexOf("{"), reply.lastIndexOf("}") + 1));
    const ideas = (Array.isArray(json?.ideas) ? json.ideas : [])
      .map(tidyIdea)
      .filter(Boolean)
      .slice(0, 3);
    return ideas.length ? ideas : null;
  } catch {
    return null;
  }
}

// Three new ideas from Claude while the day's asks last, or the next built-in one.
async function freshIdeas(state) {
  const ideas = state.asks < ASKS_A_DAY ? await askClaude(state.seen) : null;
  state.asks += 1;
  if (ideas) return ideas;
  state.spare += 1;
  return [SPARE_IDEAS[state.spare % SPARE_IDEAS.length]];
}

function remember(state) {
  const dish = state.ideas[state.index].dish;
  state.seen = [dish, ...state.seen.filter(seen => seen !== dish)].slice(0, 12);
}

const current = state => state.ideas?.[state.index] ?? null;
const otherIdeas = state => {
  const now = current(state)?.dish;
  return [...(state.ideas ?? []).slice(state.index + 1), ...SPARE_IDEAS]
    .filter(idea => idea.dish !== now)
    .slice(0, 2);
};

const anotherButton = () =>
  ui.primaryButton("another", { icon: "shuffle", title: "Another idea", label: "Another idea" });

const dishTitle = (idea, size, lines) =>
  Link(
    searchUrl(idea),
    ui.text(idea.dish, size, "bold", {
      lineLimit: lines,
      minScale: 0.8,
      color: ui.accent.text,
      accentable: true,
      ...fullWidth,
    }),
  );

// The share of the staples tonight's dish uses, as a ring with the count in it.
const usedRing = (idea, diameter) =>
  VStack(
    { spacing: 4 },
    ui.ring(
      diameter,
      idea.uses.length / staples.length,
      ui.text(idea.uses.length, fontSize.number, "bold", {
        label: `${idea.uses.length} of ${staples.length} staples used`,
      }),
    ),
    ui.tertiary(`of ${staples.length} used`),
  );

// Each staple with a check when tonight's dish uses it.
function pantry(idea) {
  const cell = staple => {
    const used = idea.uses.includes(staple);
    return HStack(
      { spacing: 8, height: 28, ...fullWidth },
      Icon(used ? "check-circle" : "minus-circle", {
        font: fontSize.title,
        style: used ? "fill" : "regular",
        color: used ? ui.accent.text : palette.tertiaryLabel,
        label: used ? "Used" : "Not used",
      }),
      used
        ? ui.text(capital(staple), fontSize.body, "semibold", fullWidth)
        : ui.secondary(capital(staple), fontSize.body, fullWidth),
    );
  };
  const rows = [];
  for (let index = 0; index < staples.length; index += 2) {
    rows.push(
      GridRow(cell(staples[index]), staples[index + 1] ? cell(staples[index + 1]) : Spacer()),
    );
  }
  return Grid({ hSpacing: 12, vSpacing: 0, ...fullWidth }, rows);
}

const ideaTop = idea =>
  VStack(
    { align: "leading", spacing: 4, ...fullWidth },
    ui.secondary(`Tonight, ${idea.minutes} min`),
    dishTitle(idea, fontSize.number, 2),
    ui.secondary(idea.how, fontSize.body, { lineLimit: 2, ...fullWidth }),
  );

const buttons = idea =>
  HStack(
    { spacing: 8, ...fullWidth },
    anotherButton(),
    ui.linkButton(searchUrl(idea), "Search", { icon: "magnifying-glass" }),
  );

const orTry = state =>
  VStack(
    { align: "leading", spacing: 0, ...fullWidth },
    ui.header("Or try", { icon: "fork-knife" }),
    ui.gap(4),
    otherIdeas(state).map(idea =>
      Link(
        searchUrl(idea),
        ui.row(idea.dish, {
          detail: `${idea.minutes} min, ${idea.uses.length} staples`,
          height: 50,
        }),
      ),
    ),
  );

function renderEmpty(ctx) {
  return VStack(
    { ...ui.root, spacing: 0 },
    ctx.loadError
      ? ui.empty("fork-knife", "No idea right now", "Try Another idea in a moment.")
      : ui.empty("fork-knife", "Dinner idea", "Thinking of one"),
  );
}

function renderSmall(idea) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 8, align: "top", ...fullWidth },
      ui.secondary("Tonight", fontSize.body, fullWidth),
      ui.iconButton("another", { icon: "shuffle", label: "Another idea" }),
    ),
    ui.space(8),
    ui.text(idea.dish, fontSize.title, "bold", {
      lineLimit: 3,
      minScale: 0.85,
      color: ui.accent.text,
      accentable: true,
      ...fullWidth,
    }),
  );
}

function renderMedium(idea) {
  return HStack(
    { ...ui.root, spacing: 16, align: "top" },
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      ui.secondary(`Tonight, ${idea.minutes} min`),
      dishTitle(idea, idea.dish.length > 18 ? 20 : fontSize.number, 2),
      ui.space(8),
      anotherButton(),
    ),
    usedRing(idea, 76),
  );
}

function renderLarge(ctx, state, idea) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ideaTop(idea),
    ui.gap(10),
    pantry(idea),
    ui.space(10),
    buttons(idea),
    ctx.family === "extraLarge" ? [ui.gap(16), orTry(state)] : null,
  );
}

widget = {
  layout: 2,
  initialState: { ideas: null, index: 0, day: "", asks: 0, spare: -1, seen: [] },
  refreshMinutes: 180,

  // One ask a day, for three ideas.
  async load(ctx) {
    const state = ctx.state;
    const day = today(ctx);
    if (state.day === day && state.ideas) return;
    if (state.day !== day) Object.assign(state, { day, asks: 0 });
    state.ideas = await freshIdeas(state);
    state.index = 0;
    remember(state);
  },

  actions: {
    async another(ctx) {
      const state = ctx.state;
      if (!state.ideas) return widget.load(ctx);
      state.index += 1;
      if (state.index >= state.ideas.length) {
        state.ideas = await freshIdeas(state);
        state.index = 0;
      }
      remember(state);
    },
  },

  render(ctx) {
    const idea = current(ctx.state);
    if (!idea) return renderEmpty(ctx);
    if (ctx.family === "small") return renderSmall(idea);
    if (ctx.family === "medium") return renderMedium(idea);
    return renderLarge(ctx, ctx.state, idea);
  },
};
