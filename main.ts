import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;
const img = new Uint8Array(W * H * 3);

type RGB = [number, number, number];
const PAPER: RGB = [247, 243, 234];
const INK: RGB = [20, 20, 20];
const RED: RGB = [176, 42, 30];
const BLUE: RGB = [29, 78, 137];
const GOLD: RGB = [190, 140, 40];
const GREY: RGB = [90, 90, 90];
const LIGHT: RGB = [232, 226, 212];

function px(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  img[i] = c[0]; img[i + 1] = c[1]; img[i + 2] = c[2];
}
function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) px(i, j, c);
}
function frame(x: number, y: number, w: number, h: number, c: RGB, t: number): void {
  rect(x, y, w, t, c); rect(x, y + h - t, w, t, c);
  rect(x, y, t, h, c); rect(x + w - t, y, t, h, c);
}
function disc(cx: number, cy: number, r: number, c: RGB): void {
  for (let j = cy - r; j <= cy + r; j++)
    for (let i = cx - r; i <= cx + r; i++)
      if ((i - cx) * (i - cx) + (j - cy) * (j - cy) <= r * r) px(i, j, c);
}
function line(x0: number, y0: number, x1: number, y1: number, c: RGB, t: number): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let s = 0; s <= steps; s++) {
    const x = Math.round(x0 + ((x1 - x0) * s) / steps);
    const y = Math.round(y0 + ((y1 - y0) * s) / steps);
    rect(x - (t >> 1), y - (t >> 1), t, t, c);
  }
}

const FONT: Record<string, string[]> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".####", "#....", "#....", "#....", "#....", "#....", ".####"],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".####", "#....", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "#####"],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "##..#", "#.#.#", "#..##", "#..##", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
  X: ["#...#", ".#.#.", "..#..", "..#..", "..#..", ".#.#.", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  "0": [".###.", "#..##", "#.#.#", "##..#", "#...#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", "#####"],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "3": ["#####", "...#.", "..#..", "...#.", "....#", "#...#", ".###."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "..#..", "..#..", "..#..", "..#.."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  ".": [".....", ".....", ".....", ".....", ".....", ".##..", ".##.."],
  ",": [".....", ".....", ".....", ".....", ".##..", ".##..", ".#..."],
  ":": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "....."],
  "'": ["..#..", "..#..", ".#...", ".....", ".....", ".....", "....."],
  "-": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  "%": ["##..#", "##.#.", "...#.", "..#..", ".#...", "#.#..", "#..##"],
  "$": ["..#..", ".####", "#.#..", ".###.", "..#.#", "####.", "..#.."],
  "+": [".....", "..#..", "..#..", "#####", "..#..", "..#..", "....."],
  "/": ["....#", "....#", "...#.", "..#..", ".#...", "#....", "#...."],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  "?": [".###.", "#...#", "....#", "...#.", "..#..", ".....", "..#.."],
  "(": ["...#.", "..#..", ".#...", ".#...", ".#...", "..#..", "...#."],
  ")": [".#...", "..#..", "...#.", "...#.", "...#.", "..#..", ".#..."],
  "&": [".##..", "#..#.", "#.#..", ".#...", "#.#.#", "#..#.", ".##.#"],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
};

function textW(s: string, scale: number): number {
  return s.length * (5 * scale + scale) - scale;
}
function text(x: number, y: number, s: string, scale: number, c: RGB): void {
  let cx = Math.round(x);
  y = Math.round(y);
  for (const ch of s.toUpperCase()) {
    const g = FONT[ch] ?? FONT[" "];
    for (let r = 0; r < 7; r++)
      for (let col = 0; col < 5; col++)
        if (g[r][col] === "#") rect(cx + col * scale, y + r * scale, scale, scale, c);
    cx += 5 * scale + scale;
  }
}
function wrap(s: string, maxChars: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if (cur === "") cur = w;
    else if (cur.length + 1 + w.length <= maxChars) cur += " " + w;
    else { lines.push(cur); cur = w; }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}
