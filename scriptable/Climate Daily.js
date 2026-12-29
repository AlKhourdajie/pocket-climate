// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: red; icon-glyph: chart-line;

// CLIMATE DAILY. The state of the climate system: heat, water, ice and gases. Edition for Scriptable, a free app for iPhone and iPad.
// © 2026 Alaa Al Khourdajie, MIT licence. https://github.com/AlKhourdajie/pocket-climate
// The data belong to their providers, who are named behind the i and in CREDITS.md. Every number comes from one small file, which the
// repository makes several times a day from the providers' own files. METHODS.md describes each number.
const FILE = "climate-daily.json",
  TITLE = "Climate Daily",
  FOOT = "Data: ECMWF, NOAA, NSIDC, IGCC";
const TABS = [
  ["read", "Read", 36],
  ["meaning", "Meaning", 62],
  ["methods", "Methods", 64],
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
// post: what the share button opens, a post with the numbers on show or a picture of the view. aside: what a tap found stands elsewhere on the card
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
      w.setPadding(p, p, p, p);
      w.refreshAfterDate = new Date(Date.now() + 3 * 3600000);
      if (data) build(w, family, W - 2 * p, H - 2 * p, data, side);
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
  ask.message = "Preview a size or a side. To use the card, add it to your Home Screen.";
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

// DATES: 2026-12-13 is a day, 2026-11 a month, 2025 a year
const DAY = 86400000,
  dayOf = (s) => Date.parse(s + "T00:00:00Z") / DAY,
  partsOf = (day) => {
    const d = new Date(day * DAY);
    return { y: d.getUTCFullYear(), m: d.getUTCMonth(), n: d.getUTCDate() };
  };
const sayDay = (day) => {
    const p = partsOf(day);
    return p.n + " " + MONTHS[p.m];
  },
  sayEnd = (s) => (s.length === 4 ? s : MONTHS[+s.slice(5, 7) - 1]);

// THE TABLE. One row for each quantity: its name, the latest value if it has one of its own, the unit, the end of its period, and the changes. warm: 1 if more of it goes with warming, -1 if less of it does
const phaseOf = (v) => {
  const a = Math.round(Math.abs(v) * 10) / 10;
  return a < 0.5
    ? "neutral"
    : (v > 0 ? "El Niño, " : "La Niña, ") +
        (a >= 2 ? "very strong" : a >= 1.5 ? "strong" : a >= 1 ? "moderate" : "weak");
};
const rowsOf = (D) => {
  const make = (key, name, unit, n, warm, show) => {
    const r = D[key];
    return {
      name,
      unit,
      v: show ? (r ? show(r.value) : "–") : "",
      date: r ? sayEnd(r.end) : "",
      from: r && r.start && r.start !== "1850–1900" ? "(" + r.start + ")" : "",
      cells: ["decade", "since"].map((c) => {
        const x = r ? r[c] : null,
          w = signed(x, n);
        return [w, x == null || w === "0" ? GRAY : x * warm > 0 ? WARM : COOL];
      }),
    };
  };
  const plain = (n) => (v) => fixed(v, n),
    E = D.enso,
    C = D.co2,
    R = D.co2_since_2020;
  return {
    air: make("air", "Air, 12 months", "°C", 2, 1),
    human: make("human_caused", "Human-caused", "°C", 2, 1),
    enso: { ...make("enso", "ENSO (RONI)", "°C", 1, 0, (v) => signed(v, 1)), tail: E ? phaseOf(E.value) : "–", color: GRAY },
    top: make("sea_surface", "Sea surface", "°C", 2, 1),
    heat: make("ocean_heat", "Ocean heat", "ZJ", 0, 1),
    sea: make("sea_level", "Sea level", "mm", 0, 1),
    ph: make("ocean_ph", "Ocean pH", "", 2, -1, plain(2)),
    north: make("arctic", "Arctic sea ice", "M km²", 2, -1, plain(1)),
    south: make("antarctic", "Antarctic sea ice", "M km²", 2, -1, plain(1)),
    glaciers: make("glaciers", "Glacier loss", "mm", 0, 1),
    sheets: make("ice_sheets", "Ice sheet loss", "mm", 0, 1),
    co2: make("co2", "CO₂", "ppm", 0, 1, plain(1)),
    rise: {
      name: "CO₂ since 2020",
      unit: "ppm",
      v: R ? signed(R.value, 0) : "–",
      tail: R ? "C1 IMPs to 2030: " + R.pathways_2020_2030.join("–") : "–",
      color: GOLD,
    },
    ch4: make("methane", "Methane", "ppb", 0, 1, plain(0)),
  };
};
// The address of a new Bluesky post with the numbers on show, under Bluesky's limit of 300 characters. It opens as a draft: nothing is published before the person taps Post
const postOf = (D, R) => {
  const last = dayOf(D.last),
    off = D.record_now - D.now;
  return (
    "https://bsky.app/intent/compose?text=" +
    encodeURIComponent(
      [
        "Global air temperature on " +
          sayDay(last) +
          " " +
          partsOf(last).y +
          ": " +
          signed(D.now, 2) +
          " °C above 1850–1900, " +
          (off < 0.005 ? "a record for the date" : off.toFixed(2) + " °C off the record for the date"),
        "Last 12 months: " + R.air.cells[1][0] + " °C. Human-caused: " + R.human.cells[1][0] + " °C (" + R.human.date + ")",
        "ENSO (RONI): " + R.enso.v + " °C, " + R.enso.tail,
        "CO₂: " + R.co2.v + " ppm",
        HOME,
      ].join("\n"),
    )
  );
};
// The widths of the columns: the change of a decade, the change since 1850–1900, and the brackets
const COLUMNS = [42, 45, 46];
const line = (parent, w, r, size, h) => {
  const s = row(parent, w, h * k),
    gap = () => s.addSpacer(4 * k);
  put(s, r.v || !r.unit ? r.name : r.name + ", " + r.unit, size);
  if (r.v) {
    gap();
    put(s, r.v, size, INK, "semibold");
  }
  if (r.v && r.unit) {
    gap();
    put(s, r.unit, size);
  }
  if (r.date) {
    gap();
    put(s, r.date, 11, MUTED);
  }
  s.addSpacer();
  if (r.tail) return put(s, r.tail, 11, r.color);
  const [decade, since] = r.cells;
  put(s, decade[0], size, decade[1]); // ends where the next column begins, so it needs no width of its own
  cell(s, since[0], COLUMNS[1] * k, size, since[1]);
  s.addSpacer(3 * k);
  // the brackets fill their column, so two empty lines hold its width in place of a flexible gap
  const c = s.addStack(),
    hold = () => {
      const q = c.addStack();
      q.size = new Size((COLUMNS[2] - 3) * k, 1);
      q.addSpacer();
    };
  c.layoutVertically();
  hold();
  put(c, r.from, 11, MUTED);
  hold();
};
const heads = (parent, w) => {
  const s = row(parent, w, 15 * k);
  put(s, "Latest", 11, MUTED);
  s.addSpacer();
  cell(s, "Decade", (COLUMNS[0] + 6) * k, 11, MUTED);
  cell(s, "1850–1900", (COLUMNS[1] + COLUMNS[2] - 2) * k, 11, MUTED);
};
const rule = (parent, w) => {
  parent.addSpacer(3 * k);
  const s = parent.addStack();
  s.size = new Size(w, 1);
  s.backgroundColor = hue("#F5F1E8", 0.18);
  s.addSpacer();
  parent.addSpacer(3 * k);
};

// THE SIDES BEHIND THE i: name, words, and true if the large size has room for it
const read = () => [
  ["Headline", "Global air temperature of the latest day, above 1850–1900", true],
  ["Red line", "The last 12 months"],
  ["Grey area", "Record for the date since 1940. Red above it is a new record", true],
  ["1.5° and 2°", "Paris Agreement limits, for averages over about 20 years", true],
  [
    "Latest",
    "Newest value and the end of its period. Air, sea surface and sea ice are 12-month means, which removes the seasons",
  ],
  ["Decade", "Mean of the last ten full years less the ten before. Weather and most of ENSO average out", true],
  ["1850–1900", "Change since then. Brackets mark a later start", true],
  ["Colours", "Red: as expected from rising CO₂. Blue: the opposite", true],
  ["C1 IMPs", "Three IPCC pathways to 1.5 °C, with CO₂ up by 13–18 ppm from 2020 to 2030", true],
  ["Selection", "Heat, water, ice and gases. Values that swing from year to year are left out"],
  ["Share", "Opens a draft post on Bluesky with the main numbers on show"],
];
const meaning = (large) => [
  ["Air", "Surface air worldwide. ENSO still moves a 12-month mean", true],
  ["Human-caused", "Caused by people. ENSO, sun and volcanoes are left out", true],
  ["ENSO (RONI)", "El Niño (+) warms the globe, La Niña (−) cools it. RONI: Niño 3.4 less the tropical mean", true],
  ["Sea surface", "Ocean outside the polar regions"],
  ["Ocean heat", "About 90% of the excess heat"],
  ["Sea level", "Rises as seawater warms and expands, land ice melts and less water is stored on land", true],
  ["Ocean pH", "Falls as the ocean takes up CO₂ and becomes more acidic"],
  [large ? "Arctic ice" : "Sea ice", "Area with at least 15% ice. Open water absorbs more heat", true],
  ["Glacier loss", "Worldwide, in mm of sea level"],
  ["Ice sheet loss", "Greenland and Antarctica, in mm of sea level"],
  ["CO₂", "Main cause of warming. Much of it stays for centuries", true],
  ["CO₂ since 2020", "Emissions less the uptake by land and ocean", true],
  ["Methane", "Strong warming over about 12 years, so cuts act fast"],
];
const methods = (large, D) => [
  ["Air", "ERA5, ECMWF and C3S" + (D.air ? ", to " + sayEnd(D.air.end) + " " + D.air.end.slice(0, 4) : ""), true],
  ["Line and record", "ERA5, ECMWF and C3S, latest day preliminary", true],
  [
    "Human-caused",
    "IGCC" +
      (D.human_caused && D.human_caused.likely_range
        ? ", likely range " + D.human_caused.likely_range.join("–") + " °C"
        : ""),
    true,
  ],
  ["ENSO (RONI)", "NOAA, Relative Oceanic Niño Index, three-month mean", true],
  ["Sea surface", "ERA5, 60° S–60° N"],
  ["Ocean heat", "IGCC, full depth"],
  ["Sea level", "IGCC, global mean", true],
  ["Ocean pH", "Copernicus Marine, decade from the trend since 1985"],
  [large ? "Arctic ice" : "Sea ice", "NSIDC, extent, 365-day mean", true],
  ["Glacier loss", "WGMS and C3S, 9,582 Gt"],
  ["Ice sheet loss", "IMBIE 2026, 11,309 ± 565 Gt"],
  ["CO₂", "NOAA, global, season removed. Earlier years: IGCC", true],
  ["C1 IMPs", "LD, Ren and SP of IPCC AR6. Rates: Met Office", true],
  ["Methane", "IGCC, global mean"],
  ["IGCC", "Indicators of Global Climate Change, Forster et al. 2026", true],
];

// THE CHART. Red: the last 12 months. Grey, fading down: the record of all earlier years, so red over grey is a new record. Gold: 1.5 degrees. Ivory: 2 degrees. words: the highest and the lowest day of the year in words, months: a scale under the line
const chart = (D, w, h, { step = 4, words = 0, months = false } = {}) => {
  const c = canvas(w, h),
    n = D.values.length - 1,
    first = dayOf(D.first),
    tall = words * 1.25 * k,
    dot = (words ? 10 : 8) * k,
    axis = 34 * k,
    pw = w - axis - dot / 2,
    over = words ? tall : dot / 2,
    ph = h - over - (months ? 18 * k : 0);
  const end = (p) => ({ ...p, i: dayOf(p.day) - first }),
    high = end(D.highest),
    low = end(D.lowest),
    keep = D.values.map((_, i) => i).filter((i) => (n - i) % step === 0 || i === high.i || i === low.i),
    top = Math.max(2, ...keep.map((i) => Math.max(D.values[i], D.records[i]))) + 0.06,
    least = Math.min(...keep.map((i) => Math.min(D.values[i], D.records[i])));
  const base = Math.min(1, words ? top - (top - least - 0.1) / (1 - tall / ph) : least - 0.1),
    x = (i) => axis + (i / n) * pw,
    y = (v) => over + ((top - v) / (top - base)) * ph,
    BANDS = 16,
    foot = over + ph;
  // a drawing has no colour that fades, so the grey area stands in bands. Each holds the part of the area between two heights, with the points where its edge enters and leaves
  const edge = keep.map((i) => [x(i), y(D.records[i])]),
    line = keep.map((i) => [x(i), y(D.values[i])]),
    between = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const held = (a0, a1) =>
    edge.flatMap((q, i) => {
      const p = edge[i - 1],
        cuts = p
          ? [a0, a1]
              .filter((a) => (p[1] - a) * (q[1] - a) < 0)
              .map((a) => (a - p[1]) / (q[1] - p[1]))
              .sort((a, b) => a - b)
          : [];
      return [...cuts.map((t) => between(p, q, t)), [q[0], Math.min(Math.max(q[1], a0), a1)]];
    });
  for (let b = 0; b < BANDS; b++) {
    const a0 = over + (b * ph) / BANDS,
      a1 = a0 + ph / BANDS;
    area(c, [...held(a0, a1), [x(n), a1], [x(0), a1]], hue("#F5F1E8", 0.3 - 0.0165 * b));
  }
  const upper = line.flatMap((q, i) => {
    const p = line[i - 1],
      d0 = p && p[1] - edge[i - 1][1],
      d1 = q[1] - edge[i][1];
    return [...(p && d0 * d1 < 0 ? [between(p, q, d0 / (d0 - d1))] : []), d1 < 0 ? q : edge[i]];
  });
  area(c, [...upper, ...[...edge].reverse()], hue("#D2603F", 0.55));
  dashes(c, axis, x(n), y(2), 1, hue("#F5F1E8", 0.6));
  dashes(c, axis, x(n), y(1.5), 1.5, GOLD);
  write(c, "2°", 0, y(2) - 8 * k, axis, 13, GRAY);
  write(c, "1.5°", 0, y(1.5) - 8 * k, axis, 13, GOLD);
  stroke(c, line, 2, RUST);
  disc(c, x(n), y(D.values[n]), dot, RUST);
  if (words)
    for (const p of [high, low])
      if (p.i >= 0) {
        const up = p === high,
          px = x(p.i),
          wide = 130 * k,
          late = p.i > n / 2,
          x0 = up ? Math.min(Math.max(px - wide / 2, axis), w - wide) : late ? px - wide - 8 * k : px + 8 * k;
        disc(c, px, y(p.value), 5 * k, INK);
        write(
          c,
          (up ? "max " : "min ") + p.value.toFixed(2) + ", " + sayDay(dayOf(p.day)),
          x0,
          up ? -1 : foot - tall,
          wide,
          words,
          GRAY,
          up ? (x0 === px - wide / 2 ? "Center" : x0 > axis ? "Right" : "Left") : late ? "Right" : "Left",
        );
      }
  if (months)
    for (let i = 0; i <= n; i++) {
      const p = partsOf(first + i);
      if (p.n === 1) {
        bar(c, x(i), foot, 1, 4 * k, MUTED);
        if (p.m % 3 === 0 && i < n * 0.92) write(c, MONTHS[p.m], x(i) - 1, foot + 4 * k, 40 * k, 11, MUTED);
      }
    }
  return c.getImage();
};

// THE CARD in each size. cw and ch: the room inside its margins
const build = (w, family, cw, ch, data, side) => {
  const D = data.daily,
    R = rowsOf(data.rows),
    last = dayOf(D.last),
    date = sayDay(last) + " " + partsOf(last).y,
    off = D.record_now - D.now,
    record = off < 0.005 ? "record for the date" : off.toFixed(2) + "° off the record";
  const body = column(w, cw, ch),
    hero = (parent, size) => put(parent, signed(D.now, 2) + "°C", size, RUST, "bold"),
    key = (parent, words, W = cw) => {
      const s = row(parent, W, 15 * k),
        m = s.addStack();
      m.size = new Size(12 * k, 8 * k);
      m.cornerRadius = 4 * k;
      m.backgroundColor = hue("#F5F1E8", 0.3);
      m.addSpacer();
      s.addSpacer(5 * k);
      put(s, "Record since 1940", 11, MUTED);
      s.addSpacer();
      put(s, words, 11, MUTED);
    };
  if (side) {
    const large = family === "large",
      tall = family === "extraLargePortrait",
      items = { read, meaning, methods }[side](large, data.rows).filter((q) => !large || q[2]);
    tabsOf(body, cw, side);
    glossary(body, cw, items, 104, large ? 4 : tall ? 5 : 1);
    body.addSpacer();
    if (tall) {
      const s = row(body, cw, 20 * k);
      put(s, "All sources, credits and code on GitHub", 13, GOLD);
      s.addSpacer();
      s.url = HOME;
    }
    return;
  }
  if (family === "small") {
    put(body, TITLE, 15, INK, "semibold");
    hero(body, 28);
    put(body, "Global air, " + sayDay(last), 13);
    body.addSpacer();
    picture(body, chart(D, cw, 36 * k, { step: 8 }), cw, 36 * k);
    body.addSpacer(2 * k);
    return foot(body, cw);
  }
  if (family === "medium") {
    const part = 112 * k,
      rest = cw - part - 8 * k,
      h = ch - 35 * k;
    masthead(body, cw, date, 15);
    const s = body.addStack(),
      left = column(s, part, h);
    s.addSpacer(8 * k);
    const right = column(s, rest, h);
    hero(left, 28);
    put(left, record, 13);
    left.addSpacer();
    picture(left, chart(D, part, 34 * k, { step: 8 }), part, 34 * k);
    const since = (r, name) => ({ ...r, name, v: r.cells[1][0] }),
      five = [
        {
          name: "Range",
          v: D.lowest.value.toFixed(2) + " to " + D.highest.value.toFixed(2),
          unit: "°C",
          date: String(D.year),
        },
        since(R.air, "12 months"),
        since(R.human, "Human-caused"),
        R.enso,
        R.co2,
      ];
    for (const r of five) {
      const q = row(right, rest, h / 5);
      put(q, r.name, 13);
      q.addSpacer();
      put(q, r.v + " " + r.unit, 13, INK, "semibold");
      cell(q, r.date, 36 * k, 11, MUTED);
    }
    body.addSpacer();
    return foot(body, cw, true);
  }
  // large, and extra large on an iPhone (upright) and on an iPad (two columns)
  const wide = family === "extraLarge",
    W = wide ? (cw - 28 * k) / 2 : cw,
    over = D.days_over_2 + (D.days_over_2 === 1 ? " day" : " days") + " over 2° in " + D.year,
    table = (parent, groups, size, h) =>
      groups.forEach((g, i) => {
        if (i || groups.length > 1) rule(parent, W);
        g.forEach((r) => line(parent, W, r, size, h));
      });
  const post = postOf(D, R),
    dated = asked ? sayDay(last) : date; // the time of the reading needs the room of the year
  const top = (parent) => {
    const s = row(parent, W, 50 * k);
    hero(s, 34);
    s.addSpacer(12 * k);
    const c = s.addStack();
    c.layoutVertically();
    for (const words of ["global air temperature", "above 1850–1900", record]) put(c, words, 13);
    s.addSpacer();
  };
  const all = [
    [R.air, R.human, R.enso],
    [R.top, R.heat, R.sea, R.ph],
    [R.north, R.south, R.glaciers, R.sheets],
    [R.co2, R.rise, R.ch4],
  ];
  if (family === "large") {
    const rows = [
        R.air,
        R.human,
        R.enso,
        R.sea,
        { ...R.north, name: "Arctic ice" },
        R.co2,
        { ...R.rise, name: "Since 2020" },
      ],
      room = (n) => ch - (26 + 50 + 15 + 4 + 15 + n * 18 + 14 + 6) * k;
    if (room(7) < 54 * k) rows.pop();
    const h = room(rows.length); // a short screen has a row less
    masthead(body, cw, dated, 17, true, post);
    top(body);
    picture(body, chart(D, cw, h, { words: 13 }), cw, h);
    key(body, over);
    body.addSpacer(4 * k);
    heads(body, cw);
    table(body, [rows], 13, 18);
    body.addSpacer();
    return foot(body, cw, true);
  }
  if (wide) {
    masthead(body, cw, dated, 17, true, post);
    const s = body.addStack(),
      h = ch - 42 * k,
      left = column(s, W, h);
    s.addSpacer(28 * k);
    const right = column(s, W, h),
      tall = h - 68 * k;
    top(left);
    picture(left, chart(D, W, tall, { words: 11, months: true }), W, tall);
    key(left, over, W);
    heads(right, W);
    table(right, all, 11, (h / k - 15 - 28) / 14);
    body.addSpacer();
    return foot(body, cw, true);
  }
  const h = ch - (26 + 50 + 15 + 8 + 15 + 14 * 17 + 4 * 7 + 14 + 8) * k;
  masthead(body, cw, dated, 17, true, post);
  top(body);
  picture(body, chart(D, cw, h, { words: 11, months: true }), cw, h);
  key(body, over);
  body.addSpacer(8 * k);
  heads(body, cw);
  table(body, all, 11, 17);
  body.addSpacer();
  foot(body, cw, true);
};
// LOCK SCREEN: iOS takes all colour away
const lock = (w, family, data) => {
  const now = data ? signed(data.daily.now, 2) + "°C" : "–",
    R = data && rowsOf(data.rows),
    add = (words, size, bold) => {
      const t = w.addText(words);
      t.font = bold ? Font.semiboldSystemFont(size) : Font.systemFont(size);
      t.lineLimit = 1;
      t.minimumScaleFactor = 0.7;
      return t;
    };
  if (family === "accessoryInline")
    return add("Earth " + now + (data ? ", " + sayDay(dayOf(data.daily.last)) : ""), 15);
  if (family === "accessoryCircular") {
    w.addAccessoryWidgetBackground = true;
    add(data ? data.daily.now.toFixed(1) : "–", 20, true).centerAlignText();
    return add("°C", 11).centerAlignText();
  }
  add("Earth " + now, 15, true);
  add("ENSO " + (R ? R.enso.v + "°C" : "–"), 15);
  add("CO₂ " + (R ? R.co2.v + " ppm" : "–"), 15);
};
await start(build, lock);
