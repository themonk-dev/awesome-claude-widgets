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

// Family Agenda: today's and tomorrow's events from a shared family calendar.

// "primary" is your own calendar. For a shared one, use its Calendar ID from Google Calendar
// settings, under Integrate calendar. It ends in @group.calendar.google.com.
const CALENDAR = "primary";
const DAY_START = 7; // the day line in extra large runs from 7 AM
const DAY_END = 21; // to 9 PM

const MINUTE = 60000;
const DAY = 86400000;
const MAX_EVENTS = 30;
const EVENT_LINK = /^https:\/\/www\.google\.com\/calendar\/event\?[^\s\\]+$/;
const SKIPPED_TYPES = /^(focus_?time|working_?location|out_?of_?office)$/i;

const ui = designSystem("pink");
const hidden = { privacy: true }; // titles blur when the iPhone is locked

// Days since 1970 on the calendar in the widget's time zone, and minutes since that midnight.
function zoneDay(ms, timeZone) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(ms);
  const part = type => Number(parts.find(item => item.type === type).value);
  return {
    day: Date.UTC(part("year"), part("month") - 1, part("day")) / DAY,
    minutes: part("hour") * 60 + part("minute"),
  };
}

const dayOfDate = text => Date.parse(`${text}T00:00:00Z`) / DAY;
const isoDate = day => new Date(day * DAY).toISOString().slice(0, 10);
const dateText = (ctx, day, options) =>
  new Date(day * DAY).toLocaleDateString(ctx.locale, { ...options, timeZone: "UTC" });
const timeOf = (ctx, ms) =>
  new Date(ms).toLocaleTimeString(ctx.locale, {
    hour: "numeric",
    minute: "2-digit",
    hour12: ctx.units.hours === 12,
    timeZone: ctx.timeZone,
  });
const hourName = (ctx, hour) =>
  ctx.units.hours === 12 ? `${hour % 12 || 12} ${hour < 12 ? "AM" : "PM"}` : `${hour}:00`;

const eventCount = count => `${count} ${count === 1 ? "event" : "events"}`;

