// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: cyan; icon-glyph: water;

// ENSO STORY. El Niño and La Niña told step by step: trade winds, warm water below, sea surface, rain clouds, pressure, the globe. Edition for Scriptable, a free app for iPhone and iPad.
// © 2026 Alaa Al Khourdajie, MIT licence. https://github.com/AlKhourdajie/pocket-climate
// The data belong to their providers, who are named behind the i and in CREDITS.md. Every number comes from one small file, which the
// repository makes several times a day from the providers' own files. METHODS.md describes each number.
const VERSION = "1.4, 30 December 2026", // README.md lists the versions
  FILE = "enso-story.json",
  TITLE = "ENSO Story",
  FOOT = "Data: NOAA, ECMWF, IGCC",
  VIEWS = "https://raw.githubusercontent.com/AlKhourdajie/pocket-climate/main/views/";
const TABS = [
  ["read", "Read", 36],
  ["meaning", "Meaning", 62],
  ["methods", "Methods", 64],
  ["events", "Events", 50],
];

// SHARED: the same lines stand in both scripts ---------------------------------------------------------------------------------
const HOME = "https://github.com/AlKhourdajie/pocket-climate",
  DATA = "https://raw.githubusercontent.com/AlKhourdajie/pocket-climate/main/data/";
const hue = (hex, alpha = 1) => new Color(hex, alpha);
const GROUND = hue("#10232E"),
  INK = hue("#F5F1E8"),
  GRAY = hue("#B1BEC5"),
  MUTED = hue("#8798A1"),
  RUST = hue("#D2603F"),
  WARM = hue("#F0957A"),
  COOL = hue("#7CC4CF"),
  GOLD = hue("#E6BC62");
const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
let k = 1, // the scale: 1 for a card 342 points wide
  online = false, // true once the data file has been read
  asked = false; // true after a tap on the arrow

