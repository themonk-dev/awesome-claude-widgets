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

// monday.com My Items: the items assigned to you on one monday.com board, each with its status
// in words. Stuck first, then working on it, not started, and done last.

const ACCOUNT = "example"; // your address is ACCOUNT.monday.com; put it in widget.json's hosts too
const BOARD = 1234567890; // the board id, from the board's address
const BOARD_NAME = "Team tasks";
// The board's People, Status and Date column ids. These are monday's defaults.
const PEOPLE_COLUMN = "person";
const STATUS_COLUMN = "status";
const DATE_COLUMN = "date4";
const KEEP = 25;
const REFRESH_MINUTES = 60;
const HOST = `https://${ACCOUNT}.monday.com/`;

const ui = designSystem("orange");
const stuck = designSystem("red");
const KINDS = {
  stuck: { order: 0, name: "Stuck", key: "stuck" },
  working: { order: 1, name: "Working on it", key: "in progress" },
  open: { order: 2, name: "Not started", key: "not started" },
  done: { order: 3, name: "Done", key: "done" },
};

const asText = value =>
  typeof value === "string" ? value.trim() : typeof value === "number" ? String(value) : "";
const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

function kindOf(words) {
  if (/^(done|complete|completed|finished|closed)$/i.test(words)) return "done";
  if (/stuck|blocked/i.test(words)) return "stuck";
  if (!words || /not started|to do|todo/i.test(words)) return "open";
  return "working";
}

// The reply may come as JSON text or as an object: { items, pagination }.
function readItems(reply) {
  let body = reply?.data ?? reply;
  if (typeof body === "string") body = JSON.parse(body);
  const items = Array.isArray(body) ? body : (body?.items ?? body?.board?.items_page?.items);
  if (!Array.isArray(items)) throw new Error("monday.com gave an unexpected reply");
  const list = items
    .filter(item => /^\d+$/.test(asText(item?.id)))
    .map(item => {
      const columns = Array.isArray(item.column_values) ? item.column_values : [];
      const column = id => asText(columns.find(entry => entry?.id === id)?.text);
      const words = column(STATUS_COLUMN).slice(0, 30);
      const url = asText(item.url);
      return {
        id: asText(item.id),
        title: (asText(item.name) || "Untitled item").slice(0, 160),
        words,
        kind: kindOf(words),
        due: column(DATE_COLUMN).slice(0, 10),
        group: asText(item.group?.title).slice(0, 40),
        url:
          url.startsWith(HOST) && !/[\s\\]/.test(url)
            ? url
            : `${HOST}boards/${BOARD}/pulses/${asText(item.id)}`,
      };
    });
  const page = body?.pagination;
  return {
    items: list.slice(0, KEEP),
    more: Boolean(page?.has_more || page?.hasMore) || list.length > KEEP,
  };
}

const INPUT = {
  boardId: BOARD,
  limit: KEEP,
  includeColumns: true,
  columnIds: [STATUS_COLUMN, DATE_COLUMN],
  filters: [{ columnId: PEOPLE_COLUMN, compareValue: ["assigned_to_me"], operator: "any_of" }],
};

// monday.com may only be read after a tap. Then the widget waits for Load.
const onlyAfterTap = error => /after a tap/i.test(String(error?.message ?? ""));

function view(ctx) {
  const items = [...(ctx.state.items ?? [])].sort(
    (a, b) => KINDS[a.kind].order - KINDS[b.kind].order,
  );
  const count = kind => items.filter(item => item.kind === kind).length;
  const open = items.length - count("done");
  return { items, count, open: `${open}${ctx.state.more ? "+" : ""}` };
}

