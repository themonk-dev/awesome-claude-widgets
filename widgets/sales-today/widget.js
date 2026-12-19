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

// Sales Today: today's Shopify sales and orders, a chart by hour, and the orders still to fulfil.

const MAX_ORDERS = 250; // orders of the last 7 days read per load; with more, totals show a +
const HOUR = 3600000;
const DAY = 24 * HOUR;
const PERIODS = [
  ["today", "Today"],
  ["week", "Week"],
];
const OPEN_ORDERS = {
  query: "fulfillment_status:unshipped status:open",
  first: 50,
  sortKey: "CREATED_AT",
  reverse: true,
};
const STILL_OPEN = /^(UNFULFILLED|PARTIALLY_FULFILLED|ON_HOLD|IN_PROGRESS)$/i;

const ui = designSystem("green");

const asText = value => (typeof value === "string" ? value.trim() : "");

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// A connector call answers { text, data }; data can come wrapped as { result }.
async function callTool(tool, input) {
  const reply = await connector.call(tool, input);
  let data = reply && ("data" in reply || "text" in reply) ? reply.data : reply;
  if (data === undefined || data === null) data = parseJson(reply?.text);
  if (data && Object.keys(data).length === 1 && "result" in data) {
    data = typeof data.result === "string" ? parseJson(data.result) : data.result;
  }
  if (!data || typeof data !== "object") throw new Error(`${tool} gave no data`);
  return data;
}

// Orders come as a list, { orders: [...] } or GraphQL edges.
function readOrders(data) {
  const edges = data.orders?.edges ?? data.edges;
  let list = Array.isArray(data) ? data : data.orders;
  if (Array.isArray(edges)) list = edges.map(edge => edge?.node);
  if (!Array.isArray(list)) throw new Error("Orders came in another shape");
  const more = Boolean(data.pageInfo?.hasNextPage || data.orders?.pageInfo?.hasNextPage);
  const orders = list
    .filter(order => order?.createdAt && !order.cancelledAt)
    .map(order => {
      const money = order.totalPriceSet?.shopMoney ?? order.totalPrice ?? {};
      return {
        at: Date.parse(order.createdAt) || 0,
        amount: Number(money.amount) || 0,
        currency: /^[A-Z]{3}$/.test(asText(money.currencyCode)) ? money.currencyCode : "",
        open: STILL_OPEN.test(asText(order.displayFulfillmentStatus)),
      };
    })
    .filter(order => order.at);
  return { orders, more };
}

// The calendar day (days since 1970) and hour of a moment in a zone.
function dayAndHour(ms, timeZone) {
  const parts = {};
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    hourCycle: "h23",
  });
  for (const part of format.formatToParts(ms)) parts[part.type] = Number(part.value);
  return { day: Date.UTC(parts.year, parts.month - 1, parts.day) / DAY, hour: parts.hour % 24 };
}

const orderCount = count => `${count} ${count === 1 ? "order" : "orders"}`;

// Totals for the period, and sales by day and by hour.
function sales(ctx) {
  const { state } = ctx;
  const week = state.period === "week";
  const now = dayAndHour(ctx.now, ctx.timeZone);
  const byDay = Array(7).fill(0);
  const byHour = Array(24).fill(0);
  let total = 0;
  let count = 0;
  for (const order of state.orders) {
    const when = dayAndHour(order.at, ctx.timeZone);
    const back = now.day - when.day;
    if (back < 0 || back > 6) continue;
    byDay[6 - back] += order.amount;
    if (back === 0) byHour[when.hour] += order.amount;
    if (back === 0 || week) {
      total += order.amount;
      count += 1;
    }
  }
  const currency = state.currency || state.orders.find(order => order.currency)?.currency || "USD";
  const money = (value, short) =>
    new Intl.NumberFormat(ctx.locale, {
      style: "currency",
      currency,
      ...(short || value >= 10000
        ? { notation: "compact", maximumSignificantDigits: 3 }
        : { maximumFractionDigits: 0 }),
    }).format(value);
  const days = Array.from({ length: 7 }, (_, index) => new Date((now.day - 6 + index) * DAY));
  const weekday = style => date =>
    date.toLocaleDateString(ctx.locale, { weekday: style, timeZone: "UTC" });
  const plus = state.more ? "+" : "";
  return {
    week,
    total,
    count,
    byDay,
    byHour,
    hour: now.hour,
    money,
    totalText: `${money(total)}${plus}`,
    ordersText: `${orderCount(count)}${plus}`,
    dayLabels: days.map(weekday("narrow")),
    dayNames: days.map(weekday("long")),
    ordersPage: /^[a-z0-9][a-z0-9-]*$/.test(state.handle)
      ? `https://admin.shopify.com/store/${state.handle}/orders`
      : "",
    toFulfil: `${state.open}${state.openMore ? "+" : ""} to fulfil`,
  };
}

