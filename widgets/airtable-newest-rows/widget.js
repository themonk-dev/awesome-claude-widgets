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

// Airtable Newest Rows: the newest rows of one Airtable table, newest first. A row opens in Airtable.

const BASE = "appEXAMPLEbase001"; // the ids in the table's address: airtable.com/<base>/<table>
const TABLE = "tblEXAMPLElead001";
const NAME = "Leads"; // what the table is called
const TITLE = "Name"; // the field that leads each row
const DETAIL = "Company"; // two more fields under it
const TAG = "Stage";
const CREATED = "Created"; // a created time field to sort by; null keeps the table's own order
const KEEP = 20; // rows one load reads

const ui = designSystem("blue");

const DAY = 86400000;

// Wall-clock parts of a moment in a time zone, as numbers.
function wallClock(ms, timeZone) {
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  });
  const parts = {};
  for (const { type, value } of format.formatToParts(ms)) parts[type] = Number(value);
  return parts;
}

// Days since 1 Jan 1970 for a moment, as the calendar reads in a time zone.
function dayNumber(ms, timeZone) {
  const { year, month, day } = wallClock(ms, timeZone);
  return Date.UTC(year, month - 1, day) / DAY;
}

// The moment a calendar day starts in a time zone.
function startOfDay(dayIndex, timeZone) {
  const noon = dayIndex * DAY + DAY / 2;
  const { year, month, day, hour, minute, second } = wallClock(noon, timeZone);
  return dayIndex * DAY - (Date.UTC(year, month - 1, day, hour, minute, second) - noon);
}

// Redraw just after each of the next few midnights.
function midnights(ctx, count) {
  const today = dayNumber(ctx.now, ctx.timeZone);
  return Array.from({ length: count }, (_, index) => ({
    at: startOfDay(today + index + 1, ctx.timeZone) + 1000,
    state: {},
  }));
}

const dayName = (dayIndex, locale, options) =>
  new Date(dayIndex * DAY).toLocaleDateString(locale, { ...options, timeZone: "UTC" });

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

const words = value =>
  typeof value === "string" ? value.trim() : typeof value === "number" ? String(value) : "";
// A cell as words: text, a number, a select as { name }, or a list of these.
function cellText(value) {
  if (Array.isArray(value)) return value.map(cellText).filter(Boolean).join(", ");
  if (value && typeof value === "object")
    return words(value.name ?? value.text ?? value.email ?? "");
  return words(value);
}

const RECORD = /^rec[A-Za-z0-9]{14}$/;

// The reply as Airtable lists records: { records: [{ id, createdTime, fields }] }.
function rowsOf(reply) {
  const data = replyData(reply);
  if (data === null || data === undefined) return { rows: [], more: false };
  const records = Array.isArray(data) ? data : data.records;
  if (!Array.isArray(records)) throw new Error("list_records_for_table gave another shape");
  const rows = records
    .filter(record => RECORD.test(words(record?.id)))
    .map(record => {
      const fields = record.fields ?? {};
      return {
        id: record.id,
        title: (cellText(fields[TITLE]) || "Untitled").slice(0, 120),
        detail: cellText(fields[DETAIL]).slice(0, 80),
        tag: cellText(fields[TAG]).slice(0, 40),
        at: Date.parse(record.createdTime ?? fields[CREATED]) || 0,
      };
    })
    .sort((a, b) => b.at - a.at);
  return { rows: rows.slice(0, KEEP), more: Boolean(data.offset) || rows.length > KEEP };
}

const INPUT = {
  baseId: BASE,
  tableId: TABLE,
  pageSize: KEEP,
  ...(CREATED ? { sort: [{ field: CREATED, direction: "desc" }] } : {}),
  fields: [TITLE, DETAIL, TAG, CREATED].filter(Boolean),
};

const readRows = async ctx => ({
  ...rowsOf(await connector.call("list_records_for_table", INPUT)),
  at: ctx.now,
  byTap: false,
  tapAgain: 0,
});

