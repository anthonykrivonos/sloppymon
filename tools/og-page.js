// Runs in the browser that tools/og.js opens: draws the share images (docs/SEO.md) from the
// game's own 3D models, lit as in the specimen viewer, and hands each file back to the tool.
// The card is drawn here, so this file IS the card design: changing it makes every card stale.
import * as T from 'three';
import { makeCreature, animateActor } from '../src/art/actors.js';
import { setupPicture } from '../src/render/light.js';
import { lightSpecimen } from '../src/studio-light.js';
import { brandLogo, logoWidth, logoHeight } from '../src/ui/brand-logo.js';
import pocketFont from '../src/ui/pocket-font.css' with { type: 'text' };

const INK = '#081820',
  INK2 = '#346856',
  MIST = '#88c070',
  PAPER = '#e0f8d0';
const W = 1200,
  H = 630;
const PIXEL = 'PocketInk, ui-monospace, Menlo, monospace',
  MONO = 'ui-monospace, Menlo, Consolas, monospace';

// ---- the model ---------------------------------------------------------------------------------
const SHOT = 1024;
const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(SHOT, SHOT, false);
setupPicture(renderer);
renderer.shadowMap.enabled = false;
renderer.setClearColor(0x000000, 0);
const scene = new T.Scene();
lightSpecimen(scene);
scene.background = null;
scene.fog = null;
const camera = new T.PerspectiveCamera(33, 1, 0.01, 60);
const YAW = 0.43,
  PITCH = 0.14;

/** One SloppyMon on a clear ground: { canvas, box: the part of it that is not empty }. */
function shoot(species) {
  const actor = makeCreature(species);
  if (actor.userData.fallback) throw new Error(`${species} has no model of its own`);
  // One fixed moment of the idle sway, the same as tools/og-fingerprint.js fingerprints (POSE).
  actor.userData.phase = 0.5;
  animateActor(actor, 0.6, 0, 'idle');
  scene.add(actor);
  const box = new T.Box3().setFromObject(actor),
    centre = box.getCenter(new T.Vector3()),
    dims = box.getSize(new T.Vector3()),
    radius = Math.max(0.19, dims.y * 0.5, dims.x * 0.52, dims.z * 0.44),
    distance = (radius / Math.tan((camera.fov * Math.PI) / 360)) * 1.19;
  camera.position.set(
    centre.x + distance * Math.sin(YAW) * Math.cos(PITCH),
    centre.y + distance * Math.sin(PITCH),
    centre.z + distance * Math.cos(YAW) * Math.cos(PITCH),
  );
  camera.lookAt(centre);
  renderer.render(scene, camera);
  scene.remove(actor);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SHOT;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(renderer.domElement, 0, 0);
  const alpha = ctx.getImageData(0, 0, SHOT, SHOT).data;
  let x0 = SHOT,
    y0 = SHOT,
    x1 = -1,
    y1 = -1;
  for (let y = 0; y < SHOT; y++)
    for (let x = 0; x < SHOT; x++)
      if (alpha[(y * SHOT + x) * 4 + 3] > 24) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  if (x1 < 0) throw new Error(`${species} drew nothing`);
  return { canvas, box: { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 } };
}
const shots = new Map();
const shotOf = (species) => shots.get(species) ?? (shots.set(species, shoot(species)), shots.get(species));

