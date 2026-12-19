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

// Bills Due Soon: calendar events tagged as bills in the next 30 days, each with its due day.
// Bills due within a few days, or late, turn red. Paid hides a bill until next month's one comes.

const TAG = /\bbills?\b|#bill\b/i; // an event is a bill when its title matches
const SOON = 3; // bills due within this many days turn red

const ui = designSystem("red");
const DAY = 86400000;
const AHEAD = 30; // days ahead to read
const LATE = 7; // late bills stay this many days
const PAGES = 3; // pages of 100 events at most
const EVENT_LINK = /^https:\/\/www\.google\.com\/calendar\/event\?[^\s\\]*$/;

// Days since 1970 on the calendar in the widget's time zone.
function dayNumber(ms, timeZone) {
  const [year, month, day] = new Intl.DateTimeFormat("en-CA", { timeZone }).format(ms).split("-");
  return Date.UTC(Number(year), Number(month) - 1, Number(day)) / DAY;
}
const isoDay = day => new Date(day * DAY).toISOString().slice(0, 10);

// The connector may wrap its reply in { data }.
const payloadOf = reply =>
  reply && typeof reply === "object" && "data" in reply ? reply.data : reply;

async function readEvents(input) {
  const events = new Map();
  let pageToken = null;
  for (let page = 0; page < PAGES; page += 1) {
    const body = payloadOf(
      await connector.call("list_events", pageToken ? { ...input, pageToken } : input),
    );
    // Google leaves the list out when nothing matches.
    if (body?.events === undefined && body?.timeZone && !body.nextPageToken) break;
    if (!Array.isArray(body?.events)) throw new Error("list_events gave an unexpected reply");
    for (const event of body.events) if (event?.id) events.set(String(event.id), event);
    pageToken =
      typeof body.nextPageToken === "string" && body.nextPageToken ? body.nextPageToken : null;
    if (!pageToken) break;
  }
  return [...events.values()];
}

