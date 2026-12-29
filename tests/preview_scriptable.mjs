// Draws the Scriptable edition without an iPhone. Each script runs with stand-ins for the classes of Scriptable, in every size and with
// every side behind the i and after a tap on the arrow, and one page with all pictures is written. Scripts that fail, or words that do not fit, are listed.
//
//     node tests/preview_scriptable.mjs                 writes tests/preview.html from the files in data/
//     node tests/preview_scriptable.mjs FOLDER PAGE     takes the data files from another folder
//
// The pictures come close to the iPhone but are not exact: the browser has another font, and lays out stacks in its own way.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const [DATA = path.join(HERE, "../data"), PAGE = path.join(HERE, "preview.html")] = process.argv.slice(2);
const SCRIPTS = ["Climate Daily", "ENSO Story"];
// screens in points with the sizes of their cards: small, medium, large, extra large
const PHONES = {
  "iPhone 17 Pro Max": { screen: [440, 956], ios: "27.0", small: [177, 177], medium: [378, 177], large: [378, 394], extraLargePortrait: [378, 611] },
  "iPhone 16": { screen: [393, 852], small: [158, 158], medium: [338, 158], large: [338, 354], extraLargePortrait: [338, 550] },
  "iPhone 16 Plus": { screen: [430, 932], small: [170, 170], medium: [364, 170], large: [364, 382], extraLargePortrait: [364, 594] },
  "iPhone SE": { screen: [375, 667], small: [148, 148], medium: [321, 148], large: [321, 324] },
  "iPad Air": { screen: [820, 1180], pad: true, extraLarge: [715, 342] },
  "iPad": { screen: [810, 1080], pad: true, medium: [320, 146], large: [320, 320], extraLarge: [669, 320] },
};
const LOCK = { accessoryRectangular: [160, 72], accessoryCircular: [72, 72], accessoryInline: [234, 26] };

const escape = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
class Color { constructor(hex, alpha = 1) { const n = parseInt(hex.slice(1), 16); this.css = `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${alpha})`; } }
class Font { constructor(size, weight) { Object.assign(this, { size, weight }); } static systemFont(s) { return new Font(s, 400); } static semiboldSystemFont(s) { return new Font(s, 600); } static boldSystemFont(s) { return new Font(s, 700); } }
class Size { constructor(width, height) { Object.assign(this, { width, height }); } }
class Point { constructor(x, y) { if (!isFinite(x) || !isFinite(y)) throw new Error(`a point at ${x}, ${y}`); Object.assign(this, { x, y }); } }
class Rect { constructor(x, y, width, height) { if (![x, y, width, height].every(isFinite)) throw new Error(`a box at ${[x, y, width, height]}`); Object.assign(this, { x, y, width, height }); } }
class Path {
  constructor() { this.d = ""; }
  move(p) { this.d += `M${p.x} ${p.y}`; } addLine(p) { this.d += `L${p.x} ${p.y}`; } closeSubpath() { this.d += "Z"; }
  addLines(points) { points.forEach((p, i) => (i ? this.addLine(p) : this.move(p))); }
}
class DrawContext {
  constructor() { this.out = []; this.align = "start"; }
  addPath(p) { this.path = p.d; } setFillColor(c) { this.fillColor = c.css; } setStrokeColor(c) { this.strokeColor = c.css; } setLineWidth(w) { this.line = w; } setFont(f) { this.font = f; } setTextColor(c) { this.ink = c.css; }
  fillPath() { this.out.push(`<path d="${this.path}" fill="${this.fillColor}"/>`); } strokePath() { this.out.push(`<path d="${this.path}" fill="none" stroke="${this.strokeColor}" stroke-width="${this.line}"/>`); }
  fillRect(r) { this.out.push(`<rect x="${r.x}" y="${r.y}" width="${r.width}" height="${r.height}" fill="${this.fillColor}"/>`); }
  fillEllipse(r) { this.out.push(`<ellipse cx="${r.x + r.width / 2}" cy="${r.y + r.height / 2}" rx="${r.width / 2}" ry="${r.height / 2}" fill="${this.fillColor}"/>`); }
  strokeEllipse(r) { this.out.push(`<ellipse cx="${r.x + r.width / 2}" cy="${r.y + r.height / 2}" rx="${r.width / 2}" ry="${r.height / 2}" fill="none" stroke="${this.strokeColor}" stroke-width="${this.line}"/>`); }
  setTextAlignedLeft() { this.align = "start"; } setTextAlignedCenter() { this.align = "middle"; } setTextAlignedRight() { this.align = "end"; }
  drawTextInRect(s, r) { const x = { start: r.x, middle: r.x + r.width / 2, end: r.x + r.width }[this.align]; this.out.push(`<text x="${x}" y="${r.y + this.font.size * 0.97}" font-size="${this.font.size}" font-weight="${this.font.weight}" fill="${this.ink}" text-anchor="${this.align}">${escape(s)}</text>`); }
  getImage() { return { svg: `<svg width="100%" height="100%" viewBox="0 0 ${this.size.width} ${this.size.height}">${this.out.join("")}</svg>`, width: this.size.width, height: this.size.height }; }
}
const SYMBOLS = {
  "info.circle": '<circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 11v6M12 7v.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  "arrow.clockwise": '<path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5L20 9M20 4v5h-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  "square.and.arrow.up": '<path d="M12 15V3M8 6.5L12 3l4 3.5M8 10H5v11h14V10h-3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  "xmark": '<path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
};
class DateFormatter { useNoDateStyle() {} useShortTimeStyle() {} string() { return "07:41"; } }
const SFSymbol = { named: name => { if (!SYMBOLS[name]) throw new Error("no symbol " + name); return { applyFont() {}, image: { svg: `<svg width="100%" height="100%" viewBox="0 0 24 24">${SYMBOLS[name]}</svg>`, width: 20, height: 20 } }; } };