function para(x: number, y: number, s: string, scale: number, c: RGB, maxChars: number, lh: number): number {
  let cy = y;
  for (const ln of wrap(s, maxChars)) { text(x, cy, ln, scale, c); cy += lh; }
  return cy;
}

const CRC_TABLE = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}
function encodePng(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(img.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function iconBuilding(x: number, y: number): void {
  rect(x + 20, y + 60, 120, 120, BLUE);
  rect(x + 150, y + 90, 90, 90, GREY);
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++) rect(x + 34 + c * 28, y + 76 + r * 26, 14, 14, PAPER);
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) rect(x + 164 + c * 26, y + 104 + r * 24, 12, 12, PAPER);
  disc(x + 200, y + 55, 26, GOLD);
  disc(x + 200, y + 55, 15, RED);
  line(x + 200, y + 55, x + 150, y + 20, RED, 5);
  line(x + 200, y + 55, x + 245, y + 25, RED, 5);
  line(x + 200, y + 55, x + 255, y + 80, RED, 5);
  rect(x, y + 180, 270, 6, INK);
}
function iconColumns(x: number, y: number): void {
  line(x + 10, y + 30, x + 60, y + 5, INK, 5);
  line(x + 60, y + 5, x + 110, y + 30, INK, 5);
  rect(x + 5, y + 34, 110, 7, INK);
  for (let c = 0; c < 4; c++) rect(x + 14 + c * 26, y + 48, 10, 46, BLUE);
  rect(x + 5, y + 98, 110, 7, INK);
  disc(x + 60, y + 22, 7, GOLD);
}
function iconChip(x: number, y: number): void {
  frame(x + 30, y + 25, 60, 60, INK, 6);
  rect(x + 48, y + 43, 24, 24, RED);
  for (let i = 0; i < 4; i++) {
    rect(x + 40 + i * 14, y + 8, 6, 17, INK);
    rect(x + 40 + i * 14, y + 85, 6, 17, INK);
    rect(x + 13, y + 35 + i * 14, 17, 6, INK);
    rect(x + 90, y + 35 + i * 14, 17, 6, INK);
  }
}
function iconWave(x: number, y: number): void {
  disc(x + 88, y + 30, 18, GOLD);
  for (let r = 0; r < 3; r++)
    for (let i = 0; i < 110; i += 4) {
      const yy = y + 62 + r * 16 + Math.round(6 * Math.sin(i / 11 + r));
      rect(x + 5 + i, yy, 4, 5, BLUE);
    }
  line(x + 20, y + 30, x + 8, y + 14, GOLD, 4);
  line(x + 98, y + 10, x + 104, y + 2, GOLD, 4);
  line(x + 108, y + 32, x + 118, y + 30, GOLD, 4);
}
function iconMountain(x: number, y: number): void {
  line(x + 5, y + 95, x + 55, y + 25, INK, 6);
  line(x + 55, y + 25, x + 90, y + 65, INK, 6);
  line(x + 90, y + 65, x + 115, y + 95, INK, 6);
  rect(x + 46, y + 20, 18, 8, PAPER);
  for (let i = 0; i < 110; i += 4) {
    const yy = y + 100 + Math.round(4 * Math.sin(i / 9));
    rect(x + 5 + i, yy, 4, 5, BLUE);
  }
}
function iconCrack(x: number, y: number): void {
  rect(x + 5, y + 88, 110, 8, INK);
  line(x + 58, y + 88, x + 48, y + 66, RED, 5);
  line(x + 48, y + 66, x + 62, y + 48, RED, 5);
  line(x + 62, y + 48, x + 52, y + 28, RED, 5);
  line(x + 52, y + 28, x + 64, y + 10, RED, 5);
  rect(x + 16, y + 58, 26, 30, GREY);
  rect(x + 80, y + 62, 24, 26, GREY);
  line(x + 16, y + 58, x + 29, y + 46, GREY, 5);
  line(x + 42, y + 58, x + 29, y + 46, GREY, 5);
}

