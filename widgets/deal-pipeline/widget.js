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

// Deal Pipeline: open HubSpot deal value by stage, and what closes this month or quarter.

const MAX_DEALS = 100; // open deals read per load; with more, totals show a +
const DAY = 86400000;
const HUBSPOT_HOSTS = ["app.hubspot.com", "app-eu1.hubspot.com"]; // the hosts in widget.json
const PERIODS = [
  ["month", "Month"],
  ["quarter", "Quarter"],
];

const ui = designSystem("blue");

const asText = value =>
  typeof value === "string" ? value.trim() : typeof value === "number" ? String(value) : "";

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

// Days counted from 1970, so close dates compare as calendar days.
function dayNumber(ms, timeZone) {
  const parts = {};
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  });
  for (const part of format.formatToParts(ms)) parts[part.type] = Number(part.value);
  return { day: Date.UTC(parts.year, parts.month - 1, parts.day) / DAY, ...parts };
}

function closeDay(value) {
  const match = asText(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) / DAY;
  const ms = Number(value);
  return ms > 1e11 ? Math.floor(ms / DAY) : NaN;
}

function readStages(data) {
  const list = Array.isArray(data) ? data : (data.results ?? data.properties);
  if (!Array.isArray(list)) throw new Error("Deal stages came in another shape");
  const options = list.find(item => item?.name === "dealstage")?.options ?? [];
  return options
    .filter(option => option?.value && !option.hidden && !/^closed(won|lost)$/i.test(option.value))
    .map((option, index) => ({
      id: asText(option.value),
      name: (asText(option.label) || asText(option.value)).slice(0, 40),
      order: Number(option.displayOrder) || index,
    }));
}

function readDeals(data) {
  if (!Array.isArray(data.results)) throw new Error("Deals came in another shape");
  const deals = data.results
    .filter(item => item?.id && item.properties)
    .map(({ id, properties }) => ({
      id: asText(id),
      amount: Number(properties.amount) || 0,
      stage: asText(properties.dealstage),
      close: closeDay(properties.closedate),
      currency: /^[A-Z]{3}$/.test(asText(properties.deal_currency_code))
        ? asText(properties.deal_currency_code)
        : "",
    }));
  const more = Boolean(data.paging?.next) || Number(data.total) > data.results.length;
  return { deals, more };
}

const sumOf = deals => deals.reduce((sum, deal) => sum + deal.amount, 0);
const dealCount = count => `${count} ${count === 1 ? "deal" : "deals"}`;

// Everything the sizes draw, worked out once per render.
function pipeline(ctx) {
  const { state } = ctx;
  const deals = state.deals;
  const currency = deals.find(deal => deal.currency)?.currency || "USD";
  const money = value =>
    new Intl.NumberFormat(ctx.locale, {
      style: "currency",
      currency,
      notation: "compact",
      maximumSignificantDigits: 3,
    }).format(value);
  const today = dayNumber(ctx.now, ctx.timeZone);
  const lastMonth = state.period === "quarter" ? Math.ceil(today.month / 3) * 3 : today.month;
  const periodEnd = Date.UTC(today.year, lastMonth, 0) / DAY;
  const closing = deals.filter(deal => deal.close <= periodEnd);
  const known = new Set(state.stages.map(stage => stage.id));
  const extra = [...new Set(deals.map(deal => deal.stage))]
    .filter(id => id && !known.has(id))
    .map((id, index) => ({ id, name: id, order: 999 + index }));
  const stages = [...state.stages, ...extra]
    .map(stage => ({ ...stage, value: sumOf(deals.filter(deal => deal.stage === stage.id)) }))
    .filter(stage => deals.some(deal => deal.stage === stage.id))
    .sort((a, b) => a.order - b.order);
  return {
    money,
    total: `${money(sumOf(deals))}${state.more ? "+" : ""}`,
    closing: `${money(sumOf(closing))} closing`,
    closingCount: closing.length,
    stages,
    top: Math.max(1, ...stages.map(stage => stage.value)),
    board: state.hub
      ? `https://${state.host}/contacts/${state.hub}/objects/0-3/views/all/board`
      : "",
    today,
  };
}

