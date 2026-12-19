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

// Next Meeting Directions: where your next in-person meeting is and when it starts. Go opens
// directions in Apple Maps; a tap on the meeting opens it in Google Calendar.

const MODE = "w"; // how Maps plans the way: "w" walk, "d" drive, "r" public transport
const KEEP = 12;
const MINUTE = 60000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const HAND_OVER = 10 * MINUTE; // the next meeting takes over this long before it starts

const ui = designSystem("blue");
const EVENT_LINK = /^https:\/\/www\.google\.com\/calendar\/event\?[^\s\\]*$/;

// A place counts as in person when it is no link and names no video service.
const inPerson = place =>
  Boolean(place) &&
  !/https?:|zoom\.us|meet\.google|teams\.microsoft|^\s*(online|virtual|video call)\s*$/i.test(
    place,
  );

// Wall time with no offset, as list_events takes it.
const wallTime = (ms, timeZone) =>
  `${new Intl.DateTimeFormat("sv-SE", { timeZone, dateStyle: "short", timeStyle: "short" }).format(ms).replace(" ", "T")}:00`;

// Days since 1970 of a moment's calendar day in the widget's time zone.
function dayNumber(ms, timeZone) {
  const [year, month, day] = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .format(ms)
    .split("-")
    .map(Number);
  return Math.round(Date.UTC(year, month - 1, day) / DAY);
}

// In-person meetings only: no declined, cancelled, all-day, focus or out-of-office events.
function readMeetings(reply) {
  const body = reply?.data ?? reply;
  if (body?.events === undefined && body?.timeZone && !body.nextPageToken)
    return { list: [], more: false };
  if (!Array.isArray(body?.events)) throw new Error("list_events gave an unexpected reply");
  const list = body.events
    .filter(
      event =>
        event?.start?.dateTime &&
        event.status !== "cancelled" &&
        /^default$/i.test(event.eventType ?? "default") &&
        !(event.attendees ?? []).some(
          person => person?.self && person.responseStatus === "declined",
        ),
    )
    .map(event => {
      const where =
        typeof event.location === "string"
          ? event.location.replace(/\s+/g, " ").trim().slice(0, 160)
          : "";
      const comma = where.indexOf(",");
      return {
        title: String(event.summary ?? "No title").slice(0, 120),
        where,
        place: comma > 0 ? where.slice(0, comma) : where,
        start: Date.parse(event.start.dateTime),
        end: Date.parse(event.end?.dateTime),
        link: EVENT_LINK.test(event.htmlLink ?? "") ? event.htmlLink : "",
      };
    })
    .filter(meeting => inPerson(meeting.where) && meeting.end > meeting.start)
    .sort((a, b) => a.start - b.start);
  return { list, more: Boolean(body.nextPageToken) };
}

const mapsLink = meeting =>
  `https://maps.apple.com/?daddr=${encodeURIComponent(meeting.where)}&dirflg=${MODE}`;

// The meeting under way stays, marked Now, until the next one is 10 minutes off,
// unless the one under way only just began.
function pickMeeting(list, now) {
  const current = list.filter(meeting => meeting.start <= now && meeting.end > now).pop();
  const next = list.find(meeting => meeting.start > now);
  const handOver = next && next.start - now <= HAND_OVER && now - current?.start >= HAND_OVER;
  return current && !handOver ? current : next;
}

function view(ctx) {
  const { now, timeZone } = ctx;
  const list = (ctx.state.meetings ?? []).filter(meeting => meeting.end > now);
  const meeting = pickMeeting(list, now);
  const time = ms =>
    new Intl.DateTimeFormat(ctx.locale, {
      timeZone,
      hour: "numeric",
      minute: "2-digit",
      hour12: ctx.units.hours === 12,
    }).format(ms);
  const weekday = ms =>
    new Intl.DateTimeFormat(ctx.locale, { timeZone, weekday: "short" }).format(ms);
  const today = dayNumber(now, timeZone);
  const day = ms => {
    const ahead = dayNumber(ms, timeZone) - today;
    if (ahead <= 0) return "Today";
    return ahead === 1 ? "Tomorrow" : weekday(ms);
  };
  const isOn = item => item.start <= now;
  const isSoon = item => item.start > now && item.start - now < HOUR;
  const when = item =>
    isOn(item) ? `Now, until ${time(item.end)}` : `${day(item.start)}, ${time(item.start)}`;
  const all = meeting ? [meeting, ...list.filter(item => item !== meeting)] : [];
  return { list, meeting, all, rest: all.slice(1), time, weekday, day, today, isOn, isSoon, when };
}

