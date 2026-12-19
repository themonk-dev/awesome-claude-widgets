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

// Trip Countdown: days to your next trip from Google Calendar, with its name and dates.

// An all-day event of 2 or more days is a trip. A shorter one is a trip when its title has one of these words.
const WORDS = /\b(trip|travel|flight|holiday|vacation|getaway|weekend away)\b/i;
const AHEAD = 180; // how many days ahead to look
const KEEP = 12;
const PAGES = 3;
const EVENT_LINK = /^https:\/\/www\.google\.com\/calendar\/event\?[^\s\\]+$/;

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

const dayOfText = text =>
  typeof text === "string" && /^\d{4}-\d{2}-\d{2}$/.test(text)
    ? Date.parse(`${text}T00:00:00Z`) / DAY
    : NaN;
const textOfDay = dayIndex => new Date(dayIndex * DAY).toISOString().slice(0, 10);
const days = count => (count === 1 ? "1 day" : `${count} days`);

function span(trip, locale, long) {
  const format = long
    ? { weekday: "short", day: "numeric", month: "short" }
    : { day: "numeric", month: "short" };
  if (trip.end - trip.start > 1) {
    return `${dayName(trip.start, locale, format)} to ${dayName(trip.end - 1, locale, format)}`;
  }
  return dayName(
    trip.start,
    locale,
    long ? { weekday: "long", day: "numeric", month: "short" } : format,
  );
}

// Up to PAGES pages of events. A later page that fails leaves the count marked with a plus.
async function readEvents(input) {
  const seen = new Map();
  let token = null;
  let more = false;
  for (let page = 0; page < PAGES; page++) {
    let reply;
    try {
      reply = await connector.call("list_events", token ? { ...input, pageToken: token } : input);
    } catch (error) {
      if (page === 0) throw error;
      more = true;
      break;
    }
    const data = replyData(reply);
    // Google leaves the list out when there is no event.
    if (data && data.events === undefined && !data.nextPageToken && data.timeZone) break;
    if (!Array.isArray(data?.events)) throw new Error("list_events gave another shape");
    for (const event of data.events) if (event?.id !== undefined) seen.set(String(event.id), event);
    token =
      typeof data.nextPageToken === "string" && data.nextPageToken ? data.nextPageToken : null;
    more = Boolean(token);
    if (!token) break;
  }
  return { events: [...seen.values()], more };
}

const declined = event =>
  Array.isArray(event.attendees) &&
  event.attendees.some(person => person?.self && person.responseStatus === "declined");

// Trips from events. Overlapping events make one trip that takes the longest one's name.
function tripsOf(events, timeZone) {
  const found = [];
  for (const event of events) {
    if (!event || event.status === "cancelled" || declined(event)) continue;
    const allDay = typeof event.start?.date === "string";
    const start = allDay
      ? dayOfText(event.start.date)
      : dayNumber(Date.parse(event.start?.dateTime), timeZone);
    const end = allDay
      ? dayOfText(event.end?.date)
      : dayNumber(Date.parse(event.end?.dateTime) - 1, timeZone) + 1;
    const name = String(event.summary ?? "").trim();
    if (!(end > start) || !((allDay && end - start >= 2) || WORDS.test(name))) continue;
    const url =
      typeof event.htmlLink === "string" && EVENT_LINK.test(event.htmlLink) ? event.htmlLink : "";
    found.push({ id: String(event.id), name: (name || "Trip").slice(0, 100), start, end, url });
  }
  found.sort((a, b) => a.start - b.start || b.end - a.end);
  const trips = [];
  for (const trip of found) {
    const last = trips.at(-1);
    if (last && trip.start < last.end) {
      if (trip.end - trip.start > last.end - last.start)
        Object.assign(last, { id: trip.id, name: trip.name, url: trip.url });
      last.end = Math.max(last.end, trip.end);
    } else {
      trips.push({ ...trip });
    }
  }
  return trips.slice(0, KEEP);
}

async function loadTrips(ctx) {
  const today = dayNumber(ctx.now, ctx.timeZone);
  const { events, more } = await readEvents({
    startTime: `${textOfDay(today)}T00:00:00`,
    endTime: `${textOfDay(today + AHEAD)}T00:00:00`,
    pageSize: 100,
    orderBy: "startTime",
  });
  return { trips: tripsOf(events, ctx.timeZone), more, loaded: true };
}