// The size of a card in points. Scriptable does not give it. KNOWN: the width of a medium one, its height and the height of a large one by the size of the screen, from Apple's Human Interface Guidelines.
// The line after the table was measured on an iPhone with iOS 27, where the cards are larger than on earlier versions. On another screen they are worked out, a little on the small side, and spacers take up the rest
const KNOWN = {
  "430x932": [364, 170, 382],
  "428x926": [364, 170, 382],
  "414x896": [360, 169, 379],
  "393x852": [338, 158, 354],
  "390x844": [338, 158, 354],
  "375x812": [329, 155, 345],
  "360x780": [329, 155, 345],
  "375x667": [321, 148, 324],
};
if (parseInt(Device.systemVersion()) >= 27) KNOWN["440x956"] = [378, 177, 394];
const roomOf = (family) => {
  const s = Device.screenSize(),
    short = Math.min(s.width, s.height),
    long = Math.max(s.width, s.height),
    width = Math.min(364, Math.floor(short * 0.846));
  const [w, m, l] = Device.isPad()
    ? short < 800
      ? [305, 141, 305]
      : short < 815
        ? [320, 146, 320]
        : short < 1000
          ? [342, 155, 342]
          : [378, 170, 378]
    : KNOWN[short + "x" + long] || [
        width,
        Math.floor(width * 0.465),
        Math.floor(width * (long / short < 2 ? 1.005 : 1.045)),
      ];
  return (
    {
      small: [m, m],
      medium: [w, m],
      large: [w, l],
      extraLargePortrait: [w, 2 * l - m],
      extraLarge: [Math.floor(w * 2.09), l],
    }[family] || [w, l]
  );
};
const store = () => {
  const files = FileManager.local(),
    folder = files.joinPath(files.documentsDirectory(), "pocket-climate");
  if (!files.fileExists(folder)) files.createDirectory(folder, true);
  return { files, path: (name) => files.joinPath(folder, name) };
};
// The data file, or the last copy of it if there is no connection. GitHub lets a phone keep the file for five minutes. The minute in the address makes a tap on the arrow read it anew
const dataOf = async () => {
  const { files, path } = store(),
    copy = path(FILE);
  try {
    const request = new Request(DATA + FILE + "?" + Math.floor(Date.now() / 60000));
    request.timeoutInterval = 15;
    const data = await request.loadJSON();
    if (!data.made) throw new Error("This is not the data file");
    files.writeString(copy, JSON.stringify(data));
    online = true;
    return data;
  } catch (error) {
    console.warn(String(error));
    return files.fileExists(copy) ? JSON.parse(files.readString(copy)) : null;
  }
};
// Which side behind the i is open in this size. A tap on the card runs the script with an action. A side closes by itself after ten minutes
const sideOf = (family) => {
  const { files, path } = store(),
    file = path(TITLE + " side.json"),
    open = files.fileExists(file) ? JSON.parse(files.readString(file)) : {},
    tap = args.widgetAction;
  if (tap) {
    open[family] = { side: tap.id, time: Date.now() };
    files.writeString(file, JSON.stringify(open));
  }
  const last = open[family] && Date.now() - open[family].time < 600000 ? open[family].side : null;
  asked = last === "refresh";
  return TABS.some((q) => q[0] === last) ? last : null;
};
// Words. weight: regular, semibold or bold. A text that is too long for its place gets smaller
const put = (parent, words, size, color = GRAY, weight = "regular", lines = 1) => {
  const t = parent.addText(String(words)),
    s = size * k;
  t.font =
    weight === "bold"
      ? Font.boldSystemFont(s)
      : weight === "semibold"
        ? Font.semiboldSystemFont(s)
        : Font.systemFont(s);
  t.textColor = color;
  t.lineLimit = lines;
  t.minimumScaleFactor = 0.7;
  return t;
};
const row = (parent, w, h) => {
  const s = parent.addStack();
  s.size = new Size(w, h);
  s.centerAlignContent();
  return s;
};
const column = (parent, w, h) => {
  const s = parent.addStack();
  s.layoutVertically();
  s.size = new Size(w, h);
  return s;
};
// A column of a table. A flexible gap takes at least 8 points on iOS, so the words have that much less than the width
const cell = (parent, words, w, size, color, left = false) => {
  const s = parent.addStack();
  s.size = new Size(w, 0);
  if (!left) s.addSpacer();
  put(s, words, size, color);
  if (left) s.addSpacer();
};
const act = (stack, label, id) => {
  if (stack.setAction) stack.setAction(label, { id });
}; // needs Scriptable 1.8.1
const picture = (parent, image, w, h) => {
  const p = parent.addImage(image);
  p.imageSize = new Size(w, h);
  return p;
};
// A button runs the script again with an action, or opens an address
const button = (parent, name, label, id, address, h = 26) => {
  const s = row(parent, 32 * k, h * k),
    symbol = SFSymbol.named(name);
  s.addSpacer();
  symbol.applyFont(Font.semiboldSystemFont(16));
  const i = picture(s, symbol.image, 17 * k, 17 * k);
  i.tintColor = GRAY;
  if (address) s.url = address;
  else act(s, label, id);
};
// What a tap on the arrow found. Most taps find no new number, so the card says that it has looked
const looked = (parent) => asked && put(parent, online ? "✓ " + clock() : "offline", 11);
// The time of the reading in the phone's 12 or 24 hours, without am or pm, such as 7:41 or 19:41
const clock = () => {
  const phone = new DateFormatter();
  phone.useNoDateStyle();
  phone.useShortTimeStyle();
  const f = new DateFormatter();
  f.locale = "en_US_POSIX";
  f.dateFormat = phone.string(new Date(2000, 0, 1, 13)).includes("13") ? "HH:mm" : "h:mm";
  return f.string(new Date());
};
// post: what the share button opens, a picture of the view. aside: what a tap found stands elsewhere on the card
const masthead = (parent, w, date, size, tools, post, aside) => {
  const s = row(parent, w, (tools ? 26 : 20) * k);
  put(s, TITLE, size, INK, "semibold");
  if (date) {
    s.addSpacer(8 * k);
    put(s, date, 13);
  }
  s.addSpacer();
  if (tools && !aside) looked(s);
  if (post) button(s, "square.and.arrow.up", "Share", null, post, tools ? 26 : 20);
  if (tools) {
    button(s, "info.circle", "How to read it", "read");
    button(s, "arrow.clockwise", "Refresh", "refresh");
  }
};
const foot = (parent, w, wide) => {
  const s = row(parent, w, 14 * k);
  put(s, "© Alaa Al Khourdajie", 11, MUTED);
  s.addSpacer();
  if (wide) put(s, FOOT, 11, MUTED);
};
// The side behind the i: its tabs, and rows of a name and its words
const tabsOf = (parent, w, side) => {
  const s = row(parent, w, 30 * k);
  s.topAlignContent();
  for (const [id, name, width] of TABS) {
    const c = column(s, (width + (TABS.length > 3 ? 6 : 12)) * k, 26 * k),
      on = id === side;
    put(c, name, 15, on ? INK : GRAY, on ? "semibold" : "regular");
    c.addSpacer(3 * k);
    const u = c.addStack(),
      under = u.addStack();
    under.size = new Size(width * k, 2);
    if (on) under.backgroundColor = RUST;
    under.addSpacer();
    u.addSpacer();
    if (!on) act(c, name, id);
  }
  s.addSpacer();
  button(s, "xmark", "Close", "close");
};
const glue = (words) =>
  words
    .replace(/\b(El|La) N/g, "$1\u00A0N")
    .replace(/Niño 3/g, "Niño\u00A03")
    .replace(/(\d) (°C|ppm|Gt|years|m\b|hPa)/g, "$1\u00A0$2")
    .replace(/(\d)–(\d)/g, "$1\u2060–\u2060$2"); // no line ends inside a name or a range, or between a number and its unit
