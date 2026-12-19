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

// Outlook Day Agenda: what is left of today in Outlook, with Today and Tomorrow. Read only.

const MAX_EVENTS = 30; // events one load reads, today and tomorrow together
const FROM_HOUR = 8; // the day ruler in extra large starts at 8 AM
const TO_HOUR = 20; // and ends at 8 PM

const OUTLOOK_HOSTS = ["outlook.office365.com", "outlook.office.com"];
const MINUTE = 60000;
const DAY = 86400000;
const STATUS_ROWS = ["moreResults", "totalResultCount", "truncated", "columnsNotRead"];

const ui = designSystem("blue");
const hidden = { privacy: true }; // titles blur when the iPhone is locked

const clean = value => (typeof value === "string" ? value.trim() : "");

// Calendar parts of a moment in a time zone.
function zoneParts(ms, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
  }).formatToParts(ms);
  const get = type => Number(parts.find(part => part.type === type).value);
  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour"),
    minute: get("minute"),
  };
}

const dayIn = (ms, timeZone) => {
  const { year, month, day } = zoneParts(ms, timeZone);
  return Date.UTC(year, month - 1, day) / DAY;
};
const minutesIn = (ms, timeZone) => {
  const { hour, minute } = zoneParts(ms, timeZone);
  return hour * 60 + minute;
};
const midnightBefore = (ms, timeZone) => ms - minutesIn(ms, timeZone) * MINUTE - (ms % MINUTE);

const timeOf = (ctx, ms) =>
  new Date(ms).toLocaleTimeString(ctx.locale, {
    hour: "numeric",
    minute: "2-digit",
    hour12: ctx.units.hours === 12,
    timeZone: ctx.timeZone,
  });
const hourName = (ctx, hour) =>
  ctx.units.hours === 12 ? `${hour % 12 || 12} ${hour < 12 ? "AM" : "PM"}` : `${hour}:00`;

// A Graph time is { dateTime, timeZone }. UTC or an offset gives the moment; any other zone
// is read as the widget's own.
function momentOf(value, timeZone) {
  const time = typeof value === "string" ? { dateTime: value } : (value ?? {});
  const text = clean(time.dateTime).replace(/(\.\d{3})\d+/, "$1");
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(text)) return NaN;
  if (/(Z|[+-]\d{2}:?\d{2})$/i.test(text)) return Date.parse(text);
  const asUtc = Date.parse(`${text}Z`);
  if (!time.timeZone || /^(UTC|Etc\/UTC|GMT)$/i.test(clean(time.timeZone))) return asUtc;
  const shown = zoneParts(asUtc, timeZone);
  const offset =
    Date.UTC(shown.year, shown.month - 1, shown.day, shown.hour, shown.minute) -
    (asUtc - (asUtc % MINUTE));
  return asUtc - offset;
}

const outlookLink = value => {
  const url = clean(value);
  return OUTLOOK_HOSTS.some(host => url.startsWith(`https://${host}/`)) && !/\s/.test(url)
    ? url
    : "";
};

// The connector sends events as JSON objects, one a line; a list or { data } is read too.
function readRows(reply) {
  if (Array.isArray(reply)) return reply;
  if (Array.isArray(reply?.data)) return reply.data;
  const text = clean(typeof reply === "string" ? reply : reply?.text);
  if (text.startsWith("[")) return JSON.parse(text);
  return text
    .split("\n")
    .filter(line => line.trim().startsWith("{"))
    .map(line => JSON.parse(line));
}

function readEvents(reply, timeZone) {
  const rows = readRows(reply).filter(row => row && typeof row === "object");
  const more = rows.some(row => row.moreResults || row.truncated);
  const events = rows
    .filter(row => !STATUS_ROWS.some(key => key in row) && !row.isCancelled)
    .map(row => {
      const allDay = Boolean(row.isAllDay);
      const startDate = /^(\d{4}-\d{2}-\d{2})/.exec(clean(row.start?.dateTime ?? row.start))?.[1];
      return {
        title: (clean(row.subject) || "Busy").slice(0, 160),
        place: clean(row.location?.displayName ?? row.location).slice(0, 60),
        start: momentOf(row.start, timeZone),
        end: momentOf(row.end, timeZone),
        allDay,
        day: allDay && startDate ? Date.parse(`${startDate}T00:00:00Z`) / DAY : NaN,
        url: outlookLink(row.webLink),
      };
    })
    .filter(event => (event.allDay ? !Number.isNaN(event.day) : event.end > event.start));
  return { events, more };
}