function length(start, end) {
  const minutes = Math.round((end - start) / MINUTE);
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)} h${rest ? ` ${rest} min` : ""}`;
}

// The connector may wrap its reply in { data }.
const bodyOf = reply =>
  reply && typeof reply === "object" && "data" in reply ? reply.data : reply;

// Events from list_events. Cancelled, declined, focus and location blocks are left out.
function readEvents(body, timeZone) {
  if (body?.events === undefined && body?.timeZone) return []; // Google leaves the list out when empty
  if (!Array.isArray(body?.events)) throw new Error("list_events gave an unexpected reply");
  const declined = event =>
    Array.isArray(event.attendees) &&
    event.attendees.some(person => person?.self && person.responseStatus === "declined");
  return body.events
    .filter(
      event => event && event.status !== "cancelled" && !SKIPPED_TYPES.test(event.eventType ?? ""),
    )
    .filter(event => !declined(event))
    .map(event => {
      const allDay = typeof event.start?.date === "string";
      const start = allDay ? dayOfDate(event.start.date) * DAY : Date.parse(event.start?.dateTime);
      const end = allDay ? dayOfDate(event.end?.date) * DAY : Date.parse(event.end?.dateTime);
      return {
        title: String(event.summary || "Busy").slice(0, 120),
        allDay,
        start,
        end,
        firstDay: allDay ? start / DAY : zoneDay(start, timeZone).day,
        lastDay: allDay ? end / DAY - 1 : zoneDay(end - 1, timeZone).day,
        link: EVENT_LINK.test(event.htmlLink ?? "") ? event.htmlLink : "",
      };
    })
    .filter(event => event.end > event.start && event.lastDay >= event.firstDay)
    .sort((a, b) => b.allDay - a.allDay || a.start - b.start)
    .slice(0, MAX_EVENTS);
}

// What the sizes draw for the chosen day.
function agenda(ctx, dayOffset = ctx.state.dayOffset) {
  const today = zoneDay(ctx.now, ctx.timeZone).day;
  const day = today + (dayOffset === 1 ? 1 : 0);
  const events = ctx.state.events.filter(event => event.firstDay <= day && event.lastDay >= day);
  return {
    day,
    tomorrow: dayOffset === 1,
    loaded: ctx.state.loadedAt > 0,
    events,
    left: events.filter(event => event.allDay || event.end > ctx.now),
    word: dayOffset === 1 ? "Tomorrow" : "Today",
    date: dateText(ctx, day, { weekday: "long", day: "numeric", month: "short" }),
  };
}

const isPast = (ctx, event) => !event.allDay && event.end <= ctx.now;

function startText(ctx, event) {
  if (event.allDay) return "All day";
  if (event.start <= ctx.now && event.end > ctx.now) return "Now";
  return timeOf(ctx, event.start);
}

function detailText(ctx, event) {
  if (!event.allDay) return length(event.start, event.end);
  return event.lastDay > event.firstDay
    ? `Until ${dateText(ctx, event.lastDay, { weekday: "short" })}`
    : "";
}

const openEvent = (event, content) => (event.link ? Link(event.link, content) : content);

// A row: the start time in pink, grey once over, how long under it, then the title.
const eventRow = (ctx, event, height) => {
  const past = isPast(ctx, event);
  return openEvent(
    event,
    HStack(
      { spacing: 12, height, ...fullWidth },
      VStack(
        { align: "leading", spacing: 2, width: 76 },
        ui.text(startText(ctx, event), fontSize.body, "semibold", {
          ...plain,
          color: past ? palette.tertiaryLabel : ui.accent.text,
          accentable: !past,
          minScale: 0.8,
        }),
        ui.tertiary(detailText(ctx, event) || " ", fontSize.caption, { minScale: 0.8 }),
      ),
      ui.text(event.title, fontSize.body, "semibold", {
        ...hidden,
        ...fullWidth,
        lineLimit: height < 44 ? 1 : 2,
        color: past ? palette.tertiaryLabel : palette.label,
      }),
    ),
  );
};

function nothing(ctx, view) {
  if (!view.loaded) {
    return ui.empty(
      "calendar",
      ctx.loadError ? "Calendar not loaded" : "Family calendar",
      ctx.loadError ? "Try again soon." : "Loading",
    );
  }
  return ui.empty(
    "calendar-check",
    "Nothing planned",
    view.tomorrow ? "for tomorrow" : "for the rest of today",
  );
}

const dayTabs = view =>
  ui.tabs(
    [
      [0, "Today"],
      [1, "Tomorrow"],
    ],
    view.tomorrow ? 1 : 0,
    "show",
  );

const refresh = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });

function eventRows(ctx, view, room, rowHeight) {
  if (view.events.length === 0) return nothing(ctx, view);
  const total = view.events.length;
  let count = ui.rowsThatFit(room, rowHeight, total);
  if (count < total) count = ui.rowsThatFit(room - 16, rowHeight, total); // room for "N more"
  const more = view.events.length - count;
  return VStack(
    { spacing: 0, ...fullWidth },
    view.events.slice(0, count).map(event => eventRow(ctx, event, rowHeight)),
    more > 0 ? ui.tertiary(`${more} more`, fontSize.caption, fullWidth) : null,
    ui.space(0),
  );
}

// The day as a line from DAY_START to DAY_END, each timed event a block on it, and now as a mark.
function dayLine(ctx, view) {
  const span = (DAY_END - DAY_START) * 60;
  const at = minutes => toShare((minutes - DAY_START * 60) / span);
  const blocks = view.events
    .filter(event => !event.allDay)
    .slice(0, 12)
    .flatMap(event => {
      const start = event.firstDay < view.day ? 0 : zoneDay(event.start, ctx.timeZone).minutes;
      const end =
        event.lastDay > view.day ? 1440 : zoneDay(event.end - 1, ctx.timeZone).minutes + 1;
      const from = at(start);
      const to = Math.max(from + 0.02, at(end));
      return [["M", from, 0], ["L", to, 0], ["L", to, 1], ["L", from, 1], ["Z"]];
    });
  const now = at(zoneDay(ctx.now, ctx.timeZone).minutes);
  const labels = [DAY_START, DAY_START + 4, DAY_START + 8, DAY_START + 12, DAY_END];
  return VStack(
    { spacing: 6, ...fullWidth },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text("The day", fontSize.body, "semibold", fullWidth),
      ui.tertiary(eventCount(view.events.length)),
    ),
    ZStack(
      { height: 14, maxWidth: "infinity" },
      Capsule({ fill: ui.track, height: 6, maxWidth: "infinity" }),
      blocks.length > 0 ? Path({ d: blocks, fill: ui.accent.fill, ...stretch, ...hidden }) : null,
      view.tomorrow
        ? null
        : Path({
            d: [
              ["M", now, 0],
              ["L", Math.min(1, now + 0.006), 0],
              ["L", Math.min(1, now + 0.006), 1],
              ["L", now, 1],
              ["Z"],
            ],
            fill: palette.label,
            ...stretch,
          }),
    ),
    HStack(
      { spacing: 0, ...fullWidth },
      labels.map((hour, index) =>
        index < labels.length - 1
          ? ui.tertiary(hourName(ctx, hour), fontSize.caption, fullWidth)
          : ui.tertiary(hourName(ctx, hour)),
      ),
    ),
  );
}

// Small: the next event's time as the hero; the arrow switches the day.
function renderSmall(ctx, view) {
  const next = view.left[0] ?? view.events[0];
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text(view.word, fontSize.body, "semibold", fullWidth),
      ui.tertiary(view.loaded ? eventCount(view.events.length) : ""),
    ),
    ui.space(6),
    next
      ? openEvent(
          next,
          VStack(
            { align: "leading", spacing: 4, ...fullWidth },
            ui.text(startText(ctx, next), 20, "bold", {
              color: isPast(ctx, next) ? palette.tertiaryLabel : ui.accent.text,
              accentable: true,
              minScale: 0.8,
            }),
            ui.text(next.title, fontSize.body, "semibold", { ...hidden, lineLimit: 2 }),
          ),
        )
      : VStack(
          { align: "leading", spacing: 4, ...fullWidth },
          ui.text(view.loaded ? "Free" : ctx.loadError ? "Not loaded" : "Loading", 20, "bold", {
            color: ui.accent.text,
          }),
          ui.secondary(view.loaded ? "Nothing planned" : "Family calendar"),
        ),
    ui.space(6),
    ui.iconButton("show", {
      icon: view.tomorrow ? "arrow-left" : "arrow-right",
      label: view.tomorrow ? "Show today" : "Show tomorrow",
    }),
  );
}

function renderMedium(ctx, view) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 4 },
    HStack(
      { spacing: 8, height: 32, ...fullWidth },
      ui.text(view.word, fontSize.body, "semibold"),
      ui.tertiary(view.date, fontSize.caption, { ...fullWidth, minScale: 0.8 }),
      ui.quietButton("show", { title: view.tomorrow ? "Today" : "Tomorrow" }),
    ),
    eventRows(ctx, view, ctx.height - 40 - 36, 36),
  );
}

function renderLarge(ctx, view) {
  const extraLarge = ctx.family === "extraLarge";
  const line = extraLarge ? 82 : 0;
  return VStack(
    { ...ui.root, align: "leading", spacing: 8 },
    HStack({ spacing: 8, ...fullWidth }, dayTabs(view), refresh()),
    extraLarge ? VStack({ padding: { vertical: 8 }, ...fullWidth }, dayLine(ctx, view)) : null,
    ui.text(
      view.loaded ? `${eventCount(view.events.length)}, ${view.date}` : view.date,
      fontSize.title,
      "semibold",
      {
        ...fullWidth,
        minScale: 0.8,
      },
    ),
    eventRows(ctx, view, ctx.height - 40 - 40 - 33 - line - 16, 48),
  );
}

widget = {
  layout: 2,
  initialState: { events: [], loadedAt: 0, dayOffset: 0 },
  refreshMinutes: 30,

  async load(ctx) {
    const today = zoneDay(ctx.now, ctx.timeZone).day;
    const input = {
      startTime: `${isoDate(today)}T00:00:00`,
      endTime: `${isoDate(today + 2)}T00:00:00`,
      pageSize: 40,
      orderBy: "startTime",
      ...(CALENDAR === "primary" ? {} : { calendarId: CALENDAR }),
    };
    const reply = bodyOf(await connector.call("list_events", input));
    return { events: readEvents(reply, ctx.timeZone), loadedAt: ctx.now };
  },

  // Redraw as events start and end, and at midnight.
  timeline(ctx) {
    const { minutes } = zoneDay(ctx.now, ctx.timeZone);
    const midnight = ctx.now - (ctx.now % MINUTE) + (1440 - minutes) * MINUTE + 1000;
    const moments = ctx.state.events
      .filter(event => !event.allDay)
      .flatMap(event => [event.start, event.end]);
    return [...new Set([...moments, midnight])]
      .filter(at => at > ctx.now)
      .sort((a, b) => a - b)
      .slice(0, 24)
      .map(at => ({ at, state: {} }));
  },

  actions: {
    // Tabs pass { value }; the small and medium buttons switch to the other day.
    show(ctx, args) {
      const chosen = Number(args?.value);
      ctx.state.dayOffset =
        chosen === 0 || chosen === 1 ? chosen : 1 - (ctx.state.dayOffset === 1 ? 1 : 0);
    },
    async refresh(ctx) {
      Object.assign(ctx.state, await widget.load(ctx));
    },
  },

  render(ctx) {
    const view = agenda(ctx);
    if (ctx.family === "small") return renderSmall(ctx, view);
    if (ctx.family === "medium") return renderMedium(ctx, view);
    return renderLarge(ctx, view);
  },

  lockScreen: {
    circular: ctx => {
      const view = agenda(ctx, 0);
      return VStack(
        { spacing: 0 },
        Icon("calendar", { font: 15, label: "Family events left today" }),
        Text(view.loaded ? String(view.left.length) : "-", {
          font: 20,
          weight: "bold",
          lineLimit: 1,
        }),
      );
    },
    rectangular: ctx => {
      const view = agenda(ctx, 0);
      const next = view.left[0];
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text("Family today", { font: 15, weight: "semibold", lineLimit: 1 }),
        next
          ? Text(next.title, { font: 15, lineLimit: 1, ...hidden })
          : Text(view.loaded ? "Nothing planned" : "Loading", { font: 15, lineLimit: 1 }),
        next
          ? Text(
              `${startText(ctx, next)}${view.left.length > 1 ? `, ${view.left.length - 1} more` : ""}`,
              {
                font: 15,
                lineLimit: 1,
              },
            )
          : null,
      );
    },
    inline: ctx => {
      const view = agenda(ctx, 0);
      return Text(view.loaded ? `${eventCount(view.left.length)} left today` : "Family calendar");
    },
  },
};
