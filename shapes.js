// Small interest drawings on a 100 by 70 board, shared by the 2D animations
const box = (c, x, y, w, h, r = 3) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const disc = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const ring = (c, x, y, r, w = 4) => { c.lineWidth = w; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); };
const line = (c, pts, w = 4) => { c.lineWidth = w; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.stroke(); };
const poly = (c, pts) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); c.fill(); };

export const shapes = {
  Drums(c) {
    ring(c, 50, 46, 19, 5);
    disc(c, 50, 46, 9);
    box(c, 33, 14, 15, 11);
    box(c, 52, 14, 15, 11);
    box(c, 10, 36, 18, 11);
    box(c, 74, 38, 17, 24);
    line(c, [[6, 15], [30, 8]], 4);
    line(c, [[72, 8], [96, 16]], 4);
    line(c, [[18, 12], [18, 64]], 2);
    line(c, [[85, 13], [85, 36]], 2);
  },
  Cars(c) {
    poly(c, [[4, 46], [24, 40], [40, 36], [48, 26], [58, 26], [64, 36], [88, 36], [92, 48], [92, 52], [6, 52]]);
    box(c, 84, 18, 13, 5, 1);
    box(c, 89, 20, 4, 18, 1);
    box(c, 1, 50, 16, 4, 1);
    ring(c, 24, 52, 9, 6);
    ring(c, 78, 51, 11, 7);
  },
  Motorbikes(c) {
    ring(c, 20, 48, 15, 5);
    ring(c, 80, 48, 15, 5);
    line(c, [[20, 48], [40, 46], [50, 26], [68, 24], [80, 48]], 5);
    poly(c, [[44, 18], [64, 18], [68, 30], [46, 34]]);
    poly(c, [[18, 20], [44, 22], [44, 30], [26, 28]]);
    box(c, 40, 36, 20, 16, 3);
    line(c, [[64, 10], [72, 30]], 4);
    line(c, [[58, 10], [67, 9]], 4);
  },
  AI(c) {
    const cols = [[12, [18, 35, 52]], [38, [10, 27, 44, 60]], [64, [10, 27, 44, 60]], [90, [24, 46]]];
    cols.forEach(([x, ys], i) => {
      if (cols[i + 1]) ys.forEach(y => cols[i + 1][1].forEach(b => line(c, [[x, y], [cols[i + 1][0], b]], 1.1)));
      ys.forEach(y => disc(c, x, y, 5));
    });
  },
  GPUs(c) {
    c.lineWidth = 4;
    c.strokeRect(6, 16, 86, 34);
    ring(c, 30, 33, 12, 4);
    ring(c, 68, 33, 12, 4);
    for (const x of [30, 68]) for (let i = 0; i < 5; i++) {
      const a = i * 1.256;
      line(c, [[x, 33], [x + Math.cos(a) * 11, 33 + Math.sin(a) * 11]], 2.5);
    }
    box(c, 24, 52, 44, 6, 1);
    box(c, 94, 8, 4, 54, 1);
  },
  Speech(c) { for (let i = 0; i < 17; i++) { const h = 6 + Math.abs(Math.sin(i * 1.3) * Math.sin(i * 0.37 + 0.6)) * 54; box(c, 4 + i * 5.6, 35 - h / 2, 3, h, 1); } },
  Games(c) {
    box(c, 14, 18, 72, 28, 14);
    disc(c, 22, 46, 13);
    disc(c, 78, 46, 13);
    c.globalCompositeOperation = 'destination-out';
    box(c, 24, 29, 16, 5, 1);
    box(c, 29.5, 23.5, 5, 16, 1);
    disc(c, 66, 36, 4);
    disc(c, 76, 28, 4);
    c.globalCompositeOperation = 'source-over';
  },
  Apps(c) {
    c.lineWidth = 4;
    c.beginPath();
    c.roundRect(34, 3, 32, 64, 7);
    c.stroke();
    box(c, 44, 7, 12, 4, 2);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++) box(c, 39.5 + x * 12, 16 + y * 12, 9, 9, 2);
  },
  Film(c) {
    box(c, 12, 24, 76, 38, 3);
    c.save();
    c.translate(12, 22);
    c.rotate(-0.22);
    for (let i = 0; i < 5; i++) poly(c, [[i * 16, -9], [i * 16 + 10, -9], [i * 16 + 6, 0], [i * 16 - 2, 0]]);
    c.restore();
    c.globalCompositeOperation = 'destination-out';
    poly(c, [[43, 33], [62, 43], [43, 53]]);
    c.globalCompositeOperation = 'source-over';
  },
  Care(c) { c.beginPath(); c.moveTo(50, 64); c.bezierCurveTo(4, 34, 22, 2, 50, 20); c.bezierCurveTo(78, 2, 96, 34, 50, 64); c.fill(); },
  Book(c) { poly(c, [[10, 14], [47, 20], [47, 62], [10, 54]]); poly(c, [[90, 14], [53, 20], [53, 62], [90, 54]]); },
  Vision(c) { c.lineWidth = 5; c.beginPath(); c.moveTo(6, 35); c.quadraticCurveTo(50, -10, 94, 35); c.quadraticCurveTo(50, 80, 6, 35); c.stroke(); disc(c, 50, 35, 13); },
  Chat(c) { box(c, 10, 8, 80, 40, 12); poly(c, [[24, 44], [46, 44], [26, 64]]); },
  Data(c) { [[12, 40], [32, 26], [52, 34], [72, 8]].forEach(([x, y]) => box(c, x, y, 14, 60 - y, 2)); box(c, 8, 62, 82, 4, 1); },
  Cap(c) { poly(c, [[50, 8], [96, 28], [50, 48], [4, 28]]); poly(c, [[24, 42], [50, 54], [76, 42], [76, 58], [50, 66], [24, 58]]); line(c, [[90, 30], [90, 56]], 3); }
};