const refresh = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });
const periodTabs = ctx => ui.tabs(PERIODS, ctx.state.period, "setPeriod");

const fulfil = view =>
  view.ordersPage
    ? ui.linkButton(view.ordersPage, view.toFulfil, { icon: "package" })
    : ui.text(view.toFulfil, fontSize.body, "semibold");

const hourLabel = (ctx, hour) =>
  ctx.units.hours === 12 ? `${((hour + 11) % 12) + 1}${hour < 12 ? "a" : "p"}` : String(hour);

// Today by hour with this hour in full, or the last 7 days with today in full.
function chart(ctx, view, height, labelled) {
  if (view.week) {
    return ui.columns(view.byDay, {
      max: Math.max(1, ...view.byDay),
      height,
      current: 6,
      labels: labelled ? view.dayLabels : view.dayLabels.map(() => ""),
      names: view.dayNames,
    });
  }
  const hours = Array.from({ length: 24 }, (_, hour) => hour);
  return ui.columns(view.byHour, {
    max: Math.max(1, ...view.byHour),
    height,
    width: 6,
    current: view.hour,
    labels: hours.map(hour => (labelled && hour % 6 === 0 ? hourLabel(ctx, hour) : "")),
    names: hours.map(hour => `${hourLabel(ctx, hour)} hour`),
  });
}

function stats(ctx, view) {
  const values = view.week ? view.byDay : view.byHour;
  const best = values.indexOf(Math.max(...values));
  let bestText = "-";
  if (values[best] > 0) bestText = view.week ? view.dayNames[best] : hourLabel(ctx, best);
  const box = (name, value) =>
    ui.panel(
      {},
      ui.secondary(name, fontSize.caption),
      ui.text(value, fontSize.body, "bold", { privacy: true, minScale: 0.7 }),
    );
  return HStack(
    { spacing: 8, ...fullWidth },
    box("Average", view.count ? view.money(view.total / view.count) : "-"),
    box(view.week ? "Best day" : "Best hour", bestText),
    box("To fulfil", `${ctx.state.open}${ctx.state.openMore ? "+" : ""}`),
  );
}

const totalText = (view, size) =>
  ui.text(view.totalText, size, "bold", {
    accentable: true,
    privacy: true,
    contentTransition: "numericText",
    minScale: 0.7,
  });

function renderEmpty(ctx) {
  const failed = Boolean(ctx.loadError);
  return ZStack(
    { ...ui.root, align: "topTrailing" },
    ui.empty(
      failed ? "cloud-slash" : "storefront",
      failed ? "No sales now" : "Sales",
      failed ? "Shopify didn't answer" : "Opening Shopify",
    ),
    ctx.family === "small" ? null : refresh(),
  );
}

function renderSmall(view) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 2 },
    ui.secondary(view.week ? "Sales, 7 days" : "Sales today"),
    totalText(view, fontSize.number),
    ui.secondary(view.ordersText, fontSize.body, { privacy: true }),
    ui.space(),
    fulfil(view),
  );
}

function renderMedium(ctx, view) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 4 },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.secondary(view.week ? "Sales, 7 days" : "Sales today", fontSize.body, fullWidth),
      refresh(),
    ),
    HStack(
      { spacing: 16, align: "bottom", ...fullWidth },
      VStack(
        { align: "leading", spacing: 2, width: 120 },
        totalText(view, fontSize.number),
        ui.secondary(view.ordersText, fontSize.body, { privacy: true }),
      ),
      VStack({ ...fullWidth, privacy: true }, chart(ctx, view, 36, false)),
    ),
    ui.space(),
    HStack(
      { spacing: 8, ...fullWidth },
      fulfil(view),
      ui.space(),
      HStack({ width: 130 }, periodTabs(ctx)),
    ),
  );
}