// Airtable may only be read after a tap. Then the widget waits for Load.
const onlyAfterTap = error => /after a tap/i.test(String(error?.message ?? ""));

const recordLink = row => `https://airtable.com/${BASE}/${TABLE}/${row.id}`;
const initial = title => ([...title][0] ?? "?").toUpperCase();
const today = ctx => dayNumber(ctx.now, ctx.timeZone);
const isToday = (ctx, row) => row.at > 0 && dayNumber(row.at, ctx.timeZone) === today(ctx);
const newToday = ctx => ctx.state.rows.filter(row => isToday(ctx, row)).length;

// When a row came in: the time if today, the weekday this week, else the date.
function when(ctx, row) {
  if (!row.at) return "";
  const away = today(ctx) - dayNumber(row.at, ctx.timeZone);
  const zone = { timeZone: ctx.timeZone };
  if (away === 0) {
    return new Date(row.at).toLocaleTimeString(ctx.locale, {
      ...zone,
      hour: "numeric",
      minute: "2-digit",
      hourCycle: ctx.units.hours === 12 ? "h12" : "h23",
    });
  }
  if (away < 7)
    return new Date(row.at).toLocaleDateString(ctx.locale, { ...zone, weekday: "short" });
  return new Date(row.at).toLocaleDateString(ctx.locale, {
    ...zone,
    month: "short",
    day: "numeric",
  });
}

// "Tap again" holds for 20 seconds after the connector asks to confirm, then goes back.
const TAP_AGAIN_MS = 20000;
const askingAgain = ctx => ctx.state.tapAgain > ctx.now;

function corner(ctx) {
  const state = ctx.state;
  if (askingAgain(ctx)) return ui.quietButton("refresh", { title: "Tap again" });
  if (state.byTap && !state.at)
    return ui.quietButton("refresh", { icon: "arrow-clockwise", title: "Load" });
  return ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });
}

const meta = row => [row.detail, row.tag].filter(Boolean).join(", ");

// Names and companies are private: the Lock Screen and screen shares hide them.
const rowView = (ctx, row, { detail = true, height = 48 } = {}) =>
  Link(
    recordLink(row),
    VStack(
      { spacing: 0, privacy: true, ...fullWidth },
      ui.row(row.title, {
        lead: ui.letter(initial(row.title), { done: !isToday(ctx, row), label: row.title }),
        detail: detail ? meta(row) || " " : null,
        value: when(ctx, row),
        height,
      }),
    ),
  );

function rowList(ctx, room, height, detail) {
  const rows = ctx.state.rows;
  return VStack(
    { spacing: 0, ...fullWidth },
    rows
      .slice(0, ui.rowsThatFit(room, height, rows.length))
      .map(row => rowView(ctx, row, { detail, height })),
  );
}

// The newest rows by day for the last 7 days.
function week(ctx) {
  const days = Array.from({ length: 7 }, (_, index) => today(ctx) - 6 + index);
  const counts = days.map(
    dayIndex =>
      ctx.state.rows.filter(row => row.at && dayNumber(row.at, ctx.timeZone) === dayIndex).length,
  );
  return VStack(
    { align: "leading", spacing: 8, ...fullWidth },
    ui.secondary(`Newest ${ctx.state.rows.length} by day`),
    ui.columns(counts, {
      max: Math.max(1, ...counts),
      height: 44,
      width: 10,
      current: 6,
      labels: days.map(dayIndex => dayName(dayIndex, ctx.locale, { weekday: "narrow" })),
      names: days.map(dayIndex => dayName(dayIndex, ctx.locale, { weekday: "long" })),
    }),
  );
}

function renderEmpty(ctx) {
  const state = ctx.state;
  let content = ui.empty("table", NAME, "One moment");
  if (state.byTap && !state.at) content = ui.empty("table", NAME, "Load to see the newest");
  else if (ctx.loadError && !state.at)
    content = ui.empty("cloud-slash", "Not loaded", "Airtable didn't answer");
  else if (state.at) content = ui.empty("table", "No rows yet", "The table is empty");
  return VStack({ ...ui.root, spacing: 8 }, content, corner(ctx));
}