// Everything one render needs: the trips ahead, the one shown and how far off it is.
function view(ctx) {
  const today = dayNumber(ctx.now, ctx.timeZone);
  const list = ctx.state.trips.filter(trip => trip.end > today);
  const index = Math.max(
    0,
    list.findIndex(trip => trip.id === ctx.state.pick),
  );
  const trip = list[index] ?? null;
  const away = trip ? trip.start - today : 0;
  let count = "";
  let note = "";
  if (trip && away > 1) [count, note] = [days(away), "to go"];
  else if (trip && away >= 0) [count, note] = [away === 1 ? "Tomorrow" : "Today", "it starts"];
  else if (trip)
    [count, note] = [`Day ${today - trip.start + 1} of ${trip.end - trip.start}`, "of the trip"];
  return { today, list, index, trip, away, count, note, many: list.length > 1 };
}

function soon(v, trip) {
  const away = trip.start - v.today;
  if (away <= 0) return "Now";
  return away === 1 ? "Tomorrow" : `In ${days(away)}`;
}

const opener = (trip, content) => (trip.url ? Link(trip.url, content) : content);
const showNext = v => (v.many ? ui.quietButton("next", { title: "Show next" }) : null);
const refresh = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });
const countText = (v, size) =>
  ui.text(v.count, size, "bold", {
    color: ui.accent.text,
    accentable: true,
    contentTransition: "numericText",
    minScale: 0.7,
  });

const named = (ctx, v, lines = 1) =>
  opener(
    v.trip,
    VStack(
      { align: "leading", spacing: 2, ...fullWidth },
      ui.text(v.trip.name, fontSize.title, "semibold", {
        lineLimit: lines,
        privacy: true,
        ...fullWidth,
      }),
      ui.secondary(span(v.trip, ctx.locale, true)),
    ),
  );

function tripRows(ctx, v, room) {
  const shown = v.list.slice(0, ui.rowsThatFit(room - 24, 48, v.list.length));
  const title = `${v.list.length}${ctx.state.more ? "+" : ""} ${v.list.length === 1 ? "trip" : "trips"} ahead`;
  return VStack(
    { spacing: 0, ...fullWidth },
    ui.header(title, { icon: "suitcase-rolling" }),
    // Trip names and places are private: the Lock Screen and screen shares hide them.
    shown.map(trip =>
      opener(
        trip,
        VStack(
          { spacing: 0, privacy: true, ...fullWidth },
          ui.row(trip.name, {
            lead: ui.badge(
              trip === v.trip ? "airplane-tilt" : "suitcase-rolling",
              trip === v.trip ? "Shown trip" : "Trip",
              {
                done: trip !== v.trip,
              },
            ),
            detail: span(trip, ctx.locale, false),
            value: soon(v, trip),
            height: 48,
          }),
        ),
      ),
    ),
  );
}

// Eight weeks from this Monday, a dot a day: the shown trip full, other trips faint.
function weeks(v) {
  const first = v.today - ((v.today + 3) % 7);
  const inTrip = (trip, dayIndex) => trip && dayIndex >= trip.start && dayIndex < trip.end;
  const data = Array.from({ length: 56 }, (_, index) => {
    const dayIndex = first + index;
    if (inTrip(v.trip, dayIndex)) return 1;
    return v.list.some(trip => inTrip(trip, dayIndex)) ? 0.35 : 0;
  });
  return VStack(
    { align: "leading", spacing: 8, ...fullWidth },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text("Next 8 weeks", fontSize.body, "semibold", fullWidth),
      ui.tertiary("A dot a day"),
    ),
    Dots({
      data,
      columns: 14,
      gap: 0.3,
      color: ui.accent.fill,
      today: v.today - first,
      maxWidth: "infinity",
      label: "Trip days in the next 8 weeks",
    }),
  );
}

function renderEmpty(ctx) {
  let content = ui.empty("airplane-tilt", "Opening", "Your calendar");
  if (ctx.loadError && !ctx.state.loaded)
    content = ui.empty("cloud-slash", "Not loaded", "Your calendar didn't answer");
  else if (ctx.state.loaded) {
    content = ui.empty(
      "suitcase-rolling",
      "No trip yet",
      ctx.state.more ? "None in the events read" : `Next ${Math.round(AHEAD / 30)} months`,
    );
  }
  return VStack({ ...ui.root, spacing: 8 }, content, ctx.family === "small" ? null : refresh());
}