export function paint(name, color, scale = 1) {
  const k = document.createElement('canvas');
  k.width = 100 * scale;
  k.height = 70 * scale;
  const c = k.getContext('2d');
  c.scale(scale, scale);
  c.fillStyle = c.strokeStyle = color;
  c.lineCap = c.lineJoin = 'round';
  shapes[name](c);
  return k;
}

const cache = {};
export function points(name, n) {
  const key = name + n;
  if (cache[key]) return cache[key];
  const k = paint(name, '#fff', 2), d = k.getContext('2d').getImageData(0, 0, 200, 140).data, all = [];
  for (let y = 0; y < 140; y += 2) for (let x = 0; x < 200; x += 2) if (d[(y * 200 + x) * 4 + 3] > 120) all.push([x / 200 - 0.5, y / 200 - 0.35]);
  // spread the picks evenly, then order by angle so dots sweep round
  const j = i => (((i * 0.7548) % 1) - 0.5) * 0.008;
  const out = Array.from({ length: n }, (_, i) => {
    const p = all[Math.floor(((i * 0.618034) % 1) * all.length)];
    return [p[0] + j(i), p[1] + j(i + 9)];
  });
  out.sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]));
  return (cache[key] = out);
}

export const ease = u => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);

// Covers a demo with dots that travel from one interest to the next
export class Evolve {
  constructor(host, list, hold = 6.5) {
    this.list = list;
    this.hold = hold;
    this.t = 0;
    this.n = 620;
    this.c = document.createElement('canvas');
    this.c.className = 'evolve';
    host.append(this.c);
    this.seed = Array.from({ length: this.n }, (_, i) => [Math.sin(i * 12.9) * 0.5, Math.cos(i * 78.2) * 0.4, (i * 0.618) % 1]);
  }
  step(dt, beat) {
    const seg = 2.6, total = this.hold + seg * this.list.length + 1;
    this.t = (this.t + dt) % total;
    const e = this.t - this.hold;
    this.c.style.opacity = e < 0 ? 0 : Math.min(1, e * 2, (total - this.hold - e) * 1.4);
    if (e < 0) return;
    const r = Math.min(devicePixelRatio, 2), w = this.c.clientWidth, h = this.c.clientHeight, x = this.c.getContext('2d');
    if (this.c.width !== Math.round(w * r)) { this.c.width = Math.round(w * r); this.c.height = Math.round(h * r); }
    x.setTransform(r, 0, 0, r, 0, 0);
    x.clearRect(0, 0, w, h);
    const i = Math.min(this.list.length - 1, Math.floor(e / seg)), u = e / seg - i;
    const a = i ? points(this.list[i - 1], this.n) : this.seed, b = points(this.list[i], this.n);
    const size = Math.min(w * 0.7, h * 1.05), dot = Math.max(2, size / 135);
    x.fillStyle = ['#e6b04a', '#9ad9c4', '#f0563a', '#eef2ec'][(i + this.list[0].length) % 4];
    for (let k = 0; k < this.n; k++) {
      const s = this.seed[k][2] * 0.25, m = ease(Math.max(0, Math.min(1, (u - s) / 0.42)));
      const bow = Math.sin(m * Math.PI) * 0.12;
      const px = a[k][0] + (b[k][0] - a[k][0]) * m + this.seed[k][1] * bow;
      const py = a[k][1] + (b[k][1] - a[k][1]) * m + this.seed[k][0] * bow;
      const z = 1 + beat * 0.05;
      x.beginPath();
      x.arc(w / 2 + px * size * z, h * 0.45 + py * size * z, dot, 0, 7);
      x.fill();
    }
    x.fillStyle = '#eef2ec';
    x.textAlign = 'center';
    x.font = '800 22px Anybody, Arial Black, sans-serif';
    x.globalAlpha = Math.min(1, Math.max(0, u * 3 - 0.8));
    x.fillText(this.list[i], w / 2, h - 26);
    x.globalAlpha = 1;
  }
}
