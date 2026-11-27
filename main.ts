// news-image-20261126: a deterministic program that draws Thursday 26 November 2026's
// world news as a newspaper front page and writes it to /output/entry.png.
// Node 22 standard library only (fs, path, zlib). No network at runtime.
// Stories were verified against live news reporting of 26 November 2026
// (Reuters, AP, Euronews, Guardian, Xinhua, Anadolu, BBC) before this file was written.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const W = 1024;
const H = 1024;

// ---- palette ----
const PAPER = [246, 241, 231];
const INK = [17, 17, 17];
const NAVY = [16, 38, 63];
const RED = [179, 32, 44];
const TEAL = [14, 90, 92];
const GOLD = [176, 124, 24];
const WHITE = [255, 255, 255];
const GREY = [90, 88, 80];
const LIGHT = [232, 226, 212];
const PANEL = [255, 253, 247];

// ---- canvas ----
const px = new Uint8Array(W * H * 3);
function fillRect(x: number, y: number, w: number, h: number, c: number[]): void {
  const x0 = Math.max(0, x);
  const y0 = Math.max(0, y);
  const x1 = Math.min(W, x + w);
  const y1 = Math.min(H, y + h);
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) {
      const i = (yy * W + xx) * 3;
      px[i] = c[0];
      px[i + 1] = c[1];
      px[i + 2] = c[2];
    }
  }
}
function setPx(x: number, y: number, c: number[]): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}