// The start: a live countdown in the last hour, Now while it runs, else the time.
function startText(v, meeting, size, withDay) {
  if (v.isSoon(meeting)) {
    return HStack(
      { spacing: 6, align: "firstTextBaseline", ...fullWidth },
      ui.text("in", size >= fontSize.number ? 20 : size, "semibold", {
        color: ui.accent.text,
        ...plain,
      }),
      ui.timer(meeting.start, { size }),
    );
  }
  let words = v.time(meeting.start);
  if (v.isOn(meeting)) words = "Now";
  else if (withDay && v.day(meeting.start) !== "Today")
    words = `${v.weekday(meeting.start)} ${words}`;
  return ui.text(words, size, "bold", {
    color: ui.accent.text,
    accentable: true,
    minScale: 0.8,
    ...fullWidth,
  });
}

const openEvent = (meeting, child) => (meeting.link ? Link(meeting.link, child) : child);
const goButton = meeting => ui.linkButton(mapsLink(meeting), "Go", { icon: "navigation-arrow" });
const pin = ui.badge("map-pin", "Place");

const refreshButton = Button(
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

function nothing(ctx) {
  let content = ui.empty("map-pin", "All clear", "Nothing in person this week");
  if (ctx.loadError && !ctx.state.loadedAt)
    content = ui.empty("cloud-slash", "No events now", "Calendar didn't answer");
  else if (!ctx.state.loadedAt) content = ui.empty("map-pin", "In person", "Opening Calendar");
  else if (ctx.state.more)
    content = ui.empty("map-pin", "None loaded", "More this week, not loaded");
  return VStack({ ...ui.root, spacing: 8 }, content, ctx.family === "small" ? null : refreshButton);
}

// A row: the pin, the place over when, and Go.
const meetingRow = (v, meeting, height, size) =>
  HStack(
    { spacing: 12, height, ...fullWidth },
    openEvent(
      meeting,
      HStack(
        { spacing: 12, ...fullWidth },
        pin,
        VStack(
          { align: "leading", spacing: 4, ...fullWidth },
          ui.text(meeting.place, size, "semibold", { privacy: true }),
          ui.text(v.when(meeting), size, "regular", {
            color: meeting === v.meeting ? ui.accent.text : palette.secondaryLabel,
          }),
        ),
      ),
    ),
    goButton(meeting),
  );

// Large and up: what's next, the start with Go, then the place over the meeting's title.
function nextBlock(v, meeting) {
  let label = `Next in person, ${v.day(meeting.start)}`;
  if (v.isOn(meeting)) label = `Now, until ${v.time(meeting.end)}`;
  else if (v.isSoon(meeting)) label = "Next in person, starts";
  return VStack(
    { spacing: 6, ...fullWidth },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.secondary(label, fontSize.body, fullWidth),
      refreshButton,
    ),
    HStack(
      { spacing: 12, align: "bottom", ...fullWidth },
      openEvent(meeting, startText(v, meeting, 48, false)),
      goButton(meeting),
    ),
    openEvent(
      meeting,
      HStack(
        { spacing: 12, ...fullWidth },
        pin,
        VStack(
          { align: "leading", spacing: 4, ...fullWidth },
          ui.text(meeting.place, 20, "semibold", { privacy: true }),
          ui.secondary(meeting.title, fontSize.body, { privacy: true }),
        ),
      ),
    ),
  );
}

function laterList(ctx, v, room) {
  if (!v.rest.length) {
    return VStack(
      { align: "leading", spacing: 4, ...stretch },
      ui.header("Later in person", { icon: "calendar" }),
      ui.secondary(
        ctx.state.more ? "More this week, not loaded" : "Nothing else in person",
        fontSize.body,
        fullWidth,
      ),
      ui.space(0),
    );
  }
  return VStack(
    { spacing: 0, ...stretch },
    ui.header("Later in person", { icon: "calendar" }),
    List(
      { id: "later", spacing: 0 },
      v.rest.map(meeting =>
        meetingRow(v, meeting, Math.max(48, Math.floor((room - 24) / 3)), fontSize.body),
      ),
    ),
  );
}

// In-person meetings on each of the next 7 days.
function nextWeek(ctx, v) {
  const days = Array.from({ length: 7 }, (_, index) => v.today + index);
  const counts = days.map(
    day => v.list.filter(meeting => dayNumber(meeting.start, ctx.timeZone) === day).length,
  );
  const weekday = width => day =>
    new Intl.DateTimeFormat(ctx.locale, { weekday: width, timeZone: "UTC" }).format(day * DAY);
  const total = counts.reduce((sum, count) => sum + count, 0);
  return VStack(
    { spacing: 8, ...fullWidth },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text("Next 7 days", fontSize.body, "semibold", fullWidth),
      ui.tertiary(`${total}${ctx.state.more ? "+" : ""} in person`, fontSize.caption, plain),
    ),
    ui.columns(counts, {
      max: Math.max(2, ...counts),
      height: 36,
      width: 10,
      current: 0,
      labels: days.map(weekday("narrow")),
      names: days.map(weekday("long")),
    }),
  );
}