function renderSmall(ctx) {
  const row = ctx.state.rows[0];
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 6, ...fullWidth },
      ui.text(NAME, fontSize.body, "semibold", fullWidth),
      ctx.state.byTap ? corner(ctx) : null,
    ),
    ui.gap(6),
    Link(
      recordLink(row),
      ui.text(row.title, fontSize.body, "semibold", { lineLimit: 3, privacy: true, ...fullWidth }),
    ),
    ui.space(4),
    HStack(
      { spacing: 6, ...fullWidth },
      ui.secondary(row.detail || row.tag || " ", fontSize.caption, { privacy: true, ...fullWidth }),
      ui.tertiary(when(ctx, row), fontSize.caption, plain),
    ),
  );
}

function renderMedium(ctx) {
  const count = ctx.state.rows.length;
  const noun = NAME.toLowerCase();
  return VStack(
    { ...ui.root, spacing: 0 },
    ui.header(`${count}${ctx.state.more ? "+" : ""} newest ${noun}`, {
      icon: "table",
      trailing: corner(ctx),
    }),
    ui.gap(4),
    rowList(ctx, ctx.height - 40 - 44, 40, false),
    ui.space(0),
  );
}

function renderLarge(ctx) {
  const extraLarge = ctx.family === "extraLarge";
  const top = 44 + 12 + (extraLarge ? 96 + 16 : 0);
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text(`${newToday(ctx)} new today`, fontSize.number, "bold", {
        contentTransition: "numericText",
        accentable: true,
        ...fullWidth,
      }),
      corner(ctx),
    ),
    ui.gap(12),
    extraLarge ? [week(ctx), ui.gap(16)] : null,
    rowList(ctx, ctx.height - 40 - top, 52, true),
    ui.space(0),
  );
}

widget = {
  layout: 2,
  initialState: { rows: [], more: false, at: 0, byTap: false, tapAgain: 0 },
  refreshMinutes: 240,

  async load(ctx) {
    try {
      return await readRows(ctx);
    } catch (error) {
      if (onlyAfterTap(error)) return { byTap: true };
      throw error;
    }
  },

  timeline: ctx => [
    ...(askingAgain(ctx) ? [{ at: ctx.state.tapAgain, state: { tapAgain: 0 } }] : []),
    ...midnights(ctx, 3),
  ],

  actions: {
    async refresh(ctx) {
      try {
        Object.assign(ctx.state, await readRows(ctx));
      } catch (error) {
        // The connector may ask for a second tap to confirm the read.
        if (!error?.confirm) throw error;
        ctx.state.tapAgain = ctx.now + TAP_AGAIN_MS;
      }
    },
  },

  render(ctx) {
    if (!ctx.state.rows.length) return renderEmpty(ctx);
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") return renderMedium(ctx);
    return renderLarge(ctx);
  },

  lockScreen: {
    circular: ctx =>
      VStack(
        { spacing: 0 },
        Icon("table", { font: 17, label: "New rows today" }),
        Text(ctx.state.at ? String(newToday(ctx)) : "None", {
          font: 20,
          weight: "bold",
          minScale: 0.6,
        }),
      ),
    rectangular: ctx => {
      const row = ctx.state.rows[0];
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(`${NAME}, newest`, { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(row ? row.title : ctx.state.at ? "No rows yet" : "Not loaded yet", {
          font: 15,
          lineLimit: 1,
          minScale: 0.6,
          privacy: Boolean(row),
        }),
        row ? Text(when(ctx, row), { font: 15, lineLimit: 1 }) : null,
      );
    },
    inline: ctx => {
      const row = ctx.state.rows[0];
      return Text(row ? `${NAME}: ${row.title}` : `${NAME}, none yet`, {
        lineLimit: 1,
        minScale: 0.6,
        privacy: Boolean(row),
      });
    },
  },
};