class WidgetText { constructor(text) { this.text = String(text); this.lineLimit = 0; } centerAlignText() { this.centre = true; } rightAlignText() {} leftAlignText() {}
  html() { const f = this.font || new Font(16, 400), one = this.lineLimit === 1; return `<span class="t${one ? " one" : ""}" style="font-size:${f.size}px;font-weight:${f.weight};color:${this.textColor ? this.textColor.css : "#fff"};${this.centre ? "align-self:center;" : ""}${one ? "" : `-webkit-line-clamp:${this.lineLimit || 99}`}">${escape(this.text)}</span>`; } }
class WidgetImage { constructor(image) { this.image = image; } centerAlignImage() {}
  html() { const s = this.imageSize || this.image; return `<span class="i" style="width:${s.width}px;height:${s.height}px;${this.tintColor ? `color:${this.tintColor.css}` : ""}">${this.image.svg}</span>`; } }
class WidgetStack {
  constructor(vertical = false) { Object.assign(this, { kids: [], vertical, cross: "flex-start", spacing: 0, pad: [0, 0, 0, 0] }); }
  add(x) { this.kids.push(x); return x; } addText(s) { return this.add(new WidgetText(s)); } addImage(i) { return this.add(new WidgetImage(i)); } addStack() { return this.add(new WidgetStack()); }
  // on iOS a flexible gap beside words takes at least 8 points, and the words get smaller if too little is left for them
  addSpacer(n) { return this.add({ html: () => `<span style="${n == null ? `flex:1 0 ${!this.vertical && this.kids.some(x => x instanceof WidgetText) ? 8 : 0}px` : `flex:0 0 ${n}px`}"></span>` }); }
  layoutVertically() { this.vertical = true; } layoutHorizontally() { this.vertical = false; } topAlignContent() { this.cross = "flex-start"; } centerAlignContent() { this.cross = "center"; } bottomAlignContent() { this.cross = "flex-end"; }
  setPadding(...p) { this.pad = p; } setAction(title, options) { if (title && !options.id) throw new Error("an action without an id"); this.action = title; }
  html(size = this.size, extra = "") {
    const w = size && size.width > 0 ? `width:${size.width}px;` : "", h = size && size.height > 0 ? `height:${size.height}px;` : "";
    return `<div class="s${this.kids.some(x => x.tintColor) ? " tool" : ""}" style="${w}${h}flex-direction:${this.vertical ? "column" : "row"};align-items:${this.vertical ? "flex-start" : this.cross};justify-content:${(this.vertical ? h : w) ? "center" : "flex-start"};gap:${this.spacing}px;padding:${this.pad.join("px ")}px;${this.backgroundColor ? `background:${this.backgroundColor.css};` : ""}${this.cornerRadius ? `border-radius:${this.cornerRadius}px;` : ""}${extra}">${this.kids.map(x => x.html()).join("")}</div>`;
  }
}
class ListWidget extends WidgetStack { constructor() { super(true); this.pad = [16, 16, 16, 16]; } }