const toBoard = (view, child) => (view.board ? Link(view.board, child) : child);
const refresh = () => ui.iconButton("refresh", { icon: "arrow-clockwise", label: "Refresh" });
const periodTabs = ctx => ui.tabs(PERIODS, ctx.state.period, "setPeriod");

const stageRows = (view, count) =>
  VStack(
    { spacing: 10, ...fullWidth },
    view.stages.slice(0, Math.max(1, count)).map((stage, index) =>
      toBoard(
        view,
        ui.barRow(stage.name, view.money(stage.value), stage.value / view.top, {
          color: ui.accentSeries[index % ui.accentSeries.length],
        }),
      ),
    ),
  );

// Value closing in each of the next 6 months; overdue deals count in this month.
function closingByMonth(ctx, view) {
  const { year, month } = view.today;
  const starts = Array.from({ length: 7 }, (_, index) => Date.UTC(year, month - 1 + index, 1));
  const values = starts
    .slice(0, 6)
    .map((start, index) =>
      sumOf(
        ctx.state.deals.filter(
          deal =>
            (index === 0 || deal.close >= start / DAY) && deal.close < starts[index + 1] / DAY,
        ),
      ),
    );
  const name = style => ms =>
    new Date(ms).toLocaleDateString(ctx.locale, { month: style, timeZone: "UTC" });
  return VStack(
    { spacing: 8, ...fullWidth },
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text("Closing by month", fontSize.title, "semibold", fullWidth),
      ui.tertiary("Next 6"),
    ),
    ui.columns(values, {
      max: Math.max(1, ...values),
      height: 56,
      current: 0,
      labels: starts.slice(0, 6).map(name("short")),
      names: starts.slice(0, 6).map(name("long")),
    }),
  );
}

function renderEmpty(ctx) {
  const { state } = ctx;
  let content = ui.empty("funnel", "Pipeline", "Opening HubSpot");
  if (ctx.loadError) content = ui.empty("cloud-slash", "No deals now", "HubSpot didn't answer");
  else if (state.at) content = ui.empty("funnel", "No open deals", "The pipeline is clear");
  return ZStack(
    { ...ui.root, align: "topTrailing" },
    content,
    ctx.family === "small" ? null : refresh(),
  );
}

function renderSmall(ctx, view) {
  return VStack(
    { ...ui.root, align: "leading", spacing: 0 },
    ui.header("Pipeline", { icon: "funnel" }),
    ui.gap(6),
    ui.text(view.total, fontSize.number, "bold", {
      accentable: true,
      minScale: 0.7,
      privacy: true,
    }),
    ui.secondary(`${dealCount(ctx.state.deals.length)} open`, fontSize.caption),
    ui.space(6),
    ui.text(view.closing, fontSize.caption, "semibold", { color: ui.accent.text, privacy: true }),
    ui.tertiary(ctx.state.period === "quarter" ? "This quarter" : "This month"),
  );
}

function renderMedium(ctx, view) {
  return HStack(
    { ...ui.root, spacing: 16, align: "top" },
    VStack(
      { align: "leading", spacing: 8, ...stretch },
      ui.header("By stage"),
      stageRows(view, 2),
      ui.space(),
    ),
    VStack(
      { align: "leading", spacing: 2, width: 128, maxHeight: "infinity" },
      HStack(
        { spacing: 4, ...fullWidth },
        ui.secondary("Pipeline", fontSize.body, fullWidth),
        refresh(),
      ),
      ui.text(view.total, fontSize.number, "bold", {
        accentable: true,
        minScale: 0.7,
        privacy: true,
      }),
      ui.space(),
      ui.text(view.closing, fontSize.caption, "semibold", { color: ui.accent.text, privacy: true }),
      ui.gap(4),
      ui.tabs(
        [
          ["month", "Mo"],
          ["quarter", "Qtr"],
        ],
        ctx.state.period,
        "setPeriod",
      ),
    ),
  );
}