const glossary = (parent, w, items, width, gap) => {
  for (const [name, words] of items) {
    const s = parent.addStack();
    s.size = new Size(w, 0);
    s.topAlignContent();
    cell(s, name, width * k, 13, INK, true);
    const c = s.addStack();
    c.size = new Size(w - width * k, 0);
    put(c, glue(words), 13, GRAY, "regular", 4);
    c.addSpacer();
    parent.addSpacer(gap * k);
  }
};
// Drawing, in points from the top left
const canvas = (w, h) => {
  const c = new DrawContext();
  c.size = new Size(w, h);
  c.opaque = false;
  c.respectScreenScale = true;
  return c;
};
const area = (c, points, color) => {
  if (points.length < 3) return;
  const p = new Path();
  p.addLines(points.map(([x, y]) => new Point(x, y)));
  p.closeSubpath();
  c.addPath(p);
  c.setFillColor(color);
  c.fillPath();
};
const disc = (c, x, y, d, color) => {
  c.setFillColor(color);
  c.fillEllipse(new Rect(x - d / 2, y - d / 2, d, d));
};
const bar = (c, x, y, w, h, color) => {
  c.setFillColor(color);
  c.fillRect(new Rect(x, y, w, h));
};
const stroke = (c, points, width, color) => {
  for (let i = 1; i < points.length; i++) {
    const p = new Path();
    p.move(new Point(...points[i - 1]));
    p.addLine(new Point(...points[i]));
    c.addPath(p);
    c.setStrokeColor(color);
    c.setLineWidth(width);
    c.strokePath();
  }
  for (const [x, y] of points) disc(c, x, y, width, color);
}; // with round joints
const dashes = (c, x0, x1, y, width, color) => {
  for (let x = x0; x < x1; x += 9 * k) bar(c, x, y - width / 2, Math.min(5 * k, x1 - x), width, color);
};
const write = (c, words, x, y, w, size, color, align = "Left", weight = "regular") => {
  const s = size * k;
  c.setFont(weight === "semibold" ? Font.semiboldSystemFont(s) : Font.systemFont(s));
  c.setTextColor(color);
  c["setTextAligned" + align]();
  c.drawTextInRect(words, new Rect(x, y, w, s * 1.4));
};
// Numbers as words
const fixed = (x, n) => {
  const w = (Math.abs(x) + 1e-9).toFixed(n);
  return n ? w : w.replace(/\B(?=(\d{3})+$)/g, ",");
};
const signed = (x, n) =>
  x == null ? "–" : +(Math.abs(x) + 1e-9).toFixed(n) === 0 ? "0" : (x < 0 ? "−" : "+") + fixed(x, n);
// Builds the card for a size, or shows a list of sizes if the script runs in the app
const start = async (build, lock) => {
  const data = await dataOf(),
    make = (family, side) => {
      if (family.startsWith("accessory")) {
        const w = new ListWidget();
        lock(w, family, data);
        return w;
      }
      const [W, H] = roomOf(family),
        w = new ListWidget(),
        p =
          (family === "small" || family === "medium" ? 16 : 18) *
          (k = Math.min(1.15, family === "small" ? W / 158 : family === "extraLarge" ? W / 712 : W / 342));
      w.backgroundColor = GROUND;
      const low = p - 6 * k; // the foot stands lower than the sides, which leaves more room above it
      w.setPadding(p, p, low, p);
      w.refreshAfterDate = new Date(Date.now() + 3 * 3600000);
      if (data) build(w, family, W - 2 * p, H - p - low, data, side);
      else put(w, "No data yet. Connect to the internet and tap.", 13, INK, "regular", 3);
      return w;
    };
  if (config.runsInWidget) {
    const family = config.widgetFamily || "large";
    Script.setWidget(
      make(family, family.startsWith("accessory") || family === "small" || family === "medium" ? null : sideOf(family)),
    );
    return Script.complete();
  }
  const ask = new Alert(),
    sizes = [
      ["Small", "small"],
      ["Medium", "medium"],
      ["Large", "large"],
      ["Extra large", "extraLargePortrait"],
      ...TABS.map((q) => [q[1], "large", q[0]]),
    ];
  ask.title = TITLE;
  ask.message = "Version " + VERSION + ". Preview a size or a side. To use the card, add it to your Home Screen.";
  for (const [name] of sizes) ask.addAction(name);
  ask.addAction("Sources and credits on GitHub");
  ask.addCancelAction("Close");
  const n = await ask.presentSheet();
  if (n === sizes.length) Safari.open(HOME);
  if (n < 0 || n >= sizes.length) return;
  const [, family, side] = sizes[n],
    w = make(family, side);
  await w["present" + family[0].toUpperCase() + family.slice(1)]();
};
// END OF THE SHARED LINES ------------------------------------------------------------------------------------------------------

// MONTHS ARE WHOLE NUMBERS HERE: 12 x the year + the month - 1. Every value is a mean of three months, as in NOAA's index. The traces run over 28 months, the latest three-month mean at number BACK
const BACK = 17,
  SPAN = 28,
  KS = Array.from({ length: SPAN }, (_, i) => i),
  mi = (s) => +s.slice(0, 4) * 12 + +s.slice(5, 7) - 1,
  month = (m) => MONTHS[m % 12],
  season = (m) => month(m - 1) + "–" + month(m + 1);
const phase = (v) => {
    const a = Math.round(v * 10) / 10;
    return a >= 0.5 ? 1 : a <= -0.5 ? -1 : 0;
  },
  NAMES = { 1: "El Niño", 0: "Neutral", "-1": "La Niña" };