// The chosen day's events: all-day ones first, then the ones not over yet.
function agenda(ctx, dayOffset) {
  const today = dayIn(ctx.now, ctx.timeZone);
  const day = today + dayOffset;
  const onDay = event =>
    event.allDay
      ? event.day === day
      : dayIn(event.start, ctx.timeZone) === day && event.end > ctx.now;
  const events = ctx.state.events
    .filter(onDay)
    .sort((a, b) => Number(b.allDay) - Number(a.allDay) || (a.start || 0) - (b.start || 0));
  const count = `${events.length}${ctx.state.more ? "+" : ""}`;
  const title =
    events.length > 0
      ? `${count} ${events.length === 1 ? "event" : "events"}${dayOffset === 0 ? " left" : ""}`
      : dayOffset === 0
        ? "No more events"
        : "No events";
  return {
    today,
    day,
    dayOffset,
    events,
    title,
    date: new Date(ctx.now + dayOffset * DAY).toLocaleDateString(ctx.locale, {
      weekday: "long",
      month: "short",
      day: "numeric",
      timeZone: ctx.timeZone,
    }),
  };
}

const viewOf = ctx => (ctx.state.views?.[ctx.family] === "tomorrow" ? 1 : 0);
const isNow = (ctx, event) => !event.allDay && event.start <= ctx.now && event.end > ctx.now;

function whenText(ctx, event, short = false) {
  if (event.allDay) return "All day";
  if (isNow(ctx, event)) return short ? "Now" : `Now to ${timeOf(ctx, event.end)}`;
  return short
    ? timeOf(ctx, event.start)
    : `${timeOf(ctx, event.start)} to ${timeOf(ctx, event.end)}`;
}

const openEvent = (event, content) => (event.url ? Link(event.url, content) : content);

const eventTitle = (event, size, lines) =>
  ui.text(event.title, size, "semibold", { ...hidden, lineLimit: lines, ...fullWidth });

const timeText = (ctx, event, props = {}) =>
  ui.text(whenText(ctx, event), fontSize.caption, isNow(ctx, event) ? "semibold" : "regular", {
    ...hidden,
    color: ui.accent.text,
    ...props,
  });

// A row with a blue bar (full while under way), the title, then the time and place.
const eventRow = (ctx, event, height) =>
  openEvent(
    event,
    HStack(
      { spacing: 10, height, ...fullWidth },
      Capsule({
        fill: isNow(ctx, event) ? ui.accent.fill : ui.track,
        width: 4,
        height: height - 12,
        accentable: true,
      }),
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        eventTitle(event, fontSize.body, 1),
        HStack(
          { spacing: 6, ...fullWidth },
          timeText(ctx, event, plain),
          event.place
            ? ui.secondary(event.place, fontSize.caption, { ...hidden, ...fullWidth })
            : ui.space(0),
        ),
      ),
    ),
  );

function nothing(ctx, view) {
  if (ctx.state.loadedAt === 0) {
    return ctx.loadError
      ? ui.empty("cloud-slash", "Agenda not loaded", "Try again soon.")
      : ui.empty("calendar", "Agenda", "Loading");
  }
  return ui.empty(
    "calendar-check",
    view.title,
    view.dayOffset === 0 ? "Free for the rest of the day" : "Nothing in the calendar",
  );
}

const dayTabs = view =>
  ui.tabs(
    [
      ["today", "Today"],
      ["tomorrow", "Tomorrow"],
    ],
    view.dayOffset === 1 ? "tomorrow" : "today",
    "show",
  );

const refresh = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