// ---- drawing -----------------------------------------------------------------------------------
const sheet = (w, h) => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return [canvas, canvas.getContext('2d')];
};
/** The tile border of the menus: a line, a gap and a line (5px double), with a hard shadow. */
function box(ctx, x, y, w, h, { fill = PAPER, line = INK, weight = 4, shadow = 6 } = {}) {
  if (shadow) {
    ctx.fillStyle = line;
    ctx.fillRect(x + shadow, y + shadow, w, h);
  }
  ctx.fillStyle = line;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x + weight, y + weight, w - weight * 2, h - weight * 2);
  ctx.fillStyle = line;
  ctx.fillRect(x + weight * 2, y + weight * 2, w - weight * 4, h - weight * 4);
  ctx.fillStyle = fill;
  ctx.fillRect(x + weight * 3, y + weight * 3, w - weight * 6, h - weight * 6);
}
/** The LCD behind a SloppyMon: paper and a floor. (No dot matrix: fine lines triple the file.) */
function lcd(ctx, x, y, w, h) {
  ctx.fillStyle = PAPER;
  ctx.fillRect(x, y, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = 'rgba(136, 192, 112, 0.5)';
  ctx.fillRect(x, y + h * 0.72, w, h * 0.28);
  ctx.restore();
}
/** A SloppyMon standing in a window, as large as the window allows, with its shadow on the floor. */
function stand(ctx, species, x, y, w, h, pad = 0.08) {
  const { canvas, box: b } = shotOf(species);
  const room = { x: x + w * pad, y: y + h * pad, w: w * (1 - pad * 2), h: h * (1 - pad * 2) - h * 0.06 };
  const scale = Math.min(room.w / b.w, room.h / b.h),
    dw = b.w * scale,
    dh = b.h * scale,
    dx = room.x + (room.w - dw) / 2,
    dy = room.y + room.h - dh;
  ctx.save();
  ctx.fillStyle = 'rgba(8, 24, 32, 0.30)';
  ctx.beginPath();
  ctx.ellipse(dx + dw / 2, dy + dh - dh * 0.02, Math.max(dw * 0.46, w * 0.16), Math.max(dh * 0.06, h * 0.03), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(canvas, b.x, b.y, b.w, b.h, dx, dy, dw, dh);
}
// PocketInk gives every glyph the same advance, so a narrow letter (I, 1, a full stop) stands
// in a gap. On a card each glyph is set by its own ink instead, one pixel of the face apart.
const inks = new Map();
const probe = document.createElement('canvas');
probe.width = probe.height = 200;
/** Where the ink of a glyph starts and how wide it is, read from the glyph as drawn at 100px. */
function ink(ctx, ch, size) {
  if (!inks.has(ch)) {
    const p = probe.getContext('2d', { willReadFrequently: true });
    p.clearRect(0, 0, 200, 200);
    p.font = `100px ${PIXEL}`;
    p.fillStyle = '#000';
    p.fillText(ch, 40, 140);
    const data = p.getImageData(0, 0, 200, 200).data;
    let x0 = 200,
      x1 = -1;
    for (let y = 0; y < 200; y++)
      for (let x = 0; x < 200; x++)
        if (data[(y * 200 + x) * 4 + 3] > 40) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
        }
    inks.set(ch, x1 < 0 ? { left: 0, width: 36 } : { left: 40 - x0, width: x1 - x0 + 1 });
  }
  const glyph = inks.get(ch);
  return { left: (glyph.left * size) / 100, width: (glyph.width * size) / 100 };
}
const gapOf = (size) => size * 0.125;
const pixelWidth = (ctx, text, size) => [...text].reduce((sum, ch) => sum + ink(ctx, ch, size).width + gapOf(size), -gapOf(size));
/** Draws text in the menu face from x (its left edge, or its right edge with align 'right'). */
function pixelText(ctx, text, x, y, size, align = 'left') {
  let pen = align === 'right' ? x - pixelWidth(ctx, text, size) : x;
  for (const ch of text) {
    const glyph = ink(ctx, ch, size);
    ctx.font = `${size}px ${PIXEL}`;
    ctx.textAlign = 'left';
    if (ch !== ' ') ctx.fillText(ch, pen + glyph.left, y);
    pen += glyph.width + gapOf(size);
  }
}
/** The largest size from `size` down to `least` at which the text is no wider than `width`. */
const pixelFit = (ctx, text, width, size, least) => {
  for (let s = size; s > least; s -= 1) if (pixelWidth(ctx, text, s) <= width) return s;
  return least;
};
/** Words wrapped to a width and a number of lines; the last line ends in an ellipsis when cut. */
function wrap(ctx, text, width, most, measure = (t) => ctx.measureText(t).width) {
  const words = text.split(/\s+/),
    lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (measure(next) <= width || !line) line = next;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  if (lines.length > most) {
    let last = lines[most - 1];
    while (last && measure(`${last}…`) > width) last = last.replace(/\s*\S+$/, '');
    lines.length = most;
    lines[most - 1] = `${last.replace(/[.,;:]$/, '')}…`;
  }
  return lines;
}
/** Ink tags in a row (types, or the three boasts of a page card). Returns the width used. */
function tags(ctx, words, x, y, size = 24) {
  let at = x;
  for (const word of words) {
    const text = word.toUpperCase(),
      w = pixelWidth(ctx, text, size) + size * 0.9,
      h = size * 1.5;
    ctx.fillStyle = INK;
    ctx.fillRect(at, y, w, h);
    ctx.fillStyle = PAPER;
    pixelText(ctx, text, at + size * 0.45, y + h * 0.5 + size * 0.36, size);
    at += w + 10;
  }
  return at - x;
}
function statBars(ctx, stats, x, y, w, row = 30, size = 22) {
  const labelW = 74,
    valueW = 66,
    barX = x + labelW,
    barW = w - labelW - valueW;
  stats.forEach((stat, i) => {
    const cy = y + i * row;
    ctx.fillStyle = INK;
    pixelText(ctx, stat.label, x, cy + row / 2 + size * 0.36, size);
    ctx.fillRect(barX, cy + row / 2 - 8, barW, 16);
    ctx.fillStyle = PAPER;
    ctx.fillRect(barX + 3, cy + row / 2 - 5, barW - 6, 10);
    ctx.fillStyle = INK2;
    ctx.fillRect(barX + 3, cy + row / 2 - 5, Math.round((barW - 6) * Math.min(1, stat.value / 160)), 10);
    ctx.fillStyle = INK;
    pixelText(ctx, String(stat.value), x + w, cy + row / 2 + size * 0.36, size, 'right');
  });
}
function numberPlate(ctx, text, x, y) {
  const w = pixelWidth(ctx, text, 30) + 30;
  ctx.fillStyle = INK;
  ctx.fillRect(x, y, w, 48);
  ctx.fillStyle = PAPER;
  pixelText(ctx, text, x + 15, y + 35, 30);
}
function footer(ctx, card, x, y, w) {
  ctx.fillStyle = INK2;
  ctx.fillRect(x, y - 32, w, 3);
  ctx.font = `600 21px ${MONO}`;
  ctx.fillStyle = INK2;
  ctx.textAlign = 'left';
  ctx.fillText(card.address, x, y);
  ctx.fillStyle = INK;
  pixelText(ctx, card.free, x + w, y, 20, 'right');
}
/** The dark body of the handheld, with the screen on the left. */
function body(ctx, card, floor = 568, top = 96) {
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#10272b';
  ctx.fillRect(14, 14, W - 28, H - 28);
  // The lens round the screen.
  ctx.fillStyle = INK;
  ctx.fillRect(44, 44, 504, 542);
  ctx.fillStyle = INK2;
  ctx.fillRect(50, 50, 492, 530);
  lcd(ctx, 62, 62, 468, 506);
  stand(ctx, card.species, 62, top, 468, floor - top);
}
function logo(ctx, image, x, y, w) {
  ctx.drawImage(image, x, y, w, (w * logoHeight) / logoWidth);
}

function monCard(card, image) {
  const [canvas, ctx] = sheet(W, H);
  body(ctx, card);
  numberPlate(ctx, card.number, 62, 62);
  logo(ctx, image, 640, 34, 440);
  const x = 584,
    y = 168,
    w = 572,
    h = 424,
    pad = 34,
    inner = w - pad * 2;
  box(ctx, x, y, w, h);
  ctx.fillStyle = INK;
  const name = card.name.toUpperCase();
  pixelText(ctx, name, x + pad, y + pad + 50, pixelFit(ctx, name, inner, 60, 30));
  const tagsY = y + pad + 70;
  const tagsW = tags(ctx, card.types, x + pad, tagsY, 22);
  ctx.font = `600 21px ${MONO}`;
  ctx.fillStyle = INK2;
  ctx.textBaseline = 'middle';
  const kind = card.category;
  if (ctx.measureText(kind).width <= inner - tagsW - 8) ctx.fillText(kind, x + pad + tagsW + 8, tagsY + 17);
  ctx.textBaseline = 'alphabetic';
  statBars(ctx, card.stats, x + pad, y + pad + 118, inner, 28, 21);
  // Two lines of the entry: a size smaller when that lets all of it in, cut with an ellipsis otherwise.
  ctx.fillStyle = INK;
  let said;
  for (const size of [20, 18]) {
    ctx.font = `600 ${size}px ${MONO}`;
    said = wrap(ctx, card.entry, inner, 3);
    if (said.length <= 2) break;
  }
  if (said.length > 2) said = wrap(ctx, card.entry, inner, 2);
  said.forEach((line, i) => ctx.fillText(line, x + pad, y + pad + 284 + i * 26));
  footer(ctx, card, x + pad, y + h - pad + 2, inner);
  return canvas;
}
function pageCard(card, image) {
  const [canvas, ctx] = sheet(W, H);
  const ph = 92,
    py = 62 + 506 - ph - 14;
  body(ctx, card, py + 8, 66);
  // The little plate of the one in the window: the card inside the card.
  const px = 62 + 14,
    pw = 468 - 28;
  box(ctx, px, py, pw, ph, { weight: 3, shadow: 5 });
  ctx.fillStyle = INK;
  const name = card.name.toUpperCase(),
    typesW = card.types.reduce((sum, type) => sum + pixelWidth(ctx, type.toUpperCase(), 17) + 17 * 0.9 + 10, -10);
  pixelText(ctx, card.number, px + 22, py + 39, 20);
  pixelText(ctx, name, px + 22, py + 72, pixelFit(ctx, name, pw - 44 - typesW - 14, 28, 16));
  tags(ctx, card.types, px + pw - 22 - typesW, py + 48, 17);
  logo(ctx, image, 592, 44, 552);
  const x = 584,
    y = 226,
    w = 572,
    h = 366,
    pad = 36,
    inner = w - pad * 2;
  box(ctx, x, y, w, h);
  ctx.fillStyle = INK;
  // One line when it fits at a fair size, otherwise two.
  const title = card.title.toUpperCase();
  let size = 54,
    lines;
  for (; size >= 40; size -= 2) if (pixelWidth(ctx, title, size) <= inner) break;
  if (size >= 40) lines = [title];
  else
    for (size = 46; size >= 28; size -= 2) {
      const measure = (t) => pixelWidth(ctx, t, size);
      lines = wrap(ctx, title, inner, 3, measure);
      if (lines.length <= 2 && lines.every((line) => measure(line) <= inner)) break;
    }
  const lead = size * 1.16;
  lines.forEach((line, i) => pixelText(ctx, line, x + pad, y + pad + size * 0.8 + i * lead, size));
  const top = y + pad + size * 0.8 + (lines.length - 1) * lead + 44;
  ctx.font = `600 24px ${MONO}`;
  ctx.fillStyle = INK2;
  const said = wrap(ctx, card.line, inner, lines.length > 1 ? 2 : 3);
  said.forEach((line, i) => ctx.fillText(line, x + pad, top + i * 33));
  // The boasts, in ink, where there is room for them above the foot.
  const boastY = y + h - pad - 30 - 58;
  if (top + (said.length - 1) * 33 + 22 <= boastY) tags(ctx, card.boasts, x + pad, boastY, 19);
  footer(ctx, card, x + pad, y + h - pad + 2, inner);
  return canvas;
}
/** The picture a Sloppydex page shows: the model alone on the screen. */
function portrait(species, size) {
  const [canvas, ctx] = sheet(size, size);
  lcd(ctx, 0, 0, size, size);
  stand(ctx, species, 0, 0, size, size, 0.09);
  return canvas;
}
/** The site icon: the mark of public/fieldmark.svg on its ground, square to the edge. */
async function icon(svg, size, inset) {
  const image = await load(`data:image/svg+xml,${encodeURIComponent(svg)}`);
  const [canvas, ctx] = sheet(size, size);
  ctx.fillStyle = '#183a37';
  ctx.fillRect(0, 0, size, size);
  const s = size * (1 - inset * 2);
  ctx.drawImage(image, size * inset, size * inset, s, s);
  return canvas;
}

const load = (src) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('picture did not load'));
    image.src = src;
  });