interface Story { kicker: string; head: string; body: string; icon: (x: number, y: number) => void; }

function cell(x: number, y: number, w: number, s: Story): void {
  frame(x, y, w, 168, INK, 3);
  s.icon(x + 10, y + 34);
  text(x + 14, y + 10, s.kicker, 2, RED);
  const hx = x + 140;
  let cy = para(hx, y + 10, s.head, 3, INK, 17, 26);
  para(hx, cy + 6, s.body, 2, INK, 26, 18);
}

function draw(): void {
  rect(0, 0, W, H, PAPER);
  frame(14, 14, W - 28, H - 28, INK, 4);
  const title = "THE WORLD TODAY";
  text((W - textW(title, 9)) / 2, 34, title, 9, INK);
  rect(40, 112, W - 80, 5, RED);
  const date = "FRIDAY 4 DECEMBER 2026";
  text((W - textW(date, 4)) / 2, 128, date, 4, BLUE);
  rect(40, 168, W - 80, 3, INK);

  frame(40, 186, W - 80, 252, INK, 3);
  text(58, 200, "UKRAINE", 2, RED);
  iconBuilding(56, 224);
  let cy = para(356, 200, "KYIV MALL HIT IN THIRD DAY OF STRIKES", 4, INK, 27, 34);
  para(356, cy + 8,
    "A Russian missile struck a shopping mall in Kyiv, killing four people and wounding 12. Officials said at least 33 civilians have died across Ukraine in three straight days of attacks on cities.",
    2, INK, 50, 19);

  const stories: Story[] = [
    { kicker: "INDIA", head: "INDIA PASSES QUOTA BILLS",
      body: "Bills link 33% women's reservation to delimitation; Lok Sabha ceiling rises to 850.", icon: iconColumns },
    { kicker: "USA", head: "SENATORS GRILL NVIDIA CHIEF",
      body: "Senators accused Jensen Huang as advanced chips reached China. He denied lying.", icon: iconChip },
    { kicker: "CLIMATE", head: "RECORD EL NINO TO PEAK",
      body: "Strongest El Nino since 1950 peaks in December-January; Pacific seas 3.7C above normal.", icon: iconWave },
    { kicker: "NEPAL", head: "FLOOD TOLL RISES TO 5,366",
      body: "3,915 missing since August's glacial floods declared dead; toll now 5,366.", icon: iconMountain },
    { kicker: "TURKEY", head: "M5.5 QUAKE SHAKES CORUM",
      body: "M5.5 quake struck Corum, felt in Ankara. No deaths reported; aftershocks followed.", icon: iconCrack },
  ];
  const cw = (W - 80 - 16) / 2;
  stories.forEach((s, i) => {
    const x = 40 + (i % 2) * (cw + 16);
    const y = 454 + Math.floor(i / 2) * 180;
    cell(x, y, cw, s);
  });

  const bx = 40 + cw + 16;
  const by = 454 + 2 * 180;
  frame(bx, by, cw, 168, INK, 3);
  text(bx + 14, by + 10, "ALSO TODAY", 2, RED);
  let my = para(bx + 14, by + 34, "UAE LEAVES SUDAN QUAD", 3, INK, 24, 26);
  my = para(bx + 14, my + 2, "Abu Dhabi quit the mediation group over ceasefire priorities.", 2, INK, 36, 18);
  my = para(bx + 14, my + 8, "UN: $2.8B HUNGER GAP", 3, INK, 24, 26);
  para(bx + 14, my + 2, "Donors urged to fund three appeals.", 2, INK, 36, 18);

  const foot = "ONE DAY, ONE PICTURE - 4 DECEMBER 2026";
  text((W - textW(foot, 2)) / 2, 990, foot, 2, GREY);
}

draw();
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(`${outDir}/entry.png`, encodePng());