function rowsIn(ctx, view, room, rowHeight, row) {
  if (view.events.length === 0) return nothing(ctx, view);
  let count = ui.rowsThatFit(room, rowHeight, view.events.length);
  if (count < view.events.length) count = ui.rowsThatFit(room - 16, rowHeight, view.events.length);
  const more = view.events.length - count;
  return VStack(
    { spacing: 0, ...fullWidth },
    view.events.slice(0, count).map(event => row(event, rowHeight)),
    more > 0 ? ui.tertiary(`${more} more`, fontSize.caption, fullWidth) : null,
    ui.space(0),
  );
}

// The day as a ruler from FROM_HOUR to TO_HOUR, a block per event, and a line for now.
function ruler(ctx, view) {
  const span = (TO_HOUR - FROM_HOUR) * 60;
  const midnight = midnightBefore(ctx.now, ctx.timeZone) + view.dayOffset * DAY;
  const at = ms => toShare(((ms - midnight) / MINUTE - FROM_HOUR * 60) / span);
  const blocks = view.events
    .filter(event => !event.allDay)
    .flatMap(event => {
      const from = at(event.start);
      const to = Math.max(from + 0.015, at(event.end));
      return [["M", from, 0], ["L", to, 0], ["L", to, 1], ["L", from, 1], ["Z"]];
    });
  const now = at(ctx.now);
  const hours = [
    FROM_HOUR,
    FROM_HOUR + (TO_HOUR - FROM_HOUR) / 3,
    FROM_HOUR + ((TO_HOUR - FROM_HOUR) * 2) / 3,
    TO_HOUR,
  ];
  return VStack(
    { spacing: 6, ...fullWidth },
    ZStack(
      { height: 20, maxWidth: "infinity", clip: "capsule" },
      Rectangle({ fill: ui.track }),
      blocks.length > 0
        ? Path({ d: blocks, fill: ui.accent.fill, accentable: true, ...stretch, ...hidden })
        : null,
      view.dayOffset === 0 && now > 0 && now < 1
        ? Path({
            d: [["M", now, 0], ["L", now + 0.006, 0], ["L", now + 0.006, 1], ["L", now, 1], ["Z"]],
            fill: palette.label,
            ...stretch,
          })
        : null,
    ),
    HStack(
      { spacing: 0, ...fullWidth },
      hours.map((hour, index) => [
        index > 0 ? ui.space(0) : null,
        ui.tertiary(hourName(ctx, Math.round(hour))),
      ]),
    ),
  );
}

// Small: today only. The count, then the next event with its time and place.
function renderSmall(ctx) {
  const view = agenda(ctx, 0);
  const next = view.events[0];
  if (!next) return VStack({ ...ui.root, spacing: 0 }, nothing(ctx, view));
  return VStack(
    { ...ui.root, align: "leading", spacing: 4 },
    ui.text(view.title, fontSize.body, "bold", {
      contentTransition: "numericText",
      minScale: 0.85,
    }),
    ui.space(4),
    openEvent(next, eventTitle(next, fontSize.body, 2)),
    next.place ? ui.secondary(next.place, fontSize.caption, hidden) : null,
    HStack(
      { spacing: 6, ...fullWidth },
      Capsule({ fill: ui.accent.fill, width: 4, height: 16, accentable: true }),
      timeText(ctx, next, { minScale: 0.8 }),
    ),
  );
}

function renderMedium(ctx, view) {
  const row = (event, height) =>
    openEvent(
      event,
      HStack(
        { spacing: 8, height, ...fullWidth },
        ui.text(whenText(ctx, event, true), fontSize.caption, "semibold", {
          ...hidden,
          color: ui.accent.text,
          width: 66,
          frameAlign: "leading",
        }),
        eventTitle(event, fontSize.caption, 2),
      ),
    );
  return VStack(
    { ...ui.root, align: "leading", spacing: 6 },
    HStack({ spacing: 8, ...fullWidth }, dayTabs(view), refresh()),
    rowsIn(ctx, view, ctx.height - 40 - 46, 36, row),
  );
}