function renderSmall(ctx, v) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.header("In person", { icon: "map-pin" }),
    List(
      { id: "next", spacing: 0 },
      v.all.map(meeting =>
        VStack(
          { align: "leading", spacing: 4, height: ctx.height - 40 - 24, ...fullWidth },
          ui.gap(4),
          startText(v, meeting, fontSize.title, true),
          ui.text(meeting.place, fontSize.body, "semibold", {
            lineLimit: 2,
            privacy: true,
            ...fullWidth,
          }),
          ui.space(0),
          goButton(meeting),
        ),
      ),
    ),
  );
}

widget = {
  layout: 2,
  initialState: { meetings: [], more: false, loadedAt: 0 },
  refreshMinutes: 30,

  async load(ctx) {
    const reply = await connector.call("list_events", {
      startTime: wallTime(ctx.now, ctx.timeZone),
      endTime: wallTime(ctx.now + 7 * DAY, ctx.timeZone),
      pageSize: 25,
      orderBy: "startTime",
    });
    const { list, more } = readMeetings(reply);
    const ahead = list.filter(meeting => meeting.end > ctx.now);
    Object.assign(ctx.state, {
      meetings: ahead.slice(0, KEEP),
      more: more || ahead.length > KEEP,
      loadedAt: ctx.now,
    });
  },

  // Redraw an hour before each meeting, as it hands over, as it starts, and as it ends.
  timeline(ctx) {
    const times = (ctx.state.meetings ?? [])
      .filter(meeting => meeting.end > ctx.now)
      .slice(0, 4)
      .flatMap(meeting => [
        meeting.start - HOUR + 1000,
        meeting.start - HAND_OVER,
        meeting.start,
        meeting.start + HAND_OVER,
        meeting.end,
      ]);
    return [...new Set(times)]
      .filter(at => at > ctx.now)
      .sort((a, b) => a - b)
      .slice(0, 24)
      .map(at => ({ at, state: {} }));
  },

  actions: {
    async refresh(ctx) {
      await widget.load(ctx);
    },
  },

  render(ctx) {
    const v = view(ctx);
    if (!v.meeting) return nothing(ctx);
    if (ctx.family === "small") return renderSmall(ctx, v);
    if (ctx.family === "medium") {
      return VStack(
        { ...ui.root, spacing: 0 },
        ui.header("Next in person", { icon: "map-pin", trailing: refreshButton }),
        List(
          { id: "next", spacing: 0 },
          v.all.map(meeting =>
            meetingRow(v, meeting, Math.floor((ctx.height - 40 - 40) / 2), fontSize.caption),
          ),
        ),
      );
    }
    const extraLarge = ctx.family === "extraLarge";
    return VStack(
      { ...ui.root, spacing: 16 },
      nextBlock(v, v.meeting),
      extraLarge ? nextWeek(ctx, v) : null,
      laterList(ctx, v, ctx.height - 40 - 158 - 16 - (extraLarge ? 84 : 0)),
    );
  },

  lockScreen: {
    circular(ctx) {
      const v = view(ctx);
      const { meeting } = v;
      let time = Text("None", { font: 15, weight: "semibold", minScale: 0.6 });
      if (meeting && v.isSoon(meeting))
        time = Text(
          { date: meeting.start, style: "timer" },
          { font: 15, weight: "semibold", monospacedDigit: true, minScale: 0.6 },
        );
      else if (meeting)
        time = Text(v.isOn(meeting) ? "Now" : v.time(meeting.start), {
          font: 15,
          weight: "semibold",
          minScale: 0.6,
        });
      return VStack({ spacing: 0 }, Icon("map-pin", { font: 15, label: "Next in person" }), time);
    },
    rectangular(ctx) {
      const v = view(ctx);
      const { meeting } = v;
      let when = Text(ctx.state.loadedAt ? "None this week" : "Opening", {
        font: 15,
        lineLimit: 1,
      });
      if (meeting && v.isSoon(meeting)) {
        when = HStack(
          { spacing: 4, ...fullWidth },
          Text("Starts in", { font: 15 }),
          Text({ date: meeting.start, style: "timer" }, { font: 15, monospacedDigit: true }),
        );
      } else if (meeting) when = Text(v.when(meeting), { font: 15, lineLimit: 1 });
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(meeting ? meeting.place : "In person", {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
          privacy: Boolean(meeting),
        }),
        when,
        meeting
          ? Text(meeting.title, {
              font: 15,
              color: palette.secondaryLabel,
              lineLimit: 1,
              privacy: true,
            })
          : null,
      );
    },
    inline(ctx) {
      const v = view(ctx);
      const { meeting } = v;
      if (!meeting) return Text("No in-person meeting");
      if (v.isSoon(meeting))
        return HStack(
          { spacing: 4 },
          Text("Leave in"),
          Text({ date: meeting.start, style: "timer" }),
        );
      return Text(`${v.isOn(meeting) ? "Now" : v.time(meeting.start)}, ${meeting.place}`, {
        lineLimit: 1,
        privacy: true,
      });
    },
  },
};