// The Date column holds a calendar day, so it is read as UTC.
function dueText(ctx, item) {
  if (!/^\d{4}-\d\d-\d\d$/.test(item.due)) return "";
  const day = new Intl.DateTimeFormat(ctx.locale, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(Date.parse(`${item.due}T00:00:00Z`));
  return `Due ${day}`;
}

function kindColor(kind) {
  if (kind === "stuck") return stuck.accent.text;
  if (kind === "working") return ui.accent.text;
  return kind === "done" ? palette.tertiaryLabel : palette.secondaryLabel;
}

function statusBadge(item) {
  if (item.kind === "stuck") return stuck.badge("warning", "Stuck");
  if (item.kind === "done") return ui.badge("check", "Done", { done: true });
  if (item.kind === "open") return ui.badge("circle", "Not started", { done: true });
  return ui.badge("hourglass-medium", "Working on it");
}

const statusWords = (item, size = fontSize.caption) =>
  ui.text(item.words || KINDS[item.kind].name, size, "semibold", {
    color: kindColor(item.kind),
    fixedSize: true,
  });

const itemRow = (ctx, item, height, lines) =>
  Link(
    item.url,
    HStack(
      { spacing: 12, height, ...fullWidth },
      statusBadge(item),
      VStack(
        { align: "leading", spacing: 4, ...fullWidth },
        ui.text(item.title, fontSize.caption, "semibold", {
          lineLimit: lines,
          privacy: true,
          color: item.kind === "done" ? palette.tertiaryLabel : palette.label,
          ...fullWidth,
        }),
        HStack(
          { spacing: 8, ...fullWidth },
          statusWords(item),
          ui.secondary(dueText(ctx, item) || item.group, fontSize.caption, fullWidth),
        ),
      ),
    ),
  );

// Load until there is data, Tap again while the connector waits for it, else Refresh.
function corner(state) {
  if (state.tapAgain) return ui.quietButton("refresh", { title: "Tap again" });
  if (state.byTap && !state.loadedAt)
    return ui.quietButton("refresh", { icon: "arrow-clockwise", title: "Load" });
  return Button(
    { action: "refresh" },
    Icon("arrow-clockwise", {
      font: fontSize.caption,
      weight: "semibold",
      color: palette.secondaryLabel,
      label: "Refresh",
      width: 32,
      height: 32,
    }),
  );
}

function nothing(ctx) {
  const { state } = ctx;
  let content = ui.empty("kanban", "My items", "One moment");
  if (state.byTap && !state.loadedAt) content = ui.empty("kanban", "My items", "Load to see them");
  else if (ctx.loadError && !state.loadedAt)
    content = ui.empty("cloud-slash", "Not loaded", "monday.com didn't answer");
  else if (state.loadedAt)
    content = ui.empty("check-circle", "Nothing assigned", `No items on ${BOARD_NAME}`);
  return VStack(
    { ...ui.root, spacing: 8 },
    content,
    ctx.family === "small" && !state.byTap ? null : corner(state),
  );
}

const itemList = (ctx, items, height, lines) =>
  List(
    { id: "items", spacing: 0 },
    items.map(item => itemRow(ctx, item, height, lines)),
  );

// One capsule bar split by status, with a key.
function statusSplit(ctx, summary) {
  const fills = {
    stuck: stuck.accent.fill,
    working: ui.accent.fill,
    open: { color: ui.accent.fill, opacity: 0.35 },
    done: palette.tertiaryLabel,
  };
  const shown = Object.keys(KINDS).filter(kind => summary.count(kind) > 0);
  const width = ctx.width - 40 - 2 * (shown.length - 1);
  return VStack(
    { align: "leading", spacing: 8, ...fullWidth },
    ui.secondary("By status"),
    HStack(
      { spacing: 2, ...fullWidth },
      shown.map(kind =>
        Capsule({
          fill: fills[kind],
          height: 12,
          width: Math.max(12, (width * summary.count(kind)) / summary.items.length),
        }),
      ),
      ui.space(0),
    ),
    HStack(
      { spacing: 12, ...fullWidth },
      Object.keys(KINDS).map(kind =>
        HStack(
          { spacing: 6 },
          Circle({ fill: fills[kind], width: 8, height: 8 }),
          ui.secondary(`${summary.count(kind)} ${KINDS[kind].key}`, fontSize.caption, plain),
        ),
      ),
    ),
  );
}

function renderSmall(ctx, summary) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 6, ...fullWidth },
      ui.text(`${summary.open} open`, 20, "bold", {
        contentTransition: "numericText",
        ...fullWidth,
      }),
      ctx.state.byTap ? corner(ctx.state) : null,
    ),
    ui.gap(6),
    List(
      { id: "items", spacing: 0 },
      summary.items.map(item =>
        VStack(
          { align: "leading", spacing: 4, height: ctx.height - 40 - 34, ...fullWidth },
          statusWords(item, fontSize.body),
          Link(
            item.url,
            ui.text(item.title, fontSize.body, "semibold", {
              lineLimit: 3,
              privacy: true,
              ...fullWidth,
            }),
          ),
          ui.space(0),
        ),
      ),
    ),
  );
}

