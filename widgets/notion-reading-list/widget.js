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

// Notion Reading List: the next unread item from one saved Notion view, and how many are left.
// Skip moves on in the widget only; nothing changes in Notion.

const VIEW = "view://7a3d0000-0000-4000-8000-0000000000b2"; // the saved view of your reading list
const TITLE = "Name"; // property names in that view
const KIND = "Type";
const READ = "Read";
const KEEP = 30;

const ui = designSystem("purple");

// A connector reply as data. Some hosts send { text, data }, some the data itself.
function replyData(reply) {
  let data = reply;
  if (reply && typeof reply === "object" && ("data" in reply || "text" in reply)) {
    data = reply.data ?? null;
    if (data === null && typeof reply.text === "string") {
      try {
        data = JSON.parse(reply.text);
      } catch {
        data = null;
      }
    }
  }
  // Some tools wrap their JSON in a single result string.
  if (data && typeof data.result === "string" && Object.keys(data).length === 1) {
    try {
      data = JSON.parse(data.result);
    } catch {
      return data;
    }
  }
  return data;
}

const words = value => (typeof value === "string" ? value.trim() : "");
// Notion sends rich text as Markdown: keep the words of links and drop the marks.
const unmark = value =>
  words(value)
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
const isTicked = value => value === true || value === "__YES__" || value === "Yes";
const kindOf = value => unmark(Array.isArray(value) ? value[0] : value).slice(0, 24);

function idOf(item) {
  const match = /([0-9a-f]{32})/i.exec((words(item.id) || words(item.url)).replace(/-/g, ""));
  return match ? match[1].toLowerCase() : "";
}

const pageOf = item => `https://www.notion.so/${item.id}`;

// Unread items of the view, in its own order. Any other shape throws, so it never reads as all read.
function itemsOf(reply) {
  const data = replyData(reply);
  const list = Array.isArray(data) ? data : data?.results;
  if (!Array.isArray(list)) throw new Error("notion-query-data-sources gave another shape");
  const items = list
    .filter(item => item && typeof item === "object" && idOf(item) && !isTicked(item[READ]))
    .map(item => ({
      id: idOf(item),
      title: (unmark(item[TITLE]) || "Untitled").slice(0, 200),
      kind: kindOf(item[KIND]),
    }));
  return {
    items: items.slice(0, KEEP),
    more: Boolean(data?.has_more) || items.length > KEEP,
    loaded: true,
  };
}

async function loadList() {
  return itemsOf(
    await connector.call("notion-query-data-sources", { mode: "view", view_url: VIEW }),
  );
}

// The shown item first, then the rest in order, round the end.
function queue(state) {
  const start = Math.max(
    0,
    state.items.findIndex(item => item.id === state.next),
  );
  return [...state.items.slice(start), ...state.items.slice(0, start)];
}

const countOf = state => `${state.items.length}${state.more ? "+" : ""}`;

const readLink = item => ui.linkButton(pageOf(item), "Read", { icon: "book-open" });
const skip = list =>
  ui.iconButton("skip", { icon: "skip-forward", label: "Skip", enabled: list.length > 1 });
const refresh = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

const titleText = (item, lines = 2) =>
  ui.text(item.title, fontSize.title, "semibold", { lineLimit: lines, ...fullWidth });

function upNext(list, room) {
  const rest = list.slice(1);
  const shown = rest.slice(0, ui.rowsThatFit(room - 24, 36, rest.length));
  return VStack(
    { spacing: 0, ...fullWidth },
    ui.header("Up next", { icon: "list-bullets" }),
    shown.map(item =>
      Link(
        pageOf(item),
        HStack(
          { spacing: 8, height: 36, ...fullWidth },
          ui.text(item.title, fontSize.body, "semibold", fullWidth),
          item.kind ? ui.secondary(item.kind, fontSize.caption, { fixedSize: true }) : null,
        ),
      ),
    ),
  );
}

// How many of each kind wait, the three biggest.
function kinds(list) {
  const counts = new Map();
  for (const item of list)
    counts.set(item.kind || "Other", (counts.get(item.kind || "Other") ?? 0) + 1);
  return HStack(
    { spacing: 8, ...fullWidth },
    [...counts]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([kind, count]) =>
        ui.panel(
          { height: 72 },
          ui.secondary(kind, fontSize.caption),
          ui.text(count, fontSize.number, "bold"),
        ),
      ),
  );
}