const classOf = (x) => {
  const v = Math.round(Math.abs(x) * 10) / 10;
  return v >= 2 ? "very strong" : v >= 1.5 ? "strong" : v >= 1 ? "moderate" : "weak";
};
// The steps in their order: key, name, digits, unit, and true if the large size has it. The file's key nino34 holds RONI, NOAA's relative index. Niño 3.4 is the region, and ONI its plain index, which stands beside RONI
const STEPS = [
  ["trade_winds", "Trade winds", 1, "m/s", true],
  ["warm_water", "Warm water", 1, "°C", true],
  ["nino34", "RONI", 1, "°C", true],
  ["rain_clouds", "Rain clouds", 0, "W/m²", true],
  ["pressure", "Pressure", 1, "SOI"],
  ["globe", "Globe", 2, "°C", true],
];
const ONI = ["oni", "Niño 3.4 (ONI)", 1, "°C", true],
  tableOf = (s, large) =>
    STEPS.filter((q) => !large || q[4]).flatMap((q) => (q[0] === "nino34" && s.steps.oni ? [q, ONI] : [q]));
// ONI for the same months as RONI, or nothing while it is a month behind
const plainOf = (s) => {
  const a = s.steps.nino34,
    b = s.steps.oni;
  return a && b && a.m === b.m ? b : null;
};
const full = (r, n, unit) => (!r ? "–" : unit === "SOI" ? "SOI " + signed(r.v, n) : signed(r.v, n) + " " + unit);
// The data as the drawing wants them: every trace turned so that up is the El Niño side. lamp: 1 or -1 if a step is far from normal on one side. The sea surface is judged by the value as shown, as its class is
const storyOf = (d) => {
  const steps = {},
    E = d.event,
    O = d.outlook,
    Q = d.equator;
  for (const [id, r] of Object.entries(d.steps)) {
    const up = r.el_nino_side,
      turn = (a) => a.map((v) => (v == null ? null : up * v)),
      a = turn(r.events_low),
      b = turn(r.events_high),
      sea = id === "nino34",
      v = sea ? Math.round(r.value * 10) / 10 : up * r.value,
      far = sea ? 0.5 : r.standard_deviation;
    steps[id] = {
      from: mi(r.first),
      m: mi(r.centre),
      v: r.value,
      sd: r.standard_deviation,
      lamp: v >= far ? 1 : v <= -far ? -1 : 0,
      line: turn(r.trace),
      lo: up > 0 ? a : b,
      hi: up > 0 ? b : a,
      then: r.same_months,
      best: r.peak,
      tops: { 1: r.el_nino_peaks, "-1": r.la_nina_peaks },
    };
  }
  return {
    now: { m: mi(d.latest.centre), v: d.latest.value },
    from: mi(d.first),
    steps,
    past: E && { sign: E.sign, year: E.year, years: E.compared_with },
    tops: { 1: d.strongest.el_nino, "-1": d.strongest.la_nina },
    far: O && { from: mi(O.first), lo: O.low, mid: O.median, hi: O.high, issued: O.issued },
    where: Q && {
      wind: [Q.wind.west, Q.wind.centre, Q.wind.east],
      sea: [Q.sea_surface.nino4, Q.sea_surface.nino34, Q.sea_surface.nino3, Q.sea_surface.nino12],
    },
  };
};