function renderTall(ctx, summary) {
  const extraLarge = ctx.family === "extraLarge";
  const stuckCount = summary.count("stuck");
  const top = 34 + 12 + 24 + (extraLarge ? 92 : 0);
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text(`${summary.open} open`, fontSize.number, "bold", {
        contentTransition: "numericText",
        accentable: true,
        ...plain,
      }),
      stuckCount
        ? ui.text(`${stuckCount} stuck`, fontSize.body, "semibold", {
            color: stuck.accent.text,
            ...plain,
          })
        : null,
      ui.space(0),
      corner(ctx.state),
    ),
    ui.gap(12),
    extraLarge ? [statusSplit(ctx, summary), ui.gap(16)] : null,
    ui.header(BOARD_NAME, { icon: "kanban" }),
    itemList(ctx, summary.items, Math.floor((ctx.height - 40 - top) / (extraLarge ? 5 : 4)), 2),
  );
}

const readNow = async ctx => ({
  ...readItems(await connector.call("get_board_items_page", INPUT)),
  loadedAt: ctx.now,
  byTap: false,
  tapAgain: false,
});

widget = {
  layout: 2,
  initialState: { items: [], more: false, loadedAt: 0, byTap: false, tapAgain: false },
  refreshMinutes: REFRESH_MINUTES,

  async load(ctx) {
    try {
      return await readNow(ctx);
    } catch (error) {
      if (onlyAfterTap(error)) return { byTap: true };
      throw error;
    }
  },

  actions: {
    async refresh(ctx) {
      try {
        Object.assign(ctx.state, await readNow(ctx));
      } catch (error) {
        // The connector may ask for a second tap to confirm the read.
        if (!error?.confirm) throw error;
        ctx.state.tapAgain = true;
      }
    },
  },

  render(ctx) {
    const summary = view(ctx);
    if (summary.items.length === 0) return nothing(ctx);
    if (ctx.family === "small") return renderSmall(ctx, summary);
    if (ctx.family === "medium") {
      return VStack(
        { ...ui.root, spacing: 0 },
        HStack(
          { spacing: 8, ...fullWidth },
          ui.header(plural(summary.open, "open item"), { icon: "kanban" }),
          corner(ctx.state),
        ),
        ui.gap(4),
        itemList(ctx, summary.items, Math.floor((ctx.height - 40 - 32) / 2), 1),
      );
    }
    return renderTall(ctx, summary);
  },

  lockScreen: {
    circular: ctx =>
      VStack(
        { spacing: 0 },
        Icon("kanban", { font: 17, label: "Open items" }),
        Text(ctx.state.loadedAt ? view(ctx).open : "-", {
          font: 20,
          weight: "bold",
          minScale: 0.6,
        }),
      ),
    rectangular(ctx) {
      const item = view(ctx).items[0];
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text("My items", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(item ? item.title : ctx.state.loadedAt ? "Nothing assigned" : "Not loaded yet", {
          font: 15,
          lineLimit: 1,
          privacy: Boolean(item),
        }),
        item
          ? Text(item.words || KINDS[item.kind].name, {
              font: 15,
              color: palette.secondaryLabel,
              lineLimit: 1,
            })
          : null,
      );
    },
    inline: ctx =>
      Text(ctx.state.loadedAt ? plural(view(ctx).open, "open item") : "monday.com items"),
  },
};