const run = async (name, family, phone, tap) => {
  const files = {}, out = {}, code = fs.readFileSync(path.join(HERE, "../scriptable", name + ".js"), "utf8");
  const local = { documentsDirectory: () => "/docs", joinPath: (a, b) => a + "/" + b, fileExists: p => p in files, createDirectory: p => { files[p] = ""; }, writeString: (p, s) => { files[p] = s; }, readString: p => files[p] };
  const box = { DateFormatter, Color, Font, Size, Point, Rect, Path, DrawContext, SFSymbol, ListWidget, console, Date, Math, JSON, Intl, config: { runsInWidget: true, widgetFamily: family }, args: { widgetAction: tap ? { id: tap } : null },
    Device: { screenSize: () => new Size(...phone.screen), isPad: () => !!phone.pad, systemVersion: () => phone.ios || "18.0", locale: () => "en_GB" }, FileManager: { local: () => local }, Script: { setWidget: w => { out.widget = w; }, complete() {} },
    Request: class { constructor(url) { this.url = url; } async loadJSON() { return JSON.parse(fs.readFileSync(path.join(DATA, this.url.split("/").pop().split("?")[0]), "utf8")); } } };
  await vm.runInNewContext(`(async () => {${code}\n})()`, box);
  if (tap) { box.args.widgetAction = null; await vm.runInNewContext(`(async () => {${code}\n})()`, box); }      // as on the phone: the tap runs the script, then the card is drawn anew
  return out.widget;
};

const figures = [], faults = [];
for (const name of SCRIPTS) {
  if (!fs.existsSync(path.join(HERE, "../scriptable", name + ".js"))) continue;
  const sides = [...fs.readFileSync(path.join(HERE, "../scriptable", name + ".js"), "utf8").match(/const TABS = (\[.*?\]);/s)[1].matchAll(/\["(\w+)"/g)].map(m => m[1]);
  for (const [phoneName, phone] of Object.entries(PHONES)) {
    const jobs = ["small", "medium", "large", "extraLargePortrait", "extraLarge"].filter(f => phone[f]).map(f => [f, phone[f], null]);
    for (const f of ["large", "extraLargePortrait", "extraLarge"]) if (phone[f]) jobs.push(...[...sides, "refresh"].map(s => [f, phone[f], s]));
    if (phoneName === "iPhone 16") jobs.push(...Object.entries(LOCK).map(([f, size]) => [f, size, null]));
    for (const [family, [w, h], side] of jobs) {
      const title = [name, phoneName, family, side].filter(Boolean).join(", ");
      try { const widget = await run(name, family, phone, side), isLock = family.startsWith("accessory"); figures.push(`<figure data-title="${title}">${widget.html(new Size(w, h), isLock ? "background:#24365e;border-radius:12px;padding:0 4px;" : "border-radius:24px;")}<figcaption>${title}</figcaption></figure>`); }
      catch (error) { faults.push(title + ": " + error.message); }
    }
  }
}
// The page itself looks for words that are cut and for content that is larger than its place
const check = `for (const figure of document.querySelectorAll("figure")) { const say = t => { const p = document.createElement("li"); p.textContent = figure.dataset.title + ": " + t; document.querySelector("ul").append(p); };
  for (const t of figure.querySelectorAll(".t")) if (t.scrollWidth > t.clientWidth + 1 || t.scrollHeight > t.clientHeight + 2) { t.style.outline = "1px solid red"; say("no room for “" + t.textContent + "” (" + Math.round(100 * t.clientWidth / t.scrollWidth) + "%)"); }
  for (const s of figure.querySelectorAll(".s")) { const b = s.getBoundingClientRect(); for (const c of s.children) { const r = c.getBoundingClientRect(); if (r.right > b.right + 1 || r.bottom > b.bottom + 1) { s.style.outline = "1px solid orange"; say("content is larger than its place by " + Math.round(Math.max(r.right - b.right, r.bottom - b.bottom)) + " pt: " + s.textContent.slice(0, 60)); break; } } } }`;
fs.writeFileSync(PAGE, `<!doctype html><meta charset="utf-8"><title>Scriptable edition, preview</title><style>body{margin:16px;background:#b4b8c0;font-family:-apple-system,"SF Pro Text",Inter,system-ui,sans-serif;display:flex;flex-wrap:wrap;gap:16px;align-items:flex-start}figure{margin:0}figcaption{font-size:11px;margin-top:4px}
.s{display:flex;box-sizing:border-box;flex-shrink:0}.t{line-height:1.2;min-width:0;flex-shrink:1;letter-spacing:-0.01em}.one{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.t:not(.one){display:-webkit-box;-webkit-box-orient:vertical;overflow:hidden}.i{flex:none;display:block}.i svg{display:block;overflow:visible}ul{width:100%;font-size:12px}</style>
${figures.join("\n")}<ul>${faults.map(f => `<li>${escape(f)}</li>`).join("")}</ul><script>document.fonts.ready.then(() => {${check}});</script>`);
console.log(`${figures.length} pictures in ${PAGE}`);
if (faults.length) { console.error(faults.join("\n")); process.exitCode = 1; }