function renderLarge(ctx, view) {
  const extraLarge = ctx.family === "extraLarge";
  const top = extraLarge ? 80 + 12 + 40 + 16 : 0;
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack({ spacing: 8, ...fullWidth }, dayTabs(view), refresh()),
    ui.gap(8),
    extraLarge ? [ui.hero(view.date, view.title), ui.gap(12), ruler(ctx, view), ui.gap(16)] : null,
    ui.header(extraLarge ? (view.dayOffset === 0 ? "Today" : "Tomorrow") : view.title),
    ui.gap(4),
    rowsIn(ctx, view, ctx.height - 40 - 48 - 22 - top, 48, (event, height) =>
      eventRow(ctx, event, height),
    ),
  );
}

// The next event today that is not over.
const nextToday = ctx => {
  const today = dayIn(ctx.now, ctx.timeZone);
  return ctx.state.events.find(
    event => !event.allDay && dayIn(event.start, ctx.timeZone) === today && event.end > ctx.now,
  );
};

widget = {
  layout: 2,
  initialState: { events: [], more: false, loadedAt: 0, views: {} },
  refreshMinutes: 30,

  async load(ctx) {
    const from = midnightBefore(ctx.now, ctx.timeZone);
    const iso = ms => new Date(ms).toISOString().slice(0, 19);
    const reply = await connector.call("outlook_calendar_search", {
      query: "*",
      afterDateTime: iso(from),
      beforeDateTime: iso(from + 2 * DAY + 3600000),
      limit: MAX_EVENTS + 1,
    });
    const { events, more } = readEvents(reply, ctx.timeZone);
    events.sort((a, b) => Number(b.allDay) - Number(a.allDay) || (a.start || 0) - (b.start || 0));
    return {
      events: events.slice(0, MAX_EVENTS),
      more: more || events.length > MAX_EVENTS,
      loadedAt: ctx.now,
    };
  },

  // Redraw as today's events start and end, and just after midnight.
  timeline(ctx) {
    const midnight = midnightBefore(ctx.now, ctx.timeZone) + DAY + 1000;
    const moments = ctx.state.events
      .filter(event => !event.allDay)
      .flatMap(event => [event.start, event.end])
      .filter(at => at > ctx.now && at < midnight)
      .sort((a, b) => a - b)
      .slice(0, 24);
    return [...new Set([...moments, midnight])].map(at => ({ at, state: {} }));
  },

  actions: {
    // Today or Tomorrow, for the size that was tapped. Both days are already loaded.
    show(ctx, args) {
      ctx.state.views = {
        ...ctx.state.views,
        [ctx.family]: args?.value === "tomorrow" ? "tomorrow" : "today",
      };
    },
    async refresh(ctx) {
      Object.assign(ctx.state, await widget.load(ctx));
    },
  },

  render(ctx) {
    if (ctx.family === "small") return renderSmall(ctx);
    const view = agenda(ctx, viewOf(ctx));
    if (ctx.family === "medium") return renderMedium(ctx, view);
    return renderLarge(ctx, view);
  },

  lockScreen: {
    circular: ctx => {
      const today = dayIn(ctx.now, ctx.timeZone);
      const left = ctx.state.events.filter(
        event => !event.allDay && dayIn(event.start, ctx.timeZone) === today && event.end > ctx.now,
      ).length;
      return VStack(
        { spacing: 0 },
        Icon("calendar", { font: 17, label: "Events left today" }),
        Text(ctx.state.loadedAt ? String(left) : "-", { font: 20, weight: "bold", lineLimit: 1 }),
      );
    },
    rectangular: ctx => {
      const next = nextToday(ctx);
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(next && next.start <= ctx.now ? "Now" : "Next", {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
        }),
        Text(!ctx.state.loadedAt ? "Not loaded yet" : next ? next.title : "No more events today", {
          font: 15,
          lineLimit: 1,
          ...(next ? hidden : {}),
        }),
        next
          ? Text(`${timeOf(ctx, next.start)} to ${timeOf(ctx, next.end)}`, {
              font: 15,
              lineLimit: 1,
              ...hidden,
            })
          : null,
      );
    },
    inline: ctx => {
      const next = nextToday(ctx);
      return Text(
        !ctx.state.loadedAt
          ? "Outlook agenda"
          : next
            ? `${timeOf(ctx, next.start)} ${next.title}`
            : "No more events today",
        next ? hidden : {},
      );
    },
  },
};