// THE SIDES BEHIND THE i: name, words, and true if the large size has room for it
const read = (s) => [
  ["Order", "Top to bottom: each step follows from the one above", true],
  ["Values", "Means of three months, as NOAA uses. Weather averages out", true],
  ["Up, red", "The El Niño side", true],
  ["Down, blue", "The La Niña side", true],
  [
    "Grey",
    "The three strongest " +
      (s.past
        ? NAMES[s.past.sign] + "s since 1979 at the same months, and what followed"
        : "events since 1979, drawn while an event is on"),
    true,
  ],
  ["Dotted", "NOAA’s outlook with its 90% range", true],
  ["Niño 3.4", "The plain index of the same sea surface, on the scale of RONI"],
  ["Upright line", "The latest three months"],
  ["Dots", "Filled when a step is far from normal, hollow when it is near", true],
  ["Strength", "0.5 weak, 1 moderate, 1.5 strong, 2 °C very strong", true],
  ["Equator", "Arrows: trade winds weaker (red) or stronger (blue). Area: sea surface less the tropical mean"],
  ["Selection", "One long series for each step, which serves El Niño and La Niña alike"],
  ["Share", "The arrow out of the box opens a picture of this view, to post, send or save"],
];
const meaning = () => [
  ["ENSO", "Natural cycle: El Niño is warm, La Niña is cool", true],
  ["Trade winds", "Hold warm water in the west. Weaker in El Niño, stronger in La Niña", true],
  ["Warm water", "Heat in the top 300 m along the equator. It builds up before El Niño and is lost during it", true],
  ["RONI", "Sea surface of the Niño 3.4 region less the tropical mean, which takes out background warming", true],
  ["Niño 3.4", "The plain index of the region 5° N–5° S, 170–120° W, ONI. It includes background warming"],
  ["Rain clouds", "Heat that leaves for space near 180°. Tall rain clouds reduce it", true],
  ["Pressure", "Tahiti less Darwin. Low in El Niño, high in La Niña"],
  ["Globe", "Air temperature above the human-caused level. ENSO drives much of this swing", true],
  ["The loop", "Rain clouds follow the warm water and change the winds further"],
  ["The end", "El Niño fades as the equator loses its heat. La Niña often follows"],
];
const methods = (s) => [
  ["RONI", "NOAA, Relative Oceanic Niño Index, ERSSTv6, against 1991–2020", true],
  ["Niño 3.4", "NOAA, ONI, against moving 30-year periods"],
  ["Outlook", "NOAA, official RONI outlook" + (s.far && s.far.issued ? ", " + s.far.issued : ""), true],
  ["Trade winds", "NOAA, 850 hPa, 175–140° W. New reanalysis since March 2026", true],
  ["Warm water", "NOAA, 130° E–80° W, against 1981–2010", true],
  ["Rain clouds", "NOAA, outgoing longwave radiation, 170° E–140° W", true],
  ["Pressure", "NOAA, Southern Oscillation Index, two stations"],
  ["Globe", "ERA5 (ECMWF) less human-caused warming (IGCC). Zero: 1991–2020", true],
  ["Equator", "NOAA, winds and relative sea surface"],
  ["Events", "Ranked by the highest RONI since 1979", true],
  ["Dots", "Filled from 1 standard deviation of 1991–2020, RONI from 0.5"],
  ["Version", VERSION, true],
];
// The numbers of now beside those of the strongest events. During an event: at the same months, then the furthest of each. Else: the furthest of El Niños, then of La Niñas
const events = (parent, w, s, large, h, both) => {
  const P = s.past,
    part = (title, years, of, first) => {
      const top = row(parent, w, h * k);
      put(top, title, 13, INK, "semibold");
      top.addSpacer();
      [first, ...years].forEach((y, i) => cell(top, y, 45 * k, 13, i ? MUTED : INK));
      for (const [id, name, n, unit] of tableOf(s, large)) {
        const a = s.steps[id],
          v = a ? of(a) : [],
          q = row(parent, w, h * k);
        put(q, name + ", " + unit, 13);
        q.addSpacer();
        for (let i = 0; i < 4; i++) cell(q, v[i] == null ? "–" : signed(v[i], n), 45 * k, 13, i ? GRAY : INK);
      }
    };
  if (P) part("Same months", P.years, (a) => a.then, P.year);
  else part("El Niño, peak", s.tops[1], (a) => [a.then[0], ...a.tops[1]], "Now");
  if (both) {
    parent.addSpacer(10 * k);
    if (P) part("Peak", P.years, (a) => a.best, P.year);
    else part("La Niña, peak", s.tops[-1], (a) => [a.then[0], ...a.tops[-1]], "Now");
  }
};

// RONI, and the plain index under it
const pair = (parent, name, r) => {
  const q = parent.addStack();
  q.centerAlignContent();
  put(q, name, 13);
  q.addSpacer(4 * k);
  put(q, full(r, 1, "°C"), 13, INK, "semibold");
};