function billFrom(event, timeZone) {
  const title = String(event.summary ?? "");
  if (event.status === "cancelled" || !TAG.test(title)) return null;
  const day =
    typeof event.start?.date === "string"
      ? Date.parse(`${event.start.date}T00:00:00Z`) / DAY
      : dayNumber(Date.parse(event.start?.dateTime), timeZone);
  if (!Number.isInteger(day)) return null;
  return {
    id: String(event.id),
    title:
      title
        .replace(/\s*#bill\b/i, "")
        .trim()
        .slice(0, 100) || "Bill",
    day,
    link: EVENT_LINK.test(event.htmlLink ?? "") ? event.htmlLink : "",
  };
}

const today = ctx => dayNumber(ctx.now, ctx.timeZone);
const daysUntil = (ctx, bill) => bill.day - today(ctx);
const isClose = (ctx, bill) => daysUntil(ctx, bill) <= SOON;
const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

// Bills still to pay, from a week late to 30 days ahead, soonest first.
const openBills = ctx =>
  ctx.state.bills.filter(
    bill =>
      !ctx.state.paid[bill.id] && daysUntil(ctx, bill) >= -LATE && daysUntil(ctx, bill) <= AHEAD,
  );

function dueWords(ctx, bill) {
  const days = daysUntil(ctx, bill);
  if (days < 0) return `${plural(-days, "day")} late`;
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  if (days < 7) return `Due in ${days} days`;
  const date = new Date(bill.day * DAY).toLocaleDateString(ctx.locale, {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
  return `Due ${date}`;
}

const canUndo = ctx => Boolean(ctx.state.last && ctx.state.paid[ctx.state.last]);
const undoButton = ctx =>
  ui.iconButton("undo", { icon: "arrow-bend-up-left", label: "Undo paid", enabled: canUndo(ctx) });
const refreshButton = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });
// A small Undo for the list header, shown only after a Paid tick.
const smallUndo = ctx =>
  canUndo(ctx)
    ? Button(
        { action: "undo" },
        Icon("arrow-bend-up-left", {
          font: fontSize.caption,
          weight: "semibold",
          label: "Undo paid",
        }),
      )
    : null;
const opener = (bill, child) => (bill.link ? Link(bill.link, child) : child);

const paidToggle = bill =>
  Toggle(
    {
      isOn: false,
      style: "check",
      action: "pay",
      args: { id: bill.id },
      width: 72,
      height: 40,
      frameAlign: "trailing",
    },
    ui.text("Paid", fontSize.caption, "semibold"),
  );

const dueText = (ctx, bill, size, weight = "semibold") =>
  ui.text(dueWords(ctx, bill), size, weight, {
    color: isClose(ctx, bill) ? ui.accent.text : palette.secondaryLabel,
    accentable: isClose(ctx, bill),
  });

const billRow = (ctx, bill, height) =>
  HStack(
    { spacing: 10, height, ...fullWidth },
    opener(
      bill,
      HStack(
        { spacing: 10, ...fullWidth },
        ui.badge(
          isClose(ctx, bill) ? "warning-circle" : "receipt",
          isClose(ctx, bill) ? "Due soon" : "Bill",
          {
            done: !isClose(ctx, bill),
          },
        ),
        VStack(
          { align: "leading", spacing: 2, ...fullWidth },
          ui.text(bill.title, fontSize.body, "semibold", { privacy: true }),
          dueText(ctx, bill, fontSize.caption, "regular"),
        ),
      ),
    ),
    paidToggle(bill),
  );

const billList = (ctx, bills, room, perPage, title) =>
  List(
    { id: "bills", spacing: 0 },
    Header({ height: 28 }, ui.header(title, { trailing: smallUndo(ctx) })),
    bills.map(bill => billRow(ctx, bill, Math.floor((room - 28) / perPage))),
  );

// The next five weeks from this Monday, a dot a day, filled where a bill is due.
function weeks(ctx, bills) {
  const first = today(ctx) - ((today(ctx) + 3) % 7);
  const due = new Set(bills.map(bill => bill.day));
  const letters = Array.from({ length: 7 }, (_, index) =>
    new Date((first + index) * DAY).toLocaleDateString(ctx.locale, {
      weekday: "narrow",
      timeZone: "UTC",
    }),
  );
  return VStack(
    { spacing: 6, ...fullWidth },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text("Next 5 weeks", fontSize.title, "semibold", fullWidth),
      ui.tertiary("Filled: a bill is due"),
    ),
    HStack(
      { spacing: 0, maxWidth: "infinity" },
      letters.map(letter =>
        ui.tertiary(letter, fontSize.caption, { maxWidth: "infinity", textAlign: "center" }),
      ),
    ),
    Dots({
      data: Array.from({ length: 35 }, (_, index) => (due.has(first + index) ? 1 : 0)),
      columns: 7,
      gap: 0.4,
      color: ui.accent.fill,
      today: today(ctx) - first,
      height: 110,
      maxWidth: "infinity",
      privacy: true,
      label: "Days with a bill due",
    }),
  );
}

function renderEmpty(ctx) {
  const loaded = ctx.state.loaded;
  const [icon, title, note] = !loaded
    ? [
        ctx.loadError ? "cloud-slash" : "receipt",
        ctx.loadError ? "Not loaded" : "Bills",
        "From your calendar",
      ]
    : ["check-circle", "All paid", `Nothing due in ${AHEAD} days`];
  return ZStack(
    { ...ui.root, align: "topTrailing" },
    ui.empty(icon, title, note),
    loaded && ctx.family !== "small" ? undoButton(ctx) : null,
  );
}

function renderSmall(ctx, bills) {
  const bill = bills[0];
  return VStack(
    { ...ui.root, align: "leading", spacing: 2 },
    ui.header(`${plural(bills.length, "bill")} due`),
    ui.gap(4),
    ui.text(bill.title, fontSize.body, "semibold", { lineLimit: 2, privacy: true, ...fullWidth }),
    dueText(ctx, bill, fontSize.title, "bold"),
    ui.space(4),
    paidToggle(bill),
  );
}