function renderSmall(state, list) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 6, ...fullWidth },
      ui.icon("bookmark-simple", fontSize.body, "Reading list"),
      ui.secondary(`${countOf(state)} to read`),
    ),
    ui.gap(6),
    titleText(list[0]),
    ui.space(6),
    HStack({ spacing: 8, ...fullWidth }, readLink(list[0]), ui.space(0), skip(list)),
  );
}

function renderMedium(state, list) {
  const item = list[0];
  return HStack(
    { ...ui.root, spacing: 16 },
    VStack(
      { align: "leading", spacing: 0, width: 72, maxHeight: "infinity" },
      ui.icon("bookmark-simple", fontSize.number, "Reading list"),
      ui.space(4),
      ui.text(countOf(state), fontSize.hero, "bold", {
        contentTransition: "numericText",
        minScale: 0.7,
      }),
      ui.secondary("to read"),
    ),
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      titleText(item),
      ui.gap(4),
      item.kind ? ui.secondary(item.kind) : null,
      ui.space(8),
      HStack({ spacing: 8, ...fullWidth }, ui.space(0), skip(list), readLink(item)),
    ),
  );
}

function renderLarge(ctx, state, list) {
  const item = list[0];
  const extraLarge = ctx.family === "extraLarge";
  const card = VStack(
    { align: "leading", spacing: 6, ...fullWidth },
    ui.header(`${countOf(state)} to read`, { icon: "bookmark-simple", trailing: refresh() }),
    titleText(item),
    HStack(
      { spacing: 8, ...fullWidth },
      ui.secondary(item.kind || " ", fontSize.body, fullWidth),
      skip(list),
      readLink(item),
    ),
  );
  const top = 130 + (extraLarge ? 88 : 0);
  return VStack(
    { ...ui.root, spacing: 0 },
    card,
    extraLarge ? [ui.gap(16), kinds(list)] : null,
    ui.gap(12),
    upNext(list, ctx.height - 40 - top - 12),
    ui.space(0),
  );
}

function renderEmpty(ctx, state) {
  let view = ui.empty("bookmark-simple", "Reading list", "One moment");
  if (ctx.loadError && !state.loaded)
    view = ui.empty("cloud-slash", "Nothing loaded", "Notion didn't answer");
  else if (state.loaded) view = ui.empty("check-circle", "All read", "Nothing left to read");
  return VStack(
    { ...ui.root, spacing: 8 },
    view,
    ctx.family === "small"
      ? null
      : ui.quietButton("refresh", { icon: "arrow-clockwise", title: "Refresh" }),
  );
}

widget = {
  layout: 2,
  initialState: { items: [], next: "", more: false, loaded: false },
  refreshMinutes: 60,

  load: loadList,

  actions: {
    async refresh(ctx) {
      Object.assign(ctx.state, await loadList());
    },
    // Shows the next item. The skipped one comes round again at the end.
    skip(ctx) {
      const list = queue(ctx.state);
      if (list.length > 1) ctx.state.next = list[1].id;
    },
  },

  render(ctx) {
    const state = ctx.state;
    const list = queue(state);
    if (!list.length) return renderEmpty(ctx, state);
    if (ctx.family === "small") return renderSmall(state, list);
    if (ctx.family === "medium") return renderMedium(state, list);
    return renderLarge(ctx, state, list);
  },

  lockScreen: {
    circular: ctx =>
      VStack(
        { spacing: 0 },
        Icon("bookmark-simple", { font: 17, label: "To read" }),
        Text(ctx.state.loaded ? countOf(ctx.state) : "None", {
          font: 20,
          weight: "bold",
          minScale: 0.6,
        }),
      ),
    rectangular: ctx => {
      const item = queue(ctx.state)[0];
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text("Reading list", { font: 15, weight: "semibold" }),
        Text(item ? item.title : ctx.state.loaded ? "All read" : "Not loaded yet", {
          font: 15,
          lineLimit: 1,
        }),
        item ? Text(`${countOf(ctx.state)} to read`, { font: 15, lineLimit: 1 }) : null,
      );
    },
    inline: ctx => {
      const state = ctx.state;
      if (!state.loaded) return Text("Reading list");
      return Text(state.items.length ? `${countOf(state)} to read` : "All read");
    },
  },
};