// DRAWING
// One step on the time axis, from y0 down. Red and blue: this time, above and below the middle line. Grey: the range of the three events. Dots, only for the sea surface: NOAA's outlook with its 90% range
// two: RONI and Niño 3.4 have a panel each, on one scale
const trace = (c, s, key, y0, w, h, two) => {
  const r = s.steps[key];
  if (!r) return;
  const of = (a) => KS.map((i) => a[i + s.from - r.from] ?? null),
    line = of(r.line),
    lo = of(r.lo),
    hi = of(r.hi),
    end = KS.filter((i) => line[i] != null).pop(),
    F = key === "nino34" ? s.far : null,
    ahead = (name) =>
      KS.map((i) => (F && i > end ? (F[name][i + s.from - F.from] ?? null) : F && i === end ? line[end] : null)),
    mid = ahead("mid"),
    low = ahead("lo"),
    high = ahead("hi"),
    mate = two && s.steps[{ nino34: "oni", oni: "nino34" }[key]],
    O = two && key === "oni" ? s.far : null,
    also = [
      ...(mate ? ["line", "lo", "hi"].flatMap((n) => KS.map((i) => mate[n][i + s.from - mate.from] ?? null)) : []),
      ...(O ? ["lo", "hi"].flatMap((n) => KS.filter((i) => i > end).map((i) => O[n][i + s.from - O.from] ?? null)) : []),
    ]; // all that the other panel shows
  const all = [1.5 * r.sd, -1.5 * r.sd, ...line, ...lo, ...hi, ...low, ...high, ...also].filter((v) => v != null),
    top = Math.max(...all),
    span = top - Math.min(...all) || 1,
    x = (i) => ((i + 0.5) / SPAN) * w,
    y = (v) => y0 + (0.07 + ((top - v) / span) * 0.86) * h,
    warm = line[end] >= 0;
  const range = (a, b, color) => {
    const q = KS.filter((i) => a[i] != null && b[i] != null);
    area(c, [...q.map((i) => [x(i), y(a[i])]), ...[...q].reverse().map((i) => [x(i), y(b[i])])], color);
  };
  range(hi, lo, hue("#F5F1E8", 0.2));
  range(high, low, hue(warm ? "#F0957A" : "#7CC4CF", 0.3));
  bar(c, 0, y(0) - 0.5, w, 1, hue("#F5F1E8", 0.35));
  const points = KS.filter((i) => mid[i] != null).map((i) => [x(i), y(mid[i])]);
  let left = 0;
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1],
      [bx, by] = points[i],
      long = Math.hypot(bx - ax, by - ay);
    for (; left < long; left += 4.5 * k)
      disc(c, ax + ((bx - ax) * left) / long, ay + ((by - ay) * left) / long, 2.2 * k, warm ? WARM : COOL);
    left -= long;
  }
  for (const i of KS.slice(1)) {
    // a piece that crosses the middle line changes its colour there
    const a = line[i - 1],
      b = line[i];
    if (a == null || b == null) continue;
    const cut = a * b < 0 ? [x(i - 1) + ((a / (a - b)) * w) / SPAN, y(0)] : null,
      from = [x(i - 1), y(a)],
      to = [x(i), y(b)],
      color = (v) => (v < 0 ? COOL : RUST);
    if (cut) {
      stroke(c, [from, cut], 2 * k, color(a));
      stroke(c, [cut, to], 2 * k, color(b));
    } else stroke(c, [from, to], 2 * k, color(a || b));
  }
  if (end != null) disc(c, x(end), y(line[end]), 6 * k, warm ? RUST : COOL);
};
// All steps under each other with an upright line at the latest three months, and the years at the foot
const traces = (s, list, w, h, axis, two) => {
  const c = canvas(w, list.length * h + (axis ? 17 * k : 0)),
    at = ((BACK + 0.5) / SPAN) * w;
  list.forEach(([key], i) => trace(c, s, key, i * h, w, h, two));
  bar(c, at - 0.5, 0, 1, list.length * h, hue("#F5F1E8", 0.35));
  if (axis)
    for (const i of KS)
      if ((s.from + i) % 12 === 0) {
        const x = (i / SPAN) * w;
        bar(c, x, list.length * h, 1, 5 * k, MUTED);
        if (i < SPAN - 5) write(c, String((s.from + i) / 12), x + 4 * k, list.length * h, 40 * k, 13, MUTED);
      }
  return c.getImage();
};
// The dots at the left, joined in the order of the steps
const lamps = (s, list, h) => {
  const c = canvas(14 * k, list.length * h);
  list.forEach(([key], i) => {
    const r = s.steps[key],
      y = i * h + 8 * k;
    if (key === "oni") return bar(c, 3.5 * k, y - 6 * k, 1, h, hue("#F5F1E8", 0.3)); // a second measure of the step above, with no dot of its own
    if (i < list.length - 1) bar(c, 3.5 * k, y + 6 * k, 1, h - 12 * k, hue("#F5F1E8", 0.3));
    if (r && !r.lamp) {
      c.setStrokeColor(GRAY);
      c.setLineWidth(1.5 * k);
      c.strokeEllipse(new Rect(0.75 * k, y - 3.25 * k, 6.5 * k, 6.5 * k));
    } else disc(c, 4 * k, y, 8 * k, !r ? hue("#F5F1E8", 0.2) : r.lamp > 0 ? RUST : COOL);
  });
  return c.getImage();
};
// The equator from Indonesia to Peru: the wind of three boxes as arrows, the sea surface of the four Niño regions as a profile
const equator = (s, w, h) => {
  const c = canvas(w, h),
    p = s.where,
    X = (lon) => ((lon - 130) / 150) * w,
    sky = 18 * k,
    ph = h - sky - 17 * k,
    foot = sky + ph;
  if (!p) return c.getImage();
  const v = p.sea,
    top = Math.max(1, ...v),
    span = top - Math.min(-0.5, ...v),
    y = (q) => sky + ((top - q) / span) * ph,
    points = [
      [160, v[0]],
      [185, v[0]],
      [215, v[1]],
      [240, v[2]],
      [268, v[3]],
      [280, v[3]],
    ],
    cut = points.flatMap(([lon, q], i) => {
      const b = points[i - 1];
      return b && b[1] * q < 0
        ? [
            [b[0] + ((lon - b[0]) * b[1]) / (b[1] - q), 0],
            [lon, q],
          ]
        : [[lon, q]];
    });
  bar(c, 0, y(0) - 0.5, w, 1, hue("#F5F1E8", 0.35));
  for (const [sign, hex] of [
    [1, "#D2603F"],
    [-1, "#7CC4CF"],
  ]) {
    area(c, [[X(160), y(0)], ...cut.map(([lon, q]) => [X(lon), y(q * sign > 0 ? q : 0)]), [w, y(0)]], hue(hex, 0.45));
    cut.slice(1).forEach(([lon, q], i) => {
      if (q * sign + cut[i][1] * sign > 0)
        stroke(
          c,
          [
            [X(cut[i][0]), y(cut[i][1])],
            [X(lon), y(q)],
          ],
          2 * k,
          hue(hex),
        );
    });
  }
  [157.5, 202.5, 232.5].forEach((lon, i) => {
    const a = p.wind[i],
      x = X(lon),
      m = 9 * k;
    if (Math.abs(a) < 1) return disc(c, x, m, 5 * k, GRAY);
    const half = Math.min(Math.max((Math.abs(a) * w) / 60, 10 * k), w * 0.2) / 2,
      way = a < 0 ? 1 : -1,
      tip = x + way * half,
      color = a < 0 ? RUST : COOL;
    stroke(
      c,
      [
        [x - way * half, m],
        [tip, m],
      ],
      2 * k,
      color,
    );
    stroke(
      c,
      [
        [tip - way * 5 * k, m - 5 * k],
        [tip, m],
        [tip - way * 5 * k, m + 5 * k],
      ],
      2 * k,
      color,
    );
  });
  const tag = (q, x, align) =>
    write(c, signed(q, 1) + "°", x, Math.max(0, Math.min(y(q), y(0)) - 18 * k), 48 * k, 13, INK, align, "semibold");
  tag(v[0], X(160), "Left");
  tag(v[3], w - 48 * k, "Right");
  bar(c, X(180), foot, 1, 4 * k, MUTED);
  write(c, "Indonesia", 0, foot, 80 * k, 13, MUTED);
  write(c, "180°", X(180) + 4 * k, foot, 40 * k, 13, MUTED);
  write(c, "Peru", w - 50 * k, foot, 50 * k, 13, MUTED, "Right");
  return c.getImage();
};