widget = {
  layout: 2,
  initialState: { bills: [], paid: {}, last: null, loaded: false },
  refreshMinutes: 60,

  async load(ctx) {
    const first = today(ctx) - LATE;
    const events = await readEvents({
      startTime: `${isoDay(first)}T00:00:00`,
      endTime: `${isoDay(today(ctx) + AHEAD + 1)}T00:00:00`,
      pageSize: 100,
      orderBy: "startTime",
    });
    ctx.state.bills = events
      .map(event => billFrom(event, ctx.timeZone))
      .filter(Boolean)
      .sort((a, b) => a.day - b.day)
      .slice(0, 30);
    ctx.state.loaded = true;
    // A paid mark is dropped once its bill is past the window.
    for (const [id, day] of Object.entries(ctx.state.paid))
      if (day < first) delete ctx.state.paid[id];
  },

  // Draw again just after each midnight, so due days move on.
  timeline(ctx) {
    const [hour, minute, second] = new Intl.DateTimeFormat("en-GB", {
      timeZone: ctx.timeZone,
      timeStyle: "medium",
      hourCycle: "h23",
    })
      .format(ctx.now)
      .split(":")
      .map(Number);
    const next = ctx.now - ((hour * 60 + minute) * 60 + second) * 1000 + DAY + 1000;
    return [0, 1, 2].map(index => ({ at: next + index * DAY, state: {} }));
  },

  actions: {
    async refresh(ctx) {
      await widget.load(ctx);
    },
    pay(ctx, args) {
      const bill = ctx.state.bills.find(item => item.id === args?.id);
      if (!bill) return;
      ctx.state.paid[bill.id] = bill.day;
      ctx.state.last = bill.id;
    },
    undo(ctx) {
      if (ctx.state.last) delete ctx.state.paid[ctx.state.last];
      ctx.state.last = null;
    },
  },

  render(ctx) {
    const bills = openBills(ctx);
    if (bills.length === 0) return renderEmpty(ctx);
    if (ctx.family === "small") return renderSmall(ctx, bills);
    const title = `${plural(bills.length, "bill")} due`;
    if (ctx.family === "medium") {
      return VStack({ ...ui.root, spacing: 0 }, billList(ctx, bills, ctx.height - 40, 2, title));
    }
    const extraLarge = ctx.family === "extraLarge";
    const close = bills.filter(bill => isClose(ctx, bill)).length;
    const heroRoom = 96;
    const weeksRoom = extraLarge ? 176 : 0;
    return VStack(
      { ...ui.root, spacing: 0 },
      HStack(
        { spacing: 8, align: "top", ...fullWidth },
        ui.hero(
          `Bills, next ${AHEAD} days`,
          title,
          close ? `${close} due within ${SOON} days` : `None within ${SOON} days`,
        ),
        refreshButton(),
      ),
      ui.gap(12),
      extraLarge ? [weeks(ctx, bills), ui.gap(12)] : null,
      billList(ctx, bills, ctx.height - 40 - heroRoom - weeksRoom, 4, "By due day"),
    );
  },

  lockScreen: {
    circular: ctx =>
      VStack(
        { spacing: 0 },
        Icon("receipt", { font: 15, label: "Bills due" }),
        Text(ctx.state.loaded ? String(openBills(ctx).length) : "–", {
          font: 20,
          weight: "bold",
          lineLimit: 1,
          minScale: 0.6,
        }),
      ),
    rectangular: ctx => {
      const bill = openBills(ctx)[0];
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(ctx.state.loaded ? `${plural(openBills(ctx).length, "bill")} due` : "Bills", {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
        }),
        Text(bill ? bill.title : ctx.state.loaded ? `Nothing in ${AHEAD} days` : "Not loaded yet", {
          font: 15,
          lineLimit: 1,
          minScale: 0.6,
          privacy: Boolean(bill),
        }),
        bill ? Text(dueWords(ctx, bill), { font: 15, color: "secondary", lineLimit: 1 }) : null,
      );
    },
    inline: ctx => {
      const bill = openBills(ctx)[0];
      return Text(bill ? `${bill.title}, ${dueWords(ctx, bill).toLowerCase()}` : "No bills due", {
        lineLimit: 1,
        minScale: 0.6,
        privacy: Boolean(bill),
      });
    },
  },
};