// ---- 5x7 bitmap font (rows top to bottom, 5 bits each, MSB left) ----
const FONT: Record<string, number[]> = {
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1e],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11],
  X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  '0': [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  '1': [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  '2': [0x0e, 0x11, 0x01, 0x06, 0x08, 0x10, 0x1f],
  '3': [0x1f, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0e],
  '4': [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  '5': [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  '6': [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  '7': [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  '8': [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  '9': [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  ' ': [0, 0, 0, 0, 0, 0, 0],
  '.': [0, 0, 0, 0, 0, 0x0c, 0x0c],
  ',': [0, 0, 0, 0, 0x0c, 0x04, 0x08],
  "'": [0x04, 0x04, 0x08, 0, 0, 0, 0],
  '-': [0, 0, 0, 0x0e, 0, 0, 0],
  ':': [0, 0x0c, 0x0c, 0, 0x0c, 0x0c, 0],
  ';': [0, 0x0c, 0x0c, 0, 0x0c, 0x04, 0x08],
  '!': [0x04, 0x04, 0x04, 0x04, 0x04, 0, 0x04],
  '?': [0x0e, 0x11, 0x01, 0x06, 0x04, 0, 0x04],
  '(': [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ')': [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  '/': [0x01, 0x02, 0x02, 0x04, 0x08, 0x08, 0x10],
  '&': [0x0c, 0x12, 0x14, 0x08, 0x15, 0x12, 0x0d],
  '%': [0x19, 0x1a, 0x02, 0x04, 0x08, 0x0b, 0x13],
  '$': [0x04, 0x0f, 0x14, 0x0e, 0x05, 0x1e, 0x04],
  '+': [0, 0x04, 0x04, 0x0e, 0x04, 0x04, 0],
  '=': [0, 0, 0x1f, 0, 0x1f, 0, 0],
  '"': [0x0a, 0x0a, 0, 0, 0, 0, 0],
  '*': [0, 0x15, 0x0e, 0x15, 0, 0, 0],
  '#': [0x0a, 0x0a, 0x1f, 0x0a, 0x1f, 0x0a, 0x0a],
};

function textWidth(s: string, scale: number): number {
  return s.length * (5 * scale + scale) - scale;
}

function drawText(s: string, x: number, y: number, scale: number, c: number[]): void {
  const up = s.toUpperCase();
  let cx = x;
  for (const ch of up) {
    const glyph = FONT[ch] ?? FONT['?'];
    for (let r = 0; r < 7; r++) {
      const row = glyph[r];
      for (let col = 0; col < 5; col++) {
        if (row & (1 << (4 - col))) {
          fillRect(cx + col * scale, y + r * scale, scale, scale, c);
        }
      }
    }
    cx += 6 * scale;
  }
}

function drawTextCentered(s: string, cx: number, y: number, scale: number, c: number[]): void {
  drawText(s, cx - Math.floor(textWidth(s, scale) / 2), y, scale, c);
}

// Greedy word wrap, returns lines that fit maxWidth at the given scale.
function wrap(s: string, maxWidth: number, scale: number): string[] {
  const words = s.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const trial = cur ? cur + ' ' + w : w;
    if (textWidth(trial, scale) <= maxWidth) {
      cur = trial;
    } else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

// ---- story data: verified 26 November 2026 reporting ----
type Story = { tag: string; color: number[]; head: string; deck: string };

const HERO: Story = {
  tag: 'THE GULF  -  HORMUZ',
  color: RED,
  head: 'STRAIT SHUT, TANKERS BURN',
  deck: 'Two tankers hit mines off Oman and burn; Iran vows Hormuz stays closed. Washington and Tehran edge closer to war.',
};

const BIG: Story[] = [
  {
    tag: 'TRADE WAR',
    color: GOLD,
    head: "TRUMP'S NEW TARIFF SALVO",
    deck: '15-20% duties proposed on 14 economies. China, the EU and Brazil push back; markets fall.',
  },
  {
    tag: 'UKRAINE',
    color: NAVY,
    head: 'MISSILES RAIN ON KYIV',
    deck: 'Three killed in Kharkiv, seven hurt in Kyiv. NATO sends AWACS to Poland after missiles fall there.',
  },
  {
    tag: 'GAZA',
    color: RED,
    head: 'STRIKES KILL 10 DESPITE TRUCE',
    deck: 'Hamas education official among the dead. UN tribunal: UNRWA sackings rested on unproven claims.',
  },
  {
    tag: 'AMERICA',
    color: TEAL,
    head: 'STORMS WRECK THANKSGIVING',
    deck: "Macy's 100th parade postponed; 600,000+ homes lose power as floods hit US coasts.",
  },
  {
    tag: 'EUROPE',
    color: NAVY,
    head: 'EU LEADERS CLASH OVER 1.6TN BUDGET',
    deck: "Ukraine funding standoff; Germany threatens veto. Spain's de Cos chosen to lead the ECB.",
  },
  {
    tag: 'AFRICA',
    color: GOLD,
    head: 'EBOLA PASSES 12,000 CASES',
    deck: "Congo's deadliest outbreak on record; fighting in the east disrupts the response.",
  },
];

const TILES: Story[] = [
  { tag: 'MIDDLE EAST', color: RED, head: 'HOUTHI STRIKE HITS SAUDI REFINERY', deck: 'Worker killed at Jazan; missiles at Riyadh stopped.' },
  { tag: 'AFRICA', color: GOLD, head: 'CAIRO TANKER FIRE KILLS 31', deck: 'Fuel truck crash ignites highway blaze.' },
  { tag: 'ASIA', color: TEAL, head: 'CHINA LAUNCHES SHENZHOU-24', deck: 'First foreign astronaut joins Tiangong crew.' },
  { tag: 'MARKETS', color: GOLD, head: 'STOCKS TUMBLE ON TARIFF SHOCK', deck: 'Nvidia down 3.9%; Brent oil at $94.61.' },
  { tag: 'BRITAIN', color: NAVY, head: 'UK MIGRATION FALLS TO 77,000', deck: 'Lowest since 1997; Poundland collapses.' },
  { tag: 'CLIMATE', color: TEAL, head: 'SIX DAYS ABOVE 2C - A FIRST', deck: 'Planet logs its hottest stretch on record.' },
  { tag: 'ASIA', color: TEAL, head: '13 DEAD IN FLOODED JAVA GOLD MINE', deck: 'Thirteen more trapped 100m underground.' },
  { tag: 'AMERICA', color: TEAL, head: 'US MEASLES WORST SINCE 1991', deck: 'Deaths rise to 14 in the outbreak.' },
  { tag: 'MIDDLE EAST', color: RED, head: "NETANYAHU: TRIAL HAS FALLEN APART", deck: 'Judges doubt a bribery conviction is likely.' },
  { tag: 'AMERICAS', color: GOLD, head: 'MILEI NEARS PRIMARY BAN', deck: 'Argentina Senate poised to suspend primaries.' },
  { tag: 'ASIA', color: TEAL, head: 'PYONGYANG PAUSES MISSILE SHIPMENTS', deck: 'North Korea halts arms flow to Russia.' },
  { tag: 'AFRICA', color: GOLD, head: 'KENYA COURT HALTS US EBOLA SITE', deck: 'Quarantine facility breached constitution.' },
  { tag: 'AFRICA', color: GOLD, head: 'GUINEA-BISSAU VOTE DELAYED TO 2028', deck: 'Military rulers extend transition two years.' },
  { tag: 'ASIA', color: TEAL, head: 'MYANMAR DEFIES ICJ ON ROHINGYA', deck: 'Junta rejects genocide-case measures.' },
  { tag: 'EUROPE', color: NAVY, head: 'RUSSIAN GUARDS TO LEAVE ARMENIA', deck: 'Border troops out after 34 years.' },
  { tag: 'EUROPE', color: NAVY, head: 'FIVE NATIONS BUY 430 COMBAT VEHICLES', deck: "NATO's biggest joint arms deal yet." },
  { tag: 'ASIA', color: TEAL, head: '213 MISSING INDIANS PRESUMED DEAD', deck: 'Nepal acts after August flash floods.' },
  { tag: 'ASIA', color: TEAL, head: 'TEAR GAS AT BANGLADESH WAGE PROTEST', deck: 'Garment workers demand better pay.' },
  { tag: 'SPORT', color: RED, head: 'LILLE STUN BAYERN 2-1', deck: 'Champions League shock; GB into Davis Cup semis.' },
  { tag: 'SCIENCE', color: NAVY, head: 'NEW PHOTOS OF ASTEROID NASA MOVED', deck: 'Dimorphos, four years after the DART crash.' },
];

// ---- draw ----
// paper
fillRect(0, 0, W, H, PAPER);

// masthead
fillRect(0, 0, W, 92, NAVY);
fillRect(0, 92, W, 5, RED);
drawTextCentered('THE WORLD IN ONE DAY', W / 2, 14, 4, WHITE);
drawTextCentered('THURSDAY 26 NOVEMBER 2026  -  27 STORIES  -  8 REGIONS', W / 2, 62, 2, [200, 210, 220]);

// hero: the Gulf / Hormuz
const hx = 16;
const hy = 108;
const hw = 992;
const hh = 152;
fillRect(hx, hy, hw, hh, NAVY);
fillRect(hx, hy, hw, 6, RED);
// tanker pictogram on the right: hull, funnel, smoke, waves
const tx = 830;
const ty = 150;
fillRect(tx, ty + 34, 150, 26, [120, 40, 48]);
fillRect(tx + 96, ty + 8, 22, 26, [200, 210, 220]);
fillRect(tx + 20, ty + 22, 34, 12, [200, 210, 220]);
fillRect(tx + 120, ty - 6, 6, 14, [220, 120, 40]);
fillRect(tx + 132, ty - 12, 6, 20, [220, 120, 40]);
for (let i = 0; i < 5; i++) fillRect(tx - 8 + i * 36, ty + 68, 26, 5, [90, 160, 190]);
fillRect(hx + 20, hy + 20, 210, 18, RED);
drawText(HERO.tag, hx + 26, hy + 22, 1, WHITE);
drawText(HERO.head, hx + 20, hy + 52, 3, WHITE);
const heroLines = wrap(HERO.deck, 780, 2);
heroLines.forEach((ln, i) => drawText(ln, hx + 20, hy + 104 + i * 22, 2, [205, 212, 222]));

// big panels: two rows of three
function bigPanel(s: Story, x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, PANEL);
  fillRect(x, y, w, 4, s.color);
  fillRect(x, y + 4, w, 1, LIGHT);
  fillRect(x, y, 1, h, LIGHT);
  fillRect(x + w - 1, y, 1, h, LIGHT);
  fillRect(x, y + h - 1, w, 1, LIGHT);
  drawText(s.tag, x + 14, y + 16, 1, s.color);
  const headLines = wrap(s.head, w - 28, 2);
  headLines.slice(0, 2).forEach((ln, i) => drawText(ln, x + 14, y + 34 + i * 18, 2, INK));
  const deckLines = wrap(s.deck, w - 28, 1);
  deckLines.slice(0, 3).forEach((ln, i) => drawText(ln, x + 14, y + 34 + headLines.length * 18 + 6 + i * 11, 1, GREY));
}
const bw = 320;
const bh = 132;
for (let i = 0; i < 3; i++) bigPanel(BIG[i], 16 + i * (bw + 16), 272, bw, bh);
for (let i = 0; i < 3; i++) bigPanel(BIG[3 + i], 16 + i * (bw + 16), 416, bw, bh);

// tile grid: 4 columns x 5 rows
const tw = 242;
const th = 84;
for (let r = 0; r < 5; r++) {
  for (let c = 0; c < 4; c++) {
    const s = TILES[r * 4 + c];
    const x = 16 + c * (tw + 8);
    const y = 556 + r * (th + 8);
    fillRect(x, y, tw, th, PANEL);
    fillRect(x, y, tw, 3, s.color);
    fillRect(x, y + 3, tw, 1, LIGHT);
    fillRect(x, y, 1, th, LIGHT);
    fillRect(x + tw - 1, y, 1, th, LIGHT);
    fillRect(x, y + th - 1, tw, 1, LIGHT);
    drawText(s.tag, x + 10, y + 10, 1, s.color);
    const headLines = wrap(s.head, tw - 20, 2);
    headLines.slice(0, 2).forEach((ln, i) => drawText(ln, x + 10, y + 26 + i * 16, 2, INK));
    const deckLines = wrap(s.deck, tw - 20, 1);
    deckLines.slice(0, 2).forEach((ln, i) => drawText(ln, x + 10, y + 26 + Math.min(headLines.length, 2) * 16 + 4 + i * 11, 1, GREY));
  }
}

// footer strip
drawTextCentered('ALSO TODAY: ROCKET LAB LAUNCHES JAPANESE SATELLITE  -  STEELERS CUT AARON RODGERS  -  DENGUE CASES UP 34-FOLD  -  DEPARDIEU TO STAND TRIAL', W / 2, 1013, 1, GREY);

// ---- PNG encode (deterministic: fixed filters, level 9) ----
const crcTable: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c >>> 0;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(8 + data.length + 4);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}
const raw = Buffer.alloc(H * (1 + W * 3));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 3)] = 0; // filter none
  raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 2; // color type RGB
ihdr[10] = 0;
ihdr[11] = 0;
ihdr[12] = 0;
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'entry.png'), png);