function renderLarge(ctx, view) {
  const extraLarge = ctx.family === "extraLarge";
  const room = ctx.height - (extraLarge ? 290 : 190);
  return VStack(
    { ...ui.root, spacing: 0 },
    HStack(
      { spacing: 8, align: "top", ...fullWidth },
      ui.hero(`Open pipeline, ${dealCount(ctx.state.deals.length)}`, view.total),
      refresh(),
    ),
    ui.gap(12),
    extraLarge ? [closingByMonth(ctx, view), ui.gap(16)] : null,
    HStack(
      { spacing: 8, ...fullWidth },
      ui.text(view.closing, fontSize.body, "semibold", {
        color: ui.accent.text,
        privacy: true,
        ...fullWidth,
      }),
    ),
    ui.gap(6),
    periodTabs(ctx),
    ui.gap(16),
    stageRows(view, ui.rowsThatFit(room, 42)),
    ui.space(),
  );
}

widget = {
  layout: 2,
  initialState: {
    deals: [],
    stages: [],
    more: false,
    at: 0,
    period: "month",
    hub: "",
    host: "app.hubspot.com",
  },
  refreshMinutes: 30,

  async load(ctx) {
    const { state } = ctx;
    // The account and stage names rarely change: read them once, then only the deals.
    if (!state.hub) {
      const user = await callTool("get_user_details", {});
      const id = asText(user.hubId ?? user.portalId ?? user.account?.hubId);
      if (/^\d+$/.test(id)) {
        state.hub = id;
        state.host = HUBSPOT_HOSTS.includes(asText(user.uiDomain))
          ? user.uiDomain
          : "app.hubspot.com";
      }
    }
    if (state.stages.length === 0) {
      state.stages = readStages(
        await callTool("get_properties", { objectType: "deals", propertyNames: ["dealstage"] }),
      );
    }
    const { deals, more } = readDeals(
      await callTool("search_crm_objects", {
        objectType: "deals",
        filterGroups: [
          { filters: [{ propertyName: "hs_is_closed", operator: "EQ", value: "false" }] },
        ],
        properties: ["amount", "dealstage", "closedate", "deal_currency_code"],
        sorts: [{ propertyName: "closedate", direction: "ASCENDING" }],
        limit: MAX_DEALS,
      }),
    );
    state.deals = deals;
    state.more = more;
    state.at = ctx.now;
  },

  actions: {
    async refresh(ctx) {
      ctx.state.stages = [];
      await widget.load(ctx);
    },
    setPeriod(ctx, args) {
      if (PERIODS.some(([value]) => value === args?.value)) ctx.state.period = args.value;
    },
  },

  render(ctx) {
    if (ctx.state.deals.length === 0) return renderEmpty(ctx);
    const view = pipeline(ctx);
    if (ctx.family === "small") return renderSmall(ctx, view);
    if (ctx.family === "medium") return renderMedium(ctx, view);
    return renderLarge(ctx, view);
  },

  lockScreen: {
    circular(ctx) {
      const value = ctx.state.deals.length ? pipeline(ctx).money(sumOf(ctx.state.deals)) : "-";
      return VStack(
        { spacing: 0 },
        Icon("funnel", { font: 15, label: "Open pipeline" }),
        Text(value, { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6, privacy: true }),
      );
    },
    rectangular(ctx) {
      const { state } = ctx;
      const view = state.deals.length ? pipeline(ctx) : null;
      const word = state.period === "quarter" ? "this quarter" : "this month";
      return VStack(
        { align: "leading", spacing: 0, ...fullWidth },
        Text("Pipeline", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(view ? `${view.total} open` : state.at ? "No open deals" : "Opening", {
          font: 15,
          lineLimit: 1,
          privacy: true,
        }),
        view
          ? Text(`${dealCount(view.closingCount)} close ${word}`, {
              font: 15,
              lineLimit: 1,
              color: "secondary",
            })
          : null,
      );
    },
    inline(ctx) {
      if (ctx.state.deals.length === 0) return Text("Deal pipeline");
      return Text(`Pipeline ${pipeline(ctx).total}`, { lineLimit: 1, privacy: true });
    },
  },
};