function renderSmall(ctx, v) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    HStack(
      { spacing: 8, align: "top", ...fullWidth },
      ui.text(v.trip.name, fontSize.body, "semibold", {
        lineLimit: 2,
        privacy: true,
        ...fullWidth,
      }),
      ui.iconButton("next", { icon: "arrow-right", label: "Next trip", enabled: v.many }),
    ),
    ui.space(0),
    countText(v, v.away > 1 ? fontSize.hero : 20),
    ui.secondary(span(v.trip, ctx.locale, false), fontSize.caption),
  );
}

function renderMedium(ctx, v) {
  return HStack(
    { ...ui.root, spacing: 12 },
    VStack(
      { align: "leading", spacing: 0, ...stretch },
      ui.secondary(v.away > 1 ? "Next trip in" : "Next trip"),
      countText(v, fontSize.hero),
      ui.space(0),
      named(ctx, v),
    ),
    VStack(
      { align: "trailing", spacing: 0, width: 96, maxHeight: "infinity" },
      refresh(),
      ui.space(0),
      ui.icon("airplane-tilt", 40, "Trip"),
      ui.space(0),
      showNext(v),
    ),
  );
}

function renderLarge(ctx, v) {
  const extraLarge = ctx.family === "extraLarge";
  const top = 32 + 44 + 46 + 12 + (extraLarge ? 100 : 0);
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.secondary("Next trip", fontSize.body, fullWidth),
      showNext(v),
      refresh(),
    ),
    HStack(
      { spacing: 8, align: "firstTextBaseline", ...fullWidth },
      countText(v, fontSize.hero),
      ui.secondary(v.note, fontSize.body, fullWidth),
    ),
    named(ctx, v),
    ui.gap(12),
    extraLarge ? [weeks(v), ui.gap(16)] : null,
    tripRows(ctx, v, ctx.height - 40 - top),
    ui.space(0),
  );
}

widget = {
  layout: 2,
  initialState: { trips: [], pick: "", more: false, loaded: false },
  refreshMinutes: 180,

  load: loadTrips,
  timeline: ctx => midnights(ctx, 3),

  actions: {
    async refresh(ctx) {
      Object.assign(ctx.state, await loadTrips(ctx));
    },
    // Flips to the next trip, and wraps round.
    next(ctx) {
      const v = view(ctx);
      if (v.list.length) ctx.state.pick = v.list[(v.index + 1) % v.list.length].id;
    },
  },

  render(ctx) {
    const v = view(ctx);
    if (!v.trip) return renderEmpty(ctx);
    if (ctx.family === "small") return renderSmall(ctx, v);
    if (ctx.family === "medium") return renderMedium(ctx, v);
    return renderLarge(ctx, v);
  },

  lockScreen: {
    circular: ctx => {
      const v = view(ctx);
      return VStack(
        { spacing: 0 },
        Icon("airplane-tilt", { font: 15, label: "Next trip" }),
        Text(!v.trip ? "None" : v.away > 0 ? `${v.away}d` : "Now", {
          font: 17,
          weight: "bold",
          minScale: 0.6,
        }),
      );
    },
    rectangular: ctx => {
      const v = view(ctx);
      let line = ctx.state.loaded ? "None planned" : "Opening";
      if (v.trip) line = v.away > 1 ? `In ${days(v.away)}` : v.count;
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(v.trip ? v.trip.name : "Next trip", {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
          minScale: 0.6,
          privacy: Boolean(v.trip),
        }),
        Text(line, { font: 15, lineLimit: 1 }),
        v.trip ? Text(span(v.trip, ctx.locale, false), { font: 15, lineLimit: 1 }) : null,
      );
    },
    inline: ctx => {
      const v = view(ctx);
      if (!v.trip) return Text("No trip planned");
      return Text(v.away > 1 ? `${days(v.away)} to ${v.trip.name}` : `${v.count}, ${v.trip.name}`, {
        lineLimit: 1,
        minScale: 0.6,
        privacy: true,
      });
    },
  },
};