// THE CARD in each size. cw and ch: the room inside its margins
const build = (w, family, cw, ch, data, side) => {
  const s = storyOf(data),
    N = s.now,
    p = phase(N.v),
    date = season(N.m) + " " + Math.floor((N.m + 1) / 12),
    kind = p ? NAMES[p] + ", " + classOf(N.v) : "Neutral",
    large = family === "large",
    wide = family === "extraLarge",
    body = column(w, cw, ch),
    plain = plainOf(s),
    two = !large && !!plain,
    list = STEPS.filter((q) => !large || q[4]).flatMap((q) =>
      two && q[0] === "nino34" ? [q, ["oni", "Niño 3.4", 1, "°C"]] : [q],
    ),
    // The picture of a view, drawn with the same data. The repository keeps each one. No pictures yet for new data: no share
    share = (view) => (data.views ? VIEWS + data.views + "/" + view + ".png" : null);
  const hero = (parent, size) => put(parent, signed(N.v, 1) + "°C", size, p < 0 ? COOL : p > 0 ? RUST : INK, "bold"),
    small = (parent, W, h) => picture(parent, traces(s, [["nino34"]], W, h), W, h);
  if (family === "small") {
    put(body, TITLE, 15, INK, "semibold");
    hero(body, 28);
    put(body, kind, 13);
    body.addSpacer();
    small(body, cw, 42 * k);
    body.addSpacer(2 * k);
    return foot(body, cw);
  }
  if (family === "medium") {
    const part = 122 * k,
      rest = cw - part - 12 * k,
      h = ch - 35 * k,
      five = STEPS.filter((q) => q[0] !== "nino34");
    masthead(body, cw, "RONI, " + date, 15, false, share("medium"));
    const q = body.addStack(),
      left = column(q, part, h);
    q.addSpacer(12 * k);
    hero(left, 28);
    put(left, kind, 13);
    if (plain) pair(left, "Niño 3.4", plain);
    left.addSpacer();
    small(left, part, (plain ? 26 : 40) * k);
    picture(q, lamps(s, five, h / 5), 14 * k, h);
    const right = column(q, rest - 14 * k, h);
    for (const [key, name, n, unit] of five) {
      const r = row(right, rest - 14 * k, h / 5);
      put(r, name, 13);
      r.addSpacer();
      put(r, full(s.steps[key], n, unit), 13, INK, "semibold");
    }
    body.addSpacer();
    return foot(body, cw, true);
  }
  if (side) {
    tabsOf(body, cw, side);
    const items = { read, meaning, methods }[side];
    if (items)
      glossary(
        body,
        cw,
        items(s).filter((q) => !large || q[2]),
        88,
        large ? 2 : 5,
      );
    else {
      if (wide) {
        events(body, cw, s, false, 15, true);
      } else events(body, cw, s, large, large ? 17 : 24, true);
      if (!large && !wide) {
        body.addSpacer(10 * k);
        const q = row(body, cw, 34 * k),
          years = s.past ? s.past.years : s.tops[1];
        put(
          q,
          "A year stands for the event that began in it." +
            (years.includes(1982) ? " In 1982 a volcano, El Chichón, cooled the globe" : ""),
          13,
          MUTED,
          "regular",
          2,
        );
        q.addSpacer();
      }
    }
    body.addSpacer();
    const picked = side === "events" && !wide && share(large ? "large-events" : "extra-large-events");
    if (picked || family === "extraLargePortrait") {
      const q = row(body, cw, 20 * k);
      put(q, picked ? "Share this view" : "All sources, credits and code on GitHub", 13, GOLD);
      q.addSpacer();
      q.url = picked || HOME;
    }
    return;
  }
  // the first season of the outlook in another phase than now, else its last one
  const F = s.far,
    ahead = F ? F.mid.map((_, i) => F.from + i).filter((m) => m > N.m) : [],
    to = ahead.find((m) => phase(F.mid[m - F.from]) !== p),
    next = ahead.length
      ? "NOAA: " +
        (to
          ? NAMES[phase(F.mid[to - F.from])].replace("Neutral", "neutral") + " by " + season(to)
          : (p ? NAMES[p] : "neutral") + " to " + season(ahead[ahead.length - 1]))
      : "";
  const head = (parent, W) => {
    const q = row(parent, W, 50 * k);
    hero(q, 34);
    q.addSpacer(12 * k);
    const c = q.addStack();
    c.layoutVertically();
    put(c, kind, 15, INK, "semibold");
    const line = c.addStack();
    put(line, "sea surface, RONI", 13);
    if (asked) {
      line.addSpacer(12 * k);
      looked(line);
    }
    if (next) put(c, next, 13);
    q.addSpacer();
  };
  const where = (parent, W, h) => {
    const q = row(parent, W, 17 * k);
    put(q, "Equator: wind and sea against normal", 13);
    q.addSpacer();
    picture(parent, equator(s, W, h - 17 * k), W, h - 17 * k);
  };
  const story = (parent, W, h) => {
    // dots, words and traces stand beside each other in strips of the same height
    const q = parent.addStack(),
      n = list.length,
      words = 108 * k,
      T = W - 14 * k - words;
    q.topAlignContent();
    picture(q, lamps(s, list, h), 14 * k, n * h);
    const c = column(q, words, n * h);
    for (const [key, name, digits, unit] of list) {
      const a = column(c, words, h),
        r = s.steps[key];
      if (key === "nino34" && plain && !two) {
        pair(a, name, r);
        a.addSpacer(2 * k);
        pair(a, "Niño 3.4", plain);
        a.addSpacer();
        continue;
      }
      cell(a, name, words, 13, GRAY, true);
      const v = a.addStack();
      v.centerAlignContent();
      put(v, full(r, digits, unit), 13, INK, "semibold");
      if (r && r.m !== s.from + BACK) {
        v.addSpacer(4 * k);
        put(v, "to " + month(r.m + 1), 11, MUTED);
      }
      a.addSpacer();
    } // a source that is a month behind says so
    picture(q, traces(s, list, T, h, false, two), T, n * h);
    const foot = parent.addStack(),
      key = row(foot, 14 * k + words, 17 * k);
    if (s.past) {
      const m = key.addStack();
      m.size = new Size(9 * k, 8 * k);
      m.cornerRadius = 4 * k;
      m.backgroundColor = hue("#F5F1E8", 0.3);
      m.addSpacer();
      key.addSpacer(5 * k);
      put(key, s.past.years.join(", "), 11, MUTED);
    }
    key.addSpacer();
    picture(foot, traces(s, [], T, 0, true), T, 17 * k);
  };
  masthead(body, cw, date, 17, true, share(wide ? "ipad" : large ? "large" : "extra-large"), true);
  if (wide) {
    const W = (cw - 32 * k) / 2,
      h = ch - 42 * k,
      q = body.addStack(),
      left = column(q, W, h);
    q.addSpacer(32 * k);
    const right = column(q, W, h);
    head(left, W);
    left.addSpacer();
    where(left, W, h - (50 + (tableOf(s).length + 1) * 16 + 8) * k);
    left.addSpacer();
    events(left, W, s, false, 16, false);
    story(right, W, (h - 18 * k) / list.length);
    body.addSpacer();
    return foot(body, cw, true);
  }
  head(body, cw);
  body.addSpacer(6 * k);
  if (large) story(body, cw, (ch - (26 + 50 + 6 + 17 + 14 + 5) * k) / 5);
  else {
    where(body, cw, 98 * k);
    body.addSpacer(8 * k);
    story(body, cw, (ch - (26 + 50 + 6 + 98 + 8 + 17 + 14 + 6) * k) / list.length);
  }
  body.addSpacer();
  foot(body, cw, true);
};
// LOCK SCREEN: iOS takes all colour away
const lock = (w, family, data) => {
  const v = data ? data.latest.value : 0,
    p = phase(v),
    now = data ? signed(v, 1) : "–",
    name = p ? NAMES[p] : "ENSO",
    S = data ? data.steps : {},
    add = (words, size, bold) => {
      const t = w.addText(words);
      t.font = bold ? Font.semiboldSystemFont(size) : Font.systemFont(size);
      t.lineLimit = 1;
      t.minimumScaleFactor = 0.7;
      return t;
    };
  if (family === "accessoryInline") return add(name + " " + now + "°C", 15);
  if (family === "accessoryCircular") {
    w.addAccessoryWidgetBackground = true;
    add(now, 20, true).centerAlignText();
    return add("°C", 11).centerAlignText();
  }
  add(name + " " + now + "°C", 15, true);
  add("Trades " + (S.trade_winds ? signed(S.trade_winds.value, 1) + " m/s" : "–"), 15);
  add("Globe " + (S.globe ? signed(S.globe.value, 2) + "°C" : "–"), 15);
};
await start(build, lock);
