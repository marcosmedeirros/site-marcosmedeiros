// Um Scriptable de mentira, só com os nomes que o Scriptable de verdade tem.
// Roda o script do widget fora do iPhone: chamar algo que não existe quebra o teste.
// uso: node scriptable-mock.mjs <script> <dados.json> <tipo> <familia>
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const [file, dataFile, tipo, familia] = process.argv.slice(2);
const dados = JSON.parse(readFileSync(dataFile, 'utf8'));
const textos = [];
const strict = (name, obj) => new Proxy(obj, {
  get(t, k) { if (k in t || typeof k === 'symbol' || k === 'then') return t[k]; throw new Error(`${name}.${String(k)} não existe no Scriptable`); },
  set(t, k, v) { if (!(k in t)) throw new Error(`${name}.${String(k)} não existe no Scriptable`); t[k] = v; return true; },
});
const num = (...xs) => { for (const x of xs) if (typeof x !== 'number' || Number.isNaN(x)) throw new Error('número inválido: ' + x); };
class Color { constructor(hex, alpha = 1) { if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error('cor ' + hex); num(alpha); } static white() { return new Color('#ffffff'); } static black() { return new Color('#000000'); } }
const font = size => { num(size); return {font: size}; };
const Font = strict('Font', {systemFont: font, boldSystemFont: font, semiboldSystemFont: font, mediumSystemFont: font, lightSystemFont: font});
class Size { constructor(w, h) { num(w, h); this.width = w; this.height = h; } }
class Point { constructor(x, y) { num(x, y); } }
class Rect { constructor(x, y, w, h) { num(x, y, w, h); if (w < 0 || h < 0) throw new Error('retângulo negativo'); } }
class Path { move(p) { if (!(p instanceof Point)) throw new Error('move'); } addLine(p) { if (!(p instanceof Point)) throw new Error('addLine'); } addRoundedRect(r, a, b) { if (!(r instanceof Rect)) throw new Error('rect'); num(a, b); } addEllipse(r) { if (!(r instanceof Rect)) throw new Error('rect'); } }
const isColor = c => { if (!(c instanceof Color)) throw new Error('esperava Color'); };
class DrawContext {
  constructor() { return strict('DrawContext', Object.assign(this, {size: null, opaque: true, respectScreenScale: false})); }
  addPath(p) { if (!(p instanceof Path)) throw new Error('addPath'); } setStrokeColor(c) { isColor(c); } setFillColor(c) { isColor(c); } setTextColor(c) { isColor(c); }
  setLineWidth(n) { num(n); } strokePath() {} fillPath() {} setFont(f) { num(f.font); } setTextAlignedCenter() {} setTextAlignedLeft() {} setTextAlignedRight() {}
  drawTextInRect(t, r) { if (typeof t !== 'string' || !(r instanceof Rect)) throw new Error('drawTextInRect'); textos.push(t); } getImage() { return {image: true}; }
}
const text = value => { if (typeof value !== 'string') throw new Error('addText pede string'); textos.push(value); return strict('WidgetText', {textColor: null, font: null, lineLimit: 0, minimumScaleFactor: 1, textOpacity: 1, url: null, centerAlignText() {}, leftAlignText() {}, rightAlignText() {}}); };
const image = img => { if (!img || !img.image) throw new Error('addImage pede Image'); return strict('WidgetImage', {imageSize: null, tintColor: null, cornerRadius: 0, resizable: true, imageOpacity: 1, url: null, centerAlignImage() {}}); };
const box = extra => ({addText: text, addImage: image, addStack: () => strict('WidgetStack', box({size: null, cornerRadius: 0, layoutVertically() {}, layoutHorizontally() {}, centerAlignContent() {}, topAlignContent() {}, bottomAlignContent() {}})),
  addSpacer(n) { if (n !== undefined) num(n); }, setPadding(a, b, c, d) { num(a, b, c, d); }, backgroundColor: null, url: null, spacing: 0, ...extra});
let shown = '';
class ListWidget { constructor() { return strict('ListWidget', box({refreshAfterDate: null, addAccessoryWidgetBackground: false, backgroundImage: null,
  async presentSmall() { shown = 'small'; }, async presentMedium() { shown = 'medium'; }, async presentLarge() { shown = 'large'; }})); } }
const preview = !familia.startsWith('accessory') && process.env.PREVIEW === '1';
class Alert { constructor() { this.title = ''; this.message = ''; this.n = 0; } addAction() { this.n++; } addCancelAction() {}
  async presentSheet() { return this.n === 5 ? ['dia', 'tarefas', 'habitos', 'semana', 'metas'].indexOf(tipo) : ['small', 'medium', 'large'].indexOf(familia); } }
class Request { constructor(url) { if (!/^https?:/.test(url)) throw new Error('url'); this.timeoutInterval = 60; } async loadJSON() { return dados; } }
let set = false;
Object.assign(globalThis, {Color, Font, Size, Point, Rect, Path, DrawContext, ListWidget, Alert, Request,
  SFSymbol: {named(n) { if (!/^[a-z0-9.]+$/.test(n)) throw new Error('símbolo ' + n); return {applyFont(f) { num(f.font); }, image: {image: true}}; }},
  Device: {screenSize: () => new Size(393, 852)},
  config: preview ? {runsInWidget: false} : {runsInWidget: true, widgetFamily: familia},
  args: {widgetParameter: preview ? null : tipo},
  Script: {setWidget(w) { if (!w) throw new Error('setWidget'); set = true; }, complete() {}}});
await import(pathToFileURL(file).href);
if (!preview && !set) throw new Error('o widget não foi entregue');
if (preview && shown !== familia) throw new Error('prévia errada: ' + shown);
console.log(JSON.stringify(textos));
