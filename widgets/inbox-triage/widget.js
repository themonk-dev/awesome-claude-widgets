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

// Inbox Triage: the newest unread mails in the Gmail Primary inbox, each with sender, subject
// and age. Archive takes a mail out of the inbox; a tap on a row opens the thread in Gmail.

const QUERY = "in:inbox category:primary is:unread"; // the Gmail search
const MAX = 8; // threads one load reads

const ui = designSystem("blue");
const MINUTE = 60000;
const DAY = 86400000;
const CONFIRM_FOR = 20000; // a second tap counts for this long when Gmail asks for one
const MAIL_LINK = /^https:\/\/mail\.google\.com\/[^\s\\]*$/;

const textOf = value => (typeof value === "string" ? value.trim() : "");
const payloadOf = reply =>
  reply && typeof reply === "object" && "data" in reply ? reply.data : reply;
const initial = name => ([...name][0] ?? "?").toUpperCase();

function age(ms, now) {
  if (!ms) return "";
  const minutes = Math.max(1, Math.floor((now - ms) / MINUTE));
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h`;
  return `${Math.floor(minutes / 1440)}d`;
}

// One thread to a row: the newest message's sender, subject and time, and a link to Gmail.
function mailFrom(thread) {
  const messages = (Array.isArray(thread.messages) ? thread.messages : []).filter(Boolean);
  const newest = messages.reduce(
    (best, message) =>
      (Date.parse(message.date) || 0) >= (Date.parse(best.date) || 0) ? message : best,
    messages[0] ?? {},
  );
  const sender = textOf(newest.sender);
  const address = (sender.match(/<([^>]+)>/)?.[1] ?? sender).toLowerCase();
  const named = (newest.addressDisplayNames ?? []).find(
    entry => textOf(entry?.emailAddress).toLowerCase() === address,
  );
  const from =
    textOf(named?.displayName) ||
    sender
      .replace(/\s*<.*$/, "")
      .replace(/"/g, "")
      .trim() ||
    address.split("@")[0] ||
    "Unknown sender";
  return {
    id: String(thread.id),
    from: from.slice(0, 80),
    subject: (textOf(newest.subject) || "(no subject)").slice(0, 200),
    at: Date.parse(newest.date) || 0,
    link: [thread.viewUrl, newest.viewUrl].find(url => MAIL_LINK.test(url ?? "")) ?? "",
  };
}

// Gmail answers {} when nothing matches. Any other shape is a failed load, not inbox zero.
function readThreads(reply) {
  const body = payloadOf(reply);
  if (body && typeof body === "object" && body.threads === undefined && !body.nextPageToken) {
    return { mails: [], more: false };
  }
  if (!Array.isArray(body?.threads)) throw new Error("search_threads gave an unexpected reply");
  const mails = body.threads
    .filter(thread => thread?.id)
    .map(mailFrom)
    .sort((a, b) => b.at - a.at);
  return { mails: mails.slice(0, MAX), more: Boolean(body.nextPageToken) || mails.length > MAX };
}

const countText = state => (state.more ? `${MAX}+` : String(state.mails.length));
const isArmed = (ctx, mail) => ctx.state.armed?.id === mail.id && ctx.state.armed.until > ctx.now;
const refreshButton = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });
const opener = (mail, child) => (mail.link ? Link(mail.link, child) : child);

const archiveButton = (ctx, mail) =>
  ui.quietButton("archive", {
    icon: isArmed(ctx, mail) ? "arrow-clockwise" : "archive",
    title: isArmed(ctx, mail) ? "Tap again" : "Archive",
    label: `Archive mail from ${mail.from}`,
    args: { id: mail.id },
  });

// Large and up use a check toggle on each row: a button on every row is heavy for the iPhone.
const archiveToggle = (ctx, mail) =>
  Toggle(
    {
      isOn: false,
      style: "check",
      action: "archive",
      args: { id: mail.id },
      width: 108,
      height: 40,
      frameAlign: "trailing",
    },
    ui.text(isArmed(ctx, mail) ? "Tap again" : "Archive", fontSize.caption, "semibold"),
  );

function mailRow(ctx, mail, height, control) {
  return HStack(
    { spacing: 10, height, ...fullWidth },
    opener(
      mail,
      HStack(
        { spacing: 10, ...fullWidth },
        ui.letter(initial(mail.from), { label: mail.from }),
        VStack(
          { align: "leading", spacing: 2, ...fullWidth },
          HStack(
            { spacing: 6, ...fullWidth },
            ui.text(mail.from, fontSize.body, "semibold", { privacy: true }),
            ui.tertiary(age(mail.at, ctx.now), fontSize.caption, plain),
            ui.space(),
          ),
          ui.secondary(mail.subject, fontSize.caption, { privacy: true, ...fullWidth }),
        ),
      ),
    ),
    control(ctx, mail),
  );
}

const mailList = (ctx, title, room, perPage, control) =>
  List(
    { id: "mails", spacing: 0 },
    Header({ height: 28 }, ui.header(title)),
    ctx.state.mails.map(mail => mailRow(ctx, mail, Math.floor((room - 28) / perPage), control)),
  );

// Unread mails by day: today, yesterday and earlier.
function byDay(ctx) {
  const dayOf = ms => new Intl.DateTimeFormat("en-CA", { timeZone: ctx.timeZone }).format(ms);
  const today = dayOf(ctx.now);
  const yesterday = dayOf(ctx.now - DAY);
  const mails = ctx.state.mails;
  const groups = [
    ["Today", mails.filter(mail => dayOf(mail.at) === today).length],
    ["Yesterday", mails.filter(mail => dayOf(mail.at) === yesterday).length],
  ];
  groups.push(["Earlier", mails.length - groups[0][1] - groups[1][1]]);
  return VStack(
    { align: "leading", spacing: 10, ...fullWidth },
    groups.map(([name, count]) =>
      ui.barRow(
        name,
        `${count} ${count === 1 ? "mail" : "mails"}`,
        count / Math.max(1, mails.length),
      ),
    ),
  );
}

function renderEmpty(ctx) {
  const state = ctx.state;
  const [icon, title, note] = !state.at
    ? ctx.loadError
      ? ["cloud-slash", "No mail now", "Gmail didn't answer"]
      : ["envelope-simple", "Primary inbox", "One moment"]
    : state.more
      ? ["tray", "Archived", "More are waiting"]
      : ["check-circle", "Inbox zero", "Nothing unread"];
  return ZStack(
    { ...ui.root, align: "topTrailing" },
    ui.empty(icon, title, note),
    ctx.family === "small" ? null : refreshButton(),
  );
}

function renderSmall(ctx) {
  const mail = ctx.state.mails[0];
  return VStack(
    { ...ui.root, align: "leading", spacing: 2 },
    ui.header(`${countText(ctx.state)} new`, { trailing: age(mail.at, ctx.now) }),
    ui.gap(4),
    opener(
      mail,
      VStack(
        { align: "leading", spacing: 2, ...fullWidth },
        ui.text(mail.from, fontSize.body, "semibold", { privacy: true }),
        ui.secondary(mail.subject, fontSize.caption, { lineLimit: 2, privacy: true, ...fullWidth }),
      ),
    ),
    ui.space(4),
    archiveButton(ctx, mail),
  );
}

function renderLarge(ctx) {
  const extraLarge = ctx.family === "extraLarge";
  const top = HStack(
    { spacing: 8, ...fullWidth },
    ui.text(`${countText(ctx.state)} unread`, fontSize.number, "bold", {
      contentTransition: "numericText",
      accentable: true,
      fixedSize: true,
    }),
    ui.secondary("in Primary", fontSize.body, plain),
    ui.space(),
    refreshButton(),
  );
  const topRoom = 40 + 12 + (extraLarge ? 120 : 0);
  return VStack(
    { ...ui.root, spacing: 0 },
    top,
    ui.gap(12),
    extraLarge ? [byDay(ctx), ui.gap(16)] : null,
    mailList(ctx, "Newest first", ctx.height - 40 - topRoom, extraLarge ? 5 : 4, archiveToggle),
  );
}

widget = {
  layout: 2,
  initialState: { mails: [], more: false, at: 0, armed: null },
  refreshMinutes: 15,

  async load(ctx) {
    const { mails, more } = readThreads(
      await connector.call("search_threads", {
        query: QUERY,
        view: "THREAD_VIEW_SUMMARY",
        pageSize: MAX,
      }),
    );
    Object.assign(ctx.state, { mails, more, at: ctx.now });
  },

  // Put the button back once a "Tap again" runs out.
  timeline(ctx) {
    const armed = ctx.state.armed;
    return armed && armed.until > ctx.now ? [{ at: armed.until, state: { armed: null } }] : [];
  },

  actions: {
    async refresh(ctx) {
      await widget.load(ctx);
    },
    // Archive takes the INBOX label off the thread. If Gmail wants a second tap, the first call
    // throws with confirm set.
    async archive(ctx, args) {
      const state = ctx.state;
      const id = args?.id;
      if (!state.mails.some(mail => mail.id === id)) return;
      try {
        await connector.call("unlabel_thread", { threadId: id, labelIds: ["INBOX"] });
      } catch (error) {
        if (!error?.confirm) throw error;
        state.armed = { id, until: ctx.now + CONFIRM_FOR };
        return;
      }
      state.mails = state.mails.filter(mail => mail.id !== id);
      state.armed = null;
      // The next unread moves up. The archive already went through, so a failed load is fine.
      if (state.more) await widget.load(ctx).catch(() => {});
    },
  },

  render(ctx) {
    if (ctx.state.mails.length === 0) return renderEmpty(ctx);
    if (ctx.family === "small") return renderSmall(ctx);
    if (ctx.family === "medium") {
      return VStack(
        { ...ui.root, spacing: 0 },
        mailList(ctx, `${countText(ctx.state)} unread`, ctx.height - 40, 2, archiveButton),
      );
    }
    return renderLarge(ctx);
  },

  lockScreen: {
    circular: ctx =>
      VStack(
        { spacing: 0 },
        Icon("envelope-simple", { font: 17, label: "Unread mail" }),
        Text(ctx.state.at ? countText(ctx.state) : "–", {
          font: 20,
          weight: "bold",
          lineLimit: 1,
          minScale: 0.6,
        }),
      ),
    rectangular: ctx => {
      const mail = ctx.state.mails[0];
      const count = ctx.state.mails.length ? `${countText(ctx.state)} unread` : "Inbox zero";
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text("Inbox", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(ctx.state.at ? count : "Not loaded yet", { font: 15, lineLimit: 1, minScale: 0.6 }),
        mail
          ? Text(mail.from, { font: 15, color: "secondary", lineLimit: 1, privacy: true })
          : null,
      );
    },
    inline: ctx => {
      const count = ctx.state.mails.length ? `${countText(ctx.state)} unread mails` : "Inbox zero";
      return Text(ctx.state.at ? count : "Inbox", { lineLimit: 1, minScale: 0.6 });
    },
  },
};