function renderLarge(ctx, view) {
  const extraLarge = ctx.family === "extraLarge";
  return VStack(
    { ...ui.root, align: "leading", spacing: 12 },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.secondary(view.week ? "Sales, 7 days" : "Sales today", fontSize.body, fullWidth),
      refresh(),
    ),
    VStack(
      { align: "leading", spacing: 2, ...fullWidth },
      totalText(view, 48),
      ui.secondary(view.ordersText, fontSize.body, { privacy: true }),
    ),
    periodTabs(ctx),
    VStack({ ...fullWidth, privacy: true }, chart(ctx, view, extraLarge ? 120 : 56, true)),
    extraLarge ? stats(ctx, view) : null,
    ui.space(),
    fulfil(view),
  );
}

widget = {
  layout: 2,
  initialState: {
    orders: [],
    open: 0,
    openMore: false,
    more: false,
    at: 0,
    period: "today",
    handle: "",
    currency: "",
  },
  refreshMinutes: 30,

  async load(ctx) {
    const { state } = ctx;
    // The store's address and currency rarely change: read them once.
    if (!state.handle) {
      const info = await callTool("get-shop-info", {});
      const shop = info.shop ?? info;
      const domain = asText(shop.myshopifyDomain);
      if (domain.endsWith(".myshopify.com"))
        state.handle = domain.slice(0, -".myshopify.com".length);
      if (/^[A-Z]{3}$/.test(asText(shop.currencyCode))) state.currency = shop.currencyCode;
    }
    const since = new Date(Math.floor((ctx.now - 7 * DAY) / HOUR) * HOUR)
      .toISOString()
      .slice(0, 19);
    const week = readOrders(
      await callTool("list-orders", {
        query: `created_at:>=${since}Z`,
        first: MAX_ORDERS,
        sortKey: "CREATED_AT",
        reverse: true,
      }),
    );
    const open = readOrders(await callTool("list-orders", OPEN_ORDERS));
    state.orders = week.orders
      .slice(0, MAX_ORDERS)
      .map(({ at, amount, currency }) => ({ at, amount, currency }));
    state.more = week.more;
    state.open = open.orders.filter(order => order.open).length;
    state.openMore = open.more;
    state.at = ctx.now;
  },

  // Redraw at each of the next hours, so the chart moves on.
  timeline(ctx) {
    const nextHour = Math.floor(ctx.now / HOUR) * HOUR + HOUR;
    return Array.from({ length: 6 }, (_, index) => ({
      at: nextHour + index * HOUR + 1000,
      state: {},
    }));
  },

  actions: {
    async refresh(ctx) {
      await widget.load(ctx);
    },
    setPeriod(ctx, args) {
      if (PERIODS.some(([value]) => value === args?.value)) ctx.state.period = args.value;
    },
  },

  render(ctx) {
    if (!ctx.state.at) return renderEmpty(ctx);
    const view = sales(ctx);
    if (ctx.family === "small") return renderSmall(view);
    if (ctx.family === "medium") return renderMedium(ctx, view);
    return renderLarge(ctx, view);
  },

  lockScreen: {
    circular(ctx) {
      const value = ctx.state.at ? sales(ctx).money(sales(ctx).total, true) : "-";
      return VStack(
        { spacing: 0 },
        Icon("storefront", { font: 15, label: "Sales today" }),
        Text(value, { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6, privacy: true }),
      );
    },
    rectangular(ctx) {
      const { state } = ctx;
      const view = state.at ? sales(ctx) : null;
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text(view?.week ? "Sales, 7 days" : "Sales today", {
          font: 15,
          weight: "semibold",
          lineLimit: 1,
        }),
        Text(view ? `${view.totalText}, ${view.ordersText}` : "Opening Shopify", {
          font: 15,
          lineLimit: 1,
          minScale: 0.6,
          privacy: true,
        }),
        view ? Text(view.toFulfil, { font: 15, color: "secondary", lineLimit: 1 }) : null,
      );
    },
    inline(ctx) {
      if (!ctx.state.at) return Text("Sales today");
      const view = sales(ctx);
      return Text(`Sales ${view.money(view.total, true)}, ${view.ordersText}`, { privacy: true });
    },
  },
};