/** Hands a picture to the tool as it was drawn (PNG); the tool encodes it for its file name. */
async function put(name, canvas) {
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  const response = await fetch(`/out/${name}`, { method: 'PUT', body: blob });
  if (!response.ok) throw new Error(`${name}: ${await response.text()}`);
}

window.ogRun = async function run() {
  const jobs = await (await fetch('/jobs')).json();
  const face = new FontFace('PocketInk', `url(${/url\((data:font\/woff;base64,[^)]+)\)/.exec(pocketFont)[1]})`);
  document.fonts.add(await face.load());
  const image = await load(brandLogo);
  const done = [];
  for (const job of jobs) {
    try {
      if (job.kind === 'card') await put(job.file, job.card.kind === 'mon' ? monCard(job.card, image) : pageCard(job.card, image));
      else if (job.kind === 'portrait') {
        await put(job.file, portrait(job.species, 480));
        await put(job.thumb, portrait(job.species, 144));
      } else if (job.kind === 'icon') await put(job.file, await icon(job.svg, job.size, job.inset));
      done.push(job.key);
    } catch (error) {
      await fetch('/log', { method: 'POST', body: `${job.key}: ${error.message}` });
    }
    if (done.length % 20 === 0) await new Promise((r) => setTimeout(r));
  }
  await fetch('/done', { method: 'POST', body: JSON.stringify(done) });
  return done.length;
};
